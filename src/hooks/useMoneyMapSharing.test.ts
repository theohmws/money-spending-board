import { act, renderHook } from '@testing-library/react';

import { useMoneyMapSharing } from './useMoneyMapSharing';

// jsdom has no crypto.subtle; the real digest is tested in apiTokens.test.
jest.mock('@/utils/apiTokens', () => ({
  ...jest.requireActual('@/utils/apiTokens'),
  hashApiToken: async (code: string) => `digest of ${code}`,
}));

const code = 'c'.repeat(43);
const share = {
  id: 's-1',
  owner_id: 'me',
  owner_name: 'Api',
  label: 'Mum',
  viewer_id: null as string | null,
  viewer_email: null as string | null,
  expires_at: '2999-01-01T00:00:00Z',
  created_at: '2026-12-25T00:00:00Z',
};
const sharedWithMe = {
  ...share,
  id: 's-2',
  owner_id: 'dad',
  owner_name: 'Dad',
  viewer_id: 'me',
  viewer_email: 'me@x',
};
const item = {
  id: 'm-1',
  category: 'bank',
  name: 'KBank',
  detail: '',
  value: 1000,
  beneficiary: '',
  docs_location: '',
  todo: '',
  family_told: true,
  created_at: '2026-12-01T00:00:00Z',
  updated_at: '2026-12-01T00:00:00Z',
};

const setup = async (rows: unknown[] = []) => {
  const order = jest.fn().mockResolvedValue({ data: rows, error: null });
  const insert = jest.fn();
  const insertSelect = jest
    .fn()
    .mockResolvedValue({ data: [share], error: null });
  const deleteEq = jest.fn().mockResolvedValue({ error: null });
  const rpc = jest.fn();
  const client = {
    from: jest.fn(() => ({
      select: () => ({ order }),
      insert: (value: unknown) => {
        insert(value);
        return { select: insertSelect };
      },
      delete: () => ({ eq: deleteEq }),
    })),
    rpc,
  } as any;
  const clientRef = { current: client };
  const { result } = renderHook(() =>
    useMoneyMapSharing(clientRef, 'me', 'en', 'en-US')
  );
  await act(async () => result.current.load(client));
  return { result, insert, insertSelect, deleteEq, rpc, order };
};

describe('useMoneyMapSharing', () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.replaceState(null, '', '/');
    window.scrollTo = jest.fn();
  });

  it('separates who can see my map from maps shared with me', async () => {
    const { result } = await setup([
      share,
      { ...share, id: 's-3', viewer_id: 'mum', viewer_email: 'mum@x' },
      { ...share, id: 's-4', expires_at: '2020-01-01T00:00:00Z' },
      sharedWithMe,
    ]);
    expect(result.current.viewers.map((v) => v.status)).toEqual([
      expect.stringContaining('Not opened yet'),
      'Can view · mum@x',
      'Link expired',
    ]);
    expect(result.current.sharedWithMe.map((m) => m.title)).toEqual([
      'Dad’s money map',
    ]);
  });

  it('stores only the digest of the code in the link', async () => {
    const { result, insert } = await setup();
    act(() => result.current.setLabel(' Mum '));
    await act(async () => result.current.createInvite('Api'));

    const url = new URL(result.current.newLink!.url);
    const linkCode = url.hash.replace('#family-invite=', '');
    expect(linkCode).toHaveLength(43);
    expect(insert).toHaveBeenCalledWith({
      owner_id: 'me',
      owner_name: 'Api',
      label: 'Mum',
      code_hash: `digest of ${linkCode}`,
    });
    expect(result.current.viewers).toHaveLength(1);
  });

  it('shows no link when the invite was not saved', async () => {
    const { result, insertSelect } = await setup();
    insertSelect.mockResolvedValue({ data: null, error: new Error('down') });
    act(() => result.current.setLabel('Mum'));
    await act(async () => result.current.createInvite('Api'));
    expect(result.current.newLink).toBeNull();
    expect(result.current.error).toBeTruthy();
  });

  it('keeps a viewer listed when removing them failed', async () => {
    const { result, deleteEq } = await setup([share]);
    deleteEq.mockResolvedValue({ error: new Error('down') });
    await act(async () => result.current.viewers[0]!.onRemove());
    expect(result.current.viewers).toHaveLength(1);
    expect(result.current.error).toBeTruthy();

    deleteEq.mockResolvedValue({ error: null });
    await act(async () => result.current.viewers[0]!.onRemove());
    expect(deleteEq).toHaveBeenLastCalledWith('id', 's-1');
    expect(result.current.viewers).toHaveLength(0);
  });

  it('accepts an invite only when asked, then opens the map', async () => {
    window.history.replaceState(null, '', `/#family-invite=${code}`);
    const { result, rpc } = await setup([sharedWithMe]);
    expect(result.current.hasInvite).toBe(true);
    expect(rpc).not.toHaveBeenCalled();

    rpc.mockImplementation(async (name: string) => ({
      data: name === 'accept_money_map_invite' ? 'dad' : [item],
      error: null,
    }));
    await act(async () => result.current.acceptInvite());
    expect(rpc).toHaveBeenNthCalledWith(1, 'accept_money_map_invite', { code });
    expect(rpc).toHaveBeenNthCalledWith(2, 'shared_money_map', {
      owner: 'dad',
    });
    expect(result.current.hasInvite).toBe(false);
    expect(result.current.openMap?.title).toBe('Dad’s money map');
    expect(result.current.openMap?.letterText).toContain('KBank');
  });

  it('drops a dead invite but keeps one that failed to reach the server', async () => {
    window.history.replaceState(null, '', `/#family-invite=${code}`);
    const { result, rpc } = await setup();
    rpc.mockResolvedValue({ data: null, error: new Error('offline') });
    await act(async () => result.current.acceptInvite());
    expect(result.current.hasInvite).toBe(true);
    expect(result.current.inviteError).toContain('try again');

    rpc.mockResolvedValue({ data: null, error: null });
    await act(async () => result.current.acceptInvite());
    expect(result.current.hasInvite).toBe(false);
    expect(result.current.inviteError).toContain('no longer works');
    expect(result.current.openMap).toBeNull();
  });

  it('does not show a map that arrives after sign-out', async () => {
    const { result, rpc } = await setup([sharedWithMe]);
    let respond: (value: unknown) => void = () => {};
    rpc.mockReturnValue(
      new Promise((resolve) => {
        respond = resolve;
      })
    );
    act(() => {
      result.current.sharedWithMe[0]!.onOpen();
    });
    act(() => result.current.clear());
    await act(async () => respond({ data: [item], error: null }));
    expect(result.current.openMap).toBeNull();
    expect(result.current.sharedWithMe).toHaveLength(0);
  });
});

import { act, renderHook } from '@testing-library/react';

import { MONEY_MAP_UNDO_MS, useMoneyMap } from './useMoneyMap';

const row = {
  id: 'm-1',
  category: 'insurance',
  name: 'ประกันชีวิต',
  detail: '',
  value: 500000,
  beneficiary: 'แม่',
  docs_location: '',
  todo: '',
  family_told: false,
  created_at: '2026-12-01T00:00:00Z',
  updated_at: '2026-12-01T00:00:00Z',
};

const setup = async (loaded: unknown = { data: [row], error: null }) => {
  const order = jest.fn().mockResolvedValue(loaded);
  const insert = jest.fn();
  const insertSelect = jest.fn();
  const update = jest.fn();
  const updateSelect = jest.fn();
  const deleteEq = jest.fn().mockResolvedValue({ error: null });
  const client = {
    from: jest.fn(() => ({
      select: jest.fn(() => ({ order })),
      insert: (value: unknown) => {
        insert(value);
        return { select: insertSelect };
      },
      update: (value: unknown) => {
        update(value);
        return { eq: () => ({ select: updateSelect }) };
      },
      delete: () => ({ eq: deleteEq }),
    })),
  } as any;
  const clientRef = { current: client };
  const { result } = renderHook(() =>
    useMoneyMap(clientRef, 'user-1', 'en', 'en-US')
  );
  await act(async () => result.current.load(client));
  return {
    client,
    result,
    order,
    insert,
    insertSelect,
    update,
    updateSelect,
    deleteEq,
  };
};

describe('useMoneyMap', () => {
  it('loads items and summarises them', async () => {
    const { client, result } = await setup();
    expect(client.from).toHaveBeenCalledWith('money_map_items');
    expect(result.current.loadStatus).toBe('ready');
    expect(result.current.summary).toEqual({
      percent: 33,
      gaps: 2,
      count: 1,
      netLabel: '฿500,000',
    });
  });

  it('reports a failed load and recovers on retry', async () => {
    const { result, order } = await setup({ data: null, error: new Error() });
    expect(result.current.loadStatus).toBe('error');

    order.mockResolvedValue({ data: [row], error: null });
    await act(async () => result.current.retryLoad());
    expect(result.current.loadStatus).toBe('ready');
    expect(result.current.rows).toHaveLength(1);
  });

  it('ignores a load that finishes after sign-out', async () => {
    const { client, result } = await setup();
    await act(async () => {
      result.current.load(client);
      result.current.clear();
    });
    expect(result.current.rows).toHaveLength(0);
  });

  it('inserts once when save is tapped twice', async () => {
    const { result, insert, insertSelect } = await setup();
    insertSelect.mockResolvedValue({
      data: [{ ...row, id: 'm-2', name: 'KBank', category: 'bank' }],
      error: null,
    });
    act(() => result.current.openAdd());
    act(() => result.current.onFormChange({ name: ' KBank ', value: '85000' }));
    await act(async () => {
      await Promise.all([result.current.saveItem(), result.current.saveItem()]);
    });

    expect(insert).toHaveBeenCalledTimes(1);
    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({
        user_id: 'user-1',
        category: 'bank',
        name: 'KBank',
        value: 85000,
      })
    );
    expect(result.current.form).toBeNull();
    expect(result.current.rows.map((r) => r.name)).toEqual([
      'KBank',
      'ประกันชีวิต',
    ]);
  });

  it('never sends a nameless item or a full account number', async () => {
    const { result, insert } = await setup();
    act(() => result.current.openAdd());
    await act(async () => result.current.saveItem());
    expect(result.current.nameMissing).toBe(true);

    act(() =>
      result.current.onFormChange({ name: 'KBank', detail: '012-3-45678-9' })
    );
    await act(async () => result.current.saveItem());
    expect(result.current.formError).toBe(result.current.mt.sensitive);
    expect(insert).not.toHaveBeenCalled();
  });

  it('keeps the form open when saving fails', async () => {
    const { result, insertSelect } = await setup();
    insertSelect.mockResolvedValue({ data: null, error: new Error() });
    act(() => result.current.openAdd());
    act(() => result.current.onFormChange({ name: 'KBank' }));
    await act(async () => result.current.saveItem());
    expect(result.current.form?.name).toBe('KBank');
    expect(result.current.formError).toBe(result.current.mt.saveError);
  });

  it('empties fields the chosen category does not show', async () => {
    const { result, update, updateSelect } = await setup();
    updateSelect.mockResolvedValue({ data: [row], error: null });
    act(() => result.current.rows[0]!.onEdit());
    act(() => result.current.onFormChange({ category: 'contact' }));
    await act(async () => result.current.saveItem());
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        category: 'contact',
        value: 0,
        beneficiary: '',
      })
    );
  });

  it('marks an item as told', async () => {
    const { result, update, updateSelect } = await setup();
    updateSelect.mockResolvedValue({
      data: [{ ...row, family_told: true }],
      error: null,
    });
    await act(async () => result.current.rows[0]!.onMarkTold());
    expect(update).toHaveBeenCalledWith({
      family_told: true,
      updated_at: expect.any(String),
    });
    expect(result.current.rows[0]!.needsTelling).toBe(false);
  });

  it('reports an update that matched no row', async () => {
    const { result, updateSelect } = await setup();
    updateSelect.mockResolvedValue({ data: [], error: null });
    await act(async () => result.current.rows[0]!.onMarkTold());
    expect(result.current.listError).toBe(result.current.mt.saveError);
  });

  it('restores a deleted item unchanged', async () => {
    const { result, insert, insertSelect } = await setup();
    insertSelect.mockResolvedValue({ data: [row], error: null });
    await act(async () => result.current.rows[0]!.onDelete());
    expect(result.current.rows).toHaveLength(0);
    expect(result.current.deletedName).toBe('ประกันชีวิต');

    await act(async () => result.current.undoDelete());
    expect(insert).toHaveBeenCalledWith({ ...row, user_id: 'user-1' });
    expect(result.current.rows).toHaveLength(1);
    expect(result.current.deletedName).toBeNull();
  });

  it('withdraws the undo offer after a while', async () => {
    const { result } = await setup();
    jest.useFakeTimers();
    try {
      await act(async () => result.current.rows[0]!.onDelete());
      act(() => {
        jest.advanceTimersByTime(MONEY_MAP_UNDO_MS);
      });
      expect(result.current.deletedName).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });

  it('searches every field including the category name', async () => {
    const { result } = await setup();
    act(() => result.current.setQuery('แม่'));
    expect(result.current.rows).toHaveLength(1);
    act(() => result.current.setQuery('insurance'));
    expect(result.current.rows).toHaveLength(1);
    act(() => result.current.setQuery('gold'));
    expect(result.current.rows).toHaveLength(0);
  });
});

import { act, renderHook } from '@testing-library/react';

import { HAS_LOGGED_IN_KEY } from '@/utils/hasLoggedIn';
import { RELEASES } from '@/utils/whatsNew';

import { useWhatsNew, WHATS_NEW_SEEN_KEY } from './useWhatsNew';

const latest = RELEASES[0]?.version;
const open = (busy = false) =>
  renderHook(() => useWhatsNew('th', true, busy)).result;

describe('useWhatsNew', () => {
  beforeEach(() => localStorage.clear());

  it('stays closed for a new user and remembers the latest version', () => {
    expect(open().current.show).toBe(false);
    expect(localStorage.getItem(WHATS_NEW_SEEN_KEY)).toBe(latest);
  });

  it('opens for someone who used the app before this feature, until closed', () => {
    localStorage.setItem(HAS_LOGGED_IN_KEY, '1');
    const first = open();
    expect(first.current.show).toBe(true);
    expect(first.current.releases).toEqual(RELEASES.slice(0, 1));
    expect(open().current.show).toBe(true);

    act(() => first.current.close());
    expect(first.current.show).toBe(false);
    expect(open().current.show).toBe(false);
  });

  it('shows every release missed since the last visit', () => {
    localStorage.setItem(WHATS_NEW_SEEN_KEY, RELEASES[2]?.version ?? '');
    expect(open().current.releases).toEqual(RELEASES.slice(0, 2));
  });

  it('waits for the next visit when busy', () => {
    localStorage.setItem(HAS_LOGGED_IN_KEY, '1');
    expect(open(true).current.show).toBe(false);
    expect(localStorage.getItem(WHATS_NEW_SEEN_KEY)).toBeNull();
    expect(open().current.show).toBe(true);
  });

  it('opens the whole history on request', () => {
    const result = open();
    act(() => result.current.openAll());
    expect(result.current.show).toBe(true);
    expect(result.current.releases).toEqual(RELEASES);
    expect(result.current.hasEarlier).toBe(false);
  });
});

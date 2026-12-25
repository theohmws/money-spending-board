import {
  forgetInviteCode,
  generateInviteCode,
  inviteUrl,
  takeInviteCode,
} from './moneyMapInvite';

const code = 'a'.repeat(43);

describe('moneyMapInvite', () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.replaceState(null, '', '/');
  });

  it('keeps the code after the # so servers never see it', () => {
    const made = generateInviteCode();
    const url = new URL(inviteUrl('https://app.example', made));
    expect(url.hash).toBe(`#family-invite=${made}`);
    expect(url.search).not.toContain(made);
  });

  it('takes the code out of the address and remembers it until forgotten', () => {
    window.history.replaceState(
      null,
      '',
      new URL(inviteUrl('http://x', code)).hash
    );
    expect(takeInviteCode()).toBe(code);
    expect(window.location.hash).toBe('');
    // As after coming back from Google.
    expect(takeInviteCode()).toBe(code);
    forgetInviteCode();
    expect(takeInviteCode()).toBeNull();
  });

  it('ignores a damaged code and leaves other hashes alone', () => {
    window.history.replaceState(null, '', '/#family-invite=short');
    expect(takeInviteCode()).toBeNull();
    window.history.replaceState(null, '', '/#access_token=abc');
    expect(takeInviteCode()).toBeNull();
    expect(window.location.hash).toBe('#access_token=abc');
  });
});

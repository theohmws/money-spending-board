import { generateRandomCode } from '@/utils/apiTokens';

const HASH_KEY = 'family-invite';
const STORAGE_KEY = 'msb_family_invite';
const CODE = /^[\w-]{43}$/;

export const generateInviteCode = generateRandomCode;

// The code sits after the "#", so it never reaches a server or its logs.
// `openExternalBrowser` makes LINE use the phone's real browser: Google
// refuses to sign anyone in from inside LINE's own.
export const inviteUrl = (origin: string, code: string) =>
  `${origin}/?openExternalBrowser=1#${HASH_KEY}=${code}`;

// Takes the code out of the address bar and keeps it on this device, since
// signing in with Google leaves the page and comes back without it.
export const takeInviteCode = () => {
  const code = new URLSearchParams(window.location.hash.slice(1)).get(HASH_KEY);
  try {
    if (code !== null) {
      window.history.replaceState(null, '', window.location.pathname);
      if (CODE.test(code)) localStorage.setItem(STORAGE_KEY, code);
    }
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored && CODE.test(stored) ? stored : null;
  } catch {
    // Storage unavailable: the link still works if no redirect is needed.
    return code && CODE.test(code) ? code : null;
  }
};

export const forgetInviteCode = () => {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // storage unavailable, so nothing was kept
  }
};

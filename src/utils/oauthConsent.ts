// Helpers for approving a connected app at /oauth/consent. See
// openspec/changes/2026-12-25-claude-mcp-connector.

export const CONSENT_PATH = '/oauth/consent/';

const STORAGE_KEY = 'msb_oauth_authorization';
const AUTHORIZATION_ID = /^[\w-]{1,128}$/;

export const readAuthorizationId = () => {
  const id = new URLSearchParams(window.location.search).get(
    'authorization_id'
  );
  return id && AUTHORIZATION_ID.test(id) ? id : null;
};

// Signing in with Google leaves the page and comes back to the board without
// the id, so it waits here. sessionStorage: it is only good for this tab.
export const keepAuthorization = (id: string) => {
  try {
    sessionStorage.setItem(STORAGE_KEY, id);
  } catch {
    // storage unavailable: signing in with a password still works
  }
};

export const forgetAuthorization = () => {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // storage unavailable, so nothing was kept
  }
};

// The consent page to go back to after signing in, once.
export const takeConsentUrl = () => {
  try {
    const id = sessionStorage.getItem(STORAGE_KEY);
    sessionStorage.removeItem(STORAGE_KEY);
    return id && AUTHORIZATION_ID.test(id)
      ? `${CONSENT_PATH}?authorization_id=${id}`
      : null;
  } catch {
    return null;
  }
};

export type ReturnTarget = 'claude' | 'device' | null;

// Where approving would send the user, and with it the key to their data.
// Any program can register under the name "Claude", so only the address can
// be trusted: Claude's own sites, or a program on this computer (Claude Code
// signs in that way). Everything else is refused.
export const returnTarget = (address: string): ReturnTarget => {
  try {
    const { protocol, hostname } = new URL(address);
    if (protocol === 'https:' && /^(claude\.ai|claude\.com)$/.test(hostname)) {
      return 'claude';
    }
    if (protocol === 'http:' && /^(localhost|127\.0\.0\.1)$/.test(hostname)) {
      return 'device';
    }
    return null;
  } catch {
    return null;
  }
};

export const mcpEndpointUrl = (supabaseUrl: string | undefined) =>
  supabaseUrl ? `${supabaseUrl.replace(/\/+$/, '')}/functions/v1/mcp` : '';

// A seam for tests: jsdom can't navigate.
export const goTo = (url: string) => window.location.replace(url);

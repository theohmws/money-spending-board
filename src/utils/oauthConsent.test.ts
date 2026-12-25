import {
  keepAuthorization,
  mcpEndpointUrl,
  returnTarget,
  takeConsentUrl,
} from './oauthConsent';

describe('returnTarget', () => {
  it.each([
    ['https://claude.ai/api/mcp/auth_callback', 'claude'],
    ['https://claude.com/api/mcp/auth_callback', 'claude'],
    ['http://localhost:3118/callback', 'device'],
    ['http://127.0.0.1:3118/callback', 'device'],
    ['http://claude.ai/api/mcp/auth_callback', null],
    ['https://claude.ai.evil.com/callback', null],
    ['https://evilclaude.ai/callback', null],
    ['https://claude.ai@evil.com/callback', null],
    // eslint-disable-next-line no-script-url
    ['javascript:alert(1)', null],
    ['claude://callback', null],
    ['', null],
  ])('sorts %s as %s', (address, expected) => {
    expect(returnTarget(address)).toBe(expected);
  });
});

describe('takeConsentUrl', () => {
  it('returns to the request once', () => {
    keepAuthorization('abc-123');

    expect(takeConsentUrl()).toBe('/oauth/consent/?authorization_id=abc-123');
    expect(takeConsentUrl()).toBeNull();
  });

  it('ignores anything that is not an id', () => {
    keepAuthorization('x&y=1');

    expect(takeConsentUrl()).toBeNull();
  });
});

describe('mcpEndpointUrl', () => {
  it('points at the Edge Function', () => {
    expect(mcpEndpointUrl('https://x.supabase.co/')).toBe(
      'https://x.supabase.co/functions/v1/mcp'
    );
  });
});

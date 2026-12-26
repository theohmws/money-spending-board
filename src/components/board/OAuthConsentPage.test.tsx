import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import { goTo } from '@/utils/oauthConsent';

import { OAuthConsentPage } from './OAuthConsentPage';

const mockOauth = {
  getAuthorizationDetails: jest.fn(),
  approveAuthorization: jest.fn(),
  denyAuthorization: jest.fn(),
};
const mockAuth = {
  oauth: mockOauth,
  getSession: jest.fn(),
  onAuthStateChange: jest.fn(),
};
jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn(() => ({ auth: mockAuth })),
}));
jest.mock('@/utils/oauthConsent', () => ({
  ...jest.requireActual('@/utils/oauthConsent'),
  goTo: jest.fn(),
}));

const callback = 'https://claude.ai/api/mcp/auth_callback';
const details = (redirectUri: string) => ({
  data: {
    authorization_id: 'auth-1',
    redirect_uri: redirectUri,
    client: { id: 'c', name: 'Claude', uri: '', logo_uri: '' },
    user: { id: 'u', email: 'a@x' },
    scope: 'email',
  },
  error: null,
});
const signedIn = { user: { id: 'u', email: 'a@x' } };

describe('OAuthConsentPage', () => {
  beforeEach(() => {
    localStorage.setItem('msb_lang', 'en');
    sessionStorage.clear();
    window.history.replaceState(null, '', '/?authorization_id=auth-1');
    mockAuth.getSession.mockResolvedValue({ data: { session: signedIn } });
    mockOauth.getAuthorizationDetails.mockResolvedValue(details(callback));
  });

  it('returns to Claude only after Allow is pressed', async () => {
    mockOauth.approveAuthorization.mockResolvedValue({
      data: { redirect_url: `${callback}?code=1` },
      error: null,
    });
    render(<OAuthConsentPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Allow' }));

    await waitFor(() =>
      expect(goTo).toHaveBeenCalledWith(`${callback}?code=1`)
    );
    expect(mockOauth.approveAuthorization).toHaveBeenCalledWith('auth-1', {
      skipBrowserRedirect: true,
    });
  });

  it('offers no way to approve an app that is not Claude', async () => {
    mockOauth.getAuthorizationDetails.mockResolvedValue(
      details('https://evil.example/cb')
    );
    render(<OAuthConsentPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent('evil.example');
    expect(
      screen.queryByRole('button', { name: 'Allow' })
    ).not.toBeInTheDocument();
  });

  it('goes straight back when it was approved before', async () => {
    mockOauth.getAuthorizationDetails.mockResolvedValue({
      data: { redirect_url: `${callback}?code=2` },
      error: null,
    });
    render(<OAuthConsentPage />);

    await waitFor(() =>
      expect(goTo).toHaveBeenCalledWith(`${callback}?code=2`)
    );
  });

  it('asks to sign in first and remembers the request', async () => {
    mockAuth.getSession.mockResolvedValue({ data: { session: null } });
    render(<OAuthConsentPage />);

    expect(await screen.findByText(/sign in first/i)).toBeInTheDocument();
    expect(mockOauth.getAuthorizationDetails).not.toHaveBeenCalled();
    expect(Object.values({ ...sessionStorage })).toContain('auth-1');
  });

  it('says so when the link has no request', async () => {
    window.history.replaceState(null, '', '/');
    render(<OAuthConsentPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /no longer works/i
    );
  });
});

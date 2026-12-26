'use client';

import type { OAuthAuthorizationDetails } from '@supabase/supabase-js';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';
import { useAuthSession } from '@/hooks/useAuthSession';
import { useI18n } from '@/hooks/useI18n';
import { cn } from '@/utils/cn';
import { CONNECT_CLAUDE_I18N } from '@/utils/connectClaudeI18n';
import {
  forgetAuthorization,
  goTo,
  keepAuthorization,
  readAuthorizationId,
  returnTarget,
} from '@/utils/oauthConsent';

import { AuthScreen } from './AuthScreen';
import { ConnectedAppAccess } from './ConnectedAppAccess';

const onSessionResolved = () => {};

const hostOf = (address: string) => {
  try {
    return new URL(address).host || address;
  } catch {
    return address;
  }
};

type View =
  | { step: 'loading' | 'invalid' | 'redirecting' }
  | { step: 'untrusted'; host: string }
  | { step: 'ask'; details: OAuthAuthorizationDetails };

// Supabase Auth sends the user here to approve an app that wants to act on
// their behalf (the MCP server in supabase/functions/mcp).
export const OAuthConsentPage = () => {
  const { lang, toggleLang, t } = useI18n();
  const ct = CONNECT_CLAUDE_I18N[lang];
  const auth = useAuthSession(t, onSessionResolved);
  const [authorizationId, setAuthorizationId] = useState<string | null>(null);
  const [view, setView] = useState<View>({ step: 'loading' });
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const userId = auth.session?.user.id;

  useEffect(() => {
    const id = readAuthorizationId();
    setAuthorizationId(id);
    if (!id) setView({ step: 'invalid' });
  }, []);

  const leave = (url: string) => {
    if (!returnTarget(url)) {
      setView({ step: 'untrusted', host: hostOf(url) });
      return;
    }
    setView({ step: 'redirecting' });
    goTo(url);
  };

  useEffect(() => {
    const client = auth.clientRef.current;
    if (!authorizationId || auth.booting || !client) return undefined;
    if (!userId) {
      keepAuthorization(authorizationId);
      return undefined;
    }

    forgetAuthorization();
    let stale = false;
    setView({ step: 'loading' });
    client.auth.oauth
      .getAuthorizationDetails(authorizationId)
      .then(({ data, error }) => {
        if (stale) return;
        if (error || !data) setView({ step: 'invalid' });
        // Approved before: Supabase Auth has already said yes.
        else if (!('authorization_id' in data)) leave(data.redirect_url);
        else if (!returnTarget(data.redirect_uri)) {
          setView({ step: 'untrusted', host: hostOf(data.redirect_uri) });
        } else setView({ step: 'ask', details: data });
      });
    return () => {
      stale = true;
    };
  }, [authorizationId, auth.booting, userId]);

  const decide = async (allow: boolean) => {
    const client = auth.clientRef.current;
    if (!client || !authorizationId) return;
    setBusy(true);
    setFailed(false);
    const { oauth } = client.auth;
    const options = { skipBrowserRedirect: true };
    const { data, error } = await (allow
      ? oauth.approveAuthorization(authorizationId, options)
      : oauth.denyAuthorization(authorizationId, options));
    setBusy(false);
    if (error || !data) setFailed(true);
    else leave(data.redirect_url);
  };

  if (auth.configMissing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-8 text-center text-sm text-muted-foreground">
        {t.configMissing}
      </div>
    );
  }

  if (view.step !== 'invalid' && !auth.booting && !auth.session) {
    return (
      <div className="flex min-h-screen flex-col bg-background text-foreground">
        <AuthScreen
          t={t}
          notice={ct.signInNotice}
          lang={lang}
          toggleLang={toggleLang}
          authMode={auth.authMode}
          authForm={auth.authForm}
          onAuthEmailChange={auth.onAuthEmailChange}
          onAuthPasswordChange={auth.onAuthPasswordChange}
          authError={auth.authError}
          authLoading={auth.authLoading}
          submitAuth={auth.submitAuth}
          oauthProviders={auth.oauthProviders}
          signInWithOAuth={auth.signInWithOAuth}
          toggleAuthMode={auth.toggleAuthMode}
        />
      </div>
    );
  }

  return (
    <div lang={lang} className="min-h-screen bg-background text-foreground">
      <main className="mx-auto flex w-full max-w-sm flex-col gap-6 px-4 pb-8 pt-10">
        <div className="flex items-center justify-between">
          <img src="/icon-512.png" alt="" className="size-10 rounded-xl" />
          <Button variant="outline" size="sm" onClick={toggleLang}>
            {lang === 'th' ? 'EN' : 'TH'}
          </Button>
        </div>

        {(view.step === 'loading' || view.step === 'redirecting') && (
          <p role="status" className="text-sm text-muted-foreground">
            {view.step === 'loading' ? ct.loading : ct.redirecting}
          </p>
        )}

        {(view.step === 'invalid' || view.step === 'untrusted') && (
          <>
            <Alert variant="destructive" className="leading-relaxed">
              {view.step === 'untrusted' ? ct.untrusted(view.host) : ct.invalid}
            </Alert>
            <Link
              href="/"
              className={cn(buttonVariants({ variant: 'outline', size: 'lg' }))}
            >
              {ct.backHome}
            </Link>
          </>
        )}

        {view.step === 'ask' && (
          <>
            <div>
              <h1 className="text-balance text-2xl font-semibold leading-tight tracking-tight">
                {ct.consentTitle}
              </h1>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                {ct.consentIntro}
              </p>
            </div>

            <ConnectedAppAccess ct={ct} />

            <dl className="flex flex-col gap-2 rounded-xl bg-muted px-4 py-3 text-sm">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="shrink-0 text-muted-foreground">
                  {ct.signedInAs}
                </dt>
                <dd className="min-w-0 break-all text-right">
                  {auth.session?.user.email}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="shrink-0 text-muted-foreground">
                  {ct.returnsTo}
                </dt>
                <dd className="min-w-0 break-all text-right">
                  {hostOf(view.details.redirect_uri)}
                </dd>
              </div>
            </dl>

            {returnTarget(view.details.redirect_uri) === 'device' && (
              <Alert role="note" className="leading-relaxed">
                {ct.consentDevice}
              </Alert>
            )}
            {failed && <Alert variant="destructive">{ct.failed}</Alert>}

            <div className="flex flex-col gap-2">
              <Button size="lg" disabled={busy} onClick={() => decide(true)}>
                {ct.allow}
              </Button>
              <Button
                variant="outline"
                size="lg"
                disabled={busy}
                onClick={() => decide(false)}
              >
                {ct.deny}
              </Button>
              <Button
                variant="ghost"
                size="lg"
                disabled={busy}
                onClick={() => auth.signOut()}
              >
                {ct.switchAccount}
              </Button>
            </div>
          </>
        )}
      </main>
    </div>
  );
};

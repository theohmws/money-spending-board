'use client';

import { useRouter } from 'next/navigation';

import { useAuthSession } from '@/hooks/useAuthSession';
import { useI18n } from '@/hooks/useI18n';
import { usePublicStats } from '@/hooks/usePublicStats';
import { useTheme } from '@/hooks/useTheme';

import { LandingPage } from './LandingPage';

const loadNothing = () => {};

// The landing page at an address of its own (/about), so that people who are
// signed in can open it too.
export const AboutPage = () => {
  const router = useRouter();
  const { t, lang, toggleLang } = useI18n();
  const { themeTokens } = useTheme();
  const { clientRef, booting, session } = useAuthSession(t, loadNothing);
  const stats = usePublicStats(clientRef, !booting);

  return (
    <div lang={lang} className="min-h-screen bg-background text-foreground">
      <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col">
        <LandingPage
          t={t}
          lang={lang}
          toggleLang={toggleLang}
          themeTokens={themeTokens}
          stats={stats}
          checkingSession={booting}
          onOpenApp={session ? () => router.push('/') : undefined}
          onGetStarted={() => router.push('/?auth=signup')}
          onSignIn={() => router.push('/?auth=signin')}
        />
      </div>
    </div>
  );
};

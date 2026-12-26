import type { Metadata } from 'next';

import { OAuthConsentPage } from '@/components/board/OAuthConsentPage';

export const metadata: Metadata = {
  title: 'เชื่อมต่อกับ Claude',
  robots: { index: false },
};

const OAuthConsent = () => <OAuthConsentPage />;

export default OAuthConsent;

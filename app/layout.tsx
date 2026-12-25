import '@/styles/global.css';

import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';

import { ServiceWorkerRegistration } from '@/components/ServiceWorkerRegistration';
import { fontPlex, fontPlexExt, fontPlexThai } from '@/fonts';
import { AppConfig } from '@/utils/AppConfig';
import { iconUrl } from '@/utils/iconUrl';
import { SITE_URL } from '@/utils/siteUrl';

// Runs before first paint so the saved theme/palette doesn't flash.
const THEME_INIT = `try{var d=document.documentElement,m=localStorage.getItem('msb_theme'),p=localStorage.getItem('msb_palette');if(m==='dark')d.classList.add('dark');if(p&&p!=='edamame')d.setAttribute('data-palette',p)}catch(e){}`;

export const viewport: Viewport = {
  themeColor: '#FBFAF4',
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: AppConfig.title,
  description: AppConfig.description,
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: AppConfig.title,
  },
  icons: {
    icon: [
      { url: iconUrl('/favicon-32x32.png'), sizes: '32x32', type: 'image/png' },
      { url: iconUrl('/favicon-16x16.png'), sizes: '16x16', type: 'image/png' },
    ],
    apple: iconUrl('/apple-touch-icon.png'),
  },
  openGraph: {
    title: AppConfig.title,
    description: AppConfig.description,
    locale: AppConfig.locale,
    siteName: AppConfig.site_name,
    images: ['/icon-512.png'],
  },
};

const RootLayout = ({ children }: { children: ReactNode }) => (
  <html
    lang={AppConfig.locale}
    className={`${fontPlexExt.variable} ${fontPlex.variable} ${fontPlexThai.variable}`}
    suppressHydrationWarning
  >
    <head>
      {/* eslint-disable-next-line react/no-danger */}
      <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
    </head>
    <body>
      <ServiceWorkerRegistration />
      {children}
    </body>
  </html>
);

export default RootLayout;

'use client';

import { useEffect, useState } from 'react';

import { CURRENT_ICON_VERSION, useUpdateCheck } from '@/hooks/useUpdateCheck';

export const canRegisterServiceWorker = () =>
  process.env.NODE_ENV === 'production' &&
  typeof navigator !== 'undefined' &&
  'serviceWorker' in navigator;

const COPY = {
  th: {
    update: 'มีเวอร์ชันใหม่ของแอป',
    reload: 'อัปเดต',
    icon: 'ไอคอนแอปมีการเปลี่ยนแปลง ลบแอปออกจากหน้าจอหลักแล้วเพิ่มใหม่เพื่อดูไอคอนใหม่',
    dismiss: 'ปิด',
  },
  en: {
    update: 'A new version of the app is available.',
    reload: 'Update',
    icon: 'The app icon has changed. Remove the app from your home screen and add it again to see it.',
    dismiss: 'Dismiss',
  },
};

const readLang = (): keyof typeof COPY => {
  try {
    return localStorage.getItem('msb_lang') === 'en' ? 'en' : 'th';
  } catch {
    return 'th';
  }
};

// An icon change can't be applied by an update (iOS keeps the home-screen
// copy), so remember the icon version this device last loaded. When a later
// load carries a different one, tell the user once to re-add the app — this
// works whether or not the old version was still open when the deploy landed.
const ICON_SEEN_KEY = 'msb_icon_seen';

const applyUpdate = async () => {
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    await reg?.update();
  } catch {
    // reload anyway
  }
  window.location.reload();
};

export const ServiceWorkerRegistration = () => {
  const [iconNoticePending, setIconNoticePending] = useState(false);
  const { outdated, iconOutdated, dismissed, dismiss } = useUpdateCheck(
    canRegisterServiceWorker()
  );

  useEffect(() => {
    try {
      const seen = localStorage.getItem(ICON_SEEN_KEY);
      // First load on this device: nothing to compare with, just record it.
      if (seen !== null && seen !== CURRENT_ICON_VERSION) {
        setIconNoticePending(true);
      }
      localStorage.setItem(ICON_SEEN_KEY, CURRENT_ICON_VERSION);
    } catch {
      // storage unavailable — the icon notice is best-effort
    }
  }, []);

  const showIcon = iconOutdated || iconNoticePending;
  const onDismiss = () => {
    setIconNoticePending(false);
    dismiss();
  };

  // Which version is live is useUpdateCheck's job. A service worker swap says
  // nothing about this page: opening the app after a deploy loads the new page
  // first and swaps the worker a moment later.
  useEffect(() => {
    if (!canRegisterServiceWorker()) {
      return;
    }

    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Registration failures (unsupported context, network error, etc.)
      // shouldn't break the app — the SW is a progressive enhancement.
    });
  }, []);

  if (!dismissed && (outdated || showIcon)) {
    const copy = COPY[readLang()];
    return (
      <div
        role="status"
        className="fixed inset-x-0 bottom-0 z-50 flex flex-wrap items-center justify-center gap-3 px-4 py-3 text-center text-[13.5px]"
        style={{ background: '#132119', color: '#EFFCF4' }}
      >
        <span>
          {[outdated && copy.update, showIcon && copy.icon]
            .filter(Boolean)
            .join(' ')}
        </span>
        {outdated && (
          <button
            type="button"
            onClick={applyUpdate}
            className="rounded-lg px-3 py-1.5 text-[12.5px] font-bold"
            style={{ background: '#EFFCF4', color: '#132119' }}
          >
            {copy.reload}
          </button>
        )}
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-lg px-3 py-1.5 text-[12.5px] font-bold underline"
        >
          {copy.dismiss}
        </button>
      </div>
    );
  }

  return null;
};

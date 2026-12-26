'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import type { Lang } from '@/utils/BoardConfig';
import { HAS_LOGGED_IN_KEY } from '@/utils/hasLoggedIn';
import type { WhatsNewRelease } from '@/utils/whatsNew';
import { RELEASES, unseenReleases, WHATS_NEW_I18N } from '@/utils/whatsNew';

export const WHATS_NEW_SEEN_KEY = 'msb_whats_new_seen';

const markSeen = () => {
  const latest = RELEASES[0]?.version;
  if (!latest) return;
  try {
    localStorage.setItem(WHATS_NEW_SEEN_KEY, latest);
  } catch {
    // storage unavailable: nothing opens by itself then either
  }
};

// The "What's new" dialog: opens by itself once after an update, and from the
// Profile page at any time. `busy` keeps it from opening by itself on top of
// something the user came for; it then waits for the next time the app opens.
export const useWhatsNew = (lang: Lang, showApp: boolean, busy: boolean) => {
  const [show, setShow] = useState(false);
  const [releases, setReleases] = useState<WhatsNewRelease[]>([]);
  const busyRef = useRef(busy);
  useEffect(() => {
    busyRef.current = busy;
  }, [busy]);

  useEffect(() => {
    if (!showApp) {
      setShow(false);
      return;
    }
    try {
      const seen = localStorage.getItem(WHATS_NEW_SEEN_KEY);
      const usedBefore = !!localStorage.getItem(HAS_LOGGED_IN_KEY);
      const unseen = unseenReleases(RELEASES, seen, usedBefore);
      if (unseen.length === 0) {
        if (seen === null) markSeen();
      } else if (!busyRef.current) {
        setReleases(unseen);
        setShow(true);
      }
    } catch {
      // storage unavailable: it would open on every visit, so don't
    }
  }, [showApp]);

  const openAll = useCallback(() => {
    setReleases(RELEASES);
    setShow(true);
  }, []);

  // Only closing counts as seen, so a reload in between shows it again.
  const close = useCallback(() => {
    markSeen();
    setShow(false);
  }, []);

  return {
    wt: WHATS_NEW_I18N[lang],
    lang,
    show,
    releases,
    hasEarlier: releases.length < RELEASES.length,
    openAll,
    close,
  };
};

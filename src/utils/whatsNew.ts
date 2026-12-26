import type { Lang } from '@/utils/BoardConfig';

import data from './whatsNew.json';

export type WhatsNewRelease = {
  version: string;
  date: string;
  notes: Record<Lang, string>[];
};

// Newest first. Add notes to "unreleased" in the JSON file, never here:
// scripts/release-whats-new.js gives them their version at release time.
export const RELEASES: WhatsNewRelease[] = data.releases;

const isNewer = (a: string, b: string) => {
  const [left, right] = [a, b].map((v) => v.split('.').map(Number));
  for (let i = 0; i < 3; i += 1) {
    const diff = (left?.[i] ?? 0) - (right?.[i] ?? 0);
    if (diff !== 0) return diff > 0;
  }
  return false;
};

// What to show on opening the app. `seen` is the version this browser last
// showed notes for; without one, someone who already used the app gets the
// latest notes and someone new gets nothing.
export const unseenReleases = (
  releases: WhatsNewRelease[],
  seen: string | null,
  usedBefore: boolean
) => {
  if (seen === null) return usedBefore ? releases.slice(0, 1) : [];
  return releases.filter(({ version }) => isNewer(version, seen));
};

export const WHATS_NEW_I18N: Record<
  Lang,
  { group: string; title: string; done: string; showAll: string }
> = {
  th: {
    group: 'เกี่ยวกับแอป',
    title: 'มีอะไรใหม่',
    done: 'เข้าใจแล้ว',
    showAll: 'ดูย้อนหลัง',
  },
  en: {
    group: 'About',
    title: 'What’s new',
    done: 'Got it',
    showAll: 'See earlier updates',
  },
};

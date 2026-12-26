// Import-free: the `mcp` Edge Function uses these defaults too.

export type CategoryId = 'needs' | 'savings' | 'wants';

export type CategoryMeta = {
  icon: string;
  color: string;
  dark: string;
};

export type CategoryMetaMap = Record<CategoryId, CategoryMeta>;

export type RatioMap = Record<CategoryId, number>;

export type Profile = {
  name: string;
  avatarColor: string;
  // Unset means the account's own photo (Google), when it has one.
  avatarSource?: 'photo' | 'color';
  monthlyIncome: string;
};

export type BadgeColorPair = { color: string; dark: string };

export type BadgeColors = {
  needsReview: BadgeColorPair;
  source: BadgeColorPair;
};

export const DEFAULT_BADGE_COLORS: BadgeColors = {
  needsReview: { color: '#C9A6F2', dark: '#4B2A6B' },
  source: { color: '#7FB3F2', dark: '#1E3A5C' },
};

export const DEFAULT_RATIOS: RatioMap = { needs: 50, savings: 20, wants: 30 };

export const DEFAULT_PROFILE: Profile = {
  name: '',
  avatarColor: '#0E8F5F',
  monthlyIncome: '',
};

export const AVATAR_COLORS = [
  '#0E8F5F',
  '#3B82F6',
  '#F59E0B',
  '#EC4899',
  '#8B5CF6',
];

export const ICON_DEFS = [
  {
    id: 'home',
    d: 'M3 9l9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z M9 21V12h6v9',
  },
  {
    id: 'cart',
    d: 'M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z M3 6h18 M16 10a4 4 0 0 1-8 0',
  },
  {
    id: 'heart',
    d: 'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.8 1-1a5.5 5.5 0 0 0 0-7.8z',
  },
  { id: 'film', d: 'M2 3h20v14H2z M8 21h8 M12 17v4' },
  { id: 'zap', d: 'M13 2 3 14h7l-1 8 11-14h-7l1-8z' },
  {
    id: 'gift',
    d: 'M20 12v10H4V12 M2 7h20v5H2z M12 22V7 M12 7c-2 0-4-1.5-4-3.5A2.5 2.5 0 0 1 12.5 1c.5 1-.5 6-.5 6z M12 7c2 0 4-1.5 4-3.5A2.5 2.5 0 0 0 11.5 1c-.5 1 .5 6 .5 6z',
  },
  { id: 'trending-up', d: 'M23 6l-9.5 9.5-5-5L1 18 M17 6h6v6' },
] as const;

export const PALETTE = [
  { color: '#F2AFC2', dark: '#7A2E42' },
  { color: '#8DC152', dark: '#28421A' },
  { color: '#F2B052', dark: '#5C3B0E' },
  { color: '#7FB3F2', dark: '#1E3A5C' },
  { color: '#C9A6F2', dark: '#4B2A6B' },
];

export const DEFAULT_CATEGORY_META: CategoryMetaMap = {
  needs: { icon: 'home', color: '#F2AFC2', dark: '#7A2E42' },
  savings: { icon: 'trending-up', color: '#8DC152', dark: '#28421A' },
  wants: { icon: 'gift', color: '#F2B052', dark: '#5C3B0E' },
};

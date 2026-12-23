import type { MoneyMapDict } from '@/utils/moneyMapI18n';

export const MONEY_MAP_CATEGORIES = [
  'bank',
  'insurance',
  'fund',
  'retirement',
  'asset',
  'digital',
  'debt',
  'contact',
] as const;
export type MoneyMapCategory = (typeof MONEY_MAP_CATEGORIES)[number];
export type MoneyMapGap = 'docs' | 'beneficiary' | 'told';

// The user-editable columns of spending_board.money_map_items.
export type MoneyMapFields = {
  category: MoneyMapCategory;
  name: string;
  detail: string;
  value: number;
  beneficiary: string;
  docs_location: string;
  todo: string;
  family_told: boolean;
};
export type MoneyMapItem = MoneyMapFields & {
  id: string;
  created_at: string;
  updated_at: string;
};

export const hasBeneficiary = (category: MoneyMapCategory) =>
  category !== 'debt' && category !== 'contact';

const requirements = (category: MoneyMapCategory): MoneyMapGap[] => {
  if (category === 'contact') return [];
  if (category === 'insurance' || category === 'retirement') {
    return ['docs', 'beneficiary', 'told'];
  }
  return ['docs', 'told'];
};

const isMissing = (item: MoneyMapFields, gap: MoneyMapGap) => {
  if (gap === 'docs') return !item.docs_location;
  if (gap === 'beneficiary') return !item.beneficiary;
  return !item.family_told;
};

export const itemGaps = (item: MoneyMapFields): MoneyMapGap[] =>
  requirements(item.category).filter((gap) => isMissing(item, gap));

// How much of what family needs to find everything is filled in. Contacts
// don't count: they help, but there's nothing to find.
export const mapScore = (items: MoneyMapFields[]) => {
  const total = items.reduce(
    (sum, item) => sum + requirements(item.category).length,
    0
  );
  const gaps = items.reduce((sum, item) => sum + itemGaps(item).length, 0);
  // Floored so it only reads 100% when nothing is missing.
  const percent = total ? Math.floor(((total - gaps) / total) * 100) : 0;
  return { percent, gaps };
};

export const netValue = (items: MoneyMapFields[]) =>
  items.reduce(
    (sum, item) =>
      sum + Number(item.value) * (item.category === 'debt' ? -1 : 1),
    0
  );

// Values here are estimates, so no satang (unlike fmtMoney).
export const fmtApproxBaht = (amount: number) => {
  const rounded = Math.round(amount);
  return `${rounded < 0 ? '−' : ''}฿${Math.abs(rounded).toLocaleString(
    'en-US'
  )}`;
};

const PHONE = /(?<!\d)0(?:[689]\d|2)[\s-]?\d{3}[\s-]?\d{4}(?!\d)/g;
const LONG_NUMBER = /\d(?:[\s-]*\d){9,}/;
const SECRET_WORD = '(?:รหัสผ่าน|รหัส\\s*atm|password|passcode|\\bpin\\b|cvv)';
// A secret word followed by an actual value. "รหัสผ่านอยู่ในตู้เซฟ" (where it
// is kept) is exactly what the user should be writing, so it passes.
const SECRET_VALUE = new RegExp(
  `${SECRET_WORD}\\s*(?:(?:[:=]|คือ)\\s*[\\x21-\\x7e]{3,}|(?:is\\s+)?(?=[\\x21-\\x7e]*\\d)[\\x21-\\x7e]{3,})`,
  'i'
);
// Twelve or more short lowercase words in a row reads as a wallet's phrase.
const SEED_PHRASE = /(?:\b[a-z]{3,8}\s+){11}[a-z]{3,8}\b/;

const arabicDigits = (text: string) =>
  text.replace(/[๐-๙]/g, (d) => String(d.charCodeAt(0) - 0x0e50));

// Catches full account/card/ID numbers and passwords before they are stored.
// Phone numbers are fine where a contact belongs; elsewhere a 10-digit number
// can't be told apart from a Thai bank account number, so it is rejected.
export const looksSensitive = (item: MoneyMapFields) => {
  const phoneOk = item.category === 'contact';
  return [
    { text: item.name, allowPhone: phoneOk },
    { text: item.detail, allowPhone: phoneOk },
    { text: item.beneficiary, allowPhone: phoneOk },
    { text: item.docs_location, allowPhone: phoneOk },
    { text: item.todo, allowPhone: true },
  ].some(({ text, allowPhone }) => {
    const digits = arabicDigits(text);
    const checked = allowPhone ? digits.replace(PHONE, ' tel ') : digits;
    return (
      LONG_NUMBER.test(checked) ||
      SECRET_VALUE.test(checked) ||
      SEED_PHRASE.test(checked)
    );
  });
};

export type MoneyMapLetter = {
  title: string;
  intro: string;
  updated: string;
  stepsTitle: string;
  steps: string[];
  note: string;
  sections: {
    id: MoneyMapCategory;
    title: string;
    items: { id: string; name: string; facts: string[]; lines: string[] }[];
  }[];
};

export const buildLetter = (
  items: MoneyMapItem[],
  mt: MoneyMapDict,
  locale: string
): MoneyMapLetter | null => {
  if (items.length === 0) return null;
  const latest = Math.max(...items.map((i) => Date.parse(i.updated_at)));
  return {
    title: mt.letterTitle,
    intro: mt.letterIntro,
    updated: mt.letterUpdated(
      new Date(latest).toLocaleDateString(locale, { dateStyle: 'long' })
    ),
    stepsTitle: mt.letterStepsTitle,
    steps: mt.letterSteps,
    note: mt.letterNote,
    sections: MONEY_MAP_CATEGORIES.map((category) => ({
      id: category,
      title: mt.categories[category],
      items: items
        .filter((item) => item.category === category)
        .map((item) => ({
          id: item.id,
          name: item.name,
          facts: [
            item.detail,
            Number(item.value) ? mt.approx(fmtApproxBaht(item.value)) : '',
          ].filter(Boolean),
          lines: [
            item.docs_location && `${mt.docsShort}: ${item.docs_location}`,
            item.beneficiary && `${mt.beneficiaryShort}: ${item.beneficiary}`,
            item.todo && `${mt.todoShort}: ${item.todo}`,
          ].filter(Boolean),
        })),
    })).filter((section) => section.items.length > 0),
  };
};

export const letterToText = (letter: MoneyMapLetter) =>
  [
    letter.title,
    letter.intro,
    letter.updated,
    '',
    `[${letter.stepsTitle}]`,
    ...letter.steps.map((step, i) => `${i + 1}. ${step}`),
    letter.note,
    ...letter.sections.flatMap((section) => [
      '',
      `[${section.title}]`,
      ...section.items.flatMap((item) => [
        `- ${[item.name, ...item.facts].join(' · ')}`,
        ...item.lines.map((line) => `  ${line}`),
      ]),
    ]),
    '',
  ].join('\n');

// Import-free: the `mcp` Edge Function uses these rules too.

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

// Fields that don't apply to a category are stored empty, so switching
// category can't leave a value behind that the user no longer sees.
export const tidyFields = (fields: MoneyMapFields): MoneyMapFields => {
  const isContact = fields.category === 'contact';
  return {
    category: fields.category,
    name: fields.name.trim(),
    detail: fields.detail.trim(),
    value: isContact ? 0 : fields.value,
    beneficiary: hasBeneficiary(fields.category)
      ? fields.beneficiary.trim()
      : '',
    docs_location: isContact ? '' : fields.docs_location.trim(),
    todo: fields.todo.trim(),
    family_told: isContact ? false : fields.family_told,
  };
};

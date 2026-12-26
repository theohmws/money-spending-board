import type { MoneyMapDict } from '@/utils/moneyMapI18n';
import type { MoneyMapCategory, MoneyMapItem } from '@/utils/moneyMapRules';
import { MONEY_MAP_CATEGORIES } from '@/utils/moneyMapRules';

export * from '@/utils/moneyMapRules';

// Values here are estimates, so no satang (unlike fmtMoney).
export const fmtApproxBaht = (amount: number) => {
  const rounded = Math.round(amount);
  return `${rounded < 0 ? '−' : ''}฿${Math.abs(rounded).toLocaleString(
    'en-US'
  )}`;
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

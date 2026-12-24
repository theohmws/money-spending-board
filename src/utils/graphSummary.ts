import type { I18nDict } from '@/utils/BoardConfig';
import { fmtMoney } from '@/utils/boardHelpers';

type Change = { name: string; selectedSpend: number; previousSpend: number };

export const fmtDiff = (diff: number) =>
  diff > 0 ? `+${fmtMoney(diff)}` : fmtMoney(diff);

// The graph page's answer in words: the selected month's total, how it
// compares with the month before, and the category that moved it most.
export const graphSummary = ({
  t,
  series,
  monthLabel,
  total,
  previousTotal,
  changes,
  isMonthOpen,
}: {
  t: I18nDict;
  series: 'income' | 'expense';
  monthLabel: string;
  total: number;
  previousTotal: number;
  changes: Change[];
  isMonthOpen: boolean;
}) => {
  const title = (series === 'expense' ? t.graphSpentTitle : t.graphIncomeTitle)
    .replace('{month}', monthLabel)
    .replace('{amount}', fmtMoney(total));

  if (previousTotal === 0) {
    return { title, details: [t.graphNoPrevious] };
  }

  const diff = total - previousTotal;
  let change = t.graphSame;
  if (diff > 0) change = t.graphMore.replace('{amount}', fmtMoney(diff));
  if (diff < 0) change = t.graphLess.replace('{amount}', fmtMoney(-diff));
  const details = [change];

  if (series === 'expense' && diff !== 0) {
    // Only a category that moved the same way as the total explains it.
    const [driver] = changes
      .map((c) => ({ name: c.name, diff: c.selectedSpend - c.previousSpend }))
      .filter((c) => c.diff * diff > 0)
      .sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff));
    if (driver) {
      details.push(
        t.graphDriver
          .replace('{name}', driver.name)
          .replace('{amount}', fmtDiff(driver.diff))
      );
    }
  }
  if (isMonthOpen) details.push(t.graphMonthOpen);
  return { title, details };
};

import { I18N } from '@/utils/BoardConfig';

import { graphSummary } from './graphSummary';

const base = {
  t: I18N.en,
  series: 'expense' as const,
  monthLabel: 'May 2024',
  total: 900,
  previousTotal: 1000,
  changes: [
    { name: 'Needs', selectedSpend: 300, previousSpend: 600 },
    { name: 'Wants', selectedSpend: 600, previousSpend: 400 },
  ],
  isMonthOpen: false,
};

describe('graphSummary', () => {
  const detailOf = (input: Parameters<typeof graphSummary>[0]) =>
    graphSummary(input).details.join(' ');

  it('names the category that explains a drop, not the biggest rise', () => {
    const detail = detailOf(base);
    expect(detail).toContain('฿100.00 less');
    expect(detail).toContain('Needs');
    expect(detail).not.toContain('Wants');
  });

  it('names the category that explains a rise', () => {
    const detail = detailOf({ ...base, total: 1200 });
    expect(detail).toContain('฿200.00 more');
    expect(detail).toContain('Wants (+฿200.00)');
  });

  it('does not compare when the month before has nothing', () => {
    expect(detailOf({ ...base, previousTotal: 0 })).toBe(
      I18N.en.graphNoPrevious
    );
  });

  it('says when the month is still running', () => {
    expect(detailOf({ ...base, isMonthOpen: true })).toContain(
      I18N.en.graphMonthOpen
    );
  });

  it('leaves categories out for income', () => {
    const detail = detailOf({ ...base, series: 'income' });
    expect(detail).toBe('฿100.00 less than the month before.');
  });
});

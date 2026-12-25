import {
  isMonth,
  likePattern,
  monthBounds,
  monthsEndingAt,
  parseBudget,
  summarizeMonth,
  type SummaryRow,
} from './board';

const rows: SummaryRow[] = [
  { type: 'income', category: null, amount: '40000', date: '2026-12-01' },
  { type: 'expense', category: 'needs', amount: '0.1', date: '2026-12-02' },
  { type: 'expense', category: 'needs', amount: 0.2, date: '2026-12-31' },
  { type: 'expense', category: 'wants', amount: 13000, date: '2026-12-05' },
  { type: 'transfer', category: null, amount: 5000, date: '2026-12-06' },
  { type: 'expense', category: 'wants', amount: 999, date: '2026-11-30' },
];

describe('months', () => {
  it('counts back across a year', () => {
    expect(monthsEndingAt('2026-01', 3)).toEqual([
      '2026-01',
      '2025-12',
      '2025-11',
    ]);
  });

  it('bounds December by the next January', () => {
    expect(monthBounds('2026-12')).toEqual({
      start: '2026-12-01',
      before: '2027-01-01',
    });
  });

  it('accepts only real YYYY-MM months', () => {
    expect(['2026-12', '2026-13', '2026-1', '2026-12-01'].map(isMonth)).toEqual(
      [true, false, false, false]
    );
  });
});

describe('parseBudget', () => {
  it('uses the board defaults when nothing is saved', () => {
    expect(parseBudget(undefined)).toEqual({
      ratios: { needs: 50, savings: 20, wants: 30 },
      monthlyIncome: 0,
    });
  });

  it('reads the saved split, zero included, and income typed as text', () => {
    expect(
      parseBudget({
        ratios: { needs: 60, savings: 40, wants: 0 },
        profile: { name: 'A', monthlyIncome: '45000' },
      })
    ).toEqual({
      ratios: { needs: 60, savings: 40, wants: 0 },
      monthlyIncome: 45000,
    });
  });
});

describe('summarizeMonth', () => {
  it('keeps transfers and other months out of the totals', () => {
    expect(summarizeMonth('2026-12', rows, parseBudget(null))).toMatchObject({
      income: 40000,
      expense: 13000.3,
      balance: 26999.7,
      transfers: 5000,
      transaction_count: 5,
    });
  });

  it('budgets from recorded income and shows overspending as negative', () => {
    const { categories } = summarizeMonth('2026-12', rows, parseBudget(null));

    expect(categories).toEqual([
      {
        category: 'needs',
        spent: 0.3,
        budget_percent: 50,
        budget: 20000,
        left: 19999.7,
      },
      {
        category: 'wants',
        spent: 13000,
        budget_percent: 30,
        budget: 12000,
        left: -1000,
      },
      {
        category: 'savings',
        spent: 0,
        budget_percent: 20,
        budget: 8000,
        left: 8000,
      },
    ]);
  });

  it('prefers the monthly income setting', () => {
    const budget = parseBudget({
      ratios: null,
      profile: { monthlyIncome: 10000 },
    });

    expect(summarizeMonth('2026-12', rows, budget).categories[0]!.budget).toBe(
      5000
    );
  });

  it('gives no budget when there is no income', () => {
    const [needs] = summarizeMonth(
      '2026-11',
      rows,
      parseBudget(null)
    ).categories;

    expect(needs).toMatchObject({ budget: null, left: null });
  });
});

describe('likePattern', () => {
  it('neutralises wildcards the user typed', () => {
    expect(likePattern(' 50%*_a ')).toBe('%50___a%');
  });
});

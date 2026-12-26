// Pure logic for the `mcp` Edge Function. Import-free like
// shortcut-transaction/payload.ts, so it runs under both Deno (index.ts) and
// jest (board.test.ts).

export const CLAUDE_SOURCE = 'claude';
export const MAX_SUMMARY_MONTHS = 24;

type CategoryId = 'needs' | 'savings' | 'wants';

export type SummaryRow = {
  type: 'expense' | 'income' | 'transfer';
  category: CategoryId | null;
  amount: number | string;
  date: string;
};

export type Budget = {
  ratios: Record<CategoryId, number>;
  monthlyIncome: number;
};

const CATEGORIES: readonly CategoryId[] = ['needs', 'wants', 'savings'];
const DEFAULT_RATIOS = { needs: 50, savings: 20, wants: 30 };

const round = (value: number) => Math.round(value * 100) / 100;

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
export const isMonth = (value: string) => MONTH.test(value);

const shiftMonth = (month: string, by: number): string => {
  const [year, m] = month.split('-').map(Number);
  return new Date(Date.UTC(year!, m! - 1 + by, 1)).toISOString().slice(0, 7);
};

// `count` months ending with `last`, newest first.
export const monthsEndingAt = (last: string, count: number): string[] =>
  Array.from({ length: count }, (_, i) => shiftMonth(last, -i));

// First day of `month` and first day of the month after it.
export const monthBounds = (month: string) => ({
  start: `${month}-01`,
  before: `${shiftMonth(month, 1)}-01`,
});

// From a board_settings row; every part can be missing for someone who never
// opened those settings. Same defaults as the board.
export const parseBudget = (
  row: { ratios: unknown; profile: unknown } | null | undefined
): Budget => {
  const saved = (row?.ratios ?? {}) as Partial<Record<CategoryId, unknown>>;
  const ratio = (id: CategoryId) => {
    const value = Number(saved[id] ?? NaN);
    return Number.isFinite(value) ? value : DEFAULT_RATIOS[id];
  };
  const income = Number(
    (row?.profile as { monthlyIncome?: unknown } | null)?.monthlyIncome ?? 0
  );
  return {
    ratios: {
      needs: ratio('needs'),
      savings: ratio('savings'),
      wants: ratio('wants'),
    },
    monthlyIncome: Number.isFinite(income) && income > 0 ? income : 0,
  };
};

// The board's own numbers (useSpendingBoard's budgetBase/categoryCards): the
// budget comes from the monthly income setting, else that month's recorded
// income, and transfers count as neither income nor expense.
export const summarizeMonth = (
  month: string,
  rows: SummaryRow[],
  budget: Budget
) => {
  const inMonth = rows.filter((row) => row.date.startsWith(month));
  const total = (test: (row: SummaryRow) => boolean) =>
    round(
      inMonth.filter(test).reduce((sum, row) => sum + Number(row.amount), 0)
    );
  const income = total((row) => row.type === 'income');
  const expense = total((row) => row.type === 'expense');
  const base = budget.monthlyIncome || income;

  return {
    month,
    income,
    expense,
    balance: round(income - expense),
    transfers: total((row) => row.type === 'transfer'),
    transaction_count: inMonth.length,
    categories: CATEGORIES.map((category) => {
      const spent = total(
        (row) => row.type === 'expense' && row.category === category
      );
      const limit =
        base > 0 ? round((base * budget.ratios[category]) / 100) : null;
      return {
        category,
        spent,
        budget_percent: budget.ratios[category],
        // null: no income is set or recorded, so there is no budget to show.
        budget: limit,
        left: limit === null ? null : round(limit - spent),
      };
    }),
  };
};

// PostgREST reads % , ( ) and * specially inside a filter; a search is plain
// text, so those are matched as "any one character" or dropped.
export const likePattern = (search: string): string =>
  `%${search
    .trim()
    .replace(/[%_*\\]/g, '_')
    .slice(0, 100)}%`;

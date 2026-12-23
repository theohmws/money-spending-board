import { act, renderHook, waitFor } from '@testing-library/react';

import { useSpendingBoard } from './useSpendingBoard';

const mockSession = {
  user: { email: 'demo@example.com', id: 'user-1' },
};

const mockAuth = {
  getSession: jest.fn().mockResolvedValue({ data: { session: mockSession } }),
  onAuthStateChange: jest.fn().mockReturnValue({
    data: { subscription: { unsubscribe: jest.fn() } },
  }),
  signOut: jest.fn().mockResolvedValue({ error: null }),
};

let transactionRows: unknown[] = [];

const mockFrom = jest.fn((table: string) => {
  if (table === 'import_category_rules') {
    return {
      select: jest.fn(() => Promise.resolve({ data: [], error: null })),
    };
  }
  if (table === 'board_settings') {
    return {
      select: jest.fn(() => ({
        maybeSingle: jest
          .fn()
          .mockImplementation(() =>
            Promise.resolve({ data: null, error: null })
          ),
      })),
      upsert: jest.fn().mockResolvedValue({ error: null }),
    };
  }
  if (table !== 'transactions') {
    return {
      select: jest.fn(() => ({
        order: jest.fn(() => Promise.resolve({ data: [], error: null })),
      })),
    };
  }
  return {
    select: jest.fn(() => ({
      order: jest.fn(() => ({
        order: jest.fn(() => ({
          range: jest.fn((from: number, to: number) =>
            Promise.resolve({
              data: transactionRows.slice(from, to + 1),
              error: null,
            })
          ),
        })),
      })),
    })),
  };
});

jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn(() => ({ auth: mockAuth, from: mockFrom })),
}));

type TxRow = {
  id: string;
  type: 'expense' | 'income';
  category: 'needs' | 'savings' | 'wants' | null;
  note: string;
  amount: number;
  date: string;
  source: string | null;
  needs_review: boolean;
};

const tx = (overrides: Partial<TxRow> & Pick<TxRow, 'id' | 'date'>): TxRow => ({
  type: 'expense',
  category: 'needs',
  note: '',
  amount: 100,
  source: null,
  needs_review: false,
  ...overrides,
});

describe('useSpendingBoard', () => {
  const originalUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const originalKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'test-key';
    mockAuth.getSession.mockResolvedValue({ data: { session: mockSession } });
    transactionRows = [];
  });

  afterEach(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = originalUrl;
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = originalKey;
  });

  const renderBoard = async () => {
    const view = renderHook(() => useSpendingBoard());
    await waitFor(() => expect(view.result.current.booting).toBe(false));
    return view;
  };

  describe('tab state', () => {
    it('defaults to the overview tab', async () => {
      const { result } = await renderBoard();

      expect(result.current.activeTab).toBe('overview');
    });

    it('switches tabs via the setter', async () => {
      const { result } = await renderBoard();

      act(() => {
        result.current.goToTab('graph');
      });

      expect(result.current.activeTab).toBe('graph');
    });

    it('goes back to the overview after signing out', async () => {
      const { result } = await renderBoard();
      act(() => result.current.goToTab('profile'));
      await act(async () => {
        await result.current.signOut();
      });
      expect(result.current.activeTab).toBe('overview');
    });

    it('does not persist tab selection across a fresh mount', async () => {
      const { result: firstResult } = await renderBoard();
      act(() => {
        firstResult.current.goToTab('graph');
      });
      expect(firstResult.current.activeTab).toBe('graph');

      const { result: secondResult } = await renderBoard();
      expect(secondResult.current.activeTab).toBe('overview');
    });
  });

  describe('categoryCards', () => {
    const card = (cards: { id: string }[], id: string) =>
      cards.find((entry) => entry.id === id);

    const renderMonth = async (rows: unknown[]) => {
      transactionRows = rows;
      const { result } = await renderBoard();
      act(() => result.current.onMonthChange('2024-01'));
      await waitFor(() => expect(result.current.loadStatus).toBe('ready'));
      return result;
    };

    const income = tx({
      id: 'in',
      date: '2024-01-01',
      type: 'income',
      category: null,
      amount: 1000,
    });

    it('orders cards like the 50/30/20 label', async () => {
      const view = await renderMonth([income]);
      expect(view.current.categoryCards.map((c) => c.id)).toEqual([
        'needs',
        'wants',
        'savings',
      ]);
    });

    it('says how much is left, or how far over budget', async () => {
      const view = await renderMonth([
        income,
        tx({ id: '1', date: '2024-01-02', category: 'needs', amount: 500 }),
        tx({ id: '2', date: '2024-01-02', category: 'wants', amount: 320.5 }),
      ]);
      const { categoryCards } = view.current;
      // Exactly on budget is not over it.
      expect(card(categoryCards, 'needs')).toMatchObject({
        isOver: false,
        statusLabel: 'เหลือ ฿0.00',
      });
      expect(card(categoryCards, 'wants')).toMatchObject({
        isOver: true,
        statusLabel: 'เกินงบ ฿20.50',
        pct: 100,
      });
    });

    it('treats savings past the target as a goal reached', async () => {
      const view = await renderMonth([
        income,
        tx({ id: '1', date: '2024-01-02', category: 'savings', amount: 300 }),
      ]);
      expect(card(view.current.categoryCards, 'savings')).toMatchObject({
        isOver: false,
        statusLabel: 'ครบเป้าแล้ว',
      });
    });

    it('asks for an income instead of inventing a budget', async () => {
      const view = await renderMonth([
        tx({ id: '1', date: '2024-01-02', category: 'needs', amount: 80 }),
      ]);
      expect(view.current.hasBudget).toBe(false);
      expect(view.current.needsIncome).toBe(true);
      expect(card(view.current.categoryCards, 'needs')).toMatchObject({
        isOver: false,
        statusLabel: '฿80.00',
      });
      expect(view.current.spentPct).toBeGreaterThan(100);
    });
  });

  describe('monthlyTotals', () => {
    it('only includes populated months, plus the selected month even when empty', async () => {
      transactionRows = [
        tx({ id: '1', date: '2024-01-15', type: 'income', amount: 500 }),
        tx({ id: '2', date: '2024-02-10', type: 'expense', amount: 200 }),
      ];
      const { result } = await renderBoard();

      act(() => {
        result.current.onMonthChange('2024-03');
      });

      const months = result.current.monthlyTotals.map((m) => m.month);
      expect(months).toEqual(['2024-01', '2024-02', '2024-03']);
      const selected = result.current.monthlyTotals.find(
        (m) => m.month === '2024-03'
      );
      expect(selected).toMatchObject({
        income: 0,
        expense: 0,
        isSelected: true,
      });
    });

    it('caps to the 6 most recent populated months', async () => {
      transactionRows = [
        '2024-01',
        '2024-02',
        '2024-03',
        '2024-04',
        '2024-05',
        '2024-06',
        '2024-07',
        '2024-08',
      ].map((month, i) =>
        tx({
          id: `tx-${i}`,
          date: `${month}-05`,
          type: 'income',
          amount: 100,
        })
      );
      const { result } = await renderBoard();

      act(() => {
        result.current.onMonthChange('2024-08');
      });

      const months = result.current.monthlyTotals.map((m) => m.month);
      expect(months).toHaveLength(6);
      expect(months).toEqual([
        '2024-03',
        '2024-04',
        '2024-05',
        '2024-06',
        '2024-07',
        '2024-08',
      ]);
    });

    it('appends the selected month even if outside the 6-month cap window', async () => {
      transactionRows = [
        '2024-01',
        '2024-02',
        '2024-03',
        '2024-04',
        '2024-05',
        '2024-06',
        '2024-07',
      ].map((month, i) =>
        tx({
          id: `tx-${i}`,
          date: `${month}-05`,
          type: 'income',
          amount: 100,
        })
      );
      const { result } = await renderBoard();

      act(() => {
        result.current.onMonthChange('2024-01');
      });

      const months = result.current.monthlyTotals.map((m) => m.month);
      expect(months).toContain('2024-01');
      expect(months).toHaveLength(7);
      expect(
        result.current.monthlyTotals.find((m) => m.month === '2024-01')
      ).toMatchObject({ isSelected: true });
    });

    it('respects a user-selected trendMonthLimit instead of the default 6', async () => {
      transactionRows = [
        '2024-01',
        '2024-02',
        '2024-03',
        '2024-04',
        '2024-05',
        '2024-06',
        '2024-07',
        '2024-08',
      ].map((month, i) =>
        tx({
          id: `tx-${i}`,
          date: `${month}-05`,
          type: 'income',
          amount: 100,
        })
      );
      const { result } = await renderBoard();

      act(() => {
        result.current.onMonthChange('2024-08');
        result.current.setTrendMonthLimit(3);
      });
      expect(result.current.monthlyTotals.map((m) => m.month)).toEqual([
        '2024-06',
        '2024-07',
        '2024-08',
      ]);

      act(() => {
        result.current.setTrendMonthLimit(12);
      });
      expect(result.current.monthlyTotals.map((m) => m.month)).toEqual([
        '2024-01',
        '2024-02',
        '2024-03',
        '2024-04',
        '2024-05',
        '2024-06',
        '2024-07',
        '2024-08',
      ]);
    });

    it('includes a per-category expense breakdown for each month', async () => {
      transactionRows = [
        tx({
          id: '1',
          date: '2024-05-10',
          type: 'expense',
          category: 'needs',
          amount: 300,
        }),
        tx({
          id: '2',
          date: '2024-05-12',
          type: 'expense',
          category: 'wants',
          amount: 50,
        }),
      ];
      const { result } = await renderBoard();

      act(() => {
        result.current.onMonthChange('2024-05');
      });

      const entry = result.current.monthlyTotals.find(
        (m) => m.month === '2024-05'
      );
      expect(entry?.categoryBreakdown).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ id: 'needs', amount: 300 }),
          expect.objectContaining({ id: 'savings', amount: 0 }),
          expect.objectContaining({ id: 'wants', amount: 50 }),
        ])
      );
    });
  });

  describe('trendSeries', () => {
    it('defaults to expense and switches via the setter', async () => {
      const { result } = await renderBoard();

      expect(result.current.trendSeries).toBe('expense');

      act(() => {
        result.current.setTrendSeries('income');
      });

      expect(result.current.trendSeries).toBe('income');
    });
  });

  describe('graphSummary', () => {
    it('compares the selected month with the one before', async () => {
      const spend = (id: string, date: string, amount: number) =>
        tx({ id, date, type: 'expense', category: 'needs', amount });
      transactionRows = [
        spend('1', '2024-05-10', 300),
        spend('2', '2024-04-10', 150),
      ];
      const { result } = await renderBoard();
      act(() => result.current.onMonthChange('2024-05'));

      expect(result.current.graphSummary.title).toContain('฿300.00');
      expect(result.current.graphSummary.details[0]).toContain('฿150.00');
    });
  });

  describe('compareRows', () => {
    it('computes selected vs. previous month spend per category', async () => {
      transactionRows = [
        tx({
          id: '1',
          date: '2024-05-10',
          type: 'expense',
          category: 'needs',
          amount: 300,
        }),
        tx({
          id: '2',
          date: '2024-04-10',
          type: 'expense',
          category: 'needs',
          amount: 150,
        }),
      ];
      const { result } = await renderBoard();

      act(() => {
        result.current.onMonthChange('2024-05');
      });

      const needsRow = result.current.compareRows.find((r) => r.id === 'needs');
      expect(needsRow).toMatchObject({
        selectedSpend: 300,
        previousSpend: 150,
      });
    });

    it('shows zero previousSpend when the previous month has no transactions', async () => {
      transactionRows = [
        tx({
          id: '1',
          date: '2024-05-10',
          type: 'expense',
          category: 'wants',
          amount: 80,
        }),
      ];
      const { result } = await renderBoard();

      act(() => {
        result.current.onMonthChange('2024-05');
      });

      const wantsRow = result.current.compareRows.find((r) => r.id === 'wants');
      expect(wantsRow).toMatchObject({ selectedSpend: 80, previousSpend: 0 });
    });

    it('handles the January -> December year rollover', async () => {
      transactionRows = [
        tx({
          id: '1',
          date: '2024-01-05',
          type: 'expense',
          category: 'savings',
          amount: 60,
        }),
        tx({
          id: '2',
          date: '2023-12-20',
          type: 'expense',
          category: 'savings',
          amount: 40,
        }),
      ];
      const { result } = await renderBoard();

      act(() => {
        result.current.onMonthChange('2024-01');
      });

      const savingsRow = result.current.compareRows.find(
        (r) => r.id === 'savings'
      );
      expect(savingsRow).toMatchObject({
        selectedSpend: 60,
        previousSpend: 40,
      });
    });
  });

  describe('transactionRows needs-review filter', () => {
    beforeEach(() => {
      transactionRows = [
        tx({
          id: 'imported-unreviewed',
          date: '2024-03-05',
          note: 'SHOPEETH BANGKOK TH',
          source: 'ktc_import',
          needs_review: true,
        }),
        tx({
          id: 'manual',
          date: '2024-03-06',
          note: 'Coffee',
          source: null,
          needs_review: false,
        }),
      ];
    });

    it('shows every row by default, tagged with needsReview/sourceLabel', async () => {
      const { result } = await renderBoard();

      act(() => {
        result.current.onMonthChange('2024-03');
      });

      expect(result.current.transactionFilter).toBe('all');
      expect(result.current.transactionRows).toHaveLength(2);

      const imported = result.current.transactionRows.find(
        (row) => row.id === 'imported-unreviewed'
      );
      expect(imported).toMatchObject({
        needsReview: true,
        sourceLabel: 'KTC',
      });

      const manual = result.current.transactionRows.find(
        (row) => row.id === 'manual'
      );
      expect(manual).toMatchObject({
        needsReview: false,
        sourceLabel: null,
      });
    });

    it('labels rows created through the iOS Shortcuts API', async () => {
      transactionRows = [
        tx({
          id: 'from-shortcut',
          date: '2024-03-07',
          note: 'Coffee',
          source: 'ios_shortcut',
          needs_review: false,
        }),
        tx({
          id: 'from-slip',
          date: '2024-03-08',
          note: 'ค่าอาหาร',
          source: 'slip_ocr',
          needs_review: true,
        }),
        tx({
          id: 'from-bbl-slip',
          date: '2024-03-09',
          note: 'บ้าน',
          source: 'slip_ocr:BBL',
          needs_review: true,
        }),
      ];
      const { result } = await renderBoard();

      act(() => {
        result.current.onMonthChange('2024-03');
      });

      const labels = Object.fromEntries(
        result.current.transactionRows.map((row) => [row.id, row.sourceLabel])
      );
      expect(labels).toEqual({
        'from-shortcut': 'Shortcut',
        'from-slip': 'สลิป',
        'from-bbl-slip': 'BBL',
      });
    });

    it('filters to only needs-review rows when switched', async () => {
      const { result } = await renderBoard();

      act(() => {
        result.current.onMonthChange('2024-03');
        result.current.setTransactionFilter('needsReview');
      });

      expect(result.current.transactionRows).toHaveLength(1);
      expect(result.current.transactionRows[0]?.id).toBe('imported-unreviewed');
    });
  });

  describe('credit-card import source picker', () => {
    it('offers KTC as the only, pre-selected source, and starting an import opens that step', async () => {
      const { result } = await renderBoard();

      expect(result.current.importSourceChoices).toEqual([
        expect.objectContaining({
          id: 'ktc',
          name: 'KTC',
          selected: true,
        }),
      ]);
      expect(result.current.importStatus).toBe('idle');

      act(() => {
        result.current.startImport();
      });

      expect(result.current.importStatus).toBe('source');
    });
  });
});

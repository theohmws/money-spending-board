import { act, renderHook } from '@testing-library/react';

import type { Transaction } from '@/utils/BoardConfig';

import { useTaxPlanner } from './useTaxPlanner';

const makeClient = (tax: unknown = null) => {
  const maybeSingle = jest
    .fn()
    .mockResolvedValue({ data: { tax }, error: null });
  const upsert = jest.fn().mockResolvedValue({ error: null });
  const client = {
    from: jest.fn(() => ({
      select: jest.fn(() => ({ maybeSingle })),
      upsert,
    })),
  };
  return { client, upsert };
};

const tx = (date: string, amount: number, type: Transaction['type']) =>
  ({
    id: date + amount,
    type,
    category: null,
    note: '',
    amount,
    date,
    source: null,
    needs_review: false,
  } as Transaction);

const TXS = [
  tx('2026-01-25', 50_000, 'income'),
  tx('2026-02-25', 50_000, 'income'),
  tx('2026-02-26', 9_999, 'expense'),
  tx('2025-12-25', 50_000, 'income'),
];

const render = (client: any, txs = TXS) =>
  renderHook(() => useTaxPlanner({ current: client }, 'user-1', txs, 'th'));

describe('useTaxPlanner', () => {
  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date('2026-12-20T00:00:00Z'));
  });

  afterEach(() => jest.useRealTimers());

  it('defaults to the current Buddhist-era year and sums that year income', () => {
    const { client } = makeClient();
    const { result } = render(client);
    expect(result.current.taxYear).toBe(2569);
    expect(result.current.autoIncomeLabel).toBe('฿100,000.00');
  });

  it('uses the income override when given', () => {
    const { client } = makeClient();
    const { result } = render(client);
    act(() => result.current.onIncomeOverrideChange('600,000'));
    // 600k - 100k - 60k = 440k -> 21,500
    expect(result.current.summary.taxLabel).toBe('฿21,500.00');
    expect(result.current.summary.bracketLabel).toBe('อยู่ขั้นภาษี 10%');
  });

  it('shows refund vs owed only once withholding is entered', () => {
    const { client } = makeClient();
    const { result } = render(client);
    act(() => result.current.onIncomeOverrideChange('600000'));
    expect(result.current.summary.showRefund).toBe(false);
    act(() => result.current.onWithheldChange('25000'));
    expect(result.current.summary.showRefund).toBe(true);
    expect(result.current.summary.refundKind).toBe('refund');
    expect(result.current.summary.refundLabel).toBe('฿3,500.00');
  });

  it('reports remaining room per deduction', () => {
    const { client } = makeClient();
    const { result } = render(client);
    act(() => result.current.onIncomeOverrideChange('1000000'));
    act(() =>
      result.current.deductionRows
        .find((r) => r.id === 'rmf')!
        .onChange('100000')
    );
    const rmf = result.current.deductionRows.find((r) => r.id === 'rmf')!;
    expect(rmf.roomLabel).toBe('฿200,000.00');
  });

  it('loads saved data and saves the current year back', async () => {
    const saved = {
      '2569': {
        deductions: { rmf: 10_000 },
        withheld: 0,
        hasNonEarningSpouse: true,
        incomeOverride: null,
      },
    };
    const { client, upsert } = makeClient(saved);
    const { result } = render(client);
    await act(async () => {
      result.current.load(client as any);
      await Promise.resolve();
    });
    expect(result.current.hasNonEarningSpouse).toBe(true);
    expect(
      result.current.deductionRows.find((r) => r.id === 'rmf')!.value
    ).toBe('10000');

    act(() => result.current.onWithheldChange('500'));
    await act(async () => {
      await result.current.saveTax();
    });
    expect(upsert).toHaveBeenCalledWith({
      user_id: 'user-1',
      tax: { '2569': { ...saved['2569'], withheld: 500 } },
    });
    expect(result.current.saveState).toBe('saved');
  });
});

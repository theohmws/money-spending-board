import { act, renderHook } from '@testing-library/react';

import type { Transaction } from '@/utils/BoardConfig';
import { readTaxDraft, writeTaxDraft } from '@/utils/taxDraft';

import { filingTaxYear, useTaxPlanner } from './useTaxPlanner';

jest.mock('@/utils/importParsers/extractPdfText', () => ({
  extractPdfText: jest.fn(),
}));
const { extractPdfText } = jest.requireMock(
  '@/utils/importParsers/extractPdfText'
);

const FORM_TEXT = [
  'ปีภาษี 2568',
  '2568 ภ.ง.ด.91',
  '( ร้อยละ 50 ของ 3. แต่ไม่เกินที่กฎหมายกำหนด) 100,000.00',
  '5. คงเหลือ (3. - 4.) 500,000.00',
  '12. ภาษีคำนวณจากเงินได้สุทธิตาม 11. 21,000.00',
  '15. หัก ü ภาษีเงินได้หัก ณ ที่จ่าย 30,000.00',
  '12. เงินสมทบกองทุนประกันสังคม 9,000.00',
  '19. ค่าซื้อหน่วยลงทุนในกองทุนรวมไทยเพื่อความยั่งยืนแบบพิเศษ (Thai ESGX) 1,000.00',
].join('\n');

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

  it('breaks the tax down by bracket with tips', () => {
    const { client } = makeClient();
    const { result } = render(client);
    act(() => result.current.onIncomeOverrideChange('600000'));
    const { brackets } = result.current;
    // net 440k: 0-150k exempt, 150k at 5%, 140k at 10%
    expect(brackets.netIncomeLabel).toBe('฿440,000');
    expect(brackets.collapsedCount).toBe(4);
    expect(brackets.rows.slice(0, 3).map((r) => r.taxLabel)).toEqual([
      '฿0',
      '฿7,500',
      '฿14,000',
    ]);
    expect(brackets.rows[0]!.rateLabel).toBe('ยกเว้น');
    expect(brackets.rows[1]!.rangeLabel).toBe('150,001 – 300,000');
    expect(brackets.rows[2]!.status).toBe('current');
    expect(brackets.rows[2]!.fillPct).toBe(70);
    expect(brackets.rows[2]!.note).toBe(
      'ใช้ไป 140,000 · เหลืออีก 60,000 ก่อนเข้าขั้น 15%'
    );
    expect(brackets.rows[7]!.rangeLabel).toBe('เกิน 5,000,000');
    expect(brackets.tips).toEqual([
      'ลดหย่อนเพิ่มทุก ฿1,000 ภาษีลด ฿100 (ขั้น 10%)',
      'ลดหย่อนเพิ่มอีก ฿140,000 จะลงไปอยู่ขั้น 5%',
    ]);
  });

  it('gives no tips while no tax is due', () => {
    const { client } = makeClient();
    const { result } = render(client);
    act(() => result.current.onIncomeOverrideChange('200000'));
    expect(result.current.brackets.tips).toEqual([]);
    expect(result.current.brackets.collapsedCount).toBe(2);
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

  it('fills the form for the year on an imported PND 91, without saving', async () => {
    extractPdfText.mockResolvedValue(FORM_TEXT);
    const { client, upsert } = makeClient();
    const { result } = render(client);
    await act(async () => {
      await result.current.importTaxForm(new File([''], 'pnd91.pdf'));
    });
    expect(result.current.taxYear).toBe(2568);
    expect(result.current.incomeOverride).toBe('600000');
    expect(result.current.withheld).toBe('30000');
    expect(
      result.current.deductionRows.find((r) => r.id === 'socialSecurity')!.value
    ).toBe('9000');
    expect(result.current.importState).toBe('done');
    expect(result.current.importMessages).toEqual([
      'นำเข้าข้อมูลจาก ภ.ง.ด.91 ปีภาษี 2568 แล้ว ตรวจตัวเลขแล้วกดบันทึก',
      'ภาษีตามแบบที่ยื่น: ฿21,000.00',
      'รายการที่ยังไม่รองรับ ต้องเช็คเอง: Thai ESGX',
    ]);
    expect(upsert).not.toHaveBeenCalled();
  });

  it('reports a password-protected PDF', async () => {
    extractPdfText.mockImplementation(async (_file: File, opts: any) => {
      opts.onPassword(() => {}, false);
      throw new Error('cancelled');
    });
    const { client } = makeClient();
    const { result } = render(client);
    await act(async () => {
      await result.current.importTaxForm(new File([''], 'x.pdf'));
    });
    expect(result.current.importState).toBe('error');
    expect(result.current.importMessages).toEqual([
      'ไฟล์นี้มีรหัสผ่าน กรุณาใช้ไฟล์ที่ไม่มีรหัสผ่าน',
    ]);
  });

  it('clears the year and can discard back to what is saved', async () => {
    const saved = {
      '2569': {
        deductions: { rmf: 10_000 },
        withheld: 500,
        hasNonEarningSpouse: false,
        incomeOverride: null,
      },
    };
    const { client } = makeClient(saved);
    const { result } = render(client);
    await act(async () => {
      result.current.load(client as any);
      await Promise.resolve();
    });
    expect(result.current.isDirty).toBe(false);
    expect(result.current.isEmpty).toBe(false);

    act(() => result.current.clearYear());
    expect(result.current.isEmpty).toBe(true);
    expect(result.current.isDirty).toBe(true);
    expect(result.current.withheld).toBe('');

    act(() => result.current.discardChanges());
    expect(result.current.isDirty).toBe(false);
    expect(result.current.withheld).toBe('500');
  });
});

describe('numbers from the public calculator', () => {
  const draft = {
    year: 2569,
    data: {
      deductions: { rmf: 20_000 },
      withheld: 5_000,
      hasNonEarningSpouse: false,
      incomeOverride: 600_000,
    },
  };

  beforeEach(() => {
    sessionStorage.clear();
    jest.useFakeTimers().setSystemTime(new Date('2027-01-15T00:00:00Z'));
  });

  afterEach(() => jest.useRealTimers());

  const renderGuest = () =>
    renderHook(() =>
      useTaxPlanner({ current: null }, undefined, [], 'th', { guest: true })
    );

  it('treats January to April as still filing last year', () => {
    expect(filingTaxYear(new Date(2027, 3, 30))).toBe(2569);
    expect(filingTaxYear(new Date(2027, 4, 1))).toBe(2570);
  });

  it('starts a guest on the year being filed and keeps a draft', () => {
    const { result, unmount } = renderGuest();
    expect(result.current.taxYear).toBe(2569);
    expect(readTaxDraft()).toBeNull();

    act(() => result.current.onIncomeOverrideChange('600000'));
    act(() => result.current.setTaxYear(2568));
    expect(result.current.incomeOverride).toBe('600000');
    expect(readTaxDraft()).toMatchObject({
      year: 2568,
      data: { incomeOverride: 600_000 },
    });

    unmount();
    expect(renderGuest().result.current.incomeOverride).toBe('600000');

    act(() => result.current.clearYear());
  });

  it('puts the draft on the tax tab unsaved, then drops it once saved', async () => {
    writeTaxDraft(draft);
    const { client, upsert } = makeClient();
    const { result } = render(client, []);
    await act(async () => result.current.load(client as any));
    expect(result.current.taxYear).toBe(2569);
    expect(result.current.incomeOverride).toBe('600000');
    expect(result.current.isDirty).toBe(true);
    expect(upsert).not.toHaveBeenCalled();

    await act(async () => result.current.saveTax());
    expect(upsert).toHaveBeenCalledWith({
      user_id: 'user-1',
      tax: { 2569: draft.data },
    });
    expect(readTaxDraft()).toBeNull();
  });

  it('never replaces a year the user already saved', async () => {
    writeTaxDraft(draft);
    const saved = { ...draft.data, incomeOverride: 900_000 };
    const { client } = makeClient({ 2569: saved });
    const { result } = render(client, []);
    await act(async () => result.current.load(client as any));
    act(() => result.current.setTaxYear(2569));
    expect(result.current.incomeOverride).toBe('900000');
    expect(readTaxDraft()).toBeNull();
  });

  it('forgets the draft on sign-out', () => {
    writeTaxDraft(draft);
    const { result } = render(makeClient().client, []);
    act(() => result.current.clear());
    expect(readTaxDraft()).toBeNull();
  });
});

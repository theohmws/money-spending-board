import type { MoneyMapFields, MoneyMapItem } from '@/utils/moneyMap';
import {
  buildLetter,
  fmtApproxBaht,
  itemGaps,
  letterToText,
  looksSensitive,
  mapScore,
  netValue,
} from '@/utils/moneyMap';
import { MONEY_MAP_I18N } from '@/utils/moneyMapI18n';

const item = (overrides: Partial<MoneyMapItem> = {}): MoneyMapItem => ({
  id: 'm-1',
  category: 'bank',
  name: 'ธนาคารกสิกรไทย',
  detail: '',
  value: 0,
  beneficiary: '',
  docs_location: '',
  todo: '',
  family_told: false,
  created_at: '2026-12-01T00:00:00Z',
  updated_at: '2026-12-01T00:00:00Z',
  ...overrides,
});

describe('score', () => {
  it('asks for a beneficiary only where one is named on the policy', () => {
    expect(itemGaps(item())).toEqual(['docs', 'told']);
    expect(itemGaps(item({ category: 'insurance' }))).toEqual([
      'docs',
      'beneficiary',
      'told',
    ]);
    expect(itemGaps(item({ category: 'contact' }))).toEqual([]);
  });

  it('counts filled-in requirements and ignores contacts', () => {
    expect(mapScore([])).toEqual({ percent: 0, gaps: 0 });
    expect(
      mapScore([
        item({ docs_location: 'ลิ้นชัก', family_told: true }),
        item({ category: 'insurance', beneficiary: 'แม่' }),
        item({ category: 'contact' }),
      ])
    ).toEqual({ percent: 60, gaps: 2 });
  });

  it('never rounds up to 100% while something is missing', () => {
    const done = item({ docs_location: 'x', family_told: true });
    const items = [...Array(150).fill(done), item({ docs_location: 'x' })];
    expect(mapScore(items)).toEqual({ percent: 99, gaps: 1 });
  });

  it('subtracts debts from the net total', () => {
    const net = netValue([
      item({ value: 1000 }),
      item({ category: 'debt', value: 2500 }),
    ]);
    expect(net).toBe(-1500);
    expect(fmtApproxBaht(net)).toBe('−฿1,500');
  });
});

describe('looksSensitive', () => {
  const check = (fields: Partial<MoneyMapFields>) =>
    looksSensitive(item(fields));

  it.each([
    'เลขบัญชี 012-3-45678-9',
    '0812345678',
    '1 2345 67890 12 3',
    '๐๑๒๓๔๕๖๗๘๙',
    'รหัสผ่าน: hunter',
    'PIN 1234',
    'password abc123',
    'รหัส ATM คือ 9876',
    'apple river stone cloud tiger house green paper light mouse chair water',
  ])('rejects %s', (detail) => {
    expect(check({ detail })).toBe(true);
  });

  it.each([
    'ออมทรัพย์ เลขลงท้าย 4821',
    'รหัสผ่านอยู่ในซองในตู้เซฟ',
    'The password is kept in the safe',
    'ทุนประกัน 1,500,000 บาท',
    'เปิดบัญชี 12/05/2561',
  ])('accepts %s', (detail) => {
    expect(check({ detail })).toBe(false);
  });

  it('accepts phone numbers only where a contact belongs', () => {
    expect(check({ todo: 'โทรหาคุณเอ 081-234-5678' })).toBe(false);
    expect(check({ todo: 'สาขา 02-123-4567' })).toBe(false);
    expect(check({ category: 'contact', detail: '0812345678' })).toBe(false);
    expect(check({ todo: 'บัญชี 012-3-45678-9' })).toBe(true);
  });
});

describe('letter', () => {
  const mt = MONEY_MAP_I18N.th;

  it('is null without items', () => {
    expect(buildLetter([], mt, 'th-TH')).toBeNull();
  });

  it('groups items by category and leaves out empty fields', () => {
    const letter = buildLetter(
      [
        item({ id: 'c', category: 'contact', name: 'คุณเอ' }),
        item({
          detail: 'เลขลงท้าย 4821',
          value: 85000,
          docs_location: 'ลิ้นชัก',
          updated_at: '2026-12-20T05:00:00Z',
        }),
      ],
      mt,
      'th-TH'
    )!;
    expect(letter.updated).toBe('อัปเดตล่าสุด 20 ธันวาคม 2569');
    expect(letter.sections.map((s) => s.id)).toEqual(['bank', 'contact']);

    const text = letterToText(letter);
    expect(text).toContain(
      '[บัญชีธนาคาร]\n- ธนาคารกสิกรไทย · เลขลงท้าย 4821 · ประมาณ ฿85,000\n  เอกสาร: ลิ้นชัก\n\n[คนที่ต้องติดต่อ]\n- คุณเอ\n'
    );
    expect(text).not.toContain('ผู้รับผลประโยชน์');
  });
});

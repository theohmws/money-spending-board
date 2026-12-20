// Reads a filed personal income tax return (ภ.ง.ด.91, and the deduction
// attachment shared with ภ.ง.ด.90) as downloaded from the Revenue
// Department's e-filing site, once its text has been extracted (see
// extractPdfText.ts). Pure, no I/O.
//
// Matches on the Thai labels, not item numbers: item numbering shifts every
// year as one-off measures come and go. Built against a real tax-year 2568
// ภ.ง.ด.91 e-filing PDF; the test fixture mirrors its layout with made-up
// numbers. Anything we can't map is reported in `unsupported` so the user
// knows to enter it by hand.

import type { DeductionId } from '@/utils/thaiTax';

export type ParsedTaxForm = {
  taxYear: number; // Buddhist era
  formType: '90' | '91';
  income: number | null;
  withheld: number | null;
  taxOnForm: number | null;
  deductions: Partial<Record<DeductionId, number>>;
  hasNonEarningSpouse: boolean;
  unsupported: string[]; // labels of items with an amount we don't model
};

const MONEY_RE = /(\d{1,3}(?:,\d{3})*\.\d{2})(?!\d)/g;
const BARE_MONEY_RE = /^\s*(\d{1,3}(?:,\d{3})*\.\d{2})\s*$/;

const toNumber = (s: string) => Number(s.replace(/,/g, ''));

// Last money amount on the line (labels contain un-decimalled numbers such
// as "60,000 บาท", which MONEY_RE ignores); if the line has none and the next
// line is nothing but an amount, the PDF put the figure on its own row.
const amountAt = (lines: string[], i: number): number | null => {
  const matches = [...(lines[i] ?? '').matchAll(MONEY_RE)];
  const last = matches[matches.length - 1];
  if (last?.[1]) return toNumber(last[1]);
  const next = (lines[i + 1] ?? '').match(BARE_MONEY_RE);
  return next?.[1] ? toNumber(next[1]) : null;
};

const findIndex = (lines: string[], test: (line: string) => boolean) =>
  lines.findIndex(test);

const amountFor = (lines: string[], test: (line: string) => boolean) => {
  const i = findIndex(lines, test);
  return i === -1 ? null : amountAt(lines, i);
};

// Deduction items mapped onto the tax tab's fields. Order matters only where
// one label contains another (life vs pension insurance, health vs
// parents' health), which the tests guard against.
const DEDUCTION_MATCHERS: [DeductionId, (line: string) => boolean][] = [
  ['parentsHealthInsurance', (l) => l.includes('เบี้ยประกันสุขภาพบิดามารดา')],
  [
    'lifeInsurance',
    (l) => /เบี้ยประกันชีวิต(?!แบบบำนาญ)/.test(l) && !l.includes('หรือ'),
  ],
  [
    'healthInsurance',
    (l) => /^\s*(\d+\.\s*)?เบี้ยประกันสุขภาพ(?!บิดา)/.test(l),
  ],
  [
    'pensionInsurance',
    (l) => /^\s*(\d+\.\s*)?เบี้ยประกันชีวิตแบบบำนาญ/.test(l),
  ],
  [
    'nationalSavingsFund',
    (l) => /^\s*\d+\.\s*เงินสะสมกองทุนการออมแห่งชาติ/.test(l),
  ],
  [
    'rmf',
    (l) => /^\s*\d+\.\s*ค่าซื้อหน่วยลงทุนในกองทุนรวมเพื่อการเลี้ยงชีพ/.test(l),
  ],
  ['ssf', (l) => /^\s*\d+\.\s*ค่าซื้อหน่วยลงทุนในกองทุนรวมเพื่อการออม/.test(l)],
  ['homeLoanInterest', (l) => /^\s*\d+\.\s*ดอกเบี้ยเงินกู้ยืม/.test(l)],
  ['socialSecurity', (l) => l.includes('เงินสมทบกองทุนประกันสังคม')],
  ['easyEReceipt', (l) => /^\s*\d+\.\s*ค่าซื้อสินค้าหรือค่าบริการ/.test(l)],
  ['thaiEsg', (l) => l.includes('(Thai ESG)')],
  [
    'newHomeConstruction',
    (l) => l.includes('ค่าจ้างก่อสร้างอาคารเพื่ออยู่อาศัย'),
  ],
  ['domesticTravel', (l) => /^\s*\d+\.\s*ค่าท่องเที่ยวภายในประเทศ/.test(l)],
  ['solarRooftop', (l) => l.includes('พลังงานแสงอาทิตย์')],
];

// Items that can carry an amount but have no field on the tax tab.
const UNSUPPORTED: [string, (line: string) => boolean][] = [
  ['Thai ESGX', (l) => l.includes('(Thai ESGX)')],
  ['อุปการะคนพิการ', (l) => l.includes('อุปการะเลี้ยงดูคนพิการ')],
  ['ค่าฝากครรภ์และค่าคลอดบุตร', (l) => l.includes('ค่าฝากครรภ์')],
  ['บริจาคพรรคการเมือง', (l) => l.includes('เงินที่บริจาคแก่พรรคการเมือง')],
  ['วิสาหกิจเพื่อสังคม', (l) => /^\s*\d+\.\s*เงินลงทุนในหุ้น/.test(l)],
  ['ค่าซื้องานศิลปะ', (l) => /^\s*\d+\.\s*ค่าซื้องานศิลปะ/.test(l)],
  ['อื่น ๆ', (l) => /^\s*\d+\.\s*อื่น ๆ/.test(l)],
];

export const parseTaxForm = (text: string): ParsedTaxForm | null => {
  const lines = text.split('\n').map((l) => l.replace(/\s+/g, ' ').trim());

  const yearLine = lines.find((l) => /ปีภาษี\s*25\d{2}/.test(l));
  const yearMatch =
    yearLine?.match(/ปีภาษี\s*(25\d{2})/) ??
    text.match(/(25\d{2})\s*ภ\.ง\.ด\.9[01]/);
  if (!yearMatch?.[1] || !/ภ\.ง\.ด\.9[01]/.test(text)) return null;

  // The deduction attachment ticks the form it belongs to ("ü ภ.ง.ด.91");
  // a ภ.ง.ด.91 also names itself in its header.
  const formType: '90' | '91' =
    !/ü\s*ภ\.ง\.ด\.90/.test(text) && /ภ\.ง\.ด\.91/.test(text) ? '91' : '90';

  // Income = what's left after the expense deduction + the expense itself;
  // both sit on labelled rows, unlike gross income whose figure the PDF
  // places on a row of its own.
  const expense = amountFor(lines, (l) => l.includes('ร้อยละ 50'));
  const afterExpense = amountFor(lines, (l) =>
    /คงเหลือ\s*\(3\.\s*-\s*4\.\)/.test(l)
  );
  const income =
    expense !== null && afterExpense !== null ? afterExpense + expense : null;

  const withheld = amountFor(lines, (l) =>
    l.includes('ภาษีเงินได้หัก ณ ที่จ่าย')
  );
  const taxOnForm = amountFor(lines, (l) => /ภาษีคำนวณจากเงินได้สุทธิ/.test(l));

  const deductions: ParsedTaxForm['deductions'] = {};
  DEDUCTION_MATCHERS.forEach(([id, test]) => {
    const amount = amountFor(lines, test);
    if (amount) deductions[id] = amount;
  });

  // Provident fund: the part up to 10,000 is a deduction, the rest shows up
  // as exempt income; the tax tab treats both as one provident-fund figure.
  const pvdUpTo10k = amountFor(lines, (l) =>
    /เงินสะสมกองทุนสำรองเลี้ยงชีพ\s*\(ส่วนที่ไม่เกิน/.test(l)
  );
  const pvdOver10kIndex = findIndex(lines, (l) =>
    /^\s*1\.\s*เงินสะสม\s*กองทุนสำรองเลี้ยงชีพ/.test(l)
  );
  const pvdOver10k =
    pvdOver10kIndex === -1
      ? null
      : amountAt(lines, pvdOver10kIndex) ??
        amountAt(lines, pvdOver10kIndex + 1);
  const gpf = amountFor(lines, (l) => /เงินสะสม\s*กบข\./.test(l));
  const pvd = (pvdUpTo10k ?? 0) + (pvdOver10k ?? 0) + (gpf ?? 0);
  if (pvd) deductions.providentFund = pvd;

  const donations = lines.reduce(
    (sum, l, i) =>
      /หัก\s*เงินบริจาค/.test(l) ? sum + (amountAt(lines, i) ?? 0) : sum,
    0
  );
  if (donations) deductions.donation = donations;

  const childCount = lines
    .filter((l) => /บุตร.*คนละ/.test(l))
    .map((l) => Number(l.match(/บาท\s*(\d+)\s*คน/)?.[1] ?? 0))
    .reduce((sum, v) => sum + v, 0);
  if (childCount) deductions.children = childCount;

  const parentsAmount = amountFor(lines, (l) =>
    l.includes('อุปการะเลี้ยงดูบิดามารดา')
  );
  if (parentsAmount) deductions.parents = Math.round(parentsAmount / 30_000);

  const spouseAmount = amountFor(lines, (l) =>
    /^\s*2\.\s*คู่สมรส\s*\(/.test(l)
  );

  const unsupported = UNSUPPORTED.filter(([, test]) => {
    const amount = amountFor(lines, test);
    return amount !== null && amount > 0;
  }).map(([label]) => label);

  return {
    taxYear: Number(yearMatch[1]),
    formType,
    income,
    withheld,
    taxOnForm,
    deductions,
    hasNonEarningSpouse: !!spouseAmount,
    unsupported,
  };
};

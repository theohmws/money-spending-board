import type { Lang } from '@/utils/BoardConfig';
import type { DeductionId } from '@/utils/thaiTax';

// Order and input kind of the deduction fields on the tax tab. 'count'
// fields take a number of people, not baht.
export const DEDUCTION_FIELDS: {
  id: Exclude<DeductionId, 'spouse'>;
  kind: 'amount' | 'count';
}[] = [
  { id: 'socialSecurity', kind: 'amount' },
  { id: 'providentFund', kind: 'amount' },
  { id: 'rmf', kind: 'amount' },
  { id: 'ssf', kind: 'amount' },
  { id: 'thaiEsg', kind: 'amount' },
  { id: 'lifeInsurance', kind: 'amount' },
  { id: 'healthInsurance', kind: 'amount' },
  { id: 'pensionInsurance', kind: 'amount' },
  { id: 'parentsHealthInsurance', kind: 'amount' },
  { id: 'nationalSavingsFund', kind: 'amount' },
  { id: 'homeLoanInterest', kind: 'amount' },
  { id: 'newHomeConstruction', kind: 'amount' },
  { id: 'solarRooftop', kind: 'amount' },
  { id: 'easyEReceipt', kind: 'amount' },
  { id: 'domesticTravel', kind: 'amount' },
  { id: 'donation', kind: 'amount' },
  { id: 'parents', kind: 'count' },
  { id: 'children', kind: 'count' },
];

// Shown up front; the rest wait behind "more deductions" until used.
export const COMMON_DEDUCTIONS: DeductionId[] = [
  'socialSecurity',
  'providentFund',
  'rmf',
  'thaiEsg',
  'lifeInsurance',
];

export type TaxDict = {
  title: string;
  yearLabel: string;
  disclaimer: string;
  rulesFallback: (year: number, rulesYear: number) => string;
  incomeTitle: string;
  incomeFromBoard: string;
  incomeOverride: string;
  incomeOverrideHint: string;
  incomeGuest: string;
  expense: string;
  personal: string;
  spouse: string;
  totalAllowances: string;
  netIncome: string;
  tax: string;
  bracket: (pct: number) => string;
  effectiveRate: (pct: string) => string;
  withheldTitle: string;
  withheldLabel: string;
  withheldHint: string;
  refund: string;
  owe: string;
  even: string;
  deductionsTitle: string;
  deductionsDesc: string;
  moreDeductions: (count: number) => string;
  roomLeft: string;
  full: string;
  people: string;
  save: string;
  saving: string;
  saved: string;
  saveError: string;
  clearYear: string;
  clearGuest: string;
  discardChanges: string;
  importButton: string;
  importReading: string;
  importDone: (form: string, year: number) => string;
  importTaxOnForm: (amount: string) => string;
  importUnsupported: (items: string) => string;
  importNotForm: string;
  importPassword: string;
  importError: string;
  bracketsTitle: string;
  bracketsDesc: (net: string) => string;
  exempt: string;
  youAreHere: string;
  rangeFrom: (lower: string) => string;
  bracketFull: (amount: string) => string;
  bracketUsed: (used: string, left: string, nextPct: number) => string;
  bracketTop: (used: string) => string;
  showAllBrackets: (count: number) => string;
  hideBrackets: string;
  colRange: string;
  colRate: string;
  colAmount: string;
  colTax: string;
  totalTax: string;
  withheldShort: string;
  tipPerThousand: (saved: string, pct: number) => string;
  tipLower: (amount: string, pct: number) => string;
  deductions: Record<Exclude<DeductionId, 'spouse'>, string>;
};

export const TAX_I18N: Record<Lang, TaxDict> = {
  th: {
    title: 'ภาษีเงินได้บุคคลธรรมดา',
    yearLabel: 'ปีภาษี',
    disclaimer:
      'เป็นการประมาณการสำหรับเงินเดือน/ค่าจ้าง (40(1), 40(2)) เท่านั้น ควรตรวจสอบกับกรมสรรพากรก่อนยื่นจริง',
    rulesFallback: (year, rulesYear) =>
      `ยังไม่มีกฎของปีภาษี ${year} ใช้กฎปี ${rulesYear} แทนไปก่อน`,
    incomeTitle: 'รายได้ทั้งปี',
    incomeFromBoard: 'รวมจากรายการรายรับในแอป',
    incomeOverride: 'ใส่รายได้เอง (ถ้าต้องการ)',
    incomeOverrideHint: 'ปล่อยว่างไว้เพื่อใช้ยอดจากแอป',
    incomeGuest: 'รายได้รวมทั้งปีก่อนหักอะไร (เงินเดือนและโบนัส)',
    expense: 'หักค่าใช้จ่าย 50% (ไม่เกิน 100,000)',
    personal: 'ลดหย่อนส่วนตัว',
    spouse: 'คู่สมรสไม่มีรายได้',
    totalAllowances: 'รวมค่าลดหย่อน',
    netIncome: 'เงินได้สุทธิ',
    tax: 'ภาษีที่ต้องเสีย',
    bracket: (pct) => `อยู่ขั้นภาษี ${pct}%`,
    effectiveRate: (pct) => `คิดเป็น ${pct}% ของรายได้`,
    withheldTitle: 'ภาษีหัก ณ ที่จ่าย',
    withheldLabel: 'ยอดที่ถูกหักไว้ทั้งปี (ดูจากใบ 50 ทวิ)',
    withheldHint: 'ใช้คำนวณว่าจะได้เงินคืนหรือต้องจ่ายเพิ่ม',
    refund: 'น่าจะได้เงินคืน',
    owe: 'ต้องจ่ายเพิ่ม',
    even: 'พอดี ไม่ต้องจ่ายเพิ่ม',
    deductionsTitle: 'ค่าลดหย่อน',
    deductionsDesc:
      'ใส่ยอดที่จ่ายหรือซื้อไปแล้วในปีนี้ แอปจะบอกว่ายังใช้สิทธิได้อีกเท่าไหร่',
    moreDeductions: (count) => `ค่าลดหย่อนอื่น ๆ อีก ${count} อย่าง`,
    roomLeft: 'ใช้สิทธิได้อีก',
    full: 'เต็มสิทธิแล้ว',
    people: 'คน',
    save: 'บันทึก',
    saving: 'กำลังบันทึก…',
    saved: 'บันทึกแล้ว',
    saveError: 'บันทึกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง',
    clearYear: 'ล้างข้อมูลปีนี้',
    clearGuest: 'ล้างตัวเลขทั้งหมด',
    discardChanges: 'ยกเลิกการแก้ไข',
    importButton: 'นำเข้าจาก ภ.ง.ด.90/91 (PDF)',
    importReading: 'กำลังอ่านไฟล์…',
    importDone: (form, year) =>
      `นำเข้าข้อมูลจาก ภ.ง.ด.${form} ปีภาษี ${year} แล้ว ตรวจตัวเลขแล้วกดบันทึก`,
    importTaxOnForm: (amount) => `ภาษีตามแบบที่ยื่น: ${amount}`,
    importUnsupported: (items) => `รายการที่ยังไม่รองรับ ต้องเช็คเอง: ${items}`,
    importNotForm:
      'ไฟล์นี้ไม่ใช่ ภ.ง.ด.90/91 จากระบบยื่นภาษีออนไลน์ของกรมสรรพากร',
    importPassword: 'ไฟล์นี้มีรหัสผ่าน กรุณาใช้ไฟล์ที่ไม่มีรหัสผ่าน',
    importError: 'อ่านไฟล์ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง',
    bracketsTitle: 'ขั้นบันไดภาษี',
    bracketsDesc: (net) => `เงินได้สุทธิ ${net} ไล่ใส่ทีละขั้น`,
    exempt: 'ยกเว้น',
    youAreHere: 'อยู่ตรงนี้',
    rangeFrom: (lower) => `เกิน ${lower}`,
    bracketFull: (amount) => `เต็มขั้น ${amount}`,
    bracketUsed: (used, left, nextPct) =>
      `ใช้ไป ${used} · เหลืออีก ${left} ก่อนเข้าขั้น ${nextPct}%`,
    bracketTop: (used) => `ใช้ไป ${used}`,
    showAllBrackets: (count) => `ดูทุกขั้น (${count} ขั้น)`,
    hideBrackets: 'ย่อ',
    colRange: 'เงินได้สุทธิ',
    colRate: 'อัตรา',
    colAmount: 'เงินในขั้น',
    colTax: 'ภาษี',
    totalTax: 'ภาษีทั้งปี',
    withheldShort: 'ถูกหัก ณ ที่จ่ายแล้ว',
    tipPerThousand: (saved, pct) =>
      `ลดหย่อนเพิ่มทุก ฿1,000 ภาษีลด ${saved} (ขั้น ${pct}%)`,
    tipLower: (amount, pct) =>
      `ลดหย่อนเพิ่มอีก ${amount} จะลงไปอยู่ขั้น ${
        pct === 0 ? 'ยกเว้นภาษี' : `${pct}%`
      }`,
    deductions: {
      socialSecurity: 'ประกันสังคม',
      providentFund: 'กองทุนสำรองเลี้ยงชีพ / กบข.',
      rmf: 'RMF',
      thaiEsg: 'Thai ESG',
      ssf: 'SSF (ซื้อภายในปี 2567)',
      easyEReceipt: 'Easy E-Receipt',
      domesticTravel: 'เที่ยวในประเทศตามมาตรการรัฐ (ยอดที่ลดหย่อนได้)',
      newHomeConstruction: 'สร้างบ้านใหม่ (ยอดที่ลดหย่อนได้)',
      lifeInsurance: 'ประกันชีวิต',
      healthInsurance: 'ประกันสุขภาพ',
      pensionInsurance: 'ประกันชีวิตแบบบำนาญ',
      parentsHealthInsurance: 'ประกันสุขภาพพ่อแม่',
      nationalSavingsFund: 'กองทุนการออมแห่งชาติ (กอช.)',
      homeLoanInterest: 'ดอกเบี้ยเงินกู้ซื้อบ้าน',
      solarRooftop: 'ติดโซลาร์เซลล์บนหลังคา',
      donation: 'เงินบริจาค',
      parents: 'พ่อแม่อายุ 60+ ที่อุปการะ',
      children: 'บุตร',
    },
  },
  en: {
    title: 'Personal income tax',
    yearLabel: 'Tax year',
    disclaimer:
      'An estimate for salary/wage income (40(1), 40(2)) only. Check with the Revenue Department before filing.',
    rulesFallback: (year, rulesYear) =>
      `No rules for tax year ${year} yet, using ${rulesYear} rules for now.`,
    incomeTitle: 'Annual income',
    incomeFromBoard: 'Total of income transactions in the app',
    incomeOverride: 'Enter income yourself (optional)',
    incomeOverrideHint: 'Leave empty to use the app total',
    incomeGuest: 'Total for the year before deductions (salary and bonus)',
    expense: 'Expense deduction 50% (max 100,000)',
    personal: 'Personal allowance',
    spouse: 'Spouse with no income',
    totalAllowances: 'Total allowances',
    netIncome: 'Net taxable income',
    tax: 'Tax due',
    bracket: (pct) => `${pct}% tax bracket`,
    effectiveRate: (pct) => `${pct}% of income`,
    withheldTitle: 'Withholding tax',
    withheldLabel: 'Withheld this year (from your 50 Tawi form)',
    withheldHint: 'Used to tell whether you get a refund or owe more',
    refund: 'Likely refund',
    owe: 'Still owe',
    even: 'Even, nothing more to pay',
    deductionsTitle: 'Deductions',
    deductionsDesc:
      'Enter what you already paid or bought this year to see how much room is left.',
    moreDeductions: (count) => `${count} more deductions`,
    roomLeft: 'Room left',
    full: 'Maxed out',
    people: 'people',
    save: 'Save',
    saving: 'Saving…',
    saved: 'Saved',
    saveError: 'Could not save. Please try again.',
    clearYear: 'Clear this year',
    clearGuest: 'Clear all numbers',
    discardChanges: 'Discard changes',
    importButton: 'Import from PND 90/91 (PDF)',
    importReading: 'Reading file…',
    importDone: (form, year) =>
      `Imported PND ${form} for tax year ${year}. Check the numbers, then save.`,
    importTaxOnForm: (amount) => `Tax on the filed form: ${amount}`,
    importUnsupported: (items) => `Not supported yet, check by hand: ${items}`,
    importNotForm:
      "This isn't a PND 90/91 from the Revenue Department's e-filing site.",
    importPassword: 'This file has a password. Please use one without.',
    importError: 'Could not read the file. Please try again.',
    bracketsTitle: 'Tax brackets',
    bracketsDesc: (net) => `Net income ${net}, filled bracket by bracket`,
    exempt: 'Exempt',
    youAreHere: 'You are here',
    rangeFrom: (lower) => `over ${lower}`,
    bracketFull: (amount) => `Full: ${amount}`,
    bracketUsed: (used, left, nextPct) =>
      `${used} used · ${left} left before the ${nextPct}% bracket`,
    bracketTop: (used) => `${used} used`,
    showAllBrackets: (count) => `Show all ${count} brackets`,
    hideBrackets: 'Show less',
    colRange: 'Net income',
    colRate: 'Rate',
    colAmount: 'In bracket',
    colTax: 'Tax',
    totalTax: 'Tax for the year',
    withheldShort: 'Already withheld',
    tipPerThousand: (saved, pct) =>
      `Every ฿1,000 more in deductions cuts tax by ${saved} (${pct}% bracket)`,
    tipLower: (amount, pct) =>
      `${amount} more in deductions puts you in the ${
        pct === 0 ? 'tax-free' : `${pct}%`
      } bracket`,
    deductions: {
      socialSecurity: 'Social security',
      providentFund: 'Provident fund / GPF',
      rmf: 'RMF',
      thaiEsg: 'Thai ESG',
      ssf: 'SSF (bought in 2024)',
      easyEReceipt: 'Easy E-Receipt',
      domesticTravel: 'Domestic travel measure (deductible amount)',
      newHomeConstruction: 'New home construction (deductible amount)',
      lifeInsurance: 'Life insurance',
      healthInsurance: 'Health insurance',
      pensionInsurance: 'Pension life insurance',
      parentsHealthInsurance: "Parents' health insurance",
      nationalSavingsFund: 'National Savings Fund',
      homeLoanInterest: 'Home loan interest',
      solarRooftop: 'Rooftop solar',
      donation: 'Donations',
      parents: 'Parents aged 60+ you support',
      children: 'Children',
    },
  },
};

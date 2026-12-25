import type { Lang } from '@/utils/BoardConfig';

// Text of the public tax calculator page (/tax).
export type TaxPageDict = {
  home: string;
  headline: (year: number) => string;
  intro: string;
  saveTitle: string;
  saveDesc: string;
  saveButton: string;
  bracketsTitle: string;
  bracketNet: string;
  bracketRate: string;
  bracketExempt: string;
  bracketAbove: (from: string) => string;
  faqTitle: string;
  faq: { q: string; a: string }[];
};

export const TAX_PAGE_I18N: Record<Lang, TaxPageDict> = {
  th: {
    home: 'หน้าแรก',
    headline: (year) => `คำนวณภาษีเงินเดือน ปีภาษี ${year}`,
    intro:
      'ใส่รายได้กับค่าลดหย่อน แล้วดูภาษีที่ต้องเสียได้ทันที ไม่ต้องสมัคร ตัวเลขที่ใส่อยู่ในเครื่องของคุณ ไม่ถูกส่งออกไปไหน',
    saveTitle: 'อยากเก็บตัวเลขนี้ไว้ไหม',
    saveDesc:
      'สมัครฟรี แล้วตัวเลขที่ใส่ไว้จะไปรอในหน้าภาษีของคุณ กดบันทึกได้เลย',
    saveButton: 'สมัครฟรีเพื่อเก็บไว้',
    bracketsTitle: 'อัตราภาษีแบบขั้นบันได',
    bracketNet: 'เงินได้สุทธิ (บาท)',
    bracketRate: 'อัตราภาษี',
    bracketExempt: 'ยกเว้น',
    bracketAbove: (from) => `${from} ขึ้นไป`,
    faqTitle: 'คำถามที่พบบ่อย',
    faq: [
      {
        q: 'ภาษีคิดอย่างไร',
        a: 'เอารายได้ทั้งปี หักค่าใช้จ่าย 50% (ไม่เกิน 100,000 บาท) แล้วหักค่าลดหย่อน ที่เหลือคือเงินได้สุทธิ จากนั้นคิดภาษีทีละขั้นตามตารางด้านบน',
      },
      {
        q: 'ดูยอดภาษีที่ถูกหักไว้จากไหน',
        a: 'ดูจากใบ 50 ทวิ ที่นายจ้างออกให้ ถ้าถูกหักไว้มากกว่าภาษีที่ต้องเสีย คุณขอเงินคืนได้ตอนยื่นแบบ',
      },
      {
        q: 'ต้องยื่นภาษีเมื่อไหร่',
        a: 'ปกติยื่นได้ตั้งแต่ 1 มกราคม ถึง 31 มีนาคมของปีถัดไป การยื่นออนไลน์อาจได้เวลาเพิ่ม ดูวันล่าสุดที่เว็บกรมสรรพากร rd.go.th',
      },
      {
        q: 'ใช้กับรายได้แบบไหนได้บ้าง',
        a: 'ใช้กับเงินเดือนและค่าจ้าง (มาตรา 40(1) และ 40(2)) ถ้ามีรายได้จากค่าเช่า การค้าขาย หรือการลงทุน ผลที่ได้จะไม่ครบ',
      },
    ],
  },
  en: {
    home: 'Home',
    headline: (year) => `Thai salary tax calculator, tax year ${year}`,
    intro:
      'Enter your income and deductions to see your tax right away. No sign-up. The numbers stay on your device and are not sent anywhere.',
    saveTitle: 'Want to keep these numbers?',
    saveDesc:
      'Sign up free and they will be waiting on your Tax tab, ready to save.',
    saveButton: 'Sign up free to keep them',
    bracketsTitle: 'Tax brackets',
    bracketNet: 'Net taxable income (baht)',
    bracketRate: 'Rate',
    bracketExempt: 'Exempt',
    bracketAbove: (from) => `${from} and above`,
    faqTitle: 'Common questions',
    faq: [
      {
        q: 'How is the tax worked out?',
        a: 'Take the year’s income, subtract 50% for expenses (up to 100,000 baht), then subtract your deductions. What remains is taxed step by step using the table above.',
      },
      {
        q: 'Where do I find the tax already withheld?',
        a: 'On the 50 Tawi certificate from your employer. If more was withheld than you owe, you can claim a refund when you file.',
      },
      {
        q: 'When do I file?',
        a: 'Normally from 1 January to 31 March of the following year. Online filing may get extra time; check the latest dates on the Revenue Department site, rd.go.th.',
      },
      {
        q: 'Which income does this cover?',
        a: 'Salary and wages (sections 40(1) and 40(2)). With rent, trading or investment income, the result will be incomplete.',
      },
    ],
  },
};

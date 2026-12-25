import type { Metadata } from 'next';

import { TaxCalculatorPage } from '@/components/board/TaxCalculatorPage';
import { LATEST_RULES_YEAR } from '@/utils/thaiTax';

const title = `คำนวณภาษีเงินได้บุคคลธรรมดา ${LATEST_RULES_YEAR} ฟรี ไม่ต้องสมัคร`;
const description = `โปรแกรมคำนวณภาษีเงินเดือน ปีภาษี ${LATEST_RULES_YEAR} ใส่รายได้และค่าลดหย่อน เห็นภาษีที่ต้องเสีย เงินคืน และสิทธิลดหย่อนที่ยังเหลือทันที`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/tax/' },
  openGraph: { title, description, url: '/tax/', images: ['/icon-512.png'] },
};

const Tax = () => <TaxCalculatorPage />;

export default Tax;

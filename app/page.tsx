import type { Metadata } from 'next';

import { BoardCard } from '@/components/board/BoardCard';

const title = 'แอปบันทึกรายรับรายจ่าย แบ่งงบ 50/30/20 | Money Spending Board';
const description =
  'จดรายรับรายจ่าย แบ่งงบ 50/30/20 นำเข้าสลิปและใบแจ้งหนี้บัตรเครดิต และคำนวณภาษีเงินได้ ใช้ฟรี';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/' },
  openGraph: { title, description, url: '/', images: ['/icon-512.png'] },
};

const Index = () => <BoardCard />;

export default Index;

import type { Metadata } from 'next';

import { AboutPage } from '@/components/board/AboutPage';

const title = 'Money Spending Board ทำอะไรได้บ้าง';
const description =
  'ดูตัวอย่างการใช้งานจริงและฟีเจอร์ทั้งหมดของ Money Spending Board แอปบันทึกรายรับรายจ่าย แบ่งงบ 50/30/20 ใช้ฟรี';

export const metadata: Metadata = {
  title,
  description,
  // The same page visitors get at the home address, so search engines should
  // list that one only.
  alternates: { canonical: '/' },
  openGraph: { title, description, url: '/about/', images: ['/icon-512.png'] },
};

const About = () => <AboutPage />;

export default About;

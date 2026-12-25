import type { Lang } from '@/utils/BoardConfig';

// Text of the Connect Claude dialog and the /oauth/consent page.
export type ConnectClaudeDict = {
  entryLabel: string;
  entryDesc: string;
  title: string;
  intro: string;
  addressLabel: string;
  copy: string;
  copied: string;
  stepsTitle: string;
  steps: string[];
  openClaude: string;
  examplesTitle: string;
  examples: string[];
  connectedTitle: string;
  connectedSince: (date: string) => string;
  disconnect: string;
  disconnectAria: (name: string) => string;
  disconnectError: string;
  canTitle: string;
  can: string[];
  cannotTitle: string;
  cannot: string[];
  consentTitle: string;
  consentIntro: string;
  consentDevice: string;
  signInNotice: string;
  signedInAs: string;
  switchAccount: string;
  returnsTo: string;
  allow: string;
  deny: string;
  loading: string;
  redirecting: string;
  invalid: string;
  failed: string;
  untrusted: (host: string) => string;
  backHome: string;
};

export const CONNECT_CLAUDE_I18N: Record<Lang, ConnectClaudeDict> = {
  th: {
    entryLabel: 'เชื่อมต่อกับ Claude',
    entryDesc: 'ถามยอดหรือจดรายการผ่านแชต Claude',
    title: 'เชื่อมต่อกับ Claude',
    intro: 'ให้ Claude ดูและจดรายการในบัญชีของคุณ ตามที่คุณสั่งในแชต',
    addressLabel: 'ที่อยู่สำหรับเชื่อมต่อ',
    copy: 'คัดลอก',
    copied: 'คัดลอกแล้ว',
    stepsTitle: 'วิธีเชื่อมต่อ',
    steps: [
      'คัดลอกที่อยู่ด้านบน',
      'เปิดหน้า Connectors ของ Claude แล้วกด Add และ Add custom connector',
      'วางที่อยู่ แล้วทำตามขั้นตอนจนกด Connect',
      'ลงชื่อเข้าใช้แอปนี้ แล้วกดอนุญาต',
    ],
    openClaude: 'เปิดหน้า Connectors ของ Claude',
    examplesTitle: 'ลองพิมพ์ใน Claude',
    examples: [
      '“เดือนนี้ใช้ไปเท่าไหร่ เกินงบไหม”',
      '“จดค่ากาแฟ 60 บาท”',
      '“3 เดือนที่ผ่านมาจ่ายค่า Grab กี่บาท”',
    ],
    connectedTitle: 'แอปที่เชื่อมต่ออยู่',
    connectedSince: (date) => `เชื่อมต่อเมื่อ ${date}`,
    disconnect: 'ยกเลิก',
    disconnectAria: (name) => `ยกเลิกการเชื่อมต่อ ${name}`,
    disconnectError: 'ยกเลิกไม่สำเร็จ ลองอีกครั้ง',
    canTitle: 'ทำได้',
    can: ['ดูรายการรับจ่าย ยอดรวม และงบของคุณ', 'เพิ่มและแก้ไขรายการ'],
    cannotTitle: 'ทำไม่ได้',
    cannot: ['ลบรายการ', 'ดูหน้าภาษีหรือแผนที่เงิน', 'เปลี่ยนการตั้งค่าของคุณ'],
    consentTitle: 'ให้ Claude เข้าถึงบัญชีนี้ไหม',
    consentIntro: 'คุณยกเลิกได้ทุกเมื่อที่หน้าโปรไฟล์',
    consentDevice:
      'คำขอนี้มาจากโปรแกรมในเครื่องนี้ เช่น Claude Code กดอนุญาตเฉพาะเมื่อคุณเพิ่งเริ่มเชื่อมต่อเอง',
    signInNotice: 'ลงชื่อเข้าใช้ก่อน แล้วค่อยเลือกว่าจะให้ Claude เชื่อมต่อไหม',
    signedInAs: 'บัญชี',
    switchAccount: 'ใช้บัญชีอื่น',
    returnsTo: 'กลับไปที่',
    allow: 'อนุญาต',
    deny: 'ไม่อนุญาต',
    loading: 'กำลังโหลด…',
    redirecting: 'กำลังกลับไปที่ Claude…',
    invalid: 'ลิงก์นี้ใช้ไม่ได้แล้ว กลับไปที่ Claude แล้วกดเชื่อมต่ออีกครั้ง',
    failed: 'ทำรายการไม่สำเร็จ ลองอีกครั้ง',
    untrusted: (host) =>
      `คำขอนี้จะส่งข้อมูลของคุณไปที่ ${host} ซึ่งไม่ใช่ Claude เราจึงไม่ให้เชื่อมต่อ`,
    backHome: 'ไปที่แอป',
  },
  en: {
    entryLabel: 'Connect Claude',
    entryDesc: 'Ask about your spending or add entries by chat',
    title: 'Connect Claude',
    intro:
      'Let Claude read and record transactions in your account, when you ask it to in a chat.',
    addressLabel: 'Connection address',
    copy: 'Copy',
    copied: 'Copied',
    stepsTitle: 'How to connect',
    steps: [
      'Copy the address above',
      'Open Connectors in Claude, press Add, then Add custom connector',
      'Paste the address and follow the steps until you press Connect',
      'Sign in to this app and press Allow',
    ],
    openClaude: 'Open Connectors in Claude',
    examplesTitle: 'Try asking Claude',
    examples: [
      '“How much have I spent this month? Am I over budget?”',
      '“Record 60 baht for coffee”',
      '“What did I spend on Grab in the last 3 months?”',
    ],
    connectedTitle: 'Connected apps',
    connectedSince: (date) => `Connected ${date}`,
    disconnect: 'Disconnect',
    disconnectAria: (name) => `Disconnect ${name}`,
    disconnectError: 'Couldn’t disconnect. Try again.',
    canTitle: 'It can',
    can: [
      'See your transactions, totals and budget',
      'Add and edit transactions',
    ],
    cannotTitle: 'It can’t',
    cannot: [
      'Delete transactions',
      'See your tax page or money map',
      'Change your settings',
    ],
    consentTitle: 'Let Claude use this account?',
    consentIntro: 'You can disconnect it at any time on your Profile page.',
    consentDevice:
      'This request comes from a program on this computer, such as Claude Code. Allow it only if you just started connecting it yourself.',
    signInNotice: 'Sign in first, then choose whether to connect Claude.',
    signedInAs: 'Account',
    switchAccount: 'Use another account',
    returnsTo: 'Returns to',
    allow: 'Allow',
    deny: 'Don’t allow',
    loading: 'Loading…',
    redirecting: 'Going back to Claude…',
    invalid:
      'This link no longer works. Go back to Claude and press Connect again.',
    failed: 'That didn’t work. Try again.',
    untrusted: (host) =>
      `This request would send your data to ${host}, which isn’t Claude, so it can’t be connected.`,
    backHome: 'Go to the app',
  },
};

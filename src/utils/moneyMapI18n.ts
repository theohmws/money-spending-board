import type { Lang } from '@/utils/BoardConfig';
import type { MoneyMapCategory, MoneyMapGap } from '@/utils/moneyMap';

export type MoneyMapDict = {
  title: string;
  intro: string;
  scoreLabel: string;
  net: string;
  count: string;
  gapCount: string;
  listTab: string;
  letterTab: string;
  search: string;
  add: string;
  edit: string;
  remove: string;
  markTold: string;
  all: string;
  complete: string;
  empty: string;
  noMatch: string;
  loading: string;
  loadError: string;
  retry: string;
  saveError: string;
  deleteError: string;
  undoError: string;
  deleted: (name: string) => string;
  undo: string;
  addTitle: string;
  editTitle: string;
  category: string;
  name: string;
  namePlaceholder: string;
  nameMissing: string;
  detail: string;
  detailPlaceholder: string;
  value: string;
  beneficiary: string;
  beneficiaryPlaceholder: string;
  docs: string;
  docsPlaceholder: string;
  todo: string;
  todoPlaceholder: string;
  told: string;
  privacyNote: string;
  sensitive: string;
  save: string;
  saving: string;
  close: string;
  docsShort: string;
  beneficiaryShort: string;
  todoShort: string;
  copyLetter: string;
  copied: string;
  copyError: string;
  downloadLetter: string;
  letterEmpty: string;
  letterPrivacy: string;
  letterTitle: string;
  letterIntro: string;
  letterUpdated: (date: string) => string;
  letterStepsTitle: string;
  letterSteps: string[];
  letterNote: string;
  approx: (amount: string) => string;
  shareTitle: string;
  shareIntro: string;
  shareLabel: string;
  sharePlaceholder: string;
  shareCreate: string;
  shareCreating: string;
  shareLinkReady: (label: string) => string;
  shareLinkNote: string;
  shareCopy: string;
  shareSend: string;
  shareMessage: string;
  shareDone: string;
  shareNobody: string;
  shareLoadError: string;
  shareError: string;
  sharePending: (date: string) => string;
  shareExpired: string;
  shareViewing: (email: string) => string;
  shareRevoke: string;
  shareRevokeConfirm: string;
  cancel: string;
  inviteTitle: string;
  inviteIntro: string;
  inviteAccept: string;
  inviteAccepting: string;
  inviteDecline: string;
  inviteInvalid: string;
  inviteError: string;
  inviteSignIn: string;
  sharedTitle: string;
  sharedName: (owner: string) => string;
  sharedOpen: string;
  sharedNote: string;
  sharedEmpty: string;
  sharedPrivacy: string;
  sharedLeave: string;
  sharedLeaveConfirm: string;
  sharedBack: string;
  categories: Record<MoneyMapCategory, string>;
  gaps: Record<MoneyMapGap, string>;
};

export const MONEY_MAP_I18N: Record<Lang, MoneyMapDict> = {
  th: {
    title: 'แผนที่เงินของฉัน',
    intro:
      'จดไว้ที่เดียวว่าเงิน ประกัน กองทุน ทรัพย์สิน และหนี้อยู่ที่ไหน แล้วสรุปเป็นจดหมายให้ครอบครัว',
    scoreLabel: 'ครอบครัวหาเจอได้',
    net: 'สุทธิโดยประมาณ',
    count: 'รายการ',
    gapCount: 'จุดที่ยังขาด',
    listTab: 'รายการของฉัน',
    letterTab: 'จดหมายถึงครอบครัว',
    search: 'ค้นหา เช่น กสิกร, ประกัน, ทอง',
    add: 'เพิ่มในแผนที่',
    edit: 'แก้ไข',
    remove: 'ลบ',
    markTold: 'บอกครอบครัวแล้ว',
    all: 'ทั้งหมด',
    complete: 'ข้อมูลครบแล้ว',
    empty: 'ยังไม่มีรายการ เริ่มจากบัญชีธนาคารที่ใช้บ่อยที่สุดก่อนก็ได้',
    noMatch: 'ไม่พบรายการที่ค้นหา',
    loading: 'กำลังโหลด…',
    loadError: 'โหลดแผนที่เงินไม่สำเร็จ กรุณาลองใหม่อีกครั้ง',
    retry: 'ลองใหม่',
    saveError: 'บันทึกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง',
    deleteError: 'ลบไม่สำเร็จ กรุณาลองใหม่อีกครั้ง',
    undoError: 'กู้คืนไม่สำเร็จ กรุณาลองใหม่อีกครั้ง',
    deleted: (name) => `ลบ “${name}” แล้ว`,
    undo: 'เลิกทำ',
    addTitle: 'เพิ่มรายการในแผนที่เงิน',
    editTitle: 'แก้ไขรายการในแผนที่เงิน',
    category: 'หมวด',
    name: 'สถาบัน / ชื่อ',
    namePlaceholder: 'เช่น ธนาคารกสิกรไทย',
    nameMissing: 'ใส่ชื่อก่อนบันทึก',
    detail: 'รายละเอียดที่ช่วยให้หาเจอ',
    detailPlaceholder: 'เช่น ออมทรัพย์ สาขาบางนา เลขลงท้าย 4821',
    value: 'มูลค่าโดยประมาณ (บาท)',
    beneficiary: 'ผู้รับผลประโยชน์ / ผู้มีสิทธิ์',
    beneficiaryPlaceholder: 'เช่น แม่ (ระบุในกรมธรรม์แล้ว)',
    docs: 'เอกสารเก็บไว้ที่ไหน',
    docsPlaceholder: 'เช่น ลิ้นชักโต๊ะทำงาน แฟ้มสีฟ้า',
    todo: 'ครอบครัวต้องทำอะไร / ติดต่อใคร',
    todoPlaceholder: 'เช่น โทรหาตัวแทนประกัน คุณเอ',
    told: 'บอกครอบครัวเรื่องนี้แล้ว',
    privacyNote:
      'อย่าจดเลขบัญชีเต็ม เลขบัตรประชาชน รหัสผ่าน PIN หรือ seed phrase จดแค่พอให้ครอบครัวรู้ว่าต้องไปหาที่ไหน',
    sensitive:
      'ดูเหมือนมีเลขบัญชีเต็ม เลขบัตร หรือรหัสผ่านอยู่ในข้อความ ใส่แค่เลขท้าย 4 ตัว หรือบอกว่าเก็บไว้ที่ไหนแทน (เบอร์โทรใส่ได้ในช่อง “ติดต่อใคร”)',
    save: 'บันทึก',
    saving: 'กำลังบันทึก…',
    close: 'ปิด',
    docsShort: 'เอกสาร',
    beneficiaryShort: 'ผู้รับผลประโยชน์',
    todoShort: 'ต้องทำ',
    copyLetter: 'คัดลอกจดหมาย',
    copied: 'คัดลอกแล้ว',
    copyError: 'คัดลอกไม่ได้ ลองดาวน์โหลดเป็นไฟล์แทน',
    downloadLetter: 'ดาวน์โหลดเป็นไฟล์',
    letterEmpty: 'เพิ่มรายการก่อน แล้วจดหมายจะสร้างให้เอง',
    letterPrivacy: 'จดหมายนี้มีข้อมูลการเงินของคุณ ส่งให้เฉพาะคนที่ไว้ใจ',
    letterTitle: 'ถึงครอบครัว',
    letterIntro: 'ถ้าวันหนึ่งฉันไม่อยู่ นี่คือที่ที่เงินและเอกสารของฉันอยู่',
    letterUpdated: (date) => `อัปเดตล่าสุด ${date}`,
    letterStepsTitle: 'เริ่มจากตรงนี้',
    letterSteps: [
      'ขอใบมรณบัตรที่สำนักงานเขตหรืออำเภอ และถ่ายสำเนาไว้หลายชุด',
      'รวบรวมเอกสารตามที่เขียนไว้ในจดหมายนี้',
      'ติดต่อบริษัทประกันและฝ่ายบุคคลของที่ทำงาน',
      'บัญชีธนาคารและที่ดินอาจต้องตั้งผู้จัดการมรดก ถามธนาคารหรือทนายว่าต้องใช้เอกสารอะไร',
      'แจ้งเจ้าหนี้ และปิดบัญชีออนไลน์ที่ไม่ใช้แล้ว',
    ],
    letterNote:
      'ขั้นตอนข้างบนเป็นแนวทางทั่วไป ควรสอบถามธนาคาร บริษัทประกัน หรือทนายอีกครั้ง',
    approx: (amount) => `ประมาณ ${amount}`,
    shareTitle: 'ให้ครอบครัวเปิดดูในแอป',
    shareIntro:
      'คนที่คุณเชิญจะเห็นจดหมายด้านล่างฉบับล่าสุดเสมอ รวมถึงมูลค่าและหนี้สิน แต่แก้ไขไม่ได้ และไม่เห็นรายรับรายจ่ายของคุณ',
    shareLabel: 'เชิญใคร',
    sharePlaceholder: 'เช่น แม่',
    shareCreate: 'สร้างลิงก์เชิญ',
    shareCreating: 'กำลังสร้าง…',
    shareLinkReady: (label) => `ลิงก์สำหรับ “${label}” พร้อมแล้ว`,
    shareLinkNote:
      'ใช้ได้คนเดียว ภายใน 7 วัน ส่งให้เจ้าตัวโดยตรง เพราะใครเปิดก่อนก็ได้สิทธิ์ดู ลิงก์นี้แสดงแค่ครั้งเดียว',
    shareCopy: 'คัดลอกลิงก์',
    shareSend: 'ส่งลิงก์',
    shareMessage: 'เปิดลิงก์นี้เพื่อดูแผนที่เงินของฉัน',
    shareDone: 'เสร็จแล้ว',
    shareNobody: 'ยังไม่มีใครดูได้นอกจากคุณ',
    shareLoadError: 'โหลดรายชื่อคนที่ดูได้ไม่สำเร็จ',
    shareError: 'ทำรายการไม่สำเร็จ กรุณาลองใหม่อีกครั้ง',
    sharePending: (date) => `ยังไม่เปิดลิงก์ · ใช้ได้ถึง ${date}`,
    shareExpired: 'ลิงก์หมดอายุแล้ว',
    shareViewing: (email) => `ดูได้อยู่ · ${email}`,
    shareRevoke: 'ยกเลิกสิทธิ์',
    shareRevokeConfirm: 'ยืนยันยกเลิก',
    cancel: 'เก็บไว้',
    inviteTitle: 'มีคนชวนคุณดูแผนที่เงิน',
    inviteIntro: 'เมื่อกดเปิดดู คนที่ชวนจะเห็นอีเมลที่คุณใช้เข้าสู่ระบบ',
    inviteAccept: 'เปิดดู',
    inviteAccepting: 'กำลังเปิด…',
    inviteDecline: 'ไม่ใช่ตอนนี้',
    inviteInvalid:
      'ลิงก์เชิญนี้ใช้ไม่ได้แล้ว อาจหมดอายุ ถูกยกเลิก หรือมีคนใช้ไปแล้ว ขอลิงก์ใหม่จากคนที่ชวนคุณ',
    inviteError: 'เปิดลิงก์เชิญไม่สำเร็จ กรุณาลองใหม่อีกครั้ง',
    inviteSignIn:
      'มีคนชวนคุณดูแผนที่เงิน เข้าสู่ระบบก่อนเพื่อเปิดดู ถ้ายังไม่มีบัญชี สมัครได้ฟรี',
    sharedTitle: 'แผนที่เงินที่แชร์กับคุณ',
    sharedName: (owner) => `แผนที่เงินของ ${owner}`,
    sharedOpen: 'เปิดดู',
    sharedNote: 'ดูได้อย่างเดียว เจ้าของแก้ไขเมื่อไหร่ ที่นี่จะอัปเดตตาม',
    sharedEmpty: 'ยังไม่มีรายการให้ดู หรือเจ้าของยกเลิกสิทธิ์แล้ว',
    sharedPrivacy: 'มีข้อมูลการเงินของเจ้าของ อย่าส่งต่อให้คนอื่น',
    sharedLeave: 'เลิกดูแผนที่นี้',
    sharedLeaveConfirm: 'ยืนยันเลิกดู',
    sharedBack: 'กลับไปแผนที่เงิน',
    categories: {
      bank: 'บัญชีธนาคาร',
      insurance: 'ประกันชีวิต / สุขภาพ',
      fund: 'กองทุน / หุ้น',
      retirement: 'กองทุนสำรองฯ / ประกันสังคม',
      asset: 'บ้าน ที่ดิน รถ ทอง',
      digital: 'บัญชีออนไลน์ / คริปโต',
      debt: 'หนี้สิน',
      contact: 'คนที่ต้องติดต่อ',
    },
    gaps: {
      docs: 'ยังไม่ระบุที่เก็บเอกสาร',
      beneficiary: 'ยังไม่ระบุผู้รับผลประโยชน์',
      told: 'ครอบครัวยังไม่รู้',
    },
  },
  en: {
    title: 'My money map',
    intro:
      'Note in one place where your money, insurance, funds, assets and debts are, then turn it into a letter for your family.',
    scoreLabel: 'Findable by family',
    net: 'Approx. net',
    count: 'Items',
    gapCount: 'Gaps left',
    listTab: 'My items',
    letterTab: 'Family letter',
    search: 'Search, e.g. bank, insurance, gold',
    add: 'Add to map',
    edit: 'Edit',
    remove: 'Delete',
    markTold: 'Family told',
    all: 'All',
    complete: 'Complete',
    empty: 'Nothing here yet. Your main bank account is a good place to start.',
    noMatch: 'No matching items',
    loading: 'Loading…',
    loadError: 'Could not load your money map. Please try again.',
    retry: 'Try again',
    saveError: 'Could not save. Please try again.',
    deleteError: 'Could not delete. Please try again.',
    undoError: 'Could not restore the item. Please try again.',
    deleted: (name) => `Deleted “${name}”`,
    undo: 'Undo',
    addTitle: 'Add to money map',
    editTitle: 'Edit money map item',
    category: 'Category',
    name: 'Institution / name',
    namePlaceholder: 'e.g. Kasikornbank',
    nameMissing: 'Enter a name before saving',
    detail: 'Details that help find it',
    detailPlaceholder: 'e.g. Savings, Bang Na branch, ends in 4821',
    value: 'Approximate value (baht)',
    beneficiary: 'Beneficiary / who is entitled',
    beneficiaryPlaceholder: 'e.g. Mum (named in the policy)',
    docs: 'Where the documents are',
    docsPlaceholder: 'e.g. Desk drawer, blue folder',
    todo: 'What family should do / who to contact',
    todoPlaceholder: 'e.g. Call the insurance agent',
    told: 'Family knows about this',
    privacyNote:
      'Don’t write full account numbers, ID numbers, passwords, PINs or seed phrases. Just enough for family to know where to look.',
    sensitive:
      'This looks like it contains a full account number, ID number or password. Use the last 4 digits, or say where it is kept. (Phone numbers can go under “who to contact”.)',
    save: 'Save',
    saving: 'Saving…',
    close: 'Close',
    docsShort: 'Documents',
    beneficiaryShort: 'Beneficiary',
    todoShort: 'To do',
    copyLetter: 'Copy letter',
    copied: 'Copied',
    copyError: 'Could not copy. Try downloading it instead.',
    downloadLetter: 'Download file',
    letterEmpty: 'Add an item first and the letter writes itself.',
    letterPrivacy:
      'This letter contains your financial details. Send it only to people you trust.',
    letterTitle: 'To my family',
    letterIntro:
      'If one day I’m not here, this is where my money and documents are.',
    letterUpdated: (date) => `Last updated ${date}`,
    letterStepsTitle: 'Start here',
    letterSteps: [
      'Get the death certificate from the district office and make several copies.',
      'Gather the documents listed in this letter.',
      'Contact the insurers and my employer’s HR department.',
      'Bank accounts and land may need a court-appointed estate administrator. Ask the bank or a lawyer which documents are needed.',
      'Tell creditors, and close online accounts no longer in use.',
    ],
    letterNote:
      'These steps are general guidance. Check with the bank, insurer or a lawyer.',
    approx: (amount) => `about ${amount}`,
    shareTitle: 'Let family view it in the app',
    shareIntro:
      'People you invite always see the latest version of the letter below, including values and debts. They can’t change it, and they don’t see your income or spending.',
    shareLabel: 'Who to invite',
    sharePlaceholder: 'e.g. Mum',
    shareCreate: 'Create invite link',
    shareCreating: 'Creating…',
    shareLinkReady: (label) => `The link for “${label}” is ready`,
    shareLinkNote:
      'Works for one person, for 7 days. Send it to them directly: whoever opens it first gets access. This link is only shown once.',
    shareCopy: 'Copy link',
    shareSend: 'Send link',
    shareMessage: 'Open this link to see my money map',
    shareDone: 'Done',
    shareNobody: 'Nobody can see it but you.',
    shareLoadError: 'Could not load the list of people who can view it.',
    shareError: 'That didn’t work. Please try again.',
    sharePending: (date) => `Not opened yet · valid until ${date}`,
    shareExpired: 'Link expired',
    shareViewing: (email) => `Can view · ${email}`,
    shareRevoke: 'Remove access',
    shareRevokeConfirm: 'Confirm removal',
    cancel: 'Keep',
    inviteTitle: 'You’re invited to view a money map',
    inviteIntro:
      'When you open it, the person who invited you will see the email you sign in with.',
    inviteAccept: 'Open it',
    inviteAccepting: 'Opening…',
    inviteDecline: 'Not now',
    inviteInvalid:
      'This invite link no longer works. It may have expired, been cancelled or been used already. Ask the person who invited you for a new one.',
    inviteError: 'Could not open the invite. Please try again.',
    inviteSignIn:
      'You’re invited to view a money map. Sign in to open it, or sign up for free if you don’t have an account.',
    sharedTitle: 'Shared with you',
    sharedName: (owner) => `${owner}’s money map`,
    sharedOpen: 'Open',
    sharedNote: 'View only. It updates whenever the owner changes it.',
    sharedEmpty: 'There is nothing to see yet, or the owner removed access.',
    sharedPrivacy:
      'This contains the owner’s financial details. Don’t pass it on.',
    sharedLeave: 'Stop viewing this map',
    sharedLeaveConfirm: 'Confirm, stop viewing',
    sharedBack: 'Back to money map',
    categories: {
      bank: 'Bank accounts',
      insurance: 'Life / health insurance',
      fund: 'Funds / shares',
      retirement: 'Provident fund / social security',
      asset: 'Home, land, car, gold',
      digital: 'Online accounts / crypto',
      debt: 'Debts',
      contact: 'People to contact',
    },
    gaps: {
      docs: 'Document location missing',
      beneficiary: 'Beneficiary missing',
      told: 'Family not told',
    },
  },
};

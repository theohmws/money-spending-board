export type Lang = 'th' | 'en';
export type Theme = 'light' | 'dark';

// Tinysoy UI soybean palettes; each ships in light and dark (see global.css).
export const PALETTES = ['edamame', 'kuromame', 'dry', 'thuanao'] as const;
export type Palette = (typeof PALETTES)[number];
export type TxType = 'expense' | 'income' | 'transfer';
export type CategoryId = 'needs' | 'savings' | 'wants';

export type Group = {
  id: CategoryId;
  color: string;
  dark: string;
};

export type CategoryMeta = {
  icon: string;
  color: string;
  dark: string;
};

export type CategoryMetaMap = Record<CategoryId, CategoryMeta>;
export type RatioMap = Record<CategoryId, number>;

export type Profile = {
  name: string;
  avatarColor: string;
  // Unset means the account's own photo (Google), when it has one.
  avatarSource?: 'photo' | 'color';
  monthlyIncome: string;
};

export type Transaction = {
  id: string;
  type: TxType;
  category: CategoryId | null;
  note: string;
  amount: number;
  date: string;
  // null = manually entered. A non-null value (e.g. 'ktc_import') marks the
  // row as having come from a statement import.
  source: string | null;
  // true for an imported row the user hasn't cleaned up in the preview
  // step yet; always false for a manually-entered row.
  needs_review: boolean;
  // The slip photo's creation timestamp, set only by the Shortcuts slip
  // upload. Lets the iPhone that took the photo reopen it (see
  // `slipShortcutUrl`); meaningless on any other device.
  slip_ref?: string | null;
  // Name of the device that uploaded the slip. null on older rows, which
  // therefore can't be tied to one device.
  slip_device?: string | null;
};

// Name of the companion Shortcut (finds the photo by `slip_ref`, shows it)
// that the user creates once on their iPhone.
export const SLIP_VIEWER_SHORTCUT = 'Open Slip';

export type ImportCategoryRule = {
  id: string;
  keyword: string;
  category: CategoryId;
};

export type ApiToken = {
  id: string;
  name: string;
  token_prefix: string;
  created_at: string;
  last_used_at: string | null;
};

export type BadgeColorPair = { color: string; dark: string };
export type BadgeColors = {
  needsReview: BadgeColorPair;
  source: BadgeColorPair;
};

export const DEFAULT_BADGE_COLORS: BadgeColors = {
  needsReview: { color: '#C9A6F2', dark: '#4B2A6B' },
  source: { color: '#7FB3F2', dark: '#1E3A5C' },
};

export type ParsedImportRow = {
  // Present only once the row has been matched into the local transactions
  // array; absent for a freshly-parsed row.
  key: string;
  date: string;
  description: string;
  amount: number;
  category: CategoryId;
  included: boolean;
  edited: boolean;
  possibleDuplicate: boolean;
};

export const GROUPS: Group[] = [
  { id: 'needs', color: '#F2AFC2', dark: '#7A2E42' },
  { id: 'savings', color: '#8DC152', dark: '#28421A' },
  { id: 'wants', color: '#F2B052', dark: '#5C3B0E' },
];

export const DEFAULT_RATIOS: RatioMap = { needs: 50, savings: 20, wants: 30 };

export const DEFAULT_PROFILE: Profile = {
  name: '',
  avatarColor: '#0E8F5F',
  monthlyIncome: '',
};

export const AVATAR_COLORS = [
  '#0E8F5F',
  '#3B82F6',
  '#F59E0B',
  '#EC4899',
  '#8B5CF6',
];

export const ICON_DEFS = [
  {
    id: 'home',
    d: 'M3 9l9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z M9 21V12h6v9',
  },
  {
    id: 'cart',
    d: 'M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z M3 6h18 M16 10a4 4 0 0 1-8 0',
  },
  {
    id: 'heart',
    d: 'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.8 1-1a5.5 5.5 0 0 0 0-7.8z',
  },
  { id: 'film', d: 'M2 3h20v14H2z M8 21h8 M12 17v4' },
  { id: 'zap', d: 'M13 2 3 14h7l-1 8 11-14h-7l1-8z' },
  {
    id: 'gift',
    d: 'M20 12v10H4V12 M2 7h20v5H2z M12 22V7 M12 7c-2 0-4-1.5-4-3.5A2.5 2.5 0 0 1 12.5 1c.5 1-.5 6-.5 6z M12 7c2 0 4-1.5 4-3.5A2.5 2.5 0 0 0 11.5 1c-.5 1 .5 6 .5 6z',
  },
  { id: 'trending-up', d: 'M23 6l-9.5 9.5-5-5L1 18 M17 6h6v6' },
] as const;

export const ICON_MAP: Record<string, string> = Object.fromEntries(
  ICON_DEFS.map((icon) => [icon.id, icon.d])
);

export const PALETTE = [
  { color: '#F2AFC2', dark: '#7A2E42' },
  { color: '#8DC152', dark: '#28421A' },
  { color: '#F2B052', dark: '#5C3B0E' },
  { color: '#7FB3F2', dark: '#1E3A5C' },
  { color: '#C9A6F2', dark: '#4B2A6B' },
];

export const DEFAULT_CATEGORY_META: CategoryMetaMap = {
  needs: { icon: 'home', color: '#F2AFC2', dark: '#7A2E42' },
  savings: { icon: 'trending-up', color: '#8DC152', dark: '#28421A' },
  wants: { icon: 'gift', color: '#F2B052', dark: '#5C3B0E' },
};

export const CAT_NAMES: Record<CategoryId, Record<Lang, string>> = {
  needs: { th: 'จำเป็น', en: 'Needs' },
  savings: { th: 'เงินออม', en: 'Savings' },
  wants: { th: 'ต้องการ', en: 'Wants' },
};

export const CAT_ITEMS: Record<CategoryId, Record<Lang, string[]>> = {
  needs: {
    th: ['ที่อยู่อาศัย', 'ค่าน้ำค่าไฟ', 'ของใช้ในบ้าน', 'การเดินทาง'],
    en: ['Housing', 'Utilities', 'Groceries', 'Transport'],
  },
  savings: {
    th: ['ออมอัตโนมัติ', 'ลงทุน', 'ชำระหนี้'],
    en: ['Auto-save', 'Invest', 'Pay off debt'],
  },
  wants: {
    th: ['ท่องเที่ยว', 'ช้อปปิ้ง', 'บันเทิง'],
    en: ['Travel', 'Shopping', 'Entertainment'],
  },
};

export type I18nDict = {
  loadingLabel: string;
  configMissing: string;
  welcomeBack: string;
  createBoard: string;
  signInSubtitle: string;
  signUpSubtitle: string;
  email: string;
  password: string;
  signIn: string;
  signUp: string;
  pleaseWait: string;
  toggleToSignUp: string;
  toggleToSignIn: string;
  footerAuth: string;
  landingTagline: string;
  landingHeadline: string;
  landingSubhead: string;
  landingGetStarted: string;
  landingSignIn: string;
  landingTaxLink: string;
  landingDemoTitle: string;
  landingDemoNote: string;
  landingDemoPlay: string;
  landingDemoPause: string;
  landingDemoScenes: { title: string; desc: string }[];
  landingFeaturesTitle: string;
  landingStatUsers: string;
  landingStatTransactions: string;
  landingFeatures: {
    icon: string;
    title: string;
    desc: string;
    pill?: string;
  }[];
  signOut: string;
  available: string;
  income: string;
  spent: string;
  editRatio: string;
  ruleTitle: string;
  budgetTitle: string;
  budgetLeft: string;
  overBudget: string;
  savingsLeft: string;
  savingsDone: string;
  noBudgetHint: string;
  setIncomeBtn: string;
  mainNavLabel: string;
  monthLabel: string;
  previousMonth: string;
  nextMonth: string;
  language: string;
  ruleBody: string;
  gotIt: string;
  recentActivity: string;
  today: string;
  yesterday: string;
  noTransactionsYet: string;
  noTransactionsHint: string;
  addTransaction: string;
  editTransaction: string;
  expense: string;
  transfer: string;
  amount: string;
  category: string;
  note: string;
  date: string;
  saveTransactionBtn: string;
  updateTransactionBtn: string;
  adjustSplit: string;
  splitDesc: string;
  total: string;
  saveSplit: string;
  categoryIconsColors: string;
  categoryIconsDesc: string;
  saveCategories: string;
  profileTitle: string;
  editProfile: string;
  addYourName: string;
  namePlaceholder: string;
  incomePlaceholder: string;
  notSet: string;
  avatarColor: string;
  profilePicture: string;
  googlePhoto: string;
  moneyGroup: string;
  dataGroup: string;
  displayGroup: string;
  name: string;
  monthlyIncome: string;
  monthlyIncomeHint: string;
  splitRatio: string;
  needsWantsSavings: string;
  edit: string;
  categories: string;
  appearance: string;
  light: string;
  dark: string;
  deleteLabel: string;
  closeLabel: string;
  paletteLabel: string;
  paletteNames: Record<Palette, string>;
  saveProfileBtn: string;
  enterEmailPassword: string;
  authFailed: string;
  continueWithProvider: string;
  authDividerOr: string;
  overviewTab: string;
  graphTab: string;
  taxTab: string;
  moneyMapEntryLabel: string;
  moneyMapEntryDesc: string;
  monthsUnit: string;
  graphSpentTitle: string;
  graphIncomeTitle: string;
  graphMore: string;
  graphLess: string;
  graphSame: string;
  graphDriver: string;
  graphMonthOpen: string;
  graphNoPrevious: string;
  graphTapHint: string;
  graphRangeLabel: string;
  graphVsPrevious: string;
  offlineBanner: string;
  saveTransactionError: string;
  savingLabel: string;
  amountRequired: string;
  transactionDeleted: string;
  undoLabel: string;
  undoDeleteError: string;
  loadError: string;
  notePlaceholder: string;
  pickDateLabel: string;
  importShortLabel: string;
  needsReviewCount: string;
  reviewAllDone: string;
  reviewNowLabel: string;
  showAllLabel: string;
  markReviewedLabel: string;
  retryLabel: string;
  deleteTransactionError: string;
  importSettingsEntryLabel: string;
  importSettingsEntryDesc: string;
  importSourceStepTitle: string;
  importSourceKtcLabel: string;
  importChooseFileBtn: string;
  importParsing: string;
  importParseError: string;
  importParseErrorDetailLabel: string;
  importPasswordTitle: string;
  importPasswordLabel: string;
  importPasswordSubmit: string;
  importPasswordCancel: string;
  importPasswordError: string;
  importPreviewTitle: string;
  importPreviewEmpty: string;
  importPreviewSkippedNote: string;
  importRowDate: string;
  importRowDescription: string;
  importRowCategory: string;
  importRowAmount: string;
  importDuplicateWarning: string;
  importConfirmBtn: string;
  importCancelBtn: string;
  importSaveError: string;
  needsReviewBadgeAriaSuffix: string;
  importedBadgeLabel: string;
  importSettingsTitle: string;
  categoryRulesTitle: string;
  categoryRulesDesc: string;
  categoryRuleKeywordPlaceholder: string;
  addRuleBtn: string;
  removeRuleAria: string;
  ownNamesTitle: string;
  ownNamesDesc: string;
  ownNamesPlaceholder: string;
  badgeColorsTitle: string;
  needsReviewColorLabel: string;
  sourceColorLabel: string;
  saveImportSettingsBtn: string;
  categoryRuleSaveError: string;
  categoryRuleDeleteError: string;
  boardSettingsSaveError: string;
  profileSaveError: string;
  ratiosSaveError: string;
  categoryMetaSaveError: string;
  apiTokensEntryLabel: string;
  apiTokensEntryDesc: string;
  exportCsvEntryLabel: string;
  exportCsvEntryDesc: string;
  exportCsvBtn: string;
  exportCsvEmpty: string;
  csvHeaderDate: string;
  csvHeaderType: string;
  csvHeaderSource: string;
  csvHeaderNeedsReview: string;
  csvYes: string;
  csvNo: string;
  apiTokensTitle: string;
  apiTokensDesc: string;
  apiEndpointLabel: string;
  apiTokenNamePlaceholder: string;
  apiTokenCreateBtn: string;
  apiTokenRevealTitle: string;
  apiTokenRevealHint: string;
  apiTokenCopyBtn: string;
  apiTokenCopiedLabel: string;
  apiTokenDoneBtn: string;
  apiTokenRevokeAria: string;
  apiTokenNeverUsed: string;
  apiTokenLastUsed: string;
  apiTokensEmpty: string;
  apiTokenSaveError: string;
  apiTokenDeleteError: string;
  apiUsageTitle: string;
  apiUsageStep1: string;
  apiUsageStep2: string;
  apiUsageStep3: string;
  apiUsageUpdateHint: string;
  shortcutBadgeLabel: string;
  slipBadgeLabel: string;
  openSlipLabel: string;
  apiUsageSlipViewer: string;
  deviceCodeLabel: string;
  deviceCodePlaceholder: string;
  deviceCodeHint: string;
};

export const I18N: Record<Lang, I18nDict> = {
  th: {
    loadingLabel: 'กำลังโหลด…',
    configMissing:
      'ยังไม่ได้ตั้งค่าโปรเจกต์ Supabase — กรุณาตั้งค่า NEXT_PUBLIC_SUPABASE_URL และ NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY แล้วสร้างแอปใหม่',
    welcomeBack: 'ยินดีต้อนรับกลับ',
    createBoard: 'สร้างบอร์ดของคุณ',
    signInSubtitle: 'เข้าสู่ระบบเพื่อดูรายรับรายจ่ายของคุณ',
    signUpSubtitle: 'สมัครสมาชิกเพื่อเริ่มติดตามรายจ่าย',
    email: 'อีเมล',
    password: 'รหัสผ่าน',
    signIn: 'เข้าสู่ระบบ',
    signUp: 'สมัครสมาชิก',
    pleaseWait: 'กรุณารอสักครู่…',
    toggleToSignUp: 'ยังไม่มีบัญชี? สมัครสมาชิก',
    toggleToSignIn: 'มีบัญชีแล้ว? เข้าสู่ระบบ',
    footerAuth: 'บอร์ดการเงินส่วนตัว · ปลอดภัยด้วย Supabase Auth',
    landingTagline: 'Money Spending Board',
    landingHeadline: 'รู้ทุกบาทที่ใช้ ในที่เดียว',
    landingSubhead:
      'บอร์ดบันทึกรายรับรายจ่ายส่วนตัว แบ่งงบตามหลัก 50/30/20 ดูแนวโน้มการใช้จ่าย และนำเข้ารายการจากสลิปหรือใบแจ้งหนี้บัตรเครดิตได้ในไม่กี่ขั้นตอน',
    landingGetStarted: 'เริ่มใช้งานฟรี',
    landingSignIn: 'เข้าสู่ระบบ',
    landingTaxLink: 'ลองคำนวณภาษีฟรี ไม่ต้องสมัคร',
    landingDemoTitle: 'ดูตัวอย่างการใช้งานจริง',
    landingDemoNote: 'หน้าจอเดียวกับในแอป ใส่ข้อมูลสมมติไว้ให้ดู',
    landingDemoPlay: 'เล่น',
    landingDemoPause: 'หยุด',
    landingDemoScenes: [
      {
        title: 'จดรายจ่าย',
        desc: 'กดปุ่ม + ใส่จำนวนเงิน เลือกหมวด แล้วบันทึก',
      },
      {
        title: 'เห็นงบที่เหลือทันที',
        desc: 'แต่ละหมวดบอกว่าเหลือเท่าไร ถ้าเกินงบจะขึ้นเป็นสีแดง',
      },
      {
        title: 'สลิปเข้าบอร์ดเอง',
        desc: 'ส่งสลิปจาก iPhone ด้วย Shortcuts แล้วกดยืนยันครั้งเดียว',
      },
    ],
    landingFeaturesTitle: 'ฟีเจอร์ทั้งหมด',
    landingStatUsers: 'ผู้ใช้งาน',
    landingStatTransactions: 'รายการที่บันทึกแล้ว',
    landingFeatures: [
      {
        icon: '📝',
        title: 'บันทึกรายรับรายจ่าย',
        desc: 'เพิ่ม แก้ไข และลบรายการได้ทุกเมื่อ แยกตามหมวดหมู่และเดือน',
      },
      {
        icon: '🧮',
        title: 'แบ่งงบ 50/30/20',
        desc: 'แบ่งเป็นจำเป็น ออม และอยากได้ ปรับสัดส่วนเองได้ตามรายได้ของคุณ',
      },
      {
        icon: '📊',
        title: 'กราฟแนวโน้มและเปรียบเทียบ',
        desc: 'ดูการใช้จ่ายย้อนหลังหลายเดือน และเทียบเดือนนี้กับเดือนก่อนแต่ละหมวด',
      },
      {
        icon: '💳',
        title: 'นำเข้าใบแจ้งหนี้บัตรเครดิต',
        desc: 'อ่านไฟล์ PDF ในเบราว์เซอร์ของคุณเอง แล้วจัดหมวดอัตโนมัติจากกฎที่ตั้งไว้',
        pill: 'รองรับเฉพาะ KTC',
      },
      {
        icon: '📱',
        title: 'iOS Shortcuts และสลิปธนาคาร',
        desc: 'ส่งรายการเข้าบอร์ดอัตโนมัติจากสลิป K PLUS, Bangkok Bank หรือ TTB Touch ผ่านโทเคน API',
        pill: 'รองรับ K PLUS, BBL และ TTB',
      },
      {
        icon: '🌐',
        title: 'ไทย / อังกฤษ และติดตั้งเป็นแอป',
        desc: 'สลับภาษา โหมดสว่าง/มืด และติดตั้ง PWA ใช้เปิดดูได้แม้ออฟไลน์',
      },
      {
        icon: '🔒',
        title: 'ปลอดภัยและเป็นส่วนตัว',
        desc: 'ล็อกอินด้วยอีเมลหรือ Google ข้อมูลของคุณเห็นได้เฉพาะคุณเท่านั้น',
      },
    ],
    signOut: 'ออกจากระบบ',
    available: 'คงเหลือ',
    income: 'รายรับ',
    spent: 'ใช้ไปแล้ว',
    editRatio: 'แก้ไขสัดส่วน',
    ruleTitle: 'กฎ 50/30/20',
    budgetTitle: 'แบ่งงบ',
    budgetLeft: 'เหลือ',
    overBudget: 'เกินงบ',
    savingsLeft: 'ออมอีก',
    savingsDone: 'ครบเป้าแล้ว',
    noBudgetHint: 'ใส่รายรับต่อเดือน เพื่อคำนวณงบแต่ละหมวด',
    setIncomeBtn: 'ใส่รายรับ',
    mainNavLabel: 'เมนูหลัก',
    monthLabel: 'เดือน',
    previousMonth: 'เดือนก่อนหน้า',
    nextMonth: 'เดือนถัดไป',
    language: 'ภาษา',
    ruleBody:
      'แนวทางการจัดงบประมาณอย่างง่าย: 50% ของรายรับสำหรับสิ่งจำเป็น (ที่อยู่อาศัย ค่าน้ำค่าไฟ ของใช้ในบ้าน) 30% สำหรับสิ่งที่ต้องการ (ความบันเทิง ท่องเที่ยว ช้อปปิ้ง) และ 20% สำหรับเงินออม (ชำระหนี้ ลงทุน เงินสำรองฉุกเฉิน) ปรับสัดส่วนของคุณเองได้ตลอดผ่าน “แก้ไขสัดส่วน”',
    gotIt: 'เข้าใจแล้ว',
    recentActivity: 'กิจกรรมล่าสุด',
    today: 'วันนี้',
    yesterday: 'เมื่อวาน',
    noTransactionsYet: 'ยังไม่มีรายการ',
    noTransactionsHint: 'บันทึกรายจ่ายแรกของคุณด้านล่าง',
    addTransaction: 'เพิ่มรายการ',
    editTransaction: 'แก้ไขรายการ',
    expense: 'รายจ่าย',
    transfer: 'ย้ายเงิน',
    amount: 'จำนวนเงิน',
    category: 'หมวดหมู่',
    note: 'บันทึกช่วยจำ',
    date: 'วันที่',
    saveTransactionBtn: 'บันทึกรายการ',
    updateTransactionBtn: 'บันทึกการแก้ไข',
    adjustSplit: 'ปรับสัดส่วนของคุณ',
    splitDesc:
      'กำหนดสัดส่วนรายเดือนของคุณเองแทนค่าเริ่มต้น 50/30/20 — ต้องรวมกันได้ 100%',
    total: 'รวม',
    saveSplit: 'บันทึกสัดส่วน',
    categoryIconsColors: 'ไอคอนและสีของหมวดหมู่',
    categoryIconsDesc: 'เลือกไอคอนและสีให้แต่ละหมวดหมู่งบประมาณของคุณ',
    saveCategories: 'บันทึกหมวดหมู่',
    profileTitle: 'โปรไฟล์',
    editProfile: 'แก้ไขโปรไฟล์',
    addYourName: 'ใส่ชื่อของคุณ',
    namePlaceholder: 'ชื่อที่อยากให้แสดง',
    incomePlaceholder: 'เช่น 30,000',
    notSet: 'ยังไม่ได้ใส่',
    avatarColor: 'สีรูปโปรไฟล์',
    profilePicture: 'รูปโปรไฟล์',
    googlePhoto: 'รูปจาก Google',
    moneyGroup: 'เงินของฉัน',
    dataGroup: 'ข้อมูลและการเชื่อมต่อ',
    displayGroup: 'การแสดงผล',
    name: 'ชื่อ',
    monthlyIncome: 'รายรับต่อเดือน',
    monthlyIncomeHint:
      'ใช้คำนวณงบประมาณ 50/30/20 ของคุณ เว้นว่างไว้เพื่อใช้รายรับจริงที่บันทึกไว้เดือนนี้',
    splitRatio: 'สัดส่วนการแบ่ง',
    needsWantsSavings: 'จำเป็น/ต้องการ/เงินออม',
    edit: 'แก้ไข',
    categories: 'หมวดหมู่',
    appearance: 'ธีม',
    light: 'สว่าง',
    dark: 'มืด',
    deleteLabel: 'ลบรายการ',
    closeLabel: 'ปิด',
    paletteLabel: 'สีธีม',
    paletteNames: {
      edamame: 'เอดามาเมะ',
      kuromame: 'คุโรมาเมะ',
      dry: 'ถั่วแห้ง',
      thuanao: 'ถั่วเน่า',
    },
    saveProfileBtn: 'บันทึกโปรไฟล์',
    enterEmailPassword: 'กรุณากรอกอีเมลและรหัสผ่าน',
    continueWithProvider: 'ดำเนินการต่อด้วย {provider}',
    authDividerOr: 'หรือ',
    authFailed: 'การเข้าสู่ระบบล้มเหลว',
    overviewTab: 'ภาพรวม',
    graphTab: 'กราฟ',
    taxTab: 'ภาษี',
    moneyMapEntryLabel: 'แผนที่เงินของฉัน',
    moneyMapEntryDesc: 'จดว่าเงินและเอกสารอยู่ที่ไหน ไว้ให้ครอบครัว',
    monthsUnit: 'เดือน',
    graphSpentTitle: '{month} ใช้ไป {amount}',
    graphIncomeTitle: '{month} มีรายรับ {amount}',
    graphMore: 'มากกว่าเดือนก่อนหน้า {amount}',
    graphLess: 'น้อยกว่าเดือนก่อนหน้า {amount}',
    graphSame: 'เท่ากับเดือนก่อนหน้า',
    graphDriver: 'หลัก ๆ มาจาก{name} ({amount})',
    graphMonthOpen: '(เดือนนี้ยังไม่จบ)',
    graphNoPrevious: 'เดือนก่อนหน้าไม่มีรายการให้เทียบ',
    graphTapHint: 'แตะเดือนเพื่อดูรายละเอียด',
    graphRangeLabel: 'ช่วงเวลาที่แสดง',
    graphVsPrevious: 'เทียบเดือนก่อน',
    offlineBanner:
      'ออฟไลน์อยู่ — การเปลี่ยนแปลงจะไม่ถูกบันทึกจนกว่าจะกลับมาออนไลน์',
    savingLabel: 'กำลังบันทึก…',
    amountRequired: 'ใส่จำนวนเงินก่อนบันทึก',
    transactionDeleted: 'ลบ “{note}” แล้ว',
    undoLabel: 'เลิกทำ',
    undoDeleteError: 'กู้คืนรายการไม่สำเร็จ กรุณาลองใหม่อีกครั้ง',
    pickDateLabel: 'เลือกวัน',
    notePlaceholder: 'เช่น ค่ากาแฟ (ไม่ใส่ก็ได้)',
    importShortLabel: 'นำเข้า PDF',
    needsReviewCount: 'รอตรวจสอบ {n} รายการ',
    reviewAllDone: 'ตรวจครบแล้ว',
    reviewNowLabel: 'ตรวจเลย',
    showAllLabel: 'ดูทั้งหมด',
    markReviewedLabel: 'ถูกต้อง',
    loadError: 'โหลดรายการไม่สำเร็จ ข้อมูลของคุณยังอยู่ ลองโหลดใหม่อีกครั้ง',
    retryLabel: 'ลองใหม่',
    saveTransactionError: 'บันทึกรายการไม่สำเร็จ กรุณาลองใหม่อีกครั้ง',
    deleteTransactionError: 'ลบรายการไม่สำเร็จ กรุณาลองใหม่อีกครั้ง',
    importSettingsEntryLabel: 'ตั้งค่าการนำเข้า',
    importSettingsEntryDesc: 'คำที่ใช้เดาหมวดหมู่ และสีของป้ายกำกับ',
    importSourceStepTitle: 'เลือกธนาคาร',
    importSourceKtcLabel: 'KTC',
    importChooseFileBtn: 'เลือกไฟล์ PDF',
    importParsing: 'กำลังอ่านไฟล์…',
    importParseError:
      'อ่านไฟล์ไม่สำเร็จ กรุณาตรวจสอบว่าเป็นใบแจ้งยอดบัตรเครดิต KTC',
    importParseErrorDetailLabel: 'รายละเอียดทางเทคนิค (แคปหน้าจอนี้ส่งมาได้)',
    importPasswordTitle: 'ไฟล์นี้มีรหัสผ่าน',
    importPasswordLabel: 'รหัสผ่าน PDF',
    importPasswordSubmit: 'เปิดไฟล์',
    importPasswordCancel: 'ยกเลิก',
    importPasswordError: 'รหัสผ่านไม่ถูกต้อง กรุณาลองใหม่',
    importPreviewTitle: 'ตรวจสอบรายการก่อนนำเข้า',
    importPreviewEmpty: 'ไม่พบรายการในไฟล์นี้',
    importPreviewSkippedNote: 'มี {n} บรรทัดที่ไม่รู้จัก จึงไม่ได้แสดงไว้',
    importRowDate: 'วันที่',
    importRowDescription: 'รายการ',
    importRowCategory: 'หมวดหมู่',
    importRowAmount: 'จำนวนเงิน',
    importDuplicateWarning: 'อาจซ้ำกับรายการที่มีอยู่แล้ว',
    importConfirmBtn: 'นำเข้ารายการที่เลือก',
    importCancelBtn: 'ยกเลิก',
    importSaveError: 'นำเข้ารายการไม่สำเร็จ กรุณาลองใหม่อีกครั้ง',
    needsReviewBadgeAriaSuffix: 'รอตรวจสอบ',
    importedBadgeLabel: 'นำเข้า',
    importSettingsTitle: 'ตั้งค่าการนำเข้า',
    categoryRulesTitle: 'คำสำหรับเดาหมวดหมู่',
    categoryRulesDesc:
      'เมื่อคำอธิบายรายการมีคำนี้ จะเดาหมวดหมู่ให้อัตโนมัติตอนนำเข้า',
    categoryRuleKeywordPlaceholder: 'เช่น STARBUCKS',
    addRuleBtn: 'เพิ่ม',
    removeRuleAria: 'ลบคำนี้',
    ownNamesTitle: 'ชื่อของฉัน',
    ownNamesDesc:
      'ใช้ตรวจสลิปโอนเงินจาก Shortcut: ถ้าผู้รับเป็นชื่อเหล่านี้ จะบันทึกเป็น “ย้ายเงิน” แทนรายจ่าย ใส่ได้หลายชื่อ (ไทย/อังกฤษ) คั่นด้วยจุลภาค',
    ownNamesPlaceholder: 'สมชาย ใจดี, Somchai Jaidee',
    badgeColorsTitle: 'สีของป้ายกำกับ',
    needsReviewColorLabel: 'แถบ "รอตรวจสอบ"',
    sourceColorLabel: 'ป้าย "นำเข้า"',
    saveImportSettingsBtn: 'บันทึกการตั้งค่า',
    categoryRuleSaveError: 'บันทึกคำไม่สำเร็จ กรุณาลองใหม่อีกครั้ง',
    categoryRuleDeleteError: 'ลบคำไม่สำเร็จ กรุณาลองใหม่อีกครั้ง',
    boardSettingsSaveError: 'บันทึกสีไม่สำเร็จ กรุณาลองใหม่อีกครั้ง',
    profileSaveError: 'บันทึกโปรไฟล์ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง',
    ratiosSaveError: 'บันทึกสัดส่วนไม่สำเร็จ กรุณาลองใหม่อีกครั้ง',
    categoryMetaSaveError: 'บันทึกหมวดหมู่ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง',
    apiTokensEntryLabel: 'iOS Shortcuts / API',
    apiTokensEntryDesc: 'โทเคนสำหรับเพิ่มหรือแก้ไขรายการจากคำสั่งลัด',
    exportCsvEntryLabel: 'ส่งออกเป็น CSV',
    exportCsvEntryDesc:
      'ดาวน์โหลดทุกรายการ เปิดใน Excel หรือ Google Sheets ได้',
    exportCsvBtn: 'ดาวน์โหลด',
    exportCsvEmpty: 'ยังไม่มีรายการให้ส่งออก',
    csvHeaderDate: 'วันที่',
    csvHeaderType: 'ประเภท',
    csvHeaderSource: 'ที่มา',
    csvHeaderNeedsReview: 'รอตรวจสอบ',
    csvYes: 'ใช่',
    csvNo: 'ไม่',
    apiTokensTitle: 'iOS Shortcuts / API',
    apiTokensDesc:
      'สร้างโทเคนเพื่อให้คำสั่งลัด (Shortcuts) บน iPhone เพิ่มหรือแก้ไขรายการได้โดยไม่ต้องเปิดแอป เก็บโทเคนเป็นความลับ — ใครมีโทเคนก็เขียนรายการในบอร์ดของคุณได้',
    apiEndpointLabel: 'URL ของ API',
    apiTokenNamePlaceholder: 'ชื่อโทเคน เช่น iPhone',
    apiTokenCreateBtn: 'สร้าง',
    apiTokenRevealTitle: 'โทเคนใหม่ของคุณ',
    apiTokenRevealHint:
      'คัดลอกตอนนี้ — จะไม่แสดงอีก ใส่ไว้ใน header Authorization เป็น "Bearer <โทเคน>"',
    apiTokenCopyBtn: 'คัดลอก',
    apiTokenCopiedLabel: 'คัดลอกแล้ว',
    apiTokenDoneBtn: 'เสร็จแล้ว',
    apiTokenRevokeAria: 'ยกเลิกโทเคน',
    apiTokenNeverUsed: 'ยังไม่เคยใช้',
    apiTokenLastUsed: 'ใช้ล่าสุด',
    apiTokensEmpty: 'ยังไม่มีโทเคน',
    apiTokenSaveError: 'สร้างโทเคนไม่สำเร็จ กรุณาลองใหม่อีกครั้ง',
    apiTokenDeleteError: 'ยกเลิกโทเคนไม่สำเร็จ กรุณาลองใหม่อีกครั้ง',
    apiUsageTitle: 'วิธีใช้ใน Shortcuts',
    apiUsageStep1:
      'เพิ่มการทำงาน "รับเนื้อหาของ URL" ใส่ URL ด้านบน และตั้ง Method เป็น POST',
    apiUsageStep2: 'Headers → Authorization: Bearer <โทเคน>',
    apiUsageStep3: 'เนื้อหาคำขอ (Request Body) เป็น JSON เช่น',
    apiUsageUpdateHint:
      'ต้องมีแค่ amount ส่วนช่องอื่นไม่บังคับ ถ้าใส่ id จะเป็นการแก้ไขรายการเดิมแทน โดยเปลี่ยนเฉพาะช่องที่ส่งมา:',
    shortcutBadgeLabel: 'Shortcut',
    slipBadgeLabel: 'สลิป',
    openSlipLabel: 'เปิดรูปสลิป',
    apiUsageSlipViewer: `เปิดรูปสลิปจากรายการ: สร้าง Shortcut ชื่อ "${SLIP_VIEWER_SHORTCUT}" ที่รับข้อความ → ค้นหารูปภาพที่ "วันที่สร้าง" ตรงกับข้อความนั้น → แสดงผล (Quick Look) ปุ่มจะแสดงเฉพาะบน iPhone และใช้ได้เฉพาะเครื่องที่เก็บรูปสลิปไว้ — ใส่ฟิลด์ "device" (รหัสอุปกรณ์) ในคำขอ Upload Bank Slip ด้วย`,
    deviceCodeLabel: 'รหัสอุปกรณ์เครื่องนี้',
    deviceCodePlaceholder: 'เช่น 1761370000-482913',
    deviceCodeHint:
      'ใน Shortcut Upload Bank Slip: ดึงไฟล์ device-code.txt จาก “ในเครื่อง iPhone” (ไม่ใช่ iCloud Drive ไม่งั้นทุกเครื่องจะได้รหัสเดียวกัน) ถ้ายังไม่มี ให้สร้างข้อความ “วันที่ปัจจุบัน (Unix) - เลขสุ่ม” แล้วบันทึกเป็นไฟล์นั้น จากนั้นส่งรหัสเป็นฟิลด์ "device" และนำรหัสเดียวกันมาวางที่นี่ ปุ่มเปิดรูปสลิปจะแสดงเฉพาะเครื่องที่รหัสตรงกัน (เก็บไว้ในเบราว์เซอร์นี้เท่านั้น)',
  },
  en: {
    loadingLabel: 'Loading…',
    configMissing:
      'No Supabase project configured — set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY and rebuild the app.',
    welcomeBack: 'Welcome back',
    createBoard: 'Create your board',
    signInSubtitle: 'Sign in to see your spending.',
    signUpSubtitle: 'Sign up to start tracking your spending.',
    email: 'Email',
    password: 'Password',
    signIn: 'Sign in',
    signUp: 'Sign up',
    pleaseWait: 'Please wait…',
    toggleToSignUp: 'Don’t have an account? Sign up',
    toggleToSignIn: 'Have an account? Sign in',
    footerAuth: 'Personal spending board · secured by Supabase Auth',
    landingTagline: 'Money Spending Board',
    landingHeadline: 'Every baht you spend, in one place',
    landingSubhead:
      'A personal income and expense board with a 50/30/20 budget split, spending trends, and quick imports from bank slips and credit-card statements.',
    landingGetStarted: 'Get started free',
    landingSignIn: 'Sign in',
    landingTaxLink: 'Try the free tax calculator, no sign-up',
    landingDemoTitle: 'See it in use',
    landingDemoNote: 'The same screens as the app, filled with made-up data',
    landingDemoPlay: 'Play',
    landingDemoPause: 'Pause',
    landingDemoScenes: [
      {
        title: 'Write down an expense',
        desc: 'Tap +, enter the amount, pick a category and save.',
      },
      {
        title: 'See what’s left right away',
        desc: 'Each category shows what’s left, and turns red once you go over.',
      },
      {
        title: 'Bank slips add themselves',
        desc: 'Send a slip from your iPhone with Shortcuts, then confirm it with one tap.',
      },
    ],
    landingFeaturesTitle: 'What you get',
    landingStatUsers: 'users',
    landingStatTransactions: 'transactions logged',
    landingFeatures: [
      {
        icon: '📝',
        title: 'Track income & expenses',
        desc: 'Add, edit, and delete transactions, organized by category and month.',
      },
      {
        icon: '🧮',
        title: '50/30/20 budget split',
        desc: 'Needs, savings, and wants — adjust the ratios to fit your income.',
      },
      {
        icon: '📊',
        title: 'Trend & compare charts',
        desc: 'See spending over several months and compare this month with last, per category.',
      },
      {
        icon: '💳',
        title: 'Credit-card statement import',
        desc: 'Parse PDF statements right in your browser and auto-categorize with your own rules.',
        pill: 'KTC only',
      },
      {
        icon: '📱',
        title: 'iOS Shortcuts & bank slips',
        desc: 'Send K PLUS, Bangkok Bank or TTB Touch slips straight to your board via an API token.',
        pill: 'K PLUS, BBL and TTB',
      },
      {
        icon: '🌐',
        title: 'Thai / English, installable',
        desc: 'Switch language and light/dark theme, and install it as a PWA that opens offline.',
      },
      {
        icon: '🔒',
        title: 'Private & secure',
        desc: 'Sign in with email or Google — your data is visible only to you.',
      },
    ],
    signOut: 'Sign out',
    available: 'Available',
    income: 'Income',
    spent: 'Spent',
    editRatio: 'Edit ratio',
    ruleTitle: '50/30/20 rule',
    budgetTitle: 'Budget split',
    budgetLeft: 'Left',
    overBudget: 'Over by',
    savingsLeft: 'To save',
    savingsDone: 'Goal reached',
    noBudgetHint: 'Add your monthly income to work out each budget',
    setIncomeBtn: 'Add income',
    mainNavLabel: 'Main menu',
    monthLabel: 'Month',
    previousMonth: 'Previous month',
    nextMonth: 'Next month',
    language: 'Language',
    ruleBody:
      'A simple budgeting guideline: 50% of income to Needs (housing, bills, groceries), 30% to Wants (fun, travel, shopping), and 20% to Savings (debt payoff, investing, emergency fund). Adjust your own split anytime with "Edit ratio".',
    gotIt: 'Got it',
    recentActivity: 'Recent activity',
    today: 'Today',
    yesterday: 'Yesterday',
    noTransactionsYet: 'No transactions yet',
    noTransactionsHint: 'Log your first expense below',
    addTransaction: 'Add transaction',
    editTransaction: 'Edit transaction',
    expense: 'Expense',
    transfer: 'Transfer',
    amount: 'Amount',
    category: 'Category',
    note: 'Note',
    date: 'Date',
    saveTransactionBtn: 'Save transaction',
    updateTransactionBtn: 'Save changes',
    adjustSplit: 'Adjust your split',
    splitDesc:
      'Set your own monthly split instead of the default 50/30/20 — must add up to 100%.',
    total: 'Total',
    saveSplit: 'Save split',
    categoryIconsColors: 'Category icons & colors',
    categoryIconsDesc:
      'Pick an icon and color for each of your budget categories.',
    saveCategories: 'Save categories',
    profileTitle: 'Profile',
    editProfile: 'Edit profile',
    addYourName: 'Add your name',
    namePlaceholder: 'Name to show',
    incomePlaceholder: 'e.g. 30,000',
    notSet: 'Not set',
    avatarColor: 'Avatar color',
    profilePicture: 'Profile picture',
    googlePhoto: 'Google photo',
    moneyGroup: 'My money',
    dataGroup: 'Data and connections',
    displayGroup: 'Display',
    name: 'Name',
    monthlyIncome: 'Monthly income',
    monthlyIncomeHint:
      'Used to calculate your 50/30/20 budgets. Leave blank to use actual income logged this month.',
    splitRatio: 'Split ratio',
    needsWantsSavings: 'Needs/Wants/Savings',
    edit: 'Edit',
    categories: 'Categories',
    appearance: 'Appearance',
    light: 'Light',
    dark: 'Dark',
    deleteLabel: 'Delete transaction',
    closeLabel: 'Close',
    paletteLabel: 'Theme colour',
    paletteNames: {
      edamame: 'Edamame',
      kuromame: 'Kuromame',
      dry: 'Dry',
      thuanao: 'Thua Nao',
    },
    saveProfileBtn: 'Save profile',
    enterEmailPassword: 'Enter email and password.',
    authFailed: 'Authentication failed.',
    continueWithProvider: 'Continue with {provider}',
    authDividerOr: 'or',
    overviewTab: 'Overview',
    graphTab: 'Graph',
    taxTab: 'Tax',
    moneyMapEntryLabel: 'My money map',
    moneyMapEntryDesc: 'Where your money and papers are, for your family',
    monthsUnit: 'months',
    graphSpentTitle: 'Spent {amount} in {month}',
    graphIncomeTitle: 'Income of {amount} in {month}',
    graphMore: '{amount} more than the month before.',
    graphLess: '{amount} less than the month before.',
    graphSame: 'Same as the month before.',
    graphDriver: 'Mostly {name} ({amount}).',
    graphMonthOpen: '(This month is not over yet.)',
    graphNoPrevious: 'Nothing in the month before to compare with.',
    graphTapHint: 'Tap a month for details',
    graphRangeLabel: 'Time range',
    graphVsPrevious: 'vs month before',
    offlineBanner:
      'You’re offline — changes won’t be saved until you’re back online.',
    savingLabel: 'Saving…',
    pickDateLabel: 'Pick date',
    notePlaceholder: 'e.g. coffee (optional)',
    importShortLabel: 'Import PDF',
    needsReviewCount: '{n} to review',
    reviewAllDone: 'All reviewed',
    reviewNowLabel: 'Review now',
    showAllLabel: 'Show all',
    markReviewedLabel: 'Correct',
    amountRequired: 'Enter an amount before saving',
    transactionDeleted: 'Deleted “{note}”',
    undoLabel: 'Undo',
    undoDeleteError: 'Could not restore the transaction. Please try again.',
    loadError:
      'Could not load your transactions. Your data is safe; try again.',
    retryLabel: 'Try again',
    saveTransactionError: 'Could not save the transaction. Please try again.',
    deleteTransactionError:
      'Could not delete the transaction. Please try again.',
    importSettingsEntryLabel: 'Import settings',
    importSettingsEntryDesc: 'Category-guess keywords and badge colors',
    importSourceStepTitle: 'Choose your bank',
    importSourceKtcLabel: 'KTC',
    importChooseFileBtn: 'Choose PDF file',
    importParsing: 'Reading file…',
    importParseError:
      'Could not read the file. Make sure it’s a KTC credit-card statement.',
    importParseErrorDetailLabel: 'Technical details (screenshot this to send)',
    importPasswordTitle: 'This file is password-protected',
    importPasswordLabel: 'PDF password',
    importPasswordSubmit: 'Unlock',
    importPasswordCancel: 'Cancel',
    importPasswordError: 'Wrong password. Please try again.',
    importPreviewTitle: 'Review before importing',
    importPreviewEmpty: 'No transactions found in this file.',
    importPreviewSkippedNote: '{n} lines weren’t recognized and are hidden.',
    importRowDate: 'Date',
    importRowDescription: 'Description',
    importRowCategory: 'Category',
    importRowAmount: 'Amount',
    importDuplicateWarning: 'Might be a duplicate of an existing transaction',
    importConfirmBtn: 'Import selected',
    importCancelBtn: 'Cancel',
    importSaveError: 'Could not import the transactions. Please try again.',
    needsReviewBadgeAriaSuffix: 'needs review',
    importedBadgeLabel: 'Imported',
    importSettingsTitle: 'Import settings',
    categoryRulesTitle: 'Category-guess keywords',
    categoryRulesDesc:
      'When an imported row’s description contains this word, its category is guessed automatically.',
    categoryRuleKeywordPlaceholder: 'e.g. STARBUCKS',
    addRuleBtn: 'Add',
    removeRuleAria: 'Remove this keyword',
    ownNamesTitle: 'My names',
    ownNamesDesc:
      'Used to check bank slips from the Shortcut: if the recipient is one of these names, the slip is saved as a transfer instead of an expense. Add several names (Thai/English), separated by commas.',
    ownNamesPlaceholder: 'Somchai Jaidee, สมชาย ใจดี',
    badgeColorsTitle: 'Badge colors',
    needsReviewColorLabel: '"Needs review" stripe',
    sourceColorLabel: '"Imported" label',
    saveImportSettingsBtn: 'Save settings',
    categoryRuleSaveError: 'Could not save the keyword. Please try again.',
    categoryRuleDeleteError: 'Could not remove the keyword. Please try again.',
    boardSettingsSaveError: 'Could not save the colors. Please try again.',
    profileSaveError: 'Could not save the profile. Please try again.',
    ratiosSaveError: 'Could not save the split. Please try again.',
    categoryMetaSaveError: 'Could not save the categories. Please try again.',
    apiTokensEntryLabel: 'iOS Shortcuts / API',
    apiTokensEntryDesc:
      'Tokens for adding or editing transactions from Shortcuts',
    exportCsvEntryLabel: 'Export to CSV',
    exportCsvEntryDesc:
      'Download every transaction to open in Excel or Google Sheets',
    exportCsvBtn: 'Download',
    exportCsvEmpty: 'No transactions to export yet',
    csvHeaderDate: 'Date',
    csvHeaderType: 'Type',
    csvHeaderSource: 'Source',
    csvHeaderNeedsReview: 'Needs review',
    csvYes: 'Yes',
    csvNo: 'No',
    apiTokensTitle: 'iOS Shortcuts / API',
    apiTokensDesc:
      'Create a token so an iPhone Shortcut can add or edit transactions without opening the app. Keep it secret — anyone with the token can write to your board.',
    apiEndpointLabel: 'API URL',
    apiTokenNamePlaceholder: 'Token name, e.g. iPhone',
    apiTokenCreateBtn: 'Create',
    apiTokenRevealTitle: 'Your new token',
    apiTokenRevealHint:
      'Copy it now — it will not be shown again. Send it in the Authorization header as "Bearer <token>".',
    apiTokenCopyBtn: 'Copy',
    apiTokenCopiedLabel: 'Copied',
    apiTokenDoneBtn: 'Done',
    apiTokenRevokeAria: 'Revoke token',
    apiTokenNeverUsed: 'Never used',
    apiTokenLastUsed: 'Last used',
    apiTokensEmpty: 'No tokens yet',
    apiTokenSaveError: 'Could not create the token. Please try again.',
    apiTokenDeleteError: 'Could not revoke the token. Please try again.',
    apiUsageTitle: 'Using it in Shortcuts',
    apiUsageStep1:
      'Add a "Get Contents of URL" action with the API URL above, Method: POST',
    apiUsageStep2: 'Headers → Authorization: Bearer <token>',
    apiUsageStep3: 'Request Body: JSON, e.g.',
    apiUsageUpdateHint:
      'Only amount is required. Include an id to update an existing transaction instead — only the fields you send are changed:',
    shortcutBadgeLabel: 'Shortcut',
    slipBadgeLabel: 'Slip',
    openSlipLabel: 'Open slip photo',
    apiUsageSlipViewer: `Opening a slip photo from a transaction: create a Shortcut named "${SLIP_VIEWER_SHORTCUT}" that takes text input → Find Photos where Date Created matches that text → Quick Look. The button only shows on iPhone and only works on the device that holds the slip photo. Also add a "device" field (this device's code) to the Upload Bank Slip request.`,
    deviceCodeLabel: "This device's code",
    deviceCodePlaceholder: 'e.g. 1761370000-482913',
    deviceCodeHint:
      'In the Upload Bank Slip Shortcut: Get File device-code.txt from On My iPhone (not iCloud Drive, or every device would share one code). If it is missing, build Text "current date (Unix) - random number" and save it as that file. Send the code as the "device" field and paste the same code here. The slip button then shows only on the device whose code matches (stored in this browser only).',
  },
};

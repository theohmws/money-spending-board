// Made-up rows for the landing page's screenshots and video. Nobody's real
// data: keep it that way.
const pick = (lang) => (th, en) => lang === 'th' ? th : en;

const MONTHS = [
  // [month, needs, wants, savings] scale of each month's spending
  ['2026-07', 1.05, 1.25, 0.7],
  ['2026-08', 0.98, 0.9, 0.8],
  ['2026-09', 1.02, 1.15, 0.8],
  ['2026-10', 0.95, 1.3, 0.9],
  ['2026-11', 1.04, 1.1, 0.9],
  ['2026-12', 1, 1, 1],
];

const transactions = (lang) => {
  const t = pick(lang);
  const monthly = [
    ['income', null, t('เงินเดือน', 'Salary'), 45000, '01'],
    ['expense', 'needs', t('ค่าเช่าห้อง', 'Rent'), 9500, '01'],
    ['expense', 'savings', t('ออมเงินฉุกเฉิน', 'Emergency fund'), 5000, '02'],
    ['expense', 'needs', t('ค่าน้ำค่าไฟ', 'Water & power'), 1480, '05'],
    ['expense', 'wants', t('ดูหนัง', 'Cinema'), 560, '07'],
    ['expense', 'needs', t('เติมบัตรรถไฟฟ้า', 'Train card'), 1200, '09'],
    ['expense', 'wants', t('เสื้อกันหนาว', 'Winter jacket'), 1890, '12'],
    ['expense', 'needs', t('ของใช้เข้าบ้าน', 'Groceries'), 2350, '14'],
    ['expense', 'savings', t('กองทุนรวม', 'Index fund'), 2500, '15'],
    ['expense', 'wants', t('ของขวัญปีใหม่', 'New Year gifts'), 2400, '19'],
    ['expense', 'needs', t('ค่าอินเทอร์เน็ต', 'Internet'), 599, '20'],
    ['expense', 'wants', t('มื้อเย็นกับครอบครัว', 'Family dinner'), 1250, '21'],
    ['expense', 'needs', t('ตลาดสด', 'Fresh market'), 420, '22'],
    ['expense', 'needs', t('ข้าวกลางวัน', 'Lunch'), 85, '23'],
  ];
  return MONTHS.flatMap(([month, needs, wants, savings], m) =>
    monthly.map(([type, category, note, amount, day], i) => ({
      id: `tx-${m}-${i}`,
      type,
      category,
      note,
      amount: Math.round(
        amount * (category ? { needs, wants, savings }[category] : 1)
      ),
      date: `${month}-${day}`,
      source: null,
      needs_review: false,
      slip_ref: null,
      slip_device: null,
    }))
  ).sort((a, b) => b.date.localeCompare(a.date));
};

const moneyMap = (lang) => {
  const t = pick(lang);
  const parent = t('แม่', 'Mum');
  const drawer = t('ลิ้นชักโต๊ะทำงาน', 'Desk drawer');
  const rows = [
    ['bank', t('บัญชีเงินเดือน', 'Salary account'), 68000, '', drawer, true],
    [
      'insurance',
      t('ประกันชีวิต', 'Life insurance'),
      500000,
      parent,
      t('แฟ้มสีน้ำเงิน', 'Blue folder'),
      true,
    ],
    ['fund', t('กองทุนรวมดัชนี', 'Index fund'), 125000, '', drawer, true],
    [
      'retirement',
      t('กองทุนสำรองเลี้ยงชีพ', 'Provident fund'),
      210000,
      parent,
      '',
      false,
    ],
  ];
  return rows.map(
    ([category, name, value, beneficiary, docsLocation, told], i) => ({
      id: `map-${i}`,
      category,
      name,
      detail: '',
      value,
      beneficiary,
      docs_location: docsLocation,
      todo: '',
      family_told: told,
      created_at: `2026-12-0${i + 1}T03:00:00Z`,
      updated_at: `2026-12-0${i + 1}T03:00:00Z`,
    })
  );
};

const boardSettings = (lang) => ({
  profile: {
    name: pick(lang)('มะลิ', 'Mali'),
    monthlyIncome: '45000',
    avatarColor: '#8DC152',
  },
  ratios: { needs: 50, savings: 20, wants: 30 },
  category_meta: {
    needs: { icon: 'home', color: '#F2AFC2', dark: '#7A2E42' },
    savings: { icon: 'trending-up', color: '#8DC152', dark: '#28421A' },
    wants: { icon: 'gift', color: '#F2B052', dark: '#5C3B0E' },
  },
  badge_colors: null,
  own_names: [],
  tax: {
    2569: {
      deductions: {
        socialSecurity: 10500,
        lifeInsurance: 24000,
        healthInsurance: 12000,
        rmf: 30000,
      },
      withheld: 9000,
      hasNonEarningSpouse: false,
      incomeOverride: 540000,
    },
  },
});

exports.sampleRows = (lang) => ({
  transactions: transactions(lang),
  money_map_items: moneyMap(lang),
  board_settings: boardSettings(lang),
  import_category_rules: [],
  api_tokens: [],
});

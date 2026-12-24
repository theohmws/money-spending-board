import type { useSpendingBoard } from '@/hooks/useSpendingBoard';
import type { CategoryId, I18nDict, Lang } from '@/utils/BoardConfig';
import {
  CAT_NAMES,
  DEFAULT_BADGE_COLORS,
  DEFAULT_CATEGORY_META,
  DEFAULT_RATIOS,
  ICON_MAP,
} from '@/utils/BoardConfig';
import type { ThemeTokens } from '@/utils/boardHelpers';
import {
  fmtMoney,
  fmtSignedMoney,
  localDateStr,
  monthKey,
} from '@/utils/boardHelpers';

// Everything behind the landing page's demo: made-up transactions, and the
// steps it plays through. The screens themselves are the app's own components.

export const DEMO_SCENE_COUNT = 3;

export type DemoFrame = {
  scene: number;
  // How long this step stays on screen.
  ms: number;
  // The board scrolled to the balance, or to the transaction list.
  view: 'top' | 'list';
  // The control being tapped.
  press?: 'add' | 'save' | 'review';
  // The add form, when open. `note` is how many characters are typed so far.
  form?: { amount: string; category: CategoryId; note: number };
  // The expense typed into the form has been saved.
  saved: boolean;
  slip: 'none' | 'arrived' | 'reviewed';
};

const NEW_AMOUNT = 320;
const NEW_NOTE = { th: 'ตั๋วหนัง 2 ใบ', en: '2 movie tickets' };
const FULL_NOTE = 99;

const blank = { amount: '', category: 'needs', note: 0 } as const;
const amount = String(NEW_AMOUNT);

export const DEMO_FRAMES: DemoFrame[] = [
  // 1. Write down an expense.
  { scene: 0, ms: 1200, view: 'top', saved: false, slip: 'none' },
  { scene: 0, ms: 500, view: 'top', press: 'add', saved: false, slip: 'none' },
  ...[
    { ms: 800, form: { ...blank } },
    { ms: 250, form: { ...blank, amount: amount.slice(0, 1) } },
    { ms: 250, form: { ...blank, amount: amount.slice(0, 2) } },
    { ms: 700, form: { ...blank, amount } },
    { ms: 700, form: { ...blank, amount, category: 'wants' as const } },
    { ms: 350, form: { amount, category: 'wants' as const, note: 4 } },
    { ms: 1100, form: { amount, category: 'wants' as const, note: FULL_NOTE } },
  ].map((step) => ({
    scene: 0,
    view: 'top' as const,
    saved: false,
    slip: 'none' as const,
    ...step,
  })),
  {
    scene: 0,
    ms: 500,
    view: 'top',
    press: 'save',
    form: { amount, category: 'wants', note: FULL_NOTE },
    saved: false,
    slip: 'none',
  },
  // 2. The budget reacts: this expense takes "wants" over its limit.
  { scene: 1, ms: 600, view: 'top', saved: false, slip: 'none' },
  { scene: 1, ms: 4000, view: 'top', saved: true, slip: 'none' },
  // 3. A bank slip lands in the list and is confirmed with one tap.
  { scene: 2, ms: 1500, view: 'list', saved: true, slip: 'none' },
  { scene: 2, ms: 2200, view: 'list', saved: true, slip: 'arrived' },
  {
    scene: 2,
    ms: 600,
    view: 'list',
    press: 'review',
    saved: true,
    slip: 'arrived',
  },
  { scene: 2, ms: 2800, view: 'list', saved: true, slip: 'reviewed' },
];

export const firstFrameOf = (scene: number) =>
  DEMO_FRAMES.findIndex((frame) => frame.scene === scene);

// The step that explains a scene best when nothing is moving.
const STILL_FRAMES = [
  DEMO_FRAMES.findIndex((frame) => frame.press === 'save') - 1,
  DEMO_FRAMES.findIndex((frame) => frame.scene === 1 && frame.saved),
  DEMO_FRAMES.findIndex((frame) => frame.slip === 'arrived'),
];
export const stillFrameOf = (scene: number) => STILL_FRAMES[scene] ?? 0;

type DemoTransaction = {
  id: string;
  daysAgo: number;
  type: 'income' | 'expense';
  category: CategoryId | null;
  note: Record<Lang, string>;
  amount: number;
  sourceLabel?: string;
};

const SLIP: DemoTransaction = {
  id: 'slip',
  daysAgo: 0,
  type: 'expense',
  category: 'needs',
  note: { th: 'ร้านข้าวแกงป้าแดง', en: 'Daeng’s curry rice' },
  amount: 75,
  sourceLabel: 'BBL',
};

const ADDED: DemoTransaction = {
  id: 'added',
  daysAgo: 0,
  type: 'expense',
  category: 'wants',
  note: NEW_NOTE,
  amount: NEW_AMOUNT,
};

const BASE: DemoTransaction[] = [
  {
    id: 'groceries',
    daysAgo: 0,
    type: 'expense',
    category: 'needs',
    note: { th: 'ของใช้ในบ้าน', en: 'Groceries' },
    amount: 645,
  },
  {
    id: 'dinner',
    daysAgo: 1,
    type: 'expense',
    category: 'wants',
    note: { th: 'มื้อเย็นกับเพื่อน', en: 'Dinner with friends' },
    amount: 1180,
  },
  {
    id: 'train',
    daysAgo: 1,
    type: 'expense',
    category: 'needs',
    note: { th: 'เติมบัตรรถไฟฟ้า', en: 'Train card top-up' },
    amount: 500,
  },
  {
    id: 'shoes',
    daysAgo: 3,
    type: 'expense',
    category: 'wants',
    note: { th: 'รองเท้าวิ่ง', en: 'Running shoes' },
    amount: 4290,
  },
  {
    id: 'concert',
    daysAgo: 5,
    type: 'expense',
    category: 'wants',
    note: { th: 'บัตรคอนเสิร์ต', en: 'Concert ticket' },
    amount: 3419,
  },
  {
    id: 'power',
    daysAgo: 6,
    type: 'expense',
    category: 'needs',
    note: { th: 'ค่าไฟ', en: 'Electricity' },
    amount: 1240,
  },
  {
    id: 'fund',
    daysAgo: 8,
    type: 'expense',
    category: 'savings',
    note: { th: 'กองทุนรวม', en: 'Mutual fund' },
    amount: 5000,
  },
  {
    id: 'rent',
    daysAgo: 9,
    type: 'expense',
    category: 'needs',
    note: { th: 'ค่าเช่าห้อง', en: 'Rent' },
    amount: 8500,
  },
  {
    id: 'salary',
    daysAgo: 10,
    type: 'income',
    category: null,
    note: { th: 'เงินเดือน', en: 'Salary' },
    amount: 30000,
  },
];

// Same order as the board: needs, wants, savings.
const CATEGORY_ORDER: CategoryId[] = ['needs', 'wants', 'savings'];

const noop = () => {};
const asyncNoop = async () => {};

const sumOf = (
  transactions: DemoTransaction[],
  matches: (tx: DemoTransaction) => boolean
) => transactions.filter(matches).reduce((sum, tx) => sum + tx.amount, 0);

type Board = ReturnType<typeof useSpendingBoard>;

// The props the board's components take, worked out from the made-up
// transactions at one step of the demo.
export const buildDemoBoard = (
  frame: DemoFrame,
  {
    t,
    lang,
    themeTokens,
    today,
  }: { t: I18nDict; lang: Lang; themeTokens: ThemeTokens; today: Date }
) => {
  const locale = lang === 'en' ? 'en-US' : 'th-TH';
  const isDark = themeTokens.mode === 'dark';
  const transactions = [
    ...(frame.slip === 'none' ? [] : [SLIP]),
    ...(frame.saved ? [ADDED] : []),
    ...BASE,
  ];

  const income = sumOf(transactions, (tx) => tx.type === 'income');
  const expense = sumOf(transactions, (tx) => tx.type === 'expense');
  const month = monthKey(localDateStr(today));

  const categoryCards: Board['categoryCards'] = CATEGORY_ORDER.map((id) => {
    const meta = DEFAULT_CATEGORY_META[id];
    const budget = income * (DEFAULT_RATIOS[id] / 100);
    const spent = sumOf(transactions, (tx) => tx.category === id);
    const left = budget - spent;
    const isOver = id !== 'savings' && left < 0;
    let statusLabel = `${t.budgetLeft} ${fmtMoney(left)}`;
    if (isOver) statusLabel = `${t.overBudget} ${fmtMoney(-left)}`;
    else if (id === 'savings') {
      statusLabel =
        left > 0 ? `${t.savingsLeft} ${fmtMoney(left)}` : t.savingsDone;
    }
    return {
      id,
      name: CAT_NAMES[id][lang],
      color: meta.color,
      dark: meta.dark,
      iconPath: ICON_MAP[meta.icon] ?? '',
      pctLabel: DEFAULT_RATIOS[id],
      spentLabel: fmtMoney(spent),
      budgetLabel: fmtMoney(budget),
      pct: Math.min(100, Math.round((spent / budget) * 100)),
      isOver,
      statusLabel,
    };
  });

  const dayLabelFor = (daysAgo: number, date: Date) => {
    if (daysAgo === 0) return t.today;
    if (daysAgo === 1) return t.yesterday;
    return date.toLocaleDateString(locale, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  };

  const transactionRows: Board['transactionRows'] = transactions.map((tx) => {
    // Early in the month the older rows would fall in the month before, which
    // this page doesn't show, so they stop at the 1st.
    const daysAgo = Math.min(tx.daysAgo, today.getDate() - 1);
    const date = new Date(today);
    date.setDate(today.getDate() - daysAgo);
    const meta = tx.category && DEFAULT_CATEGORY_META[tx.category];
    const netAmount = tx.type === 'income' ? tx.amount : -tx.amount;
    return {
      id: tx.id,
      date: localDateStr(date),
      dayLabel: dayLabelFor(daysAgo, date),
      initial: '+',
      iconPath: meta ? ICON_MAP[meta.icon] ?? null : null,
      chipStyle: meta
        ? {
            background: isDark ? meta.dark : meta.color,
            color: isDark ? meta.color : meta.dark,
          }
        : { background: '#0E8F5F', color: '#fff' },
      title: tx.note[lang],
      subtitle: tx.category ? CAT_NAMES[tx.category][lang] : t[tx.type],
      netAmount,
      amountLabel: fmtSignedMoney(netAmount),
      amountColor: tx.type === 'income' ? 'var(--chart-2)' : themeTokens.text,
      needsReview: tx.id === SLIP.id && frame.slip === 'arrived',
      sourceLabel: tx.sourceLabel ?? null,
      slipUrl: null,
      onReviewed: asyncNoop,
      onEdit: noop,
    };
  });

  const form = frame.form ?? blank;

  return {
    header: {
      t,
      selectedMonth: month,
      monthOptions: [
        {
          value: month,
          label: today.toLocaleDateString(locale, {
            month: 'long',
            year: 'numeric',
          }),
        },
      ],
      onMonthChange: noop,
      balanceLabel: fmtMoney(income - expense),
      incomeLabel: fmtMoney(income),
      expenseLabel: fmtMoney(expense),
      transferLabel: fmtMoney(0),
      hasTransfers: false,
      spentPct: (expense / income) * 100,
    },
    budget: {
      t,
      showRuleInfo: false,
      toggleRuleInfo: noop,
      openRatioModal: noop,
      categoryCards,
      hasBudget: true,
      needsIncome: false,
      openProfile: noop,
      profileRatioLabel: `${DEFAULT_RATIOS.needs}/${DEFAULT_RATIOS.wants}/${DEFAULT_RATIOS.savings}`,
      themeTokens,
    },
    list: {
      t,
      transactionRows,
      needsReviewCount: transactionRows.filter((row) => row.needsReview).length,
      transactionFilter: 'all' as const,
      setTransactionFilter: noop,
      badgeColors: DEFAULT_BADGE_COLORS,
      startImport: noop,
      deleteError: null,
      loadStatus: 'ready' as const,
      isOnline: true,
      themeTokens,
    },
    form: {
      t,
      lang,
      editingTxId: null,
      txType: 'expense' as const,
      setTxType: noop,
      txForm: {
        amount: form.amount,
        category: form.category,
        note: NEW_NOTE[lang].slice(0, form.note),
        date: localDateStr(today),
      },
      onTxAmountChange: noop,
      onTxNoteChange: noop,
      onTxDateChange: noop,
      categoryOptions: CATEGORY_ORDER.map((id) => ({
        id,
        name: CAT_NAMES[id][lang],
        selected: form.category === id,
        color: DEFAULT_CATEGORY_META[id].color,
        dark: DEFAULT_CATEGORY_META[id].dark,
        onSelect: noop,
      })),
      saveTransaction: asyncNoop,
      deleteEditingTx: asyncNoop,
      saveError: null,
      amountMissing: false,
      isSaving: false,
      isOnline: true,
    },
  };
};

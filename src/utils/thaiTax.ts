// Thai personal income tax (ภาษีเงินได้บุคคลธรรมดา) estimate for salaried
// income (มาตรา 40(1)/(2)). Pure, no I/O. Rules change every tax year, so
// every number lives in TAX_RULES keyed by Buddhist-era year — add a new
// entry rather than editing an old one.

export type TaxBracket = { upTo: number | null; rate: number };

export type DeductionId =
  | 'socialSecurity'
  | 'lifeInsurance'
  | 'healthInsurance'
  | 'parentsHealthInsurance'
  | 'pensionInsurance'
  | 'providentFund'
  | 'rmf'
  | 'thaiEsg'
  | 'nationalSavingsFund'
  | 'homeLoanInterest'
  | 'parents'
  | 'children'
  | 'spouse'
  | 'solarRooftop'
  | 'ssf'
  | 'easyEReceipt'
  | 'domesticTravel'
  | 'newHomeConstruction'
  | 'donation';

export type TaxRules = {
  year: number; // Buddhist era, e.g. 2569
  brackets: TaxBracket[];
  expenseRate: number;
  expenseCap: number;
  personalAllowance: number;
  // Flat caps in baht. Percent-of-income caps are in `incomeRateCaps`.
  caps: Partial<Record<DeductionId, number>>;
  incomeRateCaps: Partial<Record<DeductionId, number>>;
  lifeHealthCombinedCap: number;
  retirementCombinedCap: number;
  perParent: number;
  perChild: number;
  spouseAllowance: number;
  donationRateOfNet: number;
};

const BRACKETS: TaxBracket[] = [
  { upTo: 150_000, rate: 0 },
  { upTo: 300_000, rate: 0.05 },
  { upTo: 500_000, rate: 0.1 },
  { upTo: 750_000, rate: 0.15 },
  { upTo: 1_000_000, rate: 0.2 },
  { upTo: 2_000_000, rate: 0.25 },
  { upTo: 5_000_000, rate: 0.3 },
  { upTo: null, rate: 0.35 },
];

// Items every year 2567-2569 shares; each year spreads this and adds or
// drops its own one-off measures. An item absent from a year's `caps` is not
// deductible that year (and isn't shown on the tax tab).
const BASE_CAPS: TaxRules['caps'] = {
  socialSecurity: 9_000,
  lifeInsurance: 100_000,
  healthInsurance: 25_000,
  parentsHealthInsurance: 15_000,
  pensionInsurance: 200_000,
  providentFund: 500_000,
  rmf: 500_000,
  thaiEsg: 300_000,
  nationalSavingsFund: 30_000,
  homeLoanInterest: 100_000,
};

const BASE_RULES: Omit<TaxRules, 'year' | 'caps'> = {
  brackets: BRACKETS,
  expenseRate: 0.5,
  expenseCap: 100_000,
  personalAllowance: 60_000,
  incomeRateCaps: {
    pensionInsurance: 0.15,
    providentFund: 0.15,
    rmf: 0.3,
    ssf: 0.3,
    thaiEsg: 0.3,
  },
  lifeHealthCombinedCap: 100_000,
  retirementCombinedCap: 500_000,
  perParent: 30_000,
  perChild: 30_000,
  spouseAllowance: 60_000,
  donationRateOfNet: 0.1,
};

export const TAX_RULES: Record<number, TaxRules> = {
  2567: {
    ...BASE_RULES,
    year: 2567,
    caps: {
      ...BASE_CAPS,
      // Last year SSF purchases count (scheme covered 2563-2567 buys).
      ssf: 200_000,
      // Easy E-Receipt, 1 Jan - 15 Feb 2567.
      easyEReceipt: 50_000,
      // Secondary-city travel measure.
      domesticTravel: 15_000,
      // 10,000 per 1M baht of construction cost (contracts 9 Apr 2567 on).
      newHomeConstruction: 100_000,
    },
  },
  2568: {
    ...BASE_RULES,
    year: 2568,
    caps: {
      ...BASE_CAPS,
      // Easy E-Receipt 2.0, 16 Jan - 28 Feb 2568.
      easyEReceipt: 50_000,
      // "Tiew Dee Mee Keun" Oct-Dec 2568: main cities 1x up to 20k,
      // secondary cities 1.5x up to 30k. The user enters the deductible
      // amount; this is the overall ceiling.
      domesticTravel: 30_000,
      newHomeConstruction: 100_000,
    },
  },
  2569: {
    ...BASE_RULES,
    year: 2569,
    caps: {
      ...BASE_CAPS,
      // Sources disagree (9,000 vs 10,500 after the 17,500 wage-base rise);
      // the user enters what they actually paid, this only clamps.
      socialSecurity: 10_500,
      // Rooftop solar, installed 3 Mar 2026 - 31 Dec 2028, once.
      solarRooftop: 200_000,
    },
  },
};

export const LATEST_RULES_YEAR = Math.max(
  ...Object.keys(TAX_RULES).map(Number)
);

// Whether an item can be claimed at all in a given year.
export const isDeductionAvailable = (id: DeductionId, rules: TaxRules) =>
  ['parents', 'children', 'spouse', 'donation'].includes(id) ||
  rules.caps[id] !== undefined;

export type TaxInput = {
  annualIncome: number;
  // Amounts actually paid, in baht. For parents/children: head count.
  deductions: Partial<Record<DeductionId, number>>;
  hasNonEarningSpouse?: boolean;
  withheld?: number;
};

export type TaxResult = {
  income: number;
  expense: number;
  allowances: Record<DeductionId | 'personal', number>;
  totalAllowances: number;
  netIncome: number;
  tax: number;
  marginalRate: number;
  effectiveRate: number;
  refund: number; // positive = refund, negative = still owed
  donationCap: number;
  retirementLeft: number;
};

const clamp = (v: number | undefined, max: number) =>
  Math.max(0, Math.min(v ?? 0, max));

// Flat and percent-of-income cap for one item, ignoring combined caps.
export const deductionCap = (
  id: DeductionId,
  income: number,
  rules: TaxRules
) => {
  // Not in this year's caps = not deductible this year.
  const flat = rules.caps[id] ?? 0;
  const rate = rules.incomeRateCaps[id];
  return rate === undefined ? flat : Math.min(flat, Math.max(0, income) * rate);
};

const RETIREMENT_GROUP: DeductionId[] = [
  'providentFund',
  'rmf',
  'ssf',
  'pensionInsurance',
  'nationalSavingsFund',
];

// How much more of an item can still be bought/paid this year and still be
// deducted, taking the shared ceilings into account. null = no fixed cap.
export const roomLeft = (
  id: DeductionId,
  result: TaxResult,
  rules: TaxRules
): number | null => {
  if (id === 'parents' || id === 'children' || id === 'spouse') return null;
  const used = result.allowances[id];
  if (id === 'donation') return Math.max(0, result.donationCap - used);
  let room = deductionCap(id, result.income, rules) - used;
  if (id === 'lifeInsurance' || id === 'healthInsurance') {
    room = Math.min(
      room,
      rules.lifeHealthCombinedCap -
        result.allowances.lifeInsurance -
        result.allowances.healthInsurance
    );
  }
  if (RETIREMENT_GROUP.includes(id))
    room = Math.min(room, result.retirementLeft);
  return Math.max(0, room);
};

export const progressiveTax = (net: number, brackets: TaxBracket[]) => {
  let tax = 0;
  let lower = 0;
  let marginalRate = 0;
  brackets.forEach(({ upTo, rate }) => {
    if (net <= lower) return;
    const top = upTo === null ? net : Math.min(net, upTo);
    tax += (top - lower) * rate;
    marginalRate = rate;
    lower = upTo ?? Infinity;
  });
  return { tax: Math.round(tax * 100) / 100, marginalRate };
};

export type BracketRow = {
  lower: number;
  upper: number | null; // null = no upper limit (top bracket)
  rate: number;
  amount: number; // part of net income that falls in this bracket
  tax: number;
  status: 'full' | 'current' | 'empty';
};

export type BracketBreakdown = {
  rows: BracketRow[];
  currentIndex: number;
  // Net income still to go before the next bracket starts (null in the top
  // bracket).
  toNextBracket: number | null;
  // Extra deductions that would bring net income down into the bracket
  // below (null in the first bracket).
  toLowerBracket: number | null;
};

// How net income fills each bracket. Net income on a bracket's upper limit
// stays in that bracket: the next one starts at the first baht above it.
export const bracketBreakdown = (
  net: number,
  brackets: TaxBracket[]
): BracketBreakdown => {
  const income = Math.max(0, net);
  const lowers = brackets.map((_, i) => (i === 0 ? 0 : brackets[i - 1]!.upTo!));
  const currentIndex = Math.max(
    0,
    brackets.findIndex(
      (b, i) => income > lowers[i]! && income <= (b.upTo ?? Infinity)
    )
  );
  const rows = brackets.map((b, i): BracketRow => {
    const lower = lowers[i]!;
    const amount = Math.max(0, Math.min(income, b.upTo ?? Infinity) - lower);
    let status: BracketRow['status'] = 'empty';
    if (i < currentIndex) status = 'full';
    else if (i === currentIndex) status = 'current';
    return {
      lower,
      upper: b.upTo,
      rate: b.rate,
      amount,
      tax: Math.round(amount * b.rate * 100) / 100,
      status,
    };
  });
  const current = rows[currentIndex]!;
  return {
    rows,
    currentIndex,
    toNextBracket: current.upper === null ? null : current.upper - income,
    toLowerBracket:
      currentIndex === 0 ? null : Math.max(0, income - current.lower),
  };
};

export const calculateThaiTax = (
  input: TaxInput,
  rules: TaxRules
): TaxResult => {
  const income = Math.max(0, input.annualIncome);
  const d = input.deductions;
  const cap = (id: DeductionId) => deductionCap(id, income, rules);

  const expense = Math.min(income * rules.expenseRate, rules.expenseCap);

  const life = clamp(d.lifeInsurance, cap('lifeInsurance'));
  const health = Math.min(
    clamp(d.healthInsurance, cap('healthInsurance')),
    rules.lifeHealthCombinedCap - life
  );

  // Retirement group shares one combined ceiling; fill in a fixed order.
  let retirementLeft = rules.retirementCombinedCap;
  const takeRetirement = (id: DeductionId) => {
    const v = Math.min(clamp(d[id], cap(id)), retirementLeft);
    retirementLeft -= v;
    return v;
  };
  const providentFund = takeRetirement('providentFund');
  const rmf = takeRetirement('rmf');
  const ssf = takeRetirement('ssf');
  const pensionInsurance = takeRetirement('pensionInsurance');
  const nationalSavingsFund = takeRetirement('nationalSavingsFund');

  const allowances: TaxResult['allowances'] = {
    personal: rules.personalAllowance,
    spouse: input.hasNonEarningSpouse ? rules.spouseAllowance : 0,
    parents: clamp(d.parents, 4) * rules.perParent,
    children: Math.max(0, d.children ?? 0) * rules.perChild,
    socialSecurity: clamp(d.socialSecurity, cap('socialSecurity')),
    lifeInsurance: life,
    healthInsurance: health,
    parentsHealthInsurance: clamp(
      d.parentsHealthInsurance,
      cap('parentsHealthInsurance')
    ),
    pensionInsurance,
    providentFund,
    rmf,
    nationalSavingsFund,
    thaiEsg: clamp(d.thaiEsg, cap('thaiEsg')),
    homeLoanInterest: clamp(d.homeLoanInterest, cap('homeLoanInterest')),
    ssf,
    solarRooftop: clamp(d.solarRooftop, cap('solarRooftop')),
    easyEReceipt: clamp(d.easyEReceipt, cap('easyEReceipt')),
    domesticTravel: clamp(d.domesticTravel, cap('domesticTravel')),
    newHomeConstruction: clamp(
      d.newHomeConstruction,
      cap('newHomeConstruction')
    ),
    donation: 0,
  };

  const beforeDonation = Math.max(
    0,
    income - expense - Object.values(allowances).reduce((sum, v) => sum + v, 0)
  );
  const donationCap = beforeDonation * rules.donationRateOfNet;
  allowances.donation = clamp(d.donation, donationCap);
  const totalAllowances = Object.values(allowances).reduce(
    (sum, v) => sum + v,
    0
  );
  const netIncome = Math.max(0, income - expense - totalAllowances);
  const { tax, marginalRate } = progressiveTax(netIncome, rules.brackets);

  return {
    income,
    expense,
    allowances,
    totalAllowances,
    netIncome,
    tax,
    marginalRate,
    effectiveRate: income > 0 ? tax / income : 0,
    refund: (input.withheld ?? 0) - tax,
    donationCap,
    retirementLeft,
  };
};

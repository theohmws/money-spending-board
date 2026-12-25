import { z } from 'npm:zod@4';

import {
  calculateThaiTax,
  type DeductionId,
  isDeductionAvailable,
  LATEST_RULES_YEAR,
  roomLeft,
  TAX_RULES,
} from '../../../../src/utils/thaiTax.ts';
import {
  CHANGE,
  type Context,
  dbFailure,
  failure,
  READ,
  readTransactions,
  result,
} from './shared.ts';

// Same shape as useTaxPlanner's TaxYearData, kept per Buddhist-era year.
type TaxYearData = {
  deductions: Partial<Record<DeductionId, number>>;
  withheld: number;
  hasNonEarningSpouse: boolean;
  incomeOverride: number | null;
};

const EMPTY: TaxYearData = {
  deductions: {},
  withheld: 0,
  hasNonEarningSpouse: false,
  incomeOverride: null,
};

// `spouse` is a yes/no of its own.
const DEDUCTIONS = [
  'socialSecurity',
  'providentFund',
  'rmf',
  'ssf',
  'thaiEsg',
  'lifeInsurance',
  'healthInsurance',
  'pensionInsurance',
  'parentsHealthInsurance',
  'nationalSavingsFund',
  'homeLoanInterest',
  'newHomeConstruction',
  'solarRooftop',
  'easyEReceipt',
  'domesticTravel',
  'donation',
  'parents',
  'children',
] as const satisfies readonly DeductionId[];

const taxYear = z
  .number()
  .int()
  .min(2560, 'Use the Buddhist-era year: Gregorian year + 543')
  .max(2600)
  .describe('Buddhist-era tax year, e.g. 2569 for income earned in 2026');

export const registerTaxTools = (context: Context) => {
  const { server, supabase, userId, today } = context;

  const loadTax = async () => {
    const { data, error } = await supabase
      .from('board_settings')
      .select('tax')
      .eq('user_id', userId)
      .maybeSingle();
    const all = (data?.tax ?? {}) as Record<string, TaxYearData>;
    return { all, error };
  };

  const describeYear = async (year: number, saved: TaxYearData | undefined) => {
    const inputs = { ...EMPTY, ...saved };
    const { rows, error } = await readTransactions(
      context,
      `${year - 543}-01-01`,
      `${year - 542}-01-01`
    );
    if (error) return { error, plan: null };
    const recorded = rows
      .filter((row) => row.type === 'income')
      .reduce((sum, row) => sum + Number(row.amount), 0);
    const rules = TAX_RULES[year] ?? TAX_RULES[LATEST_RULES_YEAR]!;
    const estimate = calculateThaiTax(
      { ...inputs, annualIncome: inputs.incomeOverride ?? recorded },
      rules
    );
    return {
      error: null,
      plan: {
        tax_year: year,
        saved: saved !== undefined,
        rules_from_year: rules.year,
        income_recorded_in_transactions: Math.round(recorded * 100) / 100,
        inputs: {
          annual_income: inputs.incomeOverride,
          withheld: inputs.withheld,
          has_non_earning_spouse: inputs.hasNonEarningSpouse,
          deductions: inputs.deductions,
        },
        estimate: {
          income: estimate.income,
          expense_deduction: estimate.expense,
          allowances_used: estimate.allowances,
          net_income: estimate.netIncome,
          tax: estimate.tax,
          top_rate: estimate.marginalRate,
          // Positive: money back. Negative: still to pay.
          refund: estimate.refund,
        },
        room_left: Object.fromEntries(
          DEDUCTIONS.filter((id) => isDeductionAvailable(id, rules))
            .map((id) => [id, roomLeft(id, estimate, rules)] as const)
            .filter(([, room]) => room !== null)
        ),
      },
    };
  };

  server.registerTool(
    'get_tax_plan',
    {
      title: 'Get tax plan',
      description:
        'Thai personal income tax estimate for salary income in one tax year: what the user entered, tax due, refund (negative = still to pay) and how much more each deduction can take. annual_income null means recorded income is used. An estimate, not tax advice; rules_from_year differs from tax_year when that year’s rules are not in the app.',
      inputSchema: z.object({
        tax_year: taxYear.optional(),
      }),
      annotations: READ,
    },
    async (args) => {
      const year = args.tax_year ?? Number(today.slice(0, 4)) + 543;
      const { all, error } = await loadTax();
      if (error) return dbFailure('Could not load the tax plan.', error);
      const described = await describeYear(year, all[String(year)]);
      if (described.error) {
        return dbFailure('Could not load transactions.', described.error);
      }
      return result({ ...described.plan, saved_years: Object.keys(all) });
    }
  );

  server.registerTool(
    'update_tax_plan',
    {
      title: 'Edit tax plan',
      description:
        'Save tax inputs for one tax year. Send only what changes; everything else stays. Returns the new estimate.',
      inputSchema: z.object({
        tax_year: taxYear,
        annual_income: z
          .number()
          .min(0)
          .nullable()
          .optional()
          .describe('Baht. null = use the income recorded in transactions'),
        withheld: z
          .number()
          .min(0)
          .optional()
          .describe('Tax already withheld (50 Tawi), baht'),
        has_non_earning_spouse: z.boolean().optional(),
        deductions: z
          .partialRecord(z.enum(DEDUCTIONS), z.number().min(0))
          .optional()
          .describe(
            'Baht actually paid; for parents (aged 60+, supported) and children, how many people. 0 removes one'
          ),
      }),
      annotations: CHANGE,
    },
    async (args) => {
      const { all, error } = await loadTax();
      if (error) return dbFailure('Could not load the tax plan.', error);
      const before = { ...EMPTY, ...all[String(args.tax_year)] };

      const rules = TAX_RULES[args.tax_year] ?? TAX_RULES[LATEST_RULES_YEAR]!;
      const unavailable = Object.entries(args.deductions ?? {})
        .filter(
          ([id, v]) => v && !isDeductionAvailable(id as DeductionId, rules)
        )
        .map(([id]) => id);
      if (unavailable.length > 0) {
        return failure(
          `Not deductible in tax year ${args.tax_year}: ${unavailable.join(
            ', '
          )}. Nothing was saved.`
        );
      }

      const next: TaxYearData = {
        deductions: Object.fromEntries(
          Object.entries({ ...before.deductions, ...args.deductions }).filter(
            ([, v]) => v
          )
        ),
        withheld: args.withheld ?? before.withheld,
        hasNonEarningSpouse:
          args.has_non_earning_spouse ?? before.hasNonEarningSpouse,
        incomeOverride:
          args.annual_income === undefined
            ? before.incomeOverride
            : args.annual_income,
      };
      const { error: saveError } = await supabase
        .from('board_settings')
        .upsert({
          user_id: userId,
          tax: { ...all, [String(args.tax_year)]: next },
        });
      if (saveError)
        return dbFailure('Could not save the tax plan.', saveError);
      const described = await describeYear(args.tax_year, next);
      return result({ status: 'saved', before, ...described.plan });
    }
  );
};

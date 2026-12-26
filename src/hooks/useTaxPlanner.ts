'use client';

import type { RefObject } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type { BoardSupabaseClient } from '@/hooks/useAuthSession';
import type { Lang, Transaction } from '@/utils/BoardConfig';
import { fmtMoney } from '@/utils/boardHelpers';
import { extractPdfText } from '@/utils/importParsers/extractPdfText';
import { parseTaxForm } from '@/utils/importParsers/pnd91';
import { clearTaxDraft, readTaxDraft, writeTaxDraft } from '@/utils/taxDraft';
import { DEDUCTION_FIELDS, TAX_I18N } from '@/utils/taxI18n';
import type { DeductionId } from '@/utils/thaiTax';
import {
  bracketBreakdown,
  calculateThaiTax,
  isDeductionAvailable,
  LATEST_RULES_YEAR,
  roomLeft,
  TAX_RULES,
} from '@/utils/thaiTax';

// Saved per Buddhist-era tax year in board_settings.tax.
export type TaxYearData = {
  deductions: Partial<Record<DeductionId, number>>;
  withheld: number;
  hasNonEarningSpouse: boolean;
  incomeOverride: number | null;
};
export type TaxData = Record<string, TaxYearData>;

type TaxForm = {
  deductions: Partial<Record<DeductionId, string>>;
  withheld: string;
  hasNonEarningSpouse: boolean;
  incomeOverride: string;
};

const EMPTY_FORM: TaxForm = {
  deductions: {},
  withheld: '',
  hasNonEarningSpouse: false,
  incomeOverride: '',
};

const num = (value: string | undefined) => {
  const n = Number((value ?? '').replace(/,/g, ''));
  return Number.isFinite(n) && n > 0 ? n : 0;
};

const toForm = (data: TaxYearData | undefined): TaxForm => {
  if (!data) return EMPTY_FORM;
  const deductions: TaxForm['deductions'] = {};
  Object.entries(data.deductions ?? {}).forEach(([id, v]) => {
    if (v) deductions[id as DeductionId] = String(v);
  });
  return {
    deductions,
    withheld: data.withheld ? String(data.withheld) : '',
    hasNonEarningSpouse: !!data.hasNonEarningSpouse,
    incomeOverride:
      data.incomeOverride == null ? '' : String(data.incomeOverride),
  };
};

const toData = (form: TaxForm): TaxYearData => {
  const deductions: TaxYearData['deductions'] = {};
  Object.entries(form.deductions).forEach(([id, v]) => {
    const n = num(v);
    if (n) deductions[id as DeductionId] = n;
  });
  return {
    deductions,
    withheld: num(form.withheld),
    hasNonEarningSpouse: form.hasNonEarningSpouse,
    incomeOverride: form.incomeOverride.trim()
      ? num(form.incomeOverride)
      : null,
  };
};

export const currentTaxYear = () => new Date().getFullYear() + 543;

// The year someone is most likely working out: until the end of April that is
// still last year's, which is being filed.
export const filingTaxYear = (now = new Date()) =>
  now.getFullYear() + 543 - (now.getMonth() < 4 ? 1 : 0);

const pct = (rate: number) =>
  (Math.round(rate * 1000) / 10).toLocaleString('en-US', {
    maximumFractionDigits: 1,
  });

export const useTaxPlanner = (
  clientRef: RefObject<BoardSupabaseClient | null>,
  userId: string | undefined,
  transactions: Transaction[],
  lang: Lang,
  // The public calculator: no account, nothing saved to Supabase.
  { guest = false }: { guest?: boolean } = {}
) => {
  const tt = TAX_I18N[lang];
  const [taxData, setTaxData] = useState<TaxData>({});
  const [taxYear, setTaxYearState] = useState(currentTaxYear);
  const taxYearRef = useRef(taxYear);
  const [form, setForm] = useState<TaxForm>(EMPTY_FORM);
  const [saveState, setSaveState] = useState<
    'idle' | 'saving' | 'saved' | 'error'
  >('idle');

  const [importState, setImportState] = useState<
    'idle' | 'reading' | 'done' | 'error'
  >('idle');
  const [importMessages, setImportMessages] = useState<string[]>([]);

  const load = useCallback((client: BoardSupabaseClient) => {
    client
      .from('board_settings')
      .select('tax')
      .maybeSingle()
      .then(({ data, error }) => {
        const loaded =
          !error && data ? (data as { tax: TaxData | null }).tax : null;
        setTaxData(loaded ?? {});
        // Numbers from the public calculator wait here, unsaved, until the
        // user saves or discards them. They never replace a saved year.
        const draft = error ? null : readTaxDraft();
        if (draft && !loaded?.[String(draft.year)]) {
          taxYearRef.current = draft.year;
          setTaxYearState(draft.year);
          setForm(toForm(draft.data));
          setSaveState('idle');
          return;
        }
        if (draft) clearTaxDraft();
        setForm(toForm(loaded?.[String(taxYearRef.current)]));
        setSaveState('idle');
      });
  }, []);

  const clear = useCallback(() => {
    clearTaxDraft();
    setImportState('idle');
    setImportMessages([]);
    setTaxData({});
    setForm(EMPTY_FORM);
    setSaveState('idle');
  }, []);

  const setTaxYear = useCallback(
    (year: number) => {
      taxYearRef.current = year;
      setTaxYearState(year);
      // A guest has one set of numbers, so changing year keeps them.
      if (!guest) setForm(toForm(taxData[String(year)]));
      setSaveState('idle');
    },
    [guest, taxData]
  );

  const rules = TAX_RULES[taxYear] ?? TAX_RULES[LATEST_RULES_YEAR]!;

  const autoIncome = useMemo(() => {
    const ceYear = String(taxYear - 543);
    return transactions
      .filter((tx) => tx.type === 'income' && tx.date.startsWith(ceYear))
      .reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
  }, [transactions, taxYear]);

  const data = useMemo(() => toData(form), [form]);
  const income = data.incomeOverride ?? autoIncome;

  const result = useMemo(
    () =>
      calculateThaiTax(
        {
          annualIncome: income,
          deductions: data.deductions,
          hasNonEarningSpouse: data.hasNonEarningSpouse,
          withheld: data.withheld,
        },
        rules
      ),
    [data, income, rules]
  );

  const yearOptions = useMemo(() => {
    const years = new Set<number>([
      currentTaxYear(),
      ...Object.keys(TAX_RULES).map(Number),
      ...Object.keys(taxData).map(Number),
      taxYear,
    ]);
    transactions.forEach((tx) => {
      const y = Number(tx.date.slice(0, 4));
      if (y) years.add(y + 543);
    });
    return [...years].sort((a, b) => b - a);
  }, [taxData, taxYear, transactions]);

  const setDeduction = useCallback((id: DeductionId, value: string) => {
    setForm((prev) => ({
      ...prev,
      deductions: { ...prev.deductions, [id]: value },
    }));
    setSaveState('idle');
  }, []);

  const deductionRows = useMemo(
    () =>
      DEDUCTION_FIELDS.filter(({ id }) => isDeductionAvailable(id, rules)).map(
        ({ id, kind }) => {
          const room = roomLeft(id, result, rules);
          return {
            id,
            kind,
            label: tt.deductions[id],
            value: form.deductions[id] ?? '',
            onChange: (value: string) => setDeduction(id, value),
            usedLabel: fmtMoney(result.allowances[id]),
            roomLabel: room === null ? null : fmtMoney(room),
            isFull: room === 0 && result.allowances[id] > 0,
          };
        }
      ),
    [form.deductions, result, rules, setDeduction, tt]
  );

  const onIncomeOverrideChange = useCallback((value: string) => {
    setForm((prev) => ({ ...prev, incomeOverride: value }));
    setSaveState('idle');
  }, []);
  const onWithheldChange = useCallback((value: string) => {
    setForm((prev) => ({ ...prev, withheld: value }));
    setSaveState('idle');
  }, []);
  const onSpouseChange = useCallback((checked: boolean) => {
    setForm((prev) => ({ ...prev, hasNonEarningSpouse: checked }));
    setSaveState('idle');
  }, []);

  // Fills the form for the form's own tax year from a filed ภ.ง.ด.90/91
  // PDF. Read in the browser only: the file holds the taxpayer's ID and is
  // never uploaded. Nothing is saved until the user presses Save.
  const importTaxForm = useCallback(
    async (file: File) => {
      setImportState('reading');
      setImportMessages([]);
      let hadPassword = false;
      try {
        const text = await extractPdfText(file, {
          onPassword: (submit) => {
            hadPassword = true;
            submit(null);
          },
        });
        const parsed = parseTaxForm(text);
        if (!parsed) {
          setImportState('error');
          setImportMessages([tt.importNotForm]);
          return;
        }
        const deductions: TaxForm['deductions'] = {};
        Object.entries(parsed.deductions).forEach(([id, v]) => {
          deductions[id as DeductionId] = String(v);
        });
        taxYearRef.current = parsed.taxYear;
        setTaxYearState(parsed.taxYear);
        setForm({
          deductions,
          withheld: parsed.withheld ? String(parsed.withheld) : '',
          hasNonEarningSpouse: parsed.hasNonEarningSpouse,
          incomeOverride: parsed.income === null ? '' : String(parsed.income),
        });
        setSaveState('idle');
        setImportState('done');
        setImportMessages(
          [
            tt.importDone(parsed.formType, parsed.taxYear),
            parsed.taxOnForm === null
              ? null
              : tt.importTaxOnForm(fmtMoney(parsed.taxOnForm)),
            parsed.unsupported.length
              ? tt.importUnsupported(parsed.unsupported.join(', '))
              : null,
          ].filter((m): m is string => m !== null)
        );
      } catch {
        setImportState('error');
        setImportMessages([hadPassword ? tt.importPassword : tt.importError]);
      }
    },
    [tt]
  );

  // Empties this year's form; like any edit, it only sticks once saved.
  const clearYear = useCallback(() => {
    clearTaxDraft();
    setForm(EMPTY_FORM);
    setSaveState('idle');
    setImportState('idle');
    setImportMessages([]);
  }, []);

  // Back to what's saved for this year (undoes edits and an import).
  const discardChanges = useCallback(() => {
    clearTaxDraft();
    setForm(toForm(taxData[String(taxYearRef.current)]));
    setSaveState('idle');
    setImportState('idle');
    setImportMessages([]);
  }, [taxData]);

  const isDirty = useMemo(
    () =>
      JSON.stringify(data) !==
      JSON.stringify(toData(toForm(taxData[String(taxYear)]))),
    [data, taxData, taxYear]
  );
  const isEmpty = useMemo(
    () => JSON.stringify(data) === JSON.stringify(toData(EMPTY_FORM)),
    [data]
  );

  const [guestReady, setGuestReady] = useState(false);
  useEffect(() => {
    if (!guest) return;
    const draft = readTaxDraft();
    const year = draft?.year ?? filingTaxYear();
    taxYearRef.current = year;
    setTaxYearState(year);
    if (draft) setForm(toForm(draft.data));
    setGuestReady(true);
  }, [guest]);
  useEffect(() => {
    if (!guestReady) return;
    if (isEmpty) clearTaxDraft();
    else writeTaxDraft({ year: taxYear, data });
  }, [data, guestReady, isEmpty, taxYear]);

  const saveTax = useCallback(async () => {
    const client = clientRef.current;
    if (!client || !userId) return;
    setSaveState('saving');
    const next = { ...taxData, [String(taxYear)]: data };
    const { error } = await client
      .from('board_settings')
      .upsert({ user_id: userId, tax: next });
    if (error) {
      setSaveState('error');
      return;
    }
    clearTaxDraft();
    setTaxData(next);
    setSaveState('saved');
  }, [clientRef, data, taxData, taxYear, userId]);

  const brackets = useMemo(() => {
    const b = bracketBreakdown(result.netIncome, rules.brackets);
    const whole = (n: number) =>
      Math.round(n).toLocaleString('en-US', { maximumFractionDigits: 0 });
    const baht = (n: number) => `฿${whole(n)}`;
    const ratePct = (rate: number) => Math.round(rate * 100);
    const next = b.rows[b.currentIndex + 1];
    const lowerRow = b.rows[b.currentIndex - 1];
    const currentRate = ratePct(b.rows[b.currentIndex]!.rate);
    return {
      rows: b.rows.map((row) => {
        let note: string | null = null;
        let fillPct = 0;
        if (row.status === 'full') {
          note = tt.bracketFull(whole(row.amount));
          fillPct = 100;
        } else if (row.status === 'current') {
          if (row.upper === null) {
            note = tt.bracketTop(whole(row.amount));
            fillPct = 100;
          } else {
            note = tt.bracketUsed(
              whole(row.amount),
              whole(row.upper - row.lower - row.amount),
              ratePct(next?.rate ?? row.rate)
            );
            fillPct = (row.amount / (row.upper - row.lower)) * 100;
          }
        }
        return {
          key: String(row.lower),
          rangeLabel:
            row.upper === null
              ? tt.rangeFrom(whole(row.lower))
              : `${whole(row.lower === 0 ? 0 : row.lower + 1)} – ${whole(
                  row.upper
                )}`,
          rateLabel: row.rate === 0 ? tt.exempt : `${ratePct(row.rate)}%`,
          amountLabel: row.amount > 0 ? whole(row.amount) : '–',
          taxLabel: row.amount > 0 ? baht(row.tax) : '–',
          status: row.status,
          fillPct,
          note,
        };
      }),
      // Collapsed view: brackets up to the current one plus the next.
      collapsedCount: Math.min(b.rows.length, b.currentIndex + 2),
      netIncomeLabel: baht(result.netIncome),
      tips:
        currentRate === 0
          ? []
          : [
              tt.tipPerThousand(baht(10 * currentRate), currentRate),
              ...(b.toLowerBracket !== null && lowerRow
                ? [
                    tt.tipLower(
                      baht(Math.ceil(b.toLowerBracket)),
                      ratePct(lowerRow.rate)
                    ),
                  ]
                : []),
            ],
    };
  }, [result.netIncome, rules.brackets, tt]);

  let refundKind: 'refund' | 'owe' | 'even' = 'even';
  if (result.refund > 0) refundKind = 'refund';
  else if (result.refund < 0) refundKind = 'owe';

  return {
    tt,
    taxYear,
    setTaxYear,
    yearOptions,
    rulesFallbackNote:
      rules.year === taxYear ? null : tt.rulesFallback(taxYear, rules.year),
    autoIncomeLabel: fmtMoney(autoIncome),
    incomeOverride: form.incomeOverride,
    onIncomeOverrideChange,
    hasNonEarningSpouse: form.hasNonEarningSpouse,
    onSpouseChange,
    withheld: form.withheld,
    onWithheldChange,
    deductionRows,
    summary: {
      incomeLabel: fmtMoney(result.income),
      expenseLabel: fmtMoney(result.expense),
      personalLabel: fmtMoney(result.allowances.personal),
      totalAllowancesLabel: fmtMoney(result.totalAllowances),
      netIncomeLabel: fmtMoney(result.netIncome),
      taxLabel: fmtMoney(result.tax),
      bracketLabel: tt.bracket(Math.round(result.marginalRate * 100)),
      effectiveRateLabel: tt.effectiveRate(pct(result.effectiveRate)),
      showRefund: data.withheld > 0,
      refundKind,
      refundLabel: fmtMoney(Math.abs(result.refund)),
      withheldLabel: fmtMoney(data.withheld),
    },
    brackets,
    clearYear,
    discardChanges,
    isDirty,
    isEmpty,
    importTaxForm,
    importState,
    importMessages,
    saveTax,
    saveState,
    load,
    clear,
  };
};

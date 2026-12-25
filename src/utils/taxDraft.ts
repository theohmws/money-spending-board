import type { TaxYearData } from '@/hooks/useTaxPlanner';

// What a visitor typed into the public tax calculator (/tax), handed to the
// Tax tab after they sign up. sessionStorage, not localStorage: it holds
// salary figures, so it must not outlive the browser tab. It does survive the
// Google sign-in redirect.
const KEY = 'msb_tax_draft';

export type TaxDraft = { year: number; data: TaxYearData };

export const readTaxDraft = (): TaxDraft | null => {
  try {
    const draft = JSON.parse(sessionStorage.getItem(KEY) ?? 'null');
    return typeof draft?.year === 'number' && draft.data?.deductions
      ? (draft as TaxDraft)
      : null;
  } catch {
    return null;
  }
};

export const writeTaxDraft = (draft: TaxDraft) => {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(draft));
  } catch {
    // storage unavailable: the calculator still works, nothing carries over
  }
};

export const clearTaxDraft = () => {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // storage unavailable: nothing to clear
  }
};

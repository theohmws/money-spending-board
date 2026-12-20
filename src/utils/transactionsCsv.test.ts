import type { Transaction } from '@/utils/BoardConfig';
import type { CsvLabels } from '@/utils/transactionsCsv';
import { buildTransactionsCsv, csvFileName } from '@/utils/transactionsCsv';

const labels: CsvLabels = {
  headers: {
    date: 'Date',
    type: 'Type',
    category: 'Category',
    note: 'Note',
    amount: 'Amount',
    source: 'Source',
    needsReview: 'Needs review',
  },
  types: { expense: 'Expense', income: 'Income', transfer: 'Transfer' },
  categories: { needs: 'Needs', savings: 'Savings', wants: 'Wants' },
  yes: 'Yes',
  no: 'No',
};

const tx = (overrides: Partial<Transaction>): Transaction => ({
  id: 'a',
  type: 'expense',
  category: 'needs',
  note: '',
  amount: 100,
  date: '2026-12-01',
  source: null,
  needs_review: false,
  ...overrides,
});

const rows = (csv: string) => csv.replace(/^\uFEFF/, '').split('\r\n');

describe('buildTransactionsCsv', () => {
  it('starts with a BOM and a header row', () => {
    const csv = buildTransactionsCsv([], labels);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(rows(csv)).toEqual([
      'Date,Type,Category,Note,Amount,Source,Needs review',
      '',
    ]);
  });

  it('writes one row per transaction, oldest first', () => {
    const csv = buildTransactionsCsv(
      [
        tx({ id: 'b', date: '2026-12-05', note: 'Rent', amount: 8000 }),
        tx({
          id: 'a',
          date: '2026-12-01',
          type: 'income',
          category: null,
          note: 'Salary',
          amount: 30000.5,
        }),
        tx({
          id: 'c',
          date: '2026-12-05',
          type: 'transfer',
          category: null,
          amount: 500,
          source: 'slip_ocr:kbank',
          needs_review: true,
        }),
      ],
      labels
    );
    expect(rows(csv).slice(1, 4)).toEqual([
      '2026-12-01,Income,,Salary,30000.5,,No',
      '2026-12-05,Expense,Needs,Rent,8000,,No',
      '2026-12-05,Transfer,,,500,slip_ocr:kbank,Yes',
    ]);
  });

  it('quotes commas, quotes and line breaks', () => {
    const csv = buildTransactionsCsv(
      [tx({ note: 'Coffee, "large"\nto go' })],
      labels
    );
    expect(rows(csv.replace('\nto', '\\nto'))[1]).toBe(
      '2026-12-01,Expense,Needs,"Coffee, ""large""\\nto go",100,,No'
    );
  });

  it('keeps Thai text as is', () => {
    const csv = buildTransactionsCsv([tx({ note: 'ค่าข้าว' })], labels);
    expect(rows(csv)[1]).toBe('2026-12-01,Expense,Needs,ค่าข้าว,100,,No');
  });

  it('stops a note from running as a spreadsheet formula', () => {
    const csv = buildTransactionsCsv(
      [tx({ note: '=HYPERLINK("http://x")' }), tx({ id: 'b', note: '-5' })],
      labels
    );
    expect(rows(csv)[1]).toBe(
      '2026-12-01,Expense,Needs,"\'=HYPERLINK(""http://x"")",100,,No'
    );
    expect(rows(csv)[2]).toBe("2026-12-01,Expense,Needs,'-5,100,,No");
  });
});

describe('csvFileName', () => {
  it('names the file after the date', () => {
    expect(csvFileName('2026-12-20')).toBe('money-board-2026-12-20.csv');
  });
});

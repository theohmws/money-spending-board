import type { CategoryId, Transaction, TxType } from '@/utils/BoardConfig';

export type CsvLabels = {
  headers: {
    date: string;
    type: string;
    category: string;
    note: string;
    amount: string;
    source: string;
    needsReview: string;
  };
  types: Record<TxType, string>;
  categories: Record<CategoryId, string>;
  yes: string;
  no: string;
};

// Excel only reads a CSV as UTF-8 (so Thai text isn't garbled) when the file
// starts with a byte-order mark.
const UTF8_BOM = '\uFEFF';

// A cell that starts with one of these is run as a formula by Excel/Sheets,
// so a note like "=HYPERLINK(...)" could do something on open. Prefixing a
// quote makes it plain text. Only text cells go through this: amounts are
// numbers we wrote ourselves.
const FORMULA_START = /^[=+\-@\t\r]/;

const textCell = (value: string) => {
  const safe = FORMULA_START.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

// Oldest first, so the file reads like a ledger. `id` breaks ties between
// same-day rows so the order is stable between exports.
export const buildTransactionsCsv = (
  transactions: Transaction[],
  labels: CsvLabels
): string => {
  const { headers } = labels;
  const lines = [
    [
      headers.date,
      headers.type,
      headers.category,
      headers.note,
      headers.amount,
      headers.source,
      headers.needsReview,
    ]
      .map(textCell)
      .join(','),
  ];

  transactions
    .slice()
    .sort((a, b) => {
      if (a.date !== b.date) return a.date < b.date ? -1 : 1;
      if (a.id === b.id) return 0;
      return a.id < b.id ? -1 : 1;
    })
    .forEach((tx) => {
      lines.push(
        [
          textCell(tx.date),
          textCell(labels.types[tx.type]),
          textCell(tx.category ? labels.categories[tx.category] : ''),
          textCell(tx.note ?? ''),
          String(Number(tx.amount)),
          textCell(tx.source ?? ''),
          textCell(tx.needs_review ? labels.yes : labels.no),
        ].join(',')
      );
    });

  return `${UTF8_BOM}${lines.join('\r\n')}\r\n`;
};

export const csvFileName = (today: string) => `money-board-${today}.csv`;

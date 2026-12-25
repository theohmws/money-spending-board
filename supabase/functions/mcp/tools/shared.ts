// Shared by the tool files. Deno-only, like index.ts.
import type { McpServer } from 'npm:@modelcontextprotocol/server@2.6.0';
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { z } from 'npm:zod@4';

import { isMonth } from '../board.ts';

export type Context = {
  server: McpServer;
  // Carries the user's own token, so row level security applies.
  // deno-lint-ignore no-explicit-any
  supabase: SupabaseClient<any, any, any>;
  userId: string;
  today: string;
};

const PAGE_SIZE = 1000;

export const READ = { readOnlyHint: true, openWorldHint: false };
export const ADD = {
  readOnlyHint: false,
  destructiveHint: false,
  idempotentHint: false,
  openWorldHint: false,
};
// Overwrites or removes something, so Claude should ask first.
export const CHANGE = {
  readOnlyHint: false,
  destructiveHint: true,
  idempotentHint: true,
  openWorldHint: false,
};

export const result = (value: unknown) => ({
  content: [{ type: 'text' as const, text: JSON.stringify(value) }],
});
export const failure = (message: string) => ({
  content: [{ type: 'text' as const, text: message }],
  isError: true,
});

// The user sees a plain message; the cause goes to the function's logs.
export const dbFailure = (
  message: string,
  error: { code: string; message: string }
) => {
  console.error(message, error.code, error.message);
  return failure(message);
};

export const month = z
  .string()
  .refine(isMonth, 'Use YYYY-MM')
  .describe('Calendar month as YYYY-MM, in the Gregorian calendar');
export const date = z.iso
  .date()
  .describe('YYYY-MM-DD, in the Gregorian calendar (Buddhist year - 543)');
export const type = z
  .enum(['expense', 'income', 'transfer'])
  .describe('transfer = moved between the user’s own accounts');
export const category = z
  .enum(['needs', 'wants', 'savings'])
  .describe('Expenses only. needs = essentials, wants = nice to have');
export const amount = z.number().positive().describe('Baht, always positive');
export const note = z.string().max(200).describe('What it was for');

// The Data API silently caps each response, so read until a page is empty
// (same as fetchAllTransactions in the board). `before` is exclusive.
export const readTransactions = async (
  { supabase, userId }: Context,
  start: string,
  before: string
) => {
  const rows: {
    type: 'expense' | 'income' | 'transfer';
    category: 'needs' | 'savings' | 'wants' | null;
    amount: number;
    date: string;
  }[] = [];
  for (;;) {
    const { data, error } = await supabase
      .from('transactions')
      .select('type, category, amount, date')
      .eq('user_id', userId)
      .gte('date', start)
      .lt('date', before)
      .order('date', { ascending: false })
      .order('id', { ascending: true })
      .range(rows.length, rows.length + PAGE_SIZE - 1);
    if (error) return { rows, error };
    if (data.length === 0) return { rows, error: null };
    rows.push(...data);
  }
};

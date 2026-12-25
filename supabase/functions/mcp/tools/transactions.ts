import { z } from 'npm:zod@4';

import {
  guessCategory,
  parsePayload,
} from '../../shortcut-transaction/payload.ts';
import {
  CLAUDE_SOURCE,
  likePattern,
  MAX_SUMMARY_MONTHS,
  monthBounds,
  monthsEndingAt,
  parseBudget,
  summarizeMonth,
} from '../board.ts';
import {
  ADD,
  amount,
  category,
  CHANGE,
  type Context,
  date,
  dbFailure,
  failure,
  month,
  note,
  READ,
  readTransactions,
  result,
  type,
} from './shared.ts';

const TX_COLUMNS =
  'id, type, category, note, amount, date, source, needs_review';

export const registerTransactionTools = (context: Context) => {
  const { server, supabase, userId, today } = context;

  server.registerTool(
    'list_transactions',
    {
      title: 'List transactions',
      description:
        'List or search the user’s transactions, newest first. Returns total_matching, so you can tell when more pages exist.',
      inputSchema: z.object({
        from: date.optional(),
        to: date.optional(),
        type: type.optional(),
        category: category.optional(),
        search: z.string().max(100).optional().describe('Text in the note'),
        needs_review: z
          .boolean()
          .optional()
          .describe('true = only entries waiting for the user to check'),
        limit: z.number().int().min(1).max(200).default(50),
        offset: z.number().int().min(0).default(0),
      }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async (args) => {
      let query = supabase
        .from('transactions')
        .select(TX_COLUMNS, { count: 'exact' })
        .eq('user_id', userId);
      if (args.from) query = query.gte('date', args.from);
      if (args.to) query = query.lte('date', args.to);
      if (args.type) query = query.eq('type', args.type);
      if (args.category) query = query.eq('category', args.category);
      if (args.search?.trim()) {
        query = query.ilike('note', likePattern(args.search));
      }
      if (args.needs_review !== undefined) {
        query = query.eq('needs_review', args.needs_review);
      }
      const { data, error, count } = await query
        .order('date', { ascending: false })
        .order('id', { ascending: true })
        .range(args.offset, args.offset + args.limit - 1);
      // PGRST103: the offset is past the last row.
      if (error && error.code !== 'PGRST103') {
        return dbFailure('Could not load transactions. Try again.', error);
      }
      return result({ total_matching: count, transactions: data ?? [] });
    }
  );

  server.registerTool(
    'get_monthly_summary',
    {
      title: 'Get monthly summary',
      description:
        'Income, spending, balance and the needs/wants/savings budget for one or more months, newest first. For savings, "left" is what remains to reach the goal; for the others, a negative "left" is over budget.',
      inputSchema: z.object({
        month: month
          .optional()
          .describe('Last month to include, YYYY-MM. Defaults to this month'),
        months: z
          .number()
          .int()
          .min(1)
          .max(MAX_SUMMARY_MONTHS)
          .default(1)
          .describe('How many months, counting back from `month`'),
      }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async (args) => {
      const months = monthsEndingAt(
        args.month ?? today.slice(0, 7),
        args.months
      );
      const { data: settings, error: settingsError } = await supabase
        .from('board_settings')
        .select('ratios, profile')
        .eq('user_id', userId)
        .maybeSingle();
      if (settingsError) {
        return dbFailure(
          'Could not load the budget. Try again.',
          settingsError
        );
      }
      const { rows, error } = await readTransactions(
        context,
        monthBounds(months.at(-1)!).start,
        monthBounds(months[0]!).before
      );
      if (error) {
        return dbFailure('Could not load transactions. Try again.', error);
      }

      const budget = parseBudget(settings);
      return result({
        currency: 'THB',
        months: months.map((m) => summarizeMonth(m, rows, budget)),
      });
    }
  );

  server.registerTool(
    'add_transaction',
    {
      title: 'Add transaction',
      description:
        'Record one expense, income or transfer. Call it once per entry, and only for entries the user asked to record.',
      inputSchema: z.object({
        type: type.default('expense'),
        amount,
        note,
        category: category
          .optional()
          .describe(
            'Expenses only. Leave out to use the user’s own keyword rules; the entry is then marked for review'
          ),
        date: date
          .optional()
          .describe('YYYY-MM-DD, Gregorian. Defaults to today'),
      }),
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: false,
      },
    },
    async (args) => {
      const parsed = parsePayload(args);
      if (!parsed.ok) return failure(parsed.error);
      if (parsed.value.kind !== 'insert') return failure('Unexpected id');
      const entry = parsed.value;

      let guessed = false;
      let entryCategory = entry.category;
      if (entry.type === 'expense' && !entryCategory) {
        const { data: rules } = await supabase
          .from('import_category_rules')
          .select('keyword, category')
          .eq('user_id', userId);
        entryCategory = guessCategory(entry.note ?? '', rules ?? []);
        guessed = true;
      }

      const { data, error } = await supabase
        .from('transactions')
        .insert({
          id: crypto.randomUUID(),
          user_id: userId,
          type: entry.type,
          category: entryCategory,
          note:
            entry.note ??
            { expense: 'Expense', income: 'Income', transfer: 'Transfer' }[
              entry.type
            ],
          amount: entry.amount,
          date: entry.date ?? today,
          source: CLAUDE_SOURCE,
          needs_review: guessed,
        })
        .select(TX_COLUMNS)
        .single();
      if (error)
        return dbFailure(
          'Could not save the transaction. Nothing was added.',
          error
        );
      return result({ status: 'added', transaction: data });
    }
  );

  server.registerTool(
    'update_transaction',
    {
      title: 'Edit transaction',
      description:
        'Change an existing transaction. Get its id from list_transactions and send only the fields to change.',
      inputSchema: z.object({
        id: z.string().min(1),
        type: type.optional(),
        amount: amount.optional(),
        note: note.min(1).optional(),
        category: category.optional(),
        date: date.optional(),
        reviewed: z
          .literal(true)
          .optional()
          .describe(
            'Marks the entry as checked. Only when the user says it is right'
          ),
      }),
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async ({ reviewed, ...args }) => {
      const { data: current, error: readError } = await supabase
        .from('transactions')
        .select(TX_COLUMNS)
        .eq('id', args.id)
        .eq('user_id', userId)
        .maybeSingle();
      if (readError) {
        return dbFailure(
          'Could not load the transaction. Try again.',
          readError
        );
      }
      if (!current) return failure('No transaction with that id.');

      const { id: _id, ...fields } = args;
      let changes: Record<string, unknown> = {};
      if (Object.keys(fields).length > 0) {
        const parsed = parsePayload(args);
        if (!parsed.ok) return failure(parsed.error);
        if (parsed.value.kind !== 'update') return failure('id is required');
        changes = parsed.value.changes;
      }
      if (reviewed) changes = { ...changes, needs_review: false };
      if (Object.keys(changes).length === 0)
        return failure('Nothing to update');

      // Only expenses carry a category, and every expense needs one.
      const next = { ...current, ...changes };
      if (next.type === 'expense' && !next.category) {
        return failure('An expense needs a category: needs, wants or savings.');
      }
      if (next.type !== 'expense') changes.category = null;

      const { data, error } = await supabase
        .from('transactions')
        .update(changes)
        .eq('id', args.id)
        .eq('user_id', userId)
        .select(TX_COLUMNS)
        .single();
      if (error) return dbFailure('Could not save the change.', error);
      return result({ status: 'updated', before: current, transaction: data });
    }
  );

  server.registerTool(
    'delete_transaction',
    {
      title: 'Delete transaction',
      description:
        'Permanently delete one transaction by id. Only for an entry the user asked to delete. Returns it, so add_transaction can record it again if that was a mistake.',
      inputSchema: z.object({ id: z.string().min(1) }),
      annotations: CHANGE,
    },
    async ({ id }) => {
      const { data, error } = await supabase
        .from('transactions')
        .delete()
        .eq('id', id)
        .eq('user_id', userId)
        .select(TX_COLUMNS)
        .maybeSingle();
      if (error) return dbFailure('Could not delete the transaction.', error);
      if (!data) return failure('No transaction with that id.');
      return result({ status: 'deleted', transaction: data });
    }
  );
};

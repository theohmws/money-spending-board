import { z } from 'npm:zod@4';

import {
  itemGaps,
  looksSensitive,
  mapScore,
  MONEY_MAP_CATEGORIES,
  type MoneyMapFields,
  netValue,
  tidyFields,
} from '../../../../src/utils/moneyMapRules.ts';
import {
  ADD,
  CHANGE,
  type Context,
  dbFailure,
  failure,
  READ,
  result,
} from './shared.ts';

const COLUMNS =
  'id, category, name, detail, value, beneficiary, docs_location, todo, family_told';

const SENSITIVE =
  'Not saved: this looks like a full account, card or ID number, a password or a recovery phrase. The money map only says where things are; use at most the last 4 digits.';

// Same limits as the table's own checks.
const category = z
  .enum(MONEY_MAP_CATEGORIES)
  .describe('digital = online accounts and crypto; contact = a person to call');
const text = (max: number, description: string) =>
  z.string().max(max).describe(description);
const fields = {
  detail: text(1000, 'Short description. Never a full account or ID number'),
  value: z
    .number()
    .min(0)
    .max(999_999_999_999)
    .describe('Approximate baht, positive also for a debt'),
  beneficiary: text(200, 'Who receives it'),
  docs_location: text(1000, 'Where the documents are kept'),
  todo: text(2000, 'What the family should do, or who to contact'),
  family_told: z.boolean().describe('The family already knows about it'),
};

export const registerMoneyMapTools = ({
  server,
  supabase,
  userId,
}: Context) => {
  server.registerTool(
    'list_money_map',
    {
      title: 'List money map',
      description:
        'The user’s money map: where each account, policy, fund, asset, debt and contact is, with what is still missing for the family to find it (gaps), how complete it is, and the approximate net value.',
      inputSchema: z.object({}),
      annotations: READ,
    },
    async () => {
      const { data, error } = await supabase
        .from('money_map_items')
        .select(COLUMNS)
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (error) return dbFailure('Could not load the money map.', error);
      return result({
        percent_complete: mapScore(data).percent,
        net_value: netValue(data),
        items: data.map((item) => ({ ...item, gaps: itemGaps(item) })),
      });
    }
  );

  server.registerTool(
    'add_money_map_item',
    {
      title: 'Add to money map',
      description:
        'Add one item to the money map. Never include passwords, PINs, recovery phrases or full account numbers.',
      inputSchema: z.object({
        category,
        name: z.string().trim().min(1).max(200),
        detail: fields.detail.default(''),
        value: fields.value.default(0),
        beneficiary: fields.beneficiary.default(''),
        docs_location: fields.docs_location.default(''),
        todo: fields.todo.default(''),
        family_told: fields.family_told.default(false),
      }),
      annotations: ADD,
    },
    async (args) => {
      const item = tidyFields(args);
      if (looksSensitive(item)) return failure(SENSITIVE);
      const { data, error } = await supabase
        .from('money_map_items')
        .insert({ ...item, user_id: userId })
        .select(COLUMNS)
        .single();
      if (error) return dbFailure('Could not save the item.', error);
      return result({ status: 'added', item: data });
    }
  );

  server.registerTool(
    'update_money_map_item',
    {
      title: 'Edit money map item',
      description:
        'Change one money map item. Get its id from list_money_map and send only the fields to change.',
      inputSchema: z.object({
        id: z.uuid(),
        category: category.optional(),
        name: z.string().trim().min(1).max(200).optional(),
        detail: fields.detail.optional(),
        value: fields.value.optional(),
        beneficiary: fields.beneficiary.optional(),
        docs_location: fields.docs_location.optional(),
        todo: fields.todo.optional(),
        family_told: fields.family_told.optional(),
      }),
      annotations: CHANGE,
    },
    async ({ id, ...changes }) => {
      const { data: current, error: readError } = await supabase
        .from('money_map_items')
        .select(COLUMNS)
        .eq('id', id)
        .eq('user_id', userId)
        .maybeSingle();
      if (readError) return dbFailure('Could not load the item.', readError);
      if (!current) return failure('No money map item with that id.');

      const item = tidyFields({ ...(current as MoneyMapFields), ...changes });
      if (looksSensitive(item)) return failure(SENSITIVE);
      const { data, error } = await supabase
        .from('money_map_items')
        .update({ ...item, updated_at: new Date().toISOString() })
        .eq('id', id)
        .eq('user_id', userId)
        .select(COLUMNS)
        .single();
      if (error) return dbFailure('Could not save the item.', error);
      return result({ status: 'updated', before: current, item: data });
    }
  );

  server.registerTool(
    'delete_money_map_item',
    {
      title: 'Delete money map item',
      description:
        'Permanently delete one money map item by id. Only for an item the user asked to delete. Returns it, so it can be added again.',
      inputSchema: z.object({ id: z.uuid() }),
      annotations: CHANGE,
    },
    async ({ id }) => {
      const { data, error } = await supabase
        .from('money_map_items')
        .delete()
        .eq('id', id)
        .eq('user_id', userId)
        .select(COLUMNS)
        .maybeSingle();
      if (error) return dbFailure('Could not delete the item.', error);
      if (!data) return failure('No money map item with that id.');
      return result({ status: 'deleted', item: data });
    }
  );
};

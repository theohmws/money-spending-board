import { z } from 'npm:zod@4';

import {
  AVATAR_COLORS,
  DEFAULT_BADGE_COLORS,
  DEFAULT_CATEGORY_META,
  DEFAULT_PROFILE,
  ICON_DEFS,
  PALETTE,
} from '../../../../src/utils/boardDefaults.ts';
import { parseBudget } from '../board.ts';
import {
  ADD,
  category,
  CHANGE,
  type Context,
  dbFailure,
  failure,
  READ,
  result,
} from './shared.ts';

// Names for the board's swatches, in the order they appear there.
const COLORS = ['pink', 'green', 'orange', 'blue', 'purple'] as const;
const AVATARS = ['green', 'blue', 'orange', 'pink', 'purple'] as const;
const ICONS = ICON_DEFS.map(({ id }) => id);

const paletteName = (hex: string) =>
  COLORS[PALETTE.findIndex(({ color }) => color === hex)] ?? hex;
const avatarName = (hex: string) => AVATARS[AVATAR_COLORS.indexOf(hex)] ?? hex;
const color = z.enum(COLORS);
const look = z.object({
  icon: z.enum(ICONS as [string, ...string[]]).optional(),
  color: color.optional(),
});
const percent = z.number().min(0).max(100);

export const registerSettingsTools = ({
  server,
  supabase,
  userId,
}: Context) => {
  const loadSettings = () =>
    supabase
      .from('board_settings')
      .select('ratios, profile, category_meta, badge_colors, own_names')
      .eq('user_id', userId)
      .maybeSingle();

  type Row = NonNullable<Awaited<ReturnType<typeof loadSettings>>['data']>;
  const withDefaults = (row: Row | null) => ({
    budget: parseBudget(row),
    profile: { ...DEFAULT_PROFILE, ...row?.profile },
    categoryMeta: {
      ...DEFAULT_CATEGORY_META,
      ...row?.category_meta,
    } as typeof DEFAULT_CATEGORY_META,
    badgeColors: { ...DEFAULT_BADGE_COLORS, ...row?.badge_colors },
    ownNames: (row?.own_names ?? []) as string[],
  });
  const describe = (row: Row | null) => {
    const { budget, profile, categoryMeta, badgeColors, ownNames } =
      withDefaults(row);
    return {
      name: profile.name,
      monthly_income: budget.monthlyIncome || null,
      budget_split: budget.ratios,
      own_names: ownNames,
      category_look: Object.fromEntries(
        Object.entries(categoryMeta).map(([id, meta]) => [
          id,
          { icon: meta.icon, color: paletteName(meta.color) },
        ])
      ),
      avatar_color: avatarName(profile.avatarColor),
      needs_review_badge_color: paletteName(badgeColors.needsReview.color),
      source_badge_color: paletteName(badgeColors.source.color),
    };
  };

  server.registerTool(
    'get_settings',
    {
      title: 'Get settings',
      description:
        'The user’s settings: name, monthly income, budget split, colours and icons, own names (used to recognise transfers between their own accounts on bank slips), and the keyword rules that pick a category.',
      inputSchema: z.object({}),
      annotations: READ,
    },
    async () => {
      const [settings, rules] = await Promise.all([
        loadSettings(),
        supabase
          .from('import_category_rules')
          .select('id, keyword, category')
          .eq('user_id', userId),
      ]);
      const error = settings.error ?? rules.error;
      if (error) return dbFailure('Could not load the settings.', error);
      return result({
        ...describe(settings.data),
        category_rules: rules.data,
      });
    }
  );

  server.registerTool(
    'update_settings',
    {
      title: 'Edit settings',
      description:
        'Change the user’s settings. Send only what changes. The budget split must add up to 100.',
      inputSchema: z.object({
        name: z.string().trim().max(200).optional(),
        monthly_income: z
          .number()
          .min(0)
          .nullable()
          .optional()
          .describe('Baht. null = budget from the income recorded each month'),
        budget_split: z
          .object({ needs: percent, wants: percent, savings: percent })
          .optional(),
        own_names: z
          .array(z.string().trim().min(1).max(200))
          .max(20)
          .optional()
          .describe('Replaces the whole list. Thai and English separately'),
        category_look: z
          .object({
            needs: look.optional(),
            wants: look.optional(),
            savings: look.optional(),
          })
          .optional(),
        avatar_color: z.enum(AVATARS).optional(),
        needs_review_badge_color: color.optional(),
        source_badge_color: color.optional(),
      }),
      annotations: CHANGE,
    },
    async (args) => {
      const split = args.budget_split;
      if (split && split.needs + split.wants + split.savings !== 100) {
        return failure(
          'The budget split must add up to 100. Nothing was saved.'
        );
      }
      const { data: row, error: readError } = await loadSettings();
      if (readError)
        return dbFailure('Could not load the settings.', readError);
      const current = withDefaults(row);
      const swatch = (name: (typeof COLORS)[number]) =>
        PALETTE[COLORS.indexOf(name)]!;

      // Only the columns that change, so nothing else is overwritten.
      const changes: Record<string, unknown> = {};
      if (split) changes.ratios = split;
      if (args.own_names) changes.own_names = args.own_names;
      if (
        args.name !== undefined ||
        args.monthly_income !== undefined ||
        args.avatar_color
      ) {
        changes.profile = {
          ...current.profile,
          ...(args.name !== undefined && { name: args.name }),
          // The board keeps what was typed, so this one is text.
          ...(args.monthly_income !== undefined && {
            monthlyIncome: args.monthly_income
              ? String(args.monthly_income)
              : '',
          }),
          ...(args.avatar_color && {
            avatarColor: AVATAR_COLORS[AVATARS.indexOf(args.avatar_color)],
            avatarSource: 'color',
          }),
        };
      }
      if (args.category_look) {
        const meta: Record<string, unknown> = { ...current.categoryMeta };
        for (const [id, value] of Object.entries(args.category_look)) {
          if (!value) continue;
          meta[id] = {
            ...current.categoryMeta[id as 'needs'],
            ...(value.icon && { icon: value.icon }),
            ...(value.color && swatch(value.color)),
          };
        }
        changes.category_meta = meta;
      }
      if (args.needs_review_badge_color || args.source_badge_color) {
        changes.badge_colors = {
          needsReview: args.needs_review_badge_color
            ? swatch(args.needs_review_badge_color)
            : current.badgeColors.needsReview,
          source: args.source_badge_color
            ? swatch(args.source_badge_color)
            : current.badgeColors.source,
        };
      }
      if (Object.keys(changes).length === 0)
        return failure('Nothing to update');

      const { error } = await supabase
        .from('board_settings')
        .upsert({ user_id: userId, ...changes });
      if (error) return dbFailure('Could not save the settings.', error);
      const { data: saved } = await loadSettings();
      return result({
        status: 'saved',
        before: describe(row),
        settings: describe(saved),
      });
    }
  );

  server.registerTool(
    'add_category_rule',
    {
      title: 'Add category rule',
      description:
        'Add a keyword rule: imported entries whose text contains the keyword get this category. The longest matching keyword wins. To change a rule, delete it and add a new one.',
      inputSchema: z.object({
        keyword: z.string().trim().min(1).max(200),
        category,
      }),
      annotations: ADD,
    },
    async (args) => {
      const { data, error } = await supabase
        .from('import_category_rules')
        .insert({ ...args, user_id: userId })
        .select('id, keyword, category')
        .single();
      if (error) return dbFailure('Could not save the rule.', error);
      return result({ status: 'added', rule: data });
    }
  );

  server.registerTool(
    'delete_category_rule',
    {
      title: 'Delete category rule',
      description: 'Delete one keyword rule by its id from get_settings.',
      inputSchema: z.object({ id: z.uuid() }),
      annotations: CHANGE,
    },
    async ({ id }) => {
      const { data, error } = await supabase
        .from('import_category_rules')
        .delete()
        .eq('id', id)
        .eq('user_id', userId)
        .select('id, keyword, category')
        .maybeSingle();
      if (error) return dbFailure('Could not delete the rule.', error);
      if (!data) return failure('No rule with that id.');
      return result({ status: 'deleted', rule: data });
    }
  );
};

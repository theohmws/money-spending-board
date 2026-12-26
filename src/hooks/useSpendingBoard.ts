'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useApiTokens } from '@/hooks/useApiTokens';
import type { BoardSupabaseClient } from '@/hooks/useAuthSession';
import { useAuthSession } from '@/hooks/useAuthSession';
import { useBoardSettings } from '@/hooks/useBoardSettings';
import { useCategoryMeta } from '@/hooks/useCategoryMeta';
import { useConnectedApps } from '@/hooks/useConnectedApps';
import {
  IMPORT_SOURCES,
  useCreditCardImport,
} from '@/hooks/useCreditCardImport';
import { useDeviceCode } from '@/hooks/useDeviceCode';
import { useI18n } from '@/hooks/useI18n';
import { useImportCategoryRules } from '@/hooks/useImportCategoryRules';
import { useMoneyMap } from '@/hooks/useMoneyMap';
import { useMoneyMapSharing } from '@/hooks/useMoneyMapSharing';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { useProfile } from '@/hooks/useProfile';
import { useRatios } from '@/hooks/useRatios';
import { useTaxPlanner } from '@/hooks/useTaxPlanner';
import { useTheme } from '@/hooks/useTheme';
import { useTransactions } from '@/hooks/useTransactions';
import type { CategoryId, I18nDict } from '@/utils/BoardConfig';
import {
  CAT_ITEMS,
  CAT_NAMES,
  DEFAULT_CATEGORY_META,
  GROUPS,
  ICON_MAP,
  PALETTE,
  SLIP_VIEWER_SHORTCUT,
} from '@/utils/BoardConfig';
import {
  fmtMoney,
  fmtSignedMoney,
  monthKey,
  previousMonthKey,
  slipLinkAvailable,
  slipShortcutUrl,
  todayStr,
} from '@/utils/boardHelpers';
import { graphSummary } from '@/utils/graphSummary';
import { buildTransactionsCsv, csvFileName } from '@/utils/transactionsCsv';

// Only `needs` gets an explicit placement (spanning both columns of row 1,
// full-width); savings/wants are left to grid auto-flow, which places them
// in row 2 automatically once row 1 is fully occupied. Avoids the old
// two-row-tall needs card whose content didn't fill that much height.
// Short badge text per `transactions.source` value; a source not listed here
// (including null = manually entered) gets no badge.
const SOURCE_LABELS: Record<string, string | ((t: I18nDict) => string)> = {
  ktc_import: 'KTC',
  ios_shortcut: (t) => t.shortcutBadgeLabel,
  slip_ocr: (t) => t.slipBadgeLabel,
  claude: 'Claude',
};

// Same order as the 50/30/20 label next to the cards.
const BUDGET_ORDER: CategoryId[] = ['needs', 'wants', 'savings'];

export type BoardTab = 'overview' | 'graph' | 'tax' | 'profile' | 'map';

export const TREND_MONTH_LIMIT_OPTIONS = [3, 6, 12, 15, 24] as const;
export type TrendMonthLimit = (typeof TREND_MONTH_LIMIT_OPTIONS)[number];

export const useSpendingBoard = () => {
  const { lang, toggleLang, t } = useI18n();
  const {
    theme,
    setTheme,
    palette: colorPalette,
    setPalette,
    themeTokens,
  } = useTheme();
  const isOnline = useOnlineStatus();
  const locale = lang === 'en' ? 'en-US' : 'th-TH';

  // Mirrors the auth session's userId specifically for the hooks below —
  // set synchronously inside handleSessionResolved, since useAuthSession's
  // own session/client aren't reachable until after it's called, and it
  // needs handleSessionResolved (built from these hooks' `load`) as an
  // argument. (email/client themselves are passed straight through to each
  // slice's `load` from handleSessionResolved's own arguments, not mirrored
  // in state, since they're only needed at load time.)
  const [resolvedUserId, setResolvedUserId] = useState<string | undefined>(
    undefined
  );
  const clientRefLocal = useRef<BoardSupabaseClient | null>(null);

  const ratiosSlice = useRatios(clientRefLocal, resolvedUserId, t);
  const profileSlice = useProfile(clientRefLocal, resolvedUserId, t);
  const categoryMetaSlice = useCategoryMeta(clientRefLocal, resolvedUserId, t);
  const txSlice = useTransactions(clientRefLocal, resolvedUserId, t, locale);
  const importRulesSlice = useImportCategoryRules(
    clientRefLocal,
    resolvedUserId,
    t
  );
  const boardSettingsSlice = useBoardSettings(
    clientRefLocal,
    resolvedUserId,
    t
  );
  const apiTokensSlice = useApiTokens(clientRefLocal, resolvedUserId, t);
  const connectedApps = useConnectedApps(clientRefLocal, lang);
  const taxSlice = useTaxPlanner(
    clientRefLocal,
    resolvedUserId,
    txSlice.transactions,
    lang
  );
  const moneyMapSlice = useMoneyMap(
    clientRefLocal,
    resolvedUserId,
    lang,
    locale
  );
  const moneyMapSharingSlice = useMoneyMapSharing(
    clientRefLocal,
    resolvedUserId,
    lang,
    locale
  );
  const { deviceCode, onDeviceCodeChange } = useDeviceCode();
  const creditCardImportSlice = useCreditCardImport(
    t,
    txSlice.transactions,
    importRulesSlice.guessCategory,
    txSlice.bulkInsertTransactions
  );

  const [showRuleInfo, setShowRuleInfo] = useState(false);
  const [showImportSettings, setShowImportSettings] = useState(false);
  const [showApiTokens, setShowApiTokens] = useState(false);
  const [transactionFilter, setTransactionFilter] = useState<
    'all' | 'needsReview'
  >('all');

  const [activeTab, setActiveTab] = useState<BoardTab>('overview');
  const [trendMonthLimit, setTrendMonthLimit] = useState<TrendMonthLimit>(6);
  const [trendSeries, setTrendSeries] = useState<'income' | 'expense'>(
    'expense'
  );

  const handleSessionResolved = useCallback(
    (
      client: BoardSupabaseClient,
      currentEmail: string | undefined,
      currentUserId: string | undefined
    ) => {
      setResolvedUserId(currentUserId);
      clientRefLocal.current = client;
      txSlice.load(client);
      ratiosSlice.load(client, currentUserId, currentEmail);
      profileSlice.load(client, currentUserId, currentEmail);
      categoryMetaSlice.load(client, currentUserId, currentEmail);
      importRulesSlice.load(client);
      boardSettingsSlice.load(client);
      apiTokensSlice.load(client);
      taxSlice.load(client);
      moneyMapSlice.load(client);
      moneyMapSharingSlice.load(client);
    },
    [
      txSlice.load,
      ratiosSlice.load,
      profileSlice.load,
      categoryMetaSlice.load,
      importRulesSlice.load,
      boardSettingsSlice.load,
      apiTokensSlice.load,
      taxSlice.load,
      moneyMapSlice.load,
      moneyMapSharingSlice.load,
    ]
  );

  const {
    clientRef: authClientRef,
    booting,
    session,
    configMissing,
    oauthProviders,
    authMode,
    authForm,
    authError,
    authLoading,
    onAuthEmailChange,
    onAuthPasswordChange,
    toggleAuthMode,
    setAuthMode,
    submitAuth,
    signInWithOAuth,
    signOut: authSignOut,
  } = useAuthSession(t, handleSessionResolved);

  const signOut = useCallback(async () => {
    await authSignOut();
    txSlice.clear();
    ratiosSlice.clear();
    profileSlice.clear();
    categoryMetaSlice.clear();
    importRulesSlice.clear();
    boardSettingsSlice.clear();
    apiTokensSlice.clear();
    connectedApps.clear();
    taxSlice.clear();
    moneyMapSlice.clear();
    moneyMapSharingSlice.clear();
    setShowApiTokens(false);
    setActiveTab('overview');
  }, [
    authSignOut,
    txSlice.clear,
    ratiosSlice.clear,
    profileSlice.clear,
    categoryMetaSlice.clear,
    importRulesSlice.clear,
    boardSettingsSlice.clear,
    apiTokensSlice.clear,
    connectedApps.clear,
    taxSlice.clear,
    moneyMapSlice.clear,
    moneyMapSharingSlice.clear,
  ]);

  const toggleRuleInfo = useCallback(
    () => setShowRuleInfo((prev) => !prev),
    []
  );

  const {
    ratios,
    showRatioModal,
    ratioForm,
    openRatioModal,
    closeRatioModal,
    onRatioChange,
    ratioSum,
    saveRatios,
    ratiosSaveError,
  } = ratiosSlice;

  const {
    profile,
    profileForm,
    showProfile,
    openProfile,
    closeProfile,
    onProfileNameChange,
    onProfileIncomeChange,
    avatarSwatches,
    selectAvatarPhoto,
    saveProfile,
    profileSaveError,
  } = profileSlice;

  const {
    categoryMeta,
    categoryMetaForm,
    showCategorySettings,
    openCategorySettings,
    closeCategorySettings,
    selectCategoryIcon,
    selectCategoryPalette,
    saveCategoryMeta,
    categoryMetaSaveError,
  } = categoryMetaSlice;

  const {
    transactions,
    selectedMonth,
    onMonthChange,
    monthOptions,
    monthTx,
    income,
    expense,
    transfer,
    balance,
    showAddModal,
    openAddModal,
    editingTxId,
    openEditModal,
    closeAddModal,
    txType,
    setTxType,
    txForm,
    onTxAmountChange,
    onTxNoteChange,
    onTxDateChange,
    onTxCategoryChange,
    saveTransaction,
    saveError,
    amountMissing,
    isSaving,
    deleteEditingTx,
    markReviewed,
    deleteError,
    deletedNote,
    undoDelete,
    loadStatus,
    retryLoad,
  } = txSlice;

  const {
    rules,
    ruleError,
    newRuleKeyword,
    onNewRuleKeywordChange,
    newRuleCategory,
    onNewRuleCategoryChange,
    addRule,
    removeRule,
  } = importRulesSlice;

  const {
    badgeColors,
    badgeColorsForm,
    ownNamesForm,
    onOwnNamesFormChange,
    settingsError: badgeColorsError,
    selectBadgeColor,
    saveBadgeColors,
  } = boardSettingsSlice;

  const {
    apiTokens,
    newTokenName,
    onNewTokenNameChange,
    revealedToken,
    dismissRevealedToken,
    apiTokenError,
    creatingToken,
    createApiToken,
    revokeApiToken,
    shortcutEndpoint,
  } = apiTokensSlice;

  const {
    importStatus,
    selectedSourceId,
    openSourceStep: startImport,
    selectSource,
    importRows,
    parseError: importParseError,
    parseErrorDetail: importParseErrorDetail,
    passwordIsRetry,
    importError,
    selectFile: selectImportFile,
    submitPassword,
    cancelImport,
    toggleRowIncluded,
    editRowDescription,
    editRowCategory,
    confirmImport,
    isConfirming,
  } = creditCardImportSlice;

  // Every page starts at its top, not at the last one's scroll position.
  const goToTab = useCallback((tab: BoardTab) => {
    setActiveTab(tab);
    window.scrollTo(0, 0);
  }, []);

  // Whoever opened a family invite link came for the map, not the overview.
  const { hasInvite } = moneyMapSharingSlice;
  useEffect(() => {
    if (hasInvite) setActiveTab('map');
  }, [hasInvite]);

  const openImportSettings = useCallback(() => setShowImportSettings(true), []);
  const closeImportSettings = useCallback(
    () => setShowImportSettings(false),
    []
  );

  const openApiTokens = useCallback(() => setShowApiTokens(true), []);
  // Closing the modal also forgets any just-created plaintext token, so it
  // can't be shown again by reopening the modal.
  const closeApiTokens = useCallback(() => {
    setShowApiTokens(false);
    dismissRevealedToken();
  }, [dismissRevealedToken]);

  // Every transaction (not just the selected month), labelled in the current
  // language. Built and downloaded entirely in the browser.
  const canExportCsv = transactions.length > 0;
  const exportCsv = useCallback(() => {
    if (transactions.length === 0) return;
    const csv = buildTransactionsCsv(transactions, {
      headers: {
        date: t.csvHeaderDate,
        type: t.csvHeaderType,
        category: t.category,
        note: t.note,
        amount: t.amount,
        source: t.csvHeaderSource,
        needsReview: t.csvHeaderNeedsReview,
      },
      types: { expense: t.expense, income: t.income, transfer: t.transfer },
      categories: {
        needs: CAT_NAMES.needs[lang],
        savings: CAT_NAMES.savings[lang],
        wants: CAT_NAMES.wants[lang],
      },
      yes: t.csvYes,
      no: t.csvNo,
    });
    const url = URL.createObjectURL(
      new Blob([csv], { type: 'text/csv;charset=utf-8' })
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = csvFileName(todayStr());
    document.body.appendChild(link);
    link.click();
    link.remove();
    // Safari can still be reading the blob right after click().
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [transactions, t, lang]);

  const groupsLocalized = useMemo(
    () =>
      GROUPS.map((group) => ({
        ...group,
        name: CAT_NAMES[group.id][lang],
        items: CAT_ITEMS[group.id][lang],
      })),
    [lang]
  );

  const catById = useMemo(
    () => Object.fromEntries(groupsLocalized.map((c) => [c.id, c])),
    [groupsLocalized]
  );

  const budgetBase = useMemo(() => {
    const incomeSetting = Number(profile.monthlyIncome) || 0;
    if (incomeSetting > 0) return incomeSetting;
    if (income > 0) return income;
    return 0;
  }, [profile.monthlyIncome, income]);

  let spentShare = 0;
  if (income > 0) spentShare = (expense / income) * 100;
  else if (expense > 0) spentShare = 101;

  const categoryCards = useMemo(
    () =>
      BUDGET_ORDER.flatMap((id) =>
        groupsLocalized.filter((group) => group.id === id)
      ).map((group) => {
        const meta = categoryMeta[group.id] ?? DEFAULT_CATEGORY_META[group.id];
        const ratioPct = ratios[group.id];
        const budget = budgetBase * (ratioPct / 100);
        const spent = monthTx
          .filter((tx) => tx.type === 'expense' && tx.category === group.id)
          .reduce((a, tx) => a + Number(tx.amount), 0);
        const pct = budget
          ? Math.min(100, Math.round((spent / budget) * 100))
          : 0;
        // In whole satang, so float dust never reads as over budget.
        const left = Math.round((budget - spent) * 100) / 100;
        // Savings is a goal to reach, not a limit to stay under.
        const isGoal = group.id === 'savings';
        const isOver = budget > 0 && !isGoal && left < 0;
        let statusLabel = fmtMoney(spent);
        if (isOver) statusLabel = `${t.overBudget} ${fmtMoney(-left)}`;
        else if (budget > 0 && isGoal) {
          statusLabel =
            left > 0 ? `${t.savingsLeft} ${fmtMoney(left)}` : t.savingsDone;
        } else if (budget > 0) {
          statusLabel = `${t.budgetLeft} ${fmtMoney(left)}`;
        }

        return {
          id: group.id,
          name: group.name,
          color: meta.color,
          dark: meta.dark,
          iconPath: ICON_MAP[meta.icon] ?? ICON_MAP.home!,
          pctLabel: ratioPct,
          spentLabel: fmtMoney(spent),
          budgetLabel: fmtMoney(budget),
          pct,
          isOver,
          statusLabel,
        };
      }),
    [groupsLocalized, categoryMeta, ratios, budgetBase, monthTx, t]
  );

  const transactionRows = useMemo(() => {
    const today = todayStr();
    const yesterdayDate = new Date(`${today}T00:00:00Z`);
    yesterdayDate.setUTCDate(yesterdayDate.getUTCDate() - 1);
    const yesterday = yesterdayDate.toISOString().slice(0, 10);

    const dayLabelFor = (date: string) => {
      if (date === today) return t.today;
      if (date === yesterday) return t.yesterday;
      return new Date(`${date}T00:00:00`).toLocaleDateString(locale, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      });
    };

    const sourceLabelFor = (source: string | null) => {
      // Bank slips carry their bank after a colon ("slip_ocr:BBL") — shown
      // as-is, like the fixed "KTC" label for statement imports.
      const slipBank = source?.startsWith('slip_ocr:')
        ? source.slice('slip_ocr:'.length)
        : '';
      if (slipBank) return slipBank;
      const label = source ? SOURCE_LABELS[source] : undefined;
      if (!label) return null;
      return typeof label === 'function' ? label(t) : label;
    };

    return monthTx
      .filter((tx) => transactionFilter === 'all' || tx.needs_review)
      .slice()
      .sort((a, b) => (a.date < b.date ? 1 : -1))
      .map((tx) => {
        const category = tx.category ? catById[tx.category] : null;
        const meta = tx.category
          ? categoryMeta[tx.category] ?? DEFAULT_CATEGORY_META[tx.category]
          : null;
        const isTransfer = tx.type === 'transfer';
        // A transfer only moves money between the user's own accounts, so it
        // contributes nothing to the day's net.
        let netAmount = 0;
        if (tx.type === 'income') netAmount = Number(tx.amount);
        else if (tx.type === 'expense') netAmount = -Number(tx.amount);
        let initial = '•';
        let color = '#64748B';
        if (tx.type === 'income') {
          initial = '+';
          color = '#0E8F5F';
        } else if (isTransfer) {
          initial = '⇄';
          color = '#3B82F6';
        }
        // Same colour pairing as the budget cards, so the icon stays legible.
        const isDark = theme === 'dark';
        const chip = meta && {
          background: isDark ? meta.dark : meta.color,
          color: isDark ? meta.color : meta.dark,
        };
        const title = tx.note || category?.name || 'Other';
        return {
          id: tx.id,
          date: tx.date,
          dayLabel: dayLabelFor(tx.date),
          initial,
          iconPath: meta ? ICON_MAP[meta.icon] ?? ICON_MAP.home! : null,
          chipStyle: chip ?? { background: color, color: '#fff' },
          title,
          subtitle: category?.name ?? t[tx.type],
          netAmount,
          amountLabel: isTransfer
            ? fmtMoney(Number(tx.amount))
            : fmtSignedMoney(netAmount),
          amountColor:
            tx.type === 'income' ? 'var(--chart-2)' : themeTokens.text,
          needsReview: tx.needs_review,
          sourceLabel: sourceLabelFor(tx.source),
          slipUrl:
            tx.slip_ref && slipLinkAvailable(tx.slip_device, deviceCode)
              ? slipShortcutUrl(SLIP_VIEWER_SHORTCUT, tx.slip_ref)
              : null,
          onReviewed: () => markReviewed(tx.id),
          onEdit: () => openEditModal(tx),
        };
      });
  }, [
    monthTx,
    transactionFilter,
    catById,
    categoryMeta,
    locale,
    theme,
    markReviewed,
    openEditModal,
    deviceCode,
    t,
  ]);

  const monthlyTotals = useMemo(() => {
    const emptyCategorySpend = (): Record<CategoryId, number> => ({
      needs: 0,
      savings: 0,
      wants: 0,
    });
    const totalsByMonth = new Map<
      string,
      {
        income: number;
        expense: number;
        categorySpend: Record<CategoryId, number>;
      }
    >();
    transactions.forEach((tx) => {
      const key = monthKey(tx.date);
      const entry = totalsByMonth.get(key) ?? {
        income: 0,
        expense: 0,
        categorySpend: emptyCategorySpend(),
      };
      if (tx.type === 'income') {
        entry.income += Number(tx.amount);
      } else if (tx.type === 'expense') {
        entry.expense += Number(tx.amount);
        if (tx.category) entry.categorySpend[tx.category] += Number(tx.amount);
      }
      totalsByMonth.set(key, entry);
    });

    if (!totalsByMonth.has(selectedMonth)) {
      totalsByMonth.set(selectedMonth, {
        income: 0,
        expense: 0,
        categorySpend: emptyCategorySpend(),
      });
    }

    const sorted = Array.from(totalsByMonth.entries()).sort(([a], [b]) =>
      a < b ? -1 : 1
    );
    const recent = sorted.slice(-trendMonthLimit);
    const hasSelected = recent.some(([month]) => month === selectedMonth);
    const withSelected = hasSelected
      ? recent
      : [...recent, ...sorted.filter(([month]) => month === selectedMonth)];

    return withSelected
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([month, totals]) => ({
        month,
        label: new Date(`${month}-02T00:00:00`).toLocaleDateString(locale, {
          month: 'short',
          year: 'numeric',
        }),
        income: totals.income,
        expense: totals.expense,
        isSelected: month === selectedMonth,
        categoryBreakdown: groupsLocalized.map((group) => ({
          id: group.id,
          name: group.name,
          color: group.color,
          amount: totals.categorySpend[group.id],
        })),
      }));
  }, [transactions, selectedMonth, locale, trendMonthLimit, groupsLocalized]);

  const compareRows = useMemo(() => {
    const prevMonth = previousMonthKey(selectedMonth);
    const prevMonthTx = transactions.filter(
      (tx) => monthKey(tx.date) === prevMonth
    );

    return groupsLocalized.map((group) => {
      const selectedSpend = monthTx
        .filter((tx) => tx.type === 'expense' && tx.category === group.id)
        .reduce((a, tx) => a + Number(tx.amount), 0);
      const previousSpend = prevMonthTx
        .filter((tx) => tx.type === 'expense' && tx.category === group.id)
        .reduce((a, tx) => a + Number(tx.amount), 0);

      return {
        id: group.id,
        name: group.name,
        color: group.color,
        selectedSpend,
        previousSpend,
      };
    });
  }, [groupsLocalized, monthTx, transactions, selectedMonth]);

  const summary = useMemo(() => {
    const prevMonth = previousMonthKey(selectedMonth);
    return graphSummary({
      t,
      series: trendSeries,
      monthLabel: new Date(`${selectedMonth}-02T00:00:00`).toLocaleDateString(
        locale,
        { month: 'long', year: 'numeric' }
      ),
      total: trendSeries === 'expense' ? expense : income,
      previousTotal: transactions
        .filter(
          (tx) => tx.type === trendSeries && monthKey(tx.date) === prevMonth
        )
        .reduce((a, tx) => a + Number(tx.amount), 0),
      changes: compareRows,
      isMonthOpen: selectedMonth === monthKey(todayStr()),
    });
  }, [
    t,
    trendSeries,
    selectedMonth,
    locale,
    expense,
    income,
    transactions,
    compareRows,
  ]);

  const categoryOptions = useMemo(
    () =>
      BUDGET_ORDER.flatMap((id) =>
        groupsLocalized.filter((group) => group.id === id)
      ).map((group) => {
        const selected = txForm.category === group.id;
        const meta = categoryMeta[group.id] ?? DEFAULT_CATEGORY_META[group.id];
        return {
          id: group.id,
          name: group.name,
          selected,
          color: meta.color,
          dark: meta.dark,
          onSelect: () => onTxCategoryChange(group.id),
        };
      }),
    [groupsLocalized, txForm.category, categoryMeta, onTxCategoryChange]
  );

  const categoryChoices = useMemo(
    () =>
      groupsLocalized.map((group) => {
        const meta = categoryMeta[group.id] ?? DEFAULT_CATEGORY_META[group.id];
        return {
          id: group.id,
          name: group.name,
          color: meta.color,
          dark: meta.dark,
        };
      }),
    [groupsLocalized, categoryMeta]
  );

  const ruleRows = useMemo(
    () =>
      rules.map((rule) => ({
        id: rule.id,
        keyword: rule.keyword,
        categoryName: catById[rule.category]?.name ?? rule.category,
        onRemove: () => removeRule(rule.id),
      })),
    [rules, catById, removeRule]
  );

  const apiTokenRows = useMemo(
    () =>
      apiTokens.map((token) => ({
        id: token.id,
        name: token.name,
        prefix: token.token_prefix,
        lastUsedLabel: token.last_used_at
          ? `${t.apiTokenLastUsed} ${new Date(
              token.last_used_at
            ).toLocaleString(locale, {
              dateStyle: 'medium',
              timeStyle: 'short',
            })}`
          : t.apiTokenNeverUsed,
        onRevoke: () => revokeApiToken(token.id),
      })),
    [apiTokens, locale, revokeApiToken, t]
  );

  const importPreviewRows = useMemo(
    () =>
      importRows.map((row) => ({
        ...row,
        categoryName: catById[row.category]?.name ?? row.category,
      })),
    [importRows, catById]
  );

  const importSourceChoices = useMemo(
    () =>
      IMPORT_SOURCES.map((source) => ({
        id: source.id,
        name: t[source.labelKey],
        selected: source.id === selectedSourceId,
        onSelect: () => selectSource(source.id),
      })),
    [selectedSourceId, selectSource, t]
  );

  const categorySettingsRows = useMemo(
    () =>
      groupsLocalized.map((group) => {
        const meta =
          categoryMetaForm[group.id] ?? DEFAULT_CATEGORY_META[group.id];
        return {
          id: group.id,
          name: group.name,
          iconPath: ICON_MAP[meta.icon] ?? ICON_MAP.home,
          color: meta.color,
          dark: meta.dark,
          iconOptions: Object.entries(ICON_MAP).map(([iconId, d]) => ({
            id: iconId,
            d,
            selected: meta.icon === iconId,
            onSelect: () => selectCategoryIcon(group.id, iconId),
          })),
          paletteOptions: PALETTE.map((palette) => ({
            color: palette.color,
            selected: meta.color === palette.color,
            onSelect: () => selectCategoryPalette(group.id, palette),
          })),
        };
      }),
    [
      groupsLocalized,
      categoryMetaForm,
      selectCategoryIcon,
      selectCategoryPalette,
    ]
  );

  const ratioRows = useMemo(
    () =>
      groupsLocalized.map((group) => ({
        id: group.id,
        name: group.name,
        color: group.color,
        value: ratioForm[group.id],
        onChange: (value: number) => onRatioChange(group.id, value),
      })),
    [groupsLocalized, ratioForm, onRatioChange]
  );

  const profileInitial = (profile.name ||
    session?.user.email ||
    '?')[0]?.toUpperCase();

  return {
    t,
    lang,
    toggleLang,
    clientRef: authClientRef,
    theme,
    setTheme,
    palette: colorPalette,
    setPalette,
    themeTokens,
    isOnline,

    booting,
    showConfigError: !booting && configMissing,
    showLogin: !booting && !configMissing && !session,
    showApp: !booting && !configMissing && !!session,

    oauthProviders,
    authMode,
    authForm,
    authError,
    authLoading,
    onAuthEmailChange,
    onAuthPasswordChange,
    toggleAuthMode,
    setAuthMode,
    submitAuth,
    signInWithOAuth,
    signOut,

    showRuleInfo,
    toggleRuleInfo,
    activeTab,
    goToTab,
    tax: taxSlice,
    moneyMap: moneyMapSlice,
    moneyMapSharing: moneyMapSharingSlice,
    // How the user is introduced to family they invite.
    ownerName: profile.name.trim() || session?.user.email || '',
    trendMonthLimit,
    setTrendMonthLimit,
    trendSeries,
    setTrendSeries,
    selectedMonth,
    monthOptions,
    onMonthChange,
    userEmail: session?.user.email ?? '',
    balanceLabel: fmtMoney(balance),
    incomeLabel: fmtMoney(income),
    expenseLabel: fmtMoney(expense),
    transferLabel: fmtMoney(transfer),
    hasTransfers: transfer > 0,
    // Above 100 means more was spent than came in.
    spentPct: spentShare,
    hasBudget: budgetBase > 0,
    // Not while loading: an income may be about to arrive.
    needsIncome: budgetBase === 0 && loadStatus === 'ready',
    categoryCards,
    transactionRows,
    transactionFilter,
    setTransactionFilter,
    deleteEditingTx,
    needsReviewCount: monthTx.filter((tx) => tx.needs_review).length,
    deleteError,
    deletedNote,
    undoDelete,
    loadStatus,
    retryLoad,
    monthlyTotals,
    compareRows,
    graphSummary: summary,

    showAddModal,
    openAddModal,
    editingTxId,
    closeAddModal,
    txType,
    setTxType,
    txForm,
    onTxAmountChange,
    onTxNoteChange,
    onTxDateChange,
    categoryOptions,
    saveTransaction,
    saveError,
    amountMissing,
    isSaving,

    showRatioModal,
    openRatioModal,
    closeRatioModal,
    ratioRows,
    ratioSum,
    saveRatios,
    ratiosSaveError,

    headerAvatarBg: profile.avatarColor || '#0E8F5F',
    headerAvatarInitial: profileInitial,
    headerAvatarPhoto:
      profile.avatarSource === 'color' ? undefined : session?.user.photoUrl,
    accountPhotoUrl: session?.user.photoUrl,
    showProfile,
    openProfile,
    closeProfile,
    profileForm,
    onProfileNameChange,
    onProfileIncomeChange,
    avatarSwatches,
    selectAvatarPhoto,
    saveProfile,
    profileSaveError,
    profileName: profile.name.trim(),
    monthlyIncomeLabel:
      Number(profile.monthlyIncome) > 0
        ? fmtMoney(Number(profile.monthlyIncome))
        : null,
    profileRatioLabel: `${ratios.needs}/${ratios.wants}/${ratios.savings}`,

    openCategorySettings,
    closeCategorySettings,
    showCategorySettings,
    categorySettingsRows,
    saveCategoryMeta,
    categoryMetaSaveError,

    categoryChoices,

    showImportSettings,
    openImportSettings,
    closeImportSettings,
    ruleRows,
    newRuleKeyword,
    onNewRuleKeywordChange,
    newRuleCategory,
    onNewRuleCategoryChange,
    addRule,
    ruleError,
    badgeColorsForm,
    ownNamesForm,
    onOwnNamesFormChange,
    selectBadgeColor,
    saveBadgeColors,
    badgeColorsError,
    badgeColors,

    connectedApps,
    locale,

    showApiTokens,
    openApiTokens,
    canExportCsv,
    exportCsv,
    closeApiTokens,
    apiTokenRows,
    newTokenName,
    onNewTokenNameChange,
    createApiToken,
    creatingToken,
    revealedToken,
    dismissRevealedToken,
    apiTokenError,
    shortcutEndpoint,
    deviceCode,
    onDeviceCodeChange,

    startImport,
    importStatus,
    importSourceChoices,
    selectImportFile,
    importPreviewRows,
    importParseError,
    importParseErrorDetail,
    passwordIsRetry,
    submitPassword,
    cancelImport,
    toggleRowIncluded,
    editRowDescription,
    editRowCategory,
    confirmImport,
    isConfirming,
    importError,
  };
};

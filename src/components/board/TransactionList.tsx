import {
  Check,
  ChevronDown,
  Image as ImageIcon,
  Plus,
  Upload,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import { Button } from '@/components/ui/button';
import type { useSpendingBoard } from '@/hooks/useSpendingBoard';
import { fmtSignedMoney, isIosDevice } from '@/utils/boardHelpers';

import { CategoryIcon } from './CategoryIcon';

type Props = Pick<
  ReturnType<typeof useSpendingBoard>,
  | 't'
  | 'transactionRows'
  | 'needsReviewCount'
  | 'transactionFilter'
  | 'setTransactionFilter'
  | 'badgeColors'
  | 'startImport'
  | 'deleteError'
  | 'loadStatus'
  | 'isOnline'
  | 'themeTokens'
>;

export const TransactionList = ({
  t,
  transactionRows,
  needsReviewCount,
  transactionFilter,
  setTransactionFilter,
  badgeColors,
  startImport,
  deleteError,
  loadStatus,
  isOnline,
  themeTokens,
}: Props) => {
  const isReviewing = transactionFilter === 'needsReview';
  const isDark = themeTokens.mode === 'dark';
  // No background fill on either indicator (design.md Decision 5b), so each
  // uses the member of its color pair that reads as legible foreground text
  // against `cardBg` — same "flip by theme" idea BudgetSplit already uses
  // for its category cards, just without ever using the pair as a fill.
  const needsReviewColor = isDark
    ? badgeColors.needsReview.color
    : badgeColors.needsReview.dark;
  const sourceColor = isDark
    ? badgeColors.source.color
    : badgeColors.source.dark;

  // Slip links only make sense on an iPhone (the Shortcut + the photo live
  // there); checked after mount so server/static HTML and hydration match.
  const [isIos, setIsIos] = useState(false);
  useEffect(() => {
    setIsIos(isIosDevice(navigator.userAgent, navigator.maxTouchPoints));
  }, []);

  const [collapsedDays, setCollapsedDays] = useState<Record<string, boolean>>(
    {}
  );

  const dayGroups = useMemo(() => {
    const groups: {
      date: string;
      dayLabel: string;
      rows: typeof transactionRows;
    }[] = [];
    transactionRows.forEach((tx) => {
      const lastGroup = groups[groups.length - 1];
      if (lastGroup && lastGroup.date === tx.date) {
        lastGroup.rows.push(tx);
      } else {
        groups.push({ date: tx.date, dayLabel: tx.dayLabel, rows: [tx] });
      }
    });
    return groups.map((group) => {
      const net = group.rows.reduce((sum, row) => sum + row.netAmount, 0);
      return {
        ...group,
        netLabel: fmtSignedMoney(net),
      };
    });
  }, [transactionRows]);

  const toggleDay = (date: string) =>
    setCollapsedDays((prev) => ({ ...prev, [date]: !prev[date] }));

  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold">{t.recentActivity}</h2>
        <Button variant="ghost" className="h-11" onClick={startImport}>
          <Upload />
          {t.importShortLabel}
        </Button>
      </div>

      {(needsReviewCount > 0 || isReviewing) && (
        <button
          type="button"
          onClick={() =>
            setTransactionFilter(isReviewing ? 'all' : 'needsReview')
          }
          className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg bg-muted px-3 text-left text-sm font-medium outline-none focus-visible:ring focus-visible:ring-ring/50"
        >
          <span>
            {needsReviewCount > 0
              ? t.needsReviewCount.replace('{n}', String(needsReviewCount))
              : t.reviewAllDone}
          </span>
          <span className="shrink-0 text-primary">
            {isReviewing ? t.showAllLabel : t.reviewNowLabel}
          </span>
        </button>
      )}

      {deleteError && (
        <div
          role="alert"
          className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive dark:bg-destructive/20"
        >
          {deleteError}
        </div>
      )}

      <div className="flex flex-col">
        {transactionRows.length === 0 && loadStatus === 'loading' && (
          <div
            role="status"
            className="py-8 text-center text-sm text-muted-foreground"
          >
            {t.loadingLabel}
          </div>
        )}
        {transactionRows.length === 0 &&
          loadStatus === 'ready' &&
          !isReviewing && (
            <div className="flex flex-col items-center py-8 text-center">
              <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <Plus className="size-5" />
              </div>
              <div className="mt-3 text-sm font-medium">
                {t.noTransactionsYet}
              </div>
              <div className="mt-1 text-xs text-muted-foreground">
                {t.noTransactionsHint}
              </div>
            </div>
          )}
        {dayGroups.map((group) => {
          const isCollapsed = !!collapsedDays[group.date];
          return (
            <div key={group.date}>
              <button
                type="button"
                onClick={() => toggleDay(group.date)}
                aria-expanded={!isCollapsed}
                className="flex w-full items-center justify-between border-b py-3 text-left outline-none focus-visible:ring focus-visible:ring-ring/50"
              >
                <span className="text-sm font-medium text-muted-foreground">
                  {group.dayLabel}
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-muted-foreground">
                    {t.total}
                  </span>
                  <span className="text-sm font-medium tabular-nums text-muted-foreground">
                    {group.netLabel}
                  </span>
                  <ChevronDown
                    className={`size-4 text-muted-foreground transition-transform ${
                      isCollapsed ? '-rotate-90' : ''
                    }`}
                  />
                </div>
              </button>

              {!isCollapsed &&
                group.rows.map((tx) => (
                  <div
                    key={tx.id}
                    className="relative flex items-center gap-2 border-b"
                  >
                    {tx.needsReview && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-2 left-0 w-[3px] rounded-full"
                        style={{ background: needsReviewColor }}
                      />
                    )}
                    <button
                      type="button"
                      onClick={tx.onEdit}
                      disabled={!isOnline}
                      className="flex min-w-0 flex-1 items-center gap-3 rounded-md py-2.5 pl-2.5 text-left outline-none transition-colors hover:bg-muted/50 focus-visible:ring focus-visible:ring-ring/50 disabled:opacity-60"
                    >
                      <span
                        className="flex size-9 shrink-0 items-center justify-center rounded-lg text-sm font-semibold"
                        style={tx.chipStyle}
                        aria-hidden="true"
                      >
                        {tx.iconPath ? (
                          <CategoryIcon path={tx.iconPath} />
                        ) : (
                          tx.initial
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">
                          {tx.title}
                        </span>
                        {(tx.subtitle !== tx.title || tx.sourceLabel) && (
                          <span className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                            {tx.subtitle !== tx.title && (
                              <span>{tx.subtitle}</span>
                            )}
                            {tx.sourceLabel && (
                              <span
                                className="font-semibold"
                                style={{ color: sourceColor }}
                              >
                                {tx.sourceLabel}
                              </span>
                            )}
                          </span>
                        )}
                      </span>
                      <span
                        className="text-sm font-semibold tabular-nums"
                        style={{ color: tx.amountColor }}
                      >
                        {tx.amountLabel}
                      </span>
                      {tx.needsReview && (
                        <span className="sr-only">
                          {t.needsReviewBadgeAriaSuffix}
                        </span>
                      )}
                    </button>
                    {tx.slipUrl && isIos && (
                      <a
                        href={tx.slipUrl}
                        aria-label={t.openSlipLabel}
                        title={t.openSlipLabel}
                        className="inline-flex size-11 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-muted focus-visible:ring focus-visible:ring-ring/50"
                      >
                        <ImageIcon className="size-4" />
                      </a>
                    )}
                    {tx.needsReview && (
                      <Button
                        variant="outline"
                        className="h-11"
                        onClick={tx.onReviewed}
                        disabled={!isOnline}
                        aria-label={`${t.markReviewedLabel}: ${tx.title}`}
                      >
                        <Check />
                        {t.markReviewedLabel}
                      </Button>
                    )}
                  </div>
                ))}
            </div>
          );
        })}
      </div>
    </section>
  );
};

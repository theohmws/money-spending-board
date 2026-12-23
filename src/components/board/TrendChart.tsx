import { NativeSelect } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type {
  TrendMonthLimit,
  useSpendingBoard,
} from '@/hooks/useSpendingBoard';
import { TREND_MONTH_LIMIT_OPTIONS } from '@/hooks/useSpendingBoard';
import { fmtMoney } from '@/utils/boardHelpers';
import { cn } from '@/utils/cn';
import { fmtDiff } from '@/utils/graphSummary';

type Props = Pick<
  ReturnType<typeof useSpendingBoard>,
  | 't'
  | 'graphSummary'
  | 'monthlyTotals'
  | 'compareRows'
  | 'trendMonthLimit'
  | 'setTrendMonthLimit'
  | 'trendSeries'
  | 'setTrendSeries'
  | 'onMonthChange'
>;

const INCOME_COLOR = 'var(--chart-2)';

export const TrendChart = ({
  t,
  graphSummary,
  monthlyTotals,
  compareRows,
  trendMonthLimit,
  setTrendMonthLimit,
  trendSeries,
  setTrendSeries,
  onMonthChange,
}: Props) => {
  const isExpense = trendSeries === 'expense';

  // Newest first, so the month people look at most is at the top.
  const rows = [...monthlyTotals].reverse().map((entry) => ({
    ...entry,
    total: isExpense ? entry.expense : entry.income,
    segments: isExpense
      ? entry.categoryBreakdown
      : [{ id: 'income', color: INCOME_COLOR, amount: entry.income }],
  }));
  const maxTotal = Math.max(1, ...rows.map((row) => row.total));

  return (
    <section className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <Tabs
          value={trendSeries}
          onValueChange={(value) => setTrendSeries(value as typeof trendSeries)}
        >
          <TabsList>
            <TabsTrigger value="expense">{t.expense}</TabsTrigger>
            <TabsTrigger value="income">{t.income}</TabsTrigger>
          </TabsList>
        </Tabs>
        <NativeSelect
          value={trendMonthLimit}
          onChange={(e) =>
            setTrendMonthLimit(Number(e.target.value) as TrendMonthLimit)
          }
          aria-label={t.graphRangeLabel}
          className="h-9 w-auto py-0 leading-normal"
        >
          {TREND_MONTH_LIMIT_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {option} {t.monthsUnit}
            </option>
          ))}
        </NativeSelect>
      </div>

      <div aria-live="polite">
        <h2 className="text-lg font-semibold">{graphSummary.title}</h2>
        <p className="mt-0.5 flex flex-wrap gap-x-1.5 text-sm leading-relaxed text-muted-foreground">
          {graphSummary.details.map((detail) => (
            <span key={detail}>{detail}</span>
          ))}
        </p>
      </div>

      <div>
        <p className="mb-1 text-xs text-muted-foreground">{t.graphTapHint}</p>
        <ul className="flex flex-col">
          {rows.map((row) => (
            <li
              key={row.month}
              className={cn(
                '-mx-2 rounded-lg px-2',
                row.isSelected && 'bg-muted'
              )}
            >
              <button
                type="button"
                aria-pressed={row.isSelected}
                onClick={() => onMonthChange(row.month)}
                className="flex w-full flex-col gap-1.5 rounded-lg py-2.5 text-left outline-none focus-visible:ring focus-visible:ring-ring/50"
              >
                <span
                  className={cn(
                    'flex items-baseline justify-between gap-3 text-sm',
                    row.isSelected && 'font-semibold'
                  )}
                >
                  <span>{row.label}</span>
                  <span className="tabular-nums">{fmtMoney(row.total)}</span>
                </span>
                <span className="block h-3 w-full overflow-hidden rounded-full bg-foreground/10">
                  <span
                    className="flex h-full overflow-hidden rounded-full"
                    style={{ width: `${(row.total / maxTotal) * 100}%` }}
                  >
                    {row.segments
                      .filter((segment) => segment.amount > 0)
                      .map((segment) => (
                        <span
                          key={segment.id}
                          className="h-full"
                          style={{
                            width: `${(segment.amount / row.total) * 100}%`,
                            background: segment.color,
                          }}
                        />
                      ))}
                  </span>
                </span>
              </button>

              {isExpense && row.isSelected && (
                <dl className="flex flex-col gap-2 pb-3 pt-1 text-sm">
                  {compareRows.map((category) => (
                    <div key={category.id} className="flex items-center gap-2">
                      <span
                        className="size-3 shrink-0 rounded"
                        style={{ background: category.color }}
                      />
                      <dt className="min-w-0 flex-1 truncate">
                        {category.name}
                      </dt>
                      <dd className="text-right tabular-nums">
                        <span className="font-medium">
                          {fmtMoney(category.selectedSpend)}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {t.graphVsPrevious}{' '}
                          {fmtDiff(
                            category.selectedSpend - category.previousSpend
                          )}
                        </span>
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

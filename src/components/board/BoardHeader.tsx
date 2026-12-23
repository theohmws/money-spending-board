import { ChevronLeft, ChevronRight } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { NativeSelect } from '@/components/ui/input';
import type { useSpendingBoard } from '@/hooks/useSpendingBoard';

type Props = Pick<
  ReturnType<typeof useSpendingBoard>,
  | 't'
  | 'selectedMonth'
  | 'monthOptions'
  | 'onMonthChange'
  | 'balanceLabel'
  | 'incomeLabel'
  | 'expenseLabel'
  | 'transferLabel'
  | 'hasTransfers'
  | 'spentPct'
>;

export const BoardHeader = ({
  t,
  selectedMonth,
  monthOptions,
  onMonthChange,
  balanceLabel,
  incomeLabel,
  expenseLabel,
  transferLabel,
  hasTransfers,
  spentPct,
}: Props) => {
  // Newest month first, so "previous" is one step further down the list.
  const index = monthOptions.findIndex((m) => m.value === selectedMonth);
  const previous = monthOptions[index + 1]?.value;
  const next = monthOptions[index - 1]?.value;

  return (
    <header className="px-4 pt-2 sm:px-6">
      <div className="flex items-center justify-center gap-1">
        <Button
          variant="ghost"
          className="size-11"
          aria-label={t.previousMonth}
          disabled={!previous}
          onClick={() => previous && onMonthChange(previous)}
        >
          <ChevronLeft />
        </Button>
        <NativeSelect
          value={selectedMonth}
          onChange={(e) => onMonthChange(e.target.value)}
          aria-label={t.monthLabel}
          className="h-11 w-auto border-transparent py-0 text-base font-semibold leading-normal dark:bg-transparent"
        >
          {monthOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </NativeSelect>
        <Button
          variant="ghost"
          className="size-11"
          aria-label={t.nextMonth}
          disabled={!next}
          onClick={() => next && onMonthChange(next)}
        >
          <ChevronRight />
        </Button>
      </div>

      <div className="mt-1 text-sm text-muted-foreground">{t.available}</div>
      <div className="text-4xl font-semibold tabular-nums tracking-tight">
        {balanceLabel}
      </div>
      <div
        className="mt-3 h-2 overflow-hidden rounded-full bg-muted"
        aria-hidden="true"
      >
        <div
          className={`h-full rounded-full ${
            spentPct > 100 ? 'bg-destructive' : 'bg-primary'
          }`}
          style={{ width: `${Math.min(100, spentPct)}%` }}
        />
      </div>
      <div className="mt-1.5 flex flex-wrap justify-between gap-x-4 text-sm tabular-nums text-muted-foreground">
        <span>
          {t.spent} {expenseLabel}
        </span>
        <span>
          {t.income} {incomeLabel}
        </span>
      </div>
      {hasTransfers && (
        <div className="text-sm tabular-nums text-muted-foreground">
          {t.transfer} {transferLabel}
        </div>
      )}
    </header>
  );
};

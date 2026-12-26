import { ChevronDown, ChevronUp, Lightbulb } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { useTaxPlanner } from '@/hooks/useTaxPlanner';
import { cn } from '@/utils/cn';

type Planner = ReturnType<typeof useTaxPlanner>;
type Props = Pick<Planner, 'tt' | 'brackets' | 'summary'>;

// How net income fills each tax bracket: bars for the brackets in use plus
// the next one, a full table on demand, then tax minus withholding.
export const TaxBracketCard = ({ tt, brackets, summary }: Props) => {
  const [showAll, setShowAll] = useState(false);
  const current = brackets.rows.find((row) => row.status === 'current');
  const bars = brackets.rows.slice(0, brackets.collapsedCount);
  const canExpand = brackets.rows.length > brackets.collapsedCount;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-3">
          <CardTitle>{tt.bracketsTitle}</CardTitle>
          {current && (
            <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-sm font-semibold text-primary">
              {summary.bracketLabel}
            </span>
          )}
        </div>
        <CardDescription>
          {tt.bracketsDesc(brackets.netIncomeLabel)}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {showAll ? (
          <table className="w-full text-sm tabular-nums">
            <thead>
              <tr className="border-b text-xs text-muted-foreground">
                <th className="py-1.5 text-left font-medium">{tt.colRange}</th>
                <th className="py-1.5 text-right font-medium">{tt.colRate}</th>
                <th className="py-1.5 text-right font-medium">
                  {tt.colAmount}
                </th>
                <th className="py-1.5 text-right font-medium">{tt.colTax}</th>
              </tr>
            </thead>
            <tbody>
              {brackets.rows.map((row) => (
                <tr
                  key={row.key}
                  className={cn(
                    'border-b',
                    row.status === 'current' && 'bg-primary/10 font-semibold',
                    row.status === 'empty' && 'text-muted-foreground'
                  )}
                  aria-current={row.status === 'current' ? 'true' : undefined}
                >
                  <td className="py-2 pl-1">{row.rangeLabel}</td>
                  <td className="py-2 text-right">{row.rateLabel}</td>
                  <td className="py-2 text-right">{row.amountLabel}</td>
                  <td className="py-2 pr-1 text-right">{row.taxLabel}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <ul className="flex flex-col gap-3.5">
            {bars.map((row) => (
              <li
                key={row.key}
                className={cn(
                  'flex flex-col gap-1.5',
                  row.status === 'empty' && 'text-muted-foreground'
                )}
              >
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="flex flex-wrap items-center gap-x-1.5">
                    <span className="tabular-nums">
                      {row.rateLabel} · {row.rangeLabel}
                    </span>
                    {row.status === 'current' && (
                      <span className="rounded-md bg-primary px-1.5 text-xs font-semibold text-primary-foreground">
                        {tt.youAreHere}
                      </span>
                    )}
                  </span>
                  <span
                    className={cn(
                      'font-semibold tabular-nums',
                      row.status === 'current' && 'text-primary'
                    )}
                  >
                    {row.taxLabel}
                  </span>
                </div>
                <div
                  className="h-2.5 overflow-hidden rounded-full bg-foreground/15"
                  role="presentation"
                >
                  <div
                    className={cn(
                      'h-full rounded-full',
                      row.status === 'current' ? 'bg-primary' : 'bg-primary/45'
                    )}
                    style={{ width: `${row.fillPct}%` }}
                  />
                </div>
                {row.note && (
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {row.note}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}

        {canExpand && (
          <Button
            variant="ghost"
            size="sm"
            className="self-start"
            onClick={() => setShowAll((v) => !v)}
            aria-expanded={showAll}
          >
            {showAll ? <ChevronUp /> : <ChevronDown />}
            {showAll
              ? tt.hideBrackets
              : tt.showAllBrackets(brackets.rows.length)}
          </Button>
        )}

        <div className="flex flex-col gap-1.5 border-t pt-3 text-sm">
          <div className="flex items-baseline justify-between gap-3">
            <span className="font-medium">{tt.totalTax}</span>
            <span className="font-semibold tabular-nums">
              {summary.taxLabel}
            </span>
          </div>
          {summary.showRefund && (
            <>
              <div className="flex items-baseline justify-between gap-3 text-muted-foreground">
                <span>− {tt.withheldShort}</span>
                <span className="tabular-nums">{summary.withheldLabel}</span>
              </div>
              <div className="flex items-baseline justify-between gap-3 border-t pt-2">
                <span className="font-medium">
                  = {summary.refundKind === 'refund' && tt.refund}
                  {summary.refundKind === 'owe' && tt.owe}
                  {summary.refundKind === 'even' && tt.even}
                </span>
                <span
                  className={cn(
                    'text-lg font-semibold tabular-nums',
                    summary.refundKind === 'owe'
                      ? 'text-destructive'
                      : 'text-primary'
                  )}
                >
                  {summary.refundLabel}
                </span>
              </div>
            </>
          )}
        </div>

        {brackets.tips.length > 0 && (
          <div className="flex gap-2 rounded-lg bg-muted px-3 py-2.5 text-sm">
            <Lightbulb
              className="mt-0.5 size-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <div className="flex flex-col gap-0.5">
              {brackets.tips.map((tip) => (
                <span key={tip}>{tip}</span>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

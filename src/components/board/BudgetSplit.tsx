import { Info } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import type { useSpendingBoard } from '@/hooks/useSpendingBoard';

type Props = Pick<
  ReturnType<typeof useSpendingBoard>,
  | 't'
  | 'showRuleInfo'
  | 'toggleRuleInfo'
  | 'openRatioModal'
  | 'categoryCards'
  | 'hasBudget'
  | 'needsIncome'
  | 'openProfile'
  | 'profileRatioLabel'
  | 'themeTokens'
>;

export const BudgetSplit = ({
  t,
  showRuleInfo,
  toggleRuleInfo,
  openRatioModal,
  categoryCards,
  hasBudget,
  needsIncome,
  openProfile,
  profileRatioLabel,
  themeTokens,
}: Props) => (
  <section className="flex flex-col gap-3">
    <div className="relative flex items-center justify-between">
      <div className="flex items-center gap-1">
        <h2 className="text-base font-semibold">
          {t.budgetTitle}{' '}
          <span className="font-normal text-muted-foreground">
            {profileRatioLabel}
          </span>
        </h2>
        <Button
          variant="ghost"
          size="icon-xs"
          onClick={toggleRuleInfo}
          aria-label={t.ruleTitle}
          aria-expanded={showRuleInfo}
          className="text-muted-foreground"
        >
          <Info />
        </Button>
      </div>
      <Button variant="ghost" size="sm" onClick={openRatioModal}>
        {t.editRatio}
      </Button>

      {showRuleInfo && (
        <div className="absolute left-0 top-8 z-10 w-72 max-w-[80vw] rounded-lg bg-popover p-3 text-popover-foreground shadow-md ring-1 ring-foreground/10">
          <div className="text-sm font-medium">{t.ruleTitle}</div>
          <div className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            {t.ruleBody}
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={toggleRuleInfo}
            className="mt-2.5"
          >
            {t.gotIt}
          </Button>
        </div>
      )}
    </div>

    <Card className="gap-0 py-1">
      {categoryCards.map((card) => {
        const isDark = themeTokens.mode === 'dark';
        // Each category keeps its user-chosen colour pair; dark mode swaps
        // the pair so the chip stays legible on the Tinysoy dark surface.
        const chipBg = isDark ? card.dark : card.color;
        const chipFg = isDark ? card.color : card.dark;

        return (
          <div key={card.id} className="flex items-center gap-3 px-3 py-2.5">
            <span
              className="flex size-9 shrink-0 items-center justify-center rounded-lg"
              style={{ background: chipBg, color: chipFg }}
            >
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d={card.iconPath} />
              </svg>
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="text-sm font-medium">{card.name}</span>
                <span
                  className={`text-sm font-semibold tabular-nums ${
                    card.isOver ? 'text-destructive' : ''
                  }`}
                >
                  {card.statusLabel}
                </span>
              </div>
              {hasBudget && (
                <>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${card.pct}%`,
                        background: card.isOver
                          ? 'var(--destructive)'
                          : card.color,
                      }}
                    />
                  </div>
                  <div className="mt-1 text-xs tabular-nums text-muted-foreground">
                    {card.spentLabel} / {card.budgetLabel}
                  </div>
                </>
              )}
            </div>
          </div>
        );
      })}
      {needsIncome && (
        <div className="mx-3 mb-2 mt-1 flex items-center justify-between gap-3 border-t pt-3 text-sm">
          <span className="text-muted-foreground">{t.noBudgetHint}</span>
          <Button variant="outline" className="h-11" onClick={openProfile}>
            {t.setIncomeBtn}
          </Button>
        </div>
      )}
    </Card>
  </section>
);

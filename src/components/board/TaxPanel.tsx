import { Check, ChevronDown, FileUp, Info } from 'lucide-react';
import type { ReactNode } from 'react';
import { useRef, useState } from 'react';

import { TaxBracketCard } from '@/components/board/TaxBracketCard';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input, NativeSelect } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MoneyInput } from '@/components/ui/money-input';
import { Switch } from '@/components/ui/switch';
import type { useTaxPlanner } from '@/hooks/useTaxPlanner';
import { cn } from '@/utils/cn';
import { COMMON_DEDUCTIONS } from '@/utils/taxI18n';

type Props = ReturnType<typeof useTaxPlanner> & {
  isOnline: boolean;
  // Set on the public calculator: shown in place of the save bar, and
  // everything that needs an account (app income, PDF import) is hidden.
  guestAction?: ReactNode;
};

const Row = ({
  label,
  value,
  strong,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) => (
  <div className="flex items-baseline justify-between gap-3">
    <span className={strong ? 'font-medium' : 'text-muted-foreground'}>
      {label}
    </span>
    <span
      className={cn('tabular-nums', strong ? 'font-semibold' : 'font-medium')}
    >
      {value}
    </span>
  </div>
);

export const TaxPanel = ({
  tt,
  taxYear,
  setTaxYear,
  yearOptions,
  rulesFallbackNote,
  autoIncomeLabel,
  incomeOverride,
  onIncomeOverrideChange,
  hasNonEarningSpouse,
  onSpouseChange,
  withheld,
  onWithheldChange,
  deductionRows,
  summary,
  brackets,
  clearYear,
  discardChanges,
  isDirty,
  isEmpty,
  importTaxForm,
  importState,
  importMessages,
  saveTax,
  saveState,
  isOnline,
  guestAction,
}: Props) => {
  const isGuest = guestAction !== undefined;
  const fileRef = useRef<HTMLInputElement>(null);
  const [showAll, setShowAll] = useState(false);
  // A field stays visible once focused, so clearing it does not remove it
  // from under the person typing.
  const [touched, setTouched] = useState<string[]>([]);
  const visibleRows = deductionRows.filter(
    (row) =>
      showAll ||
      row.value !== '' ||
      COMMON_DEDUCTIONS.includes(row.id) ||
      touched.includes(row.id)
  );
  const hiddenCount = deductionRows.length - visibleRows.length;
  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold">{tt.title}</h2>
        <NativeSelect
          value={taxYear}
          onChange={(e) => setTaxYear(Number(e.target.value))}
          aria-label={tt.yearLabel}
          className="h-9 w-auto py-0 leading-normal"
        >
          {yearOptions.map((year) => (
            <option key={year} value={year}>
              {tt.yearLabel} {year}
            </option>
          ))}
        </NativeSelect>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="application/pdf"
        className="hidden"
        aria-label={tt.importButton}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) importTaxForm(file);
        }}
      />
      {importMessages.length > 0 && (
        <Alert variant={importState === 'error' ? 'destructive' : 'default'}>
          {importMessages.map((m) => (
            <div key={m}>{m}</div>
          ))}
        </Alert>
      )}

      {rulesFallbackNote && <Alert>{rulesFallbackNote}</Alert>}

      {/* Summary: the answer first. */}
      <Card>
        <CardContent className="flex flex-col gap-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-sm text-muted-foreground">{tt.tax}</div>
              <div className="text-3xl font-semibold tabular-nums">
                {summary.taxLabel}
              </div>
            </div>
            {summary.showRefund && (
              <div className="min-w-0 text-right">
                <div className="text-sm text-muted-foreground">
                  {summary.refundKind === 'refund' && tt.refund}
                  {summary.refundKind === 'owe' && tt.owe}
                  {summary.refundKind === 'even' && tt.even}
                </div>
                {summary.refundKind !== 'even' && (
                  <div
                    className={cn(
                      'text-3xl font-semibold tabular-nums',
                      summary.refundKind === 'owe'
                        ? 'text-destructive'
                        : 'text-primary'
                    )}
                  >
                    {summary.refundLabel}
                  </div>
                )}
              </div>
            )}
          </div>
          <div className="text-sm text-muted-foreground">
            {summary.bracketLabel} · {summary.effectiveRateLabel}
          </div>
          <div className="mt-3 flex flex-col gap-1.5 border-t pt-3">
            <Row label={tt.incomeTitle} value={summary.incomeLabel} />
            <Row label={tt.expense} value={`− ${summary.expenseLabel}`} />
            <Row
              label={tt.totalAllowances}
              value={`− ${summary.totalAllowancesLabel}`}
            />
            <Row label={tt.netIncome} value={summary.netIncomeLabel} strong />
          </div>
        </CardContent>
      </Card>

      <TaxBracketCard tt={tt} brackets={brackets} summary={summary} />

      {!isGuest && (
        <Button
          variant="outline"
          onClick={() => fileRef.current?.click()}
          disabled={importState === 'reading'}
        >
          <FileUp />
          {importState === 'reading' ? tt.importReading : tt.importButton}
        </Button>
      )}
      {/* Income + withholding */}
      <Card>
        <CardHeader>
          <CardTitle>{tt.incomeTitle}</CardTitle>
          {!isGuest && (
            <CardDescription>
              {tt.incomeFromBoard}: {autoIncomeLabel}
            </CardDescription>
          )}
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="tax-income-override">
              {isGuest ? tt.incomeGuest : tt.incomeOverride}
            </Label>
            <MoneyInput
              id="tax-income-override"
              placeholder={isGuest ? '0' : tt.incomeOverrideHint}
              value={incomeOverride}
              onValueChange={onIncomeOverrideChange}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="tax-withheld">{tt.withheldLabel}</Label>
            <MoneyInput
              id="tax-withheld"
              placeholder="0"
              value={withheld}
              onValueChange={onWithheldChange}
            />
            <span className="text-xs text-muted-foreground">
              {tt.withheldHint}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Deductions + room left */}
      <Card>
        <CardHeader>
          <CardTitle>{tt.deductionsTitle}</CardTitle>
          <CardDescription>{tt.deductionsDesc}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Row label={tt.personal} value={summary.personalLabel} />
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="tax-spouse">{tt.spouse}</Label>
            <Switch
              id="tax-spouse"
              checked={hasNonEarningSpouse}
              onCheckedChange={(checked) => onSpouseChange(checked)}
            />
          </div>
          {visibleRows.map((row) => (
            <div
              key={row.id}
              className="flex flex-col gap-1.5"
              onFocus={() =>
                setTouched((prev) =>
                  prev.includes(row.id) ? prev : [...prev, row.id]
                )
              }
            >
              <Label htmlFor={`tax-${row.id}`}>{row.label}</Label>
              <div className="flex items-center gap-2">
                {row.kind === 'count' ? (
                  <Input
                    id={`tax-${row.id}`}
                    inputMode="numeric"
                    placeholder="0"
                    value={row.value}
                    onChange={(e) =>
                      row.onChange(e.target.value.replace(/\D/g, ''))
                    }
                    className="w-20"
                  />
                ) : (
                  <MoneyInput
                    id={`tax-${row.id}`}
                    placeholder="0"
                    value={row.value}
                    onValueChange={row.onChange}
                  />
                )}
                {row.kind === 'count' && (
                  <span className="text-sm text-muted-foreground">
                    {tt.people}
                  </span>
                )}
              </div>
              {row.roomLabel !== null && (
                <span
                  className={cn(
                    'text-xs tabular-nums',
                    row.isFull ? 'text-primary' : 'text-muted-foreground'
                  )}
                >
                  {row.isFull ? tt.full : `${tt.roomLeft} ${row.roomLabel}`}
                </span>
              )}
            </div>
          ))}
          {hiddenCount > 0 && (
            <Button
              variant="outline"
              className="h-11"
              onClick={() => setShowAll(true)}
            >
              <ChevronDown />
              {tt.moreDeductions(hiddenCount)}
            </Button>
          )}
        </CardContent>
      </Card>

      <div className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
        <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
        <span>{tt.disclaimer}</span>
      </div>

      {(isDirty || !isEmpty) && (
        <div className="flex items-center justify-between gap-3">
          {isDirty && !isGuest ? (
            <Button variant="ghost" size="sm" onClick={discardChanges}>
              {tt.discardChanges}
            </Button>
          ) : (
            <span />
          )}
          {!isEmpty && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearYear}
              className="text-destructive"
            >
              {isGuest ? tt.clearGuest : tt.clearYear}
            </Button>
          )}
        </div>
      )}

      {/* Follows the form while there is something to save, with the tax
          updating as the numbers change. */}
      {guestAction}
      {!isGuest && (isDirty || saveState === 'saved') && (
        <div className="sticky bottom-20 z-[5] -mx-1 rounded-xl border bg-background p-3 shadow-lg">
          {saveState === 'error' && (
            <p role="alert" className="mb-2 text-sm text-destructive">
              {tt.saveError}
            </p>
          )}
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <div className="text-xs text-muted-foreground">{tt.tax}</div>
              <div className="truncate font-semibold tabular-nums">
                {summary.taxLabel}
              </div>
            </div>
            {isDirty ? (
              <Button
                onClick={saveTax}
                disabled={!isOnline || saveState === 'saving'}
                className="h-11 px-6"
              >
                {saveState === 'saving' ? tt.saving : tt.save}
              </Button>
            ) : (
              <span
                role="status"
                className="flex h-11 items-center gap-1.5 text-sm font-medium text-primary"
              >
                <Check className="size-4" aria-hidden="true" />
                {tt.saved}
              </span>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

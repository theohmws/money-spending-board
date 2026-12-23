import { CalendarDays, Trash2 } from 'lucide-react';

import { Alert } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MoneyInput } from '@/components/ui/money-input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { useSpendingBoard } from '@/hooks/useSpendingBoard';
import { localDateStr } from '@/utils/boardHelpers';
import { cn } from '@/utils/cn';

type Props = Pick<
  ReturnType<typeof useSpendingBoard>,
  | 't'
  | 'lang'
  | 'showAddModal'
  | 'editingTxId'
  | 'closeAddModal'
  | 'txType'
  | 'setTxType'
  | 'txForm'
  | 'onTxAmountChange'
  | 'onTxNoteChange'
  | 'onTxDateChange'
  | 'categoryOptions'
  | 'saveTransaction'
  | 'deleteEditingTx'
  | 'saveError'
  | 'amountMissing'
  | 'isSaving'
  | 'isOnline'
>;

export const AddTransactionModal = ({
  t,
  lang,
  showAddModal,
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
  deleteEditingTx,
  saveError,
  amountMissing,
  isSaving,
  isOnline,
}: Props) => {
  const isExpense = txType === 'expense';
  const isEditing = editingTxId !== null;
  const saveLabel = isEditing ? t.updateTransactionBtn : t.saveTransactionBtn;

  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  const dayShortcuts = [
    { label: t.today, value: localDateStr(today) },
    { label: t.yesterday, value: localDateStr(yesterday) },
  ];
  const isOtherDay = !dayShortcuts.some((day) => day.value === txForm.date);
  const otherDayLabel =
    isOtherDay && txForm.date
      ? new Date(`${txForm.date}T00:00:00`).toLocaleDateString(
          lang === 'th' ? 'th-TH' : 'en-GB',
          {
            day: 'numeric',
            month: 'short',
            year: txForm.date.startsWith(`${today.getFullYear()}-`)
              ? undefined
              : '2-digit',
          }
        )
      : t.pickDateLabel;

  return (
    <Dialog
      open={showAddModal}
      onOpenChange={(open) => {
        if (!open) closeAddModal();
      }}
    >
      <DialogContent
        closeLabel={t.closeLabel}
        sheet
        // Adding starts with the amount. Editing doesn't, so the keyboard
        // stays away until a field is tapped.
        initialFocus={
          isEditing ? undefined : () => document.getElementById('tx-amount')
        }
      >
        <DialogHeader>
          <DialogTitle>
            {isEditing ? t.editTransaction : t.addTransaction}
          </DialogTitle>
        </DialogHeader>

        <form
          noValidate
          className="-mb-4 grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            saveTransaction();
          }}
        >
          <Tabs
            value={txType}
            onValueChange={(value) => setTxType(value as typeof txType)}
          >
            <TabsList>
              <TabsTrigger value="expense">{t.expense}</TabsTrigger>
              <TabsTrigger value="income">{t.income}</TabsTrigger>
              <TabsTrigger value="transfer">{t.transfer}</TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="tx-amount">{t.amount}</Label>
            <MoneyInput
              id="tx-amount"
              large
              value={txForm.amount}
              onValueChange={onTxAmountChange}
              placeholder="0"
              autoComplete="off"
              aria-invalid={amountMissing}
              aria-describedby={amountMissing ? 'tx-amount-error' : undefined}
            />
            {amountMissing && (
              <div
                id="tx-amount-error"
                role="alert"
                className="text-sm text-destructive"
              >
                {t.amountRequired}
              </div>
            )}
          </div>

          {isExpense && (
            <div className="flex flex-col gap-1.5">
              <div className="text-sm font-medium leading-none">
                {t.category}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {categoryOptions.map((option) => (
                  <Button
                    key={option.id}
                    variant="outline"
                    onClick={option.onSelect}
                    aria-pressed={option.selected}
                    className="h-11 border-2"
                    style={
                      option.selected
                        ? {
                            background: option.color,
                            borderColor: option.color,
                            color: option.dark,
                          }
                        : undefined
                    }
                  >
                    {option.name}
                  </Button>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="tx-note">{t.note}</Label>
            <Input
              id="tx-note"
              type="text"
              value={txForm.note}
              onChange={(e) => onTxNoteChange(e.target.value)}
              placeholder={t.notePlaceholder}
              className="h-11"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="tx-date">{t.date}</Label>
            <div className="grid grid-cols-3 gap-2">
              {dayShortcuts.map((day) => (
                <Button
                  key={day.value}
                  variant={txForm.date === day.value ? 'default' : 'outline'}
                  aria-pressed={txForm.date === day.value}
                  className="h-11"
                  onClick={() => onTxDateChange(day.value)}
                >
                  {day.label}
                </Button>
              ))}
              {/* Browsers size and word date fields differently (iOS makes
                  them taller and wider), so the real field is invisible on
                  top of a cell that matches the two buttons. */}
              <div
                className={cn(
                  buttonVariants({
                    variant: isOtherDay ? 'default' : 'outline',
                  }),
                  'relative h-11 overflow-hidden focus-within:ring focus-within:ring-ring/50'
                )}
              >
                <CalendarDays aria-hidden="true" />
                <span aria-hidden="true">{otherDayLabel}</span>
                <input
                  id="tx-date"
                  type="date"
                  value={txForm.date}
                  onChange={(e) => onTxDateChange(e.target.value)}
                  onClick={(e) => {
                    try {
                      e.currentTarget.showPicker();
                    } catch {
                      // Not supported here; the tap opens the picker itself.
                    }
                  }}
                  className="absolute inset-0 size-full cursor-pointer appearance-none text-base opacity-0"
                />
              </div>
            </div>
          </div>

          {(saveError || !isOnline) && (
            <Alert variant="destructive">
              {isOnline ? saveError : t.offlineBanner}
            </Alert>
          )}

          {/* Stays in view above the keyboard while the fields scroll. */}
          <div className="sticky -bottom-4 z-[1] -mx-4 -mt-2 flex gap-2 bg-popover px-4 pb-4 pt-2 shadow-[0_2rem_0_0] shadow-popover">
            {isEditing && (
              <Button
                variant="destructive"
                className="h-12 px-4"
                onClick={deleteEditingTx}
                disabled={!isOnline || isSaving}
              >
                <Trash2 />
                {t.deleteLabel}
              </Button>
            )}
            <Button
              type="submit"
              className="h-12 flex-1 text-base"
              disabled={!isOnline || isSaving}
            >
              {isSaving ? t.savingLabel : saveLabel}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

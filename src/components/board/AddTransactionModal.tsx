import { Trash2 } from 'lucide-react';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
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

type Props = Pick<
  ReturnType<typeof useSpendingBoard>,
  | 't'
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
          className="grid gap-4"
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
            <div className="grid grid-cols-2 gap-2 min-[360px]:grid-cols-[1fr_1fr_1.5fr]">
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
              <Input
                id="tx-date"
                type="date"
                value={txForm.date}
                onChange={(e) => onTxDateChange(e.target.value)}
                className="h-11 max-[359px]:col-span-2"
              />
            </div>
          </div>

          {(saveError || !isOnline) && (
            <Alert variant="destructive">
              {isOnline ? saveError : t.offlineBanner}
            </Alert>
          )}

          <div className="flex gap-2">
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

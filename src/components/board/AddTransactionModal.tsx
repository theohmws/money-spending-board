import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { useSpendingBoard } from '@/hooks/useSpendingBoard';

import type { AddTransactionFormProps } from './AddTransactionForm';
import { AddTransactionForm } from './AddTransactionForm';

type Props = AddTransactionFormProps &
  Pick<ReturnType<typeof useSpendingBoard>, 'showAddModal' | 'closeAddModal'>;

export const AddTransactionModal = ({
  showAddModal,
  closeAddModal,
  ...formProps
}: Props) => {
  const { t, editingTxId } = formProps;
  const isEditing = editingTxId !== null;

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

        <AddTransactionForm {...formProps} />
      </DialogContent>
    </Dialog>
  );
};

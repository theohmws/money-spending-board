import { fireEvent, render, screen } from '@testing-library/react';

import { I18N } from '@/utils/BoardConfig';

import { AddTransactionModal } from './AddTransactionModal';

const t = I18N.en;

const openModal = (editingTxId: string | null = null) => {
  const handlers = {
    onTxAmountChange: jest.fn(),
    onTxNoteChange: jest.fn(),
    saveTransaction: jest.fn(),
    deleteEditingTx: jest.fn(),
    closeAddModal: jest.fn(),
  };
  render(
    <AddTransactionModal
      t={t}
      lang="en"
      showAddModal
      editingTxId={editingTxId}
      txType="expense"
      setTxType={jest.fn()}
      txForm={{ amount: '', note: '', category: 'needs', date: '2026-12-23' }}
      onTxDateChange={jest.fn()}
      categoryOptions={[]}
      saveError={null}
      amountMissing={false}
      isSaving={false}
      isOnline
      {...handlers}
    />
  );
  return handlers;
};

describe('AddTransactionModal', () => {
  it('passes what is typed to the form and saves it', () => {
    const { onTxAmountChange, onTxNoteChange, saveTransaction } = openModal();
    expect(
      screen.getByRole('dialog', { name: t.addTransaction })
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(t.amount), {
      target: { value: '1200' },
    });
    fireEvent.change(screen.getByLabelText(t.note), {
      target: { value: 'coffee' },
    });
    fireEvent.click(screen.getByRole('button', { name: t.saveTransactionBtn }));

    expect(onTxAmountChange).toHaveBeenCalledWith('1200');
    expect(onTxNoteChange).toHaveBeenCalledWith('coffee');
    expect(saveTransaction).toHaveBeenCalledTimes(1);
  });

  it('offers delete only while editing', () => {
    const { deleteEditingTx } = openModal('tx-1');
    expect(
      screen.getByRole('dialog', { name: t.editTransaction })
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: t.deleteLabel }));
    expect(deleteEditingTx).toHaveBeenCalledTimes(1);
  });
});

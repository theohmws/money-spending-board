import { act, renderHook } from '@testing-library/react';

import { I18N } from '@/utils/BoardConfig';
import { todayStr } from '@/utils/boardHelpers';

import {
  fetchAllTransactions,
  TRANSACTIONS_PAGE_SIZE,
  UNDO_DELETE_MS,
  useTransactions,
} from './useTransactions';

const t = I18N.th;
const locale = 'th-TH';

const flushPromises = () =>
  new Promise((resolve) => {
    setTimeout(resolve, 0);
  });

const makeClient = () => {
  const insertSelect = jest.fn();
  const insert = jest.fn(() => ({ select: insertSelect }));
  const updateSelect = jest.fn();
  const updateEq = jest.fn(() => ({ select: updateSelect }));
  const deleteEq = jest.fn().mockResolvedValue({ error: null });
  const selectRange = jest.fn().mockResolvedValue({ data: [], error: null });
  const selectOrderById = jest.fn(() => ({ range: selectRange }));
  const selectOrder = jest.fn(() => ({ order: selectOrderById }));

  const client = {
    from: jest.fn(() => ({
      select: jest.fn(() => ({ order: selectOrder })),
      insert,
      update: jest.fn(() => ({ eq: updateEq })),
      delete: jest.fn(() => ({ eq: deleteEq })),
    })),
  };

  return {
    client,
    insert,
    insertSelect,
    updateSelect,
    updateEq,
    deleteEq,
    selectRange,
  };
};

describe('useTransactions', () => {
  it('should default to no transactions and zero totals', () => {
    const { client } = makeClient();
    const clientRef = { current: client as any };
    const { result } = renderHook(() =>
      useTransactions(clientRef, 'user-1', t, locale)
    );

    expect(result.current.monthTx).toEqual([]);
    expect(result.current.income).toBe(0);
    expect(result.current.expense).toBe(0);
    expect(result.current.balance).toBe(0);
  });

  it('should load transactions from the shared client', async () => {
    const { client, selectRange } = makeClient();
    selectRange.mockResolvedValueOnce({
      data: [
        {
          id: '1',
          type: 'expense',
          category: 'needs',
          note: 'Rent',
          amount: 500,
          date: todayStr(),
        },
      ],
      error: null,
    });
    const clientRef = { current: client as any };
    const { result } = renderHook(() =>
      useTransactions(clientRef, 'user-1', t, locale)
    );

    await act(async () => {
      result.current.load(client as any);
      await flushPromises();
    });

    expect(result.current.monthTx).toHaveLength(1);
    expect(result.current.expense).toBe(500);
  });

  it('should reject saving a non-positive amount', async () => {
    const { client } = makeClient();
    const clientRef = { current: client as any };
    const { result } = renderHook(() =>
      useTransactions(clientRef, 'user-1', t, locale)
    );

    act(() => {
      result.current.onTxAmountChange('0');
    });

    await act(async () => {
      await result.current.saveTransaction();
    });

    expect(result.current.monthTx).toEqual([]);
  });

  it('should save a transaction, defaulting the note by type, and close the modal', async () => {
    const { client, insertSelect } = makeClient();
    insertSelect.mockResolvedValue({
      data: [
        {
          id: 'server-1',
          type: 'expense',
          category: 'needs',
          note: t.expense,
          amount: 100,
          date: '2024-01-01',
        },
      ],
      error: null,
    });
    const clientRef = { current: client as any };
    const { result } = renderHook(() =>
      useTransactions(clientRef, 'user-1', t, locale)
    );

    act(() => {
      result.current.openAddModal();
      result.current.onTxAmountChange('100');
    });

    await act(async () => {
      await result.current.saveTransaction();
    });

    expect(result.current.showAddModal).toBe(false);
    expect(client.from).toHaveBeenCalledWith('transactions');
  });

  it('should save a transfer without a category and keep it out of income/expense totals', async () => {
    const { client, insertSelect } = makeClient();
    insertSelect.mockResolvedValue({ data: null, error: null });
    const clientRef = { current: client as any };
    const { result } = renderHook(() =>
      useTransactions(clientRef, 'user-1', t, locale)
    );

    act(() => {
      result.current.openAddModal();
      result.current.setTxType('transfer');
      result.current.onTxAmountChange('500');
    });

    await act(async () => {
      await result.current.saveTransaction();
    });

    const saved = result.current.transactions[0];
    expect(saved).toMatchObject({
      type: 'transfer',
      category: null,
      note: t.transfer,
      amount: 500,
    });
    expect(result.current.income).toBe(0);
    expect(result.current.expense).toBe(0);
  });

  it('should not save when there is no authenticated user id', async () => {
    const { client } = makeClient();
    const clientRef = { current: client as any };
    const { result } = renderHook(() =>
      useTransactions(clientRef, undefined, t, locale)
    );

    act(() => {
      result.current.onTxAmountChange('100');
    });

    await act(async () => {
      await result.current.saveTransaction();
    });

    expect(result.current.monthTx).toEqual([]);
  });

  it('should delete a transaction via the shared client', async () => {
    const { client, selectRange } = makeClient();
    const today = todayStr();
    selectRange.mockResolvedValueOnce({
      data: [
        {
          id: 'tx-1',
          type: 'expense',
          category: 'needs',
          note: 'Rent',
          amount: 500,
          date: today,
        },
      ],
      error: null,
    });
    const clientRef = { current: client as any };
    const { result } = renderHook(() =>
      useTransactions(clientRef, 'user-1', t, locale)
    );

    await act(async () => {
      result.current.load(client as any);
      await flushPromises();
    });
    expect(result.current.monthTx).toHaveLength(1);

    await act(async () => {
      await result.current.deleteTx('tx-1');
    });

    expect(result.current.monthTx).toHaveLength(0);
  });

  it('should clear all transactions', async () => {
    const { client, selectRange } = makeClient();
    const today = todayStr();
    selectRange.mockResolvedValueOnce({
      data: [
        {
          id: 'tx-1',
          type: 'income',
          category: null,
          note: 'Salary',
          amount: 1000,
          date: today,
        },
      ],
      error: null,
    });
    const clientRef = { current: client as any };
    const { result } = renderHook(() =>
      useTransactions(clientRef, 'user-1', t, locale)
    );

    await act(async () => {
      result.current.load(client as any);
      await flushPromises();
    });
    expect(result.current.monthTx).toHaveLength(1);

    act(() => {
      result.current.clear();
    });

    expect(result.current.monthTx).toHaveLength(0);
  });

  it('should prefill txForm and txType when opening edit modal', () => {
    const { client } = makeClient();
    const clientRef = { current: client as any };
    const { result } = renderHook(() =>
      useTransactions(clientRef, 'user-1', t, locale)
    );

    act(() => {
      result.current.openEditModal({
        id: 'tx-1',
        type: 'income',
        category: null,
        note: 'Salary',
        amount: 1000,
        date: '2024-02-01',
        source: null,
        needs_review: false,
      });
    });

    expect(result.current.showAddModal).toBe(true);
    expect(result.current.editingTxId).toBe('tx-1');
    expect(result.current.txType).toBe('income');
    expect(result.current.txForm).toEqual({
      amount: '1000',
      note: 'Salary',
      category: 'needs',
      date: '2024-02-01',
    });
  });

  it('should reset editingTxId when opening the add modal', () => {
    const { client } = makeClient();
    const clientRef = { current: client as any };
    const { result } = renderHook(() =>
      useTransactions(clientRef, 'user-1', t, locale)
    );

    act(() => {
      result.current.openEditModal({
        id: 'tx-1',
        type: 'expense',
        category: 'needs',
        note: 'Rent',
        amount: 500,
        date: '2024-02-01',
        source: null,
        needs_review: false,
      });
    });
    expect(result.current.editingTxId).toBe('tx-1');

    act(() => {
      result.current.openAddModal();
    });

    expect(result.current.editingTxId).toBeNull();
  });

  it('should update (not insert) and replace the row in place when editing', async () => {
    const { client, selectRange, updateEq, updateSelect } = makeClient();
    const today = todayStr();
    selectRange.mockResolvedValueOnce({
      data: [
        {
          id: 'tx-1',
          type: 'expense',
          category: 'needs',
          note: 'Rent',
          amount: 500,
          date: today,
        },
      ],
      error: null,
    });
    updateSelect.mockResolvedValue({
      data: [
        {
          id: 'tx-1',
          type: 'expense',
          category: 'wants',
          note: 'Rent (updated)',
          amount: 600,
          date: today,
        },
      ],
      error: null,
    });
    const clientRef = { current: client as any };
    const { result } = renderHook(() =>
      useTransactions(clientRef, 'user-1', t, locale)
    );

    await act(async () => {
      result.current.load(client as any);
      await flushPromises();
    });

    act(() => {
      result.current.openEditModal(result.current.monthTx[0]!);
      result.current.onTxAmountChange('600');
      result.current.onTxNoteChange('Rent (updated)');
      result.current.onTxCategoryChange('wants');
    });

    await act(async () => {
      await result.current.saveTransaction();
    });

    expect(client.from).toHaveBeenCalledWith('transactions');
    expect(updateEq).toHaveBeenCalledWith('id', 'tx-1');
    expect(result.current.monthTx).toHaveLength(1);
    expect(result.current.monthTx[0]).toMatchObject({
      id: 'tx-1',
      note: 'Rent (updated)',
      amount: 600,
    });
    expect(result.current.editingTxId).toBeNull();
    expect(result.current.showAddModal).toBe(false);
  });

  it('should keep the modal open and surface an error when saving fails', async () => {
    const { client, insertSelect } = makeClient();
    insertSelect.mockResolvedValue({
      data: null,
      error: new Error('Failed to fetch'),
    });
    const clientRef = { current: client as any };
    const { result } = renderHook(() =>
      useTransactions(clientRef, 'user-1', t, locale)
    );

    act(() => {
      result.current.openAddModal();
      result.current.onTxAmountChange('100');
    });

    await act(async () => {
      await result.current.saveTransaction();
    });

    expect(result.current.showAddModal).toBe(true);
    expect(result.current.editingTxId).toBeNull();
    expect(result.current.saveError).toBe('Failed to fetch');
    expect(result.current.monthTx).toEqual([]);
  });

  it('should clear a prior save error on the next successful save', async () => {
    const { client, insertSelect } = makeClient();
    insertSelect.mockResolvedValueOnce({
      data: null,
      error: new Error('Failed to fetch'),
    });
    const clientRef = { current: client as any };
    const { result } = renderHook(() =>
      useTransactions(clientRef, 'user-1', t, locale)
    );

    act(() => {
      result.current.openAddModal();
      result.current.onTxAmountChange('100');
    });
    await act(async () => {
      await result.current.saveTransaction();
    });
    expect(result.current.saveError).toBe('Failed to fetch');

    insertSelect.mockResolvedValueOnce({
      data: [
        {
          id: 'server-1',
          type: 'expense',
          category: 'needs',
          note: t.expense,
          amount: 100,
          date: '2024-01-01',
        },
      ],
      error: null,
    });
    await act(async () => {
      await result.current.saveTransaction();
    });

    expect(result.current.saveError).toBeNull();
    expect(result.current.showAddModal).toBe(false);
  });

  it('should keep the transaction and surface an error when deleting fails', async () => {
    const { client, selectRange, deleteEq } = makeClient();
    const today = todayStr();
    selectRange.mockResolvedValueOnce({
      data: [
        {
          id: 'tx-1',
          type: 'expense',
          category: 'needs',
          note: 'Rent',
          amount: 500,
          date: today,
        },
      ],
      error: null,
    });
    deleteEq.mockResolvedValue({ error: new Error('Failed to fetch') });
    const clientRef = { current: client as any };
    const { result } = renderHook(() =>
      useTransactions(clientRef, 'user-1', t, locale)
    );

    await act(async () => {
      result.current.load(client as any);
      await flushPromises();
    });

    await act(async () => {
      await result.current.deleteTx('tx-1');
    });

    expect(result.current.monthTx).toHaveLength(1);
    expect(result.current.deleteError).toBe('Failed to fetch');
  });

  it('bulk-inserts imported transactions with a single batched call', async () => {
    const { client, insert, insertSelect } = makeClient();
    insertSelect.mockResolvedValue({
      data: [
        {
          id: 'a',
          type: 'expense',
          category: 'wants',
          note: 'Row A',
          amount: 100,
          date: '2025-09-01',
          source: 'ktc_import',
          needs_review: true,
        },
        {
          id: 'b',
          type: 'expense',
          category: 'wants',
          note: 'Row B',
          amount: 200,
          date: '2025-09-02',
          source: 'ktc_import',
          needs_review: false,
        },
      ],
      error: null,
    });
    const clientRef = { current: client as any };
    const { result } = renderHook(() =>
      useTransactions(clientRef, 'user-1', t, locale)
    );

    let saveError: string | null = null;
    await act(async () => {
      saveError = await result.current.bulkInsertTransactions([
        {
          type: 'expense',
          category: 'wants',
          note: 'Row A',
          amount: 100,
          date: '2025-09-01',
          source: 'ktc_import',
          needs_review: true,
        },
        {
          type: 'expense',
          category: 'wants',
          note: 'Row B',
          amount: 200,
          date: '2025-09-02',
          source: 'ktc_import',
          needs_review: false,
        },
      ]);
    });

    expect(saveError).toBeNull();
    expect(insert).toHaveBeenCalledTimes(1);
    const [insertedPayload] = insert.mock.calls[0] as unknown as [unknown[]];
    expect(insertedPayload).toHaveLength(2);
    expect(result.current.transactions).toHaveLength(2);
  });

  it('does nothing when bulk-inserting an empty list', async () => {
    const { client, insert } = makeClient();
    const clientRef = { current: client as any };
    const { result } = renderHook(() =>
      useTransactions(clientRef, 'user-1', t, locale)
    );

    let saveError: string | null = null;
    await act(async () => {
      saveError = await result.current.bulkInsertTransactions([]);
    });

    expect(saveError).toBeNull();
    expect(insert).not.toHaveBeenCalled();
    expect(result.current.monthTx).toHaveLength(0);
  });

  it('surfaces an error and inserts nothing locally when the bulk insert fails', async () => {
    const { client, insertSelect } = makeClient();
    insertSelect.mockResolvedValue({
      data: null,
      error: new Error('Failed to fetch'),
    });
    const clientRef = { current: client as any };
    const { result } = renderHook(() =>
      useTransactions(clientRef, 'user-1', t, locale)
    );

    let saveError: string | null = null;
    await act(async () => {
      saveError = await result.current.bulkInsertTransactions([
        {
          type: 'expense',
          category: 'wants',
          note: 'Row A',
          amount: 100,
          date: '2025-09-01',
          source: 'ktc_import',
          needs_review: true,
        },
      ]);
    });

    expect(saveError).toBe('Failed to fetch');
    expect(result.current.monthTx).toHaveLength(0);
  });
});

describe('useTransactions data safety', () => {
  const row = {
    id: 'tx-1',
    user_id: 'user-1',
    type: 'expense',
    category: 'needs',
    note: 'Rent',
    amount: 500,
    date: todayStr(),
    source: 'slip_ocr:BBL',
    needs_review: true,
    slip_ref: '2026-12-01T10:00:00+07:00',
  };

  const setup = async (rows: unknown[] = []) => {
    const mocks = makeClient();
    mocks.selectRange.mockResolvedValueOnce({ data: rows, error: null });
    const clientRef = { current: mocks.client as any };
    const { result } = renderHook(() =>
      useTransactions(clientRef, 'user-1', t, locale)
    );
    await act(async () => {
      result.current.load(mocks.client as any);
      await flushPromises();
    });
    return { ...mocks, result };
  };

  it('inserts once when save is tapped twice before the first finishes', async () => {
    const { result, insert, insertSelect } = await setup();
    let finish: (value: unknown) => void = () => {};
    insertSelect.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      })
    );
    act(() => {
      result.current.openAddModal();
      result.current.onTxAmountChange('55');
    });

    await act(async () => {
      result.current.saveTransaction();
      result.current.saveTransaction();
    });
    expect(result.current.isSaving).toBe(true);
    await act(async () => {
      finish({ data: null, error: null });
      await flushPromises();
    });

    expect(insert).toHaveBeenCalledTimes(1);
    expect(result.current.isSaving).toBe(false);
    expect(result.current.monthTx).toHaveLength(1);
  });

  it('flags a missing amount until the user types one', async () => {
    const { result, insert } = await setup();
    act(() => result.current.openAddModal());
    await act(async () => {
      await result.current.saveTransaction();
    });
    expect(result.current.amountMissing).toBe(true);
    expect(insert).not.toHaveBeenCalled();

    act(() => result.current.onTxAmountChange('5'));
    expect(result.current.amountMissing).toBe(false);
  });

  it('restores a deleted row with every original column', async () => {
    const { result, insert, insertSelect } = await setup([row]);
    insertSelect.mockResolvedValue({ data: [row], error: null });
    await act(async () => {
      await result.current.deleteTx('tx-1');
    });
    expect(result.current.monthTx).toHaveLength(0);
    expect(result.current.deletedNote).toBe('Rent');

    await act(async () => {
      await result.current.undoDelete();
    });
    expect(insert).toHaveBeenCalledWith(row);
    expect(result.current.monthTx).toEqual([row]);
    expect(result.current.deletedNote).toBeNull();
  });

  it('keeps undo available when restoring fails', async () => {
    const { result, insertSelect } = await setup([row]);
    insertSelect.mockResolvedValue({ data: null, error: new Error('x') });
    await act(async () => {
      await result.current.deleteTx('tx-1');
    });
    await act(async () => {
      await result.current.undoDelete();
    });
    expect(result.current.deleteError).toBe(t.undoDeleteError);
    expect(result.current.deletedNote).toBe('Rent');
  });

  it('withdraws the undo offer after a while', async () => {
    const { result } = await setup([row]);
    jest.useFakeTimers();
    try {
      await act(async () => {
        await result.current.deleteTx('tx-1');
      });
      act(() => {
        jest.advanceTimersByTime(UNDO_DELETE_MS);
      });
      expect(result.current.deletedNote).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });

  it('deletes from the edit form and offers undo', async () => {
    const { result, deleteEq } = await setup([row]);
    act(() => result.current.openEditModal(row as any));
    await act(async () => {
      await result.current.deleteEditingTx();
    });
    expect(deleteEq).toHaveBeenCalledWith('id', 'tx-1');
    expect(result.current.showAddModal).toBe(false);
    expect(result.current.deletedNote).toBe('Rent');
  });

  it('marks a row reviewed without changing anything else', async () => {
    const { result, client, updateSelect } = await setup([row]);
    updateSelect.mockResolvedValue({ data: [], error: null });
    await act(async () => {
      await result.current.markReviewed('tx-1');
    });
    const { update } = client.from.mock.results.at(-1)!.value;
    expect(update).toHaveBeenCalledWith({ needs_review: false });
    expect(result.current.monthTx).toEqual([{ ...row, needs_review: false }]);
  });

  it('puts the review flag back when saving it fails', async () => {
    const { result, updateSelect } = await setup([row]);
    updateSelect.mockResolvedValue({ data: null, error: new Error('x') });
    await act(async () => {
      await result.current.markReviewed('tx-1');
    });
    expect(result.current.monthTx).toEqual([row]);
    expect(result.current.deleteError).toBe(t.saveTransactionError);
  });

  it('reports a failed load and recovers on retry', async () => {
    const { result, client, selectRange } = await setup();
    selectRange.mockResolvedValueOnce({ data: null, error: new Error('x') });
    await act(async () => {
      result.current.load(client as any);
      await flushPromises();
    });
    expect(result.current.loadStatus).toBe('error');

    selectRange.mockResolvedValueOnce({ data: [row], error: null });
    await act(async () => {
      result.current.retryLoad();
      await flushPromises();
    });
    expect(result.current.loadStatus).toBe('ready');
    expect(result.current.monthTx).toEqual([row]);
  });
});

describe('fetchAllTransactions', () => {
  const makeRows = (count: number, offset: number) =>
    Array.from({ length: count }, (_, i) => ({
      id: `tx-${offset + i}`,
      type: 'expense',
      category: 'needs',
      note: '',
      amount: 1,
      date: '2026-01-01',
    }));

  it('should page past the 1,000-row response cap', async () => {
    const { client, selectRange } = makeClient();
    selectRange
      .mockResolvedValueOnce({
        data: makeRows(TRANSACTIONS_PAGE_SIZE, 0),
        error: null,
      })
      .mockResolvedValueOnce({ data: makeRows(250, 1000), error: null });

    const rows = await fetchAllTransactions(client as any);

    expect(rows).toHaveLength(1250);
    expect(selectRange.mock.calls).toEqual([
      [0, 999],
      [1000, 1999],
      [1250, 2249],
    ]);
  });

  it('should advance by rows received when the server caps pages lower', async () => {
    const { client, selectRange } = makeClient();
    selectRange
      .mockResolvedValueOnce({ data: makeRows(500, 0), error: null })
      .mockResolvedValueOnce({ data: makeRows(500, 500), error: null });

    const rows = await fetchAllTransactions(client as any);

    expect(rows).toHaveLength(1000);
    expect(selectRange.mock.calls[1]).toEqual([500, 1499]);
  });

  it('should return null when any page fails', async () => {
    const { client, selectRange } = makeClient();
    selectRange
      .mockResolvedValueOnce({ data: makeRows(1000, 0), error: null })
      .mockResolvedValueOnce({ data: null, error: { message: 'boom' } });

    await expect(fetchAllTransactions(client as any)).resolves.toBeNull();
  });
});

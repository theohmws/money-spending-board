'use client';

import type { RefObject } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type { BoardSupabaseClient } from '@/hooks/useAuthSession';
import type {
  CategoryId,
  I18nDict,
  Transaction,
  TxType,
} from '@/utils/BoardConfig';
import { localDateStr, monthKey, todayStr, uid } from '@/utils/boardHelpers';

type TxForm = {
  amount: string;
  note: string;
  category: CategoryId;
  date: string;
};

// Supabase's Data API caps every response at `max_rows` (1,000 by default)
// without reporting an error, so a single `select('*')` silently drops the
// oldest transactions once a user passes that many. Page with `range()`,
// advancing by however many rows actually came back (so a server cap smaller
// than TRANSACTIONS_PAGE_SIZE can't end the loop early), until a page is
// empty. `id` breaks ties between same-date rows so pages never overlap.
export const TRANSACTIONS_PAGE_SIZE = 1000;

// How long a deleted transaction can be brought back.
export const UNDO_DELETE_MS = 8000;

type DeletedTx = { tx: Transaction; index: number };

export const fetchAllTransactions = async (
  client: BoardSupabaseClient
): Promise<Transaction[] | null> => {
  const rows: Transaction[] = [];
  for (;;) {
    // eslint-disable-next-line no-await-in-loop
    const { data, error } = await client
      .from('transactions')
      .select('*')
      .order('date', { ascending: false })
      .order('id', { ascending: true })
      .range(rows.length, rows.length + TRANSACTIONS_PAGE_SIZE - 1);
    if (error || !data) return null;
    if (data.length === 0) return rows;
    rows.push(...(data as Transaction[]));
  }
};

export const useTransactions = (
  clientRef: RefObject<BoardSupabaseClient | null>,
  userId: string | undefined,
  t: I18nDict,
  locale: string
) => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loadStatus, setLoadStatus] = useState<'loading' | 'ready' | 'error'>(
    'loading'
  );
  const loadSeqRef = useRef(0);
  const [selectedMonth, setSelectedMonth] = useState(todayStr().slice(0, 7));
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingTxId, setEditingTxId] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [amountMissing, setAmountMissing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  // State only disables the button on the next render; the ref also stops a
  // second tap that lands before then.
  const savingRef = useRef(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deletedTx, setDeletedTx] = useState<DeletedTx | null>(null);
  const [txType, setTxType] = useState<TxType>('expense');
  const [txForm, setTxForm] = useState<TxForm>({
    amount: '',
    note: '',
    category: 'needs',
    date: todayStr(),
  });

  const load = useCallback((client: BoardSupabaseClient) => {
    loadSeqRef.current += 1;
    const seq = loadSeqRef.current;
    setLoadStatus('loading');
    fetchAllTransactions(client).then((rows) => {
      // A newer load (or a sign-out) has replaced this one.
      if (seq !== loadSeqRef.current) return;
      if (rows) setTransactions(rows);
      setLoadStatus(rows ? 'ready' : 'error');
    });
  }, []);

  const retryLoad = useCallback(() => {
    if (clientRef.current) load(clientRef.current);
  }, [clientRef, load]);

  const clear = useCallback(() => {
    loadSeqRef.current += 1;
    setTransactions([]);
    setDeletedTx(null);
    setLoadStatus('loading');
  }, []);

  useEffect(() => {
    if (!deletedTx) return undefined;
    const timer = setTimeout(() => setDeletedTx(null), UNDO_DELETE_MS);
    return () => clearTimeout(timer);
  }, [deletedTx]);

  const onMonthChange = useCallback(
    (value: string) => setSelectedMonth(value),
    []
  );

  const monthTx = useMemo(
    () => transactions.filter((tx) => monthKey(tx.date) === selectedMonth),
    [transactions, selectedMonth]
  );

  const monthOptions = useMemo(() => {
    const monthSet = new Set([todayStr().slice(0, 7), selectedMonth]);
    const now = new Date();
    for (let i = 0; i < 12; i += 1) {
      const d = new Date(now);
      d.setDate(1);
      d.setMonth(d.getMonth() - i);
      monthSet.add(monthKey(localDateStr(d)));
    }
    transactions.forEach((tx) => monthSet.add(monthKey(tx.date)));

    return Array.from(monthSet)
      .sort((a, b) => (a < b ? 1 : -1))
      .map((month) => ({
        value: month,
        label: new Date(`${month}-02T00:00:00`).toLocaleDateString(locale, {
          month: 'long',
          year: 'numeric',
        }),
      }));
  }, [transactions, selectedMonth, locale]);

  const income = monthTx
    .filter((tx) => tx.type === 'income')
    .reduce((a, tx) => a + Number(tx.amount), 0);
  const expense = monthTx
    .filter((tx) => tx.type === 'expense')
    .reduce((a, tx) => a + Number(tx.amount), 0);
  const transfer = monthTx
    .filter((tx) => tx.type === 'transfer')
    .reduce((a, tx) => a + Number(tx.amount), 0);
  const balance = income - expense;

  const openAddModal = useCallback(() => {
    setEditingTxId(null);
    setTxType('expense');
    setTxForm({ amount: '', note: '', category: 'needs', date: todayStr() });
    setSaveError(null);
    setAmountMissing(false);
    setShowAddModal(true);
  }, []);
  const openEditModal = useCallback((tx: Transaction) => {
    setEditingTxId(tx.id);
    setTxType(tx.type);
    setTxForm({
      amount: String(tx.amount),
      note: tx.note,
      category: tx.category ?? 'needs',
      date: tx.date,
    });
    setSaveError(null);
    setAmountMissing(false);
    setShowAddModal(true);
  }, []);
  const closeAddModal = useCallback(() => {
    setShowAddModal(false);
    setEditingTxId(null);
    setSaveError(null);
  }, []);
  const onTxAmountChange = useCallback((value: string) => {
    setAmountMissing(false);
    setTxForm((prev) => ({ ...prev, amount: value }));
  }, []);
  const onTxNoteChange = useCallback(
    (value: string) => setTxForm((prev) => ({ ...prev, note: value })),
    []
  );
  const onTxDateChange = useCallback(
    (value: string) => setTxForm((prev) => ({ ...prev, date: value })),
    []
  );
  const onTxCategoryChange = useCallback(
    (category: CategoryId) => setTxForm((prev) => ({ ...prev, category })),
    []
  );

  const deleteTx = useCallback(
    async (id: string) => {
      const client = clientRef.current;
      if (!client) return;

      setDeleteError(null);
      try {
        const { error } = await client
          .from('transactions')
          .delete()
          .eq('id', id);
        if (error) throw error;
        const index = transactions.findIndex((tx) => tx.id === id);
        const tx = transactions[index];
        setTransactions((prev) => prev.filter((row) => row.id !== id));
        if (tx) setDeletedTx({ tx, index });
      } catch (err) {
        setDeleteError(
          err instanceof Error ? err.message : t.deleteTransactionError
        );
      }
    },
    [clientRef, t, transactions]
  );

  const deleteEditingTx = useCallback(() => {
    if (!editingTxId) return undefined;
    closeAddModal();
    return deleteTx(editingTxId);
  }, [closeAddModal, deleteTx, editingTxId]);

  // Clears the flag at once and puts it back if the save fails.
  const markReviewed = useCallback(
    async (id: string) => {
      const client = clientRef.current;
      if (!client) return;

      const setFlag = (value: boolean) =>
        setTransactions((prev) =>
          prev.map((row) =>
            row.id === id ? { ...row, needs_review: value } : row
          )
        );
      setDeleteError(null);
      setFlag(false);
      const { error } = await client
        .from('transactions')
        .update({ needs_review: false })
        .eq('id', id)
        .select();
      if (error) {
        setFlag(true);
        setDeleteError(t.saveTransactionError);
      }
    },
    [clientRef, t]
  );

  // The row is already gone from the database, so undo inserts it again with
  // its original id and every other column.
  const undoDelete = useCallback(async () => {
    const client = clientRef.current;
    if (!client || !userId || !deletedTx) return;

    const { tx, index } = deletedTx;
    setDeletedTx(null);
    setDeleteError(null);
    const { error } = await client
      .from('transactions')
      .insert({ ...tx, user_id: userId })
      .select();
    if (error) {
      setDeleteError(t.undoDeleteError);
      setDeletedTx(deletedTx);
      return;
    }
    setTransactions((prev) => [
      ...prev.slice(0, index),
      tx,
      ...prev.slice(index),
    ]);
  }, [clientRef, deletedTx, t, userId]);

  const saveTransaction = useCallback(async () => {
    const amount = parseFloat(txForm.amount);
    if (!amount || amount <= 0) {
      setAmountMissing(true);
      return;
    }

    // Editing an existing row never touches its `source` (the update below
    // simply omits the column), but always clears `needs_review` — opening
    // and saving a flagged row through this same flow is how a user marks
    // it reviewed.
    const existing = editingTxId
      ? transactions.find((row) => row.id === editingTxId)
      : undefined;

    const tx: Transaction = {
      id: editingTxId ?? uid(),
      type: txType,
      category: txType === 'expense' ? txForm.category : null,
      note: txForm.note || t[txType],
      amount,
      date: txForm.date || todayStr(),
      source: existing?.source ?? null,
      needs_review: false,
    };

    const client = clientRef.current;
    if (!client || !userId || savingRef.current) return;

    savingRef.current = true;
    setIsSaving(true);
    setSaveError(null);
    try {
      const { data, error } = editingTxId
        ? await client
            .from('transactions')
            .update({
              type: tx.type,
              category: tx.category,
              note: tx.note,
              amount: tx.amount,
              date: tx.date,
              needs_review: false,
            })
            .eq('id', editingTxId)
            .select()
        : await client
            .from('transactions')
            .insert({ ...tx, user_id: userId })
            .select();

      if (error) throw error;

      const saved = (data?.[0] as Transaction | undefined) ?? tx;
      setTransactions((prev) =>
        editingTxId
          ? prev.map((row) => (row.id === editingTxId ? saved : row))
          : [saved, ...prev]
      );
      setEditingTxId(null);
      setShowAddModal(false);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : t.saveTransactionError);
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  }, [clientRef, editingTxId, t, transactions, txForm, txType, userId]);

  // Imported rows land here as one batched insert rather than N calls to
  // saveTransaction — see design.md Decision 8 in
  // openspec/changes/2026-08-23-import-ktc-credit-card-statement.
  const bulkInsertTransactions = useCallback(
    async (
      rows: {
        type: TxType;
        category: CategoryId | null;
        note: string;
        amount: number;
        date: string;
        source: string;
        needs_review: boolean;
      }[]
    ): Promise<string | null> => {
      const client = clientRef.current;
      if (!client || !userId || rows.length === 0) return null;

      const payload: Transaction[] = rows.map((row) => ({
        ...row,
        id: uid(),
      }));

      try {
        const { data, error } = await client
          .from('transactions')
          .insert(payload.map((row) => ({ ...row, user_id: userId })))
          .select();
        if (error) throw error;

        const saved = (data as Transaction[] | null) ?? payload;
        setTransactions((prev) => [...saved, ...prev]);
        return null;
      } catch (err) {
        return err instanceof Error ? err.message : t.saveTransactionError;
      }
    },
    [clientRef, t, userId]
  );

  return {
    transactions,
    selectedMonth,
    onMonthChange,
    monthOptions,
    monthTx,
    income,
    expense,
    transfer,
    balance,
    showAddModal,
    openAddModal,
    editingTxId,
    openEditModal,
    closeAddModal,
    txType,
    setTxType,
    txForm,
    onTxAmountChange,
    onTxNoteChange,
    onTxDateChange,
    onTxCategoryChange,
    saveTransaction,
    saveError,
    amountMissing,
    isSaving,
    bulkInsertTransactions,
    deleteTx,
    deleteEditingTx,
    markReviewed,
    deleteError,
    deletedNote: deletedTx?.tx.note ?? null,
    undoDelete,
    loadStatus,
    retryLoad,
    load,
    clear,
  };
};

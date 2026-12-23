'use client';

import type { RefObject } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type { BoardSupabaseClient } from '@/hooks/useAuthSession';
import type { Lang } from '@/utils/BoardConfig';
import type {
  MoneyMapCategory,
  MoneyMapFields,
  MoneyMapItem,
} from '@/utils/moneyMap';
import {
  buildLetter,
  fmtApproxBaht,
  hasBeneficiary,
  itemGaps,
  letterToText,
  looksSensitive,
  mapScore,
  MONEY_MAP_CATEGORIES,
  netValue,
} from '@/utils/moneyMap';
import { MONEY_MAP_I18N } from '@/utils/moneyMapI18n';

const COLUMNS =
  'id, category, name, detail, value, beneficiary, docs_location, todo, family_told, created_at, updated_at';

// How long a deleted item can be brought back.
export const MONEY_MAP_UNDO_MS = 8000;

export type MoneyMapForm = Omit<MoneyMapFields, 'value'> & { value: string };

const emptyForm = (category: MoneyMapCategory): MoneyMapForm => ({
  category,
  name: '',
  detail: '',
  value: '',
  beneficiary: '',
  docs_location: '',
  todo: '',
  family_told: false,
});

// Fields the form hides for a category are stored empty, so switching
// category can't leave a value behind that the user no longer sees.
const toFields = (form: MoneyMapForm): MoneyMapFields => {
  const isContact = form.category === 'contact';
  return {
    category: form.category,
    name: form.name.trim(),
    detail: form.detail.trim(),
    value: isContact ? 0 : Number(form.value) || 0,
    beneficiary: hasBeneficiary(form.category) ? form.beneficiary.trim() : '',
    docs_location: isContact ? '' : form.docs_location.trim(),
    todo: form.todo.trim(),
    family_told: isContact ? false : form.family_told,
  };
};

export const useMoneyMap = (
  clientRef: RefObject<BoardSupabaseClient | null>,
  userId: string | undefined,
  lang: Lang,
  locale: string
) => {
  const mt = MONEY_MAP_I18N[lang];
  const [items, setItems] = useState<MoneyMapItem[]>([]);
  const [loadStatus, setLoadStatus] = useState<'loading' | 'ready' | 'error'>(
    'loading'
  );
  const loadSeqRef = useRef(0);
  const [view, setView] = useState<'list' | 'letter'>('list');
  const [filter, setFilter] = useState<MoneyMapCategory | 'all'>('all');
  const [query, setQuery] = useState('');

  const [form, setForm] = useState<MoneyMapForm | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<
    'nameMissing' | 'sensitive' | 'saveError' | null
  >(null);
  const [isSaving, setIsSaving] = useState(false);
  // One write at a time: state only disables buttons on the next render, so
  // the ref also stops a second tap that lands before then.
  const busyRef = useRef(false);

  const [listError, setListError] = useState<
    'saveError' | 'deleteError' | 'undoError' | null
  >(null);
  const [deletedItem, setDeletedItem] = useState<MoneyMapItem | null>(null);

  const load = useCallback((client: BoardSupabaseClient) => {
    loadSeqRef.current += 1;
    const seq = loadSeqRef.current;
    setLoadStatus('loading');
    client
      .from('money_map_items')
      .select(COLUMNS)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        // A newer load (or a sign-out) has replaced this one.
        if (seq !== loadSeqRef.current) return;
        if (!error && data) setItems(data as MoneyMapItem[]);
        setLoadStatus(error ? 'error' : 'ready');
      });
  }, []);

  const retryLoad = useCallback(() => {
    if (clientRef.current) load(clientRef.current);
  }, [clientRef, load]);

  const closeForm = useCallback(() => {
    setForm(null);
    setEditingId(null);
    setFormError(null);
  }, []);

  const clear = useCallback(() => {
    loadSeqRef.current += 1;
    setItems([]);
    setLoadStatus('loading');
    setView('list');
    setFilter('all');
    setQuery('');
    setListError(null);
    setDeletedItem(null);
    closeForm();
  }, [closeForm]);

  useEffect(() => {
    if (!deletedItem) return undefined;
    const timer = setTimeout(() => setDeletedItem(null), MONEY_MAP_UNDO_MS);
    return () => clearTimeout(timer);
  }, [deletedItem]);

  const openAdd = useCallback(() => {
    setEditingId(null);
    setFormError(null);
    setForm(emptyForm(filter === 'all' ? 'bank' : filter));
  }, [filter]);

  const openEdit = useCallback((item: MoneyMapItem) => {
    setEditingId(item.id);
    setFormError(null);
    setForm({
      category: item.category,
      name: item.name,
      detail: item.detail,
      value: Number(item.value) ? String(item.value) : '',
      beneficiary: item.beneficiary,
      docs_location: item.docs_location,
      todo: item.todo,
      family_told: item.family_told,
    });
  }, []);

  const onFormChange = useCallback((patch: Partial<MoneyMapForm>) => {
    setForm((prev) => (prev ? { ...prev, ...patch } : prev));
    setFormError(null);
  }, []);

  const updateItem = useCallback(
    async (
      client: BoardSupabaseClient,
      id: string,
      fields: Partial<MoneyMapFields>
    ) => {
      const { data, error } = await client
        .from('money_map_items')
        .update({ ...fields, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select(COLUMNS);
      const saved = data?.[0] as MoneyMapItem | undefined;
      // No row back means it was deleted on another device.
      if (error || !saved) return false;
      setItems((prev) => prev.map((item) => (item.id === id ? saved : item)));
      return true;
    },
    []
  );

  const saveItem = useCallback(async () => {
    const client = clientRef.current;
    if (!client || !userId || !form || busyRef.current) return;
    const fields = toFields(form);
    if (!fields.name) {
      setFormError('nameMissing');
      return;
    }
    if (looksSensitive(fields)) {
      setFormError('sensitive');
      return;
    }

    busyRef.current = true;
    setIsSaving(true);
    setFormError(null);
    try {
      if (editingId) {
        if (!(await updateItem(client, editingId, fields))) {
          setFormError('saveError');
          return;
        }
      } else {
        const { data, error } = await client
          .from('money_map_items')
          .insert({ ...fields, user_id: userId })
          .select(COLUMNS);
        const saved = data?.[0] as MoneyMapItem | undefined;
        if (error || !saved) {
          setFormError('saveError');
          return;
        }
        setItems((prev) => [saved, ...prev]);
      }
      closeForm();
    } catch {
      setFormError('saveError');
    } finally {
      busyRef.current = false;
      setIsSaving(false);
    }
  }, [clientRef, closeForm, editingId, form, updateItem, userId]);

  // The list's one-tap actions share the write lock and error line.
  const runListAction = useCallback(
    async (
      errorKey: 'saveError' | 'deleteError' | 'undoError',
      action: (client: BoardSupabaseClient) => Promise<boolean>
    ) => {
      const client = clientRef.current;
      if (!client || busyRef.current) return;
      busyRef.current = true;
      setListError(null);
      try {
        if (!(await action(client))) setListError(errorKey);
      } catch {
        setListError(errorKey);
      } finally {
        busyRef.current = false;
      }
    },
    [clientRef]
  );

  const markTold = useCallback(
    (id: string) =>
      runListAction('saveError', (client) =>
        updateItem(client, id, { family_told: true })
      ),
    [runListAction, updateItem]
  );

  const deleteItem = useCallback(
    (item: MoneyMapItem) =>
      runListAction('deleteError', async (client) => {
        const { error } = await client
          .from('money_map_items')
          .delete()
          .eq('id', item.id);
        if (error) return false;
        setItems((prev) => prev.filter((row) => row.id !== item.id));
        setDeletedItem(item);
        return true;
      }),
    [runListAction]
  );

  // The row is already gone from the database, so undo inserts it again with
  // its original id and timestamps.
  const undoDelete = useCallback(
    () =>
      runListAction('undoError', async (client) => {
        if (!deletedItem || !userId) return true;
        const { error } = await client
          .from('money_map_items')
          .insert({ ...deletedItem, user_id: userId })
          .select(COLUMNS);
        if (error) return false;
        setItems((prev) =>
          [...prev, deletedItem].sort((a, b) =>
            b.created_at.localeCompare(a.created_at)
          )
        );
        setDeletedItem(null);
        return true;
      }),
    [deletedItem, runListAction, userId]
  );

  const summary = useMemo(() => {
    const { percent, gaps } = mapScore(items);
    return {
      percent,
      gaps,
      count: items.length,
      netLabel: fmtApproxBaht(netValue(items)),
    };
  }, [items]);

  const filterOptions = useMemo(
    () => [
      { id: 'all' as const, label: mt.all, count: items.length },
      ...MONEY_MAP_CATEGORIES.map((id) => ({
        id,
        label: mt.categories[id],
        count: items.filter((item) => item.category === id).length,
      })).filter((option) => option.count > 0 || option.id === filter),
    ],
    [filter, items, mt]
  );

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items
      .filter((item) => filter === 'all' || item.category === filter)
      .filter((item) =>
        [
          item.name,
          item.detail,
          item.beneficiary,
          item.docs_location,
          item.todo,
          mt.categories[item.category],
        ]
          .join(' ')
          .toLowerCase()
          .includes(q)
      )
      .map((item) => ({
        id: item.id,
        name: item.name,
        detail: item.detail,
        beneficiary: item.beneficiary,
        docs: item.docs_location,
        todo: item.todo,
        categoryLabel: mt.categories[item.category],
        isDebt: item.category === 'debt',
        isContact: item.category === 'contact',
        valueLabel: Number(item.value)
          ? fmtApproxBaht(
              item.category === 'debt'
                ? -Number(item.value)
                : Number(item.value)
            )
          : null,
        gapLabels: itemGaps(item).map((gap) => mt.gaps[gap]),
        needsTelling: itemGaps(item).includes('told'),
        onEdit: () => openEdit(item),
        onMarkTold: () => markTold(item.id),
        onDelete: () => deleteItem(item),
      }));
  }, [deleteItem, filter, items, markTold, mt, openEdit, query]);

  const letter = useMemo(
    () => buildLetter(items, mt, locale),
    [items, locale, mt]
  );
  const letterText = useMemo(
    () => (letter ? letterToText(letter) : ''),
    [letter]
  );

  return {
    mt,
    loadStatus,
    retryLoad,
    view,
    setView,
    summary,
    filter,
    setFilter,
    filterOptions,
    query,
    setQuery,
    rows,
    listError: listError && mt[listError],
    deletedName: deletedItem?.name ?? null,
    undoDelete,
    form,
    isEditing: editingId !== null,
    onFormChange,
    openAdd,
    closeForm,
    saveItem,
    isSaving,
    nameMissing: formError === 'nameMissing',
    formError: formError && formError !== 'nameMissing' ? mt[formError] : null,
    letter,
    letterText,
    load,
    clear,
  };
};

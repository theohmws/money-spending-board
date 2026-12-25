'use client';

import type { RefObject } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type { BoardSupabaseClient } from '@/hooks/useAuthSession';
import { hashApiToken } from '@/utils/apiTokens';
import type { Lang } from '@/utils/BoardConfig';
import type { MoneyMapItem } from '@/utils/moneyMap';
import { buildLetter, letterToText } from '@/utils/moneyMap';
import { MONEY_MAP_I18N } from '@/utils/moneyMapI18n';
import {
  forgetInviteCode,
  generateInviteCode,
  inviteUrl,
  takeInviteCode,
} from '@/utils/moneyMapInvite';

const COLUMNS =
  'id, owner_id, owner_name, label, viewer_id, viewer_email, expires_at, created_at';

type Share = {
  id: string;
  owner_id: string;
  owner_name: string;
  label: string;
  viewer_id: string | null;
  viewer_email: string | null;
  expires_at: string;
  created_at: string;
};

type OpenMap = {
  ownerId: string;
  status: 'loading' | 'ready' | 'error';
  items: MoneyMapItem[];
};

// Family viewing of a money map: the owner's invites and viewers, and the
// maps other people share with this user. See
// openspec/changes/2026-12-25-family-view-money-map.
export const useMoneyMapSharing = (
  clientRef: RefObject<BoardSupabaseClient | null>,
  userId: string | undefined,
  lang: Lang,
  locale: string
) => {
  const mt = MONEY_MAP_I18N[lang];
  const [shares, setShares] = useState<Share[]>([]);
  const [loadFailed, setLoadFailed] = useState(false);
  const loadSeqRef = useRef(0);

  const [label, setLabel] = useState('');
  const [newLink, setNewLink] = useState<{ label: string; url: string } | null>(
    null
  );
  const [failed, setFailed] = useState(false);

  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const [inviteFailure, setInviteFailure] = useState<
    'inviteInvalid' | 'inviteError' | null
  >(null);
  const [opened, setOpened] = useState<OpenMap | null>(null);
  const openSeqRef = useRef(0);

  // One write at a time; the ref also stops a second tap that lands before
  // the buttons are disabled.
  const [isBusy, setIsBusy] = useState(false);
  const busyRef = useRef(false);

  useEffect(() => setInviteCode(takeInviteCode()), []);

  const load = useCallback((client: BoardSupabaseClient) => {
    loadSeqRef.current += 1;
    const seq = loadSeqRef.current;
    client
      .from('money_map_viewers')
      .select(COLUMNS)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        // A newer load, a write or a sign-out has replaced this one.
        if (seq !== loadSeqRef.current) return;
        if (!error && data) setShares(data as Share[]);
        setLoadFailed(!!error);
      });
  }, []);

  const refresh = useCallback(() => {
    if (clientRef.current) load(clientRef.current);
  }, [clientRef, load]);

  const closeMap = useCallback(() => {
    openSeqRef.current += 1;
    setOpened(null);
  }, []);

  const clear = useCallback(() => {
    loadSeqRef.current += 1;
    setShares([]);
    setLoadFailed(false);
    setLabel('');
    setNewLink(null);
    setFailed(false);
    setInviteFailure(null);
    setInviteCode(null);
    forgetInviteCode();
    closeMap();
  }, [closeMap]);

  const runWrite = useCallback(
    async (
      action: (client: BoardSupabaseClient) => Promise<void>,
      onError: () => void
    ) => {
      const client = clientRef.current;
      if (!client || busyRef.current) return;
      busyRef.current = true;
      setIsBusy(true);
      try {
        await action(client);
      } catch {
        onError();
      } finally {
        busyRef.current = false;
        setIsBusy(false);
      }
    },
    [clientRef]
  );

  const createInvite = useCallback(
    async (ownerName: string) => {
      const name = label.trim();
      if (!userId || !name) return;
      setFailed(false);
      await runWrite(
        async (client) => {
          const code = generateInviteCode();
          const { data, error } = await client
            .from('money_map_viewers')
            .insert({
              owner_id: userId,
              owner_name: ownerName.slice(0, 200),
              label: name,
              code_hash: await hashApiToken(code),
            })
            .select(COLUMNS);
          const saved = data?.[0] as Share | undefined;
          if (error || !saved) throw error ?? new Error('Nothing saved');
          loadSeqRef.current += 1;
          setShares((prev) => [saved, ...prev]);
          setNewLink({
            label: name,
            url: inviteUrl(window.location.origin, code),
          });
          setLabel('');
        },
        () => setFailed(true)
      );
    },
    [label, runWrite, userId]
  );

  // Both ends of a share are the same delete: the owner removing a viewer
  // (or an unused link), and a viewer who no longer wants to see the map.
  const endShare = useCallback(
    async (id: string) => {
      setFailed(false);
      await runWrite(
        async (client) => {
          const { error } = await client
            .from('money_map_viewers')
            .delete()
            .eq('id', id);
          if (error) throw error;
          loadSeqRef.current += 1;
          setShares((prev) => prev.filter((share) => share.id !== id));
          setNewLink(null);
          closeMap();
        },
        () => setFailed(true)
      );
    },
    [closeMap, runWrite]
  );

  const openSharedMap = useCallback(
    async (ownerId: string) => {
      const client = clientRef.current;
      if (!client) return;
      openSeqRef.current += 1;
      const seq = openSeqRef.current;
      setOpened({ ownerId, status: 'loading', items: [] });
      const { data, error } = await client.rpc('shared_money_map', {
        owner: ownerId,
      });
      // Closed, or another map was opened meanwhile.
      if (seq !== openSeqRef.current) return;
      setOpened({
        ownerId,
        status: error ? 'error' : 'ready',
        items: (data as MoneyMapItem[] | null) ?? [],
      });
      window.scrollTo(0, 0);
    },
    [clientRef]
  );

  const dismissInvite = useCallback(() => {
    forgetInviteCode();
    setInviteCode(null);
    setInviteFailure(null);
  }, []);

  const acceptInvite = useCallback(async () => {
    if (!inviteCode) return;
    setInviteFailure(null);
    await runWrite(
      async (client) => {
        const { data: ownerId, error } = await client.rpc(
          'accept_money_map_invite',
          { code: inviteCode }
        );
        if (error) throw error;
        dismissInvite();
        if (!ownerId) {
          setInviteFailure('inviteInvalid');
          return;
        }
        load(client);
        await openSharedMap(ownerId as string);
      },
      () => setInviteFailure('inviteError')
    );
  }, [dismissInvite, inviteCode, load, openSharedMap, runWrite]);

  const viewers = useMemo(
    () =>
      shares
        .filter((share) => share.owner_id === userId)
        .map((share) => {
          let status = mt.shareExpired;
          if (share.viewer_id) {
            status = mt.shareViewing(share.viewer_email ?? '');
          } else if (Date.parse(share.expires_at) > Date.now()) {
            status = mt.sharePending(
              new Date(share.expires_at).toLocaleDateString(locale, {
                day: 'numeric',
                month: 'short',
              })
            );
          }
          return {
            id: share.id,
            label: share.label,
            status,
            onRemove: () => endShare(share.id),
          };
        }),
    [endShare, locale, mt, shares, userId]
  );

  const sharedWithMe = useMemo(
    () =>
      shares
        .filter((share) => share.viewer_id === userId)
        .map((share) => ({
          id: share.id,
          ownerId: share.owner_id,
          title: mt.sharedName(share.owner_name),
          onOpen: () => openSharedMap(share.owner_id),
          onLeave: () => endShare(share.id),
        })),
    [endShare, mt, openSharedMap, shares, userId]
  );

  const openMap = useMemo(() => {
    if (!opened) return null;
    const letter = buildLetter(opened.items, mt, locale);
    const share = sharedWithMe.find((s) => s.ownerId === opened.ownerId);
    return {
      status: opened.status,
      title: share?.title ?? mt.sharedTitle,
      letter,
      letterText: letter ? letterToText(letter) : '',
      retry: () => openSharedMap(opened.ownerId),
      onLeave: share?.onLeave,
    };
  }, [locale, mt, openSharedMap, opened, sharedWithMe]);

  return {
    viewers,
    loadFailed,
    refresh,
    label,
    setLabel,
    createInvite,
    newLink,
    dismissNewLink: useCallback(() => setNewLink(null), []),
    isBusy,
    error: failed ? mt.shareError : null,
    hasInvite: inviteCode !== null,
    inviteError: inviteFailure && mt[inviteFailure],
    acceptInvite,
    dismissInvite,
    sharedWithMe,
    openMap,
    closeMap,
    load,
    clear,
  };
};

'use client';

import type { OAuthGrant } from '@supabase/supabase-js';
import type { RefObject } from 'react';
import { useCallback, useState } from 'react';

import type { BoardSupabaseClient } from '@/hooks/useAuthSession';
import type { Lang } from '@/utils/BoardConfig';
import { CONNECT_CLAUDE_I18N } from '@/utils/connectClaudeI18n';
import { mcpEndpointUrl } from '@/utils/oauthConsent';

// The "Connect Claude" dialog: the MCP server's address, and which apps can
// act for this user (Supabase Auth keeps that list, not a board table).
export const useConnectedApps = (
  clientRef: RefObject<BoardSupabaseClient | null>,
  lang: Lang
) => {
  const ct = CONNECT_CLAUDE_I18N[lang];
  const [show, setShow] = useState(false);
  const [grants, setGrants] = useState<OAuthGrant[]>([]);
  const [disconnectFailed, setDisconnectFailed] = useState(false);

  // Read each time the dialog opens: connecting happens in another window.
  const open = useCallback(() => {
    setShow(true);
    setDisconnectFailed(false);
    clientRef.current?.auth.oauth.listGrants().then(({ data }) => {
      if (data) setGrants(data);
    });
  }, [clientRef]);
  const close = useCallback(() => setShow(false), []);

  const disconnect = useCallback(
    async (clientId: string) => {
      const client = clientRef.current;
      if (!client) return;
      setDisconnectFailed(false);
      const { error } = await client.auth.oauth.revokeGrant({ clientId });
      if (error) setDisconnectFailed(true);
      else {
        setGrants((prev) => prev.filter((g) => g.client.id !== clientId));
      }
    },
    [clientRef]
  );

  const clear = useCallback(() => {
    setShow(false);
    setGrants([]);
  }, []);

  return {
    ct,
    show,
    open,
    close,
    clear,
    grants,
    disconnect,
    disconnectFailed,
    endpoint: mcpEndpointUrl(process.env.NEXT_PUBLIC_SUPABASE_URL),
  };
};

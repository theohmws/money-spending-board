'use client';

import { ExternalLink } from 'lucide-react';
import { useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { useConnectedApps } from '@/hooks/useConnectedApps';
import { cn } from '@/utils/cn';

import { ConnectedAppAccess } from './ConnectedAppAccess';

type Props = ReturnType<typeof useConnectedApps> & {
  locale: string;
  closeLabel: string;
  isOnline: boolean;
};

export const ConnectClaudeModal = ({
  ct,
  show,
  close,
  grants,
  disconnect,
  disconnectFailed,
  endpoint,
  locale,
  closeLabel,
  isOnline,
}: Props) => {
  const [copied, setCopied] = useState(false);

  return (
    <Dialog
      open={show}
      onOpenChange={(isOpen) => {
        if (isOpen) return;
        setCopied(false);
        close();
      }}
    >
      <DialogContent closeLabel={closeLabel}>
        <DialogHeader>
          <DialogTitle>{ct.title}</DialogTitle>
          <DialogDescription>{ct.intro}</DialogDescription>
        </DialogHeader>

        {grants.length > 0 && (
          <section className="flex flex-col gap-1.5">
            <h3 className="text-sm font-medium">{ct.connectedTitle}</h3>
            {grants.map(({ client, granted_at: grantedAt }) => (
              <div
                key={client.id}
                className="flex items-center justify-between gap-3 rounded-lg bg-muted py-1.5 pl-3 pr-1.5"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">
                    {client.name}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {ct.connectedSince(
                      new Date(grantedAt).toLocaleDateString(locale, {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })
                    )}
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!isOnline}
                  onClick={() => disconnect(client.id)}
                  aria-label={ct.disconnectAria(client.name)}
                >
                  {ct.disconnect}
                </Button>
              </div>
            ))}
          </section>
        )}
        {disconnectFailed && (
          <Alert variant="destructive">{ct.disconnectError}</Alert>
        )}

        <div className="flex flex-col gap-1.5">
          <div className="text-sm font-medium leading-none">
            {ct.addressLabel}
          </div>
          <div className="flex items-start gap-2">
            <code className="min-w-0 flex-1 break-all rounded-lg bg-muted px-3 py-2 font-mono text-xs">
              {endpoint}
            </code>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                navigator.clipboard?.writeText(endpoint).then(
                  () => setCopied(true),
                  () => setCopied(false)
                );
              }}
            >
              {copied ? ct.copied : ct.copy}
            </Button>
          </div>
        </div>

        <section className="flex flex-col gap-2">
          <h3 className="text-sm font-medium">{ct.stepsTitle}</h3>
          <ol className="list-decimal pl-4 text-sm leading-relaxed text-muted-foreground">
            {ct.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <a
            href="https://claude.ai/customize/connectors"
            target="_blank"
            rel="noreferrer"
            className={cn(buttonVariants({ size: 'lg' }))}
          >
            {ct.openClaude}
            <ExternalLink aria-hidden="true" />
          </a>
        </section>

        <section className="flex flex-col gap-1">
          <h3 className="text-sm font-medium">{ct.examplesTitle}</h3>
          <ul className="text-sm leading-relaxed text-muted-foreground">
            {ct.examples.map((example) => (
              <li key={example}>{example}</li>
            ))}
          </ul>
        </section>

        <ConnectedAppAccess ct={ct} />
      </DialogContent>
    </Dialog>
  );
};

import { Copy, Send } from 'lucide-react';
import { useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { useMoneyMapSharing } from '@/hooks/useMoneyMapSharing';
import type { MoneyMapDict } from '@/utils/moneyMapI18n';

import { ConfirmButton } from './ConfirmButton';

type Props = {
  mt: MoneyMapDict;
  sharing: ReturnType<typeof useMoneyMapSharing>;
  ownerName: string;
  isOnline: boolean;
};

const NewLink = ({
  mt,
  link,
  onDone,
}: {
  mt: MoneyMapDict;
  link: { label: string; url: string };
  onDone: () => void;
}) => {
  const [copied, setCopied] = useState(false);
  const canShare = typeof navigator !== 'undefined' && !!navigator.share;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link.url);
      setCopied(true);
    } catch {
      // The link is in a selectable field, so it can still be copied by hand.
    }
  };
  const send = async () => {
    try {
      await navigator.share({ text: mt.shareMessage, url: link.url });
    } catch {
      // The person closed the share sheet.
    }
  };

  return (
    <div className="flex flex-col gap-2 rounded-lg bg-muted p-3">
      <div className="font-medium" role="status">
        {mt.shareLinkReady(link.label)}
      </div>
      <Input
        readOnly
        value={link.url}
        aria-label={mt.shareLinkReady(link.label)}
        onFocus={(e) => e.target.select()}
        className="bg-background"
      />
      <p className="text-xs leading-relaxed text-muted-foreground">
        {mt.shareLinkNote}
      </p>
      <div className="flex flex-wrap gap-2">
        {canShare && (
          <Button size="lg" onClick={send}>
            <Send />
            {mt.shareSend}
          </Button>
        )}
        <Button
          size="lg"
          variant={canShare ? 'outline' : 'default'}
          onClick={copy}
        >
          <Copy />
          {copied ? mt.copied : mt.shareCopy}
        </Button>
        <Button size="lg" variant="ghost" onClick={onDone}>
          {mt.shareDone}
        </Button>
      </div>
    </div>
  );
};

export const MoneyMapShareCard = ({
  mt,
  sharing,
  ownerName,
  isOnline,
}: Props) => (
  <Card>
    <CardContent className="flex flex-col gap-4 [overflow-wrap:anywhere]">
      <div>
        <h3 className="text-base font-semibold">{mt.shareTitle}</h3>
        <p className="mt-1 leading-relaxed text-muted-foreground">
          {mt.shareIntro}
        </p>
      </div>

      {sharing.newLink ? (
        <NewLink
          mt={mt}
          link={sharing.newLink}
          onDone={sharing.dismissNewLink}
        />
      ) : (
        <form
          className="flex flex-col gap-1.5"
          onSubmit={(e) => {
            e.preventDefault();
            sharing.createInvite(ownerName);
          }}
        >
          <Label htmlFor="map-invite-label">{mt.shareLabel}</Label>
          <div className="flex gap-2">
            <Input
              id="map-invite-label"
              value={sharing.label}
              maxLength={60}
              onChange={(e) => sharing.setLabel(e.target.value)}
              placeholder={mt.sharePlaceholder}
              className="h-10"
            />
            <Button
              size="lg"
              type="submit"
              className="h-10"
              disabled={!isOnline || sharing.isBusy || !sharing.label.trim()}
            >
              {sharing.isBusy ? mt.shareCreating : mt.shareCreate}
            </Button>
          </div>
        </form>
      )}

      {sharing.error && <Alert variant="destructive">{sharing.error}</Alert>}
      {sharing.loadFailed && (
        <Alert variant="destructive">
          <div>{mt.shareLoadError}</div>
          <Button
            variant="outline"
            className="mt-1.5 justify-self-start text-foreground"
            onClick={sharing.refresh}
          >
            {mt.retry}
          </Button>
        </Alert>
      )}

      {sharing.viewers.length > 0 && (
        <ul className="flex flex-col divide-y">
          {sharing.viewers.map((viewer) => (
            <li
              key={viewer.id}
              className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2"
            >
              <div className="min-w-0">
                <div className="font-medium">{viewer.label}</div>
                <div className="text-xs text-muted-foreground">
                  {viewer.status}
                </div>
              </div>
              <ConfirmButton
                label={mt.shareRevoke}
                confirmLabel={mt.shareRevokeConfirm}
                cancelLabel={mt.cancel}
                ariaLabel={`${mt.shareRevoke} ${viewer.label}`}
                disabled={!isOnline || sharing.isBusy}
                onConfirm={viewer.onRemove}
              />
            </li>
          ))}
        </ul>
      )}
      {sharing.viewers.length === 0 && !sharing.loadFailed && (
        <p className="text-muted-foreground">{mt.shareNobody}</p>
      )}
    </CardContent>
  </Card>
);

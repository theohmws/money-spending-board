import { ChevronLeft } from 'lucide-react';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { useMoneyMapSharing } from '@/hooks/useMoneyMapSharing';
import type { MoneyMapDict } from '@/utils/moneyMapI18n';

import { ConfirmButton } from './ConfirmButton';
import { MoneyMapLetter } from './MoneyMapLetter';

type Props = {
  mt: MoneyMapDict;
  sharing: ReturnType<typeof useMoneyMapSharing>;
  isOnline: boolean;
};

// Sits above the user's own map: a waiting invite, and maps shared with them.
export const MoneyMapSharedWithMe = ({ mt, sharing, isOnline }: Props) => (
  <>
    {sharing.inviteError && (
      <Alert variant="destructive">{sharing.inviteError}</Alert>
    )}
    {sharing.hasInvite && (
      <Card>
        <CardContent className="flex flex-col gap-3">
          <div>
            <h3 className="text-base font-semibold">{mt.inviteTitle}</h3>
            <p className="mt-1 leading-relaxed text-muted-foreground">
              {mt.inviteIntro}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              size="lg"
              onClick={sharing.acceptInvite}
              disabled={!isOnline || sharing.isBusy}
            >
              {sharing.isBusy ? mt.inviteAccepting : mt.inviteAccept}
            </Button>
            <Button size="lg" variant="ghost" onClick={sharing.dismissInvite}>
              {mt.inviteDecline}
            </Button>
          </div>
        </CardContent>
      </Card>
    )}
    {sharing.sharedWithMe.length > 0 && (
      <Card>
        <CardContent className="flex flex-col gap-1">
          <h3 className="text-base font-semibold">{mt.sharedTitle}</h3>
          <ul className="flex flex-col divide-y">
            {sharing.sharedWithMe.map((map) => (
              <li
                key={map.id}
                className="flex items-center justify-between gap-3 py-2"
              >
                <span className="min-w-0 [overflow-wrap:anywhere]">
                  {map.title}
                </span>
                <Button
                  variant="outline"
                  size="lg"
                  onClick={map.onOpen}
                  disabled={!isOnline}
                  aria-label={`${mt.sharedOpen} ${map.title}`}
                >
                  {mt.sharedOpen}
                </Button>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    )}
  </>
);

export const MoneyMapSharedView = ({ mt, sharing, isOnline }: Props) => {
  const { openMap } = sharing;
  if (!openMap) return null;

  return (
    <section className="flex flex-col gap-4">
      <div>
        <Button
          variant="ghost"
          className="-ml-2.5 mb-1 h-11 text-muted-foreground"
          onClick={sharing.closeMap}
        >
          <ChevronLeft />
          {mt.sharedBack}
        </Button>
        <h2 className="text-base font-semibold [overflow-wrap:anywhere]">
          {openMap.title}
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          {mt.sharedNote}
        </p>
      </div>

      {openMap.status === 'loading' && (
        <div
          role="status"
          className="py-8 text-center text-sm text-muted-foreground"
        >
          {mt.loading}
        </div>
      )}
      {openMap.status === 'error' && (
        <Alert variant="destructive">
          <div>{mt.loadError}</div>
          <Button
            variant="outline"
            className="mt-1.5 justify-self-start text-foreground"
            onClick={openMap.retry}
          >
            {mt.retry}
          </Button>
        </Alert>
      )}
      {openMap.status === 'ready' && !openMap.letter && (
        <p className="py-8 text-center text-sm text-muted-foreground">
          {mt.sharedEmpty}
        </p>
      )}
      {openMap.letter && (
        <MoneyMapLetter
          mt={mt}
          letter={openMap.letter}
          letterText={openMap.letterText}
          privacyNote={mt.sharedPrivacy}
        />
      )}

      {sharing.error && <Alert variant="destructive">{sharing.error}</Alert>}
      {openMap.onLeave && (
        <div className="self-start">
          <ConfirmButton
            label={mt.sharedLeave}
            confirmLabel={mt.sharedLeaveConfirm}
            cancelLabel={mt.cancel}
            disabled={!isOnline || sharing.isBusy}
            onConfirm={openMap.onLeave}
          />
        </div>
      )}
    </section>
  );
};

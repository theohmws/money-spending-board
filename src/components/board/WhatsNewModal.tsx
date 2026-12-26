import { useRef } from 'react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { useWhatsNew } from '@/hooks/useWhatsNew';

type Props = ReturnType<typeof useWhatsNew> & {
  locale: string;
  closeLabel: string;
};

export const WhatsNewModal = ({
  wt,
  lang,
  show,
  releases,
  hasEarlier,
  openAll,
  close,
  locale,
  closeLabel,
}: Props) => {
  // It opens by itself: start at the title, not on a button.
  const titleRef = useRef<HTMLHeadingElement>(null);

  return (
    <Dialog open={show} onOpenChange={(isOpen) => !isOpen && close()}>
      <DialogContent closeLabel={closeLabel} initialFocus={titleRef}>
        <DialogHeader>
          <DialogTitle ref={titleRef} tabIndex={-1} className="outline-none">
            {wt.title}
          </DialogTitle>
        </DialogHeader>

        {releases.map(({ version, date, notes }) => (
          <section key={version} className="flex flex-col gap-1.5">
            <h3 className="text-xs tabular-nums text-muted-foreground">
              v{version} ·{' '}
              {new Date(`${date}T00:00:00`).toLocaleDateString(locale, {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            </h3>
            <ul className="flex list-disc flex-col gap-1 pl-4 leading-relaxed">
              {notes.map((note) => (
                <li key={note.en}>{note[lang]}</li>
              ))}
            </ul>
          </section>
        ))}

        <DialogFooter>
          {hasEarlier && (
            <Button variant="outline" size="lg" onClick={openAll}>
              {wt.showAll}
            </Button>
          )}
          <Button size="lg" onClick={close}>
            {wt.done}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

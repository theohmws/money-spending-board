'use client';

import { Dialog as DialogPrimitive } from '@base-ui/react/dialog';
import { X } from 'lucide-react';
import type { ComponentProps, CSSProperties } from 'react';
import { useEffect, useRef } from 'react';

import { useKeyboardInset } from '@/hooks/useKeyboardInset';
import { usePageTouchLock } from '@/hooks/usePageTouchLock';
import { cn } from '@/utils/cn';

import { Button } from './button';

export const Dialog = DialogPrimitive.Root;
export const DialogClose = DialogPrimitive.Close;

// Room a sticky footer (a 48px button and its padding) takes in a sheet.
const SHEET_FOOTER_PX = 88;

// Inside the portal, so it only runs while the dialog is on screen.
const PageTouchLock = () => {
  usePageTouchLock();
  return null;
};

export const DialogContent = ({
  className,
  children,
  closeLabel = 'Close',
  showCloseButton = true,
  sheet = false,
  ...props
}: Omit<DialogPrimitive.Popup.Props, 'style'> & {
  closeLabel?: string;
  showCloseButton?: boolean;
  // On phones, slide up from the bottom edge (and stay above the keyboard).
  sheet?: boolean;
}) => {
  const { inset, height } = useKeyboardInset();
  const popupRef = useRef<HTMLDivElement>(null);

  // The dialog gets shorter when the keyboard opens, so bring the focused
  // field back into it. Scrolls the dialog only, never the page.
  useEffect(() => {
    const popup = popupRef.current;
    const field = document.activeElement;
    if (!popup || !field || !popup.contains(field)) return;
    const hidden =
      field.getBoundingClientRect().bottom +
      (sheet ? SHEET_FOOTER_PX : 0) -
      popup.getBoundingClientRect().bottom;
    if (hidden > 0) popup.scrollTop += hidden;
  }, [sheet, inset, height]);

  return (
    <DialogPrimitive.Portal>
      <PageTouchLock />
      <DialogPrimitive.Backdrop
        data-slot="dialog-overlay"
        className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm transition-opacity data-[ending-style]:opacity-0 data-[starting-style]:opacity-0"
      />
      <DialogPrimitive.Popup
        ref={popupRef}
        data-slot="dialog-content"
        className={cn(
          'fixed left-1/2 top-[calc(100%-var(--keyboard)-var(--visible-height)/2)] z-50 grid max-h-[calc(var(--visible-height)-2rem)] w-full max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 gap-4 overflow-y-auto overscroll-contain rounded-xl bg-popover p-4 text-sm text-popover-foreground outline-none ring-1 ring-foreground/10 transition-[opacity,transform] data-[ending-style]:scale-95 data-[starting-style]:scale-95 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 sm:max-w-md',
          sheet &&
            'max-sm:bottom-[var(--keyboard)] max-sm:top-auto max-sm:max-h-[calc(var(--visible-height)-1rem)] max-sm:max-w-full max-sm:translate-y-0 max-sm:rounded-b-none max-sm:shadow-[0_200px_0_0] max-sm:shadow-popover max-sm:pb-[max(1rem,env(safe-area-inset-bottom))]',
          className
        )}
        style={
          {
            '--keyboard': `${inset}px`,
            '--visible-height': height === null ? '100dvh' : `${height}px`,
          } as CSSProperties
        }
        {...props}
      >
        {children}
        {showCloseButton && (
          <DialogPrimitive.Close
            data-slot="dialog-close"
            aria-label={closeLabel}
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                className="absolute right-2 top-2"
              />
            }
          >
            <X />
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Popup>
    </DialogPrimitive.Portal>
  );
};

export const DialogHeader = ({
  className,
  ...props
}: ComponentProps<'div'>) => (
  <div
    data-slot="dialog-header"
    className={cn('flex flex-col gap-1 pr-8', className)}
    {...props}
  />
);

export const DialogFooter = ({
  className,
  ...props
}: ComponentProps<'div'>) => (
  <div
    data-slot="dialog-footer"
    className={cn(
      'flex flex-col-reverse gap-2 sm:flex-row sm:justify-end',
      className
    )}
    {...props}
  />
);

export const DialogTitle = ({
  className,
  ...props
}: DialogPrimitive.Title.Props) => (
  <DialogPrimitive.Title
    data-slot="dialog-title"
    className={cn('text-base font-medium leading-snug', className)}
    {...props}
  />
);

export const DialogDescription = ({
  className,
  ...props
}: DialogPrimitive.Description.Props) => (
  <DialogPrimitive.Description
    data-slot="dialog-description"
    className={cn('text-sm text-muted-foreground', className)}
    {...props}
  />
);

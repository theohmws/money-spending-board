import { useState } from 'react';

import { Button } from '@/components/ui/button';

type Props = {
  label: string;
  confirmLabel: string;
  cancelLabel: string;
  ariaLabel?: string;
  disabled: boolean;
  onConfirm: () => void;
};

// A destructive action with no undo: the first tap only asks.
export const ConfirmButton = ({
  label,
  confirmLabel,
  cancelLabel,
  ariaLabel,
  disabled,
  onConfirm,
}: Props) => {
  const [asking, setAsking] = useState(false);

  if (!asking) {
    return (
      <Button
        variant="ghost"
        size="lg"
        className="text-destructive"
        onClick={() => setAsking(true)}
        disabled={disabled}
        aria-label={ariaLabel}
      >
        {label}
      </Button>
    );
  }
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant="destructive"
        size="lg"
        onClick={() => {
          setAsking(false);
          onConfirm();
        }}
        disabled={disabled}
      >
        {confirmLabel}
      </Button>
      <Button variant="ghost" size="lg" onClick={() => setAsking(false)}>
        {cancelLabel}
      </Button>
    </div>
  );
};

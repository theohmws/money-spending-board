'use client';

import type { ComponentProps } from 'react';
import { useLayoutEffect, useRef } from 'react';

import { Input } from '@/components/ui/input';
import { cn } from '@/utils/cn';

// Keeps only digits and one decimal point (max 2 decimals): the raw value
// callers store and parse. Commas are display-only.
export const cleanMoney = (value: string) => {
  const digits = value.replace(/[^\d.]/g, '');
  const [int = '', ...rest] = digits.split('.');
  const intPart = int.replace(/^0+(?=\d)/, '');
  return rest.length ? `${intPart}.${rest.join('').slice(0, 2)}` : intPart;
};

export const formatMoney = (raw: string) => {
  const [int = '', dec] = cleanMoney(raw).split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return dec === undefined ? grouped : `${grouped}.${dec}`;
};

// Digits/points before the caret, so the caret stays put when commas move.
const significantBefore = (s: string, pos: number) =>
  s.slice(0, pos).replace(/[^\d.]/g, '').length;

const caretFor = (formatted: string, significant: number) => {
  let seen = 0;
  for (let i = 0; i < formatted.length; i += 1) {
    if (seen === significant) return i;
    if (/[\d.]/.test(formatted[i]!)) seen += 1;
  }
  return formatted.length;
};

type Props = Omit<ComponentProps<'input'>, 'value' | 'onChange'> & {
  value: string;
  onValueChange: (raw: string) => void;
  large?: boolean;
};

// Baht amount field: shows ฿ and thousands separators while typing, hands
// back the plain number string.
export const MoneyInput = ({
  value,
  onValueChange,
  large = false,
  className,
  ...props
}: Props) => {
  const ref = useRef<HTMLInputElement>(null);
  const caret = useRef<number | null>(null);
  const display = formatMoney(value);

  useLayoutEffect(() => {
    if (caret.current === null || !ref.current) return;
    const pos = caretFor(display, caret.current);
    ref.current.setSelectionRange(pos, pos);
    caret.current = null;
  }, [display]);

  return (
    <div className="relative w-full">
      <span
        className={cn(
          'pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground',
          large
            ? 'text-3xl font-semibold'
            : 'text-base [@media(min-width:768px)_and_(pointer:fine)]:text-sm'
        )}
      >
        ฿
      </span>
      <Input
        ref={ref}
        inputMode="decimal"
        value={display}
        onChange={(e) => {
          const { value: typed, selectionStart } = e.target;
          caret.current = significantBefore(
            typed,
            selectionStart ?? typed.length
          );
          onValueChange(cleanMoney(typed));
        }}
        className={cn(
          'tabular-nums',
          large
            ? 'h-16 pl-10 text-4xl font-semibold placeholder:text-muted-foreground/40 [@media(min-width:768px)_and_(pointer:fine)]:text-4xl'
            : 'pl-6',
          className
        )}
        {...props}
      />
    </div>
  );
};

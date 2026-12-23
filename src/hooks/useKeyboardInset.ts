'use client';

import { useEffect, useState } from 'react';

// Below this the viewport change is a collapsing toolbar, not a keyboard.
const MIN_KEYBOARD_PX = 100;

export const keyboardInset = (
  layoutHeight: number,
  viewport: Pick<VisualViewport, 'height' | 'offsetTop' | 'scale'>
) => {
  // Pinch-zoom shrinks the visual viewport too.
  if (viewport.scale > 1.01) return 0;
  const hidden = Math.round(
    layoutHeight - viewport.height - viewport.offsetTop
  );
  return hidden >= MIN_KEYBOARD_PX ? hidden : 0;
};

// inset: how much of the bottom of the page the on-screen keyboard covers.
// Phones lay the keyboard over the page, so a sheet fixed to the bottom would
// sit behind it without this.
// height: how much of the page is left to see. Not the same as the page minus
// the inset: iOS may also scroll the visible part down to the focused field,
// which brings the inset back to 0 while the keyboard is still open.
export const useKeyboardInset = () => {
  const [inset, setInset] = useState(0);
  const [height, setHeight] = useState<number | null>(null);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return undefined;
    const update = () => {
      setInset(keyboardInset(window.innerHeight, viewport));
      setHeight(viewport.scale > 1.01 ? null : Math.round(viewport.height));
    };
    update();
    viewport.addEventListener('resize', update);
    viewport.addEventListener('scroll', update);
    return () => {
      viewport.removeEventListener('resize', update);
      viewport.removeEventListener('scroll', update);
    };
  }, []);

  return { inset, height };
};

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

// How much of the bottom of the page the on-screen keyboard covers. Phones
// lay the keyboard over the page, so a sheet fixed to the bottom would sit
// behind it without this.
export const useKeyboardInset = () => {
  const [inset, setInset] = useState(0);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return undefined;
    const update = () => setInset(keyboardInset(window.innerHeight, viewport));
    update();
    viewport.addEventListener('resize', update);
    viewport.addEventListener('scroll', update);
    return () => {
      viewport.removeEventListener('resize', update);
      viewport.removeEventListener('scroll', update);
    };
  }, []);

  return inset;
};

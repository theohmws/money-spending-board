'use client';

import { useEffect } from 'react';

type Point = { x: number; y: number };

// Whether a drag from `target` has something to scroll in its own direction,
// below the page itself.
export const canScrollFrom = (target: Element, drag: Point) => {
  const sideways = Math.abs(drag.x) > Math.abs(drag.y);
  for (
    let el: Element | null = target;
    el && el !== document.body && el !== document.documentElement;
    el = el.parentElement
  ) {
    const style = getComputedStyle(el);
    const overflow = sideways ? style.overflowX : style.overflowY;
    const hasMore = sideways
      ? el.scrollWidth > el.clientWidth
      : el.scrollHeight > el.clientHeight;
    if (hasMore && /auto|scroll/.test(overflow)) return true;
  }
  return false;
};

const hasSelectedText = (target: Element) => {
  if (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement
  ) {
    return target.selectionStart !== target.selectionEnd;
  }
  return window.getSelection()?.isCollapsed === false;
};

// Keeps the page still behind an open dialog on iPhones. Base UI hides the
// page's overflow, which iOS ignores while the browser's toolbar is collapsed,
// so drags that would end up scrolling the page are cancelled here.
export const usePageTouchLock = () => {
  useEffect(() => {
    let start: Point = { x: 0, y: 0 };

    const onStart = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (touch) start = { x: touch.clientX, y: touch.clientY };
    };

    const onMove = (e: TouchEvent) => {
      const { target } = e;
      const touch = e.touches[0];
      if (!e.cancelable || !touch || !(target instanceof Element)) return;
      // Pinching, and moving around a zoomed-in page, must keep working.
      if (e.touches.length > 1 || (window.visualViewport?.scale ?? 1) > 1.01)
        return;
      // Sliders and text selection handles are dragged too.
      if (target.closest('input[type="range"]') || hasSelectedText(target))
        return;
      const drag = { x: touch.clientX - start.x, y: touch.clientY - start.y };
      if (!canScrollFrom(target, drag)) e.preventDefault();
    };

    document.addEventListener('touchstart', onStart, { passive: true });
    // Browsers ignore preventDefault here unless passive is off.
    document.addEventListener('touchmove', onMove, { passive: false });
    return () => {
      document.removeEventListener('touchstart', onStart);
      document.removeEventListener('touchmove', onMove);
    };
  }, []);
};

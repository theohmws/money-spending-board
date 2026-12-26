import { renderHook } from '@testing-library/react';

import { usePageTouchLock } from './usePageTouchLock';

const touch = (type: string, target: Element, points: [number, number][]) => {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'touches', {
    value: points.map(([clientX, clientY]) => ({ clientX, clientY })),
  });
  target.dispatchEvent(event);
  return event.defaultPrevented;
};

// Returns whether the browser was told not to scroll.
const drag = (target: Element, dx: number, dy: number) => {
  touch('touchstart', target, [[100, 100]]);
  return touch('touchmove', target, [[100 + dx, 100 + dy]]);
};

const add = (tag: string, overflow = '', size: Record<string, number> = {}) => {
  const el = document.createElement(tag);
  el.style.cssText = overflow;
  Object.entries(size).forEach(([key, value]) =>
    Object.defineProperty(el, key, { value })
  );
  document.body.append(el);
  return el;
};

describe('usePageTouchLock', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('cancels drags that would scroll the page, only while mounted', () => {
    const el = add('div');
    expect(drag(el, 0, -50)).toBe(false);
    const { unmount } = renderHook(() => usePageTouchLock());
    expect(drag(el, 0, -50)).toBe(true);
    unmount();
    expect(drag(el, 0, -50)).toBe(false);
  });

  it('lets a dialog scroll only when it has more to show', () => {
    renderHook(() => usePageTouchLock());
    const long = add('div', 'overflow-y: auto', {
      scrollHeight: 900,
      clientHeight: 600,
    });
    const short = add('div', 'overflow-y: auto', {
      scrollHeight: 400,
      clientHeight: 400,
    });
    expect(drag(long, 0, -50)).toBe(false);
    expect(drag(short, 0, -50)).toBe(true);
  });

  it('lets a wide code block scroll sideways but not move the page', () => {
    renderHook(() => usePageTouchLock());
    const code = add('pre', 'overflow-x: auto', {
      scrollWidth: 900,
      clientWidth: 300,
    });
    expect(drag(code, -50, 5)).toBe(false);
    expect(drag(code, 5, -50)).toBe(true);
  });

  it('leaves pinching, sliders and selected text alone', () => {
    renderHook(() => usePageTouchLock());
    const el = add('div');
    touch('touchstart', el, [[100, 100]]);
    expect(
      touch('touchmove', el, [
        [90, 90],
        [120, 120],
      ])
    ).toBe(false);

    const slider = add('input') as HTMLInputElement;
    slider.type = 'range';
    expect(drag(slider, 30, 0)).toBe(false);

    const field = add('input') as HTMLInputElement;
    field.value = 'lunch';
    field.setSelectionRange(0, 0);
    expect(drag(field, 30, 0)).toBe(true);
    field.setSelectionRange(0, 5);
    expect(drag(field, 30, 0)).toBe(false);
  });
});

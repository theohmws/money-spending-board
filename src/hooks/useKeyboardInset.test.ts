import { act, renderHook } from '@testing-library/react';

import { keyboardInset, useKeyboardInset } from './useKeyboardInset';

describe('keyboardInset', () => {
  const viewport = { height: 844, offsetTop: 0, scale: 1 };

  it('is zero without a keyboard or with only a toolbar change', () => {
    expect(keyboardInset(844, viewport)).toBe(0);
    expect(keyboardInset(844, { ...viewport, height: 790 })).toBe(0);
  });

  it('is the height the keyboard covers', () => {
    expect(keyboardInset(844, { ...viewport, height: 508 })).toBe(336);
    expect(
      keyboardInset(844, { ...viewport, height: 508, offsetTop: 100 })
    ).toBe(236);
  });

  it('ignores pinch zoom', () => {
    expect(keyboardInset(844, { height: 422, offsetTop: 0, scale: 2 })).toBe(0);
  });
});

describe('useKeyboardInset', () => {
  it('still knows the visible height after iOS scrolls to the field', () => {
    const viewport = Object.assign(new EventTarget(), {
      height: window.innerHeight - 390,
      offsetTop: 0,
      scale: 1,
    });
    Object.defineProperty(window, 'visualViewport', {
      value: viewport,
      configurable: true,
    });
    const { result } = renderHook(() => useKeyboardInset());
    expect(result.current).toEqual({ inset: 390, height: viewport.height });

    viewport.offsetTop = 390;
    act(() => {
      viewport.dispatchEvent(new Event('scroll'));
    });
    expect(result.current).toEqual({ inset: 0, height: viewport.height });
  });
});

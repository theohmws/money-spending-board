import { keyboardInset } from './useKeyboardInset';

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

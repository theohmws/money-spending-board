import { fireEvent, render, screen } from '@testing-library/react';

import { I18N } from '@/utils/BoardConfig';

import { DemoVideo } from './DemoVideo';

const setReducedMotion = (matches: boolean) => {
  window.matchMedia = jest.fn().mockReturnValue({ matches });
};

describe('DemoVideo', () => {
  let play: jest.SpyInstance;
  let pause: jest.SpyInstance;

  beforeEach(() => {
    play = jest
      .spyOn(HTMLMediaElement.prototype, 'play')
      .mockResolvedValue(undefined);
    pause = jest
      .spyOn(HTMLMediaElement.prototype, 'pause')
      .mockImplementation(() => {});
  });

  afterEach(() => jest.restoreAllMocks());

  it('starts by itself and can be paused', () => {
    setReducedMotion(false);
    render(<DemoVideo t={I18N.en} lang="en" />);
    expect(play).toHaveBeenCalledTimes(1);

    fireEvent.play(screen.getByLabelText(I18N.en.landingDemoAlt));
    fireEvent.click(screen.getByRole('button', { name: 'Pause video' }));
    expect(pause).toHaveBeenCalledTimes(1);
  });

  it('waits for a tap when the visitor prefers reduced motion', () => {
    setReducedMotion(true);
    render(<DemoVideo t={I18N.en} lang="en" />);
    expect(play).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Play video' }));
    expect(play).toHaveBeenCalledTimes(1);
  });

  it('shows the clip in the chosen language', () => {
    setReducedMotion(true);
    const { rerender } = render(<DemoVideo t={I18N.en} lang="en" />);
    rerender(<DemoVideo t={I18N.th} lang="th" />);
    expect(screen.getByLabelText(I18N.th.landingDemoAlt)).toHaveAttribute(
      'src',
      '/landing/demo-th.mp4'
    );
  });
});

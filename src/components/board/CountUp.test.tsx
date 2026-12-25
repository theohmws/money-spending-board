import { act, render, screen } from '@testing-library/react';

import { CountUp } from './CountUp';

describe('CountUp', () => {
  afterEach(() => jest.restoreAllMocks());

  it('counts from 0 to the value, never below 0', () => {
    let tick: FrameRequestCallback = () => {};
    jest.spyOn(performance, 'now').mockReturnValue(1000);
    jest.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      tick = cb;
      return 1;
    });
    window.matchMedia = jest.fn().mockReturnValue({ matches: false });
    render(<CountUp value={4800} suffix="+" durationMs={1000} />);

    // A frame's timestamp can be earlier than the effect that asked for it.
    act(() => tick(984));
    expect(screen.getByText('0+')).toBeInTheDocument();

    act(() => tick(2000));
    expect(screen.getByText('4,800+')).toBeInTheDocument();
  });
});

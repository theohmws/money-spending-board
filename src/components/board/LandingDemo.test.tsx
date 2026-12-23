import { act, fireEvent, render, screen, within } from '@testing-library/react';

import { I18N } from '@/utils/BoardConfig';
import { themeTokens } from '@/utils/boardHelpers';
import { DEMO_FRAMES } from '@/utils/landingDemo';

import { LandingDemo } from './LandingDemo';

const renderDemo = () =>
  render(
    <LandingDemo t={I18N.en} lang="en" themeTokens={themeTokens('light')} />
  );

const mockReducedMotion = (matches: boolean) => {
  window.matchMedia = jest.fn().mockReturnValue({ matches });
};

const amountInput = () =>
  within(screen.getByTestId('landing-demo-screen')).getByLabelText(
    I18N.en.amount
  );

const step = (name: RegExp) => screen.getByRole('button', { name });

describe('LandingDemo', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('plays through every step and starts over', () => {
    mockReducedMotion(false);
    renderDemo();
    expect(step(/write down/i)).toHaveAttribute('aria-current', 'step');

    DEMO_FRAMES.slice(0, -1).forEach((frame) => {
      act(() => {
        jest.advanceTimersByTime(frame.ms);
      });
    });
    expect(step(/bank slips/i)).toHaveAttribute('aria-current', 'step');

    act(() => {
      jest.advanceTimersByTime(DEMO_FRAMES[DEMO_FRAMES.length - 1]!.ms);
    });
    expect(step(/write down/i)).toHaveAttribute('aria-current', 'step');
  });

  it('stays on the chosen step while paused', () => {
    mockReducedMotion(false);
    renderDemo();
    fireEvent.click(step(/pause/i));
    fireEvent.click(step(/what’s left/i));
    act(() => {
      jest.advanceTimersByTime(60000);
    });
    expect(step(/what’s left/i)).toHaveAttribute('aria-current', 'step');
    expect(screen.getByText('Over by ฿209.00')).toBeInTheDocument();
  });

  it('shows a filled-in still instead of moving when less motion is asked for', () => {
    mockReducedMotion(true);
    renderDemo();
    act(() => {
      jest.advanceTimersByTime(60000);
    });
    expect(step(/^play$/i)).toBeInTheDocument();
    expect(step(/write down/i)).toHaveAttribute('aria-current', 'step');
    expect(amountInput()).toHaveValue('320');
  });

  it('keeps the picture out of reach of the keyboard and screen readers', () => {
    mockReducedMotion(true);
    renderDemo();
    const picture = screen.getByTestId('landing-demo-screen');
    expect(picture).toHaveAttribute('inert');
    expect(picture).toHaveAttribute('aria-hidden', 'true');
  });
});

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

  it('plays only while on screen, going by the newest of several changes', () => {
    mockReducedMotion(false);
    let notify: (ratios: number[]) => void = () => {};
    window.IntersectionObserver = jest.fn((callback) => {
      notify = (ratios) =>
        callback(ratios.map((intersectionRatio) => ({ intersectionRatio })));
      return { observe: jest.fn(), disconnect: jest.fn() };
    }) as unknown as typeof IntersectionObserver;

    const isAdding = () =>
      !within(screen.getByTestId('landing-demo-screen'))
        .getByTestId('landing-demo-form')
        .className.includes('translate-y-full');
    const playToForm = () =>
      act(() => {
        jest.advanceTimersByTime(DEMO_FRAMES[0]!.ms);
      });

    renderDemo();
    act(() => notify([0.9, 0.1]));
    playToForm();
    playToForm();
    expect(isAdding()).toBe(false);

    act(() => notify([0.1, 0.9]));
    playToForm();
    playToForm();
    expect(isAdding()).toBe(true);

    // jsdom has none, and the other tests rely on that.
    delete (window as Partial<Window & typeof globalThis>).IntersectionObserver;
  });

  it('keeps the picture out of reach of the keyboard and screen readers', () => {
    mockReducedMotion(true);
    renderDemo();
    const picture = screen.getByTestId('landing-demo-screen');
    expect(picture).toHaveAttribute('inert');
    expect(picture).toHaveAttribute('aria-hidden', 'true');
  });
});

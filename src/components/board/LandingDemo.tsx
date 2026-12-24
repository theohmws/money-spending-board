'use client';

import { Pause, Play } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import type { useSpendingBoard } from '@/hooks/useSpendingBoard';
import { cn } from '@/utils/cn';
import type { DemoFrame } from '@/utils/landingDemo';
import {
  buildDemoBoard,
  DEMO_FRAMES,
  firstFrameOf,
  stillFrameOf,
} from '@/utils/landingDemo';

import { AddTransactionForm } from './AddTransactionForm';
import { BoardHeader } from './BoardHeader';
import { BottomNav } from './BottomNav';
import { BudgetSplit } from './BudgetSplit';
import { TransactionList } from './TransactionList';

type Props = Pick<
  ReturnType<typeof useSpendingBoard>,
  't' | 'lang' | 'themeTokens'
>;

const noop = () => {};

// How much of the section has to be on screen for the demo to play.
const IN_VIEW_RATIO = 0.25;

const PRESS_CLASS: Record<NonNullable<DemoFrame['press']>, string> = {
  add: '[&_nav_button[aria-label]]:ring-8 [&_nav_button[aria-label]]:ring-primary/30',
  save: '[&_button[type=submit]]:ring-8 [&_button[type=submit]]:ring-primary/30',
  review:
    '[&_section_button+button]:ring-8 [&_section_button+button]:ring-primary/30',
};

// The app itself, playing through three everyday jobs with made-up data. These
// are the real board components rather than a recording, so the demo follows
// the visitor's language and theme and can't fall behind the app.
export const LandingDemo = ({ t, lang, themeTokens }: Props) => {
  const [frameIndex, setFrameIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isInView, setIsInView] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const frame = DEMO_FRAMES[frameIndex]!;
  const board = useMemo(
    () => buildDemoBoard(frame, { t, lang, themeTokens, today: new Date() }),
    [frame, t, lang, themeTokens.mode]
  );

  // Plays by itself, except for visitors who asked for less motion: they get
  // a still picture and can press play.
  useEffect(() => {
    const reduceMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) setFrameIndex(stillFrameOf(0));
    else setIsPlaying(true);
  }, []);

  // Waits while it's off screen, so nobody scrolls down to a story half told.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || typeof IntersectionObserver === 'undefined') {
      setIsInView(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        // Several changes can arrive together, oldest first. Only the newest
        // one says where the section is now.
        const latest = entries[entries.length - 1];
        setIsInView(!!latest && latest.intersectionRatio >= IN_VIEW_RATIO);
      },
      { threshold: [0, IN_VIEW_RATIO, 0.5, 0.75, 1] }
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isPlaying || !isInView) return undefined;
    const timer = setTimeout(
      () => setFrameIndex((index) => (index + 1) % DEMO_FRAMES.length),
      frame.ms
    );
    return () => clearTimeout(timer);
  }, [isPlaying, isInView, frameIndex]);

  useEffect(() => {
    if (!scrollerRef.current) return;
    scrollerRef.current.scrollTop =
      frame.view === 'list' ? listRef.current?.offsetTop ?? 0 : 0;
  }, [frame.view]);

  const showScene = (scene: number) =>
    setFrameIndex(isPlaying ? firstFrameOf(scene) : stillFrameOf(scene));

  return (
    <section ref={sectionRef} className="mt-14">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{t.landingDemoTitle}</h2>
        <Button
          variant="ghost"
          className="h-11"
          onClick={() => setIsPlaying((prev) => !prev)}
        >
          {isPlaying ? <Pause /> : <Play />}
          {isPlaying ? t.landingDemoPause : t.landingDemoPlay}
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">{t.landingDemoNote}</p>

      <div className="mt-4 grid items-start gap-5 sm:grid-cols-2">
        {/* A picture of the app: nothing in it can be focused or pressed, and
            the steps next to it say the same thing in words. */}
        <div
          inert
          aria-hidden="true"
          data-testid="landing-demo-screen"
          className="mx-auto overflow-hidden rounded-3xl border-[6px] border-foreground/80 bg-background sm:order-last"
        >
          <div className="h-[518px] w-[273px] min-[375px]:h-[622px] min-[375px]:w-[328px] sm:h-[592px] sm:w-[312px]">
            {/* Drawn at phone size, then shrunk to fit. The transform also
                keeps the fixed bottom bar inside this frame. */}
            <div
              className={cn(
                'relative h-[740px] w-[390px] origin-top-left scale-[0.7] overflow-hidden min-[375px]:scale-[0.84] sm:scale-[0.8]',
                '[&_.h-full]:transition-all [&_.h-full]:duration-700 motion-reduce:[&_.h-full]:transition-none',
                frame.press && PRESS_CLASS[frame.press]
              )}
            >
              <div
                ref={scrollerRef}
                className="relative h-full overflow-hidden scroll-smooth motion-reduce:scroll-auto"
              >
                <BoardHeader {...board.header} />
                <div className="flex flex-col gap-5 px-4 pb-80 pt-5 sm:px-6">
                  <BudgetSplit {...board.budget} />
                  <div ref={listRef}>
                    <TransactionList {...board.list} />
                  </div>
                </div>
              </div>

              <BottomNav
                t={t}
                activeTab="overview"
                goToTab={noop}
                openAddModal={noop}
                isOnline
              />

              <div
                className={cn(
                  'absolute inset-0 z-20 bg-black/30 transition-opacity duration-300 motion-reduce:transition-none',
                  !frame.form && 'opacity-0'
                )}
              />
              <div
                data-testid="landing-demo-form"
                className={cn(
                  'absolute inset-x-0 bottom-0 z-20 grid gap-4 rounded-t-xl bg-popover p-4 text-sm text-popover-foreground ring-1 ring-foreground/10 transition-transform duration-300 motion-reduce:transition-none',
                  !frame.form && 'translate-y-full'
                )}
              >
                <div className="text-base font-medium leading-snug">
                  {t.addTransaction}
                </div>
                <AddTransactionForm {...board.form} />
              </div>
            </div>
          </div>
        </div>

        <ol className="flex flex-col gap-2">
          {t.landingDemoScenes.map((scene, index) => {
            const isActive = index === frame.scene;
            return (
              <li key={scene.title}>
                <button
                  type="button"
                  onClick={() => showScene(index)}
                  aria-current={isActive ? 'step' : undefined}
                  className={cn(
                    'flex w-full gap-3 rounded-xl p-3 text-left outline-none transition-colors focus-visible:ring focus-visible:ring-ring/50',
                    isActive ? 'bg-muted' : 'hover:bg-muted/50'
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                      isActive
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground'
                    )}
                  >
                    {index + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-base font-medium leading-6">
                      {scene.title}
                    </span>
                    <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">
                      {scene.desc}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
};

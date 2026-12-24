import { I18N } from '@/utils/BoardConfig';
import { themeTokens } from '@/utils/boardHelpers';

import {
  buildDemoBoard,
  DEMO_FRAMES,
  DEMO_SCENE_COUNT,
  firstFrameOf,
  stillFrameOf,
} from './landingDemo';

const build = (index: number, today = new Date('2026-12-23T12:00:00')) =>
  buildDemoBoard(DEMO_FRAMES[index]!, {
    t: I18N.en,
    lang: 'en',
    themeTokens: themeTokens('light'),
    today,
  });

const wants = (board: ReturnType<typeof build>) =>
  board.budget.categoryCards.find((card) => card.id === 'wants');

describe('landing demo', () => {
  it('has a first and a still step for every scene, and a caption for each', () => {
    for (let scene = 0; scene < DEMO_SCENE_COUNT; scene += 1) {
      expect(DEMO_FRAMES[firstFrameOf(scene)]?.scene).toBe(scene);
      expect(DEMO_FRAMES[stillFrameOf(scene)]?.scene).toBe(scene);
    }
    expect(I18N.th.landingDemoScenes).toHaveLength(DEMO_SCENE_COUNT);
    expect(I18N.en.landingDemoScenes).toHaveLength(DEMO_SCENE_COUNT);
  });

  it('takes "wants" over budget once the typed expense is saved', () => {
    const before = build(firstFrameOf(1));
    expect(wants(before)).toMatchObject({
      isOver: false,
      statusLabel: 'Left ฿111.00',
    });
    expect(before.header.balanceLabel).toBe('฿5,226.00');

    const after = build(stillFrameOf(1));
    expect(wants(after)).toMatchObject({
      isOver: true,
      statusLabel: 'Over by ฿209.00',
    });
    expect(after.header.balanceLabel).toBe('฿4,906.00');
    expect(after.list.transactionRows[0]?.title).toBe('2 movie tickets');
  });

  it('adds a bank slip to review, then clears it', () => {
    const arrived = build(stillFrameOf(2));
    expect(arrived.list.needsReviewCount).toBe(1);
    expect(arrived.list.transactionRows[0]).toMatchObject({
      sourceLabel: 'BBL',
      needsReview: true,
    });

    const reviewed = build(DEMO_FRAMES.length - 1);
    expect(reviewed.list.needsReviewCount).toBe(0);
    expect(reviewed.list.transactionRows[0]).toMatchObject({
      sourceLabel: 'BBL',
      needsReview: false,
    });
  });

  it('keeps every row inside the month shown, even on the 1st', () => {
    const board = build(0, new Date('2026-12-02T12:00:00'));
    expect(board.header.selectedMonth).toBe('2026-12');
    const dates = board.list.transactionRows.map((row) => row.date);
    expect(new Set(dates)).toEqual(new Set(['2026-12-02', '2026-12-01']));
  });
});

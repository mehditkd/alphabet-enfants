import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  BOUNCE_SCALE,
  cardDelay,
  cardsSettledAt,
  createOnceGate,
  createTimerBag,
  duration,
  MOTION,
  pressOffset,
  shakeOffsets,
  slideDistance,
} from '../src/core/motion';

describe('motion timings (A09b)', () => {
  it('keeps every animation short: nothing makes a child wait', () => {
    for (const [name, ms] of Object.entries(MOTION)) {
      expect(ms, name).toBeGreaterThan(0);
      expect(ms, name).toBeLessThanOrEqual(600);
    }
    // Leaving an exercise is quicker than entering the next one, and both feel instant.
    expect(MOTION.stepOut).toBeLessThan(MOTION.stepIn);
    expect(MOTION.stepOut + MOTION.stepIn).toBeLessThanOrEqual(400);
    // A press is felt immediately.
    expect(MOTION.pressDown).toBeLessThanOrEqual(80);
  });

  it('collapses every duration when animations are reduced', () => {
    expect(duration(240, true)).toBe(0);
    expect(duration(240, false)).toBe(240);
    expect(duration(-5, false)).toBe(0);
  });

  it('sinks a pressed face onto its edge, never a disabled one', () => {
    expect(pressOffset(true, 5)).toBe(5);
    expect(pressOffset(false, 5)).toBe(0);
    expect(pressOffset(true, 5, true)).toBe(0);
    expect(pressOffset(true, -3)).toBe(0);
  });

  it('staggers the answer cards in order and caps the wait', () => {
    const delays = [0, 1, 2, 3, 4, 7].map((i) => cardDelay(i));
    for (let i = 1; i < 4; i++) expect(delays[i]).toBeGreaterThan(delays[i - 1]);
    expect(delays[4]).toBe(delays[3]);
    expect(delays[5]).toBe(delays[3]);
    expect(cardDelay(-2)).toBe(cardDelay(0));
    expect(cardsSettledAt(4)).toBeLessThanOrEqual(600);
    expect(cardsSettledAt(0)).toBe(0);
    expect(cardDelay(3, true)).toBe(0);
    expect(cardsSettledAt(4, true)).toBe(0);
  });

  it('slides an exercise by part of the screen only', () => {
    expect(slideDistance(390)).toBe(137);
    expect(slideDistance(1200)).toBe(180);
    expect(slideDistance(390, true)).toBe(0);
    expect(slideDistance(0)).toBe(0);
    expect(slideDistance(Number.NaN)).toBe(0);
  });

  it('shakes softly and comes back to rest', () => {
    const s = shakeOffsets();
    expect(s.length).toBeGreaterThanOrEqual(3);
    expect(s[s.length - 1]).toBe(0);
    expect(Math.max(...s.map(Math.abs))).toBeLessThanOrEqual(8);
    // Each swing is smaller than or equal to the previous one (fades out).
    for (let i = 1; i < s.length; i++) expect(Math.abs(s[i])).toBeLessThanOrEqual(Math.abs(s[i - 1]));
    expect(shakeOffsets(true)).toEqual([]);
  });

  it('bounces the right answer only a little', () => {
    expect(BOUNCE_SCALE).toBeGreaterThan(1);
    expect(BOUNCE_SCALE).toBeLessThanOrEqual(1.2);
  });
});

describe('once gate (double tap)', () => {
  it('lets each key through only once', () => {
    const g = createOnceGate();
    expect(g.enter('step1:0')).toBe(true);
    expect(g.enter('step1:0')).toBe(false);
    expect(g.enter('step1:1')).toBe(true);
    expect(g.enter('step1:1')).toBe(false);
    g.reset();
    expect(g.enter('step1:1')).toBe(true);
  });
});

describe('timer bag', () => {
  function fakeTimers() {
    let id = 0;
    const live = new Map<number, () => void>();
    return {
      api: {
        set: (fn: () => void, _ms: number) => {
          live.set(++id, fn);
          return id;
        },
        clear: (h: number) => void live.delete(h),
      },
      fireAll: () => [...live.entries()].forEach(([h, fn]) => (live.delete(h), fn())),
      live,
    };
  }

  it('runs pending callbacks unless cancelled', () => {
    const f = fakeTimers();
    const bag = createTimerBag(f.api);
    const said: string[] = [];
    bag.after(350, () => said.push('a'));
    expect(bag.size).toBe(1);
    f.fireAll();
    expect(said).toEqual(['a']);
    expect(bag.size).toBe(0);

    bag.after(350, () => said.push('b'));
    bag.after(350, () => said.push('c'));
    bag.cancelAll();
    f.fireAll();
    expect(said).toEqual(['a']);
    expect(bag.size).toBe(0);
    expect(f.live.size).toBe(0);
  });
});

describe('lesson screen uses the motion rules', () => {
  const src = readFileSync(new URL('../src/app/lecon/[id].tsx', import.meta.url), 'utf8');
  it('guards answers and "Continuer" against double taps and cancels delayed speech', () => {
    expect(src).toMatch(/createOnceGate/);
    expect(src).toMatch(/createTimerBag/);
    expect(src).not.toMatch(/setTimeout\(\(\) => voice\.say\(said\)/);
  });
  it('slides exercises in and out', () => {
    expect(src).toMatch(/StepTransition/);
  });
});

describe('every animated component respects "réduire les animations"', () => {
  const files = [
    'src/components/Sink.tsx',
    'src/components/AnswerCard.tsx',
    'src/components/ProgressBar.tsx',
    'src/components/lesson/StepTransition.tsx',
    'src/components/lesson/FeedbackBar.tsx',
    'src/components/lesson/QuitSheet.tsx',
  ];
  for (const f of files) {
    it(f, () => {
      const src = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
      expect(src).toMatch(/useReducedMotion/);
    });
  }
});

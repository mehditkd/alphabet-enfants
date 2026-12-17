import { GAME_KINDS, isGame } from '../src/core/games';
import { gameDone } from '../src/core/lesson';
import { describe, expect, it } from 'vitest';
import { getLesson, seededRandom } from '../src/core/curriculum';
import {
  answerSound,
  afterAnswerSpeech,
  check,
  currentStep,
  hasChoices,
  next,
  progress,
  result,
  startLesson,
  SUPPORTED_KINDS,
  traceDone,
  TRACE_HELPED,
  type LessonRun,
} from '../src/core/lesson';
import { emptyLearner, skill } from '../src/core/mastery';
import { LETTERS } from '../src/core/letters';
import { fittedBaseline, isDot, lettersWithTemplate } from '../src/core/strokes';
import type { Point, Stroke } from '../src/core/trace';
import {
  addPoint,
  askDemo,
  currentStroke,
  demoDone,
  demoDuration,
  goesLeft,
  MIN_STEP,
  partialStroke,
  startArrow,
  startTrace,
  strokeCount,
  submitStroke,
  svgPath,
  TRACE_TRIES,
  tracedAlone,
  type TraceState,
} from '../src/core/tracing';
import { fr } from '../src/i18n/fr';

function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

/** A child's finger: the stroke slightly moved, scaled and wobbly, sampled unevenly. */
function wobbly(s: Stroke, seed: number, wobble = 0.02): Stroke {
  const r = rng(seed);
  const dx = (r() - 0.5) * 0.05;
  const dy = (r() - 0.5) * 0.05;
  return s.map(([x, y]) => [x + dx + (r() - 0.5) * 2 * wobble, y + dy + (r() - 0.5) * 2 * wobble] as Point);
}

const far: Stroke = [[0.05, 0.95], [0.1, 0.9], [0.15, 0.95]];

/** Writes the whole letter, each stroke as the template with a little wobble. */
function writeAll(state: TraceState, level: 'petits' | 'grands' = 'petits', seed = 1): TraceState {
  let s = state;
  for (let i = 0; s.phase === 'draw' && i < 20; i++) s = submitStroke(s, wobbly(currentStroke(s)!, seed + i), level);
  return s;
}

describe('tracing: one stroke at a time', () => {
  it('every letter with a template can be written, by Petits and Grands, with child-like strokes', () => {
    for (const id of lettersWithTemplate('isolated')) {
      for (const level of ['petits', 'grands'] as const) {
        for (let seed = 1; seed <= 4; seed++) {
          const done = writeAll(startTrace(id), level, seed * 17 + id.length);
          expect(done.phase, `${id} ${level} seed ${seed}`).toBe('done');
          expect(done.totalMisses, `${id} ${level} seed ${seed}`).toBe(0);
          expect(tracedAlone(done)).toBe(true);
        }
      }
    }
  });

  it('all 28 letters have an isolated template (A13)', () => {
    expect(lettersWithTemplate('isolated')).toHaveLength(LETTERS.length);
  });

  it('accepts the strokes in order and counts them', () => {
    let s = startTrace('ba');
    expect(strokeCount(s)).toBe(2);
    s = submitStroke(s, currentStroke(s)!, 'petits');
    expect(s.last).toBe('accepted');
    expect(s.index).toBe(1);
    expect(s.phase).toBe('draw');
    s = submitStroke(s, currentStroke(s)!, 'petits');
    expect(s.phase).toBe('done');
    expect(currentStroke(s)).toBeUndefined();
  });

  it('a stroke drawn backwards is refused with « commence par la droite » for a right-to-left stroke', () => {
    const s = startTrace('ba');
    const body = currentStroke(s)!;
    expect(goesLeft(body)).toBe(true);
    const r = submitStroke(s, [...body].reverse(), 'petits');
    expect(r.last).toBe('missed');
    expect(r.hint).toBe('start_right');
    expect(r.index).toBe(0);
  });

  it('alif drawn from the bottom: « commence là où la flèche clignote »', () => {
    const s = startTrace('alif');
    const r = submitStroke(s, [...currentStroke(s)!].reverse(), 'petits');
    expect(r.hint).toBe('start_here');
  });

  it('the dot before the body: « d’abord le grand trait »', () => {
    const s = startTrace('ba');
    const dot = s.template.strokes[1];
    expect(isDot(dot)).toBe(true);
    const r = submitStroke(s, [dot[0], [dot[0][0] + 0.005, dot[0][1]]], 'petits');
    expect(r.last).toBe('missed');
    expect(r.hint).toBe('order');
  });

  it('a dot touched far from its place: « touche le point qui clignote »', () => {
    let s = startTrace('ba');
    s = submitStroke(s, currentStroke(s)!, 'petits');
    const r = submitStroke(s, [[0.1, 0.1]], 'petits');
    expect(r.hint).toBe('dot_here');
    const ok = submitStroke(s, [[currentStroke(s)![0][0] + 0.03, currentStroke(s)![0][1] - 0.02]], 'petits');
    expect(ok.phase).toBe('done');
  });

  it('a stray touch where a line is expected is not a miss', () => {
    const s = startTrace('ba');
    const r = submitStroke(s, [[0.2, 0.2]], 'petits');
    expect(r.last).toBe('ignored');
    expect(r.misses).toBe(0);
    expect(r.hint).toBe('start_here');
  });

  it('a scribble far from the model is a miss with « suis bien les pointillés »', () => {
    const r = submitStroke(startTrace('ba'), far, 'grands');
    expect(r.last).toBe('missed');
    expect(r.hint).toBe('shape');
  });

  it('Grands are held to a closer shape than Petits', () => {
    const body = currentStroke(startTrace('dal'))!;
    // Moved by 0.158 of the box: fine for a 4-year-old, too loose for a 9-year-old.
    const moved = body.map(([x, y]) => [x + 0.158, y] as Point);
    expect(submitStroke(startTrace('dal'), moved, 'petits').last).toBe('accepted');
    expect(submitStroke(startTrace('dal'), moved, 'grands').last).toBe('missed');
  });

  it('accepting a stroke clears the hint', () => {
    let s = submitStroke(startTrace('ba'), far, 'petits');
    expect(s.hint).toBeDefined();
    s = submitStroke(s, currentStroke(s)!, 'petits');
    expect(s.hint).toBeUndefined();
  });

  it('ignores strokes outside the drawing phase', () => {
    const s = askDemo(startTrace('ba'));
    expect(submitStroke(s, currentStroke(startTrace('ba'))!, 'petits')).toBe(s);
    expect(submitStroke(startTrace('ba'), [], 'petits').submitted).toBe(0);
  });
});

describe('tracing: 3 tries, then Nour shows, and the child is never stuck', () => {
  it('after 3 misses on a stroke, the demonstration starts; then the child tries again', () => {
    let s = startTrace('ba');
    for (let i = 0; i < TRACE_TRIES - 1; i++) {
      s = submitStroke(s, far, 'petits');
      expect(s.phase).toBe('draw');
    }
    s = submitStroke(s, far, 'petits');
    expect(s.phase).toBe('demo');
    s = demoDone(s);
    expect(s.phase).toBe('draw');
    expect(s.demoed).toBe(true);
    expect(s.misses).toBe(0);
    expect(s.index).toBe(0);
  });

  it('after the demonstration the tolerance is looser', () => {
    let s = startTrace('dal');
    const moved = currentStroke(s)!.map(([x, y]) => [x + 0.19, y] as Point);
    expect(submitStroke(s, moved, 'petits').last).toBe('missed');
    for (let i = 0; i < TRACE_TRIES; i++) s = submitStroke(s, far, 'petits');
    s = demoDone(s);
    expect(submitStroke(s, moved, 'petits').last).toBe('accepted');
  });

  it('3 more misses after the demonstration: the stroke is drawn for the child', () => {
    let s = startTrace('ba');
    for (let i = 0; i < TRACE_TRIES; i++) s = submitStroke(s, far, 'petits');
    s = demoDone(s);
    for (let i = 0; i < TRACE_TRIES; i++) s = submitStroke(s, far, 'petits');
    expect(s.last).toBe('given');
    expect(s.given).toEqual([0]);
    expect(s.index).toBe(1);
    expect(s.demoed).toBe(false); // the next stroke starts fresh
    s = submitStroke(s, currentStroke(s)!, 'petits');
    expect(s.phase).toBe('done');
    expect(tracedAlone(s)).toBe(false);
  });

  it('whatever the child does, the letter ends after a bounded number of strokes', () => {
    for (const id of lettersWithTemplate('isolated')) {
      let s = startTrace(id);
      let n = 0;
      while (s.phase !== 'done' && n < 200) {
        s = s.phase === 'demo' ? demoDone(s) : submitStroke(s, far, 'petits');
        n++;
      }
      expect(s.phase, id).toBe('done');
      expect(n).toBeLessThanOrEqual(strokeCount(startTrace(id)) * (2 * TRACE_TRIES + 1));
    }
  });

  it('a letter written with a demonstration does not count as written alone', () => {
    let s = startTrace('alif');
    for (let i = 0; i < TRACE_TRIES; i++) s = submitStroke(s, far, 'petits');
    s = demoDone(s);
    s = submitStroke(s, currentStroke(s)!, 'petits');
    expect(s.phase).toBe('done');
    expect(s.demoedStrokes).toEqual([0]);
    expect(tracedAlone(s)).toBe(false);
  });

  it('a few misses without demonstration still count as written alone', () => {
    let s = submitStroke(startTrace('alif'), far, 'petits');
    s = submitStroke(s, currentStroke(s)!, 'petits');
    expect(tracedAlone(s)).toBe(true);
    expect(s.totalMisses).toBe(1);
  });
});

describe('tracing: guide, arrow and demonstration helpers', () => {
  it('the start point is the first point of the stroke, the arrow follows its direction', () => {
    const s = startTrace('alif');
    const a = startArrow(s)!;
    expect(a.at).toEqual(currentStroke(s)![0]);
    expect(a.dot).toBe(false);
    expect(Math.sin(a.angle)).toBeGreaterThan(0.9); // alif: downwards
    const ba = startArrow(startTrace('ba'))!;
    expect(Math.sin(ba.angle)).toBeGreaterThan(0); // ba starts down the small hook on the right
  });

  it('the dot of ba is announced as a dot', () => {
    let s = startTrace('ba');
    s = submitStroke(s, currentStroke(s)!, 'petits');
    expect(startArrow(s)!.dot).toBe(true);
    expect(startArrow({ ...s, phase: 'done' })).toBeUndefined();
  });

  it('partialStroke grows from the start to the whole stroke', () => {
    const s: Stroke = [[0, 0], [1, 0], [1, 1]];
    expect(partialStroke(s, 0)).toEqual([[0, 0], [0, 0]]);
    expect(partialStroke(s, 0.25)).toEqual([[0, 0], [0.5, 0]]);
    expect(partialStroke(s, 0.75)).toEqual([[0, 0], [1, 0], [1, 0.5]]);
    expect(partialStroke(s, 1)).toEqual(s);
  });

  it('demonstration: a dot is quick, a long stroke takes longer, never more than 2.4 s', () => {
    expect(demoDuration([[0.5, 0.5]])).toBe(700);
    expect(demoDuration([[0, 0], [0.2, 0]])).toBeLessThan(demoDuration([[0, 0], [0.8, 0]]));
    expect(demoDuration([[0, 0], [5, 0]])).toBe(2400);
  });

  it('addPoint skips tiny moves and keeps the finger inside the box', () => {
    let s = addPoint([], [0.5, 0.5]);
    s = addPoint(s, [0.5 + MIN_STEP / 2, 0.5]);
    expect(s).toHaveLength(1);
    s = addPoint(s, [1.2, -0.1]);
    expect(s[1]).toEqual([1, 0]);
  });

  it('svgPath draws lines in the box size, a dot as a zero-length line', () => {
    expect(svgPath([[0.5, 0.25]], 200)).toBe('M100 50L100 50');
    expect(svgPath([[0, 0], [0.5, 1]], 100)).toBe('M0 0L50 100');
    expect(svgPath([], 100)).toBe('');
  });

  it('the writing line sits between the top and the bottom of the box', () => {
    const y = fittedBaseline('isolated');
    expect(y).toBeGreaterThan(0.4);
    expect(y).toBeLessThan(0.9);
    // Letters sit on the line: the bottom of ba's body (centre of the ink) is just above it.
    const bottom = Math.max(...startTrace('ba').template.strokes[0].map((p) => p[1]));
    expect(y - bottom).toBeGreaterThan(0);
    expect(y - bottom).toBeLessThan(0.06);
  });

  it('every hint has a short written French text', () => {
    for (const h of ['start_here', 'start_right', 'order', 'dot_here', 'shape'] as const) {
      expect(fr.tracing.hints[h].length).toBeGreaterThan(5);
      expect(fr.tracing.hints[h].length).toBeLessThan(50);
    }
  });
});

describe('lesson engine: tracing steps (A14)', () => {
  const T0 = 1_000_000;
  const startBa = (level: 'petits' | 'grands' = 'petits') =>
    startLesson(getLesson('s1-learn-ba'), level, emptyLearner(), T0, { rnd: seededRandom(7) });

  function toTrace(run: LessonRun): LessonRun {
    let r = run;
    for (let i = 0; i < 50 && currentStep(r)?.kind !== 'trace'; i++) {
      const step = currentStep(r)!;
      if (hasChoices(step)) r = { ...r, phase: 'feedback', lastCorrect: true, selected: step.target };
      else if (isGame(step.kind)) r = gameDone(r, { missed: [], scored: false }, T0);
      r = next(r);
    }
    return r;
  }

  it('the screen now shows tracing: lessons include it, for Petits too', () => {
    expect(SUPPORTED_KINDS.has('trace')).toBe(true);
    expect(startBa('petits').steps.some((s) => s.kind === 'trace')).toBe(true);
    expect(startBa('grands').steps.filter((s) => s.kind === 'trace').length).toBeGreaterThanOrEqual(2);
  });

  it('« Continuer » does not skip a tracing: the letter must be written', () => {
    const r = toTrace(startBa());
    expect(currentStep(r)!.kind).toBe('trace');
    expect(next(r)).toBe(r);
  });

  it('written alone: right answer, mastery of the trace skill goes up, streak grows', () => {
    const r = toTrace(startBa());
    const step = currentStep(r)!;
    const before = skill(r.learner, step.skills[0]).p;
    const done = traceDone(r, true, T0 + 5000);
    expect(done.phase).toBe('feedback');
    expect(done.lastCorrect).toBe(true);
    expect(skill(done.learner, step.skills[0]).p).toBeGreaterThan(before);
    expect(done.correctStreak).toBe(r.correctStreak + 1);
    expect(done.resolved).toContain(step.origin);
    expect(done.touched).toContain(step.skills[0]);
    expect(answerSound(done)).toMatch(/correct|streak/);
    expect(afterAnswerSpeech(done)).toEqual([]);
  });

  it('written with help: not right for mastery, but never asked again, and it still sounds right', () => {
    const r = toTrace(startBa());
    const step = currentStep(r)!;
    const done = traceDone(r, false, T0 + 5000);
    expect(done.lastCorrect).toBe(false);
    expect(done.correctStreak).toBe(0);
    expect(done.steps.length).toBe(r.steps.length); // not queued again
    expect(done.attempts.at(-1)!.given).toBe(TRACE_HELPED);
    expect(answerSound(done)).toBe('correct');
    // Only the letter's name is said (Arabic content), never a comment.
    expect(afterAnswerSpeech(done).every((u) => u.lang === 'ar')).toBe(true);
    const after = next(done);
    expect(after.index).toBe(r.index + 1);
    expect(progress(after).done).toBe(progress(r).done + 1);
    expect(skill(done.learner, step.skills[0]).p).toBeLessThan(skill(traceDone(r, true, T0 + 5000).learner, step.skills[0]).p);
  });

  it('traceDone ignores other exercises and other phases', () => {
    const r = startBa();
    expect(currentStep(r)!.kind).not.toBe('trace');
    expect(traceDone(r, true, T0)).toBe(r);
    const t = toTrace(r);
    const done = traceDone(t, true, T0);
    expect(traceDone(done, true, T0)).toBe(done);
  });

  it('tracing counts in the stars like any answer', () => {
    let r = startBa();
    let t = T0;
    while (r.phase !== 'done') {
      const step = currentStep(r)!;
      if (step.kind === 'trace') r = traceDone(r, true, (t += 1000));
      else if (isGame(step.kind)) r = gameDone(r, { missed: [] }, (t += 1000));
      else if (hasChoices(step)) r = check({ ...r, selected: step.target }, (t += 1000));
      r = next(r);
    }
    const res = result(r, t);
    expect(res.total).toBe(r.steps.filter((s) => s.retry === 0 && (hasChoices(s) || s.kind === 'trace' || isGame(s.kind))).length);
    expect(res.stars).toBe(3);
  });
});

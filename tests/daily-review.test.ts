import { describe, expect, it } from 'vitest';
import { getLesson, pathState, seededRandom, skillId } from '../src/core/curriculum';
import {
  DAILY_REVIEW_ID,
  REVIEW_MAX_TRACES,
  REVIEW_MIN_DUE,
  REVIEW_SHOWN_LETTERS,
  REVIEW_SIZE,
  buildDailyReview,
  byLetterRounds,
  dailyReviewState,
  dueSkills,
  knownLetters,
  pickReviewSkills,
  previewLetters,
  reviewCandidates,
  reviewExercises,
  spreadLetters,
} from '../src/core/dailyReview';
import { SUPPORTED_KINDS, currentStep, startLesson } from '../src/core/lesson';
import { lessonIntro } from '../src/core/lessonScreens';
import { emptyLearner, record, type Learner } from '../src/core/mastery';

const DAY = 86_400_000;
const T0 = 1_700_000_000_000;

const UNIT1_2 = ['s1-learn-alif', 's1-learn-ba', 's1-u1-practice', 's1-learn-ta', 's1-learn-tha', 's1-u2-practice', 's1-u2-review'];
const done = (ids: readonly string[] = UNIT1_2) => new Set(ids);

/** A child who practised every skill of these letters once, right, at T0. */
function practised(letters: readonly string[], kinds = ['recognize', 'sound', 'trace'], at = T0, correct = true): Learner {
  let l = emptyLearner();
  for (const x of letters) for (const k of kinds) l = record(l, `${x}:${k}`, correct, at);
  return l;
}

describe('A15 daily review: candidates', () => {
  it('knows the letters of the finished lessons only', () => {
    expect(knownLetters(done(['s1-learn-alif']))).toEqual(['alif']);
    expect(knownLetters(done()).sort()).toEqual(['alif', 'ba', 'ta', 'tha']);
    expect(knownLetters(new Set())).toEqual([]);
  });

  it('only reviews skills already practised, of known letters, never forms', () => {
    let l = practised(['alif', 'ba']);
    l = record(l, 'jim:recognize', true, T0); // not a known letter yet
    l = record(l, 'ba:forms', true, T0);
    const c = reviewCandidates(l, done());
    expect(c).toContain('alif:recognize');
    expect(c).toContain('ba:trace');
    expect(c).not.toContain('ta:recognize'); // never practised
    expect(c).not.toContain('jim:recognize');
    expect(c).not.toContain('ba:forms');
  });

  it('includes a known letter practised through a switched listening exercise', () => {
    const l = record(emptyLearner(), 'tha:sound', true, T0);
    expect(reviewCandidates(l, done())).toEqual(['tha:sound']);
  });
});

describe('A15 daily review: when it is proposed', () => {
  it('is not proposed to a new child or with a single letter', () => {
    expect(dailyReviewState(emptyLearner(), new Set(), T0, false)).toBe('none');
    const l = practised(['alif']);
    expect(dailyReviewState(l, done(['s1-learn-alif']), T0 + 3 * DAY, false)).toBe('none');
  });

  it('is proposed once enough skills are due, not right after practising', () => {
    const l = practised(['alif', 'ba', 'ta', 'tha']);
    expect(dailyReviewState(l, done(), T0 + 60_000, false)).toBe('none');
    // One right answer → due again one day later.
    expect(dueSkills(l, reviewCandidates(l, done()), T0 + DAY).length).toBeGreaterThanOrEqual(REVIEW_MIN_DUE);
    expect(dailyReviewState(l, done(), T0 + DAY, false)).toBe('ready');
  });

  it('is shown as done once played today, whatever is due', () => {
    const l = practised(['alif', 'ba', 'ta', 'tha']);
    expect(dailyReviewState(l, done(), T0 + 5 * DAY, true)).toBe('done');
  });

  it('needs at least REVIEW_MIN_DUE due skills', () => {
    let l = practised(['alif', 'ba'], ['recognize'], T0);
    // Make one of the two fresh again (practised now).
    l = record(l, 'ba:recognize', true, T0 + DAY);
    expect(dueSkills(l, reviewCandidates(l, done()), T0 + DAY)).toEqual(['alif:recognize']);
    expect(dailyReviewState(l, done(), T0 + DAY, false)).toBe('none');
  });
});

describe('A15 daily review: choosing the skills', () => {
  it('takes overdue and weak skills first, then the ones seen the longest ago', () => {
    let l = practised(['alif', 'ba', 'ta', 'tha'], ['recognize', 'sound'], T0);
    // Strengthen most skills: mastered and not due.
    for (const s of ['alif:recognize', 'alif:sound', 'ba:recognize', 'ba:sound', 'ta:sound', 'tha:sound']) {
      for (let i = 0; i < 6; i++) l = record(l, s, true, T0 + DAY + i);
    }
    // tha:recognize missed: weak and due soon.
    l = record(l, 'tha:recognize', false, T0 + DAY, 'ta', 'tha');
    const now = T0 + DAY + 3_600_000;
    const picked = pickReviewSkills(l, reviewCandidates(l, done()), 'petits', now);
    expect(picked[0]).toBe('tha:recognize');
    expect(picked).toContain('ta:recognize');
    expect(picked.length).toBeLessThanOrEqual(REVIEW_SIZE.petits);
  });

  it('fills a short lesson even when nothing is due', () => {
    let l = practised(['alif', 'ba', 'ta', 'tha'], ['recognize', 'sound']);
    for (const s of Object.keys(l.skills)) for (let i = 0; i < 6; i++) l = record(l, s, true, T0 + i);
    const picked = pickReviewSkills(l, reviewCandidates(l, done()), 'grands', T0 + 10);
    expect(picked.length).toBe(Math.min(REVIEW_SIZE.grands, 8));
  });

  it('covers every due letter before a second skill of the same letter, confused ones first', () => {
    let l = practised(['alif', 'ba', 'ta', 'tha']);
    l = { ...l, confusions: { 'tha>ta': 2 } };
    const picked = pickReviewSkills(l, reviewCandidates(l, done()), 'petits', T0 + 2 * DAY);
    expect(new Set(picked.slice(0, 4).map((s) => s.split(':')[0]))).toEqual(new Set(['alif', 'ba', 'ta', 'tha']));
    expect(picked[0].startsWith('tha:')).toBe(true);
    expect(byLetterRounds(['a:1', 'a:2', 'b:1', 'b:2', 'c:1'])).toEqual(['a:1', 'b:1', 'c:1', 'a:2', 'b:2']);
  });

  it('never asks more tracings than allowed for the level', () => {
    const l = practised(['alif', 'ba', 'ta', 'tha'], ['trace', 'recognize']);
    for (const level of ['petits', 'grands'] as const) {
      const picked = pickReviewSkills(l, reviewCandidates(l, done()), level, T0 + 2 * DAY);
      expect(picked.filter((s) => s.endsWith(':trace')).length).toBeLessThanOrEqual(REVIEW_MAX_TRACES[level]);
    }
  });
});

describe('A15 daily review: exercises and interleaving of confusions', () => {
  const known = ['alif', 'ba', 'ta', 'tha'];

  it('maps each skill to its exercise, look-alikes found by their dots', () => {
    const ex = reviewExercises(emptyLearner(), ['ba:recognize', 'alif:sound', 'alif:recognize'], known, 'grands');
    expect(ex.map((e) => `${e.kind}:${e.target}`).sort()).toEqual(['find-by-dots:ba', 'listen-tap:alif', 'sound-pair:alif']);
    for (const e of ex) expect(e.skills).toHaveLength(1);
  });

  it('puts the letter the child took for another right after it (contrast)', () => {
    let l = practised(known);
    l = record(l, 'tha:recognize', false, T0 + DAY, 'ta', 'tha');
    l = record(l, 'tha:recognize', false, T0 + DAY, 'ta', 'tha');
    const ex = reviewExercises(l, ['tha:recognize', 'alif:sound'], known, 'grands');
    const targets = ex.map((e) => e.target);
    expect(targets).toContain('ta');
    expect(targets.indexOf('ta')).toBe(targets.indexOf('tha') + 1);
    expect(ex.find((e) => e.target === 'ta')!.skills).toEqual([skillId('ta', 'recognize')]);
  });

  it('never adds a confused letter the child does not know yet', () => {
    let l = practised(['alif', 'ba']);
    l = record(l, 'ba:recognize', false, T0, 'nun', 'ba');
    const ex = reviewExercises(l, ['ba:recognize'], ['alif', 'ba'], 'petits');
    expect(ex.map((e) => e.target)).toEqual(['ba']);
  });

  it('spreads the same letter apart when it can', () => {
    const spec = (target: string) => ({ kind: 'listen-tap' as const, target, skills: [`${target}:recognize`] });
    const out = spreadLetters([spec('ba'), spec('ba'), spec('ta'), spec('ta')]);
    expect(out.map((e) => e.target)).toEqual(['ba', 'ta', 'ba', 'ta']);
    expect(spreadLetters([spec('ba'), spec('ba')]).map((e) => e.target)).toEqual(['ba', 'ba']);
  });

  it('does not open on a tracing', () => {
    const ex = reviewExercises(emptyLearner(), ['ba:trace', 'alif:recognize'], known, 'petits');
    expect(ex[0].kind).not.toBe('trace');
  });
});

describe('A15 daily review: the lesson', () => {
  const learner = () => {
    let l = practised(['alif', 'ba', 'ta', 'tha']);
    l = record(l, 'ba:recognize', false, T0 + 1000, 'ta', 'ba');
    return l;
  };

  it('is undefined while the child knows fewer than 2 letters', () => {
    expect(buildDailyReview(practised(['alif']), done(['s1-learn-alif']), 'petits', T0 + DAY, 'R')).toBeUndefined();
    expect(buildDailyReview(emptyLearner(), done(), 'petits', T0, 'R')).toBeUndefined();
  });

  it('is a review lesson the engine can play, with the right size per level', () => {
    for (const level of ['petits', 'grands'] as const) {
      const lesson = buildDailyReview(learner(), done(), level, T0 + 2 * DAY, 'Révision du jour')!;
      expect(lesson.id).toBe(DAILY_REVIEW_ID);
      expect(lesson.kind).toBe('review');
      expect(lesson.newLetters).toEqual([]);
      expect(lesson.exercises.length).toBeGreaterThan(0);
      expect(lesson.exercises.length).toBeLessThanOrEqual(REVIEW_SIZE[level]);
      for (const e of lesson.exercises) {
        expect(SUPPORTED_KINDS.has(e.kind)).toBe(true);
        expect(lesson.known).toContain(e.target);
      }
      const run = startLesson(lesson, level, learner(), T0, { rnd: seededRandom(3) });
      expect(run.steps.length).toBe(lesson.exercises.length);
      const step = currentStep(run)!;
      for (const c of step.choices) expect(lesson.known).toContain(c);
    }
  });

  it('offers the letter the child confused among the cards', () => {
    const lesson = buildDailyReview(learner(), done(), 'grands', T0 + 2 * DAY, 'R')!;
    const run = startLesson(lesson, 'grands', learner(), T0, { rnd: seededRandom(1) });
    const ba = run.steps.find((s) => s.target === 'ba' && s.kind !== 'trace' && s.skills[0] === 'ba:recognize');
    expect(ba).toBeDefined();
    expect(ba!.choices).toContain('ta');
  });

  it('shows the reviewed letters on its start screen, without a unit', () => {
    const lesson = buildDailyReview(learner(), done(), 'petits', T0 + 2 * DAY, 'Révision du jour')!;
    const intro = lessonIntro(lesson, lesson.exercises.length);
    expect(intro.sectionId).toBe(0);
    expect(intro.unitTitle).toBe('Révision du jour');
    expect(intro.kind).toBe('review');
    expect(intro.letters.length).toBeGreaterThan(0);
    for (const x of intro.letters) expect(lesson.focus).toContain(x);
  });

  it('previews at most REVIEW_SHOWN_LETTERS letters', () => {
    const letters = previewLetters(learner(), done(), 'grands', T0 + 2 * DAY);
    expect(letters.length).toBeGreaterThan(0);
    expect(letters.length).toBeLessThanOrEqual(REVIEW_SHOWN_LETTERS);
  });

  it('does not change the path when recorded as done', () => {
    const l = learner();
    const before = pathState(done(), l);
    const after = pathState(new Set([...done(), DAILY_REVIEW_ID]), l);
    expect(after.current).toBe(before.current);
    expect(getLesson('s1-learn-alif').id).toBe('s1-learn-alif');
  });
});

describe('A64 — lettres jumelles', () => {
  it('the two taught letters mixed up most, from 2 mix-ups (either way)', async () => {
    const { twinPair, twinExercises } = await import('../src/core/dailyReview');
    const { emptyLearner } = await import('../src/core/mastery');
    const l = { ...emptyLearner(), confusions: { 'ba>ta': 1, 'ta>ba': 1, 'alif>lam': 5 } };
    expect(twinPair(l, ['alif', 'ba', 'ta'])).toEqual(['ba', 'ta']); // lam not taught
    expect(twinPair({ ...emptyLearner(), confusions: { 'ba>ta': 1 } }, ['ba', 'ta'])).toBeUndefined();
    const ex = twinExercises(['ba', 'ta']);
    expect(ex[0].kind).toBe('dots');
    expect(ex.map((e) => e.target)).toEqual(['ba', 'ta', 'ta', 'ba']);
  });
});

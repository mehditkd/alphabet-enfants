import { GAME_KINDS, SPEAKING_KINDS, isGame } from '../src/core/games';
import { gameDone } from '../src/core/lesson';
import { describe, expect, it } from 'vitest';
import { allLessons, type Level } from '../src/core/curriculum';
import { answer, check, currentStep, next, progress, result, select, startLesson, traceDone, type LessonRun } from '../src/core/lesson';
import { emptyLearner } from '../src/core/mastery';
import {
  choiceAllowed,
  gestureOf,
  guidedCheck,
  guidedIndices,
  guidedTouch,
  guideTarget,
  isGuided,
  tutorialActive,
  tutorialLines,
} from '../src/core/tutorial';
import { fr } from '../src/i18n/fr';

const first = allLessons().find((l) => l.tutorial)!;
const other = allLessons().find((l) => !l.tutorial && l.kind === 'learn')!;

function seeded(seed = 7): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function start(level: Level, seed = 7): LessonRun {
  return startLesson(first, level, emptyLearner(), 0, { rnd: seeded(seed) });
}

/** Plays the current step the way a guided child would (or a right answer when free). */
function play(run: LessonRun, tutorial = true): LessonRun {
  const step = currentStep(run)!;
  let r = run;
  if (step.kind === 'trace') r = traceDone(r, true, 1);
  else if (isGame(step.kind)) r = gameDone(r, { missed: [], scored: !SPEAKING_KINDS.has(step.kind) }, 1);
  else if (step.choices.length) {
    if (isGuided(r, tutorial)) {
      r = guidedTouch(r, step.target);
      if (r.phase === 'answer') r = guidedCheck(r);
    } else r = answer(r, step.target, 1);
  }
  return next(r);
}

describe('A16 tutorial: when it guides', () => {
  it('only the first lesson is the tutorial, and only until it is finished once', () => {
    expect(first.id).toBe('s1-learn-alif');
    expect(tutorialActive(first, new Map())).toBe(true);
    expect(tutorialActive(first, new Map([[first.id, 1]]))).toBe(false);
    expect(tutorialActive(first, new Set([other.id]))).toBe(true);
    expect(tutorialActive(other, new Map())).toBe(false);
  });

  it('knows the gesture of each exercise', () => {
    expect(gestureOf({ kind: 'discover', choices: [] })).toBe('touch');
    expect(gestureOf({ kind: 'listen-tap', choices: ['alif', 'ba'] })).toBe('choose');
    expect(gestureOf({ kind: 'sound-pair', choices: ['alif', 'ba'] })).toBe('choose');
    expect(gestureOf({ kind: 'trace', choices: [] })).toBe('trace');
  });

  for (const level of ['petits', 'grands'] as const) {
    it(`guides the first exercise of each gesture, once (${level})`, () => {
      for (let seed = 1; seed < 20; seed++) {
        const run = start(level, seed);
        const guided = guidedIndices(run.steps);
        const gestures = guided.map((i) => gestureOf(run.steps[i]));
        expect(new Set(gestures).size).toBe(gestures.length);
        expect(new Set(gestures)).toEqual(new Set(run.steps.map(gestureOf).filter((g) => g !== 'game'))); // A61: games are not guided
        // The very first exercise (discover the letter) is guided.
        expect(guided[0]).toBe(0);
        // Each guided step is the first one with its gesture.
        for (const i of guided) expect(run.steps.slice(0, i).some((s) => gestureOf(s) === gestureOf(run.steps[i]))).toBe(false);
      }
    });
  }

  it('never guides outside the tutorial', () => {
    const run = startLesson(other, 'petits', emptyLearner(), 0, { rnd: seeded() });
    expect(isGuided(run, false)).toBe(false);
    expect(guideTarget(run, { tutorial: false, started: false, letterTouches: 0 })).toEqual({ at: 'none' });
    expect(choiceAllowed(run, false, 'anything')).toBe(true);
    expect(tutorialLines(run, false, 'petits')).toEqual([]);
  });
});

/** Moves to the first exercise where the child chooses a card (after the discovery and the first games). */
function firstChoice(r: ReturnType<typeof start>): ReturnType<typeof start> {
  let x = r;
  for (let i = 0; i < 12 && gestureOf(currentStep(x)!) !== 'choose'; i++) x = play(x);
  return x;
}

describe('A16 tutorial: where the light goes', () => {
  it('shows « C’est parti ! », then the big letter, then « Continuer »', () => {
    const run = start('petits');
    expect(guideTarget(run, { tutorial: true, started: false, letterTouches: 0 })).toEqual({ at: 'start' });
    expect(currentStep(run)!.kind).toBe('discover');
    expect(guideTarget(run, { tutorial: true, started: true, letterTouches: 0 })).toEqual({ at: 'letter' });
    expect(guideTarget(run, { tutorial: true, started: true, letterTouches: 1 })).toEqual({ at: 'continue' });
  });

  it('Petits: the right card, then the « Continuer » of the result banner', () => {
    let run = firstChoice(start('petits'));
    const step = currentStep(run)!;
    expect(gestureOf(step)).toBe('choose');
    expect(guideTarget(run, { tutorial: true, started: true, letterTouches: 0 })).toEqual({ at: 'card', card: step.target });
    run = guidedTouch(run, step.target);
    expect(run.phase).toBe('feedback');
    expect(guideTarget(run, { tutorial: true, started: true, letterTouches: 0 })).toEqual({ at: 'continue' });
  });

  it('Grands: the right card, then « Vérifier », then « Continuer »', () => {
    let run = firstChoice(start('grands'));
    const step = currentStep(run)!;
    expect(guideTarget(run, { tutorial: true, started: true, letterTouches: 0 })).toEqual({ at: 'card', card: step.target });
    run = guidedTouch(run, step.target);
    expect(run.phase).toBe('answer');
    expect(run.selected).toBe(step.target);
    expect(guideTarget(run, { tutorial: true, started: true, letterTouches: 0 })).toEqual({ at: 'check' });
    run = guidedCheck(run);
    expect(run.phase).toBe('feedback');
    expect(guideTarget(run, { tutorial: true, started: true, letterTouches: 0 })).toEqual({ at: 'continue' });
  });

  it('shows the writing area on the first tracing, and nothing on free exercises', () => {
    let run = start('petits');
    const guided = guidedIndices(run.steps);
    while (run.phase !== 'done') {
      const target = guideTarget(run, { tutorial: true, started: true, letterTouches: 1 });
      if (!guided.includes(run.index)) expect(target).toEqual({ at: 'none' });
      else if (currentStep(run)!.kind === 'trace') expect(target).toEqual({ at: 'board' });
      run = play(run);
    }
    expect(guideTarget(run, { tutorial: true, started: true, letterTouches: 0 })).toEqual({ at: 'none' });
  });
});

describe('A16 tutorial: the child cannot make a wrong gesture', () => {
  it('only the card shown by the light can be touched; the others change nothing', () => {
    const run = firstChoice(start('petits'));
    const step = currentStep(run)!;
    for (const c of step.choices) {
      expect(choiceAllowed(run, true, c)).toBe(c === step.target);
      if (c !== step.target) expect(guidedTouch(run, c)).toBe(run);
    }
  });

  it('a guided answer is shown, not recognised: no mastery, no attempt, no streak', () => {
    const run = firstChoice(start('petits'));
    const step = currentStep(run)!;
    const done = guidedTouch(run, step.target);
    expect(done.lastCorrect).toBe(true);
    expect(done.learner).toBe(run.learner);
    expect(done.attempts).toEqual([]);
    expect(done.correctStreak).toBe(0);
    expect(done.resolved).toContain(step.origin);
    expect(progress(done).done).toBe(progress(run).done + 1);
  });

  it('guidedCheck needs the right card chosen first', () => {
    const run = firstChoice(start('grands'));
    expect(guidedCheck(run)).toBe(run);
    const wrong = currentStep(run)!.choices.find((c) => c !== currentStep(run)!.target)!;
    const chosenWrong = select(run, wrong);
    expect(guidedCheck(chosenWrong)).toBe(chosenWrong);
  });

  it('the whole tutorial ends, with stars from the free answers only', () => {
    for (const level of ['petits', 'grands'] as const) {
      let run = start(level);
      let guard = 0;
      while (run.phase !== 'done' && guard++ < 50) run = play(run);
      expect(run.phase).toBe('done');
      const r = result(run, 10);
      const free = run.steps.filter((s, i) => s.choices.length > 0 && !guidedIndices(run.steps).includes(i)).length;
      const traces = run.steps.filter((s) => s.kind === 'trace').length;
      const games = run.steps.filter((s) => isGame(s.kind) && !SPEAKING_KINDS.has(s.kind)).length;
      expect(r.total).toBe(free + traces + games);
      expect(r.stars).toBe(3);
    }
  });

  it('a free exercise of the tutorial is a normal one (a mistake is recorded)', () => {
    let run = start('petits');
    const guided = guidedIndices(run.steps);
    while (guided.includes(run.index) || !currentStep(run)!.choices.length) run = play(run);
    const step = currentStep(run)!;
    const wrong = step.choices.find((c) => c !== step.target)!;
    expect(choiceAllowed(run, true, wrong)).toBe(true);
    const missed = answer(run, wrong, 1);
    expect(missed.lastCorrect).toBe(false);
    expect(missed.attempts).toHaveLength(run.attempts.length + 1);
    // check() is untouched by the tutorial
    expect(check(select(run, step.target), 1).lastCorrect).toBe(true);
  });
});

describe('A16 tutorial: what Nour says (Petits)', () => {
  it('« Touche là où la lumière te montre » first, « À toi maintenant ! » on the first free exercise', () => {
    let run = start('petits');
    const said: string[][] = [];
    while (run.phase !== 'done') {
      said.push(tutorialLines(run, true, 'petits'));
      run = play(run);
    }
    expect(said[0]).toEqual(['tuto.touch_light']);
    const flat = said.flat();
    expect(flat.filter((x) => x === 'tuto.touch_light')).toHaveLength(1);
    expect(flat.filter((x) => x === 'tuto.your_turn')).toHaveLength(1);
    const yourTurnAt = said.findIndex((x) => x.includes('tuto.your_turn'));
    expect(guidedIndices(start('petits').steps)).not.toContain(yourTurnAt);
  });

  it('says nothing more to Grands (they read)', () => {
    const run = start('grands');
    expect(tutorialLines(run, true, 'grands')).toEqual([]);
  });

  it('the lines exist in French and speak of the light, never of a hand', () => {
    expect(fr.voice['tuto.touch_light']).toMatch(/lumière/);
    expect(fr.voice['tuto.your_turn']).toBeTruthy();
    expect(Object.values(fr.voice).join(' ')).not.toMatch(/\bmain\b/i);
  });
});

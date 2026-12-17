// A16: the very first lesson is a tutorial (SPEC §1: « la main animée montre quoi toucher ;
// l'enfant ne peut pas se tromper de geste »).
//
// Rule 10 (no image of a living being): the guide is Nour's light, a small glowing orb that
// comes, presses and lifts where the child must touch (or slides along the stroke to write),
// instead of a hand (« à valider » with Mehdi).
//
// - The first time a gesture appears in the tutorial (touch the big letter then « Continuer »,
//   choose a card, write with the finger), the light shows it, and only that gesture works:
//   the other cards are dimmed and cannot be touched. The light also shows « C'est parti ! »
//   and the « Continuer » of the result banner of a guided exercise.
// - A guided choice is shown, not recognised: it does not count for mastery nor for the stars.
//   A guided tracing does count: the child really writes the letter (the light only shows the
//   way, like the dotted guide).
// - The next exercises are free (« À toi maintenant ! » said once to Petits).
// - Only until the tutorial lesson has been finished once: replaying it is a normal lesson.
//
// Pure TypeScript: the lesson screen (src/app/lecon/[id].tsx) asks here what to show.

import { isGame } from './games';
import type { Lesson, Level } from './curriculum';
import { checksOnTouch, currentStep, hasChoices, select, type LessonRun, type Step } from './lesson';
import { canContinue } from './recognition';

/** What the child does on an exercise: touch (discover), choose a card, or write. */
export type Gesture = 'touch' | 'choose' | 'trace' | 'game'; // A61: games explain themselves (not guided)

export function gestureOf(step: Pick<Step, 'kind' | 'choices'>): Gesture {
  if (step.kind === 'trace') return 'trace';
  if (isGame(step.kind)) return 'game';
  return step.choices.length > 0 ? 'choose' : 'touch';
}

/** The tutorial guides only a child who has never finished the tutorial lesson. */
export function tutorialActive(lesson: Pick<Lesson, 'id' | 'tutorial'>, finished: ReadonlyMap<string, number> | ReadonlySet<string>): boolean {
  return !!lesson.tutorial && !finished.has(lesson.id);
}

/** Indices of the steps whose gesture is shown: the first step (not a retry) of each gesture. */
export function guidedIndices(steps: readonly Step[]): number[] {
  const seen = new Set<Gesture>();
  const out: number[] = [];
  steps.forEach((s, i) => {
    if (s.retry > 0) return;
    const g = gestureOf(s);
    if (g === 'game' || seen.has(g)) return;
    seen.add(g);
    out.push(i);
  });
  return out;
}

/** True when the step being shown is guided by the light. */
export function isGuided(run: LessonRun, tutorial: boolean): boolean {
  return tutorial && run.phase !== 'done' && guidedIndices(run.steps).includes(run.index);
}

/** Where the light shows the gesture, or nothing. */
export type GuideTarget =
  | { at: 'none' }
  | { at: 'start' } // « C'est parti ! » on the start screen
  | { at: 'letter' } // the big letter of a discover screen
  | { at: 'continue' } // « Continuer » (bottom button, or the result banner)
  | { at: 'card'; card: string } // the right card
  | { at: 'check' } // « Vérifier » (Grands, once the card is chosen)
  | { at: 'board' }; // the writing area (the light slides along the stroke)

const NONE: GuideTarget = { at: 'none' };

export function guideTarget(
  run: LessonRun | null | undefined,
  o: { tutorial: boolean; started: boolean; letterTouches: number },
): GuideTarget {
  if (!o.tutorial || !run || run.phase === 'done') return NONE;
  if (!o.started) return { at: 'start' };
  if (!isGuided(run, true)) return NONE;
  const step = currentStep(run)!;
  if (run.phase === 'feedback') return { at: 'continue' };
  switch (gestureOf(step)) {
    case 'touch':
      return canContinue(step.kind, o.letterTouches) ? { at: 'continue' } : { at: 'letter' };
    case 'choose':
      return checksOnTouch(run.level) || run.selected !== step.target ? { at: 'card', card: step.target } : { at: 'check' };
    case 'trace':
      return { at: 'board' };
    case 'game':
      return { at: 'none' };
  }
}

/** On a guided choice, only the card the light shows can be touched. */
export function choiceAllowed(run: LessonRun, tutorial: boolean, choice: string): boolean {
  if (!isGuided(run, tutorial)) return true;
  const step = currentStep(run);
  return !!step && step.target === choice;
}

/**
 * The child touches the card the light shows. Petits: the answer is given at once; Grands: the
 * card is chosen, « Vérifier » comes next (guidedCheck). Any other card: nothing happens.
 * Mastery, attempts and the streak are not changed: the answer was shown, not recognised.
 */
export function guidedTouch(run: LessonRun, choice: string): LessonRun {
  const step = currentStep(run);
  if (!step || run.phase !== 'answer' || !hasChoices(step) || choice !== step.target) return run;
  const chosen = select(run, choice);
  return checksOnTouch(run.level) ? guidedCheck(chosen) : chosen;
}

/** « Vérifier » on a guided choice: the result banner, always right, nothing recorded. */
export function guidedCheck(run: LessonRun): LessonRun {
  const step = currentStep(run);
  if (!step || run.phase !== 'answer' || !hasChoices(step) || run.selected !== step.target) return run;
  return {
    ...run,
    phase: 'feedback',
    lastCorrect: true,
    resolved: run.resolved.includes(step.origin) ? run.resolved : [...run.resolved, step.origin],
  };
}

/**
 * What Nour adds (Petits only, who cannot read) when an exercise of the tutorial appears:
 * « Touche là où la lumière te montre. » on the first guided exercise, « À toi maintenant ! »
 * on the first free one.
 */
export function tutorialLines(run: LessonRun, tutorial: boolean, level: Level): ('tuto.touch_light' | 'tuto.your_turn')[] {
  if (!tutorial || level !== 'petits' || run.phase === 'done') return [];
  const guided = guidedIndices(run.steps);
  if (run.index === guided[0]) return ['tuto.touch_light'];
  const firstFree = run.steps.findIndex((s, i) => s.retry === 0 && !guided.includes(i));
  return run.index === firstFree ? ['tuto.your_turn'] : [];
}

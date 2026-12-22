// Recognition exercises (A12): what makes each one a real, distinct exercise on screen.
// Pure TypeScript, no React Native: the lesson components only draw what these functions say.
//
// - Discover a letter: the child touches the big letter (hears it) before « Continuer »:
//   an active first contact instead of a screen to skip.
// - Find by the dots: the letters of a family share one body and differ only by their dots.
//   The dots are drawn in their own colour everywhere in this exercise; while the child does
//   not know the letter well yet (or after a mistake), a clue shows the body with the dots to
//   find. The clue fades once the letter is known (scaffolding that decreases, SPEC §2).
// - Match the forms: the joined form, with where it sits in a word (Grands read it), and after
//   the answer the forms of the letter side by side.
// - Listen and touch / letter-sound pair: unchanged rules (lesson.ts), own headings.
//
// Pedagogical values here (CLUE_FADE, one touch to discover) are « à valider ».

import type { ExerciseKind } from './curriculum';
import { form, getLetter, type DotPosition, type Position } from './letters';
import { skill, type Learner } from './mastery';
import { isMadd, isShadda, isSukun, isSyllableId, isTanwin, parseSyllable } from './syllables';

/**
 * The body of a letter without its dots, as the Unicode "dotless" letter of the same shape.
 * Same advance width as the letter in Noto Naskh Arabic (checked with fontTools), so the two
 * can be drawn on top of each other to colour the dots only (components/DottedLetter).
 * These are single letters for learning shapes, never Quran text.
 */
const SKELETON: Readonly<Record<string, string>> = {
  ba: 'ٮ', // ٮ
  ta: 'ٮ',
  tha: 'ٮ',
  nun: 'ں', // ں
  ya: 'ى', // ى
  jim: 'ح', // ح
  kha: 'ح',
  dhal: 'د', // د
  zay: 'ر', // ر
  shin: 'س', // س
  dad: 'ص', // ص
  zaa: 'ط', // ط
  ghayn: 'ع', // ع
  fa: 'ڡ', // ڡ
  qaf: 'ٯ', // ٯ
};

/** The dotless body of an isolated letter, or undefined for a letter without dots. */
export function skeletonOf(letterId: string): string | undefined {
  return SKELETON[letterId];
}

export type Dots = { count: number; position: DotPosition };

export function dotsOf(letterId: string): Dots {
  const l = getLetter(letterId);
  return { count: l.dots, position: l.dotPosition };
}

/** Key of the short written description of the dots (fr.recognition.dots). */
export type DotsKey = 'none' | `${1 | 2 | 3}-${'above' | 'below'}`;

export function dotsKey(letterId: string): DotsKey {
  const { count, position } = dotsOf(letterId);
  if (count === 0 || position === 'none') return 'none';
  return `${count as 1 | 2 | 3}-${position}`;
}

/** True when the letter has dots to colour. */
export function hasDots(letterId: string): boolean {
  return skeletonOf(letterId) !== undefined;
}

/** Below this recognition level the find-by-dots clue is shown (« à valider »). */
export const CLUE_FADE = 0.6;

type StepLike = { kind: ExerciseKind; target: string; retry?: number; skills: readonly string[]; fromMemory?: boolean; guided?: boolean };

/**
 * Whether the find-by-dots clue (body + dots to find) is shown: while the letter is not well
 * known yet, and always when the exercise comes back after a mistake.
 */
export function showDotsClue(step: StepLike, learner: Learner): boolean {
  if (step.kind !== 'find-by-dots') return false;
  if ((step.retry ?? 0) > 0) return true;
  const id = step.skills.find((s) => s.endsWith(':recognize')) ?? `${step.target}:recognize`;
  return skill(learner, id).p < CLUE_FADE;
}

/** The written heading of an exercise (fr.lessonScreen.heading key). */
export function headingKey(step: StepLike, clue: boolean): string {
  // Without its clue, find-by-dots is a listening exercise among look-alikes.
  if (step.kind === 'find-by-dots' && !clue) return 'listen-tap';
  // A64: « Écris-la de mémoire ».
  if (step.kind === 'trace' && step.fromMemory) return 'trace-memory';
  // A41: the first reading of a verse is guided by Nour's light.
  if (step.kind === 'read-verse' && step.guided) return 'read-verse-guided';
  // A40d: a tanwin is not « a vowel »: « Écoute le tanwin ».
  if (step.kind === 'discover-vowel' && isSyllableId(step.target) && isTanwin(parseSyllable(step.target).vowel)) return 'discover-tanwin';
  // A40e: « Écoute le son long ».
  if (step.kind === 'discover-vowel' && isSyllableId(step.target) && isMadd(parseSyllable(step.target).vowel)) return 'discover-madd';
  // A40f: « Écoute le soukoun ».
  if (step.kind === 'discover-vowel' && isSyllableId(step.target) && isSukun(parseSyllable(step.target).vowel)) return 'discover-sukun';
  // A40g: « Écoute la chadda ».
  if (step.kind === 'discover-vowel' && isSyllableId(step.target) && isShadda(parseSyllable(step.target).vowel)) return 'discover-shadda';
  return step.kind;
}

/** Whether the letters of this exercise are drawn with coloured dots (cards, answer, discover). */
export function colourDots(kind: ExerciseKind): boolean {
  return kind === 'find-by-dots' || kind === 'discover';
}

/** Touches of the big letter needed on the discover screen before « Continuer » (« à valider »). */
export const DISCOVER_TOUCHES = 1;

/** Whether « Continuer » can be pressed on an exercise without an answer. */
export function canContinue(kind: ExerciseKind, letterTouches: number): boolean {
  // A40b, A40c: an opening, or the syllables of a new vowel, are touched (heard) once too before going on.
  return (kind !== 'discover' && kind !== 'discover-opening' && kind !== 'discover-vowel') || letterTouches >= DISCOVER_TOUCHES;
}

/**
 * After a mistake in find-by-dots, what the feedback banner explains: the dots of the right
 * letter (and of the one touched, when they differ). Undefined for other kinds or right answers.
 */
export function dotsHint(kind: ExerciseKind, expected: string, given: string | undefined): { expected: DotsKey; given?: DotsKey } | undefined {
  if (kind !== 'find-by-dots' || given === undefined || given === expected) return undefined;
  const e = dotsKey(expected);
  const g = dotsKey(given);
  return g === e ? { expected: e } : { expected: e, given: g };
}

/** The forms shown under a match-forms exercise once answered: each distinct form, the asked one marked. */
export function formsStrip(letterId: string, asked: Position): { pos: Position; text: string; asked: boolean }[] {
  const l = getLetter(letterId);
  const positions: Position[] = l.joinsNext ? ['isolated', 'initial', 'medial', 'final'] : ['isolated', 'final'];
  return positions.map((pos) => ({ pos, text: form(l, pos), asked: pos === asked }));
}

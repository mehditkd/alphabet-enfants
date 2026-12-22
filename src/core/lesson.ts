// The lesson engine (A11): runs the exercises of one lesson for one child, one after the
// other, as an immutable state machine. Pure TypeScript, no React Native: the lesson screen
// (src/app/lecon/[id].tsx) only draws the current state and calls these functions.
//
// Flow of an exercise with choices:  answer ──select──▶ answer(selected) ──check──▶ feedback ──next──▶ …
// Exercises without an answer (discover…) go straight from `answer` to the next one.
//
// - Every answer updates the child's mastery (mastery.ts `record`), with the confusion
//   when the child chose another letter.
// - A mistake is asked again at the end of the lesson (new order of the choices), at most
//   MAX_RETRIES times, so the child always finishes on something they got right if possible.
// - Stars come from first-try answers only; finishing a lesson always gives at least one star.
//
// Pedagogical choices here (retries, stars, Petits answer with a single touch) are « à valider ».

import {
  planLesson,
  seededRandom,
  type ExerciseKind,
  type ExercisePlan,
  type Lesson,
  type Level,
} from './curriculum';
import { GAME_KINDS, SPEAKING_KINDS, isGame } from './games';
import { getLetter } from './letters';
import { getOpening } from './openings';
import { record, type Learner } from './mastery';
import { letterHeard, letterName, phrase, randomGentle, randomPraise, withLetter } from './phrases';
import { parseSyllable, syllableSpeech } from './syllables';
import type { Utterance } from './voice';

/**
 * Exercise kinds the lesson screen can show (all of them since A40a2 `assemble`; a kind left out
 * here is skipped by the lesson). `trace` arrived with A14.
 */
export const SUPPORTED_KINDS: ReadonlySet<ExerciseKind> = new Set<ExerciseKind>([
  'discover',
  'assemble',
  'trace',
  'listen-tap',
  'find-by-dots',
  'sound-pair',
  'discover-forms',
  'match-forms',
  'find-in-word',
  'discover-opening',
  'read-opening',
  'find-opening',
  'discover-vowel',
  'listen-syllable',
  'read-syllable',
  'read-verse',
  'order-verse',
  ...GAME_KINDS,
]);

/** How many times a missed exercise comes back at the end of the lesson. */
export const MAX_RETRIES = 2;

/** A right answers streak of this length makes the progress bar gold and Nour cheer. */
export const STREAK_CHEER = 3;

export type Step = ExercisePlan & {
  /** Index of the original exercise in the lesson (shared by its retries). */
  origin: number;
  /** 0 for the first time, 1+ for a retry at the end of the lesson. */
  retry: number;
  /** Unique key for the screen (React key). */
  key: string;
};

export type Phase = 'answer' | 'feedback' | 'done';

export type Attempt = { origin: number; retry: number; given: string; expected: string; correct: boolean; at: number };

export type LessonRun = {
  lessonId: string;
  level: Level;
  /** Steps to play, in order. Grows when a mistake is queued again. */
  steps: readonly Step[];
  index: number;
  phase: Phase;
  /** The card touched, waiting for "Vérifier" (or already checked in `feedback`). */
  selected?: string;
  /** Result of the last check (valid in `feedback`). */
  lastCorrect?: boolean;
  learner: Learner;
  /** Original exercises finished (right answer, no answer needed, or retries used up). */
  resolved: readonly number[];
  attempts: readonly Attempt[];
  /** Consecutive right answers. */
  correctStreak: number;
  startedAt: number;
  /** Skills updated during the lesson (to save only those). */
  touched: readonly string[];
  /** Seed for the order of the choices of retried exercises (deterministic in tests). */
  seed: number;
};

export type StartOptions = {
  rnd?: () => number;
  /** Kinds the screen can show (default SUPPORTED_KINDS). */
  supported?: ReadonlySet<ExerciseKind>;
};

/** Plans the lesson for this child and returns the first state. */
export function startLesson(lesson: Lesson, level: Level, learner: Learner, now: number, opts: StartOptions = {}): LessonRun {
  const rnd = opts.rnd ?? Math.random;
  const supported = opts.supported ?? SUPPORTED_KINDS;
  const plans = planLesson(lesson, level, rnd, learner).filter((p) => supported.has(p.kind));
  const steps: Step[] = plans.map((p, i) => ({ ...p, origin: i, retry: 0, key: `${p.id}#0` }));
  return {
    lessonId: lesson.id,
    level,
    steps,
    index: 0,
    phase: steps.length ? 'answer' : 'done',
    learner,
    resolved: [],
    attempts: [],
    correctStreak: 0,
    startedAt: now,
    touched: [],
    seed: Math.floor(rnd() * 2 ** 31),
  };
}

export function currentStep(run: LessonRun): Step | undefined {
  return run.phase === 'done' ? undefined : run.steps[run.index];
}

/** True when the step asks the child to choose a card. */
export function hasChoices(step: Step): boolean {
  return step.choices.length > 0;
}

/** Petits answer with a single touch; Grands touch a card, then "Vérifier" (they can change their mind). */
export function checksOnTouch(level: Level): boolean {
  return level === 'petits';
}

/** The child touches a card. Ignored outside the answer phase or for an unknown choice. */
export function select(run: LessonRun, choice: string): LessonRun {
  const step = currentStep(run);
  if (!step || run.phase !== 'answer' || !step.choices.includes(choice)) return run;
  return { ...run, selected: choice };
}

/** Checks the selected card: updates mastery, queues the exercise again if missed. */
export function check(run: LessonRun, now: number): LessonRun {
  const step = currentStep(run);
  if (!step || run.phase !== 'answer' || !hasChoices(step) || run.selected === undefined) return run;
  const given = run.selected;
  const correct = given === step.target;
  let learner = run.learner;
  for (const s of step.skills) learner = record(learner, s, correct, now, given, step.target);
  let steps = run.steps;
  let resolved = run.resolved;
  if (correct || step.retry >= MAX_RETRIES) {
    resolved = addOnce(resolved, step.origin);
  } else {
    const rnd = seededRandom(run.seed + run.attempts.length + 1);
    const again: Step = { ...step, choices: reshuffle(step.choices, rnd), retry: step.retry + 1, key: `${step.id}#${step.retry + 1}` };
    steps = [...steps, again];
  }
  return {
    ...run,
    phase: 'feedback',
    lastCorrect: correct,
    learner,
    steps,
    resolved,
    attempts: [...run.attempts, { origin: step.origin, retry: step.retry, given, expected: step.target, correct, at: now }],
    correctStreak: correct ? run.correctStreak + 1 : 0,
    touched: [...new Set([...run.touched, ...step.skills])],
  };
}

/**
 * A14: the child has finished writing the letter of a `trace` step. `alone` = written without
 * Nour's demonstration (src/core/tracing.ts tracedAlone): it counts as a right answer for
 * mastery, the streak and the stars. A tracing is never asked again at the end of the lesson:
 * the child already wrote the whole letter, with help if needed (« à valider »).
 */
export function traceDone(run: LessonRun, alone: boolean, now: number): LessonRun {
  const step = currentStep(run);
  if (!step || run.phase !== 'answer' || step.kind !== 'trace') return run;
  let learner = run.learner;
  for (const s of step.skills) learner = record(learner, s, alone, now);
  return {
    ...run,
    phase: 'feedback',
    lastCorrect: alone,
    learner,
    resolved: addOnce(run.resolved, step.origin),
    attempts: [...run.attempts, { origin: step.origin, retry: step.retry, given: alone ? step.target : TRACE_HELPED, expected: step.target, correct: alone, at: now }],
    correctStreak: alone ? run.correctStreak + 1 : 0,
    touched: [...new Set([...run.touched, ...step.skills])],
  };
}

/**
 * A40a2: the child has assembled the whole chain. `missed` = letters of the chain for which a
 * wrong card was touched first (assemble.ts missedLetters): their « forms » skill is recorded as
 * not yet known, the others as known. Right (stars, streak) only without any wrong touch. Like a
 * tracing, it is not asked again at the end: the child already built the whole chain.
 */
export function assembleDone(run: LessonRun, missed: readonly string[], now: number): LessonRun {
  const step = currentStep(run);
  if (!step || run.phase !== 'answer' || step.kind !== 'assemble') return run;
  const letters = step.letters ?? [step.target];
  let learner = run.learner;
  for (const id of [...new Set(letters)]) {
    const skill = step.skills.find((s) => s.startsWith(`${id}:`));
    if (skill) learner = record(learner, skill, !missed.includes(id), now);
  }
  const alone = missed.length === 0;
  return {
    ...run,
    phase: 'feedback',
    lastCorrect: alone,
    learner,
    resolved: addOnce(run.resolved, step.origin),
    attempts: [...run.attempts, { origin: step.origin, retry: step.retry, given: alone ? step.target : ASSEMBLE_MISSED, expected: step.target, correct: alone, at: now }],
    correctStreak: alone ? run.correctStreak + 1 : 0,
    touched: [...new Set([...run.touched, ...step.skills])],
  };
}

/**
 * A41: the child has read (or put in order) the whole verse. `missed` = how many words were
 * touched out of order first (verses.ts). The guided first reading records nothing (no skill):
 * Nour showed every word. Otherwise the verse skill is known only without any wrong touch. Like a
 * chain, it is not asked again at the end: the child already went through the whole verse.
 */
export function verseDone(run: LessonRun, missed: number, now: number): LessonRun {
  const step = currentStep(run);
  if (!step || run.phase !== 'answer' || !isVerseWork(step.kind)) return run;
  const alone = missed === 0;
  let learner = run.learner;
  for (const sk of step.skills) learner = record(learner, sk, alone, now);
  if (step.skills.length === 0) {
    // Guided reading: like a discovery, nothing is counted (no attempt, no stars lost).
    return { ...run, phase: 'feedback', lastCorrect: true, resolved: addOnce(run.resolved, step.origin) };
  }
  return {
    ...run,
    phase: 'feedback',
    lastCorrect: alone,
    learner,
    resolved: addOnce(run.resolved, step.origin),
    attempts: [...run.attempts, { origin: step.origin, retry: step.retry, given: alone ? step.target : ASSEMBLE_MISSED, expected: step.target, correct: alone, at: now }],
    correctStreak: alone ? run.correctStreak + 1 : 0,
    touched: [...new Set([...run.touched, ...step.skills])],
  };
}

/**
 * A61: the child has finished a game (games.ts). `missed` = letters the child got wrong at least
 * once (empty = right the first time). A game is never asked again: the child played it to the
 * end. `scored: false` (speaking without an adult checking): nothing is recorded, it is practice.
 */
export function gameDone(run: LessonRun, outcome: { missed: readonly string[]; scored?: boolean }, now: number): LessonRun {
  const step = currentStep(run);
  if (!step || run.phase !== 'answer' || !isGame(step.kind)) return run;
  const scored = outcome.scored ?? true;
  const alone = outcome.missed.length === 0;
  if (!scored) {
    return { ...run, phase: 'feedback', lastCorrect: true, resolved: addOnce(run.resolved, step.origin) };
  }
  let learner = run.learner;
  for (const s of step.skills) learner = record(learner, s, alone, now, outcome.missed[0], step.target);
  // Memory / same-diff: each letter met is recorded too (its sound skill).
  if (step.kind === 'memory' || step.kind === 'same-diff' || step.kind === 'match') {
    for (const id of new Set(step.letters ?? [])) {
      if (id === step.target) continue;
      learner = record(learner, `${id}:${step.kind === 'memory' ? 'recognize' : 'sound'}`, !outcome.missed.includes(id), now);
    }
  }
  return {
    ...run,
    phase: 'feedback',
    lastCorrect: alone,
    learner,
    resolved: addOnce(run.resolved, step.origin),
    attempts: [...run.attempts, { origin: step.origin, retry: step.retry, given: alone ? step.target : GAME_MISSED, expected: step.target, correct: alone, at: now }],
    correctStreak: alone ? run.correctStreak + 1 : 0,
    touched: [...new Set([...run.touched, ...step.skills])],
  };
}

/** `given` of the attempt of a game finished after a mistake. */
export const GAME_MISSED = '(game-missed)';

/** `given` of the attempt of a chain assembled after a wrong card. */
export const ASSEMBLE_MISSED = '(missed)';

/** `given` of the attempt of a tracing finished with Nour's help. */
export const TRACE_HELPED = '(help)';

/** Select + check in one go (Petits). */
export function answer(run: LessonRun, choice: string, now: number): LessonRun {
  return check(select(run, choice), now);
}

/** "Continuer": after the feedback, or on an exercise without an answer. */
export function next(run: LessonRun): LessonRun {
  const step = currentStep(run);
  if (!step) return run;
  if (run.phase === 'answer' && hasChoices(step)) return run; // must answer first
  if (run.phase === 'answer' && step.kind === 'trace') return run; // must write the letter first
  if (run.phase === 'answer' && step.kind === 'assemble') return run; // must build the chain first
  if (run.phase === 'answer' && isVerseWork(step.kind)) return run; // must read (or order) the verse first
  if (run.phase === 'answer' && isGame(step.kind)) return run; // must play the game first
  const resolved = hasChoices(step) ? run.resolved : addOnce(run.resolved, step.origin);
  const index = run.index + 1;
  return {
    ...run,
    resolved,
    index,
    phase: index >= run.steps.length ? 'done' : 'answer',
    selected: undefined,
    lastCorrect: undefined,
  };
}

/** Progress bar: original exercises finished out of all of them (retries do not add steps). */
export function progress(run: LessonRun): { done: number; total: number } {
  const total = run.steps.filter((s) => s.retry === 0).length;
  return { done: run.phase === 'done' ? total : run.resolved.length, total };
}

/** True when the step being shown is a mistake asked again. */
export function isRetry(run: LessonRun): boolean {
  return (currentStep(run)?.retry ?? 0) > 0;
}

/** True when this is the first retried step (Nour says "on revoit…"). */
export function isFirstRetry(run: LessonRun): boolean {
  const step = currentStep(run);
  return !!step && step.retry > 0 && run.steps.findIndex((s) => s.retry > 0) === run.index;
}

/** Stars for a finished lesson: 3 from 90 % right the first time, 2 from 70 %, otherwise 1. */
export function starsFor(firstTryCorrect: number, answerable: number): 1 | 2 | 3 {
  if (answerable <= 0) return 3;
  const r = firstTryCorrect / answerable;
  return r >= 0.9 ? 3 : r >= 0.7 ? 2 : 1;
}

export type RunResult = {
  lessonId: string;
  stars: 1 | 2 | 3;
  /** Right the first time. */
  correct: number;
  /** Exercises with an answer (first time only). */
  total: number;
  durationMs: number;
  /** Skills to save (saveLearner onlySkills). */
  skills: readonly string[];
};

export function result(run: LessonRun, now: number): RunResult {
  const first = run.attempts.filter((a) => a.retry === 0);
  const correct = first.filter((a) => a.correct).length;
  return {
    lessonId: run.lessonId,
    stars: starsFor(correct, first.length),
    correct,
    total: first.length,
    durationMs: Math.max(0, now - run.startedAt),
    skills: run.touched,
  };
}

// ---------------------------------------------------------------------------------------------
// What Nour says. Letters and sounds come from letters.ts through phrases.ts.

/** The instruction said when an exercise appears (and again with the speaker button). */
export function instructionFor(step: Step): Utterance[] {
  const t = step.target;
  switch (step.kind) {
    case 'discover':
      return [phrase('instr.discover'), letterName(t), phrase('instr.repeat_after'), letterHeard(t)];
    case 'discover-forms':
      return [phrase('instr.forms'), letterName(t)];
    case 'listen-tap':
    case 'find-by-dots':
      return withLetter('instr.touch_letter', t);
    case 'sound-pair':
      return [phrase('instr.match_sound'), letterHeard(t)];
    case 'match-forms':
      return [phrase('instr.which_letter')];
    case 'find-in-word':
      return [phrase('instr.letter_in_word')];
    case 'trace':
      // A64: written from memory, the letter is named only (no « trace the model »).
      return step.fromMemory ? withLetter('instr.trace_memory', t) : withLetter('instr.trace', t);
    // A40a2: the letters of the chain are named in reading order (the child hears and sees them).
    case 'assemble':
      return [phrase('instr.assemble'), ...(step.letters ?? [t]).map((id) => letterName(id))];
    // A40b: the letters of an opening are said by their names, one after the other (« à valider »).
    case 'discover-opening':
      return [phrase('instr.opening'), ...openingNames(t)];
    case 'read-opening':
      return [phrase('instr.read_opening')]; // nothing in Arabic: saying it would give the answer
    case 'find-opening':
      return [phrase('instr.find_opening'), ...openingNames(t)];
    // A40c: the vowel is named in French (« La fatha, le petit trait au-dessus, fait a »), then
    // the syllable is said. Reading says nothing in Arabic: it would give the answer.
    case 'discover-vowel':
      return [phrase(`vowel.${parseSyllable(t).vowel}`), syllableSpeech(t)];
    case 'listen-syllable':
      return [phrase('instr.touch_syllable'), syllableSpeech(t)];
    case 'read-syllable':
      return [phrase('instr.read_syllable')];
    // A61 — games and speaking. Nothing that gives the answer away is said (yes-no names the
    // letter to look for, never the one shown).
    case 'hunt':
      return withLetter('instr.hunt', t);
    case 'yes-no':
      return withLetter('instr.yes_no', t);
    case 'memory':
      return [phrase('instr.memory')];
    case 'odd-one-out':
      return [phrase('instr.odd')];
    case 'same-diff':
      return [phrase('instr.same_diff'), ...(step.letters ?? [t, t]).map((id) => letterHeard(id))];
    case 'dots':
      return withLetter('instr.dots', t);
    case 'flash':
      return [phrase('instr.flash')];
    case 'repeat':
      return [phrase('instr.repeat'), letterHeard(t)];
    case 'say-sound':
      return [phrase('instr.say_sound')];
    case 'match':
      return [phrase('instr.match')];
    case 'name-choice':
      return [phrase('instr.name_choice')];
    // A41: nothing in Arabic — the verse is read by the child (no recitation audio yet).
    case 'read-verse':
      return [phrase(step.guided ? 'instr.read_verse_guided' : 'instr.read_verse')];
    case 'order-verse':
      return [phrase('instr.order_verse')];
  }
}

/** A40b: the names of the letters of an opening, in reading order. */
export function openingNames(openingId: string): Utterance[] {
  return getOpening(openingId).letters.map(letterName);
}

// --- A08: less voice (Mehdi's feedback, « comme Duolingo ») ---------------------------------
// The voice says the Arabic content (letter, sound). French instructions are spoken only to
// Petits (who cannot read), and only the first few times they meet an exercise kind; Grands
// read them. The speaker button always replays the full instruction.

/** How many lessons a Petit hears the spoken instruction of a new exercise kind. */
export const SPOKEN_INSTRUCTION_TIMES = 2;

/** The Arabic part of an instruction: what the child must hear to answer. */
export function contentFor(step: Step): Utterance[] {
  return instructionFor(step).filter((u) => u.lang === 'ar');
}

/**
 * What is said automatically when an exercise appears. `heardCount` = in how many earlier
 * lessons this child already heard the instruction of this exercise kind.
 */
export function autoPrompt(step: Step, level: Level, heardCount: number): Utterance[] {
  const spoken = level === 'petits' && heardCount < SPOKEN_INSTRUCTION_TIMES;
  return spoken ? instructionFor(step) : contentFor(step);
}

export type AnswerSound = 'correct' | 'wrong' | 'streak';

/** The sound after an answer: a bigger one every STREAK_CHEER right answers in a row. */
export function answerSound(run: LessonRun): AnswerSound | undefined {
  if (run.phase !== 'feedback') return undefined;
  // A finished tracing (or assembled chain) always sounds right: the child did it all, with help or not.
  if (!run.lastCorrect) return isFinishedWork(currentStep(run)?.kind) ? 'correct' : 'wrong';
  return run.correctStreak > 0 && run.correctStreak % STREAK_CHEER === 0 ? 'streak' : 'correct';
}

/** Exercises the child finishes whatever happens (no wrong answer at the end): tracing, assembling. */
export function isFinishedWork(kind: ExerciseKind | undefined): boolean {
  return kind === 'trace' || kind === 'assemble' || isVerseWork(kind) || (kind !== undefined && isGame(kind));
}

/** A41: reading a verse word by word, or putting its words in order (finished like a chain). */
export function isVerseWork(kind: ExerciseKind | undefined): boolean {
  return kind === 'read-verse' || kind === 'order-verse';
}

/** A61: a speaking exercise (the child says the sound into the microphone). */
export function isSpeaking(kind: ExerciseKind | undefined): boolean {
  return kind !== undefined && SPEAKING_KINDS.has(kind);
}

/** After a mistake, only the right answer is said (in Arabic), never a comment. */
export function afterAnswerSpeech(run: LessonRun): Utterance[] {
  const step = currentStep(run);
  if (!step || run.phase !== 'feedback' || run.lastCorrect) return [];
  // A40a2: each letter was said when placed; the finished chain needs no correction.
  if (step.kind === 'assemble' || isVerseWork(step.kind) || isGame(step.kind)) return [];
  return answerSpeechAll(step);
}

/** The right answer as said after a mistake: the letters of the opening for section 3 (A40b). */
export function answerSpeechAll(step: Step): Utterance[] {
  return step.kind === 'read-opening' || step.kind === 'find-opening' ? openingNames(step.target) : [answerSpeech(step)];
}

/** What the right answer sounds like (said after a mistake, and when a card is touched). */
export function answerSpeech(step: Step, letterId = step.target): Utterance {
  if (step.kind === 'listen-syllable' || step.kind === 'read-syllable' || step.kind === 'discover-vowel') return syllableSpeech(letterId);
  return step.kind === 'sound-pair' ? letterHeard(letterId) : letterName(letterId);
}

/**
 * Feedback after a check: praise (never twice the same in a row, a bigger one on a streak),
 * or a calm correction followed by the right answer. `lastId` = id of the previous praise.
 */
export function feedbackSpeech(run: LessonRun, rnd: () => number = Math.random, lastId?: string): Utterance[] {
  const step = currentStep(run);
  if (!step || run.phase !== 'feedback') return [];
  if (isGame(step.kind)) return [randomPraise(rnd, lastId)]; // A61: the game was played to the end
  // A41: a verse has no « right answer » to say (no recitation yet): a calm word only.
  if (isVerseWork(step.kind) && !run.lastCorrect) return [randomGentle(rnd, lastId)];
  if (run.lastCorrect) {
    if (run.correctStreak > 0 && run.correctStreak % STREAK_CHEER === 0) return [phrase('praise.streak')];
    return [randomPraise(rnd, lastId)];
  }
  return [randomGentle(rnd, lastId), ...answerSpeechAll(step)];
}

/** Said at the end of the lesson. */
export function endSpeech(stars: number): Utterance[] {
  return stars >= 3 ? [phrase('lesson.done'), phrase('lesson.perfect')] : [phrase('lesson.done'), phrase('lesson.stars')];
}

/** The letter (isolated) shown on a card. */
export function cardGlyph(letterId: string): string {
  return getLetter(letterId).char;
}

// ---------------------------------------------------------------------------------------------

function addOnce(xs: readonly number[], x: number): number[] {
  return xs.includes(x) ? [...xs] : [...xs, x];
}

/** New order of the same choices, different from the previous one when possible. */
function reshuffle(choices: readonly string[], rnd: () => number): string[] {
  if (choices.length < 2) return [...choices];
  for (let tries = 0; tries < 6; tries++) {
    const a = [...choices];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    if (a.some((x, i) => x !== choices[i])) return a;
  }
  return [...choices.slice(1), choices[0]];
}

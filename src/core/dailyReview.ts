// A15 — the daily review lesson (« Révision du jour »). Pure TypeScript, no React Native.
//
// Built on the fly for one child from their mastery (mastery.ts):
// - candidates: the letter skills (recognize, sound, trace) of the lessons the child finished,
//   only the ones already practised at least once (a review never teaches something new);
// - `pickPractice` chooses them: overdue reviews first (weakest first, the letters the child
//   confuses first when equally weak), then skills not mastered yet, then — to always fill a
//   short lesson — the ones seen the longest time ago; one skill per letter before a second
//   one, so that a short review covers as many letters as possible;
// - interleaving of confusions: when the child already took letter Y for letter X, an exercise
//   on Y comes right after one on X (contrast), and Y is offered first among the cards
//   (`pickDistractors` puts known confusions first);
// - the same letter never comes twice in a row (spacing inside the lesson).
//
// The review is proposed on the path (top bar) when at least REVIEW_MIN_DUE skills are due
// and it was not done today. Once done, it is recorded like any lesson (id DAILY_REVIEW_ID):
// it counts for the daily goal and the streak.
//
// Pedagogical choices here (sizes, thresholds, one tracing at most for Petits) are « à valider ».

import { allLessons, confusablesKnown, type ExerciseSpec, type Lesson, type Level, type Section, CURRICULUM, skillId } from './curriculum';
import { SPOKEN_INSTRUCTION_TIMES } from './lesson';
import { hasDotsGame } from './games';
import { pickPractice, skill, topConfusions, type Learner } from './mastery';

/** Id of the daily review in the child's progress (lessons_done). Never rename it. */
export const DAILY_REVIEW_ID = 'daily-review';
/** Pseudo unit of the daily review (not on the path). */
export const DAILY_REVIEW_UNIT = 'daily';

/** Exercises in a daily review: about 2 min for Petits, 3–4 min for Grands. */
export const REVIEW_SIZE: Record<Level, number> = { petits: 6, grands: 9 };
/** Tracings at most in a review (writing is slower, especially for Petits). */
export const REVIEW_MAX_TRACES: Record<Level, number> = { petits: 1, grands: 2 };
/** The review is proposed when at least this many skills are due. */
export const REVIEW_MIN_DUE = 2;
/** At least this many letters known, so that there is something to choose between. */
export const REVIEW_MIN_LETTERS = 2;
/** Letters shown on the review card and start screen. */
export const REVIEW_SHOWN_LETTERS = 4;

const REVIEWED_KINDS = new Set(['recognize', 'sound', 'trace']);

const letterOf = (id: string) => id.split(':')[0];
const kindOf = (id: string) => id.split(':')[1];

/** Letters the child has met: the letters known when starting each finished lesson. */
export function knownLetters(done: ReadonlySet<string>, c: readonly Section[] = CURRICULUM): string[] {
  const known = new Set<string>();
  for (const l of allLessons(c)) if (done.has(l.id)) for (const x of l.known) known.add(x);
  return [...known];
}

/** Skills a review can ask: practised at least once, from finished lessons, letters known. */
export function reviewCandidates(learner: Learner, done: ReadonlySet<string>, c: readonly Section[] = CURRICULUM): string[] {
  const known = new Set(knownLetters(done, c));
  const out = new Set<string>();
  for (const l of allLessons(c)) {
    if (!done.has(l.id)) continue;
    for (const e of l.exercises) {
      for (const s of e.skills) {
        if (REVIEWED_KINDS.has(kindOf(s)) && known.has(letterOf(s)) && (learner.skills[s]?.attempts ?? 0) > 0) out.add(s);
      }
    }
  }
  // The listening exercises sometimes ask another letter of the cards (planLesson): those skills
  // are practised too, even if no finished lesson lists them.
  for (const s of Object.keys(learner.skills)) {
    if (REVIEWED_KINDS.has(kindOf(s)) && known.has(letterOf(s)) && learner.skills[s].attempts > 0) out.add(s);
  }
  return [...out].sort();
}

/** Skills due for a review now (dueAt passed). */
export function dueSkills(learner: Learner, candidates: readonly string[], now: number): string[] {
  return candidates.filter((s) => skill(learner, s).dueAt <= now);
}

export type DailyReviewState =
  /** Nothing to review yet (new child, or everything recently practised). */
  | 'none'
  /** A review is waiting. */
  | 'ready'
  /** Already done today. */
  | 'done';

export function dailyReviewState(
  learner: Learner, done: ReadonlySet<string>, now: number, doneToday: boolean, c: readonly Section[] = CURRICULUM,
): DailyReviewState {
  if (doneToday) return 'done';
  if (knownLetters(done, c).length < REVIEW_MIN_LETTERS) return 'none';
  return dueSkills(learner, reviewCandidates(learner, done, c), now).length >= REVIEW_MIN_DUE ? 'ready' : 'none';
}

/**
 * Skills of today's review, most needed first: pickPractice (due, then not mastered), then the
 * ones seen the longest time ago to fill the lesson. At most `REVIEW_MAX_TRACES` tracings.
 */
export function pickReviewSkills(learner: Learner, candidates: readonly string[], level: Level, now: number): string[] {
  const size = REVIEW_SIZE[level];
  // Equally weak: the letters the child confuses come first.
  const confused = (s: string) => -confusionCount(learner, letterOf(s));
  const picked = pickPractice(learner, candidates, now, candidates.length)
    .map((s, i) => ({ s, i, due: skill(learner, s).dueAt <= now, p: skill(learner, s).p }))
    .sort((a, b) => Number(b.due) - Number(a.due) || a.p - b.p || confused(a.s) - confused(b.s) || a.i - b.i)
    .map((x) => x.s);
  const oldest = [...candidates]
    .filter((s) => !picked.includes(s))
    .sort((a, b) => skill(learner, a).lastSeen - skill(learner, b).lastSeen || (a < b ? -1 : 1));
  let traces = 0;
  const out: string[] = [];
  for (const s of byLetterRounds([...picked, ...oldest])) {
    if (out.length >= size) break;
    if (kindOf(s) === 'trace') {
      if (traces >= REVIEW_MAX_TRACES[level]) continue;
      traces++;
    }
    out.push(s);
  }
  return out;
}

/** Times the child took another letter for this one. */
function confusionCount(learner: Learner, letter: string): number {
  let n = 0;
  for (const [k, v] of Object.entries(learner.confusions)) if (k.startsWith(`${letter}>`)) n += v;
  return n;
}

/**
 * Keeps the priority order but takes one skill per letter first, then a second one…: a short
 * review covers more letters instead of three skills of the first one.
 */
export function byLetterRounds(skills: readonly string[]): string[] {
  const round = new Map<string, number>();
  return skills
    .map((s, i) => {
      const r = round.get(letterOf(s)) ?? 0;
      round.set(letterOf(s), r + 1);
      return { s, i, r };
    })
    .sort((a, b) => a.r - b.r || a.i - b.i)
    .map((x) => x.s);
}

function exerciseFor(s: string, known: readonly string[]): ExerciseSpec {
  const letter = letterOf(s);
  switch (kindOf(s)) {
    case 'sound':
      return { kind: 'sound-pair', target: letter, skills: [s] };
    case 'trace':
      return { kind: 'trace', target: letter, skills: [s] };
    default: {
      // Look-alikes known: find it by its dots (interleaving of similar letters).
      const kind = confusablesKnown(letter, known).length > 0 ? 'find-by-dots' : 'listen-tap';
      return { kind, target: letter, skills: [s] };
    }
  }
}

/** No letter twice in a row when it can be avoided (moves the next different one forward). */
export function spreadLetters(list: readonly ExerciseSpec[]): ExerciseSpec[] {
  const rest = [...list];
  const out: ExerciseSpec[] = [];
  while (rest.length) {
    const prev = out[out.length - 1]?.target;
    const i = rest.findIndex((e) => e.target !== prev);
    out.push(...rest.splice(i < 0 ? 0 : i, 1));
  }
  return out;
}

/**
 * Exercises of the review: one per picked skill; after a letter the child confused, an exercise
 * on the letter they took for it (contrast). Tracings are not put first (warm up with a touch).
 */
export function reviewExercises(learner: Learner, picked: readonly string[], known: readonly string[], level: Level): ExerciseSpec[] {
  const size = REVIEW_SIZE[level];
  const list: ExerciseSpec[] = [];
  const contrasted = new Set<string>();
  for (const s of picked) {
    if (list.length >= size) break;
    list.push(exerciseFor(s, known));
    const letter = letterOf(s);
    if (kindOf(s) !== 'recognize' || contrasted.has(letter)) continue;
    const other = topConfusions(learner, letter, 3).find((y) => known.includes(y) && y !== letter);
    if (!other || list.length >= size) continue;
    contrasted.add(letter);
    const partner = skillId(other, 'recognize');
    // Do not ask it twice if it is already planned as such.
    if (picked.includes(partner)) continue;
    list.push(exerciseFor(partner, known));
  }
  const firstTouch = list.findIndex((e) => e.kind !== 'trace');
  if (firstTouch > 0) list.unshift(...list.splice(firstTouch, 1));
  return spreadLetters(list.slice(0, size));
}

/** Letters reviewed, in the order they come (for the card and the start screen). */
export function reviewLetters(exercises: readonly ExerciseSpec[]): string[] {
  return [...new Set(exercises.map((e) => e.target))];
}

/**
 * Today's review for this child, as a lesson the lesson engine can play. Undefined when the
 * child does not know enough letters or has nothing practised yet.
 */
/**
 * A64 « lettres jumelles » (Mehdi, 22/12): the two taught letters the child mixes up most
 * (answered one for the other at least TWIN_MIN times, either way), or undefined.
 */
export const TWIN_MIN = 2;
export function twinPair(learner: Learner, known: readonly string[]): [string, string] | undefined {
  let best: [string, string] | undefined;
  let bestN = TWIN_MIN - 1;
  for (const [k, n] of Object.entries(learner.confusions)) {
    const [a, b] = k.split('>');
    if (!known.includes(a) || !known.includes(b) || a === b) continue;
    const both = n + (learner.confusions[`${b}>${a}`] ?? 0);
    if (both > bestN) {
      bestN = both;
      best = [a, b];
    }
  }
  return best;
}

/** The games that train two twin letters (dots when they differ by their dots, else odd one out). */
export function twinExercises(pair: readonly [string, string]): ExerciseSpec[] {
  const [a, b] = pair;
  const look = (id: string): ExerciseSpec =>
    hasDotsGame(id) ? { kind: 'dots', target: id, skills: [skillId(id, 'recognize')] } : { kind: 'odd-one-out', target: id, skills: [skillId(id, 'recognize')] };
  return [
    look(a),
    { kind: 'listen-tap', target: b, skills: [skillId(b, 'recognize')] },
    look(b),
    { kind: 'sound-pair', target: a, skills: [skillId(a, 'sound')] },
  ];
}

export function buildDailyReview(
  learner: Learner, done: ReadonlySet<string>, level: Level, now: number, title: string, c: readonly Section[] = CURRICULUM,
): Lesson | undefined {
  const known = knownLetters(done, c);
  if (known.length < REVIEW_MIN_LETTERS) return undefined;
  const candidates = reviewCandidates(learner, done, c);
  if (candidates.length === 0) return undefined;
  const twins = twinPair(learner, known);
  const base = reviewExercises(learner, pickReviewSkills(learner, candidates, level, now), known, level);
  // A64: when two letters are mixed up, the review starts with games on these twins.
  const exercises = twins ? [...twinExercises(twins), ...base].slice(0, Math.max(base.length, 6)) : base;
  if (exercises.length === 0) return undefined;
  return {
    id: DAILY_REVIEW_ID,
    unitId: DAILY_REVIEW_UNIT,
    kind: 'review',
    title,
    newLetters: [],
    known,
    exercises,
    focus: reviewLetters(exercises),
    ...(twins ? { twins } : {}),
  };
}

/** Letters to show on the review card of the path (before the lesson is built). */
export function previewLetters(learner: Learner, done: ReadonlySet<string>, level: Level, now: number, c: readonly Section[] = CURRICULUM): string[] {
  const lesson = buildDailyReview(learner, done, level, now, '', c);
  return (lesson?.focus ?? []).slice(0, REVIEW_SHOWN_LETTERS);
}

// --- A51: the sheet must be understood without an adult ---------------------------------------

/** Key of the review sheet in the « spoken instructions » counters (with the exercise kinds). */
export const REVIEW_SHEET_KIND = 'review-sheet';

/**
 * What Nour says when the review sheet opens (A51, reviewer follow-up of A15: the sheet was
 * written only). Like the exercise instructions (A08): only to Petits, who cannot read, only the
 * first SPOKEN_INSTRUCTION_TIMES times, and only when there is something to do. The finished
 * sheet stays silent: Nour celebrating and the gold check say it.
 */
export function reviewSheetSpeech(state: DailyReviewState, level: Level, heardCount: number): 'path.review' | undefined {
  if (state !== 'ready' || level !== 'petits') return undefined;
  return heardCount < SPOKEN_INSTRUCTION_TIMES ? 'path.review' : undefined;
}

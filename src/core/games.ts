// A61 — the mini-games and speaking exercises (Mehdi, 17/12: « c'est toujours la même chose :
// la voix demande Alif, on clique sur Alif »). Pure TypeScript: what each game shows is planned
// here (deterministic with a seeded random), the screens only draw it and report the result.
//
// Rule kept from A60: the letter the child is ASKED for is always a letter already taught.
// Letters not taught yet may appear as wrong answers (Mehdi: « c'était bien d'avoir plusieurs choix »).
//
// Every number here (grid sizes, rounds, durations) is « à valider ».

import type { ExerciseKind, Level } from './curriculum';
import { LETTERS, confusables, getLetter } from './letters';

/** Games: the child plays the whole exercise, then the screen reports one result (gameDone). */
export const GAME_KINDS: ReadonlySet<ExerciseKind> = new Set<ExerciseKind>([
  'hunt', 'yes-no', 'memory', 'odd-one-out', 'same-diff', 'dots', 'flash', 'repeat', 'say-sound', 'match', 'name-choice',
]);

/** Speaking exercises: the child says the sound; not graded unless an adult checks (A61 « mode parent »). */
export const SPEAKING_KINDS: ReadonlySet<ExerciseKind> = new Set<ExerciseKind>(['repeat', 'say-sound']);

export function isGame(kind: ExerciseKind): boolean {
  return GAME_KINDS.has(kind);
}

export type GamePlanInput = {
  kind: ExerciseKind;
  target: string;
  /** Letters taught so far, in teaching order. */
  known: readonly string[];
  level: Level;
  rnd: () => number;
};

/** What a game shows. `letters`: cells, sequence or options; `index`: the odd cell; `deck`: memory cards. */
export type GamePlan = { letters?: string[]; index?: number; deck?: string[] };

const ALL = LETTERS.map((l) => l.id);

export function shuffled<T>(xs: readonly T[], rnd: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Letters to mix with the target: taught ones first (most recent), then others of a different shape. */
export function fillers(target: string, known: readonly string[], n: number, rnd: () => number): string[] {
  const family = new Set(confusables(target).map((l) => l.id));
  const taught = [...known].reverse().filter((x) => x !== target);
  const taughtLook = taught.filter((x) => family.has(x));
  const taughtOther = taught.filter((x) => !family.has(x));
  // Never an unseen look-alike: it would be a trap the child cannot know yet.
  const unseen = shuffled(ALL.filter((x) => !known.includes(x) && !family.has(x) && x !== target), rnd);
  return [...new Set([...taughtLook, ...taughtOther, ...unseen])].slice(0, n);
}

/** A40 sizes: how many cells / rounds per level. */
export const HUNT = { petits: { cells: 6, targets: 2 }, grands: { cells: 9, targets: 3 } } as const;
export const YES_NO = { petits: { rounds: 5, targets: 2 }, grands: { rounds: 6, targets: 3 } } as const;
export const MEMORY_PAIRS = { petits: 3, grands: 4 } as const;
export const MATCH_PAIRS = { petits: 3, grands: 4 } as const;
export const FLASH_SECONDS = 30;
export const FLASH_ROUNDS = 40;

export function planGame(p: GamePlanInput): GamePlan {
  const { kind, target, known, level, rnd } = p;
  switch (kind) {
    case 'hunt': {
      const { cells, targets } = HUNT[level];
      const others = fillers(target, known, 3, rnd);
      const rest = Array.from({ length: cells - targets }, (_, i) => others[i % others.length]);
      return { letters: shuffled([...Array<string>(targets).fill(target), ...rest], rnd) };
    }
    case 'yes-no': {
      const { rounds, targets } = YES_NO[level];
      const others = fillers(target, known, rounds - targets, rnd);
      const seq = shuffled([...Array<string>(targets).fill(target), ...others.slice(0, rounds - targets)], rnd);
      // Never two « oui » in a row at the start: the first card is the target once, to show the idea.
      if (seq[0] !== target) {
        const i = seq.indexOf(target);
        [seq[0], seq[i]] = [seq[i], seq[0]];
      }
      return { letters: seq };
    }
    case 'odd-one-out': {
      const [odd] = fillers(target, known, 1, rnd);
      const index = Math.floor(rnd() * 4);
      const letters = Array<string>(4).fill(target);
      letters[index] = odd;
      return { letters, index };
    }
    case 'same-diff': {
      const others = [...known].reverse().filter((x) => x !== target);
      const same = others.length === 0 || rnd() < 0.5;
      return { letters: same ? [target, target] : shuffled([target, others[0]], rnd) };
    }
    case 'memory': {
      const pairs = memoryLetters(target, known, MEMORY_PAIRS[level]);
      // A64 (Mehdi, 22/12: « le son n'est pas nécessaire, laisse seulement les lettres »): a classic
      // memory, two identical letters per pair, no sound.
      return { letters: pairs, deck: shuffled(pairs.flatMap((id) => [card(id, 'letter'), card(id, 'letter')]), rnd) };
    }
    case 'dots':
      return { letters: shuffled(dotsOptions(target, level === 'petits' ? 3 : 4), rnd) };
    case 'match': {
      // A63 « Relie » — every letter is taught (each one is asked by the voice).
      const pairs = memoryLetters(target, known, MATCH_PAIRS[level]);
      const heard = shuffled(pairs, rnd);
      let column = shuffled(pairs, rnd);
      // Never the same order in both columns (straight lines would give the answer away).
      if (pairs.length > 1 && column.every((x, i) => x === heard[i])) column = [...column.slice(1), column[0]];
      return { letters: heard, deck: column };
    }
    case 'flash':
      return { letters: flashTargets(known, rnd) };
    case 'name-choice':
      // The letter is shown, never named: the child listens to three names and picks.
      return { letters: shuffled([target, ...fillers(target, known, level === 'petits' ? 2 : 3, rnd)], rnd) };
    default:
      return {};
  }
}

// --- memory ---------------------------------------------------------------------------------

export type CardFace = 'letter' | 'sound';
export const card = (id: string, face: CardFace) => `${face}:${id}`;
export function parseCard(c: string): { id: string; face: CardFace } {
  const [face, id] = c.split(':') as [CardFace, string];
  return { id, face };
}
/** Pairs of a memory game: the target and the most recent taught letters (all taught). */
export function memoryLetters(target: string, known: readonly string[], n: number): string[] {
  return [target, ...[...known].reverse().filter((x) => x !== target)].slice(0, n);
}
/** Two different cards showing the same letter (A64: letters only). */
export function isPair(a: string, b: string): boolean {
  return parseCard(a).id === parseCard(b).id;
}

// --- dots -----------------------------------------------------------------------------------

/** Letters of the target's family with a different dot pattern (the target first). */
export function dotsOptions(target: string, n: number): string[] {
  const pattern = (id: string) => `${getLetter(id).dots}-${getLetter(id).dotPosition}`;
  const seen = new Set([pattern(target)]);
  const out = [target];
  for (const l of confusables(target)) {
    if (out.length >= n) break;
    if (seen.has(pattern(l.id)) || l.dots === 0) continue;
    seen.add(pattern(l.id));
    out.push(l.id);
  }
  return out;
}
/** The dots game makes sense when the target has dots and a look-alike with other dots. */
export function hasDotsGame(target: string): boolean {
  return getLetter(target).dots > 0 && dotsOptions(target, 2).length >= 2;
}

// --- flash challenge ------------------------------------------------------------------------

/** Letters asked during a flash challenge: only taught ones, never twice in a row. */
export function flashTargets(known: readonly string[], rnd: () => number): string[] {
  const out: string[] = [];
  for (let i = 0; i < FLASH_ROUNDS; i++) {
    const pool = known.length > 1 ? known.filter((x) => x !== out[out.length - 1]) : known;
    out.push(pool[Math.floor(rnd() * pool.length)]);
  }
  return out;
}
/** The cards of one round: the asked letter and two others. */
export function flashCards(target: string, known: readonly string[], rnd: () => number): string[] {
  return shuffled([target, ...fillers(target, known, 2, rnd)], rnd);
}
/** A flash challenge is a success from this many right answers (« à valider »). */
export const FLASH_GOOD = { petits: 5, grands: 8 } as const;

// --- results --------------------------------------------------------------------------------

/** Hunt: done when every target is found; right without any wrong touch. */
export function huntDone(cells: readonly string[], target: string, found: ReadonlySet<number>): boolean {
  return cells.every((c, i) => c !== target || found.has(i));
}
/** Yes/no: the expected answer of a round. */
export function yesNoAnswer(shown: string, target: string): boolean {
  return shown === target;
}
/** Same/different: the expected answer. */
export function sameDiffAnswer(letters: readonly string[]): 'same' | 'diff' {
  return letters[0] === letters[1] ? 'same' : 'diff';
}

// --- Relie: drawing with the finger (A64) ---------------------------------------------------

export type MatchLayout = { rows: number; rowH: number; gap: number; width: number; speakerW: number };

/** Which cell is under a point of the « Relie » board (coordinates inside the board). */
export function matchHit(x: number, y: number, l: MatchLayout): { side: 'speaker' | 'letter'; index: number } | null {
  const slack = 10; // a child's finger is not precise
  const row = Math.floor((y + l.gap / 2) / (l.rowH + l.gap));
  if (row < 0 || row >= l.rows) return null;
  const top = row * (l.rowH + l.gap);
  if (y < top - slack || y > top + l.rowH + slack) return null;
  if (x >= -slack && x <= l.speakerW + slack) return { side: 'speaker', index: row };
  if (x >= l.width - l.rowH - slack && x <= l.width + slack) return { side: 'letter', index: row };
  return null;
}

// End of unit and end of section celebrations (A22). Pure TypeScript: decides, from the path
// before and after a lesson, whether a unit (or a whole section) has just been finished, and
// what the celebration screen shows and when. The component (src/components/lesson/
// UnitCelebration.tsx) only draws these values.
//
// A unit counts as finished exactly like on the path (path.ts `unitStatus`): all its lessons
// done AND its gate skills mastered, which is also the moment the next unit opens. So the
// celebration and the path always agree: the child sees the next unit open right after.
// Nothing is stored: the transition is computed from the stars and the mastery before and after
// the lesson. A unit is celebrated only the first time the next unit opens (the next unit has no
// finished lesson yet), so a gate that dips and recovers later never celebrates twice.

import { allUnits, CURRICULUM, pathState, type Section, type Unit } from './curriculum';
import type { Learner } from './mastery';
import { unitStatus } from './path';

export type PathSnapshot = {
  /** Best stars per finished lesson (repo.lessonStars); its keys are the finished lessons. */
  stars: ReadonlyMap<string, number>;
  learner: Learner;
};

export type NextStep = {
  unitId: string;
  sectionId: number;
  title: string;
  letters: readonly string[];
  /** The next unit opens a new section (« Partie 3 »). */
  newSection: boolean;
  /** Title of the section it belongs to. */
  sectionTitle: string;
};

export type Celebration = {
  kind: 'unit' | 'section';
  unitId: string;
  sectionId: number;
  unitTitle: string;
  sectionTitle: string;
  /** Number of the unit inside its section (1-based), as on the path banners. */
  unitNumber: number;
  /** Colour index of the unit on the path (same as buildPath's `tint`). */
  tint: number;
  /** Letters learnt: those of the unit, or all the letters of the section (unique, in order). */
  letters: readonly string[];
  /** Stars won in the unit (or the section) and the most that could be won. */
  stars: number;
  maxStars: number;
  /** What opens now; undefined at the very end of what can be played. */
  next?: NextStep;
  /** A41: section 9, the surah the child has just read from start to end. */
  surah?: number;
};

/** `stars` with the lesson just finished (its best stars kept). */
export function withLesson(stars: ReadonlyMap<string, number>, lessonId: string, won: number): Map<string, number> {
  const m = new Map(stars);
  m.set(lessonId, Math.max(m.get(lessonId) ?? 0, Math.max(0, Math.min(3, Math.floor(won)))));
  return m;
}

const playableUnits = (c: readonly Section[]) => allUnits(c).filter((u) => u.lessons.length > 0);

function doneUnits(s: PathSnapshot, c: readonly Section[]): Set<string> {
  const state = pathState(new Set(s.stars.keys()), s.learner, c);
  return new Set(playableUnits(c).filter((u) => unitStatus(u, state, s.learner) === 'done').map((u) => u.id));
}

function sectionDone(section: Section, done: ReadonlySet<string>): boolean {
  const units = section.units.filter((u) => u.lessons.length > 0);
  return units.length > 0 && units.every((u) => done.has(u.id));
}

function starsOf(units: readonly Unit[], stars: ReadonlyMap<string, number>): { stars: number; maxStars: number } {
  const lessons = units.flatMap((u) => u.lessons);
  return {
    stars: lessons.reduce((n, l) => n + Math.max(0, Math.min(3, stars.get(l.id) ?? 0)), 0),
    maxStars: lessons.length * 3,
  };
}

function uniqueLetters(units: readonly Unit[]): string[] {
  const seen = new Set<string>();
  for (const u of units) for (const l of u.letters) seen.add(l);
  return [...seen];
}

/**
 * The celebration to show after a lesson, or null. `before` = path when the lesson started,
 * `after` = with this lesson's stars and the mastery it left. When several units finish at once
 * (rare: a review that masters two gates), the most advanced one is celebrated; a finished
 * section always wins over a unit.
 */
export function celebrationAfter(before: PathSnapshot, after: PathSnapshot, c: readonly Section[] = CURRICULUM): Celebration | null {
  const units = playableUnits(c);
  const was = doneUnits(before, c);
  const now = doneUnits(after, c);
  const fresh = units.filter((u, i) => {
    if (was.has(u.id) || !now.has(u.id)) return false;
    // First time only: the next unit has not been played yet.
    const next = units[i + 1];
    return !next || !next.lessons.some((l) => before.stars.has(l.id));
  });
  if (fresh.length === 0) return null;

  const sectionOf = (u: Unit) => c.find((s) => s.id === u.sectionId)!;
  const finishing = fresh.filter((u) => {
    const s = sectionOf(u);
    return sectionDone(s, now) && !sectionDone(s, was);
  });
  const unit = (finishing.length > 0 ? finishing : fresh)[(finishing.length > 0 ? finishing : fresh).length - 1];
  const section = sectionOf(unit);
  const inSection = section.units.filter((u) => u.lessons.length > 0);
  const kind = finishing.length > 0 ? 'section' : 'unit';
  const shown = kind === 'section' ? inSection : [unit];
  const index = units.findIndex((u) => u.id === unit.id);
  const nextUnit = units[index + 1];
  const nextSection = nextUnit ? sectionOf(nextUnit) : undefined;
  return {
    kind,
    unitId: unit.id,
    sectionId: section.id,
    unitTitle: unit.title,
    sectionTitle: section.title,
    unitNumber: inSection.findIndex((u) => u.id === unit.id) + 1,
    tint: index,
    letters: uniqueLetters(shown),
    ...starsOf(shown, after.stars),
    ...(unit.surah !== undefined ? { surah: unit.surah } : {}),
    ...(nextUnit && nextSection
      ? {
          next: {
            unitId: nextUnit.id,
            sectionId: nextUnit.sectionId,
            title: nextUnit.title,
            letters: nextUnit.letters,
            newSection: nextUnit.sectionId !== unit.sectionId,
            sectionTitle: nextSection.title,
          },
        }
      : {}),
  };
}

// ---------------------------------------------------------------------------------------------
// Screen layout and timeline

/** Letters on the next-step card: a few, the rest would be too small for a child. */
export const NEXT_MAX_LETTERS = 5;

/**
 * Size (dp) of each letter tile: big tiles in one row for a unit (2 to 5 letters), a grid of
 * small tiles for many letters (a whole section, the look-alike unit), always ≥ 40 dp.
 */
export function celebrationTileSize(count: number, screenWidth: number): { size: number; perRow: number } {
  const n = Math.max(1, count);
  // Screen gutters (2 × 16) and the card around the letters (padding and border, 2 × 14).
  const width = Math.min(screenWidth, 640) - 32 - 28;
  const gap = 8;
  const perRow = n <= 5 ? n : n <= 12 ? 6 : 7;
  const max = n <= 2 ? 110 : n <= 5 ? 84 : 56;
  const fit = Math.floor((width - gap * (perRow - 1)) / perRow);
  return { size: Math.max(40, Math.min(max, fit)), perRow };
}

export const CELEBRATION_TIMING = {
  /** The geometric burst and Nour's celebration start at once; the medal pops… */
  medalAt: 150,
  /** …then the first letter lights up… */
  lettersStart: 700,
  /** …each next one after this (shorter for many letters: the wave lasts ≤ lettersWave)… */
  letterStagger: 160,
  lettersWave: 1400,
  /** …the next-step card rises after the last letter… */
  nextAfter: 350,
  /** …and the button comes last. */
  buttonAfter: 300,
} as const;

/** Time between two letters lighting up. */
export function letterStagger(count: number): number {
  const n = Math.max(1, count);
  return Math.min(CELEBRATION_TIMING.letterStagger, Math.floor(CELEBRATION_TIMING.lettersWave / n));
}

/** When the letter at `index` lights up. */
export function letterAt(index: number, count: number, reduceMotion = false): number {
  if (reduceMotion) return 0;
  return CELEBRATION_TIMING.lettersStart + Math.max(0, index) * letterStagger(count);
}

/** When the next-step card rises (after the last letter). */
export function nextAt(count: number, reduceMotion = false): number {
  if (reduceMotion) return 0;
  return letterAt(Math.max(0, count - 1), count) + CELEBRATION_TIMING.nextAfter;
}

/** When « Continuer » appears. Short: always within 4 s, even for 28 letters. */
export function celebrationButtonAt(count: number, hasNext: boolean, reduceMotion = false): number {
  if (reduceMotion) return 0;
  return nextAt(count) + (hasNext ? CELEBRATION_TIMING.buttonAfter : 0);
}

/** Pieces of the geometric burst: angle (deg), distance (fraction of the hero size), shape. */
export type BurstPiece = { angle: number; distance: number; shape: 'star' | 'diamond'; colour: 'gold' | 'tint' | 'light'; delay: number };

/** Evenly spread pieces, alternating shapes and colours; more for a section. */
export function burstPieces(kind: Celebration['kind']): BurstPiece[] {
  const n = kind === 'section' ? 16 : 10;
  const colours: BurstPiece['colour'][] = ['gold', 'tint', 'light'];
  return Array.from({ length: n }, (_, i) => ({
    angle: Math.round((360 * i) / n + (i % 2 === 0 ? 0 : 360 / n / 3)),
    distance: i % 2 === 0 ? 0.62 : 0.48,
    shape: i % 2 === 0 ? 'star' : 'diamond',
    colour: colours[i % colours.length],
    delay: (i % 3) * 60,
  }));
}

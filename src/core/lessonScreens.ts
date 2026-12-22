// Start and end screens of a lesson (A09c, « comme Duolingo »). Pure TypeScript: what the
// start screen shows, how the end screen counts its points up, and when each thing appears.
// The components (src/components/lesson/LessonIntro.tsx, LessonEnd.tsx) only draw these values.
// "Réduire les animations" collapses the whole timeline to zero: everything is there at once.

import { getLetter } from './letters';
import { fr } from '../i18n/fr';
import { getUnit, type Lesson, type LessonKind, type Section, CURRICULUM } from './curriculum';
import type { RunResult } from './lesson';
import { formsStrip } from './recognition';

// ---------------------------------------------------------------------------------------------
// Start screen

export type LessonIntro = {
  /** A61: one line of Nour's story for this unit (section 1), « à valider ». */
  story?: string;
  kind: LessonKind;
  /** "Partie 1" etc. (section number); 0 for the daily review (not on the path). */
  sectionId: number;
  /** Title of the unit, e.g. "Alif · Ba". */
  unitTitle: string;
  /** Title of the lesson, e.g. "Découvre Alif". */
  title: string;
  /** Letters shown big in the middle: the new letter(s), or the letters practised. */
  letters: readonly string[];
  /** True when the letters are met for the first time (gold "NOUVEAU" tiles). */
  isNew: boolean;
  /** Number of exercises (one dot each). */
  exercises: number;
  /** First lesson of the app. */
  tutorial: boolean;
  /** Section 2 (A40a): the forms of the letter of the lesson, shown instead of letter tiles. */
  forms?: readonly string[];
  /** Section 3 (A40b): the openings of the lesson (ids), shown instead of letter tiles. */
  openings?: readonly string[];
  /** Section 4 (A40c): the syllables of the lesson (ids "ba.kasra"), shown instead of letter tiles. */
  syllables?: readonly string[];
  /** Section 9 (A41): the surah and the verses read (ids "1:2"), shown instead of letter tiles. */
  surah?: number;
  verses?: readonly string[];
};

/** At most this many letter tiles on the start screen (more would be too small for a child). */
export const INTRO_MAX_LETTERS = 4;

/**
 * What the start screen shows. A "learn" lesson shows its new letter(s); a practice or review
 * lesson shows the letters of its unit (those the child will meet), never more than
 * INTRO_MAX_LETTERS, the most recent first being the least useful: we keep the unit order.
 */
export function lessonIntro(lesson: Lesson, exercises: number, c: readonly Section[] = CURRICULUM): LessonIntro {
  // The daily review (A15) is not on the path: no unit, its own letters.
  const unit = lesson.focus ? undefined : getUnit(lesson.unitId, c);
  const isNew = lesson.newLetters.length > 0;
  const pool = isNew ? lesson.newLetters : lesson.focus ?? (unit && unit.letters.length > 0 ? unit.letters : lesson.known);
  return {
    kind: lesson.kind,
    sectionId: unit?.sectionId ?? 0,
    unitTitle: unit?.title ?? lesson.title,
    title: lesson.title,
    letters: pool.slice(0, INTRO_MAX_LETTERS),
    isNew,
    exercises: Math.max(0, Math.floor(exercises)),
    tutorial: !!lesson.tutorial,
    ...(storyOf(unit?.id) ? { story: storyOf(unit?.id) } : {}),
    ...(lesson.twins ? { story: fr.story.twins(getLetter(lesson.twins[0]).nameFr, getLetter(lesson.twins[1]).nameFr) } : {}),
    ...(lesson.formsOf ? { letters: [lesson.formsOf], forms: formsStrip(lesson.formsOf, 'isolated').map((f) => f.text) } : {}),
    ...(lesson.openings?.length ? { openings: lesson.openings.slice(0, INTRO_MAX_LETTERS) } : {}),
    ...(lesson.syllables?.length ? { syllables: lesson.syllables.slice(0, INTRO_MAX_LETTERS), isNew: lesson.kind === 'learn' } : {}),
    ...(lesson.verses?.length && unit?.surah ? { letters: [], verses: lesson.verses, surah: unit.surah, isNew: lesson.kind === 'learn' } : {}),
  };
}

/** A61: Nour lights up her house room after room, one per unit of section 1 (« à valider »). */
export function storyOf(unitId: string | undefined): string | undefined {
  const m = unitId?.match(/^s1-u(\d+)$/);
  return m ? fr.story.s1[Number(m[1]) - 1] : undefined;
}

/** Size (dp) of each letter tile on the start screen: one big tile, or several smaller ones. */
export function introTileSize(count: number, screenWidth: number): number {
  const n = Math.max(1, count);
  const max = n === 1 ? 170 : n === 2 ? 130 : 100;
  const gap = 12;
  const fit = Math.floor((Math.min(screenWidth, 640) - 32 - gap * (n - 1)) / n);
  return Math.max(72, Math.min(max, fit));
}

// ---------------------------------------------------------------------------------------------
// End screen

/** Points of a lesson: 10 for finishing, +1 per right answer the first time. */
export function lessonPoints(correct: number): number {
  return 10 + Math.max(0, Math.floor(correct));
}

/** Share of right answers the first time, in %, rounded. A lesson without questions is 100 %. */
export function accuracy(correct: number, total: number): number {
  if (total <= 0) return 100;
  return Math.max(0, Math.min(100, Math.round((100 * correct) / total)));
}

/** "1:05". */
export function formatDuration(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export type EndTileKind = 'points' | 'accuracy' | 'time';

export type EndTile = {
  kind: EndTileKind;
  /** Number the tile counts up to (points, %, seconds). */
  target: number;
  /** Written value for a counted number. */
  format: (n: number) => string;
};

/** The three tiles of the end screen, in order. */
export function endTiles(r: Pick<RunResult, 'correct' | 'total' | 'durationMs'>): EndTile[] {
  return [
    { kind: 'points', target: lessonPoints(r.correct), format: (n) => `+${n}` },
    { kind: 'accuracy', target: accuracy(r.correct, r.total), format: (n) => `${n} %` },
    { kind: 'time', target: Math.max(0, Math.round(r.durationMs / 1000)), format: (n) => formatDuration(n * 1000) },
  ];
}

/** Timeline of the end screen (ms after it appears). Short: the button is there within 3 s. */
export const END_TIMELINE = {
  /** First star lights up… */
  starsStart: 450,
  /** …then each next one. */
  starsStagger: 380,
  /** First tile rises… */
  tilesStart: 1250,
  /** …then each next one. */
  tilesStagger: 260,
  /** Time a tile takes to count from 0 to its value. */
  count: 750,
  /** Pause after the last tile before the button appears. */
  buttonAfter: 150,
} as const;

/** When the star at `index` lights up. */
export function starDelay(index: number, reduceMotion = false): number {
  return reduceMotion ? 0 : END_TIMELINE.starsStart + Math.max(0, index) * END_TIMELINE.starsStagger;
}

/** When the tile at `index` rises and starts counting. */
export function tileDelay(index: number, reduceMotion = false): number {
  return reduceMotion ? 0 : END_TIMELINE.tilesStart + Math.max(0, index) * END_TIMELINE.tilesStagger;
}

/** When the "Continuer" button appears (after the last tile has finished counting). */
export function endButtonAt(tiles: number, reduceMotion = false): number {
  if (reduceMotion) return 0;
  return tileDelay(Math.max(0, tiles - 1)) + END_TIMELINE.count + END_TIMELINE.buttonAfter;
}

/** Ease-out (fast start, gentle stop), like a counter slowing down on its value. */
export function easeOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return 1 - (1 - x) ** 3;
}

/**
 * Value shown by a counting tile `elapsed` ms after the screen appeared: 0 before its delay,
 * then counts up to `target`, never past it, always a whole number.
 */
export function countAt(elapsed: number, target: number, delay: number, length: number = END_TIMELINE.count): number {
  if (target <= 0) return 0;
  if (length <= 0) return elapsed >= delay ? target : 0;
  const t = (elapsed - delay) / length;
  if (t <= 0) return 0;
  if (t >= 1) return target;
  return Math.min(target, Math.round(target * easeOutCubic(t)));
}

/** True once every tile shows its final value. */
export function countsDone(elapsed: number, tiles: number, reduceMotion = false): boolean {
  if (reduceMotion) return true;
  return elapsed >= tileDelay(Math.max(0, tiles - 1)) + END_TIMELINE.count;
}

/** Title of the end screen: "Parfait !" only for a lesson without any mistake. */
export function endTitleKey(stars: number): 'perfect' | 'done' {
  return stars >= 3 ? 'perfect' : 'done';
}

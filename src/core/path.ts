// The lesson path (home screen, A10): turns the curriculum + the child's progress into the rows
// the screen draws — section banners, unit banners and lesson nodes in a zigzag.
// Pure TypeScript, no React Native: tested in tests/path.test.ts.
//
// Unlock rules live in curriculum.ts (`pathState`: mastery before progression); this module
// only decides how they look and what Nour says when a node is touched.

import {
  CURRICULUM,
  isGateMastered,
  pathState,
  type Lesson,
  type LessonStatus,
  type PathState,
  type Section,
  type Unit,
} from './curriculum';
import type { Learner } from './mastery';

/** What is drawn inside a lesson node. Letters come from letters.ts (never typed by hand). */
export type NodeGlyph =
  | { kind: 'letter'; letterId: string } // learn a new letter (section 1) or its forms (section 2)
  | { kind: 'practice' } // practice lesson: eight-pointed star
  | { kind: 'review' } // review lesson: circular arrows
  | { kind: 'assemble' } // assemble letters (section 2)
  | { kind: 'opening'; openingId: string } // A40b: the opening of a surah (official text), section 3
  | { kind: 'syllable'; syllableId: string } // A40c: a letter with its short vowel (section 4)
  | { kind: 'verse'; verseId: string }; // A41: the end-of-verse mark of the lesson's first verse (section 9)

/** Geometric motifs drawn beside the path (A09a). Never a living being. */
export const DECOR_MOTIFS = ['khatam', 'arch', 'rosette', 'zellige'] as const;
export type DecorMotif = (typeof DECOR_MOTIFS)[number];

/** A motif standing in the bend of the zigzag, on the side away from the lessons. */
export type Decor = { motif: DecorMotif; side: 'left' | 'right' };

export type UnitStatus = 'locked' | 'open' | 'done';

export type SectionRow = {
  type: 'section';
  key: string;
  sectionId: number;
  /** False for skeleton sections (lessons not written yet): drawn as a closed banner. */
  playable: boolean;
  /** True while no lesson of the section can be played yet. */
  locked: boolean;
};

export type UnitRow = {
  type: 'unit';
  key: string;
  unitId: string;
  sectionId: number;
  letters: readonly string[];
  status: UnitStatus;
  done: number;
  total: number;
  /** Alternates the banner colour from one unit to the next. */
  tint: number;
  /** Number of the unit inside its section (1, 2, 3…). */
  number: number;
};

export type LessonRow = {
  type: 'lesson';
  key: string;
  lessonId: string;
  unitId: string;
  status: LessonStatus;
  /** Best stars obtained (0–3), 0 if never finished. */
  stars: number;
  /** Horizontal position in the zigzag, from -1 (left) to 1 (right). */
  offset: number;
  glyph: NodeGlyph;
  tint: number;
  /** The current lesson is a replay because the unit's skills are not mastered yet. */
  replay: boolean;
  /** Lessons of the unit finished, and how many it has (progress ring of the current lesson). */
  unitDone: number;
  unitTotal: number;
  /** Geometric motif beside this lesson, if any (never next to the current lesson: Nour is there). */
  decor?: Decor;
};

export type PathRow = SectionRow | UnitRow | LessonRow;

export type PathView = {
  rows: PathRow[];
  /** Lesson the path points to (pulses, Nour stands next to it). */
  current?: string;
  replay: boolean;
  /** Index in `rows` of the current lesson (to scroll to it), -1 if none. */
  currentIndex: number;
  /** Lessons finished at least once (for « welcome back »). */
  doneCount: number;
};

/** Zigzag pattern, starting in the middle: 0, ½, 1, ½, 0, -½, -1, -½, 0… */
const ZIGZAG = [0, 0.5, 1, 0.5, 0, -0.5, -1, -0.5] as const;

/**
 * Horizontal offset of the i-th lesson of a unit. Each unit starts in the middle, under its
 * banner; units swing alternately to the right (even `unit`) and to the left (odd `unit`), so
 * that short units still draw a zigzag down the screen.
 */
export function zigzagOffset(i: number, unit = 0): number {
  const x = ZIGZAG[((i % ZIGZAG.length) + ZIGZAG.length) % ZIGZAG.length];
  return unit % 2 === 0 ? x : x === 0 ? 0 : -x;
}

/** Side where Nour (or a motif) stands next to a lesson: in the bend, away from the swing. */
export function besideSide(offset: number): 'left' | 'right' {
  return offset > 0 ? 'left' : 'right';
}

/** Fraction (0–1) drawn by the progress ring around the current lesson. */
export function ringProgress(done: number, total: number): number {
  if (!(total > 0)) return 0;
  return Math.max(0, Math.min(1, done / total));
}

/**
 * Whether the « back to my lesson » button is needed, and which way it points: when the current
 * lesson's row (top at `targetY`, content coordinates) is out of the visible window.
 */
export function jumpDirection(scrollY: number, viewport: number, targetY: number, rowHeight = 120): 'up' | 'down' | null {
  if (!(viewport > 0)) return null;
  if (targetY + rowHeight < scrollY) return 'up';
  if (targetY > scrollY + viewport) return 'down';
  return null;
}

export function nodeGlyph(lesson: Lesson): NodeGlyph {
  if (lesson.kind === 'learn') {
    // Section 1: the new letter; section 2: the letter whose forms are learnt (`s2-forms-<id>`).
    const letterId = lesson.newLetters[0] ?? lesson.exercises.find((e) => e.kind === 'discover-forms')?.target;
    if (letterId) return { kind: 'letter', letterId };
    if (lesson.openings?.length === 1) return { kind: 'opening', openingId: lesson.openings[0] };
    if (lesson.syllables?.length) return { kind: 'syllable', syllableId: lesson.syllables[0] };
    if (lesson.verses?.length) return { kind: 'verse', verseId: lesson.verses[0] };
  }
  if (lesson.exercises.some((e) => e.kind === 'assemble')) return { kind: 'assemble' };
  return lesson.kind === 'review' ? { kind: 'review' } : { kind: 'practice' };
}

export function unitStatus(unit: Unit, state: PathState, learner: Learner): UnitStatus {
  const st = unit.lessons.map((l) => state.status.get(l.id) ?? 'locked');
  if (st.every((s) => s === 'locked')) return 'locked';
  if (st.every((s) => s === 'done') && isGateMastered(unit, learner)) return 'done';
  return 'open';
}

/**
 * Builds the rows of the path. `stars` = best stars per finished lesson (repo.lessonStars);
 * its keys are also the set of finished lessons.
 */
export function buildPath(
  stars: ReadonlyMap<string, number>, learner: Learner, c: readonly Section[] = CURRICULUM, opts: { openAll?: boolean } = {},
): PathView {
  const done = new Set(stars.keys());
  const state = pathState(done, learner, c, opts);
  const rows: PathRow[] = [];
  let tint = 0;
  let decorCount = 0;
  let currentIndex = -1;
  for (const section of c) {
    const units = section.units.filter((u) => u.lessons.length > 0);
    const playable = units.length > 0;
    const sectionLocked = !units.some((u) => u.lessons.some((l) => state.status.get(l.id) !== 'locked'));
    rows.push({ type: 'section', key: `section-${section.id}`, sectionId: section.id, playable, locked: sectionLocked });
    units.forEach((unit, unitIndex) => {
      const statuses = unit.lessons.map((l) => state.status.get(l.id) ?? 'locked');
      const unitDone = unit.lessons.filter((l) => done.has(l.id)).length;
      rows.push({
        type: 'unit', key: `unit-${unit.id}`, unitId: unit.id, sectionId: section.id, letters: unit.letters,
        status: unitStatus(unit, state, learner),
        done: unitDone,
        total: unit.lessons.length,
        tint,
        number: unitIndex + 1,
      });
      unit.lessons.forEach((lesson, i) => {
        const status = statuses[i];
        if (status === 'current') currentIndex = rows.length;
        const offset = zigzagOffset(i, tint);
        let decor: Decor | undefined;
        if (Math.abs(offset) === 1) {
          // Every bend gets a motif, in turn. Where Nour stands, she is the decoration (no motif).
          const motif = DECOR_MOTIFS[decorCount++ % DECOR_MOTIFS.length];
          if (status !== 'current') decor = { motif, side: besideSide(offset) };
        }
        rows.push({
          type: 'lesson', key: `lesson-${lesson.id}`, lessonId: lesson.id, unitId: unit.id, status,
          stars: Math.max(0, Math.min(3, stars.get(lesson.id) ?? 0)),
          offset, glyph: nodeGlyph(lesson), tint,
          replay: status === 'current' && state.replay,
          unitDone, unitTotal: unit.lessons.length,
          ...(decor ? { decor } : {}),
        });
      });
      tint++;
    });
  }
  return { rows, current: state.current, replay: state.replay, currentIndex, doneCount: done.size };
}

export function isPlayable(status: LessonStatus): boolean {
  return status !== 'locked';
}

/** What Nour says when the path opens. */
export type PathGreeting = 'path.first' | 'path.welcome' | 'path.replay_gate' | 'path.all_done';

export function greeting(view: PathView): PathGreeting {
  if (view.current === undefined) return 'path.all_done';
  if (view.replay) return 'path.replay_gate';
  return view.doneCount === 0 ? 'path.first' : 'path.welcome';
}

/** What Nour says when a node is touched (before the letter name, for a new letter). */
export type NodeSpeech = 'path.locked' | 'path.replay' | 'path.new_letter' | 'path.forms' | 'path.practice' | 'path.review' | 'path.assemble' | 'path.opening' | 'path.syllables' | 'path.verses';

export function nodeSpeech(row: LessonRow): NodeSpeech {
  if (row.status === 'locked') return 'path.locked';
  if (row.status === 'done' || row.replay) return 'path.replay';
  switch (row.glyph.kind) {
    case 'letter':
      return row.lessonId.startsWith('s2-') ? 'path.forms' : 'path.new_letter';
    case 'assemble':
      return 'path.assemble';
    case 'opening':
      return 'path.opening';
    case 'syllable':
      return 'path.syllables';
    case 'verse':
      return 'path.verses';
    case 'review':
      return 'path.review';
    case 'practice':
      return 'path.practice';
  }
}

/**
 * What touching a unit banner does (A19, reviewer follow-up 3: a banner must never « do
 * nothing »).
 * - locked unit → `locked`: the banner wobbles softly and the path goes back to the lesson to
 *   play (`scrollTo`, like a locked lesson);
 * - open or finished unit → `open`: the path goes to the unit's lesson to play and opens its
 *   « Commencer » bubble. That lesson is the current one if it is in this unit, else the first
 *   one that can be played and is not finished yet, else (all finished) the first one, to replay.
 */
export type UnitTap = { kind: 'locked'; scrollTo?: string } | { kind: 'open'; lessonId: string };

export function unitTapTarget(view: PathView, unitId: string): UnitTap {
  const unit = view.rows.find((r): r is UnitRow => r.type === 'unit' && r.unitId === unitId);
  const lessons = view.rows.filter((r): r is LessonRow => r.type === 'lesson' && r.unitId === unitId);
  const playable = lessons.filter((l) => isPlayable(l.status));
  if (!unit || unit.status === 'locked' || playable.length === 0) {
    return view.current ? { kind: 'locked', scrollTo: view.current } : { kind: 'locked' };
  }
  const target =
    playable.find((l) => l.status === 'current') ??
    playable.find((l) => l.status !== 'done') ??
    playable[0];
  return { kind: 'open', lessonId: target.lessonId };
}

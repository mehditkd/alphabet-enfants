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
  | { kind: 'assemble' }; // assemble letters (section 2)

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

/** Horizontal offset of the i-th lesson of a unit. Each unit starts in the middle, under its banner. */
export function zigzagOffset(i: number): number {
  return ZIGZAG[((i % ZIGZAG.length) + ZIGZAG.length) % ZIGZAG.length];
}

export function nodeGlyph(lesson: Lesson): NodeGlyph {
  if (lesson.kind === 'learn') {
    // Section 1: the new letter; section 2: the letter whose forms are learnt (`s2-forms-<id>`).
    const letterId = lesson.newLetters[0] ?? lesson.exercises.find((e) => e.kind === 'discover-forms')?.target;
    if (letterId) return { kind: 'letter', letterId };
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
export function buildPath(stars: ReadonlyMap<string, number>, learner: Learner, c: readonly Section[] = CURRICULUM): PathView {
  const done = new Set(stars.keys());
  const state = pathState(done, learner, c);
  const rows: PathRow[] = [];
  let tint = 0;
  let currentIndex = -1;
  for (const section of c) {
    const units = section.units.filter((u) => u.lessons.length > 0);
    const playable = units.length > 0;
    const sectionLocked = !units.some((u) => u.lessons.some((l) => state.status.get(l.id) !== 'locked'));
    rows.push({ type: 'section', key: `section-${section.id}`, sectionId: section.id, playable, locked: sectionLocked });
    for (const unit of units) {
      const statuses = unit.lessons.map((l) => state.status.get(l.id) ?? 'locked');
      rows.push({
        type: 'unit', key: `unit-${unit.id}`, unitId: unit.id, sectionId: section.id, letters: unit.letters,
        status: unitStatus(unit, state, learner),
        done: unit.lessons.filter((l) => done.has(l.id)).length,
        total: unit.lessons.length,
        tint,
      });
      unit.lessons.forEach((lesson, i) => {
        const status = statuses[i];
        if (status === 'current') currentIndex = rows.length;
        rows.push({
          type: 'lesson', key: `lesson-${lesson.id}`, lessonId: lesson.id, unitId: unit.id, status,
          stars: Math.max(0, Math.min(3, stars.get(lesson.id) ?? 0)),
          offset: zigzagOffset(i), glyph: nodeGlyph(lesson), tint,
          replay: status === 'current' && state.replay,
        });
      });
      tint++;
    }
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
export type NodeSpeech = 'path.locked' | 'path.replay' | 'path.new_letter' | 'path.forms' | 'path.practice' | 'path.review' | 'path.assemble';

export function nodeSpeech(row: LessonRow): NodeSpeech {
  if (row.status === 'locked') return 'path.locked';
  if (row.status === 'done' || row.replay) return 'path.replay';
  switch (row.glyph.kind) {
    case 'letter':
      return row.lessonId.startsWith('s2-') ? 'path.forms' : 'path.new_letter';
    case 'assemble':
      return 'path.assemble';
    case 'review':
      return 'path.review';
    case 'practice':
      return 'path.practice';
  }
}

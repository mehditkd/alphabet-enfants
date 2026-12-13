// The tracing exercise (A14): the child writes a letter with a finger, one stroke at a time.
// Pure TypeScript (no React Native): src/components/lesson/TraceBoard.tsx only draws this state
// and sends the strokes the child drew.
//
// How it goes, for a 4-year-old who must never be stuck:
// - Each stroke of the template (assets/strokes/, in writing order and direction) is done in
//   turn. The current one has a dotted guide and a blinking start point with an arrow.
// - When the finger lifts, the stroke is checked alone with scoreTrace() (src/core/trace.ts):
//   right → it is replaced by a neat ink stroke and the next one starts; not yet → it fades,
//   with a precise hint (start where the arrow is, start on the right, body first, the dot…).
// - After TRACE_TRIES misses on a stroke, Nour's light shows how to do it (demonstration),
//   then the child tries again with a looser tolerance. After TRACE_TRIES more misses the
//   stroke is drawn for them, so the letter is always finished.
// - The letter counts as « right » for mastery when no demonstration was needed.
//
// Tolerances, tries and what counts as right are « à valider » (docs/A-VALIDER.md, A14).

import type { Level } from './curriculum';
import { fitTemplate, getTemplate, isDot, strokeLength } from './strokes';
import { resample, scoreTrace, type Point, type Stroke, type Template } from './trace';

/** Misses on one stroke before the demonstration (and again before it is drawn for the child). */
export const TRACE_TRIES = 3;

/** A stroke shorter than this, when a line is expected, is a stray touch: ignored, not a miss. */
export const STRAY_LENGTH = 0.03;

/**
 * Minimum scoreTrace() shape (0..1) for a stroke to be accepted. 1 = within 0.12 of the box on
 * average, each 0.1 less allows 0.03 more. Petits draw more loosely than Grands; after the
 * demonstration the tolerance grows again.
 */
export const MIN_SHAPE: Record<Level, number> = { petits: 0.85, grands: 0.9 };
export const MIN_SHAPE_AFTER_DEMO = 0.7;

export type TraceHint =
  | 'start_here' // the stroke was drawn backwards, or a stray touch
  | 'start_right' // drawn left to right where Arabic goes right to left
  | 'order' // a later stroke (often a dot) drawn before this one
  | 'dot_here' // the dot was expected somewhere else
  | 'shape'; // too far from the model

export type TraceOutcome = 'accepted' | 'missed' | 'ignored' | 'given';

export type TracePhase = 'draw' | 'demo' | 'done';

export type TraceState = {
  letterId: string;
  form: Template['form'];
  /** Template placed in the tracing box (0..1), the same for the guide and the checks. */
  template: Template;
  /** Index of the stroke to draw now (= number of strokes done). */
  index: number;
  phase: TracePhase;
  /** Misses on the current stroke (since its demonstration, if any). */
  misses: number;
  totalMisses: number;
  /** The current stroke was already shown by Nour. */
  demoed: boolean;
  /** Indexes of the strokes Nour showed during this letter. */
  demoedStrokes: readonly number[];
  /** Indexes of the strokes drawn for the child after too many misses. */
  given: readonly number[];
  /** Hint for the last miss (cleared when a stroke is accepted). */
  hint?: TraceHint;
  /** What happened to the last stroke the child drew. */
  last?: TraceOutcome;
  /** Number of strokes submitted (also a key for the UI to replay its small animations). */
  submitted: number;
};

export function startTrace(letterId: string, form: Template['form'] = 'isolated'): TraceState {
  return {
    letterId,
    form,
    template: fitTemplate(getTemplate(letterId, form)),
    index: 0,
    phase: 'draw',
    misses: 0,
    totalMisses: 0,
    demoed: false,
    demoedStrokes: [],
    given: [],
    submitted: 0,
  };
}

export function strokeCount(state: TraceState): number {
  return state.template.strokes.length;
}

/** The stroke to draw now, undefined when the letter is finished. */
export function currentStroke(state: TraceState): Stroke | undefined {
  return state.phase === 'done' ? undefined : state.template.strokes[state.index];
}

/** Minimum shape for the current stroke. */
export function minShape(state: TraceState, level: Level): number {
  return state.demoed ? MIN_SHAPE_AFTER_DEMO : MIN_SHAPE[level];
}

/** Checks one stroke drawn against one template stroke (scoreTrace on that stroke alone). */
export function matchStroke(expected: Stroke, drawn: Stroke, min: number): { ok: boolean; reversed: boolean; shape: number } {
  const r = scoreTrace({ letterId: '', form: 'isolated', strokes: [expected] }, [drawn]);
  const shape = r.shape[0] ?? 0;
  const close = shape >= min;
  return { ok: close && r.directionOk[0], reversed: close && !r.directionOk[0], shape };
}

/** True when a stroke mostly goes right to left (most Arabic strokes). */
export function goesLeft(s: Stroke): boolean {
  if (s.length < 2) return false;
  const a = s[0];
  const b = s[s.length - 1];
  return a[0] - b[0] > 0.1 && Math.abs(a[0] - b[0]) > Math.abs(a[1] - b[1]);
}

/** The child lifts the finger: check the stroke just drawn. */
export function submitStroke(state: TraceState, drawn: Stroke, level: Level): TraceState {
  const expected = currentStroke(state);
  if (!expected || state.phase !== 'draw' || drawn.length === 0) return state;
  const submitted = state.submitted + 1;
  const dotExpected = isDot(expected);

  // A stray touch where a line is expected: show where to start, without counting a miss.
  if (!dotExpected && strokeLength(drawn) < STRAY_LENGTH && !touchesLaterDot(state, drawn, level)) {
    return { ...state, submitted, last: 'ignored', hint: 'start_here' };
  }

  const m = matchStroke(expected, drawn, minShape(state, level));
  if (m.ok) return advance({ ...state, submitted, last: 'accepted', hint: undefined });

  let hint: TraceHint;
  if (m.reversed) hint = goesLeft(expected) ? 'start_right' : 'start_here';
  else if (matchesLaterStroke(state, drawn, level)) hint = 'order';
  else if (dotExpected) hint = 'dot_here';
  else hint = 'shape';

  const misses = state.misses + 1;
  const base = { ...state, submitted, misses, totalMisses: state.totalMisses + 1, hint, last: 'missed' as const };
  if (misses < TRACE_TRIES) return base;
  // Too many misses: Nour shows the stroke once; after that, the stroke is drawn for the child.
  if (!state.demoed) return { ...base, phase: 'demo' };
  return advance({ ...base, last: 'given', given: [...state.given, state.index] });
}

/** Nour has finished showing the current stroke: the child tries again. */
export function demoDone(state: TraceState): TraceState {
  if (state.phase !== 'demo') return state;
  return {
    ...state,
    phase: 'draw',
    misses: 0,
    demoed: true,
    demoedStrokes: [...new Set([...state.demoedStrokes, state.index])],
  };
}

/** Asks for the demonstration of the current stroke now (e.g. the child touches Nour). */
export function askDemo(state: TraceState): TraceState {
  if (state.phase !== 'draw') return state;
  return { ...state, phase: 'demo' };
}

/** The letter was written without any demonstration: it counts as right for mastery. */
export function tracedAlone(state: TraceState): boolean {
  return state.phase === 'done' && state.demoedStrokes.length === 0 && state.given.length === 0;
}

/**
 * Where the current stroke starts and which way it goes (radians, screen coordinates: 0 =
 * to the right, π/2 = down), for the blinking start point and its arrow.
 */
export function startArrow(state: TraceState): { at: Point; angle: number; dot: boolean } | undefined {
  const s = currentStroke(state);
  if (!s) return undefined;
  if (isDot(s)) return { at: s[0], angle: Math.PI / 2, dot: true };
  // Direction over the first part of the stroke (not just the first two points, often noisy).
  const r = resample(s, 32);
  const to = r[Math.min(r.length - 1, 5)];
  return { at: s[0], angle: Math.atan2(to[1] - s[0][1], to[0] - s[0][0]), dot: false };
}

/**
 * The part of a stroke from its start to `t` (0..1 of its length): the demonstration draws
 * the stroke little by little behind Nour's light.
 */
export function partialStroke(s: Stroke, t: number): Stroke {
  if (s.length < 2 || t >= 1) return s.map((p) => [p[0], p[1]] as Point);
  const total = strokeLength(s);
  let left = Math.max(0, t) * total;
  const out: Point[] = [[s[0][0], s[0][1]]];
  for (let i = 1; i < s.length; i++) {
    const d = Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]);
    if (d >= left) {
      const k = d === 0 ? 0 : left / d;
      out.push([s[i - 1][0] + k * (s[i][0] - s[i - 1][0]), s[i - 1][1] + k * (s[i][1] - s[i - 1][1])]);
      return out;
    }
    out.push([s[i][0], s[i][1]]);
    left -= d;
  }
  return out;
}

/** How long the demonstration of a stroke lasts (ms): a dot is quick, a long stroke slower. */
export function demoDuration(s: Stroke): number {
  return isDot(s) ? 700 : Math.round(Math.min(2400, 700 + strokeLength(s) * 1300));
}

/** Points closer than this (box fraction) to the previous one are not kept while drawing. */
export const MIN_STEP = 0.006;

/** Adds a finger position to the stroke being drawn, skipping tiny moves (fewer redraws). */
export function addPoint(s: Stroke, p: Point): Stroke {
  const q: Point = [clamp01(p[0]), clamp01(p[1])];
  const last = s[s.length - 1];
  if (last && Math.hypot(q[0] - last[0], q[1] - last[1]) < MIN_STEP) return s;
  return [...s, q];
}

/** SVG path of a stroke in a box of `size` (a dot is a zero-length line, drawn round). */
export function svgPath(s: Stroke, size: number): string {
  if (s.length === 0) return '';
  const f = (n: number) => (Math.round(n * size * 10) / 10).toString();
  const [x0, y0] = s[0];
  if (s.length === 1) return `M${f(x0)} ${f(y0)}L${f(x0)} ${f(y0)}`;
  return `M${f(x0)} ${f(y0)}` + s.slice(1).map(([x, y]) => `L${f(x)} ${f(y)}`).join('');
}

// ---------------------------------------------------------------------------------------------

function advance(state: TraceState): TraceState {
  const index = state.index + 1;
  const done = index >= state.template.strokes.length;
  return { ...state, index, misses: 0, demoed: false, phase: done ? 'done' : 'draw' };
}

function laterStrokes(state: TraceState): Stroke[] {
  return state.template.strokes.slice(state.index + 1);
}

function matchesLaterStroke(state: TraceState, drawn: Stroke, level: Level): boolean {
  return laterStrokes(state).some((s) => matchStroke(s, drawn, MIN_SHAPE[level]).ok);
}

function touchesLaterDot(state: TraceState, drawn: Stroke, level: Level): boolean {
  return laterStrokes(state).some((s) => isDot(s) && matchStroke(s, drawn, MIN_SHAPE[level]).ok);
}

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

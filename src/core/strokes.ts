// Tracing templates: for each letter and form, the strokes in writing order, each in its
// writing direction (assets/strokes/<form>.json). Used by the tracing exercise both to draw
// the dotted guide and to score the child's drawing with scoreTrace().
//
// Writing order and directions are « à valider » by the teacher; check them visually with
// `node scripts/preview-strokes.mjs > /tmp/strokes.html`.

import isolated from '../../assets/strokes/isolated.json';
import { LETTERS } from './letters';
import type { Point, Stroke, Template } from './trace';

type StrokeFile = { form: Template['form']; letters: Record<string, { strokes: number[][][]; note?: string }> };

const FILES: Partial<Record<Template['form'], StrokeFile>> = {
  isolated: isolated as StrokeFile,
};

/** A stroke shorter than this is a dot: the child just taps (direction does not matter). */
export const DOT_LENGTH = 0.05;

export function strokeLength(s: Stroke): number {
  let d = 0;
  for (let i = 1; i < s.length; i++) d += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]);
  return d;
}

export const isDot = (s: Stroke) => strokeLength(s) < DOT_LENGTH;

export function hasTemplate(letterId: string, form: Template['form'] = 'isolated'): boolean {
  return FILES[form]?.letters[letterId] !== undefined;
}

/** Template in the reference frame of the file (aligned on the Naskh font, baseline y = 0.58). */
export function getTemplate(letterId: string, form: Template['form'] = 'isolated'): Template {
  const entry = FILES[form]?.letters[letterId];
  if (!entry) throw new RangeError(`No ${form} tracing template for ${letterId}`);
  return { letterId, form, strokes: entry.strokes.map((s) => s.map(([x, y]) => [x, y] as Point)) };
}

/** Teacher-facing note on the writing order (French), if any. */
export function templateNote(letterId: string, form: Template['form'] = 'isolated'): string | undefined {
  return FILES[form]?.letters[letterId]?.note;
}

type Frame = { top: number; height: number; maxWidth: number };
const frames: Partial<Record<Template['form'], Frame>> = {};

// Extent of all the templates of a form, so every letter is scaled by the same factor.
// Computed once per form (the exercise calls fitTemplate on every render).
function frameOf(form: Template['form']): Frame {
  return (frames[form] ??= computeFrame(form));
}

function computeFrame(form: Template['form']): Frame {
  const pts = Object.values(FILES[form]?.letters ?? {}).flatMap((l) => l.strokes.flat());
  const ys = pts.map((p) => p[1]);
  let maxWidth = 0;
  for (const l of Object.values(FILES[form]?.letters ?? {})) {
    const xs = l.strokes.flat().map((p) => p[0]);
    maxWidth = Math.max(maxWidth, Math.max(...xs) - Math.min(...xs));
  }
  return { top: Math.min(...ys), height: Math.max(...ys) - Math.min(...ys), maxWidth };
}

/**
 * Places a template in the tracing box. All letters of a form get the same scale and the same
 * baseline (like in a book: alif is tall, dal is small, ra goes below the line), which also
 * keeps look-alike letters such as ذ and ز apart. Each letter is centred horizontally.
 * The exercise draws the guide and scores with the same placed template.
 */
export function fitTemplate(t: Template, margin = 0.08): Template {
  const f = frameOf(t.form);
  const scale = (1 - 2 * margin) / Math.max(f.height, f.maxWidth, 1e-6);
  const xs = t.strokes.flat().map((p) => p[0]);
  const ox = 0.5 - ((Math.min(...xs) + Math.max(...xs)) / 2) * scale;
  const oy = margin - f.top * scale;
  const r = (n: number) => Math.round(n * 1000) / 1000;
  return { ...t, strokes: t.strokes.map((s) => s.map(([x, y]) => [r(x * scale + ox), r(y * scale + oy)] as Point)) };
}

/** Ids of the letters that have a template for this form. */
export function lettersWithTemplate(form: Template['form'] = 'isolated'): string[] {
  return LETTERS.filter((l) => hasTemplate(l.id, form)).map((l) => l.id);
}

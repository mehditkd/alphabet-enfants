import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LETTERS } from '../src/core/letters';
import { FORMS, fitTemplate, getTemplate, hasTemplate, isDot, lettersWithTemplate } from '../src/core/strokes';
import { resample, scoreTrace, type Point, type Stroke, type Template } from '../src/core/trace';

// Joined forms (A13b). Changing a file means updating docs/DATA-SOURCES.md on purpose
// (regenerate with `python3 scripts/make-joined-strokes.py`).
const SHA256 = {
  initial: '23d70a1048b7dd99995797d304c0167e2cf134bdd3ba35b3a10bf5254a3541ea',
  medial: 'cd71dc8c9d031b7301fdccc7ab5d333856fa134c1fdf2ea383f3ae86cf702921',
  final: '4d57180753f7ee66649b254430bb9aab25eb7f4ba78b07a4b587ac3a4a81aa4a',
} as const;
type JoinedForm = keyof typeof SHA256;
const JOINED = Object.keys(SHA256) as JoinedForm[];

const allIds = LETTERS.map((l) => l.id);
const joiningIds = LETTERS.filter((l) => l.joinsNext).map((l) => l.id);
const idsOf = (form: JoinedForm) => (form === 'final' ? allIds : joiningIds);
const cases = JOINED.flatMap((form) => idsOf(form).map((id) => [form, id] as const));

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

/** A wobbly, slightly shifted and scaled copy of the template, like a child's drawing. */
function childDrawing(t: Template, seed: number, wobble = 0.02): Stroke[] {
  const r = rng(seed);
  const scale = 0.92 + r() * 0.16;
  const dx = (r() - 0.5) * 0.06;
  const dy = (r() - 0.5) * 0.06;
  return t.strokes.map((s) => s.map(([x, y]) => [
    (x - 0.5) * scale + 0.5 + dx + (r() - 0.5) * 2 * wobble,
    (y - 0.5) * scale + 0.5 + dy + (r() - 0.5) * 2 * wobble,
  ] as Point));
}

const BASELINE = 0.58;
const first = (t: Template) => t.strokes[0][0];
const last = (t: Template) => t.strokes[0][t.strokes[0].length - 1];

describe('joined tracing templates', () => {
  it.each(JOINED)('%s: match the checksum documented in docs/DATA-SOURCES.md', (form) => {
    const sha = createHash('sha256').update(readFileSync(`assets/strokes/${form}.json`)).digest('hex');
    expect(sha).toBe(SHA256[form]);
    expect(readFileSync('docs/DATA-SOURCES.md', 'utf8')).toContain(SHA256[form]);
  });

  it('exist for every letter that has the form', () => {
    expect(FORMS).toEqual(['isolated', 'initial', 'medial', 'final']);
    expect(lettersWithTemplate('final')).toEqual(allIds);
    expect(lettersWithTemplate('initial')).toEqual(joiningIds);
    expect(lettersWithTemplate('medial')).toEqual(joiningIds);
    // the six letters that never join on their left have no initial or medial form
    for (const id of ['alif', 'dal', 'dhal', 'ra', 'zay', 'waw']) {
      expect(hasTemplate(id, 'initial')).toBe(false);
      expect(hasTemplate(id, 'medial')).toBe(false);
      expect(() => getTemplate(id, 'medial')).toThrow(RangeError);
    }
  });

  it.each(cases)('%s %s: body first, dots last, as many dots as the letter has', (form, id) => {
    const t = getTemplate(id, form);
    expect(t.form).toBe(form);
    const letter = LETTERS.find((l) => l.id === id)!;
    const kinds = t.strokes.map((s) => (isDot(s) ? 'dot' : 'line'));
    expect(kinds[0]).toBe('line');
    expect(kinds.filter((k) => k === 'dot').length).toBe(letter.dots);
    const firstDot = kinds.indexOf('dot');
    if (firstDot >= 0) expect(kinds.slice(firstDot).every((k) => k === 'dot')).toBe(true);
    for (const s of t.strokes) for (const [x, y] of s) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(1);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(1);
    }
  });

  it.each(cases)('%s %s: dots are written right to left', (form, id) => {
    const dots = getTemplate(id, form).strokes.filter(isDot);
    if (dots.length >= 2) expect(dots[0][0][0]).toBeGreaterThan(dots[1][0][0]);
  });

  // Where the pen arrives and leaves: medial and final forms start at the join on the right,
  // on the baseline; initial and medial forms end at the join on the left, on the baseline.
  it.each(cases)('%s %s: the main stroke starts and ends at the joins', (form, id) => {
    const t = getTemplate(id, form);
    // ignore what hangs below the line (the bowl of ع ends further right than its join)
    const xs = t.strokes.flat().filter((p) => p[1] < BASELINE + 0.05).map((p) => p[0]);
    const [right, left] = [Math.max(...xs), Math.min(...xs)];
    if (form !== 'initial') {
      expect(first(t)[0]).toBeGreaterThan(right - 0.03);
      expect(Math.abs(first(t)[1] - BASELINE)).toBeLessThan(0.04);
    }
    if (form !== 'final') {
      expect(last(t)[0]).toBeLessThan(left + 0.03);
      expect(Math.abs(last(t)[1] - BASELINE)).toBeLessThan(0.04);
    }
  });

  it.each(cases)('%s %s: the template itself and child-like drawings are accepted', (form, id) => {
    const t = fitTemplate(getTemplate(id, form));
    expect(scoreTrace(t, t.strokes).ok).toBe(true);
    for (let seed = 1; seed <= 5; seed++) {
      const r = scoreTrace(t, childDrawing(t, seed * 31 + id.length));
      expect(r.ok, `${form} ${id} seed ${seed}: ${r.feedback} ${r.score.toFixed(2)}`).toBe(true);
    }
  });

  it.each(cases)('%s %s: the main stroke drawn backwards is caught', (form, id) => {
    const t = fitTemplate(getTemplate(id, form));
    const r = scoreTrace(t, t.strokes.map((s, i) => (i === 0 ? [...s].reverse() : s)));
    expect(r.ok).toBe(false);
    expect(r.feedback).toBe('wrong-direction');
  });

  const distance = (a: Stroke[], b: Stroke[]) =>
    a.reduce((sum, s, i) => {
      const [p, q] = [resample(s), resample(b[i])];
      return sum + p.reduce((d, pt, k) => d + Math.hypot(pt[0] - q[k][0], pt[1] - q[k][1]), 0) / p.length;
    }, 0) / a.length;

  it.each(JOINED)('%s: a child-like drawing is closest to its own letter', (form) => {
    const ids = idsOf(form);
    const fitted = Object.fromEntries(ids.map((id) => [id, fitTemplate(getTemplate(id, form))]));
    const wrong: string[] = [];
    for (const a of ids) {
      for (let seed = 1; seed <= 3; seed++) {
        const drawn = childDrawing(fitted[a], seed * 7 + a.length);
        const own = distance(drawn, fitted[a].strokes);
        for (const b of ids) {
          if (b === a || fitted[b].strokes.length !== drawn.length) continue;
          if (distance(drawn, fitted[b].strokes) <= own) wrong.push(`${a}~${b}`);
        }
      }
    }
    expect(wrong).toEqual([]);
  });

  it.each(JOINED)('%s: fitTemplate uses one scale and one baseline for every letter', (form) => {
    const all = idsOf(form).map((id) => fitTemplate(getTemplate(id, form), 0.1));
    const ys = all.flatMap((t) => t.strokes.flat().map((p) => p[1]));
    const xs = all.flatMap((t) => t.strokes.flat().map((p) => p[0]));
    expect(Math.min(...ys)).toBeCloseTo(0.1, 2);
    expect(Math.max(...ys)).toBeLessThanOrEqual(0.9001);
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(0.0999);
    expect(Math.max(...xs)).toBeLessThanOrEqual(0.9001);
  });
});

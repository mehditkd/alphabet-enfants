import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LETTERS } from '../src/core/letters';
import { fitTemplate, getTemplate, isDot, lettersWithTemplate, strokeLength } from '../src/core/strokes';
import { resample, scoreTrace, type Point, type Stroke, type Template } from '../src/core/trace';

const ids = LETTERS.map((l) => l.id);

// Deterministic pseudo-random numbers, so the "child-like" drawings are reproducible.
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

// Changing a template means updating docs/DATA-SOURCES.md (origin, checksum) on purpose.
const ISOLATED_SHA256 = '9d8371e2350679777c22ca07ecc84a7325835a9c70b1f886ffa8ff0b30f0067e';

describe('isolated tracing templates', () => {
  it('match the checksum documented in docs/DATA-SOURCES.md', () => {
    const sha = createHash('sha256').update(readFileSync('assets/strokes/isolated.json')).digest('hex');
    expect(sha).toBe(ISOLATED_SHA256);
    expect(readFileSync('docs/DATA-SOURCES.md', 'utf8')).toContain(ISOLATED_SHA256);
  });

  it('exist for the 28 letters', () => {
    expect(lettersWithTemplate('isolated')).toEqual(ids);
  });

  it.each(ids)('%s: body first, dots last, as many dots as the letter has', (id) => {
    const t = getTemplate(id);
    const letter = LETTERS.find((l) => l.id === id)!;
    const kinds = t.strokes.map((s) => (isDot(s) ? 'dot' : 'line'));
    expect(kinds[0]).toBe('line');
    expect(kinds.filter((k) => k === 'dot').length).toBe(letter.dots);
    const firstDot = kinds.indexOf('dot');
    if (firstDot >= 0) expect(kinds.slice(firstDot).every((k) => k === 'dot')).toBe(true);
    for (const s of t.strokes) {
      for (const [x, y] of s) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(1);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(y).toBeLessThanOrEqual(1);
      }
    }
  });

  it.each(ids)('%s: dots are written right to left', (id) => {
    const dots = getTemplate(id).strokes.filter(isDot);
    // two dots side by side: the right one first (the third dot of ث ش is on top, last)
    if (dots.length >= 2) expect(dots[0][0][0]).toBeGreaterThan(dots[1][0][0]);
  });

  it.each(ids)('%s: the template itself and child-like drawings are accepted', (id) => {
    const t = fitTemplate(getTemplate(id));
    expect(scoreTrace(t, t.strokes).ok).toBe(true);
    for (let seed = 1; seed <= 5; seed++) {
      const r = scoreTrace(t, childDrawing(t, seed * 31 + id.length));
      expect(r.ok, `${id} seed ${seed}: ${r.feedback} ${r.score.toFixed(2)}`).toBe(true);
    }
  });

  it.each(ids)('%s: the main stroke drawn backwards is caught', (id) => {
    const t = fitTemplate(getTemplate(id));
    const drawn = t.strokes.map((s, i) => (i === 0 ? [...s].reverse() : s));
    const r = scoreTrace(t, drawn);
    expect(r.ok).toBe(false);
    expect(r.feedback).toBe('wrong-direction');
  });

  it('dots drawn before the body are caught', () => {
    const t = fitTemplate(getTemplate('ba'));
    const r = scoreTrace(t, [t.strokes[1], t.strokes[0]]);
    expect(r.ok).toBe(false);
    expect(r.feedback).toBe('wrong-order');
  });

  // Distance between two drawings with the same strokes, point by point (what scoreTrace's
  // shape score is built on). Each template must be clearly distinct from the others, so
  // that a drawing is closest to its own letter. Note: scoreTrace() caps the shape score at
  // a 0.12 tolerance, which accepts close shapes (د ر ل, ح ع) as equal: to be tuned in A14.
  const distance = (a: Stroke[], b: Stroke[]) =>
    a.reduce((sum, s, i) => {
      const [p, q] = [resample(s), resample(b[i])];
      return sum + p.reduce((d, pt, k) => d + Math.hypot(pt[0] - q[k][0], pt[1] - q[k][1]), 0) / p.length;
    }, 0) / a.length;

  it('a child-like drawing is closest to its own letter', () => {
    const fitted = Object.fromEntries(ids.map((id) => [id, fitTemplate(getTemplate(id))]));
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

  it('fitTemplate uses one scale and one baseline for every letter', () => {
    const all = ids.map((id) => fitTemplate(getTemplate(id), 0.1));
    const ys = all.flatMap((t) => t.strokes.flat().map((p) => p[1]));
    const xs = all.flatMap((t) => t.strokes.flat().map((p) => p[0]));
    expect(Math.min(...ys)).toBeCloseTo(0.1, 2);
    expect(Math.max(...ys)).toBeLessThanOrEqual(0.9001);
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(0.0999);
    expect(Math.max(...xs)).toBeLessThanOrEqual(0.9001);
    const bottom = (id: string) => Math.max(...fitTemplate(getTemplate(id), 0.1).strokes[0].map((p) => p[1]));
    // alif and dal stand on the same line, ra goes below it
    expect(Math.abs(bottom('alif') - bottom('dal'))).toBeLessThan(0.03);
    expect(bottom('ra')).toBeGreaterThan(bottom('dal') + 0.1);
    // centred horizontally
    const fa = fitTemplate(getTemplate('alif')).strokes[0].map((p) => p[0]);
    expect((Math.min(...fa) + Math.max(...fa)) / 2).toBeCloseTo(0.5, 2);
  });
});

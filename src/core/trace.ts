// Tracing recognition: compares the child's strokes with a letter template, checking
// shape, stroke order and direction (Arabic is written right to left).
// Pure geometry, runs on the phone, no network.
//
// Coordinates are normalized: (0,0) top-left, (1,1) bottom-right of the tracing box.

export type Point = [number, number];
export type Stroke = Point[];

export type Template = {
  letterId: string;
  form: 'isolated' | 'initial' | 'medial' | 'final';
  strokes: Stroke[]; // in the order they must be written, each in its writing direction
};

export type TraceResult = {
  score: number; // 0..1 overall
  ok: boolean;
  strokeCountOk: boolean;
  orderOk: boolean;
  directionOk: boolean[]; // per template stroke
  shape: number[]; // per template stroke, 0..1
  feedback: 'great' | 'missing-stroke' | 'extra-stroke' | 'wrong-order' | 'wrong-direction' | 'shape';
};

const N = 32;

function length(s: Stroke): number {
  let d = 0;
  for (let i = 1; i < s.length; i++) d += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]);
  return d;
}

/** Resample a stroke to n evenly spaced points (a dot becomes n copies of itself). */
export function resample(s: Stroke, n = N): Stroke {
  if (s.length === 0) return [];
  const total = length(s);
  if (total === 0) return Array.from({ length: n }, () => [s[0][0], s[0][1]] as Point);
  const step = total / (n - 1);
  const out: Point[] = [[s[0][0], s[0][1]]];
  let acc = 0;
  let prev: Point = s[0];
  for (let i = 1; i < s.length && out.length < n; i++) {
    let cur: Point = s[i];
    let d = Math.hypot(cur[0] - prev[0], cur[1] - prev[1]);
    while (acc + d >= step && out.length < n) {
      const t = (step - acc) / d;
      const p: Point = [prev[0] + t * (cur[0] - prev[0]), prev[1] + t * (cur[1] - prev[1])];
      out.push(p);
      prev = p;
      d = Math.hypot(cur[0] - prev[0], cur[1] - prev[1]);
      acc = 0;
    }
    acc += d;
    prev = cur;
  }
  while (out.length < n) out.push([s[s.length - 1][0], s[s.length - 1][1]]);
  return out;
}

/** Mean distance between two resampled strokes, point by point. */
function meanDist(a: Stroke, b: Stroke): number {
  let d = 0;
  for (let i = 0; i < a.length; i++) d += Math.hypot(a[i][0] - b[i][0], a[i][1] - b[i][1]);
  return d / a.length;
}

const centroid = (s: Stroke): Point => {
  const c: Point = [0, 0];
  for (const p of s) { c[0] += p[0]; c[1] += p[1]; }
  return [c[0] / s.length, c[1] / s.length];
};

// Children draw loosely: 0.12 of the box off on average still counts as a good shape.
const TOLERANCE = 0.12;
const toShape = (dist: number) => Math.max(0, Math.min(1, 1 - (dist - TOLERANCE) / (2.5 * TOLERANCE)));

export function scoreTrace(template: Template, drawn: Stroke[]): TraceResult {
  const T = template.strokes.map((s) => resample(s));
  const D = drawn.filter((s) => s.length > 0).map((s) => resample(s));
  const strokeCountOk = D.length === T.length;

  // Match each template stroke to the closest drawn stroke (by centroid), in order.
  const used = new Set<number>();
  const match: number[] = T.map((t) => {
    const ct = centroid(t);
    let best = -1;
    let bestD = Infinity;
    D.forEach((d, j) => {
      if (used.has(j)) return;
      const cd = centroid(d);
      const dist = Math.hypot(ct[0] - cd[0], ct[1] - cd[1]);
      if (dist < bestD) { bestD = dist; best = j; }
    });
    if (best >= 0) used.add(best);
    return best;
  });

  const shape: number[] = [];
  const directionOk: boolean[] = [];
  T.forEach((t, i) => {
    const j = match[i];
    if (j < 0) { shape.push(0); directionOk.push(false); return; }
    const d = D[j];
    const forward = meanDist(t, d);
    const backward = meanDist(t, [...d].reverse());
    const isDot = length(template.strokes[i]) < 0.05;
    directionOk.push(isDot || forward <= backward);
    shape.push(toShape(Math.min(forward, backward)));
  });

  const matched = match.filter((j) => j >= 0);
  const orderOk = matched.every((j, k) => k === 0 || j > matched[k - 1]);
  const shapeScore = shape.reduce((a, b) => a + b, 0) / Math.max(1, T.length);
  const dirScore = directionOk.filter(Boolean).length / Math.max(1, T.length);
  const score = shapeScore * (0.7 + 0.15 * dirScore + 0.15 * (orderOk ? 1 : 0)) * (strokeCountOk ? 1 : 0.85);

  let feedback: TraceResult['feedback'] = 'great';
  if (D.length < T.length) feedback = 'missing-stroke';
  else if (D.length > T.length) feedback = 'extra-stroke';
  else if (shapeScore < 0.6) feedback = 'shape';
  else if (!directionOk.every(Boolean)) feedback = 'wrong-direction';
  else if (!orderOk) feedback = 'wrong-order';

  return { score, ok: score >= 0.65 && feedback === 'great', strokeCountOk, orderOk, directionOk, shape, feedback };
}

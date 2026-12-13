import { describe, expect, it } from 'vitest';
import { contrastRatio } from '../src/core/color';
import { allLessons, CURRICULUM } from '../src/core/curriculum';
import { emptyLearner } from '../src/core/mastery';
import {
  besideSide,
  buildPath,
  DECOR_MOTIFS,
  jumpDirection,
  ringProgress,
  zigzagOffset,
  type LessonRow,
  type UnitRow,
} from '../src/core/path';
import { colors, CONTRAST_PAIRS, PATH_TINTS } from '../src/components/theme';
import { fr } from '../src/i18n/fr';

// A09a — the living path: colourful units, progress ring, motifs in the bends, Nour who follows.

const lessons = (v: ReturnType<typeof buildPath>) => v.rows.filter((r): r is LessonRow => r.type === 'lesson');
const units = (v: ReturnType<typeof buildPath>) => v.rows.filter((r): r is UnitRow => r.type === 'unit');

function finished(n: number): Map<string, number> {
  return new Map(allLessons().slice(0, n).map((l) => [l.id, 3]));
}

describe('zigzag direction', () => {
  it('swings right for even units and left for odd units, always starting in the middle', () => {
    for (let i = 0; i < 12; i++) {
      expect(zigzagOffset(i, 1)).toBe(zigzagOffset(i, 0) === 0 ? 0 : -zigzagOffset(i, 0));
      expect(zigzagOffset(i, 2)).toBe(zigzagOffset(i, 0));
    }
    expect(zigzagOffset(0, 3)).toBe(0);
    expect(zigzagOffset(2, 0)).toBe(1);
    expect(zigzagOffset(2, 1)).toBe(-1);
  });

  it('short units no longer all lean to the same side', () => {
    const v = buildPath(new Map(), emptyLearner());
    const byUnit = new Map<string, number[]>();
    for (const l of lessons(v)) byUnit.set(l.unitId, [...(byUnit.get(l.unitId) ?? []), l.offset]);
    const leans = [...byUnit.values()].map((xs) => Math.sign(xs.reduce((a, b) => a + b, 0)));
    expect(leans.slice(0, 6)).toEqual([1, -1, 1, -1, 1, -1]);
  });

  it('puts things beside a lesson in the bend, away from the swing', () => {
    expect(besideSide(1)).toBe('left');
    expect(besideSide(0.5)).toBe('left');
    expect(besideSide(0)).toBe('right');
    expect(besideSide(-1)).toBe('right');
  });
});

describe('unit banners', () => {
  const v = buildPath(new Map(), emptyLearner());

  it('are numbered inside their section', () => {
    for (const s of CURRICULUM) {
      const nums = units(v).filter((u) => u.sectionId === s.id).map((u) => u.number);
      expect(nums).toEqual(nums.map((_, i) => i + 1));
    }
    expect(fr.path.unit(2)).toBe('Unité 2');
  });

  it('use at least five colours, never the same twice in a row', () => {
    expect(PATH_TINTS.length).toBeGreaterThanOrEqual(5);
    expect(new Set(PATH_TINTS.map((t) => t.face)).size).toBe(PATH_TINTS.length);
    const faces = units(v).map((u) => PATH_TINTS[u.tint % PATH_TINTS.length].face);
    for (let i = 1; i < faces.length; i++) expect(faces[i]).not.toBe(faces[i - 1]);
  });

  it('every unit colour carries white text and is listed in the contrast pairs', () => {
    for (const t of PATH_TINTS) {
      expect(contrastRatio(colors.onColor, colors[t.face])).toBeGreaterThanOrEqual(4.5);
      expect(CONTRAST_PAIRS.some((p) => p.fg === 'onColor' && p.bg === t.face)).toBe(true);
      // The 3D edge is darker than the face.
      expect(contrastRatio(colors.onColor, colors[t.edge])).toBeGreaterThan(contrastRatio(colors.onColor, colors[t.face]));
    }
  });
});

describe('progress ring', () => {
  it('is the share of the unit already done, clamped', () => {
    expect(ringProgress(0, 3)).toBe(0);
    expect(ringProgress(1, 4)).toBe(0.25);
    expect(ringProgress(5, 4)).toBe(1);
    expect(ringProgress(1, 0)).toBe(0);
    expect(ringProgress(-1, 3)).toBe(0);
  });

  it('each lesson knows how far its unit is', () => {
    const v = buildPath(finished(2), emptyLearner());
    const first = lessons(v).filter((l) => l.unitId === lessons(v)[0].unitId);
    for (const l of first) expect(l).toMatchObject({ unitDone: 2, unitTotal: first.length });
    const cur = lessons(v).find((l) => l.status === 'current')!;
    expect(ringProgress(cur.unitDone, cur.unitTotal)).toBeCloseTo(2 / first.length);
  });
});

describe('motifs in the bends', () => {
  const v = buildPath(new Map(), emptyLearner());

  it('stand only at the far ends of the zigzag, on the inner side', () => {
    const withDecor = lessons(v).filter((l) => l.decor);
    expect(withDecor.length).toBeGreaterThan(10);
    for (const l of withDecor) {
      expect(Math.abs(l.offset)).toBe(1);
      expect(l.decor!.side).toBe(l.offset > 0 ? 'left' : 'right');
    }
    for (const l of lessons(v)) if (Math.abs(l.offset) === 1 && l.status !== 'current') expect(l.decor).toBeDefined();
  });

  it('change from one bend to the next and are only geometric', () => {
    expect([...DECOR_MOTIFS]).toEqual(['khatam', 'arch', 'rosette', 'zellige']);
    const motifs = lessons(v).filter((l) => l.decor).map((l) => l.decor!.motif);
    for (let i = 1; i < motifs.length; i++) expect(motifs[i]).not.toBe(motifs[i - 1]);
  });

  it('give way to Nour next to the current lesson, without shifting the others', () => {
    // Find a progress where the current lesson sits at a bend.
    const all = allLessons();
    let n = 0;
    let v2 = buildPath(finished(0), emptyLearner());
    for (; n < 6; n++) {
      v2 = buildPath(finished(n), emptyLearner());
      const cur = lessons(v2).find((l) => l.status === 'current');
      if (cur && Math.abs(cur.offset) === 1) break;
    }
    const cur = lessons(v2).find((l) => l.status === 'current')!;
    expect(Math.abs(cur.offset)).toBe(1);
    expect(cur.decor).toBeUndefined();
    const others = (x: ReturnType<typeof buildPath>) =>
      lessons(x).filter((l) => l.lessonId !== cur.lessonId).map((l) => l.decor?.motif);
    expect(others(v2)).toEqual(others(v));
    expect(all.length).toBeGreaterThan(n);
  });
});

describe('back to my lesson button', () => {
  it('points up when the lesson is above the screen, down when below, hidden when visible', () => {
    expect(jumpDirection(0, 700, 300)).toBeNull();
    expect(jumpDirection(1000, 700, 300)).toBe('up');
    expect(jumpDirection(0, 700, 900)).toBe('down');
    // A lesson partly visible at the top still counts as visible.
    expect(jumpDirection(350, 700, 300, 120)).toBeNull();
    expect(jumpDirection(0, 0, 900)).toBeNull();
  });
});

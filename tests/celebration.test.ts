import { describe, expect, it } from 'vitest';
import {
  burstPieces,
  celebrationAfter,
  celebrationButtonAt,
  celebrationTileSize,
  letterAt,
  nextAt,
  withLesson,
  type PathSnapshot,
} from '../src/core/celebration';
import { allUnits, CURRICULUM, getUnit } from '../src/core/curriculum';
import { emptyLearner, record, type Learner } from '../src/core/mastery';
import { buildPath, type UnitRow } from '../src/core/path';

/** A learner who masters every gate skill of the given units. */
function masterUnits(unitIds: string[], from: Learner = emptyLearner()): Learner {
  let l = from;
  for (const id of unitIds) for (const s of getUnit(id).gate) for (let i = 0; i < 12; i++) l = record(l, s, true, 0);
  return l;
}

const lessonIds = (unitIds: string[]) => unitIds.flatMap((u) => getUnit(u).lessons.map((l) => l.id));
const finish = (ids: string[], stars = 3) => new Map(ids.map((id) => [id, stars]));
const playable = allUnits().filter((u) => u.lessons.length > 0);
const s1 = playable.filter((u) => u.sectionId === 1).map((u) => u.id);

/** Path before and after finishing the last lesson of `unitId`, every earlier unit done. */
function finishingUnit(unitId: string, stars = 3, masterAfter = true): { before: PathSnapshot; after: PathSnapshot } {
  const i = playable.findIndex((u) => u.id === unitId);
  const earlier = playable.slice(0, i).map((u) => u.id);
  const unit = getUnit(unitId);
  const last = unit.lessons[unit.lessons.length - 1].id;
  const beforeStars = finish([...lessonIds(earlier), ...unit.lessons.slice(0, -1).map((l) => l.id)]);
  const learner = masterUnits(earlier);
  return {
    before: { stars: beforeStars, learner },
    after: { stars: withLesson(beforeStars, last, stars), learner: masterAfter ? masterUnits([unitId], learner) : learner },
  };
}

describe('withLesson', () => {
  it('adds the lesson and keeps its best stars', () => {
    const m = withLesson(new Map([['a', 3]]), 'a', 1);
    expect(m.get('a')).toBe(3);
    expect(withLesson(new Map(), 'b', 2).get('b')).toBe(2);
    expect(withLesson(new Map(), 'b', 7).get('b')).toBe(3);
  });

  it('never changes the map it was given', () => {
    const before = new Map([['a', 1]]);
    withLesson(before, 'a', 3);
    expect(before.get('a')).toBe(1);
  });
});

describe('celebrationAfter', () => {
  it('celebrates the first unit when its last lesson is done and its gate mastered', () => {
    const { before, after } = finishingUnit('s1-u1');
    const c = celebrationAfter(before, after)!;
    expect(c).not.toBeNull();
    expect(c.kind).toBe('unit');
    expect(c.unitId).toBe('s1-u1');
    expect(c.sectionId).toBe(1);
    expect(c.unitNumber).toBe(1);
    expect(c.letters).toEqual(getUnit('s1-u1').letters);
    expect(c.maxStars).toBe(getUnit('s1-u1').lessons.length * 3);
    expect(c.stars).toBe(c.maxStars);
    expect(c.next?.unitId).toBe('s1-u2');
    expect(c.next?.newSection).toBe(false);
    expect(c.next?.letters).toEqual(getUnit('s1-u2').letters);
  });

  it('agrees with the path: the unit shows « done » and the next unit opens', () => {
    const { after } = finishingUnit('s1-u2');
    const view = buildPath(after.stars, after.learner);
    const banners = view.rows.filter((r): r is UnitRow => r.type === 'unit');
    expect(banners.find((b) => b.unitId === 's1-u2')?.status).toBe('done');
    expect(banners.find((b) => b.unitId === 's1-u3')?.status).toBe('open');
  });

  it('waits while the gate is not mastered (mastery before progression)', () => {
    const { before, after } = finishingUnit('s1-u1', 3, false);
    expect(celebrationAfter(before, after)).toBeNull();
  });

  it('celebrates when a replay finally masters the gate', () => {
    const { before, after } = finishingUnit('s1-u1', 3, false);
    // The child replays the last lesson: every lesson was already done, now the gate is mastered.
    const replayBefore = after;
    const last = getUnit('s1-u1').lessons.at(-1)!.id;
    const replayAfter = { stars: withLesson(after.stars, last, 2), learner: masterUnits(['s1-u1'], after.learner) };
    expect(before).toBeDefined();
    expect(celebrationAfter(replayBefore, replayAfter)?.unitId).toBe('s1-u1');
  });

  it('celebrates when the daily review masters the gate (no path lesson finished)', () => {
    const { after } = finishingUnit('s1-u3', 3, false);
    const reviewAfter = { stars: after.stars, learner: masterUnits(['s1-u3'], after.learner) };
    expect(celebrationAfter(after, reviewAfter)?.unitId).toBe('s1-u3');
  });

  it('does not celebrate an ordinary lesson in the middle of a unit', () => {
    const { before } = finishingUnit('s1-u2');
    const first = getUnit('s1-u2').lessons[0].id;
    const b = { ...before, stars: new Map([...before.stars].filter(([id]) => !getUnit('s1-u2').lessons.some((l) => l.id === id))) };
    expect(celebrationAfter(b, { ...b, stars: withLesson(b.stars, first, 3) })).toBeNull();
  });

  it('does not celebrate replaying a unit already done', () => {
    const { after } = finishingUnit('s1-u1');
    const again = { ...after, stars: withLesson(after.stars, getUnit('s1-u1').lessons[0].id, 1) };
    expect(celebrationAfter(after, again)).toBeNull();
  });

  it('celebrates only once: not again when a dipped gate recovers after the next unit was played', () => {
    const { after } = finishingUnit('s1-u1');
    const nextFirst = getUnit('s1-u2').lessons[0].id;
    // Gate forgotten (mastery reset for this test), next unit already started.
    const dipped = { stars: withLesson(after.stars, nextFirst, 3), learner: emptyLearner() };
    const recovered = { stars: dipped.stars, learner: masterUnits(['s1-u1']) };
    expect(celebrationAfter(dipped, recovered)).toBeNull();
  });

  it('counts the stars of the unit', () => {
    const { before, after } = finishingUnit('s1-u1', 1);
    const c = celebrationAfter(before, after)!;
    expect(c.stars).toBe(c.maxStars - 2);
  });

  it('gives each unit its colour on the path (tint)', () => {
    const { before, after } = finishingUnit('s1-u4');
    const c = celebrationAfter(before, after)!;
    const banner = buildPath(after.stars, after.learner).rows.find((r): r is UnitRow => r.type === 'unit' && r.unitId === 's1-u4');
    expect(c.tint).toBe(banner!.tint);
  });

  it('celebrates the whole section when its last unit is finished', () => {
    const lastS1 = s1[s1.length - 1];
    const { before, after } = finishingUnit(lastS1);
    const c = celebrationAfter(before, after)!;
    expect(c.kind).toBe('section');
    expect(c.sectionId).toBe(1);
    expect(c.unitId).toBe(lastS1);
    // Every letter of the section, once each: the 28 letters.
    expect(new Set(c.letters).size).toBe(c.letters.length);
    expect(c.letters.length).toBe(28);
    expect(c.maxStars).toBe(lessonIds(s1).length * 3);
    expect(c.next?.newSection).toBe(true);
    expect(c.next?.sectionId).toBe(2);
    expect(c.next?.sectionTitle).toBe(CURRICULUM.find((s) => s.id === 2)!.title);
  });

  it('has no next step after the last playable unit', () => {
    const last = playable[playable.length - 1].id;
    const { before, after } = finishingUnit(last);
    const c = celebrationAfter(before, after)!;
    expect(c.kind).toBe('section');
    expect(c.next).toBeUndefined();
  });

  it('every playable unit can be celebrated, in order', () => {
    for (const u of playable) {
      const { before, after } = finishingUnit(u.id);
      const c = celebrationAfter(before, after);
      expect(c?.unitId, u.id).toBe(u.id);
    }
  });
});

describe('celebration screen layout', () => {
  it('shows a unit in one row of big tiles and a section as a grid that fits 390 px', () => {
    const unit = celebrationTileSize(2, 390);
    expect(unit.perRow).toBe(2);
    expect(unit.size).toBeGreaterThanOrEqual(84);
    for (const n of [3, 4, 5, 24, 28]) {
      const { size, perRow } = celebrationTileSize(n, 390);
      expect(size).toBeGreaterThanOrEqual(40);
      expect(size * perRow + 8 * (perRow - 1)).toBeLessThanOrEqual(390 - 32 - 28);
    }
    expect(celebrationTileSize(28, 390).perRow).toBe(7);
  });

  it('lights the letters one after the other, the wave never too long', () => {
    expect(letterAt(1, 2)).toBeGreaterThan(letterAt(0, 2));
    expect(letterAt(27, 28) - letterAt(0, 28)).toBeLessThanOrEqual(1400);
    expect(nextAt(28)).toBeGreaterThan(letterAt(27, 28));
  });

  it('shows the button within 4 s, at once with « Réduire les animations »', () => {
    for (const n of [2, 5, 28]) expect(celebrationButtonAt(n, true)).toBeLessThanOrEqual(4000);
    expect(celebrationButtonAt(28, true, true)).toBe(0);
    expect(letterAt(5, 28, true)).toBe(0);
    expect(nextAt(28, true)).toBe(0);
  });

  it('spreads the burst pieces all around, more for a section', () => {
    const unit = burstPieces('unit');
    const section = burstPieces('section');
    expect(section.length).toBeGreaterThan(unit.length);
    const angles = unit.map((p) => p.angle);
    expect(new Set(angles).size).toBe(angles.length);
    expect(Math.max(...angles)).toBeGreaterThan(270);
  });
});

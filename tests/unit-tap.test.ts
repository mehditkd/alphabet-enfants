import { describe, expect, it } from 'vitest';
import { getUnit } from '../src/core/curriculum';
import { emptyLearner, record, type Learner } from '../src/core/mastery';
import { buildPath, unitTapTarget, type LessonRow, type UnitRow } from '../src/core/path';

// A19 — reviewer follow-up (3): touching any unit banner gives a clear answer.

const units = (v: ReturnType<typeof buildPath>) => v.rows.filter((r): r is UnitRow => r.type === 'unit');
const lessonsOf = (v: ReturnType<typeof buildPath>, unitId: string) =>
  v.rows.filter((r): r is LessonRow => r.type === 'lesson' && r.unitId === unitId);

function masterUnits(unitIds: string[]): Learner {
  let l = emptyLearner();
  for (const id of unitIds) for (const s of getUnit(id).gate) for (let i = 0; i < 12; i++) l = record(l, s, true, 0);
  return l;
}

describe('unitTapTarget', () => {
  it('opens the current lesson when the unit holds it (first day)', () => {
    const v = buildPath(new Map(), emptyLearner());
    const first = units(v)[0];
    expect(unitTapTarget(v, first.unitId)).toEqual({ kind: 'open', lessonId: v.current });
  });

  it('every locked unit — in any section — goes back to the lesson to play', () => {
    const v = buildPath(new Map(), emptyLearner());
    const locked = units(v).filter((u) => u.status === 'locked');
    expect(locked.length).toBeGreaterThan(0);
    expect(locked.some((u) => u.sectionId > 1) || units(v).every((u) => u.sectionId === 1)).toBe(true);
    for (const u of locked) expect(unitTapTarget(v, u.unitId)).toEqual({ kind: 'locked', scrollTo: v.current });
  });

  it('a finished unit opens its first lesson, to replay', () => {
    const u1 = units(buildPath(new Map(), emptyLearner()))[0].unitId;
    const ids = lessonsOf(buildPath(new Map(), emptyLearner()), u1).map((l) => l.lessonId);
    const v = buildPath(new Map(ids.map((id) => [id, 3])), masterUnits([u1]));
    expect(units(v)[0].status).toBe('done');
    expect(unitTapTarget(v, u1)).toEqual({ kind: 'open', lessonId: ids[0] });
    // The next unit is now open and holds the lesson to play.
    const u2 = units(v)[1];
    expect(u2.status).toBe('open');
    expect(unitTapTarget(v, u2.unitId)).toEqual({ kind: 'open', lessonId: v.current });
  });

  it('in an open unit that does not hold the current lesson, picks the first unfinished playable lesson', () => {
    const u1 = units(buildPath(new Map(), emptyLearner()))[0].unitId;
    const ids = lessonsOf(buildPath(new Map(), emptyLearner()), u1).map((l) => l.lessonId);
    // Half of the unit finished: the current lesson is in it.
    const v = buildPath(new Map([[ids[0], 2]]), emptyLearner());
    const t = unitTapTarget(v, u1);
    expect(t.kind).toBe('open');
    if (t.kind === 'open') {
      const row = lessonsOf(v, u1).find((l) => l.lessonId === t.lessonId);
      expect(row?.status).not.toBe('locked');
      expect(row?.status).not.toBe('done');
    }
  });

  it('never targets a locked lesson, and every unit answers something', () => {
    const v = buildPath(new Map(), emptyLearner());
    for (const u of units(v)) {
      const t = unitTapTarget(v, u.unitId);
      if (t.kind === 'open') expect(lessonsOf(v, u.unitId).find((l) => l.lessonId === t.lessonId)?.status).not.toBe('locked');
      else expect(t.scrollTo).toBe(v.current);
    }
  });

  it('an unknown unit is treated as locked', () => {
    const v = buildPath(new Map(), emptyLearner());
    expect(unitTapTarget(v, 'nope').kind).toBe('locked');
  });
});

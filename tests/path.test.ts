import { describe, expect, it } from 'vitest';
import { allLessons, CURRICULUM, getUnit } from '../src/core/curriculum';
import { createProfile, ensureActiveProfile, getSetting, setSetting, updateProfile } from '../src/core/db/repo';
import { migrate } from '../src/core/db/schema';
import { emptyLearner, record, type Learner } from '../src/core/mastery';
import { buildPath, greeting, nodeGlyph, nodeSpeech, zigzagOffset, type LessonRow, type UnitRow } from '../src/core/path';
import { fr } from '../src/i18n/fr';
import { openTestDb } from './helpers/node-sqlite';

const lessons = (v: ReturnType<typeof buildPath>) => v.rows.filter((r): r is LessonRow => r.type === 'lesson');
const units = (v: ReturnType<typeof buildPath>) => v.rows.filter((r): r is UnitRow => r.type === 'unit');

/** A learner who masters every skill of the given units. */
function masterUnits(unitIds: string[]): Learner {
  let l = emptyLearner();
  for (const id of unitIds) for (const s of getUnit(id).gate) for (let i = 0; i < 12; i++) l = record(l, s, true, 0);
  return l;
}

function finish(ids: string[], stars = 3): Map<string, number> {
  return new Map(ids.map((id) => [id, stars]));
}

describe('zigzag', () => {
  it('starts in the middle and swings between -1 and 1', () => {
    const xs = Array.from({ length: 16 }, (_, i) => zigzagOffset(i));
    expect(xs[0]).toBe(0);
    expect(Math.max(...xs)).toBe(1);
    expect(Math.min(...xs)).toBe(-1);
    // Neighbours never jump more than half a step: the path reads as a smooth line.
    for (let i = 1; i < xs.length; i++) expect(Math.abs(xs[i] - xs[i - 1])).toBeLessThanOrEqual(0.5);
  });
});

describe('buildPath for a new child', () => {
  const v = buildPath(new Map(), emptyLearner());

  it('points to the very first lesson (tutorial) and nothing else is open', () => {
    const first = allLessons()[0];
    expect(v.current).toBe(first.id);
    expect(first.tutorial).toBe(true);
    const ls = lessons(v);
    expect(ls[0]).toMatchObject({ lessonId: first.id, status: 'current', stars: 0, offset: 0 });
    expect(ls.slice(1).every((l) => l.status === 'locked')).toBe(true);
    expect(v.rows[v.currentIndex]).toBe(ls[0]);
    expect(greeting(v)).toBe('path.first');
  });

  it('has one section banner per section, skeleton sections not playable', () => {
    const sections = v.rows.filter((r) => r.type === 'section');
    expect(sections.map((s) => s.sectionId)).toEqual(CURRICULUM.map((s) => s.id));
    for (const s of sections) {
      if (s.type !== 'section') continue;
      const detailed = CURRICULUM.find((c) => c.id === s.sectionId)!.detail === 'detailed';
      expect(s.playable).toBe(detailed);
    }
    expect(sections[0]).toMatchObject({ locked: false });
    expect(sections[1]).toMatchObject({ locked: true });
  });

  it('lists every lesson of the curriculum once, in order, under its unit', () => {
    expect(lessons(v).map((l) => l.lessonId)).toEqual(allLessons().map((l) => l.id));
    let unit = '';
    for (const r of v.rows) {
      if (r.type === 'unit') unit = r.unitId;
      if (r.type === 'lesson') expect(r.unitId).toBe(unit);
    }
    expect(units(v)[0]).toMatchObject({ status: 'open', done: 0 });
    expect(units(v).slice(1).every((u) => u.status === 'locked')).toBe(true);
  });

  it('alternates unit colours', () => {
    const tints = units(v).map((u) => u.tint % 2);
    for (let i = 1; i < tints.length; i++) expect(tints[i]).not.toBe(tints[i - 1]);
  });

  it('keys are unique (React list keys)', () => {
    expect(new Set(v.rows.map((r) => r.key)).size).toBe(v.rows.length);
  });
});

describe('buildPath with progress', () => {
  const u1 = getUnit('s1-u1').lessons.map((l) => l.id);

  it('moves to the next lesson and keeps stars of finished ones', () => {
    const v = buildPath(new Map([[u1[0], 2]]), emptyLearner());
    expect(v.current).toBe(u1[1]);
    const ls = lessons(v);
    expect(ls[0]).toMatchObject({ status: 'done', stars: 2 });
    expect(ls[1].status).toBe('current');
    expect(greeting(v)).toBe('path.welcome');
    expect(units(v)[0]).toMatchObject({ done: 1, total: u1.length });
  });

  it('asks to practise again when a unit is finished but not mastered (mastery before progression)', () => {
    const v = buildPath(finish(u1), emptyLearner());
    expect(v.replay).toBe(true);
    expect(v.current).toBe(u1[u1.length - 1]);
    const cur = lessons(v).find((l) => l.lessonId === v.current)!;
    expect(cur).toMatchObject({ status: 'current', replay: true, stars: 3 });
    expect(greeting(v)).toBe('path.replay_gate');
    expect(nodeSpeech(cur)).toBe('path.replay');
    expect(units(v)[0].status).toBe('open');
    expect(units(v)[1].status).toBe('locked');
  });

  it('opens the next unit once the gate is mastered', () => {
    const v = buildPath(finish(u1), masterUnits(['s1-u1']));
    expect(v.replay).toBe(false);
    expect(v.current).toBe(getUnit('s1-u2').lessons[0].id);
    expect(units(v)[0].status).toBe('done');
    expect(units(v)[1].status).toBe('open');
  });

  it('says « all done » when every playable lesson is finished and mastered', () => {
    const all = allLessons().map((l) => l.id);
    const gated = CURRICULUM.flatMap((s) => s.units).filter((u) => u.lessons.length).map((u) => u.id);
    const v = buildPath(finish(all), masterUnits(gated));
    expect(v.current).toBeUndefined();
    expect(v.currentIndex).toBe(-1);
    expect(greeting(v)).toBe('path.all_done');
    expect(units(v).every((u) => u.status === 'done')).toBe(true);
  });

  it('clamps stars between 0 and 3', () => {
    const v = buildPath(new Map([[u1[0], 7]]), emptyLearner());
    expect(lessons(v)[0].stars).toBe(3);
  });
});

describe('node glyphs and speech', () => {
  it('shows the new letter for learn lessons, an icon otherwise', () => {
    const v = buildPath(new Map(), emptyLearner());
    for (const row of lessons(v)) {
      const lesson = allLessons().find((l) => l.id === row.lessonId)!;
      expect(row.glyph).toEqual(nodeGlyph(lesson));
      if (lesson.kind === 'learn') expect(row.glyph.kind).toBe(lesson.syllables ? 'syllable' : lesson.openings ? 'opening' : lesson.verses ? 'verse' : 'letter');
      if (lesson.id.startsWith('s2-assemble')) expect(row.glyph.kind).toBe('assemble');
    }
    expect(nodeGlyph(allLessons().find((l) => l.id === 's1-learn-ba')!)).toEqual({ kind: 'letter', letterId: 'ba' });
    expect(nodeGlyph(allLessons().find((l) => l.id === 's2-forms-jim')!)).toEqual({ kind: 'letter', letterId: 'jim' });
    expect(nodeGlyph(allLessons().find((l) => l.id === 's1-u2-review')!)).toEqual({ kind: 'review' });
    expect(nodeGlyph(allLessons().find((l) => l.id === 's1-u2-practice')!)).toEqual({ kind: 'practice' });
  });

  it('every greeting and node speech is an existing voice phrase', () => {
    const v = buildPath(new Map(), emptyLearner());
    const ids = new Set([greeting(v), ...lessons(v).map(nodeSpeech), 'path.first', 'path.welcome', 'path.all_done', 'path.replay_gate']);
    for (const id of ids) expect(fr.voice).toHaveProperty([id]);
    expect(nodeSpeech(lessons(v)[1])).toBe('path.locked');
    expect(nodeSpeech(lessons(v)[0])).toBe('path.new_letter');
  });
});

describe('ensureActiveProfile', () => {
  async function freshDb() {
    const db = openTestDb();
    await migrate(db);
    return db;
  }

  it('creates a default Petits profile on first launch and makes it active', async () => {
    const db = await freshDb();
    const p = await ensureActiveProfile(db, 'Mon enfant', 1000);
    expect(p).toMatchObject({ name: 'Mon enfant', level: 'petits', dailyGoal: 1 });
    expect(await getSetting(db, 'activeChildId')).toBe(p.id);
    // Idempotent.
    expect((await ensureActiveProfile(db, 'Autre', 2000)).id).toBe(p.id);
  });

  it('keeps the active child, falls back to the first one if it was archived', async () => {
    const db = await freshDb();
    const a = await createProfile(db, { name: 'Amina', level: 'grands' }, 1, 'a');
    const b = await createProfile(db, { name: 'Yusuf', level: 'petits' }, 2, 'b');
    await setSetting(db, 'activeChildId', b.id);
    expect((await ensureActiveProfile(db, 'x', 3)).id).toBe('b');
    await updateProfile(db, 'b', { archived: true });
    expect((await ensureActiveProfile(db, 'x', 4)).id).toBe(a.id);
    expect(await getSetting(db, 'activeChildId')).toBe('a');
  });
});

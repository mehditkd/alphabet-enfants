import { describe, expect, it } from 'vitest';
import {
  cleanName,
  createProfile,
  DEFAULT_SETTINGS,
  deleteProfile,
  getDailyStatus,
  getProfile,
  getSettings,
  getStreak,
  lessonsBetween,
  lessonStars,
  listProfiles,
  loadLearner,
  newId,
  recordLesson,
  saveLearner,
  setPause,
  setSetting,
  updateProfile,
} from '../src/core/db/repo';
import { migrate, MIGRATIONS, SCHEMA_VERSION } from '../src/core/db/schema';
import { emptyLearner, record } from '../src/core/mastery';
import { addDays, clampGoal, computeStreak, dayKey, goalProgress, isDayKey } from '../src/core/streak';
import { openTestDb } from './helpers/node-sqlite';

// Fixed local times (constructor with parts = local time zone, like the phone).
const at = (y: number, m: number, d: number, h = 17) => new Date(y, m - 1, d, h).getTime();

async function freshDb() {
  const db = openTestDb();
  await migrate(db);
  return db;
}

describe('streak (pure)', () => {
  it('formats and shifts local days, including across months and years', () => {
    expect(dayKey(at(2026, 3, 9))).toBe('2026-03-09');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2024-03-01', -1)).toBe('2024-02-29');
    expect(isDayKey('2026-02-30')).toBe(false);
    expect(isDayKey('2026-2-3')).toBe(false);
    expect(isDayKey('2026-12-12')).toBe(true);
  });

  it('counts consecutive days and keeps the streak while today is not done', () => {
    const days = ['2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11'];
    expect(computeStreak(days, [], '2026-12-11')).toEqual({ current: 4, best: 4, doneToday: true });
    expect(computeStreak(days, [], '2026-12-12')).toEqual({ current: 4, best: 4, doneToday: false });
  });

  it('a missed day resets the current streak but not the best', () => {
    const days = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-10'];
    expect(computeStreak(days, [], '2026-12-10')).toEqual({ current: 1, best: 3, doneToday: true });
    expect(computeStreak(days, [], '2026-12-12').current).toBe(0);
  });

  it('paused days neither count nor break the streak', () => {
    const days = ['2026-12-05', '2026-12-06', '2026-12-10'];
    const paused = ['2026-12-07', '2026-12-08', '2026-12-09'];
    expect(computeStreak(days, paused, '2026-12-10')).toEqual({ current: 3, best: 3, doneToday: true });
    // Pause today and yesterday: still alive.
    expect(computeStreak(['2026-12-10'], ['2026-12-11', '2026-12-12'], '2026-12-12').current).toBe(1);
  });

  it('ignores future days and handles no activity', () => {
    expect(computeStreak([], [], '2026-12-12')).toEqual({ current: 0, best: 0, doneToday: false });
    expect(computeStreak(['2026-12-20'], [], '2026-12-12').current).toBe(0);
  });

  it('daily goal is 1 to 3 lessons', () => {
    expect(clampGoal(0)).toBe(1);
    expect(clampGoal(5)).toBe(3);
    expect(clampGoal(NaN)).toBe(1);
    expect(goalProgress(1, 2)).toEqual({ done: 1, goal: 2, reached: false, ratio: 0.5 });
    expect(goalProgress(4, 2)).toEqual({ done: 4, goal: 2, reached: true, ratio: 1 });
  });
});

describe('schema', () => {
  it('migrates a new database to the latest version, and is idempotent', async () => {
    const db = openTestDb();
    expect(await migrate(db)).toBe(SCHEMA_VERSION);
    expect(await migrate(db)).toBe(SCHEMA_VERSION);
    const v = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version', []);
    expect(v?.user_version).toBe(MIGRATIONS.length);
    const tables = (await db.getAllAsync<{ name: string }>("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name", [])).map((t) => t.name);
    expect(tables).toEqual(expect.arrayContaining(['profiles', 'skills', 'confusions', 'lessons_done', 'streak_pauses', 'settings']));
  });

  it('refuses a database from a newer app version', async () => {
    const db = openTestDb();
    await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION + 1}`);
    await expect(migrate(db)).rejects.toThrow(/newer/);
  });

  it('rolls back a failing migration and keeps the previous version', async () => {
    const db = openTestDb();
    const failing = { ...db, execAsync: async (s: string) => (s.includes('CREATE TABLE settings') ? Promise.reject(new Error('boom')) : db.execAsync(s)) };
    await expect(migrate(failing)).rejects.toThrow('boom');
    expect((await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version', []))?.user_version).toBe(0);
  });

  it('persists to a file and survives reopening', async () => {
    const { mkdtempSync } = await import('node:fs');
    const { tmpdir } = await import('node:os');
    const path = `${mkdtempSync(`${tmpdir()}/alif-`)}/alif.db`;
    const a = openTestDb(path);
    await migrate(a);
    await createProfile(a, { name: 'Yasmine', level: 'petits' }, 1, 'p1');
    a.raw.close();
    const b = openTestDb(path);
    await migrate(b);
    expect((await listProfiles(b)).map((p) => p.name)).toEqual(['Yasmine']);
  });
});

describe('profiles', () => {
  it('creates, lists, updates and archives children', async () => {
    const db = await freshDb();
    const a = await createProfile(db, { name: '  Yasmine  ', level: 'petits' }, 10, 'a');
    await createProfile(db, { name: 'Ilyes', level: 'grands', dailyGoal: 9, lanternColor: 'mint' }, 20, 'b');
    expect(a.name).toBe('Yasmine');
    expect((await getProfile(db, 'b'))?.dailyGoal).toBe(3);
    expect((await listProfiles(db)).map((p) => p.id)).toEqual(['a', 'b']);

    const up = await updateProfile(db, 'a', { level: 'grands', dailyGoal: 2 });
    expect(up).toMatchObject({ level: 'grands', dailyGoal: 2, name: 'Yasmine' });
    await updateProfile(db, 'b', { archived: true });
    expect((await listProfiles(db)).map((p) => p.id)).toEqual(['a']);
    expect((await listProfiles(db, true)).length).toBe(2);
  });

  it('validates names and levels', async () => {
    const db = await freshDb();
    expect(cleanName(' Abd   Allah ')).toBe('Abd Allah');
    expect(() => cleanName('   ')).toThrow('name_empty');
    expect(() => cleanName('x'.repeat(31))).toThrow('name_too_long');
    await expect(createProfile(db, { name: 'A', level: 'bebe' as never }, 1)).rejects.toThrow('level_invalid');
    await expect(updateProfile(db, 'nobody', { name: 'B' })).rejects.toThrow('profile_not_found');
  });

  it('makes unique-looking ids', () => {
    expect(newId(1000, () => 0)).toBe('rs-000000');
    expect(newId(1000, () => 0.5)).not.toBe(newId(1000, () => 0.6));
  });

  it('deleting a child removes all their data and unselects them', async () => {
    const db = await freshDb();
    await createProfile(db, { name: 'A', level: 'petits' }, 1, 'a');
    await createProfile(db, { name: 'B', level: 'petits' }, 2, 'b');
    await setSetting(db, 'activeChildId', 'a');
    for (const id of ['a', 'b']) {
      await saveLearner(db, id, record(emptyLearner(), 'ba:recognize', false, 5, 'ta', 'ba'));
      await recordLesson(db, id, { lessonId: 'l1', stars: 3, correct: 5, total: 5, durationMs: 1000 }, at(2026, 12, 12));
      await setPause(db, id, '2026-12-13', true);
    }
    await deleteProfile(db, 'a');
    expect(await getProfile(db, 'a')).toBeNull();
    for (const t of ['skills', 'confusions', 'lessons_done', 'streak_pauses']) {
      const rows = await db.getAllAsync<{ child_id: string }>(`SELECT child_id FROM ${t}`, []);
      expect(rows.map((r) => r.child_id), t).toEqual(['b']);
    }
    expect((await getSettings(db)).activeChildId).toBeNull();
  });
});

describe('learner state', () => {
  it('round-trips the adaptive state exactly, per child', async () => {
    const db = await freshDb();
    await createProfile(db, { name: 'A', level: 'petits' }, 1, 'a');
    await createProfile(db, { name: 'B', level: 'petits' }, 1, 'b');
    let l = emptyLearner();
    l = record(l, 'ba:recognize', true, 1000);
    l = record(l, 'ba:recognize', false, 2000, 'ta', 'ba');
    l = record(l, 'ta:sound', true, 3000);
    await saveLearner(db, 'a', l);
    expect(await loadLearner(db, 'a')).toEqual(l);
    expect(await loadLearner(db, 'b')).toEqual(emptyLearner());

    // Partial save only touches the listed skills.
    const l2 = record(record(l, 'ta:sound', true, 4000), 'ba:recognize', true, 4000);
    await saveLearner(db, 'a', l2, ['ta:sound']);
    const back = await loadLearner(db, 'a');
    expect(back.skills['ta:sound']).toEqual(l2.skills['ta:sound']);
    expect(back.skills['ba:recognize']).toEqual(l.skills['ba:recognize']);
    expect(back.confusions).toEqual({ 'ba>ta': 1 });
  });
});

describe('lessons, streak and daily goal', () => {
  it('records lessons, best stars and the daily status', async () => {
    const db = await freshDb();
    await createProfile(db, { name: 'A', level: 'petits', dailyGoal: 2 }, 1, 'a');
    const r = await recordLesson(db, 'a', { lessonId: 'u1-l1', stars: 5, correct: 6, total: 8, durationMs: 180_000.4 }, at(2026, 12, 10));
    expect(r).toMatchObject({ stars: 3, day: '2026-12-10' });
    await recordLesson(db, 'a', { lessonId: 'u1-l1', stars: 2, correct: 6, total: 8, durationMs: 1 }, at(2026, 12, 11));
    await recordLesson(db, 'a', { lessonId: 'u1-l2', stars: 1, correct: 6, total: 8, durationMs: 1 }, at(2026, 12, 11, 23));
    expect(await lessonStars(db, 'a')).toEqual(new Map([['u1-l1', 3], ['u1-l2', 1]]));
    expect((await lessonsBetween(db, 'a', '2026-12-11', '2026-12-11')).map((x) => x.lessonId)).toEqual(['u1-l1', 'u1-l2']);

    const s = await getDailyStatus(db, 'a', '2026-12-11');
    expect(s.goal).toEqual({ done: 2, goal: 2, reached: true, ratio: 1 });
    expect(s.streak).toEqual({ current: 2, best: 2, doneToday: true });
    expect(s.pausedToday).toBe(false);
  });

  it('a parent pause keeps the streak alive', async () => {
    const db = await freshDb();
    await createProfile(db, { name: 'A', level: 'petits' }, 1, 'a');
    await recordLesson(db, 'a', { lessonId: 'l', stars: 3, correct: 1, total: 1, durationMs: 1 }, at(2026, 12, 9));
    expect((await getStreak(db, 'a', '2026-12-12')).current).toBe(0);
    await setPause(db, 'a', '2026-12-10', true);
    await setPause(db, 'a', '2026-12-11', true);
    await setPause(db, 'a', '2026-12-11', true); // idempotent
    expect((await getStreak(db, 'a', '2026-12-12')).current).toBe(1);
    await setPause(db, 'a', '2026-12-10', false);
    expect((await getStreak(db, 'a', '2026-12-12')).current).toBe(0);
    await expect(setPause(db, 'a', '12/12/2026', true)).rejects.toThrow('day_invalid');
  });
});

describe('settings', () => {
  it('returns defaults, stores typed values and rejects invalid ones', async () => {
    const db = await freshDb();
    expect(await getSettings(db)).toEqual(DEFAULT_SETTINGS);
    await setSetting(db, 'voiceRate', 0.7);
    await setSetting(db, 'reminderTime', '07:30');
    await setSetting(db, 'reminderEnabled', true);
    expect(await getSettings(db)).toMatchObject({ voiceRate: 0.7, reminderTime: '07:30', reminderEnabled: true });
    await expect(setSetting(db, 'reminderTime', '25:00')).rejects.toThrow('setting_invalid');
    await expect(setSetting(db, 'voiceRate', 3)).rejects.toThrow('setting_invalid');
  });

  it('ignores corrupt or unknown rows', async () => {
    const db = await freshDb();
    await db.runAsync('INSERT INTO settings (key, value) VALUES (?, ?), (?, ?), (?, ?)', [
      'voiceRate', '{oops', 'haptics', '"yes"', 'unknown', '1',
    ]);
    expect(await getSettings(db)).toEqual(DEFAULT_SETTINGS);
  });
});

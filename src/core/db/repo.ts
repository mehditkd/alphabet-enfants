// Data access for the local database. Every function takes the database as first argument
// and `now`/`today` explicitly, so it is deterministic and testable.

import type { Learner, SkillState } from '../mastery';
import { clampGoal, computeStreak, dayKey, goalProgress, isDayKey, type DayKey, type GoalProgress, type StreakInfo } from '../streak';
import type { TreasureProgress } from '../treasures';
import type { SqlDb } from './schema';

// ---------- Profiles ----------

export type Level = 'petits' | 'grands';
export const LEVELS: readonly Level[] = ['petits', 'grands'];

/** Colours of the child's lantern, used instead of an avatar (no face, no living being). */
export const LANTERN_COLORS = ['gold', 'indigo', 'mint', 'apricot', 'sky', 'rose'] as const;
export type LanternColor = (typeof LANTERN_COLORS)[number];

export type Profile = {
  id: string;
  name: string;
  level: Level;
  dailyGoal: number;
  lanternColor: LanternColor;
  createdAt: number;
  archived: boolean;
};

type ProfileRow = {
  id: string;
  name: string;
  level: Level;
  daily_goal: number;
  lantern_color: string;
  created_at: number;
  archived: number;
};

export const NAME_MAX = 30;

function toProfile(r: ProfileRow): Profile {
  return {
    id: r.id,
    name: r.name,
    level: r.level,
    dailyGoal: r.daily_goal,
    lanternColor: (LANTERN_COLORS as readonly string[]).includes(r.lantern_color) ? (r.lantern_color as LanternColor) : 'gold',
    createdAt: r.created_at,
    archived: r.archived === 1,
  };
}

/** Trims and validates a child's first name. Throws with a code the UI can translate. */
export function cleanName(name: string): string {
  const n = name.replace(/\s+/g, ' ').trim();
  if (n.length === 0) throw new Error('name_empty');
  if (n.length > NAME_MAX) throw new Error('name_too_long');
  return n;
}

function assertLevel(level: string): asserts level is Level {
  if (!(LEVELS as readonly string[]).includes(level)) throw new Error('level_invalid');
}

export function newId(now: number, random: () => number = Math.random): string {
  return now.toString(36) + '-' + Math.floor(random() * 36 ** 6).toString(36).padStart(6, '0');
}

export type NewProfile = { name: string; level: Level; dailyGoal?: number; lanternColor?: LanternColor };

export async function createProfile(db: SqlDb, input: NewProfile, now: number, id = newId(now)): Promise<Profile> {
  const name = cleanName(input.name);
  assertLevel(input.level);
  const goal = clampGoal(input.dailyGoal ?? 1);
  const color = input.lanternColor ?? 'gold';
  await db.runAsync(
    'INSERT INTO profiles (id, name, level, daily_goal, lantern_color, created_at, archived) VALUES (?, ?, ?, ?, ?, ?, 0)',
    [id, name, input.level, goal, color, now],
  );
  return { id, name, level: input.level, dailyGoal: goal, lanternColor: color, createdAt: now, archived: false };
}

export async function getProfile(db: SqlDb, id: string): Promise<Profile | null> {
  const r = await db.getFirstAsync<ProfileRow>('SELECT * FROM profiles WHERE id = ?', [id]);
  return r ? toProfile(r) : null;
}

/** Profiles in creation order; archived ones only if asked. */
export async function listProfiles(db: SqlDb, includeArchived = false): Promise<Profile[]> {
  const rows = await db.getAllAsync<ProfileRow>(
    includeArchived ? 'SELECT * FROM profiles ORDER BY created_at, id' : 'SELECT * FROM profiles WHERE archived = 0 ORDER BY created_at, id',
    [],
  );
  return rows.map(toProfile);
}

export type ProfilePatch = Partial<Pick<Profile, 'name' | 'level' | 'dailyGoal' | 'lanternColor' | 'archived'>>;

export async function updateProfile(db: SqlDb, id: string, patch: ProfilePatch): Promise<Profile> {
  const current = await getProfile(db, id);
  if (!current) throw new Error('profile_not_found');
  const next: Profile = {
    ...current,
    ...patch,
    name: patch.name !== undefined ? cleanName(patch.name) : current.name,
    dailyGoal: patch.dailyGoal !== undefined ? clampGoal(patch.dailyGoal) : current.dailyGoal,
  };
  assertLevel(next.level);
  await db.runAsync(
    'UPDATE profiles SET name = ?, level = ?, daily_goal = ?, lantern_color = ?, archived = ? WHERE id = ?',
    [next.name, next.level, next.dailyGoal, next.lanternColor, next.archived ? 1 : 0, id],
  );
  return next;
}

/** Deletes a child and all their progress (parent area only, after confirmation). */
export async function deleteProfile(db: SqlDb, id: string): Promise<void> {
  await db.withTransactionAsync(async () => {
    // Explicit deletes: do not rely on foreign_keys being on for this connection.
    for (const table of ['skills', 'confusions', 'lessons_done', 'streak_pauses', 'house_slots', 'treasures_seen']) {
      await db.runAsync(`DELETE FROM ${table} WHERE child_id = ?`, [id]);
    }
    await db.runAsync('DELETE FROM profiles WHERE id = ?', [id]);
  });
  const active = await getSetting(db, 'activeChildId');
  if (active === id) await setSetting(db, 'activeChildId', null);
}

// ---------- Learner (adaptive mastery state) ----------

type SkillRow = { skill_id: string; p: number; attempts: number; last_seen: number; due_at: number; streak: number };

export async function loadLearner(db: SqlDb, childId: string): Promise<Learner> {
  const skills = await db.getAllAsync<SkillRow>(
    'SELECT skill_id, p, attempts, last_seen, due_at, streak FROM skills WHERE child_id = ?',
    [childId],
  );
  const confusions = await db.getAllAsync<{ pair: string; count: number }>(
    'SELECT pair, count FROM confusions WHERE child_id = ?',
    [childId],
  );
  const learner: Learner = { skills: {}, confusions: {} };
  for (const s of skills) {
    learner.skills[s.skill_id] = { p: s.p, attempts: s.attempts, lastSeen: s.last_seen, dueAt: s.due_at, streak: s.streak };
  }
  for (const c of confusions) learner.confusions[c.pair] = c.count;
  return learner;
}

/**
 * Saves the learner. Pass `onlySkills` (e.g. the skills practised in the lesson) to write
 * just those rows; confusions are always written (they are few).
 */
export async function saveLearner(db: SqlDb, childId: string, learner: Learner, onlySkills?: readonly string[]): Promise<void> {
  const ids = onlySkills ?? Object.keys(learner.skills);
  await db.withTransactionAsync(async () => {
    for (const id of ids) {
      const s: SkillState | undefined = learner.skills[id];
      if (!s) continue;
      await db.runAsync(
        `INSERT INTO skills (child_id, skill_id, p, attempts, last_seen, due_at, streak) VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT (child_id, skill_id) DO UPDATE SET
           p = excluded.p, attempts = excluded.attempts, last_seen = excluded.last_seen,
           due_at = excluded.due_at, streak = excluded.streak`,
        [childId, id, s.p, s.attempts, s.lastSeen, s.dueAt, s.streak],
      );
    }
    for (const [pair, count] of Object.entries(learner.confusions)) {
      await db.runAsync(
        `INSERT INTO confusions (child_id, pair, count) VALUES (?, ?, ?)
         ON CONFLICT (child_id, pair) DO UPDATE SET count = excluded.count`,
        [childId, pair, count],
      );
    }
  });
}

// ---------- Lessons ----------

export type LessonResult = {
  lessonId: string;
  /** 0 to 3 stars. */
  stars: number;
  correct: number;
  total: number;
  durationMs: number;
};

export type LessonRecord = LessonResult & { childId: string; finishedAt: number; day: DayKey };

export async function recordLesson(db: SqlDb, childId: string, r: LessonResult, now: number): Promise<LessonRecord> {
  const stars = Math.min(3, Math.max(0, Math.round(r.stars)));
  const day = dayKey(now);
  await db.runAsync(
    'INSERT INTO lessons_done (child_id, lesson_id, finished_at, day, stars, correct, total, duration_ms) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [childId, r.lessonId, now, day, stars, Math.max(0, r.correct), Math.max(0, r.total), Math.max(0, Math.round(r.durationMs))],
  );
  return { ...r, stars, childId, finishedAt: now, day };
}

/** Best stars per finished lesson: the path (A10) uses it for unlocks and display. */
export async function lessonStars(db: SqlDb, childId: string): Promise<Map<string, number>> {
  const rows = await db.getAllAsync<{ lesson_id: string; best: number }>(
    'SELECT lesson_id, MAX(stars) AS best FROM lessons_done WHERE child_id = ? GROUP BY lesson_id',
    [childId],
  );
  return new Map(rows.map((r) => [r.lesson_id, r.best]));
}

export async function lessonsBetween(db: SqlDb, childId: string, fromDay: DayKey, toDay: DayKey): Promise<LessonRecord[]> {
  const rows = await db.getAllAsync<{
    lesson_id: string; finished_at: number; day: string; stars: number; correct: number; total: number; duration_ms: number;
  }>(
    'SELECT lesson_id, finished_at, day, stars, correct, total, duration_ms FROM lessons_done WHERE child_id = ? AND day BETWEEN ? AND ? ORDER BY finished_at',
    [childId, fromDay, toDay],
  );
  return rows.map((r) => ({
    childId, lessonId: r.lesson_id, finishedAt: r.finished_at, day: r.day, stars: r.stars,
    correct: r.correct, total: r.total, durationMs: r.duration_ms,
  }));
}

/** Number of lessons a child ever finished (A31: the report's first advice). */
export async function lessonCount(db: SqlDb, childId: string): Promise<number> {
  const row = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM lessons_done WHERE child_id = ?', [childId]);
  return row?.n ?? 0;
}

// ---------- Streak, pauses and daily goal ----------

export async function setPause(db: SqlDb, childId: string, day: DayKey, paused: boolean): Promise<void> {
  if (!isDayKey(day)) throw new Error('day_invalid');
  if (paused) await db.runAsync('INSERT OR IGNORE INTO streak_pauses (child_id, day) VALUES (?, ?)', [childId, day]);
  else await db.runAsync('DELETE FROM streak_pauses WHERE child_id = ? AND day = ?', [childId, day]);
}

export async function pausedDays(db: SqlDb, childId: string): Promise<DayKey[]> {
  const rows = await db.getAllAsync<{ day: string }>('SELECT day FROM streak_pauses WHERE child_id = ? ORDER BY day', [childId]);
  return rows.map((r) => r.day);
}

export async function getStreak(db: SqlDb, childId: string, today: DayKey): Promise<StreakInfo> {
  const active = await db.getAllAsync<{ day: string }>('SELECT DISTINCT day FROM lessons_done WHERE child_id = ?', [childId]);
  return computeStreak(active.map((r) => r.day), await pausedDays(db, childId), today);
}

/** A20: lessons finished per day and paused days, for the day screen after a lesson. */
export type DayHistory = { lessonsByDay: Record<DayKey, number>; paused: DayKey[] };

export async function dayHistory(db: SqlDb, childId: string): Promise<DayHistory> {
  const rows = await db.getAllAsync<{ day: string; n: number }>(
    'SELECT day, COUNT(*) AS n FROM lessons_done WHERE child_id = ? GROUP BY day',
    [childId],
  );
  const lessonsByDay: Record<DayKey, number> = {};
  for (const r of rows) lessonsByDay[r.day] = r.n;
  return { lessonsByDay, paused: await pausedDays(db, childId) };
}

export type DailyStatus = { goal: GoalProgress; streak: StreakInfo; pausedToday: boolean };

/** Everything the home screen needs about today, in one call. */
export async function getDailyStatus(db: SqlDb, childId: string, today: DayKey): Promise<DailyStatus> {
  const profile = await getProfile(db, childId);
  if (!profile) throw new Error('profile_not_found');
  const row = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM lessons_done WHERE child_id = ? AND day = ?', [childId, today]);
  const paused = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM streak_pauses WHERE child_id = ? AND day = ?', [childId, today]);
  return {
    goal: goalProgress(row?.n ?? 0, profile.dailyGoal),
    streak: await getStreak(db, childId, today),
    pausedToday: (paused?.n ?? 0) > 0,
  };
}

// ---------- Settings (whole app, set in the parent area) ----------

export type Settings = {
  /** Child currently using the app. */
  activeChildId: string | null;
  /** Speech rate for the synthetic voice (0.5–1.2). */
  voiceRate: number;
  /** Local reminder for the parent (A30). */
  reminderEnabled: boolean;
  /** "HH:MM", local time. */
  reminderTime: string;
  /** Vibrations on answers. */
  haptics: boolean;
  /** Short non-musical sounds on answers (A08). */
  sounds: boolean;
  /**
   * A08: in how many lessons each child already heard the spoken instruction of each exercise
   * kind. Key `<childId>:<kind>`. Petits hear it only the first times (lesson.ts).
   */
  spokenInstructions: Record<string, number>;
  /** A61: an adult checks the pronunciation in speaking exercises (« Bien dit / À refaire »). */
  speakingCheck: boolean;
  /** A66: every lesson is open (teacher mode, parent setting). */
  openAll: boolean;
  /** A61: best flash challenge score of each child (key: child id). */
  flashBest: Record<string, number>;
};

export const DEFAULT_SETTINGS: Settings = {
  activeChildId: null,
  voiceRate: 0.85,
  reminderEnabled: false,
  reminderTime: '18:00',
  haptics: true,
  sounds: true,
  spokenInstructions: {},
  speakingCheck: false,
  openAll: false,
  flashBest: {},
};

type Validators = { [K in keyof Settings]: (v: unknown) => v is Settings[K] };

const VALID: Validators = {
  activeChildId: (v): v is string | null => v === null || (typeof v === 'string' && v.length > 0),
  voiceRate: (v): v is number => typeof v === 'number' && v >= 0.5 && v <= 1.2,
  reminderEnabled: (v): v is boolean => typeof v === 'boolean',
  reminderTime: (v): v is string => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v),
  haptics: (v): v is boolean => typeof v === 'boolean',
  sounds: (v): v is boolean => typeof v === 'boolean',
  spokenInstructions: (v): v is Record<string, number> => isCounts(v),
  speakingCheck: (v): v is boolean => typeof v === 'boolean',
  openAll: (v): v is boolean => typeof v === 'boolean',
  flashBest: (v): v is Record<string, number> => isCounts(v),
};

function isCounts(v: unknown): v is Record<string, number> {
  return typeof v === 'object' && v !== null && !Array.isArray(v) &&
    Object.values(v).every((n) => typeof n === 'number' && Number.isInteger(n) && n >= 0);
}

/** A61: saves a new best flash score for a child (only if better). */
export async function saveFlashBest(db: SqlDb, childId: string, score: number): Promise<void> {
  const current = await getSetting(db, 'flashBest');
  if ((current[childId] ?? 0) >= score) return;
  await setSetting(db, 'flashBest', { ...current, [childId]: score });
}

function isSettingKey(k: string): k is keyof Settings {
  return k in DEFAULT_SETTINGS;
}

/** All settings, with defaults for anything missing or unreadable. */
export async function getSettings(db: SqlDb): Promise<Settings> {
  const rows = await db.getAllAsync<{ key: string; value: string }>('SELECT key, value FROM settings', []);
  const out: Settings = { ...DEFAULT_SETTINGS };
  for (const { key, value } of rows) {
    if (!isSettingKey(key)) continue;
    try {
      const v: unknown = JSON.parse(value);
      if (VALID[key](v)) (out as Record<string, unknown>)[key] = v;
    } catch {
      // Corrupt value: keep the default.
    }
  }
  return out;
}

export async function getSetting<K extends keyof Settings>(db: SqlDb, key: K): Promise<Settings[K]> {
  return (await getSettings(db))[key];
}

export async function setSetting<K extends keyof Settings>(db: SqlDb, key: K, value: Settings[K]): Promise<void> {
  if (!VALID[key](value)) throw new Error(`setting_invalid:${key}`);
  await db.runAsync(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value',
    [key, JSON.stringify(value)],
  );
}

/** A08: notes that a child heard the spoken instructions of these exercise kinds in a lesson. */
export async function markInstructionsHeard(db: SqlDb, childId: string, kinds: readonly string[]): Promise<void> {
  if (kinds.length === 0) return;
  const current = await getSetting(db, 'spokenInstructions');
  const nextValue = { ...current };
  for (const k of new Set(kinds)) {
    const key = `${childId}:${k}`;
    nextValue[key] = (nextValue[key] ?? 0) + 1;
  }
  await setSetting(db, 'spokenInstructions', nextValue);
}

// ---------- Treasures and house (A21) ----------

/** What the treasures are computed from: all stars won, and the best streak ever. */
export async function treasureProgress(db: SqlDb, childId: string, today: DayKey): Promise<TreasureProgress> {
  const row = await db.getFirstAsync<{ n: number | null }>('SELECT SUM(stars) AS n FROM lessons_done WHERE child_id = ?', [childId]);
  const streak = await getStreak(db, childId, today);
  return { stars: row?.n ?? 0, bestStreak: streak.best };
}

/** Where each treasure stands in the house (raw: clean it with cleanPlacement before showing). */
export async function loadHouse(db: SqlDb, childId: string): Promise<Record<string, string>> {
  const rows = await db.getAllAsync<{ slot: string; treasure_id: string }>(
    'SELECT slot, treasure_id FROM house_slots WHERE child_id = ?',
    [childId],
  );
  return Object.fromEntries(rows.map((r) => [r.slot, r.treasure_id]));
}

/** Replaces the whole house of a child (a swap touches two rows: one transaction). */
export async function saveHouse(db: SqlDb, childId: string, placement: Readonly<Record<string, string>>): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM house_slots WHERE child_id = ?', [childId]);
    for (const [slot, treasureId] of Object.entries(placement)) {
      await db.runAsync('INSERT INTO house_slots (child_id, slot, treasure_id) VALUES (?, ?, ?)', [childId, slot, treasureId]);
    }
  });
}

export async function seenTreasures(db: SqlDb, childId: string): Promise<Set<string>> {
  const rows = await db.getAllAsync<{ treasure_id: string }>('SELECT treasure_id FROM treasures_seen WHERE child_id = ?', [childId]);
  return new Set(rows.map((r) => r.treasure_id));
}

export async function markTreasuresSeen(db: SqlDb, childId: string, ids: readonly string[], now: number): Promise<void> {
  for (const id of new Set(ids)) {
    await db.runAsync('INSERT OR IGNORE INTO treasures_seen (child_id, treasure_id, seen_at) VALUES (?, ?, ?)', [childId, id, now]);
  }
}

// ---------- Active child ----------

/**
 * The child using the app. On first launch (no profile yet) a default « Petits » profile is
 * created so a child can start right away; the parent renames or configures it later (A30).
 * If the active child was deleted or archived, falls back to the first remaining profile.
 */
export async function ensureActiveProfile(db: SqlDb, defaultName: string, now: number): Promise<Profile> {
  const activeId = await getSetting(db, 'activeChildId');
  if (activeId) {
    const p = await getProfile(db, activeId);
    if (p && !p.archived) return p;
  }
  const first = (await listProfiles(db))[0] ?? (await createProfile(db, { name: defaultName, level: 'petits' }, now));
  await setSetting(db, 'activeChildId', first.id);
  return first;
}

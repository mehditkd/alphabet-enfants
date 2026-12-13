// Local database schema and migrations. Pure TypeScript: works with expo-sqlite on the phone
// and with node:sqlite in tests, through the small `SqlDb` interface below.
//
// Rules for future changes:
// - NEVER edit or reorder an existing migration: children's progress lives in these tables.
// - Add a new entry at the end of MIGRATIONS; it runs once, in a transaction, on every device.
// - Never delete the database to "fix" a migration.

export type SqlValue = string | number | null;

/** The subset of expo-sqlite's SQLiteDatabase that the app uses. */
export interface SqlDb {
  execAsync(source: string): Promise<void>;
  runAsync(source: string, params: SqlValue[]): Promise<{ changes: number; lastInsertRowId: number }>;
  getFirstAsync<T>(source: string, params: SqlValue[]): Promise<T | null>;
  getAllAsync<T>(source: string, params: SqlValue[]): Promise<T[]>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
}

export const MIGRATIONS: readonly string[] = [
  // v1 — A04: profiles, adaptive learner state, lessons, streak pauses, settings.
  `
  CREATE TABLE profiles (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    level TEXT NOT NULL CHECK (level IN ('petits', 'grands')),
    daily_goal INTEGER NOT NULL DEFAULT 1 CHECK (daily_goal BETWEEN 1 AND 3),
    lantern_color TEXT NOT NULL DEFAULT 'gold',
    created_at INTEGER NOT NULL,
    archived INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE skills (
    child_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    skill_id TEXT NOT NULL,
    p REAL NOT NULL,
    attempts INTEGER NOT NULL,
    last_seen INTEGER NOT NULL,
    due_at INTEGER NOT NULL,
    streak INTEGER NOT NULL,
    PRIMARY KEY (child_id, skill_id)
  );

  CREATE TABLE confusions (
    child_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    pair TEXT NOT NULL,
    count INTEGER NOT NULL,
    PRIMARY KEY (child_id, pair)
  );

  CREATE TABLE lessons_done (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    child_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    lesson_id TEXT NOT NULL,
    finished_at INTEGER NOT NULL,
    day TEXT NOT NULL,
    stars INTEGER NOT NULL CHECK (stars BETWEEN 0 AND 3),
    correct INTEGER NOT NULL,
    total INTEGER NOT NULL,
    duration_ms INTEGER NOT NULL
  );
  CREATE INDEX lessons_done_child_day ON lessons_done (child_id, day);
  CREATE INDEX lessons_done_child_lesson ON lessons_done (child_id, lesson_id);

  CREATE TABLE streak_pauses (
    child_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    day TEXT NOT NULL,
    PRIMARY KEY (child_id, day)
  );

  CREATE TABLE settings (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  );
  `,
  // v2 — A21: where each treasure stands in the child's house, and treasures already seen.
  // What a child owns is not stored: it comes from the lessons done (src/core/treasures.ts).
  `
  CREATE TABLE house_slots (
    child_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    slot TEXT NOT NULL,
    treasure_id TEXT NOT NULL,
    PRIMARY KEY (child_id, slot),
    UNIQUE (child_id, treasure_id)
  );

  CREATE TABLE treasures_seen (
    child_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    treasure_id TEXT NOT NULL,
    seen_at INTEGER NOT NULL,
    PRIMARY KEY (child_id, treasure_id)
  );
  `,
];

export const SCHEMA_VERSION = MIGRATIONS.length;

/**
 * Brings the database up to SCHEMA_VERSION. Each migration and its version bump run in one
 * transaction, so a failure leaves the previous version intact. Safe to call at every start.
 */
export async function migrate(db: SqlDb): Promise<number> {
  // Connection settings: outside any transaction.
  await db.execAsync('PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version', []);
  const from = row?.user_version ?? 0;
  if (from > SCHEMA_VERSION) {
    throw new Error(`Database version ${from} is newer than this app (${SCHEMA_VERSION})`);
  }
  for (let v = from; v < SCHEMA_VERSION; v++) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(MIGRATIONS[v]);
      // PRAGMA does not accept bound parameters; v is a trusted integer.
      await db.execAsync(`PRAGMA user_version = ${v + 1}`);
    });
  }
  return SCHEMA_VERSION;
}

// Test adapter: exposes node:sqlite (Node ≥ 22) through the same SqlDb interface as expo-sqlite,
// so the real SQL runs in tests.
import { DatabaseSync } from 'node:sqlite';
import type { SqlDb, SqlValue } from '../../src/core/db/schema';

export function openTestDb(path = ':memory:'): SqlDb & { raw: DatabaseSync } {
  const raw = new DatabaseSync(path);
  return {
    raw,
    async execAsync(source) {
      raw.exec(source);
    },
    async runAsync(source, params: SqlValue[]) {
      const r = raw.prepare(source).run(...params);
      return { changes: Number(r.changes), lastInsertRowId: Number(r.lastInsertRowid) };
    },
    async getFirstAsync<T>(source: string, params: SqlValue[]) {
      return (raw.prepare(source).get(...params) as T | undefined) ?? null;
    },
    async getAllAsync<T>(source: string, params: SqlValue[]) {
      return raw.prepare(source).all(...params) as T[];
    },
    async withTransactionAsync(task) {
      raw.exec('BEGIN');
      try {
        await task();
        raw.exec('COMMIT');
      } catch (e) {
        raw.exec('ROLLBACK');
        throw e;
      }
    },
  };
}

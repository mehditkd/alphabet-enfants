import { SQLiteProvider, useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import type { ReactNode } from 'react';
import { migrate, type SqlDb } from '../core/db/schema';

// The app's single local database. Everything stays on the phone (SPEC: no data sent online).
export const DATABASE_NAME = 'alif.db';

async function init(db: SQLiteDatabase) {
  // Connection settings must be applied outside a transaction.
  await db.execAsync('PRAGMA journal_mode = WAL;');
  await migrate(db);
}

type Props = { children: ReactNode; onError?: (e: Error) => void };

/**
 * Opens and migrates the database before rendering its children.
 * Mount once, near the root (e.g. in src/app/_layout.tsx).
 */
export function DatabaseProvider({ children, onError }: Props) {
  return (
    <SQLiteProvider databaseName={DATABASE_NAME} onInit={init} onError={onError}>
      {children}
    </SQLiteProvider>
  );
}

/** The database, to pass to the functions of src/core/db/repo.ts. */
export function useDb(): SqlDb {
  return useSQLiteContext();
}

import SQLite, { SQLiteDatabase } from 'react-native-sqlite-storage';

SQLite.enablePromise(true);

const DB_NAME = 'stepper.db';
const SCHEMA_VERSION = 1;

let dbInstance: SQLiteDatabase | null = null;
let openPromise: Promise<SQLiteDatabase> | null = null;

const MIGRATIONS: string[] = [
  `CREATE TABLE IF NOT EXISTS daily_activity (
    date TEXT PRIMARY KEY NOT NULL,
    steps INTEGER NOT NULL DEFAULT 0,
    distance_meters REAL,
    calories REAL,
    active_minutes INTEGER,
    goal INTEGER NOT NULL,
    goal_completed INTEGER NOT NULL DEFAULT 0,
    source TEXT,
    last_synced_at TEXT,
    hourly_json TEXT
  );`,
  'CREATE INDEX IF NOT EXISTS idx_daily_activity_date ON daily_activity(date);',
  `CREATE TABLE IF NOT EXISTS user_profile (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    age INTEGER,
    height_cm REAL,
    weight_kg REAL,
    sex TEXT,
    created_at TEXT NOT NULL,
    onboarding_completed_at TEXT
  );`,
  `CREATE TABLE IF NOT EXISTS goals (
    id TEXT PRIMARY KEY NOT NULL,
    metric TEXT NOT NULL,
    period TEXT NOT NULL,
    target INTEGER NOT NULL,
    is_active INTEGER NOT NULL DEFAULT 1,
    updated_at TEXT NOT NULL
  );`,
  `CREATE TABLE IF NOT EXISTS sync_status (
    platform TEXT PRIMARY KEY NOT NULL,
    state TEXT NOT NULL,
    last_synced_at TEXT,
    last_error_message TEXT
  );`,
  `CREATE TABLE IF NOT EXISTS app_settings (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  );`,
  `CREATE TABLE IF NOT EXISTS raw_step_records (
    id TEXT PRIMARY KEY NOT NULL,
    source TEXT NOT NULL,
    source_id TEXT NOT NULL,
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    steps REAL NOT NULL,
    recorded_at TEXT NOT NULL,
    local_date TEXT NOT NULL
  );`,
  'CREATE INDEX IF NOT EXISTS idx_raw_step_records_local_date ON raw_step_records(local_date);',
];

async function runMigrations(db: SQLiteDatabase): Promise<void> {
  await db.executeSql(
    'CREATE TABLE IF NOT EXISTS schema_meta (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);',
  );
  for (const statement of MIGRATIONS) {
    await db.executeSql(statement);
  }
  await db.executeSql(
    'INSERT OR REPLACE INTO schema_meta (key, value) VALUES (\'version\', ?);',
    [String(SCHEMA_VERSION)],
  );
}

/**
 * Opens (and lazily migrates) the local SQLite database. Safe to call
 * repeatedly — subsequent calls resolve to the same connection. If the
 * database file is corrupted, openDatabase/executeSql rejects; callers
 * (see storageService.ts) fall back to an in-memory empty state rather
 * than crashing the app.
 */
export async function getDatabase(): Promise<SQLiteDatabase> {
  if (dbInstance) {return dbInstance;}
  if (!openPromise) {
    openPromise = SQLite.openDatabase({ name: DB_NAME, location: 'default' }).then(async (db) => {
      await runMigrations(db);
      dbInstance = db;
      return db;
    });
  }
  return openPromise;
}

export async function closeDatabase(): Promise<void> {
  if (dbInstance) {
    await dbInstance.close();
    dbInstance = null;
    openPromise = null;
  }
}

/** Used only by the "Delete Data" settings action. */
export async function wipeAllData(): Promise<void> {
  const db = await getDatabase();
  await db.transaction((tx) => {
    tx.executeSql('DELETE FROM daily_activity');
    tx.executeSql('DELETE FROM raw_step_records');
    tx.executeSql('DELETE FROM goals');
    tx.executeSql('DELETE FROM sync_status');
  });
}

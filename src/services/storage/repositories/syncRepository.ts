import { getDatabase } from '../database';
import type { HealthPlatform, SyncState, SyncStatus } from '../../../types/models';

function rowToStatus(row: any): SyncStatus {
  return {
    platform: row.platform as HealthPlatform,
    state: row.state as SyncState,
    lastSyncedAt: row.last_synced_at ?? null,
    lastErrorMessage: row.last_error_message ?? null,
  };
}

export async function saveSyncStatus(status: SyncStatus): Promise<void> {
  const db = await getDatabase();
  await db.executeSql(
    `INSERT INTO sync_status (platform, state, last_synced_at, last_error_message)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(platform) DO UPDATE SET
      state=excluded.state, last_synced_at=excluded.last_synced_at, last_error_message=excluded.last_error_message;`,
    [status.platform, status.state, status.lastSyncedAt, status.lastErrorMessage],
  );
}

export async function getSyncStatus(platform: HealthPlatform): Promise<SyncStatus | null> {
  const db = await getDatabase();
  const [result] = await db.executeSql('SELECT * FROM sync_status WHERE platform = ? LIMIT 1', [
    platform,
  ]);
  if (result.rows.length === 0) {return null;}
  return rowToStatus(result.rows.item(0));
}

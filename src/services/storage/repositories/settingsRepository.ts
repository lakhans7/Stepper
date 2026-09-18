import { getDatabase } from '../database';
import type { AppSettings } from '../../../types/models';

export const DEFAULT_SETTINGS: AppSettings = {
  themeMode: 'system',
  distanceUnit: 'km',
  notificationsEnabled: true,
  goalReminderEnabled: true,
  goalAchievedNotificationEnabled: true,
  inactivityNudgeEnabled: true,
};

export async function getSettings(): Promise<AppSettings> {
  const db = await getDatabase();
  const [result] = await db.executeSql('SELECT key, value FROM app_settings');
  const stored: Record<string, string> = {};
  for (let i = 0; i < result.rows.length; i++) {
    const row = result.rows.item(i);
    stored[row.key] = row.value;
  }
  return {
    themeMode: (stored.themeMode as AppSettings['themeMode']) ?? DEFAULT_SETTINGS.themeMode,
    distanceUnit: (stored.distanceUnit as AppSettings['distanceUnit']) ?? DEFAULT_SETTINGS.distanceUnit,
    notificationsEnabled: stored.notificationsEnabled
      ? stored.notificationsEnabled === 'true'
      : DEFAULT_SETTINGS.notificationsEnabled,
    goalReminderEnabled: stored.goalReminderEnabled
      ? stored.goalReminderEnabled === 'true'
      : DEFAULT_SETTINGS.goalReminderEnabled,
    goalAchievedNotificationEnabled: stored.goalAchievedNotificationEnabled
      ? stored.goalAchievedNotificationEnabled === 'true'
      : DEFAULT_SETTINGS.goalAchievedNotificationEnabled,
    inactivityNudgeEnabled: stored.inactivityNudgeEnabled
      ? stored.inactivityNudgeEnabled === 'true'
      : DEFAULT_SETTINGS.inactivityNudgeEnabled,
  };
}

export async function setSetting<K extends keyof AppSettings>(
  key: K,
  value: AppSettings[K],
): Promise<void> {
  const db = await getDatabase();
  await db.executeSql(
    `INSERT INTO app_settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value;`,
    [key, String(value)],
  );
}

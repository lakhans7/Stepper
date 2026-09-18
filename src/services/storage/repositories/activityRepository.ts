import { getDatabase } from '../database';
import type { DailyActivity, HourlyStepBucket } from '../../../types/models';

function rowToActivity(row: any): DailyActivity {
  return {
    date: row.date,
    steps: row.steps ?? 0,
    distanceMeters: row.distance_meters,
    calories: row.calories,
    activeMinutes: row.active_minutes,
    goal: row.goal,
    goalCompleted: !!row.goal_completed,
    source: row.source ?? null,
    lastSyncedAt: row.last_synced_at ?? null,
    hourly: row.hourly_json ? (JSON.parse(row.hourly_json) as HourlyStepBucket[]) : null,
  };
}

export async function upsertDailyActivity(activity: DailyActivity): Promise<void> {
  const db = await getDatabase();
  await db.executeSql(
    `INSERT INTO daily_activity
      (date, steps, distance_meters, calories, active_minutes, goal, goal_completed, source, last_synced_at, hourly_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(date) DO UPDATE SET
      steps=excluded.steps,
      distance_meters=excluded.distance_meters,
      calories=excluded.calories,
      active_minutes=excluded.active_minutes,
      goal=excluded.goal,
      goal_completed=excluded.goal_completed,
      source=excluded.source,
      last_synced_at=excluded.last_synced_at,
      hourly_json=excluded.hourly_json;`,
    [
      activity.date,
      activity.steps,
      activity.distanceMeters,
      activity.calories,
      activity.activeMinutes,
      activity.goal,
      activity.goalCompleted ? 1 : 0,
      activity.source,
      activity.lastSyncedAt,
      activity.hourly ? JSON.stringify(activity.hourly) : null,
    ],
  );
}

export async function upsertDailyActivities(activities: DailyActivity[]): Promise<void> {
  const db = await getDatabase();
  await db.transaction((tx) => {
    for (const activity of activities) {
      tx.executeSql(
        `INSERT INTO daily_activity
          (date, steps, distance_meters, calories, active_minutes, goal, goal_completed, source, last_synced_at, hourly_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(date) DO UPDATE SET
          steps=excluded.steps,
          distance_meters=excluded.distance_meters,
          calories=excluded.calories,
          active_minutes=excluded.active_minutes,
          goal=excluded.goal,
          goal_completed=excluded.goal_completed,
          source=excluded.source,
          last_synced_at=excluded.last_synced_at,
          hourly_json=excluded.hourly_json;`,
        [
          activity.date,
          activity.steps,
          activity.distanceMeters,
          activity.calories,
          activity.activeMinutes,
          activity.goal,
          activity.goalCompleted ? 1 : 0,
          activity.source,
          activity.lastSyncedAt,
          activity.hourly ? JSON.stringify(activity.hourly) : null,
        ],
      );
    }
  });
}

export async function getDailyActivity(date: string): Promise<DailyActivity | null> {
  const db = await getDatabase();
  const [result] = await db.executeSql('SELECT * FROM daily_activity WHERE date = ? LIMIT 1', [date]);
  if (result.rows.length === 0) {return null;}
  return rowToActivity(result.rows.item(0));
}

export async function getDailyActivitiesInRange(start: string, end: string): Promise<DailyActivity[]> {
  const db = await getDatabase();
  const [result] = await db.executeSql(
    'SELECT * FROM daily_activity WHERE date >= ? AND date <= ? ORDER BY date ASC',
    [start, end],
  );
  const rows: DailyActivity[] = [];
  for (let i = 0; i < result.rows.length; i++) {
    rows.push(rowToActivity(result.rows.item(i)));
  }
  return rows;
}

export async function getAllDailyActivities(): Promise<DailyActivity[]> {
  const db = await getDatabase();
  const [result] = await db.executeSql('SELECT * FROM daily_activity ORDER BY date ASC');
  const rows: DailyActivity[] = [];
  for (let i = 0; i < result.rows.length; i++) {
    rows.push(rowToActivity(result.rows.item(i)));
  }
  return rows;
}

export async function getEarliestActivityDate(): Promise<string | null> {
  const db = await getDatabase();
  const [result] = await db.executeSql('SELECT MIN(date) as d FROM daily_activity');
  const value = result.rows.item(0)?.d;
  return value ?? null;
}

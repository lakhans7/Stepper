import { getDatabase } from '../database';
import type { Goal, GoalMetric, GoalPeriod } from '../../../types/models';

function rowToGoal(row: any): Goal {
  return {
    id: row.id,
    metric: row.metric as GoalMetric,
    period: row.period as GoalPeriod,
    target: row.target,
    isActive: !!row.is_active,
    updatedAt: row.updated_at,
  };
}

export async function upsertGoal(goal: Goal): Promise<void> {
  const db = await getDatabase();
  await db.executeSql(
    `INSERT INTO goals (id, metric, period, target, is_active, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
      metric=excluded.metric, period=excluded.period, target=excluded.target,
      is_active=excluded.is_active, updated_at=excluded.updated_at;`,
    [goal.id, goal.metric, goal.period, goal.target, goal.isActive ? 1 : 0, goal.updatedAt],
  );
}

export async function getActiveGoal(metric: GoalMetric, period: GoalPeriod): Promise<Goal | null> {
  const db = await getDatabase();
  const [result] = await db.executeSql(
    'SELECT * FROM goals WHERE metric = ? AND period = ? AND is_active = 1 ORDER BY updated_at DESC LIMIT 1',
    [metric, period],
  );
  if (result.rows.length === 0) {return null;}
  return rowToGoal(result.rows.item(0));
}

export async function getAllGoals(): Promise<Goal[]> {
  const db = await getDatabase();
  const [result] = await db.executeSql('SELECT * FROM goals ORDER BY updated_at DESC');
  const goals: Goal[] = [];
  for (let i = 0; i < result.rows.length; i++) {goals.push(rowToGoal(result.rows.item(i)));}
  return goals;
}

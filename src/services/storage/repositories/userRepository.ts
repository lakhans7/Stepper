import { getDatabase } from '../database';
import type { Sex, User } from '../../../types/models';

const LOCAL_USER_ID = 'local_user';

function rowToUser(row: any): User {
  return {
    id: row.id,
    name: row.name,
    age: row.age ?? undefined,
    heightCm: row.height_cm ?? undefined,
    weightKg: row.weight_kg ?? undefined,
    sex: (row.sex as Sex) ?? undefined,
    createdAt: row.created_at,
    onboardingCompletedAt: row.onboarding_completed_at ?? undefined,
  };
}

export async function getUser(): Promise<User | null> {
  const db = await getDatabase();
  const [result] = await db.executeSql('SELECT * FROM user_profile WHERE id = ? LIMIT 1', [
    LOCAL_USER_ID,
  ]);
  if (result.rows.length === 0) {return null;}
  return rowToUser(result.rows.item(0));
}

export async function saveUser(user: Omit<User, 'id'>): Promise<User> {
  const db = await getDatabase();
  const full: User = { ...user, id: LOCAL_USER_ID };
  await db.executeSql(
    `INSERT INTO user_profile (id, name, age, height_cm, weight_kg, sex, created_at, onboarding_completed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
      name=excluded.name, age=excluded.age, height_cm=excluded.height_cm, weight_kg=excluded.weight_kg,
      sex=excluded.sex, onboarding_completed_at=excluded.onboarding_completed_at;`,
    [
      full.id,
      full.name,
      full.age ?? null,
      full.heightCm ?? null,
      full.weightKg ?? null,
      full.sex ?? null,
      full.createdAt,
      full.onboardingCompletedAt ?? null,
    ],
  );
  return full;
}

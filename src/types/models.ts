/**
 * Core domain models for Stepper.
 *
 * Dates that identify a "day" are always local-calendar-date strings in
 * `YYYY-MM-DD` form (see src/domain/dates.ts). They are never UTC dates,
 * because a day boundary must follow the user's local timezone.
 */

export type LocalDateString = string; // 'YYYY-MM-DD', local calendar date
export type IsoTimestamp = string; // full ISO-8601 instant, e.g. from Date#toISOString()

export type HealthPlatform = 'apple_health' | 'health_connect' | 'device_sensor' | 'manual';

export type Sex = 'male' | 'female' | 'unspecified';

export interface User {
  id: string;
  name: string;
  age?: number;
  heightCm?: number;
  weightKg?: number;
  sex?: Sex;
  createdAt: IsoTimestamp;
  onboardingCompletedAt?: IsoTimestamp;
}

/** A single raw sample as reported by a health source, before aggregation/dedup. */
export interface StepRecord {
  id: string;
  source: HealthPlatform;
  sourceId: string; // the id/bundle the platform reports the sample as coming from, e.g. "Apple Watch"
  startTime: IsoTimestamp;
  endTime: IsoTimestamp;
  steps: number;
  recordedAt: IsoTimestamp;
}

export interface HealthSource {
  platform: HealthPlatform;
  displayName: string;
  isAvailable: boolean;
  isAuthorized: boolean;
  deniedPermissions: string[];
  lastSyncedAt?: IsoTimestamp;
}

/** The finalized, de-duplicated activity totals for one local calendar day. */
export interface DailyActivity {
  date: LocalDateString;
  steps: number;
  distanceMeters: number | null;
  calories: number | null;
  activeMinutes: number | null;
  goal: number;
  goalCompleted: boolean;
  source: HealthPlatform | null;
  lastSyncedAt: IsoTimestamp | null;
  hourly: HourlyStepBucket[] | null;
}

export interface HourlyStepBucket {
  hour: number; // 0-23, local time
  steps: number;
}

export type GoalMetric = 'steps' | 'distance';
export type GoalPeriod = 'daily' | 'weekly' | 'monthly';

export interface Goal {
  id: string;
  metric: GoalMetric;
  period: GoalPeriod;
  target: number; // steps, or meters for distance goals
  isActive: boolean;
  updatedAt: IsoTimestamp;
}

export interface Streak {
  currentStreak: number;
  longestStreak: number;
  lastAchievedDate: LocalDateString | null;
  /** Dates with no health data are excluded rather than counted as breaks. */
  streakType: 'goal_achievement';
}

export interface DailyStats {
  date: LocalDateString;
  activity: DailyActivity;
}

export interface WeeklyStats {
  weekStart: LocalDateString; // Monday
  weekEnd: LocalDateString; // Sunday
  days: DailyActivity[];
  totalSteps: number;
  averageSteps: number;
  totalDistanceMeters: number;
  totalCalories: number;
  goalAchievedDays: number;
  bestDay: DailyActivity | null;
}

export interface MonthlyStats {
  year: number;
  month: number; // 1-12
  days: DailyActivity[];
  totalSteps: number;
  averageSteps: number;
  totalDistanceMeters: number;
  totalCalories: number;
  goalAchievedDays: number;
  daysWithData: number;
  bestDay: DailyActivity | null;
  goalCompletionRate: number; // 0-1, over days with data
}

export interface YearlyStats {
  year: number;
  months: MonthlyStats[];
  totalSteps: number;
  averageSteps: number;
  totalDistanceMeters: number;
  totalCalories: number;
  bestDay: DailyActivity | null;
  bestMonth: MonthlyStats | null;
  goalAchievementRate: number; // 0-1
  daysWithData: number;
}

export interface PeriodComparison {
  currentLabel: string;
  previousLabel: string;
  stepsChangePct: number | null;
  distanceChangePct: number | null;
  caloriesChangePct: number | null;
  goalCompletionChangePct: number | null;
  currentSteps: number;
  previousSteps: number;
}

export type SyncState = 'idle' | 'syncing' | 'success' | 'error';

export interface SyncStatus {
  platform: HealthPlatform;
  state: SyncState;
  lastSyncedAt: IsoTimestamp | null;
  lastErrorMessage: string | null;
}

export interface Insight {
  id: string;
  kind:
    | 'week_over_week'
    | 'best_weekday'
    | 'goal_streak'
    | 'monthly_trend'
    | 'goal_progress_nudge'
    | 'personal_best';
  message: string;
  generatedAt: IsoTimestamp;
}

export type ThemeMode = 'light' | 'dark' | 'system';
export type DistanceUnit = 'km' | 'mi';

export interface AppSettings {
  themeMode: ThemeMode;
  distanceUnit: DistanceUnit;
  notificationsEnabled: boolean;
  goalReminderEnabled: boolean;
  goalAchievedNotificationEnabled: boolean;
  inactivityNudgeEnabled: boolean;
}

export type PermissionState = 'not_determined' | 'authorized' | 'denied' | 'unavailable';

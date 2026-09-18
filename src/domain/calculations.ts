/**
 * Deterministic, pure statistics calculations. No LLM, no randomness, no I/O.
 * Every function here is covered by __tests__/domain/calculations.test.ts.
 */

import type {
  DailyActivity,
  MonthlyStats,
  PeriodComparison,
  Streak,
  WeeklyStats,
  YearlyStats,
} from '../types/models';
import {
  addDaysLocal,
  compareLocalDates,
  endOfMonthLocal,
  endOfWeekLocal,
  startOfMonthLocal,
  startOfWeekLocal,
} from './dates';

/** A day counts as "with data" only if a health source actually reported for it. */
export function hasData(activity: DailyActivity): boolean {
  return activity.source !== null;
}

export function sumSteps(days: DailyActivity[]): number {
  return days.reduce((sum, d) => sum + (d.steps || 0), 0);
}

export function sumDistanceMeters(days: DailyActivity[]): number {
  return days.reduce((sum, d) => sum + (d.distanceMeters ?? 0), 0);
}

export function sumCalories(days: DailyActivity[]): number {
  return days.reduce((sum, d) => sum + (d.calories ?? 0), 0);
}

/** Average steps per day, counted only across days that actually have data. */
export function averageSteps(days: DailyActivity[]): number {
  const withData = days.filter(hasData);
  if (withData.length === 0) {return 0;}
  return Math.round(sumSteps(withData) / withData.length);
}

export function goalAchievedCount(days: DailyActivity[]): number {
  return days.filter((d) => hasData(d) && d.goalCompleted).length;
}

export function goalPercentage(steps: number, goal: number): number {
  if (goal <= 0) {return 0;}
  return Math.round((steps / goal) * 100);
}

export function goalCompletionRate(days: DailyActivity[]): number {
  const withData = days.filter(hasData);
  if (withData.length === 0) {return 0;}
  return goalAchievedCount(withData) / withData.length;
}

export function bestDay(days: DailyActivity[]): DailyActivity | null {
  const withData = days.filter(hasData);
  if (withData.length === 0) {return null;}
  return withData.reduce((best, d) => (d.steps > best.steps ? d : best), withData[0]);
}

export function buildWeeklyStats(anyDateInWeek: string, days: DailyActivity[]): WeeklyStats {
  const weekStart = startOfWeekLocal(anyDateInWeek);
  const weekEnd = endOfWeekLocal(anyDateInWeek);
  const weekDays = alignToDateRange(weekStart, weekEnd, days);
  return {
    weekStart,
    weekEnd,
    days: weekDays,
    totalSteps: sumSteps(weekDays),
    averageSteps: averageSteps(weekDays),
    totalDistanceMeters: sumDistanceMeters(weekDays),
    totalCalories: sumCalories(weekDays),
    goalAchievedDays: goalAchievedCount(weekDays),
    bestDay: bestDay(weekDays),
  };
}

export function buildMonthlyStats(year: number, month: number, days: DailyActivity[]): MonthlyStats {
  const start = startOfMonthLocal(year, month);
  const end = endOfMonthLocal(year, month);
  const monthDays = alignToDateRange(start, end, days);
  const withData = monthDays.filter(hasData);
  return {
    year,
    month,
    days: monthDays,
    totalSteps: sumSteps(monthDays),
    averageSteps: averageSteps(monthDays),
    totalDistanceMeters: sumDistanceMeters(monthDays),
    totalCalories: sumCalories(monthDays),
    goalAchievedDays: goalAchievedCount(monthDays),
    daysWithData: withData.length,
    bestDay: bestDay(monthDays),
    goalCompletionRate: goalCompletionRate(monthDays),
  };
}

export function buildYearlyStats(year: number, monthsStats: MonthlyStats[]): YearlyStats {
  const allDays = monthsStats.flatMap((m) => m.days);
  const withData = allDays.filter(hasData);
  const bestMonth =
    monthsStats.length === 0
      ? null
      : monthsStats.reduce((best, m) => (m.totalSteps > best.totalSteps ? m : best), monthsStats[0]);
  return {
    year,
    months: monthsStats,
    totalSteps: sumSteps(allDays),
    averageSteps: averageSteps(allDays),
    totalDistanceMeters: sumDistanceMeters(allDays),
    totalCalories: sumCalories(allDays),
    bestDay: bestDay(allDays),
    bestMonth: bestMonth && bestMonth.totalSteps > 0 ? bestMonth : null,
    goalAchievementRate: goalCompletionRate(allDays),
    daysWithData: withData.length,
  };
}

/**
 * Percent change from previous to current. Returns null when the previous
 * value is zero (or both are zero), since a percentage change is undefined
 * in that case — callers should render "New" rather than a fabricated number.
 */
export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) {return null;}
  return ((current - previous) / previous) * 100;
}

export function comparePeriods(
  currentLabel: string,
  previousLabel: string,
  current: { steps: number; distanceMeters: number; calories: number; goalRate: number },
  previous: { steps: number; distanceMeters: number; calories: number; goalRate: number },
): PeriodComparison {
  return {
    currentLabel,
    previousLabel,
    currentSteps: current.steps,
    previousSteps: previous.steps,
    stepsChangePct: percentChange(current.steps, previous.steps),
    distanceChangePct: percentChange(current.distanceMeters, previous.distanceMeters),
    caloriesChangePct: percentChange(current.calories, previous.calories),
    goalCompletionChangePct: percentChange(current.goalRate, previous.goalRate),
  };
}

/**
 * Streak of consecutive days the daily goal was achieved, ending at `asOfDate`.
 * Days without any health data are skipped (neither break nor extend the
 * streak) rather than counted as a miss — the source of truth might simply
 * not have synced yet. `daysDescending` must be sorted most-recent-first and
 * should cover a contiguous local-date range ending at `asOfDate`.
 */
export function computeCurrentStreak(
  daysDescending: DailyActivity[],
  asOfDate: string,
): number {
  let streak = 0;
  let cursor = asOfDate;
  const byDate = new Map(daysDescending.map((d) => [d.date, d]));

  // Walk backwards from asOfDate. Stop at the first day that has data and
  // did not meet the goal. Days with no data are skipped without breaking.
  // Guard against unbounded loops on sparse histories.
  for (let i = 0; i < 3650; i++) {
    const activity = byDate.get(cursor);
    if (activity && hasData(activity)) {
      if (activity.goalCompleted) {
        streak += 1;
      } else {
        break;
      }
    } else if (!activity) {
      // No record at all for this date — beyond available history, stop.
      break;
    }
    // else: activity exists but hasData is false -> skip without breaking or counting
    cursor = addDaysLocal(cursor, -1);
  }
  return streak;
}

export function computeLongestStreak(daysAscending: DailyActivity[]): number {
  let longest = 0;
  let current = 0;
  for (const day of daysAscending) {
    if (!hasData(day)) {continue;} // skip, doesn't break or extend
    if (day.goalCompleted) {
      current += 1;
      longest = Math.max(longest, current);
    } else {
      current = 0;
    }
  }
  return longest;
}

export function buildStreak(daysAscending: DailyActivity[], asOfDate: string): Streak {
  const daysDescending = [...daysAscending].sort((a, b) => compareLocalDates(b.date, a.date));
  const currentStreak = computeCurrentStreak(daysDescending, asOfDate);
  const longestStreak = Math.max(computeLongestStreak(daysAscending), currentStreak);
  const lastAchieved = daysDescending.find((d) => hasData(d) && d.goalCompleted);
  return {
    currentStreak,
    longestStreak,
    lastAchievedDate: lastAchieved ? lastAchieved.date : null,
    streakType: 'goal_achievement',
  };
}

/**
 * Ensures a contiguous list of days for [start, end] inclusive, filling any
 * gaps with an explicit "no data" placeholder rather than silently omitting
 * them (so charts/averages don't misinterpret missing days as achieved-zero).
 */
export function alignToDateRange(
  start: string,
  end: string,
  days: DailyActivity[],
  goalFallback = 10000,
): DailyActivity[] {
  const byDate = new Map(days.map((d) => [d.date, d]));
  const result: DailyActivity[] = [];
  let cursor = start;
  let guard = 0;
  while (compareLocalDates(cursor, end) <= 0 && guard < 400) {
    const existing = byDate.get(cursor);
    result.push(
      existing ?? {
        date: cursor,
        steps: 0,
        distanceMeters: null,
        calories: null,
        activeMinutes: null,
        goal: goalFallback,
        goalCompleted: false,
        source: null,
        lastSyncedAt: null,
        hourly: null,
      },
    );
    cursor = addDaysLocal(cursor, 1);
    guard += 1;
  }
  return result;
}

/**
 * Deterministic insight generation. Every insight is derived from already
 * computed stats (see calculations.ts) — no LLM, no invented numbers. An
 * insight is only produced when the underlying data actually supports it;
 * otherwise the corresponding builder returns null and is omitted.
 */

import type { DailyActivity, Insight, MonthlyStats, Streak, WeeklyStats } from '../types/models';
import { hasData, percentChange } from './calculations';
import { weekdayLabel } from './dates';

let seq = 0;
function makeInsight(kind: Insight['kind'], message: string): Insight {
  seq += 1;
  return { id: `insight_${Date.now()}_${seq}`, kind, message, generatedAt: new Date().toISOString() };
}

export function weekOverWeekInsight(current: WeeklyStats, previous: WeeklyStats | null): Insight | null {
  if (!previous) {return null;}
  const currentWithData = current.days.filter(hasData);
  const previousWithData = previous.days.filter(hasData);
  if (currentWithData.length === 0 || previousWithData.length === 0) {return null;}

  const change = percentChange(current.totalSteps, previous.totalSteps);
  if (change === null) {return null;}

  const direction = change >= 0 ? 'more' : 'less';
  const magnitude = Math.abs(Math.round(change));
  if (magnitude < 1) {return null;}

  return makeInsight(
    'week_over_week',
    `You walked ${magnitude}% ${direction} this week than last week.`,
  );
}

/** Which weekday is most often the user's highest-step day, over the given days. */
export function bestWeekdayInsight(days: DailyActivity[]): Insight | null {
  const withData = days.filter(hasData);
  if (withData.length < 14) {return null;} // need at least ~2 weeks to call a pattern

  const totalsByWeekday = new Map<number, { sum: number; count: number }>();
  for (const day of withData) {
    const dow = new Date(`${day.date}T00:00:00`).getDay();
    const entry = totalsByWeekday.get(dow) ?? { sum: 0, count: 0 };
    entry.sum += day.steps;
    entry.count += 1;
    totalsByWeekday.set(dow, entry);
  }

  let bestDow = -1;
  let bestAvg = -1;
  for (const [dow, { sum, count }] of totalsByWeekday) {
    const avg = sum / count;
    if (avg > bestAvg) {
      bestAvg = avg;
      bestDow = dow;
    }
  }
  if (bestDow === -1) {return null;}

  const sample = withData.find((d) => new Date(`${d.date}T00:00:00`).getDay() === bestDow)!;
  return makeInsight(
    'best_weekday',
    `${weekdayLabel(sample.date, 'long')} is usually your most active day.`,
  );
}

export function goalStreakInsight(streak: Streak): Insight | null {
  if (streak.currentStreak < 2) {return null;}
  return makeInsight(
    'goal_streak',
    `You've achieved your step goal ${streak.currentStreak} days in a row.`,
  );
}

export function monthlyTrendInsight(current: MonthlyStats, previous: MonthlyStats | null): Insight | null {
  if (!previous || previous.daysWithData === 0 || current.daysWithData === 0) {return null;}
  const change = current.averageSteps - previous.averageSteps;
  if (Math.abs(change) < 50) {return null;}
  const direction = change >= 0 ? 'increased' : 'decreased';
  return makeInsight(
    'monthly_trend',
    `Your average daily steps ${direction} by ${Math.abs(Math.round(change)).toLocaleString()} this month.`,
  );
}

export function weeklyGoalProgressInsight(
  weekToDate: WeeklyStats,
  weeklyGoalSteps: number,
): Insight | null {
  const remaining = weeklyGoalSteps - weekToDate.totalSteps;
  if (remaining <= 0 || remaining > weeklyGoalSteps * 0.25) {return null;}
  return makeInsight(
    'goal_progress_nudge',
    `You're only ${remaining.toLocaleString()} steps away from your weekly goal.`,
  );
}

export function personalBestInsight(today: DailyActivity, historicalDays: DailyActivity[]): Insight | null {
  const priorWithData = historicalDays.filter((d) => hasData(d) && d.date !== today.date);
  if (priorWithData.length < 5 || !hasData(today)) {return null;}
  const priorBest = Math.max(...priorWithData.map((d) => d.steps));
  if (today.steps > priorBest) {
    return makeInsight('personal_best', `New personal best — ${today.steps.toLocaleString()} steps today!`);
  }
  return null;
}

export interface InsightInputs {
  today: DailyActivity;
  currentWeek: WeeklyStats;
  previousWeek: WeeklyStats | null;
  currentMonth: MonthlyStats;
  previousMonth: MonthlyStats | null;
  streak: Streak;
  weeklyGoalSteps: number;
  trailingDays: DailyActivity[]; // last ~60 days, ascending, for pattern detection
}

export function generateInsights(inputs: InsightInputs): Insight[] {
  const candidates = [
    personalBestInsight(inputs.today, inputs.trailingDays),
    goalStreakInsight(inputs.streak),
    weekOverWeekInsight(inputs.currentWeek, inputs.previousWeek),
    weeklyGoalProgressInsight(inputs.currentWeek, inputs.weeklyGoalSteps),
    monthlyTrendInsight(inputs.currentMonth, inputs.previousMonth),
    bestWeekdayInsight(inputs.trailingDays),
  ];
  return candidates.filter((i): i is Insight => i !== null);
}

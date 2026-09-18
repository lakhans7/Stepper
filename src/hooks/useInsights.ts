import { useEffect, useState } from 'react';
import type { Insight, PeriodComparison } from '../types/models';
import { getDailyActivitiesInRange, getDailyActivity } from '../services/storage/repositories/activityRepository';
import { buildMonthlyStats, buildStreak, buildWeeklyStats, comparePeriods } from '../domain/calculations';
import { generateInsights } from '../domain/insights';
import {
  addDaysLocal,
  endOfMonthLocal,
  endOfWeekLocal,
  getPreviousMonth,
  startOfMonthLocal,
  startOfWeekLocal,
  todayLocalDate,
} from '../domain/dates';
import { getDailyGoalSteps } from '../store/useAppStore';

export function useInsights(): { insights: Insight[]; loading: boolean } {
  const [insights, setInsights] = useState<Insight[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const today = todayLocalDate();
        const todayActivity = await getDailyActivity(today);
        const trailingStart = addDaysLocal(today, -59);
        const trailingDays = await getDailyActivitiesInRange(trailingStart, today);

        const weekStart = startOfWeekLocal(today);
        const weekEnd = endOfWeekLocal(today);
        const currentWeekDays = await getDailyActivitiesInRange(weekStart, weekEnd);
        const currentWeek = buildWeeklyStats(today, currentWeekDays);

        const prevWeekStart = addDaysLocal(weekStart, -7);
        const prevWeekEnd = addDaysLocal(weekEnd, -7);
        const prevWeekDays = await getDailyActivitiesInRange(prevWeekStart, prevWeekEnd);
        const previousWeek = buildWeeklyStats(prevWeekStart, prevWeekDays);

        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth() + 1;
        const currentMonthDays = await getDailyActivitiesInRange(startOfMonthLocal(year, month), endOfMonthLocal(year, month));
        const currentMonth = buildMonthlyStats(year, month, currentMonthDays);

        const prev = getPreviousMonth(year, month);
        const prevMonthDays = await getDailyActivitiesInRange(startOfMonthLocal(prev.year, prev.month), endOfMonthLocal(prev.year, prev.month));
        const previousMonth = buildMonthlyStats(prev.year, prev.month, prevMonthDays);

        const streak = buildStreak(trailingDays, today);
        const weeklyGoalSteps = getDailyGoalSteps() * 7;

        const result = generateInsights({
          today:
            todayActivity ?? {
              date: today,
              steps: 0,
              distanceMeters: null,
              calories: null,
              activeMinutes: null,
              goal: getDailyGoalSteps(),
              goalCompleted: false,
              source: null,
              lastSyncedAt: null,
              hourly: null,
            },
          currentWeek,
          previousWeek,
          currentMonth,
          previousMonth,
          streak,
          weeklyGoalSteps,
          trailingDays,
        });

        if (!cancelled) {
          setInsights(result);
          setLoading(false);
        }
      } catch {
        if (!cancelled) {
          setInsights([]);
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return { insights, loading };
}

export function useMonthOverMonthComparison(): { comparison: PeriodComparison | null; loading: boolean } {
  const [comparison, setComparison] = useState<PeriodComparison | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth() + 1;
        const currentDays = await getDailyActivitiesInRange(startOfMonthLocal(year, month), endOfMonthLocal(year, month));
        const current = buildMonthlyStats(year, month, currentDays);

        const prev = getPreviousMonth(year, month);
        const prevDays = await getDailyActivitiesInRange(startOfMonthLocal(prev.year, prev.month), endOfMonthLocal(prev.year, prev.month));
        const previous = buildMonthlyStats(prev.year, prev.month, prevDays);

        const monthName = (y: number, m: number) => new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: 'long' });

        const result = comparePeriods(
          monthName(year, month),
          monthName(prev.year, prev.month),
          {
            steps: current.totalSteps,
            distanceMeters: current.totalDistanceMeters,
            calories: current.totalCalories,
            goalRate: current.goalCompletionRate,
          },
          {
            steps: previous.totalSteps,
            distanceMeters: previous.totalDistanceMeters,
            calories: previous.totalCalories,
            goalRate: previous.goalCompletionRate,
          },
        );

        if (!cancelled) {
          setComparison(result);
          setLoading(false);
        }
      } catch {
        if (!cancelled) {
          setComparison(null);
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return { comparison, loading };
}

import { useCallback, useEffect, useState } from 'react';
import type { DailyActivity, LocalDateString, MonthlyStats, WeeklyStats, YearlyStats } from '../types/models';
import { getDailyActivitiesInRange, getDailyActivity } from '../services/storage/repositories/activityRepository';
import { buildMonthlyStats, buildStreak, buildWeeklyStats, buildYearlyStats } from '../domain/calculations';
import {
  addDaysLocal,
  endOfMonthLocal,
  endOfWeekLocal,
  getYearMonths,
  startOfMonthLocal,
  startOfWeekLocal,
  todayLocalDate,
} from '../domain/dates';
import { useAppStore, getDailyGoalSteps } from '../store/useAppStore';
import { syncToday } from '../services/health/healthSyncService';

type AsyncState<T> = { data: T | null; loading: boolean; error: string | null };

/** Today's activity, auto-syncing from the health provider on mount. */
export function useTodayActivity(): AsyncState<DailyActivity> & { refresh: () => Promise<void> } {
  const [state, setState] = useState<AsyncState<DailyActivity>>({ data: null, loading: true, error: null });
  const healthSource = useAppStore((s) => s.healthSource);

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true }));
    try {
      const goal = getDailyGoalSteps();
      if (healthSource?.isAuthorized) {
        const synced = await syncToday(goal);
        if (synced) {
          setState({ data: synced, loading: false, error: null });
          return;
        }
      }
      const cached = await getDailyActivity(todayLocalDate());
      setState({
        data: cached ?? {
          date: todayLocalDate(),
          steps: 0,
          distanceMeters: null,
          calories: null,
          activeMinutes: null,
          goal,
          goalCompleted: false,
          source: null,
          lastSyncedAt: null,
          hourly: null,
        },
        loading: false,
        error: null,
      });
    } catch (e) {
      setState({ data: null, loading: false, error: e instanceof Error ? e.message : 'Failed to load' });
    }
  }, [healthSource?.isAuthorized]);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, refresh: load };
}

export function useDailyActivity(date: LocalDateString): AsyncState<DailyActivity> {
  const [state, setState] = useState<AsyncState<DailyActivity>>({ data: null, loading: true, error: null });

  useEffect(() => {
    let cancelled = false;
    setState({ data: null, loading: true, error: null });
    getDailyActivity(date)
      .then((activity) => {
        if (cancelled) {return;}
        setState({
          data:
            activity ?? {
              date,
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
          loading: false,
          error: null,
        });
      })
      .catch((e) => !cancelled && setState({ data: null, loading: false, error: e.message }));
    return () => {
      cancelled = true;
    };
  }, [date]);

  return state;
}

export function useWeeklyStats(anyDateInWeek: LocalDateString): AsyncState<WeeklyStats> {
  const [state, setState] = useState<AsyncState<WeeklyStats>>({ data: null, loading: true, error: null });

  useEffect(() => {
    let cancelled = false;
    setState({ data: null, loading: true, error: null });
    (async () => {
      try {
        const weekStart = startOfWeekLocal(anyDateInWeek);
        const weekEnd = endOfWeekLocal(anyDateInWeek);
        const days = await getDailyActivitiesInRange(weekStart, weekEnd);
        const stats = buildWeeklyStats(anyDateInWeek, days);
        if (!cancelled) {setState({ data: stats, loading: false, error: null });}
      } catch (e) {
        if (!cancelled) {setState({ data: null, loading: false, error: e instanceof Error ? e.message : 'Failed to load' });}
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [anyDateInWeek]);

  return state;
}

export function useMonthlyStats(year: number, month: number): AsyncState<MonthlyStats> {
  const [state, setState] = useState<AsyncState<MonthlyStats>>({ data: null, loading: true, error: null });

  useEffect(() => {
    let cancelled = false;
    setState({ data: null, loading: true, error: null });
    (async () => {
      try {
        const days = await getDailyActivitiesInRange(startOfMonthLocal(year, month), endOfMonthLocal(year, month));
        const stats = buildMonthlyStats(year, month, days);
        if (!cancelled) {setState({ data: stats, loading: false, error: null });}
      } catch (e) {
        if (!cancelled) {setState({ data: null, loading: false, error: e instanceof Error ? e.message : 'Failed to load' });}
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [year, month]);

  return state;
}

export function useYearlyStats(year: number): AsyncState<YearlyStats> {
  const [state, setState] = useState<AsyncState<YearlyStats>>({ data: null, loading: true, error: null });

  useEffect(() => {
    let cancelled = false;
    setState({ data: null, loading: true, error: null });
    (async () => {
      try {
        const months = await Promise.all(
          getYearMonths(year).map(async ({ month }) => {
            const days = await getDailyActivitiesInRange(startOfMonthLocal(year, month), endOfMonthLocal(year, month));
            return buildMonthlyStats(year, month, days);
          }),
        );
        const stats = buildYearlyStats(year, months);
        if (!cancelled) {setState({ data: stats, loading: false, error: null });}
      } catch (e) {
        if (!cancelled) {setState({ data: null, loading: false, error: e instanceof Error ? e.message : 'Failed to load' });}
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [year]);

  return state;
}

export function useStreak() {
  const [state, setState] = useState<AsyncState<ReturnType<typeof buildStreak>>>({
    data: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const today = todayLocalDate();
        const start = addDaysLocal(today, -400);
        const days = await getDailyActivitiesInRange(start, today);
        const streak = buildStreak(days, today);
        if (!cancelled) {setState({ data: streak, loading: false, error: null });}
      } catch (e) {
        if (!cancelled) {setState({ data: null, loading: false, error: e instanceof Error ? e.message : 'Failed to load' });}
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}

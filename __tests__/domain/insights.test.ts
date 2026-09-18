import type { DailyActivity, MonthlyStats, Streak, WeeklyStats } from '../../src/types/models';
import { buildMonthlyStats, buildWeeklyStats } from '../../src/domain/calculations';
import {
  bestWeekdayInsight,
  goalStreakInsight,
  monthlyTrendInsight,
  personalBestInsight,
  weekOverWeekInsight,
  weeklyGoalProgressInsight,
} from '../../src/domain/insights';

function day(date: string, steps: number, source: DailyActivity['source'] = 'apple_health'): DailyActivity {
  return {
    date,
    steps,
    distanceMeters: steps * 0.75,
    calories: Math.round(steps * 0.04),
    activeMinutes: Math.round(steps / 120),
    goal: 10000,
    goalCompleted: steps >= 10000,
    source,
    lastSyncedAt: source ? '2026-08-22T08:00:00.000Z' : null,
    hourly: null,
  };
}

describe('weekOverWeekInsight', () => {
  it('reports a positive percentage change with correct direction wording', () => {
    const current: WeeklyStats = buildWeeklyStats('2026-08-22', [
      day('2026-08-17', 12000),
      day('2026-08-18', 12000),
    ]);
    const previous: WeeklyStats = buildWeeklyStats('2026-08-15', [
      day('2026-08-10', 8000),
      day('2026-08-11', 8000),
    ]);
    const insight = weekOverWeekInsight(current, previous);
    expect(insight?.message).toContain('more');
    expect(insight?.message).toMatch(/\d+%/);
  });

  it('returns null when there is no previous week to compare against', () => {
    const current = buildWeeklyStats('2026-08-22', [day('2026-08-17', 12000)]);
    expect(weekOverWeekInsight(current, null)).toBeNull();
  });

  it('returns null when neither week has any data', () => {
    const current = buildWeeklyStats('2026-08-22', []);
    const previous = buildWeeklyStats('2026-08-15', []);
    expect(weekOverWeekInsight(current, previous)).toBeNull();
  });
});

describe('goalStreakInsight', () => {
  it('only fires for a streak of 2 or more', () => {
    const streak: Streak = { currentStreak: 1, longestStreak: 1, lastAchievedDate: '2026-08-22', streakType: 'goal_achievement' };
    expect(goalStreakInsight(streak)).toBeNull();
  });

  it('includes the streak count in the message', () => {
    const streak: Streak = { currentStreak: 6, longestStreak: 6, lastAchievedDate: '2026-08-22', streakType: 'goal_achievement' };
    expect(goalStreakInsight(streak)?.message).toContain('6');
  });
});

describe('weeklyGoalProgressInsight', () => {
  it('nudges when close to the weekly goal', () => {
    const week = buildWeeklyStats('2026-08-22', [
      day('2026-08-17', 10000),
      day('2026-08-18', 10000),
      day('2026-08-19', 10000),
      day('2026-08-20', 10000),
      day('2026-08-21', 10000),
      day('2026-08-22', 8800),
    ]);
    const insight = weeklyGoalProgressInsight(week, 60000);
    expect(insight?.message).toContain('1,200');
  });

  it('does not nudge when the goal is already met', () => {
    const week = buildWeeklyStats('2026-08-22', [day('2026-08-17', 70000)]);
    expect(weeklyGoalProgressInsight(week, 60000)).toBeNull();
  });

  it('does not nudge when still far from the goal', () => {
    const week = buildWeeklyStats('2026-08-22', [day('2026-08-17', 1000)]);
    expect(weeklyGoalProgressInsight(week, 60000)).toBeNull();
  });
});

describe('monthlyTrendInsight', () => {
  it('reports an increase with the raw step delta', () => {
    const current: MonthlyStats = buildMonthlyStats(2026, 8, [day('2026-08-01', 12000), day('2026-08-02', 12000)]);
    const previous: MonthlyStats = buildMonthlyStats(2026, 7, [day('2026-07-01', 9000), day('2026-07-02', 9000)]);
    const insight = monthlyTrendInsight(current, previous);
    expect(insight?.message).toContain('increased');
    expect(insight?.message).toContain('3,000');
  });

  it('returns null when previous month has no data', () => {
    const current = buildMonthlyStats(2026, 8, [day('2026-08-01', 12000)]);
    const previous = buildMonthlyStats(2026, 7, []);
    expect(monthlyTrendInsight(current, previous)).toBeNull();
  });
});

describe('personalBestInsight', () => {
  it('fires only when today beats all prior recorded days', () => {
    const history = [
      day('2026-08-01', 9000),
      day('2026-08-02', 9500),
      day('2026-08-03', 8800),
      day('2026-08-04', 9200),
      day('2026-08-05', 9100),
    ];
    const today = day('2026-08-22', 12000);
    expect(personalBestInsight(today, history)?.message).toContain('12,000');
  });

  it('does not fire when today is not actually the best', () => {
    const history = [day('2026-08-01', 15000), day('2026-08-02', 9500), day('2026-08-03', 8800), day('2026-08-04', 9200), day('2026-08-05', 9100)];
    const today = day('2026-08-22', 12000);
    expect(personalBestInsight(today, history)).toBeNull();
  });

  it('requires a minimum history before claiming a personal best', () => {
    const history = [day('2026-08-01', 100)];
    const today = day('2026-08-22', 12000);
    expect(personalBestInsight(today, history)).toBeNull();
  });
});

describe('bestWeekdayInsight', () => {
  it('requires at least two weeks of data before naming a pattern', () => {
    const days = [day('2026-08-17', 9000), day('2026-08-18', 8000)];
    expect(bestWeekdayInsight(days)).toBeNull();
  });
});

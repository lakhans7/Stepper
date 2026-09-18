import type { DailyActivity } from '../../src/types/models';
import {
  alignToDateRange,
  averageSteps,
  buildMonthlyStats,
  buildStreak,
  buildWeeklyStats,
  buildYearlyStats,
  comparePeriods,
  goalAchievedCount,
  goalCompletionRate,
  goalPercentage,
  percentChange,
  sumSteps,
} from '../../src/domain/calculations';

function day(
  date: string,
  steps: number,
  opts: Partial<DailyActivity> = {},
): DailyActivity {
  const goal = opts.goal ?? 10000;
  return {
    date,
    steps,
    distanceMeters: opts.distanceMeters ?? steps * 0.75,
    calories: opts.calories ?? Math.round(steps * 0.04),
    activeMinutes: opts.activeMinutes ?? Math.round(steps / 120),
    goal,
    goalCompleted: opts.goalCompleted ?? steps >= goal,
    source: opts.source === undefined ? 'apple_health' : opts.source,
    lastSyncedAt: opts.lastSyncedAt ?? '2026-08-22T08:00:00.000Z',
    hourly: opts.hourly ?? null,
  };
}

function noData(date: string): DailyActivity {
  return day(date, 0, { source: null, lastSyncedAt: null, goalCompleted: false, distanceMeters: null, calories: null, activeMinutes: null });
}

describe('sumSteps / averageSteps', () => {
  it('sums steps across days', () => {
    const days = [day('2026-08-17', 1000), day('2026-08-18', 2000)];
    expect(sumSteps(days)).toBe(3000);
  });

  it('excludes no-data days from the average, not just from the sum', () => {
    const days = [day('2026-08-17', 10000), day('2026-08-18', 20000), noData('2026-08-19')];
    // average should be (10000+20000)/2, not /3
    expect(averageSteps(days)).toBe(15000);
  });

  it('returns 0 average when there is no data at all', () => {
    expect(averageSteps([noData('2026-08-17')])).toBe(0);
  });
});

describe('goalPercentage', () => {
  it('computes rounded percentage', () => {
    expect(goalPercentage(7842, 10000)).toBe(78);
  });

  it('can exceed 100% when the goal is beaten', () => {
    expect(goalPercentage(12000, 10000)).toBe(120);
  });

  it('returns 0 for a non-positive goal instead of dividing by zero', () => {
    expect(goalPercentage(500, 0)).toBe(0);
  });
});

describe('goalAchievedCount / goalCompletionRate', () => {
  it('counts only days with data that met the goal', () => {
    const days = [
      day('2026-08-17', 12000, { goal: 10000 }),
      day('2026-08-18', 8000, { goal: 10000 }),
      noData('2026-08-19'),
    ];
    expect(goalAchievedCount(days)).toBe(1);
    expect(goalCompletionRate(days)).toBe(0.5); // out of 2 days WITH data, not 3
  });

  it('is 0 when there is no data at all (not NaN)', () => {
    expect(goalCompletionRate([noData('2026-08-17')])).toBe(0);
  });
});

describe('buildWeeklyStats', () => {
  it('matches the spec example numbers', () => {
    const days = [
      day('2026-08-17', 8231), // Mon
      day('2026-08-18', 10452), // Tue
      day('2026-08-19', 7821), // Wed
      day('2026-08-20', 12341), // Thu
      day('2026-08-21', 9221), // Fri
      day('2026-08-22', 11234), // Sat
      day('2026-08-23', 7842), // Sun
    ];
    const stats = buildWeeklyStats('2026-08-22', days);
    expect(stats.weekStart).toBe('2026-08-17');
    expect(stats.weekEnd).toBe('2026-08-23');
    expect(stats.totalSteps).toBe(67142);
    expect(stats.averageSteps).toBe(9592); // rounded
    expect(stats.bestDay?.date).toBe('2026-08-20');
    expect(stats.goalAchievedDays).toBe(3); // 10452, 12341, and 11234 >= 10000
  });

  it('fills missing days in the week as no-data rather than dropping them', () => {
    const stats = buildWeeklyStats('2026-08-22', [day('2026-08-17', 5000)]);
    expect(stats.days).toHaveLength(7);
    expect(stats.days[1].source).toBeNull();
  });
});

describe('buildMonthlyStats', () => {
  it('aligns to a full calendar month including leap-year February', () => {
    const stats = buildMonthlyStats(2028, 2, [day('2028-02-01', 5000)]);
    expect(stats.days).toHaveLength(29);
  });

  it('computes daysWithData excluding gaps', () => {
    const stats = buildMonthlyStats(2026, 2, [day('2026-02-01', 5000), day('2026-02-02', 6000)]);
    expect(stats.daysWithData).toBe(2);
    expect(stats.days).toHaveLength(28);
  });
});

describe('buildYearlyStats', () => {
  it('aggregates months and finds the best month/day', () => {
    const jan = buildMonthlyStats(2026, 1, [day('2026-01-15', 9000)]);
    const feb = buildMonthlyStats(2026, 2, [day('2026-02-10', 15000)]);
    const months = Array.from({ length: 12 }, (_, i) =>
      i === 0 ? jan : i === 1 ? feb : buildMonthlyStats(2026, i + 1, []),
    );
    const year = buildYearlyStats(2026, months);
    expect(year.bestDay?.date).toBe('2026-02-10');
    expect(year.bestMonth?.month).toBe(2);
    expect(year.totalSteps).toBe(24000);
  });

  it('returns null bestMonth when there is no data anywhere', () => {
    const months = Array.from({ length: 12 }, (_, i) => buildMonthlyStats(2026, i + 1, []));
    const year = buildYearlyStats(2026, months);
    expect(year.bestMonth).toBeNull();
    expect(year.bestDay).toBeNull();
  });
});

describe('percentChange / MoM comparison', () => {
  it('matches the spec example: +18.4% style change', () => {
    expect(percentChange(11840, 10000)).toBeCloseTo(18.4, 1);
  });

  it('returns null instead of Infinity when the previous value is zero', () => {
    expect(percentChange(5000, 0)).toBeNull();
  });

  it('handles a negative change', () => {
    expect(percentChange(8000, 10000)).toBeCloseTo(-20, 5);
  });

  it('comparePeriods builds all four metrics', () => {
    const cmp = comparePeriods(
      'August',
      'July',
      { steps: 310000, distanceMeters: 220000, calories: 12000, goalRate: 0.8 },
      { steps: 262000, distanceMeters: 196000, calories: 10940, goalRate: 0.75 },
    );
    expect(cmp.stepsChangePct).toBeCloseTo(18.3, 1);
    expect(cmp.distanceChangePct).toBeCloseTo(12.24, 1);
  });
});

describe('streaks', () => {
  it('counts consecutive goal-achieved days ending today', () => {
    const days = [
      day('2026-08-18', 11000),
      day('2026-08-19', 12000),
      day('2026-08-20', 10500),
      day('2026-08-21', 13000),
      day('2026-08-22', 10200),
    ];
    const streak = buildStreak(days, '2026-08-22');
    expect(streak.currentStreak).toBe(5);
    expect(streak.longestStreak).toBe(5);
  });

  it('breaks the streak on a day that has data but missed the goal', () => {
    const days = [
      day('2026-08-20', 11000),
      day('2026-08-21', 4000), // missed
      day('2026-08-22', 10500),
    ];
    const streak = buildStreak(days, '2026-08-22');
    expect(streak.currentStreak).toBe(1);
  });

  it('does not break the streak on a day with no data (source unavailable)', () => {
    const days = [
      day('2026-08-19', 11000),
      day('2026-08-20', 12000),
      noData('2026-08-21'), // health source didn't sync this day
      day('2026-08-22', 10500),
    ];
    const streak = buildStreak(days, '2026-08-22');
    expect(streak.currentStreak).toBe(3);
  });

  it('computes the longest streak even if it is not the current one', () => {
    const days = [
      day('2026-08-01', 11000),
      day('2026-08-02', 12000),
      day('2026-08-03', 11500),
      day('2026-08-04', 4000), // breaks it
      day('2026-08-05', 10500),
    ];
    const streak = buildStreak(days, '2026-08-05');
    expect(streak.currentStreak).toBe(1);
    expect(streak.longestStreak).toBe(3);
  });

  it('stops the current streak walk at the edge of available history', () => {
    const days = [day('2026-08-22', 10500)];
    const streak = buildStreak(days, '2026-08-22');
    expect(streak.currentStreak).toBe(1);
  });
});

describe('alignToDateRange', () => {
  it('fills gaps with explicit no-data placeholders across a month boundary', () => {
    const aligned = alignToDateRange('2026-01-30', '2026-02-02', [day('2026-01-30', 5000)]);
    expect(aligned).toHaveLength(4);
    expect(aligned.map((d) => d.date)).toEqual(['2026-01-30', '2026-01-31', '2026-02-01', '2026-02-02']);
    expect(aligned[1].source).toBeNull();
  });
});

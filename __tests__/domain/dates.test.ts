import {
  addDaysLocal,
  addMonthsLocal,
  compareLocalDates,
  daysBetween,
  endOfMonthLocal,
  endOfWeekLocal,
  getMonthDates,
  getWeekDates,
  isValidLocalDate,
  parseLocalDate,
  resolveLocalDate,
  startOfMonthLocal,
  startOfWeekLocal,
} from '../../src/domain/dates';

describe('resolveLocalDate', () => {
  it('formats a Date into YYYY-MM-DD using local getters', () => {
    const d = new Date(2026, 0, 5, 23, 59, 0); // Jan 5 2026, local
    expect(resolveLocalDate(d)).toBe('2026-01-05');
  });

  it('pads single-digit month and day', () => {
    const d = new Date(2026, 2, 4);
    expect(resolveLocalDate(d)).toBe('2026-03-04');
  });
});

describe('parseLocalDate / round-trip', () => {
  it('round-trips through resolveLocalDate', () => {
    expect(resolveLocalDate(parseLocalDate('2026-08-22'))).toBe('2026-08-22');
  });
});

describe('isValidLocalDate', () => {
  it('rejects malformed strings', () => {
    expect(isValidLocalDate('2026/08/22')).toBe(false);
    expect(isValidLocalDate('not-a-date')).toBe(false);
  });

  it('rejects impossible calendar dates (Feb 30)', () => {
    expect(isValidLocalDate('2026-02-30')).toBe(false);
  });

  it('accepts valid dates', () => {
    expect(isValidLocalDate('2026-08-22')).toBe(true);
  });
});

describe('addDaysLocal — month/year boundaries', () => {
  it('rolls over a month boundary', () => {
    expect(addDaysLocal('2026-01-31', 1)).toBe('2026-02-01');
  });

  it('rolls over a year boundary', () => {
    expect(addDaysLocal('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('goes backwards across a month boundary', () => {
    expect(addDaysLocal('2026-03-01', -1)).toBe('2026-02-28');
  });
});

describe('leap year handling', () => {
  it('2028 is a leap year: Feb has 29 days', () => {
    expect(endOfMonthLocal(2028, 2)).toBe('2028-02-29');
    expect(addDaysLocal('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDaysLocal('2028-02-29', 1)).toBe('2028-03-01');
  });

  it('2026 is not a leap year: Feb has 28 days', () => {
    expect(endOfMonthLocal(2026, 2)).toBe('2026-02-28');
    expect(addDaysLocal('2026-02-28', 1)).toBe('2026-03-01');
  });

  it('2000 is a leap year (divisible by 400)', () => {
    expect(endOfMonthLocal(2000, 2)).toBe('2000-02-29');
  });

  it('1900 is not a leap year (divisible by 100, not 400)', () => {
    expect(endOfMonthLocal(1900, 2)).toBe('1900-02-28');
  });
});

describe('addMonthsLocal', () => {
  it('adds months across a year boundary', () => {
    expect(addMonthsLocal('2026-11-15', 2)).toBe('2027-01-15');
  });
});

describe('compareLocalDates / daysBetween', () => {
  it('compares dates lexicographically-equivalent to chronologically', () => {
    expect(compareLocalDates('2026-01-01', '2026-01-02')).toBeLessThan(0);
    expect(compareLocalDates('2026-02-01', '2026-01-31')).toBeGreaterThan(0);
    expect(compareLocalDates('2026-01-01', '2026-01-01')).toBe(0);
  });

  it('computes days between across a month boundary', () => {
    expect(daysBetween('2026-01-30', '2026-02-02')).toBe(3);
  });
});

describe('week helpers (ISO, Monday start)', () => {
  it('startOfWeekLocal finds Monday for a mid-week date', () => {
    // 2026-08-22 is a Saturday
    expect(startOfWeekLocal('2026-08-22')).toBe('2026-08-17');
    expect(endOfWeekLocal('2026-08-22')).toBe('2026-08-23');
  });

  it('handles a Sunday correctly (belongs to the week that started the prior Monday)', () => {
    expect(startOfWeekLocal('2026-08-23')).toBe('2026-08-17');
  });

  it('getWeekDates returns exactly 7 contiguous days starting Monday', () => {
    const week = getWeekDates('2026-08-22');
    expect(week).toHaveLength(7);
    expect(week[0]).toBe('2026-08-17');
    expect(week[6]).toBe('2026-08-23');
  });

  it('a week spanning a month boundary returns correct dates', () => {
    const week = getWeekDates('2026-03-02'); // Monday
    expect(week[0]).toBe('2026-03-02');
    // previous week spans Feb -> Mar
    const prevWeek = getWeekDates('2026-02-28');
    expect(prevWeek).toContain('2026-02-23');
    expect(prevWeek).toContain('2026-03-01');
  });
});

describe('month helpers', () => {
  it('startOfMonthLocal / endOfMonthLocal', () => {
    expect(startOfMonthLocal(2026, 8)).toBe('2026-08-01');
    expect(endOfMonthLocal(2026, 8)).toBe('2026-08-31');
  });

  it('getMonthDates returns the correct count of days', () => {
    expect(getMonthDates(2026, 2)).toHaveLength(28);
    expect(getMonthDates(2028, 2)).toHaveLength(29);
    expect(getMonthDates(2026, 4)).toHaveLength(30);
    expect(getMonthDates(2026, 1)).toHaveLength(31);
  });
});

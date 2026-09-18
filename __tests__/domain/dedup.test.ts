import type { StepRecord } from '../../src/types/models';
import {
  deduplicateStepRecords,
  pickAuthoritativeDailyActivity,
  sumDeduplicatedSteps,
} from '../../src/domain/dedup';
import type { DailyActivity } from '../../src/types/models';

function record(
  id: string,
  sourceId: string,
  start: string,
  end: string,
  steps: number,
): StepRecord {
  return {
    id,
    source: 'apple_health',
    sourceId,
    startTime: start,
    endTime: end,
    steps,
    recordedAt: start,
  };
}

describe('deduplicateStepRecords', () => {
  it('returns non-overlapping records untouched', () => {
    const records = [
      record('1', 'iPhone', '2026-08-22T08:00:00.000Z', '2026-08-22T08:10:00.000Z', 500),
      record('2', 'iPhone', '2026-08-22T08:10:00.000Z', '2026-08-22T08:20:00.000Z', 400),
    ];
    expect(sumDeduplicatedSteps(records)).toBe(900);
  });

  it('does not double-count when Apple Watch and iPhone report the same walk', () => {
    const records = [
      record('watch', 'Apple Watch', '2026-08-22T08:00:00.000Z', '2026-08-22T08:30:00.000Z', 3000),
      record('phone', 'iPhone', '2026-08-22T08:00:00.000Z', '2026-08-22T08:30:00.000Z', 2900),
    ];
    // Watch given priority; total should reflect one source's worth of steps
    // for the fully overlapping window, not the sum of both (5900).
    const total = sumDeduplicatedSteps(records, ['Apple Watch', 'iPhone']);
    expect(total).toBe(3000);
    expect(total).toBeLessThan(3000 + 2900);
  });

  it('keeps the non-overlapping portion of a partially overlapping record', () => {
    const records = [
      // Phone covers 08:00-09:00 continuously
      record('phone', 'iPhone', '2026-08-22T08:00:00.000Z', '2026-08-22T09:00:00.000Z', 6000),
      // Watch only covers the first half, and wins priority there
      record('watch', 'Apple Watch', '2026-08-22T08:00:00.000Z', '2026-08-22T08:30:00.000Z', 3200),
    ];
    const merged = deduplicateStepRecords(records, ['Apple Watch', 'iPhone']);
    const total = merged.reduce((s, r) => s + r.steps, 0);
    // watch's 3200 for the first half + phone's proportional second half (3000)
    expect(total).toBe(6200);
    expect(total).toBeLessThan(6000 + 3200);
  });

  it('is a no-op for a single record', () => {
    const records = [record('1', 'iPhone', '2026-08-22T08:00:00.000Z', '2026-08-22T08:10:00.000Z', 500)];
    expect(deduplicateStepRecords(records)).toEqual(records);
  });

  it('handles duplicate re-delivered identical records from the same source', () => {
    const records = [
      record('1', 'iPhone', '2026-08-22T08:00:00.000Z', '2026-08-22T08:10:00.000Z', 500),
      record('1-redelivered', 'iPhone', '2026-08-22T08:00:00.000Z', '2026-08-22T08:10:00.000Z', 500),
    ];
    // same source, same window -> counted once, not twice
    expect(sumDeduplicatedSteps(records)).toBe(500);
  });
});

describe('pickAuthoritativeDailyActivity', () => {
  const base: Omit<DailyActivity, 'source'> = {
    date: '2026-08-22',
    steps: 8000,
    distanceMeters: 6000,
    calories: 300,
    activeMinutes: 60,
    goal: 10000,
    goalCompleted: false,
    lastSyncedAt: '2026-08-22T08:00:00.000Z',
    hourly: null,
  };

  it('prefers the highest-priority platform instead of summing totals', () => {
    const healthConnect: DailyActivity = { ...base, steps: 8000, source: 'health_connect' };
    const deviceSensor: DailyActivity = { ...base, steps: 8200, source: 'device_sensor' };
    const result = pickAuthoritativeDailyActivity([deviceSensor, healthConnect]);
    expect(result?.source).toBe('health_connect');
    expect(result?.steps).toBe(8000); // not 16200
  });

  it('returns null for an empty candidate list', () => {
    expect(pickAuthoritativeDailyActivity([])).toBeNull();
  });
});

/**
 * Health-data deduplication.
 *
 * The primary defense against double-counting is architectural: daily and
 * hourly totals are always requested from the platform's own aggregation
 * APIs (HealthKit `HKStatisticsQuery` / `HKStatisticsCollectionQuery` with
 * `.cumulativeSum`, and Health Connect's `aggregateRecord` /
 * `aggregateGroupByPeriod`). Both platforms already resolve overlapping
 * sources (e.g. iPhone + Apple Watch, or multiple Wear OS apps) into a
 * single non-overlapping total before returning a number — see
 * src/services/health/providers/*. Stepper never sums raw per-source
 * samples into a daily total.
 *
 * The functions below exist for the one place we still touch raw samples:
 * building the hourly activity chart from a single provider when a
 * platform's bucketed query isn't available, and for defensively combining
 * a day's result if more than one platform ever reports for the same date
 * (e.g. a future third-party provider). Both are covered by
 * __tests__/domain/dedup.test.ts.
 */

import type { DailyActivity, HealthPlatform, StepRecord } from '../types/models';

export const DEFAULT_SOURCE_PRIORITY: HealthPlatform[] = [
  'health_connect',
  'apple_health',
  'device_sensor',
  'manual',
];

/**
 * When more than one platform reports an activity total for the same date,
 * pick a single authoritative source rather than summing — each platform's
 * own total is already internally deduplicated, but two platforms' totals
 * for the same day almost always overlap (they're reading the same
 * underlying sensor/watch data through different pipes).
 */
export function pickAuthoritativeDailyActivity(
  candidates: DailyActivity[],
  priority: HealthPlatform[] = DEFAULT_SOURCE_PRIORITY,
): DailyActivity | null {
  if (candidates.length === 0) {return null;}
  const bySource = new Map(
    candidates.filter((c) => c.source !== null).map((c) => [c.source as HealthPlatform, c]),
  );
  for (const platform of priority) {
    const match = bySource.get(platform);
    if (match) {return match;}
  }
  return candidates[0];
}

interface TimedRecord extends StepRecord {
  startMs: number;
  endMs: number;
}

function sourcePriorityIndex(sourceId: string, priority: string[]): number {
  const idx = priority.indexOf(sourceId);
  return idx === -1 ? priority.length : idx;
}

/**
 * Merges raw step samples that may overlap in time (same or different
 * sourceId) into a non-overlapping set, so summing the result's `steps`
 * never double-counts a moment in time covered by two sources.
 *
 * Algorithm: split the timeline at every sample boundary into elementary
 * sub-intervals. For each sub-interval, keep only the highest-priority
 * source covering it and attribute that source's steps proportionally
 * (its record's steps spread evenly across its own duration — the finest
 * resolution the platform gives us). Lower-priority sources covering the
 * same sub-interval are dropped for that slice only, not entirely, so a
 * record that is only partially overlapped still contributes its
 * non-overlapping portion.
 */
export function deduplicateStepRecords(
  records: StepRecord[],
  sourcePriority: string[] = [],
): StepRecord[] {
  if (records.length <= 1) {return records;}

  const timed: TimedRecord[] = records
    .map((r) => ({ ...r, startMs: Date.parse(r.startTime), endMs: Date.parse(r.endTime) }))
    .filter((r) => r.endMs > r.startMs)
    .sort((a, b) => a.startMs - b.startMs);

  if (timed.length === 0) {return [];}

  const boundaries = Array.from(new Set(timed.flatMap((r) => [r.startMs, r.endMs]))).sort(
    (a, b) => a - b,
  );

  const priorityList = sourcePriority.length > 0 ? sourcePriority : uniqueSourceIdsByFirstSeen(timed);

  const merged: TimedRecord[] = [];
  for (let i = 0; i < boundaries.length - 1; i++) {
    const sliceStart = boundaries[i];
    const sliceEnd = boundaries[i + 1];
    if (sliceEnd <= sliceStart) {continue;}

    const covering = timed.filter((r) => r.startMs <= sliceStart && r.endMs >= sliceEnd);
    if (covering.length === 0) {continue;}

    covering.sort(
      (a, b) =>
        sourcePriorityIndex(a.sourceId, priorityList) - sourcePriorityIndex(b.sourceId, priorityList),
    );
    const chosen = covering[0];
    const duration = chosen.endMs - chosen.startMs;
    const sliceDuration = sliceEnd - sliceStart;
    const stepsForSlice = duration > 0 ? chosen.steps * (sliceDuration / duration) : 0;

    merged.push({
      ...chosen,
      startTime: new Date(sliceStart).toISOString(),
      endTime: new Date(sliceEnd).toISOString(),
      steps: stepsForSlice,
      startMs: sliceStart,
      endMs: sliceEnd,
    });
  }

  return coalesceAdjacent(merged).map((r) => ({
    id: r.id,
    source: r.source,
    sourceId: r.sourceId,
    startTime: r.startTime,
    endTime: r.endTime,
    steps: Math.round(r.steps),
    recordedAt: r.recordedAt,
  }));
}

function uniqueSourceIdsByFirstSeen(records: TimedRecord[]): string[] {
  const seen: string[] = [];
  for (const r of records) {
    if (!seen.includes(r.sourceId)) {seen.push(r.sourceId);}
  }
  return seen;
}

/** Combines consecutive slices attributed to the same source back into one record. */
function coalesceAdjacent(slices: TimedRecord[]): TimedRecord[] {
  const result: TimedRecord[] = [];
  for (const slice of slices) {
    const prev = result[result.length - 1];
    if (prev && prev.sourceId === slice.sourceId && prev.endMs === slice.startMs) {
      prev.endMs = slice.endMs;
      prev.endTime = slice.endTime;
      prev.steps += slice.steps;
    } else {
      result.push({ ...slice });
    }
  }
  return result;
}

export function sumDeduplicatedSteps(records: StepRecord[], sourcePriority: string[] = []): number {
  return deduplicateStepRecords(records, sourcePriority).reduce((sum, r) => sum + r.steps, 0);
}

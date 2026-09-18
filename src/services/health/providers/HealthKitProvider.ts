import { Platform } from 'react-native';
import type { HealthProvider } from '../HealthProvider';
import type {
  DailyActivity,
  HealthSource,
  HourlyStepBucket,
  LocalDateString,
  PermissionState,
} from '../../../types/models';
import { addDaysLocal, parseLocalDate, resolveLocalDate } from '../../../domain/dates';

/**
 * iOS provider backed by Apple HealthKit (react-native-health).
 *
 * All totals go through `fetchCumulativeSumStatisticsCollection` under the
 * hood (i.e. HealthKit's HKStatisticsCollectionQuery with .cumulativeSum),
 * which is what `getDailyStepCountSamples` / `getActiveEnergyBurned` use
 * when given a `period` in minutes — HealthKit itself merges overlapping
 * sources (e.g. Apple Watch + iPhone both recording the same walk) into a
 * single de-duplicated total per bucket before returning it. We deliberately
 * request `period: 1440` (24h) for daily totals and `period: 60` for the
 * hourly chart, and never touch raw per-source samples, so
 * src/domain/dedup.ts's interval-merge logic isn't needed on iOS.
 *
 * Known HealthKit platform limitation: `authorizationStatus(for:)` — which
 * `getAuthStatus` wraps — is only reliable for permissions HealthKit
 * considers sensitive enough to report; for plain read access to step data
 * it commonly reports `.notDetermined` even after the user has responded,
 * by Apple's design (so apps can't infer whether someone declined to share
 * a data type). We treat that as best-effort: `authorized`/`denied` when
 * HealthKit tells us definitively, otherwise we fall back to
 * `not_determined` and let an empty query result (rather than a permission
 * screen) be the practical signal that access isn't working.
 */
const READ_PERMISSIONS = ['StepCount', 'DistanceWalkingRunning', 'ActiveEnergyBurned', 'AppleExerciseTime'];

type AppleHealthKitModule = typeof import('react-native-health').default;

export class HealthKitProvider implements HealthProvider {
  readonly platform = 'apple_health' as const;
  readonly displayName = 'Apple Health';

  private hk(): AppleHealthKitModule | null {
    if (Platform.OS !== 'ios') {return null;}
    try {

      return require('react-native-health').default;
    } catch {
      return null;
    }
  }

  private permissions(hk: AppleHealthKitModule) {
    return {
      permissions: {
        read: [
          hk.Constants.Permissions.StepCount,
          hk.Constants.Permissions.DistanceWalkingRunning,
          hk.Constants.Permissions.ActiveEnergyBurned,
          hk.Constants.Permissions.AppleExerciseTime,
        ],
        write: [],
      },
    };
  }

  async isAvailable(): Promise<boolean> {
    const hk = this.hk();
    if (!hk) {return false;}
    return new Promise((resolve) => {
      hk.isAvailable((_err, available) => resolve(!!available));
    });
  }

  async requestPermissions(): Promise<PermissionState> {
    const hk = this.hk();
    if (!hk) {return 'unavailable';}
    const available = await this.isAvailable();
    if (!available) {return 'unavailable';}
    return new Promise((resolve) => {
      hk.initHealthKit(this.permissions(hk), (err) => {
        // initHealthKit resolves once the permission sheet is dismissed;
        // it does not tell us what the user chose (see class doc comment).
        resolve(err ? 'denied' : 'authorized');
      });
    });
  }

  async getPermissionState(): Promise<PermissionState> {
    const hk = this.hk();
    if (!hk) {return 'unavailable';}
    const available = await this.isAvailable();
    if (!available) {return 'unavailable';}
    return new Promise((resolve) => {
      hk.getAuthStatus(this.permissions(hk), (err, result) => {
        if (err || !result) {
          resolve('not_determined');
          return;
        }
        const codes = result.permissions.read;
        if (codes.some((c) => c === 2)) {resolve('authorized');} // SharingAuthorized
        else if (codes.every((c) => c === 1)) {resolve('denied');} // SharingDenied
        else {resolve('not_determined');}
      });
    });
  }

  async getSourceInfo(): Promise<HealthSource> {
    const state = await this.getPermissionState();
    const available = await this.isAvailable();
    return {
      platform: this.platform,
      displayName: this.displayName,
      isAvailable: available,
      isAuthorized: state === 'authorized',
      deniedPermissions: state === 'denied' ? READ_PERMISSIONS : [],
    };
  }

  async getEarliestAvailableDate(): Promise<LocalDateString | null> {
    const hk = this.hk();
    if (!hk) {return null;}
    return new Promise((resolve) => {
      hk.getDailyStepCountSamples(
        { startDate: new Date(2015, 0, 1).toISOString(), endDate: new Date().toISOString(), period: 1440, ascending: true, limit: 1 },
        (err, results) => {
          if (err || !results || results.length === 0) {
            resolve(null);
            return;
          }
          resolve(resolveLocalDate(new Date(results[0].startDate)));
        },
      );
    });
  }

  async getDailyActivity(date: LocalDateString, goalSteps: number): Promise<DailyActivity | null> {
    const results = await this.getDailyActivitiesInRange(date, date, goalSteps);
    return results[0] ?? null;
  }

  async getDailyActivitiesInRange(
    start: LocalDateString,
    end: LocalDateString,
    goalSteps: number,
  ): Promise<DailyActivity[]> {
    const hk = this.hk();
    if (!hk) {return [];}

    const startDate = parseLocalDate(start).toISOString();
    const endDate = addDaysLocal(end, 1); // inclusive end -> exclusive boundary
    const endDateIso = parseLocalDate(endDate).toISOString();

    const [steps, distance, calories, exerciseMinutes] = await Promise.all([
      this.fetchDailySamples(hk, 'getDailyStepCountSamples', { startDate, endDate: endDateIso, period: 1440, unit: 'count' as const }),
      this.fetchDailySamples(hk, 'getDailyDistanceWalkingRunningSamples', {
        startDate,
        endDate: endDateIso,
        period: 1440,
        unit: 'meter' as const,
      }),
      this.fetchDailySamples(hk, 'getActiveEnergyBurned', {
        startDate,
        endDate: endDateIso,
        period: 1440,
        unit: 'kilocalorie' as const,
      }),
      this.fetchDailySamples(hk, 'getAppleExerciseTime', { startDate, endDate: endDateIso, period: 1440, unit: 'minute' as const }),
    ]);

    if (steps.length === 0 && distance.length === 0 && calories.length === 0) {return [];}

    const byDate = new Map<string, DailyActivity>();
    for (const sample of steps) {
      const date = resolveLocalDate(new Date(sample.startDate));
      byDate.set(date, {
        date,
        steps: Math.round(sample.value),
        distanceMeters: null,
        calories: null,
        activeMinutes: null,
        goal: goalSteps,
        goalCompleted: sample.value >= goalSteps,
        source: this.platform,
        lastSyncedAt: new Date().toISOString(),
        hourly: null,
      });
    }
    for (const sample of distance) {
      const date = resolveLocalDate(new Date(sample.startDate));
      const existing = byDate.get(date);
      if (existing) {existing.distanceMeters = sample.value;}
    }
    for (const sample of calories) {
      const date = resolveLocalDate(new Date(sample.startDate));
      const existing = byDate.get(date);
      if (existing) {existing.calories = sample.value;}
    }
    for (const sample of exerciseMinutes) {
      const date = resolveLocalDate(new Date(sample.startDate));
      const existing = byDate.get(date);
      if (existing) {existing.activeMinutes = Math.round(sample.value);}
    }

    return Array.from(byDate.values());
  }

  async getHourlySteps(date: LocalDateString): Promise<HourlyStepBucket[]> {
    const hk = this.hk();
    if (!hk) {return [];}
    const startDate = parseLocalDate(date).toISOString();
    const endDateIso = parseLocalDate(addDaysLocal(date, 1)).toISOString();

    const samples = await this.fetchDailySamples(hk, 'getDailyStepCountSamples', {
      startDate,
      endDate: endDateIso,
      period: 60,
      unit: 'count' as const,
    });

    return samples.map((s) => ({ hour: new Date(s.startDate).getHours(), steps: Math.round(s.value) }));
  }

  private fetchDailySamples(
    hk: AppleHealthKitModule,
    method: 'getDailyStepCountSamples' | 'getDailyDistanceWalkingRunningSamples' | 'getActiveEnergyBurned' | 'getAppleExerciseTime',
    options: { startDate: string; endDate: string; period: number; unit: string },
  ): Promise<Array<{ value: number; startDate: string; endDate: string }>> {
    return new Promise((resolve) => {
      hk[method](options as any, (err, results) => {
        resolve(err || !results ? [] : results);
      });
    });
  }
}

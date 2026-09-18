import { Platform } from 'react-native';
import type { HealthProvider } from '../HealthProvider';
import type {
  DailyActivity,
  HealthSource,
  HourlyStepBucket,
  LocalDateString,
  PermissionState,
} from '../../../types/models';
import { parseLocalDate, resolveLocalDate } from '../../../domain/dates';

/**
 * Android provider backed by Health Connect (react-native-health-connect).
 * Only used on Android — see src/services/health/index.ts for the factory
 * that picks this vs. HealthKitProvider by platform.
 *
 * Every total (daily steps/distance/calories, hourly buckets) is requested
 * via Health Connect's own `aggregateRecord` / `aggregateGroupByDuration`
 * APIs rather than by summing raw records ourselves — Health Connect
 * already resolves overlapping data from multiple apps/devices into a
 * single de-duplicated total before returning it (see src/domain/dedup.ts
 * for why we don't re-sum raw samples).
 */
const READ_PERMISSIONS = [
  { accessType: 'read' as const, recordType: 'Steps' as const },
  { accessType: 'read' as const, recordType: 'Distance' as const },
  { accessType: 'read' as const, recordType: 'ActiveCaloriesBurned' as const },
];

export class HealthConnectProvider implements HealthProvider {
  readonly platform = 'health_connect' as const;
  readonly displayName = 'Health Connect';

  private hc(): typeof import('react-native-health-connect') | null {
    if (Platform.OS !== 'android') {return null;}
    try {

      return require('react-native-health-connect');
    } catch {
      return null;
    }
  }

  async isAvailable(): Promise<boolean> {
    const hc = this.hc();
    if (!hc) {return false;}
    try {
      const status = await hc.getSdkStatus();
      return status === hc.SdkAvailabilityStatus.SDK_AVAILABLE;
    } catch {
      return false;
    }
  }

  async requestPermissions(): Promise<PermissionState> {
    const hc = this.hc();
    if (!hc) {return 'unavailable';}
    try {
      const available = await this.isAvailable();
      if (!available) {return 'unavailable';}
      await hc.initialize();
      const granted = await hc.requestPermission(READ_PERMISSIONS);
      const grantedTypes = new Set(granted.map((p) => p.recordType));
      const allGranted = READ_PERMISSIONS.every((p) => grantedTypes.has(p.recordType));
      return allGranted ? 'authorized' : grantedTypes.size > 0 ? 'authorized' : 'denied';
    } catch {
      return 'denied';
    }
  }

  async getPermissionState(): Promise<PermissionState> {
    const hc = this.hc();
    if (!hc) {return 'unavailable';}
    try {
      const available = await this.isAvailable();
      if (!available) {return 'unavailable';}
      await hc.initialize();
      const granted = await hc.getGrantedPermissions();
      const grantedTypes = new Set(granted.map((p) => p.recordType));
      if (grantedTypes.has('Steps')) {return 'authorized';}
      return granted.length === 0 ? 'not_determined' : 'denied';
    } catch {
      return 'not_determined';
    }
  }

  async getSourceInfo(): Promise<HealthSource> {
    const state = await this.getPermissionState();
    const available = await this.isAvailable();
    return {
      platform: this.platform,
      displayName: this.displayName,
      isAvailable: available,
      isAuthorized: state === 'authorized',
      deniedPermissions: state === 'denied' ? ['Steps', 'Distance', 'ActiveCaloriesBurned'] : [],
    };
  }

  async getEarliestAvailableDate(): Promise<LocalDateString | null> {
    const hc = this.hc();
    if (!hc) {return null;}
    try {
      const result = await hc.readRecords('Steps', {
        timeRangeFilter: { operator: 'before', endTime: new Date().toISOString() },
        ascendingOrder: true,
        pageSize: 1,
      });
      const first = result.records[0];
      return first ? resolveLocalDate(new Date(first.startTime)) : null;
    } catch {
      return null;
    }
  }

  async getDailyActivity(date: LocalDateString, goalSteps: number): Promise<DailyActivity | null> {
    const hc = this.hc();
    if (!hc) {return null;}
    const start = parseLocalDate(date);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    const timeRangeFilter = {
      operator: 'between' as const,
      startTime: start.toISOString(),
      endTime: end.toISOString(),
    };

    try {
      const [stepsAgg, distanceAgg, caloriesAgg] = await Promise.allSettled([
        hc.aggregateRecord({ recordType: 'Steps', timeRangeFilter }),
        hc.aggregateRecord({ recordType: 'Distance', timeRangeFilter }),
        hc.aggregateRecord({ recordType: 'ActiveCaloriesBurned', timeRangeFilter }),
      ]);

      const steps = stepsAgg.status === 'fulfilled' ? stepsAgg.value.COUNT_TOTAL ?? 0 : 0;
      const distanceMeters =
        distanceAgg.status === 'fulfilled' ? distanceAgg.value.DISTANCE?.inMeters ?? null : null;
      const calories =
        caloriesAgg.status === 'fulfilled'
          ? caloriesAgg.value.ACTIVE_CALORIES_TOTAL?.inKilocalories ?? null
          : null;

      const hadAnySuccess = [stepsAgg, distanceAgg, caloriesAgg].some((r) => r.status === 'fulfilled');
      if (!hadAnySuccess) {return null;}

      return {
        date,
        steps,
        distanceMeters,
        calories,
        activeMinutes: null, // Health Connect has no direct "active minutes" aggregate for Steps
        goal: goalSteps,
        goalCompleted: steps >= goalSteps,
        source: this.platform,
        lastSyncedAt: new Date().toISOString(),
        hourly: null,
      };
    } catch {
      return null;
    }
  }

  async getDailyActivitiesInRange(
    start: LocalDateString,
    end: LocalDateString,
    goalSteps: number,
  ): Promise<DailyActivity[]> {
    const hc = this.hc();
    if (!hc) {return [];}
    const startDate = parseLocalDate(start);
    const endDate = parseLocalDate(end);
    endDate.setDate(endDate.getDate() + 1);

    try {
      const [stepsGroups, distanceGroups, caloriesGroups] = await Promise.allSettled([
        hc.aggregateGroupByPeriod({
          recordType: 'Steps',
          timeRangeFilter: {
            operator: 'between',
            startTime: startDate.toISOString(),
            endTime: endDate.toISOString(),
          },
          timeRangeSlicer: { period: 'DAYS', length: 1 },
        }),
        hc.aggregateGroupByPeriod({
          recordType: 'Distance',
          timeRangeFilter: {
            operator: 'between',
            startTime: startDate.toISOString(),
            endTime: endDate.toISOString(),
          },
          timeRangeSlicer: { period: 'DAYS', length: 1 },
        }),
        hc.aggregateGroupByPeriod({
          recordType: 'ActiveCaloriesBurned',
          timeRangeFilter: {
            operator: 'between',
            startTime: startDate.toISOString(),
            endTime: endDate.toISOString(),
          },
          timeRangeSlicer: { period: 'DAYS', length: 1 },
        }),
      ]);

      const byDate = new Map<string, DailyActivity>();

      if (stepsGroups.status === 'fulfilled') {
        for (const group of stepsGroups.value) {
          const date = resolveLocalDate(new Date(group.startTime));
          const steps = group.result.COUNT_TOTAL ?? 0;
          byDate.set(date, {
            date,
            steps,
            distanceMeters: null,
            calories: null,
            activeMinutes: null,
            goal: goalSteps,
            goalCompleted: steps >= goalSteps,
            source: this.platform,
            lastSyncedAt: new Date().toISOString(),
            hourly: null,
          });
        }
      }
      if (distanceGroups.status === 'fulfilled') {
        for (const group of distanceGroups.value) {
          const date = resolveLocalDate(new Date(group.startTime));
          const existing = byDate.get(date);
          if (existing) {existing.distanceMeters = group.result.DISTANCE?.inMeters ?? null;}
        }
      }
      if (caloriesGroups.status === 'fulfilled') {
        for (const group of caloriesGroups.value) {
          const date = resolveLocalDate(new Date(group.startTime));
          const existing = byDate.get(date);
          if (existing) {existing.calories = group.result.ACTIVE_CALORIES_TOTAL?.inKilocalories ?? null;}
        }
      }

      return Array.from(byDate.values());
    } catch {
      return [];
    }
  }

  async getHourlySteps(date: LocalDateString): Promise<HourlyStepBucket[]> {
    const hc = this.hc();
    if (!hc) {return [];}
    const start = parseLocalDate(date);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);

    try {
      const groups = await hc.aggregateGroupByDuration({
        recordType: 'Steps',
        timeRangeFilter: {
          operator: 'between',
          startTime: start.toISOString(),
          endTime: end.toISOString(),
        },
        timeRangeSlicer: { duration: 'HOURS', length: 1 },
      });
      return groups.map((g) => ({
        hour: new Date(g.startTime).getHours(),
        steps: g.result.COUNT_TOTAL ?? 0,
      }));
    } catch {
      return [];
    }
  }
}

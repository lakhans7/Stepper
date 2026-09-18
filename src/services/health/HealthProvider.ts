import type {
  DailyActivity,
  HealthPlatform,
  HealthSource,
  HourlyStepBucket,
  LocalDateString,
  PermissionState,
} from '../../types/models';

/**
 * Platform-agnostic contract for reading step/activity data from a health
 * ecosystem. Implementations (HealthKitProvider, HealthConnectProvider)
 * must:
 *  - never invent data: return `null`/empty when the platform has none
 *  - use the platform's own aggregation APIs for totals (see dedup.ts)
 *  - never throw for "no data" or "not authorized" — represent those as
 *    return values so screens can render an empty/permission state instead
 *    of crashing (see spec section 28, Error Handling)
 */
export interface HealthProvider {
  readonly platform: HealthPlatform;
  readonly displayName: string;

  isAvailable(): Promise<boolean>;

  /** Prompts the OS permission sheet. Resolves with the resulting state; never rejects on user denial. */
  requestPermissions(): Promise<PermissionState>;

  getPermissionState(): Promise<PermissionState>;

  getDailyActivity(date: LocalDateString, goalSteps: number): Promise<DailyActivity | null>;

  getDailyActivitiesInRange(
    start: LocalDateString,
    end: LocalDateString,
    goalSteps: number,
  ): Promise<DailyActivity[]>;

  getHourlySteps(date: LocalDateString): Promise<HourlyStepBucket[]>;

  getEarliestAvailableDate(): Promise<LocalDateString | null>;

  getSourceInfo(): Promise<HealthSource>;
}

export class UnavailableHealthProvider implements HealthProvider {
  constructor(
    public readonly platform: HealthPlatform,
    public readonly displayName: string,
  ) {}

  async isAvailable(): Promise<boolean> {
    return false;
  }

  async requestPermissions(): Promise<PermissionState> {
    return 'unavailable';
  }

  async getPermissionState(): Promise<PermissionState> {
    return 'unavailable';
  }

  async getDailyActivity(): Promise<DailyActivity | null> {
    return null;
  }

  async getDailyActivitiesInRange(): Promise<DailyActivity[]> {
    return [];
  }

  async getHourlySteps(): Promise<HourlyStepBucket[]> {
    return [];
  }

  async getEarliestAvailableDate(): Promise<LocalDateString | null> {
    return null;
  }

  async getSourceInfo(): Promise<HealthSource> {
    return {
      platform: this.platform,
      displayName: this.displayName,
      isAvailable: false,
      isAuthorized: false,
      deniedPermissions: [],
    };
  }
}

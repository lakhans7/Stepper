import { getHealthProvider } from './index';
import { upsertDailyActivities, upsertDailyActivity } from '../storage/repositories/activityRepository';
import { saveSyncStatus } from '../storage/repositories/syncRepository';
import { addDaysLocal, todayLocalDate } from '../../domain/dates';
import type { DailyActivity, PermissionState, SyncStatus } from '../../types/models';
import { pushWidgetSnapshot } from '../widgets/widgetSync';
import { evaluateAndNotify } from '../notifications/notificationOrchestrator';
import { useAppStore } from '../../store/useAppStore';

const BACKFILL_DAYS = 90;

/** Pushes the freshly-synced widget snapshot and evaluates local notifications. Never throws. */
async function notifyDownstream(activity: DailyActivity): Promise<void> {
  try {
    const settings = useAppStore.getState().settings;
    await Promise.all([pushWidgetSnapshot(activity, settings.distanceUnit), evaluateAndNotify(activity, settings)]);
  } catch {
    // Widget/notification side-effects must never break a successful health sync.
  }
}

/** Requests OS permission, then does an initial multi-day backfill sync. */
export async function connectHealthSource(goalSteps: number): Promise<PermissionState> {
  const provider = getHealthProvider();
  const state = await provider.requestPermissions();
  if (state === 'authorized') {
    await syncRecentActivity(goalSteps, BACKFILL_DAYS);
  }
  return state;
}

/** Pulls the last `days` of activity from the platform and persists it locally. */
export async function syncRecentActivity(goalSteps: number, days = 7): Promise<SyncStatus> {
  const provider = getHealthProvider();
  await saveSyncStatus({ platform: provider.platform, state: 'syncing', lastSyncedAt: null, lastErrorMessage: null });

  try {
    const today = todayLocalDate();
    const start = addDaysLocal(today, -(days - 1));
    const activities = await provider.getDailyActivitiesInRange(start, today, goalSteps);

    // Attach hourly breakdown for today only — it's the one day the Home/Daily
    // Detail screens need at hourly resolution, and fetching it for every
    // backfilled day would be an unnecessary number of extra platform queries.
    const todayActivity = activities.find((a) => a.date === today);
    if (todayActivity) {
      todayActivity.hourly = await provider.getHourlySteps(today);
    }

    if (activities.length > 0) {
      await upsertDailyActivities(activities);
    }
    if (todayActivity) {
      await notifyDownstream(todayActivity);
    }

    const status: SyncStatus = {
      platform: provider.platform,
      state: 'success',
      lastSyncedAt: new Date().toISOString(),
      lastErrorMessage: null,
    };
    await saveSyncStatus(status);
    return status;
  } catch (e) {
    const status: SyncStatus = {
      platform: provider.platform,
      state: 'error',
      lastSyncedAt: null,
      lastErrorMessage: e instanceof Error ? e.message : 'Unknown sync error',
    };
    await saveSyncStatus(status);
    return status;
  }
}

/** Refreshes just today — used for pull-to-refresh and app-foreground sync. */
export async function syncToday(goalSteps: number): Promise<DailyActivity | null> {
  const provider = getHealthProvider();
  const today = todayLocalDate();
  const activity = await provider.getDailyActivity(today, goalSteps);
  if (!activity) {return null;}
  activity.hourly = await provider.getHourlySteps(today);
  await upsertDailyActivity(activity);
  await notifyDownstream(activity);
  await saveSyncStatus({
    platform: provider.platform,
    state: 'success',
    lastSyncedAt: new Date().toISOString(),
    lastErrorMessage: null,
  });
  return activity;
}

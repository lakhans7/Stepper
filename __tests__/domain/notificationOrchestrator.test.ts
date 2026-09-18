import type { AppSettings, DailyActivity } from '../../src/types/models';
import { decideNotification } from '../../src/services/notifications/notificationOrchestrator';

const settings: AppSettings = {
  themeMode: 'system',
  distanceUnit: 'km',
  notificationsEnabled: true,
  goalReminderEnabled: true,
  goalAchievedNotificationEnabled: true,
  inactivityNudgeEnabled: true,
};

function activity(steps: number, goal = 10000, source: DailyActivity['source'] = 'apple_health'): DailyActivity {
  return {
    date: '2026-08-22',
    steps,
    distanceMeters: steps * 0.75,
    calories: steps * 0.04,
    activeMinutes: Math.round(steps / 120),
    goal,
    goalCompleted: steps >= goal,
    source,
    lastSyncedAt: source ? '2026-08-22T10:00:00.000Z' : null,
    hourly: null,
  };
}

describe('decideNotification', () => {
  it('never notifies when notifications are globally disabled', () => {
    expect(decideNotification(activity(9800), { ...settings, notificationsEnabled: false }, 16)).toBeNull();
  });

  it('never notifies for a day with no health data', () => {
    expect(decideNotification(activity(0, 10000, null), settings, 16)).toBeNull();
  });

  it('fires goal_achieved once the goal is met', () => {
    expect(decideNotification(activity(10200), settings, 12)).toBe('goal_achieved');
  });

  it('respects the goalAchievedNotificationEnabled toggle', () => {
    expect(decideNotification(activity(10200), { ...settings, goalAchievedNotificationEnabled: false }, 12)).toBeNull();
  });

  it('fires approaching_goal within the last 15% of the goal', () => {
    expect(decideNotification(activity(8600), settings, 12)).toBe('approaching_goal'); // 1400 remaining, 14%
  });

  it('does not fire approaching_goal outside the threshold', () => {
    expect(decideNotification(activity(5000), settings, 12)).not.toBe('approaching_goal');
  });

  it('fires inactivity_nudge only after the configured hour on a quiet day', () => {
    expect(decideNotification(activity(1500), settings, 10)).toBeNull(); // too early
    expect(decideNotification(activity(1500), settings, 16)).toBe('inactivity_nudge');
  });

  it('does not fire inactivity_nudge once past the quiet-day step threshold', () => {
    expect(decideNotification(activity(4000), settings, 20)).toBeNull(); // 40% of goal, not "quiet"
  });

  it('respects individual toggles independently', () => {
    expect(decideNotification(activity(8600), { ...settings, goalReminderEnabled: false }, 12)).toBeNull();
    expect(decideNotification(activity(1000), { ...settings, inactivityNudgeEnabled: false }, 20)).toBeNull();
  });
});

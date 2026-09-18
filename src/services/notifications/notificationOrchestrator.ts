import type { AppSettings, DailyActivity } from '../../types/models';
import { hasData } from '../../domain/calculations';
import { notifyApproachingGoal, notifyGoalAchieved, notifyInactivityNudge } from './notificationService';

export type NotificationDecision = 'goal_achieved' | 'approaching_goal' | 'inactivity_nudge' | null;

const APPROACHING_GOAL_THRESHOLD = 0.15; // within last 15% of the goal
const INACTIVITY_HOUR = 15; // don't nudge before 3pm local time
const INACTIVITY_STEPS_THRESHOLD = 0.3; // under 30% of goal by then

/**
 * Pure decision function — never fabricates a reason to notify, and never
 * fires for a day with no health data (an unsynced/unavailable source isn't
 * the user's fault). Exported for unit testing; see notificationService.ts
 * for the actual once-per-day de-duplication and OS-level display.
 */
export function decideNotification(
  activity: DailyActivity,
  settings: AppSettings,
  hourOfDay: number,
): NotificationDecision {
  if (!settings.notificationsEnabled) {return null;}
  if (!hasData(activity)) {return null;}

  if (activity.goalCompleted) {
    return settings.goalAchievedNotificationEnabled ? 'goal_achieved' : null;
  }

  const remaining = activity.goal - activity.steps;
  const nearGoal = remaining > 0 && remaining <= activity.goal * APPROACHING_GOAL_THRESHOLD;
  if (nearGoal && settings.goalReminderEnabled) {return 'approaching_goal';}

  const quietDay = activity.steps < activity.goal * INACTIVITY_STEPS_THRESHOLD;
  if (quietDay && hourOfDay >= INACTIVITY_HOUR && settings.inactivityNudgeEnabled) {return 'inactivity_nudge';}

  return null;
}

export async function evaluateAndNotify(activity: DailyActivity, settings: AppSettings): Promise<void> {
  const decision = decideNotification(activity, settings, new Date().getHours());
  switch (decision) {
    case 'goal_achieved':
      await notifyGoalAchieved(activity.goal);
      break;
    case 'approaching_goal':
      await notifyApproachingGoal(activity.goal - activity.steps);
      break;
    case 'inactivity_nudge':
      await notifyInactivityNudge();
      break;
    default:
      break;
  }
}

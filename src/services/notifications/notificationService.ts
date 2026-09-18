import notifee, { AndroidImportance, AuthorizationStatus } from '@notifee/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { todayLocalDate } from '../../domain/dates';

const CHANNEL_ID = 'stepper-default';
const LAST_GOAL_NOTIFIED_KEY = 'notif_last_goal_achieved_date';
const LAST_NUDGE_NOTIFIED_KEY = 'notif_last_inactivity_nudge_date';
const LAST_APPROACHING_NOTIFIED_KEY = 'notif_last_approaching_goal_date';

let channelReady = false;

async function ensureChannel(): Promise<void> {
  if (channelReady) {return;}
  await notifee.createChannel({
    id: CHANNEL_ID,
    name: 'Daily activity',
    importance: AndroidImportance.DEFAULT,
  });
  channelReady = true;
}

export async function requestNotificationPermission(): Promise<boolean> {
  const settings = await notifee.requestPermission();
  return settings.authorizationStatus >= AuthorizationStatus.AUTHORIZED;
}

/** Pure — exported for testing. A given notification kind fires at most once per local day. */
export function alreadyNotifiedToday(lastNotifiedDate: string | null, today: string): boolean {
  return lastNotifiedDate === today;
}

async function shouldFireOncePerDay(storageKey: string): Promise<boolean> {
  const today = todayLocalDate();
  const last = await AsyncStorage.getItem(storageKey);
  return !alreadyNotifiedToday(last, today);
}

async function markFiredToday(storageKey: string): Promise<void> {
  await AsyncStorage.setItem(storageKey, todayLocalDate());
}

async function display(title: string, body: string): Promise<void> {
  await ensureChannel();
  await notifee.displayNotification({
    title,
    body,
    android: { channelId: CHANNEL_ID, smallIcon: 'ic_launcher', pressAction: { id: 'default' } },
    ios: { sound: 'default' },
  });
}

/** Called once when today's step count crosses the daily goal. Fires at most once per day. */
export async function notifyGoalAchieved(goal: number): Promise<void> {
  if (!(await shouldFireOncePerDay(LAST_GOAL_NOTIFIED_KEY))) {return;}
  await display('Goal achieved! 🎉', `Great job! You've hit your ${goal.toLocaleString()}-step goal today.`);
  await markFiredToday(LAST_GOAL_NOTIFIED_KEY);
}

/** Nudge when the user is close but hasn't hit the goal yet. Fires at most once per day. */
export async function notifyApproachingGoal(remainingSteps: number): Promise<void> {
  if (remainingSteps <= 0) {return;}
  if (!(await shouldFireOncePerDay(LAST_APPROACHING_NOTIFIED_KEY))) {return;}
  await display('Almost there', `You're only ${remainingSteps.toLocaleString()} steps away from today's goal.`);
  await markFiredToday(LAST_APPROACHING_NOTIFIED_KEY);
}

/** Gentle nudge for a quiet day. Fires at most once per day. */
export async function notifyInactivityNudge(): Promise<void> {
  if (!(await shouldFireOncePerDay(LAST_NUDGE_NOTIFIED_KEY))) {return;}
  await display("Haven't moved much today", 'A short walk could help you get moving.');
  await markFiredToday(LAST_NUDGE_NOTIFIED_KEY);
}

export async function cancelAllStepperNotifications(): Promise<void> {
  await notifee.cancelAllNotifications();
}

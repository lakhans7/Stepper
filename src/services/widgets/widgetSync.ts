import { NativeModules } from 'react-native';
import type { DailyActivity, DistanceUnit } from '../../types/models';
import { goalPercentage } from '../../domain/calculations';
import type { WidgetSnapshot } from './types';

/**
 * Native module implemented per-platform: iOS writes to an App Group
 * UserDefaults suite and reloads WidgetKit timelines
 * (ios/StepperHealthKit/StepperWidgetBridge.swift); Android writes to
 * SharedPreferences and broadcasts an AppWidgetManager update
 * (android/.../widget/WidgetDataBridgeModule.kt). Both expose the same
 * `updateSnapshot(json)` method name so this file stays platform-agnostic.
 * The module may be absent (e.g. it hasn't been linked into a native build
 * yet) — every call here is defensive so a missing/failing bridge never
 * breaks the app's own sync flow.
 */
interface StepperWidgetBridgeModule {
  updateSnapshot(json: string): Promise<boolean>;
}

function getBridge(): StepperWidgetBridgeModule | null {
  const mod = (NativeModules as Record<string, unknown>).StepperWidgetBridge;
  return (mod as StepperWidgetBridgeModule) ?? null;
}

export async function pushWidgetSnapshot(activity: DailyActivity, distanceUnit: DistanceUnit): Promise<void> {
  const bridge = getBridge();
  if (!bridge) {return;} // native module not linked yet — safe no-op

  const snapshot: WidgetSnapshot = {
    date: activity.date,
    steps: activity.steps,
    goal: activity.goal,
    goalPercent: goalPercentage(activity.steps, activity.goal),
    distanceMeters: activity.distanceMeters,
    calories: activity.calories,
    distanceUnit,
    lastUpdated: new Date().toISOString(),
  };

  try {
    await bridge.updateSnapshot(JSON.stringify(snapshot));
  } catch {
    // Widget sync failing must never surface to the user or break app sync.
  }
}

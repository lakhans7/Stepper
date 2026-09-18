/**
 * Shape written to the platform widget's shared storage (iOS App Group
 * UserDefaults suite "group.com.stepper.app.shared", Android SharedPreferences
 * file "group.com.stepper.app.widgetdata") every time today's activity is
 * synced. Native widget code on both platforms decodes this exact JSON —
 * keep the two in lockstep if this shape changes.
 */
export interface WidgetSnapshot {
  date: string; // YYYY-MM-DD, local
  steps: number;
  goal: number;
  goalPercent: number; // round(steps / goal * 100), may exceed 100
  distanceMeters: number | null;
  calories: number | null;
  distanceUnit: 'km' | 'mi';
  lastUpdated: string; // ISO-8601
}

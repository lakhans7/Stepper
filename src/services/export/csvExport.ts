import { Platform, Share } from 'react-native';
import RNFS from 'react-native-fs';
import type { DailyActivity, DistanceUnit } from '../../types/models';
import { getAllDailyActivities } from '../storage/repositories/activityRepository';
import { useAppStore } from '../../store/useAppStore';

const CSV_HEADER = ['Date', 'Steps', 'Distance', 'Calories', 'Active Minutes', 'Goal', 'Goal Completed'];

function csvEscape(value: string): string {
  if (/[",\n]/.test(value)) {return `"${value.replace(/"/g, '""')}"`;}
  return value;
}

function metersToUnit(meters: number | null, unit: DistanceUnit): string {
  if (meters === null) {return '';}
  const value = unit === 'km' ? meters / 1000 : meters / 1609.344;
  return value.toFixed(3);
}

/** Pure CSV builder — exported for testing. No I/O. */
export function buildActivityCsv(activities: DailyActivity[], distanceUnit: DistanceUnit): string {
  const rows = [CSV_HEADER.map(csvEscape).join(',')];
  for (const a of activities) {
    rows.push(
      [
        a.date,
        String(a.steps),
        metersToUnit(a.distanceMeters, distanceUnit),
        a.calories === null ? '' : String(Math.round(a.calories)),
        a.activeMinutes === null ? '' : String(a.activeMinutes),
        String(a.goal),
        a.goalCompleted ? 'true' : 'false',
      ]
        .map(csvEscape)
        .join(','),
    );
  }
  return rows.join('\n');
}

/**
 * Writes the CSV to app-local storage and opens the OS share sheet.
 *
 * Platform note: on iOS the share sheet is given the actual file (so Mail,
 * Files, AirDrop etc. see a real .csv attachment). On Android, sharing an
 * arbitrary file:// path via the OS share sheet requires a FileProvider
 * declared in the manifest; to avoid that extra native wiring we share the
 * CSV as plain text content instead (works with Gmail, Notes, Drive, etc. —
 * anything that accepts shared text) while still writing the real file to
 * app storage. This is a deliberate v1 simplification, documented here
 * rather than silently claiming file-attachment parity on both platforms.
 */
export async function exportActivityCsv(): Promise<{ path: string }> {
  const activities = await getAllDailyActivities();
  const distanceUnit = useAppStore.getState().settings.distanceUnit;
  const csv = buildActivityCsv(activities, distanceUnit);

  const fileName = `stepper-export-${new Date().toISOString().slice(0, 10)}.csv`;
  const path = `${RNFS.DocumentDirectoryPath}/${fileName}`;
  await RNFS.writeFile(path, csv, 'utf8');

  if (Platform.OS === 'ios') {
    await Share.share({ url: `file://${path}`, title: fileName });
  } else {
    await Share.share({ message: csv, title: fileName });
  }

  return { path };
}

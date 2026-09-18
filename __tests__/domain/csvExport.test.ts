import type { DailyActivity } from '../../src/types/models';
import { buildActivityCsv } from '../../src/services/export/csvExport';

function activity(overrides: Partial<DailyActivity> = {}): DailyActivity {
  return {
    date: '2026-08-22',
    steps: 8231,
    distanceMeters: 6173,
    calories: 320,
    activeMinutes: 68,
    goal: 10000,
    goalCompleted: false,
    source: 'apple_health',
    lastSyncedAt: '2026-08-22T10:00:00.000Z',
    hourly: null,
    ...overrides,
  };
}

describe('buildActivityCsv', () => {
  it('writes the exact required header row', () => {
    const csv = buildActivityCsv([], 'km');
    expect(csv).toBe('Date,Steps,Distance,Calories,Active Minutes,Goal,Goal Completed');
  });

  it('formats a normal row with km distance', () => {
    const csv = buildActivityCsv([activity()], 'km');
    const lines = csv.split('\n');
    expect(lines[1]).toBe('2026-08-22,8231,6.173,320,68,10000,false');
  });

  it('converts distance to miles when requested', () => {
    const csv = buildActivityCsv([activity({ distanceMeters: 1609.344 })], 'mi');
    expect(csv.split('\n')[1]).toContain(',1.000,');
  });

  it('renders missing values as empty CSV fields rather than fake zeros', () => {
    const csv = buildActivityCsv(
      [activity({ distanceMeters: null, calories: null, activeMinutes: null, source: null })],
      'km',
    );
    expect(csv.split('\n')[1]).toBe('2026-08-22,8231,,,,10000,false');
  });

  it('marks goal completion correctly', () => {
    const csv = buildActivityCsv([activity({ steps: 12000, goalCompleted: true })], 'km');
    expect(csv.split('\n')[1]).toContain(',true');
  });

  it('preserves row order across multiple days', () => {
    const csv = buildActivityCsv(
      [activity({ date: '2026-08-20' }), activity({ date: '2026-08-21' }), activity({ date: '2026-08-22' })],
      'km',
    );
    const dates = csv.split('\n').slice(1).map((line) => line.split(',')[0]);
    expect(dates).toEqual(['2026-08-20', '2026-08-21', '2026-08-22']);
  });
});

import type { DistanceUnit } from '../types/models';

const PLACEHOLDER = '--';

export function formatSteps(value: number | null | undefined): string {
  if (value === null || value === undefined) {return PLACEHOLDER;}
  return value.toLocaleString();
}

export function formatDistance(meters: number | null | undefined, unit: DistanceUnit): string {
  if (meters === null || meters === undefined) {return PLACEHOLDER;}
  const value = unit === 'km' ? meters / 1000 : meters / 1609.344;
  return `${value.toFixed(value < 10 ? 2 : 1)} ${unit}`;
}

export function formatCalories(kcal: number | null | undefined): string {
  if (kcal === null || kcal === undefined) {return PLACEHOLDER;}
  return `${Math.round(kcal).toLocaleString()} kcal`;
}

export function formatActiveMinutes(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined) {return PLACEHOLDER;}
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h === 0) {return `${m}m`;}
  return `${h}h ${m}m`;
}

export function formatPercent(value: number | null | undefined, opts: { showSign?: boolean } = {}): string {
  if (value === null || value === undefined) {return PLACEHOLDER;}
  const rounded = Math.round(value * 10) / 10;
  const sign = opts.showSign && rounded > 0 ? '+' : '';
  return `${sign}${rounded}%`;
}

export function formatMonthLabel(year: number, month: number): string {
  return new Date(year, month - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
}

export function formatDayLabel(date: string, style: 'short' | 'long' = 'long'): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    weekday: style,
    month: 'short',
    day: 'numeric',
  });
}

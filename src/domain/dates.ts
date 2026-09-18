/**
 * All "day" boundaries in Stepper are local-calendar days, not UTC days.
 *
 * Design decision (see spec section 35 — Date/Timezone Handling):
 * A raw health sample's local day is resolved to a `YYYY-MM-DD` string
 * exactly once, at ingestion time, using the device's timezone at that
 * moment (`resolveLocalDate` below). That resolved string is then persisted
 * on the aggregate and treated as the permanent bucket key. We deliberately
 * do NOT re-derive a sample's local day later from its raw instant, because
 * if the user travels and the device timezone changes, re-deriving would
 * silently reclassify old samples into different days. Keying once at
 * ingestion keeps historical daily totals stable across timezone changes,
 * matching how Apple Health and Health Connect present daily aggregates.
 *
 * DST and leap years require no special-casing here: every function is
 * built on the platform `Date` object's local getters/setters, which already
 * apply the current system timezone's DST rules, and JavaScript's Gregorian
 * calendar arithmetic is leap-year correct.
 */

import type { LocalDateString } from '../types/models';

const pad2 = (n: number): string => String(n).padStart(2, '0');

export function resolveLocalDate(instant: Date): LocalDateString {
  return `${instant.getFullYear()}-${pad2(instant.getMonth() + 1)}-${pad2(instant.getDate())}`;
}

export function todayLocalDate(): LocalDateString {
  return resolveLocalDate(new Date());
}

export function parseLocalDate(date: LocalDateString): Date {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

export function isValidLocalDate(date: string): date is LocalDateString {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {return false;}
  const parsed = parseLocalDate(date);
  return resolveLocalDate(parsed) === date;
}

export function addDaysLocal(date: LocalDateString, days: number): LocalDateString {
  const d = parseLocalDate(date);
  d.setDate(d.getDate() + days);
  return resolveLocalDate(d);
}

export function addMonthsLocal(date: LocalDateString, months: number): LocalDateString {
  const d = parseLocalDate(date);
  d.setMonth(d.getMonth() + months);
  return resolveLocalDate(d);
}

export function compareLocalDates(a: LocalDateString, b: LocalDateString): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function daysBetween(a: LocalDateString, b: LocalDateString): number {
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((parseLocalDate(b).getTime() - parseLocalDate(a).getTime()) / msPerDay);
}

/** ISO-8601 week: Monday as the first day. */
export function startOfWeekLocal(date: LocalDateString): LocalDateString {
  const d = parseLocalDate(date);
  const dow = d.getDay(); // 0 = Sunday
  const diffToMonday = dow === 0 ? -6 : 1 - dow;
  d.setDate(d.getDate() + diffToMonday);
  return resolveLocalDate(d);
}

export function endOfWeekLocal(date: LocalDateString): LocalDateString {
  return addDaysLocal(startOfWeekLocal(date), 6);
}

export function getWeekDates(date: LocalDateString): LocalDateString[] {
  const start = startOfWeekLocal(date);
  return Array.from({ length: 7 }, (_, i) => addDaysLocal(start, i));
}

export function startOfMonthLocal(year: number, month: number): LocalDateString {
  return `${year}-${pad2(month)}-01`;
}

export function endOfMonthLocal(year: number, month: number): LocalDateString {
  const daysInMonth = new Date(year, month, 0).getDate();
  return `${year}-${pad2(month)}-${pad2(daysInMonth)}`;
}

export function getMonthDates(year: number, month: number): LocalDateString[] {
  const start = startOfMonthLocal(year, month);
  const end = endOfMonthLocal(year, month);
  const count = daysBetween(start, end) + 1;
  return Array.from({ length: count }, (_, i) => addDaysLocal(start, i));
}

export function getYearMonths(year: number): Array<{ year: number; month: number }> {
  return Array.from({ length: 12 }, (_, i) => ({ year, month: i + 1 }));
}

export function getPreviousMonth(year: number, month: number): { year: number; month: number } {
  return month === 1 ? { year: year - 1, month: 12 } : { year, month: month - 1 };
}

export function getPreviousYear(year: number): number {
  return year - 1;
}

export function weekdayLabel(date: LocalDateString, style: 'short' | 'long' = 'short'): string {
  const d = parseLocalDate(date);
  return d.toLocaleDateString(undefined, { weekday: style });
}

export function isToday(date: LocalDateString): boolean {
  return date === todayLocalDate();
}

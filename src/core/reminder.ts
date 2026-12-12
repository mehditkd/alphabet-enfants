// Parent reminder (A30, SPEC §3): one local notification a day, at the time chosen by the
// parent, addressed to the parent (never to the child), never guilt-inducing. Pure helpers;
// the scheduling itself is in src/parents/reminder.ts.

import { fr } from '../i18n/fr';

export type ClockTime = { hour: number; minute: number };

const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function parseTime(s: string): ClockTime {
  const m = TIME.exec(s);
  if (!m) throw new Error(`time_invalid:${s}`);
  return { hour: Number(m[1]), minute: Number(m[2]) };
}

export function formatTime({ hour, minute }: ClockTime): string {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

/** Steps of the − / + buttons (minutes). */
export const REMINDER_STEP = 15;

/**
 * Moves the time by `steps` steps of REMINDER_STEP minutes, wrapping around midnight, and snaps
 * to the step grid (17:07 + 1 → 17:15, 17:07 − 1 → 17:00).
 */
export function shiftTime(time: string, steps: number): string {
  const { hour, minute } = parseTime(time);
  const day = 24 * 60;
  const total = hour * 60 + minute;
  const snapped = steps > 0 ? Math.floor(total / REMINDER_STEP) * REMINDER_STEP : Math.ceil(total / REMINDER_STEP) * REMINDER_STEP;
  const next = (((snapped + steps * REMINDER_STEP) % day) + day) % day;
  return formatTime({ hour: Math.floor(next / 60), minute: next % 60 });
}

/** French spoken-style time for the screen: « 18 h », « 18 h 30 ». */
export function timeLabel(time: string): string {
  const { hour, minute } = parseTime(time);
  return minute === 0 ? `${hour} h` : `${hour} h ${String(minute).padStart(2, '0')}`;
}

/** Text of the notification. Names of the children, if any, make it personal. */
export function reminderContent(childNames: readonly string[]): { title: string; body: string } {
  const r = fr.parents.reminder;
  const names = childNames.map((n) => n.trim()).filter((n) => n.length > 0);
  return { title: r.notifTitle, body: names.length === 0 ? r.notifBodyNone : r.notifBody(joinNames(names)) };
}

/** « Yasmine », « Yasmine et Adam », « Yasmine, Adam et Sara ». */
export function joinNames(names: readonly string[]): string {
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} ${fr.parents.reminder.and} ${names[names.length - 1]}`;
}

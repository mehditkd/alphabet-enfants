// Day streak and daily goal. Pure functions, no I/O.
//
// Rules (SPEC §3 — "never a brutal loss, never a guilt message"):
// - A day counts when at least one lesson was finished that day.
// - Paused days (school holiday, illness… set by the parent) are skipped: they neither
//   add to the streak nor break it.
// - Today not done yet does not break the streak: the day is not over.
// Days are local calendar days "YYYY-MM-DD", so a lesson at 23:50 counts for that evening.

export type DayKey = string; // "YYYY-MM-DD"

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

/** Local calendar day of a timestamp. */
export function dayKey(time: number | Date): DayKey {
  const d = typeof time === 'number' ? new Date(time) : time;
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function isDayKey(s: string): s is DayKey {
  if (!DAY_KEY.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

/** The day before / after, in local calendar terms (safe across daylight-saving changes). */
export function addDays(day: DayKey, n: number): DayKey {
  const [y, m, d] = day.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d + n, 12));
}

export type StreakInfo = {
  /** Consecutive active days ending today (or yesterday if today is not done yet). */
  current: number;
  /** Longest streak ever. */
  best: number;
  /** A lesson was finished today. */
  doneToday: boolean;
};

/**
 * Computes the streak from the days with at least one finished lesson and the paused days.
 * Pure and deterministic: `today` is passed in.
 */
export function computeStreak(activeDays: Iterable<DayKey>, pausedDays: Iterable<DayKey>, today: DayKey): StreakInfo {
  const active = new Set([...activeDays].filter((d) => d <= today));
  const paused = new Set(pausedDays);
  const doneToday = active.has(today);

  // Current streak: walk back from today.
  let current = 0;
  let day = today;
  let guard = 0;
  const oldest = [...active].sort()[0];
  while (oldest && day >= oldest && guard++ < 100_000) {
    if (active.has(day)) current++;
    else if (!(paused.has(day) || day === today)) break;
    day = addDays(day, -1);
  }

  // Best streak: scan all active days in order, bridging paused days.
  const sorted = [...active].sort();
  let best = 0;
  let run = 0;
  let prev: DayKey | null = null;
  for (const d of sorted) {
    if (prev === null) run = 1;
    else {
      let gap = addDays(prev, 1);
      let bridged = true;
      while (gap < d) {
        if (!paused.has(gap)) {
          bridged = false;
          break;
        }
        gap = addDays(gap, 1);
      }
      run = bridged ? run + 1 : 1;
    }
    best = Math.max(best, run);
    prev = d;
  }

  return { current, best: Math.max(best, current), doneToday };
}

export const GOAL_MIN = 1;
export const GOAL_MAX = 3;

/** Daily goal chosen by the parent: 1 to 3 lessons (SPEC §3). */
export function clampGoal(goal: number): number {
  if (!Number.isFinite(goal)) return GOAL_MIN;
  return Math.min(GOAL_MAX, Math.max(GOAL_MIN, Math.round(goal)));
}

export type GoalProgress = { done: number; goal: number; reached: boolean; ratio: number };

export function goalProgress(lessonsToday: number, goal: number): GoalProgress {
  const g = clampGoal(goal);
  const done = Math.max(0, Math.floor(lessonsToday));
  return { done, goal: g, reached: done >= g, ratio: Math.min(1, done / g) };
}

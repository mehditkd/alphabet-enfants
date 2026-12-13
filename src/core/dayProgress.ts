// A20 — Daily goal and day streak after a lesson. Pure functions, no I/O.
//
// After the lesson end screen (A09c), a second short screen shows what the lesson did for the
// day: the lantern streak grows (first lesson of the day), the week strip lights today's day,
// and the goal stars fill one by one. It comes only while the lesson still counts toward the
// day's goal (and on the lesson that reaches it), so once the goal is reached, more lessons go
// straight back to the path: one tap less for a small child.
//
// SPEC §3: never a brutal loss, never a guilt message. Missed past days are drawn as plain,
// quiet circles (no red, no cross); paused days get their own calm mark; a broken streak shows
// « Une nouvelle série commence ! ».

import { addDays, computeStreak, goalProgress, type DayKey, type GoalProgress, type StreakInfo } from './streak';

/** What the screen needs to know about the day, before or after the lesson. */
export type DaySnapshot = { goal: GoalProgress; streak: StreakInfo };

export type DayState = 'done' | 'paused' | 'today' | 'rest' | 'future';

export type WeekDay = {
  day: DayKey;
  /** Index 0 = Monday … 6 = Sunday (the French week). */
  weekday: number;
  state: DayState;
  isToday: boolean;
  /** Today became 'done' with this lesson: the circle pops. */
  fresh: boolean;
};

/** 0 = Monday … 6 = Sunday, for a local day key. */
export function weekdayOf(day: DayKey): number {
  const [y, m, d] = day.split('-').map(Number);
  return (new Date(y, m - 1, d, 12).getDay() + 6) % 7;
}

/**
 * The current week, Monday to Sunday, as the child sees it on the screen.
 * A past day without a lesson is 'rest' (drawn quietly, never as a failure).
 */
export function weekStrip(
  activeDays: Iterable<DayKey>,
  pausedDays: Iterable<DayKey>,
  today: DayKey,
  options: { freshToday?: boolean } = {},
): WeekDay[] {
  const active = new Set(activeDays);
  const paused = new Set(pausedDays);
  const monday = addDays(today, -weekdayOf(today));
  const out: WeekDay[] = [];
  for (let i = 0; i < 7; i++) {
    const day = addDays(monday, i);
    const isToday = day === today;
    let state: DayState;
    if (active.has(day) && day <= today) state = 'done';
    else if (paused.has(day)) state = 'paused';
    else if (isToday) state = 'today';
    else if (day > today) state = 'future';
    else state = 'rest';
    out.push({ day, weekday: i, state, isToday, fresh: isToday && state === 'done' && !!options.freshToday });
  }
  return out;
}

export type DayCelebration = {
  /** Show the screen at all. */
  show: boolean;
  /** First lesson of the day: the streak grows from `from` to `to`. */
  streakUp: boolean;
  from: number;
  to: number;
  /** This lesson reached the daily goal. */
  goalReached: boolean;
  /** The streak starts again after a break (the child had a streak before): said kindly. */
  restart: boolean;
  /** A new personal best (from 2 days on, so the first day is not called a record). */
  record: boolean;
  /** Goal stars before / after this lesson (the new ones pop). */
  goalBefore: number;
  goalAfter: number;
  goal: number;
};

/** Compares the day before and after the lesson to decide what the day screen celebrates. */
export function dayCelebration(before: DaySnapshot, after: DaySnapshot): DayCelebration {
  const goal = after.goal.goal;
  const goalBefore = Math.min(goal, before.goal.done);
  const goalAfter = Math.min(goal, after.goal.done);
  const streakUp = !before.streak.doneToday && after.streak.doneToday;
  const from = streakUp ? before.streak.current : after.streak.current;
  const to = after.streak.current;
  const goalReached = !before.goal.reached && after.goal.reached;
  const counted = goalAfter > goalBefore;
  return {
    show: streakUp || counted || goalReached,
    streakUp,
    from,
    to,
    goalReached,
    restart: streakUp && to === 1 && before.streak.best > 0,
    record: streakUp && to >= 2 && to > before.streak.best,
    goalBefore,
    goalAfter,
    goal,
  };
}

/** Snapshot of the day after a lesson finished today, without reading the database again. */
export function afterLesson(
  activeDays: Iterable<DayKey>,
  pausedDays: Iterable<DayKey>,
  today: DayKey,
  lessonsTodayBefore: number,
  goal: number,
): DaySnapshot {
  const days = new Set(activeDays);
  days.add(today);
  return { goal: goalProgress(lessonsTodayBefore + 1, goal), streak: computeStreak(days, pausedDays, today) };
}

export type DayTitleKey = 'goalReached' | 'record' | 'restart' | 'firstDay' | 'streakUp' | 'goalStep';

/** The big written title of the day screen (never spoken, A08). */
export function dayTitleKey(c: DayCelebration): DayTitleKey {
  if (c.goalReached) return 'goalReached';
  if (c.record) return 'record';
  if (c.restart) return 'restart';
  if (c.streakUp && c.to === 1) return 'firstDay';
  if (c.streakUp) return 'streakUp';
  return 'goalStep';
}

// Timeline of the screen (ms from its appearance), shared with the component and the tests.
export const DAY_TIMING = {
  /** The streak number changes from `from` to `to`. */
  streakAt: 450,
  /** Today's circle pops in the week strip. */
  todayAt: 800,
  /** Each new goal star pops, one after the other. */
  starAt: 1150,
  starGap: 260,
};

/** When the k-th newly earned goal star pops (k = 0 for the first new one). */
export function goalStarAt(k: number, reduce = false): number {
  return reduce ? 0 : DAY_TIMING.starAt + k * DAY_TIMING.starGap;
}

/** When « Continuer » appears: once everything has moved, so the reward is not skipped. */
export function dayButtonAt(c: DayCelebration, reduce = false): number {
  if (reduce) return 0;
  const newStars = Math.max(0, c.goalAfter - c.goalBefore);
  const last = newStars > 0 ? goalStarAt(newStars - 1) : c.streakUp ? DAY_TIMING.todayAt : 0;
  return last + 400;
}

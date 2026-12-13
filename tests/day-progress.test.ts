import { describe, expect, it } from 'vitest';
import { createProfile, dayHistory, recordLesson, setPause } from '../src/core/db/repo';
import { migrate } from '../src/core/db/schema';
import {
  afterLesson,
  DAY_TIMING,
  dayButtonAt,
  dayCelebration,
  dayTitleKey,
  goalStarAt,
  weekdayOf,
  weekStrip,
  type DaySnapshot,
} from '../src/core/dayProgress';
import { computeStreak, goalProgress } from '../src/core/streak';
import { fr } from '../src/i18n/fr';
import { openTestDb } from './helpers/node-sqlite';

// 2026-12-16 is a Wednesday.
const TODAY = '2026-12-16';

function snap(active: string[], paused: string[], today: string, lessonsToday: number, goal: number): DaySnapshot {
  return { goal: goalProgress(lessonsToday, goal), streak: computeStreak(active, paused, today) };
}

/** Before / after a lesson finished today. */
function around(active: string[], paused: string[], lessonsToday: number, goal: number) {
  const before = snap(active, paused, TODAY, lessonsToday, goal);
  const after = afterLesson(active, paused, TODAY, lessonsToday, goal);
  return dayCelebration(before, after);
}

describe('weekStrip', () => {
  it('knows the French week (Monday first)', () => {
    expect(weekdayOf('2026-12-14')).toBe(0); // Monday
    expect(weekdayOf(TODAY)).toBe(2);
    expect(weekdayOf('2026-12-20')).toBe(6); // Sunday
  });

  it('shows Monday to Sunday of the current week', () => {
    const w = weekStrip([], [], TODAY);
    expect(w.map((d) => d.day)).toEqual([
      '2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20',
    ]);
    expect(w.map((d) => d.weekday)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(w.filter((d) => d.isToday).map((d) => d.day)).toEqual([TODAY]);
  });

  it('marks done, paused, today, quiet rest and future days', () => {
    const w = weekStrip(['2026-12-14'], ['2026-12-15', '2026-12-18'], TODAY);
    expect(w.map((d) => d.state)).toEqual(['done', 'paused', 'today', 'future', 'paused', 'future', 'future']);
    const rest = weekStrip(['2026-12-14'], [], TODAY);
    expect(rest[1].state).toBe('rest');
  });

  it('never shows a future day as done, and flags today only when freshly done', () => {
    const w = weekStrip([TODAY, '2026-12-19'], [], TODAY, { freshToday: true });
    expect(w[2]).toMatchObject({ state: 'done', fresh: true });
    expect(w[5].state).toBe('future');
    expect(weekStrip([TODAY], [], TODAY)[2].fresh).toBe(false);
  });

  it('works across a month and a year boundary', () => {
    const w = weekStrip([], [], '2027-01-01'); // a Friday
    expect(w[0].day).toBe('2026-12-28');
    expect(w[6].day).toBe('2027-01-03');
  });

  it('has a French initial and name for every weekday', () => {
    expect(fr.day.weekdays).toHaveLength(7);
    expect(fr.day.weekdayNames).toHaveLength(7);
  });
});

describe('dayCelebration', () => {
  it('first lesson of the very first day: the streak starts, goal of 1 reached', () => {
    const c = around([], [], 0, 1);
    expect(c).toMatchObject({ show: true, streakUp: true, from: 0, to: 1, goalReached: true, restart: false, record: false });
    expect(c).toMatchObject({ goalBefore: 0, goalAfter: 1, goal: 1 });
    expect(dayTitleKey(c)).toBe('goalReached');
  });

  it('grows the streak from yesterday', () => {
    const c = around(['2026-12-14', '2026-12-15'], [], 0, 2);
    expect(c).toMatchObject({ streakUp: true, from: 2, to: 3, goalReached: false, goalAfter: 1 });
    expect(c.record).toBe(true);
    expect(dayTitleKey(c)).toBe('record');
  });

  it('is not a record when an older streak was longer', () => {
    const c = around(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-15'], [], 0, 2);
    expect(c).toMatchObject({ from: 1, to: 2, record: false });
    expect(dayTitleKey(c)).toBe('streakUp');
  });

  it('bridges paused days (never a loss)', () => {
    const c = around(['2026-12-13'], ['2026-12-14', '2026-12-15'], 0, 2);
    expect(c).toMatchObject({ streakUp: true, from: 1, to: 2, restart: false });
  });

  it('after a break, says kindly that a new streak starts', () => {
    const c = around(['2026-12-10', '2026-12-11'], [], 0, 2);
    expect(c).toMatchObject({ streakUp: true, from: 0, to: 1, restart: true });
    expect(dayTitleKey(c)).toBe('restart');
    expect(fr.day.title.restart).not.toMatch(/perdu|cass|dommage/i);
  });

  it('second lesson of the day: only the goal moves', () => {
    const c = around([TODAY], [], 1, 3);
    expect(c).toMatchObject({ show: true, streakUp: false, from: 1, to: 1, goalBefore: 1, goalAfter: 2, goalReached: false });
    expect(dayTitleKey(c)).toBe('goalStep');
  });

  it('the lesson that reaches the goal is celebrated, the ones after are not shown', () => {
    expect(around([TODAY], [], 2, 3)).toMatchObject({ show: true, goalReached: true, goalAfter: 3 });
    const extra = around([TODAY], [], 3, 3);
    expect(extra.show).toBe(false);
    expect(around([TODAY], [], 5, 1).show).toBe(false);
  });

  it('a lesson played on a paused day still counts', () => {
    const c = around(['2026-12-15'], [TODAY], 0, 1);
    expect(c).toMatchObject({ show: true, streakUp: true, from: 1, to: 2 });
  });

  it('title for a first day without reaching a bigger goal', () => {
    const c = around([], [], 0, 2);
    expect(dayTitleKey(c)).toBe('firstDay');
    for (const key of ['goalReached', 'record', 'restart', 'firstDay', 'streakUp', 'goalStep'] as const) {
      expect(fr.day.title[key].length).toBeGreaterThan(0);
    }
  });
});

describe('day screen timeline', () => {
  it('pops the streak, then today, then the new stars, then shows the button', () => {
    expect(DAY_TIMING.streakAt).toBeLessThan(DAY_TIMING.todayAt);
    expect(DAY_TIMING.todayAt).toBeLessThan(goalStarAt(0));
    expect(goalStarAt(1)).toBeGreaterThan(goalStarAt(0));
    const c = around([], [], 0, 3);
    expect(dayButtonAt(c)).toBeGreaterThan(goalStarAt(0));
    expect(dayButtonAt(c)).toBeLessThan(2000);
  });

  it('is instant with reduced motion', () => {
    const c = around([], [], 0, 1);
    expect(dayButtonAt(c, true)).toBe(0);
    expect(goalStarAt(2, true)).toBe(0);
  });

  it('a goal-only screen waits for its star', () => {
    const c = around([TODAY], [], 1, 2);
    expect(dayButtonAt(c)).toBe(goalStarAt(0) + 400);
  });
});

describe('dayHistory (db)', () => {
  it('counts lessons per day and lists paused days', async () => {
    const db = openTestDb();
    await migrate(db);
    const p = await createProfile(db, { name: 'Amine', level: 'petits' }, 1);
    const at = (d: number, h: number) => new Date(2026, 11, d, h).getTime();
    const r = { lessonId: 's1-u1-l1', stars: 3, correct: 4, total: 4, durationMs: 60000 };
    await recordLesson(db, p.id, r, at(15, 10));
    await recordLesson(db, p.id, r, at(16, 9));
    await recordLesson(db, p.id, r, at(16, 18));
    await setPause(db, p.id, '2026-12-17', true);
    const h = await dayHistory(db, p.id);
    expect(h.lessonsByDay).toEqual({ '2026-12-15': 1, '2026-12-16': 2 });
    expect(h.paused).toEqual(['2026-12-17']);
  });
});

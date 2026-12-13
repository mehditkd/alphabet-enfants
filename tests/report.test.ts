import { describe, expect, it } from 'vitest';
import { createProfile, lessonCount, lessonsBetween, recordLesson, type LessonRecord } from '../src/core/db/repo';
import { migrate } from '../src/core/db/schema';
import { LETTERS } from '../src/core/letters';
import { emptyLearner, record, type Learner } from '../src/core/mastery';
import {
  adviceText,
  buildReport,
  confusionPairs,
  dayStart,
  daysAgo,
  dotsDiffer,
  letterLabel,
  letterProgress,
  lettersSummary,
  minutesOf,
  pickAdvice,
  weekLabel,
  weekOf,
  weekStats,
  type Advice,
} from '../src/core/report';
import { fr } from '../src/i18n/fr';
import { openTestDb } from './helpers/node-sqlite';

const t = fr.parents.report;
const TODAY = '2026-12-13'; // a Sunday
const NOW = dayStart(TODAY) + 18 * 3_600_000;
const at = (day: string, h = 17) => dayStart(day) + h * 3_600_000;

/** Answers `n` times right (or wrong) for a skill. */
function practise(l: Learner, skillId: string, n: number, correct = true, when = NOW): Learner {
  for (let i = 0; i < n; i++) l = record(l, skillId, correct, when);
  return l;
}

function lesson(day: string, extra: Partial<LessonRecord> = {}): LessonRecord {
  return { childId: 'c', lessonId: 's1-u1-l1', finishedAt: at(day), day, stars: 3, correct: 8, total: 10, durationMs: 180_000, ...extra };
}

const stats = (lessons: LessonRecord[], learner: Learner = emptyLearner()) => weekStats(weekOf(TODAY), lessons, learner);

describe('weeks', () => {
  it('runs Monday to Sunday, also from a Monday or across months', () => {
    expect(weekOf(TODAY)).toMatchObject({ from: '2026-12-07', to: '2026-12-13' });
    expect(weekOf('2026-12-07').from).toBe('2026-12-07');
    expect(weekOf(TODAY, -1)).toMatchObject({ from: '2026-11-30', to: '2026-12-06' });
    expect(weekOf(TODAY).days).toHaveLength(7);
  });

  it('is written in French, month once when it does not change', () => {
    expect(weekLabel(weekOf(TODAY))).toBe('Du lundi 7 au dimanche 13 décembre');
    expect(weekLabel(weekOf(TODAY, -1))).toBe('Du lundi 30 novembre au dimanche 6 décembre');
  });

  it('counts days ago and minutes', () => {
    expect(daysAgo(NOW, TODAY)).toBe(0);
    expect(daysAgo(at('2026-12-11'), TODAY)).toBe(2);
    expect(minutesOf(0)).toBe(0);
    expect(minutesOf(10_000)).toBe(1);
    expect(minutesOf(185_000)).toBe(3);
    expect(t.duration(75)).toBe('1 h 15');
  });
});

describe('letters', () => {
  it('a letter never practised is « not yet »', () => {
    const p = letterProgress(emptyLearner(), LETTERS[1]);
    expect(p).toMatchObject({ status: 'notYet', level: 0, skills: [] });
  });

  it('is mastered only when recognising and its sound are, and every practised skill', () => {
    let l = practise(emptyLearner(), 'ba:recognize', 8);
    expect(letterProgress(l, LETTERS[1]).status).toBe('learning'); // sound never practised
    l = practise(l, 'ba:sound', 8);
    expect(letterProgress(l, LETTERS[1]).status).toBe('mastered');
    l = practise(l, 'ba:trace', 1, false);
    expect(letterProgress(l, LETTERS[1]).status).toBe('learning');
    expect(letterProgress(l, LETTERS[1]).skills.map((s) => s.kind)).toEqual(['recognize', 'sound', 'trace']);
  });

  it('counts the 28 letters by status', () => {
    let l = practise(emptyLearner(), 'alif:recognize', 8);
    l = practise(l, 'alif:sound', 8);
    l = practise(l, 'ba:recognize', 1);
    const s = lettersSummary(l);
    expect(s.letters).toHaveLength(28);
    expect([s.mastered, s.learning, s.notYet]).toEqual([1, 1, 26]);
  });
});

describe('week stats', () => {
  it('adds up lessons, days, time and answers of the week only', () => {
    const s = stats([
      lesson('2026-12-08'),
      lesson('2026-12-08', { correct: 5, total: 10, durationMs: 120_000 }),
      lesson('2026-12-12'),
      lesson('2026-12-06'), // last week
    ]);
    expect(s.lessons).toBe(3);
    expect(s.activeDays).toBe(2);
    expect(s.ms).toBe(480_000);
    expect(s.accuracy).toBeCloseTo(21 / 30);
    expect(s.days[1]).toMatchObject({ day: '2026-12-08', lessons: 2, ms: 300_000 });
  });

  it('has no accuracy without answers, and marks paused days', () => {
    const s = weekStats(weekOf(TODAY), [], emptyLearner(), ['2026-12-09']);
    expect(s.accuracy).toBeNull();
    expect(s.days[2].paused).toBe(true);
  });

  it('lists the letters worked this week, in teaching order', () => {
    let l = practise(emptyLearner(), 'ta:recognize', 1, true, at('2026-12-09'));
    l = practise(l, 'ba:sound', 1, true, at('2026-12-10'));
    l = practise(l, 'jim:sound', 1, true, at('2026-12-01')); // last week
    expect(stats([], l).lettersWorked).toEqual(['ba', 'ta']);
  });
});

describe('confusions', () => {
  it('merges both directions, unsettled first, most frequent first', () => {
    let l = emptyLearner();
    l = record(l, 'ba:recognize', false, NOW, 'ta', 'ba');
    l = record(l, 'ta:recognize', false, NOW, 'ba', 'ta');
    l = record(l, 'ta:recognize', false, NOW, 'ba', 'ta');
    l = record(l, 'jim:recognize', false, NOW, 'kha', 'jim');
    expect(confusionPairs(l)).toEqual([
      { a: 'ba', b: 'ta', count: 3, settled: false },
      { a: 'jim', b: 'kha', count: 1, settled: false },
    ]);
  });

  it('a mix-up is settled once both letters are recognised reliably', () => {
    let l = record(emptyLearner(), 'ba:recognize', false, NOW, 'ta', 'ba');
    l = record(l, 'ba:recognize', false, NOW, 'ta', 'ba');
    l = record(l, 'dal:recognize', false, NOW, 'ra', 'dal');
    l = practise(practise(l, 'ba:recognize', 10), 'ta:recognize', 10);
    const pairs = confusionPairs(l);
    expect(pairs.map((p) => [p.a, p.settled])).toEqual([
      ['dal', false],
      ['ba', true],
    ]);
  });

  it('ignores unknown letters and keeps 3 pairs at most', () => {
    const l: Learner = { skills: {}, confusions: { 'ba>xx': 4, 'ba>ta': 1, 'ba>tha': 1, 'ba>nun': 1, 'ba>ya': 1 } };
    const pairs = confusionPairs(l);
    expect(pairs).toHaveLength(3);
    expect(pairs.every((p) => p.b !== 'xx')).toBe(true);
  });
});

describe('advice of the week', () => {
  const base = (learner: Learner, lessons: LessonRecord[], extra: Partial<Parameters<typeof pickAdvice>[0]> = {}) =>
    pickAdvice({ stats: stats(lessons, learner), learner, lessonsEver: lessons.length, dailyGoal: 1, now: NOW, ...extra });
  const everyDay = ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11'].map((d) => lesson(d, { correct: 9, total: 10 }));

  it('first lesson, then coming back after a week without lessons', () => {
    expect(base(emptyLearner(), [])).toEqual({ id: 'start' });
    expect(base(emptyLearner(), [], { lessonsEver: 5 })).toEqual({ id: 'comeBack' });
  });

  it('a repeated mix-up comes first', () => {
    let l = record(emptyLearner(), 'ba:recognize', false, NOW, 'ta', 'ba');
    expect(base(l, everyDay).id).not.toBe('confusion'); // once is not enough
    l = record(l, 'ta:recognize', false, NOW, 'ba', 'ta');
    expect(base(l, everyDay)).toEqual({ id: 'confusion', a: 'ba', b: 'ta' });
  });

  it('many hesitations: slow down', () => {
    expect(base(emptyLearner(), [lesson('2026-12-08', { correct: 4, total: 12 })])).toEqual({ id: 'slowDown' });
  });

  it('a weak tracing skill: trace away from the screen', () => {
    const l = practise(emptyLearner(), 'jim:trace', 3, false);
    expect(base(l, everyDay)).toEqual({ id: 'trace', letter: 'jim' });
  });

  it('few days: regularity', () => {
    expect(base(emptyLearner(), [lesson('2026-12-08')])).toEqual({ id: 'regular', activeDays: 1 });
  });

  it('reviews waiting: the review button', () => {
    let l = emptyLearner();
    for (const id of ['alif', 'ba', 'ta', 'tha']) l = practise(l, `${id}:recognize`, 1, true, NOW - 2 * 86_400_000);
    expect(base(l, everyDay)).toEqual({ id: 'review', due: 4 });
  });

  it('regular and right: suggest one more lesson a day, never above 3', () => {
    expect(base(emptyLearner(), everyDay)).toEqual({ id: 'goalUp', goal: 2 });
    expect(base(emptyLearner(), everyDay, { dailyGoal: 3 })).toEqual({ id: 'praise' });
  });

  it('every advice has a French text, with the letters and their dots', () => {
    const all: Advice[] = [
      { id: 'start' },
      { id: 'comeBack' },
      { id: 'confusion', a: 'ba', b: 'ta' },
      { id: 'confusion', a: 'sin', b: 'sad' },
      { id: 'regular', activeDays: 2 },
      { id: 'trace', letter: 'jim' },
      { id: 'slowDown' },
      { id: 'review', due: 5 },
      { id: 'goalUp', goal: 2 },
      { id: 'praise' },
    ];
    for (const a of all) expect(adviceText(a).length).toBeGreaterThan(40);
    expect(adviceText({ id: 'confusion', a: 'ba', b: 'ta' })).toContain('Ba (ب) a 1 point en dessous, Ta (ت) a 2 points au-dessus');
    expect(dotsDiffer('sin', 'sad')).toBe(false);
    expect(adviceText({ id: 'confusion', a: 'sin', b: 'sad' })).toContain('forme');
    expect(letterLabel('jim')).toBe('Jim (ج)');
  });

  it('never blames the child (SPEC §3)', () => {
    const texts = Object.values(t.advice).map((v) => (typeof v === 'string' ? v : ''));
    for (const s of texts) expect(s).not.toMatch(/nul|mauvais|échec|paresse|honte/i);
  });
});

describe('report from the database', () => {
  it('builds this week and last week from real rows', async () => {
    const db = openTestDb();
    await migrate(db);
    const p = await createProfile(db, { name: 'Sara', level: 'petits' }, NOW, 'c');
    expect(await lessonCount(db, p.id)).toBe(0);
    await recordLesson(db, p.id, { lessonId: 's1-u1-l1', stars: 3, correct: 9, total: 10, durationMs: 200_000 }, at('2026-12-12'));
    await recordLesson(db, p.id, { lessonId: 's1-u1-l2', stars: 2, correct: 6, total: 10, durationMs: 300_000 }, at('2026-12-02'));
    expect(await lessonCount(db, p.id)).toBe(2);
    const lessons = await lessonsBetween(db, p.id, weekOf(TODAY, -2).from, TODAY);
    const input = { learner: emptyLearner(), lessons, lessonsEver: 2, paused: [], dailyGoal: 1, today: TODAY, now: NOW };
    const r = buildReport(input);
    expect([r.week.lessons, r.previous.lessons]).toEqual([1, 1]);
    expect(r.advice).toEqual({ id: 'regular', activeDays: 1 });
    const last = buildReport({ ...input, offset: -1 });
    expect(last.week.week.from).toBe('2026-11-30');
    expect(last.week.accuracy).toBeCloseTo(0.6);
    expect(last.previous.lessons).toBe(0);
  });
});

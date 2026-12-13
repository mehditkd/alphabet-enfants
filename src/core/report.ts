// Parent progress and weekly report (A31, SPEC §4 « Rapport parent »). Pure functions, no I/O:
// everything is computed on the phone from the learner state and the finished lessons.
//
// - Letters: status of each of the 28 letters now (mastered / learning / not yet), per skill.
// - Week (Monday → Sunday, like the day progress screen): lessons, active days, time, accuracy.
// - Confusions: look-alike letters the child mixes up, both directions merged.
// - One concrete piece of advice, chosen by fixed rules among texts written in advance
//   (src/i18n/fr.ts, `parents.report.advice`) — no generative AI. Pedagogy: « à valider ».

import type { LessonRecord } from './db/repo';
import { LETTERS, getLetter, type Letter } from './letters';
import { MASTERED, skill, type Learner } from './mastery';
import { fr } from '../i18n/fr';
import { addDays, dayKey, type DayKey } from './streak';

type Texts = typeof fr.parents.report;

// ---------- Weeks ----------

export type Week = { from: DayKey; to: DayKey; days: DayKey[] };

/** Local midnight of a day key, epoch ms. */
export function dayStart(day: DayKey): number {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d).getTime();
}

/** The Monday → Sunday week holding `today`, or `offset` weeks before (offset = -1: last week). */
export function weekOf(today: DayKey, offset = 0): Week {
  const [y, m, d] = today.split('-').map(Number);
  const weekday = (new Date(y, m - 1, d, 12).getDay() + 6) % 7; // Monday = 0
  const from = addDays(today, -weekday + 7 * offset);
  const days = Array.from({ length: 7 }, (_, i) => addDays(from, i));
  return { from, to: days[6], days };
}

// ---------- Letters ----------

export type LetterStatus = 'mastered' | 'learning' | 'notYet';

/** Skills shown to parents, in teaching order (SPEC §2). `forms` only once practised (section 2). */
export const REPORT_KINDS = ['recognize', 'sound', 'trace', 'forms'] as const;
export type ReportKind = (typeof REPORT_KINDS)[number];
/** A letter is mastered when these are, plus every other skill already practised. */
const CORE_KINDS: readonly ReportKind[] = ['recognize', 'sound'];

export type SkillProgress = { kind: ReportKind; p: number; attempts: number; mastered: boolean; lastSeen: number };

export type LetterProgress = {
  id: string;
  status: LetterStatus;
  /** Practised skills only, in REPORT_KINDS order. */
  skills: SkillProgress[];
  /** 0..1, mean of the practised skills (0 when not started). */
  level: number;
  lastSeen: number;
};

export function letterProgress(learner: Learner, letter: Letter): LetterProgress {
  const skills: SkillProgress[] = [];
  for (const kind of REPORT_KINDS) {
    const s = learner.skills[`${letter.id}:${kind}`];
    if (!s || s.attempts <= 0) continue;
    skills.push({ kind, p: s.p, attempts: s.attempts, mastered: s.p >= MASTERED, lastSeen: s.lastSeen });
  }
  const level = skills.length ? skills.reduce((a, s) => a + s.p, 0) / skills.length : 0;
  const lastSeen = skills.reduce((a, s) => Math.max(a, s.lastSeen), 0);
  let status: LetterStatus = 'notYet';
  if (skills.length) {
    const core = CORE_KINDS.every((k) => skills.some((s) => s.kind === k));
    status = core && skills.every((s) => s.mastered) ? 'mastered' : 'learning';
  }
  return { id: letter.id, status, skills, level, lastSeen };
}

export type LettersSummary = { letters: LetterProgress[]; mastered: number; learning: number; notYet: number };

export function lettersSummary(learner: Learner): LettersSummary {
  const letters = LETTERS.map((l) => letterProgress(learner, l));
  const count = (s: LetterStatus) => letters.filter((l) => l.status === s).length;
  return { letters, mastered: count('mastered'), learning: count('learning'), notYet: count('notYet') };
}

// ---------- Week activity ----------

export type DayActivity = { day: DayKey; lessons: number; ms: number; paused: boolean };

export type WeekStats = {
  week: Week;
  days: DayActivity[];
  lessons: number;
  activeDays: number;
  ms: number;
  correct: number;
  total: number;
  /** 0..1, null without any answer. */
  accuracy: number | null;
  /** Letters practised during the week (any skill seen), teaching order. */
  lettersWorked: string[];
};

export function weekStats(week: Week, lessons: readonly LessonRecord[], learner: Learner, paused: Iterable<DayKey> = []): WeekStats {
  const pausedSet = new Set(paused);
  const inWeek = lessons.filter((l) => l.day >= week.from && l.day <= week.to);
  const days = week.days.map((day) => {
    const of = inWeek.filter((l) => l.day === day);
    return { day, lessons: of.length, ms: of.reduce((a, l) => a + l.durationMs, 0), paused: pausedSet.has(day) };
  });
  const correct = inWeek.reduce((a, l) => a + l.correct, 0);
  const total = inWeek.reduce((a, l) => a + l.total, 0);
  const start = dayStart(week.from);
  const end = dayStart(addDays(week.to, 1));
  const worked = new Set<string>();
  for (const [id, s] of Object.entries(learner.skills)) {
    if (s.attempts > 0 && s.lastSeen >= start && s.lastSeen < end) worked.add(id.split(':')[0]);
  }
  return {
    week,
    days,
    lessons: inWeek.length,
    activeDays: days.filter((d) => d.lessons > 0).length,
    ms: days.reduce((a, d) => a + d.ms, 0),
    correct,
    total,
    accuracy: total > 0 ? correct / total : null,
    lettersWorked: LETTERS.map((l) => l.id).filter((id) => worked.has(id)),
  };
}

/** Whole minutes, at least 1 when any time was spent. */
export function minutesOf(ms: number): number {
  if (ms <= 0) return 0;
  return Math.max(1, Math.round(ms / 60_000));
}

// ---------- Confusions ----------

export type ConfusionPair = {
  /** The two letters, teaching order. */
  a: string;
  b: string;
  count: number;
  /** Both letters are now recognised reliably: the mix-up is behind. */
  settled: boolean;
};

const order = new Map(LETTERS.map((l, i) => [l.id, i]));

/** Mix-ups merged in both directions (ب taken for ت and ت for ب), still-active ones first. */
export function confusionPairs(learner: Learner, max = 3): ConfusionPair[] {
  const pairs = new Map<string, ConfusionPair>();
  for (const [key, n] of Object.entries(learner.confusions)) {
    const [x, y] = key.split('>');
    if (!order.has(x) || !order.has(y) || x === y || n <= 0) continue;
    const [a, b] = order.get(x)! < order.get(y)! ? [x, y] : [y, x];
    const k = `${a}|${b}`;
    const p = pairs.get(k) ?? { a, b, count: 0, settled: false };
    p.count += n;
    pairs.set(k, p);
  }
  const known = (id: string) => skill(learner, `${id}:recognize`).p >= MASTERED;
  const out = [...pairs.values()].map((p) => ({ ...p, settled: known(p.a) && known(p.b) }));
  out.sort((p, q) => Number(p.settled) - Number(q.settled) || q.count - p.count || order.get(p.a)! - order.get(q.a)!);
  return out.slice(0, max);
}

// ---------- Advice ----------

/** Below this accuracy over enough answers, the advice is to slow down. */
export const LOW_ACCURACY = 0.6;
export const MIN_ANSWERS = 10;
/** A tracing skill this weak (after a few tries) deserves practice away from the screen. */
export const WEAK_TRACE = 0.5;
/** A confusion counts for the advice from this many mix-ups. */
export const CONFUSION_ADVICE_MIN = 2;
/** Reviews waiting from which we point at the review button. */
export const DUE_ADVICE_MIN = 4;

export type Advice =
  | { id: 'start' }
  | { id: 'comeBack' }
  | { id: 'confusion'; a: string; b: string }
  | { id: 'regular'; activeDays: number }
  | { id: 'trace'; letter: string }
  | { id: 'slowDown' }
  | { id: 'review'; due: number }
  | { id: 'goalUp'; goal: number }
  | { id: 'praise' };

export type AdviceInput = {
  stats: WeekStats;
  learner: Learner;
  /** Lessons ever finished by the child. */
  lessonsEver: number;
  dailyGoal: number;
  now: number;
};

/** Reviewed skills already practised and due now (same kinds as the daily review, A15). */
export function dueCount(learner: Learner, now: number): number {
  return Object.entries(learner.skills).filter(
    ([id, s]) => s.attempts > 0 && s.dueAt <= now && ['recognize', 'sound', 'trace'].includes(id.split(':')[1]),
  ).length;
}

/** The weakest practised tracing skill, if weak enough to deserve an exercise away from the screen. */
function weakTrace(learner: Learner): string | null {
  let best: { id: string; p: number } | null = null;
  for (const [id, s] of Object.entries(learner.skills)) {
    const [letter, kind] = id.split(':');
    if (kind !== 'trace' || s.attempts < 2 || s.p >= WEAK_TRACE || !order.has(letter)) continue;
    if (!best || s.p < best.p) best = { id: letter, p: s.p };
  }
  return best?.id ?? null;
}

/**
 * The advice of the week: the first rule that applies, most useful first.
 * Rules and texts are pedagogical content: « à valider » (docs/A-VALIDER.md, A31).
 */
export function pickAdvice({ stats, learner, lessonsEver, dailyGoal, now }: AdviceInput): Advice {
  if (lessonsEver === 0) return { id: 'start' };
  if (stats.lessons === 0) return { id: 'comeBack' };
  const mix = confusionPairs(learner, 1)[0];
  if (mix && !mix.settled && mix.count >= CONFUSION_ADVICE_MIN) return { id: 'confusion', a: mix.a, b: mix.b };
  if (stats.accuracy !== null && stats.total >= MIN_ANSWERS && stats.accuracy < LOW_ACCURACY) return { id: 'slowDown' };
  const trace = weakTrace(learner);
  if (trace) return { id: 'trace', letter: trace };
  if (stats.activeDays < 3) return { id: 'regular', activeDays: stats.activeDays };
  const due = dueCount(learner, now);
  if (due >= DUE_ADVICE_MIN) return { id: 'review', due };
  if (stats.activeDays >= 5 && (stats.accuracy ?? 0) >= 0.85 && dailyGoal < 3) return { id: 'goalUp', goal: dailyGoal + 1 };
  return { id: 'praise' };
}

/** How to tell two letters apart by their dots, for the confusion advice. */
export type DotsHint = { dots: number; position: Letter['dotPosition'] };

export function dotsOf(id: string): DotsHint {
  const l = getLetter(id);
  return { dots: l.dots, position: l.dotPosition };
}

/** True when the dots alone tell the two letters apart. */
export function dotsDiffer(a: string, b: string): boolean {
  const x = dotsOf(a);
  const y = dotsOf(b);
  return x.dots !== y.dots || x.position !== y.position;
}

// ---------- Whole report ----------

export type Report = {
  letters: LettersSummary;
  week: WeekStats;
  previous: WeekStats;
  confusions: ConfusionPair[];
  advice: Advice;
};

export type ReportInput = {
  learner: Learner;
  /** Lessons of the chosen week and the one before (more is fine). */
  lessons: readonly LessonRecord[];
  lessonsEver: number;
  paused: readonly DayKey[];
  dailyGoal: number;
  today: DayKey;
  now: number;
  /** 0 = this week, -1 = last week. */
  offset?: number;
};

export function buildReport({ learner, lessons, lessonsEver, paused, dailyGoal, today, now, offset = 0 }: ReportInput): Report {
  const week = weekStats(weekOf(today, offset), lessons, learner, paused);
  const previous = weekStats(weekOf(today, offset - 1), lessons, learner, paused);
  return {
    letters: lettersSummary(learner),
    week,
    previous,
    confusions: confusionPairs(learner),
    advice: pickAdvice({ stats: week, learner, lessonsEver, dailyGoal, now }),
  };
}

// ---------- Texts ----------

/** « Ba (ب) »: the French name a parent can say, and the letter to show. */
export function letterLabel(id: string): string {
  const l = getLetter(id);
  return `${l.nameFr} (${l.char})`;
}

/** The advice, written out (texts prepared in advance in fr.ts). */
export function adviceText(advice: Advice, t: Texts = fr.parents.report): string {
  const a = t.advice;
  switch (advice.id) {
    case 'start':
      return a.start;
    case 'comeBack':
      return a.comeBack;
    case 'confusion': {
      const [x, y] = [letterLabel(advice.a), letterLabel(advice.b)];
      if (!dotsDiffer(advice.a, advice.b)) return a.confusionShape(x, y);
      const dx = dotsOf(advice.a);
      const dy = dotsOf(advice.b);
      return a.confusionDots(x, y, t.dots(dx.dots, dx.position), t.dots(dy.dots, dy.position));
    }
    case 'regular':
      return a.regular(advice.activeDays);
    case 'trace':
      return a.trace(letterLabel(advice.letter));
    case 'slowDown':
      return a.slowDown;
    case 'review':
      return a.review(advice.due);
    case 'goalUp':
      return a.goalUp(advice.goal);
    case 'praise':
      return a.praise;
  }
}

/** « Du lundi 7 au dimanche 13 décembre ». */
export function weekLabel(week: Week, t: Texts = fr.parents.report): string {
  const [, m1, d1] = week.from.split('-').map(Number);
  const [, m2, d2] = week.to.split('-').map(Number);
  return t.range(d1, t.months[m1 - 1], d2, t.months[m2 - 1]);
}

/** Whole days between the day of `time` and `today` (0 = today). */
export function daysAgo(time: number, today: DayKey): number {
  return Math.round((dayStart(today) - dayStart(dayKey(time))) / 86_400_000);
}

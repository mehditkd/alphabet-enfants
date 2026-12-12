// Adaptive learning: tracks how well the child knows each skill, which letters they confuse,
// and picks what to practise next. Pure functions, no I/O.
//
// A skill is "<letterId>:<kind>", e.g. "ba:recognize", "ba:sound", "ba:trace".

export type SkillState = {
  p: number; // estimated probability the skill is known (0..1)
  attempts: number;
  lastSeen: number; // epoch ms
  dueAt: number; // next review, epoch ms
  streak: number; // consecutive correct answers
};

export type Learner = {
  skills: Record<string, SkillState>;
  // confusions["ba>ta"] = times the child answered ta when ba was expected
  confusions: Record<string, number>;
};

const MIN = 60_000;
const DAY = 86_400_000;
// Bayesian knowledge tracing parameters (simple, child-friendly defaults).
const P_INIT = 0.15;
const P_LEARN = 0.2;
const P_SLIP = 0.1;
const P_GUESS = 0.25;

export const MASTERED = 0.9;

export function emptyLearner(): Learner {
  return { skills: {}, confusions: {} };
}

export function skill(l: Learner, id: string): SkillState {
  return l.skills[id] ?? { p: P_INIT, attempts: 0, lastSeen: 0, dueAt: 0, streak: 0 };
}

/** Review interval grows with the streak: 10 min, 1 day, 3 days, 7 days, 16 days... */
function interval(streak: number): number {
  if (streak <= 0) return 10 * MIN;
  if (streak === 1) return DAY;
  return Math.round(DAY * Math.min(60, 1.5 * 2.2 ** (streak - 1)));
}

export function record(
  l: Learner, skillId: string, correct: boolean, now: number,
  given?: string, expected?: string,
): Learner {
  const s = skill(l, skillId);
  const post = correct
    ? (s.p * (1 - P_SLIP)) / (s.p * (1 - P_SLIP) + (1 - s.p) * P_GUESS)
    : (s.p * P_SLIP) / (s.p * P_SLIP + (1 - s.p) * (1 - P_GUESS));
  const p = post + (1 - post) * P_LEARN;
  const streak = correct ? s.streak + 1 : 0;
  const next: SkillState = { p, attempts: s.attempts + 1, lastSeen: now, dueAt: now + interval(streak), streak };
  const confusions = { ...l.confusions };
  if (!correct && given && expected && given !== expected) {
    const k = `${expected}>${given}`;
    confusions[k] = (confusions[k] ?? 0) + 1;
  }
  return { skills: { ...l.skills, [skillId]: next }, confusions };
}

export function isMastered(l: Learner, skillId: string): boolean {
  return skill(l, skillId).p >= MASTERED;
}

/** Letters most often given instead of `expected`, most confused first. */
export function topConfusions(l: Learner, expected: string, n = 3): string[] {
  return Object.entries(l.confusions)
    .filter(([k]) => k.startsWith(expected + '>'))
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([k]) => k.split('>')[1]);
}

/**
 * Picks the skills for a practice session: overdue reviews first (weakest first),
 * then skills not yet mastered, never more than `size`.
 */
export function pickPractice(l: Learner, candidates: readonly string[], now: number, size = 8): string[] {
  const due = candidates
    .filter((id) => l.skills[id] && skill(l, id).dueAt <= now)
    .sort((a, b) => skill(l, a).p - skill(l, b).p);
  const weak = candidates
    .filter((id) => !due.includes(id) && !isMastered(l, id))
    .sort((a, b) => skill(l, a).p - skill(l, b).p);
  return [...due, ...weak].slice(0, size);
}

import { isGame } from '../src/core/games';
import { gameDone, traceDone } from '../src/core/lesson';
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { getLesson, seededRandom } from '../src/core/curriculum';
import {
  SUPPORTED_KINDS,
  afterAnswerSpeech, answer, answerSound, autoPrompt, contentFor, currentStep, hasChoices,
  instructionFor, next, startLesson, STREAK_CHEER, SPOKEN_INSTRUCTION_TIMES, type LessonRun,
} from '../src/core/lesson';
import { emptyLearner } from '../src/core/mastery';

const T0 = Date.UTC(2026, 11, 12, 8);
const run = (level: 'petits' | 'grands' = 'petits', id = 's1-learn-ba') =>
  startLesson(getLesson(id), level, emptyLearner(), T0, {
    rnd: seededRandom(7),
    // Choice exercises only: tracing (A14) is tested in tracing.test.ts.
    supported: new Set([...SUPPORTED_KINDS].filter((k) => k !== 'trace' && !isGame(k))),
  });

/** Moves to the first exercise with choices. */
function toChoice(r: LessonRun): LessonRun {
  let x = r;
  for (let i = 0; i < 20 && !hasChoices(currentStep(x)!); i++) {
    const s = currentStep(x)!;
    x = next(isGame(s.kind) ? gameDone(x, { missed: [], scored: false }, 0) : s.kind === 'trace' ? traceDone(x, true, 0) : x);
  }
  return x;
}

describe('A08 — less voice', () => {
  it('Petits hear the French instruction only the first times, Grands never', () => {
    const step = currentStep(run())!;
    const full = instructionFor(step);
    expect(full.some((u) => u.lang === 'fr')).toBe(true);
    expect(autoPrompt(step, 'petits', 0)).toEqual(full);
    expect(autoPrompt(step, 'petits', SPOKEN_INSTRUCTION_TIMES)).toEqual(contentFor(step));
    expect(autoPrompt(step, 'grands', 0)).toEqual(contentFor(step));
    expect(contentFor(step).every((u) => u.lang === 'ar')).toBe(true);
  });

  it('answers get a sound, not a spoken praise; a mistake only says the right answer in Arabic', () => {
    let r = toChoice(run());
    const s = currentStep(r)!;
    const right = answer(r, s.target, T0 + 1);
    expect(answerSound(right)).toBe('correct');
    expect(afterAnswerSpeech(right)).toEqual([]);
    const wrongChoice = s.choices.find((c) => c !== s.target)!;
    const wrong = answer(r, wrongChoice, T0 + 1);
    expect(answerSound(wrong)).toBe('wrong');
    const said = afterAnswerSpeech(wrong);
    expect(said).toHaveLength(1);
    expect(said[0].lang).toBe('ar');
  });

  it('a streak of right answers gets the streak sound', () => {
    let r = run('petits', 's1-u1-practice');
    let last: ReturnType<typeof answerSound>;
    let rights = 0;
    for (let i = 0; i < 40 && rights < STREAK_CHEER; i++) {
      r = toChoice(r);
      if (r.phase === 'done') break;
      r = answer(r, currentStep(r)!.target, T0 + i);
      rights++;
      last = answerSound(r);
      if (rights < STREAK_CHEER) r = next(r);
    }
    expect(rights).toBe(STREAK_CHEER);
    expect(last!).toBe('streak');
  });

  it('answer sounds exist, match their pinned hashes and are documented', () => {
    const pins: Record<string, string> = {
      'correct.wav': '8e89e7bfb4f746afe4f8c2aa0eb2da2c8811e7625afcdb3befee6f2ec7435946',
      'wrong.wav': '3d44b69b15126932eb3b75ca976cf24009974926975711b187ecd9a05cb648c2',
      'complete.wav': '1f3327b697b615c0bd8a7647635a7dc106250775f089d5887c3684e7467de450',
      'streak.wav': '1fb38cd4d68609d12dee63e7ac7bbc2e63e230f604cad679aeb0cfe81466bdc6',
    };
    const sources = readFileSync('docs/DATA-SOURCES.md', 'utf8');
    for (const [f, h] of Object.entries(pins)) {
      const p = `assets/sounds/${f}`;
      expect(existsSync(p)).toBe(true);
      expect(createHash('sha256').update(readFileSync(p)).digest('hex')).toBe(h);
      expect(sources).toContain(h);
    }
  });
});

import { planLesson } from '../src/core/curriculum';

describe('A08 — listening answers vary (Mehdi: « il redit alif »)', () => {
  it('from the Ba lesson on, « which letter? » answers vary between taught letters', () => {
    for (const level of ['petits', 'grands'] as const) {
      // Petits hear Ba asked, and Alif comes back in the games (yes-no, hunt); Grands also get asked Alif.
      if (level === 'petits') continue;
      const plan = planLesson(getLesson('s1-learn-ba'), level, seededRandom(3));
      const listening = plan.filter((e) => e.kind === 'sound-pair' || e.kind === 'listen-tap');
      expect(listening.length).toBeGreaterThan(1);
      expect(new Set(listening.map((e) => e.target)).size).toBeGreaterThan(1);
      for (const e of listening) expect(e.choices).toContain(e.target);
      expect(listening[0].target).toBe('ba');
    }
  });
});

describe('A60 — never asked a letter before it is taught (Mehdi 17/12: « on me demande Waw dès la leçon d’Alif »)', () => {
  it('the Alif lesson only ever asks for Alif (other letters may be on the cards)', () => {
    for (const level of ['petits', 'grands'] as const)
      for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
        const plan = planLesson(getLesson('s1-learn-alif'), level, seededRandom(seed));
        for (const e of plan) expect(e.target, `${e.kind}`).toBe('alif');
        expect(plan.some((e) => e.choices.length > 1)).toBe(true);
      }
  });
  it('in every lesson of part 1, the letter asked was already taught', async () => {
    const { allLessons } = await import('../src/core/curriculum');
    for (const lesson of allLessons().filter((l) => l.id.startsWith('s1-')))
      for (const level of ['petits', 'grands'] as const)
        for (const seed of [1, 2, 3, 4, 5])
          for (const e of planLesson(lesson, level, seededRandom(seed)))
            expect(lesson.known, `${lesson.id} ${e.kind}`).toContain(e.target);
  });
});

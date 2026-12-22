import { describe, expect, it } from 'vitest';
import { allLessons, exercisesFor, getLesson, planLesson, seededRandom } from '../src/core/curriculum';
import {
  FLASH_ROUNDS, GAME_KINDS, HUNT, MEMORY_PAIRS, SPEAKING_KINDS, YES_NO, dotsOptions, flashCards, flashTargets,
  hasDotsGame, huntDone, isPair, parseCard, sameDiffAnswer,
} from '../src/core/games';
import { getLetter } from '../src/core/letters';
import { emptyLearner, skill } from '../src/core/mastery';
import { currentStep, gameDone, instructionFor, next, result, startLesson, type LessonRun } from '../src/core/lesson';

const T0 = 1_000_000;
const s1 = () => allLessons().filter((l) => l.id.startsWith('s1-'));

function toKind(run: LessonRun, kind: string): LessonRun {
  let r = run;
  for (let i = 0; i < 30 && currentStep(r)?.kind !== kind; i++) {
    const s = currentStep(r)!;
    r = { ...r, phase: 'feedback', lastCorrect: true, selected: s.choices.length ? s.target : undefined };
    r = next(r);
  }
  return r;
}

describe('A61 — games in the lessons (Mehdi: « plus interactif »)', () => {
  it('every learn lesson of part 1 has speaking and at least two games, for Petits too', () => {
    for (const l of s1().filter((x) => x.kind === 'learn')) {
      const kinds = exercisesFor(l, 'petits').map((e) => e.kind);
      expect(kinds, l.id).toContain('repeat');
      expect(kinds, l.id).toContain('say-sound');
      expect(kinds.filter((k) => GAME_KINDS.has(k) && !SPEAKING_KINDS.has(k)).length, l.id).toBeGreaterThanOrEqual(2);
    }
  });

  it('the rhythm of a learn lesson: discover, then say, then find', () => {
    const kinds = exercisesFor(getLesson('s1-learn-ba'), 'petits').map((e) => e.kind);
    expect(kinds.slice(0, 2)).toEqual(['discover', 'repeat']);
    expect(kinds).toContain('trace');
  });

  it('practice lessons end on a flash challenge; reviews have one too', () => {
    for (const l of s1().filter((x) => x.kind === 'practice')) expect(exercisesFor(l, 'petits').at(-1)!.kind, l.id).toBe('flash');
    for (const l of s1().filter((x) => x.id.endsWith('-review'))) expect(exercisesFor(l, 'petits').map((e) => e.kind), l.id).toContain('flash');
  });

  it('the letter asked by a game is always taught; the content is well formed', () => {
    for (const lesson of s1())
      for (const level of ['petits', 'grands'] as const)
        for (const seed of [1, 2, 3]) {
          for (const e of planLesson(lesson, level, seededRandom(seed))) {
            if (!GAME_KINDS.has(e.kind)) continue;
            const id = `${e.id} ${e.kind}`;
            expect(lesson.known, id).toContain(e.target);
            expect(e.choices, id).toEqual([]);
            switch (e.kind) {
              case 'hunt':
                expect(e.letters!.length, id).toBe(HUNT[level].cells);
                expect(e.letters!.filter((x) => x === e.target).length, id).toBe(HUNT[level].targets);
                break;
              case 'yes-no':
                expect(e.letters!.length, id).toBe(YES_NO[level].rounds);
                expect(e.letters![0], id).toBe(e.target);
                break;
              case 'odd-one-out':
                expect(e.letters!.filter((x) => x === e.target).length, id).toBe(3);
                expect(e.letters![e.index!], id).not.toBe(e.target);
                break;
              case 'memory':
                // Every pair is a taught letter (the child is asked for each of them).
                for (const x of e.letters!) expect(lesson.known, id).toContain(x);
                expect(e.letters!.length, id).toBeLessThanOrEqual(MEMORY_PAIRS[level]);
                expect(e.deck!.length, id).toBe(2 * e.letters!.length);
                break;
              case 'same-diff':
                for (const x of e.letters!) expect(lesson.known, id).toContain(x);
                break;
              case 'flash':
                for (const x of e.letters!) expect(lesson.known, id).toContain(x);
                break;
              case 'dots':
                expect(e.letters, id).toContain(e.target);
                break;
              case 'match':
                // A63 « Relie »: every letter heard is taught; both columns hold the same letters.
                for (const x of e.letters!) expect(lesson.known, id).toContain(x);
                expect([...e.deck!].sort(), id).toEqual([...e.letters!].sort());
                if (e.letters!.length > 1) expect(e.deck, id).not.toEqual(e.letters);
                break;
            }
          }
        }
  });

  it('a look-alike not taught yet never appears as a wrong answer in a game', () => {
    const fam = (id: string) => getLetter(id).family;
    for (const lesson of s1())
      for (const e of planLesson(lesson, 'grands', seededRandom(4))) {
        if (!['hunt', 'yes-no', 'odd-one-out'].includes(e.kind)) continue;
        for (const x of e.letters!) if (x !== e.target && fam(x) === fam(e.target)) expect(lesson.known, `${e.id} ${x}`).toContain(x);
      }
  });
});

describe('A61 — game rules', () => {
  it('hunt is done when every copy is found', () => {
    const cells = ['ba', 'alif', 'ba', 'waw'];
    expect(huntDone(cells, 'ba', new Set([0]))).toBe(false);
    expect(huntDone(cells, 'ba', new Set([0, 2]))).toBe(true);
  });

  it('memory pairs two identical letters (no sound)', () => {
    // A64: letters only — two cards with the same letter make a pair.
    expect(isPair('letter:ba', 'letter:ba')).toBe(true);
    expect(isPair('letter:ba', 'letter:ta')).toBe(false);
    expect(parseCard('sound:ta')).toEqual({ id: 'ta', face: 'sound' });
  });

  it('A64 Relie: finding the cell under the finger', async () => {
    const { matchHit } = await import('../src/core/games');
    const l = { rows: 3, rowH: 100, gap: 14, width: 400, speakerW: 108 };
    expect(matchHit(50, 50, l)).toEqual({ side: 'speaker', index: 0 });
    expect(matchHit(350, 50 + 114 * 2, l)).toEqual({ side: 'letter', index: 2 });
    expect(matchHit(200, 50, l)).toBeNull(); // between the columns
    expect(matchHit(350, 500, l)).toBeNull(); // below the board
    expect(matchHit(395, 160, l)).toEqual({ side: 'letter', index: 1 }); // a bit outside the card: still counts
  });

  it('same/different', () => {
    expect(sameDiffAnswer(['ba', 'ba'])).toBe('same');
    expect(sameDiffAnswer(['ba', 'ta'])).toBe('diff');
  });

  it('dots: options are letters of the family with other dots', () => {
    expect(dotsOptions('ba', 3)).toEqual(['ba', 'ta', 'tha']);
    expect(hasDotsGame('alif')).toBe(false);
    expect(hasDotsGame('jim')).toBe(true);
    expect(hasDotsGame('ha')).toBe(false); // no dots to put
  });

  it('flash: only taught letters are asked, never twice in a row', () => {
    const t = flashTargets(['alif', 'ba', 'ta'], seededRandom(2));
    expect(t).toHaveLength(FLASH_ROUNDS);
    for (let i = 1; i < t.length; i++) expect(t[i]).not.toBe(t[i - 1]);
    const cards = flashCards('ba', ['alif', 'ba'], seededRandom(3));
    expect(cards).toContain('ba');
    expect(new Set(cards).size).toBe(3);
  });
});

describe('A61 — engine', () => {
  const run = () => startLesson(getLesson('s1-learn-ba'), 'petits', emptyLearner(), T0, { rnd: seededRandom(5) });

  it('a game must be played: « Continuer » does nothing before', () => {
    const r = toKind(run(), 'hunt');
    expect(next(r)).toBe(r);
  });

  it('a game right the first time: mastery goes up, streak grows, counted in the stars', () => {
    const r = toKind(run(), 'hunt');
    const step = currentStep(r)!;
    const done = gameDone(r, { missed: [] }, T0 + 1);
    expect(done.phase).toBe('feedback');
    expect(done.lastCorrect).toBe(true);
    expect(skill(done.learner, step.skills[0]).p).toBeGreaterThan(skill(r.learner, step.skills[0]).p);
    expect(done.attempts.at(-1)!.correct).toBe(true);
  });

  it('a game with a mistake: not right, never asked again', () => {
    const r = toKind(run(), 'name-choice');
    const done = gameDone(r, { missed: ['alif'] }, T0 + 1);
    expect(done.lastCorrect).toBe(false);
    expect(done.steps.length).toBe(r.steps.length);
  });

  it('speaking without an adult: practice only, nothing recorded, not in the stars', () => {
    const r = toKind(run(), 'repeat');
    const done = gameDone(r, { missed: [], scored: false }, T0 + 1);
    expect(done.phase).toBe('feedback');
    expect(done.learner).toBe(r.learner);
    expect(done.attempts).toEqual(r.attempts);
    expect(result(done, T0 + 2).total).toBe(result(r, T0 + 2).total);
  });

  it('speaking checked by an adult records the « say » skill', () => {
    const r = toKind(run(), 'say-sound');
    const step = currentStep(r)!;
    expect(step.skills).toEqual(['ba:say']);
    const done = gameDone(r, { missed: [] }, T0 + 1);
    expect(skill(done.learner, 'ba:say').p).toBeGreaterThan(skill(r.learner, 'ba:say').p);
  });

  it('instructions never give the answer away', () => {
    const r = toKind(run(), 'say-sound');
    expect(instructionFor(currentStep(r)!).every((u) => u.lang === 'fr')).toBe(true);
    // A64: « Comment s'appelle cette lettre ? » — the letter shown is never named before the answer.
    const n = toKind(run(), 'name-choice');
    expect(instructionFor(currentStep(n)!).filter((u) => u.lang === 'ar')).toEqual([]);
  });
});

describe('A63 — names instead of sounds, « Relie »', () => {
  it('the letter lessons say the letter name (Mehdi: « mets directement le nom »)', async () => {
    const { letterHeard, LETTER_VOICE } = await import('../src/core/phrases');
    expect(LETTER_VOICE).toBe('name');
    expect(letterHeard('alif').id).toBe('ar.name.alif');
    const r = toKind(startLesson(getLesson('s1-learn-ba'), 'petits', emptyLearner(), T0, { rnd: seededRandom(5) }), 'sound-pair');
    expect(instructionFor(currentStep(r)!).filter((u) => u.lang === 'ar').map((u) => u.id)).toEqual(['ar.name.ba']);
  });

  it('practice lessons and reviews have a « Relie » game', () => {
    for (const l of s1().filter((x) => x.kind === 'practice' || x.id.endsWith('-review')))
      expect(exercisesFor(l, 'petits').map((e) => e.kind), l.id).toContain('match');
  });
});

describe('A64 — evolutions of 22/12', () => {
  it('learn lessons: read the name (name-choice); Grands also write from memory', () => {
    const petits = exercisesFor(getLesson('s1-learn-ba'), 'petits').map((e) => e.kind);
    expect(petits).toContain('name-choice');
    const grands = exercisesFor(getLesson('s1-learn-ba'), 'grands');
    expect(grands.some((e) => e.kind === 'trace' && e.fromMemory)).toBe(true);
    expect(exercisesFor(getLesson('s1-learn-ba'), 'petits').some((e) => e.fromMemory)).toBe(false);
  });

  it('name-choice: the letter shown is among the names, the others differ', () => {
    for (const seed of [1, 2, 3]) {
      const e = planLesson(getLesson('s1-learn-ta'), 'grands', seededRandom(seed)).find((x) => x.kind === 'name-choice')!;
      expect(e.letters).toContain(e.target);
      expect(new Set(e.letters).size).toBe(e.letters!.length);
      expect(e.letters!.length).toBe(4);
    }
  });

  it('memory: pairs of identical letters, no sound card', () => {
    const e = planLesson(getLesson('s1-u2-review'), 'petits', seededRandom(2)).find((x) => x.kind === 'memory')!;
    expect(e.deck!.every((c) => c.startsWith('letter:'))).toBe(true);
    for (const id of e.letters!) expect(e.deck!.filter((c) => c === `letter:${id}`)).toHaveLength(2);
  });
});

describe('A64 — Nour grows with the lessons', () => {
  it('stages, growth moments and size', async () => {
    const { nourStage, grewWith, stageScale, GROWTH_THRESHOLDS } = await import('../src/core/nour');
    expect(nourStage(0)).toBe(0);
    expect(nourStage(3)).toBe(1);
    expect(nourStage(1000)).toBe(GROWTH_THRESHOLDS.length - 1);
    expect(grewWith(3)).toBe(true);
    expect(grewWith(4)).toBe(false);
    expect(stageScale(0)).toBeCloseTo(0.85);
    expect(stageScale(6)).toBeCloseTo(1.15);
  });
});

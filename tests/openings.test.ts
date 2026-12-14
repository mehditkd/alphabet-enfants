// A40b — section 3: the « lettres détachées » that open some surahs (official text only).
import { describe, expect, it } from 'vitest';
import {
  CURRICULUM, OPENING_CHOICES, OPENING_KINDS, allLessons, allUnits, exercisesFor, getLesson, getUnit, pathState, planLesson,
  seededRandom,
} from '../src/core/curriculum';
import {
  afterAnswerSpeech, answer, autoPrompt, contentFor, currentStep, feedbackSpeech, instructionFor, next, openingNames,
  startLesson, SUPPORTED_KINDS, type LessonRun,
} from '../src/core/lesson';
import { lessonIntro } from '../src/core/lessonScreens';
import { getLetter } from '../src/core/letters';
import { emptyLearner, isMastered, record, type Learner } from '../src/core/mastery';
import {
  allOpenings, getOpening, isOpeningId, lettersOfText, openingDistractors, openingId, openingSkill, openingText,
  spelledLetters,
} from '../src/core/openings';
import { buildPath, nodeGlyph, nodeSpeech, type LessonRow } from '../src/core/path';
import { getVerse } from '../src/core/quran';
import { canContinue } from '../src/core/recognition';
import { fr } from '../src/i18n/fr';

const s3 = CURRICULUM.find((s) => s.id === 3)!;
const s3Lessons = s3.units.flatMap((u) => u.lessons);

describe('the openings come from the official text', () => {
  it('has the 14 openings of the curriculum, unique ids and unique letters', () => {
    const ids = allOpenings().map((o) => o.id);
    expect(ids.length).toBe(14);
    expect(new Set(ids).size).toBe(14);
    expect(new Set(allOpenings().map((o) => o.letters.join(' '))).size).toBe(14);
    for (const id of ids) expect(isOpeningId(id)).toBe(true);
    expect(isOpeningId('alif')).toBe(false);
  });

  it('shows the first word of the verse, exactly as in the data', () => {
    for (const o of allOpenings()) {
      const text = openingText(o.ref);
      const verse = getVerse(o.ref.surah, o.ref.ayah).text;
      expect(verse.startsWith(text), o.id).toBe(true);
      expect(text, o.id).not.toMatch(/\s/);
      // Never the verse number (Arabic-Indic digits) and never more than the letters.
      expect(text, o.id).not.toMatch(/[٠-٩]/);
    }
  });

  it('the letters the child hears are exactly the letters of the official opening', () => {
    for (const o of allOpenings()) {
      expect(lettersOfText(openingText(o.ref)), o.id).toEqual([...o.letters]);
    }
  });

  it('the units list each opening with its verse reference', () => {
    for (const u of s3.units) {
      expect(u.muqattaat?.length).toBeGreaterThan(0);
      for (const m of u.muqattaat!) expect(getOpening(openingId(m.ref)).letters).toEqual(m.letters);
    }
  });

  it('spells the letters from letters.ts, one by one', () => {
    expect(spelledLetters(['alif', 'lam', 'mim'])).toBe(['alif', 'lam', 'mim'].map((x) => getLetter(x).char).join(' '));
  });
});

describe('section 3 lessons', () => {
  it('is detailed: one lesson per opening, then a practice per unit', () => {
    expect(s3.detail).toBe('detailed');
    for (const u of s3.units) {
      const learn = u.lessons.filter((l) => l.kind === 'learn');
      expect(learn.map((l) => l.openings)).toEqual(u.muqattaat!.map((m) => [openingId(m.ref)]));
      expect(u.lessons[u.lessons.length - 1].id).toBe(`${u.id}-practice`);
      expect(u.gate).toEqual(u.muqattaat!.map((m) => openingSkill(openingId(m.ref))));
    }
  });

  it('every exercise can be shown, with Petits 7–8 and Grands 8–12', () => {
    for (const l of s3Lessons) {
      for (const e of l.exercises) expect(SUPPORTED_KINDS.has(e.kind), e.kind).toBe(true);
      expect(exercisesFor(l, 'petits').length, l.id).toBeGreaterThanOrEqual(7);
      expect(exercisesFor(l, 'petits').length, l.id).toBeLessThanOrEqual(8);
      expect(exercisesFor(l, 'grands').length, l.id).toBeLessThanOrEqual(12);
    }
  });

  it('a lesson on an opening can master it in one go, even for Petits', () => {
    for (const l of s3Lessons.filter((x) => x.kind === 'learn')) {
      const id = l.openings![0];
      const trained = exercisesFor(l, 'petits').filter((e) => e.skills.includes(openingSkill(id)));
      expect(trained.length, l.id).toBeGreaterThanOrEqual(3);
      let learner = emptyLearner();
      for (let i = 0; i < trained.length; i++) learner = record(learner, openingSkill(id), true, i);
      expect(isMastered(learner, openingSkill(id)), l.id).toBe(true);
      // It starts by discovering the opening, and its letters are heard one by one.
      expect(l.exercises[0].kind).toBe('discover-opening');
      const letters = l.exercises.filter((e) => e.kind === 'listen-tap' || e.kind === 'sound-pair').map((e) => e.target);
      for (const x of letters) expect(getOpening(id).letters).toContain(x);
    }
  });

  it('plans 2 openings to choose from for Petits, 3 for Grands, from the same unit first', () => {
    for (const l of s3Lessons) for (const level of ['petits', 'grands'] as const) {
      for (let seed = 0; seed < 5; seed++) {
        for (const e of planLesson(l, level, seededRandom(seed)).filter((x) => OPENING_KINDS.has(x.kind))) {
          if (e.kind === 'discover-opening') {
            expect(e.choices).toEqual([]);
            continue;
          }
          expect(e.choices.length).toBe(OPENING_CHOICES[level]);
          expect(e.choices).toContain(e.target);
          const sameUnit = getUnit(l.unitId).muqattaat!.map((m) => openingId(m.ref));
          // The same unit has at least 4 openings: every wrong answer comes from it.
          for (const c of e.choices) expect(sameUnit).toContain(c);
        }
      }
    }
  });

  it('distractors never repeat the target letters and fill up from other units', () => {
    const rnd = seededRandom(3);
    const d = openingDistractors('2-1', [], 3, rnd);
    expect(d.length).toBe(3);
    expect(d).not.toContain('2-1');
    for (const x of d) expect(getOpening(x).letters.join(' ')).not.toBe('alif lam mim');
    expect(openingDistractors('2-1', ['2-1', '10-1'], 1, rnd)).toEqual(['10-1']);
  });

  it('the first opening comes right after section 2, and each unit opens when its openings are read', () => {
    let learner = emptyLearner();
    const before = allUnits().filter((u) => u.sectionId < 3);
    for (const u of before) for (const s of u.gate) for (let i = 0; i < 8; i++) learner = record(learner, s, true, i);
    const done = new Set(before.flatMap((u) => u.lessons.map((l) => l.id)));
    expect(pathState(done, learner).current).toBe('s3-open-2-1');
    for (const l of getUnit('s3-u1').lessons) done.add(l.id);
    // Lessons done but openings not read yet: practise again, unit 2 stays closed.
    const p = pathState(done, learner);
    expect(p.replay).toBe(true);
    expect(p.status.get('s3-open-20-1')).toBe('locked');
    for (const s of getUnit('s3-u1').gate) for (let i = 0; i < 4; i++) learner = record(learner, s, true, i);
    expect(pathState(done, learner).current).toBe('s3-open-20-1');
  });

  it('part 4 (short vowels) opens only once every opening of part 3 is read', () => {
    let learner = emptyLearner();
    const upTo3 = allUnits().filter((u) => u.sectionId <= 3);
    const done = new Set(upTo3.flatMap((u) => u.lessons.map((l) => l.id)));
    for (const u of upTo3.filter((x) => x.sectionId < 3)) for (const s of u.gate) for (let i = 0; i < 8; i++) learner = record(learner, s, true, i);
    const firstS4 = allUnits().find((u) => u.sectionId === 4)!.lessons[0].id;
    // Part 3 lessons done, its openings not mastered: part 4 stays locked.
    const before = pathState(done, learner);
    expect(before.status.get(firstS4)).toBe('locked');
    expect(before.replay).toBe(true);
    expect(before.current?.startsWith('s3-')).toBe(true);
    for (const u of upTo3.filter((x) => x.sectionId === 3)) for (const s of u.gate) for (let i = 0; i < 8; i++) learner = record(learner, s, true, i);
    expect(pathState(done, learner).current).toBe(firstS4);
    expect(CURRICULUM.map((s) => s.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });
});

describe('what Nour says', () => {
  const step = (lessonId: string, kind: string, level: 'petits' | 'grands' = 'grands') => {
    const run = startLesson(getLesson(lessonId), level, emptyLearner(), 0, { rnd: seededRandom(1) });
    const i = run.steps.findIndex((s) => s.kind === kind);
    return { run: { ...run, index: i } as LessonRun, step: run.steps[i] };
  };

  it('says the names of the letters, in reading order, never the verse itself', () => {
    const { step: s } = step('s3-open-7-1', 'discover-opening');
    expect(instructionFor(s)[0].id).toBe('fr.instr.opening');
    expect(contentFor(s).map((u) => u.id)).toEqual(['alif', 'lam', 'mim', 'sad'].map((x) => `ar.name.${x}`));
    const { step: f } = step('s3-open-7-1', 'find-opening');
    expect(contentFor(f)).toEqual(openingNames('7-1'));
  });

  it('reading an opening gives nothing away: no Arabic is said before the answer', () => {
    const { step: s } = step('s3-open-2-1', 'read-opening', 'petits');
    expect(contentFor(s)).toEqual([]);
    expect(autoPrompt(s, 'grands', 0)).toEqual([]);
    expect(autoPrompt(s, 'petits', 0).map((u) => u.id)).toEqual(['fr.instr.read_opening']);
  });

  it('after a mistake, the letters of the right opening are said; the skill is the opening', () => {
    const { run, step: s } = step('s3-open-2-1', 'read-opening', 'petits');
    const wrong = s.choices.find((c) => c !== s.target)!;
    const after = answer(run, wrong, 1);
    expect(after.lastCorrect).toBe(false);
    expect(afterAnswerSpeech(after)).toEqual(openingNames('2-1'));
    expect(feedbackSpeech(after, () => 0).slice(1)).toEqual(openingNames('2-1'));
    expect(Object.keys(after.learner.skills)).toEqual([openingSkill('2-1')]);
    // Asked again at the end of the lesson, like any mistake.
    expect(after.steps[after.steps.length - 1].target).toBe('2-1');
    const right = answer(run, s.target, 1);
    expect(right.lastCorrect).toBe(true);
    expect(currentStep(next(right))?.key).not.toBe(s.key);
  });

  it('discovering an opening waits for one touch before « Continuer »', () => {
    expect(canContinue('discover-opening', 0)).toBe(false);
    expect(canContinue('discover-opening', 1)).toBe(true);
  });

  it('the screen headings exist for the 3 new exercises', () => {
    for (const k of OPENING_KINDS) {
      expect(fr.lessonScreen.heading[k]).toBeTruthy();
      expect(fr.curriculum.review.kinds[k as keyof typeof fr.curriculum.review.kinds]).toBeTruthy();
    }
  });
});

describe('path and start screen', () => {
  it('a lesson on an opening shows it on its node and on the start screen', () => {
    const l = getLesson('s3-open-36-1');
    expect(nodeGlyph(l)).toEqual({ kind: 'opening', openingId: '36-1' });
    expect(nodeGlyph(getLesson('s3-u2-practice'))).toEqual({ kind: 'practice' });
    expect(lessonIntro(l, 7).openings).toEqual(['36-1']);
    expect(lessonIntro(getLesson('s3-u3-practice'), 8).openings?.length).toBe(4);
    expect(lessonIntro(getLesson('s1-learn-ba'), 8).openings).toBeUndefined();
  });

  it('touching an opening node is a known voice phrase', () => {
    const learner: Learner = emptyLearner();
    const v = buildPath(new Map(allLessons().filter((l) => !l.unitId.startsWith('s3-')).map((l) => [l.id, 3])), learner);
    const row = v.rows.find((r): r is LessonRow => r.type === 'lesson' && r.lessonId === 's3-open-2-1')!;
    expect(row.glyph.kind).toBe('opening');
    const speech = nodeSpeech({ ...row, status: 'current', replay: false });
    expect(speech).toBe('path.opening');
    expect(fr.voice).toHaveProperty([speech]);
  });
});

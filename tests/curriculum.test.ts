import { isVerseId, verseSkill } from '../src/core/verses';
import { GAME_KINDS } from '../src/core/games';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  CURRICULUM, VERSE_KINDS, OPENING_CHOICES, OPENING_KINDS, PEDAGOGY_STATUS, READING_SURAHS, allLessons, allUnits, choiceCount, exercisesFor, getLesson,
  getUnit, lessonSkills, pathState, pickDistractors, planLesson, seededRandom, skillId, type Lesson,
} from '../src/core/curriculum';
import { renderCurriculumDoc } from '../src/core/curriculumDoc';
import { SYLLABLE_KINDS } from '../src/core/curriculum';
import { isSyllableId, parseSyllable } from '../src/core/syllables';
import { LETTERS, confusables, getLetter } from '../src/core/letters';
import { emptyLearner, record, type Learner } from '../src/core/mastery';
import { getOpening } from '../src/core/openings';
import { getSurah, getVerse } from '../src/core/quran';

const ALL = LETTERS.map((l) => l.id);
const section = (n: number) => CURRICULUM.find((s) => s.id === n)!;
const sameFamily = (a: string, b: string) => getLetter(a).family === getLetter(b).family;

/** Masters the gate of every unit, so that only lesson completion matters. */
function masterAll(): Learner {
  let l = emptyLearner();
  for (const u of allUnits()) for (const s of u.gate) for (let i = 0; i < 8; i++) l = record(l, s, true, i);
  return l;
}

describe('curriculum structure', () => {
  it('has the 9 sections in order, all detailed (section 9 since A41), all « à valider »', () => {
    expect(CURRICULUM.map((s) => s.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(CURRICULUM.map((s) => s.detail)).toEqual(Array(9).fill('detailed'));
    for (const s of CURRICULUM) {
      expect(s.pedagogy).toBe(PEDAGOGY_STATUS);
      expect(s.title.length).toBeGreaterThan(0);
      expect(s.goal.length).toBeGreaterThan(0);
      expect(s.units.length).toBeGreaterThan(0);
    }
  });

  it('has unique, stable-looking ids', () => {
    const units = allUnits().map((u) => u.id);
    const lessons = allLessons().map((l) => l.id);
    expect(new Set(units).size).toBe(units.length);
    expect(new Set(lessons).size).toBe(lessons.length);
    for (const id of [...units, ...lessons]) expect(id).toMatch(/^s\d-[a-z0-9-]+$/);
    for (const u of allUnits()) {
      expect(u.id.startsWith(`s${u.sectionId}-`)).toBe(true);
      for (const l of u.lessons) expect(l.unitId).toBe(u.id);
    }
    expect(getLesson('s1-learn-ba').unitId).toBe('s1-u1');
    expect(getUnit('s2-u1').sectionId).toBe(2);
    expect(() => getLesson('nope')).toThrow(RangeError);
  });

  it('only references real letters and well-formed skills', () => {
    for (const u of allUnits()) {
      for (const id of u.letters) expect(ALL).toContain(id);
      for (const s of u.gate) expect(s).toMatch(/^([a-z]+:(recognize|sound|forms|trace)|rule:(fatha|kasra|damma|fathatan|kasratan|dammatan|madd-alif|madd-ya|madd-waw|sukun-fatha|sukun-kasra|sukun-damma|shadda-fatha|shadda-kasra|shadda-damma)|opening:\d+-\d+|verse:\d+-\d+)$/);
      for (const l of u.lessons) for (const e of l.exercises) {
        // A40b: the opening exercises aim at an opening ("2-1") and train its own skill.
        if (OPENING_KINDS.has(e.kind)) {
          expect(e.target).toMatch(/^\d+-\d+$/);
          expect(e.skills).toEqual(e.kind === 'discover-opening' ? [] : [`opening:${e.target}`]);
          continue;
        }
        // A40c → A40f: sections 4–7 targets are syllables "<letter>.<vowel, tanwin, madd or sukun>", trained as "rule:<mark>".
        if (SYLLABLE_KINDS.has(e.kind)) {
          expect(isSyllableId(e.target), e.target).toBe(true);
          for (const s of e.skills) expect(s).toBe(`rule:${parseSyllable(e.target).vowel}`);
          if (e.kind === 'discover-vowel') expect(e.skills).toEqual([]);
          else expect(e.skills.length).toBe(1);
          continue;
        }
        // A41: section 9 reads official verses ("1:2"), trained as "verse:1-2" (none when guided).
        if (VERSE_KINDS.has(e.kind)) {
          expect(isVerseId(e.target), e.target).toBe(true);
          expect(e.skills).toEqual(e.guided ? [] : [verseSkill(e.target)]);
          continue;
        }
        expect(ALL).toContain(e.target);
        for (const id of e.letters ?? []) expect(ALL).toContain(id);
        if (e.kind.startsWith('discover')) expect(e.skills).toEqual([]);
        else expect(e.skills.length).toBeGreaterThan(0);
        for (const s of e.skills) expect(ALL).toContain(s.split(':')[0]);
      }
    }
  });

  it('the first lesson is the tutorial, and the only one', () => {
    const tutorials = allLessons().filter((l) => l.tutorial);
    expect(tutorials.map((l) => l.id)).toEqual(['s1-learn-alif']);
    expect(allLessons()[0].id).toBe('s1-learn-alif');
  });
});

describe('section 1 — letters alone', () => {
  const s1 = section(1);
  const learn = s1.units.flatMap((u) => u.lessons).filter((l) => l.kind === 'learn');

  it('introduces each of the 28 letters exactly once, in alphabetical (Qaida) order', () => {
    expect(learn.flatMap((l) => l.newLetters)).toEqual(ALL);
  });

  it('keeps look-alike families inside or next to each other', () => {
    for (const u of s1.units.slice(0, -1)) expect(u.letters.length).toBeLessThanOrEqual(5);
  });

  it('never asks about a letter before it was introduced', () => {
    for (const l of s1.units.flatMap((u) => u.lessons)) {
      for (const e of l.exercises) expect(l.known, `${l.id} ${e.kind} ${e.target}`).toContain(e.target);
    }
  });

  it('each learn lesson discovers, recognizes, hears and traces its letter', () => {
    for (const l of learn) {
      const [id] = l.newLetters;
      expect(l.exercises[0]).toMatchObject({ kind: 'discover', target: id });
      const kinds = new Set(exercisesFor(l, 'petits').filter((e) => e.target === id).map((e) => e.kind));
      expect(kinds.has('sound-pair')).toBe(true);
      expect(kinds.has('trace')).toBe(true);
      expect(kinds.has('listen-tap') || kinds.has('find-by-dots')).toBe(true);
    }
  });

  it('works letters by their dots only once a look-alike is known (interleaving after seeing alone)', () => {
    for (const l of s1.units.flatMap((u) => u.lessons)) {
      for (const e of l.exercises.filter((x) => x.kind === 'find-by-dots')) {
        const known = confusables(e.target).filter((c) => l.known.includes(c.id));
        expect(known.length, `${l.id} ${e.target}`).toBeGreaterThan(0);
      }
    }
    expect(getLesson('s1-learn-ta').exercises.some((e) => e.kind === 'find-by-dots')).toBe(true);
    expect(getLesson('s1-learn-ba').exercises.some((e) => e.kind === 'find-by-dots')).toBe(false);
  });

  it('reviews bring back earlier look-alikes (ن and ي with ب ت ث)', () => {
    const review = getLesson('s1-u8-review');
    const targets = new Set(review.exercises.map((e) => e.target));
    expect(targets.has('nun') && targets.has('ya')).toBe(true);
    expect([...targets].some((x) => ['ba', 'ta', 'tha'].includes(x))).toBe(true);
  });

  it('ends with look-alike family reviews covering ب ت ث ن ي and ج ح خ', () => {
    const fam = s1.units[s1.units.length - 1];
    expect(fam.lessons.length).toBeGreaterThanOrEqual(5);
    const groups = fam.lessons.map((l) => [...new Set(l.exercises.map((e) => e.target))].sort());
    expect(groups).toContainEqual(['ba', 'nun', 'ta', 'tha', 'ya']);
    expect(groups).toContainEqual(['ha', 'jim', 'kha']);
  });

  it('gates units on recognition and sound, not on tracing', () => {
    expect(getUnit('s1-u1').gate).toEqual(['alif:recognize', 'alif:sound', 'ba:recognize', 'ba:sound']);
    for (const u of s1.units) for (const g of u.gate) expect(g.endsWith(':trace')).toBe(false);
  });
});

describe('section 2 — joined letters', () => {
  const s2 = section(2);
  const formsLessons = s2.units.flatMap((u) => u.lessons).filter((l) => l.id.startsWith('s2-forms-'));

  it('teaches the forms of all 28 letters, once each', () => {
    expect(formsLessons.map((l) => l.id.replace('s2-forms-', '')).sort()).toEqual([...ALL].sort());
  });

  it('shows the 3 joined forms of joining letters, only the final one for ا د ذ ر ز و', () => {
    for (const l of formsLessons) {
      const id = l.id.replace('s2-forms-', '');
      const positions = new Set(l.exercises.filter((e) => e.kind === 'match-forms').map((e) => e.position));
      if (getLetter(id).joinsNext) expect([...positions].sort()).toEqual(['final', 'initial', 'medial']);
      else expect([...positions]).toEqual(['final']);
    }
    expect(getUnit('s2-u7').letters).toEqual(['alif', 'dal', 'dhal', 'ra', 'zay', 'waw']);
  });

  it('assembles short combinations of real letters, 2 to 3 letters', () => {
    const asm = s2.units.flatMap((u) => u.lessons).flatMap((l) => l.exercises).filter((e) => e.kind === 'assemble');
    expect(asm.length).toBeGreaterThanOrEqual(10);
    for (const e of asm) {
      expect(e.letters!.length).toBeGreaterThanOrEqual(2);
      expect(e.letters!.length).toBeLessThanOrEqual(3);
      expect(e.target).toBe(e.letters![0]);
    }
  });
});

describe('sections 3–9 — skeleton', () => {
  it('has no lessons yet', () => {
    for (const s of CURRICULUM.filter((x) => x.detail === 'skeleton')) for (const u of s.units) expect(u.lessons).toEqual([]);
  });

  it('section 3: each muqatta‘at reference opens with exactly these letters in the official text', () => {
    const refs = section(3).units.flatMap((u) => u.muqattaat ?? []);
    expect(refs.length).toBeGreaterThanOrEqual(10);
    for (const { ref, letters } of refs) {
      const firstWord = getVerse(ref.surah, ref.ayah).plain.split(' ')[0];
      expect(firstWord, `${ref.surah}:${ref.ayah}`).toBe(letters.map((id) => getLetter(id).char).join(''));
    }
  });

  it('sections 4–8 name their reading rules', () => {
    for (const n of [4, 5, 6, 7, 8]) for (const u of section(n).units) {
      expect(u.rules!.length).toBeGreaterThan(0);
      for (const r of u.rules!) expect(r).toMatch(/^rule:[a-z-]+$/);
    }
  });

  it('section 9 starts with Al-Fatiha then short surahs of juz ʿAmma', () => {
    const surahs = section(9).units.map((u) => u.surah);
    expect(surahs).toEqual([...READING_SURAHS]);
    expect(surahs[0]).toBe(1);
    for (const n of surahs.slice(1)) {
      expect(n).toBeGreaterThanOrEqual(78);
      expect(getSurah(n!).number).toBe(n);
    }
  });
});

describe('lesson length by level', () => {
  it('Petits get shorter lessons than Grands, both within limits', () => {
    for (const l of allLessons()) {
      const p = exercisesFor(l, 'petits').length;
      const g = exercisesFor(l, 'grands').length;
      expect(p, l.id).toBeGreaterThanOrEqual(4);
      // A41: « Toute la sourate » reads every verse of the surah (up to 11 very short ones).
      expect(p, l.id).toBeLessThanOrEqual(l.id.startsWith('s9-') && l.id.endsWith('-all') ? 12 : 8);
      expect(g, l.id).toBeGreaterThanOrEqual(p);
      expect(g, l.id).toBeLessThanOrEqual(12);
    }
  });

  it('choice counts: Petits 2–3, Grands 3–4', () => {
    expect(choiceCount('petits', 1)).toBe(2);
    expect(choiceCount('petits', 10)).toBe(3);
    expect(choiceCount('grands', 1)).toBe(3);
    expect(choiceCount('grands', 10)).toBe(4);
  });
});

describe('planLesson', () => {
  const check = (l: Lesson, level: 'petits' | 'grands', seed: number, learner?: Learner) => {
    const plan = planLesson(l, level, seededRandom(seed), learner);
    expect(plan.length).toBe(exercisesFor(l, level).length);
    plan.forEach((e, i) => {
      expect(e.id).toBe(`${l.id}.${i}`);
      if (['discover', 'trace', 'discover-forms', 'assemble', 'discover-opening', 'discover-vowel', 'read-verse', 'order-verse'].includes(e.kind) || GAME_KINDS.has(e.kind)) {
        expect(e.choices).toEqual([]);
        return;
      }
      if (OPENING_KINDS.has(e.kind)) {
        // A40b: 2 openings for Petits, 3 for Grands, all different, never the same letters.
        expect(e.choices, e.id).toContain(e.target);
        expect(e.choices.length, e.id).toBe(OPENING_CHOICES[level]);
        expect(new Set(e.choices.map((c) => getOpening(c).letters.join(' '))).size, e.id).toBe(e.choices.length);
        return;
      }
      expect(new Set(e.choices).size, e.id).toBe(e.choices.length);
      expect(e.choices, e.id).toContain(e.target);
      if (SYLLABLE_KINDS.has(e.kind)) {
        expect(e.choices.length, e.id).toBeGreaterThanOrEqual(2);
        expect(e.choices.length, e.id).toBeLessThanOrEqual(e.kind === 'read-syllable' ? 3 : choiceCount(level, 28));
        return; // syllables: tests/syllables.test.ts
      }
      expect(e.choices.length, e.id).toBeGreaterThanOrEqual(2);
      expect(e.choices.length, e.id).toBeLessThanOrEqual(choiceCount(level, l.known.length));
      for (const c of e.choices) {
        // Never show an unseen look-alike: it would be confusing before the letter was learnt.
        if (c !== e.target && sameFamily(c, e.target)) expect(l.known, `${e.id} ${c}`).toContain(c);
        if (e.kind === 'find-by-dots') expect(sameFamily(c, e.target), `${e.id} ${c}`).toBe(true);
      }
    });
    return plan;
  };

  it('builds valid choices for every lesson, both levels', () => {
    for (const l of allLessons()) for (const level of ['petits', 'grands'] as const) check(l, level, 7);
  });

  it('first lesson (only alif known) still offers 2 choices for Petits, none look-alike', () => {
    const plan = check(getLesson('s1-learn-alif'), 'petits', 1);
    const tap = plan.find((e) => e.kind === 'listen-tap')!;
    expect(tap.choices.length).toBe(2);
  });

  it('is deterministic with a seed', () => {
    const l = getLesson('s1-u4-practice');
    expect(planLesson(l, 'grands', seededRandom(42))).toEqual(planLesson(l, 'grands', seededRandom(42)));
  });

  it('puts the child’s own confusions first', () => {
    let learner = emptyLearner();
    for (let i = 0; i < 3; i++) learner = record(learner, 'ba:recognize', false, i, 'nun', 'ba');
    const l = getLesson('s1-u8-review');
    const spec = l.exercises.find((e) => e.target === 'ba')!;
    for (let seed = 0; seed < 10; seed++) {
      expect(pickDistractors(spec, l.known, 1, seededRandom(seed), learner)).toEqual(['nun']);
    }
  });

  it('prefers known look-alikes as distractors (interleaving)', () => {
    const l = getLesson('s1-learn-tha');
    const spec = { kind: 'listen-tap' as const, target: 'tha', skills: [skillId('tha', 'recognize')] };
    expect(pickDistractors(spec, l.known, 2, seededRandom(3)).sort()).toEqual(['ba', 'ta']);
  });
});

describe('pathState', () => {
  const lessons = allLessons();

  it('a new child starts on the tutorial, everything else locked', () => {
    const p = pathState(new Set(), emptyLearner());
    expect(p.current).toBe('s1-learn-alif');
    expect(p.replay).toBe(false);
    expect(p.status.get('s1-learn-alif')).toBe('current');
    expect(p.status.get('s1-learn-ba')).toBe('locked');
    expect([...p.status.values()].filter((s) => s !== 'locked').length).toBe(1);
  });

  it('opens lessons one after the other inside a unit', () => {
    const p = pathState(new Set(['s1-learn-alif']), emptyLearner());
    expect(p.status.get('s1-learn-alif')).toBe('done');
    expect(p.current).toBe('s1-learn-ba');
    expect(p.status.get('s1-u1-practice')).toBe('locked');
  });

  it('keeps the next unit locked until the gate is mastered, and asks to practise again', () => {
    const done = new Set(getUnit('s1-u1').lessons.map((l) => l.id));
    const p = pathState(done, emptyLearner());
    expect(p.status.get('s1-learn-ta')).toBe('locked');
    expect(p.current).toBe('s1-u1-practice');
    expect(p.replay).toBe(true);

    let learner = emptyLearner();
    for (const s of getUnit('s1-u1').gate) for (let i = 0; i < 6; i++) learner = record(learner, s, true, i);
    const q = pathState(done, learner);
    expect(q.current).toBe('s1-learn-ta');
    expect(q.replay).toBe(false);
  });

  it('walks the whole playable path when skills are mastered', () => {
    const learner = masterAll();
    const done = new Set<string>();
    for (const l of lessons) {
      const p = pathState(done, learner);
      expect(p.current).toBe(l.id);
      done.add(l.id);
    }
    const end = pathState(done, learner);
    expect(end.current).toBeUndefined();
    expect([...end.status.values()].every((s) => s === 'done')).toBe(true);
  });

  it('lessonSkills lists what a lesson trains', () => {
    expect(lessonSkills(getLesson('s1-learn-ba'))).toEqual(
      expect.arrayContaining(['ba:recognize', 'ba:sound', 'ba:trace']),
    );
  });
});

describe('docs', () => {
  it('docs/CURRICULUM.md is up to date', () => {
    const path = join(__dirname, '..', 'docs', 'CURRICULUM.md');
    const expected = renderCurriculumDoc();
    if (process.env.UPDATE_CURRICULUM) writeFileSync(path, expected);
    expect(readFileSync(path, 'utf8'), 'run: UPDATE_CURRICULUM=1 npx vitest run tests/curriculum.test.ts').toBe(expected);
  });
});

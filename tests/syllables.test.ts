import { describe, expect, it } from 'vitest';
import { allLessons, CURRICULUM, exercisesFor, getLesson, getUnit, pathState, planLesson, seededRandom } from '../src/core/curriculum';
import { emptyLearner, record } from '../src/core/mastery';
import { LETTERS } from '../src/core/letters';
import { answerSpeech, contentFor, instructionFor, startLesson, type Step } from '../src/core/lesson';
import { lessonIntro } from '../src/core/lessonScreens';
import { nodeGlyph, nodeSpeech, buildPath, type LessonRow } from '../src/core/path';
import { canContinue } from '../src/core/recognition';
import {
  isSyllableId, parseSyllable, S4_GROUPS, SHORT_VOWELS, SOUND_ALIKE, soundsAlike, syllableBase, syllableChoices,
  syllableId, syllableLatin, syllableSpeech, syllableText, vowelSkill,
} from '../src/core/syllables';
import { fr } from '../src/i18n/fr';

const ALL = LETTERS.map((l) => l.id);
const s4 = CURRICULUM.find((s) => s.id === 4)!;
const s4Lessons = s4.units.flatMap((u) => u.lessons);
const MARKS = { fatha: 'َ', kasra: 'ِ', damma: 'ُ' };
const latin = (id: string) => syllableLatin(id, fr.vowels.consonants, fr.vowels.sounds);

describe('syllables', () => {
  it('ids round-trip and reject anything else', () => {
    expect(parseSyllable('ba.kasra')).toEqual({ letterId: 'ba', vowel: 'kasra' });
    expect(syllableId('mim', 'damma')).toBe('mim.damma');
    expect(isSyllableId('ba.kasra')).toBe(true);
    for (const bad of ['ba', 'ba.sukun', 'xx.fatha', 'ba:recognize', '2-1']) expect(isSyllableId(bad)).toBe(false);
  });

  it('are written with the letter of letters.ts and one vowel mark (never typed text)', () => {
    for (const l of LETTERS) for (const v of SHORT_VOWELS) {
      const id = syllableId(l.id, v);
      const text = syllableText(id);
      expect(text.endsWith(MARKS[v]), id).toBe(true);
      expect(syllableBase(id) + MARKS[v]).toBe(text);
      // Alif carries the vowel on a hamza (above for fatha and damma, below for kasra).
      expect(syllableBase(id)).toBe(l.id === 'alif' ? (v === 'kasra' ? 'إ' : 'أ') : l.char);
      expect(syllableSpeech(id).id).toBe(`ar.syl.${l.id}.${v}`);
      expect(syllableSpeech(id).lang).toBe('ar');
    }
  });

  it('the fatha syllable is the « sound of the letter » of section 1 (same recording)', () => {
    for (const l of LETTERS) expect(syllableText(syllableId(l.id, 'fatha'))).toBe(l.sound);
  });

  it('Latin cards: « ba bi bou », all different on one letter', () => {
    expect(['ba.fatha', 'ba.kasra', 'ba.damma'].map(latin)).toEqual(['ba', 'bi', 'bou']);
    expect(latin('alif.kasra')).toBe('i');
    for (const l of LETTERS) {
      expect(fr.vowels.consonants).toHaveProperty([l.id]);
      expect(new Set(SHORT_VOWELS.map((v) => latin(syllableId(l.id, v)))).size).toBe(3);
    }
  });

  it('groups cover the 28 letters once, in order, 7 by 7', () => {
    expect(S4_GROUPS.flat()).toEqual(ALL);
    for (const g of S4_GROUPS) expect(g.length).toBe(7);
  });

  it('sound-alike groups only hold real letters and work both ways', () => {
    for (const g of SOUND_ALIKE) for (const id of g) expect(ALL).toContain(id);
    expect(soundsAlike('sin', 'sad')).toBe(true);
    expect(soundsAlike('sad', 'sin')).toBe(true);
    expect(soundsAlike('ba', 'ta')).toBe(false);
  });
});

describe('syllableChoices', () => {
  it('vowel contrast: the same letter with each vowel met, nothing else', () => {
    for (let seed = 0; seed < 20; seed++) {
      const c = syllableChoices({ target: 'ba.kasra', contrast: 'vowel', vowels: ['fatha', 'kasra'], pool: ['ba', 'ta'], count: 4 }, seededRandom(seed));
      expect([...c].sort()).toEqual(['ba.fatha', 'ba.kasra']);
      const d = syllableChoices({ target: 'mim.damma', contrast: 'vowel', vowels: SHORT_VOWELS, pool: [], count: 3 }, seededRandom(seed));
      expect([...d].sort()).toEqual(['mim.damma', 'mim.fatha', 'mim.kasra']);
    }
  });

  it('vowel contrast with 2 cards wanted keeps 2 (Petits early)', () => {
    const c = syllableChoices({ target: 'ba.kasra', contrast: 'vowel', vowels: SHORT_VOWELS, pool: [], count: 2 }, seededRandom(1));
    expect(c.length).toBe(2);
    expect(c).toContain('ba.kasra');
  });

  it('a single vowel met falls back to telling letters apart', () => {
    const c = syllableChoices({ target: 'ba.fatha', contrast: 'vowel', vowels: ['fatha'], pool: S4_GROUPS[0], count: 3 }, seededRandom(2));
    expect(c.length).toBe(3);
    for (const id of c) expect(parseSyllable(id).vowel).toBe('fatha');
    expect(new Set(c.map((id) => parseSyllable(id).letterId)).size).toBe(3);
  });

  it('letter contrast: same vowel, letters of the lesson first, never two sound-alikes', () => {
    for (const g of S4_GROUPS) for (const target of g) for (let seed = 0; seed < 8; seed++) {
      const c = syllableChoices({ target: syllableId(target, 'kasra'), contrast: 'letter', vowels: SHORT_VOWELS, pool: g, count: 4 }, seededRandom(seed));
      expect(c.length).toBe(4);
      expect(c).toContain(syllableId(target, 'kasra'));
      const letters = c.map((id) => parseSyllable(id).letterId);
      for (const id of c) expect(parseSyllable(id).vowel).toBe('kasra');
      for (let i = 0; i < letters.length; i++) for (let j = i + 1; j < letters.length; j++) {
        expect(soundsAlike(letters[i], letters[j]), `${letters[i]} ${letters[j]}`).toBe(false);
      }
      // 7 letters in a group: enough non sound-alike ones to stay inside the lesson.
      for (const l of letters) expect(g).toContain(l);
    }
  });
});

describe('section 4 — short vowels', () => {
  it('is detailed: fatha, kasra, damma, then the three mixed', () => {
    expect(s4.detail).toBe('detailed');
    expect(s4.units.map((u) => u.id)).toEqual(['s4-u1', 's4-u2', 's4-u3', 's4-u4']);
    expect(s4.units.map((u) => u.gate)).toEqual([['rule:fatha'], ['rule:kasra'], ['rule:damma'], ['rule:fatha', 'rule:kasra', 'rule:damma']]);
    for (const u of s4.units) expect(u.rules).toEqual(u.gate);
  });

  it('each vowel unit reads every letter with its vowel (one lesson per group, then a practice)', () => {
    SHORT_VOWELS.forEach((v, u) => {
      const unit = getUnit(`s4-u${u + 1}`);
      expect(unit.lessons.map((l) => l.id)).toEqual([1, 2, 3, 4].map((g) => `s4-${v}-${g}`).concat(`s4-u${u + 1}-practice`));
      const seen = new Set<string>();
      for (const l of unit.lessons) for (const e of l.exercises) {
        if (e.kind === 'discover-vowel') for (const s of e.pool ?? []) seen.add(s);
        // Learn lessons are all about the new vowel; the practice mixes in the vowels met before.
        if (l.kind === 'learn') expect(parseSyllable(e.target).vowel, e.target).toBe(v);
        else expect(SHORT_VOWELS.slice(0, u + 1)).toContain(parseSyllable(e.target).vowel);
        seen.add(e.target);
      }
      expect([...seen].filter((s) => parseSyllable(s).vowel === v).length).toBe(28);
    });
  });

  it('learn lessons: discover first, Petits 8 without reading, Grands 12 with 4 readings', () => {
    for (const l of s4Lessons.filter((x) => x.id.match(/^s4-(fatha|kasra|damma)-/))) {
      const p = exercisesFor(l, 'petits');
      const g = exercisesFor(l, 'grands');
      expect(p[0].kind).toBe('discover-vowel');
      expect(p.length).toBe(8);
      expect(g.length).toBe(12);
      expect(p.some((e) => e.kind === 'read-syllable')).toBe(false);
      expect(g.filter((e) => e.kind === 'read-syllable').length).toBe(4);
      expect(l.syllables?.length).toBe(4);
    }
  });

  it('every playable lesson has 6–8 exercises for Petits and at most 12 for Grands', () => {
    for (const l of s4Lessons) {
      const p = exercisesFor(l, 'petits').length;
      expect(p, l.id).toBeGreaterThanOrEqual(6);
      expect(p, l.id).toBeLessThanOrEqual(8);
      expect(exercisesFor(l, 'grands').length, l.id).toBeLessThanOrEqual(12);
      expect(exercisesFor(l, 'petits').some((e) => e.kind === 'read-syllable'), l.id).toBe(false);
    }
  });

  it('choices never show a vowel the child has not met yet', () => {
    for (const l of s4Lessons) {
      const met = SHORT_VOWELS.slice(0, Number(l.unitId.slice(-1)));
      for (const level of ['petits', 'grands'] as const) for (let seed = 0; seed < 5; seed++) {
        for (const e of planLesson(l, level, seededRandom(seed))) {
          for (const c of e.choices) expect(met, `${e.id} ${c}`).toContain(parseSyllable(c).vowel);
        }
      }
    }
  });

  it('the fatha unit tells letters apart; later units mostly tell vowels apart on one letter', () => {
    const vowelCards = (unitId: string) => {
      let same = 0;
      let total = 0;
      for (const l of getUnit(unitId).lessons) for (const e of planLesson(l, 'petits', seededRandom(3))) {
        if (!e.choices.length) continue;
        total++;
        if (new Set(e.choices.map((c) => parseSyllable(c).letterId)).size === 1) same++;
      }
      return same / total;
    };
    expect(vowelCards('s4-u1')).toBe(0);
    for (const u of ['s4-u2', 's4-u3', 's4-u4']) expect(vowelCards(u), u).toBeGreaterThan(0.5);
  });

  it('mixed lessons ask each of the three vowels', () => {
    for (const l of getUnit('s4-u4').lessons) {
      for (const level of ['petits', 'grands'] as const) {
        const vowels = new Set(exercisesFor(l, level).map((e) => parseSyllable(e.target).vowel));
        expect(vowels.size, `${l.id} ${level}`).toBe(3);
      }
    }
  });

  it('reading cards (Grands) always have different Latin spellings', () => {
    for (const l of s4Lessons) for (let seed = 0; seed < 5; seed++) {
      for (const e of planLesson(l, 'grands', seededRandom(seed)).filter((x) => x.kind === 'read-syllable')) {
        expect(e.choices.length).toBeLessThanOrEqual(3);
        expect(new Set(e.choices.map(latin)).size, e.id).toBe(e.choices.length);
      }
    }
  });

  it('each vowel gate can be mastered by playing its unit (enough answers on that vowel)', () => {
    for (const v of SHORT_VOWELS) {
      const unit = s4.units.find((u) => u.gate.length === 1 && u.gate[0] === vowelSkill(v))!;
      const n = unit.lessons.flatMap((l) => exercisesFor(l, 'petits')).filter((e) => e.skills.includes(vowelSkill(v))).length;
      expect(n, v).toBeGreaterThanOrEqual(20);
    }
  });

  it('opens after section 2 (section 3 is still a skeleton) and only with the previous vowel mastered', () => {
    const before = allLessons().filter((l) => !l.unitId.startsWith('s4-')).map((l) => l.id);
    let learner = emptyLearner();
    for (const l of allLessons()) for (const e of l.exercises) for (const s of e.skills) {
      if (!s.startsWith('rule:')) for (let i = 0; i < 8; i++) learner = record(learner, s, true, i);
    }
    const done = new Set(before);
    expect(pathState(done, learner).current).toBe('s4-fatha-1');
    for (const l of getUnit('s4-u1').lessons) done.add(l.id);
    const p = pathState(done, learner);
    expect(p.status.get('s4-kasra-1')).toBe('locked');
    expect(p.replay).toBe(true);
    for (let i = 0; i < 8; i++) learner = record(learner, 'rule:fatha', true, i);
    expect(pathState(done, learner).current).toBe('s4-kasra-1');
  });
});

describe('lesson engine and screens with syllables', () => {
  const stepOf = (lessonId: string, kind: string, level: 'petits' | 'grands' = 'grands'): Step => {
    const run = startLesson(getLesson(lessonId), level, emptyLearner(), 0, { rnd: seededRandom(4) });
    return run.steps.find((s) => s.kind === kind)!;
  };

  it('every syllable exercise is playable', () => {
    const run = startLesson(getLesson('s4-kasra-2'), 'grands', emptyLearner(), 0, { rnd: seededRandom(1) });
    expect(run.steps.length).toBe(12);
  });

  it('discover names the vowel in French, then says the syllable', () => {
    const s = stepOf('s4-damma-1', 'discover-vowel');
    expect(instructionFor(s).map((u) => u.id)).toEqual(['fr.vowel.damma', 'ar.syl.ba.damma']);
    expect(contentFor(s).map((u) => u.id)).toEqual(['ar.syl.ba.damma']);
    expect(canContinue('discover-vowel', 0)).toBe(false);
    expect(canContinue('discover-vowel', 1)).toBe(true);
  });

  it('listening says the syllable; reading says nothing in Arabic (it would give the answer)', () => {
    const l = stepOf('s4-kasra-1', 'listen-syllable');
    expect(instructionFor(l).at(-1)).toEqual(syllableSpeech(l.target));
    expect(answerSpeech(l)).toEqual(syllableSpeech(l.target));
    const r = stepOf('s4-kasra-1', 'read-syllable');
    expect(contentFor(r)).toEqual([]);
    expect(answerSpeech(r, r.choices[0])).toEqual(syllableSpeech(r.choices[0]));
    for (const id of ['instr.touch_syllable', 'instr.read_syllable', 'path.syllables'] as const) expect(fr.voice[id].length).toBeGreaterThan(0);
  });

  it('start screen shows the syllables of the lesson; the path shows the first one', () => {
    const lesson = getLesson('s4-kasra-3');
    const intro = lessonIntro(lesson, 8);
    expect(intro.sectionId).toBe(4);
    expect(intro.syllables).toEqual(S4_GROUPS[2].slice(0, 4).map((x) => `${x}.kasra`));
    // The first group starts with ba (alif with its hamza comes after), like its discover screen.
    expect(lessonIntro(getLesson('s4-fatha-1'), 8).syllables).toEqual(['ba.fatha', 'alif.fatha', 'ta.fatha', 'tha.fatha']);
    expect(intro.isNew).toBe(true);
    expect(nodeGlyph(lesson)).toEqual({ kind: 'syllable', syllableId: `${S4_GROUPS[2][0]}.kasra` });
    expect(nodeGlyph(getLesson('s4-u2-practice'))).toEqual({ kind: 'practice' });
    const row = buildPath(new Map(), emptyLearner()).rows
      .find((r): r is LessonRow => r.type === 'lesson' && r.lessonId === 's4-kasra-3')!;
    expect(nodeSpeech({ ...row, status: 'available', replay: false })).toBe('path.syllables');
  });
});

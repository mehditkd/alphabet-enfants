// A40f — section 7, the sukun: closed syllables built from letters.ts (alif with hamza + a short
// vowel, then a letter with a sukun, phrases.ts `sukun`), same exercises and screens as
// sections 4–6. Never Quran text: the expected strings below are built from letters.ts too.
import { describe, expect, it } from 'vitest';
import { allLessons, CURRICULUM, exercisesFor, getLesson, getUnit, pathState, planLesson, S7_CONTRASTS, seededRandom } from '../src/core/curriculum';
import { renderCurriculumDoc } from '../src/core/curriculumDoc';
import { answerSpeech, contentFor, instructionFor, startLesson } from '../src/core/lesson';
import { lessonIntro } from '../src/core/lessonScreens';
import { getLetter, LETTERS } from '../src/core/letters';
import { emptyLearner, record } from '../src/core/mastery';
import { nodeGlyph } from '../src/core/path';
import { recordingList, sukun, SUKUN_LETTER_IDS, syllable } from '../src/core/phrases';
import {
  canCarry, isMadd, isShadda, isSukun, isSyllableId, isTanwin, MADDS, MARKS, parseSyllable, S4_GROUPS, S7_GROUPS, shortOf, SHORT_VOWELS,
  SUKUNS, syllableBase, syllableChoices, syllableId, syllableLatin, syllableOverlay, syllableSpeech, syllableText, TANWINS, vowelSkill,
} from '../src/core/syllables';
import { fr } from '../src/i18n/fr';

const s7 = CURRICULUM.find((s) => s.id === 7)!;
const s7Lessons = s7.units.flatMap((u) => u.lessons);
const CLOSING = LETTERS.filter((l) => !['alif', 'waw', 'ya'].includes(l.id));
const SUKUN_MARK = 'ْ';
const latin = (id: string) => syllableLatin(id, fr.vowels.consonants, fr.vowels.sounds);

describe('closed syllables', () => {
  it('ids: "<letter>.sukun-<vowel>", on every letter but alif, waw and ya', () => {
    expect(parseSyllable('ba.sukun-kasra')).toEqual({ letterId: 'ba', vowel: 'sukun-kasra' });
    expect(SUKUN_LETTER_IDS).toEqual(CLOSING.map((l) => l.id));
    expect(SUKUN_LETTER_IDS.length).toBe(25);
    for (const l of CLOSING) for (const sk of SUKUNS) expect(isSyllableId(syllableId(l.id, sk))).toBe(true);
    for (const id of ['alif', 'waw', 'ya']) for (const sk of SUKUNS) {
      expect(isSyllableId(syllableId(id, sk))).toBe(false);
      expect(canCarry(id, sk)).toBe(false);
    }
    expect(isSyllableId('ba.sukun')).toBe(false);
    expect(SUKUNS.map(shortOf)).toEqual(SHORT_VOWELS);
    expect(SUKUNS.every(isSukun)).toBe(true);
    expect([...SHORT_VOWELS, ...TANWINS, ...MADDS].some(isSukun)).toBe(false);
    expect(SUKUNS.some((m) => isMadd(m) || isTanwin(m))).toBe(false);
  });

  it('are the sukun recordings of phrases.ts: the vowel on alif with hamza, then the letter with a sukun', () => {
    for (const l of CLOSING) for (const sk of SUKUNS) {
      const id = syllableId(l.id, sk);
      expect(syllableSpeech(id)).toEqual(sukun(l.id, shortOf(sk)));
      expect(syllableSpeech(id).id).toBe(`ar.sukun.${l.id}.${shortOf(sk)}`);
      expect(syllableText(id)).toBe(syllable('alif', shortOf(sk)).text + getLetter(l.id).char + SUKUN_MARK);
    }
    expect(() => sukun('waw', 'fatha')).toThrow(RangeError);
  });

  it('the overlay keeps the hamza and the letter in ink, the vowel and the sukun coloured', () => {
    for (const l of CLOSING) for (const sk of SUKUNS) {
      const id = syllableId(l.id, sk);
      const { ink, hidden } = syllableOverlay(id);
      expect(hidden).toBe('');
      expect(ink).toBe(syllableBase(id));
      expect(ink).toBe(syllable('alif', shortOf(sk)).text.replace(/[ً-ْ]/g, '') + getLetter(l.id).char);
    }
  });

  it('Latin cards: « ab ib oub », the vowel first, never read as a French nasal sound', () => {
    expect(SUKUNS.map((sk) => latin(syllableId('ba', sk)))).toEqual(['ab', 'ib', 'oub']);
    expect(SUKUNS.map((sk) => latin(syllableId('shin', sk)))).toEqual(['ash', 'ish', 'oush']);
    expect(SUKUNS.map((sk) => latin(syllableId('nun', sk)))).toEqual(['ane', 'ine', 'oune']);
    expect(latin(syllableId('mim', 'sukun-fatha'))).toBe('ame');
    for (const l of CLOSING) {
      const marks = MARKS.filter((m) => canCarry(l.id, m) && !isShadda(m)); // A40g: shaddas in shadda.test.ts
      expect(new Set(marks.map((m) => latin(syllableId(l.id, m)))).size, l.id).toBe(12);
    }
  });

  it('a closed syllable is always shown beside the open one on the same letter (« ab » or « ba »?)', () => {
    for (let seed = 0; seed < 30; seed++) for (const [u, marks] of S7_CONTRASTS.entries()) {
      for (const count of [2, 3, 4]) {
        const target = syllableId('mim', SUKUNS[u]);
        const c = syllableChoices({ target, contrast: 'vowel', vowels: marks, pool: [], count }, seededRandom(seed));
        expect(c).toContain(target);
        expect(c).toContain(syllableId('mim', SHORT_VOWELS[u]));
        expect(c.length).toBe(Math.min(count, marks.length));
      }
    }
  });

  it('a letter contrast never offers alif, waw or ya with a sukun', () => {
    for (let seed = 0; seed < 30; seed++) {
      const c = syllableChoices({ target: 'kaf.sukun-fatha', contrast: 'letter', vowels: ['sukun-fatha'], pool: S4_GROUPS[3], count: 4 }, seededRandom(seed));
      expect(c.length).toBe(4);
      for (const id of c) expect(isSyllableId(id), id).toBe(true);
    }
  });

  it('are in the recording list (75 closed syllables), after the long vowels', () => {
    const sections = recordingList();
    const i = sections.findIndex((x) => x.title.includes('soukoun'));
    const s = sections[i];
    expect(sections[i - 1].title).toContain('madd');
    expect(s.items.length).toBe(75);
    expect(s.items.every((u) => u.id.startsWith('ar.sukun.') && u.lang === 'ar')).toBe(true);
  });
});

describe('section 7 — sukun', () => {
  it('is detailed after section 6: after fatha, kasra, damma, then the three mixed', () => {
    const ids = CURRICULUM.map((s) => s.id);
    expect(ids.indexOf(7)).toBe(ids.indexOf(6) + 1);
    expect(s7.detail).toBe('detailed');
    expect(s7.pedagogy).toBe('à valider');
    expect(s7.units.map((u) => u.id)).toEqual(['s7-u1', 's7-u2', 's7-u3', 's7-u4']);
    expect(s7.units.map((u) => u.gate)).toEqual([['rule:sukun-fatha'], ['rule:sukun-kasra'], ['rule:sukun-damma'], SUKUNS.map(vowelSkill)]);
    for (const u of s7.units) {
      expect(u.rules).toEqual(u.gate);
      expect(u.letters).toEqual(SUKUN_LETTER_IDS);
    }
  });

  it('groups: the section 4 groups without alif, waw and ya', () => {
    expect(S7_GROUPS.map((g) => g.length)).toEqual([6, 7, 7, 5]);
    expect(S7_GROUPS.flat()).toEqual(SUKUN_LETTER_IDS);
  });

  it('each sukun unit reads the 25 letters with it (one lesson per group, then a practice)', () => {
    SUKUNS.forEach((sk, u) => {
      const unit = getUnit(`s7-u${u + 1}`);
      expect(unit.lessons.map((l) => l.id)).toEqual([1, 2, 3, 4].map((g) => `s7-${sk}-${g}`).concat(`s7-u${u + 1}-practice`));
      const seen = new Set<string>();
      for (const l of unit.lessons) for (const e of l.exercises) {
        if (e.kind === 'discover-vowel') for (const s of e.pool ?? []) seen.add(s);
        if (l.kind === 'learn') expect(parseSyllable(e.target).vowel, e.target).toBe(sk);
        else expect(S7_CONTRASTS[u]).toContain(parseSyllable(e.target).vowel);
        seen.add(e.target);
      }
      expect([...seen].filter((s) => parseSyllable(s).vowel === sk).length).toBe(25);
    });
  });

  it('never asks alif, waw or ya with a sukun, in any lesson, card or level', () => {
    for (const l of s7Lessons) for (const level of ['petits', 'grands'] as const) for (let seed = 0; seed < 5; seed++) {
      for (const e of planLesson(l, level, seededRandom(seed))) {
        for (const id of [e.target, ...e.choices]) {
          const { letterId, vowel } = parseSyllable(id);
          if (isSukun(vowel)) expect(SUKUN_LETTER_IDS, `${l.id} ${id}`).toContain(letterId);
        }
      }
    }
  });

  it('lesson ids are unique across the whole curriculum (they are stored in the progress)', () => {
    const ids = allLessons().map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(s7Lessons.length).toBe(18);
  });

  it('learn lessons: discover first, Petits 8 without reading, Grands 12 with 4 readings', () => {
    for (const l of s7Lessons) {
      const p = exercisesFor(l, 'petits');
      const g = exercisesFor(l, 'grands');
      expect(p.length, l.id).toBeGreaterThanOrEqual(6);
      expect(p.length, l.id).toBeLessThanOrEqual(8);
      expect(g.length, l.id).toBeLessThanOrEqual(12);
      expect(p.some((e) => e.kind === 'read-syllable'), l.id).toBe(false);
      if (l.kind === 'learn' && !l.id.includes('-mix-')) {
        expect(p[0].kind).toBe('discover-vowel');
        expect(p.length).toBe(8);
        expect(g.filter((e) => e.kind === 'read-syllable').length).toBe(4);
      }
    }
  });

  it('choices only show marks of the unit (the closed syllable, the open one, the closed ones met before)', () => {
    for (const l of s7Lessons) {
      const u = Number(l.unitId.slice(-1)) - 1;
      const allowed = u < 3 ? S7_CONTRASTS[u] : [...SUKUNS, ...SHORT_VOWELS];
      for (const level of ['petits', 'grands'] as const) for (let seed = 0; seed < 5; seed++) {
        for (const e of planLesson(l, level, seededRandom(seed))) {
          for (const c of e.choices) expect(allowed, `${e.id} ${c}`).toContain(parseSyllable(c).vowel);
        }
      }
    }
  });

  it('closed against open: most cards are one letter, and a sukun card set holds its open syllable when the unit has it', () => {
    for (const unit of s7.units) {
      let same = 0;
      let total = 0;
      for (const l of unit.lessons) for (const e of planLesson(l, 'petits', seededRandom(3))) {
        if (!e.choices.length) continue;
        total++;
        const letters = new Set(e.choices.map((c) => parseSyllable(c).letterId));
        if (letters.size === 1) {
          same++;
          const { letterId, vowel } = parseSyllable(e.target);
          const told = unit.id === 's7-u4' ? SHORT_VOWELS : S7_CONTRASTS[Number(unit.id.slice(-1)) - 1];
          if (isSukun(vowel) && told.includes(shortOf(vowel))) expect(e.choices, e.id).toContain(syllableId(letterId, shortOf(vowel)));
        }
      }
      expect(same / total, unit.id).toBeGreaterThan(0.5);
    }
  });

  it('mixed lessons ask each of the three closed syllables', () => {
    for (const l of getUnit('s7-u4').lessons) for (const level of ['petits', 'grands'] as const) {
      expect(new Set(exercisesFor(l, level).map((e) => parseSyllable(e.target).vowel)), `${l.id} ${level}`).toEqual(new Set(SUKUNS));
    }
  });

  it('reading cards (Grands) always have different Latin spellings', () => {
    for (const l of s7Lessons) for (let seed = 0; seed < 5; seed++) {
      for (const e of planLesson(l, 'grands', seededRandom(seed)).filter((x) => x.kind === 'read-syllable')) {
        expect(e.choices.length).toBeLessThanOrEqual(3);
        expect(new Set(e.choices.map(latin)).size, e.id).toBe(e.choices.length);
      }
    }
  });

  it('each sukun gate can be mastered by playing its unit', () => {
    SUKUNS.forEach((sk, u) => {
      const unit = getUnit(`s7-u${u + 1}`);
      const n = unit.lessons.flatMap((l) => exercisesFor(l, 'petits')).filter((e) => e.skills.includes(vowelSkill(sk))).length;
      expect(n, sk).toBeGreaterThanOrEqual(20);
    });
  });

  it('opens once the three long vowels are mastered, then one closed syllable after the other', () => {
    const before = allLessons().filter((l) => !l.unitId.startsWith('s7-')).map((l) => l.id);
    let learner = emptyLearner();
    const master = (skill: string) => {
      for (let i = 0; i < 8; i++) learner = record(learner, skill, true, i);
    };
    for (const l of allLessons()) for (const e of l.exercises) for (const s of e.skills) if (!s.startsWith('rule:')) master(s);
    for (const m of [...SHORT_VOWELS, ...TANWINS]) master(vowelSkill(m));
    const done = new Set(before);
    expect(pathState(done, learner).replay).toBe(true); // section 6 not mastered yet
    for (const md of MADDS) master(vowelSkill(md));
    expect(pathState(done, learner).current).toBe('s7-sukun-fatha-1');
    for (const l of getUnit('s7-u1').lessons) done.add(l.id);
    expect(pathState(done, learner).status.get('s7-sukun-kasra-1')).toBe('locked');
    master('rule:sukun-fatha');
    expect(pathState(done, learner).current).toBe('s7-sukun-kasra-1');
  });

  it('is listed in docs/CURRICULUM.md as detailed', () => {
    expect(renderCurriculumDoc()).toContain('## Section 7 — Le soukoun (détaillée, à valider)');
  });
});

describe('sukun in the lesson engine and screens', () => {
  it('discover names the sukun in French, then says the closed syllable', () => {
    const run = startLesson(getLesson('s7-sukun-fatha-1'), 'grands', emptyLearner(), 0, { rnd: seededRandom(4) });
    expect(run.steps.length).toBe(12);
    const d = run.steps.find((s) => s.kind === 'discover-vowel')!;
    expect(instructionFor(d).map((u) => u.id)).toEqual(['fr.vowel.sukun-fatha', 'ar.sukun.ba.fatha']);
    expect(contentFor(d).map((u) => u.id)).toEqual(['ar.sukun.ba.fatha']);
    const r = run.steps.find((s) => s.kind === 'read-syllable')!;
    expect(contentFor(r)).toEqual([]);
    expect(answerSpeech(r)).toEqual(syllableSpeech(r.target));
    for (const sk of SUKUNS) {
      expect(fr.voice[`vowel.${sk}`].length).toBeGreaterThan(0);
      expect(fr.lessonScreen.vowelName[sk].length).toBeGreaterThan(0);
      expect(fr.lessonScreen.vowelHint[sk].length).toBeGreaterThan(0);
    }
  });

  it('start screen and path show the closed syllables of the lesson', () => {
    const intro = lessonIntro(getLesson('s7-sukun-kasra-4'), 8);
    expect(intro.sectionId).toBe(7);
    expect(intro.isNew).toBe(true);
    expect(intro.syllables).toEqual(S7_GROUPS[3].slice(0, 4).map((x) => `${x}.sukun-kasra`));
    expect(lessonIntro(getLesson('s7-sukun-fatha-1'), 8).syllables?.[0]).toBe('ba.sukun-fatha');
    expect(nodeGlyph(getLesson('s7-sukun-damma-2'))).toEqual({ kind: 'syllable', syllableId: `${S7_GROUPS[1][0]}.sukun-damma` });
    expect(lessonIntro(getLesson('s7-mix-1'), 8).syllables).toEqual(SUKUNS.map((sk) => `ba.${sk}`));
  });

  it('« Écoute le soukoun » on its discover screen', async () => {
    const { headingKey } = await import('../src/core/recognition');
    const step = (target: string) => ({ kind: 'discover-vowel' as const, target, skills: [] });
    expect(headingKey(step('ba.sukun-damma'), false)).toBe('discover-sukun');
    expect(headingKey(step('ba.madd-alif'), false)).toBe('discover-madd');
    expect(headingKey(step('ba.fatha'), false)).toBe('discover-vowel');
    expect(fr.lessonScreen.heading['discover-sukun']).toBe('Écoute le soukoun');
    expect(fr.lessonIntro.kickerSukun).toBe('Le soukoun');
  });
});

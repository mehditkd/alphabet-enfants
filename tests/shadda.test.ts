// A40g — section 8, the shadda: doubled letters built from letters.ts (alif with hamza + a short
// vowel, then a letter with a shadda and the same vowel, phrases.ts `shadda`), same exercises and
// screens as sections 4–7. Never Quran text: the expected strings below are built from letters.ts too.
import { describe, expect, it } from 'vitest';
import { allLessons, CURRICULUM, exercisesFor, getLesson, getUnit, pathState, planLesson, S8_CONTRASTS, seededRandom } from '../src/core/curriculum';
import { renderCurriculumDoc } from '../src/core/curriculumDoc';
import { answerSpeech, contentFor, instructionFor, startLesson } from '../src/core/lesson';
import { lessonIntro } from '../src/core/lessonScreens';
import { getLetter, LETTERS } from '../src/core/letters';
import { emptyLearner, record } from '../src/core/mastery';
import { nodeGlyph } from '../src/core/path';
import { recordingList, shadda, SUKUN_LETTER_IDS, syllable } from '../src/core/phrases';
import {
  canCarry, isMadd, isShadda, isSukun, isSyllableId, isTanwin, MADDS, MARKS, parseSyllable, partnerOf, S4_GROUPS, S8_GROUPS, SHADDAS,
  shortOf, SHORT_VOWELS, SUKUNS, syllableBase, syllableChoices, syllableId, syllableLatin, syllableOverlay, syllableSpeech,
  syllableText, TANWINS, vowelSkill,
} from '../src/core/syllables';
import { fr } from '../src/i18n/fr';

const s8 = CURRICULUM.find((s) => s.id === 8)!;
const s8Lessons = s8.units.flatMap((u) => u.lessons);
const DOUBLING = LETTERS.filter((l) => !['alif', 'waw', 'ya'].includes(l.id));
const SHADDA_MARK = 'ّ';
const VOWEL_MARK = { fatha: 'َ', kasra: 'ِ', damma: 'ُ' } as const;
const latin = (id: string) => syllableLatin(id, fr.vowels.consonants, fr.vowels.sounds);

describe('shadda syllables', () => {
  it('ids: "<letter>.shadda-<vowel>", on the letters of the sukun (not alif, waw, ya)', () => {
    expect(parseSyllable('ba.shadda-kasra')).toEqual({ letterId: 'ba', vowel: 'shadda-kasra' });
    for (const l of DOUBLING) for (const sh of SHADDAS) expect(isSyllableId(syllableId(l.id, sh))).toBe(true);
    for (const id of ['alif', 'waw', 'ya']) for (const sh of SHADDAS) {
      expect(isSyllableId(syllableId(id, sh))).toBe(false);
      expect(canCarry(id, sh)).toBe(false);
    }
    expect(isSyllableId('ba.shadda')).toBe(false);
    expect(SHADDAS.map(shortOf)).toEqual(SHORT_VOWELS);
    expect(SHADDAS.map(partnerOf)).toEqual(SUKUNS);
    expect(SUKUNS.map(partnerOf)).toEqual(SHORT_VOWELS);
    expect(SHADDAS.every(isShadda)).toBe(true);
    expect([...SHORT_VOWELS, ...TANWINS, ...MADDS, ...SUKUNS].some(isShadda)).toBe(false);
    expect(SHADDAS.some((m) => isMadd(m) || isTanwin(m) || isSukun(m))).toBe(false);
    expect(MARKS.slice(-3)).toEqual(SHADDAS);
  });

  it('are the shadda recordings of phrases.ts: the vowel on alif with hamza, then the letter with shadda and the same vowel', () => {
    for (const l of DOUBLING) for (const sh of SHADDAS) {
      const id = syllableId(l.id, sh);
      const v = shortOf(sh);
      expect(syllableSpeech(id)).toEqual(shadda(l.id, v));
      expect(syllableSpeech(id).id).toBe(`ar.shadda.${l.id}.${v}`);
      expect(syllableText(id)).toBe(syllable('alif', v).text + getLetter(l.id).char + SHADDA_MARK + VOWEL_MARK[v]);
    }
    expect(() => shadda('ya', 'fatha')).toThrow(RangeError);
    expect(() => shadda('alif', 'kasra')).toThrow(RangeError);
  });

  it('the overlay keeps the hamza and the letter in ink, the vowels and the shadda coloured', () => {
    for (const l of DOUBLING) for (const sh of SHADDAS) {
      const id = syllableId(l.id, sh);
      const { ink, hidden } = syllableOverlay(id);
      expect(hidden).toBe('');
      expect(ink).toBe(syllableBase(id));
      expect(ink).toBe(syllable('alif', shortOf(sh)).text.replace(/[ً-ْ]/g, '') + getLetter(l.id).char);
    }
  });

  it('Latin cards: « abba ibbi oubbou », a hyphen between two-letter sounds, all different', () => {
    expect(SHADDAS.map((sh) => latin(syllableId('ba', sh)))).toEqual(['abba', 'ibbi', 'oubbou']);
    expect(SHADDAS.map((sh) => latin(syllableId('nun', sh)))).toEqual(['anna', 'inni', 'ounnou']);
    expect(SHADDAS.map((sh) => latin(syllableId('shin', sh)))).toEqual(['ash-sha', 'ish-shi', 'oush-shou']);
    expect(latin(syllableId('mim', 'shadda-damma'))).toBe('oummou');
    for (const l of DOUBLING) {
      const marks = MARKS.filter((m) => canCarry(l.id, m));
      expect(marks.length).toBe(15);
      expect(new Set(marks.map((m) => latin(syllableId(l.id, m)))).size, l.id).toBe(15);
    }
  });

  it('a shadda is always shown beside the closed syllable on the same letter (« ab » or « abba »?)', () => {
    for (let seed = 0; seed < 30; seed++) for (const [u, marks] of S8_CONTRASTS.entries()) {
      for (const count of [2, 3, 4]) {
        const target = syllableId('lam', SHADDAS[u]);
        const c = syllableChoices({ target, contrast: 'vowel', vowels: marks, pool: [], count }, seededRandom(seed));
        expect(c).toContain(target);
        expect(c).toContain(syllableId('lam', SUKUNS[u]));
        expect(c.length).toBe(Math.min(count, marks.length));
      }
    }
  });

  it('a letter contrast never offers alif, waw or ya with a shadda', () => {
    for (let seed = 0; seed < 30; seed++) {
      const c = syllableChoices({ target: 'mim.shadda-fatha', contrast: 'letter', vowels: ['shadda-fatha'], pool: S4_GROUPS[3], count: 4 }, seededRandom(seed));
      expect(c.length).toBe(4);
      for (const id of c) expect(isSyllableId(id), id).toBe(true);
    }
  });

  it('are in the recording list (75 doubled letters), after the closed syllables', () => {
    const sections = recordingList();
    const s = sections[sections.length - 1];
    expect(s.title).toContain('Chadda');
    expect(sections[sections.length - 2].title).toContain('soukoun');
    expect(s.items.length).toBe(75);
    expect(s.items.map((u) => u.id)).toEqual(SUKUN_LETTER_IDS.flatMap((id) => SHORT_VOWELS.map((v) => `ar.shadda.${id}.${v}`)));
    expect(s.items.every((u) => u.lang === 'ar')).toBe(true);
  });
});

describe('section 8 — shadda', () => {
  it('is detailed after section 7: with fatha, kasra, damma, then the three mixed', () => {
    const ids = CURRICULUM.map((s) => s.id);
    expect(ids.indexOf(8)).toBe(ids.indexOf(7) + 1);
    expect(s8.detail).toBe('detailed');
    expect(s8.pedagogy).toBe('à valider');
    expect(s8.title).toBe('La chadda');
    expect(s8.units.map((u) => u.id)).toEqual(['s8-u1', 's8-u2', 's8-u3', 's8-u4']);
    expect(s8.units.map((u) => u.gate)).toEqual([['rule:shadda-fatha'], ['rule:shadda-kasra'], ['rule:shadda-damma'], SHADDAS.map(vowelSkill)]);
    for (const u of s8.units) {
      expect(u.rules).toEqual(u.gate);
      expect(u.letters).toEqual(SUKUN_LETTER_IDS);
    }
  });

  it('groups: the letters of section 7', () => {
    expect(S8_GROUPS.map((g) => g.length)).toEqual([6, 7, 7, 5]);
    expect(S8_GROUPS.flat()).toEqual(SUKUN_LETTER_IDS);
  });

  it('each shadda unit reads the 25 letters with it (one lesson per group, then a practice)', () => {
    SHADDAS.forEach((sh, u) => {
      const unit = getUnit(`s8-u${u + 1}`);
      expect(unit.lessons.map((l) => l.id)).toEqual([1, 2, 3, 4].map((g) => `s8-${sh}-${g}`).concat(`s8-u${u + 1}-practice`));
      const seen = new Set<string>();
      for (const l of unit.lessons) for (const e of l.exercises) {
        if (e.kind === 'discover-vowel') for (const s of e.pool ?? []) seen.add(s);
        if (l.kind === 'learn') expect(parseSyllable(e.target).vowel, e.target).toBe(sh);
        else expect(S8_CONTRASTS[u]).toContain(parseSyllable(e.target).vowel);
        seen.add(e.target);
      }
      expect([...seen].filter((s) => parseSyllable(s).vowel === sh).length).toBe(25);
    });
  });

  it('never asks alif, waw or ya with a shadda, in any lesson, card or level', () => {
    for (const l of s8Lessons) for (const level of ['petits', 'grands'] as const) for (let seed = 0; seed < 5; seed++) {
      for (const e of planLesson(l, level, seededRandom(seed))) {
        for (const id of [e.target, ...e.choices]) expect(SUKUN_LETTER_IDS, `${l.id} ${id}`).toContain(parseSyllable(id).letterId);
      }
    }
  });

  it('lesson ids are unique across the whole curriculum (they are stored in the progress)', () => {
    const ids = allLessons().map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(s8Lessons.length).toBe(18);
  });

  it('learn lessons: discover first, Petits 8 without reading, Grands 12 with 4 readings', () => {
    for (const l of s8Lessons) {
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

  it('choices only show marks of the unit (the shadda, its closed syllable, the shaddas met before)', () => {
    for (const l of s8Lessons) {
      const u = Number(l.unitId.slice(-1)) - 1;
      const allowed = u < 3 ? S8_CONTRASTS[u] : [...SHADDAS, ...SUKUNS];
      for (const level of ['petits', 'grands'] as const) for (let seed = 0; seed < 5; seed++) {
        for (const e of planLesson(l, level, seededRandom(seed))) {
          for (const c of e.choices) expect(allowed, `${e.id} ${c}`).toContain(parseSyllable(c).vowel);
        }
      }
    }
  });

  it('doubled against closed: most cards are one letter, and a shadda card set holds its closed syllable when the unit has it', () => {
    for (const unit of s8.units) {
      let same = 0;
      let total = 0;
      for (const l of unit.lessons) for (const e of planLesson(l, 'petits', seededRandom(3))) {
        if (!e.choices.length) continue;
        total++;
        const letters = new Set(e.choices.map((c) => parseSyllable(c).letterId));
        if (letters.size === 1) {
          same++;
          const { letterId, vowel } = parseSyllable(e.target);
          const told = unit.id === 's8-u4' ? SUKUNS : S8_CONTRASTS[Number(unit.id.slice(-1)) - 1];
          if (isShadda(vowel) && told.includes(partnerOf(vowel))) expect(e.choices, e.id).toContain(syllableId(letterId, partnerOf(vowel)));
        }
      }
      expect(same / total, unit.id).toBeGreaterThan(0.5);
    }
  });

  it('mixed lessons ask each of the three shaddas', () => {
    for (const l of getUnit('s8-u4').lessons) for (const level of ['petits', 'grands'] as const) {
      expect(new Set(exercisesFor(l, level).map((e) => parseSyllable(e.target).vowel)), `${l.id} ${level}`).toEqual(new Set(SHADDAS));
    }
  });

  it('reading cards (Grands) always have different Latin spellings', () => {
    for (const l of s8Lessons) for (let seed = 0; seed < 5; seed++) {
      for (const e of planLesson(l, 'grands', seededRandom(seed)).filter((x) => x.kind === 'read-syllable')) {
        expect(e.choices.length).toBeLessThanOrEqual(3);
        expect(new Set(e.choices.map(latin)).size, e.id).toBe(e.choices.length);
      }
    }
  });

  it('each shadda gate can be mastered by playing its unit', () => {
    SHADDAS.forEach((sh, u) => {
      const unit = getUnit(`s8-u${u + 1}`);
      const n = unit.lessons.flatMap((l) => exercisesFor(l, 'petits')).filter((e) => e.skills.includes(vowelSkill(sh))).length;
      expect(n, sh).toBeGreaterThanOrEqual(20);
    });
  });

  it('opens once the three closed syllables are mastered, then one shadda after the other', () => {
    const before = allLessons().filter((l) => !l.unitId.startsWith('s8-')).map((l) => l.id);
    let learner = emptyLearner();
    const master = (skill: string) => {
      for (let i = 0; i < 8; i++) learner = record(learner, skill, true, i);
    };
    for (const l of allLessons()) for (const e of l.exercises) for (const s of e.skills) if (!s.startsWith('rule:')) master(s);
    for (const m of [...SHORT_VOWELS, ...TANWINS, ...MADDS]) master(vowelSkill(m));
    const done = new Set(before);
    expect(pathState(done, learner).replay).toBe(true); // section 7 not mastered yet
    for (const sk of SUKUNS) master(vowelSkill(sk));
    expect(pathState(done, learner).current).toBe('s8-shadda-fatha-1');
    for (const l of getUnit('s8-u1').lessons) done.add(l.id);
    expect(pathState(done, learner).status.get('s8-shadda-kasra-1')).toBe('locked');
    master('rule:shadda-fatha');
    expect(pathState(done, learner).current).toBe('s8-shadda-kasra-1');
  });

  it('is listed in docs/CURRICULUM.md as detailed', () => {
    expect(renderCurriculumDoc()).toContain('## Section 8 — La chadda (détaillée, à valider)');
  });
});

describe('shadda in the lesson engine and screens', () => {
  it('discover names the shadda in French, then says the doubled letter', () => {
    const run = startLesson(getLesson('s8-shadda-fatha-1'), 'grands', emptyLearner(), 0, { rnd: seededRandom(4) });
    expect(run.steps.length).toBe(12);
    const d = run.steps.find((s) => s.kind === 'discover-vowel')!;
    expect(instructionFor(d).map((u) => u.id)).toEqual(['fr.vowel.shadda-fatha', 'ar.shadda.ba.fatha']);
    expect(contentFor(d).map((u) => u.id)).toEqual(['ar.shadda.ba.fatha']);
    const r = run.steps.find((s) => s.kind === 'read-syllable')!;
    expect(contentFor(r)).toEqual([]);
    expect(answerSpeech(r)).toEqual(syllableSpeech(r.target));
    for (const sh of SHADDAS) {
      expect(fr.voice[`vowel.${sh}`].length).toBeGreaterThan(0);
      expect(fr.lessonScreen.vowelName[sh].length).toBeGreaterThan(0);
      expect(fr.lessonScreen.vowelHint[sh].length).toBeGreaterThan(0);
    }
  });

  it('start screen and path show the doubled letters of the lesson', () => {
    const intro = lessonIntro(getLesson('s8-shadda-kasra-4'), 8);
    expect(intro.sectionId).toBe(8);
    expect(intro.isNew).toBe(true);
    expect(intro.syllables).toEqual(S8_GROUPS[3].slice(0, 4).map((x) => `${x}.shadda-kasra`));
    expect(lessonIntro(getLesson('s8-shadda-fatha-1'), 8).syllables?.[0]).toBe('ba.shadda-fatha');
    expect(nodeGlyph(getLesson('s8-shadda-damma-2'))).toEqual({ kind: 'syllable', syllableId: `${S8_GROUPS[1][0]}.shadda-damma` });
    expect(lessonIntro(getLesson('s8-mix-1'), 8).syllables).toEqual(SHADDAS.map((sh) => `ba.${sh}`));
  });

  it('« Écoute la chadda » on its discover screen', async () => {
    const { headingKey } = await import('../src/core/recognition');
    const step = (target: string) => ({ kind: 'discover-vowel' as const, target, skills: [] });
    expect(headingKey(step('ba.shadda-damma'), false)).toBe('discover-shadda');
    expect(headingKey(step('ba.sukun-damma'), false)).toBe('discover-sukun');
    expect(fr.lessonScreen.heading['discover-shadda']).toBe('Écoute la chadda');
    expect(fr.lessonIntro.kickerShadda).toBe('La chadda');
  });
});

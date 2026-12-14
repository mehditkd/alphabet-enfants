// A40e — section 6, the long vowels (natural madd only): syllables built from letters.ts + a short
// vowel + its madd letter (phrases.ts `madd`), same exercises and screens as sections 4–5. Never
// Quran text.
import { describe, expect, it } from 'vitest';
import { allLessons, CURRICULUM, exercisesFor, getLesson, getUnit, pathState, planLesson, S6_CONTRASTS, seededRandom } from '../src/core/curriculum';
import { renderCurriculumDoc } from '../src/core/curriculumDoc';
import { answerSpeech, contentFor, instructionFor, startLesson } from '../src/core/lesson';
import { lessonIntro } from '../src/core/lessonScreens';
import { getLetter, LETTERS } from '../src/core/letters';
import { emptyLearner, record } from '../src/core/mastery';
import { nodeGlyph } from '../src/core/path';
import { madd } from '../src/core/phrases';
import {
  isMadd, isShadda, isSukun, isSyllableId, isTanwin, MADDS, MARKS, SHADDAS, parseSyllable, S4_GROUPS, S6_GROUPS, shortOf, SHORT_VOWELS, syllableBase,
  syllableChoices, syllableId, syllableLatin, syllableOverlay, syllableSpeech, syllableText, SUKUNS, TANWINS, vowelSkill,
} from '../src/core/syllables';
import { fr } from '../src/i18n/fr';

const s6 = CURRICULUM.find((s) => s.id === 6)!;
const s6Lessons = s6.units.flatMap((u) => u.lessons);
const NOT_ALIF = LETTERS.filter((l) => l.id !== 'alif');
const MADD_LETTER = { 'madd-alif': 'ا', 'madd-ya': 'ي', 'madd-waw': 'و' } as const;
const ZWJ = '‍';
const latin = (id: string) => syllableLatin(id, fr.vowels.consonants, fr.vowels.sounds);

describe('madd syllables', () => {
  it('ids: "<letter>.<madd>", on every letter but alif', () => {
    expect(parseSyllable('ba.madd-ya')).toEqual({ letterId: 'ba', vowel: 'madd-ya' });
    for (const l of NOT_ALIF) for (const md of MADDS) expect(isSyllableId(syllableId(l.id, md))).toBe(true);
    for (const md of MADDS) expect(isSyllableId(syllableId('alif', md))).toBe(false);
    expect(isSyllableId('ba.madd')).toBe(false);
    expect(MARKS).toEqual([...SHORT_VOWELS, ...TANWINS, ...MADDS, ...SUKUNS, ...SHADDAS]); // A40f: then the closed syllables, A40g: the shaddas
    expect(MADDS.map(shortOf)).toEqual(SHORT_VOWELS);
    expect(MADDS.every(isMadd)).toBe(true);
    expect([...SHORT_VOWELS, ...TANWINS].some(isMadd)).toBe(false);
    expect(MADDS.some(isTanwin)).toBe(false);
  });

  it('are the madd recordings of phrases.ts (never typed text): short vowel, then the madd letter', () => {
    for (const l of NOT_ALIF) for (const md of MADDS) {
      const id = syllableId(l.id, md);
      expect(syllableSpeech(id)).toEqual(madd(l.id, shortOf(md)));
      expect(syllableSpeech(id).id).toBe(`ar.madd.${l.id}.${shortOf(md)}`);
      expect(syllableText(id)).toBe(syllableText(syllableId(l.id, shortOf(md))) + MADD_LETTER[md]);
    }
  });

  it('the overlay leaves the vowel AND the madd letter coloured, joined as in the whole syllable', () => {
    for (const l of NOT_ALIF) for (const md of MADDS) {
      const id = syllableId(l.id, md);
      const { ink, hidden } = syllableOverlay(id);
      // Same letters as the whole syllable, without the marks and without the joiners.
      expect((ink + hidden).replaceAll(ZWJ, '')).toBe(syllableBase(id));
      expect(ink.replaceAll(ZWJ, '')).toBe(getLetter(l.id).char);
      expect(hidden.replaceAll(ZWJ, '')).toBe(MADD_LETTER[md]);
      expect(ink.endsWith(ZWJ)).toBe(getLetter(l.id).joinsNext);
    }
    // Short vowels and tanwin are unchanged (A40c, A40d).
    expect(syllableOverlay('ba.kasra')).toEqual({ ink: 'ب', hidden: '' });
    expect(syllableOverlay('ba.fathatan')).toEqual({ ink: syllableBase('ba.fathatan'), hidden: '' });
  });

  it('Latin cards: « baa bii bouu », always different from the short and tanwin ones', () => {
    expect(MADDS.map((md) => latin(syllableId('ba', md)))).toEqual(['baa', 'bii', 'bouu']);
    for (const l of NOT_ALIF) expect(new Set(MARKS.filter((m) => !isSukun(m) && !isShadda(m)).map((m) => latin(syllableId(l.id, m)))).size).toBe(9);
  });

  it('a madd is always shown beside its own short vowel when both are told apart', () => {
    for (let seed = 0; seed < 30; seed++) for (const [u, marks] of S6_CONTRASTS.entries()) {
      for (const count of [2, 3, 4]) {
        const target = syllableId('mim', MADDS[u]);
        const c = syllableChoices({ target, contrast: 'vowel', vowels: marks, pool: [], count }, seededRandom(seed));
        expect(c).toContain(target);
        expect(c).toContain(syllableId('mim', SHORT_VOWELS[u]));
        expect(c.length).toBe(Math.min(count, marks.length));
      }
    }
  });

  it('a letter contrast never offers alif with a madd', () => {
    for (let seed = 0; seed < 30; seed++) {
      const c = syllableChoices({ target: 'ba.madd-alif', contrast: 'letter', vowels: ['madd-alif'], pool: S4_GROUPS[0], count: 4 }, seededRandom(seed));
      expect(c.length).toBe(4);
      for (const id of c) expect(isSyllableId(id), id).toBe(true);
    }
  });
});

describe('section 6 — long vowels', () => {
  it('is detailed after section 5: alif, ya, waw, then the three mixed', () => {
    const ids = CURRICULUM.map((s) => s.id);
    expect(ids.indexOf(6)).toBe(ids.indexOf(5) + 1);
    expect(s6.detail).toBe('detailed');
    expect(s6.pedagogy).toBe('à valider');
    expect(s6.units.map((u) => u.id)).toEqual(['s6-u1', 's6-u2', 's6-u3', 's6-u4']);
    expect(s6.units.map((u) => u.gate)).toEqual([['rule:madd-alif'], ['rule:madd-ya'], ['rule:madd-waw'], MADDS.map(vowelSkill)]);
    for (const u of s6.units) {
      expect(u.rules).toEqual(u.gate);
      expect(u.letters).not.toContain('alif');
      expect(u.letters.length).toBe(27);
    }
  });

  it('groups: the section 4 groups without alif', () => {
    expect(S6_GROUPS.map((g) => g.length)).toEqual([6, 7, 7, 7]);
    expect(S6_GROUPS.flat()).toEqual(NOT_ALIF.map((l) => l.id));
  });

  it('each madd unit reads the 27 letters with it (one lesson per group, then a practice)', () => {
    MADDS.forEach((md, u) => {
      const unit = getUnit(`s6-u${u + 1}`);
      expect(unit.lessons.map((l) => l.id)).toEqual([1, 2, 3, 4].map((g) => `s6-${md}-${g}`).concat(`s6-u${u + 1}-practice`));
      const seen = new Set<string>();
      for (const l of unit.lessons) for (const e of l.exercises) {
        if (e.kind === 'discover-vowel') for (const s of e.pool ?? []) seen.add(s);
        if (l.kind === 'learn') expect(parseSyllable(e.target).vowel, e.target).toBe(md);
        else expect(S6_CONTRASTS[u]).toContain(parseSyllable(e.target).vowel);
        seen.add(e.target);
      }
      expect([...seen].filter((s) => parseSyllable(s).vowel === md).length).toBe(27);
    });
  });

  it('never asks alif with a madd, in any lesson, card or level', () => {
    for (const l of s6Lessons) for (const level of ['petits', 'grands'] as const) for (let seed = 0; seed < 5; seed++) {
      for (const e of planLesson(l, level, seededRandom(seed))) {
        for (const id of [e.target, ...e.choices]) {
          const { letterId, vowel } = parseSyllable(id);
          if (isMadd(vowel)) expect(letterId, `${l.id} ${id}`).not.toBe('alif');
        }
      }
    }
  });

  it('lesson ids are unique across the whole curriculum (they are stored in the progress)', () => {
    const ids = allLessons().map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('learn lessons: discover first, Petits 8 without reading, Grands 12 with 4 readings', () => {
    for (const l of s6Lessons) {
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

  it('choices only show marks of the unit (the madd, its short vowel, the madds met before)', () => {
    for (const l of s6Lessons) {
      const u = Number(l.unitId.slice(-1)) - 1;
      const allowed = u < 3 ? S6_CONTRASTS[u] : [...MADDS, ...SHORT_VOWELS];
      for (const level of ['petits', 'grands'] as const) for (let seed = 0; seed < 5; seed++) {
        for (const e of planLesson(l, level, seededRandom(seed))) {
          for (const c of e.choices) expect(allowed, `${e.id} ${c}`).toContain(parseSyllable(c).vowel);
        }
      }
    }
  });

  it('long against short: most cards are one letter, and a madd card set holds its short vowel when the unit has it', () => {
    for (const unit of s6.units) {
      let same = 0;
      let total = 0;
      for (const l of unit.lessons) for (const e of planLesson(l, 'petits', seededRandom(3))) {
        if (!e.choices.length) continue;
        total++;
        const letters = new Set(e.choices.map((c) => parseSyllable(c).letterId));
        if (letters.size === 1) {
          same++;
          const { letterId, vowel } = parseSyllable(e.target);
          const told = unit.id === 's6-u4' ? SHORT_VOWELS : S6_CONTRASTS[Number(unit.id.slice(-1)) - 1];
          if (isMadd(vowel) && told.includes(shortOf(vowel))) expect(e.choices, e.id).toContain(syllableId(letterId, shortOf(vowel)));
        }
      }
      expect(same / total, unit.id).toBeGreaterThan(0.5);
    }
  });

  it('mixed lessons ask each of the three madds', () => {
    for (const l of getUnit('s6-u4').lessons) for (const level of ['petits', 'grands'] as const) {
      expect(new Set(exercisesFor(l, level).map((e) => parseSyllable(e.target).vowel)), `${l.id} ${level}`).toEqual(new Set(MADDS));
    }
  });

  it('reading cards (Grands) always have different Latin spellings', () => {
    for (const l of s6Lessons) for (let seed = 0; seed < 5; seed++) {
      for (const e of planLesson(l, 'grands', seededRandom(seed)).filter((x) => x.kind === 'read-syllable')) {
        expect(e.choices.length).toBeLessThanOrEqual(3);
        expect(new Set(e.choices.map(latin)).size, e.id).toBe(e.choices.length);
      }
    }
  });

  it('each madd gate can be mastered by playing its unit', () => {
    MADDS.forEach((md, u) => {
      const unit = getUnit(`s6-u${u + 1}`);
      const n = unit.lessons.flatMap((l) => exercisesFor(l, 'petits')).filter((e) => e.skills.includes(vowelSkill(md))).length;
      expect(n, md).toBeGreaterThanOrEqual(20);
    });
  });

  it('opens once the three tanwins are mastered, then one madd after the other', () => {
    const before = allLessons().filter((l) => !l.unitId.startsWith('s6-')).map((l) => l.id);
    let learner = emptyLearner();
    const master = (skill: string) => {
      for (let i = 0; i < 8; i++) learner = record(learner, skill, true, i);
    };
    for (const l of allLessons()) for (const e of l.exercises) for (const s of e.skills) if (!s.startsWith('rule:')) master(s);
    for (const v of SHORT_VOWELS) master(vowelSkill(v));
    const done = new Set(before);
    expect(pathState(done, learner).replay).toBe(true); // section 5 not mastered yet
    for (const tw of TANWINS) master(vowelSkill(tw));
    expect(pathState(done, learner).current).toBe('s6-madd-alif-1');
    for (const l of getUnit('s6-u1').lessons) done.add(l.id);
    expect(pathState(done, learner).status.get('s6-madd-ya-1')).toBe('locked');
    master('rule:madd-alif');
    expect(pathState(done, learner).current).toBe('s6-madd-ya-1');
  });

  it('is listed in docs/CURRICULUM.md as detailed', () => {
    expect(renderCurriculumDoc()).toContain('## Section 6 — Les voyelles longues (détaillée, à valider)');
  });
});

describe('madd in the lesson engine and screens', () => {
  it('discover names the madd in French, then says the syllable', () => {
    const run = startLesson(getLesson('s6-madd-waw-1'), 'grands', emptyLearner(), 0, { rnd: seededRandom(4) });
    expect(run.steps.length).toBe(12);
    const d = run.steps.find((s) => s.kind === 'discover-vowel')!;
    expect(instructionFor(d).map((u) => u.id)).toEqual(['fr.vowel.madd-waw', 'ar.madd.ba.damma']);
    expect(contentFor(d).map((u) => u.id)).toEqual(['ar.madd.ba.damma']);
    const r = run.steps.find((s) => s.kind === 'read-syllable')!;
    expect(contentFor(r)).toEqual([]);
    expect(answerSpeech(r)).toEqual(syllableSpeech(r.target));
    for (const md of MADDS) {
      expect(fr.voice[`vowel.${md}`].length).toBeGreaterThan(0);
      expect(fr.lessonScreen.vowelName[md].length).toBeGreaterThan(0);
      expect(fr.lessonScreen.vowelHint[md].length).toBeGreaterThan(0);
    }
  });

  it('start screen and path show the madd syllables of the lesson', () => {
    const intro = lessonIntro(getLesson('s6-madd-ya-2'), 8);
    expect(intro.sectionId).toBe(6);
    expect(intro.isNew).toBe(true);
    expect(intro.syllables).toEqual(S6_GROUPS[1].slice(0, 4).map((x) => `${x}.madd-ya`));
    expect(lessonIntro(getLesson('s6-madd-alif-1'), 8).syllables?.[0]).toBe('ba.madd-alif');
    expect(nodeGlyph(getLesson('s6-madd-ya-2'))).toEqual({ kind: 'syllable', syllableId: `${S6_GROUPS[1][0]}.madd-ya` });
    expect(lessonIntro(getLesson('s6-mix-1'), 8).syllables).toEqual(MADDS.map((md) => `ba.${md}`));
  });

  it('« Écoute le son long » on its discover screen', async () => {
    const { headingKey } = await import('../src/core/recognition');
    const step = (target: string) => ({ kind: 'discover-vowel' as const, target, skills: [] });
    expect(headingKey(step('ba.madd-alif'), false)).toBe('discover-madd');
    expect(headingKey(step('ba.fathatan'), false)).toBe('discover-tanwin');
    expect(headingKey(step('ba.fatha'), false)).toBe('discover-vowel');
    expect(fr.lessonScreen.heading['discover-madd']).toBe('Écoute le son long');
  });
});

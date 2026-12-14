// A40d — section 5, the tanwin: syllables built from letters.ts + a tanwin (phrases.ts `tanwin`),
// same exercises and screens as the short vowels (A40c). Never Quran text.
import { describe, expect, it } from 'vitest';
import { allLessons, CURRICULUM, exercisesFor, getLesson, getUnit, pathState, planLesson, S5_CONTRASTS, seededRandom } from '../src/core/curriculum';
import { renderCurriculumDoc } from '../src/core/curriculumDoc';
import { answerSpeech, contentFor, instructionFor, startLesson } from '../src/core/lesson';
import { lessonIntro } from '../src/core/lessonScreens';
import { LETTERS } from '../src/core/letters';
import { emptyLearner, record } from '../src/core/mastery';
import { nodeGlyph } from '../src/core/path';
import { tanwin } from '../src/core/phrases';
import {
  isSyllableId, isTanwin, MARKS, parseSyllable, S4_GROUPS, shortOf, SHORT_VOWELS, syllableBase, syllableChoices, syllableId,
  syllableLatin, syllableSpeech, syllableText, TANWINS, vowelSkill,
} from '../src/core/syllables';
import { fr } from '../src/i18n/fr';

const s5 = CURRICULUM.find((s) => s.id === 5)!;
const s5Lessons = s5.units.flatMap((u) => u.lessons);
const TANWIN_CHARS = { fathatan: 'ً', kasratan: 'ٍ', dammatan: 'ٌ' };
const ALIF = 'ا';
const latin = (id: string) => syllableLatin(id, fr.vowels.consonants, fr.vowels.sounds);

describe('tanwin syllables', () => {
  it('ids: "<letter>.<tanwin>", on every letter', () => {
    expect(parseSyllable('ba.fathatan')).toEqual({ letterId: 'ba', vowel: 'fathatan' });
    for (const l of LETTERS) for (const tw of TANWINS) expect(isSyllableId(syllableId(l.id, tw))).toBe(true);
    for (const bad of ['ba.tanwin', 'ba.fathatan.x', 'xx.kasratan']) expect(isSyllableId(bad)).toBe(false);
    expect(MARKS.slice(0, 6)).toEqual([...SHORT_VOWELS, ...TANWINS]); // then the madds (A40e)
    expect(TANWINS.map(shortOf)).toEqual(SHORT_VOWELS);
    expect(SHORT_VOWELS.map(shortOf)).toEqual(SHORT_VOWELS);
    expect(SHORT_VOWELS.some(isTanwin)).toBe(false);
  });

  it('are the tanwin recordings of phrases.ts (one per letter and tanwin, never typed text)', () => {
    for (const l of LETTERS) for (const tw of TANWINS) {
      const id = syllableId(l.id, tw);
      expect(syllableSpeech(id)).toEqual(tanwin(l.id, tw));
      expect(syllableSpeech(id).id).toBe(`ar.tanwin.${l.id}.${tw}`);
      expect(syllableText(id)).toContain(TANWIN_CHARS[tw]);
    }
  });

  it('the base hides only the mark: tanwin fath keeps its alif support so the letters join the same', () => {
    for (const l of LETTERS) for (const tw of TANWINS) {
      const id = syllableId(l.id, tw);
      const base = syllableBase(id);
      expect(base).not.toMatch(/[ً-ْ]/);
      expect(syllableText(id).replace(TANWIN_CHARS[tw], '')).toBe(base);
      if (tw === 'fathatan' && l.id !== 'alif') expect(base).toBe(l.char + ALIF);
    }
    // Short vowels are unchanged (A40c).
    expect(syllableBase('ba.kasra')).toBe('ب');
  });

  it('Latin cards: « bane bine boune », never a French nasal « an / in »', () => {
    expect(['ba.fathatan', 'ba.kasratan', 'ba.dammatan'].map(latin)).toEqual(['bane', 'bine', 'boune']);
    for (const l of LETTERS) expect(new Set([...SHORT_VOWELS, ...TANWINS].map((m) => latin(syllableId(l.id, m)))).size).toBe(6);
  });

  it('a tanwin is always shown beside its own short vowel when both are told apart', () => {
    for (let seed = 0; seed < 30; seed++) for (const [u, marks] of S5_CONTRASTS.entries()) {
      for (const count of [2, 3, 4]) {
        const target = syllableId('mim', TANWINS[u]);
        const c = syllableChoices({ target, contrast: 'vowel', vowels: marks, pool: [], count }, seededRandom(seed));
        expect(c).toContain(target);
        expect(c).toContain(syllableId('mim', SHORT_VOWELS[u]));
        expect(c.length).toBe(Math.min(count, marks.length));
        for (const id of c) expect(parseSyllable(id).letterId).toBe('mim');
      }
    }
  });
});

describe('section 5 — tanwin', () => {
  it('is detailed after section 4: fath, kasr, damm, then the three mixed', () => {
    expect(CURRICULUM.map((s) => s.id).indexOf(5)).toBe(CURRICULUM.map((s) => s.id).indexOf(4) + 1);
    expect(s5.detail).toBe('detailed');
    expect(s5.pedagogy).toBe('à valider');
    expect(s5.units.map((u) => u.id)).toEqual(['s5-u1', 's5-u2', 's5-u3', 's5-u4']);
    expect(s5.units.map((u) => u.gate)).toEqual([['rule:fathatan'], ['rule:kasratan'], ['rule:dammatan'], TANWINS.map(vowelSkill)]);
    for (const u of s5.units) expect(u.rules).toEqual(u.gate);
  });

  it('each tanwin unit reads all 28 letters with it (one lesson per group, then a practice)', () => {
    TANWINS.forEach((tw, u) => {
      const unit = getUnit(`s5-u${u + 1}`);
      expect(unit.lessons.map((l) => l.id)).toEqual([1, 2, 3, 4].map((g) => `s5-${tw}-${g}`).concat(`s5-u${u + 1}-practice`));
      const seen = new Set<string>();
      for (const l of unit.lessons) for (const e of l.exercises) {
        if (e.kind === 'discover-vowel') for (const s of e.pool ?? []) seen.add(s);
        if (l.kind === 'learn') expect(parseSyllable(e.target).vowel, e.target).toBe(tw);
        else expect(S5_CONTRASTS[u]).toContain(parseSyllable(e.target).vowel);
        seen.add(e.target);
      }
      expect([...seen].filter((s) => parseSyllable(s).vowel === tw).length).toBe(28);
    });
  });

  it('lesson ids are unique across the whole curriculum (they are stored in the progress)', () => {
    const ids = allLessons().map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('learn lessons: discover first, Petits 8 without reading, Grands 12 with 4 readings', () => {
    for (const l of s5Lessons) {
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

  it('choices only show marks of the unit (the tanwin, its vowel, the tanwins met before)', () => {
    for (const l of s5Lessons) {
      const u = Number(l.unitId.slice(-1)) - 1;
      const allowed = u < 3 ? S5_CONTRASTS[u] : TANWINS;
      for (const level of ['petits', 'grands'] as const) for (let seed = 0; seed < 5; seed++) {
        for (const e of planLesson(l, level, seededRandom(seed))) {
          for (const c of e.choices) expect(allowed, `${e.id} ${c}`).toContain(parseSyllable(c).vowel);
        }
      }
    }
  });

  it('mostly tells marks apart on one letter, and the tanwin against its short vowel', () => {
    for (const unit of s5.units) {
      let same = 0;
      let total = 0;
      for (const l of unit.lessons) for (const e of planLesson(l, 'petits', seededRandom(3))) {
        if (!e.choices.length) continue;
        total++;
        if (new Set(e.choices.map((c) => parseSyllable(c).letterId)).size === 1) same++;
      }
      expect(same / total, unit.id).toBeGreaterThan(0.5);
    }
  });

  it('mixed lessons ask each of the three tanwins', () => {
    for (const l of getUnit('s5-u4').lessons) for (const level of ['petits', 'grands'] as const) {
      expect(new Set(exercisesFor(l, level).map((e) => parseSyllable(e.target).vowel)), `${l.id} ${level}`).toEqual(new Set(TANWINS));
    }
  });

  it('reading cards (Grands) always have different Latin spellings', () => {
    for (const l of s5Lessons) for (let seed = 0; seed < 5; seed++) {
      for (const e of planLesson(l, 'grands', seededRandom(seed)).filter((x) => x.kind === 'read-syllable')) {
        expect(e.choices.length).toBeLessThanOrEqual(3);
        expect(new Set(e.choices.map(latin)).size, e.id).toBe(e.choices.length);
      }
    }
  });

  it('each tanwin gate can be mastered by playing its unit', () => {
    TANWINS.forEach((tw, u) => {
      const unit = getUnit(`s5-u${u + 1}`);
      const n = unit.lessons.flatMap((l) => exercisesFor(l, 'petits')).filter((e) => e.skills.includes(vowelSkill(tw))).length;
      expect(n, tw).toBeGreaterThanOrEqual(20);
    });
  });

  it('opens once the three short vowels are mastered, then one tanwin after the other', () => {
    const before = allLessons().filter((l) => !l.unitId.startsWith('s5-')).map((l) => l.id);
    let learner = emptyLearner();
    const master = (skill: string) => {
      for (let i = 0; i < 8; i++) learner = record(learner, skill, true, i);
    };
    for (const l of allLessons()) for (const e of l.exercises) for (const s of e.skills) if (!s.startsWith('rule:')) master(s);
    const done = new Set(before);
    expect(pathState(done, learner).replay).toBe(true); // section 4 not mastered yet
    for (const v of SHORT_VOWELS) master(vowelSkill(v));
    expect(pathState(done, learner).current).toBe('s5-fathatan-1');
    for (const l of getUnit('s5-u1').lessons) done.add(l.id);
    expect(pathState(done, learner).status.get('s5-kasratan-1')).toBe('locked');
    master('rule:fathatan');
    expect(pathState(done, learner).current).toBe('s5-kasratan-1');
  });

  it('is listed in docs/CURRICULUM.md as detailed', () => {
    expect(renderCurriculumDoc()).toContain('## Section 5 — Le tanwin (détaillée, à valider)');
  });
});

describe('tanwin in the lesson engine and screens', () => {
  it('discover names the tanwin in French (not its sound), then says the syllable', () => {
    const run = startLesson(getLesson('s5-fathatan-1'), 'grands', emptyLearner(), 0, { rnd: seededRandom(4) });
    expect(run.steps.length).toBe(12);
    const d = run.steps.find((s) => s.kind === 'discover-vowel')!;
    expect(instructionFor(d).map((u) => u.id)).toEqual(['fr.vowel.fathatan', 'ar.tanwin.ba.fathatan']);
    expect(contentFor(d).map((u) => u.id)).toEqual(['ar.tanwin.ba.fathatan']);
    const r = run.steps.find((s) => s.kind === 'read-syllable')!;
    expect(contentFor(r)).toEqual([]);
    expect(answerSpeech(r)).toEqual(syllableSpeech(r.target));
    for (const tw of TANWINS) {
      expect(fr.voice[`vowel.${tw}`].length).toBeGreaterThan(0);
      expect(fr.lessonScreen.vowelName[tw].length).toBeGreaterThan(0);
      expect(fr.lessonScreen.vowelHint[tw].length).toBeGreaterThan(0);
    }
  });

  it('start screen and path show the tanwin syllables of the lesson', () => {
    const intro = lessonIntro(getLesson('s5-dammatan-2'), 8);
    expect(intro.sectionId).toBe(5);
    expect(intro.isNew).toBe(true);
    expect(intro.syllables).toEqual(S4_GROUPS[1].slice(0, 4).map((x) => `${x}.dammatan`));
    expect(lessonIntro(getLesson('s5-kasratan-1'), 8).syllables?.[0]).toBe('ba.kasratan');
    expect(nodeGlyph(getLesson('s5-dammatan-2'))).toEqual({ kind: 'syllable', syllableId: `${S4_GROUPS[1][0]}.dammatan` });
    expect(lessonIntro(getLesson('s5-mix-1'), 8).syllables).toEqual(TANWINS.map((tw) => `alif.${tw}`));
  });
});

describe('tanwin heading', () => {
  it('« Écoute le tanwin » on its discover screen, « Écoute la voyelle » for a short vowel', async () => {
    const { headingKey } = await import('../src/core/recognition');
    const step = (target: string) => ({ kind: 'discover-vowel' as const, target, skills: [] });
    expect(headingKey(step('ba.fathatan'), false)).toBe('discover-tanwin');
    expect(headingKey(step('ba.fatha'), false)).toBe('discover-vowel');
    expect(fr.lessonScreen.heading['discover-tanwin']).toBe('Écoute le tanwin');
  });
});

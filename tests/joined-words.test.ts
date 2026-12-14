// A40a — section 2: letters inside a chain of joined letters, and joined forms to write.
import { describe, expect, it } from 'vitest';
import { allLessons, CURRICULUM, exercisesFor, getLesson, planLesson, seededRandom } from '../src/core/curriculum';
import { isClearChain, positionIn, wordFor, wordParts, wordText, ZWJ, type JoinedPosition } from '../src/core/joinedWords';
import { instructionFor, startLesson, SUPPORTED_KINDS, type Step } from '../src/core/lesson';
import { getLetter, LETTERS } from '../src/core/letters';
import { emptyLearner } from '../src/core/mastery';
import { formsStrip, headingKey } from '../src/core/recognition';
import { hasTemplate } from '../src/core/strokes';
import { startTrace } from '../src/core/tracing';
import { fr } from '../src/i18n/fr';

const ch = (id: string) => getLetter(id).char;
const s2Lessons = CURRICULUM.find((s) => s.id === 2)!.units.flatMap((u) => u.lessons);
const s2Exercises = s2Lessons.flatMap((l) => l.exercises);

describe('positionIn', () => {
  it('follows how letters join their neighbours', () => {
    expect(positionIn(['ba', 'mim', 'sin'], 0)).toBe('initial');
    expect(positionIn(['ba', 'mim', 'sin'], 1)).toBe('medial');
    expect(positionIn(['ba', 'mim', 'sin'], 2)).toBe('final');
  });

  it('a letter after ا د ذ ر ز و starts again (alone or initial)', () => {
    expect(positionIn(['ba', 'alif', 'ba'], 1)).toBe('final');
    expect(positionIn(['ba', 'alif', 'ba'], 2)).toBe('isolated');
    expect(positionIn(['dal', 'mim', 'sin'], 1)).toBe('initial');
    expect(positionIn(['nun', 'waw', 'ra'], 2)).toBe('isolated');
  });

  it('rejects a place outside the chain', () => {
    expect(() => positionIn(['ba'], 1)).toThrow(RangeError);
    expect(() => positionIn(['ba'], -1)).toThrow(RangeError);
  });
});

describe('wordParts', () => {
  it('puts a joiner on both sides of every cut between joined letters', () => {
    expect(wordParts(['sin', 'ba', 'mim'], 1)).toEqual({
      before: ch('sin') + ZWJ,
      target: ZWJ + ch('ba') + ZWJ,
      after: ZWJ + ch('mim'),
    });
    expect(wordParts(['ba', 'sin', 'mim'], 0)).toEqual({ before: '', target: ch('ba') + ZWJ, after: ZWJ + ch('sin') + ch('mim') });
    expect(wordParts(['mim', 'nun', 'dal'], 2)).toEqual({ before: ch('mim') + ch('nun') + ZWJ, target: ZWJ + ch('dal'), after: '' });
  });

  it('adds no joiner where letters are not attached', () => {
    expect(wordParts(['ba', 'alif', 'ba'], 2)).toEqual({ before: ch('ba') + ch('alif'), target: ch('ba'), after: '' });
  });

  it('without the joiners, the parts give back the word', () => {
    for (const [w, i] of [[['qaf', 'lam', 'mim'], 1], [['ba', 'ya', 'ta'], 2], [['nun', 'waw', 'ra'], 0]] as const) {
      const p = wordParts(w, i);
      expect((p.before + p.target + p.after).split(ZWJ).join('')).toBe(wordText(w));
    }
  });
});

describe('wordFor', () => {
  const cases = LETTERS.flatMap((l) =>
    (l.joinsNext ? (['initial', 'medial', 'final'] as JoinedPosition[]) : (['final'] as JoinedPosition[])).map((p) => [l.id, p] as const));

  it('builds a joined 3-letter chain with the letter at the asked place, for every letter', () => {
    expect(cases.length).toBe(22 * 3 + 6);
    for (const [id, pos] of cases) {
      for (const variant of [0, 1, 2]) {
        const w = wordFor(id, pos, variant);
        expect(w.letters.length).toBe(3);
        expect(w.letters[w.index]).toBe(id);
        expect(positionIn(w.letters, w.index), `${id} ${pos}`).toBe(pos);
        expect(isClearChain(w.letters)).toBe(true);
        // The only letter of its shape: nothing else in the chain looks like it.
        const others = w.letters.filter((_, i) => i !== w.index);
        for (const o of others) expect(getLetter(o).family, `${id} ${pos}: ${o}`).not.toBe(getLetter(id).family);
        // In one piece: every letter but the last joins the next one.
        for (const o of w.letters.slice(0, -1)) expect(getLetter(o).joinsNext).toBe(true);
      }
    }
  });

  it('always gives the same chain for the same letter and place', () => {
    expect(wordFor('ba', 'medial')).toEqual(wordFor('ba', 'medial'));
  });

  it('refuses a joined start for a letter that never joins the next one', () => {
    expect(() => wordFor('dal', 'initial')).toThrow(RangeError);
    expect(() => wordFor('waw', 'medial')).toThrow(RangeError);
  });

  it('isClearChain refuses the lam-alif ligature and a letter twice in a row', () => {
    expect(isClearChain(['lam', 'alif'])).toBe(false);
    expect(isClearChain(['ba', 'ba', 'mim'])).toBe(false);
    expect(isClearChain(['alif', 'lam', 'mim'])).toBe(true);
  });
});

describe('section 2 lessons (A40a)', () => {
  const formsLessons = s2Lessons.filter((l) => l.id.startsWith('s2-forms-'));

  it('every forms lesson finds the letter in a chain and writes a joined form, Petits included', () => {
    for (const l of formsLessons) {
      const petits = exercisesFor(l, 'petits');
      expect(petits.some((e) => e.kind === 'find-in-word'), l.id).toBe(true);
      expect(petits.some((e) => e.kind === 'trace' && e.position), l.id).toBe(true);
      expect(petits.length, l.id).toBeLessThanOrEqual(8);
      expect(exercisesFor(l, 'grands').length, l.id).toBeLessThanOrEqual(12);
    }
  });

  it('every practice lesson of the forms units mixes forms, chains and writing for Petits', () => {
    for (const l of s2Lessons.filter((x) => x.id.endsWith('-practice'))) {
      const kinds = new Set(exercisesFor(l, 'petits').map((e) => e.kind));
      expect(kinds.has('match-forms'), l.id).toBe(true);
      expect(kinds.has('find-in-word'), l.id).toBe(true);
      expect(kinds.has('trace'), l.id).toBe(true);
    }
  });

  it('find-in-word exercises are consistent: target coloured at its place, forms skill', () => {
    const found = s2Exercises.filter((e) => e.kind === 'find-in-word');
    expect(found.length).toBeGreaterThan(60);
    for (const e of found) {
      expect(e.letters![e.index!]).toBe(e.target);
      expect(positionIn(e.letters!, e.index!)).toBe(e.position);
      expect(e.skills).toEqual([`${e.target}:forms`]);
    }
  });

  it('every joined form to write has its tracing template (A13b)', () => {
    const traces = s2Exercises.filter((e) => e.kind === 'trace');
    expect(traces.length).toBeGreaterThan(40);
    for (const e of traces) {
      expect(e.position, e.target).toBeDefined();
      expect(hasTemplate(e.target, e.position), `${e.target} ${e.position}`).toBe(true);
      expect(() => startTrace(e.target, e.position)).not.toThrow();
      if (!getLetter(e.target).joinsNext) expect(e.position).toBe('final');
    }
  });

  it('assemble lessons give Petits only exercises the screen can show', () => {
    for (const l of s2Lessons.filter((x) => x.id.startsWith('s2-assemble-'))) {
      const petits = exercisesFor(l, 'petits');
      expect(petits.every((e) => SUPPORTED_KINDS.has(e.kind)), l.id).toBe(true);
      expect(petits.filter((e) => e.kind === 'find-in-word').length, l.id).toBeGreaterThanOrEqual(3);
    }
  });

  it('sections 1 tracing stays on the isolated form', () => {
    for (const l of allLessons().filter((x) => x.unitId.startsWith('s1-'))) {
      for (const e of l.exercises.filter((x) => x.kind === 'trace')) expect(e.position).toBeUndefined();
    }
  });
});

describe('lesson engine with find-in-word', () => {
  const lesson = getLesson('s2-forms-ba');

  it('is played (supported), with isolated letters as choices', () => {
    expect(SUPPORTED_KINDS.has('find-in-word')).toBe(true);
    const run = startLesson(lesson, 'grands', emptyLearner(), 0, { rnd: seededRandom(5) });
    const step = run.steps.find((s) => s.kind === 'find-in-word') as Step;
    expect(step).toBeDefined();
    expect(step.choices).toContain('ba');
    expect(step.choices.length).toBe(4);
    expect(run.steps.some((s) => s.kind === 'trace' && s.position === 'initial')).toBe(true);
  });

  it('keeps the coloured letter as the answer (never switched to another card)', () => {
    for (let seed = 0; seed < 20; seed++) {
      for (const p of planLesson(lesson, 'petits', seededRandom(seed))) {
        if (p.kind === 'find-in-word') expect(p.target).toBe(p.letters![p.index!]);
      }
    }
  });

  it('has its own instruction, heading and result forms', () => {
    const step = startLesson(lesson, 'petits', emptyLearner(), 0, { rnd: seededRandom(1) }).steps.find((s) => s.kind === 'find-in-word')!;
    const said = instructionFor(step);
    expect(said.map((u) => u.text)).toEqual([fr.voice['instr.letter_in_word']]);
    expect(fr.lessonScreen.heading[headingKey(step, false)]).toBe('Quelle est la lettre en couleur ?');
    expect(formsStrip('ba', step.position!).filter((f) => f.asked).map((f) => f.pos)).toEqual([step.position]);
  });
});

describe('start screen of a forms lesson (A40a)', () => {
  it('shows the forms of the letter, not « new letters »', async () => {
    const { lessonIntro } = await import('../src/core/lessonScreens');
    const intro = lessonIntro(getLesson('s2-forms-ba'), 7);
    expect(intro.letters).toEqual(['ba']);
    expect(intro.isNew).toBe(false);
    expect(intro.forms).toEqual(formsStrip('ba', 'isolated').map((f) => f.text));
    expect(lessonIntro(getLesson('s2-forms-dal'), 7).forms).toHaveLength(2);
    expect(lessonIntro(getLesson('s1-learn-ba'), 7).forms).toBeUndefined();
  });
});

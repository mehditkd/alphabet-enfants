import { describe, expect, it } from 'vitest';
import { LETTERS, form, getLetter, confusables } from '../src/core/letters';
import { emptyLearner, record, isMastered, pickPractice, topConfusions, skill } from '../src/core/mastery';
import { scoreTrace, resample, type Template, type Stroke } from '../src/core/trace';

describe('letters', () => {
  it('has the 28 letters with unique ids and chars', () => {
    expect(LETTERS.length).toBe(28);
    expect(new Set(LETTERS.map((l) => l.id)).size).toBe(28);
    expect(new Set(LETTERS.map((l) => l.char)).size).toBe(28);
  });
  it('has French names written only with Latin letters, all different', () => {
    // Latin letters (incl. accented ones such as Ṭ or Ḥ) and the ʿ of ʿAyn only:
    // catches look-alike characters from other scripts (e.g. Cyrillic "а").
    for (const l of LETTERS) {
      expect(l.nameFr, l.id).toMatch(/^[\p{Script=Latin}\u02BF]+$/u);
      expect(l.nameFr.normalize('NFC'), l.id).toBe(l.nameFr);
    }
    // Two letters must never be shown to the child with the same name.
    expect(new Set(LETTERS.map((l) => l.nameFr)).size).toBe(28);
  });
  it('builds joined forms, and the 6 non-joining letters stay open on the left', () => {
    expect(form(getLetter('ba'), 'initial')).toBe('بـ');
    expect(form(getLetter('ba'), 'medial')).toBe('ـبـ');
    expect(form(getLetter('dal'), 'initial')).toBe('د');
    expect(form(getLetter('dal'), 'medial')).toBe('ـد');
    expect(LETTERS.filter((l) => !l.joinsNext).map((l) => l.char).join('')).toBe('ادذرزو');
  });
  it('knows confusable letters', () => {
    expect(confusables('ba').map((l) => l.id)).toEqual(['ta', 'tha', 'nun', 'ya']);
  });
});

describe('mastery', () => {
  it('reaches mastery after repeated success and drops after errors', () => {
    let l = emptyLearner();
    for (let i = 0; i < 6; i++) l = record(l, 'ba:recognize', true, i);
    expect(isMastered(l, 'ba:recognize')).toBe(true);
    const before = skill(l, 'ba:recognize').p;
    l = record(l, 'ba:recognize', false, 10, 'ta', 'ba');
    expect(skill(l, 'ba:recognize').p).toBeLessThan(before);
    expect(skill(l, 'ba:recognize').streak).toBe(0);
  });
  it('tracks confusions', () => {
    let l = emptyLearner();
    l = record(l, 'ba:recognize', false, 0, 'ta', 'ba');
    l = record(l, 'ba:recognize', false, 1, 'ta', 'ba');
    l = record(l, 'ba:recognize', false, 2, 'tha', 'ba');
    expect(topConfusions(l, 'ba')).toEqual(['ta', 'tha']);
  });
  it('practises overdue then weak skills', () => {
    let l = emptyLearner();
    for (let i = 0; i < 6; i++) l = record(l, 'alif:recognize', true, 0);
    l = record(l, 'ba:recognize', false, 0);
    const later = 100 * 86_400_000;
    expect(pickPractice(l, ['alif:recognize', 'ba:recognize', 'ta:recognize'], later)[0]).toBe('ba:recognize');
    expect(pickPractice(l, ['alif:recognize', 'ta:recognize'], 0)).toEqual(['ta:recognize']);
  });
});

describe('trace', () => {
  // Synthetic template: a right-to-left horizontal stroke, then a dot below (shape of ب).
  const tpl: Template = {
    letterId: 'ba', form: 'isolated',
    strokes: [[[0.8, 0.5], [0.5, 0.55], [0.2, 0.5]], [[0.5, 0.75]]],
  };
  const jitter = (s: Stroke, k: number): Stroke => resample(s).map(([x, y], i) => [x + Math.sin(i + k) * 0.02, y + Math.cos(i * k) * 0.02]);

  it('accepts a good drawing', () => {
    const r = scoreTrace(tpl, [jitter(tpl.strokes[0], 1), [[0.52, 0.74]]]);
    expect(r.ok).toBe(true);
    expect(r.feedback).toBe('great');
  });
  it('detects a left-to-right stroke', () => {
    const r = scoreTrace(tpl, [[...tpl.strokes[0]].reverse(), [[0.5, 0.75]]]);
    expect(r.feedback).toBe('wrong-direction');
    expect(r.ok).toBe(false);
  });
  it('detects a missing dot and wrong order', () => {
    expect(scoreTrace(tpl, [tpl.strokes[0]]).feedback).toBe('missing-stroke');
    expect(scoreTrace(tpl, [[[0.5, 0.75]], tpl.strokes[0]]).feedback).toBe('wrong-order');
  });
  it('rejects a scribble', () => {
    const r = scoreTrace(tpl, [[[0.1, 0.1], [0.9, 0.9], [0.1, 0.9]], [[0.9, 0.1]]]);
    expect(r.ok).toBe(false);
  });
});

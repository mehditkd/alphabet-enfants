import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { allLessons, planLesson, seededRandom } from '../src/core/curriculum';
import { LETTERS, confusables, getLetter } from '../src/core/letters';
import { emptyLearner, record, type Learner } from '../src/core/mastery';
import {
  canContinue,
  CLUE_FADE,
  colourDots,
  DISCOVER_TOUCHES,
  dotsHint,
  dotsKey,
  dotsOf,
  formsStrip,
  hasDots,
  headingKey,
  showDotsClue,
  skeletonOf,
} from '../src/core/recognition';
import { fr } from '../src/i18n/fr';

const step = (kind: 'find-by-dots' | 'listen-tap' | 'discover', target: string, retry = 0) => ({
  kind,
  target,
  retry,
  skills: kind === 'discover' ? [] : [`${target}:recognize`],
});

/** A learner who answered `n` right on this skill. */
function knows(id: string, n: number): Learner {
  let l = emptyLearner();
  for (let i = 0; i < n; i++) l = record(l, `${id}:recognize`, true, 1000 + i);
  return l;
}

describe('skeletons (dotless bodies)', () => {
  it('exists exactly for the letters with dots', () => {
    for (const l of LETTERS) expect(hasDots(l.id), l.id).toBe(l.dots > 0);
  });

  it('is one Arabic letter, different from the letter itself', () => {
    for (const l of LETTERS.filter((x) => x.dots > 0)) {
      const s = skeletonOf(l.id)!;
      expect([...s]).toHaveLength(1);
      expect(s).not.toBe(l.char);
      const cp = s.codePointAt(0)!;
      expect(cp >= 0x0600 && cp <= 0x06ff, l.id).toBe(true);
    }
  });

  it('is shared by letters of a family with the same body', () => {
    expect(skeletonOf('ba')).toBe(skeletonOf('ta'));
    expect(skeletonOf('ta')).toBe(skeletonOf('tha'));
    expect(skeletonOf('jim')).toBe(skeletonOf('kha'));
    // The skeleton of jim and kha is the dotless member of their family.
    expect(skeletonOf('jim')).toBe(getLetter('ha').char);
    expect(skeletonOf('shin')).toBe(getLetter('sin').char);
    expect(skeletonOf('zay')).toBe(getLetter('ra').char);
  });

  it('is drawn with the same width as the letter in Noto Naskh Arabic (overlay)', () => {
    // Read the hmtx widths straight from the font file: the overlay only works if they match.
    for (const file of ['NotoNaskhArabic_400Regular', 'NotoNaskhArabic_700Bold']) {
      const font = parseFont(readFileSync(`assets/fonts/${file}.ttf`));
      for (const l of LETTERS.filter((x) => x.dots > 0)) {
        expect(font.advance(skeletonOf(l.id)!), `${file} ${l.id}`).toBe(font.advance(l.char));
      }
    }
  });
});

describe('dots', () => {
  it('describes every letter with a French label', () => {
    for (const l of LETTERS) {
      const k = dotsKey(l.id);
      expect(fr.recognition.dots[k], l.id).toBeTruthy();
    }
    expect(dotsKey('alif')).toBe('none');
    expect(dotsKey('ba')).toBe('1-below');
    expect(dotsKey('ta')).toBe('2-above');
    expect(dotsKey('tha')).toBe('3-above');
    expect(dotsKey('ya')).toBe('2-below');
    expect(dotsOf('qaf')).toEqual({ count: 2, position: 'above' });
  });

  it('tells apart the letters of each family (find by the dots is always solvable)', () => {
    for (const l of LETTERS) {
      for (const other of confusables(l.id)) {
        const same = dotsKey(other.id) === dotsKey(l.id) && skeletonOf(other.id) === skeletonOf(l.id) && other.char !== l.char;
        // Same dots and same body would make two identical letters.
        expect(same, `${l.id}/${other.id}`).toBe(false);
      }
    }
  });
});

describe('find-by-dots clue', () => {
  it('shows while the letter is not known, fades once it is', () => {
    expect(showDotsClue(step('find-by-dots', 'ta'), emptyLearner())).toBe(true);
    let n = 0;
    while (showDotsClue(step('find-by-dots', 'ta'), knows('ta', n))) n++;
    expect(n).toBeGreaterThan(0);
    expect(n).toBeLessThan(6);
  });

  it('always shows when the exercise comes back after a mistake', () => {
    expect(showDotsClue(step('find-by-dots', 'ta', 1), knows('ta', 10))).toBe(true);
  });

  it('never shows for other exercises', () => {
    expect(showDotsClue(step('listen-tap', 'ta'), emptyLearner())).toBe(false);
    expect(showDotsClue(step('discover', 'ta'), emptyLearner())).toBe(false);
  });

  it('fades at the documented level', () => {
    expect(CLUE_FADE).toBeGreaterThan(0.15); // above the starting estimate: shown at first
    expect(CLUE_FADE).toBeLessThan(0.9); // below mastery: faded before the unit is mastered
  });

  it('changes the heading when the clue is gone', () => {
    expect(headingKey(step('find-by-dots', 'ta'), true)).toBe('find-by-dots');
    expect(headingKey(step('find-by-dots', 'ta'), false)).toBe('listen-tap');
    expect(headingKey(step('discover', 'ta'), false)).toBe('discover');
    for (const k of ['find-by-dots', 'listen-tap', 'discover', 'sound-pair', 'match-forms']) {
      expect(fr.lessonScreen.heading[k], k).toBeTruthy();
    }
  });

  it('colours the dots in find-by-dots and discover only', () => {
    expect(colourDots('find-by-dots')).toBe(true);
    expect(colourDots('discover')).toBe(true);
    expect(colourDots('listen-tap')).toBe(false);
    expect(colourDots('match-forms')).toBe(false);
  });

  it('is shown in real lessons: every find-by-dots exercise has look-alike choices', () => {
    let seen = 0;
    for (const lesson of allLessons()) {
      for (const level of ['petits', 'grands'] as const) {
        for (const p of planLesson(lesson, level, seededRandom(7))) {
          if (p.kind !== 'find-by-dots') continue;
          seen++;
          const family = new Set([p.target, ...confusables(p.target).map((x) => x.id)]);
          expect(p.choices.every((c) => family.has(c)), p.id).toBe(true);
          expect(showDotsClue({ ...p, retry: 0 }, emptyLearner())).toBe(true);
        }
      }
    }
    expect(seen).toBeGreaterThan(10);
  });
});

describe('mistake hint', () => {
  it('explains the dots of the right letter after a find-by-dots mistake', () => {
    expect(dotsHint('find-by-dots', 'ta', 'ba')).toEqual({ expected: '2-above', given: '1-below' });
    expect(dotsHint('find-by-dots', 'jim', 'ha')).toEqual({ expected: '1-below', given: 'none' });
  });

  it('says nothing for a right answer, no answer or another exercise', () => {
    expect(dotsHint('find-by-dots', 'ta', 'ta')).toBeUndefined();
    expect(dotsHint('find-by-dots', 'ta', undefined)).toBeUndefined();
    expect(dotsHint('listen-tap', 'ta', 'ba')).toBeUndefined();
  });

  it('keeps only the expected dots when both letters have the same ones', () => {
    // Different bodies, same dots: the body is what differs.
    expect(dotsHint('find-by-dots', 'ba', 'jim')).toEqual({ expected: '1-below' });
  });

  it('writes a short French sentence', () => {
    expect(fr.recognition.hint('Ta', fr.recognition.dots['2-above'])).toBe('Ta : 2 points au-dessus');
    expect(fr.recognition.clue(fr.recognition.dots.none)).toBe('Indice : sans point');
  });
});

describe('discover', () => {
  it('needs the letter touched before « Continuer »', () => {
    expect(DISCOVER_TOUCHES).toBeGreaterThanOrEqual(1);
    expect(canContinue('discover', 0)).toBe(false);
    expect(canContinue('discover', DISCOVER_TOUCHES)).toBe(true);
    expect(canContinue('discover-forms', 0)).toBe(true);
  });
});

describe('forms strip (match-forms, after the answer)', () => {
  it('shows the 4 forms of a joining letter with the asked one marked', () => {
    const s = formsStrip('ba', 'medial');
    expect(s.map((f) => f.pos)).toEqual(['isolated', 'initial', 'medial', 'final']);
    expect(s.filter((f) => f.asked).map((f) => f.pos)).toEqual(['medial']);
    expect(s[0].text).toBe(getLetter('ba').char);
  });

  it('shows 2 forms for a letter that never joins the next one', () => {
    const s = formsStrip('dal', 'final');
    expect(s.map((f) => f.pos)).toEqual(['isolated', 'final']);
    expect(s[1].asked).toBe(true);
  });
});

// --- Minimal TrueType reader: cmap (format 4) + hmtx, enough to compare advance widths. ------

function parseFont(buf: Buffer) {
  const numTables = buf.readUInt16BE(4);
  const tables: Record<string, number> = {};
  for (let i = 0; i < numTables; i++) {
    const rec = 12 + i * 16;
    tables[buf.toString('ascii', rec, rec + 4)] = buf.readUInt32BE(rec + 8);
  }
  const numHMetrics = buf.readUInt16BE(tables.hhea + 34);
  const cmap = tables.cmap;
  let sub = -1;
  for (let i = 0; i < buf.readUInt16BE(cmap + 2); i++) {
    const r = cmap + 4 + i * 8;
    const off = cmap + buf.readUInt32BE(r + 4);
    if (buf.readUInt16BE(off) === 4) {
      sub = off;
      break;
    }
  }
  if (sub < 0) throw new Error('no cmap format 4');
  const segX2 = buf.readUInt16BE(sub + 6);
  const ends = sub + 14;
  const starts = ends + segX2 + 2;
  const deltas = starts + segX2;
  const ranges = deltas + segX2;
  const glyph = (cp: number): number => {
    for (let i = 0; i < segX2; i += 2) {
      if (cp > buf.readUInt16BE(ends + i)) continue;
      const start = buf.readUInt16BE(starts + i);
      if (cp < start) return 0;
      const delta = buf.readInt16BE(deltas + i);
      const ro = buf.readUInt16BE(ranges + i);
      if (ro === 0) return (cp + delta) & 0xffff;
      const g = buf.readUInt16BE(ranges + i + ro + (cp - start) * 2);
      return g === 0 ? 0 : (g + delta) & 0xffff;
    }
    return 0;
  };
  return {
    advance(ch: string): number {
      const g = glyph(ch.codePointAt(0)!);
      if (g === 0) throw new Error(`missing glyph ${ch}`);
      return buf.readUInt16BE(tables.hmtx + Math.min(g, numHMetrics - 1) * 4);
    },
  };
}

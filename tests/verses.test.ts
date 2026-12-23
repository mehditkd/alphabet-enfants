import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { celebrationAfter, withLesson } from '../src/core/celebration';
import { allUnits, CURRICULUM, getLesson, getUnit, isGateMastered, planLesson, READING_SURAHS, seededRandom, VERSE_KINDS } from '../src/core/curriculum';
import {
  afterAnswerSpeech, currentStep, feedbackSpeech, instructionFor, isFinishedWork, next, result, startLesson, verseDone, type LessonRun,
} from '../src/core/lesson';
import { lessonIntro } from '../src/core/lessonScreens';
import { emptyLearner, isMastered, record, type Learner } from '../src/core/mastery';
import { nodeGlyph, nodeSpeech } from '../src/core/path';
import { getSurah, getVerse } from '../src/core/quran';
import {
  HINT_AFTER, isVerseDone, isVerseId, LESSON_MAX_VERSES, LESSON_MAX_WORDS, ORDER_MAX_WORDS, orderParts, parseVerseId,
  startOrdering, startReading, surahNames, surahVerseIds, touchWord, verseChunks, verseHint, verseId, verseSkill, verseWords,
} from '../src/core/verses';
import { fr } from '../src/i18n/fr';

// Section 9 (A41). The verses come only from the official data: every word shown must be a piece
// of getVerse().text, nothing else. Tests never write Arabic either: they compare with getVerse.

const section9 = CURRICULUM.find((s) => s.id === 9)!;
const allReadIds = READING_SURAHS.flatMap(surahVerseIds);

describe('verse ids and skills', () => {
  it('round-trips and checks the verse exists', () => {
    expect(verseId(1, 2)).toBe('1:2');
    expect(isVerseId('1:2')).toBe(true);
    expect(isVerseId('2-1')).toBe(false); // an opening id (section 3)
    expect(isVerseId('ba')).toBe(false);
    expect(parseVerseId('112:4')).toEqual({ surah: 112, ayah: 4 });
    expect(() => parseVerseId('1:8')).toThrow(RangeError);
    expect(verseSkill('1:2')).toBe('verse:1-2');
  });

  it('lists the verses of a surah in order', () => {
    expect(surahVerseIds(1)).toEqual(['1:1', '1:2', '1:3', '1:4', '1:5', '1:6', '1:7']);
    for (const s of READING_SURAHS) expect(surahVerseIds(s).length).toBe(getSurah(s).ayahCount);
  });

  it('takes surah names from the official list', () => {
    for (const s of READING_SURAHS) expect(surahNames(s)).toEqual({ ar: getSurah(s).nameAr, latin: getSurah(s).nameEn });
  });
});

describe('verseWords — only the official text', () => {
  it('gives back exactly the official verse once joined (nothing added, lost or moved)', () => {
    for (const id of allReadIds) {
      const { surah, ayah } = parseVerseId(id);
      const w = verseWords(id);
      const joined = [...w.words, ...(w.end !== undefined ? [w.end] : [])].join(' ');
      expect(joined, id).toBe(getVerse(surah, ayah).text.trim().split(/\s+/).join(' '));
    }
  });

  it('keeps the end-of-verse number apart, never as a word to touch', () => {
    for (const id of allReadIds) {
      const w = verseWords(id);
      expect(w.end, id).toBeDefined();
      expect(w.end!, id).toMatch(/^[\u0660-\u0669]+$/);
      // The number is the ayah number, in Arabic-Indic digits.
      const n = [...w.end!].map((c) => c.charCodeAt(0) - 0x660).join('');
      expect(Number(n)).toBe(parseVerseId(id).ayah);
      for (const word of w.words) expect(word, id).toMatch(/[\u0621-\u064A\u0671-\u06D3]/);
    }
  });
});

describe('lessons of a surah', () => {
  it('groups every verse once, in order, within the limits', () => {
    for (const s of READING_SURAHS) {
      const chunks = verseChunks(s);
      expect(chunks.flat()).toEqual(surahVerseIds(s));
      for (const c of chunks) {
        expect(c.length).toBeGreaterThanOrEqual(1);
        expect(c.length).toBeLessThanOrEqual(LESSON_MAX_VERSES);
        if (c.length > 1) expect(c.reduce((n, id) => n + verseWords(id).words.length, 0)).toBeLessThanOrEqual(LESSON_MAX_WORDS);
      }
    }
  });

  it('cuts a verse into parts of 2 to 4 words to put in order', () => {
    expect(orderParts(0)).toEqual([]);
    expect(orderParts(1)).toEqual([]);
    expect(orderParts(4)).toEqual([[0, 4]]);
    expect(orderParts(5)).toEqual([[0, 3], [3, 5]]);
    for (let n = 2; n <= 20; n++) {
      const parts = orderParts(n);
      expect(parts[0][0]).toBe(0);
      expect(parts[parts.length - 1][1]).toBe(n);
      parts.forEach(([a, b], i) => {
        expect(b - a).toBeGreaterThanOrEqual(2);
        expect(b - a).toBeLessThanOrEqual(ORDER_MAX_WORDS);
        if (i > 0) expect(a).toBe(parts[i - 1][1]);
      });
    }
  });
});

describe('reading a verse word by word', () => {
  const words = verseWords('1:1').words;

  it('lights each word in reading order, and a word touched too early waits', () => {
    let s = startReading(words);
    expect(verseHint(s, true)).toBe('w0'); // guided: the light is on the first word (on the right)
    expect(verseHint(s, false)).toBeUndefined();
    let r = touchWord(s, 'w2');
    expect(r.result).toBe('wrong');
    s = r.state;
    expect(s.placed).toBe(0);
    expect(s.missed).toEqual([0]);
    r = touchWord(s, 'w1');
    s = r.state;
    expect(s.wrongHere).toBe(HINT_AFTER);
    expect(verseHint(s, false)).toBe('w0'); // after 2 wrong touches the light comes
    for (let i = 0; i < words.length; i++) {
      r = touchWord(s, `w${i}`);
      expect(r.result).toBe('placed');
      s = r.state;
    }
    expect(isVerseDone(s)).toBe(true);
    expect(s.missed).toEqual([0]);
    expect(touchWord(s, 'w0').result).toBe('ignored');
    expect(verseHint(s, true)).toBeUndefined();
  });

  it('ignores a word already read', () => {
    const s = touchWord(startReading(words), 'w0').state;
    expect(touchWord(s, 'w0').result).toBe('ignored');
  });
});

describe('reading a verse where a word comes back (A53)', () => {
  // Found in the data, never typed.
  const id = allReadIds.find((v) => {
    const w = verseWords(v).words;
    return new Set(w).size < w.length;
  });

  it('exists in section 9', () => {
    expect(id).toBeDefined();
  });

  it('only accepts the next word in place, not its twin further on', () => {
    const words = verseWords(id!).words;
    const first = words.findIndex((w, i) => words.indexOf(w, i + 1) > i);
    const twin = words.indexOf(words[first], first + 1);
    let s = startReading(words);
    for (let i = 0; i < first; i++) s = touchWord(s, `w${i}`).state;
    const r = touchWord(s, `w${twin}`);
    expect(r.result).toBe('wrong');
    expect(r.state.used).not.toContain(`w${twin}`);
    expect(touchWord(s, `w${first}`).result).toBe('placed');
    expect(verseHint(r.state, true)).toBe(`w${first}`);
  });
});

describe('putting the words in order', () => {
  it('never starts already in order', () => {
    for (const id of allReadIds) {
      for (const [a, b] of orderParts(verseWords(id).words.length)) {
        const part = verseWords(id).words.slice(a, b);
        if (new Set(part).size < 2) continue;
        for (let seed = 0; seed < 5; seed++) {
          const s = startOrdering(part, seededRandom(seed));
          expect(s.tiles.map((x) => part[x.index]), `${id} ${seed}`).not.toEqual(part);
          expect([...s.tiles.map((x) => x.index)].sort()).toEqual(part.map((_, i) => i));
        }
      }
    }
  });

  it('accepts either card when the same word comes twice', () => {
    // A verse of Al-Nas where a word comes back: find one from the data, never typed.
    const id = allReadIds.find((v) => {
      const w = verseWords(v).words.slice(0, ORDER_MAX_WORDS);
      return new Set(w).size < w.length;
    });
    if (!id) return;
    const part = verseWords(id).words.slice(0, ORDER_MAX_WORDS);
    let s = startOrdering(part, seededRandom(3));
    for (let i = 0; i < part.length; i++) {
      const tile = s.tiles.filter((x) => !s.used.includes(x.key)).reverse().find((x) => part[x.index] === part[i])!;
      const r = touchWord(s, tile.key);
      expect(r.result).toBe('placed');
      s = r.state;
    }
    expect(isVerseDone(s)).toBe(true);
    expect(s.missed).toEqual([]);
  });
});

describe('section 9 in the curriculum', () => {
  it('has one unit per surah, Al-Fatiha first, gated on reading each verse', () => {
    expect(section9.detail).toBe('detailed');
    expect(section9.units.map((u) => u.surah)).toEqual([...READING_SURAHS]);
    for (const u of section9.units) {
      expect(u.title).toBe(fr.curriculum.surahUnit(getSurah(u.surah!).nameEn));
      expect(u.gate).toEqual(surahVerseIds(u.surah!).map(verseSkill));
      expect(u.letters).toEqual([]);
    }
  });

  it('reads every verse guided first, then alone, and ends with the whole surah', () => {
    for (const u of section9.units) {
      const ids = surahVerseIds(u.surah!);
      const learn = u.lessons.filter((l) => l.kind === 'learn');
      const whole = u.lessons[u.lessons.length - 1];
      expect(whole.id).toBe(`${u.id}-all`);
      expect(whole.verses).toEqual(ids);
      expect(whole.exercises.filter((e) => e.kind === 'read-verse').map((e) => e.target)).toEqual(ids);
      expect(learn.flatMap((l) => l.verses)).toEqual(ids);
      for (const l of learn) {
        for (const id of l.verses!) {
          const reads = l.exercises.filter((e) => e.kind === 'read-verse' && e.target === id);
          expect(reads[0].guided, l.id).toBe(true);
          expect(reads.some((e) => !e.guided), l.id).toBe(true);
        }
        // Guided readings come first.
        const firstAlone = l.exercises.findIndex((e) => !e.guided);
        expect(l.exercises.slice(firstAlone).some((e) => e.guided), l.id).toBe(false);
      }
      for (const l of u.lessons) for (const e of l.exercises) {
        expect(VERSE_KINDS.has(e.kind)).toBe(true);
        if (e.kind === 'order-verse') {
          const [a, b] = e.part!;
          expect(b - a).toBeGreaterThanOrEqual(2);
          expect(b).toBeLessThanOrEqual(verseWords(e.target).words.length);
        }
      }
    }
  });

  it('finishing every lesson without a mistake masters the surah (no endless replay)', () => {
    for (const u of section9.units) {
      let l: Learner = emptyLearner();
      for (const lesson of u.lessons) for (const e of lesson.exercises) for (const s of e.skills) l = record(l, s, true, 0);
      expect(isGateMastered(u, l), u.id).toBe(true);
    }
  });

  it('shows the end-of-verse mark on the path and speaks of reading the Quran', () => {
    const l = getLesson('s9-u1-l1');
    expect(nodeGlyph(l)).toEqual({ kind: 'verse', verseId: '1:1' });
    expect(nodeSpeech({ type: 'lesson', key: 'x', lessonId: l.id, unitId: l.unitId, status: 'available', glyph: nodeGlyph(l) } as never)).toBe('path.verses');
    expect(fr.voice['path.verses'].length).toBeGreaterThan(0);
    expect(nodeGlyph(getLesson('s9-u1-all'))).toEqual({ kind: 'review' });
  });

  it('opens on the surah, not on letters', () => {
    const intro = lessonIntro(getLesson('s9-u1-l1'), 6);
    expect(intro.letters).toEqual([]);
    expect(intro.surah).toBe(1);
    expect(intro.verses).toEqual(['1:1', '1:2']);
    expect(intro.sectionId).toBe(9);
  });
});

describe('a verse exercise in a lesson', () => {
  const start = (id: string): LessonRun => startLesson(getLesson(id), 'petits', emptyLearner(), 0, { rnd: seededRandom(1) });

  it('the guided reading records nothing and cannot be skipped', () => {
    let run = start('s9-u1-l1');
    const step = currentStep(run)!;
    expect(step.kind).toBe('read-verse');
    expect(step.guided).toBe(true);
    expect(next(run)).toBe(run); // must read first
    expect(isFinishedWork('read-verse')).toBe(true);
    expect(instructionFor(step).map((u) => u.id)).toEqual(['fr.instr.read_verse_guided']);
    run = verseDone(run, 0, 10);
    expect(run.phase).toBe('feedback');
    expect(run.lastCorrect).toBe(true);
    expect(run.attempts).toEqual([]);
    expect(afterAnswerSpeech(run)).toEqual([]);
  });

  it('reading alone counts for the verse, right only without a wrong touch', () => {
    let run = start('s9-u1-all');
    run = verseDone(run, 0, 10);
    expect(run.lastCorrect).toBe(true);
    expect(run.learner.skills['verse:1-1'].attempts).toBe(1);
    run = verseDone(next(run), 2, 20);
    expect(run.lastCorrect).toBe(false);
    // Nothing to say in Arabic after a wrong touch (the target is a verse, not a letter).
    expect(feedbackSpeech(run, seededRandom(1)).map((u) => u.lang)).toEqual(['fr']);
    expect(run.learner.skills['verse:1-2'].streak).toBe(0);
    expect(isMastered(run.learner, 'verse:1-2')).toBe(false);
    // Like a chain, a verse read is not asked again at the end of the lesson.
    let r = next(run);
    while (r.phase !== 'done') r = next(verseDone(r, 0, 30));
    expect(r.steps.length).toBe(7);
    expect(result(r, 40)).toMatchObject({ total: 7, correct: 6 });
  });

  it('plans no answer cards', () => {
    for (const lesson of section9.units.flatMap((u) => u.lessons)) {
      for (const e of planLesson(lesson, 'grands', seededRandom(2))) expect(e.choices).toEqual([]);
    }
  });
});

describe('the surah celebration', () => {
  it('names the surah when the child finishes reading it', () => {
    const playable = allUnits().filter((u) => u.lessons.length > 0);
    const i = playable.findIndex((u) => u.id === 's9-u1');
    const earlier = playable.slice(0, i);
    let learner = emptyLearner();
    for (const u of [...earlier, getUnit('s9-u1')]) for (const s of u.gate) for (let k = 0; k < 6; k++) learner = record(learner, s, true, 0);
    const unit = getUnit('s9-u1');
    const stars = new Map([...earlier.flatMap((u) => u.lessons), ...unit.lessons.slice(0, -1)].map((l) => [l.id, 3] as [string, number]));
    const c = celebrationAfter({ stars, learner }, { stars: withLesson(stars, 's9-u1-all', 3), learner });
    expect(c).not.toBeNull();
    expect(c!.surah).toBe(1);
    expect(c!.unitNumber).toBe(1);
    expect(c!.next?.unitId).toBe('s9-u2');
  });
});

describe('no Arabic typed in the section 9 code', () => {
  it('verses.ts and VerseBoard.tsx contain no Arabic letter', () => {
    for (const f of ['src/core/verses.ts', 'src/components/lesson/VerseBoard.tsx']) {
      const src = readFileSync(join(__dirname, '..', f), 'utf8').replace(/\/[^/\n]*\[\\u0[0-9A-F]{3}[^\n]*\//g, '');
      expect(src, f).not.toMatch(/[\u0600-\u06FF]/);
    }
  });
});

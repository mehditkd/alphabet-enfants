// Section 9 (A41): read Al-Fatiha and the short surahs of juz ʿAmma, verse by verse.
// Pure TypeScript, no React Native: the screen (VerseBoard) only draws these states.
//
// The Quranic text is NEVER written here: a verse is the official KFGQPC text (getVerse), cut at
// its spaces into the words the child touches. The end-of-verse number of the official text is
// kept and shown after the last word (it cannot be touched). A token without any letter (a mark
// written apart) stays glued to the word before it, so nothing of the text is lost or moved.
//
// Two exercises, both « à valider »:
// - `read-verse`: the child reads the verse aloud, touching each word in reading order (right
//   to left). The first time, Nour's light shows the next word (guided, nothing recorded); then
//   alone: a word touched out of order only wobbles, Nour's light shows the right one after
//   HINT_AFTER wrong touches.
// - `order-verse`: the words of a short verse, out of order, to put back in reading order.
//
// No recitation audio yet: the reciter (source and licence) is Mehdi's decision (journal). When
// it comes, a « listen » step can be added before `read-verse` without changing these states.

import { getSurah, getVerse, versesOfSurah } from './quran';

/** "<surah>:<ayah>", e.g. "1:2" — the target of a verse exercise. */
export type VerseId = string;

export const verseId = (surah: number, ayah: number): VerseId => `${surah}:${ayah}`;

export const isVerseId = (id: string): boolean => /^\d+:\d+$/.test(id);

export function parseVerseId(id: VerseId): { surah: number; ayah: number } {
  if (!isVerseId(id)) throw new RangeError(`Not a verse id: ${id}`);
  const [surah, ayah] = id.split(':').map(Number);
  getVerse(surah, ayah); // throws on an unknown verse
  return { surah, ayah };
}

/** Mastery skill « reads this verse » (gates the units of section 9). Stored: never change it. */
export const verseSkill = (id: VerseId): string => `verse:${id.replace(':', '-')}`;

// Arabic letters (hamza … ya, alif wasla and the other Quranic letter forms).
const LETTER = /[\u0621-\u064A\u0671-\u06D3\u06FA-\u06FF]/;
const DIGITS = /^[\u0660-\u0669]+$/;

export type VerseWords = {
  /** The words to touch, in reading order, exactly as in the official text. */
  words: readonly string[];
  /** The end-of-verse number of the official text (shown after the last word), if any. */
  end?: string;
};

/** The words of a verse, from the official text (see the header). */
export function verseWords(id: VerseId): VerseWords {
  const { surah, ayah } = parseVerseId(id);
  const tokens = getVerse(surah, ayah).text.trim().split(/\s+/);
  let end: string | undefined;
  if (tokens.length > 1 && DIGITS.test(tokens[tokens.length - 1])) end = tokens.pop();
  const words: string[] = [];
  for (const tk of tokens) {
    if (!LETTER.test(tk) && words.length > 0) words[words.length - 1] += ` ${tk}`;
    else words.push(tk);
  }
  return end === undefined ? { words } : { words, end };
}

/** The verses of a surah, as verse ids in order. */
export function surahVerseIds(surah: number): VerseId[] {
  return versesOfSurah(surah).map((v) => verseId(v.surah, v.ayah));
}

/** The surah's name as written in the official list (Arabic, never typed) and in Latin letters. */
export function surahNames(surah: number): { ar: string; latin: string } {
  const s = getSurah(surah);
  return { ar: s.nameAr, latin: s.nameEn };
}

// ---------------------------------------------------------------------------------------------
// Lessons: the verses of a surah, a few at a time.

/** A learn lesson has at most this many verses, and this many words (« à valider »). */
export const LESSON_MAX_VERSES = 2;
export const LESSON_MAX_WORDS = 12;

/** Verses grouped for the learn lessons: in order, never more than the limits above. */
export function verseChunks(surah: number): VerseId[][] {
  const out: VerseId[][] = [];
  let cur: VerseId[] = [];
  let words = 0;
  for (const id of surahVerseIds(surah)) {
    const n = verseWords(id).words.length;
    if (cur.length > 0 && (cur.length >= LESSON_MAX_VERSES || words + n > LESSON_MAX_WORDS)) {
      out.push(cur);
      cur = [];
      words = 0;
    }
    cur.push(id);
    words += n;
  }
  if (cur.length > 0) out.push(cur);
  return out;
}

/** Words put in order at once: never more than this (« à valider »). */
export const ORDER_MAX_WORDS = 4;

/**
 * The parts of a verse of `n` words to put in order, as [from, to) ranges in reading order, as
 * even as possible and each of 2 to ORDER_MAX_WORDS words. A one-word verse has none.
 */
export function orderParts(n: number): [number, number][] {
  if (n < 2) return [];
  const count = Math.ceil(n / ORDER_MAX_WORDS);
  const out: [number, number][] = [];
  let from = 0;
  for (let i = 0; i < count; i++) {
    const size = Math.floor(n / count) + (i < n % count ? 1 : 0);
    out.push([from, from + size]);
    from += size;
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// Reading a verse word by word (read-verse) and putting its words in order (order-verse).

/** Wrong touches on one place before Nour's light shows the right word. */
export const HINT_AFTER = 2;

export type WordTile = { key: string; index: number };

export type VerseState = {
  words: readonly string[];
  /** read-verse: the words stay in place, so the child reads them one after the other (A53). */
  inPlace: boolean;
  /** order-verse: the cards, out of order. read-verse: the words in place (in order). */
  tiles: readonly WordTile[];
  /** How many words are read (or placed): the next one is words[placed]. */
  placed: number;
  /** Keys of the tiles already used. */
  used: readonly string[];
  /** Places where a wrong word was touched first. */
  missed: readonly number[];
  wrongHere: number;
};

function shuffle<T>(xs: readonly T[], rnd: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** read-verse: the words stay where they are in the verse. */
export function startReading(words: readonly string[]): VerseState {
  if (words.length < 1) throw new RangeError('A verse has at least one word');
  return { words, inPlace: true, tiles: words.map((_, i) => ({ key: `w${i}`, index: i })), placed: 0, used: [], missed: [], wrongHere: 0 };
}

/** order-verse: the words on cards, never already in reading order. */
export function startOrdering(words: readonly string[], rnd: () => number): VerseState {
  if (words.length < 2) throw new RangeError('Ordering needs at least 2 words');
  const tiles = words.map((_, i) => ({ key: `w${i}`, index: i }));
  const inOrder = (xs: readonly WordTile[]) => xs.every((x, i) => words[x.index] === words[i]);
  let out = shuffle(tiles, rnd);
  for (let tries = 0; tries < 8 && inOrder(out); tries++) out = shuffle(tiles, rnd);
  // Words all the same (never in the data, but safe): any order is right.
  if (inOrder(out) && new Set(words).size > 1) out = [...out.slice(1), out[0]];
  return { words, inPlace: false, tiles: out, placed: 0, used: [], missed: [], wrongHere: 0 };
}

export type TouchResult = 'placed' | 'wrong' | 'ignored';

/**
 * The child touches a word. It is right when it is the next word to read. On the cards of
 * order-verse, the same word written the same way twice: either card is right. In read-verse
 * the words are in place, so only the next one counts, even when it comes back later (A53).
 */
export function touchWord(state: VerseState, key: string): { state: VerseState; result: TouchResult } {
  const tile = state.tiles.find((x) => x.key === key);
  if (!tile || state.used.includes(key) || isVerseDone(state)) return { state, result: 'ignored' };
  const right = state.inPlace ? tile.index === state.placed : state.words[tile.index] === state.words[state.placed];
  if (right) {
    return { state: { ...state, placed: state.placed + 1, used: [...state.used, key], wrongHere: 0 }, result: 'placed' };
  }
  const missed = state.missed.includes(state.placed) ? state.missed : [...state.missed, state.placed];
  return { state: { ...state, missed, wrongHere: state.wrongHere + 1 }, result: 'wrong' };
}

export function isVerseDone(state: VerseState): boolean {
  return state.placed >= state.words.length;
}

/** The tile Nour's light shows: always when guided, otherwise after HINT_AFTER wrong touches. */
export function verseHint(state: VerseState, guided: boolean): string | undefined {
  if (isVerseDone(state) || (!guided && state.wrongHere < HINT_AFTER)) return undefined;
  if (state.inPlace) return state.tiles.find((x) => x.index === state.placed)?.key;
  const want = state.words[state.placed];
  return state.tiles.find((x) => !state.used.includes(x.key) && state.words[x.index] === want)?.key;
}

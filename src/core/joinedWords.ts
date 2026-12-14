// Section 2 (A40a): letters inside a word. The child sees a short chain of joined letters with
// one of them in colour, and finds which letter it is (exercise `find-in-word`).
//
// The "words" are chains of 3 letters built from letters.ts, without vowels: they are only
// there to show how a letter looks at the start, in the middle or at the end of a word. They
// are not Quran text and not meant to be real words. Which letters go with which is
// « à valider » by the teacher (listed in docs/CURRICULUM.md).
//
// Pure TypeScript, no React Native.

import { getLetter, LETTERS, type Position } from './letters';

/** Zero width joiner: keeps the joined shapes when the word is split to colour one letter. */
export const ZWJ = '‍';

export type JoinedPosition = Exclude<Position, 'isolated'>;

/** Where the letter at `index` sits in this chain: how it is joined to its neighbours. */
export function positionIn(letters: readonly string[], index: number): Position {
  if (index < 0 || index >= letters.length) throw new RangeError(`No letter at ${index}`);
  const joinedBefore = index > 0 && getLetter(letters[index - 1]).joinsNext;
  const joinedAfter = index < letters.length - 1 && getLetter(letters[index]).joinsNext;
  if (joinedBefore && joinedAfter) return 'medial';
  if (joinedBefore) return 'final';
  if (joinedAfter) return 'initial';
  return 'isolated';
}

export type WordParts = {
  /** Letters before the coloured one (on its right, read first). */
  before: string;
  /** The coloured letter, with joiners on the sides where it is attached. */
  target: string;
  /** Letters after it (on its left). */
  after: string;
};

/**
 * The word split in three, to draw the letter at `index` in its own colour. A zero width
 * joiner is put on both sides of every cut between two joined letters, so each part keeps its
 * joined shape even if the text is shaped part by part.
 */
export function wordParts(letters: readonly string[], index: number): WordParts {
  positionIn(letters, index); // range check
  const chars = letters.map((id) => getLetter(id).char);
  const joinedBefore = index > 0 && getLetter(letters[index - 1]).joinsNext;
  const joinedAfter = index < letters.length - 1 && getLetter(letters[index]).joinsNext;
  return {
    before: chars.slice(0, index).join('') + (joinedBefore ? ZWJ : ''),
    target: (joinedBefore ? ZWJ : '') + chars[index] + (joinedAfter ? ZWJ : ''),
    after: (joinedAfter ? ZWJ : '') + chars.slice(index + 1).join(''),
  };
}

/** The whole word as one string (for screen readers and the curriculum doc). */
export function wordText(letters: readonly string[]): string {
  return letters.map((id) => getLetter(id).char).join('');
}

/**
 * Letters that keep company to the coloured one: they join on both sides (so the word stays in
 * one piece) and have clearly different shapes. Never from the family of the letter to find,
 * so the coloured letter is the only one of its shape in the word.
 */
const COMPANIONS: readonly string[] = ['mim', 'sin', 'ayn', 'fa', 'haa', 'kaf', 'jim', 'sad', 'lam', 'ba', 'taa', 'qaf'];

/** Small stable hash, so a letter always gets the same word for a position. */
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  return h;
}

/** True when the chain draws as separate joined letters (no lam-alif ligature, no letter twice in a row). */
export function isClearChain(letters: readonly string[]): boolean {
  for (let i = 1; i < letters.length; i++) {
    if (letters[i] === letters[i - 1]) return false;
    if (letters[i - 1] === 'lam' && letters[i] === 'alif') return false;
  }
  return true;
}

export type WordInfo = { letters: readonly string[]; index: number };

/**
 * A 3-letter chain showing `target` at `position`, always the same for the same letter,
 * position and variant. Letters that never join the next one (ا د ذ ر ز و) only have the
 * final position in a joined chain.
 */
export function wordFor(target: string, position: JoinedPosition, variant = 0): WordInfo {
  const l = getLetter(target);
  if (!l.joinsNext && position !== 'final') throw new RangeError(`${target} never joins the next letter`);
  const family = new Set(LETTERS.filter((x) => x.family === l.family).map((x) => x.id));
  const pool = COMPANIONS.filter((id) => !family.has(id));
  const index = position === 'initial' ? 0 : position === 'medial' ? 1 : 2;
  let h = hash(`${target}:${position}:${variant}`);
  for (let tries = 0; tries < pool.length * pool.length; tries++) {
    const a = pool[h % pool.length];
    const b = pool[Math.floor(h / pool.length) % pool.length];
    h = hash(String(h));
    if (a === b) continue;
    const letters = index === 0 ? [target, a, b] : index === 1 ? [a, target, b] : [a, b, target];
    if (isClearChain(letters)) return { letters, index };
  }
  throw new Error(`No word for ${target} ${position}`); // never: the pool is large enough
}

// Section 2 (A40a2): « J'assemble ». The child sees a short chain of joined letters drawn faint
// (the model), and the letters alone on cards, out of order. Touching the cards in reading order
// (right to left) fills the chain in colour, one letter after the other, each in the shape it
// takes in the word. A wrong card only wobbles (the chain waits); after two wrong touches on the
// same place, Nour's light shows the right card. Grands get one more card: a look-alike of a
// letter of the chain (same shape, other dots), to look at the dots.
//
// The chains are built from letters.ts (curriculum.ts S2_COMBOS): no Quran text. Everything
// here (help after 2 touches, the look-alike card, no retry at the end) is « à valider ».
//
// Pure TypeScript, no React Native: the screen (AssembleBoard) draws the state.

import type { Level } from './curriculum';
import { getLetter, LETTERS } from './letters';
import { ZWJ } from './joinedWords';

/** A card to touch. `key` is unique even when a letter comes twice in the chain. */
export type AssembleTile = { key: string; letterId: string };

export type AssembleState = {
  /** The chain to build, letter ids in reading order (right to left). */
  letters: readonly string[];
  tiles: readonly AssembleTile[];
  /** How many letters of the chain are placed (the next one to find is letters[placed]). */
  placed: number;
  /** Keys of the cards already placed. */
  used: readonly string[];
  /** Places of the chain where the child touched a wrong card at least once. */
  missed: readonly number[];
  /** Wrong touches on the current place (help comes after HINT_AFTER). */
  wrongHere: number;
};

/** Wrong touches on one place before Nour's light shows the right card. */
export const HINT_AFTER = 2;

/** Small stable hash (same chain → same look-alike card). */
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  return h;
}

/**
 * Grands' extra card: a look-alike (same family, other dots) of a letter of the chain that is not
 * itself in the chain. When no letter of the chain has a free look-alike: a letter of another shape.
 */
export function extraTileFor(letters: readonly string[]): string {
  const inChain = new Set(letters);
  const lookalikes = [...new Set(letters.flatMap((id) => {
    const fam = getLetter(id).family;
    return LETTERS.filter((x) => x.family === fam && !inChain.has(x.id)).map((x) => x.id);
  }))];
  const pool = lookalikes.length > 0
    ? lookalikes
    : LETTERS.filter((x) => !inChain.has(x.id) && !letters.some((id) => getLetter(id).family === x.family)).map((x) => x.id);
  return pool[hash(letters.join(' ')) % pool.length];
}

function shuffle<T>(xs: readonly T[], rnd: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * The cards, out of order: never already in reading order (cards are drawn right to left, so
 * the first card on the right is never the first letter of the chain when it can be avoided).
 */
export function assembleTiles(letters: readonly string[], level: Level, rnd: () => number): AssembleTile[] {
  const ids = level === 'grands' ? [...letters, extraTileFor(letters)] : [...letters];
  const tiles = ids.map((letterId, i) => ({ key: `t${i}`, letterId }));
  const inOrder = (xs: readonly AssembleTile[]) => xs[0].letterId === letters[0];
  let out = shuffle(tiles, rnd);
  for (let tries = 0; tries < 8 && inOrder(out); tries++) out = shuffle(tiles, rnd);
  if (inOrder(out)) {
    const i = out.findIndex((x) => x.letterId !== letters[0]);
    if (i > 0) out = [out[i], ...out.filter((_, j) => j !== i)];
  }
  return out;
}

export function startAssemble(letters: readonly string[], level: Level, rnd: () => number): AssembleState {
  if (letters.length < 2) throw new RangeError('A chain has at least 2 letters');
  return { letters, tiles: assembleTiles(letters, level, rnd), placed: 0, used: [], missed: [], wrongHere: 0 };
}

export type TapResult = 'placed' | 'wrong' | 'ignored';

/** The child touches a card: placed when it is the next letter of the chain, otherwise wrong. */
export function tapTile(state: AssembleState, key: string): { state: AssembleState; result: TapResult } {
  const tile = state.tiles.find((x) => x.key === key);
  if (!tile || state.used.includes(key) || isComplete(state)) return { state, result: 'ignored' };
  if (tile.letterId === state.letters[state.placed]) {
    return { state: { ...state, placed: state.placed + 1, used: [...state.used, key], wrongHere: 0 }, result: 'placed' };
  }
  const missed = state.missed.includes(state.placed) ? state.missed : [...state.missed, state.placed];
  return { state: { ...state, missed, wrongHere: state.wrongHere + 1 }, result: 'wrong' };
}

export function isComplete(state: AssembleState): boolean {
  return state.placed >= state.letters.length;
}

/** The letter to find now (undefined when the chain is complete). */
export function nextLetter(state: AssembleState): string | undefined {
  return state.letters[state.placed];
}

/** The card Nour's light shows after HINT_AFTER wrong touches on the same place. */
export function hintTile(state: AssembleState): string | undefined {
  if (isComplete(state) || state.wrongHere < HINT_AFTER) return undefined;
  return state.tiles.find((x) => !state.used.includes(x.key) && x.letterId === state.letters[state.placed])?.key;
}

/** Letters of the chain missed at least once (their « forms » skill counts as not yet known). */
export function missedLetters(state: AssembleState): string[] {
  return [...new Set(state.missed.map((i) => state.letters[i]))];
}

/**
 * The chain split in two to draw it: the placed letters (in colour) and the rest (faint). A zero
 * width joiner on both sides of the cut keeps every letter in the shape it has in the word.
 */
export function builtParts(letters: readonly string[], placed: number): { done: string; rest: string } {
  const chars = letters.map((id) => getLetter(id).char);
  const p = Math.max(0, Math.min(placed, letters.length));
  const joined = p > 0 && p < letters.length && getLetter(letters[p - 1]).joinsNext;
  return {
    done: chars.slice(0, p).join('') + (joined ? ZWJ : ''),
    rest: (joined ? ZWJ : '') + chars.slice(p).join(''),
  };
}

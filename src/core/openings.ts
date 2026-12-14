// Section 3 (A40b): the « lettres détachées » (muqattaʿat) that open some surahs, e.g. the
// beginning of Al-Baqarah. Pure TypeScript, no React Native.
//
// The Quranic text is NEVER written here: the opening shown to the child is the first word of
// the official verse (getVerse, KFGQPC data), cut at the first space. The curriculum only gives
// a verse reference and the letter ids the child will hear; tests/openings.test.ts checks that
// those letters are exactly the letters of the official text.
//
// Pedagogical choices (which openings, their order, how they are said) are « à valider ».

import { getLetter, LETTERS } from './letters';
import { getSurah, getVerse } from './quran';

export type OpeningRef = { surah: number; ayah: number };

export type Opening = {
  /** "<surah>-<ayah>", e.g. "2-1". Stored in the child's progress (skills): never change it. */
  id: string;
  ref: OpeningRef;
  /** Letter ids in reading order (right to left), as the child hears them. */
  letters: readonly string[];
  /** Unit of section 3 that teaches it (its openings are the preferred wrong answers). */
  unitId?: string;
};

export const openingId = (ref: OpeningRef): string => `${ref.surah}-${ref.ayah}`;

/** Mastery skill of an opening: « reads this opening » (gates the units of section 3). */
export const openingSkill = (id: string): string => `opening:${id}`;

/** True for an opening id ("2-1"), false for a letter id. */
export const isOpeningId = (id: string): boolean => /^\d+-\d+$/.test(id);

/** The official opening: first word of the verse (Uthmani text, with its marks), never typed. */
export function openingText(ref: OpeningRef): string {
  return getVerse(ref.surah, ref.ayah).text.trim().split(/\s+/)[0];
}

// Harakat, Quranic marks (maddah ٓ, pause signs ۚ …), superscript alif, tatweel.
const MARKS = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/g;

/** Letters of an Arabic word without its marks, mapped to letter ids (undefined if unknown). */
export function lettersOfText(text: string): (string | undefined)[] {
  const byChar = new Map(LETTERS.map((l) => [l.char, l.id]));
  return [...text.replace(MARKS, '').replace(/ى/g, 'ي')].map((c) => byChar.get(c));
}

/** The letters of an opening one by one, with spaces (for the answer cards), from letters.ts. */
export function spelledLetters(letters: readonly string[]): string {
  return letters.map((id) => getLetter(id).char).join(' ');
}

/** French names of the letters, e.g. « Alif · Lam · Mim » (screen readers, Grands). */
export function letterNamesFr(letters: readonly string[]): string {
  return letters.map((id) => getLetter(id).nameFr).join(' · ');
}

/** Name of the surah in Latin letters (KFGQPC list), e.g. « Al-Baqarah ». */
export function surahNameLatin(surah: number): string {
  return getSurah(surah).nameEn;
}

const REGISTRY = new Map<string, Opening>();

/** Remembers the openings of the curriculum (called by curriculum.ts). */
export function registerOpenings(list: readonly Opening[]): void {
  for (const o of list) REGISTRY.set(o.id, o);
}

export function getOpening(id: string): Opening {
  const o = REGISTRY.get(id);
  if (!o) throw new RangeError(`Unknown opening ${id}`);
  return o;
}

export function allOpenings(): Opening[] {
  return [...REGISTRY.values()];
}

/**
 * Other openings to show as wrong answers: never the same letters as the target; openings of
 * the same unit first (they share letters, so the child really has to read), then the others.
 */
export function openingDistractors(
  targetId: string, sameUnit: readonly string[], n: number, rnd: () => number,
): string[] {
  const target = getOpening(targetId);
  const key = target.letters.join(' ');
  const differs = (id: string) => id !== targetId && getOpening(id).letters.join(' ') !== key;
  const near = shuffle(sameUnit.filter(differs), rnd);
  const far = shuffle(allOpenings().map((o) => o.id).filter((id) => differs(id) && !sameUnit.includes(id)), rnd);
  // Never two choices that look the same.
  const out: string[] = [];
  const seen = new Set([key]);
  for (const id of [...near, ...far]) {
    const k = getOpening(id).letters.join(' ');
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(id);
    if (out.length >= n) break;
  }
  return out;
}

function shuffle<T>(xs: readonly T[], rnd: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

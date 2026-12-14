// Section 4 (A40c): the short vowels. The child reads a letter with fatha, kasra or damma
// (a « syllable »): first sees the new mark and hears it, then hears a syllable and touches it
// among others, and (Grands) reads a syllable and touches how it sounds.
//
// Syllables are built from letters.ts with combining marks (phrases.ts `syllable`): reading
// exercises, never Quran text. Their spelling, the letter groups, the sound-alike letters kept
// apart and the number of choices are pedagogical content « à valider » (docs/A-VALIDER.md).
//
// A syllable id is "<letterId>.<vowel>", e.g. "ba.kasra" (same as its recording id
// `ar.syl.ba.kasra`, docs/RECORDING-LIST.md). Pure TypeScript, no React Native.

import { getLetter, LETTERS } from './letters';
import { SHORT_VOWELS, syllable, type ShortVowel } from './phrases';
import type { Utterance } from './voice';

export { SHORT_VOWELS, type ShortVowel };

export type SyllableId = string;

export const syllableId = (letterId: string, vowel: ShortVowel): SyllableId => `${letterId}.${vowel}`;

export function parseSyllable(id: SyllableId): { letterId: string; vowel: ShortVowel } {
  const [letterId, vowel] = id.split('.');
  if (!SHORT_VOWELS.includes(vowel as ShortVowel)) throw new RangeError(`Unknown syllable ${id}`);
  getLetter(letterId); // throws on an unknown letter
  return { letterId, vowel: vowel as ShortVowel };
}

export function isSyllableId(id: string): boolean {
  try {
    parseSyllable(id);
    return true;
  } catch {
    return false;
  }
}

/** What the syllable sounds like (synthetic voice now, the teacher's recording later). */
export function syllableSpeech(id: SyllableId): Utterance {
  const { letterId, vowel } = parseSyllable(id);
  return syllable(letterId, vowel);
}

/** The written syllable: letter (alif carries a hamza) + its vowel mark, e.g. بِ. */
export function syllableText(id: SyllableId): string {
  return syllableSpeech(id).text;
}

/**
 * The syllable without its vowel mark (the base the mark sits on). Drawn on top of the whole
 * syllable in another colour, it leaves only the mark coloured (components/VowelSyllable).
 */
export function syllableBase(id: SyllableId): string {
  const text = syllableText(id);
  return text.slice(0, -1);
}

/** Skill of a short vowel, e.g. "rule:fatha" (curriculum unit rules, mastery). */
export const vowelSkill = (vowel: ShortVowel) => `rule:${vowel}`;

/**
 * The 28 letters in four groups of seven, in the Qaida order: one lesson per group in each
 * vowel unit, so every letter is read with every vowel (« à valider »).
 */
export const S4_GROUPS: readonly (readonly string[])[] = [0, 1, 2, 3].map((g) => LETTERS.slice(g * 7, g * 7 + 7).map((l) => l.id));

/**
 * Letters that sound alike to a French ear, especially with a synthetic voice (ء/ع, ح/ه, ت/ط,
 * د/ض, ذ/ز/ظ, س/ص/ث, ك/ق). They are never put side by side when the child must tell letters
 * apart by ear in this section: here the point is the vowel, not the articulation (« à valider »).
 */
export const SOUND_ALIKE: readonly (readonly string[])[] = [
  ['alif', 'ayn'],
  ['ha', 'haa'],
  ['ta', 'taa'],
  ['dal', 'dad'],
  ['dhal', 'zay', 'zaa'],
  ['sin', 'sad', 'tha'],
  ['kaf', 'qaf'],
];

export function soundsAlike(a: string, b: string): boolean {
  return a === b || SOUND_ALIKE.some((g) => g.includes(a) && g.includes(b));
}

/** What the child must tell apart: the vowel on one letter, or the letter under one vowel. */
export type Contrast = 'vowel' | 'letter';

function shuffle<T>(xs: readonly T[], rnd: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export type ChoiceInput = {
  target: SyllableId;
  contrast: Contrast;
  /** Vowels the child has met so far in the section (choices of a vowel contrast). */
  vowels: readonly ShortVowel[];
  /** Letters of the lesson (other letters of a letter contrast come from here first). */
  pool: readonly string[];
  /** Number of cards wanted, target included. */
  count: number;
};

/**
 * The cards of a syllable exercise, target included, shuffled.
 * - Vowel contrast: the same letter with each vowel met (2 or 3 cards: never more, so the child
 *   only has to look at the mark). With a single vowel met, falls back to a letter contrast.
 * - Letter contrast: the same vowel on other letters of the lesson (then of the alphabet),
 *   never a sound-alike letter.
 */
export function syllableChoices(input: ChoiceInput, rnd: () => number): SyllableId[] {
  const { letterId, vowel } = parseSyllable(input.target);
  const vowels = input.vowels.includes(vowel) ? input.vowels : [...input.vowels, vowel];
  if (input.contrast === 'vowel' && vowels.length >= 2) {
    const others = shuffle(vowels.filter((v) => v !== vowel), rnd).slice(0, Math.max(1, input.count - 1));
    return shuffle([input.target, ...others.map((v) => syllableId(letterId, v))], rnd);
  }
  const ok = (id: string) => !soundsAlike(id, letterId);
  const fromPool = shuffle(input.pool.filter(ok), rnd);
  const rest = shuffle(LETTERS.map((l) => l.id).filter((id) => ok(id) && !input.pool.includes(id)), rnd);
  const others: string[] = [];
  for (const id of [...fromPool, ...rest]) {
    if (others.length >= input.count - 1) break;
    if (others.some((o) => soundsAlike(o, id))) continue; // two distractors that sound alike: keep one
    others.push(id);
  }
  return shuffle([input.target, ...others.map((id) => syllableId(id, vowel))], rnd);
}

/**
 * How a syllable is written in Latin letters for the reading cards (Grands), e.g. « bi »,
 * « kou ». `consonants` = the French transcription of each letter (fr.vowels.consonants).
 */
export function syllableLatin(id: SyllableId, consonants: Readonly<Record<string, string>>, vowelSounds: Readonly<Record<ShortVowel, string>>): string {
  const { letterId, vowel } = parseSyllable(id);
  return `${consonants[letterId] ?? ''}${vowelSounds[vowel]}`;
}

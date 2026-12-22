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
//
// Section 5 (A40d): the « vowel » of a syllable can also be a tanwin ("ba.fathatan", recording
// `ar.tanwin.ba.fathatan`): same exercises, same screens. `Mark` = a short vowel or a tanwin.
//
// Section 6 (A40e): or a long vowel (madd): "ba.madd-alif" = the letter, its short vowel and the
// madd letter (بَا, recording `ar.madd.ba.fatha`). Never on alif itself (phrases.ts `madd`).
//
// Section 7 (A40f): or a closed syllable: "ba.sukun-kasra" = alif with hamza and the short vowel,
// then the letter with a sukun (إِبْ, « ib », recording `ar.sukun.ba.kasra`). The id keeps the
// letter that carries the sukun. Never on alif, waw or ya (phrases.ts `SUKUN_LETTER_IDS`).
//
// Section 8 (A40g): or a doubled letter: "ba.shadda-fatha" = alif with hamza and the short vowel,
// then the letter with a shadda and the same vowel (أَبَّ, « abba », recording `ar.shadda.ba.fatha`).
// Same letters as the sukun. Its partner is the closed syllable (« ab » or « abba »?).

import { getLetter, LETTERS } from './letters';
import { madd, shadda, SHORT_VOWELS, sukun, SUKUN_LETTER_IDS, syllable, tanwin, TANWINS, type ShortVowel, type Tanwin } from './phrases';
import type { Utterance } from './voice';

export { SHORT_VOWELS, TANWINS, type ShortVowel, type Tanwin };

/** A40e — the long vowels: the short vowel followed by its madd letter (alif, ya, waw). */
export type Madd = 'madd-alif' | 'madd-ya' | 'madd-waw';
/** In the order of the Qaida (and of the section 6 units): alif, ya, waw. */
export const MADDS: readonly Madd[] = ['madd-alif', 'madd-ya', 'madd-waw'];
/** The short vowel each madd lengthens. */
const MADD_VOWEL: Readonly<Record<Madd, ShortVowel>> = { 'madd-alif': 'fatha', 'madd-ya': 'kasra', 'madd-waw': 'damma' };

/**
 * A40f — the closed syllables: a short vowel on alif with hamza, then the letter with a sukun
 * (أَبْ « ab », إِبْ « ib », أُبْ « oub »), in the order of the vowels.
 */
export type Sukun = 'sukun-fatha' | 'sukun-kasra' | 'sukun-damma';
export const SUKUNS: readonly Sukun[] = ['sukun-fatha', 'sukun-kasra', 'sukun-damma'];
const SUKUN_VOWEL: Readonly<Record<Sukun, ShortVowel>> = { 'sukun-fatha': 'fatha', 'sukun-kasra': 'kasra', 'sukun-damma': 'damma' };

/**
 * A40g — the doubled letters: a short vowel on alif with hamza, then the letter with a shadda and
 * the same vowel (أَبَّ « abba », إِبِّ « ibbi », أُبُّ « oubbou »), in the order of the vowels.
 */
export type Shadda = 'shadda-fatha' | 'shadda-kasra' | 'shadda-damma';
export const SHADDAS: readonly Shadda[] = ['shadda-fatha', 'shadda-kasra', 'shadda-damma'];
const SHADDA_VOWEL: Readonly<Record<Shadda, ShortVowel>> = { 'shadda-fatha': 'fatha', 'shadda-kasra': 'kasra', 'shadda-damma': 'damma' };

/**
 * The sign that gives a letter its sound in sections 4 to 8: a short vowel, a tanwin, a madd, a
 * sukun after a short vowel, or a shadda.
 */
export type Mark = ShortVowel | Tanwin | Madd | Sukun | Shadda;
export const MARKS: readonly Mark[] = [...SHORT_VOWELS, ...TANWINS, ...MADDS, ...SUKUNS, ...SHADDAS];

export const isTanwin = (m: Mark): m is Tanwin => (TANWINS as readonly string[]).includes(m);
export const isMadd = (m: Mark): m is Madd => (MADDS as readonly string[]).includes(m);
export const isSukun = (m: Mark): m is Sukun => (SUKUNS as readonly string[]).includes(m);
export const isShadda = (m: Mark): m is Shadda => (SHADDAS as readonly string[]).includes(m);

/**
 * The short vowel a tanwin doubles (fathatan → fatha), a madd lengthens (madd-ya → kasra), a
 * closed syllable starts with (sukun-damma → damma) or a shadda syllable is read with
 * (shadda-kasra → kasra).
 */
export const shortOf = (m: Mark): ShortVowel =>
  isMadd(m) ? MADD_VOWEL[m] : isSukun(m) ? SUKUN_VOWEL[m] : isShadda(m) ? SHADDA_VOWEL[m]
    : SHORT_VOWELS[TANWINS.indexOf(m as Tanwin)] ?? (m as ShortVowel);

/**
 * The mark this one is most easily mixed up with, shown beside it on the cards: the short vowel
 * of a tanwin, a madd or a closed syllable; the closed syllable of a shadda (« ab » or « abba »?,
 * A40g). A short vowel is its own partner.
 */
export const partnerOf = (m: Mark): Mark => (isShadda(m) ? SUKUNS[SHORT_VOWELS.indexOf(shortOf(m))] : shortOf(m));

/** Whether a letter can carry this mark: no madd on alif, no sukun nor shadda on alif, waw or ya. */
export function canCarry(letterId: string, m: Mark): boolean {
  if (isMadd(m)) return letterId !== 'alif';
  if (isSukun(m) || isShadda(m)) return SUKUN_LETTER_IDS.includes(letterId);
  return true;
}

export type SyllableId = string;

export const syllableId = (letterId: string, vowel: Mark): SyllableId => `${letterId}.${vowel}`;

export function parseSyllable(id: SyllableId): { letterId: string; vowel: Mark } {
  const parts = id.split('.');
  const [letterId, vowel] = parts;
  if (parts.length !== 2 || !MARKS.includes(vowel as Mark)) throw new RangeError(`Unknown syllable ${id}`);
  getLetter(letterId); // throws on an unknown letter
  if (!canCarry(letterId, vowel as Mark)) throw new RangeError(`No ${vowel} on ${letterId}: ${id}`);
  return { letterId, vowel: vowel as Mark };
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
  if (isMadd(vowel)) return madd(letterId, shortOf(vowel));
  if (isSukun(vowel)) return sukun(letterId, shortOf(vowel));
  if (isShadda(vowel)) return shadda(letterId, shortOf(vowel));
  return isTanwin(vowel) ? tanwin(letterId, vowel) : syllable(letterId, vowel);
}

/** The written syllable: letter (alif carries a hamza) + its vowel mark, e.g. بِ. */
export function syllableText(id: SyllableId): string {
  return syllableSpeech(id).text;
}

/** Arabic vowel marks (fathatan … sukun), combining: they have no width of their own. */
const MARK_CHARS = /[\u064B-\u0652]/g;

/**
 * The syllable without its vowel mark (the base the mark sits on). Drawn on top of the whole
 * syllable in another colour, it leaves only the mark coloured (components/VowelSyllable).
 * A40d: the tanwin fath keeps its alif support (بًا → با), so the letters still join the same way.
 * A40f: a closed syllable keeps its hamza (أَبْ → أب): the short vowel and the sukun are coloured.
 * A40g: so does a shadda syllable (أَبَّ → أب): both vowels and the shadda are coloured.
 */
export function syllableBase(id: SyllableId): string {
  return syllableText(id).replace(MARK_CHARS, '');
}

const ZWJ = '\u200D';

/**
 * What VowelSyllable draws on top of the whole syllable in the letter colour, so that only what
 * changes the sound stays in the mark colour. `ink` is drawn, `hidden` is laid out but invisible.
 * - Short vowel, tanwin: the letters without the mark (`syllableBase`), nothing hidden.
 * - Madd (A40e): only the letter; the vowel AND the madd letter stay coloured (بَا: ب in ink, the
 *   fatha and the alif in colour). A zero width joiner on both sides of the cut keeps the letter
 *   joined to its madd letter, as in A40a's coloured letter in a word.
 */
export function syllableOverlay(id: SyllableId): { ink: string; hidden: string } {
  const { letterId, vowel } = parseSyllable(id);
  if (!isMadd(vowel)) return { ink: syllableBase(id), hidden: '' };
  const base = syllableBase(id); // letter + madd letter, e.g. با
  const letter = getLetter(letterId);
  const head = base.slice(0, letter.char.length);
  const tail = base.slice(letter.char.length);
  return letter.joinsNext ? { ink: head + ZWJ, hidden: ZWJ + tail } : { ink: head, hidden: tail };
}

/** Skill of a mark, e.g. "rule:fatha", "rule:fathatan", "rule:madd-alif" (unit rules, mastery). */
export const vowelSkill = (vowel: Mark) => `rule:${vowel}`;

/**
 * The 28 letters in four groups of seven, in the Qaida order: one lesson per group in each
 * vowel unit, so every letter is read with every vowel (« à valider »).
 */
export const S4_GROUPS: readonly (readonly string[])[] = [0, 1, 2, 3].map((g) => LETTERS.slice(g * 7, g * 7 + 7).map((l) => l.id));

/**
 * Section 6 (A40e): the same groups without alif, which cannot carry a madd itself (6, 7, 7, 7
 * letters, « à valider »).
 */
export const S6_GROUPS: readonly (readonly string[])[] = S4_GROUPS.map((g) => g.filter((id) => id !== 'alif'));

/**
 * Section 7 (A40f): the same groups without alif, waw and ya, which do not end a closed syllable
 * here (6, 7, 7, 5 letters, « à valider »).
 */
export const S7_GROUPS: readonly (readonly string[])[] = S4_GROUPS.map((g) => g.filter((id) => SUKUN_LETTER_IDS.includes(id)));

/** Section 8 (A40g): the same letters as section 7 (6, 7, 7, 5, « à valider »). */
export const S8_GROUPS: readonly (readonly string[])[] = S7_GROUPS;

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
  /** Vowels (or tanwins) the child tells apart in this unit (choices of a vowel contrast). */
  vowels: readonly Mark[];
  /** Letters of the lesson (other letters of a letter contrast come from here first). */
  pool: readonly string[];
  /** Number of cards wanted, target included. */
  count: number;
};

/**
 * The cards of a syllable exercise, target included, shuffled.
 * - Vowel contrast: the same letter with each vowel met (2 or 3 cards: never more, so the child
 *   only has to look at the mark). With a single vowel met, falls back to a letter contrast.
 *   A tanwin target always comes with its short vowel when it is in `vowels` (A40d).
 * - Letter contrast: the same vowel on other letters of the lesson (then of the alphabet),
 *   never a sound-alike letter.
 */
export function syllableChoices(input: ChoiceInput, rnd: () => number): SyllableId[] {
  const { letterId, vowel } = parseSyllable(input.target);
  const vowels = input.vowels.includes(vowel) ? input.vowels : [...input.vowels, vowel];
  if (input.contrast === 'vowel' && vowels.length >= 2) {
    // A40d: a tanwin is always shown beside its short vowel when both are met (« ba » or « bane »?).
    // A40e: a madd too (« ba » or « baa »?): long against short is what section 6 teaches.
    // A40f: a closed syllable too (« ab » or « ba »?): where the vowel is heard, before or after.
    // A40g: a shadda beside its closed syllable (« ab » or « abba »?): the letter read twice.
    const partner = partnerOf(vowel) !== vowel && vowels.includes(partnerOf(vowel)) ? [partnerOf(vowel)] : [];
    const rest = shuffle(vowels.filter((v) => v !== vowel && !partner.includes(v)), rnd);
    const others = [...partner, ...rest].slice(0, Math.max(1, input.count - 1));
    return shuffle([input.target, ...others.map((v) => syllableId(letterId, v))], rnd);
  }
  // A40e: no madd on alif, so a madd card never shows alif. A40f, A40g: nor a sukun or shadda card alif, waw, ya.
  const ok = (id: string) => !soundsAlike(id, letterId) && canCarry(id, vowel);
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
 * A40f: a closed syllable is the vowel then the letter (« ab », « oush », « ane »).
 * A40g: a shadda syllable doubles the letter between two vowels (« abba », « inni »); a letter
 * written with two Latin letters gets a hyphen (« ash-sha »), easier to read than « ashsha ».
 */
export function syllableLatin(id: SyllableId, consonants: Readonly<Record<string, string>>, vowelSounds: Readonly<Record<Mark, string>>): string {
  const { letterId, vowel } = parseSyllable(id);
  if (isSukun(vowel)) {
    // « an, in, am » at the end of a word are read as nasal sounds in French: « ane, ine, ame »
    // (same choice as the tanwin cards, A40d).
    const end = consonants[letterId] ?? '';
    return `${vowelSounds[vowel]}${end === 'n' || end === 'm' ? `${end}e` : end}`;
  }
  if (isShadda(vowel)) {
    const c = consonants[letterId] ?? '';
    const v = vowelSounds[vowel];
    return [...c].length > 1 ? `${v}${c}-${c}${v}` : `${v}${c}${c}${v}`;
  }
  return `${consonants[letterId] ?? ''}${vowelSounds[vowel]}`;
}

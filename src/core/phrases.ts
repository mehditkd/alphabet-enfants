// Builds the utterances the app says, and the full list of what a teacher must record
// (docs/RECORDING-LIST.md). Each utterance id is a recording id: when a human recording
// exists for that id it replaces the synthetic voice, without touching the screens.
//
// Arabic syllables are built from the letters with combining marks. They are reading
// exercises, not Quranic text. Their exact list and spelling are « à valider » by the
// teacher (Qaida Nourania conventions: alif carries a hamza when it has a vowel, tanwin
// fath written with an alif support, etc.).

import { fr, type VoicePhraseId } from '../i18n/fr';
import { LETTERS, getLetter } from './letters';
import type { Utterance } from './voice';

const FATHA = 'َ';
const KASRA = 'ِ';
const DAMMA = 'ُ';
const FATHATAN = 'ً';
const KASRATAN = 'ٍ';
const DAMMATAN = 'ٌ';
const ALIF = 'ا';
const WAW = 'و';
const YA = 'ي';
const SUKUN = 'ْ';
const SHADDA = 'ّ';

export type ShortVowel = 'fatha' | 'kasra' | 'damma';
export type Tanwin = 'fathatan' | 'kasratan' | 'dammatan';
export const SHORT_VOWELS: readonly ShortVowel[] = ['fatha', 'kasra', 'damma'];
export const TANWINS: readonly Tanwin[] = ['fathatan', 'kasratan', 'dammatan'];

/** French sentence by id. */
export function phrase(id: VoicePhraseId): Utterance {
  return { id: `fr.${id}`, text: fr.voice[id], lang: 'fr' };
}

/** Name of the letter (« bāʾ »). */
export function letterName(letterId: string): Utterance {
  const l = getLetter(letterId);
  return { id: `ar.name.${l.id}`, text: l.nameAr, lang: 'ar', rate: 0.8 };
}

/**
 * A63 (Mehdi, 17/12: « on oublie le système de son, mets directement le nom de la lettre ») —
 * what the child HEARS for a letter in the letter lessons: its name for now. Switch to 'sound'
 * when the 28 short sounds (أَ بَ تَ …) are recorded and validated.
 */
export const LETTER_VOICE: 'name' | 'sound' = 'name';

/** The letter as heard in the letter lessons (name for now, see LETTER_VOICE). */
export function letterHeard(letterId: string): Utterance {
  return LETTER_VOICE === 'name' ? letterName(letterId) : letterSound(letterId);
}

/** The letter's sound, with fatha, as said in the first lessons (same recording as the fatha syllable). */
export function letterSound(letterId: string): Utterance {
  const l = getLetter(letterId);
  return { id: `ar.syl.${l.id}.fatha`, text: l.sound, lang: 'ar', rate: 0.75 };
}

// Alif cannot carry a vowel itself: the vowel sits on a hamza (أ above, إ below).
function vowelBase(letterId: string, below: boolean): string {
  const l = getLetter(letterId);
  if (l.id === 'alif') return below ? 'إ' : 'أ';
  return l.char;
}

/** Letter + short vowel, e.g. بَ بِ بُ. */
export function syllable(letterId: string, vowel: ShortVowel): Utterance {
  const mark = { fatha: FATHA, kasra: KASRA, damma: DAMMA }[vowel];
  const text = vowelBase(letterId, vowel === 'kasra') + mark;
  return { id: `ar.syl.${letterId}.${vowel}`, text, lang: 'ar', rate: 0.75 };
}

/** Letter + tanwin, e.g. بًا بٍ بٌ (tanwin fath written with its alif support). */
export function tanwin(letterId: string, t: Tanwin): Utterance {
  const base = vowelBase(letterId, t === 'kasratan');
  const text = t === 'fathatan' ? base + FATHATAN + (letterId === 'alif' ? '' : ALIF)
    : base + (t === 'kasratan' ? KASRATAN : DAMMATAN);
  return { id: `ar.tanwin.${letterId}.${t}`, text, lang: 'ar', rate: 0.75 };
}

/** Letter + long vowel (madd), e.g. بَا بِي بُو. Not defined for alif itself. */
export function madd(letterId: string, vowel: ShortVowel): Utterance {
  if (letterId === 'alif') throw new RangeError('No madd syllable on alif alone');
  const l = getLetter(letterId);
  const text = vowel === 'fatha' ? l.char + FATHA + ALIF
    : vowel === 'kasra' ? l.char + KASRA + YA
    : l.char + DAMMA + WAW;
  return { id: `ar.madd.${letterId}.${vowel}`, text, lang: 'ar', rate: 0.7 };
}

/**
 * A40f — the letters a closed syllable can end on (section 7): every letter but alif (no sukun
 * on the hamza carrier here), waw and ya (with a sukun they make a long vowel or a « leen »
 * sound, another lesson of the Qaida). « À valider ».
 */
export const SUKUN_LETTER_IDS: readonly string[] = LETTERS.filter((l) => !['alif', 'waw', 'ya'].includes(l.id)).map((l) => l.id);

/**
 * Closed syllable (A40f): alif with hamza and a short vowel, then the letter with a sukun, e.g.
 * أَبْ إِبْ أُبْ (« ab, ib, oub »), as in the first sukun lesson of the Qaida.
 */
export function sukun(letterId: string, vowel: ShortVowel): Utterance {
  if (!SUKUN_LETTER_IDS.includes(letterId)) throw new RangeError(`No closed syllable on ${letterId}`);
  const head = syllable('alif', vowel).text;
  return { id: `ar.sukun.${letterId}.${vowel}`, text: head + getLetter(letterId).char + SUKUN, lang: 'ar', rate: 0.7 };
}

/**
 * A40g — the shadda (section 8), as in the first shadda lesson of the Qaida: alif with hamza and
 * a short vowel, then the letter with a shadda and the same vowel, e.g. أَبَّ إِبِّ أُبُّ (« abba,
 * ibbi, oubbou »): the letter is read twice, first closed (like the sukun of section 7), then
 * with its vowel. Same letters as the sukun (not alif, waw, ya). « À valider ».
 */
export function shadda(letterId: string, vowel: ShortVowel): Utterance {
  if (!SUKUN_LETTER_IDS.includes(letterId)) throw new RangeError(`No shadda syllable on ${letterId}`);
  const head = syllable('alif', vowel).text;
  const mark = { fatha: FATHA, kasra: KASRA, damma: DAMMA }[vowel];
  return { id: `ar.shadda.${letterId}.${vowel}`, text: head + getLetter(letterId).char + SHADDA + mark, lang: 'ar', rate: 0.7 };
}

/** Instruction followed by a letter name: « Touche la lettre … bāʾ ». */
export function withLetter(id: VoicePhraseId, letterId: string): Utterance[] {
  return [phrase(id), letterName(letterId)];
}

const PRAISES: readonly VoicePhraseId[] = ['praise.1', 'praise.2', 'praise.3', 'praise.4', 'praise.5', 'praise.6'];
const GENTLE: readonly VoicePhraseId[] = ['gentle.1', 'gentle.2', 'gentle.3'];

function pickOther(list: readonly VoicePhraseId[], rng: () => number, avoid?: string): Utterance {
  const choices = list.filter((id) => `fr.${id}` !== avoid);
  return phrase(choices[Math.floor(rng() * choices.length) % choices.length]);
}

/** A random praise, never the same as the previous one (`avoid` = last utterance id). */
export function randomPraise(rng: () => number = Math.random, avoid?: string): Utterance {
  return pickOther(PRAISES, rng, avoid);
}

/** A random calm correction, never the same as the previous one. */
export function randomGentle(rng: () => number = Math.random, avoid?: string): Utterance {
  return pickOther(GENTLE, rng, avoid);
}

// --- Recording list -----------------------------------------------------------------------

export type RecordingSection = { title: string; note: string; items: Utterance[] };

export function recordingList(): RecordingSection[] {
  const others = LETTERS.filter((l) => l.id !== 'alif');
  return [
    {
      title: 'Consignes et encouragements (français)',
      note: 'Voix calme et chaleureuse, articulée lentement pour un enfant de 4 ans. Une phrase par fichier.',
      items: (Object.keys(fr.voice) as VoicePhraseId[]).map(phrase),
    },
    {
      title: 'Noms des lettres (arabe)',
      note: 'Le nom complet de chaque lettre, lentement, comme dans la Qaida.',
      items: LETTERS.map((l) => letterName(l.id)),
    },
    {
      title: 'Voyelles courtes (arabe)',
      note: 'Chaque lettre avec fatha, kasra et damma (section 4). La fatha sert aussi de « son de la lettre » dès la section 1 : son bref et net, depuis le bon point d’articulation.',
      items: LETTERS.flatMap((l) => SHORT_VOWELS.map((v) => syllable(l.id, v))),
    },
    {
      title: 'Tanwin (arabe)',
      note: 'Chaque lettre avec tanwin fath, kasr et damm (section 5).',
      items: LETTERS.flatMap((l) => TANWINS.map((t) => tanwin(l.id, t))),
    },
    {
      title: 'Voyelles longues — madd (arabe)',
      note: 'Allongement de deux temps (section 6).',
      items: others.flatMap((l) => SHORT_VOWELS.map((v) => madd(l.id, v))),
    },
    {
      title: 'Syllabes fermées — soukoun (arabe)',
      note: 'Alif avec hamza et une voyelle courte, puis la lettre avec soukoun : « ab, ib, oub » (section 7). La dernière lettre s’entend nettement, sans voyelle ajoutée.',
      items: SUKUN_LETTER_IDS.flatMap((id) => SHORT_VOWELS.map((v) => sukun(id, v))),
    },
    {
      title: 'Chadda (arabe)',
      note: 'Alif avec hamza et une voyelle courte, puis la lettre avec chadda et la même voyelle : « abba, ibbi, oubbou » (section 8). La lettre doublée s’entend deux fois : on s’appuie dessus, puis on lit sa voyelle.',
      items: SUKUN_LETTER_IDS.flatMap((id) => SHORT_VOWELS.map((v) => shadda(id, v))),
    },
  ];
}

export function renderRecordingList(): string {
  const sections = recordingList();
  const total = sections.reduce((n, s) => n + s.items.length, 0);
  const lines = [
    '# Liste des enregistrements',
    '',
    '> Fichier généré par `UPDATE_RECORDINGS=1 npx vitest run tests/voice.test.ts` depuis `src/core/phrases.ts` et `src/i18n/fr.ts` : ne pas éditer à la main.',
    '> Tout le contenu est **à valider** par l’enseignant de Mehdi (liste, orthographe, prononciation).',
    '',
    'Tout ce que l’enseignant devra enregistrer pour remplacer la voix de synthèse. Consignes techniques :',
    '',
    '- un fichier par ligne, nommé exactement comme l’identifiant (`fr.praise.1.m4a`, `ar.syl.ba.fatha.m4a`) ;',
    '- format m4a (AAC) mono 44,1 kHz, pièce calme, sans écho ;',
    '- 0,2 s de silence au début et à la fin, aucun fond sonore ni musique ;',
    '- même voix et même distance du micro pour toute une section.',
    '',
    `Total : **${total} enregistrements**. La lecture de mots sera ajoutée avec le curriculum. Les versets de la section 9 viennent d’un récitateur (A41).`,
  ];
  for (const s of sections) {
    lines.push('', `## ${s.title} (${s.items.length})`, '', s.note, '', '| Identifiant | Texte |', '|---|---|');
    for (const u of s.items) lines.push(`| \`${u.id}\` | ${u.text} |`);
  }
  return lines.join('\n') + '\n';
}

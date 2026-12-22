// The curriculum as data: sections → units → lessons → exercises, following the order of the
// Qaida Nourania (docs/SPEC.md). All 9 sections are detailed (section 9: A41).
//
// EVERYTHING HERE IS PEDAGOGICAL CONTENT « À VALIDER » (order, grouping, gates, exercise mix)
// until Mehdi validates it: see docs/CURRICULUM.md (generated) and docs/A-VALIDER.md.
//
// Lesson and unit ids are stored in the child's progress (lessons_done): never rename one.
// No Arabic text is written here: letters come from letters.ts, Quranic text from quran.ts
// (verse references only).
//
// Pure TypeScript, no React Native.

import { fr } from '../i18n/fr';
import { GAME_KINDS, hasDotsGame, planGame } from './games';

const t = fr.curriculum;
import { positionIn, wordFor, type JoinedPosition } from './joinedWords';
import { LETTERS, confusables, getLetter, type Position } from './letters';
import { isMastered, topConfusions, type Learner } from './mastery';
import { getOpening, openingDistractors, openingId, openingSkill, registerOpenings, type Opening } from './openings';
import { orderParts, surahNames, surahVerseIds, verseChunks, verseSkill, verseWords, type VerseId } from './verses';
import { MADDS, S4_GROUPS, S6_GROUPS, S7_GROUPS, S8_GROUPS, SHADDAS, SHORT_VOWELS, SUKUNS, syllableChoices, syllableId, TANWINS, vowelSkill, type Contrast, type Mark } from './syllables';

export type Level = 'petits' | 'grands';
export type SkillKind = 'recognize' | 'sound' | 'forms' | 'trace' | 'say'; // say: A61, only when an adult checks
/** "<letterId>:<kind>" (see mastery.ts), or "rule:<name>" for reading rules (sections 4–8). */
export type SkillId = string;

export const PEDAGOGY_STATUS = 'à valider' as const;

export const skillId = (letterId: string, kind: SkillKind): SkillId => `${letterId}:${kind}`;

export type ExerciseKind =
  | 'discover' // see the letter big, hear its name and sound (no answer to give)
  | 'listen-tap' // hear the letter's name, touch it among the choices
  | 'find-by-dots' // same as listen-tap, but every choice has the same base shape
  | 'sound-pair' // hear the letter's sound (with fatha), touch the matching letter
  | 'trace' // trace the letter with a finger (isolated form, or the joined form at `position`)
  | 'discover-forms' // see the 4 forms of a letter side by side, hear its name
  | 'match-forms' // see one joined form, touch the isolated letter it belongs to
  | 'find-in-word' // see a chain of joined letters with one in colour, touch that letter (A40a)
  | 'assemble' // put the letters of a short combination in order (right to left)
  | 'discover-opening' // A40b: see a surah's opening (official text), hear and touch its letters
  | 'read-opening' // A40b: see the opening, touch the card with its letters one by one
  | 'find-opening' // A40b: hear the letters of an opening, touch the opening among others
  | 'discover-vowel' // A40c: see a vowel mark on letters (coloured), touch them to hear the syllables
  | 'listen-syllable' // A40c: hear a syllable, touch it among others
  | 'read-syllable' // A40c (Grands): see a syllable, touch how it sounds (Latin cards that speak)
  // A61 (Mehdi: « plus interactif ») — mini-games and speaking (games.ts):
  | 'hunt' // touch every copy of the letter in a grid
  | 'yes-no' // letters come one by one: is it the letter? oui / non
  | 'memory' // turn cards over to pair each letter with its sound
  | 'odd-one-out' // four cards, one is different: touch it
  | 'same-diff' // hear two sounds: the same or different?
  | 'dots' // the letter without its dots: put the right dots
  | 'flash' // flash challenge: as many letters as possible in 30 s
  | 'repeat' // « répète après moi »: the child records the sound, hears it next to the model
  | 'say-sound' // see the letter, say its sound, then hear the right one
  | 'match' // A63 « Relie »: hear a letter, link it to the right letter (lines)
  // A41 — section 9, reading the Quran (official text, verses.ts):
  | 'read-verse' // read a verse aloud, touching its words in reading order (guided the first time)
  | 'order-verse' // put the words of a short verse back in reading order
  | 'name-choice'; // A64: see a letter, find its name among three names heard
// A40d: section 5 (tanwin) uses the same three syllable exercises, with a tanwin as the mark.
// A40e: section 6 (long vowels) too, with a madd as the mark.
// A40f: section 7 (sukun) too, with a closed syllable (« ab ») as the mark.
// A40g: section 8 (shadda) too, with a doubled letter (« abba ») as the mark.

/** Exercises without answer choices. */
const NO_CHOICES: ReadonlySet<ExerciseKind> = new Set<ExerciseKind>(['discover', 'trace', 'discover-forms', 'assemble', 'discover-opening', 'discover-vowel', 'read-verse', 'order-verse', ...GAME_KINDS]);

/** A40b: exercises whose target and choices are openings ("2-1"), not letters. */
export const OPENING_KINDS: ReadonlySet<ExerciseKind> = new Set<ExerciseKind>(['discover-opening', 'read-opening', 'find-opening']);

/** A40c: exercises whose target and choices are syllables ("ba.kasra", syllables.ts), not letters. */
export const SYLLABLE_KINDS: ReadonlySet<ExerciseKind> = new Set<ExerciseKind>(['discover-vowel', 'listen-syllable', 'read-syllable']);

export type ExerciseSpec = {
  kind: ExerciseKind;
  target: string; // letter id, opening id ("2-1", OPENING_KINDS, A40b) or syllable id ("ba.kasra", SYLLABLE_KINDS, A40c)
  skills: readonly SkillId[]; // updated in mastery.ts when the child answers (empty for discover*)
  position?: Exclude<Position, 'isolated'>; // match-forms, find-in-word, trace: which joined form
  letters?: readonly string[]; // assemble, find-in-word: letter ids in reading order (right to left)
  index?: number; // find-in-word: place of the coloured letter (the target) in `letters`; odd-one-out: the odd cell
  deck?: readonly string[]; // memory: the cards, in order (games.ts card())
  grandsOnly?: boolean; // skipped for Petits (shorter lessons)
  fromMemory?: boolean; // trace (A64): write without the model, only the start point
  // A40c — syllables
  contrast?: Contrast; // listen/read-syllable: tell apart the vowels on one letter, or the letters
  vowels?: readonly Mark[]; // vowels (or tanwins, A40d) told apart in the unit (choices of a vowel contrast)
  pool?: readonly string[]; // letters of the lesson (choices of a letter contrast); discover-vowel: syllables shown
  // A41 — verses
  guided?: boolean; // read-verse: Nour's light shows each word (first reading, nothing recorded)
  part?: readonly [number, number]; // order-verse: the words [from, to) of the verse to put in order
};

/** A41: exercises whose target is a verse ("1:2", verses.ts), not a letter. */
export const VERSE_KINDS: ReadonlySet<ExerciseKind> = new Set<ExerciseKind>(['read-verse', 'order-verse']);

export type LessonKind = 'learn' | 'practice' | 'review';

export type Lesson = {
  id: string;
  unitId: string;
  kind: LessonKind;
  title: string;
  newLetters: readonly string[]; // letters introduced by this lesson (section 1)
  known: readonly string[]; // letters the child has met when starting this lesson (incl. new ones)
  exercises: readonly ExerciseSpec[];
  tutorial?: boolean; // first lesson of the app: the animated hand shows each gesture (A16)
  focus?: readonly string[]; // daily review (A15): the letters reviewed, shown on the start screen
  twins?: readonly [string, string]; // daily review (A64): the two letters the child mixes up, trained first
  formsOf?: string; // section 2 (A40a): the letter whose joined forms this lesson teaches
  openings?: readonly string[]; // section 3 (A40b): the openings of this lesson (start screen)
  syllables?: readonly string[]; // sections 4–7 (A40c → A40f): syllables shown on the start screen and the path
  verses?: readonly string[]; // section 9 (A41): the verses read in this lesson (ids "1:2")
};

export type VerseRef = { surah: number; ayah: number };

export type Unit = {
  id: string;
  sectionId: number;
  title: string;
  letters: readonly string[];
  lessons: readonly Lesson[];
  /** Skills that must be mastered (p ≥ 0.9) to unlock the next unit. */
  gate: readonly SkillId[];
  /** Section 3: opening verses made of these letters (text read from quran.ts, never written here). */
  muqattaat?: readonly { ref: VerseRef; letters: readonly string[] }[];
  /** Section 9: surah to read. */
  surah?: number;
  /** Sections 4–8: reading rules taught (skill ids "rule:…"). */
  rules?: readonly SkillId[];
};

export type Section = {
  id: number;
  title: string;
  goal: string;
  detail: 'detailed' | 'skeleton';
  pedagogy: typeof PEDAGOGY_STATUS;
  units: readonly Unit[];
};

// ---------------------------------------------------------------------------------------------
// Section 1 — the letters alone, in alphabetical (Qaida) order, which keeps families together.

const S1_UNITS: readonly (readonly string[])[] = [
  ['alif', 'ba'],
  ['ta', 'tha'],
  ['jim', 'ha', 'kha'],
  ['dal', 'dhal', 'ra', 'zay'],
  ['sin', 'shin', 'sad', 'dad'],
  ['taa', 'zaa', 'ayn', 'ghayn'],
  ['fa', 'qaf', 'kaf', 'lam'],
  ['mim', 'nun', 'haa', 'waw', 'ya'],
];

/** Look-alike letter groups worked together once each letter was seen alone (interleaving). */
const LOOKALIKE_GROUPS: readonly (readonly string[])[] = [
  ['ba', 'ta', 'tha', 'nun', 'ya'],
  ['jim', 'ha', 'kha'],
  ['dal', 'dhal', 'ra', 'zay'],
  ['sin', 'shin', 'sad', 'dad'],
  ['taa', 'zaa', 'ayn', 'ghayn'],
  ['fa', 'qaf', 'waw', 'mim'],
];

const ALL_IDS = LETTERS.map((l) => l.id);
const PETITS_MAX = 8;
const GRANDS_MAX = 12;

const ex = (kind: ExerciseKind, target: string, skills: SkillId[], extra: Partial<ExerciseSpec> = {}): ExerciseSpec =>
  ({ kind, target, skills, ...extra });
const recog = (id: string, kind: ExerciseKind = 'listen-tap') => ex(kind, id, [skillId(id, 'recognize')]);
const sound = (id: string) => ex('sound-pair', id, [skillId(id, 'sound')]);
const trace = (id: string) => ex('trace', id, [skillId(id, 'trace')]);
const grands = (e: ExerciseSpec): ExerciseSpec => ({ ...e, grandsOnly: true });
// A61 games. Their content (grid, sequence…) is drawn in planLesson (games.ts planGame).
const hunt = (id: string) => ex('hunt', id, [skillId(id, 'recognize')]);
const yesNo = (id: string) => ex('yes-no', id, [skillId(id, 'recognize')]);
const odd = (id: string) => ex('odd-one-out', id, [skillId(id, 'recognize')]);
const dots = (id: string) => ex('dots', id, [skillId(id, 'recognize')]);
const sameDiff = (id: string) => ex('same-diff', id, [skillId(id, 'sound')]);
const memory = (id: string) => ex('memory', id, [skillId(id, 'recognize')]); // A64: letters only
const flash = (id: string) => ex('flash', id, [skillId(id, 'recognize')]);
const repeat = (id: string) => ex('repeat', id, [skillId(id, 'say')]);
const saySound = (id: string) => ex('say-sound', id, [skillId(id, 'say')]);
const matchGame = (id: string) => ex('match', id, [skillId(id, 'sound')]);
// A64 (Mehdi, 22/12): see the letter, find its name among names heard (reading before hearing).
const nameChoice = (id: string) => ex('name-choice', id, [skillId(id, 'sound')]);
// A64: write the letter without its model (Grands), after writing it with the model.
const traceMemory = (id: string) => ex('trace', id, [skillId(id, 'trace')], { fromMemory: true });

/** Known look-alikes of a letter (same base shape), the ones we can interleave with. */
export function confusablesKnown(id: string, known: readonly string[]): string[] {
  return knownConfusables(id, known);
}

function knownConfusables(id: string, known: readonly string[]): string[] {
  return confusables(id).map((l) => l.id).filter((x) => known.includes(x));
}

/** Round-robin over per-letter exercise lists, so each letter comes back spaced out. */
function interleave(lists: ExerciseSpec[][]): ExerciseSpec[] {
  const out: ExerciseSpec[] = [];
  for (let i = 0; lists.some((l) => i < l.length); i++) for (const l of lists) if (i < l.length) out.push(l[i]);
  return out;
}

/** Rotates each letter's list by its index, so the first round mixes exercise kinds. */
function staggered(lists: ExerciseSpec[][]): ExerciseSpec[] {
  return interleave(lists.map((l, i) => [...l.slice(i % l.length), ...l.slice(0, i % l.length)]));
}

/** First PETITS_MAX exercises for everyone, the next ones for Grands only, never more than GRANDS_MAX. */
function capByLevel(list: ExerciseSpec[]): ExerciseSpec[] {
  return list.slice(0, GRANDS_MAX).map((e, i) => (i < PETITS_MAX ? e : grands(e)));
}

/**
 * A61 rhythm (Mehdi: « plus interactif, plus logique »): discover → say → find → play → write →
 * hear → play → say alone. Grands add a game with the previous letters and a second writing.
 */
function learnLetterExercises(id: string, known: readonly string[], previous: string | undefined): ExerciseSpec[] {
  const lookalikes = knownConfusables(id, known).length > 0;
  return [
    ex('discover', id, []),
    repeat(id),
    lookalikes ? recog(id, 'find-by-dots') : recog(id),
    nameChoice(id),
    sound(id),
    trace(id),
    hunt(id),
    saySound(id),
    grands(previous ? recog(previous) : odd(id)),
    grands(lookalikes && hasDotsGame(id) ? dots(id) : odd(id)),
    grands(previous ? matchGame(id) : sound(id)),
    grands(traceMemory(id)),
  ];
}

/** Practice: the unit letters in games, a memory when 3 letters are known, a flash challenge to end. */
function practiceExercises(ids: readonly string[], known: readonly string[]): ExerciseSpec[] {
  const first = ids[0];
  const last = ids[ids.length - 1];
  const core = staggered(ids.map((id) => [
    recog(id),
    sound(id),
    knownConfusables(id, known).length ? recog(id, 'find-by-dots') : odd(id),
  ]));
  const petits: ExerciseSpec[] = [
    core[0], matchGame(last), core[1], trace(last), known.length >= 3 ? memory(first) : hunt(first), yesNo(last),
    nameChoice(first), flash(last),
  ];
  const extra = [...core.slice(3), sameDiff(first), trace(first)].slice(0, 4).map(grands);
  return [...petits, ...extra];
}

/** Unit letters mixed with their already-known look-alikes from earlier units. */
function reviewExercises(ids: readonly string[], known: readonly string[]): ExerciseSpec[] {
  const older = [...new Set(ids.flatMap((id) => knownConfusables(id, known)))].filter((x) => !ids.includes(x));
  const lists = ids.map((id) => [
    knownConfusables(id, known).length ? recog(id, 'find-by-dots') : recog(id),
    sound(id),
  ]);
  for (const id of older) lists.push([recog(id, 'find-by-dots'), sound(id)]);
  const list = staggered(lists);
  // One tracing in the middle, so that Petits get it too.
  list.splice(Math.min(4, list.length), 0, trace(ids[ids.length - 1]));
  // A61: older letters come back inside games too (mixed review), and the review ends on a flash challenge.
  const withDots = ids.find((id) => hasDotsGame(id) && knownConfusables(id, known).length > 0);
  list.splice(2, 0, withDots ? dots(withDots) : hunt(ids[0]));
  list.splice(5, 0, memory(ids[ids.length - 1]));
  list.splice(3, 0, matchGame(ids[ids.length - 1]));
  list.splice(7, 0, flash(ids[0]));
  return capByLevel(list);
}

function familyReviewExercises(group: readonly string[]): ExerciseSpec[] {
  const withDots = group.filter((id) => hasDotsGame(id));
  const games = [withDots.length ? dots(withDots[0]) : odd(group[0]), sameDiff(group[1] ?? group[0])];
  const list = staggered(group.map((id) => [
    knownConfusables(id, group).length ? recog(id, 'find-by-dots') : recog(id),
    sound(id),
    recog(id),
  ]));
  list.splice(2, 0, games[0]);
  list.splice(5, 0, games[1]);
  return capByLevel(list);
}

function lesson(
  unitId: string, id: string, kind: LessonKind, title: string,
  newLetters: readonly string[], known: readonly string[], exercises: ExerciseSpec[],
): Lesson {
  return { id, unitId, kind, title, newLetters, known: [...known], exercises };
}

function buildSection1(): Section {
  const known: string[] = [];
  const units: Unit[] = S1_UNITS.map((ids, u) => {
    const unitId = `s1-u${u + 1}`;
    const lessons: Lesson[] = [];
    ids.forEach((id, i) => {
      known.push(id);
      const previous = i > 0 ? ids[i - 1] : known.length > 1 ? known[known.length - 2] : undefined;
      const l = lesson(unitId, `s1-learn-${id}`, 'learn', t.lessons.learn(getLetter(id).nameFr),
        [id], known, learnLetterExercises(id, known, previous));
      if (known.length === 1) l.tutorial = true;
      lessons.push(l);
    });
    lessons.push(lesson(unitId, `${unitId}-practice`, 'practice', t.lessons.practice, [], known, practiceExercises(ids, known)));
    if (u > 0) lessons.push(lesson(unitId, `${unitId}-review`, 'review', t.lessons.review, [], known, reviewExercises(ids, known)));
    return {
      id: unitId, sectionId: 1, title: t.lettersTitle(ids.map((x) => getLetter(x).nameFr)), letters: ids, lessons,
      // Tracing is practised but does not block progress (fine motor skills vary a lot at 4–6).
      gate: ids.flatMap((x) => [skillId(x, 'recognize'), skillId(x, 'sound')]),
    };
  });
  const famId = `s1-u${S1_UNITS.length + 1}`;
  units.push({
    id: famId, sectionId: 1, title: t.units.familyReview, letters: [...new Set(LOOKALIKE_GROUPS.flat())],
    lessons: LOOKALIKE_GROUPS.map((g) => lesson(famId, `s1-family-${g[0]}`, 'review',
      t.lessons.familyReview(g.map((x) => getLetter(x).nameFr)), [], ALL_IDS, familyReviewExercises(g))),
    gate: LOOKALIKE_GROUPS.flat().map((x) => skillId(x, 'recognize')),
  });
  return { id: 1, ...t.sections[1], detail: 'detailed', pedagogy: PEDAGOGY_STATUS, units };
}

// ---------------------------------------------------------------------------------------------
// Section 2 — joined letters. Every letter is known from section 1, so all can be choices.

const S2_JOINING: readonly (readonly string[])[] = [
  ['ba', 'ta', 'tha', 'nun', 'ya'],
  ['jim', 'ha', 'kha'],
  ['sin', 'shin', 'sad', 'dad'],
  ['taa', 'zaa', 'ayn', 'ghayn'],
  ['fa', 'qaf', 'kaf', 'lam'],
  ['mim', 'haa'],
];
const S2_NON_JOINING = ['alif', 'dal', 'dhal', 'ra', 'zay', 'waw'];

/** Short letter combinations to assemble (letter ids, reading order). No vowels: section 2. */
const S2_COMBOS: readonly (readonly (readonly string[])[])[] = [
  [['ba', 'alif'], ['ta', 'ba'], ['jim', 'dal'], ['sin', 'ra']],
  [['mim', 'nun'], ['fa', 'ya'], ['kaf', 'ta'], ['ayn', 'ba']],
  [['ba', 'alif', 'ba'], ['nun', 'waw', 'ra'], ['qaf', 'lam', 'mim'], ['ba', 'ya', 'ta']],
];

const forms = (id: string) => skillId(id, 'forms');
const match = (id: string, position: JoinedPosition) => ex('match-forms', id, [forms(id)], { position });
/** A40a: find the coloured letter in a chain of joined letters (variant = another chain). */
const inWord = (id: string, position: JoinedPosition, variant = 0): ExerciseSpec => {
  const w = wordFor(id, position, variant);
  return ex('find-in-word', id, [forms(id)], { position, letters: w.letters, index: w.index });
};
/** A40a: the same with a given chain (assemble unit). */
const inChain = (letters: readonly string[], index: number): ExerciseSpec => {
  const pos = positionIn(letters, index);
  if (pos === 'isolated') throw new RangeError(`${letters.join(' ')}: letter ${index} is not joined`);
  return ex('find-in-word', letters[index], [forms(letters[index])], { position: pos, letters, index });
};
/** Places of the letters of a chain that are attached to a neighbour (they can be coloured). */
const joinedIndexes = (letters: readonly string[]) => letters.map((_, i) => i).filter((i) => positionIn(letters, i) !== 'isolated');
/** A40a: write a joined form (templates of A13b). Tracing never gates a unit. */
const traceForm = (id: string, position: JoinedPosition) => ex('trace', id, [skillId(id, 'trace')], { position });

/**
 * Lesson on the forms of one letter: see the forms, match each joined form alone, find it in a
 * chain of letters, write it. Petits get 7 exercises, Grands 10 (« à valider »).
 */
function formsLessonExercises(id: string): ExerciseSpec[] {
  const joins = getLetter(id).joinsNext;
  if (!joins) {
    // Only two shapes: alone (also at the start) and attached at the end.
    return [
      ex('discover-forms', id, []),
      match(id, 'final'), inWord(id, 'final'), recog(id), traceForm(id, 'final'), sound(id), match(id, 'final'),
      grands(confusables(id).length ? recog(id, 'find-by-dots') : recog(id)), grands(inWord(id, 'final', 1)), grands(match(id, 'final')),
    ];
  }
  return [
    ex('discover-forms', id, []),
    match(id, 'initial'), inWord(id, 'initial'), match(id, 'final'), traceForm(id, 'initial'),
    match(id, 'medial'), inWord(id, 'final'),
    grands(inWord(id, 'medial')), grands(traceForm(id, 'final')), grands(match(id, 'medial')),
  ];
}

function buildSection2(): Section {
  const units: Unit[] = [];
  const groups = [...S2_JOINING, S2_NON_JOINING];
  groups.forEach((ids, u) => {
    const unitId = `s2-u${u + 1}`;
    const lessons: Lesson[] = ids.map((id) => ({
      ...lesson(unitId, `s2-forms-${id}`, 'learn', t.lessons.forms(getLetter(id).nameFr), [], ALL_IDS, formsLessonExercises(id)),
      formsOf: id,
    }));
    const pos: JoinedPosition[] = ['initial', 'medial', 'final'];
    // Each letter: a form alone, the next form in a chain, the last form alone, then writing.
    lessons.push(lesson(unitId, `${unitId}-practice`, 'practice', t.lessons.practice, [], ALL_IDS, capByLevel(staggered(
      ids.map((id, i) => getLetter(id).joinsNext
        ? [match(id, pos[i % 3]), inWord(id, pos[(i + 1) % 3], 1), match(id, pos[(i + 2) % 3]), traceForm(id, pos[(i + 1) % 3])]
        : [match(id, 'final'), inWord(id, 'final', 2), recog(id), traceForm(id, 'final')]),
    ))));
    units.push({
      id: unitId, sectionId: 2,
      title: u === groups.length - 1 ? t.units.nonJoining : t.lettersTitle(ids.map((x) => getLetter(x).nameFr)),
      letters: ids, lessons, gate: ids.map(forms),
    });
  });
  const asmId = `s2-u${groups.length + 1}`;
  units.push({
    id: asmId, sectionId: 2, title: t.units.assemble, letters: [...new Set(S2_COMBOS.flat(2))],
    lessons: S2_COMBOS.map((combos, i) => lesson(asmId, `s2-assemble-${i + 1}`, 'practice', t.lessons.assemble(i + 1),
      [], ALL_IDS, capByLevel([
        // A40a2: for each chain, the child first finds its last joined letter in it, then
        // assembles it (Petits: 4 of each, alternated). Grands then match a form alone and find
        // another letter of the chains.
        ...combos.flatMap((c) => [inChain(c, joinedIndexes(c)[joinedIndexes(c).length - 1]), ex('assemble', c[0], [...new Set(c)].map(forms), { letters: c })]),
        ...interleave(combos.map((c) => [
          ...c.filter((id) => getLetter(id).joinsNext).slice(0, 1).map((id) => match(id, 'initial')),
          ...joinedIndexes(c).slice(-2, -1).map((i) => inChain(c, i)),
        ])),
      ]))),
    gate: [],
  });
  return { id: 2, ...t.sections[2], detail: 'detailed', pedagogy: PEDAGOGY_STATUS, units };
}

// ---------------------------------------------------------------------------------------------
// Section 3 (A40b) — the « lettres détachées » that open some surahs. Every letter is known.
// The child sees the official opening (getVerse, never typed), hears its letters by their
// names, reads it (which letters?) and finds it by ear among other openings.

/** Openings by unit: verse reference and letter ids in reading order (checked against the text). */
const S3_OPENINGS: readonly (readonly [number, number, readonly string[]][])[] = [
  [[2, 1, ['alif', 'lam', 'mim']], [10, 1, ['alif', 'lam', 'ra']], [7, 1, ['alif', 'lam', 'mim', 'sad']], [13, 1, ['alif', 'lam', 'mim', 'ra']]],
  [[20, 1, ['taa', 'haa']], [27, 1, ['taa', 'sin']], [26, 1, ['taa', 'sin', 'mim']], [36, 1, ['ya', 'sin']]],
  [[38, 1, ['sad']], [50, 1, ['qaf']], [68, 1, ['nun']], [40, 1, ['ha', 'mim']], [42, 2, ['ayn', 'sin', 'qaf']], [19, 1, ['kaf', 'haa', 'ya', 'ayn', 'sad']]],
];

const openingEx = (kind: ExerciseKind, o: Opening): ExerciseSpec =>
  ex(kind, o.id, kind === 'discover-opening' ? [] : [openingSkill(o.id)]);
const readO = (o: Opening) => openingEx('read-opening', o);
const findO = (o: Opening) => openingEx('find-opening', o);

/**
 * Lesson on one opening: see it and hear its letters, touch two of its letters by ear, then read
 * it and find it twice each (enough to master it when right). Petits 7, Grands 10 (« à valider »).
 */
function openingLessonExercises(o: Opening): ExerciseSpec[] {
  const [first, ...rest] = o.letters;
  const last = rest.length ? rest[rest.length - 1] : undefined;
  const middle = rest.length > 1 ? rest[0] : undefined;
  return [
    openingEx('discover-opening', o),
    recog(first),
    readO(o),
    last ? recog(last) : sound(first),
    findO(o),
    readO(o),
    findO(o),
    grands(middle ? recog(middle) : recog(first)),
    grands(readO(o)),
    grands(findO(o)),
  ];
}

function buildSection3(): Section {
  const units: Unit[] = S3_OPENINGS.map((defs, u) => {
    const unitId = `s3-u${u + 1}`;
    const openings: Opening[] = defs.map(([surah, ayah, letters]) => ({ id: openingId({ surah, ayah }), ref: { surah, ayah }, letters, unitId }));
    registerOpenings(openings);
    const lessons: Lesson[] = openings.map((o) => ({
      ...lesson(unitId, `s3-open-${o.id}`, 'learn', t.lessons.opening(o.letters.map((x) => getLetter(x).nameFr)), [], ALL_IDS, openingLessonExercises(o)),
      openings: [o.id],
    }));
    // Every opening of the unit: read it, then find it by ear, mixed.
    lessons.push({
      ...lesson(unitId, `${unitId}-practice`, 'practice', t.lessons.practice, [], ALL_IDS,
        capByLevel(staggered(openings.map((o) => [readO(o), findO(o)])))),
      openings: openings.map((o) => o.id),
    });
    return {
      id: unitId, sectionId: 3, title: [t.units.muqattaat1, t.units.muqattaat2, t.units.muqattaat3][u],
      letters: [...new Set(openings.flatMap((o) => o.letters))], lessons,
      gate: openings.map((o) => openingSkill(o.id)),
      muqattaat: openings.map((o) => ({ ref: o.ref, letters: o.letters })),
    };
  });
  return { id: 3, ...t.sections[3], detail: 'detailed', pedagogy: PEDAGOGY_STATUS, units };
}

// Section 4 (A40c) — the short vowels, as in the Qaida: every letter read with fatha, then with
// kasra, then with damma, then the three mixed. One unit per vowel, one lesson per group of 7
// letters (syllables.ts S4_GROUPS). From the kasra on, the child mostly tells the vowels apart on
// one letter (« Is it ba, bi or bou? »): that is what reading a vowel means. All « à valider ».

const vowelEx = (kind: ExerciseKind, letterId: string, vowel: Mark, contrast: Contrast, vowels: readonly Mark[], pool: readonly string[]) =>
  ex(kind, syllableId(letterId, vowel), [vowelSkill(vowel)], { contrast: vowels.length < 2 ? 'letter' : contrast, vowels: [...vowels], pool: [...pool] });

/**
 * One lesson: see the mark on the letters of the group and hear them, then hear a syllable and
 * touch it (Petits 8 exercises), and for Grands read 4 syllables too (12). With one vowel met
 * (fatha), the child tells letters apart; then mostly vowels, with a letter now and then.
 */
function vowelLessonExercises(vowel: Mark, vowels: readonly Mark[], group: readonly string[]): ExerciseSpec[] {
  const single = vowels.length < 2;
  const make = (kind: ExerciseKind, i: number, c: Contrast) => vowelEx(kind, group[i % group.length], vowel, single ? 'letter' : c, vowels, group);
  const listen = (i: number, c: Contrast) => make('listen-syllable', i, c);
  const read = (i: number, c: Contrast) => grands(make('read-syllable', i, c));
  // The big syllable is the first letter of the group, but not alif: its hamza is a second mark
  // to explain (« à valider »); alif with the vowel still comes in the little row.
  const hero = group[0] === 'alif' ? 1 : 0;
  const shown = [group[hero], ...group.filter((_, i) => i !== hero)];
  const discover: ExerciseSpec = { ...make('discover-vowel', hero, 'letter'), skills: [], contrast: undefined, pool: shown.map((x) => syllableId(x, vowel)) };
  return [
    discover,
    listen(1, 'vowel'), listen(2, 'letter'), read(1, 'vowel'), listen(3, 'vowel'), listen(4, 'vowel'),
    read(3, 'letter'), listen(5, 'letter'), read(5, 'vowel'), listen(6, 'vowel'), read(0, 'vowel'), listen(0, 'vowel'),
  ];
}

/**
 * The three vowels (or tanwins) mixed: each letter with one of the marks in turn, always a vowel
 * contrast (a letter contrast every 5th). Petits hear and touch 8 syllables, Grands also read 4.
 */
const MIX_ORDER = [0, 2, 1, 1, 0, 2, 0, 1, 2, 2, 1, 0] as const;

function vowelMixExercises(letters: readonly string[], salt: number, marks: readonly Mark[] = SHORT_VOWELS, told: readonly Mark[] = marks): ExerciseSpec[] {
  const out: ExerciseSpec[] = [];
  let listens = 0;
  let reads = 0;
  letters.forEach((id, i) => {
    // Not a fixed a-i-ou cycle (the child must look at each mark), each vowel as often.
    const vowel = marks[MIX_ORDER[(i + salt * 5) % MIX_ORDER.length]];
    const contrast: Contrast = i % 5 === 4 ? 'letter' : 'vowel';
    if (i % 3 === 2) {
      if (reads++ < GRANDS_MAX - PETITS_MAX) out.push(grands(vowelEx('read-syllable', id, vowel, contrast, told, letters)));
    } else if (listens++ < PETITS_MAX) out.push(vowelEx('listen-syllable', id, vowel, contrast, told, letters));
  });
  return out;
}

const letterNames = (ids: readonly string[]) => [getLetter(ids[0]).nameFr, getLetter(ids[ids.length - 1]).nameFr] as const;

/** One unit of a « marks » section: the mark taught and the marks the child tells it apart from. */
type MarkUnitDef = { mark: Mark; marks: readonly Mark[]; title: string };

/**
 * A section where every letter is read with a mark (section 4: short vowels, section 5: tanwin,
 * section 6: madd): one unit per mark (one lesson per group of letters + a practice on every
 * group), then a unit with the three marks mixed (two halves of the alphabet + a practice).
 * `mix.told`: the marks shown on the cards of the mixed unit (default: the three marks).
 * `groups`: the letters, in groups of 7 (section 6: without alif). « À valider ».
 */
function buildMarkSection(
  sectionId: number, defs: readonly MarkUnitDef[],
  mix: { marks: readonly Mark[]; told?: readonly Mark[]; title: string; lessonTitle: (from: string, to: string) => string },
  groups: readonly (readonly string[])[] = S4_GROUPS,
): Section {
  const told = mix.told ?? mix.marks;
  const all = groups.flat(); // every letter of the section (section 6: not alif)
  const units: Unit[] = defs.map(({ mark: vowel, marks: vowels, title }, u) => {
    const unitId = `s${sectionId}-u${u + 1}`;
    const lessons: Lesson[] = groups.map((group, g) => ({
      ...lesson(unitId, `s${sectionId}-${vowel}-${g + 1}`, 'learn', t.lessons.vowel(fr.lessonScreen.vowelName[vowel], ...letterNames(group)),
        [], all, vowelLessonExercises(vowel, vowels, group)),
      syllables: [],
    })).map((l) => ({ ...l, syllables: (l.exercises[0].pool ?? []).slice(0, 4) })); // as on the discover screen
    // Practice: every group, the new mark against the ones already met.
    const mixed = groups.map((group, g) => group[(g * 2 + u) % group.length]);
    const practice = mixed.flatMap((id, i) => {
      const group = groups[i];
      return [
        vowelEx('listen-syllable', id, vowel, vowels.length > 1 ? 'vowel' : 'letter', vowels, group),
        vowelEx('listen-syllable', group[(i * 2 + u + 3) % group.length], vowels[i % vowels.length], i % 2 ? 'letter' : 'vowel', vowels, group),
        vowelEx('read-syllable', group[(i * 2 + u + 5) % group.length], vowel, vowels.length > 1 ? 'vowel' : 'letter', vowels, group),
      ];
    });
    lessons.push({
      ...lesson(unitId, `${unitId}-practice`, 'practice', t.lessons.practice, [], all,
        practice.map((e) => (e.kind === 'read-syllable' ? grands(e) : e))),
      syllables: mixed.map((x) => syllableId(x, vowel)),
    });
    return {
      id: unitId, sectionId, title, letters: all, lessons,
      gate: [vowelSkill(vowel)], rules: [vowelSkill(vowel)],
    };
  });
  // The three marks together: two halves of the alphabet, then a practice on every group.
  const mixId = `s${sectionId}-u${defs.length + 1}`;
  const halves = [[...groups[0], ...groups[1]], [...groups[2], ...groups[3]]];
  const mixLessons: Lesson[] = halves.map((letters, h) => ({
    ...lesson(mixId, `s${sectionId}-mix-${h + 1}`, 'learn', mix.lessonTitle(...letterNames(letters.slice(0, GRANDS_MAX))), [], all,
      vowelMixExercises(letters, h, mix.marks, told)),
    syllables: mix.marks.map((v) => syllableId(letters[0], v)),
  }));
  const spread = groups.flatMap((g, i) => [g[(i + 1) % g.length], g[(i + 3) % g.length], g[(i + 5) % g.length]]);
  mixLessons.push({
    ...lesson(mixId, `${mixId}-practice`, 'practice', t.lessons.practice, [], all, vowelMixExercises(spread, 2, mix.marks, told)),
    syllables: mix.marks.map((v) => syllableId(spread[0], v)),
  });
  units.push({
    id: mixId, sectionId, title: mix.title, letters: all, lessons: mixLessons,
    gate: mix.marks.map(vowelSkill), rules: mix.marks.map(vowelSkill),
  });
  return { id: sectionId, ...t.sections[sectionId], detail: 'detailed', pedagogy: PEDAGOGY_STATUS, units };
}

function buildSection4(): Section {
  const titles = [t.units.fatha, t.units.kasra, t.units.damma];
  return buildMarkSection(4, SHORT_VOWELS.map((mark, u) => ({ mark, marks: SHORT_VOWELS.slice(0, u + 1), title: titles[u] })),
    { marks: SHORT_VOWELS, title: t.units.shortMix, lessonTitle: t.lessons.vowelMix });
}

// ---------------------------------------------------------------------------------------------
// Section 5 (A40d) — the tanwin, as in the Qaida: every letter read with tanwin fath, then kasr,
// then damm, then the three mixed. The child mostly tells a tanwin apart from its short vowel on
// the same letter (« ba » or « bane »?), then from the tanwins already met. Same exercises and
// screens as section 4; the syllables come from phrases.ts `tanwin` (tanwin fath written on an
// alif support, which is not read). All « à valider ».

/** Marks told apart in each tanwin unit: the tanwin, its short vowel, then the tanwins met before. */
export const S5_CONTRASTS: readonly (readonly Mark[])[] = TANWINS.map((tw, u) => [tw, SHORT_VOWELS[u], ...TANWINS.slice(0, u)]);

function buildSection5(): Section {
  const titles = [t.units.fathatan, t.units.kasratan, t.units.dammatan];
  return buildMarkSection(5, TANWINS.map((mark, u) => ({ mark, marks: S5_CONTRASTS[u], title: titles[u] })),
    { marks: TANWINS, title: t.units.tanwinMix, lessonTitle: t.lessons.tanwinMix });
}

// ---------------------------------------------------------------------------------------------
// Section 6 (A40e) — the long vowels (natural madd only, two counts), as in the Qaida: every
// letter but alif read with fatha + alif, then kasra + ya, then damma + waw, then the three
// mixed. What the child learns to hear and see is long against short on the same letter (« ba »
// or « baa »?): every madd card comes beside its short vowel. Same exercises and screens as
// sections 4–5; the syllables come from phrases.ts `madd`. No other madd rule (no tajwid rule
// invented). All « à valider ».

/** Marks told apart in each madd unit: the madd, its short vowel, then the madds met before. */
export const S6_CONTRASTS: readonly (readonly Mark[])[] = MADDS.map((md, u) => [md, SHORT_VOWELS[u], ...MADDS.slice(0, u)]);

function buildSection6(): Section {
  const titles = [t.units.maddAlif, t.units.maddYa, t.units.maddWaw];
  return buildMarkSection(6, MADDS.map((mark, u) => ({ mark, marks: S6_CONTRASTS[u], title: titles[u] })),
    // Mixed: the child hears one of the three long vowels, the cards also show the short ones.
    { marks: MADDS, told: [...MADDS, ...SHORT_VOWELS], title: t.units.maddMix, lessonTitle: t.lessons.maddMix }, S6_GROUPS);
}

// ---------------------------------------------------------------------------------------------
// Section 7 (A40f) — the sukun, as in the first sukun lesson of the Qaida: alif with hamza and a
// short vowel, then a letter with a sukun (أَبْ « ab »), every letter but alif, waw and ya; first
// after fatha, then kasra, then damma, then the three mixed. What the child learns to see and
// hear is the closed syllable against the open one on the same letter (« ab » or « ba »?): every
// sukun card comes beside its short vowel. Same exercises and screens as sections 4–6; the
// syllables come from phrases.ts `sukun`. No tajwid rule (qalqala, idhar…) is taught here. All
// « à valider ».

/** Marks told apart in each sukun unit: the closed syllable, the open one, then the closed ones met before. */
export const S7_CONTRASTS: readonly (readonly Mark[])[] = SUKUNS.map((sk, u) => [sk, SHORT_VOWELS[u], ...SUKUNS.slice(0, u)]);

function buildSection7(): Section {
  const titles = [t.units.sukunFatha, t.units.sukunKasra, t.units.sukunDamma];
  return buildMarkSection(7, SUKUNS.map((mark, u) => ({ mark, marks: S7_CONTRASTS[u], title: titles[u] })),
    // Mixed: the child hears one of the three closed syllables, the cards also show the open ones.
    { marks: SUKUNS, told: [...SUKUNS, ...SHORT_VOWELS], title: t.units.sukunMix, lessonTitle: t.lessons.sukunMix }, S7_GROUPS);
}

// ---------------------------------------------------------------------------------------------
// Section 8 (A40g) — the shadda, as in the first shadda lesson of the Qaida: alif with hamza and
// a short vowel, then a letter with a shadda and the same vowel (أَبَّ « abba »), on the letters of
// section 7; first with fatha, then kasra, then damma, then the three mixed. A shadda is a sukun
// followed by the same letter with its vowel: what the child learns to see and hear is the doubled
// letter against the closed syllable on the same letter (« ab » or « abba »?), so every shadda
// card comes beside its sukun card. Same exercises and screens as sections 4–7; the syllables
// come from phrases.ts `shadda`. No tajwid rule (ghunna, idgham…) is taught here. All « à valider ».

/** Marks told apart in each shadda unit: the shadda, its closed syllable, then the shaddas met before. */
export const S8_CONTRASTS: readonly (readonly Mark[])[] = SHADDAS.map((sh, u) => [sh, SUKUNS[u], ...SHADDAS.slice(0, u)]);

function buildSection8(): Section {
  const titles = [t.units.shaddaFatha, t.units.shaddaKasra, t.units.shaddaDamma];
  return buildMarkSection(8, SHADDAS.map((mark, u) => ({ mark, marks: S8_CONTRASTS[u], title: titles[u] })),
    // Mixed: the child hears one of the three shaddas, the cards also show the closed syllables.
    { marks: SHADDAS, told: [...SHADDAS, ...SUKUNS], title: t.units.shaddaMix, lessonTitle: t.lessons.shaddaMix }, S8_GROUPS);
}

// ---------------------------------------------------------------------------------------------
// Section 9 (A41) — reading the Quran: Al-Fatiha, then the short surahs at the end of juz ʿAmma,
// one unit per surah. The text is only the official one (verses.ts, getVerse): nothing is typed
// here, only surah numbers. Each learn lesson takes a few verses (verseChunks): first read each
// verse with Nour's light on the next word (guided, nothing recorded), then put the words of the
// short verses in order, then read each verse alone. The last lesson reads the whole surah, verse
// after verse. A surah is finished when every verse is read alone (gate: its verse skills).
// No recitation audio yet (reciter: Mehdi's decision). All « à valider ».

/** Juz ʿAmma order used for reading, after Al-Fatiha: from the shortest surahs at the end. */
export const READING_SURAHS: readonly number[] = [1, 114, 113, 112, 111, 110, 109, 108, 107, 106, 105, 104, 103, 102, 101];

const readVerse = (id: VerseId, guided = false): ExerciseSpec =>
  guided ? ex('read-verse', id, [], { guided: true }) : ex('read-verse', id, [verseSkill(id)]);

/** Putting the words in order, a few at a time: a long verse comes in parts (verses.ts orderParts). */
function orderVerse(id: VerseId): ExerciseSpec[] {
  return orderParts(verseWords(id).words.length).map((part) => ex('order-verse', id, [verseSkill(id)], { part }));
}

/** At least this many exercises in a lesson (a short verse is read once more alone). */
const VERSE_LESSON_MIN = 4;

function padVerses(exercises: ExerciseSpec[], verses: readonly VerseId[]): ExerciseSpec[] {
  const out = [...exercises];
  for (let i = 0; out.length < VERSE_LESSON_MIN; i++) out.push(readVerse(verses[i % verses.length]));
  return out;
}

function buildSection9(): Section {
  const units = READING_SURAHS.map((surah, u): Unit => {
    const unitId = `s9-u${u + 1}`;
    const ids = surahVerseIds(surah);
    const ayah = (id: VerseId) => Number(id.split(':')[1]);
    const lessons: Lesson[] = verseChunks(surah).map((chunk, k) => ({
      ...lesson(unitId, `${unitId}-l${k + 1}`, 'learn', t.lessons.verses(ayah(chunk[0]), ayah(chunk[chunk.length - 1])), [], ALL_IDS, padVerses([
        ...chunk.map((id) => readVerse(id, true)),
        // A one-word verse has nothing to put in order: it is read once more instead.
        ...chunk.flatMap((id) => (orderVerse(id).length > 0 ? orderVerse(id) : [readVerse(id)])),
        ...chunk.map((id) => readVerse(id)),
      ], chunk)),
      verses: chunk,
    }));
    // The whole surah, verse after verse; a very short surah first puts some words in order.
    const warmUp = ids.flatMap(orderVerse).slice(0, Math.max(0, VERSE_LESSON_MIN - ids.length));
    lessons.push({ ...lesson(unitId, `${unitId}-all`, 'review', t.lessons.wholeSurah, [], ALL_IDS, [...warmUp, ...ids.map((id) => readVerse(id))]), verses: ids });
    return { id: unitId, sectionId: 9, title: t.surahUnit(surahNames(surah).latin), letters: [], lessons, gate: ids.map(verseSkill), surah };
  });
  return { id: 9, ...t.sections[9], detail: 'detailed', pedagogy: PEDAGOGY_STATUS, units };
}

export const CURRICULUM: readonly Section[] = [buildSection1(), buildSection2(), buildSection3(), buildSection4(), buildSection5(), buildSection6(), buildSection7(), buildSection8(), buildSection9()];

// ---------------------------------------------------------------------------------------------
// Queries

export function allUnits(c: readonly Section[] = CURRICULUM): Unit[] {
  return c.flatMap((s) => s.units);
}

export function allLessons(c: readonly Section[] = CURRICULUM): Lesson[] {
  return allUnits(c).flatMap((u) => u.lessons);
}

export function getLesson(id: string, c: readonly Section[] = CURRICULUM): Lesson {
  const l = allLessons(c).find((x) => x.id === id);
  if (!l) throw new RangeError(`Unknown lesson ${id}`);
  return l;
}

export function getUnit(id: string, c: readonly Section[] = CURRICULUM): Unit {
  const u = allUnits(c).find((x) => x.id === id);
  if (!u) throw new RangeError(`Unknown unit ${id}`);
  return u;
}

/** Exercises of a lesson for a level (Petits skip the `grandsOnly` ones). */
export function exercisesFor(lesson: Lesson, level: Level): ExerciseSpec[] {
  return lesson.exercises.filter((e) => level === 'grands' || !e.grandsOnly);
}

// ---------------------------------------------------------------------------------------------
// Path: which lessons are done, current, available or locked (mastery before progression).

export type LessonStatus = 'done' | 'current' | 'available' | 'locked';

export type PathState = {
  status: Map<string, LessonStatus>;
  /** The lesson the path points to (pulses). Undefined when everything playable is done. */
  current?: string;
  /** True when `current` is a replay: all lessons of a unit are done but its gate is not mastered yet. */
  replay: boolean;
};

export function isGateMastered(unit: Unit, learner: Learner): boolean {
  return unit.gate.every((s) => isMastered(learner, s));
}

/**
 * A unit unlocks when every lesson of the previous playable unit is done AND its gate skills
 * are mastered. Inside a unlocked unit, lessons open one after the other. Done lessons can
 * always be replayed. Skeleton units (no lessons) are skipped.
 */
export function pathState(
  done: ReadonlySet<string>, learner: Learner, c: readonly Section[] = CURRICULUM, opts: { openAll?: boolean } = {},
): PathState {
  const status = new Map<string, LessonStatus>();
  let unlocked = true;
  let current: string | undefined;
  let replay = false;
  let blocker: Unit | undefined;
  for (const unit of allUnits(c).filter((x) => x.lessons.length > 0)) {
    let previousDone = true;
    for (const l of unit.lessons) {
      // A66: « Ouvrir toutes les leçons » (parent setting, teacher mode): nothing is locked.
      const s: LessonStatus = done.has(l.id) ? 'done' : opts.openAll || (unlocked && previousDone) ? 'available' : 'locked';
      status.set(l.id, s);
      if (s === 'available' && current === undefined) current = l.id;
      previousDone = s === 'done';
    }
    const complete = unit.lessons.every((l) => done.has(l.id));
    if (unlocked && complete && !isGateMastered(unit, learner)) blocker = unit;
    unlocked = unlocked && complete && isGateMastered(unit, learner);
  }
  if (current === undefined && blocker) {
    // Practise again the last lesson of the unit whose skills are not mastered yet.
    current = blocker.lessons[blocker.lessons.length - 1].id;
    replay = true;
  }
  if (current !== undefined) status.set(current, 'current');
  return { status, current, replay };
}

// ---------------------------------------------------------------------------------------------
// Concrete exercises: answer choices for a level, look-alikes and the child's confusions first.

export type ExercisePlan = ExerciseSpec & {
  id: string; // "<lessonId>.<index>"
  choices: readonly string[]; // letter ids, target included, shuffled (empty when no choice)
};

/** Number of answer choices: Petits 2–3, Grands 3–4 (fewer while few letters are known). */
export function choiceCount(level: Level, knownCount: number): number {
  const early = knownCount < 4;
  return level === 'petits' ? (early ? 2 : 3) : early ? 3 : 4;
}

/** Deterministic random generator (mulberry32), for tests and reproducible lessons. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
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
 * Distractors for a target, in priority order:
 * 1. letters the child already confused with the target (known ones),
 * 2. known look-alikes (interleaving, only once both were seen),
 * 3. other known letters,
 * 4. while few letters are known: unknown letters of a different shape (never an unseen look-alike).
 * `find-by-dots` only uses known look-alikes.
 */
export function pickDistractors(
  spec: ExerciseSpec, known: readonly string[], n: number, rnd: () => number, learner?: Learner,
): string[] {
  const target = spec.target;
  const family = new Set(confusables(target).map((l) => l.id));
  const confused = learner ? topConfusions(learner, target, n).filter((x) => known.includes(x)) : [];
  const lookalikes = shuffle(known.filter((x) => family.has(x)), rnd);
  if (spec.kind === 'find-by-dots') {
    return [...new Set([...confused.filter((x) => family.has(x)), ...lookalikes])].slice(0, n);
  }
  const others = shuffle(known.filter((x) => x !== target && !family.has(x)), rnd);
  const unseen = shuffle(ALL_IDS.filter((x) => !known.includes(x) && !family.has(x) && x !== target), rnd);
  return [...new Set([...confused, ...lookalikes, ...others, ...unseen])].filter((x) => x !== target).slice(0, n);
}

/** Builds the exercises of a lesson for a child: level filter, choices, stable ids. */
export function planLesson(lesson: Lesson, level: Level, rnd: () => number = Math.random, learner?: Learner): ExercisePlan[] {
  const n = choiceCount(level, lesson.known.length);
  const seen: Partial<Record<ExerciseKind, number>> = {};
  const lastAsked: Partial<Record<ExerciseKind, string>> = {};
  return exercisesFor(lesson, level).map((spec, i) => {
    const id = `${lesson.id}.${i}`;
    if (GAME_KINDS.has(spec.kind)) return { ...spec, ...planGame({ kind: spec.kind, target: spec.target, known: lesson.known, level, rnd }), id, choices: [] };
    if (NO_CHOICES.has(spec.kind)) return { ...spec, id, choices: [] };
    if (OPENING_KINDS.has(spec.kind)) {
      // A40b: whole openings are long to read: Petits choose between 2, Grands between 3.
      const unitId = getOpening(spec.target).unitId;
      const sameUnit = allOpeningIdsOf(unitId);
      const others = openingDistractors(spec.target, sameUnit, OPENING_CHOICES[level] - 1, rnd);
      return { ...spec, id, choices: shuffle([spec.target, ...others], rnd) };
    }
    if (SYLLABLE_KINDS.has(spec.kind)) {
      // A40c: a vowel contrast shows each vowel met once (2–3 cards); a letter contrast as many
      // cards as usual; the Latin reading cards are 3 at most (« à valider »).
      const count = spec.kind === 'read-syllable' ? Math.min(3, n) : n;
      const choices = syllableChoices({
        target: spec.target, contrast: spec.contrast ?? 'vowel', vowels: spec.vowels ?? SHORT_VOWELS, pool: spec.pool ?? [], count,
      }, rnd);
      return { ...spec, id, choices };
    }
    const distractors = pickDistractors(spec, lesson.known, n - 1, rnd, learner);
    const choices = shuffle([spec.target, ...distractors], rnd);
    // Mehdi's feedback: « quelle lettre fait ce son ? » must not always have the same answer.
    // Every 2nd listening exercise of a kind asks for another letter shown on the cards
    // Only a letter already taught can be asked (Mehdi 17/12: « on me demande Waw dès la leçon
    // d'Alif ») — unseen letters may stay on the cards as wrong answers, never as the answer.
    // A61: only when this exercise asks again the letter the previous one of its kind asked.
    const k = (seen[spec.kind] = (seen[spec.kind] ?? 0) + 1);
    const sameAsBefore = lastAsked[spec.kind] === spec.target;
    lastAsked[spec.kind] = spec.target;
    const other = distractors.find((d) => lesson.known.includes(d));
    if (SWITCHABLE.has(spec.kind) && k % 2 === 0 && sameAsBefore && other) {
      const skills = spec.skills.map((sk) => sk.replace(`${spec.target}:`, `${other}:`) as SkillId);
      return { ...spec, id, target: other, skills, choices };
    }
    return { ...spec, id, choices };
  });
}

/** A40b: number of openings to choose from (« à valider »). */
export const OPENING_CHOICES: Record<Level, number> = { petits: 2, grands: 3 };

function allOpeningIdsOf(unitId: string | undefined): string[] {
  const u = unitId ? allUnits().find((x) => x.id === unitId) : undefined;
  return (u?.muqattaat ?? []).map((m) => openingId(m.ref));
}

/** Listening exercises whose answer may be another letter on the cards (variety). */
const SWITCHABLE: ReadonlySet<ExerciseKind> = new Set<ExerciseKind>(['listen-tap', 'sound-pair']);

/** Every skill a lesson can update (for pickPractice candidates, reports…). */
export function lessonSkills(lesson: Lesson): SkillId[] {
  return [...new Set(lesson.exercises.flatMap((e) => e.skills))];
}

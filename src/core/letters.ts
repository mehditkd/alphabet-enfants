// The 28 letters of the Arabic alphabet in teaching order (Qaida Nourania order).
// Forms use the tatweel (ـ) so they render joined with any Arabic font.
// Pedagogical fields (hints, makhraj groups) must be validated by a qualified teacher
// before publication: see docs/SPEC.md.

export type DotPosition = 'none' | 'above' | 'below';

export type Letter = {
  id: string; // stable id, used in progress data: never rename
  char: string; // isolated form
  nameAr: string; // name of the letter, with harakat
  nameFr: string; // French transliteration shown to children
  sound: string; // the letter with fatha, as said in the first lessons
  joinsNext: boolean; // false for ا د ذ ر ز و: they never attach to the following letter
  dots: number;
  dotPosition: DotPosition;
  family: string; // letters sharing the same base shape (confusable)
};

const L = (
  id: string, char: string, nameAr: string, nameFr: string, sound: string,
  joinsNext: boolean, dots: number, dotPosition: DotPosition, family: string,
): Letter => ({ id, char, nameAr, nameFr, sound, joinsNext, dots, dotPosition, family });

export const LETTERS: readonly Letter[] = [
  L('alif', 'ا', 'أَلِف', 'Alif', 'أَ', false, 0, 'none', 'alif'),
  L('ba', 'ب', 'بَاء', 'Ba', 'بَ', true, 1, 'below', 'ba'),
  L('ta', 'ت', 'تَاء', 'Ta', 'تَ', true, 2, 'above', 'ba'),
  L('tha', 'ث', 'ثَاء', 'Tha', 'ثَ', true, 3, 'above', 'ba'),
  L('jim', 'ج', 'جِيم', 'Jim', 'جَ', true, 1, 'below', 'jim'),
  L('ha', 'ح', 'حَاء', 'Ha', 'حَ', true, 0, 'none', 'jim'),
  L('kha', 'خ', 'خَاء', 'Kha', 'خَ', true, 1, 'above', 'jim'),
  L('dal', 'د', 'دَال', 'Dal', 'دَ', false, 0, 'none', 'dal'),
  L('dhal', 'ذ', 'ذَال', 'Dhal', 'ذَ', false, 1, 'above', 'dal'),
  L('ra', 'ر', 'رَاء', 'Ra', 'رَ', false, 0, 'none', 'ra'),
  L('zay', 'ز', 'زَاي', 'Zay', 'زَ', false, 1, 'above', 'ra'),
  L('sin', 'س', 'سِين', 'Sin', 'سَ', true, 0, 'none', 'sin'),
  L('shin', 'ش', 'شِين', 'Shin', 'شَ', true, 3, 'above', 'sin'),
  L('sad', 'ص', 'صَاد', 'Sad', 'صَ', true, 0, 'none', 'sad'),
  L('dad', 'ض', 'ضَاد', 'Dad', 'ضَ', true, 1, 'above', 'sad'),
  L('taa', 'ط', 'طَاء', 'Ṭa', 'طَ', true, 0, 'none', 'taa'),
  L('zaa', 'ظ', 'ظَاء', 'Ẓa', 'ظَ', true, 1, 'above', 'taa'),
  L('ayn', 'ع', 'عَيْن', 'ʿAyn', 'عَ', true, 0, 'none', 'ayn'),
  L('ghayn', 'غ', 'غَيْن', 'Ghayn', 'غَ', true, 1, 'above', 'ayn'),
  L('fa', 'ف', 'فَاء', 'Fa', 'فَ', true, 1, 'above', 'fa'),
  L('qaf', 'ق', 'قَاف', 'Qaf', 'قَ', true, 2, 'above', 'fa'),
  L('kaf', 'ك', 'كَاف', 'Kaf', 'كَ', true, 0, 'none', 'kaf'),
  L('lam', 'ل', 'لَام', 'Lam', 'لَ', true, 0, 'none', 'lam'),
  L('mim', 'م', 'مِيم', 'Mim', 'مَ', true, 0, 'none', 'mim'),
  L('nun', 'ن', 'نُون', 'Nun', 'نَ', true, 1, 'above', 'ba'),
  L('haa', 'ه', 'هَاء', 'Hа', 'هَ', true, 0, 'none', 'haa'),
  L('waw', 'و', 'وَاو', 'Waw', 'وَ', false, 0, 'none', 'waw'),
  L('ya', 'ي', 'يَاء', 'Ya', 'يَ', true, 2, 'below', 'ba'),
];

const TATWEEL = 'ـ';

export type Position = 'isolated' | 'initial' | 'medial' | 'final';

/** How the letter looks at each place in a word. */
export function form(letter: Letter, pos: Position): string {
  const c = letter.char;
  switch (pos) {
    case 'isolated': return c;
    case 'initial': return letter.joinsNext ? c + TATWEEL : c;
    case 'medial': return letter.joinsNext ? TATWEEL + c + TATWEEL : TATWEEL + c;
    case 'final': return TATWEEL + c;
  }
}

export function getLetter(id: string): Letter {
  const l = LETTERS.find((x) => x.id === id);
  if (!l) throw new RangeError(`Unknown letter ${id}`);
  return l;
}

/** Letters a child is likely to confuse with this one (same base shape). */
export function confusables(id: string): Letter[] {
  const l = getLetter(id);
  return LETTERS.filter((x) => x.family === l.family && x.id !== id);
}

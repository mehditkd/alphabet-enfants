// Alif visual charter. Pure data (no React Native import) so tests can check it.
//
// Mood: a warm evening lit by a lantern. Sand and cream backgrounds, night-indigo
// for actions, lantern gold for rewards (Nour), mint for "correct" and a soft apricot
// for "not yet" — never red, never an alarming colour (docs/SPEC.md §1).
// Decoration is geometric only: no living being, no face.

export const colors = {
  // Backgrounds
  background: '#FBF3E2', // warm sand
  surface: '#FFFCF5', // cards
  surfaceSunk: '#F3E8D0', // track of the progress bar, empty slots
  border: '#E6D8BA',
  borderStrong: '#CDBB96',

  // Text
  ink: '#22234F', // main text, Arabic letters
  inkSoft: '#56557A', // secondary text
  onColor: '#FFFFFF', // text on primary / success buttons

  // Actions (night indigo)
  primary: '#3A3EB0',
  primaryDark: '#272A80', // 3D edge under the button
  primarySoft: '#E4E5FA', // selected card

  // Second colour for path units (alternates with primary)
  teal: '#1D6E7A',
  tealDark: '#134E57',
  // More unit colours on the path (A09a): each unit banner gets its own, in turn
  plum: '#8A3C8F',
  plumDark: '#622A66',
  clay: '#B5482A',
  clayDark: '#82321C',
  ocean: '#1F64A6',
  oceanDark: '#164675',
  oceanSoft: '#E3EEF8', // paused day (A20)

  // Nour and rewards (lantern gold)
  gold: '#F4B12E',
  goldDark: '#B9800C',
  goldSoft: '#FFF0C9',
  goldInk: '#5A3A00', // text on gold

  // Dots of the letters (A12, find by the dots): one strong colour, distinct from the ink
  dots: '#C2410C',

  // Feedback
  success: '#1F8353',
  successDark: '#16623F',
  successSoft: '#DCF3E6',
  gentle: '#E8954A', // "not yet": warm apricot, never red
  gentleDark: '#B66A24',
  gentleSoft: '#FDEBD8',

  // States
  disabled: '#D9D0BE',
  disabledInk: '#8A8270',
  locked: '#CFC6B3',
} as const;

export type ColorName = keyof typeof colors;

/**
 * Unit colours on the path, in turn from one unit to the next (A09a: « bannières colorées et
 * variées »). Each face carries white text (see CONTRAST_PAIRS); the edge is the 3D side.
 */
export const PATH_TINTS: readonly { face: ColorName; edge: ColorName }[] = [
  { face: 'primary', edge: 'primaryDark' },
  { face: 'teal', edge: 'tealDark' },
  { face: 'plum', edge: 'plumDark' },
  { face: 'clay', edge: 'clayDark' },
  { face: 'ocean', edge: 'oceanDark' },
];

/**
 * Text / background pairs the components actually use, with the WCAG minimum
 * each must reach (4.5 normal text, 3 for large bold text and icons).
 * Checked by tests/theme.test.ts.
 */
export const CONTRAST_PAIRS: readonly { fg: ColorName; bg: ColorName; min: number; use: string }[] = [
  { fg: 'ink', bg: 'background', min: 7, use: 'main text and letters on the page' },
  { fg: 'ink', bg: 'surface', min: 7, use: 'letters on answer cards' },
  { fg: 'inkSoft', bg: 'background', min: 4.5, use: 'secondary text' },
  { fg: 'inkSoft', bg: 'surface', min: 4.5, use: 'secondary text on cards' },
  { fg: 'onColor', bg: 'primary', min: 4.5, use: 'primary button label' },
  { fg: 'onColor', bg: 'success', min: 4.5, use: 'continue button after a right answer' },
  { fg: 'onColor', bg: 'teal', min: 4.5, use: 'unit banner and lesson node on the path (A10)' },
  { fg: 'onColor', bg: 'plum', min: 4.5, use: 'unit banner and lesson node on the path (A09a)' },
  { fg: 'onColor', bg: 'clay', min: 4.5, use: 'unit banner and lesson node on the path (A09a)' },
  { fg: 'onColor', bg: 'ocean', min: 4.5, use: 'unit banner and lesson node on the path (A09a)' },
  { fg: 'goldInk', bg: 'goldSoft', min: 7, use: 'finished lesson node on the path (A10)' },
  { fg: 'ink', bg: 'primarySoft', min: 7, use: 'selected answer card' },
  { fg: 'ink', bg: 'successSoft', min: 7, use: 'right answer card' },
  { fg: 'ink', bg: 'gentleSoft', min: 7, use: 'gentle "not yet" card' },
  { fg: 'successDark', bg: 'successSoft', min: 4.5, use: 'feedback banner text (right)' },
  { fg: 'gentleDark', bg: 'gentleSoft', min: 3, use: 'feedback icon (not yet)' },
  { fg: 'goldInk', bg: 'gold', min: 4.5, use: 'text on gold reward button' },
  { fg: 'dots', bg: 'surface', min: 3, use: 'coloured dots of a letter on a card (A12)' },
  { fg: 'dots', bg: 'background', min: 3, use: 'coloured dots of the find-by-dots clue (A12)' },
  { fg: 'dots', bg: 'primarySoft', min: 3, use: 'coloured dots on a selected card (A12)' },
  { fg: 'dots', bg: 'successSoft', min: 3, use: 'coloured dots on a right card (A12)' },
  { fg: 'dots', bg: 'gentleSoft', min: 3, use: 'coloured dots on a "not yet" card (A12)' },
  { fg: 'disabledInk', bg: 'disabled', min: 2, use: 'disabled button (intentionally faint)' },
];

export const fonts = {
  /** Latin text: Andika (SIL), designed for children learning to read. */
  latin: 'Andika',
  latinBold: 'Andika-Bold',
  /** Arabic letters and words for learning: Noto Naskh Arabic, very clear Naskh. */
  arabic: 'NotoNaskhArabic',
  arabicBold: 'NotoNaskhArabic-Bold',
  /** Quran text only (Section 9): the official KFGQPC font. */
  quran: 'UthmanicHafs',
} as const;

/** Font sizes (dp). Arabic is always much bigger than Latin. */
export const type = {
  caption: 16,
  body: 20,
  button: 22,
  title: 28,
  display: 36,
  arabicSmall: 40,
  arabic: 64,
  arabicHero: 120,
} as const;

/**
 * Naskh glyphs have tall ascenders and deep descenders (dots below, ي ج ع):
 * give Arabic text generous line height so nothing is clipped.
 */
export function arabicLineHeight(fontSize: number): number {
  return Math.round(fontSize * 1.7);
}

export const space = { xs: 4, s: 8, m: 16, l: 24, xl: 32, xxl: 48 } as const;

export const radius = { s: 12, m: 20, l: 28, round: 999 } as const;

/** Touch targets (dp). SPEC: at least 64; bigger for "Petits". */
export const touch = {
  min: 64,
  big: 80,
  speaker: 72,
  /** Height of the 3D edge under buttons and cards (pressed = 0). */
  edge: 5,
} as const;

/** Durations (ms). Short and calm: feedback must feel immediate. */
export const motion = {
  press: 90,
  feedback: 220,
  progress: 450,
  pulse: 1100,
} as const;

/** What an answer card can show during an exercise. */
export type AnswerState =
  | 'idle' // can be chosen
  | 'selected' // chosen, waiting for "Vérifier"
  | 'correct' // chosen and right
  | 'notYet' // chosen and wrong: gentle, never red
  | 'revealed' // the right answer, shown calmly after a mistake
  | 'dimmed'; // other choices once the answer is known

export type CardAppearance = {
  face: ColorName;
  edge: ColorName;
  border: ColorName;
  ink: ColorName;
  badge?: 'check' | 'dot';
  opacity: number;
};

export const CARD_APPEARANCE: Record<AnswerState, CardAppearance> = {
  idle: { face: 'surface', edge: 'border', border: 'border', ink: 'ink', opacity: 1 },
  selected: { face: 'primarySoft', edge: 'primary', border: 'primary', ink: 'ink', opacity: 1 },
  correct: { face: 'successSoft', edge: 'success', border: 'success', ink: 'ink', badge: 'check', opacity: 1 },
  notYet: { face: 'gentleSoft', edge: 'gentle', border: 'gentle', ink: 'ink', badge: 'dot', opacity: 1 },
  revealed: { face: 'successSoft', edge: 'success', border: 'success', ink: 'ink', badge: 'check', opacity: 1 },
  dimmed: { face: 'surface', edge: 'border', border: 'border', ink: 'ink', opacity: 0.45 },
};

/** Whether the child can still press a card in this state. */
export function isCardPressable(state: AnswerState): boolean {
  return state === 'idle' || state === 'selected';
}

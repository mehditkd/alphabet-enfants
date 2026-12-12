// Parental gate (A30, SPEC §5 and store rules for kids apps): an adult must answer a
// multiplication written in words before entering the parent area. A 4–6-year-old cannot read
// it, and a child who guesses is slowed down. Pure logic, no I/O: the screen passes `now`.

import { fr } from '../i18n/fr';

export type GateChallenge = {
  a: number;
  b: number;
  answer: number;
  /** The question in words, e.g. « Combien font sept fois huit ? ». */
  text: string;
};

/** Factors 3 to 9: products from 9 to 81, never trivial, always two digits at most. */
export const GATE_MIN = 3;
export const GATE_MAX = 9;
/** Wrong answers in a row before the gate waits. */
export const GATE_MAX_TRIES = 3;
/** Wait after too many wrong answers (ms). */
export const GATE_COOLDOWN_MS = 30_000;
/** Once open, the parent area stays open this long (ms), so the parent is not asked again and again. */
export const GATE_OPEN_MS = 5 * 60_000;
/** Digits an adult can type: products are at most 81. */
export const GATE_MAX_DIGITS = 2;

export function numberWord(n: number): string {
  const w = fr.parents.gate.numbers[n];
  if (w === undefined) throw new Error(`number_word_missing:${n}`);
  return w;
}

export function makeChallenge(random: () => number = Math.random, avoid?: GateChallenge): GateChallenge {
  const span = GATE_MAX - GATE_MIN + 1;
  const pick = () => GATE_MIN + Math.min(span - 1, Math.floor(random() * span));
  let a = pick();
  let b = pick();
  // Never ask the same question twice in a row (a guess must not become a memory).
  for (let i = 0; avoid && a * b === avoid.answer && i < 10; i++) {
    a = pick();
    b = pick();
  }
  if (avoid && a * b === avoid.answer) a = a === GATE_MAX ? GATE_MIN : a + 1;
  return { a, b, answer: a * b, text: fr.parents.gate.question(numberWord(a), numberWord(b)) };
}

export type GateState = {
  challenge: GateChallenge;
  /** Digits typed so far. */
  input: string;
  /** Wrong answers in a row. */
  misses: number;
  /** Until when the keypad is disabled (ms since epoch), 0 if not waiting. */
  waitUntil: number;
  /** Last answer was wrong (to show a calm « Ce n'est pas ça »). */
  lastWrong: boolean;
  /** Opened: the screen can show the parent area. */
  open: boolean;
};

export function initialGate(random: () => number = Math.random): GateState {
  return { challenge: makeChallenge(random), input: '', misses: 0, waitUntil: 0, lastWrong: false, open: false };
}

export type GateAction =
  | { type: 'digit'; digit: number }
  | { type: 'erase' }
  | { type: 'submit' };

export function isWaiting(s: GateState, now: number): boolean {
  return s.waitUntil > now;
}

/** Seconds left before the keypad works again (0 if not waiting). */
export function waitSeconds(s: GateState, now: number): number {
  return isWaiting(s, now) ? Math.ceil((s.waitUntil - now) / 1000) : 0;
}

export function gateReducer(s: GateState, action: GateAction, now: number, random: () => number = Math.random): GateState {
  if (s.open || isWaiting(s, now)) return s;
  switch (action.type) {
    case 'digit': {
      if (!Number.isInteger(action.digit) || action.digit < 0 || action.digit > 9) return s;
      if (s.input.length >= GATE_MAX_DIGITS) return s;
      if (s.input === '' && action.digit === 0) return { ...s, lastWrong: false };
      return { ...s, input: s.input + String(action.digit), lastWrong: false };
    }
    case 'erase':
      return { ...s, input: s.input.slice(0, -1), lastWrong: false };
    case 'submit': {
      if (s.input === '') return s;
      if (Number(s.input) === s.challenge.answer) return { ...s, open: true, lastWrong: false, misses: 0 };
      const misses = s.misses + 1;
      const tooMany = misses >= GATE_MAX_TRIES;
      return {
        challenge: makeChallenge(random, s.challenge),
        input: '',
        misses: tooMany ? 0 : misses,
        waitUntil: tooMany ? now + GATE_COOLDOWN_MS : 0,
        lastWrong: true,
        open: false,
      };
    }
  }
}

/** Whether a gate opened at `openedAt` still lets the parent in at `now`. */
export function isGateStillOpen(openedAt: number | null, now: number): boolean {
  return openedAt !== null && now >= openedAt && now - openedAt < GATE_OPEN_MS;
}

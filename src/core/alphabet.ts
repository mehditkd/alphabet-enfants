// A64 — « Mon alphabet » (Mehdi's choice, 22/12): the 28 letters light up one by one as the
// child learns them. Pure logic; the screen is src/app/alphabet.tsx.

import { LETTERS } from './letters';
import { isMastered, type Learner } from './mastery';

/** off: not learned yet; lit: learned (its lesson is done); star: well known (recognized and heard). */
export type LetterGlow = 'off' | 'lit' | 'star';

export type AlphabetCell = { id: string; glow: LetterGlow };

export function alphabetCells(taught: readonly string[], learner: Learner): AlphabetCell[] {
  const t = new Set(taught);
  return LETTERS.map((l) => {
    if (!t.has(l.id)) return { id: l.id, glow: 'off' as const };
    const star = isMastered(learner, `${l.id}:recognize`) && isMastered(learner, `${l.id}:sound`);
    return { id: l.id, glow: star ? ('star' as const) : ('lit' as const) };
  });
}

export function alphabetCount(cells: readonly AlphabetCell[]): { lit: number; stars: number; total: number } {
  return {
    lit: cells.filter((c) => c.glow !== 'off').length,
    stars: cells.filter((c) => c.glow === 'star').length,
    total: cells.length,
  };
}

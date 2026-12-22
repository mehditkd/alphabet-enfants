import { describe, expect, it } from 'vitest';
import { alphabetCells, alphabetCount } from '../src/core/alphabet';
import { emptyLearner, record } from '../src/core/mastery';

describe('A64 — Mon alphabet', () => {
  it('28 letters, in the alphabet order, off until taught', () => {
    const cells = alphabetCells([], emptyLearner());
    expect(cells).toHaveLength(28);
    expect(cells[0].id).toBe('alif');
    expect(cells.every((c) => c.glow === 'off')).toBe(true);
  });

  it('a taught letter is lit; a star when recognized and heard well', () => {
    let l = emptyLearner();
    for (let i = 0; i < 12; i++) {
      l = record(l, 'ba:recognize', true, 1000 + i);
      l = record(l, 'ba:sound', true, 1000 + i);
    }
    const cells = alphabetCells(['alif', 'ba'], l);
    expect(cells.find((c) => c.id === 'alif')!.glow).toBe('lit');
    expect(cells.find((c) => c.id === 'ba')!.glow).toBe('star');
    expect(alphabetCount(cells)).toEqual({ lit: 2, stars: 1, total: 28 });
  });
});

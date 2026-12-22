import { describe, expect, it } from 'vitest';
import { CURRICULUM } from '../src/core/curriculum';
import { emptyLearner } from '../src/core/mastery';
import { menuParts } from '../src/core/menu';

describe('A66 — the parts menu', () => {
  it('one card per part; at the start only part 1 is open, at its first lesson', () => {
    const parts = menuParts(new Set(), emptyLearner());
    expect(parts).toHaveLength(CURRICULUM.length);
    expect(parts[0]).toMatchObject({ sectionId: 1, status: 'open', done: 0, target: 's1-learn-alif' });
    expect(parts[1].status).toBe('locked');
    expect(parts[1].target).toBe(CURRICULUM[1].units[0].lessons[0].id); // the path still scrolls there
  });

  it('« Ouvrir toutes les leçons »: every built part is open (e.g. début, milieu, fin)', () => {
    const parts = menuParts(new Set(), emptyLearner(), CURRICULUM, { openAll: true });
    for (const p of parts) expect(['open', 'soon']).toContain(p.status);
    expect(parts[1].status).toBe('open');
  });

  it('counts the lessons done', () => {
    const parts = menuParts(new Set(['s1-learn-alif']), emptyLearner());
    expect(parts[0].done).toBe(1);
    expect(parts[0].target).not.toBe('s1-learn-alif');
  });
});

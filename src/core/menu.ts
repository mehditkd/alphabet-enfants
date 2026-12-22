// A66 (Mehdi, 22/12: « un menu pour choisir ce qu'on a envie de faire, sans défiler tout en bas,
// par exemple les lettres début, milieu, fin ») — the parts of the programme as big cards.
// Pure logic; the sheet is src/components/path/PartsMenu.tsx.

import { CURRICULUM, pathState, type Section } from './curriculum';
import type { Learner } from './mastery';

export type MenuPart = {
  sectionId: number;
  /** Lessons done / lessons of the part (0 / 0 for a part not built yet). */
  done: number;
  total: number;
  /** open: at least one lesson can be played; locked: earlier parts first; soon: not built yet; done: all done. */
  status: 'open' | 'locked' | 'soon' | 'done';
  /** Lesson to go to: the first one to play in this part (else its first lesson). */
  target?: string;
};

export function menuParts(done: ReadonlySet<string>, learner: Learner, c: readonly Section[] = CURRICULUM, opts: { openAll?: boolean } = {}): MenuPart[] {
  const state = pathState(done, learner, c, opts);
  return c.map((section) => {
    const lessons = section.units.flatMap((u) => u.lessons);
    if (lessons.length === 0) return { sectionId: section.id, done: 0, total: 0, status: 'soon' as const };
    const n = lessons.filter((l) => done.has(l.id)).length;
    const next = lessons.find((l) => state.status.get(l.id) === 'current') ?? lessons.find((l) => state.status.get(l.id) === 'available');
    const status = n === lessons.length ? 'done' : next ? 'open' : 'locked';
    return { sectionId: section.id, done: n, total: lessons.length, status, target: (next ?? lessons[0]).id };
  });
}

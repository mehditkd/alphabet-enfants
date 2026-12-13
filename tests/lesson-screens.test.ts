import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { allLessons, getUnit } from '../src/core/curriculum';
import {
  accuracy,
  countAt,
  countsDone,
  easeOutCubic,
  END_TIMELINE,
  endButtonAt,
  endTiles,
  endTitleKey,
  formatDuration,
  INTRO_MAX_LETTERS,
  introTileSize,
  lessonIntro,
  lessonPoints,
  starDelay,
  tileDelay,
} from '../src/core/lessonScreens';
import { getLetter } from '../src/core/letters';
import { fr } from '../src/i18n/fr';

describe('lesson start screen (A09c)', () => {
  const lessons = allLessons();

  it('shows the new letter of a "learn" lesson, as new', () => {
    const l = lessons.find((x) => x.id === 's1-learn-alif')!;
    const intro = lessonIntro(l, 9);
    expect(intro.letters).toEqual(['alif']);
    expect(intro.isNew).toBe(true);
    expect(intro.title).toBe(l.title);
    expect(intro.sectionId).toBe(1);
    expect(intro.unitTitle).toBe(getUnit(l.unitId).title);
    expect(intro.exercises).toBe(9);
  });

  it('shows the letters of the unit for practice and review lessons, not as new', () => {
    const l = lessons.find((x) => x.kind !== 'learn' && x.unitId === lessons.find((y) => y.id === 's1-learn-jim')!.unitId)!;
    const intro = lessonIntro(l, 8);
    expect(intro.isNew).toBe(false);
    expect(intro.letters).toEqual(getUnit(l.unitId).letters.slice(0, INTRO_MAX_LETTERS));
  });

  it('every lesson of the curriculum has letters that exist, never too many, and a title', () => {
    for (const l of lessons) {
      const intro = lessonIntro(l, 5);
      expect(intro.letters.length, l.id).toBeLessThanOrEqual(INTRO_MAX_LETTERS);
      expect(intro.title.length, l.id).toBeGreaterThan(0);
      for (const id of intro.letters) expect(() => getLetter(id), `${l.id}: ${id}`).not.toThrow();
    }
  });

  it('marks the tutorial and never counts a negative number of exercises', () => {
    const first = lessons[0];
    expect(lessonIntro(first, -3).exercises).toBe(0);
    expect(lessonIntro(first, 3).tutorial).toBe(!!first.tutorial);
  });

  it('keeps letter tiles big enough for small fingers and inside a 390 px phone', () => {
    for (let n = 1; n <= INTRO_MAX_LETTERS; n++) {
      const s = introTileSize(n, 390);
      expect(s).toBeGreaterThanOrEqual(72);
      expect(n * s + (n - 1) * 12).toBeLessThanOrEqual(390 - 32);
    }
    expect(introTileSize(1, 390)).toBeGreaterThan(introTileSize(3, 390));
    expect(introTileSize(1, 2000)).toBe(170);
  });
});

describe('lesson end screen (A09c)', () => {
  it('counts points, accuracy and time', () => {
    expect(lessonPoints(7)).toBe(17);
    expect(lessonPoints(-2)).toBe(10);
    expect(accuracy(7, 9)).toBe(78);
    expect(accuracy(0, 0)).toBe(100);
    expect(accuracy(12, 9)).toBe(100);
    expect(formatDuration(65_400)).toBe('1:05');
    expect(formatDuration(-5)).toBe('0:00');
    const tiles = endTiles({ correct: 8, total: 8, durationMs: 93_000 });
    expect(tiles.map((t) => t.kind)).toEqual(['points', 'accuracy', 'time']);
    expect(tiles.map((t) => t.format(t.target))).toEqual(['+18', '100 %', '1:33']);
  });

  it('counts up smoothly from 0 to the value, whole numbers only, never past it', () => {
    const target = 18;
    const delay = 1000;
    expect(countAt(0, target, delay)).toBe(0);
    expect(countAt(delay, target, delay)).toBe(0);
    let prev = 0;
    for (let t = delay; t <= delay + END_TIMELINE.count + 100; t += 16) {
      const v = countAt(t, target, delay);
      expect(Number.isInteger(v)).toBe(true);
      expect(v).toBeGreaterThanOrEqual(prev);
      expect(v).toBeLessThanOrEqual(target);
      prev = v;
    }
    expect(prev).toBe(target);
    // Fast at the start (ease out): more than half the way after a third of the time.
    expect(countAt(delay + END_TIMELINE.count / 3, target, delay)).toBeGreaterThan(target / 2);
    expect(countAt(5000, 0, 0)).toBe(0);
    expect(countAt(10, 5, 10, 0)).toBe(5);
  });

  it('eases out within 0..1', () => {
    expect(easeOutCubic(-1)).toBe(0);
    expect(easeOutCubic(0)).toBe(0);
    expect(easeOutCubic(1)).toBe(1);
    expect(easeOutCubic(2)).toBe(1);
    expect(easeOutCubic(0.5)).toBeGreaterThan(0.5);
  });

  it('lights the stars, then raises the tiles, then shows the button within 3 s', () => {
    expect(starDelay(1)).toBeGreaterThan(starDelay(0));
    expect(tileDelay(0)).toBeGreaterThan(starDelay(2));
    expect(tileDelay(2)).toBeGreaterThan(tileDelay(1));
    const at = endButtonAt(3);
    expect(at).toBeGreaterThan(tileDelay(2) + END_TIMELINE.count - 1);
    expect(at).toBeLessThanOrEqual(3000);
    expect(countsDone(at, 3)).toBe(true);
    expect(countsDone(tileDelay(2), 3)).toBe(false);
  });

  it('shows everything at once when "réduire les animations" is on', () => {
    expect(starDelay(2, true)).toBe(0);
    expect(tileDelay(2, true)).toBe(0);
    expect(endButtonAt(3, true)).toBe(0);
    expect(countsDone(0, 3, true)).toBe(true);
  });

  it('says "Parfait !" only for a lesson without mistakes', () => {
    expect(endTitleKey(3)).toBe('perfect');
    expect(endTitleKey(2)).toBe('done');
    expect(endTitleKey(1)).toBe('done');
  });
});

describe('lesson screens wiring (A09c)', () => {
  const screen = readFileSync('src/app/lecon/[id].tsx', 'utf8');
  const intro = readFileSync('src/components/lesson/LessonIntro.tsx', 'utf8');
  const end = readFileSync('src/components/lesson/LessonEnd.tsx', 'utf8');

  it('opens every lesson on the start screen and restarts the clock on "C’est parti"', () => {
    expect(screen).toContain('<LessonIntro');
    expect(screen).toMatch(/startedAt:\s*Date\.now\(\)/);
  });

  it('writes every text through fr.ts (no French string in the components)', () => {
    expect(intro).toContain('fr.lessonIntro');
    expect(end).not.toMatch(/'Leçon|'Parfait|'Points/);
    expect(fr.lessonIntro.start.length).toBeGreaterThan(0);
  });

  it('plays no sound while counting (no decorative sound, CLAUDE.md rule 10)', () => {
    expect(end).not.toMatch(/playSound/);
    expect(intro).not.toMatch(/playSound/);
  });
});

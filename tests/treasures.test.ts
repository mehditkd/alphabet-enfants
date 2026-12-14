import { describe, expect, it } from 'vitest';
import {
  createProfile,
  deleteProfile,
  loadHouse,
  markTreasuresSeen,
  recordLesson,
  saveHouse,
  seenTreasures,
  treasureProgress,
} from '../src/core/db/repo';
import { migrate, MIGRATIONS } from '../src/core/db/schema';
import { allLessons } from '../src/core/curriculum';
import { DECOR_MOTIFS } from '../src/core/path';
import { LANTERN_PALETTES } from '../src/core/nour';
import {
  cleanPlacement,
  getTreasure,
  HOUSE_SLOTS,
  houseLetters,
  isUnlocked,
  missingFor,
  newlyUnlocked,
  nextSlot,
  placeTreasure,
  progressAfter,
  startSlot,
  TREASURES,
  treasureName,
  unlockedTreasures,
  unplaced,
  unseenTreasures,
  upcoming,
  type Placement,
} from '../src/core/treasures';
import { fr } from '../src/i18n/fr';
import { openTestDb } from './helpers/node-sqlite';

const at = (y: number, m: number, d: number, h = 17) => new Date(y, m - 1, d, h).getTime();
const ids = (ts: readonly { id: string }[]) => ts.map((t) => t.id);
const ownedSet = (stars: number, days: number) => new Set(ids(unlockedTreasures({ stars, bestStreak: days })));

describe('treasure catalogue (A21)', () => {
  it('has unique ids, known shapes and colours, and a French name for each', () => {
    expect(new Set(ids(TREASURES)).size).toBe(TREASURES.length);
    for (const t of TREASURES) {
      if (t.kind === 'motif') expect(DECOR_MOTIFS).toContain(t.motif);
      else expect(Object.keys(LANTERN_PALETTES)).toContain(t.color);
      const name = treasureName(t);
      expect(name).not.toMatch(/undefined/);
      expect(name.length).toBeGreaterThan(4);
    }
  });

  it('thresholds grow within each kind, so there is always a next treasure in sight', () => {
    for (const kind of ['motif', 'lantern'] as const) {
      const ns = TREASURES.filter((t) => t.kind === kind).map((t) => t.unlock.n);
      expect(ns.length).toBeGreaterThan(HOUSE_SLOTS.filter((s) => s.kind === kind).length);
      for (let i = 1; i < ns.length; i++) expect(ns[i]).toBeGreaterThan(ns[i - 1]);
    }
    expect(TREASURES.filter((t) => t.kind === 'motif').every((t) => t.unlock.by === 'stars')).toBe(true);
    expect(TREASURES.filter((t) => t.kind === 'lantern').every((t) => t.unlock.by === 'days')).toBe(true);
  });

  it('the first lesson of the first day (3 stars) already wins a motif and a lantern', () => {
    expect(ids(newlyUnlocked({ stars: 0, bestStreak: 0 }, progressAfter({ stars: 0, bestStreak: 0 }, 3, 1)))).toEqual(['m01', 'l01']);
    // Fewer stars: only the lantern of the first day.
    expect(ids(newlyUnlocked({ stars: 0, bestStreak: 0 }, progressAfter({ stars: 0, bestStreak: 0 }, 1, 1)))).toEqual(['l01']);
  });

  it('nothing is ever lost: a broken streak keeps the best one, and progressAfter never goes down', () => {
    const before = { stars: 40, bestStreak: 7 };
    const after = progressAfter(before, 0, 1);
    expect(after).toEqual({ stars: 40, bestStreak: 7 });
    expect(newlyUnlocked(before, after)).toEqual([]);
    expect(isUnlocked(getTreasure('l05')!, after)).toBe(true);
  });

  it('upcoming and missingFor tell what is still needed', () => {
    const p = { stars: 7, bestStreak: 2 };
    expect(ids(upcoming('motif', p))).toEqual(['m03', 'm04']);
    expect(missingFor(getTreasure('m03')!, p)).toBe(3);
    expect(ids(upcoming('lantern', p, 1))).toEqual(['l03']);
    expect(missingFor(getTreasure('l03')!, p)).toBe(1);
    expect(missingFor(getTreasure('m01')!, p)).toBe(0);
    expect(upcoming('motif', { stars: 1000, bestStreak: 0 })).toEqual([]);
  });
});

describe('the house (A21)', () => {
  const owned = ownedSet(15, 3); // m01–m04, l01–l03

  it('cleanPlacement drops unknown slots, locked or wrong-kind treasures and duplicates', () => {
    const raw = { 'motif-1': 'm01', 'motif-2': 'm01', 'motif-3': 'l01', 'motif-4': 'm09', 'lantern-1': 'l02', attic: 'm02', 'motif-5': 'nope' };
    expect(cleanPlacement(raw, owned)).toEqual({ 'motif-1': 'm01', 'lantern-1': 'l02' });
  });

  it('placing, moving, swapping and removing a treasure', () => {
    let p: Placement = {};
    let r = placeTreasure(p, 'motif-1', 'm01', owned);
    expect(r.action).toBe('placed');
    p = r.placement;
    r = placeTreasure(p, 'motif-2', 'm01', owned);
    expect(r).toEqual({ action: 'moved', placement: { 'motif-2': 'm01' } });
    p = { 'motif-1': 'm02', 'motif-2': 'm01' };
    r = placeTreasure(p, 'motif-1', 'm01', owned);
    expect(r).toEqual({ action: 'swapped', placement: { 'motif-1': 'm01', 'motif-2': 'm02' } });
    r = placeTreasure(r.placement, 'motif-1', 'm01', owned);
    expect(r).toEqual({ action: 'removed', placement: { 'motif-2': 'm02' } });
    // Replacing: the old one goes back to the tray.
    expect(placeTreasure({ 'motif-1': 'm02' }, 'motif-1', 'm03', owned).placement).toEqual({ 'motif-1': 'm03' });
  });

  it('refuses a lantern in a niche, a locked treasure, or an unknown slot', () => {
    const p: Placement = { 'motif-1': 'm01' };
    for (const [slot, id] of [['motif-2', 'l01'], ['lantern-1', 'm01'], ['motif-2', 'm09'], ['roof', 'm01'], ['motif-2', 'zz']]) {
      const r = placeTreasure(p, slot, id, owned);
      expect(r.action).toBe('none');
      expect(r.placement).toBe(p);
    }
  });

  it('every result is still a clean placement (each treasure once, right kind)', () => {
    let p: Placement = {};
    const all = [...owned];
    for (let i = 0; i < 200; i++) {
      const slot = HOUSE_SLOTS[(i * 7) % HOUSE_SLOTS.length].id;
      p = placeTreasure(p, slot, all[(i * 5) % all.length], owned).placement;
      expect(cleanPlacement(p, owned)).toEqual(p);
    }
  });

  it('the house opens on the first empty place for the newest treasure not yet placed', () => {
    const list = unlockedTreasures({ stars: 15, bestStreak: 3 });
    expect(ids(unplaced({ 'motif-1': 'm01' }, list, 'motif'))).toEqual(['m04', 'm03', 'm02']);
    // The newest waiting is l03 (lanterns come after motifs in the catalogue).
    expect(startSlot({}, list)).toBe('lantern-1');
    expect(startSlot({ 'lantern-1': 'l01', 'lantern-2': 'l02', 'lantern-3': 'l03' }, list)).toBe('motif-1');
    // A treasure just won (from the reveal screen) comes first.
    expect(startSlot({ 'motif-1': 'm01' }, list, 'm04')).toBe('motif-2');
    // Everything placed: first empty place, else the first place.
    const full = unlockedTreasures({ stars: 3, bestStreak: 1 });
    expect(startSlot({ 'motif-1': 'm01', 'lantern-1': 'l01' }, full)).toBe('lantern-2');
    expect(startSlot({}, [])).toBe('lantern-1');
  });

  it('after a placement the next empty place of the same kind glows', () => {
    expect(nextSlot({ 'motif-1': 'm01' }, 'motif-1')).toBe('motif-2');
    expect(nextSlot({ 'motif-6': 'm01', 'motif-1': 'm02' }, 'motif-6')).toBe('motif-2');
    expect(nextSlot({ 'lantern-1': 'l01', 'lantern-2': 'l02', 'lantern-3': 'l03' }, 'lantern-2')).toBe('lantern-2');
  });

  it('unseen treasures and the letters of the frieze', () => {
    const list = unlockedTreasures({ stars: 6, bestStreak: 1 });
    expect(ids(unseenTreasures(list, new Set(['m01'])))).toEqual(['m02', 'l01']);
    const lessons = allLessons();
    const firstTwo = lessons.filter((l) => l.newLetters.length > 0).slice(0, 2);
    const letters = houseLetters(lessons, new Set(firstTwo.map((l) => l.id)));
    expect(letters).toEqual([...new Set(firstTwo.flatMap((l) => l.newLetters))]);
    expect(houseLetters(lessons, new Set())).toEqual([]);
  });

  it('French texts for slots and locked treasures', () => {
    expect(fr.house.lockedStars(1)).toBe('Encore 1 étoile');
    expect(fr.house.lockedDays(3)).toBe('Encore 3 jours de lecture');
    expect(fr.house.slotEmpty('lantern', 2)).toBe('Crochet 2, vide');
  });
});

describe('house storage (A21)', () => {
  async function freshDb() {
    const db = openTestDb();
    await migrate(db);
    return db;
  }

  it('migration v2 adds the house tables on top of v1 data', async () => {
    const db = openTestDb();
    await db.execAsync('PRAGMA foreign_keys = ON;');
    await db.execAsync(MIGRATIONS[0]);
    await db.execAsync('PRAGMA user_version = 1');
    const child = await createProfile(db, { name: 'Amine', level: 'petits' }, at(2026, 12, 1), 'c1');
    await recordLesson(db, child.id, { lessonId: 's1u1l1', stars: 3, correct: 5, total: 5, durationMs: 60000 }, at(2026, 12, 1));
    expect(await migrate(db)).toBe(MIGRATIONS.length);
    expect(await loadHouse(db, 'c1')).toEqual({});
    expect(await treasureProgress(db, 'c1', '2026-12-01')).toEqual({ stars: 3, bestStreak: 1 });
  });

  it('progress sums every lesson and keeps the best streak', async () => {
    const db = await freshDb();
    const c = await createProfile(db, { name: 'Lina', level: 'grands' }, at(2026, 12, 1), 'c2');
    expect(await treasureProgress(db, c.id, '2026-12-01')).toEqual({ stars: 0, bestStreak: 0 });
    for (const [d, stars] of [[1, 3], [2, 2], [3, 1], [10, 3]] as const) {
      await recordLesson(db, c.id, { lessonId: 's1u1l1', stars, correct: 1, total: 1, durationMs: 1 }, at(2026, 12, d));
    }
    expect(await treasureProgress(db, c.id, '2026-12-10')).toEqual({ stars: 9, bestStreak: 3 });
  });

  it('saves, reloads and replaces the house; remembers seen treasures; deleted with the child', async () => {
    const db = await freshDb();
    const c = await createProfile(db, { name: 'Sami', level: 'petits' }, at(2026, 12, 1), 'c3');
    await saveHouse(db, c.id, { 'motif-1': 'm01', 'lantern-1': 'l01' });
    expect(await loadHouse(db, c.id)).toEqual({ 'motif-1': 'm01', 'lantern-1': 'l01' });
    await saveHouse(db, c.id, { 'motif-2': 'm01' });
    expect(await loadHouse(db, c.id)).toEqual({ 'motif-2': 'm01' });
    await markTreasuresSeen(db, c.id, ['m01', 'l01', 'm01'], at(2026, 12, 1));
    await markTreasuresSeen(db, c.id, ['m01'], at(2026, 12, 2));
    expect(await seenTreasures(db, c.id)).toEqual(new Set(['m01', 'l01']));
    // One treasure in one place only, even if the screen made a mistake.
    await expect(saveHouse(db, c.id, { 'motif-1': 'm01', 'motif-2': 'm01' })).rejects.toThrow();
    expect(await loadHouse(db, c.id)).toEqual({ 'motif-2': 'm01' });
    await deleteProfile(db, c.id);
    expect(await loadHouse(db, c.id)).toEqual({});
    expect(await seenTreasures(db, c.id)).toEqual(new Set());
  });
});

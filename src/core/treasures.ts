// A21 — The child's treasures and their « maison des lettres ». Pure functions, no I/O.
//
// SPEC §3: rewards without music or living beings. The child collects geometric motifs
// (stars, rosettes, tiles, arches) and lanterns, and decorates their house with them.
//
// - Motifs come with the stars of finished lessons (every lesson, replays and daily reviews
//   included: practice is learning). Lanterns come with the best day streak ever, so coming
//   back rewards the child, and a broken streak never takes a lantern away.
// - Nothing is bought, nothing is lost: what is unlocked is derived from the progress already
//   in the database, so a treasure can never disappear. Only where each treasure stands in the
//   house is stored (table house_slots), plus which treasures the child already saw (the gold
//   dot on the house button).
// - The thresholds are a first proposal « à valider » with Mehdi (docs/A-VALIDER.md, A21).

import { fr } from '../i18n/fr';
import type { DecorMotif } from './path';
import type { LanternColor } from './db/repo';

export type TreasureKind = 'motif' | 'lantern';

/** Colours of a motif: a unit tint of the path (white-on-colour pairs already checked). */
export type MotifTint = 'primary' | 'teal' | 'plum' | 'clay' | 'ocean' | 'success';

export type LanternShape = 'round' | 'tall' | 'dome' | 'hex';

export type Unlock = { by: 'stars'; n: number } | { by: 'days'; n: number };

export type MotifTreasure = { id: string; kind: 'motif'; motif: DecorMotif; tint: MotifTint; unlock: Unlock };
export type LanternTreasure = { id: string; kind: 'lantern'; shape: LanternShape; color: LanternColor; unlock: Unlock };
export type Treasure = MotifTreasure | LanternTreasure;

/** What the unlocks are computed from. */
export type TreasureProgress = {
  /** Stars won in all finished lessons (0–3 each). */
  stars: number;
  /** Longest day streak ever (paused days neither add nor break, see streak.ts). */
  bestStreak: number;
};

const motif = (id: string, m: DecorMotif, tint: MotifTint, stars: number): MotifTreasure => ({
  id, kind: 'motif', motif: m, tint, unlock: { by: 'stars', n: stars },
});
const lantern = (id: string, shape: LanternShape, color: LanternColor, days: number): LanternTreasure => ({
  id, kind: 'lantern', shape, color, unlock: { by: 'days', n: days },
});

/**
 * Every treasure, in the order they come. The first motif comes with the first lesson done
 * well (3 stars), the first lantern with the first day of reading; then the gaps grow slowly,
 * so there is always a next treasure in sight. Ids are stored in the database: never rename.
 */
export const TREASURES: readonly Treasure[] = [
  motif('m01', 'khatam', 'teal', 3),
  motif('m02', 'rosette', 'clay', 6),
  motif('m03', 'zellige', 'primary', 10),
  motif('m04', 'arch', 'plum', 15),
  motif('m05', 'rosette', 'ocean', 21),
  motif('m06', 'khatam', 'clay', 28),
  motif('m07', 'arch', 'teal', 36),
  motif('m08', 'zellige', 'plum', 45),
  motif('m09', 'khatam', 'primary', 55),
  motif('m10', 'rosette', 'success', 66),
  motif('m11', 'zellige', 'ocean', 78),
  motif('m12', 'arch', 'clay', 91),
  lantern('l01', 'round', 'gold', 1),
  lantern('l02', 'tall', 'sky', 2),
  lantern('l03', 'dome', 'rose', 3),
  lantern('l04', 'hex', 'mint', 5),
  lantern('l05', 'round', 'indigo', 7),
  lantern('l06', 'dome', 'apricot', 10),
  lantern('l07', 'tall', 'gold', 14),
  lantern('l08', 'hex', 'sky', 21),
];

const BY_ID = new Map(TREASURES.map((t) => [t.id, t]));

export function getTreasure(id: string): Treasure | undefined {
  return BY_ID.get(id);
}

export function isUnlocked(t: Treasure, p: TreasureProgress): boolean {
  return t.unlock.by === 'stars' ? p.stars >= t.unlock.n : p.bestStreak >= t.unlock.n;
}

/** Treasures the child owns, in catalogue order. */
export function unlockedTreasures(p: TreasureProgress): Treasure[] {
  return TREASURES.filter((t) => isUnlocked(t, p));
}

/** Treasures won between two moments (e.g. before and after a lesson), in catalogue order. */
export function newlyUnlocked(before: TreasureProgress, after: TreasureProgress): Treasure[] {
  return TREASURES.filter((t) => isUnlocked(t, after) && !isUnlocked(t, before));
}

/** How much is still missing for a locked treasure (stars or days), 0 if owned. */
export function missingFor(t: Treasure, p: TreasureProgress): number {
  const have = t.unlock.by === 'stars' ? p.stars : p.bestStreak;
  return Math.max(0, t.unlock.n - have);
}

/** The next locked treasures of a kind (closest first), to show what is coming. */
export function upcoming(kind: TreasureKind, p: TreasureProgress, count = 2): Treasure[] {
  return TREASURES.filter((t) => t.kind === kind && !isUnlocked(t, p)).slice(0, count);
}

/** Progress after a lesson that won `stars`: the best streak is the one computed after it. */
export function progressAfter(before: TreasureProgress, stars: number, bestStreakAfter: number): TreasureProgress {
  return { stars: before.stars + Math.max(0, stars), bestStreak: Math.max(before.bestStreak, bestStreakAfter) };
}

// --- The house ----------------------------------------------------------------------------

export type SlotId = string;
export type HouseSlot = { id: SlotId; kind: TreasureKind };

/**
 * Places in the house: three lanterns hang under the roof, six niches in the wall take motifs.
 * Ids are stored in the database: never rename.
 */
export const HOUSE_SLOTS: readonly HouseSlot[] = [
  { id: 'lantern-1', kind: 'lantern' },
  { id: 'lantern-2', kind: 'lantern' },
  { id: 'lantern-3', kind: 'lantern' },
  { id: 'motif-1', kind: 'motif' },
  { id: 'motif-2', kind: 'motif' },
  { id: 'motif-3', kind: 'motif' },
  { id: 'motif-4', kind: 'motif' },
  { id: 'motif-5', kind: 'motif' },
  { id: 'motif-6', kind: 'motif' },
];

const SLOT_BY_ID = new Map(HOUSE_SLOTS.map((s) => [s.id, s]));

export function getSlot(id: SlotId): HouseSlot | undefined {
  return SLOT_BY_ID.get(id);
}

/** Which treasure stands in each slot (missing = empty). */
export type Placement = Readonly<Record<SlotId, string>>;

/**
 * Keeps only what can really be shown: known slots, owned treasures of the slot's kind, each
 * treasure in one slot only (the first one wins). Protects the screen from an old or broken row.
 */
export function cleanPlacement(raw: Readonly<Record<string, string>>, owned: ReadonlySet<string>): Placement {
  const out: Record<SlotId, string> = {};
  const used = new Set<string>();
  for (const slot of HOUSE_SLOTS) {
    const id = raw[slot.id];
    const t = id === undefined ? undefined : getTreasure(id);
    if (!t || t.kind !== slot.kind || !owned.has(t.id) || used.has(t.id)) continue;
    out[slot.id] = t.id;
    used.add(t.id);
  }
  return out;
}

/** The slot where a treasure stands, if any. */
export function slotOf(placement: Placement, treasureId: string): SlotId | undefined {
  return HOUSE_SLOTS.find((s) => placement[s.id] === treasureId)?.id;
}

export type PlaceResult = { placement: Placement; action: 'placed' | 'moved' | 'swapped' | 'removed' | 'none' };

/**
 * The child touches a treasure while `slotId` is chosen:
 * - it already stands there → it goes back to the tray (removed);
 * - it stands in another slot → it moves here, and what was here goes to its old place (swapped);
 * - otherwise it is put here (replacing what was here, which goes back to the tray).
 * A treasure of the wrong kind, or not owned, changes nothing.
 */
export function placeTreasure(placement: Placement, slotId: SlotId, treasureId: string, owned: ReadonlySet<string>): PlaceResult {
  const slot = getSlot(slotId);
  const t = getTreasure(treasureId);
  if (!slot || !t || t.kind !== slot.kind || !owned.has(t.id)) return { placement, action: 'none' };
  const next: Record<SlotId, string> = { ...placement };
  const here = placement[slotId];
  if (here === treasureId) {
    delete next[slotId];
    return { placement: next, action: 'removed' };
  }
  const from = slotOf(placement, treasureId);
  next[slotId] = treasureId;
  if (from) {
    if (here) next[from] = here;
    else delete next[from];
    return { placement: next, action: here ? 'swapped' : 'moved' };
  }
  return { placement: next, action: 'placed' };
}

/** Owned treasures of a kind that are not in the house yet, newest first. */
export function unplaced(placement: Placement, owned: readonly Treasure[], kind?: TreasureKind): Treasure[] {
  const placed = new Set(Object.values(placement));
  return owned.filter((t) => (!kind || t.kind === kind) && !placed.has(t.id)).reverse();
}

/**
 * The slot chosen when the house opens: the first empty slot for the newest treasure not yet in
 * the house (a new one first if `prefer` is given), else the first empty slot, else the first.
 */
export function startSlot(placement: Placement, owned: readonly Treasure[], prefer?: string): SlotId {
  const preferred = prefer ? owned.find((t) => t.id === prefer) : undefined;
  const waiting = preferred && !slotOf(placement, preferred.id) ? preferred : unplaced(placement, owned)[0];
  const emptyOf = (kind?: TreasureKind) => HOUSE_SLOTS.find((s) => (!kind || s.kind === kind) && !placement[s.id])?.id;
  if (waiting) return emptyOf(waiting.kind) ?? HOUSE_SLOTS.find((s) => s.kind === waiting.kind)!.id;
  return emptyOf() ?? HOUSE_SLOTS[0].id;
}

/** After a treasure is put in place, the next empty slot of the same kind gets the focus. */
export function nextSlot(placement: Placement, current: SlotId): SlotId {
  const kind = getSlot(current)?.kind;
  const list = HOUSE_SLOTS.filter((s) => s.kind === kind);
  const i = list.findIndex((s) => s.id === current);
  for (let k = 1; k <= list.length; k++) {
    const s = list[(i + k) % list.length];
    if (!placement[s.id]) return s.id;
  }
  return current;
}

/** Owned treasures the child has not seen yet (the house button shows a gold dot). */
export function unseenTreasures(owned: readonly Treasure[], seen: ReadonlySet<string>): Treasure[] {
  return owned.filter((t) => !seen.has(t.id));
}

/** Letters shown on the house's frieze: the new letters of every finished lesson, in path order. */
export function houseLetters(lessons: readonly { id: string; newLetters: readonly string[] }[], done: ReadonlySet<string>): string[] {
  const out: string[] = [];
  for (const l of lessons) {
    if (!done.has(l.id)) continue;
    for (const id of l.newLetters) if (!out.includes(id)) out.push(id);
  }
  return out;
}

/** The treasure's name, for screen readers and the reveal screen (« Rosace prune »). */
export function treasureName(t: Treasure, s: typeof fr.house = fr.house): string {
  return t.kind === 'motif' ? `${s.motifNames[t.motif]} ${s.tintNames[t.tint]}` : `${s.lanternNames[t.shape]} ${s.lanternColors[t.color]}`;
}

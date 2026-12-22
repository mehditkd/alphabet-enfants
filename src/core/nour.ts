// Nour, the lantern mascot: pure data and rules (no React Native), tested in tests/nour.test.ts.
//
// Nour has no face (manhaj rule, docs/SPEC.md): everything she "feels" is told by light
// and movement only — the flame, the halo, a hop, a calm sway. She shines brighter as the
// child's streak grows, but a streak of 0 is never sad: she is simply lit, warmly.

import type { LanternColor } from './db/repo';

/**
 * What Nour is doing.
 * - `idle`: calm, slow sway, the flame breathes.
 * - `success`: a happy hop and a bright flash (right answer).
 * - `gentle`: a soft, slow "almost" sway, the flame dips then comes back (not yet). Never sad.
 * - `celebrate`: hops, turning rays and rising stars (end of lesson, unit…). Loops while shown.
 */
export type NourMood = 'idle' | 'success' | 'gentle' | 'celebrate';

export const NOUR_MOODS: readonly NourMood[] = ['idle', 'success', 'gentle', 'celebrate'];

/** Moods played once, after which Nour goes back to `idle` by herself. */
export function isOneShot(mood: NourMood): boolean {
  return mood === 'success' || mood === 'gentle';
}

/** Glow level from 0 (just lit) to 4 (radiant). */
export type GlowLevel = 0 | 1 | 2 | 3 | 4;
export const MAX_GLOW_LEVEL: GlowLevel = 4;

/** Streak (days) needed to reach each level. Index = level. */
export const GLOW_THRESHOLDS: readonly number[] = [0, 1, 3, 7, 14];

/** Glow level for a streak of `days` consecutive days (pauses already bridged by `computeStreak`). */
export function glowLevel(days: number): GlowLevel {
  if (!Number.isFinite(days) || days <= 0) return 0;
  let level = 0;
  for (let i = 0; i < GLOW_THRESHOLDS.length; i++) if (days >= GLOW_THRESHOLDS[i]) level = i;
  return level as GlowLevel;
}

/** Days still needed to reach the next level, or null when already radiant. */
export function daysToNextLevel(days: number): number | null {
  const level = glowLevel(days);
  if (level >= MAX_GLOW_LEVEL) return null;
  const safe = Number.isFinite(days) && days > 0 ? Math.floor(days) : 0;
  return GLOW_THRESHOLDS[level + 1] - safe;
}

/**
 * A64 (Mehdi, 22/12: « fin de leçon plus festive »): Nour grows with the lessons finished
 * (the glow, above, follows the streak). Index = stage; « à valider ».
 */
export const GROWTH_THRESHOLDS: readonly number[] = [0, 3, 8, 15, 25, 40, 60];

/** Growth stage (0..6) after `lessonsDone` lessons. */
export function nourStage(lessonsDone: number): number {
  let stage = 0;
  for (let i = 0; i < GROWTH_THRESHOLDS.length; i++) if (lessonsDone >= GROWTH_THRESHOLDS[i]) stage = i;
  return stage;
}

/** True when the lesson just finished made Nour grow. */
export function grewWith(lessonsDone: number): boolean {
  return lessonsDone > 0 && nourStage(lessonsDone) > nourStage(lessonsDone - 1);
}

/** Size factor of Nour at the end of a lesson (stage 0: 0.85, stage 6: 1.15). */
export function stageScale(stage: number): number {
  return 0.85 + 0.05 * Math.max(0, Math.min(6, stage));
}

export type GlowParams = {
  /** Opacity of the halo around the lantern (0..1). */
  haloOpacity: number;
  /** Halo radius relative to the lantern width. */
  haloScale: number;
  /** Size of the flame (1 = normal). */
  flameScale: number;
  /** Number of the 4 little beads on the base that are lit (one per level). */
  litBeads: number;
  /** The star window glows gold (from level 2). */
  starLit: boolean;
  /** Soft rays around the halo even when idle (level 4 only; always shown in `celebrate`). */
  rays: boolean;
};

const GLOW: Record<GlowLevel, GlowParams> = {
  0: { haloOpacity: 0.3, haloScale: 0.9, flameScale: 0.85, litBeads: 0, starLit: false, rays: false },
  1: { haloOpacity: 0.42, haloScale: 1.0, flameScale: 0.92, litBeads: 1, starLit: false, rays: false },
  2: { haloOpacity: 0.54, haloScale: 1.1, flameScale: 1.0, litBeads: 2, starLit: true, rays: false },
  3: { haloOpacity: 0.66, haloScale: 1.2, flameScale: 1.08, litBeads: 3, starLit: true, rays: false },
  4: { haloOpacity: 0.78, haloScale: 1.3, flameScale: 1.15, litBeads: 4, starLit: true, rays: true },
};

export function glowParams(level: GlowLevel): GlowParams {
  return GLOW[level];
}

/** How each mood moves. Angles in degrees, distances relative to the lantern width. */
export type MoodMotion = {
  /** Total length of one play of the mood (ms). For looping moods: one cycle. */
  duration: number;
  /** Maximum sway angle each side. */
  sway: number;
  /** Hop height (fraction of the width); 0 = no hop. */
  hop: number;
  /** Number of hops in one play (each one lower and quicker than the last, see `hopPlan`). */
  hops: number;
  /** Share of `duration` spent hopping; the rest is a pause on the ground. */
  hopTime: number;
  /** Extra halo brightness at the peak (added to the level's opacity, capped at 1). */
  flash: number;
  /** Flame size at the "dip" (gentle) or peak (success/celebrate), multiplied with the level's. */
  flame: number;
};

export const MOOD_MOTION: Record<NourMood, MoodMotion> = {
  idle: { duration: 2600, sway: 3, hop: 0, hops: 0, hopTime: 0, flash: 0, flame: 1.06 },
  success: { duration: 900, sway: 4, hop: 0.12, hops: 1, hopTime: 0.67, flash: 0.3, flame: 1.25 },
  gentle: { duration: 1400, sway: 6, hop: 0, hops: 0, hopTime: 0, flash: -0.08, flame: 0.8 },
  celebrate: { duration: 1600, sway: 5, hop: 0.16, hops: 2, hopTime: 0.58, flash: 0.35, flame: 1.3 },
};

/** One hop: height as a fraction of the mood's `hop`, time going up and coming down (ms). */
export type Hop = { height: number; upMs: number; downMs: number };

const HOP_HEIGHT_DECAY = 0.6; // each hop is 60 % as high as the previous one
const HOP_TIME_DECAY = 0.8; // …and a bit quicker
const HOP_UP_SHARE = 0.4; // quick lift, slower landing

/**
 * The hops of one play of a mood, from `hops` and `hopTime`: a bouncing ball that loses
 * height. `restMs` is the pause on the ground that completes `duration` (for looping moods).
 */
export function hopPlan(mood: NourMood): { hops: Hop[]; restMs: number } {
  const m = MOOD_MOTION[mood];
  if (m.hop <= 0 || m.hops <= 0) return { hops: [], restMs: m.duration };
  const weights = Array.from({ length: m.hops }, (_, i) => HOP_TIME_DECAY ** i);
  const sum = weights.reduce((a, b) => a + b, 0);
  const hopMs = m.duration * m.hopTime;
  const hops = weights.map((w, i) => {
    const total = Math.round((hopMs * w) / sum);
    const upMs = Math.round(total * HOP_UP_SHARE);
    return { height: HOP_HEIGHT_DECAY ** i, upMs, downMs: total - upMs };
  });
  const used = hops.reduce((a, h) => a + h.upMs + h.downMs, 0);
  return { hops, restMs: Math.max(0, m.duration - used) };
}

/**
 * How long the rays take to turn once (ms), or 0 when they must stay still. They only turn
 * when they can be seen: always in `celebrate`, and in `idle` when the streak is radiant
 * (level 4). Otherwise there is nothing to animate.
 */
export function raysSpinMs(level: GlowLevel, mood: NourMood): number {
  if (mood === 'celebrate') return 9000;
  if (mood === 'idle' && GLOW[level].rays) return 24000;
  return 0;
}

/** Halo opacity at the peak of a mood, for a given level (kept within 0.15..1). */
export function peakHalo(level: GlowLevel, mood: NourMood): number {
  const v = GLOW[level].haloOpacity + MOOD_MOTION[mood].flash;
  return Math.min(1, Math.max(0.15, v));
}

/** Colours of one lantern. `metal*` = frame, `glass` = tinted panes over the flame. */
export type LanternPalette = {
  metal: string;
  metalDark: string;
  metalLight: string;
  glass: string;
};

/**
 * The six lanterns a child can choose (profile `lanternColor`, A04). The flame and halo are
 * always gold: it is Nour's light, the same for every child.
 */
export const LANTERN_PALETTES: Record<LanternColor, LanternPalette> = {
  gold: { metal: '#C98A12', metalDark: '#7A5206', metalLight: '#F2C866', glass: '#FFE3A1' },
  indigo: { metal: '#3A3EB0', metalDark: '#22246E', metalLight: '#8F93E8', glass: '#E4E5FA' },
  mint: { metal: '#1F8353', metalDark: '#11512F', metalLight: '#7FCFA4', glass: '#DCF3E6' },
  apricot: { metal: '#C8702A', metalDark: '#7D4110', metalLight: '#F2B27A', glass: '#FDEBD8' },
  sky: { metal: '#2A7FB8', metalDark: '#154C70', metalLight: '#86C3EA', glass: '#DDF0FB' },
  rose: { metal: '#B5486E', metalDark: '#6E2440', metalLight: '#E89AB6', glass: '#FBE1EA' },
};

/** Nour's light: flame and halo colours (shared by every lantern). */
export const NOUR_LIGHT = {
  flameOuter: '#F4B12E',
  flameInner: '#FFE6A3',
  flameCore: '#FFFBEE',
  halo: '#FFD36B',
  sparkle: '#F4B12E',
} as const;

/** Lantern geometry, in a 100 × 140 viewBox. Shared by the SVG and the animated flame. */
export const NOUR_BOX = { width: 100, height: 140 } as const;
/** Where the flame sits inside the lantern (centre bottom of the flame) and its size. */
export const NOUR_FLAME = { cx: 50, baseY: 92, width: 18, height: 30 } as const;
/** Pivot of the sway: the hanging ring. */
export const NOUR_PIVOT = { x: 50, y: 8 } as const;

/**
 * Path data of the lantern drawing (100 × 140 viewBox) and of the flame (18 × 30 viewBox).
 * Shared by the animated component (`Nour.tsx`) and the app icon and splash (`brand.ts`, A50),
 * so the icon is always the very same Nour as in the app.
 */
export const NOUR_PATHS = {
  body: 'M31 35 L69 35 C76 52 78 62 78 72 C78 86 74 98 68 106 L32 106 C26 98 22 86 22 72 C22 62 24 52 31 35 Z',
  dome: 'M34 30 C34 21 43 15.5 50 13 C57 15.5 66 21 66 30 Z',
  domeShine: 'M39 27 C40 21 45 18 50 16.5',
  mullionLeft: 'M42 36 C37.5 56 36 76 38.5 105',
  mullionRight: 'M58 36 C62.5 56 64 76 61.5 105',
  archMiddle: 'M41.5 58 Q50 46 58.5 58',
  archLeft: 'M27.5 60 Q32 52 37.5 58',
  archRight: 'M62.5 58 Q68 52 72.5 60',
  reflection: 'M28 66 C28 58 30 50 33.5 42',
  foot: 'M34 112 L66 112 L60 122 L40 122 Z',
  flameOuter: 'M9 0 C12 8 18 13 18 21 C18 26.5 14 30 9 30 C4 30 0 26.5 0 21 C0 13 6 8 9 0 Z',
  flameInner: 'M9 9 C11 14 14 17.5 14 22 C14 26 12 28.5 9 28.5 C6 28.5 4 26 4 22 C4 17.5 7 14 9 9 Z',
} as const;

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrastRatio, parseHex } from '../src/core/color';
import { LANTERN_COLORS } from '../src/core/db/repo';
import {
  hopPlan,
  raysSpinMs,
  daysToNextLevel,
  GLOW_THRESHOLDS,
  glowLevel,
  glowParams,
  isOneShot,
  LANTERN_PALETTES,
  MAX_GLOW_LEVEL,
  MOOD_MOTION,
  NOUR_BOX,
  NOUR_FLAME,
  NOUR_LIGHT,
  NOUR_MOODS,
  peakHalo,
  type GlowLevel,
} from '../src/core/nour';
import { colors } from '../src/components/theme';
import { fr } from '../src/i18n/fr';

const LEVELS: GlowLevel[] = [0, 1, 2, 3, 4];

describe('Nour glow follows the streak', () => {
  it('maps streak days to levels at the thresholds', () => {
    expect(glowLevel(0)).toBe(0);
    expect(glowLevel(1)).toBe(1);
    expect(glowLevel(2)).toBe(1);
    expect(glowLevel(3)).toBe(2);
    expect(glowLevel(6)).toBe(2);
    expect(glowLevel(7)).toBe(3);
    expect(glowLevel(13)).toBe(3);
    expect(glowLevel(14)).toBe(4);
    expect(glowLevel(400)).toBe(4);
  });

  it('never breaks on odd input', () => {
    expect(glowLevel(-3)).toBe(0);
    expect(glowLevel(Number.NaN)).toBe(0);
    expect(glowLevel(Number.POSITIVE_INFINITY)).toBe(0);
    expect(glowLevel(2.5)).toBe(1);
  });

  it('is monotonic: one more day never makes Nour dimmer', () => {
    for (let d = 0; d < 60; d++) expect(glowLevel(d + 1)).toBeGreaterThanOrEqual(glowLevel(d));
  });

  it('thresholds are increasing, one per level', () => {
    expect(GLOW_THRESHOLDS.length).toBe(MAX_GLOW_LEVEL + 1);
    for (let i = 1; i < GLOW_THRESHOLDS.length; i++) expect(GLOW_THRESHOLDS[i]).toBeGreaterThan(GLOW_THRESHOLDS[i - 1]);
  });

  it('counts the days to the next level', () => {
    expect(daysToNextLevel(0)).toBe(1);
    expect(daysToNextLevel(1)).toBe(2);
    expect(daysToNextLevel(5)).toBe(2);
    expect(daysToNextLevel(13)).toBe(1);
    expect(daysToNextLevel(14)).toBeNull();
  });

  it('every visual parameter grows with the level', () => {
    for (let i = 1; i < LEVELS.length; i++) {
      const a = glowParams(LEVELS[i - 1]);
      const b = glowParams(LEVELS[i]);
      expect(b.haloOpacity).toBeGreaterThan(a.haloOpacity);
      expect(b.haloScale).toBeGreaterThan(a.haloScale);
      expect(b.flameScale).toBeGreaterThan(a.flameScale);
      expect(b.litBeads).toBe(a.litBeads + 1);
      if (a.starLit) expect(b.starLit).toBe(true);
      if (a.rays) expect(b.rays).toBe(true);
    }
  });

  it('is still warmly lit at 0 days (never sad, no guilt)', () => {
    const p = glowParams(0);
    expect(p.haloOpacity).toBeGreaterThanOrEqual(0.25);
    expect(p.flameScale).toBeGreaterThanOrEqual(0.8);
  });
});

describe('Nour moods', () => {
  it('success and gentle play once, idle and celebrate loop', () => {
    expect(NOUR_MOODS.filter(isOneShot)).toEqual(['success', 'gentle']);
  });

  it('feedback moods are short enough to feel immediate', () => {
    expect(MOOD_MOTION.success.duration).toBeLessThanOrEqual(1000);
    expect(MOOD_MOTION.gentle.duration).toBeLessThanOrEqual(1500);
  });

  it('gentle is calm: no hop, a small sway, the light only dips a little', () => {
    const g = MOOD_MOTION.gentle;
    expect(g.hop).toBe(0);
    expect(g.sway).toBeLessThanOrEqual(8);
    expect(g.flame).toBeGreaterThanOrEqual(0.75);
    for (const l of LEVELS) expect(peakHalo(l, 'gentle')).toBeGreaterThanOrEqual(glowParams(l).haloOpacity - 0.1);
  });

  it('success and celebrate are brighter than idle at every level', () => {
    for (const l of LEVELS) {
      expect(peakHalo(l, 'success')).toBeGreaterThan(peakHalo(l, 'idle'));
      expect(peakHalo(l, 'celebrate')).toBeGreaterThanOrEqual(peakHalo(l, 'success'));
      expect(peakHalo(l, 'celebrate')).toBeLessThanOrEqual(1);
    }
  });
});

describe('Nour colours and drawing', () => {
  it('has a palette for every lantern colour a profile can choose', () => {
    expect(Object.keys(LANTERN_PALETTES).sort()).toEqual([...LANTERN_COLORS].sort());
  });

  it('every colour is a valid hex', () => {
    for (const p of Object.values(LANTERN_PALETTES)) for (const c of Object.values(p)) expect(() => parseHex(c)).not.toThrow();
    for (const c of Object.values(NOUR_LIGHT)) expect(() => parseHex(c)).not.toThrow();
  });

  it('the frame stands out from the page and the glass (WCAG 3 for graphics)', () => {
    for (const [name, p] of Object.entries(LANTERN_PALETTES)) {
      expect(contrastRatio(p.metalDark, colors.background), name).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(p.metal, p.glass), name).toBeGreaterThanOrEqual(2.2);
    }
  });

  it('the flame fits inside the glass', () => {
    expect(NOUR_FLAME.cx - NOUR_FLAME.width / 2).toBeGreaterThan(22);
    expect(NOUR_FLAME.cx + NOUR_FLAME.width / 2).toBeLessThan(78);
    expect(NOUR_FLAME.baseY).toBeLessThan(106);
    expect(NOUR_FLAME.baseY - NOUR_FLAME.height).toBeGreaterThan(35);
    expect(NOUR_BOX.height / NOUR_BOX.width).toBeCloseTo(1.4);
  });

  it('draws no face: no eyes, mouth or smile in the SVG', () => {
    const src = readFileSync('src/components/Nour.tsx', 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/.*$/gm, '')
      .toLowerCase();
    for (const word of ['eye', 'mouth', 'smile', 'face=', 'cheek', 'pupil']) expect(src).not.toContain(word);
  });
});

describe('Nour accessibility label', () => {
  it('describes the light and the mood in French', () => {
    expect(fr.nour.label(0, 'idle')).toBe('Nour, la lanterne brille doucement');
    expect(fr.nour.label(4, 'celebrate')).toBe('Nour, la lanterne rayonne de lumière et fait la fête');
    expect(fr.nour.label(9, 'success')).toContain('rayonne');
    expect(fr.nour.glow.length).toBe(MAX_GLOW_LEVEL + 1);
  });
});

describe('Nour hops and rays (A17)', () => {
  it('hopPlan follows MOOD_MOTION.hops, each hop lower than the last', () => {
    for (const mood of NOUR_MOODS) {
      const { hops, restMs } = hopPlan(mood);
      const m = MOOD_MOTION[mood];
      expect(hops).toHaveLength(m.hop > 0 ? m.hops : 0);
      for (let i = 1; i < hops.length; i++) expect(hops[i].height).toBeLessThan(hops[i - 1].height);
      const used = hops.reduce((a, h) => a + h.upMs + h.downMs, 0);
      expect(used + restMs).toBe(m.duration);
      for (const h of hops) {
        expect(h.upMs).toBeGreaterThan(80);
        expect(h.downMs).toBeGreaterThan(h.upMs);
      }
    }
    expect(hopPlan('success').hops).toHaveLength(1);
    expect(hopPlan('celebrate').hops).toHaveLength(2);
    expect(hopPlan('celebrate').hops[0].height).toBe(1);
  });

  it('gentle and idle never hop', () => {
    expect(hopPlan('gentle').hops).toEqual([]);
    expect(hopPlan('idle').hops).toEqual([]);
  });

  it('rays only turn when they can be seen', () => {
    for (const l of LEVELS) {
      expect(raysSpinMs(l, 'idle') > 0).toBe(glowParams(l).rays);
      expect(raysSpinMs(l, 'celebrate')).toBeGreaterThan(0);
      expect(raysSpinMs(l, 'success')).toBe(0);
      expect(raysSpinMs(l, 'gentle')).toBe(0);
    }
  });
});

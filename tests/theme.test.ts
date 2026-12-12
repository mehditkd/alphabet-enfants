import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { clampProgress, contrastRatio, luminance, parseHex, withAlpha } from '../src/core/color';
import {
  arabicLineHeight,
  CARD_APPEARANCE,
  colors,
  CONTRAST_PAIRS,
  isCardPressable,
  touch,
  type,
  type AnswerState,
} from '../src/components/theme';
import { fr } from '../src/i18n/fr';

describe('color helpers', () => {
  it('parses short and long hex', () => {
    expect(parseHex('#fff')).toEqual([255, 255, 255]);
    expect(parseHex('#22234F')).toEqual([34, 35, 79]);
    expect(() => parseHex('red')).toThrow();
    expect(() => parseHex('#12345')).toThrow();
  });

  it('computes WCAG luminance and contrast', () => {
    expect(luminance('#000000')).toBe(0);
    expect(luminance('#ffffff')).toBeCloseTo(1, 6);
    expect(contrastRatio('#000', '#fff')).toBeCloseTo(21, 5);
    expect(contrastRatio('#fff', '#000')).toBeCloseTo(21, 5);
    expect(contrastRatio('#777777', '#777777')).toBeCloseTo(1, 6);
  });

  it('adds alpha', () => {
    expect(withAlpha('#ffffff', 0.5)).toBe('rgba(255,255,255,0.5)');
    expect(withAlpha('#000', 2)).toBe('rgba(0,0,0,1)');
  });

  it('clamps progress', () => {
    expect(clampProgress(0.5)).toBe(0.5);
    expect(clampProgress(-1)).toBe(0);
    expect(clampProgress(3)).toBe(1);
    expect(clampProgress(NaN)).toBe(0);
    expect(clampProgress(Infinity)).toBe(1);
  });
});

describe('visual charter', () => {
  it('every colour is a valid hex', () => {
    for (const [name, hex] of Object.entries(colors)) {
      expect(() => parseHex(hex), name).not.toThrow();
    }
  });

  it.each(CONTRAST_PAIRS)('$fg on $bg is readable ($use)', ({ fg, bg, min }) => {
    expect(contrastRatio(colors[fg], colors[bg])).toBeGreaterThanOrEqual(min);
  });

  it('answer cards keep letters highly readable in every state', () => {
    for (const [state, a] of Object.entries(CARD_APPEARANCE)) {
      expect(contrastRatio(colors[a.ink], colors[a.face]), state).toBeGreaterThanOrEqual(7);
    }
  });

  it('"not yet" is gentle: no red hue, no cross', () => {
    const [r, g, b] = parseHex(colors[CARD_APPEARANCE.notYet.border]);
    // Apricot/orange: green channel clearly present (pure reds have g≈0).
    expect(g).toBeGreaterThan(110);
    expect(r).toBeGreaterThan(b);
    expect(CARD_APPEARANCE.notYet.badge).not.toBe('check');
    expect(fr.answer.notYet).not.toMatch(/faux|non|erreur|mauvais/i);
  });

  it('only idle and selected cards can be pressed', () => {
    const states: AnswerState[] = ['idle', 'selected', 'correct', 'notYet', 'revealed', 'dimmed'];
    expect(states.filter(isCardPressable)).toEqual(['idle', 'selected']);
  });

  it('touch targets respect the 64 dp minimum', () => {
    expect(touch.min).toBeGreaterThanOrEqual(64);
    expect(touch.big).toBeGreaterThan(touch.min);
    expect(touch.speaker).toBeGreaterThanOrEqual(64);
  });

  it('Arabic is always bigger than Latin and has room for dots', () => {
    expect(type.arabicSmall).toBeGreaterThan(type.display);
    expect(arabicLineHeight(64)).toBeGreaterThanOrEqual(64 * 1.6);
  });
});

describe('fonts', () => {
  // Same checksums as docs/DATA-SOURCES.md: fonts must not change silently.
  const FONTS: Record<string, string> = {
    'Andika_400Regular.ttf': '0d9b1673be9264d5605b65c05aeef25b69934dbcf7f60141e5d67a35f10a9f5a',
    'Andika_700Bold.ttf': 'a861f699d41da5b304141f53ad145cc4a108be1a27a59faeab1b656551dc2d59',
    'NotoNaskhArabic_400Regular.ttf': '706b4580c025f6c75ec1c06013e17f00a23ec1780091b77a5a5b339469bda94d',
    'NotoNaskhArabic_700Bold.ttf': '35418f91100645a36e4d72d75866b61c5da14dc5ebbade64db434d2c9e76234c',
  };

  it.each(Object.entries(FONTS))('%s matches its documented checksum', (file, sha) => {
    const data = readFileSync(`assets/fonts/${file}`);
    expect(createHash('sha256').update(data).digest('hex')).toBe(sha);
  });

  it('ships the OFL licence next to the fonts', () => {
    for (const f of ['OFL-Andika.txt', 'OFL-NotoNaskhArabic.txt']) {
      expect(readFileSync(`assets/fonts/${f}`, 'utf8')).toMatch(/SIL Open Font License/);
    }
  });
});

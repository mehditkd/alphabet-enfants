import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BRAND_ART, BRAND_ARTS, BRAND_COLORS, brandSvg, lanternBox, SPLASH, starLattice } from '../src/core/brand';
import { ALL_CREDITS } from '../src/core/credits';
import { colors } from '../src/components/theme';

// Regenerate the SVG sources: UPDATE_ICONS=1 npx vitest run tests/brand.test.ts
// then render the PNG files: node scripts/make-icons.mjs

const ROOT = join(__dirname, '..');
const read = (p: string) => readFileSync(join(ROOT, p));
const sha = (b: Buffer | string) => createHash('sha256').update(b).digest('hex');
const appJson = JSON.parse(read('app.json').toString('utf8')).expo;
const manifest: Record<string, { svg: string; svgSha256: string; size: number }> = existsSync(join(ROOT, 'assets/brand/manifest.json'))
  ? JSON.parse(read('assets/brand/manifest.json').toString('utf8'))
  : {};

/** Width, height and colour type from the PNG header (IHDR). */
function pngInfo(p: string): { width: number; height: number; colorType: number } {
  const b = read(p);
  expect(b.subarray(1, 4).toString('ascii'), p).toBe('PNG');
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20), colorType: b[25] };
}

describe('app icon and splash (A50)', () => {
  if (process.env.UPDATE_ICONS) {
    for (const art of BRAND_ARTS) {
      const p = join(ROOT, BRAND_ART[art].svg);
      mkdirSync(dirname(p), { recursive: true });
      writeFileSync(p, brandSvg(art));
    }
  }

  it('the SVG sources are up to date (UPDATE_ICONS=1 to regenerate)', () => {
    for (const art of BRAND_ARTS) expect(read(BRAND_ART[art].svg).toString('utf8'), art).toBe(brandSvg(art));
  });

  it('every PNG was rendered from its current SVG (node scripts/make-icons.mjs)', () => {
    for (const art of BRAND_ARTS) {
      const { png, svg, size } = BRAND_ART[art];
      expect(manifest[png], png).toEqual({ svg, svgSha256: sha(brandSvg(art)), size });
    }
  });

  it('PNG sizes and transparency fit each use', () => {
    for (const art of BRAND_ARTS) {
      const { png, size, opaque } = BRAND_ART[art];
      const info = pngInfo(png);
      expect([info.width, info.height], png).toEqual([size, size]);
      // 2 = RGB (no alpha, required by the iOS icon), 6 = RGBA.
      expect(info.colorType, png).toBe(opaque ? 2 : 6);
    }
  });

  it('app.json uses the generated files and the night splash', () => {
    expect(appJson.icon).toBe(`./${BRAND_ART.icon.png}`);
    expect(appJson.web.favicon).toBe(`./${BRAND_ART.favicon.png}`);
    const a = appJson.android.adaptiveIcon;
    expect(a.foregroundImage).toBe(`./${BRAND_ART.adaptiveForeground.png}`);
    expect(a.backgroundImage).toBe(`./${BRAND_ART.adaptiveBackground.png}`);
    expect(a.monochromeImage).toBe(`./${BRAND_ART.adaptiveMonochrome.png}`);
    expect(a.backgroundColor).toBe(BRAND_COLORS.night);
    const splash = appJson.plugins.find((p: unknown) => Array.isArray(p) && p[0] === 'expo-splash-screen');
    expect(splash, 'expo-splash-screen plugin').toBeTruthy();
    expect(splash[1]).toEqual({ image: `./${BRAND_ART.splash.png}`, ...SPLASH });
    expect(appJson.name).toBe('Alif'); // until Mehdi picks a name (docs/A-VALIDER.md, A50)
  });

  it('colours come from the charter', () => {
    expect(BRAND_COLORS.night).toBe(colors.ink);
    expect(BRAND_COLORS.sky).toBe(colors.primary);
  });

  it('the lantern stays inside the safe zones', () => {
    for (const art of BRAND_ARTS) {
      if (art === 'adaptiveBackground') continue;
      const { size } = BRAND_ART[art];
      const b = lanternBox(art);
      expect(b.x, art).toBeGreaterThanOrEqual(0);
      expect(b.y, art).toBeGreaterThanOrEqual(0);
      expect(b.y + b.height, art).toBeLessThanOrEqual(size);
      expect(b.width / b.height).toBeCloseTo(100 / 140, 5);
    }
    // Android adaptive icons: only the centred circle of 66 % of the side is sure to be shown,
    // the launcher mask may cut the rest. The whole lantern box fits in it.
    for (const art of ['adaptiveForeground', 'adaptiveMonochrome'] as const) {
      const { size } = BRAND_ART[art];
      const b = lanternBox(art);
      const c = size / 2;
      for (const [x, y] of [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]]) {
        expect(Math.hypot(x - c, y - c), art).toBeLessThanOrEqual(size * 0.33);
      }
    }
  });

  it('only geometry and light: no text, no image, nothing fetched', () => {
    for (const art of BRAND_ARTS) {
      const s = brandSvg(art);
      expect(s, art).not.toMatch(/<(text|image|use|foreignObject|script|style)\b/);
      expect(s.replace('xmlns="http://www.w3.org/2000/svg"', ''), art).not.toMatch(/https?:|href/);
      expect(s, art).toMatch(/^<svg [^>]*viewBox="0 0 \d+ \d+">/);
    }
    // Monochrome (themed icon): a single colour.
    const mono = brandSvg('adaptiveMonochrome');
    expect(new Set(mono.match(/#[0-9A-F]{6}/gi))).toEqual(new Set(['#FFFFFF']));
  });

  it('the star lattice tiles the whole square', () => {
    const s = starLattice(600, 100, 0.1);
    expect((s.match(/<g transform/g) ?? []).length).toBe(49);
    expect(s).toContain('opacity="0.1"');
  });

  it('the icon files are credited as the project’s own, with fingerprints', () => {
    const credit = ALL_CREDITS.find((e) => e.id === 'appIcons')!;
    expect(credit.status).toBe('ok');
    for (const art of BRAND_ARTS) {
      const f = credit.files.find((x) => x.path === BRAND_ART[art].png);
      expect(f?.sha256, art).toBe(sha(read(BRAND_ART[art].png)));
    }
    expect(credit.files.map((f) => f.path)).toContain('assets/brand/');
  });
});

describe('launch hand-over (A50)', () => {
  it('A65: shows the name, stays short, and does not move when animations are reduced', async () => {
    const { launchPlan, launchDuration, nameStart, fadeStart } = await import('../src/core/brand');
    const { fr } = await import('../src/i18n/fr');
    const full = launchPlan(false);
    const n = [...fr.app.name].length;
    expect(launchDuration(full, n)).toBeLessThanOrEqual(2600); // short: a child wants to play
    expect(launchDuration(full, n)).toBeGreaterThanOrEqual(1500); // long enough to read the name
    expect(full.scaleTo).toBeGreaterThan(1);
    expect(nameStart(full)).toBeLessThan(fadeStart(full, n));
    const calm = launchPlan(true);
    expect(calm).toMatchObject({ holdMs: 0, growMs: 0, scaleTo: 1, letterMs: 0, nameMs: 0 });
    expect(launchDuration(calm, n)).toBeLessThanOrEqual(1000);
  });
});

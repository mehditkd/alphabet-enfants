// App icon, Android adaptive icon, splash image and favicon (A50), as SVG sources.
//
// Everything is Nour, the lantern (same path data as the animated component, `NOUR_PATHS`),
// glowing on a night-indigo sky with a geometric eight-pointed-star lattice. No living being,
// no face, no text (a 4-year-old recognises the lantern, not a word).
//
// `tests/brand.test.ts` writes these sources to `assets/brand/*.svg` (UPDATE_ICONS=1) and checks
// they are up to date; `node scripts/make-icons.mjs` renders them to the PNG files used by
// `app.json` and records which SVG each PNG was made from in `assets/brand/manifest.json`.

import { LANTERN_PALETTES, NOUR_BOX, NOUR_FLAME, NOUR_LIGHT, NOUR_PATHS } from './nour';

export type BrandArt = 'icon' | 'favicon' | 'adaptiveForeground' | 'adaptiveBackground' | 'adaptiveMonochrome' | 'splash';

export type BrandArtSpec = {
  /** PNG written by `scripts/make-icons.mjs`, from the repository root. */
  png: string;
  /** SVG source, from the repository root. */
  svg: string;
  /** Square size of the PNG, in pixels. */
  size: number;
  /** Opaque (no transparency): required for the iOS icon. */
  opaque: boolean;
};

export const BRAND_ART: Record<BrandArt, BrandArtSpec> = {
  icon: { png: 'assets/icon.png', svg: 'assets/brand/icon.svg', size: 1024, opaque: true },
  favicon: { png: 'assets/favicon.png', svg: 'assets/brand/favicon.svg', size: 48, opaque: false },
  adaptiveForeground: { png: 'assets/android-icon-foreground.png', svg: 'assets/brand/android-foreground.svg', size: 1024, opaque: false },
  adaptiveBackground: { png: 'assets/android-icon-background.png', svg: 'assets/brand/android-background.svg', size: 1024, opaque: true },
  adaptiveMonochrome: { png: 'assets/android-icon-monochrome.png', svg: 'assets/brand/android-monochrome.svg', size: 1024, opaque: false },
  splash: { png: 'assets/splash-icon.png', svg: 'assets/brand/splash.svg', size: 1024, opaque: false },
};

export const BRAND_ARTS = Object.keys(BRAND_ART) as BrandArt[];

/** Colours of the icon and splash: the night sky of the charter, lit by Nour. */
export const BRAND_COLORS = {
  /** Splash background and adaptive icon background colour (= `colors.ink`). */
  night: '#22234F',
  /** Lighter sky behind the lantern (= `colors.primary`). */
  sky: '#3A3EB0',
  /** Star lattice lines. */
  lattice: '#FFFFFF',
} as const;

/** Splash screen settings, copied into `app.json` (checked by the test). */
export const SPLASH = { backgroundColor: BRAND_COLORS.night, imageWidth: 200, resizeMode: 'contain' } as const;

/** Height of the lantern drawing in each art, as a share of the art size. */
export const LANTERN_HEIGHT: Record<BrandArt, number> = {
  icon: 0.64,
  favicon: 0.8,
  adaptiveForeground: 0.52,
  adaptiveBackground: 0,
  adaptiveMonochrome: 0.52,
  splash: 0.74,
};

/** Bounding box of the lantern drawing in an art (pixels). The glass is centred in the art. */
export function lanternBox(art: BrandArt): { x: number; y: number; width: number; height: number; scale: number } {
  const size = BRAND_ART[art].size;
  const height = size * LANTERN_HEIGHT[art];
  const scale = height / NOUR_BOX.height;
  const width = NOUR_BOX.width * scale;
  // Centre the glass (y ≈ 72 of 140) rather than the whole box: the eye reads the light.
  const y = size / 2 - GLASS_CENTER_Y * scale;
  return { x: (size - width) / 2, y, width, height, scale };
}

const GLASS_CENTER_Y = 70;

const r = (n: number) => Math.round(n * 100) / 100;

/** The coloured lantern (gold, radiant: 4 beads lit, gold star), in its 100 × 140 coordinates. */
function lantern(idPrefix: string): string {
  const p = LANTERN_PALETTES.gold;
  const L = NOUR_LIGHT;
  const fx = NOUR_FLAME.cx - NOUR_FLAME.width / 2;
  const fy = NOUR_FLAME.baseY - NOUR_FLAME.height;
  const beads = [0, 1, 2, 3]
    .map((i) => `<circle cx="${38 + i * 8}" cy="108" r="2.3" fill="${L.flameInner}" stroke="${L.flameOuter}" stroke-width="0.8"/>`)
    .join('');
  return [
    `<defs><radialGradient id="${idPrefix}inside" cx="50" cy="80" r="46" gradientUnits="userSpaceOnUse">`,
    `<stop offset="0" stop-color="${L.flameCore}"/><stop offset="0.45" stop-color="${L.flameInner}"/><stop offset="1" stop-color="${p.glass}"/>`,
    `</radialGradient></defs>`,
    `<path d="${NOUR_PATHS.body}" fill="url(#${idPrefix}inside)"/>`,
    `<g transform="translate(${fx} ${fy})"><path d="${NOUR_PATHS.flameOuter}" fill="${L.flameOuter}"/><path d="${NOUR_PATHS.flameInner}" fill="${L.flameInner}"/><ellipse cx="9" cy="24" rx="3" ry="4" fill="${L.flameCore}"/></g>`,
    `<circle cx="50" cy="8" r="5" fill="none" stroke="${p.metalDark}" stroke-width="3"/>`,
    `<path d="${NOUR_PATHS.dome}" fill="${p.metal}"/>`,
    `<path d="${NOUR_PATHS.domeShine}" fill="none" stroke="${p.metalLight}" stroke-width="2" stroke-linecap="round" opacity="0.8"/>`,
    `<rect x="29" y="29" width="42" height="7" rx="2.5" fill="${p.metalDark}"/>`,
    `<path d="${NOUR_PATHS.body}" fill="${p.glass}" opacity="0.22"/>`,
    `<path d="${NOUR_PATHS.body}" fill="none" stroke="${p.metal}" stroke-width="3.2" stroke-linejoin="round"/>`,
    `<path d="${NOUR_PATHS.mullionLeft}" fill="none" stroke="${p.metal}" stroke-width="2.6" stroke-linecap="round"/>`,
    `<path d="${NOUR_PATHS.mullionRight}" fill="none" stroke="${p.metal}" stroke-width="2.6" stroke-linecap="round"/>`,
    `<path d="${NOUR_PATHS.archMiddle}" fill="none" stroke="${p.metal}" stroke-width="2" stroke-linecap="round"/>`,
    `<path d="${NOUR_PATHS.archLeft}" fill="none" stroke="${p.metal}" stroke-width="1.8" stroke-linecap="round"/>`,
    `<path d="${NOUR_PATHS.archRight}" fill="none" stroke="${p.metal}" stroke-width="1.8" stroke-linecap="round"/>`,
    `<g transform="translate(50 44)">`,
    `<rect x="-5" y="-5" width="10" height="10" rx="0.8" fill="${L.flameOuter}" stroke="${p.metal}" stroke-width="1.4"/>`,
    `<rect x="-5" y="-5" width="10" height="10" rx="0.8" fill="${L.flameOuter}" stroke="${p.metal}" stroke-width="1.4" transform="rotate(45)"/>`,
    `<circle r="2.2" fill="${L.flameCore}"/></g>`,
    `<path d="${NOUR_PATHS.reflection}" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" opacity="0.55"/>`,
    `<rect x="27" y="104" width="46" height="8" rx="2.5" fill="${p.metalDark}"/>`,
    beads,
    `<path d="${NOUR_PATHS.foot}" fill="${p.metal}"/>`,
    `<rect x="36" y="121" width="28" height="4.5" rx="2" fill="${p.metalDark}"/>`,
  ].join('');
}

/**
 * One-colour lantern for Android 13+ themed icons: white shapes on transparent, the glass left
 * empty so the flame and the star window read as light.
 */
function lanternMono(): string {
  const W = '#FFFFFF';
  const fx = NOUR_FLAME.cx - NOUR_FLAME.width / 2;
  const fy = NOUR_FLAME.baseY - NOUR_FLAME.height;
  return [
    `<circle cx="50" cy="8" r="5" fill="none" stroke="${W}" stroke-width="3"/>`,
    `<path d="${NOUR_PATHS.dome}" fill="${W}"/>`,
    `<rect x="29" y="29" width="42" height="7" rx="2.5" fill="${W}"/>`,
    `<path d="${NOUR_PATHS.body}" fill="none" stroke="${W}" stroke-width="4" stroke-linejoin="round"/>`,
    `<path d="${NOUR_PATHS.mullionLeft}" fill="none" stroke="${W}" stroke-width="3" stroke-linecap="round"/>`,
    `<path d="${NOUR_PATHS.mullionRight}" fill="none" stroke="${W}" stroke-width="3" stroke-linecap="round"/>`,
    `<g transform="translate(50 44)"><rect x="-5" y="-5" width="10" height="10" fill="${W}"/><rect x="-5" y="-5" width="10" height="10" fill="${W}" transform="rotate(45)"/></g>`,
    `<g transform="translate(${fx} ${fy})"><path d="${NOUR_PATHS.flameOuter}" fill="${W}"/></g>`,
    `<rect x="27" y="104" width="46" height="8" rx="2.5" fill="${W}"/>`,
    `<path d="${NOUR_PATHS.foot}" fill="${W}"/>`,
    `<rect x="36" y="121" width="28" height="4.5" rx="2" fill="${W}"/>`,
  ].join('');
}

/** Night sky: radial gradient from the lighter indigo behind the lantern to the night edge. */
function sky(size: number, id: string): string {
  const c = size / 2;
  return (
    `<defs><radialGradient id="${id}" cx="${c}" cy="${c}" r="${r(size * 0.72)}" gradientUnits="userSpaceOnUse">` +
    `<stop offset="0" stop-color="${BRAND_COLORS.sky}"/><stop offset="1" stop-color="${BRAND_COLORS.night}"/>` +
    `</radialGradient></defs><rect width="${size}" height="${size}" fill="url(#${id})"/>`
  );
}

/** Eight-pointed stars (two overlapping squares) on a grid, thin and faint: a tiled geometric sky. */
export function starLattice(size: number, cell: number, opacity: number): string {
  const n = Math.ceil(size / cell) + 1;
  const half = cell * 0.3;
  const stars: string[] = [];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const x = r(i * cell + ((j % 2) * cell) / 2);
      const y = r(j * cell * 0.5);
      stars.push(
        `<g transform="translate(${x} ${y})"><rect x="${-half}" y="${-half}" width="${2 * half}" height="${2 * half}"/>` +
          `<rect x="${-half}" y="${-half}" width="${2 * half}" height="${2 * half}" transform="rotate(45)"/></g>`,
      );
    }
  }
  return `<g fill="none" stroke="${BRAND_COLORS.lattice}" stroke-width="${r(cell * 0.025)}" opacity="${opacity}">${stars.join('')}</g>`;
}

/**
 * Warm halo of Nour's light, centred on the glass. It falls off quickly so that, over the
 * night sky, it stays golden and never turns muddy.
 */
function halo(cx: number, cy: number, radius: number, id: string, strength: number): string {
  const stops = [[0, 1], [0.3, 0.5], [0.65, 0.12], [1, 0]];
  return (
    `<defs><radialGradient id="${id}" cx="${r(cx)}" cy="${r(cy)}" r="${r(radius)}" gradientUnits="userSpaceOnUse">` +
    stops.map(([o, a]) => `<stop offset="${o}" stop-color="${NOUR_LIGHT.halo}" stop-opacity="${r(a * strength)}"/>`).join('') +
    `</radialGradient></defs><circle cx="${r(cx)}" cy="${r(cy)}" r="${r(radius)}" fill="url(#${id})"/>`
  );
}

/** Twelve soft rays around the lantern, like Nour's radiant streak. */
function rays(cx: number, cy: number, inner: number, outer: number, opacity: number): string {
  const parts: string[] = [];
  for (let i = 0; i < 12; i++) {
    const a = (i * 30 * Math.PI) / 180;
    const sin = Math.sin(a);
    const cos = -Math.cos(a);
    if (i % 2 === 0) {
      const w = (outer - inner) * 0.16;
      const tip = [cx + sin * outer, cy + cos * outer];
      const b1 = [cx + sin * inner + cos * w, cy + cos * inner - sin * w];
      const b2 = [cx + sin * inner - cos * w, cy + cos * inner + sin * w];
      parts.push(`<path d="M${r(b1[0])} ${r(b1[1])} L${r(b2[0])} ${r(b2[1])} L${r(tip[0])} ${r(tip[1])} Z"/>`);
    } else {
      const d = (inner + outer) / 2;
      parts.push(`<circle cx="${r(cx + sin * d)}" cy="${r(cy + cos * d)}" r="${r((outer - inner) * 0.12)}"/>`);
    }
  }
  return `<g fill="${NOUR_LIGHT.sparkle}" opacity="${opacity}" stroke-linejoin="round">${parts.join('')}</g>`;
}

function placed(art: BrandArt, body: string): string {
  const b = lanternBox(art);
  return `<g transform="translate(${r(b.x)} ${r(b.y)}) scale(${r(b.scale * 1000) / 1000})">${body}</g>`;
}

/** The SVG source of one art. Deterministic: same input, same text. */
export function brandSvg(art: BrandArt): string {
  const { size } = BRAND_ART[art];
  const c = size / 2;
  let inner = '';
  switch (art) {
    case 'icon':
      inner =
        sky(size, 'sky') +
        starLattice(size, size / 6, 0.07) +
        halo(c, c, size * 0.5, 'halo', 0.85) +
        rays(c, c, size * 0.37, size * 0.455, 0.9) +
        placed(art, lantern('i'));
      break;
    case 'favicon':
      // Tiny: no lattice nor rays, a bigger lantern on a rounded night square.
      inner =
        `<defs><clipPath id="round"><rect width="${size}" height="${size}" rx="${size * 0.22}"/></clipPath></defs>` +
        `<g clip-path="url(#round)">${sky(size, 'sky')}${halo(c, c, size * 0.5, 'halo', 0.8)}</g>` +
        placed(art, lantern('f'));
      break;
    case 'adaptiveForeground':
      // Only the inner circle of 66 % is sure to be shown: the lantern stays inside it.
      inner = halo(c, c, size * 0.36, 'halo', 0.75) + placed(art, lantern('a'));
      break;
    case 'adaptiveBackground':
      inner = sky(size, 'sky') + starLattice(size, size / 6, 0.07);
      break;
    case 'adaptiveMonochrome':
      inner = placed(art, lanternMono());
      break;
    case 'splash':
      inner = halo(c, c, size * 0.44, 'halo', 0.75) + placed(art, lantern('s'));
      break;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${inner}</svg>\n`;
}

/**
 * Hand-over from the native splash to the app (`LaunchLight`): the same lantern, drawn at the
 * same place, grows a little as if it lit up, then the night fades away to the path. Short:
 * a child should never wait for an animation.
 */
/**
 * A65 (Mehdi, 22/12: « une animation au démarrage avec le nom de l'app »): the lantern lights up
 * and rises, the name appears letter by letter in gold, little lights spark, then the night fades
 * to reveal the app. A touch skips it. With « Réduire les animations »: the name is simply shown.
 */
export type LaunchPlan = {
  holdMs: number; // the native splash picture, still
  growMs: number; // the lantern lights up and rises
  scaleTo: number;
  liftPx: number; // how far the lantern rises to make room for the name
  letterMs: number; // delay between two letters of the name
  nameMs: number; // each letter rises in
  readMs: number; // the whole name stays, to be read
  fadeMs: number; // the night fades away
};

export function launchPlan(reduceMotion: boolean): LaunchPlan {
  return reduceMotion
    ? { holdMs: 0, growMs: 0, scaleTo: 1, liftPx: 40, letterMs: 0, nameMs: 0, readMs: 700, fadeMs: 200 }
    : { holdMs: 150, growMs: 450, scaleTo: 1.12, liftPx: 40, letterMs: 110, nameMs: 320, readMs: 750, fadeMs: 350 };
}

/** When the name starts to appear (ms). */
export function nameStart(plan: LaunchPlan): number {
  return plan.holdMs + plan.growMs * 0.6;
}

/** When the night starts fading (ms), for a name of `letters` letters. */
export function fadeStart(plan: LaunchPlan, letters: number): number {
  return nameStart(plan) + plan.letterMs * Math.max(0, letters - 1) + plan.nameMs + plan.readMs;
}

/** Total time the animation covers the app (ms). */
export function launchDuration(plan: LaunchPlan, letters = 4): number {
  return fadeStart(plan, letters) + plan.fadeMs;
}

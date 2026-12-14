// Renders the app icon, Android adaptive icon, splash image and favicon (A50) from their SVG
// sources in assets/brand/ (written by `UPDATE_ICONS=1 npx vitest run tests/brand.test.ts`).
//   node scripts/make-icons.mjs
// Development tool only: needs Playwright's Chromium (preinstalled in the agents' cloud
// sessions, `npx playwright install chromium` elsewhere) and Python 3 with Pillow to drop the
// alpha channel of opaque images (the iOS icon must not be transparent). Writes the PNG files
// and assets/brand/manifest.json (which SVG each PNG comes from, checked by the test).

import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

// Same table as BRAND_ART in src/core/brand.ts (the test checks the manifest against it).
const ARTS = [
  { png: 'assets/icon.png', svg: 'assets/brand/icon.svg', size: 1024, opaque: true },
  { png: 'assets/favicon.png', svg: 'assets/brand/favicon.svg', size: 48, opaque: false },
  { png: 'assets/android-icon-foreground.png', svg: 'assets/brand/android-foreground.svg', size: 1024, opaque: false },
  { png: 'assets/android-icon-background.png', svg: 'assets/brand/android-background.svg', size: 1024, opaque: true },
  { png: 'assets/android-icon-monochrome.png', svg: 'assets/brand/android-monochrome.svg', size: 1024, opaque: false },
  { png: 'assets/splash-icon.png', svg: 'assets/brand/splash.svg', size: 1024, opaque: false },
];

const sha = (b) => createHash('sha256').update(b).digest('hex');

const browser = await chromium.launch();
const manifest = {};
try {
  for (const a of ARTS) {
    const svg = readFileSync(join(ROOT, a.svg), 'utf8');
    const page = await browser.newPage({ viewport: { width: a.size, height: a.size }, deviceScaleFactor: 1 });
    await page.setContent(
      `<!doctype html><html><body style="margin:0;background:transparent">${svg.replace(/^<svg /, '<svg style="display:block" ')}</body></html>`,
    );
    const out = join(ROOT, a.png);
    await page.screenshot({ path: out, omitBackground: true, clip: { x: 0, y: 0, width: a.size, height: a.size } });
    await page.close();
    // Normalise the PNG: RGB for opaque images, RGBA otherwise; no metadata, so the bytes are stable.
    execFileSync('python3', [
      '-I',
      '-c',
      'import sys\nfrom PIL import Image\nim=Image.open(sys.argv[1]).convert(sys.argv[2])\nim.save(sys.argv[1],optimize=True)',
      out,
      a.opaque ? 'RGB' : 'RGBA',
    ]);
    manifest[a.png] = { svg: a.svg, svgSha256: sha(svg), size: a.size };
    console.log(`${a.png}  ${a.size}px  ${sha(readFileSync(out))}`);
  }
} finally {
  await browser.close();
}
writeFileSync(join(ROOT, 'assets/brand/manifest.json'), JSON.stringify(manifest, null, 2) + '\n');

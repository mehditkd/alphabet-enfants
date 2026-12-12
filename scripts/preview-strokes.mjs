// Visual check of the tracing templates (assets/strokes/*.json).
// Usage: node scripts/preview-strokes.mjs [isolated|initial|medial|final] > /tmp/strokes.html,
// then open the file.
// Each letter shows the reference glyph (Noto Naskh Arabic, faint, when assets/fonts is
// present), every stroke in order with its number at the start and an arrow at the end,
// and the dots last. A teacher can check shape, order and direction at a glance.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const form = process.argv[2] ?? 'isolated';
const data = JSON.parse(readFileSync(join(root, 'assets', 'strokes', `${form}.json`), 'utf8'));
const lettersSrc = readFileSync(join(root, 'src', 'core', 'letters.ts'), 'utf8');
const chars = Object.fromEntries([...lettersSrc.matchAll(/L\('(\w+)', '(.)', '[^']*', '([^']*)'/g)].map((m) => [m[1], { char: m[2], name: m[3] }]));
const fontUrl = join(root, 'assets', 'fonts', 'NotoNaskhArabic_400Regular.ttf');
// Joined forms are shown with the zero-width joiner, so the font picks the right glyph.
const ZWJ = '\u200d';
const shaped = (c) => ({ initial: c + ZWJ, medial: ZWJ + c + ZWJ, final: ZWJ + c })[form] ?? c;
const COLORS = ['#2f3290', '#d9480f', '#0b7285', '#862e9c', '#2b8a3e'];

const fmt = (n) => +n.toFixed(4);
function arrow([x1, y1], [x2, y2], color) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const l = 0.035;
  const p = (da) => `${fmt(x2 - l * Math.cos(a + da))},${fmt(y2 - l * Math.sin(a + da))}`;
  return `<polygon points="${fmt(x2)},${fmt(y2)} ${p(0.45)} ${p(-0.45)}" fill="${color}"/>`;
}

function card(id, strokes) {
  const { char = '?', name = id } = chars[id] ?? {};
    // the glyph is drawn in a 1000-unit frame: browsers misplace text with tiny font sizes
  let svg = `<g transform="scale(0.001)"><text x="500" y="580" font-size="800" text-anchor="middle" class="ref">${shaped(char)}</text></g>`;
  strokes.forEach((s, i) => {
    const c = COLORS[i % COLORS.length];
    const [sx, sy] = s[0];
    if (s.length === 1) {
      svg += `<circle cx="${sx}" cy="${sy}" r="0.025" fill="${c}"/>`;
    } else {
      svg += `<polyline points="${s.map((p) => p.join(',')).join(' ')}" fill="none" stroke="${c}" stroke-width="0.018" stroke-linecap="round" stroke-linejoin="round" opacity="0.85"/>`;
      // arrow from a point a little before the end, so it follows the stroke direction
      let k = s.length - 2;
      while (k > 0 && Math.hypot(s[k][0] - s.at(-1)[0], s[k][1] - s.at(-1)[1]) < 0.03) k--;
      svg += arrow(s[k], s.at(-1), c);
      svg += `<circle cx="${sx}" cy="${sy}" r="0.022" fill="#fff" stroke="${c}" stroke-width="0.008"/>`;
    }
    svg += `<text x="${fmt(sx + 0.035)}" y="${fmt(sy - 0.03)}" font-size="0.05" fill="${c}" font-family="sans-serif" font-weight="700">${i + 1}</text>`;
  });
  return `<figure><svg viewBox="0 0 1 1">${svg}</svg><figcaption>${name} · ${strokes.length} trait(s)</figcaption></figure>`;
}

const html = `<!doctype html><meta charset="utf-8"><title>Modèles de tracé — ${form}</title>
<style>
@font-face { font-family: Naskh; src: url("file://${fontUrl}"); }
body { font-family: sans-serif; background: #fbf3e2; margin: 16px; }
h1 { color: #2f3290; font-size: 20px; }
main { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 12px; }
figure { margin: 0; background: #fffaf0; border: 2px solid #eadfc6; border-radius: 12px; padding: 6px; }
svg { width: 100%; display: block; background-image: linear-gradient(#eee 1px, transparent 1px), linear-gradient(90deg, #eee 1px, transparent 1px); background-size: 10% 10%; }
.ref { font-family: Naskh, serif; fill: #22234f; opacity: 0.12; }
figcaption { text-align: center; color: #6b6a8c; font-size: 13px; }
</style>
<h1>Modèles de tracé (${form}) — ordre : numéro au départ, flèche à l'arrivée. À valider par l'enseignant.</h1>
<main>${Object.entries(data.letters).map(([id, t]) => card(id, t.strokes)).join('')}</main>`;
process.stdout.write(html);

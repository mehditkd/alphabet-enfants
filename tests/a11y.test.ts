// A51 — accessibility guards. The screens are checked by hand (docs/SANS-ADULTE.md); these
// tests keep the rules that can be read in the source from coming back.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { touch } from '../src/components/theme';
import { REVIEW_SHEET_KIND, reviewSheetSpeech } from '../src/core/dailyReview';
import { SPOKEN_INSTRUCTION_TIMES } from '../src/core/lesson';
import { fr } from '../src/i18n/fr';

function tsxFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? tsxFiles(join(dir, e.name)) : e.name.endsWith('.tsx') ? [join(dir, e.name)] : [],
  );
}

type Tag = { file: string; line: number; props: string };

/** Opening tags `<Name …>` of a component, props included (braces are balanced). */
function openingTags(src: string, name: string, file = ''): Tag[] {
  const out: Tag[] = [];
  const re = new RegExp(`<${name}(?=[\\s>/])`, 'g');
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    let j = m.index + name.length + 1;
    let depth = 0;
    for (; j < src.length; j++) {
      const c = src[j];
      if (c === '{') depth++;
      else if (c === '}') depth--;
      else if (c === '>' && depth === 0) break;
    }
    out.push({ file, line: src.slice(0, m.index).split('\n').length, props: src.slice(m.index, j) });
  }
  return out;
}

const FILES = tsxFiles('src');
const tags = (name: string) => FILES.flatMap((f) => openingTags(readFileSync(f, 'utf8'), name, f));
const where = (t: Tag) => `${t.file}:${t.line}`;

describe('A51 — every touch target speaks to screen readers', () => {
  it('finds the tags it checks (the scanner works)', () => {
    expect(openingTags('<Pressable onPress={() => a > b} accessibilityRole="button">x</Pressable>', 'Pressable')[0].props).toContain('accessibilityRole');
    expect(tags('Pressable').length).toBeGreaterThan(20);
    expect(tags('Sink').length).toBeGreaterThan(5);
  });

  it('every Pressable says it is a button (or a link)', () => {
    const missing = tags('Pressable').filter((t) => !/accessibilityRole=/.test(t.props) && !/accessible=\{false\}/.test(t.props));
    expect(missing.map(where)).toEqual([]);
  });

  it('every 3D button (Sink) has a label: its face is often only an icon or a letter', () => {
    const missing = tags('Sink').filter((t) => !/accessibilityLabel=/.test(t.props));
    expect(missing.map(where)).toEqual([]);
  });

  it('a closed lesson or unit is not announced « disabled »: touching it still answers (A19)', () => {
    for (const f of ['src/components/PathNode.tsx', 'src/components/UnitBanner.tsx']) {
      const src = readFileSync(f, 'utf8');
      expect(src, f).not.toMatch(/disabled:\s*(status === 'locked'|locked)/);
    }
  });

  it('speaker buttons are never smaller than a child target', () => {
    const small = tags('SpeakerButton').filter((t) => {
      const m = /\bsize=\{(\d+)\}/.exec(t.props);
      return m !== null && Number(m[1]) < touch.min;
    });
    expect(small.map(where)).toEqual([]);
  });

  it('the web page says it is in French (screen readers pick the right voice)', () => {
    const app = JSON.parse(readFileSync('app.json', 'utf8'));
    expect(app.expo.web.lang).toBe('fr');
  });
});

describe('A51 — the daily review sheet without an adult', () => {
  it('Petits hear what to do the first times, then the sheet is quiet', () => {
    expect(reviewSheetSpeech('ready', 'petits', 0)).toBe('path.review');
    expect(reviewSheetSpeech('ready', 'petits', SPOKEN_INSTRUCTION_TIMES - 1)).toBe('path.review');
    expect(reviewSheetSpeech('ready', 'petits', SPOKEN_INSTRUCTION_TIMES)).toBeUndefined();
  });

  it('Grands read; a finished review says nothing (no spoken praise, A08)', () => {
    expect(reviewSheetSpeech('ready', 'grands', 0)).toBeUndefined();
    expect(reviewSheetSpeech('done', 'petits', 0)).toBeUndefined();
    expect(reviewSheetSpeech('none', 'petits', 0)).toBeUndefined();
  });

  it('says an existing, recorded-list phrase, counted apart from the exercise kinds', () => {
    expect(fr.voice['path.review']).toBeTruthy();
    expect(REVIEW_SHEET_KIND).not.toMatch(/^(discover|listen|trace|find|match)/);
  });
});

describe('A53 — verse words are full-size targets', () => {
  it('a short verse word (or order card) is never narrower than touch.min', () => {
    const src = readFileSync('src/components/lesson/VerseBoard.tsx', 'utf8');
    expect(src).toMatch(/face: \{ minWidth: touch\.min,/);
    expect(src).toMatch(/slot: \{ minWidth: touch\.min,/);
  });
});

// Guard rail: the text shown in the app must be exactly the official KFGQPC text.
// If this test fails, NEVER update the expected hashes to make it pass: find what changed the text.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  getVerse, surahs, verses, versesOfPage, versesOfSurah, searchArabic,
  TOTAL_PAGES, TOTAL_VERSES, SOURCE_TEXT_SHA256,
} from '../src/core/quran';

const sha = (s: string | Buffer) => createHash('sha256').update(s).digest('hex');

// Pinned when the data was imported (scripts/import-quran.mjs, 2026-12-12).
const EXPECTED_SOURCE_SHA256 = '5d8bb91726e482839d0057633cb1973031e4d706fa9604eea5e08892f20ba140';
const EXPECTED_TEXT_SHA256 = '516cd0a7753c2e2959fc45d5af3012f9c94b18dd1fbf43f1a80b5b3bab907c12';

describe('Quran text integrity', () => {
  it('the source file is the pinned official file', () => {
    expect(sha(readFileSync('data/source/kfgqpc-hafs-v18/hafsData_v18.json'))).toBe(EXPECTED_SOURCE_SHA256);
  });

  it('the app text matches the source byte for byte', () => {
    const src = JSON.parse(readFileSync('data/source/kfgqpc-hafs-v18/hafsData_v18.json', 'utf8'));
    expect(verses.length).toBe(TOTAL_VERSES);
    for (let i = 0; i < src.length; i++) {
      expect(verses[i].text).toBe(src[i].aya_text);
      expect([verses[i].surah, verses[i].ayah, verses[i].page]).toEqual([src[i].sora, src[i].aya_no, src[i].page]);
    }
    expect(sha(verses.map((v) => v.text).join('\n'))).toBe(EXPECTED_TEXT_SHA256);
    expect(SOURCE_TEXT_SHA256).toBe(EXPECTED_TEXT_SHA256);
  });

  it('has the right structure', () => {
    expect(surahs.length).toBe(114);
    expect(surahs.reduce((n, s) => n + s.ayahCount, 0)).toBe(6236);
    expect(getVerse(2, 1).ayah).toBe(1);
    expect(versesOfSurah(2).length).toBe(286);
    expect(versesOfSurah(114).length).toBe(6);
    expect(versesOfPage(1).length).toBe(7);
    expect(new Set(verses.map((v) => v.page)).size).toBe(TOTAL_PAGES);
    let total = 0;
    for (let p = 1; p <= TOTAL_PAGES; p++) total += versesOfPage(p).length;
    expect(total).toBe(TOTAL_VERSES);
  });

  it('search ignores diacritics', () => {
    const r = searchArabic('الرحمن الرحيم');
    expect(r.some((v) => v.surah === 1 && v.ayah === 1)).toBe(true);
  });
});

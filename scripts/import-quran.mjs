#!/usr/bin/env node
// Converts the official KFGQPC Hafs v18 data into the compact files the app ships.
// The verse text is copied byte for byte: this script must NEVER alter aya_text.
// Usage: node scripts/import-quran.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';

const SRC = 'data/source/kfgqpc-hafs-v18/hafsData_v18.json';
const OUT = 'assets/quran';

const raw = readFileSync(SRC);
const sourceSha256 = createHash('sha256').update(raw).digest('hex');
const rows = JSON.parse(raw.toString('utf8'));

if (rows.length !== 6236) throw new Error(`Expected 6236 verses, got ${rows.length}`);

// verses: [surah, ayah, page, juz, lineStart, lineEnd, text, plainText]
const verses = rows.map((r) => [
  r.sora, r.aya_no, r.page, r.jozz, r.line_start, r.line_end, r.aya_text, r.aya_text_emlaey,
]);

const surahs = [];
for (const r of rows) {
  let s = surahs[r.sora - 1];
  if (!s) {
    s = surahs[r.sora - 1] = {
      number: r.sora, nameAr: r.sora_name_ar, nameEn: r.sora_name_en,
      ayahCount: 0, startPage: r.page, firstVerseId: r.id,
    };
  }
  s.ayahCount += 1;
}

const textSha256 = createHash('sha256')
  .update(verses.map((v) => v[6]).join('\n'))
  .digest('hex');

mkdirSync(OUT, { recursive: true });
writeFileSync(`${OUT}/hafs.json`, JSON.stringify({
  source: 'KFGQPC Uthmanic Hafs v18 (qurancomplex.gov.sa)',
  sourceSha256, textSha256,
  fields: ['surah', 'ayah', 'page', 'juz', 'lineStart', 'lineEnd', 'text', 'plain'],
  verses,
}));
writeFileSync(`${OUT}/surahs.json`, JSON.stringify(surahs, null, 1));
console.log(`OK: ${verses.length} verses, ${surahs.length} surahs`);
console.log(`source sha256 ${sourceSha256}`);
console.log(`text   sha256 ${textSha256}`);

// Read-only access to the bundled Quran text (KFGQPC Hafs v18).
// Never build, edit or "fix" verse text in code: it only comes from assets/quran/hafs.json.
import hafs from '../../assets/quran/hafs.json';
import surahList from '../../assets/quran/surahs.json';

export type Verse = {
  id: number; // 1..6236
  surah: number;
  ayah: number;
  page: number; // 1..604, Madani mushaf
  juz: number;
  lineStart: number;
  lineEnd: number;
  text: string; // Uthmani text, ends with the ayah number mark
  plain: string; // text without diacritics, for search
};

export type Surah = {
  number: number;
  nameAr: string;
  nameEn: string;
  ayahCount: number;
  startPage: number;
  firstVerseId: number;
};

type Row = [number, number, number, number, number, number, string, string];

export const TOTAL_VERSES = 6236;
export const TOTAL_PAGES = 604;
export const TOTAL_SURAHS = 114;

export const verses: readonly Verse[] = (hafs.verses as Row[]).map((r, i) => ({
  id: i + 1,
  surah: r[0],
  ayah: r[1],
  page: r[2],
  juz: r[3],
  lineStart: r[4],
  lineEnd: r[5],
  text: r[6],
  plain: r[7],
}));

export const surahs: readonly Surah[] = surahList as Surah[];

export const SOURCE_TEXT_SHA256: string = hafs.textSha256;

export function getSurah(n: number): Surah {
  const s = surahs[n - 1];
  if (!s) throw new RangeError(`Unknown surah ${n}`);
  return s;
}

export function getVerse(surah: number, ayah: number): Verse {
  const s = getSurah(surah);
  if (ayah < 1 || ayah > s.ayahCount) throw new RangeError(`Unknown verse ${surah}:${ayah}`);
  return verses[s.firstVerseId - 1 + ayah - 1];
}

export function getVerseById(id: number): Verse {
  const v = verses[id - 1];
  if (!v) throw new RangeError(`Unknown verse id ${id}`);
  return v;
}

export function versesOfSurah(n: number): readonly Verse[] {
  const s = getSurah(n);
  return verses.slice(s.firstVerseId - 1, s.firstVerseId - 1 + s.ayahCount);
}

const pageIndex: number[] = []; // pageIndex[page] = id of first verse on that page
for (const v of verses) if (pageIndex[v.page] === undefined) pageIndex[v.page] = v.id;

export function versesOfPage(page: number): readonly Verse[] {
  if (page < 1 || page > TOTAL_PAGES) throw new RangeError(`Unknown page ${page}`);
  const start = pageIndex[page];
  const end = page === TOTAL_PAGES ? TOTAL_VERSES + 1 : pageIndex[page + 1];
  return verses.slice(start - 1, end - 1);
}

/** Inclusive range of verses between two references (may span surahs). */
export function versesBetween(from: Verse, to: Verse): readonly Verse[] {
  const [a, b] = from.id <= to.id ? [from.id, to.id] : [to.id, from.id];
  return verses.slice(a - 1, b);
}

// Search on the undiacritized text; Arabic letter variants are normalized.
export function normalizeArabic(s: string): string {
  return s
    .replace(/[ً-ٰٟۖ-ۭـ]/g, '') // harakat, Quranic marks, tatweel
    .replace(/[آأإٱ]/g, 'ا') // alif variants -> ا
    .replace(/ى/g, 'ي') // ى -> ي
    .replace(/ة/g, 'ه') // ة -> ه
    .replace(/\s+/g, ' ')
    .trim();
}

const normalizedPlain = verses.map((v) => normalizeArabic(v.plain));

export function searchArabic(query: string, limit = 50): Verse[] {
  const q = normalizeArabic(query);
  if (q.length < 2) return [];
  const out: Verse[] = [];
  for (let i = 0; i < normalizedPlain.length && out.length < limit; i++) {
    if (normalizedPlain[i].includes(q)) out.push(verses[i]);
  }
  return out;
}

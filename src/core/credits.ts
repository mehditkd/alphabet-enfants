// Credits and data sources (A32): what the app is made of, who made it, under which licence,
// and the fingerprint of each data file. The texts live in `fr.parents.credits`; this module only
// holds the structure, so tests can check it against the real files and `docs/DATA-SOURCES.md`.

import { FONT_LICENCES, LICENCE_TEXTS, PACKAGES, type LicensedPackage } from './licenses.generated';

/**
 * ok: licence checked, nothing to do.
 * confirm: conditions of use to have confirmed by Mehdi before publishing.
 * validate: content « à valider » (teacher or Mehdi).
 * temporary: placeholder, to replace before publishing.
 */
export type CreditStatus = 'ok' | 'confirm' | 'validate' | 'temporary';

export type CreditFile = {
  /** Path from the repository root. A folder ends with `/`. */
  path: string;
  /** SHA-256 as listed in docs/DATA-SOURCES.md (checked by tests). */
  sha256?: string;
  /** For a folder: how many files it holds. */
  count?: number;
};

export type CreditId =
  | 'quranText'
  | 'quranFont'
  | 'voiceRecorded'
  | 'voiceSynth'
  | 'andika'
  | 'notoNaskh'
  | 'strokes'
  | 'sounds'
  | 'drawings'
  | 'appIcons'
  | 'curriculum';

export type CreditEntry = {
  id: CreditId;
  status: CreditStatus;
  files: readonly CreditFile[];
  /** Licence text shown in full in the app (a file of FONT_LICENCES). */
  licenceFile?: string;
};

export type CreditSectionId = 'quran' | 'voice' | 'fonts' | 'content' | 'software';

export type CreditSection = { id: CreditSectionId; entries: readonly CreditEntry[] };

export const CREDIT_SECTIONS: readonly CreditSection[] = [
  {
    id: 'quran',
    entries: [
      {
        id: 'quranText',
        status: 'confirm',
        files: [
          { path: 'data/source/kfgqpc-hafs-v18/hafsData_v18.json', sha256: '5d8bb91726e482839d0057633cb1973031e4d706fa9604eea5e08892f20ba140' },
          { path: 'assets/quran/hafs.json' },
          { path: 'assets/quran/surahs.json' },
        ],
      },
      { id: 'quranFont', status: 'confirm', files: [{ path: 'assets/fonts/UthmanicHafs18.ttf' }] },
    ],
  },
  {
    id: 'voice',
    entries: [
      { id: 'voiceRecorded', status: 'validate', files: [{ path: 'assets/voice/ar/name/', count: 28 }, { path: 'assets/voice/ar/sound/', count: 28 }] },
      { id: 'voiceSynth', status: 'ok', files: [] },
    ],
  },
  {
    id: 'fonts',
    entries: [
      {
        id: 'andika',
        status: 'ok',
        licenceFile: 'assets/fonts/OFL-Andika.txt',
        files: [
          { path: 'assets/fonts/Andika_400Regular.ttf', sha256: '0d9b1673be9264d5605b65c05aeef25b69934dbcf7f60141e5d67a35f10a9f5a' },
          { path: 'assets/fonts/Andika_700Bold.ttf', sha256: 'a861f699d41da5b304141f53ad145cc4a108be1a27a59faeab1b656551dc2d59' },
          { path: 'assets/fonts/OFL-Andika.txt' },
        ],
      },
      {
        id: 'notoNaskh',
        status: 'ok',
        licenceFile: 'assets/fonts/OFL-NotoNaskhArabic.txt',
        files: [
          { path: 'assets/fonts/NotoNaskhArabic_400Regular.ttf', sha256: '706b4580c025f6c75ec1c06013e17f00a23ec1780091b77a5a5b339469bda94d' },
          { path: 'assets/fonts/NotoNaskhArabic_700Bold.ttf', sha256: '35418f91100645a36e4d72d75866b61c5da14dc5ebbade64db434d2c9e76234c' },
          { path: 'assets/fonts/OFL-NotoNaskhArabic.txt' },
        ],
      },
    ],
  },
  {
    id: 'content',
    entries: [
      {
        id: 'strokes',
        status: 'validate',
        files: [
          { path: 'assets/strokes/isolated.json', sha256: '9d8371e2350679777c22ca07ecc84a7325835a9c70b1f886ffa8ff0b30f0067e' },
          { path: 'assets/strokes/initial.json', sha256: '23d70a1048b7dd99995797d304c0167e2cf134bdd3ba35b3a10bf5254a3541ea' },
          { path: 'assets/strokes/medial.json', sha256: 'cd71dc8c9d031b7301fdccc7ab5d333856fa134c1fdf2ea383f3ae86cf702921' },
          { path: 'assets/strokes/final.json', sha256: '4d57180753f7ee66649b254430bb9aab25eb7f4ba78b07a4b587ac3a4a81aa4a' },
        ],
      },
      {
        id: 'sounds',
        status: 'ok',
        files: [
          { path: 'assets/sounds/correct.wav', sha256: '8e89e7bfb4f746afe4f8c2aa0eb2da2c8811e7625afcdb3befee6f2ec7435946' },
          { path: 'assets/sounds/wrong.wav', sha256: '3d44b69b15126932eb3b75ca976cf24009974926975711b187ecd9a05cb648c2' },
          { path: 'assets/sounds/complete.wav', sha256: '1f3327b697b615c0bd8a7647635a7dc106250775f089d5887c3684e7467de450' },
          { path: 'assets/sounds/streak.wav', sha256: '1fb38cd4d68609d12dee63e7ac7bbc2e63e230f604cad679aeb0cfe81466bdc6' },
        ],
      },
      { id: 'drawings', status: 'ok', files: [{ path: 'src/components/' }] },
      {
        id: 'appIcons',
        status: 'ok',
        files: [
          { path: 'assets/icon.png', sha256: '174bad870c83b78e7b422e96e466a20f0cf4844c57153abdba782480d20fba2a' },
          { path: 'assets/splash-icon.png', sha256: '1ce88a683239a34edf8e340f961ff587f14cb4c21e63b2e24daf4bb20cc0b53f' },
          { path: 'assets/favicon.png', sha256: '2dc218149daf6061dea9989bd554f18e9fd20dae21ee0db3f4d660dddc713127' },
          { path: 'assets/android-icon-background.png', sha256: '3febbec549c34742301aef7b83f2e7b86bd2a46d104e2bf763f35def98368e86' },
          { path: 'assets/android-icon-foreground.png', sha256: '9efc0792a129c63f6ba1d6e40ec6e503847956bcd8c3f33e63fa8ca7ea84b87b' },
          { path: 'assets/android-icon-monochrome.png', sha256: '9b8ae405c39a789a6b633e9c9b7ce49af5cd853e4cd23a3ae4311f981c229fdf' },
          { path: 'assets/brand/', count: 7 },
        ],
      },
      { id: 'curriculum', status: 'validate', files: [{ path: 'src/core/curriculum.ts' }] },
    ],
  },
  // The software section is built from PACKAGES (see `softwareGroups`).
  { id: 'software', entries: [] },
];

export const ALL_CREDITS: readonly CreditEntry[] = CREDIT_SECTIONS.flatMap((s) => s.entries);

/** Short form of a fingerprint for the screen: the first 8 and last 4 characters. */
export function shortHash(sha256: string): string {
  return sha256.length <= 14 ? sha256 : `${sha256.slice(0, 8)}…${sha256.slice(-4)}`;
}

/** Full licence text of a font licence file, or undefined. */
export function fontLicenceText(file: string): string | undefined {
  const f = FONT_LICENCES.find((l) => l.file === file);
  return f ? LICENCE_TEXTS[f.text] : undefined;
}

export type SoftwareGroup = { text: string; license: string; packages: readonly LicensedPackage[] };

/**
 * Runtime libraries grouped by identical licence text (the Expo packages share one), so each
 * text is shown once with the packages it covers. Groups keep the order of their first package.
 */
export function softwareGroups(packages: readonly LicensedPackage[] = PACKAGES): SoftwareGroup[] {
  const groups = new Map<string, SoftwareGroup>();
  for (const p of packages) {
    const g = groups.get(p.text);
    if (g) (g.packages as LicensedPackage[]).push(p);
    else groups.set(p.text, { text: p.text, license: p.license, packages: [p] });
  }
  return [...groups.values()];
}

/** First « Copyright … » line of a licence text (who holds the rights), or undefined. */
export function copyrightLine(text: string): string | undefined {
  return text
    .split('\n')
    .map((l) => l.trim())
    .find((l) => /^copyright\b/i.test(l) && !/^copyright (notice|holders?)\b/i.test(l));
}

/** How many entries still need something from Mehdi before publishing. */
export function pendingCount(entries: readonly CreditEntry[] = ALL_CREDITS): number {
  return entries.filter((e) => e.status !== 'ok').length;
}

export { LICENCE_TEXTS, PACKAGES };

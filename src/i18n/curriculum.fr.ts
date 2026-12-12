// French texts of the curriculum (section, unit and lesson titles, goals).
// Kept apart from src/i18n/fr.ts (created in A01/A03) to avoid merge conflicts:
// once those are merged, fr.ts should expose this object as `fr.curriculum`.
// Everything here is pedagogical content « à valider » by Mehdi.

export const curriculumFr = {
  sections: {
    1: { title: 'Les lettres seules', goal: 'Reconnaître, nommer et tracer les 28 lettres, famille par famille.' },
    2: { title: 'Les lettres attachées', goal: 'Reconnaître chaque lettre au début, au milieu et à la fin d’un mot ; savoir quelles lettres ne s’attachent pas.' },
    3: { title: 'Les lettres détachées', goal: 'Lire les lettres détachées qui ouvrent certaines sourates (comme Alif Lâm Mîm).' },
    4: { title: 'Les voyelles courtes', goal: 'Lire une lettre avec fatha, kasra ou damma.' },
    5: { title: 'Le tanwin', goal: 'Lire les doubles voyelles : -an, -in, -oun.' },
    6: { title: 'Les voyelles longues', goal: 'Allonger le son avec alif, waw et ya (madd).' },
    7: { title: 'Le soukoun', goal: 'Lire des syllabes fermées.' },
    8: { title: 'La chadda', goal: 'Lire une lettre doublée.' },
    9: { title: 'Lire le Coran', goal: 'Lire Al-Fâtiha puis les courtes sourates du juz ʿAmma, verset par verset, avec un récitateur.' },
  } as Record<number, { title: string; goal: string }>,

  units: {
    familyReview: 'Les lettres qui se ressemblent',
    assemble: 'J’assemble les lettres',
    nonJoining: 'Les lettres qui ne s’attachent pas',
    muqattaat1: 'Alif Lâm Mîm et Alif Lâm Râ',
    muqattaat2: 'Tâ Hâ, Tâ Sîn, Yâ Sîn',
    muqattaat3: 'Les autres lettres détachées',
    fatha: 'La fatha (a)',
    kasra: 'La kasra (i)',
    damma: 'La damma (ou)',
    shortMix: 'Les trois voyelles ensemble',
    fathatan: 'Tanwin fath (an)',
    kasratan: 'Tanwin kasr (in)',
    dammatan: 'Tanwin damm (oun)',
    maddAlif: 'Le son long avec alif',
    maddYa: 'Le son long avec ya',
    maddWaw: 'Le son long avec waw',
    sukun: 'Le soukoun',
    sukunMix: 'Syllabes fermées',
    shadda: 'La chadda',
    shaddaMix: 'Chadda et voyelles',
  },

  /** Unit title built from letter names: « Alif · Ba ». */
  lettersTitle: (names: readonly string[]) => names.join(' · '),
  surahUnit: (n: number) => `Sourate ${n}`,

  lessons: {
    learn: (name: string) => `Découvre ${name}`,
    forms: (name: string) => `Les formes de ${name}`,
    practice: 'Entraînement',
    review: 'Révision',
    familyReview: (names: readonly string[]) => `Ne pas confondre : ${names.join(', ')}`,
    assemble: (n: number) => `J’assemble ${n}`,
  },

  /** Review screen for Mehdi (src/app/programme.tsx), not shown to children. */
  review: {
    title: 'Programme',
    link: 'Voir le programme (à valider)',
    note: 'À valider : ordre, regroupements et exercices. Touchez une leçon pour voir ses exercices.',
    petits: 'Petits',
    grands: 'Grands',
    skeleton: ' (squelette)',
    tutorial: ' · tutoriel',
    exercises: (n: number) => `${n} ex.`,
    verses: (n: number) => `${n} versets`,
    kinds: {
      discover: 'Découvrir',
      'listen-tap': 'Écouter et toucher',
      'find-by-dots': 'Trouver par les points',
      'sound-pair': 'Son → lettre',
      trace: 'Tracer',
      'discover-forms': 'Voir les 4 formes',
      'match-forms': 'Forme attachée → lettre',
      assemble: 'Assembler',
    },
    positions: { initial: 'début', medial: 'milieu', final: 'fin' },
  },
} as const;

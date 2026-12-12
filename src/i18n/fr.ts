// Every French string shown or spoken in the app lives here (CLAUDE.md rule 8),
// so other languages can be added later with the same keys.
//
// `voice`: every sentence Nour says out loud. Keys are stable recording ids (see
// docs/RECORDING-LIST.md): never rename a key, add a new one instead. Sentences are short
// and positive; mistakes are never called "wrong" (docs/SPEC.md, intuitivité).
// Wording is « à valider » with Mehdi's teacher.

export const fr = {
  common: {
    check: 'Vérifier',
    continue: 'Continuer',
    replayInstruction: 'Réécouter la consigne',
    progress: (done: number, total: number) => `Étape ${done} sur ${total}`,
  },
  answer: {
    correct: 'Bonne réponse',
    notYet: 'Pas encore',
    shownAnswer: 'Voici la bonne réponse',
    selected: 'Choisie',
  },
  // Nour the lantern (A02): accessibility description (read by screen readers, never spoken by Nour).
  nour: {
    name: 'Nour, la lanterne',
    glow: ['brille doucement', 'brille', 'brille fort', 'brille très fort', 'rayonne de lumière'] as readonly string[],
    mood: {
      idle: '',
      success: 'saute de joie',
      gentle: 'se balance doucement',
      celebrate: 'fait la fête',
    } as Record<'idle' | 'success' | 'gentle' | 'celebrate', string>,
    label(level: number, mood: 'idle' | 'success' | 'gentle' | 'celebrate'): string {
      const parts = [this.glow[Math.max(0, Math.min(4, level))], this.mood[mood]].filter(Boolean);
      return `${this.name} ${parts.join(' et ')}`;
    },
  },
  home: {
    charter: 'Charte visuelle',
  },
  // The lesson path (A10), the child's home screen.
  path: {
    a11yTitle: 'Le chemin des leçons',
    section: (n: number) => `Partie ${n}`,
    soon: 'Bientôt',
    unitProgress: (done: number, total: number) => `${done} sur ${total}`,
    start: 'Commencer',
    replay: 'Refaire',
    status: { done: 'terminée', current: 'à faire maintenant', available: 'ouverte', locked: 'pas encore ouverte' },
    lessonLabel: (title: string, status: string, stars: number) =>
      stars > 0 ? `${title}, ${status}, ${stars} étoile${stars > 1 ? 's' : ''}` : `${title}, ${status}`,
    unitLocked: 'pas encore ouverte',
    unitDone: 'terminée',
    streak: (days: number) => (days <= 1 ? `Série : ${days} jour` : `Série : ${days} jours`),
    goal: (done: number, goal: number) => `Objectif du jour : ${Math.min(done, goal)} leçon${goal > 1 ? 's' : ''} sur ${goal}`,
    parents: 'Parents',
    parentsHint: 'Appui long pour ouvrir l’espace des parents',
    defaultChildName: 'Mon enfant',
    loading: 'Chargement',
  },
  // Lesson screen (A11).
  lessonScreen: {
    back: 'Revenir au chemin',
    quit: 'Arrêter la leçon',
    quitTitle: 'On s’arrête ?',
    keepGoing: 'Je continue',
    stop: 'J’arrête',
    check: 'Vérifier',
    continue: 'Continuer',
    unknown: 'Cette leçon n’existe pas.',
    listen: 'Écouter',
    touchToHear: 'Touche la lettre pour l’entendre',
    shownForm: 'Forme de la lettre à retrouver',
    retry: 'On revoit',
    done: 'Leçon terminée !',
    stars: (n: number) => `${n} étoile${n > 1 ? 's' : ''} sur 3`,
    score: (correct: number, total: number) => `${correct} bonne${correct > 1 ? 's' : ''} réponse${correct > 1 ? 's' : ''} du premier coup sur ${total}`,
    formLabel: { isolated: 'seule', initial: 'au début', medial: 'au milieu', final: 'à la fin' } as Record<'isolated' | 'initial' | 'medial' | 'final', string>,
    // A08 — Duolingo-style screen (written, never spoken)
    heading: {
      discover: 'Nouvelle lettre',
      'discover-forms': 'Les formes de la lettre',
      'listen-tap': 'Touche la lettre que tu entends',
      'find-by-dots': 'Trouve la lettre avec ces points',
      'sound-pair': 'Quelle lettre fait ce son ?',
      'match-forms': 'Cette forme, c’est quelle lettre ?',
      trace: 'Écris la lettre',
      assemble: 'Assemble les lettres',
    } as Record<string, string>,
    newBadge: 'NOUVEAU',
    combo: (n: number) => `${n} d’affilée !`,
    statPoints: 'Points',
    statAccuracy: 'Précision',
    statTime: 'Temps',
    perfect: 'Parfait !',
  },
  charter: {
    title: 'Charte visuelle',
    subtitle: 'Couleurs, lettres et boutons d’Alif',
    colors: 'Couleurs',
    typography: 'Écritures',
    latinTitle: 'Alif',
    latinSample: 'Écoute et touche la bonne lettre.',
    buttons: 'Boutons',
    primary: 'Vérifier',
    success: 'Continuer',
    gold: 'Ma collection',
    secondary: 'Passer',
    disabled: 'Choisis d’abord',
    cards: 'Cartes-réponses',
    cardsHint: 'Touche une carte, puis « Vérifier ».',
    progress: 'Barre de progression',
    speaker: 'Bouton haut-parleur',
    speakerHint: 'Touche-le pour entendre la consigne.',
    reset: 'Recommencer',
    back: 'Retour',
    nour: 'Nour la lanterne',
    nourHint: 'Nour n’a pas de visage : la lumière et le mouvement disent tout.',
    nourIdle: 'Au repos',
    nourSuccess: 'Bravo',
    nourGentle: 'Pas encore',
    nourCelebrate: 'Fête',
    nourStreak: (days: number) => (days <= 1 ? `Série : ${days} jour` : `Série : ${days} jours`),
    nourLess: 'Un jour de moins',
    nourMore: 'Un jour de plus',
    nourLevels: 'Plus la série est longue, plus Nour brille (0, 1, 3, 7 et 14 jours).',
    nourColors: 'La lanterne de chaque enfant (couleur choisie dans son profil).',
  },
  // Curriculum texts (A05): section, unit and lesson titles, goals. Pedagogical content « à valider ».
  curriculum: {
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
      link: 'Programme (à valider)',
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
  },
  voice: {
    // Instructions. When followed by "+ letter", the letter name is said right after, in Arabic.
    'instr.listen': 'Écoute bien.',
    'instr.listen_and_touch': 'Écoute, puis touche la bonne lettre.',
    'instr.touch_letter': 'Touche la lettre', // + letter name
    'instr.find_by_dots': 'Trouve la lettre qui a ces points.',
    'instr.match_forms': 'Relie les formes de la même lettre.',
    'instr.match_sound': 'Quelle lettre fait ce son ?',
    'instr.trace': 'Avec ton doigt, écris la lettre', // + letter name
    'instr.trace_follow': 'Suis les pointillés avec ton doigt.',
    'instr.discover': 'Voici une nouvelle lettre :', // + letter name
    'instr.repeat_after': 'Répète après moi :', // + sound
    'instr.check': 'Appuie sur le gros bouton bleu pour vérifier.',
    'instr.continue': 'Appuie sur le bouton pour continuer.',
    'instr.listen_again': 'Touche le haut-parleur pour écouter encore.',
    'instr.forms': 'Voici les formes de la lettre', // + letter name
    'instr.which_letter': 'Cette forme, c’est quelle lettre ? Touche-la.',

    // Tracing hints (from src/core/trace.ts results).
    'hint.start_right': 'Commence par la droite.',
    'hint.start_here': 'Commence là où la flèche clignote.',
    'hint.order': 'Fais d’abord le grand trait, les points à la fin.',
    'hint.dots_missing': 'N’oublie pas les points.',
    'hint.dots_count': 'Compte bien les points.',
    'hint.shape': 'Regarde bien le modèle et essaie encore.',
    'hint.watch': 'Regarde, je te montre.',

    // Praise (one is picked at random, so the child does not hear the same word every time).
    'praise.1': 'Bravo !',
    'praise.2': 'Très bien !',
    'praise.3': 'Super !',
    'praise.4': 'Excellent !',
    'praise.5': 'Tu as trouvé !',
    'praise.6': 'Magnifique !',
    'praise.streak': 'Bravo, tu enchaînes les bonnes réponses !',
    'praise.trace': 'Belle écriture !',

    // Gentle correction: never a negative word, the right answer is shown calmly.
    'gentle.1': 'Regarde, c’est celle-ci.',
    'gentle.2': 'Presque ! La bonne réponse est ici.',
    'gentle.3': 'On réessaie ensemble.',
    'gentle.retry_later': 'On la reverra tout à l’heure.',

    // Lesson flow and rewards.
    'lesson.start': 'C’est parti !',
    'lesson.almost_done': 'Encore un petit effort !',
    'lesson.done': 'Leçon terminée, bravo !',
    'lesson.stars': 'Tu as gagné des étoiles !',
    'lesson.review': 'On révise les lettres que tu connais.',
    'lesson.perfect': 'Trois étoiles, c’est parfait !',
    'lesson.retry': 'On revoit celles d’avant. Tu vas y arriver !',
    'lesson.quit_ask': 'Tu veux t’arrêter ? Tu pourras continuer plus tard.',
    'unit.done': 'Bravo, tu as fini cette étape !',
    'goal.done': 'Tu as atteint ton objectif du jour !',
    'streak.kept': 'Nour brille encore plus fort aujourd’hui !',
    'reward.new_pattern': 'Tu as gagné un nouveau motif pour ta maison des lettres !',
    'reward.new_lantern': 'Tu as gagné une nouvelle lanterne !',
    'welcome.back': 'Te revoilà ! On continue ?',

    // Lesson path (A10).
    'path.first': 'Touche la leçon qui brille pour commencer !',
    'path.welcome': 'Te revoilà ! Touche la leçon qui brille.',
    'path.replay_gate': 'On s’entraîne encore un peu avec ces lettres. Touche la leçon qui brille.',
    'path.all_done': 'Bravo, tu as fini toutes les leçons ! D’autres arrivent bientôt.',
    'path.locked': 'Pas encore ! D’abord, la leçon qui brille.',
    'path.replay': 'Tu veux la refaire ? Touche le bouton.',
    'path.new_letter': 'Une nouvelle lettre t’attend :', // + letter name
    'path.forms': 'Les formes de la lettre', // + letter name
    'path.practice': 'On s’entraîne ! Touche le bouton pour commencer.',
    'path.review': 'On révise ! Touche le bouton pour commencer.',
    'path.assemble': 'On assemble des lettres ! Touche le bouton pour commencer.',
    'path.start': 'Touche le bouton pour commencer.',
    'path.parents': 'Ce bouton est pour les grandes personnes.',

    // First lesson tutorial (animated hand).
    'tuto.hello': 'As-salâmou ʿalaykoum ! Je suis Nour, la lanterne. Je vais t’apprendre à lire.',
    'tuto.touch_hand': 'Touche là où la main te montre.',
    'tuto.speaker': 'Ce bouton répète la consigne.',
    'tuto.your_turn': 'À toi maintenant !',

    // Vowel names, said when a short-vowel lesson introduces them.
    'vowel.fatha': 'La fatha, le petit trait au-dessus, fait « a ».',
    'vowel.kasra': 'La kasra, le petit trait en dessous, fait « i ».',
    'vowel.damma': 'La damma, le petit waw au-dessus, fait « ou ».',
  },
} as const;

export type Strings = typeof fr;
export type VoicePhraseId = keyof typeof fr.voice;

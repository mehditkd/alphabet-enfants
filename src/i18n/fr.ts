// Every French string shown or spoken in the app lives here (CLAUDE.md rule 8),
// so other languages can be added later with the same keys.
//
// `voice`: every sentence Nour says out loud. Keys are stable recording ids (see
// docs/RECORDING-LIST.md): never rename a key, add a new one instead. Sentences are short
// and positive; mistakes are never called "wrong" (docs/SPEC.md, intuitivité).
// Wording is « à valider » with Mehdi's teacher.

/** A short vowel (A40c), a tanwin (A40d), a madd (A40e), a sukun (A40f) or a shadda (A40g): same keys as core/syllables.ts `Mark`. */
type Mark = 'fatha' | 'kasra' | 'damma' | 'fathatan' | 'kasratan' | 'dammatan' | 'madd-alif' | 'madd-ya' | 'madd-waw'
  | 'sukun-fatha' | 'sukun-kasra' | 'sukun-damma' // A40f — closed syllables
  | 'shadda-fatha' | 'shadda-kasra' | 'shadda-damma'; // A40g — doubled letters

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
    unit: (n: number) => `Unité ${n}`,
    /** Little tag bouncing above the lesson to play (A09a). */
    here: 'Commencer',
    /** Round button that scrolls back to the lesson to play (A09a). */
    backToLesson: 'Revenir à ma leçon',
    soon: 'Bientôt',
    unitProgress: (done: number, total: number) => `${done} sur ${total}`,
    start: 'Commencer',
    replay: 'Refaire',
    status: { done: 'terminée', current: 'à faire maintenant', available: 'ouverte', locked: 'pas encore ouverte' },
    lessonLabel: (title: string, status: string, stars: number) =>
      stars > 0 ? `${title}, ${status}, ${stars} étoile${stars > 1 ? 's' : ''}` : `${title}, ${status}`,
    unitLocked: 'pas encore ouverte',
    unitDone: 'terminée',
    /** Screen-reader hints of a unit banner (A19): what touching it does. */
    unitHint: 'Touche pour aller à sa leçon',
    unitLockedHint: 'Touche pour revenir à ta leçon',
    streak: (days: number) => (days <= 1 ? `Série : ${days} jour` : `Série : ${days} jours`),
    goal: (done: number, goal: number) => `Objectif du jour : ${Math.min(done, goal)} leçon${goal > 1 ? 's' : ''} sur ${goal}`,
    parents: 'Parents',
    parentsHint: 'Appui long pour ouvrir l’espace des parents',
    defaultChildName: 'Mon enfant',
    loading: 'Chargement',
  },
  // A15 — daily review (written, never spoken: the voice only says Arabic letters)
  dailyReview: {
    title: 'Révision du jour',
    button: 'Révision du jour : des lettres à revoir',
    buttonDone: 'Révision du jour faite',
    ready: 'Des lettres à revoir',
    start: 'Réviser',
    later: 'Plus tard',
    done: 'Révision faite !',
    doneHint: 'Reviens demain pour la suivante.',
    close: 'Fermer',
    hear: (name: string) => `Écouter ${name}`,
  },
  // Lesson screen (A11).
  lessonScreen: {
    perfectRibbon: 'Sans faute !', // A64
    nourGrew: 'Nour a grandi !', // A64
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
    // A40a — find-in-word
    shownWord: (pos: string) => `Mot de lettres attachées, la lettre en couleur est ${pos}`,
    // A40b — openings of surahs (section 3)
    openingOf: (surah: string) => `Début de la sourate ${surah}`,
    touchOpening: 'Touche les lettres pour les entendre',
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
      'sound-pair': 'Quelle lettre entends-tu ?',
      'match-forms': 'Cette forme, c’est quelle lettre ?',
      'find-in-word': 'Quelle est la lettre en couleur ?',
      'discover-opening': 'Le début d’une sourate',
      'read-opening': 'Quelles lettres vois-tu ?',
      'find-opening': 'Quel début de sourate entends-tu ?',
      trace: 'Écris la lettre',
      assemble: 'Assemble les lettres',
      // A40c — short vowels
      'discover-vowel': 'Écoute la voyelle',
      'discover-tanwin': 'Écoute le tanwin', // A40d
      'discover-madd': 'Écoute le son long', // A40e
      'discover-sukun': 'Écoute le soukoun', // A40f
      'discover-shadda': 'Écoute la chadda', // A40g
      'listen-syllable': 'Touche ce que tu entends',
      'read-syllable': 'Comment ça se lit ?',
      // A61 — games and speaking
      hunt: 'Touche toutes les lettres',
      'yes-no': 'C’est la bonne lettre ?',
      memory: 'Retrouve les paires',
      'odd-one-out': 'Trouve l’intrus',
      'same-diff': 'Pareil ou différent ?',
      dots: 'Mets les bons points',
      flash: 'Défi éclair !',
      repeat: 'Répète après moi',
      'say-sound': 'Comment s’appelle cette lettre ?',
      match: 'Écoute et relie à la bonne lettre',
      'name-choice': 'Comment s’appelle cette lettre ?',
      'trace-memory': 'Écris-la de mémoire',
      // A41 — section 9
      'read-verse': 'Lis le verset tout seul',
      'read-verse-guided': 'Lis le verset avec Nour',
      'order-verse': 'Remets les mots dans l’ordre',
    } as Record<string, string>,
    // A40c — short vowels (written, never spoken)
    vowelName: {
      fatha: 'La fatha', kasra: 'La kasra', damma: 'La damma',
      // A40d — tanwin
      fathatan: 'Le tanwin fath', kasratan: 'Le tanwin kasr', dammatan: 'Le tanwin damm',
      // A40e — madd
      'madd-alif': 'Le madd avec alif', 'madd-ya': 'Le madd avec ya', 'madd-waw': 'Le madd avec waw',
      // A40f — sukun (closed syllables)
      'sukun-fatha': 'Le soukoun après «\u00A0a\u00A0»', 'sukun-kasra': 'Le soukoun après «\u00A0i\u00A0»', 'sukun-damma': 'Le soukoun après «\u00A0ou\u00A0»',
      // A40g — shadda (doubled letters)
      'shadda-fatha': 'La chadda avec «\u00A0a\u00A0»', 'shadda-kasra': 'La chadda avec «\u00A0i\u00A0»', 'shadda-damma': 'La chadda avec «\u00A0ou\u00A0»',
    } as Record<Mark, string>,
    vowelHint: {
      fatha: 'Un petit trait au-dessus : « a »',
      kasra: 'Un petit trait en dessous : « i »',
      damma: 'Un petit waw au-dessus : « ou »',
      fathatan: 'Deux traits au-dessus : « ane ». Le alif ne se lit pas.',
      kasratan: 'Deux traits en dessous : « ine »',
      dammatan: 'Deux petits waws au-dessus : « oune »',
      'madd-alif': 'Une fatha puis un alif : « aa », deux temps',
      'madd-ya': 'Une kasra puis un ya : « ii », deux temps',
      'madd-waw': 'Une damma puis un waw : « ouu », deux temps',
      'sukun-fatha': 'Un petit rond sur la lettre : « a », puis la lettre sans voyelle',
      'sukun-kasra': 'Un petit rond sur la lettre : « i », puis la lettre sans voyelle',
      'sukun-damma': 'Un petit rond sur la lettre : « ou », puis la lettre sans voyelle',
      'shadda-fatha': 'Une petite dent sur la lettre : on la lit deux fois, « ab-ba »',
      'shadda-kasra': 'Une petite dent sur la lettre : on la lit deux fois, « ib-bi »',
      'shadda-damma': 'Une petite dent sur la lettre : on la lit deux fois, « oub-bou »',
    } as Record<Mark, string>,
    touchSyllable: 'Touche une lettre pour l’entendre',
    syllable: (latin: string) => `Syllabe ${latin}`,
    shownSyllable: (latin: string) => `Syllabe à lire, ${latin}`,
    shownSyllableHidden: 'Syllabe à lire',
    newBadge: 'NOUVEAU',
    combo: (n: number) => `${n} d’affilée !`,
    statPoints: 'Points',
    statAccuracy: 'Précision',
    statTime: 'Temps',
    perfect: 'Parfait !',
    // A09c — end screen
    learned: (n: number) => (n > 1 ? 'Nouvelles lettres apprises' : 'Nouvelle lettre apprise'),
    summary: (points: number, pct: number, time: string) => `${points} points, ${pct} % de bonnes réponses, en ${time}`,
  },
  // A20 — the day screen after a lesson: streak and daily goal (written, never spoken: A08)
  day: {
    title: {
      goalReached: 'Objectif du jour atteint\u00A0!',
      record: 'Ta plus longue série\u00A0!',
      restart: 'Une nouvelle série commence\u00A0!',
      firstDay: 'Ta série commence\u00A0!',
      streakUp: 'Ta série grandit\u00A0!',
      goalStep: 'Encore une leçon de faite\u00A0!',
    } as Record<'goalReached' | 'record' | 'restart' | 'firstDay' | 'streakUp' | 'goalStep', string>,
    days: (n: number) => (n > 1 ? 'jours d’affilée' : 'jour'),
    streakLabel: (n: number) => (n > 1 ? `Série : ${n} jours d’affilée` : `Série : ${n} jour`),
    weekdays: ['L', 'M', 'M', 'J', 'V', 'S', 'D'],
    weekdayNames: ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'],
    dayState: { done: 'leçon faite', paused: 'jour de pause', today: 'aujourd’hui', rest: 'repos', future: 'à venir' } as Record<
      'done' | 'paused' | 'today' | 'rest' | 'future',
      string
    >,
    week: 'Ta semaine',
    goal: 'Objectif du jour',
    goalLeft: (n: number) => (n > 1 ? `Encore ${n} leçons` : 'Encore 1 leçon'),
    goalDone: 'Bravo, c’est fait pour aujourd’hui\u00A0!',
    goalLabel: (done: number, goal: number) => `Objectif du jour : ${done} leçon${done > 1 ? 's' : ''} sur ${goal}`,
    continue: 'Continuer',
  },
  // A22 — end of unit / end of section celebration (written, never spoken: the voice only says
  // the Arabic letters, on touch)
  celebration: {
    unitTitle: 'Unité terminée !',
    sectionTitle: (n: number) => `Partie ${n} terminée !`,
    unitKicker: (section: number, unit: number) => `Partie ${section} · Unité ${unit}`,
    learnt: 'Tes lettres',
    learntSection: (n: number) => `Tu connais ces ${n} lettres !`,
    stars: (n: number, max: number) => `${n} étoiles sur ${max}`,
    nextUnit: 'Nouvelle unité ouverte',
    nextSection: (n: number) => `La partie ${n} s’ouvre`,
    medal: (title: string) => `Médaille : ${title}`,
    hear: (name: string) => `Écouter ${name}`,
    continue: 'Continuer',
  },
  // A21 — treasures and the house of letters (written; only `voice['house.touch']` is spoken).
  // A65 — the app's name, shown by the start animation (change it here when the name is chosen).
  app: {
    name: 'Alif',
    tagline: 'J’apprends à lire l’arabe',
    skip: 'Toucher pour commencer',
  },
  // A66 — the menu of the parts (written, never spoken).
  menu: {
    button: 'Menu : choisir ce que je fais',
    title: 'Que veux-tu faire ?',
    close: 'Fermer le menu',
    part: (n: number) => `Partie ${n}`,
    progress: (done: number, total: number) => `${done} leçon${done > 1 ? 's' : ''} sur ${total}`,
    locked: 'Pas encore ouverte',
    lockedWhy: 'Termine d’abord les parties d’avant (ou un parent peut tout ouvrir dans l’espace parents).',
    soon: 'Bientôt',
  },
  // A64 — « Mon alphabet »: the 28 letters, lit as the child learns them (written, never spoken).
  alphabet: {
    title: 'Mon alphabet',
    button: 'Mon alphabet',
    back: 'Revenir au chemin',
    count: (n: number, total: number) => `${n} lettre${n > 1 ? 's' : ''} sur ${total}`,
    hint: 'Touche une lettre allumée pour entendre son nom.',
    empty: 'Les lettres s’allument quand tu les apprends.',
    all: 'Tout ton alphabet brille, bravo !',
    locked: 'Lettre pas encore apprise',
    legend: 'Lettre allumée : apprise. Étoile : tu la connais très bien.',
  },
  house: {
    title: 'Ma maison',
    a11yTitle: 'Ma maison des lettres',
    back: 'Revenir au chemin',
    button: 'Ma maison',
    buttonNew: 'Ma maison : un nouveau trésor t’attend',
    hint: 'Touche un trésor pour le mettre dans ta maison.',
    hintLantern: 'Choisis une lanterne',
    hintMotif: 'Choisis un motif',
    empty: 'Finis une leçon pour gagner ton premier trésor !',
    letters: 'Mes lettres',
    lettersEmpty: 'Tes lettres viendront ici.',
    nouveau: 'Nouveau',
    slotEmpty: (kind: 'lantern' | 'motif', n: number) => (kind === 'lantern' ? `Crochet ${n}, vide` : `Niche ${n}, vide`),
    slotFull: (kind: 'lantern' | 'motif', n: number, name: string) => `${kind === 'lantern' ? 'Crochet' : 'Niche'} ${n} : ${name}`,
    slotHint: 'Touche pour choisir cette place',
    treasureHint: 'Touche pour le mettre à la place choisie',
    treasureHere: 'déjà à cette place, touche pour l’enlever',
    treasureElsewhere: 'déjà dans ta maison',
    lockedStars: (n: number) => `Encore ${n} étoile${n > 1 ? 's' : ''}`,
    lockedDays: (n: number) => `Encore ${n} jour${n > 1 ? 's' : ''} de lecture`,
    /** Names for screen readers and the reveal screen. */
    motifNames: { khatam: 'Étoile à huit branches', rosette: 'Rosace', zellige: 'Zellige', arch: 'Arche' } as Record<
      'khatam' | 'rosette' | 'zellige' | 'arch',
      string
    >,
    lanternNames: { round: 'Lanterne ronde', tall: 'Grande lanterne', dome: 'Lanterne à coupole', hex: 'Lanterne à six côtés' } as Record<
      'round' | 'tall' | 'dome' | 'hex',
      string
    >,
    tintNames: { primary: 'indigo', teal: 'canard', plum: 'prune', clay: 'argile', ocean: 'océan', success: 'menthe' } as Record<string, string>,
    lanternColors: { gold: 'dorée', indigo: 'indigo', mint: 'menthe', apricot: 'abricot', sky: 'ciel', rose: 'rose' } as Record<string, string>,
  },
  // A21 — after a lesson that won a treasure.
  treasure: {
    title: 'Nouveau trésor !',
    titleMany: (n: number) => `${n} nouveaux trésors !`,
    whyStars: 'Grâce à tes étoiles',
    whyDays: (n: number) => (n <= 1 ? 'Pour ton premier jour de lecture' : `Pour tes ${n} jours de lecture`),
    toHouse: 'Dans ma maison',
    later: 'Plus tard',
  },
  // A09c — start screen of a lesson (written, never spoken: the voice only says Arabic letters)
  lessonIntro: {
    part: (n: number) => `Partie ${n}`,
    start: 'C’est parti !',
    close: 'Revenir au chemin',
    kicker: {
      learn: (n: number) => (n > 1 ? 'Nouvelles lettres' : 'Nouvelle lettre'),
      practice: () => 'Entraînement',
      review: () => 'Révision',
    } as Record<'learn' | 'practice' | 'review', (n: number) => string>,
    kickerForms: 'Lettres attachées',
    kickerOpenings: 'Lettres détachées', // A40b
    kickerQuran: 'Je lis le Coran', // A41
    surah: (name: string, n: number) => `Sourate ${name}, ${n} verset${n > 1 ? 's' : ''}`, // A41
    kickerVowel: 'Voyelles courtes',
    kickerTanwin: 'Le tanwin',
    kickerMadd: 'Les sons longs', // A40e
    kickerSukun: 'Le soukoun', // A40f
    kickerShadda: 'La chadda', // A40g
    tutorial: 'Ta toute première leçon',
    // A16 — Nour's light that shows the gesture in the tutorial (accessibility label)
    guide: 'La lumière de Nour te montre où toucher',
    exercises: (n: number) => `${n} exercice${n > 1 ? 's' : ''}`,
    hear: (name: string) => `Écouter ${name}`,
  },
  // A12 — recognition exercises (written, never spoken)
  recognition: {
    dots: {
      none: 'Sans point',
      '1-above': '1 point au-dessus',
      '2-above': '2 points au-dessus',
      '3-above': '3 points au-dessus',
      '1-below': '1 point en dessous',
      '2-below': '2 points en dessous',
      '3-below': '3 points en dessous',
    } as Record<string, string>,
    clue: (dots: string) => `Indice : ${dots.toLowerCase()}`,
    touchLetter: 'Touche la lettre !',
    formsTitle: 'Ses formes',
    hint: (name: string, dots: string) => `${name} : ${dots.toLowerCase()}`,
  },
  // A14 — tracing exercise (written, never spoken: the voice only says Arabic letters)
  tracing: {
    board: (name: string) => `Zone d’écriture de la lettre ${name}`,
    model: 'Modèle',
    strokes: (done: number, total: number) => `Trait ${Math.min(done + 1, total)} sur ${total}`,
    hints: {
      start_here: 'Commence là où la flèche clignote.',
      start_right: 'Commence par la droite.',
      order: 'D’abord le grand trait, les points à la fin.',
      dot_here: 'Touche le point qui clignote.',
      shape: 'Suis bien les pointillés.',
    } as Record<'start_here' | 'start_right' | 'order' | 'dot_here' | 'shape', string>,
    watch: 'Regarde, Nour te montre.',
    yourTurn: 'À toi !',
    showMe: 'Montre-moi',
    given: 'Nour a fini ce trait avec toi.',
    doneAlone: 'Belle écriture !',
    doneHelped: 'Tu l’as écrite, bravo !',
  },
  // A61 — Nour's story: one line per unit of section 1 (written on the start screen), « à valider ».
  story: {
    s1: [
      'La maison de Nour est toute sombre. Alif et Ba allument la porte !',
      'Ta et Tha allument l’entrée de la maison.',
      'Jim, Ḥa et Kha allument le grand salon.',
      'Dal, Dhal, Ra et Zay allument l’escalier.',
      'Sin, Shin, Sad et Dad allument la bibliothèque.',
      'Ṭa, Ẓa, ʿAyn et Ghayn allument la cuisine.',
      'Fa, Qaf, Kaf et Lam allument le jardin.',
      'Mim, Nun, Ha, Waw et Ya allument la terrasse !',
      'Toute la maison brille ! On revoit les lettres qui se ressemblent.',
    ] as readonly string[],
    // A64: the daily review starts with the two letters the child mixes up.
    twins: (a: string, b: string) => `Les lettres jumelles : ${a} et ${b}. On joue pour bien les reconnaître !`,
  },
  // A61 — games and speaking (written, never spoken)
  games: {
    yes: 'Oui',
    no: 'Non',
    same: 'Pareil',
    diff: 'Différent',
    listenA: 'Première lettre',
    listenB: 'Deuxième lettre',
    found: (n: number, total: number) => `${n} sur ${total}`,
    round: (n: number, total: number) => `${n} / ${total}`,
    card: 'Carte retournée',
    cardLetter: (name: string) => `Lettre ${name}`,
    cardSound: 'Carte à écouter',
    matchSpeaker: (n: number) => `Haut-parleur ${n}`,
    matchPickSpeaker: 'Touche d’abord un haut-parleur',
    nameOption: (n: number) => `Nom ${n}`,
    check: 'Vérifier',
    matchHow: 'Trace un trait avec ton doigt, du haut-parleur à la lettre',
    hidden: 'Carte cachée',
    dotsOption: (n: number) => `Option de points ${n}`,
    flashScore: (n: number) => `${n} lettre${n > 1 ? 's' : ''} !`,
    flashBest: (n: number) => `Record : ${n}`,
    flashNewBest: 'Nouveau record !',
    flashStart: 'Partez !',
    seconds: (s: number) => `${s} s`,
    doneAlone: 'Bravo, du premier coup !',
    doneHelped: 'Bien joué, on continue !',
    // Speaking
    mic: 'Parler',
    micStop: 'Arrêter',
    micListening: 'Je t’écoute…',
    micDenied: 'Dis le nom de la lettre à voix haute, puis touche le haut-parleur pour écouter la bonne réponse.',
    micDeniedParent: 'Pour les parents : le micro n’est pas disponible ici (autorisation refusée ou aperçu web).',
    notHeard: 'Je ne t’ai pas entendu. Parle plus fort !',
    tooLong: 'Dis juste le nom de la lettre !',
    samePrompt: 'Écoute bien : c’était pareil ?',
    yourVoice: 'Ta voix',
    model: 'Le modèle',
    hearAnswer: 'Écouter la réponse',
    again: 'Pas encore',
    good: 'C’est bon !',
    sameAsModel: 'Pareil !',
    parentCheck: 'Pour l’adulte : c’était bien dit ?',
    parentGood: 'Bien dit',
    parentAgain: 'À refaire',
    spoke: 'Bravo, continue de t’entraîner !',
  },
  // A41 — reading the Quran, section 9 (written, never spoken).
  verses: {
    where: (surah: string, ayah: number) => `${surah} · verset ${ayah}`,
    word: (n: number) => `Mot ${n} du verset, à lire`,
    wordRead: (n: number) => `Mot ${n} du verset, lu`,
    card: 'Mot du verset à remettre à sa place',
    placedCount: (done: number, total: number) => `Mots remis dans l’ordre : ${done} sur ${total}`,
    readHelp: 'Lis à voix haute et touche chaque mot, de droite à gauche.',
    orderHelp: 'Touche le mot qui vient ensuite, de droite à gauche.',
    doneAlone: 'Bravo, tu as tout lu !',
    doneHelped: 'C’est fait ! On le relira encore.',
    doneGuided: 'Bravo, tu as lu avec Nour !',
    // The celebration of a whole surah (UnitCelebration).
    surahTitle: 'Tu as lu toute la sourate !',
    firstSurah: 'Ta première sourate !',
  },
  // A40a2 — « J'assemble » (written, never spoken: Nour only names the letters).
  assemble: {
    word: (done: number, total: number) => `Mot à assembler, ${done} lettre${done > 1 ? 's' : ''} sur ${total}`,
    tile: (name: string) => `Lettre ${name}`,
    placed: 'déjà placée',
    next: 'Commence par la droite',
    doneAlone: 'Bien assemblé !',
    doneHelped: 'Le mot est assemblé, bravo !',
  },
  // Parent area (A30): read by adults only, never spoken by Nour.
  parents: {
    title: 'Espace parents',
    gate: {
      title: 'Pour les parents',
      lead: 'Cet espace est réservé aux adultes. Répondez en chiffres :',
      question: (a: string, b: string) => `Combien font ${a} fois ${b} ?`,
      numbers: ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf'] as readonly string[],
      answer: 'Votre réponse',
      empty: 'Aucun chiffre',
      digit: (d: number) => `Chiffre ${d}`,
      erase: 'Effacer',
      ok: 'Entrer',
      wrong: 'Ce n’est pas ça. Voici une autre question.',
      wait: (s: number) => `Trop d’essais. Patientez ${s} s.`,
      back: 'Revenir au chemin',
    },
    hub: {
      children: 'Enfants',
      playing: 'Joue maintenant',
      play: 'Faire jouer',
      playHint: (name: string) => `${name} jouera au retour sur le chemin`,
      add: 'Ajouter un enfant',
      edit: (name: string) => `Modifier le profil de ${name}`,
      summary: (level: string, goal: number) => `${level} · ${goal} leçon${goal > 1 ? 's' : ''} par jour`,
      streak: (days: number) => (days === 0 ? 'Pas encore de série' : `Série : ${days} jour${days > 1 ? 's' : ''}`),
      today: (done: number, goal: number) => `Aujourd’hui : ${Math.min(done, goal)}/${goal}`,
      paused: 'En pause aujourd’hui',
      settings: 'Réglages',
      sounds: 'Sons des réponses',
      soundsHint: 'Petits sons doux, sans musique, après chaque réponse.',
      haptics: 'Vibrations',
      hapticsHint: 'Vibration légère après chaque réponse.',
      openAll: 'Ouvrir toutes les leçons',
      openAllHint: 'Mode enseignant : l’enfant peut choisir n’importe quelle partie dans le menu (par exemple les lettres début, milieu, fin) sans finir les précédentes.',
      speakingCheck: 'Je vérifie la prononciation',
      speakingCheckHint: 'Pendant les exercices où l’enfant parle, deux boutons « Bien dit / À refaire » s’affichent pour l’adulte. Rien n’est enregistré ni envoyé : la voix est effacée après l’exercice.',
      voiceSpeed: 'Vitesse de la voix',
      voiceSpeedHint: 'Pour la voix de synthèse ; les enregistrements gardent leur vitesse.',
      speeds: { slow: 'Lente', normal: 'Normale', fast: 'Rapide' },
      more: 'Pour aller plus loin',
      programme: 'Programme',
      charter: 'Charte visuelle',
      credits: 'Crédits et sources',
      privacy: 'Confidentialité',
      backToPath: 'Retour au chemin',
      lock: 'Fermer l’espace parents',
    },
    levels: {
      petits: { title: 'Petits', ages: '4 à 6 ans', desc: '2 à 3 choix, tout à l’oral, un seul toucher pour répondre.' },
      grands: { title: 'Grands', ages: '6 à 10 ans', desc: '3 à 4 choix, consignes écrites, bouton « Vérifier ».' },
    },
    child: {
      newTitle: 'Nouvel enfant',
      name: 'Prénom',
      namePlaceholder: 'Prénom de l’enfant',
      level: 'Niveau',
      goal: 'Objectif du jour',
      goalN: (n: number) => `${n} leçon${n > 1 ? 's' : ''}`,
      lantern: 'Sa lanterne',
      lanternNames: { gold: 'Or', indigo: 'Indigo', mint: 'Menthe', apricot: 'Abricot', sky: 'Ciel', rose: 'Rose' },
      pause: 'Pause de la série',
      pauseLead: 'Un jour de pause ne casse pas la série (école, maladie, voyage).',
      pauseToday: 'Pause aujourd’hui',
      pauseTomorrow: 'Pause demain',
      save: 'Enregistrer',
      create: 'Créer le profil',
      saved: 'Enregistré',
      play: 'Faire jouer cet enfant',
      playing: 'C’est cet enfant qui joue',
      delete: 'Supprimer ce profil',
      deleteConfirm: (name: string) => `Supprimer ${name} et toute sa progression ? C’est définitif.`,
      deleteYes: 'Oui, supprimer',
      deleteNo: 'Annuler',
      cannotDelete: 'Il faut au moins un profil d’enfant.',
      back: 'Retour',
      errors: { name_empty: 'Écrivez un prénom.', name_too_long: 'Prénom trop long (30 lettres au plus).' },
    },
    // A32: credits and data sources. Facts mirror docs/DATA-SOURCES.md.
    credits: {
      title: 'Crédits et sources',
      back: 'Retour',
      lead: 'D’où vient chaque élément d’Alif, qui l’a fait et sous quelle licence.',
      privacyTitle: 'Les données restent sur ce téléphone',
      privacy:
        'Alif fonctionne sans internet. Pas de publicité, pas de traceur, pas de compte : la progression des enfants est gardée sur ce téléphone et n’est envoyée nulle part.',
      pending: (n: number) => (n === 0 ? 'Toutes les sources sont vérifiées.' : `${n} point${n > 1 ? 's' : ''} encore à confirmer ou à valider avant la publication.`),
      sections: {
        quran: 'Le Coran',
        voice: 'Les voix',
        fonts: 'Les écritures',
        content: 'Leçons, sons et dessins',
        software: 'Logiciels libres',
      },
      status: { ok: 'Vérifié', confirm: 'À confirmer', validate: 'À valider', temporary: 'Provisoire' },
      statusA11y: (label: string) => `État : ${label}`,
      licence: 'Licence',
      files: 'Fichiers et empreintes',
      hideFiles: 'Masquer les fichiers',
      folder: (n: number) => `${n} fichiers`,
      fingerprint: 'empreinte SHA-256',
      readLicence: 'Lire la licence',
      hideLicence: 'Masquer la licence',
      entries: {
        quranText: {
          title: 'Texte du Coran',
          by: 'Complexe du Roi Fahd pour l’impression du Noble Coran (KFGQPC), Médine',
          detail:
            'Données « Uthmanic Hafs », version 18, importées sans aucune modification. À chaque changement de l’app, un test vérifie que pas une lettre n’a bougé.',
          licence: 'Conditions d’usage du Complexe du Roi Fahd',
        },
        quranFont: {
          title: 'Police du Coran',
          by: 'Complexe du Roi Fahd (KFGQPC)',
          detail: 'Police « Uthmanic Hafs », version 18, publiée avec ces données pour les afficher fidèlement.',
          licence: 'Conditions d’usage du Complexe du Roi Fahd',
        },
        voiceRecorded: {
          title: 'Sons des lettres',
          by: 'Voix de Mehdi, enregistrée pour Alif',
          detail: 'Les 28 lettres avec fatha, nettoyées et mises au même volume. D’autres enregistrements viendront.',
          licence: 'Propriété du projet Alif',
        },
        voiceSynth: {
          title: 'Voix de synthèse',
          by: 'La voix installée sur l’appareil',
          detail: 'Dit ce qui n’est pas encore enregistré. Sa vitesse se règle dans l’espace parents.',
          licence: 'Fournie par le système de l’appareil',
        },
        andika: {
          title: 'Andika',
          by: 'SIL International',
          detail: 'L’écriture latine d’Alif, dessinée pour les enfants qui apprennent à lire.',
          licence: 'SIL Open Font License 1.1',
        },
        notoNaskh: {
          title: 'Noto Naskh Arabic',
          by: 'The Noto Project Authors',
          detail: 'Les lettres arabes des leçons, très lisibles. Le Coran garde sa police officielle.',
          licence: 'SIL Open Font License 1.1',
        },
        strokes: {
          title: 'Modèles de tracé',
          by: 'Équipe Alif',
          detail:
            'Ordre et sens des traits des 28 lettres, seules et attachées. Calculés sur la ligne médiane des lettres de Noto Naskh Arabic, points de passage choisis à la main.',
          licence: 'Propriété du projet Alif',
        },
        sounds: {
          title: 'Sons des réponses',
          by: 'Équipe Alif',
          detail: 'Quatre petits bruits doux fabriqués par un programme : aucune note, aucune mélodie, aucune musique.',
          licence: 'Propriété du projet Alif',
        },
        drawings: {
          title: 'Nour et les décors',
          by: 'Équipe Alif',
          detail: 'Nour la lanterne, les motifs géométriques et les icônes sont dessinés dans le code de l’app : aucun être vivant, aucun visage.',
          licence: 'Propriété du projet Alif',
        },
        appIcons: {
          title: 'Icône de l’app et écran de démarrage',
          by: 'Équipe Alif',
          detail: 'Nour la lanterne sur un ciel de nuit à étoiles géométriques, dessinée dans le code de l’app : aucun être vivant, aucun visage, aucun texte.',
          licence: 'Propriété du projet Alif',
        },
        curriculum: {
          title: 'Programme et exercices',
          by: 'Équipe Alif',
          detail: 'Ordre des leçons, prononciation et règles de lecture : à faire valider par un enseignant.',
          licence: 'Propriété du projet Alif',
        },
      },
      softwareLead: (n: number) => `Alif est construit avec ${n} bibliothèques libres. Merci à leurs auteurs.`,
      packageGroup: (first: string, others: number) => `${first} et ${others} autre${others > 1 ? 's' : ''}`,
      version: (v: string) => `Alif, version ${v}`,
    },
    // A52: privacy policy, shown in the parent area and copied to docs/CONFIDENTIALITE.md
    // (the text given to the App Store and Google Play). Facts checked by tests/store-compliance.test.ts.
    privacyPolicy: {
      title: 'Confidentialité',
      back: 'Retour',
      updated: 'Mise à jour : 22 décembre 2026',
      lead: 'Alif est faite pour les enfants. Elle ne collecte aucune donnée : rien n’est envoyé sur internet, ni à nous ni à personne.',
      sections: [
        {
          title: 'Ce que nous recevons',
          body: 'Rien. Alif n’a ni compte, ni serveur, ni publicité, ni traceur, ni outil de mesure d’audience. Elle fonctionne entièrement sans internet.',
        },
        {
          title: 'Ce qui reste sur ce téléphone',
          body: 'Le prénom et le niveau de chaque enfant, sa progression (lettres apprises, leçons, séries, trésors) et vos réglages. Ces informations servent seulement à adapter les leçons. Elles restent sur l’appareil.',
        },
        {
          title: 'Le micro',
          body: 'Le micro sert uniquement aux exercices où l’enfant répète une lettre, et seulement si vous l’autorisez. La voix est gardée un instant sur le téléphone pour que l’enfant puisse se réécouter, puis remplacée. Elle n’est jamais envoyée ni analysée ailleurs.',
        },
        {
          title: 'Le rappel',
          body: 'Le rappel du jour, si vous l’activez, est programmé sur le téléphone lui-même. Aucun serveur ne l’envoie.',
        },
        {
          title: 'Sauvegardes',
          body: 'Sur Android, la sauvegarde automatique dans le cloud est désactivée pour Alif. Sur iPhone et iPad, la sauvegarde de l’appareil que vous avez choisie (iCloud ou ordinateur) peut contenir la progression, comme pour toute app.',
        },
        {
          title: 'Effacer les données',
          body: 'Dans l’espace parents, vous pouvez supprimer le profil d’un enfant. Désinstaller Alif efface toutes ses données du téléphone.',
        },
        {
          title: 'Liens, achats et partage',
          body: 'Alif ne contient aucun lien vers internet, aucun achat et aucun bouton de partage. Les réglages sont protégés par une porte parentale.',
        },
        {
          title: 'Nous écrire',
          body: 'Pour toute question, écrivez à l’adresse de contact indiquée sur la page d’Alif dans l’App Store ou sur Google Play.',
        },
      ],
    },
    reminder: {
      title: 'Rappel quotidien',
      lead: 'Une notification pour vous, parent, à l’heure choisie. Jamais pour l’enfant.',
      toggle: 'Rappel activé',
      time: 'Heure du rappel',
      earlier: '15 minutes plus tôt',
      later: '15 minutes plus tard',
      denied: 'Les notifications sont refusées pour Alif : autorisez-les dans les réglages du téléphone, puis réactivez le rappel.',
      unsupported: 'Les rappels fonctionnent seulement dans l’application sur téléphone.',
      scheduled: (t: string) => `Rappel tous les jours à ${t}.`,
      channel: 'Rappel pour les parents',
      notifTitle: 'Alif',
      notifBody: (names: string) => `C’est un bon moment pour une petite leçon avec ${names} et Nour.`,
      notifBodyNone: 'C’est un bon moment pour une petite leçon avec Nour.',
      and: 'et',
    },
    // A31: progress and weekly report. Advice texts are pedagogical content « à valider ».
    report: {
      open: 'Progrès et rapport de la semaine',
      openShort: 'Progrès et rapport',
      title: (name: string) => `Progrès de ${name}`,
      back: 'Retour',
      weeks: { this: 'Cette semaine', last: 'Semaine dernière' },
      weekChoice: 'Semaine affichée',
      range: (fromDay: number, fromMonth: string, toDay: number, toMonth: string) =>
        fromMonth === toMonth
          ? `Du lundi ${fromDay} au dimanche ${toDay} ${toMonth}`
          : `Du lundi ${fromDay} ${fromMonth} au dimanche ${toDay} ${toMonth}`,
      months: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'] as readonly string[],
      weekTitle: 'La semaine',
      lessons: 'Leçons',
      time: 'Temps',
      accuracy: 'Bonnes réponses',
      none: '—',
      duration: (min: number) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')}`),
      dayLetters: ['L', 'M', 'M', 'J', 'V', 'S', 'D'] as readonly string[],
      dayNames: ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'] as readonly string[],
      dayA11y: (name: string, lessons: number, time: string, paused: boolean) =>
        paused && lessons === 0
          ? `${name} : pause`
          : lessons === 0
            ? `${name} : pas de leçon`
            : `${name} : ${lessons} leçon${lessons > 1 ? 's' : ''}, ${time}`,
      pause: 'pause',
      activeDays: (n: number) => `${n} jour${n > 1 ? 's' : ''} de lecture sur 7`,
      previous: (lessons: number, time: string) =>
        lessons === 0 ? 'Semaine précédente : pas de leçon' : `Semaine précédente : ${lessons} leçon${lessons > 1 ? 's' : ''}, ${time}`,
      worked: (n: number) => (n === 0 ? 'Aucune lettre travaillée' : `${n} lettre${n > 1 ? 's' : ''} travaillée${n > 1 ? 's' : ''} :`),
      adviceTitle: 'Conseil de la semaine',
      lettersTitle: 'Les 28 lettres',
      lettersLead: (mastered: number, learning: number) =>
        `${mastered} maîtrisée${mastered > 1 ? 's' : ''} · ${learning} en cours. Touchez une lettre pour le détail.`,
      status: { mastered: 'Maîtrisée', learning: 'En cours', notYet: 'Pas encore vue' },
      skills: { recognize: 'Reconnaître la lettre', sound: 'Associer le son', trace: 'L’écrire au doigt', forms: 'Ses formes attachées' },
      skillA11y: (skill: string, percent: number, mastered: boolean) => `${skill} : ${mastered ? 'maîtrisé' : `${percent} %`}`,
      skillMastered: 'Maîtrisé',
      skillHint: 'Estimation de l’application, mise à jour à chaque réponse. Barre pleine : maîtrisé.',
      lastSeen: (days: number) =>
        days <= 0 ? 'Travaillée aujourd’hui' : days === 1 ? 'Travaillée hier' : `Travaillée il y a ${days} jours`,
      notStarted: 'Pas encore rencontrée dans les leçons.',
      letterA11y: (name: string, status: string) => `${name}, ${status}`,
      confusionsTitle: 'Lettres qui se mélangent',
      confusionsLead: 'Elles reviennent plus souvent dans les révisions, jusqu’à ce que la différence soit claire.',
      confusionCount: (n: number) => `${n} fois`,
      confusionA11y: (a: string, b: string, n: number, settled: boolean) =>
        `${a} et ${b}, mélangées ${n} fois, ${settled ? 'c’est réglé' : 'à travailler'}`,
      settled: 'Réglé',
      active: 'À travailler',
      noConfusion: 'Aucune confusion pour l’instant.',
      privacy: 'Calculé sur ce téléphone. Rien n’est envoyé sur internet.',
      dots: (n: number, position: 'none' | 'above' | 'below') =>
        n === 0 ? 'aucun point' : `${n} point${n > 1 ? 's' : ''} ${position === 'below' ? 'en dessous' : 'au-dessus'}`,
      advice: {
        start: 'Asseyez-vous à côté de votre enfant pour sa première leçon : 3 minutes suffisent. Ensuite, laissez-le toucher seul, Nour lui montre quoi faire.',
        comeBack: 'Pas de leçon cette semaine. Choisissez un moment fixe de la journée (après le goûter, avant le coucher) : une leçon de 3 minutes suffit pour reprendre l’habitude.',
        confusionDots: (a: string, b: string, dotsA: string, dotsB: string) =>
          `${a} et ${b} se mélangent encore. Écrivez-les côte à côte sur une feuille et comptez les points ensemble : ${a} a ${dotsA}, ${b} a ${dotsB}.`,
        confusionShape: (a: string, b: string) =>
          `${a} et ${b} se mélangent encore. Écrivez-les côte à côte sur une feuille et cherchez ensemble ce qui change dans leur forme.`,
        regular: (n: number) =>
          `${n === 1 ? 'Une seule journée' : `${n} journées`} de lecture cette semaine. Quelques minutes chaque jour valent mieux qu’une longue séance : les lettres reviennent alors au bon moment dans les révisions.`,
        trace: (letter: string) =>
          `Écrire aide à retenir. Faites tracer ${letter} du doigt dans l’air, dans le sable ou sur une feuille, en commençant comme Nour le montre et en ajoutant les points à la fin.`,
        slowDown: 'Beaucoup d’hésitations cette semaine. Refaites ensemble une leçon déjà réussie (touchez-la sur le chemin) : réussir redonne confiance avant d’avancer.',
        review: (n: number) =>
          `${n} révisions attendent votre enfant. Proposez-lui le bouton aux flèches en haut du chemin : la révision du jour est courte et choisie pour lui.`,
        goalUp: (goal: number) =>
          `Belle régularité et de bonnes réponses ! Si votre enfant en redemande, vous pouvez passer son objectif à ${goal} leçons par jour (dans son profil).`,
        praise: 'Belle semaine ! Demandez à votre enfant de vous montrer une lettre qu’il connaît : l’expliquer à quelqu’un aide à la retenir.',
      },
    },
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
    speakerHint: 'Touche-le pour entendre la lettre.',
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
  // A40c — how a syllable is written in Latin letters on the Grands' reading cards (« bi »,
  // « kou »). French-friendly transcription, same as the letter names. « À valider ».
  vowels: {
    // A40d: tanwin « ane, ine, oune » (not « an, in », which French reads as nasal sounds).
    // A40e: madd « baa, bii, bouu » (the vowel written twice: the sound lasts twice as long).
    sounds: {
      fatha: 'a', kasra: 'i', damma: 'ou', fathatan: 'ane', kasratan: 'ine', dammatan: 'oune',
      'madd-alif': 'aa', 'madd-ya': 'ii', 'madd-waw': 'ouu',
      // A40f: the vowel BEFORE the letter (« ab, ib, oub », core/syllables.ts syllableLatin).
      'sukun-fatha': 'a', 'sukun-kasra': 'i', 'sukun-damma': 'ou',
      // A40g: the letter doubled between two vowels (« abba, ibbi, oubbou »).
      'shadda-fatha': 'a', 'shadda-kasra': 'i', 'shadda-damma': 'ou',
    } as Record<Mark, string>,
    consonants: {
      alif: '', ba: 'b', ta: 't', tha: 'th', jim: 'j', ha: 'ḥ', kha: 'kh', dal: 'd', dhal: 'dh', ra: 'r',
      zay: 'z', sin: 's', shin: 'sh', sad: 'ṣ', dad: 'ḍ', taa: 'ṭ', zaa: 'ẓ', ayn: 'ʿ', ghayn: 'gh', fa: 'f',
      qaf: 'q', kaf: 'k', lam: 'l', mim: 'm', nun: 'n', haa: 'h', waw: 'w', ya: 'y',
    } as Record<string, string>,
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
      tanwinMix: 'Les trois tanwins ensemble',
      maddAlif: 'Le son long avec alif',
      maddYa: 'Le son long avec ya',
      maddWaw: 'Le son long avec waw',
      maddMix: 'Les trois sons longs ensemble',
      // A40f: « ab », « ib », « oub »
      sukunFatha: 'Le soukoun après «\u00A0a\u00A0»',
      sukunKasra: 'Le soukoun après «\u00A0i\u00A0»',
      sukunDamma: 'Le soukoun après «\u00A0ou\u00A0»',
      sukunMix: 'Les syllabes fermées ensemble',
      // A40g: « abba », « ibbi », « oubbou »
      shaddaFatha: 'La chadda avec «\u00A0a\u00A0»',
      shaddaKasra: 'La chadda avec «\u00A0i\u00A0»',
      shaddaDamma: 'La chadda avec «\u00A0ou\u00A0»',
      shaddaMix: 'Les lettres doublées ensemble',
    },

    /** Unit title built from letter names: « Alif · Ba ». */
    lettersTitle: (names: readonly string[]) => names.join(' · '),
    /** A41: « Sourate Al-Fātiḥah » (Latin name from the official list). */
    surahUnit: (name: string) => `Sourate ${name}`,

    lessons: {
      learn: (name: string) => `Découvre ${name}`,
      forms: (name: string) => `Les formes de ${name}`,
      practice: 'Entraînement',
      review: 'Révision',
      familyReview: (names: readonly string[]) => `Ne pas confondre : ${names.join(', ')}`,
      assemble: (n: number) => `J’assemble ${n}`,
      // A40b — one lesson per opening, titled with its letters: « Alif Lam Mim »
      opening: (names: readonly string[]) => names.join(' '),
      // A40c: « La fatha · Alif à Kha », « Les 3 voyelles · Alif à Sad »
      vowel: (vowel: string, from: string, to: string) => `${vowel} · ${from} à ${to}`,
      vowelMix: (from: string, to: string) => `Les 3 voyelles · ${from} à ${to}`,
      // A40d: « Les 3 tanwins · Alif à Sad »
      tanwinMix: (from: string, to: string) => `Les 3 tanwins · ${from} à ${to}`,
      // A40e: « Les 3 sons longs · Ba à Sad »
      maddMix: (from: string, to: string) => `Les 3 sons longs · ${from} à ${to}`,
      // A40f: « Syllabes fermées · Ba à Sad »
      sukunMix: (from: string, to: string) => `Syllabes fermées · ${from} à ${to}`,
      // A40g: « Lettres doublées · Ba à Sad »
      shaddaMix: (from: string, to: string) => `Lettres doublées · ${from} à ${to}`,
      // A41: « Versets 1 et 2 », « Verset 7 », « Toute la sourate »
      verses: (from: number, to: number) => (from === to ? `Verset ${from}` : to === from + 1 ? `Versets ${from} et ${to}` : `Versets ${from} à ${to}`),
      wholeSurah: 'Toute la sourate',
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
        'find-in-word': 'Lettre dans un mot',
        assemble: 'Assembler',
        'discover-opening': 'Découvrir l’ouverture',
        'read-opening': 'Lire l’ouverture',
        'find-opening': 'Retrouver l’ouverture à l’oreille',
        'discover-vowel': 'Découvrir la voyelle',
        'listen-syllable': 'Syllabe entendue → syllabe',
        'read-syllable': 'Lire la syllabe → son',
        hunt: 'Chasse à la lettre',
        'yes-no': 'Oui ou non',
        memory: 'Mémory (paires de lettres)',
        'odd-one-out': 'L’intrus',
        'same-diff': 'Pareil ou différent (oreille)',
        dots: 'Placer les points',
        flash: 'Défi éclair (30 s)',
        repeat: 'Répète après moi (micro)',
        'say-sound': 'Dire le nom de la lettre (micro)',
        match: 'Relier ce qu’on entend à la lettre',
        'name-choice': 'Voir la lettre → choisir son nom',
        'read-verse': 'Lire le verset, mot après mot',
        'order-verse': 'Remettre les mots du verset dans l’ordre',
      },
      contrast: { vowel: 'voyelles', letter: 'lettres' },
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
    'instr.match_sound': 'Quelle lettre entends-tu ?',
    'instr.trace': 'Avec ton doigt, écris la lettre', // + letter name
    'instr.trace_follow': 'Suis les pointillés avec ton doigt.',
    'instr.discover': 'Voici une nouvelle lettre :', // + letter name
    'instr.repeat_after': 'Répète après moi :', // + sound
    'instr.check': 'Appuie sur le gros bouton bleu pour vérifier.',
    'instr.continue': 'Appuie sur le bouton pour continuer.',
    'instr.listen_again': 'Touche le haut-parleur pour écouter encore.',
    'instr.forms': 'Voici les formes de la lettre', // + letter name
    'instr.which_letter': 'Cette forme, c’est quelle lettre ? Touche-la.',
    'instr.letter_in_word': 'Regarde la lettre en couleur. C’est quelle lettre ? Touche-la.',
    // A40b — the « lettres détachées » that open some surahs
    'instr.opening': 'Voici le début d’une sourate. Écoute ses lettres :', // + letter names
    'instr.read_opening': 'Regarde bien. Quelles lettres vois-tu ? Touche la bonne carte.',
    'instr.find_opening': 'Écoute, puis touche le bon début de sourate :', // + letter names
    // A40c — short vowels
    'instr.touch_syllable': 'Touche ce que tu entends :', // + syllable
    'instr.read_syllable': 'Regarde bien la voyelle. Comment ça se lit ? Touche le bon son.',
    // A40a2 — assemble (+ the names of the letters, in reading order)
    'instr.assemble': 'Touche les lettres dans l’ordre, en commençant par la droite :',
    // A41 — reading the Quran (section 9): the child reads aloud, no recitation yet
    'instr.read_verse_guided': 'Lis le verset à voix haute. Touche chaque mot quand tu le lis, en suivant la lumière.',
    'instr.read_verse': 'Lis le verset à voix haute. Touche chaque mot quand tu le lis, en commençant par la droite.',
    'instr.order_verse': 'Remets les mots du verset dans l’ordre, en commençant par la droite.',
    // A61 — games and speaking
    'instr.hunt': 'Touche toutes les lettres', // + letter name
    'instr.yes_no': 'Est-ce que c’est', // + letter name
    'instr.memory': 'Retourne les cartes. Trouve les deux lettres pareilles.',
    'instr.odd': 'Une lettre n’est pas comme les autres. Touche-la.',
    'instr.same_diff': 'Écoute bien. C’est pareil, ou différent ?', // + two sounds
    'instr.dots': 'Mets les points de la lettre', // + letter name
    'instr.flash': 'Défi éclair ! Touche vite la lettre que tu entends.',
    'instr.repeat': 'Répète après moi.', // + sound
    'instr.say_sound': 'Comment s’appelle cette lettre ? Dis son nom à voix haute !',
    'instr.name_choice': 'Regarde la lettre. Écoute les noms, puis choisis le bon.',
    'instr.trace_memory': 'Sans modèle ! Écris de mémoire la lettre', // + letter name
    'instr.match': 'Touche un haut-parleur et écoute. Puis trace un trait avec ton doigt jusqu’à la bonne lettre.',
    'instr.mic': 'Appuie sur le micro et parle.',
    'instr.not_heard': 'Je ne t’ai pas entendu. Appuie sur le micro et parle fort.',
    'instr.too_long': 'Dis juste le nom de la lettre.',
    'instr.same_prompt': 'C’était pareil ?',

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
    'path.opening': 'Le début d’une sourate :', // + letter names (A40b)
    'path.syllables': 'On lit les lettres avec leur voyelle ! Touche le bouton pour commencer.',
    'path.verses': 'On lit le Coran ! Touche le bouton pour commencer.', // A41
    'path.start': 'Touche le bouton pour commencer.',
    'path.parents': 'Ce bouton est pour les grandes personnes.',

    // First lesson tutorial (A16): Nour's light shows where to touch (no hand: rule 10).
    'tuto.hello': 'As-salâmou ʿalaykoum ! Je suis Nour, la lanterne. Je vais t’apprendre à lire.',
    'tuto.touch_light': 'Touche là où la lumière te montre.',
    'tuto.speaker': 'Ce bouton répète la consigne.',
    'tuto.your_turn': 'À toi maintenant !',

    // A21 — the house of letters: said to Petits the first times only (A08).
    'house.touch': 'Touche un trésor pour décorer ta maison.',

    // Vowel names, said when a short-vowel lesson introduces them.
    'vowel.fatha': 'La fatha, le petit trait au-dessus, fait « a ».',
    'vowel.kasra': 'La kasra, le petit trait en dessous, fait « i ».',
    'vowel.damma': 'La damma, le petit waw au-dessus, fait « ou ».',
    // A40d — tanwin names, said when a tanwin lesson introduces them, just before the Arabic
    // syllable: the sound itself is not spelt in French (a voice reads « an » nasal, « ane » as a word).
    'vowel.fathatan': 'Le tanwin fath, deux petits traits au-dessus. Le alif ne se lit pas. Écoute :',
    'vowel.kasratan': 'Le tanwin kasr, deux petits traits en dessous. Écoute :',
    'vowel.dammatan': 'Le tanwin damm, deux petits waws au-dessus. Écoute :',
    // A40e — madd names, said when a madd lesson introduces them, just before the Arabic syllable.
    'vowel.madd-alif': 'Le madd avec alif : une fatha, puis un alif. Le son dure deux temps. Écoute :',
    'vowel.madd-ya': 'Le madd avec ya : une kasra, puis un ya. Le son dure deux temps. Écoute :',
    'vowel.madd-waw': 'Le madd avec waw : une damma, puis un waw. Le son dure deux temps. Écoute :',
    // A40f — sukun, said when a closed-syllable lesson introduces it, just before the Arabic syllable.
    'vowel.sukun-fatha': 'Le soukoun, le petit rond sur la lettre : elle n’a pas de voyelle, on s’arrête dessus. Écoute :',
    'vowel.sukun-kasra': 'Le soukoun, avec une kasra au début. On s’arrête sur la lettre. Écoute :',
    'vowel.sukun-damma': 'Le soukoun, avec une damma au début. On s’arrête sur la lettre. Écoute :',
    // A40g — shadda, said when a shadda lesson introduces it, just before the Arabic syllable.
    'vowel.shadda-fatha': 'La chadda, la petite dent sur la lettre : on lit la lettre deux fois. D’abord on s’arrête dessus, puis on la lit avec sa fatha. Écoute :',
    'vowel.shadda-kasra': 'La chadda, avec une kasra. On lit la lettre deux fois. Écoute :',
    'vowel.shadda-damma': 'La chadda, avec une damma. On lit la lettre deux fois. Écoute :',
  },
} as const;

export type Strings = typeof fr;
export type VoicePhraseId = keyof typeof fr.voice;

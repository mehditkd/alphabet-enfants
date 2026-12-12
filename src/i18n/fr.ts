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
  home: {
    charter: 'Charte visuelle',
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
    'unit.done': 'Bravo, tu as fini cette étape !',
    'goal.done': 'Tu as atteint ton objectif du jour !',
    'streak.kept': 'Nour brille encore plus fort aujourd’hui !',
    'reward.new_pattern': 'Tu as gagné un nouveau motif pour ta maison des lettres !',
    'reward.new_lantern': 'Tu as gagné une nouvelle lanterne !',
    'welcome.back': 'Te revoilà ! On continue ?',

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

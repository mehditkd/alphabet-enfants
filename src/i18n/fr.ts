// Every French string shown or spoken in the app lives here (CLAUDE.md rule 8),
// so other languages can be added later with the same keys.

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
} as const;

export type Strings = typeof fr;

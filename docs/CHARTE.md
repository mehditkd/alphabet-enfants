# Charte visuelle d'Alif (A01)

Ambiance : une soirée chaleureuse éclairée par une lanterne (Nour). Décor uniquement géométrique : aucun être vivant, aucun visage, aucune musique.

## Couleurs (`src/components/theme.ts`)
| Rôle | Couleur | Usage |
|---|---|---|
| Fond | sable `#FBF3E2`, cartes `#FFFCF5` | toutes les pages |
| Encre | indigo nuit `#22234F` | texte, lettres arabes |
| Action | indigo `#3A3EB0` | « Vérifier », haut-parleur, carte choisie |
| Récompense | or lanterne `#F4B12E` | Nour, étoiles, collection, série |
| Juste | menthe `#1F8353` | bonne réponse, « Continuer » |
| Pas encore | abricot doux `#E8954A` | réponse choisie mais fausse — **jamais de rouge, jamais de croix** ; la bonne réponse est alors montrée calmement |

Les contrastes (WCAG) de chaque paire texte/fond utilisée sont vérifiés par `tests/theme.test.ts`.

## Écritures
- Latin : **Andika** (SIL, OFL), faite pour les lecteurs débutants (a et g simples, lettres bien distinctes).
- Arabe d'apprentissage : **Noto Naskh Arabic** (OFL), Naskh très lisible, toujours bien plus grand que le latin, interligne × 1,7 pour les points.
- Coran : police officielle KFGQPC (`fonts.quran`), texte uniquement depuis `getVerse()`.

## Composants (`src/components/`)
- `BigButton` : gros bouton 3D qui « s'enfonce » (64 dp, 80 dp pour les Petits), variantes `primary`, `success`, `gold`, `secondary`, état désactivé.
- `AnswerCard` : carte-réponse (lettre en grand) avec états `idle`, `selected`, `correct` (coche + petit rebond), `notYet` (abricot + léger balancement), `revealed`, `dimmed`.
- `ProgressBar` : barre de leçon animée, verte ou dorée (série).
- `SpeakerButton` : bouton rond « réécouter la consigne », ondes animées pendant la parole, halo qui invite à toucher.
- `AppText`, `ArabicText`, `Icon` (haut-parleur, coche, étoile à 8 branches, cadenas, flèche, point), `Screen`, vibrations légères (`haptics.ts`).
- Toutes les animations respectent le réglage « réduire les animations » du téléphone.

Démonstration jouable : écran `/charte` (lien en bas de l'accueil provisoire).

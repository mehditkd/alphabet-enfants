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
| Unités du chemin (A09a) | indigo `#3A3EB0`, canard `#1D6E7A`, prune `#8A3C8F`, argile `#B5482A`, océan `#1F64A6`, à tour de rôle | bandeau et leçons de chaque unité (texte blanc) |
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
- Chemin (A09a) : `PathNode` (leçon ronde épaisse qui s'enfonce, reflet, anneau de progression de l'unité et étiquette « Commencer » qui rebondit sur la leçon à faire), `UnitBanner` (bandeau d'unité coloré à motif d'étoiles, lettres de l'unité, barre de progression), `PathDecor` (motifs géométriques dans les virages du chemin : étoile à 8 branches, arc, rosace à 12 branches, carreau). Nour vole d'une leçon à la suivante quand l'enfant avance.
- Toutes les animations respectent le réglage « réduire les animations » du téléphone.

Démonstration jouable : écran `/charte` (lien en bas de l'accueil provisoire).

## Nour la lanterne (A02, `src/components/Nour.tsx`, règles dans `src/core/nour.ts`)

Lanterne orientale en SVG, **sans visage** (ni yeux, ni bouche — vérifié par un test) : seules la lumière et le mouvement expriment quelque chose. Elle se balance depuis son anneau.

- **Humeurs** (`mood`) : `idle` (balancement lent, flamme qui respire) · `success` (petit saut, éclat de lumière, 0,9 s) · `gentle` (« pas encore » : balancement calme, la flamme baisse un peu puis revient, 1,4 s — jamais triste, jamais de secousse) · `celebrate` (sauts, rayons qui tournent, étoiles à huit branches qui montent ; tourne en boucle tant qu'elle est affichée). `success` et `gentle` reviennent seules à `idle` (`onMoodEnd`) ; `playKey` rejoue la même humeur.
- **Série** (`streak`, en jours, ou `level` 0–4) : seuils 0 · 1 · 3 · 7 · 14 jours. Chaque niveau agrandit le halo et la flamme et allume une des 4 perles du socle ; dès 3 jours l'étoile de la vitre devient dorée ; à 14 jours des rayons doux l'entourent. À 0 jour, Nour est quand même allumée (pas de culpabilisation).
- **Couleur** (`color`) : la lanterne choisie dans le profil de l'enfant (or, indigo, menthe, abricot, ciel, rose). La flamme et le halo restent dorés pour tous : c'est la lumière de Nour.
- **Réduire les animations** : aucune boucle ni mouvement ; l'humeur n'est rendue que par la lumière.
- Le composant est purement visuel : la voix (`voice`) et la vibration (`successHaptic`, `gentleHaptic`) sont jouées par l'écran.
- Démo : écran `/charte`, section « Nour la lanterne » (boutons d'humeur, série +/−, 5 niveaux, 6 couleurs).

## Icône et écran de démarrage (A50, `src/core/brand.ts`)

- Icône : Nour la lanterne dorée allumée (mêmes tracés que le composant, `NOUR_PATHS`), halo doré, 12 rayons, sur un ciel indigo (`primary` au centre → `ink` aux bords) avec un treillis d'étoiles à huit branches très léger. Aucun texte.
- Android : fond (ciel + treillis) et premier plan (lanterne dans le cercle sûr de 66 %) séparés ; icône à thème d'Android 13 en une seule couleur (blanc).
- Écran de démarrage natif : la lanterne sur la nuit `#22234F` (`expo-splash-screen`, image 200 dp). Dans l'app, `LaunchLight` reprend exactement la même image puis la lanterne grandit (×1,14) pendant que la nuit s'efface vers le chemin (≈ 0,7 s ; simple fondu de 0,2 s avec « Réduire les animations »).
- Régénérer : `UPDATE_ICONS=1 npx vitest run tests/brand.test.ts` puis `node scripts/make-icons.mjs`. Aperçu : `docs/icon-a50.png`.

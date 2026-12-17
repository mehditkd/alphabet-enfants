# Sources des données

Toute donnée ajoutée (texte, audio, police, image, modèles de tracé) figure ici avec origine, licence, date et empreinte SHA-256.

## Texte coranique — Hafs
- Complexe du Roi Fahd (KFGQPC), Uthmanic Hafs data v18, via le dépôt GitHub `thetruetruth/quran-data-kfgqpc` (commit `281dbbe8eed1370daa5a023b6cd81655cbfd6473`).
- Fichier : `data/source/kfgqpc-hafs-v18/hafsData_v18.json`, SHA-256 `5d8bb91726e482839d0057633cb1973031e4d706fa9604eea5e08892f20ba140`. Police : `assets/fonts/UthmanicHafs18.ttf`.
- Conditions d'usage à faire confirmer par Mehdi avant publication.

## Voix
- V1 : voix de synthèse du téléphone (expo-speech). À remplacer par des enregistrements d'un enseignant (liste dans `docs/RECORDING-LIST.md`).

## Polices (A01, 2026-12-12)
Copiées sans modification depuis les paquets npm `@expo-google-fonts/andika@0.4.1` et `@expo-google-fonts/noto-naskh-arabic@0.4.5` (redistribution des fichiers Google Fonts). Licence : **SIL Open Font License 1.1** (texte joint dans `assets/fonts/OFL-*.txt`), usage commercial et intégration dans une app autorisés ; ne pas vendre la police seule ; « Andika » et « SIL » sont des noms réservés (ne pas renommer une version modifiée).
- Andika (SIL International) — texte latin, conçue pour les enfants qui apprennent à lire.
  - `assets/fonts/Andika_400Regular.ttf` SHA-256 `0d9b1673be9264d5605b65c05aeef25b69934dbcf7f60141e5d67a35f10a9f5a`
  - `assets/fonts/Andika_700Bold.ttf` SHA-256 `a861f699d41da5b304141f53ad145cc4a108be1a27a59faeab1b656551dc2d59`
- Noto Naskh Arabic (The Noto Project Authors) — lettres et mots arabes d'apprentissage (pas le texte coranique, qui garde la police KFGQPC).
  - `assets/fonts/NotoNaskhArabic_400Regular.ttf` SHA-256 `706b4580c025f6c75ec1c06013e17f00a23ec1780091b77a5a5b339469bda94d`
  - `assets/fonts/NotoNaskhArabic_700Bold.ttf` SHA-256 `35418f91100645a36e4d72d75866b61c5da14dc5ebbade64db434d2c9e76234c`
- Empreintes vérifiées par `tests/theme.test.ts`.

## Modèles de tracé (A13, 2026-12-12)
- `assets/strokes/isolated.json` : traits des 28 lettres en forme isolée (ordre, sens, points), SHA-256 `9d8371e2350679777c22ca07ecc84a7325835a9c70b1f886ffa8ff0b30f0067e`.
- Origine : coordonnées produites par l'équipe. Méthode : chaque lettre de Noto Naskh Arabic a été dessinée en image (Pillow), réduite à son squelette (scikit-image `skeletonize`) ; pour chaque trait, l'équipe a choisi à la main les points de passage, l'ordre et le sens d'écriture, puis le tracé suit le squelette entre ces points (plus court chemin) et est simplifié (Douglas-Peucker) ; les points sont les centres des points de la lettre. Résultat vérifié visuellement avec `scripts/preview-strokes.mjs`.
- Licence : données propres au projet. Compatible avec l'OFL 1.1 de Noto Naskh Arabic : le fichier ne contient ni contours ni glyphes de la police, seulement une ligne médiane simplifiée (quelques dizaines de points par lettre) de la forme des lettres, qui n'est pas protégée en elle-même ; la police n'est ni modifiée ni redistribuée par ce fichier.
- `docs/strokes-isolated.png` : capture générée par `scripts/preview-strokes.mjs` (modèles par-dessus le rendu de la police Noto Naskh Arabic, OFL 1.1, rendu d'image autorisé par la licence).
- Statut : **à valider** (ordre et sens des traits) par Mehdi.
- Empreinte vérifiée par `tests/strokes.test.ts`.

## Modèles de tracé des formes attachées (A13b, 2026-12-12)
- `assets/strokes/initial.json` (22 lettres) SHA-256 `23d70a1048b7dd99995797d304c0167e2cf134bdd3ba35b3a10bf5254a3541ea`
- `assets/strokes/medial.json` (22 lettres) SHA-256 `cd71dc8c9d031b7301fdccc7ab5d333856fa134c1fdf2ea383f3ae86cf702921`
- `assets/strokes/final.json` (28 lettres) SHA-256 `4d57180753f7ee66649b254430bb9aab25eb7f4ba78b07a4b587ac3a4a81aa4a`
- Origine : coordonnées produites par l'équipe, **reproductibles** avec `python3 scripts/make-joined-strokes.py` (Pillow avec libraqm, numpy, scipy, scikit-image, networkx). Même méthode qu'A13 : chaque forme attachée de Noto Naskh Arabic (choisie par le moteur de mise en forme grâce au caractère de liaison invisible ZWJ) est dessinée en image, réduite à son squelette ; l'équipe a fixé à la main, dans le script, les points de passage qui donnent l'ordre et le sens de chaque trait ; le tracé suit le squelette entre ces points et est simplifié (Douglas-Peucker) ; les points sont les centres des points de la lettre.
- Licence : données propres au projet, même raisonnement qu'A13 (aucun contour ni glyphe de la police, seulement une ligne médiane simplifiée ; police OFL 1.1 ni modifiée ni redistribuée par ces fichiers).
- `docs/strokes-initial.png`, `docs/strokes-medial.png`, `docs/strokes-final.png` : captures générées par `scripts/preview-strokes.mjs` (modèles par-dessus le rendu de Noto Naskh Arabic, OFL 1.1).
- Statut : **à valider** (ordre et sens des traits) par Mehdi, voir `docs/A-VALIDER.md` section A13b.
- Empreintes vérifiées par `tests/strokes-joined.test.ts`.

## Sons de réponse (A08)
- Création originale du projet, générée par `scripts/make-sounds.py` (bruit filtré à enveloppe courte, graine fixe, résultat identique à chaque exécution). **Aucune note, mélodie, carillon ni cloche** (choix de Mehdi, manhaj). Licence : propriété du projet.
- `assets/sounds/correct.wav` (bonne réponse, 240 ms) SHA-256 `8e89e7bfb4f746afe4f8c2aa0eb2da2c8811e7625afcdb3befee6f2ec7435946`
- `assets/sounds/wrong.wav` (pas encore, 180 ms) SHA-256 `3d44b69b15126932eb3b75ca976cf24009974926975711b187ecd9a05cb648c2`
- `assets/sounds/complete.wav` (fin de leçon, 950 ms) SHA-256 `1f3327b697b615c0bd8a7647635a7dc106250775f089d5887c3684e7467de450`
- `assets/sounds/streak.wav` (série de bonnes réponses, 350 ms) SHA-256 `1fb38cd4d68609d12dee63e7ac7bbc2e63e230f604cad679aeb0cfe81466bdc6`

## Voix enregistrées (A08)
- `assets/voice/ar/name/<lettre>.mp3` : les 28 **noms** des lettres (أَلِف بَاء تَاء …), **voix de Mehdi**, enregistrés le 2026-12-12 sur iPhone (Dictaphone). Propriété du projet. (Jusqu'au 17/12 ils étaient pris à tort pour les sons : « Quel son fait Alif ? » répondait « alif ».)
- `assets/voice/ar/sound/<lettre>.mp3` (A62) : les 28 **sons** avec fatha (أَ بَ تَ …), découpés dans ces noms par `scripts/derive-letter-sounds.py` (début du nom jusqu'à la fin du premier « a », voyelle courte, fondu). Pour جِيم سِين شِين مِيم نُون (pas de « a » dans le nom) : la consonne du nom + le « a » d'un autre nom de Mehdi (ي, ز, ب, د) — **à valider à l'oreille**, à réenregistrer si besoin (liste dans RECORDING-LIST.md). Aucune source extérieure.
- Traitement : découpage automatique sur les silences (début du son retrouvé jusqu’au bruit de fond, pour garder les attaques douces comme ث ف ح ه, sans silence inutile), fondu 5 ms ; puis voix améliorée : passe-haut 90 Hz, débruitage, chaleur (+2 dB à 200 Hz), présence (+3,5 dB à 3,5 kHz), adoucissement des sifflantes, compression douce, très légère ambiance, normalisation −15 LUFS ; MP3 128 kb/s mono. Associés aux ids `ar.syl.<lettre>.fatha` dans `src/voice/recordings.ts`.
- **À vérifier par Mehdi** : écouter chaque lettre dans l'app (découpage automatique, l'ordre suppose la liste 1 à 28 lue dans l'ordre). Les noms des lettres (`ar.name.*`) ne sont pas encore enregistrés : l'app joue le son de la lettre à la place.

## Logiciels libres et écran « Crédits et sources » (A32, 2026-12-13)
- L'espace parents affiche toutes les sources ci-dessus (`src/core/credits.ts`, textes dans `fr.parents.credits`) avec les empreintes, vérifiées par `tests/credits.test.ts` contre les fichiers et contre ce document. Tout fichier ajouté dans `assets/` doit y être crédité (le test échoue sinon).
- Bibliothèques utilisées par l'app (dépendances de `package.json`), toutes sous licence **MIT** : nom, version et texte complet de la licence copiés depuis `node_modules/<paquet>/LICENSE` dans `src/core/licenses.generated.ts` par `node scripts/make-licenses.mjs` (`--check` pour vérifier ; le test échoue si le fichier n'est plus à jour). `expo-router` est publié sans fichier LICENSE : licence MIT d'après son `package.json`, texte commun du dépôt Expo (celui du paquet `expo`).
- Les textes OFL 1.1 des polices sont aussi copiés dans ce fichier pour être lisibles sans internet.

## Icône de l'app et écran de démarrage (A50, 2026-12-14)
- Création originale du projet (remplace les icônes provisoires du modèle Expo) : Nour la lanterne (mêmes tracés que le composant animé, `NOUR_PATHS` dans `src/core/nour.ts`) sur un ciel indigo de nuit à étoiles géométriques à huit branches. Aucun être vivant, aucun visage, aucun texte. Licence : propriété du projet.
- Sources SVG écrites par `src/core/brand.ts` dans `assets/brand/` (`UPDATE_ICONS=1 npx vitest run tests/brand.test.ts`), rendues en PNG par `node scripts/make-icons.mjs` (Chromium de Playwright + Pillow, outils de développement seulement) ; `assets/brand/manifest.json` dit de quelle source vient chaque PNG (vérifié par le test).
- `assets/icon.png` (1024 px, opaque, iOS) SHA-256 `174bad870c83b78e7b422e96e466a20f0cf4844c57153abdba782480d20fba2a`
- `assets/splash-icon.png` (1024 px, transparent, sur fond `#22234F`) SHA-256 `1ce88a683239a34edf8e340f961ff587f14cb4c21e63b2e24daf4bb20cc0b53f`
- `assets/favicon.png` (48 px, web) SHA-256 `2dc218149daf6061dea9989bd554f18e9fd20dae21ee0db3f4d660dddc713127`
- `assets/android-icon-background.png` (1024 px, ciel) SHA-256 `3febbec549c34742301aef7b83f2e7b86bd2a46d104e2bf763f35def98368e86`
- `assets/android-icon-foreground.png` (1024 px, lanterne dans le cercle sûr de 66 %) SHA-256 `9efc0792a129c63f6ba1d6e40ec6e503847956bcd8c3f33e63fa8ca7ea84b87b`
- `assets/android-icon-monochrome.png` (1024 px, icône à thème d'Android 13+) SHA-256 `9b8ae405c39a789a6b633e9c9b7ce49af5cd853e4cd23a3ae4311f981c229fdf`

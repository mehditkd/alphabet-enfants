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
- `assets/voice/ar/<lettre>.mp3` : les 28 sons des lettres avec fatha (أَ بَ تَ …), **voix de Mehdi**, enregistrés le 2026-12-12 sur iPhone (Dictaphone). Propriété du projet.
- Traitement : découpage automatique sur les silences (début du son retrouvé jusqu’au bruit de fond, pour garder les attaques douces comme ث ف ح ه, sans silence inutile), fondu 5 ms ; puis voix améliorée : passe-haut 90 Hz, débruitage, chaleur (+2 dB à 200 Hz), présence (+3,5 dB à 3,5 kHz), adoucissement des sifflantes, compression douce, très légère ambiance, normalisation −15 LUFS ; MP3 128 kb/s mono. Associés aux ids `ar.syl.<lettre>.fatha` dans `src/voice/recordings.ts`.
- **À vérifier par Mehdi** : écouter chaque lettre dans l'app (découpage automatique, l'ordre suppose la liste 1 à 28 lue dans l'ordre). Les noms des lettres (`ar.name.*`) ne sont pas encore enregistrés : l'app joue le son de la lettre à la place.

## Logiciels libres et écran « Crédits et sources » (A32, 2026-12-13)
- L'espace parents affiche toutes les sources ci-dessus (`src/core/credits.ts`, textes dans `fr.parents.credits`) avec les empreintes, vérifiées par `tests/credits.test.ts` contre les fichiers et contre ce document. Tout fichier ajouté dans `assets/` doit y être crédité (le test échoue sinon).
- Bibliothèques utilisées par l'app (dépendances de `package.json`), toutes sous licence **MIT** : nom, version et texte complet de la licence copiés depuis `node_modules/<paquet>/LICENSE` dans `src/core/licenses.generated.ts` par `node scripts/make-licenses.mjs` (`--check` pour vérifier ; le test échoue si le fichier n'est plus à jour). `expo-router` est publié sans fichier LICENSE : licence MIT d'après son `package.json`, texte commun du dépôt Expo (celui du paquet `expo`).
- Les textes OFL 1.1 des polices sont aussi copiés dans ce fichier pour être lisibles sans internet.
- Icônes et écran de démarrage (`assets/icon.png`, `splash-icon.png`, `favicon.png`, `android-icon-*.png`) : provisoires, issus du modèle de projet Expo (licence MIT du dépôt Expo) ; à remplacer (A50).

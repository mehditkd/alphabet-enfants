# Backlog V1

Règles : prendre la **première tâche `TODO`** dont les dépendances sont `DONE`. La passer en `DOING (agent, date)` dans un commit sur `main` avant de commencer. Une tâche = une branche `task/<id>-<slug>` = une pull request. Statuts : `TODO` · `DOING` · `REVIEW` · `DONE` · `BLOCKED`. Une tâche trop grosse se découpe ici en sous-tâches.

## Socle

| ID | Tâche | Dépend de | Statut |
|---|---|---|---|
| A00 | Projet Expo, 28 lettres (`letters.ts`), maîtrise adaptative (`mastery.ts`), reconnaissance du tracé (`trace.ts`), texte coranique officiel + test d'intégrité | — | DONE |
| A01 | Charte visuelle : couleurs, typographies (latine enfantine + arabe très lisible type Naskh, licence libre), composants de base (gros bouton, carte-réponse, barre de progression, bouton haut-parleur), tout en `src/components/`, sans musique ni être vivant | A00 | DONE |
| A02 | Nour la lanterne (SVG animé, sans visage) : états repos / réussite / erreur douce / célébration / s'illumine selon la série | A01 | DONE (PR #6) |
| A03 | Interface `Voice` (expo-speech en V1, enregistrements plus tard) + file d'attente sans chevauchement ; `docs/RECORDING-LIST.md` | A00 | DONE |
| A04 | Base locale expo-sqlite versionnée : profils enfants, état `Learner` par enfant, leçons terminées, séries, objectifs, réglages ; tests | A00 | DONE |
| A05 | Curriculum en données (`src/core/curriculum.ts`) : sections 1 à 9, unités, leçons, compétences visées, exercices ; sections 1–2 détaillées, 3–9 en squelette ; tout marqué `à valider` ; tests de cohérence | A00 | DONE |
| A06 | Correctif : le nom français de `haa` dans `src/core/letters.ts` contient un « а » cyrillique (« Hа ») → « Ha » ; ajouter un test qui n'autorise que des lettres latines dans `nameFr` | A00 | DONE (PR #7) |
| A07 | Correctif (décision de Mehdi du 2026-12-12) : Nour salue par « As-salâmou ʿalaykoum » au lieu de « Bonjour » dans `src/i18n/fr.ts` (`tuto.hello`), puis régénérer `docs/RECORDING-LIST.md` (`UPDATE_RECORDINGS=1 npx vitest run tests/voice.test.ts`) | A03 | DONE (appliquée à la fusion de la PR #2) |
| A08 | **Prioritaire — retours de Mehdi** (voir journal 19:15) : voix réduite au contenu arabe ; consignes visuelles + consigne orale courte la 1re fois seulement (Petits) ; plus de félicitations parlées ; sons courts bonne/mauvaise réponse (fichiers dans `assets/sounds/`, type choisi par Mehdi, sans musique ni cloche) + Nour + vibration ; meilleure voix disponible ; lecteur de fichiers audio (expo-audio, mode silencieux) prioritaire sur la synthèse | A00 | DONE (PR #10) |
| A09a | **Prioritaire — « trop fade », s'inspirer beaucoup de Duolingo** (Mehdi, 12/12 21:15), découpée par le chef de projet le 12/12 : **chemin vivant** — nœuds 3D épais avec anneau de progression, bannières d'unité colorées et variées, décor géométrique entre les unités, Nour qui suit l'enfant. Partir de la PR #10 (en-têtes, bulle de Nour, combo, tuiles déjà faits). Aucune musique ni être vivant. Vérifier sur téléphone 390 px | A08 | DONE (PR #13) |
| A09b | **Prioritaire — Duolingo, suite** : boutons et cartes qui s'enfoncent au toucher ; transitions rapides entre exercices (glissé) ; petites animations partout (apparition des cartes, rebond de la bonne réponse, secousse douce de l'erreur), « réduire les animations » respecté. Vérifier sur téléphone 390 px | A08 | DONE (PR #14) |
| A09c | **Prioritaire — Duolingo, suite** : écran de début de leçon ; écran de fin qui compte les points (tuiles qui s'animent). A20 garde l'objectif du jour et la série. Vérifier sur téléphone 390 px | A08 | DONE (PR #15) |
| A17 | Petits correctifs signalés par le relecteur (journal 12/12 15:30 et 11:30) : sur `/charte`, boutons − / + qui débordent de la carte à 420 px ; `spin` de Nour animé en `idle` sans rayons ; `MOOD_MOTION.hops` inutilisé ; `/charte` doit passer par `voice` et non `expo-speech` directement (vérifier si encore vrai après A08) | A08 | DONE (PR #16) |
| A18 | Son des lettres instantané au toucher (retour de Mehdi, 13/12) | A08 | DONE (PR #17) |
| A19 | Suivis du relecteur encore ouverts (ajoutés par le chef de projet le 13/12) : (3) toucher un bandeau d'unité hors section 1 ne fait rien (donner un retour clair, ex. « bientôt » visuel, ou désactiver) ; (4) `/programme` et `/charte` accessibles sans porte parentale (les mettre derrière la porte ou les réserver au mode développement) | A10, A30 | DONE (PR #25) |

## Moteur de leçon

| ID | Tâche | Dépend de | Statut |
|---|---|---|---|
| A10 | Écran chemin (carte en zigzag, unités, verrous, prochaine leçon qui pulse) branché sur le curriculum et la maîtrise | A01, A04, A05 | DONE (PR #8) |
| A11 | Moteur de leçon : enchaînement d'exercices, barre de progression, bouton Vérifier/Continuer, retour immédiat (voix, vibration, Nour), erreurs reposées en fin de leçon, enregistrement dans `mastery` | A02, A03, A04, A05 | DONE (PR #9) |
| A12 | Exercices de reconnaissance : découvrir une lettre ; écouter et toucher ; trouver par les points ; associer les formes ; paire lettre/son | A11 | DONE (PR #18) |
| A13 | Modèles de tracé (`assets/strokes/`) des 28 lettres en forme isolée : traits ordonnés et orientés, outil de visualisation pour les vérifier, tests ; puis les formes attachées (sous-tâches) | A00 | DONE (PR #4) |
| A13b | Modèles de tracé des formes attachées (début, milieu, fin) des 28 lettres, même méthode que A13 (squelette de Noto Naskh, outil `scripts/preview-strokes.mjs`), tests | A13 | DONE (PR #11) |
| A14 | Exercice de tracé au doigt (svg + gestes) branché sur `trace.ts` : guide en pointillés, flèche de départ animée, conseil précis, 3 essais puis démonstration | A11, A13 | DONE (PR #19) |
| A15 | Leçon de révision du jour générée par `pickPractice` + entrelacement des confusions | A12 | DONE (PR #20) |
| A16 | Première leçon = tutoriel avec main animée | A12 | DONE (PR #21) |

## Motivation

| ID | Tâche | Dépend de | Statut |
|---|---|---|---|
| A20 | Objectif du jour, série avec pause, sur l'écran de fin de leçon (l'écran lui-même est fait en A09c ; pas de voix de félicitation, décision du 12/12 19:15) | A11, A09c | DONE (PR #22) |
| A21 | Collection de motifs géométriques et lanternes, « maison des lettres » à décorer | A20 | DONE (PR #26) |
| A22 | Célébrations de fin d'unité et de section | A20 | DONE (PR #27) |

## Parents

| ID | Tâche | Dépend de | Statut |
|---|---|---|---|
| A30 | Porte parentale + espace parent : profils, niveau Petits/Grands, objectif, rappel (notification locale) | A04 | DONE (PR #12) |
| A31 | Progrès et rapport hebdomadaire (lettres maîtrisées, confusions, conseil) | A30, A15 | DONE (PR #23) |
| A32 | Écran crédits et sources des données | A30 | DONE (PR #24) |

## Lecture et Coran

| ID | Tâche | Dépend de | Statut |
|---|---|---|---|
| A40 | Sections 2–8 (découpée par le chef de projet le 13/12 en A40a → A40g, une section par PR ; détailler dans `curriculum.ts` les sections en squelette, tout marqué `à valider`, sans inventer de règle de tajwid) | A12, A05 | DONE (A40a → A40g fusionnées) |
| A40a | Section 2 — lettres attachées : exercices de formes début/milieu/fin (reconnaître la lettre dans un mot de lettres, tracer avec les modèles d'A13b) | A12, A14, A13b | DONE (PR #28) |
| A40a2 | Section 2 — exercice « J'assemble » jouable (suivi du relecteur, 14/12) : remettre dans l'ordre, de droite à gauche, les lettres d'une courte chaîne (`S2_COMBOS`, type `assemble` déjà prévu dans `curriculum.ts`), retour immédiat, Petits sans lecture ; tout marqué `à valider` | A40a | DONE (PR #36) |
| A40b | Section 3 — lettres détachées qui ouvrent certaines sourates (ex. début d'Al-Baqarah) : texte pris uniquement par `getVerse()`, jamais tapé | A40a | DONE (PR #31) |
| A40c | Section 4 — voyelles courtes (fatha, kasra, damma) : syllabes à écouter, toucher, lire | A40a | DONE (PR #32) |
| A40d | Section 5 — tanwin | A40c | DONE (PR #33) |
| A40e | Section 6 — voyelles longues (madd naturel seulement) | A40c | DONE (PR #34) |
| A40f | Section 7 — soukoun | A40c | DONE (PR #35) |
| A40g | Section 8 — chadda | A40f | DONE (PR #37) |
| A41 | Section 9 : lire Al-Fatiha et les courtes sourates depuis les données officielles (texte par `getVerse()`, lecture mot à mot, remettre dans l'ordre) — découpée par le chef de projet le 22/12 : l'audio du récitateur passe en A41b | A40a → A40g | DONE (PR #45) |
| A41b | Audio d'un récitateur verset par verset pour la partie 9 (étape « Écoute » avant `read-verse`), source et licence notées dans `DATA-SOURCES.md` | A41 | BLOCKED (choix du récitateur et de sa licence par Mehdi) |

## Finitions

| ID | Tâche | Dépend de | Statut |
|---|---|---|---|
| A50 | Icône, écran de démarrage, nom de l'app (3 propositions pour Mehdi) | A02 | DONE (PR #29) |
| A51 | Accessibilité, performance, test de chaque écran « sans adulte » (checklist dans le journal) | A14, A20 | DONE (PR #30) |
| A52 | Configuration EAS et conformité Kids/Familles (sans build payant sans accord de Mehdi) | A50 | DONE (PR #46) |
| A53 | Recette complète V1 (si A41b est encore bloquée, la recette se fait sans l'audio du récitateur et le note) | toutes sauf A41b | DOING (dev, 2026-12-23) |
| A60 | Progression crescendo (retour de Mehdi 17/12) : la lettre demandée est toujours une lettre déjà apprise (cartes-pièges inconnues autorisées) | — | DONE (PR #38) |
| A61 | Jeux et prononciation (retour de Mehdi 17/12) : répète après moi, dis le son (micro), mode parent, chasse, oui/non, mémory, intrus, pareil/différent, points, défi éclair, rythme des leçons, histoire de Nour, étude reconnaissance | A60 | DONE (PR #39) |
| A62 | Vrais sons des lettres (les 28 enregistrements sont des noms ; sons découpés + 5 assemblés, à valider à l'oreille), exercice parlé honnête (« c'était pareil ? »), gerbe de lumières | A61 | DONE (PR #40) |
| A63 | Nom des lettres au lieu du son (LETTER_VOICE) + jeu « Relie » (entendre → relier à la lettre) | A62 | DONE (PR #41) |
| A64 | Évolutions du 22/12 : mémory lettres seules, Relie au doigt, Mon alphabet, nom de la lettre (name-choice), lettres jumelles, écrire de mémoire, Nour grandit ; guides ENREGISTRER et TESTER-SUR-TELEPHONE | A63 | DONE (PR #42) |
| A65 | Animation de démarrage avec le nom de l'app (lanterne, « Alif » lettre par lettre, toucher pour passer) | A50 | DONE (PR #43) |
| A66 | Menu des parties (choisir sans défiler) + réglage parent « Ouvrir toutes les leçons » | A64 | DONE (PR #44) |
| A67 | Bug signalé au journal (17/12 07:40) : une carte `AnswerCard` qui repasse à « idle » après « notYet » peut devenir invisible sur le web (animation d'entrée rejouée) ; reproduire, corriger la cause (le contournement actuel reste), test | — | DONE (PR #47) |

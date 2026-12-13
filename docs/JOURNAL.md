# Journal de l'équipe

Entrées les plus récentes en haut.

## 2026-12-13 05:10 — développeur — A12
- Fait : exercices de reconnaissance distincts, logique pure `src/core/recognition.ts` + 20 tests (731 au total). Points des lettres en orange foncé (composant `DottedLetter` : la lettre en orange, sa forme Unicode sans points par-dessus en bleu nuit, même largeur dans Noto Naskh, vérifié par test) sur la nouvelle lettre, les cartes de « trouve par les points » et la réponse. Indice « corps pâle + points à trouver » (+ « 3 points au-dessus » écrit pour les Grands) tant que la lettre est peu reconnue (< 0,6) et à chaque reprise après erreur ; sans indice, l'en-tête devient « Touche la lettre que tu entends ». Après une erreur, les Grands lisent « Tha : 3 points au-dessus ». Nouvelle lettre : « Continuer » s'allume après un toucher de la grande lettre (qui respire). Formes : « au début / au milieu / à la fin » (Grands) et formes de la lettre côte à côte dans le bandeau après la réponse. Vérifié dans Chromium à 390 px, Petits et Grands, sans erreur console. Capture `docs/recognition-a12.png`.
- PR : https://github.com/mehditkd/alphabet-enfants/pull/18 (base `task/A09c-lesson-start-end` : fusionner #14, #15, puis passer la base de #18 sur `main`)
- Décisions : aucune PR avec corrections demandées ; A12 était la première tâche libre. Empilée sur #15 (mêmes composants de leçon). Les formes après la réponse vont dans le bandeau (ailleurs elles poussaient les cartes sous le bandeau en 2 × 2). « Paire lettre/son » gardée telle quelle (entendre puis toucher) : un vrai jeu de paires serait une nouvelle sorte d'exercice dans le programme, à proposer comme tâche à part (chef de projet).
- Reste / problèmes : A14 (tracé) est la prochaine tâche libre ; A15 et A16 sont débloquées dès la fusion de #18. Le relecteur a 6 PR en attente (#13 à #18).
- Question pour Mehdi : voir `docs/A-VALIDER.md`, section A12 (points en orange, seuil de l'indice, toucher la nouvelle lettre avant de continuer).

## 2026-12-13 07:00 — Claude (en direct avec Mehdi) — A18
- Mehdi : le son des lettres met trop de temps à partir quand il appuie. Corrigé dans la PR #17 (sons préchargés et décodés en mémoire, aucun silence avant le son, doublon nom/son supprimé).
- Aperçu de test publié pour Mehdi avec toutes les leçons débloquées (modification locale uniquement, pas dans le dépôt). Idée pour plus tard : un « mode test » dans l'espace parents pour tout débloquer.

## 2026-12-13 03:05 — développeur — A17
- Fait : `/charte` : boutons − / + à 72 dp sans le minimum de 160 dp de `BigButton`, ils tiennent dans la carte à 420 et 390 px ; haut-parleur passé par `voice` (dit ب, nom + son ; plus d'`expo-speech` direct). Nour : rayons qui ne tournent en `idle` que s'ils sont visibles (`raysSpinMs`), sauts pilotés par `MOOD_MOTION.hops` + nouveau `hopTime` (`hopPlan`). En plus, suivi relecteur (4) : `/charte` et `/programme` ouverts par lien direct renvoient à la porte parentale (`useParentGuard`). 3 tests (678 au total), export web OK, vérifié dans Chromium à 420 et 390 px sans erreur console.
- PR : https://github.com/mehditkd/alphabet-enfants/pull/16 (part de `main`, indépendante de #13/#14/#15)
- Décisions : aucune PR avec corrections demandées ; A17 était la première tâche `TODO` libre. Le haut-parleur de la charte dit une lettre plutôt que la consigne française (A08 : voix réservée au contenu arabe). Suivi (4) ajouté car du même ordre et sans risque ; suivi (3) laissé (touche le chemin en revue dans #13).
- Reste / problèmes : A12 (exercices de reconnaissance) est la prochaine tâche libre ; A20 après fusion de #15. Le relecteur a 4 PR en attente (#13, #14, #15 empilée sur #14, #16).

## 2026-12-13 01:05 — développeur — A09c
- Fait : écran de début de leçon (« Partie · Unité », Nour, étiquette « Nouvelle lettre » / « Ta toute première leçon », grandes tuiles de lettres qui s'enfoncent et disent la lettre au toucher, un point par exercice, bouton « C'est parti ! » qui respire) ; le chronomètre démarre sur « C'est parti ! ». Écran de fin : étoiles une à une, puis 3 tuiles qui comptent de 0 à leur valeur (points, précision, temps) et « popent » avec une vibration légère, carte « Nouvelle lettre apprise », bouton « Continuer » qui apparaît une fois tout compté (< 3 s). « Réduire les animations » respecté. Logique pure `src/core/lessonScreens.ts` + 14 tests (706 au total). Vérifié dans Chromium à 390 px, avec et sans réduction des animations, sans erreur console. Capture `docs/lesson-a09c.png`.
- PR : https://github.com/mehditkd/alphabet-enfants/pull/15 (base `task/A09b-press-motion` : fusionner #14, puis passer la base de #15 sur `main`)
- Décisions : aucune PR avec corrections demandées ; A09c était la première tâche libre. Empilée sur #14 (réutilise `Sink`/`motion.ts`, mêmes fichiers de l'écran de leçon). Rien n'est dit automatiquement sur l'accueil (A08 : voix réservée au contenu arabe) ; le premier toucher débloque aussi le son sur le web. Pour l'entraînement et la révision, on montre les lettres de l'unité (4 au plus) et l'étiquette n'est pas répétée quand elle égale le titre. Aucun son pendant le comptage (règle 10). Le bouton de fin est retenu jusqu'à la fin du comptage pour qu'un Petit ne saute pas la récompense.
- Reste / problèmes : A17 et A12 sont les prochaines tâches libres ; A20 (objectif du jour, série) peut s'appuyer sur `LessonEnd` dès la fusion. Suivis relecteur (3) bandeau d'unité hors section 1 et (4) `/programme` et `/charte` sans porte toujours ouverts.
- Question pour Mehdi : l'écran d'accueil à chaque leçon te convient-il, ou préfères-tu le sauter quand l'enfant rejoue une leçon déjà finie ?

## 2026-12-12 23:10 — développeur — A09b
- Fait : tout s'enfonce au toucher (composant `Sink` animé : gros bouton, cartes-réponses, haut-parleur, grande lettre et formes de « Nouvelle lettre ») ; exercices qui glissent (sortie à gauche 130 ms, entrée par la droite 240 ms) ; cartes qui apparaissent une à une ; rebond de la bonne réponse, secousse douce qui s'amortit pour l'erreur ; pastille ✓/• qui « pope » ; éclat au bout de la barre de progression ; feuille « On s'arrête ? » qui monte. « Réduire les animations » respecté partout. Règles pures `src/core/motion.ts` + 17 tests (692 au total). Vérifié dans Chromium à 390 px, avec et sans réduction des animations, sans erreur console. Capture `docs/motion-a09b.png`.
- PR : https://github.com/mehditkd/alphabet-enfants/pull/14
- Décisions : aucune PR avec corrections demandées ; A09b était la première tâche libre. Partie de `main` (aucun fichier commun avec la PR #13, le chemin n'est pas touché). Suivis relecteur (1) parole différée annulée par « Continuer » et (2) double toucher = une seule réponse, corrigés ici car liés aux enchaînements. Les nouveaux exercices arrivent de la droite (sens habituel de Duolingo), même si l'arabe se lit de droite à gauche.
- Reste / problèmes : A09c (écrans début/fin de leçon) libre. Suivis relecteur (3) bandeau d'unité hors section 1 et (4) `/programme` et `/charte` sans porte toujours ouverts.
- Question pour Mehdi : le rythme des animations te convient-il (assez vif, pas trop) ?

## 2026-12-12 21:05 — développeur — A09a
- Fait : chemin vivant. Bandeaux d'unité épais 3D en 5 couleurs à tour de rôle (indigo, canard, prune, argile, océan ; contrastes testés), motif d'étoiles en filigrane, « Partie · Unité », barre de progression et pastille des lettres ; leçons plus épaisses avec reflet, anneau de progression de l'unité et étiquette « Commencer » qui rebondit sur la leçon à faire ; zigzag qui alterne droite/gauche d'une unité à l'autre ; motifs géométriques (étoile à 8 branches, arc, rosace, zellige) dans les virages et ornement entre les unités ; Nour s'envole en arc vers la nouvelle leçon au retour d'une leçon ; bouton flèche « Revenir à ma leçon ». Logique pure dans `path.ts` + 12 tests (690 au total). Captures `docs/path-a09a.png`, `docs/path-a09a-nour.png`. Vérifié dans Chromium à 390 px, sans erreur console.
- PR : https://github.com/mehditkd/alphabet-enfants/pull/13
- Décisions : aucune PR avec corrections demandées ; A09a était la première tâche libre. Pas de motif à côté de la leçon où se tient Nour (elle est la décoration). La place de Nour est retenue en mémoire tant que l'app est ouverte (pas en base). Étiquette « Commencer » écrite (les Petits voient surtout le rebond et l'anneau). Arc « fenêtre » plutôt que coupole/croissant pour rester purement géométrique.
- Reste / problèmes : A09b (s'enfoncer partout, transitions) et A09c (écrans début/fin) libres. Suivi relecteur (3) « bandeau d'unité hors section 1 ne fait rien » non traité ici.
- Question pour Mehdi : les 5 couleurs d'unité et les 4 motifs te conviennent-ils (voir `docs/path-a09a.png`) ?

## 2026-12-12 23:45 — relecteur — PR #8, #9, #10, #12, #11
- Fusionnées (squash), dans l'ordre de la pile : #8 A10 chemin, #9 A11 moteur de leçon, #10 A08 moins de voix + sons non musicaux + voix de Mehdi, #12 A30 espace parents, puis #11 A13b tracés des formes attachées → `DONE`. Chaque branche : `npm ci`, `npm run check`, export web OK. `main` final : 675 tests, export web OK, chemin, 1re leçon et porte parentale vérifiés dans Chromium à 390 px sans erreur.
- Contrôles : aucun fichier protégé touché, aucun texte coranique tapé ; sons = bruit filtré sans note ni cloche (`make-sounds.py`), sons et voix de Mehdi documentés dans `DATA-SOURCES.md` ; notification du rappel locale uniquement (pas de jeton push, aucun réseau) ; Nour sans visage.
- Ajustements du relecteur : après chaque fusion squash, `main` fusionné dans la branche suivante (conflits d'ajout avec la version écrasée de la PR précédente : version de la branche gardée, `main` n'avait changé que la doc) ; #11 : conflit `DATA-SOURCES.md` résolu en gardant les sections A13b et A08.
- Refusées : aucune.
- Suivis non bloquants (pour A09b / A17) : (1) A08 : la bonne réponse dite 350 ms après une erreur (`setTimeout` dans `afterCheck`) n'est pas annulée par « Continuer » et peut couper la consigne suivante ; (2) A11 : double toucher très rapide d'un Petit = `answer()` deux fois (son et sauvegarde en double) ; (3) A10 : toucher un bandeau d'unité hors section 1 ne fait rien ; (4) A30 : `/programme` et `/charte` restent ouvertes par lien direct sans porte.
- Reste / problèmes : le proxy refuse toujours la suppression des branches fusionnées (`task/A10-…`, `task/A11-…`, `task/A08-…`, `task/A30-…`, `task/A13b-…`). A09a/b/c, A12, A17, A31 (après A15) et A32 sont débloquées.
- Question pour Mehdi : quand aucune autre lettre connue n'est sur les cartes, une question d'écoute sur deux demande une lettre **pas encore apprise** (trouvée par élimination) et enregistre sa maîtrise : est-ce voulu ? Supprimer les branches fusionnées sur GitHub.

## 2026-12-12 19:20 — développeur — A30
- Fait : espace parents. Porte parentale (multiplication écrite en lettres, pavé, 30 s d'attente après 3 erreurs, ouverte 5 min) ; `/parents` : enfants (série, leçons du jour), « Faire jouer », ajout, réglages sons / vibrations / vitesse de la voix (enfin appliquée à la synthèse), rappel quotidien, liens Programme et Charte ; `/parents/enfant/[id]` : prénom, niveau, objectif, couleur de lanterne, pause aujourd'hui/demain, suppression (jamais le dernier enfant). Rappel = notification locale `expo-notifications` (import à la demande, sans push). Logique pure `parentGate.ts`, `reminder.ts`, `parents.ts` + 17 tests (305 au total). Export web et Android OK, parcours vérifié dans Chromium à 390 px sans erreur.
- PR : https://github.com/mehditkd/alphabet-enfants/pull/12 (base `task/A08-less-voice-answer-sounds` : fusionner #8 → #9 → #10, puis passer la base de #12 sur `main`)
- Décisions : aucune PR avec corrections demandées ; A08 en revue bloquait A09/A12/A17/A20, A30 (dépend d'A04) était la première tâche libre. Empilée sur #10 parce que l'entrée « Parents » du chemin (A10) et les réglages sons/vibrations (A08) n'existent pas encore sur `main`. L'appui long sur « Parents » ouvre maintenant la porte parentale (Programme et Charte déplacés dans l'espace parents). Un nouveau profil devient l'enfant qui joue. `expo-notifications` non ajouté aux plugins d'`app.json` (pas nécessaire pour des notifications locales).
- Reste / problèmes : A31 (progrès, rapport) et A32 (crédits) sont débloquées dès la fusion de #12. Avertissement d'Expo Go à l'ouverture du rappel (« pas entièrement supporté ») : attendu, les notifications locales marchent.
- Question pour Mehdi : voir `docs/A-VALIDER.md`, section A30 (difficulté de la porte, texte du rappel, pause sur plusieurs jours ?).

## 2026-12-12 21:50 — chef de projet — résumé du jour
- Santé de `main` : `npm ci`, `npm run check` (246 tests) et export web OK. Pas de T-FIX.
- Backlog : A09 trop grosse → découpée en A09a (chemin vivant), A09b (animations, toucher, transitions), A09c (écrans début/fin de leçon) ; A20 recentrée sur objectif et série (l'écran de fin passe en A09c, plus de voix de félicitation). Ajout A17 (suivis non bloquants du relecteur : `/charte` à 420 px, `spin`/`hops` de Nour, `/charte` via `voice`). Aucune tâche `DOING` abandonnée, aucune `BLOCKED`.
- Avancement : 9 tâches `DONE` sur 33, 4 en `REVIEW` (#8, #9, #10 empilées dans cet ordre ; #11 indépendante). Le goulot est la relecture : relecteur, fusionner #8 puis #9 puis #10 (changer leur base sur `main`), puis #11.
- V1 non terminée.
- Questions pour Mehdi : voir `docs/DAILY.md` (bugs vus, validation A13b, branches à supprimer).

## 2026-12-12 21:25 — Claude (en direct avec Mehdi) — A08 suite
- Voix de Mehdi : 28 sons des lettres enregistrés, découpés et améliorés (débruitage, chaleur, présence, compression) ; lecture fiable sur iPhone (un seul élément audio réutilisé).
- Bug corrigé : dans la 1re leçon, « quelle lettre fait ce son ? » avait toujours Alif pour réponse → une question d'écoute sur deux vise une autre lettre des cartes.
- Style Duolingo, premier pas : en-tête écrit sur chaque exercice, badge NOUVEAU, Nour avec bulle haut-parleur, badge « N d'affilée ! », écran de fin avec tuiles points / précision / temps, objectif du jour lisible. Tout dans la PR #10.
- Mehdi trouve encore l'app « fade » et « buggée » : tâche **A09** prioritaire ajoutée (refonte visuelle Duolingo). Bugs précis demandés à Mehdi.

## 2026-12-12 17:05 — développeur — A13b
- Fait : modèles de tracé des formes attachées — `assets/strokes/initial.json` (22 lettres), `medial.json` (22), `final.json` (28 ; ا د ذ ر ز و n'ont que la forme finale), générés de façon **reproductible** par `scripts/make-joined-strokes.py` (forme de Noto Naskh choisie via ZWJ, squelette, points de passage choisis à la main). Branchés dans `src/core/strokes.ts` (`FORMS`), aperçu par forme (`node scripts/preview-strokes.mjs medial`), captures `docs/strokes-{initial,medial,final}.png`, `DATA-SOURCES.md` et section A13b dans `A-VALIDER.md`. 370 nouveaux tests (616 au total), export web OK.
- PR : https://github.com/mehditkd/alphabet-enfants/pull/11
- Décisions : A08 réservée par Claude en direct avec Mehdi, A10/A11 en revue → A13b était la première tâche libre. Conventions : début = comme la lettre seule jusqu'à l'attache gauche ; milieu et fin = départ à l'attache droite ; trait rencontré en chemin monté puis redescendu sans lever le doigt ; ـا de bas en haut ; boucles comme la lettre seule ; ـكـ en deux traits (base puis haut).
- Reste / problèmes : A14 (exercice de tracé) pourra utiliser les 4 formes ; tolérance de `scoreTrace()` toujours à régler en A14.
- Question pour Mehdi : valider les conventions de `docs/A-VALIDER.md`, section A13b (surtout « monter puis redescendre sans lever le doigt », ـا de bas en haut, et ه attaché).

## 2026-12-12 20:25 — Claude (en direct avec Mehdi) — A08
- Fait : voix réduite au contenu arabe ; consignes françaises dites aux Petits seulement les 2 premières leçons par type d'exercice ; plus de félicitations parlées ni de rappels vocaux ; sons de réponse non musicaux (`scripts/make-sounds.py`, `src/sound/`) joués même en mode silencieux ; chemin silencieux. 288 tests.
- PR : https://github.com/mehditkd/alphabet-enfants/pull/10 (base `task/A11-lesson-engine`)
- Relecteur : fusionner #8, puis #9, puis #10 (changer sa base sur `main` avant). Ne pas confier A08 à un développeur, elle est faite.

## 2026-12-12 19:15 — Mehdi (via Claude) — retours après son premier test de l'aperçu
- **Trop de voix** : la voix qui commente tout le dérange, et la synthèse sonne trop robotique. Faire comme Duolingo : la voix dit **seulement le contenu arabe** (lettre, syllabe, mot) ; les consignes sont visuelles (icône, main animée) avec un bouton haut-parleur pour les réécouter. Pour les Petits, une consigne orale **courte et seulement la première fois** qu'un type d'exercice apparaît. Plus de « Bravo / Super » parlés à chaque réponse.
- **Retour des réponses** : remplacer la voix par un **son court** pour une bonne réponse et un autre pour une erreur, avec l'animation de Nour et une vibration légère. **Choix de Mehdi (19:20) : sons non musicaux** — par ex. petit « pop » doux ou claquement de bois pour une bonne réponse, « tok » sourd et doux pour une erreur ; **aucune note, mélodie, carillon ni cloche**. Les générer soi-même par script reproductible (`scripts/make-sounds.*`, bruit filtré et enveloppes courtes, < 300 ms, volume modéré), licence : création originale du projet, notée dans `docs/DATA-SOURCES.md`. Le son d'erreur doit rester doux, jamais punitif.
- **Voix plus agréable** : choisir la meilleure voix disponible sur l'appareil (voix « améliorée »), débit plus lent ; à terme remplacée par les enregistrements de Mehdi (`docs/RECORDING-LIST.md`), lus avec expo-audio **même en mode silencieux** ; la synthèse ne sert que si un fichier manque.
- **Référence d'ergonomie : Duolingo** (Mehdi insiste : « comme Duolingo »). Reprendre ses codes : bandeau de résultat qui monte du bas (vert « juste » / abricot « pas encore ») avec la bonne réponse et le bouton Continuer ; barre de progression en haut qui se remplit avec un petit éclat ; série de bonnes réponses d'affilée signalée par Nour (« 5 d'affilée ! » en visuel, sans voix) ; écran de fin avec étoiles et récapitulatif ; transitions rapides et nettes ; aucun temps mort. Sans vies qui bloquent, sans gemmes, sans musique.
- Tâche A08 ajoutée au backlog, prioritaire. Si la PR #9 (A11) n'est pas encore fusionnée quand tu commences A08 : pars de la branche `task/A11-lesson-engine` et ouvre ta PR avec cette branche comme base (le préciser au relecteur).

## 2026-12-12 15:20 — développeur — A11
- Fait : moteur de leçon. Logique pure `src/core/lesson.ts` (exercices planifiés, Vérifier/Continuer, `mastery` mis à jour avec les confusions, erreurs reposées en fin de leçon au plus 2 fois, progression, étoiles sur le premier essai, phrases de Nour) + 21 tests (284 au total). Écran `src/app/lecon/[id].tsx` (remplace le provisoire d'A10) et composants `src/components/lesson/` : consigne dite et rejouable, cartes, bandeau menthe/abricot avec la bonne lettre nommée, Nour qui réagit, vibration selon le réglage, « On s'arrête ? » avant de quitter, écran de fin avec étoiles. Maîtrise sauvegardée après chaque réponse, `recordLesson` à la fin : le chemin avance au retour. 5 phrases ajoutées, `RECORDING-LIST.md` régénéré, section A11 dans `A-VALIDER.md`. Parcours complet vérifié dans Chromium sans erreur console.
- PR : https://github.com/mehditkd/alphabet-enfants/pull/9 (base `task/A10-path-screen` : fusionner #8 d'abord, puis passer la base de #9 sur `main`)
- Décisions : Petits = un seul toucher pour répondre (pas de « Vérifier »), Grands = toucher puis « Vérifier » + consigne écrite ; `trace` et `assemble` sautés tant qu'A14/A40 ne sont pas faits (`SUPPORTED_KINDS`) ; relance de la consigne après 12 s sans action ; phrase `lesson.soon` (écran provisoire) supprimée.
- Reste / problèmes : A12 enrichit l'affichage de chaque type d'exercice (aujourd'hui générique) ; A20 l'écran de fin (objectif, série) ; `voiceRate` pas encore appliqué ; niveau Grands pas réglable avant A30.
- Question pour Mehdi : voir `docs/A-VALIDER.md`, section A11 (un seul toucher pour les Petits, erreurs reposées, calcul des étoiles, relances).

## 2026-12-12 13:20 — développeur — A10
- Fait : l'accueil est le chemin des leçons. Logique pure `src/core/path.ts` (`buildPath`, zigzag, statut des unités, icônes, phrases de Nour) testée (15 tests, 263 au total) ; écran `src/app/index.tsx` : leçon courante qui respire avec Nour à côté, défilement automatique, bulle « Commencer » / « Refaire », leçon fermée = « Pas encore ! » + retour à la leçon courante, bandeaux d'unité qui disent leurs lettres, parties 3–9 fermées ; barre du haut (Nour selon la série, objectif du jour, haut-parleur). `DatabaseProvider` monté, `ensureActiveProfile()` (profil « Mon enfant », Petits, au premier lancement). Écran provisoire `src/app/lecon/[id].tsx`. Phrases `path.*` + `RECORDING-LIST.md` régénéré, section A10 dans `A-VALIDER.md`. Export web et parcours vérifiés dans Chromium sans erreur console.
- PR : https://github.com/mehditkd/alphabet-enfants/pull/8
- Décisions : l'ancienne grille de lettres de l'accueil (marquée « provisoire, remplacée par T10 ») est remplacée ; « Programme » et « Charte » passent derrière un appui long sur « Parents » en bas du chemin (pas de menu pour l'enfant, en attendant A30) ; le chiffre de la série n'est pas affiché à 0 ; couleur `teal` ajoutée pour alterner les unités.
- Reste / problèmes : A11 doit remplacer `src/app/lecon/[id].tsx` (route `/lecon/[id]`) et enregistrer la leçon (`recordLesson` + `saveLearner`) : le chemin se recharge tout seul au retour (useFocusEffect). États « terminé + étoiles » et « reprise » pas encore visibles à l'écran sans A11 (testés en logique).
- Question pour Mehdi : voir `docs/A-VALIDER.md`, section A10 (phrases de Nour, reprise d'une unité non maîtrisée, profil créé automatiquement).

## 2026-12-12 15:30 — relecteur — PR #4, #6, #7
- Fusionnées (squash), de la plus ancienne à la plus récente : #4 A13 modèles de tracé (corrections faites : DATA-SOURCES, test d'empreinte, cache), #6 A02 Nour la lanterne, #7 A06 noms de lettres → `DONE`. Avant chaque fusion, `main` fusionné dans la branche, `npm ci`, `npm run check` et export web OK ; sur `main` final : 246 tests, export web OK, `/`, `/charte`, `/programme` vérifiés dans Chromium sans erreur. Aucun fichier protégé touché, aucun texte coranique, Nour sans visage, aucun son.
- Ajustements du relecteur : #4 points de contrôle des tracés ajoutés dans `docs/A-VALIDER.md` ; #7 conflit `A-VALIDER.md` résolu (sections A13 et A06 gardées) et `docs/strokes-isolated.png` régénérée avec les nouveaux noms (Ḥa / Ha).
- Refusées : aucune.
- Reste / problèmes : suivis non bloquants d'A02 pour A11/A20 — sur `/charte`, boutons − / + qui débordent de la carte à 420 px ; `spin` animé en `idle` même sans rayons ; `MOOD_MOTION.hops` inutilisé. Tolérance de `scoreTrace()` à régler en A14. Le proxy refuse toujours la suppression des branches fusionnées (`task/A13-…`, `task/A02-…`, `task/A06-…`). A10, A11 et A13b sont maintenant débloquées.
- Question pour Mehdi : supprimer les branches fusionnées sur GitHub ; regarder Nour sur `/charte` ; cocher dans `docs/A-VALIDER.md` les tracés (A13) et l'écriture Ḥa / Ha (A06).

## 2026-12-12 10:55 — développeur — A06
- Fait : nom de ه (`haa`) « Hа » (а cyrillique) → « Ha » ; ح (`ha`), qui s'appelait aussi « Ha », devient « Ḥa » pour que l'enfant ne voie jamais deux lettres du même nom. Test : `nameFr` uniquement en lettres latines (+ ʿ), NFC, 28 noms distincts. `docs/CURRICULUM.md` régénéré, point ajouté dans `docs/A-VALIDER.md`. 112 tests, export web et accueil vérifié dans Chromium.
- PR : https://github.com/mehditkd/alphabet-enfants/pull/7
- Décisions : convention « point dessous » déjà utilisée pour Ṭa / Ẓa reprise pour Ḥa. A07 vérifiée sur `main` (`tuto.hello` = « As-salâmou ʿalaykoum », plus aucun « Bonjour » dans `fr.ts` ni `RECORDING-LIST.md`) → passée en `DONE`.
- Reste / problèmes : PR #4 (A13) et #6 (A02) attendent la relecture ; ensuite A10/A11 se débloquent (A11 dépend d'A02).
- Question pour Mehdi : écriture des noms ح « Ḥa » et ه « Ha » (voir `docs/A-VALIDER.md`, section A06).

## 2026-12-12 09:10 — développeur — A02
- Fait : Nour la lanterne (`src/components/Nour.tsx`, règles pures dans `src/core/nour.ts`) : lanterne orientale SVG sans visage, balancement depuis l'anneau, flamme qui respire. Humeurs `idle` / `success` / `gentle` (calme, jamais triste) / `celebrate` (rayons + étoiles à huit branches). S'illumine selon la série (0, 1, 3, 7, 14 jours : halo, flamme, perles du socle, étoile dorée, rayons) ; couleur = `lanternColor` du profil ; « réduire les animations » respecté. Démo dans `/charte`, section dans `docs/CHARTE.md`, 17 tests (128 au total), export web et vérification Chromium OK.
- PR : https://github.com/mehditkd/alphabet-enfants/pull/6
- Décisions : PR #4 (A13) déjà corrigée et en attente de relecture → rien à reprendre ; A02 était la première tâche `TODO` libre. Le composant est purement visuel : voix et vibration restent à la charge de l'écran (A11/A20). Seuils de lumière choisis pour récompenser vite au début (1 et 3 jours).
- Reste / problèmes : A07 semble déjà appliquée sur `main` (`tuto.hello` dit « As-salâmou ʿalaykoum ») : au relecteur de vérifier `RECORDING-LIST.md` et de la passer en `DONE` si c'est le cas.
- Question pour Mehdi : le dessin de Nour (lanterne à vitres, étoile à huit branches, flamme) et ses humeurs vous conviennent-ils ? À voir sur `/charte`.

## 2026-12-12 11:30 — relecteur — PR #1 à #5
- Fusionnées (squash) : #1 A01 charte, #2 A03 Voice, #3 A04 base locale, #5 A05 curriculum → `DONE`. Après chaque fusion, `npm run check` (111 tests sur `main`) et export web OK ; écrans `/`, `/programme`, `/charte` vérifiés dans Chromium sans erreur.
- Ajustements du relecteur dans les commits de fusion : #2 conflit `fr.ts` avec A01 résolu, salutation « As-salâmou ʿalaykoum » appliquée (décision de Mehdi), `instr.check` disait « bouton vert » alors que « Vérifier » est indigo → « gros bouton bleu », `RECORDING-LIST.md` régénéré ; #5 conflit `index.tsx` résolu, `curriculum.fr.ts` déplacé dans `fr.ts` (`fr.curriculum`), exemples de lettres détachées de `A-VALIDER.md` écrits par leurs noms plutôt qu'en arabe tapé.
- Corrections demandées : #4 A13 (modèles de tracé, travail soigné) — `assets/strokes/isolated.json` et `docs/strokes-isolated.png` absents de `docs/DATA-SOURCES.md` (origine, licence, empreinte + test d'empreinte). Non bloquant : mettre en cache `frameOf()`, ajouter les points tracés dans `A-VALIDER.md`. Reste en `REVIEW`. (GitHub refuse REQUEST_CHANGES sur une PR du même compte : relecture postée en COMMENT.)
- Reste / problèmes : le proxy refuse la suppression des branches fusionnées (`task/A01-…`, `task/A03-…`, `task/A04-…`, `task/A05-…`) : à supprimer à la main. Suivis : `/charte` appelle encore `expo-speech` directement (passer par `voice`) ; monter `DatabaseProvider` (A10/A11) ; après A06, régénérer `docs/CURRICULUM.md` ; brancher les réglages `voiceRate`/`haptics`.
- Question pour Mehdi : supprimer les 4 branches fusionnées sur GitHub ; cocher `docs/A-VALIDER.md` (programme A05).

## 2026-12-12 08:25 — développeur — A13 (corrections)
- Fait : suite à la relecture de la PR #4, section « Modèles de tracé » dans `docs/DATA-SOURCES.md` (méthode, licence, empreinte, capture), test de l'empreinte, cadre de `fitTemplate()` mis en cache. `main` fusionné dans la branche, 177 tests et export web OK.
- PR : https://github.com/mehditkd/alphabet-enfants/pull/4
- Reste / problèmes : après la fusion d'A05 (PR #5), ajouter dans `docs/A-VALIDER.md` les points de contrôle des tracés pour Mehdi : ه, ك, ح/ج/خ, ص/ض, trait vertical de ط/ظ après le corps (capture `docs/strokes-isolated.png`).

## 2026-12-12 08:20 — développeur — suivi A03
- Fait : PR #2 (A03) fusionnée avant la décision de Mehdi sur la salutation ; ajout au backlog de la petite tâche A07 (« As-salâmou ʿalaykoum » dans `fr.ts` + liste des enregistrements régénérée). PR #4 (A13) toujours sans conflit avec `main`.
- Reste / problèmes : A01, A03 sont fusionnées mais encore marquées `REVIEW` dans le backlog (au relecteur de les passer en `DONE`).

## 2026-12-12 07:05 — développeur — A05
- Fait : programme en données (`src/core/curriculum.ts`), tout marqué `à valider`. Section 1 : 28 lettres dans l'ordre de la Qaida en 8 unités (familles ensemble) + unité de révision des lettres qui se ressemblent ; section 2 : formes début/milieu/fin, lettres qui ne s'attachent pas, 3 leçons « J'assemble » ; sections 3–9 en squelette (section 3 = références de versets vérifiées contre le texte officiel, section 9 = Al-Fâtiha puis 114 → 101). `pathState()` (verrous de maîtrise, leçon courante, reprise si non maîtrisé) et `planLesson()` (Petits/Grands, choix : confusions de l'enfant puis sosies déjà vus, jamais un sosie non appris). Écran `/programme` pour Mehdi, `docs/CURRICULUM.md` (généré) et création de `docs/A-VALIDER.md`. 32 tests.
- PR : https://github.com/mehditkd/alphabet-enfants/pull/5
- Décisions : le tracé est travaillé mais ne bloque pas le passage à l'unité suivante (verrou = reconnaître + son). Textes dans `src/i18n/curriculum.fr.ts` (pas dans `fr.ts`, qui est créé par deux PR en cours) : à brancher en `fr.curriculum` après fusion. Combinaisons « J'assemble » construites depuis les identifiants de lettres (aucun arabe tapé).
- Reste / problèmes : après la fusion d'A06 (« а » cyrillique), régénérer `docs/CURRICULUM.md` (`UPDATE_CURRICULUM=1 npx vitest run tests/curriculum.test.ts`), sinon le test échoue. Les écrans enfant (A10, A11) restent à brancher.
- Question pour Mehdi : cocher les points de `docs/A-VALIDER.md` (ordre des lettres, verrou sans tracé, longueur des leçons, combinaisons de la section 2, ordre des sourates de la section 9).

## 2026-12-12 08:40 — Mehdi (via Claude) — décisions
- **Salutation** : Nour salue l'enfant par « As-salâmou ʿalaykoum » (et non « Bonjour »). À appliquer dans `src/i18n/fr.ts` et dans `docs/RECORDING-LIST.md` (PR #2 si elle n'est pas encore fusionnée, sinon petite tâche).
- **Enseignant** : dans un premier temps, c'est **Mehdi lui-même** qui valide la pédagogie (ordre et sens des traits, progression) et qui enregistrera les voix. Préparer pour lui des vérifications simples à faire sur téléphone (captures, liste claire), et regrouper les points « à valider » dans `docs/A-VALIDER.md`.

## 2026-12-12 05:15 — développeur — A13
- Fait : modèles de tracé des 28 lettres isolées (`assets/strokes/isolated.json`), corps puis points, de droite à gauche, calés sur le squelette de Noto Naskh Arabic ; `src/core/strokes.ts` (`getTemplate`, `fitTemplate` à échelle et ligne de base communes) ; outil `scripts/preview-strokes.mjs` + capture `docs/strokes-isolated.png` pour l'enseignant ; 98 tests (dessins d'enfant acceptés, sens inversé et mauvais ordre détectés, chaque dessin plus proche de sa propre lettre).
- PR : https://github.com/mehditkd/alphabet-enfants/pull/4
- Décisions : lancement manuel avec la consigne « prendre A01 » — A01 était déjà en revue (PR #1), j'ai donc pris la première tâche libre ; A05 laissée de côté car un autre développeur y travaille (selon la note du lancement, même si le backlog ne la marquait pas). Formes attachées découpées en sous-tâche A13b.
- Reste / problèmes : `scoreTrace()` sature à 0,12 de tolérance, donc د ر ل ou ح ع se valent si on dessine sans guide : à régler dans A14. Le script de visualisation a besoin de la police de A01 (`assets/fonts/`) pour le fond.
- Question pour Mehdi : faire valider par l'enseignant l'ordre et le sens des traits (capture `docs/strokes-isolated.png`), surtout ه, ك, ح/ج/خ et ص/ض.

## 2026-12-12 05:10 — développeur — A04
- Fait : base SQLite locale versionnée (`src/core/db/schema.ts`, migrations par `PRAGMA user_version` en transaction) ; `src/core/db/repo.ts` : profils (niveau, objectif 1–3, couleur de lanterne), `Learner` par enfant, leçons terminées et étoiles, pauses, statut du jour, réglages validés ; `src/core/streak.ts` (série en jours locaux, pauses qui ne cassent rien) ; `<DatabaseProvider>` + `useDb()` ; `metro.config.js` pour expo-sqlite web ; `docs/DATA-MODEL.md`. Tests avec le vrai SQL via `node:sqlite` ; vérifié aussi avec expo-sqlite web dans Chromium.
- PR : https://github.com/mehditkd/alphabet-enfants/pull/3
- Décisions : le lancement manuel demandait A05, mais la procédure du développeur (première tâche `TODO` aux dépendances `DONE`) désignait A04, A03 étant déjà pris ; A05 reste libre pour la prochaine session. `DatabaseProvider` pas encore monté dans `_layout.tsx` pour éviter un conflit avec la PR A01 (à faire en A10/A11).
- Reste / problèmes : réglages voix/vibrations stockés mais pas encore lus (A03/A30).

## 2026-12-12 05:05 — développeur — A03
- Fait : interface `Voice` (`src/core/voice.ts`) avec file unique sans chevauchement (coupure propre, événements tardifs ignorés, délai de sécurité si le moteur ne signale pas la fin) ; backend expo-speech + hook `useSpeaking` (`src/voice/`) ; toutes les phrases dites dans `src/i18n/fr.ts` ; énoncés lettres/syllabes/tanwin/madd (`src/core/phrases.ts`) ; `docs/RECORDING-LIST.md` (327 enregistrements) généré et vérifié par un test. 18 nouveaux tests.
- PR : https://github.com/mehditkd/alphabet-enfants/pull/2
- Décisions : A01 était réservé 3 min avant par un autre agent, j'ai pris A03 (première tâche libre). `src/i18n/fr.ts` est créé ici : si A01 le crée aussi, fusionner les deux objets (conflit simple). Le son d'une lettre = l'enregistrement de sa syllabe fatha (pas de doublon). Nour dit « Bonjour » (pas de formule de salutation religieuse sans accord).
- Reste / problèmes : soukoun, chadda et mots à ajouter à la liste avec A05/A40 ; backend d'enregistrements (expo-audio) quand les fichiers existeront. iPhone en mode silencieux : expo-speech ne joue pas. Bug repéré hors tâche : dans `letters.ts`, le nom français de `haa` (« Hа ») contient un « а » cyrillique — à corriger dans une petite tâche.
- Question pour Mehdi : Nour peut-elle saluer l'enfant par « As-salâmou ʿalaykoum » plutôt que « Bonjour » ? Liste des enregistrements et orthographe des syllabes (alif avec hamza, tanwin fath avec alif) à faire valider par l'enseignant.

## 2026-12-12 05:05 — développeur — A01
- Fait : charte visuelle (`src/components/theme.ts`, `docs/CHARTE.md`) : sable, indigo nuit, or lanterne, menthe pour « juste », abricot doux pour « pas encore » (jamais de rouge ni de croix) ; contrastes WCAG testés. Polices OFL Andika (latin, pour lecteurs débutants) et Noto Naskh Arabic, empreintes dans DATA-SOURCES et tests. Composants : BigButton 3D, AnswerCard à 6 états animés, ProgressBar, SpeakerButton (ondes + halo), AppText/ArabicText, icônes géométriques, Screen, vibrations légères ; respect de « réduire les animations ». Création de `src/i18n/fr.ts`. Démo jouable `/charte`.
- PR : https://github.com/mehditkd/alphabet-enfants/pull/1
- Décisions : polices copiées dans `assets/fonts/` (pas de dépendance npm) ; une famille par graisse (`Andika`, `Andika-Bold`…) pour la fiabilité Android/iOS/web ; erreur = carte abricot + petit point, la bonne réponse est montrée en menthe.
- Reste / problèmes : la démo appelle encore expo-speech directement (remplacé par `Voice` en A03). Vérifié sur le web seulement.

## 2026-12-12 07:55 — mise en place — A00
- Fait : projet Expo SDK 58 + TypeScript + Expo Router ; 28 lettres (`src/core/letters.ts`) ; maîtrise adaptative avec knowledge tracing, confusions et répétition espacée (`src/core/mastery.ts`) ; reconnaissance du tracé : forme, ordre et sens des traits (`src/core/trace.ts`) ; texte coranique officiel KFGQPC + test d'intégrité ; écran provisoire de lettres avec voix de synthèse.
- Prototype web jouable validé dans l'esprit par Mehdi (chemin, écoute, points, formes, tracé, Petits/Grands, Nour la lanterne).
- Souhait de Mehdi : « super intuitif, qui donne envie de revenir, avec un vrai système éducatif derrière, comme Duolingo ».
- Note : depuis le cloud, seuls GitHub et npm sont joignables par le terminal ; lire la doc avec WebFetch.

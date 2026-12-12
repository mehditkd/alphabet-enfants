# Cahier des charges — Alif (nom provisoire), V1

Propriétaire : Mehdi (mehditkd). Langue de l'équipe : français. Code et commentaires : anglais.

## Vision

L'app qui apprend aux enfants francophones de **4 à 10 ans** à **lire l'arabe, de la première lettre jusqu'au Coran**, en suivant la progression de la **Qaida Nourania**.
Elle doit être **super intuitive** (un enfant de 4 ans l'utilise seul), **donner envie de revenir chaque jour** comme Duolingo, et reposer sur un **vrai système éducatif** — pas une collection de mini-jeux.

Concurrence : beaucoup d'apps d'alphabet reposent sur la musique et des animaux (Abjad…) ou sont de simples livres audio de Qaida ; NOOR (anglais) est la plus proche. **Notre place : en français, ludique, progressive jusqu'au Coran, conforme au manhaj salafi.**

## Règles non négociables

1. **Manhaj salafi** (demande de Mehdi) : aucune musique ni son décoratif (seulement des voix humaines ou de synthèse) ; aucune image d'être vivant, ni visage, même sur un objet — décor géométrique, calligraphique, objets et nature sans visage. La mascotte est **Nour, une lanterne sans visage** qui s'illumine. Aucun contenu religieux (invocation, récit…) sans source authentique et accord de Mehdi.
2. **Texte coranique** : uniquement depuis `assets/quran/hafs.json` (données officielles KFGQPC, voir `docs/DATA-SOURCES.md`), jamais écrit à la main. Le test `tests/quran-integrity.test.ts` doit toujours passer, ses empreintes ne changent jamais.
3. **Contenu pédagogique** (ordre des leçons, prononciation, règles de tajwid) : tout est marqué `à valider` jusqu'à validation par un enseignant qualifié choisi par Mehdi.
4. **Protection des enfants** : aucune publicité, aucun traceur, aucun compte obligatoire, aucune donnée envoyée sur internet en V1. Conforme aux règles des stores pour les apps enfants (catégorie Kids d'Apple, programme Familles de Google). Achats et réglages derrière une **porte parentale**.
5. **Hors ligne** : tout fonctionne sans internet.

## 1. Intuitivité (l'enfant de 4 ans doit réussir seul)

- **Une seule action par écran**, cibles tactiles d'au moins 64 px, rien à lire pour les Petits : chaque consigne est **dite à voix haute** et rejouable par le bouton haut-parleur, illustrée par une icône ou une animation de la main.
- **Première leçon = tutoriel** : la main animée montre quoi toucher ; l'enfant ne peut pas se tromper de geste.
- **Retour immédiat** sur chaque réponse : voix (« Bravo ! »), vibration légère, animation de Nour ; en cas d'erreur, la bonne réponse est montrée calmement, jamais de son ou de mot négatif.
- **Pas de menus** pour l'enfant : l'écran d'accueil est le chemin ; tout le reste est dans l'espace parent.
- **Deux niveaux** choisis par le parent : *Petits (4–6 ans)* = 2–3 choix, tout à l'oral, leçons de 3 min ; *Grands (6–10 ans)* = 3–4 choix, consignes écrites courtes en plus de la voix, leçons de 5 min.
- Testable avec de vrais enfants : chaque écran doit pouvoir être compris sans explication d'un adulte (critère de recette).

## 2. Le système éducatif

Principes appliqués partout :
- **Maîtrise avant progression** (mastery learning) : une unité se débloque quand les compétences de la précédente sont maîtrisées (probabilité ≥ 0,9 dans `src/core/mastery.ts`).
- **Rappel actif** : l'enfant produit la réponse (choisir, tracer, dire) plutôt que relire.
- **Répétition espacée** : chaque compétence revient au bon moment (`mastery.ts`, intervalles croissants) ; une **leçon de révision du jour** mélange ce qui est dû.
- **Entrelacement** des lettres qui se ressemblent (ب ت ث ن ي, ج ح خ…) une fois chacune vue seule ; les confusions de l'enfant sont mémorisées et retravaillées en priorité.
- **Étayage** : découvrir → reconnaître → associer son et forme → tracer → lire en contexte ; l'aide diminue au fil des réussites.
- **Compétences suivies par lettre** : `recognize` (reconnaître la forme), `sound` (associer au son), `forms` (4 formes), `trace` (écrire), puis par règle de lecture.

### Progression (Qaida Nourania, à valider par un enseignant)

| Section | Contenu | Exemples d'exercices |
|---|---|---|
| 1. Les lettres seules | les 28 lettres, par familles de forme | écouter et toucher, trouver par les points, tracer |
| 2. Les lettres attachées | 4 formes, lettres qui ne s'attachent pas | associer forme seule / attachée, assembler un mot |
| 3. Les lettres détachées (muqatta'at) | ex. الم, يس | écouter et retrouver |
| 4. Les voyelles courtes | fatha, kasra, damma | syllabes, écouter et choisir |
| 5. Le tanwin | | |
| 6. Les voyelles longues (madd) | alif, waw, ya | |
| 7. Le soukoun | | lire des syllabes fermées |
| 8. La chadda | | |
| 9. Lire le Coran | Al-Fatiha puis courtes sourates du juz 'Amma | lire avec l'audio d'un récitateur, verset par verset |

## 3. Donner envie de revenir (à la Duolingo, sans excès)

- **Le chemin** : carte en zigzag des leçons, prochaine leçon qui pulse, unités qui se débloquent.
- **Objectif du jour** (1 à 3 leçons, choisi par le parent) et **série de jours** avec **pause** possible (jours sans école, maladie) — jamais de perte brutale ni de message culpabilisant.
- **Récompenses sans musique ni êtres vivants** : Nour s'illumine davantage au fil de la série ; l'enfant collectionne des **motifs géométriques** (rosaces, étoiles) et des **lanternes** pour décorer sa « maison des lettres » ; étoiles de fin de leçon.
- **Célébrations** : animation et voix à la fin de chaque leçon, d'unité, et grande fête de la première sourate lue.
- **Rappel parent** (notification locale, heure choisie), pas de notification adressée à l'enfant.
- Pas de classement entre enfants, pas de monnaie à acheter, pas de vies qui bloquent l'apprentissage.

## 4. Intelligence artificielle (V1 : sur le téléphone, sans internet)

- **Reconnaissance du tracé** (`src/core/trace.ts`) : forme, **ordre** et **sens** des traits (droite → gauche, points à la fin), avec un conseil précis (« commence par la droite », « n'oublie pas le point »). Nécessite des modèles de tracé pour chaque lettre et chaque forme (`assets/strokes/`).
- **Parcours adaptatif** (`src/core/mastery.ts`) : estimation de la maîtrise (knowledge tracing), confusions, choix des exercices et révisions.
- **Rapport parent** hebdomadaire calculé sur le téléphone : lettres maîtrisées, confusions, temps passé, un conseil concret (textes rédigés à l'avance, pas d'IA générative).
- **V2** : correction de la prononciation par reconnaissance vocale (nécessite d'abord des enregistrements de référence d'un enseignant).
- Interdit : chatbot ou IA générative qui parle à l'enfant.

## 5. Espace parent

Derrière une porte parentale (ex. résoudre une opération). Profils enfants (prénom, niveau, objectif du jour), progrès détaillés, rapport, réglages (voix, rappel, pause de série), crédits et sources.

## Voix et audio

V1 : **voix de synthèse** du téléphone (`expo-speech`) derrière une interface `Voice` unique, pour pouvoir remplacer par des **enregistrements humains** sans toucher aux écrans. Préparer `docs/RECORDING-LIST.md` : la liste exacte de tout ce qu'un enseignant devra enregistrer (lettres, syllabes, consignes, encouragements).

## Technique

Expo SDK 58, React Native, TypeScript strict, Expo Router (`src/app/`). Logique pure testée dans `src/core/`. Stockage local expo-sqlite. Animations : react-native-reanimated ; tracé : react-native-svg + react-native-gesture-handler (tous inclus dans Expo Go). Tests : vitest. Vérifications : `npm run check` et export web.

## Définition de « terminé »

Fonction en français, utilisable par un enfant sans aide, sans musique ni être vivant ; `npm run check` et export web passent ; logique testée ; journal et backlog à jour.

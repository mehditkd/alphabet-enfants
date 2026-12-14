# Données locales (A04)

Tout reste sur le téléphone : une base SQLite `alif.db` (expo-sqlite), aucune donnée envoyée sur internet.

## Code
- `src/core/db/schema.ts` : migrations versionnées (`PRAGMA user_version`), interface `SqlDb` (sous-ensemble d'expo-sqlite).
- `src/core/db/repo.ts` : profils, état `Learner` par enfant, leçons terminées, pauses de série, objectif du jour, réglages.
- `src/core/streak.ts` : calcul pur de la série et de l'objectif du jour.
- `src/storage/database.tsx` : `<DatabaseProvider>` (ouvre + migre) et `useDb()` pour les écrans.
- Tests : `tests/storage.test.ts`, avec le vrai SQL exécuté par `node:sqlite` (`tests/helpers/node-sqlite.ts`).

Utilisation dans un écran (après avoir monté `<DatabaseProvider>` dans `src/app/_layout.tsx`) :
```ts
const db = useDb();
const status = await getDailyStatus(db, childId, dayKey(Date.now()));
```

## Tables (version 2)
| Table | Contenu |
|---|---|
| `profiles` | prénom, niveau `petits`/`grands`, objectif du jour (1–3), couleur de lanterne (pas d'avatar à visage), archivé |
| `skills` | état de maîtrise par enfant et compétence (`ba:recognize`…) : p, tentatives, dernière fois, prochaine révision, série |
| `confusions` | `attendu>donné` → nombre (ex. `ba>ta`) |
| `lessons_done` | chaque leçon finie : étoiles 0–3, bonnes réponses, durée, jour local |
| `streak_pauses` | jours mis en pause par le parent |
| `settings` | réglages globaux en JSON validé (enfant actif, vitesse de la voix, rappel, vibrations) |
| `house_slots` (v2, A21) | maison des lettres : quel trésor est à quelle place (`lantern-1`, `motif-4`…) ; un trésor à une seule place |
| `treasures_seen` (v2, A21) | trésors déjà vus par l'enfant (pastille du bouton maison) |

Les trésors possédés ne sont **pas** stockés : ils se calculent à partir des étoiles de `lessons_done` et de la meilleure série (`src/core/treasures.ts`), ils ne peuvent donc jamais se perdre.

## Règles de la série
- Un jour compte dès qu'une leçon est finie (jour **local**).
- Les jours en pause ne comptent pas et ne cassent pas la série.
- Aujourd'hui pas encore fait ne casse pas la série (la journée n'est pas finie).
- La meilleure série est conservée.

## Faire évoluer le schéma
Ne **jamais** modifier une migration existante ni supprimer la base : ajouter une nouvelle entrée à la fin de `MIGRATIONS` (elle s'exécute une fois, dans une transaction) et un test.

## Web
`metro.config.js` ajoute le format `.wasm` et les en-têtes COOP/COEP du serveur de développement, nécessaires à expo-sqlite sur le web. Un site web déployé devrait envoyer les mêmes en-têtes (pas prévu en V1).

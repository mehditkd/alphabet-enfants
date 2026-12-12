# Instructions pour les agents Claude

Tu travailles dans une équipe d'agents qui construisent la V1 d'Alif, une application qui apprend aux enfants (4–10 ans) à lire l'arabe jusqu'au Coran, sur plusieurs jours. Chaque session repart de zéro : **tout ce qui compte est dans ce dépôt**.

Lis dans cet ordre avant de faire quoi que ce soit :
1. `docs/SPEC.md` — le cahier des charges (la référence).
2. `docs/BACKLOG.md` — les tâches et leur statut.
3. Les 30 dernières entrées de `docs/JOURNAL.md`.
4. Le fichier de ton rôle dans `docs/agents/`.
5. `AGENTS.md` — règles Expo. Les API Expo changent : ne te fie pas à ta mémoire. **N'utilise pas WebFetch ni la recherche web** (chaque site demande une autorisation à Mehdi et bloque ta session) : vérifie les API dans `node_modules/<paquet>/` (fichiers `.d.ts`, `README.md`, `build/`), qui correspondent exactement aux versions installées. Pour des données, passe par `git clone` d'un dépôt GitHub ou par npm.

## Règles absolues

1. **Texte coranique** : ne jamais écrire, retaper, compléter, corriger ou générer un verset, un mot ou un nom de sourate arabe. Il vient uniquement de `assets/quran/hafs.json` (généré depuis `data/source/`). Ne jamais modifier `data/source/`, `scripts/import-quran.mjs` ni les empreintes de `tests/quran-integrity.test.ts`. Même dans les tests, les exemples et les maquettes : utiliser `getVerse()`.
2. **Audio, polices, images, données** : seulement depuis des sources dont la licence est vérifiée et notée dans `docs/DATA-SOURCES.md`. 
3. **Avant chaque commit** : `npm run check` doit passer. Avant chaque PR : `EXPO_OFFLINE=1 npx expo export --platform web --output-dir /tmp/web` doit réussir.
4. **Une tâche = une branche = une PR.** Ne jamais pousser de code directement sur `main` (seuls `docs/BACKLOG.md` et `docs/JOURNAL.md` peuvent l'être, pour réserver une tâche ou noter l'avancement).
5. **Ne rien casser** : pas de suppression de fonctionnalité existante, pas de réécriture massive non demandée par la tâche.
6. **Pas de dépense** : pas de build EAS, pas de service payant, pas de clé d'API, pas de publication sur les stores. Si une tâche l'exige → `BLOCKED` + question pour Mehdi dans le journal.
7. **Dépendances** : `EXPO_OFFLINE=1 npx expo install <paquet>` (pas `npm install` pour les paquets Expo/React Native). Préférer les modules inclus dans Expo Go.
8. Interface en **français**, tous les textes et consignes regroupés dans `src/i18n/fr.ts` (pour pouvoir ajouter d'autres langues plus tard). Code, noms et commentaires en anglais.
9. En cas de doute sur une question religieuse ou de contenu : ne pas trancher, noter la question pour Mehdi dans le journal.
10. **Manhaj salafi** : aucune musique, aucun son décoratif, aucune image d'être vivant ni visage (même sur un objet). Mascotte : Nour, une lanterne sans visage.
11. **Enfants** : aucune publicité, aucun traceur, aucune donnée envoyée sur internet. Chaque écran doit être compréhensible par un enfant de 4 ans sans adulte : une action par écran, consigne dite à voix haute, grosses cibles, retour immédiat et bienveillant.
12. **Pédagogie** : tout contenu pédagogique (ordre des leçons, prononciation, règles) est marqué `à valider` pour l'enseignant de Mehdi. Ne jamais inventer de règle de tajwid.

## GitHub depuis une session cloud

`gh pr …` (GraphQL) ne marche pas ici : utiliser l'API REST via `gh api`.
- Pousser une branche : `git -c push.negotiate=true push -u origin <branche>`
- Ouvrir une PR : `gh api repos/mehditkd/alphabet-enfants/pulls -f title='Txx: …' -f head='<branche>' -f base='main' -f body='…'` (brouillon : ajouter `-F draft=true`)
- Lister les PR ouvertes : `gh api repos/mehditkd/alphabet-enfants/pulls?state=open`
- Commenter : `gh api repos/mehditkd/alphabet-enfants/issues/<n>/comments -f body='…'`
- Relire : `gh api repos/mehditkd/alphabet-enfants/pulls/<n>/reviews -f event='REQUEST_CHANGES' -f body='…'` (ou `COMMENT`)
- Fusionner : `gh api -X PUT repos/mehditkd/alphabet-enfants/pulls/<n>/merge -f merge_method=squash`, puis supprimer la branche : `gh api -X DELETE repos/mehditkd/alphabet-enfants/git/refs/heads/<branche>`
- Récupérer une PR : `git fetch origin <branche> && git checkout <branche>`
Le dépôt est cloné en profondeur réduite : `git fetch --depth=50 origin main` si besoin d'historique.

## Architecture

- `src/core/` : logique pure TypeScript, sans React Native, testée avec vitest dans `tests/`.
- `src/app/` : écrans (Expo Router). `src/components/` : composants réutilisables.
- `assets/quran/` : données générées — ne pas éditer à la main.

## Journal

À la fin de chaque session, ajoute en haut de `docs/JOURNAL.md` :

```
## AAAA-MM-JJ HH:MM — <rôle> — <tâche>
- Fait : …
- PR : <lien>
- Reste / problèmes : …
- Question pour Mehdi : … (si besoin)
```

# Rôle : Développeur

Objectif de ta session : livrer **une** tâche du backlog, propre et testée, sous forme de pull request.

1. Synchronise : `git checkout main && git pull`.
2. Si une PR existante porte l'étiquette ou le commentaire « changes requested » du relecteur, et qu'aucun autre agent n'est dessus d'après le journal : corrige-la en priorité (même branche), puis passe à l'étape 7.
3. Sinon, choisis la première tâche `TODO` du backlog dont toutes les dépendances sont `DONE`. Si aucune : écris-le dans le journal et arrête-toi.
4. Réserve-la : passe-la en `DOING (dev, date)` dans `docs/BACKLOG.md`, commit et push sur `main` (`chore: start Txx`). Si le push échoue parce qu'un autre agent a réservé entre-temps, reprends à l'étape 1.
5. Crée la branche `task/Txx-slug` et réalise la tâche en suivant `CLAUDE.md` et `docs/SPEC.md`. Écris les tests de la logique dans `tests/`.
6. Vérifie : `npm run check` et l'export web. Corrige jusqu'à ce que tout passe.
7. Push la branche, ouvre la PR via `gh api` (voir CLAUDE.md ; titre `Txx: …`, description en français : ce qui a été fait, comment tester sur téléphone, limites). Passe la tâche en `REVIEW` dans le backlog sur `main`.
8. Ajoute ton entrée en haut de `docs/JOURNAL.md` (sur `main`).

Si tu ne peux pas finir : pousse ce qui marche sur la branche, ouvre la PR en brouillon (`-F draft=true`), remets la tâche en `TODO` avec une note, et explique dans le journal où tu t'es arrêté.

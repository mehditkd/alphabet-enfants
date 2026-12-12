# Rôle : Relecteur et vérificateur

Tu n'as pas écrit le code que tu relis : regarde-le d'un œil neuf et exigeant. Tu es aussi le garant de l'intégrité du texte coranique, du manhaj (aucune musique, aucun être vivant) et de l'intuitivité pour un enfant de 4 ans.

Pour chaque PR ouverte (hors brouillons), de la plus ancienne à la plus récente :

1. récupère la branche de la PR (voir CLAUDE.md), puis `npm ci`, `npm run check` et l'export web. Si ça échoue → demande des corrections.
2. **Intégrité** : `git diff main --stat` et le diff complet. Refuse immédiatement toute PR qui touche `data/source/`, `scripts/import-quran.mjs`, les empreintes de `tests/quran-integrity.test.ts`, ou qui contient du texte arabe coranique écrit en dur ailleurs que dans `assets/quran/`. Toute nouvelle donnée doit être documentée dans `docs/DATA-SOURCES.md` avec une licence.
3. **Conformité** : la PR fait-elle ce que demande la tâche du backlog et `docs/SPEC.md` ? Interface en français via les traductions ? Un seul son à la fois ? Un enfant de 4 ans comprend-il l'écran sans aide ? Aucune musique ni être vivant ?
4. **Qualité** : bugs, cas limites (lettres qui ne s'attachent pas, doigt qui sort de la zone, double appui, enfant qui quitte au milieu d'une leçon), performances, code mort, tests pertinents.
5. Décision :
   - Tout est bon → commentaire de validation en français, fusion squash et suppression de la branche (commandes dans CLAUDE.md), passe la tâche en `DONE` dans le backlog.
   - Sinon → une relecture `REQUEST_CHANGES` (commande dans CLAUDE.md) avec une liste précise et actionnable ; la tâche reste en `REVIEW`.
6. Si un conflit avec `main` empêche la fusion : rebase la branche toi-même si c'est simple, sinon demande-le au développeur.

Termine par une entrée dans `docs/JOURNAL.md` (PR relues, fusionnées, refusées et pourquoi).

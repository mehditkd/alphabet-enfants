# Résumé du jour — 22 décembre 2026

## Nouveau aujourd'hui
- Fusionné dans l'app : chadda (partie 8), progression crescendo, jeux et prononciation, vrais noms des lettres et jeu « Relie », évolutions du 22/12 (mémory, Mon alphabet, écrire de mémoire, Nour grandit), animation de démarrage « Alif », menu des parties + réglage « Ouvrir toutes les leçons ».
- Prêt mais pas encore fusionné (2 PR, sans conflit) :
  - #45 — partie 9 : lire Al-Fâtiha et 14 courtes sourates mot à mot, texte officiel uniquement, **sans voix de récitateur** pour l'instant.
  - #46 — préparation des stores (Apple Kids / Google Familles) + écran parents « Confidentialité ». Rien de payant n'est lancé.
- Pour tester : sur un ordinateur, `git pull` puis `npx expo start --tunnel`, scanner le QR code avec Expo Go (voir `docs/TESTER-SUR-TELEPHONE.md`). Ou l'aperçu https://mehditkd.github.io/alphabet-enfants/ (si GitHub Pages est activé). Essaie : le menu des parties, l'animation de démarrage, Mon alphabet.

## Avancement
- **47 tâches terminées sur 52** (2 en relecture, 1 bloquée, 2 à faire).
- `main` est sain : 1142 tests OK, export web OK.
- Backlog : A41 découpée — la lecture (#45) d'un côté, l'audio du récitateur (A41b, bloquée en attendant ton choix) de l'autre, pour que la recette A53 puisse avancer. Ajout de A67 : petit bug d'affichage d'une carte-réponse sur le web noté le 17/12.
- Reste : relire #45 et #46, A67, puis A53 (recette finale). V1 pas encore terminée.

## Tes décisions
1. Récitateur pour la partie 9 (A41b). **Reco :** choisis un récitateur dont la licence autorise la réutilisation (ex. fichiers verset par verset d'EveryAyah, à vérifier) ; envoie-moi le nom, l'agent documentera la licence. Sans réponse, la V1 sort sans audio et l'enfant lit seul.
2. Fusionner #45 et #46. **Reco :** laisser le relecteur les fusionner demain (#45 puis #46), elles sont propres.
3. Stores (A52, `docs/A-VALIDER.md`) : identifiant `com.mehditkd.alif`, tranche d'âge Apple, contact et page de confidentialité. **Reco :** garder l'identifiant proposé, tranche « 6–8 ans » ou « 5 ans et moins » selon ta cible, et une adresse mail dédiée.
4. Nom définitif de l'app (actuellement « Alif »). **Reco :** vérifie sur les stores que le nom est libre avant les comptes développeur.
5. Enregistrer les 28 sons courts des lettres et les 3 séances de `docs/ENREGISTRER.md`. **Reco :** oui, 5 minutes au total, c'est ce qui améliorera le plus l'app.
6. Faire valider par ton enseignant `docs/A-VALIDER.md` (ordre des lettres, parties 4 à 9). **Reco :** commencer par la partie 1 et la partie 9.

# Résumé du jour — 23 décembre 2026

## Nouveau aujourd'hui
- Fusionné : #45 (partie 9 — lire Al-Fâtiha et 14 courtes sourates mot à mot, texte officiel, sans récitateur), #46 (préparation des stores + écran parents « Confidentialité », rien de payant lancé), #47 (bug corrigé : une carte-réponse pouvait rester invisible sur le web).
- Prêt mais pas encore fusionné : **#48 — recette complète de la V1** (`docs/RECETTE.md`). 28 leçons jouées de bout en bout (parties 1 à 9) à 390 et 360 px, aucune erreur. 4 petits défauts corrigés : mots courts du verset trop petits, mot répété d'un verset accepté dans le désordre (Al-Fâtiha v. 7), « ? » seul en début de ligne, réglages parents lus deux fois par le lecteur d'écran.
- Pour tester : sur un ordinateur, `git pull` puis `npx expo start --tunnel`, scanner le QR code avec Expo Go (`docs/TESTER-SUR-TELEPHONE.md`). Ou l'aperçu https://mehditkd.github.io/alphabet-enfants/ (si GitHub Pages est activé). Essaie : la partie 9 (Al-Fâtiha), l'écran parents « Confidentialité ».

## Avancement
- **50 tâches terminées sur 52** (1 en relecture : A53/#48 ; 1 bloquée : A41b, récitateur).
- `main` est sain : 1182 tests OK, export web OK. #48 se fusionne sans conflit.
- V1 **pas encore terminée** : il manque la fusion de #48 (relecteur, demain) et ta décision sur A41b.

## Tes décisions
1. Récitateur (A41b). **Reco :** si tu n'as pas de récitateur sous licence claire sous la main, sors la V1 sans audio (l'enfant lit seul) et passe A41b en V2 — réponds juste « A41b en V2 ». Sinon, envoie le nom et la source, l'agent notera la licence.
2. Tâches planifiées « Alif ». **Reco :** garde-les jusqu'à la fusion de #48 (le développeur doit pouvoir corriger si le relecteur demande des changements). Ensuite, si A41b passe en V2, tu peux arrêter les trois.
3. Tester avec 2 ou 3 enfants (un Petit, un Grand), sans aide, en notant où ils hésitent. **Reco :** oui, c'est le seul vrai test du « compris sans adulte » ; liste dans `docs/RECETTE.md`.
4. États « À valider » affichés aux parents avant publication (`docs/A-VALIDER.md`). **Reco :** les garder tant que ton enseignant n'a pas validé le contenu.
5. Toujours ouvertes (voir hier) : nom définitif, identifiant `com.mehditkd.alif`, tranche d'âge Apple, contact, enregistrements (`docs/ENREGISTRER.md`), validation par ton enseignant. **Reco :** commencer par l'enseignant (parties 1 et 9) et les enregistrements.
6. Branches fusionnées à supprimer à la main sur GitHub (proxy de la session refusé) : `task/A41-read-quran`, `task/A52-eas-kids-compliance`, `task/A67-answercard-visibility`.

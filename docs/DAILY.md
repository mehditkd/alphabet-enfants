# Résumé du jour — 14 décembre 2026

## Nouveau aujourd'hui
- Fusionné dans l'app (10 PR) : objectif du jour et série, progrès et rapport pour les parents, crédits et sources, bandeaux d'unité qui répondent toujours (hier soir) ; trésors et « maison des lettres », fêtes de fin d'unité et de partie, partie 2 (lettres attachées : trouver la lettre dans un mot, écrire les formes), icône et écran de démarrage, accessibilité « sans adulte », partie 4 (voyelles courtes fatha, kasra, damma).
- Prêt mais pas encore fusionné (4 PR en relecture) : partie 3, lettres qui ouvrent les sourates (#31, corrigée) ; partie 5, tanwin (#33) ; partie 6, voyelles longues (#34) ; partie 7, soukoun (#35). Ordre de fusion : #31, #33, #34, #35.
- Pour tester : sur un ordinateur, `git pull` puis `npx expo start --tunnel` dans le dossier, et scanner le QR code avec Expo Go. Essaie : finir une unité (fête + trésor), la maison des lettres (bouton doré en bas à gauche), la partie 2 et la partie 4.

## Avancement
- **33 tâches terminées sur 43** (4 en relecture, 6 à faire).
- `main` est sain : 977 tests OK, export web OK.
- Ajout de A40a2 : rendre jouable l'exercice « J'assemble » de la partie 2 (prévu au cahier des charges, signalé par le relecteur).
- Reste après la relecture : A40g (chadda), A41 (Al-Fatiha et courtes sourates avec récitateur), A52 (préparation des stores, sans dépense), A53 (recette finale).

## Tes décisions
1. 4 PR attendent la relecture et bloquent A40g puis A41. **Reco :** lancer le relecteur en premier demain, dans l'ordre #31, #33, #34, #35.
2. Choix du nom de l'app (Alif · Les lettres de Nour · Alif et Nour). **Reco :** « Alif et Nour », plus facile à trouver sur les stores ; vérifie qu'il est libre.
3. Pour A41 il faut un récitateur verset par verset avec une licence claire. **Reco :** dis-moi si tu as un récitateur préféré ; sinon l'agent proposera une source libre et attendra ton accord.
4. Les choix pédagogiques des parties 2 à 7 s'accumulent dans `docs/A-VALIDER.md`. **Reco :** montrer d'abord à ton enseignant l'ordre des parties 4 à 7 et les transcriptions (« bane », « baa », « ab »).
5. Questions d'hier toujours ouvertes : conditions du texte du Complexe du Roi Fahd et ta citation pour la voix ; « mode test » pour tout débloquer. **Reco :** oui au mode test, très utile pour tester les parties 3 à 7 sans tout refaire.
6. Supprimer sur GitHub les branches déjà fusionnées (le proxy refuse aux agents). **Reco :** quand tu as 2 min, sans urgence.

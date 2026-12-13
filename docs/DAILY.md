# Résumé du jour — 13 décembre 2026

## Nouveau aujourd'hui
- Fusionné dans l'app (9 PR) : chemin vivant style Duolingo, boutons qui s'enfoncent et transitions, écrans de début et de fin de leçon, son des lettres instantané, exercices de reconnaissance (points en orange, indice), tracé au doigt avec démonstration par la lumière de Nour, révision du jour, tutoriel de la première leçon, petits correctifs.
- Prêt mais pas encore fusionné (3 PR en relecture) : objectif du jour et série après la leçon (#22), progrès et rapport de la semaine pour les parents (#23), écran crédits et sources (#24).
- Pour tester : sur un ordinateur, `git pull` puis `npx expo start --tunnel` dans le dossier, et scanner le QR code avec Expo Go. Essaie : première leçon (tutoriel), une leçon avec tracé de ب, le bouton de révision en haut du chemin.

## Avancement
- **23 tâches terminées sur 41** (3 en relecture, 15 à faire). Le total monte car la grosse tâche des sections 2 à 8 (A40) a été découpée en 7 (une par section).
- `main` est sain : 821 tests OK, export web OK.
- Ajout de A19 : deux petits suivis du relecteur (bandeau d'unité qui ne réagit pas hors section 1 ; écrans `/programme` et `/charte` sans porte parentale).

## Tes décisions
1. 3 PR attendent la relecture ; #22 bloque 3 tâches (A21, A22, A51). **Reco :** lancer le relecteur en premier demain.
2. Beaucoup de choix pédagogiques t'attendent dans `docs/A-VALIDER.md` (A12, A13b, A14, A15, A16, A20, A31, A32). **Reco :** commencer par A16 (lumière de Nour ou main dessinée sans visage ?) et A20 (écran de série à chaque leçon ou seulement la première du jour ?), puis montrer A12/A14 à ton enseignant.
3. Crédits : peux-tu confirmer les conditions d'usage du texte du Complexe du Roi Fahd et comment te citer pour ta voix ? **Reco :** confirmer, pour que « À confirmer » disparaisse de l'écran crédits.
4. Ajouter un « mode test » dans l'espace parents (derrière la porte) pour débloquer toutes les leçons ? **Reco :** oui, petite tâche qui t'aide à tester ; dis-le et je l'ajoute au backlog.
5. As-tu vu des bugs en testant ? **Reco :** une ligne par bug à Claude ; ils deviennent des tâches prioritaires.
6. Supprimer sur GitHub les branches déjà fusionnées (le proxy refuse aux agents). **Reco :** quand tu as 2 min, sans urgence.

# Résumé du jour — 12 décembre 2026

## Nouveau aujourd'hui
- Fusionné dans l'app : charte visuelle et polices, Nour la lanterne, voix, base locale, programme des leçons, tracés des lettres seules, noms de lettres corrigés.
- Prêt mais pas encore fusionné (4 PR en relecture) : chemin des leçons (#8), moteur de leçon (#9), moins de voix + sons de réponse + ta voix pour les 28 lettres + premier style Duolingo (#10), tracés des formes attachées (#11).
- Pour tester : sur un ordinateur, `npx expo start --tunnel` dans le dossier, puis scanner le QR code avec Expo Go. Pour voir les nouveautés non fusionnées, se placer d'abord sur la branche `task/A08-less-voice-answer-sounds` (elle contient #8, #9 et #10).

## Avancement
- **9 tâches terminées sur 33** (4 en relecture, 20 à faire).
- `main` est sain : 246 tests OK, export web OK.
- La tâche « trop fade » (A09) a été découpée en 3 : chemin vivant (A09a), animations et toucher (A09b), écrans de début et de fin de leçon (A09c). Elles attendent la fusion de #10.
- Ajout de A17 : petits correctifs signalés par le relecteur.

## Tes décisions
1. Le blocage principal, c'est la relecture : 4 PR attendent (#8 → #9 → #10 à fusionner dans cet ordre, et #11). **Reco :** lancer le relecteur en premier demain matin.
2. Quels bugs as-tu vus en testant (« buggée ») ? **Reco :** une ligne par bug dans le journal ou à Claude ; ils deviendront des tâches prioritaires.
3. Valider les tracés des formes attachées (A13b, `docs/A-VALIDER.md`), surtout « monter puis redescendre sans lever le doigt » et ـا de bas en haut. **Reco :** regarder les captures `docs/strokes-*.png` sur téléphone.
4. Supprimer à la main sur GitHub les branches déjà fusionnées (le proxy refuse aux agents). **Reco :** faire quand tu as 2 min, sans urgence.

# Checklist « sans adulte » (A51)

Critère de recette (SPEC §1) : un enfant de 4 ans comprend chaque écran seul. Pour chaque écran : **une action**, **consigne dite** (Petits, les premières fois — A08) ou évidente à l'image, **cibles ≥ 64 dp**, **retour immédiat**, **lecteur d'écran** (rôle + nom), « **Réduire les animations** » respecté.

Méthode (2026-12-14) : export web, Chromium à 390 × 844 et 360 × 800, toutes les cibles mesurées (script Playwright, non commité), parcours complet de la première leçon (chemin → bulle → début → découvrir → écouter et toucher → écrire → fin → journée → chemin), feuille de révision avec des données forcées localement. Gardes automatiques : `tests/a11y.test.ts`. Rien n'est encore testé avec de vrais enfants (à faire en recette A53).

Légende : ✅ conforme · 🟡 conforme avec réserve · ⬜ à vérifier sur téléphone ou avec un enfant.

| Écran | Une action | Consigne | Cibles | Retour | Lecteur d'écran | Remarques |
|---|---|---|---|---|---|---|
| Chemin | ✅ la leçon qui pulse | 🟡 rien dit d'office (choix de Mehdi, A08) ; haut-parleur = « Touche la leçon qui brille » | ✅ nœuds 80, bandeaux ≥ 115 de haut, haut-parleur 64 (était 60) | ✅ toucher une leçon fermée : tremblement + retour à la leçon à faire | ✅ leçons et unités fermées ne sont plus annoncées « désactivées » (elles répondent) | Bouton « Parents » 44 de haut : réservé aux adultes (appui long), voulu |
| Bulle « Commencer » | ✅ | ✅ haut-parleur | ✅ haut-parleur 64 (était 56), bouton 85 | ✅ | ✅ | |
| Feuille « Révision du jour » | 🟡 « Réviser » + « Plus tard » | ✅ **nouveau** : « On révise ! Touche le bouton pour commencer. » dit aux Petits les 2 premières fois | ✅ bouton rond 64 (était 60), lettres 64 | ✅ lettre dite au toucher | ✅ fond « Fermer » annoncé comme bouton | Suivi A15 du relecteur traité |
| Début de leçon | ✅ « C'est parti ! » | ✅ lettre dite au toucher ; tutoriel la 1re fois (A16) | ✅ | ✅ | ✅ | |
| Découvrir une lettre | ✅ toucher la lettre | ✅ (A08) | ✅ 230 | ✅ son instantané (A18) | ✅ | |
| Écouter et toucher / par les points / formes / son | ✅ | ✅ consigne dite aux Petits 2 fois, rejouable | ✅ cartes 171 × 176, haut-parleur 96 | ✅ son court, vibration, Nour, bonne réponse montrée calmement | ✅ | |
| Écrire au doigt | ✅ | ✅ consigne dite ; point de départ qui clignote + flèche | ✅ zone ≥ 220 | 🟡 conseils écrits seulement (Petits : point qui clignote, puis démonstration de Nour après 3 essais) | ✅ zone et modèle nommés | Question pour Mehdi (A-VALIDER, A51) |
| Barre de résultat | ✅ « Continuer » | ✅ (son + couleur + icône) | ✅ 85 | ✅ | ✅ | |
| Feuille « On s'arrête ? » | 🟡 deux choix, « Je continue » en premier et en gros | ✅ Nour doux | ✅ | ✅ | ✅ fond annoncé comme bouton | Croix de sortie 56 visible + 10 de marge = 76 au doigt : volontairement discrète (pas de sortie par erreur, et il y a la confirmation) |
| Fin de leçon (étoiles) | ✅ « Continuer » après le décompte | ✅ étoiles et Nour, rien de dit (A08) | ✅ | ✅ | ✅ | |
| Objectif du jour / série | ✅ | 🟡 écrit seulement ; un Petit s'appuie sur Nour, le chiffre et les ronds de la semaine | ✅ | ✅ | ✅ | Pas de voix de félicitation (décision du 12/12) |
| Porte parentale | ✅ bloque l'enfant | — (adultes) | ✅ | ✅ | ✅ | |
| Espace parents, rapport, crédits | — | — (adultes) | 🟡 boutons « retour » 44 + marge | — | ✅ | Écrans d'adulte : 44 dp suffisent |

Non vérifié ici (PR encore en relecture, pas sur `main`) : maison des lettres et écran trésor (#26), fête d'unité (#27), lettre dans un mot (#28), écran de démarrage (#29). À repasser avec cette grille après leur fusion.

Recette A53 (2026-12-23) : ces écrans, toutes les parties 1 à 9 et l'espace parents repassés à 390 et 360 px — voir `docs/RECETTE.md`. Corrigés : mots courts du verset < 64 px, ponctuation seule en début de ligne, interrupteurs parents annoncés deux fois.

## Performance

- ✅ Écriture au doigt : les calques fixes (ligne, routes, traits déjà écrits, pointillés) sont construits une fois par trait au lieu de 30 fois par seconde (horloges d'animation) et à chaque mouvement du doigt.
- ✅ Fin de l'écriture : le minuteur de 650 ms est annulé si l'enfant quitte la leçon pendant ce temps.
- 🟡 28 lecteurs audio créés au démarrage (natif) : gardé, c'est ce qui rend le son des lettres instantané (demande de Mehdi, A18) ; les 28 fichiers font 380 Ko au total.
- ⬜ Fluidité du tracé et du chemin (≈ 70 nœuds dans un ScrollView) à regarder sur un vrai téléphone d'entrée de gamme.

## Accessibilité

- ✅ Page web en français (`lang="fr"`) : les lecteurs d'écran prennent la bonne voix.
- ✅ Tout `Pressable` a un rôle, tout bouton 3D (`Sink`) a un nom, aucun haut-parleur sous 64 dp (`tests/a11y.test.ts`).
- ✅ Contrastes de la charte vérifiés (`tests/theme.test.ts`, A01).
- ✅ « Réduire les animations » respecté partout (A09b et suivants).

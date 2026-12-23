# Recette V1 (A53) — 2026-12-23

Recette faite **sans l'audio du récitateur** : A41b est bloquée (choix du récitateur et de sa licence par Mehdi). La partie 9 se joue donc sans étape « Écoute ».

## Méthode

- `npm ci`, `npm run check` (1188 tests) et `EXPO_OFFLINE=1 npx expo export --platform web` : OK.
- Export web servi en local, joué dans Chromium (Playwright) par un robot qui touche ce qu'un enfant toucherait : « Continuer » quand il existe, sinon une réponse au hasard (donc beaucoup d'erreurs, ce qui teste aussi les retours doux), un trait au doigt sur les zones d'écriture, et les mots du verset dans l'ordre pour la partie 9. Script non commité (comme en A51).
- À chaque écran : erreurs de la console, cibles tactiles mesurées (≥ 64 px pour l'enfant, ≥ 44 px pour l'adulte), capture.
- Tailles : 390 × 844 et 360 × 800. « Réduire les animations » : 3 leçons rejouées avec la préférence système activée.

## Couverture

| Zone | Ce qui a été joué | Résultat |
|---|---|---|
| Partie 1 — lettres seules | Découvre Alif, Découvre Ba, Entraînement u1, Révision u2, famille Fa (dernière leçon) | ✅ jusqu'à la fin (maison, trésor), aucune erreur |
| Partie 2 — lettres attachées | Formes de Ba, Entraînement u1, J'assemble | ✅ |
| Partie 3 — lettres détachées | 1re leçon, Entraînement u1 et u3 | ✅ |
| Parties 4 à 8 — voyelles, tanwin, madd, soukoun, chadda | 1re leçon, Entraînement u1 et u4 de chaque partie | ✅ |
| Partie 9 — lire le Coran | Al-Fâtiha v. 1-2, « Toute la sourate » Al-Fâtiha (jusqu'à la fin), Al-Qâri'a « Toute la sourate » | ✅ après correctifs (voir plus bas) |
| Jeux A61–A64 croisés dans les leçons | répète après moi (micro), défi éclair, nom de la lettre, relie, mémory, chasse… | ✅ aucune erreur ; le défi éclair est long au hasard (attendu) |
| Chemin, menu des parties, maison, Mon alphabet | 390 et 360 px | ✅ aucune cible < 64 px |
| Porte parentale, espace parents, profil, progrès et rapport, programme, crédits, confidentialité | 390 et 360 px | ✅ (une réserve, voir plus bas) |
| « Réduire les animations » | Découvre Alif, Al-Fâtiha v. 1-2, 1re leçon de tanwin | ✅ |

Au total : 28 leçons à 390 px (toutes les sortes de leçons de chaque partie, et la dernière de chaque partie), 9 rejouées à 360 px, 3 en « réduire les animations ». Aucune erreur de console ni d'exception.

## Défauts trouvés et corrigés dans A53

1. **Mots courts du verset trop petits** (partie 9) : un mot d'une ou deux lettres faisait 51 à 62 px de large. Les mots et les cases d'arrivée ont maintenant 64 px au moins (`VerseBoard`, garde dans `tests/a11y.test.ts`).
2. **Mot répété dans un verset** (remarque du relecteur sur #45) : en « Lis le verset », toucher la 2e occurrence d'un mot avant la 1re était accepté et coloriait le mauvais mot ; l'enfant ne lisait plus dans l'ordre. Désormais seul le mot suivant, à sa place, compte, et la lumière de Nour montre celui-là. Pour « Remets les mots dans l'ordre », l'une ou l'autre carte identique reste juste. Cas réel : Al-Fâtiha, verset 7. Test dans `tests/verses.test.ts` (verset trouvé dans les données, rien de tapé).
3. **Ponctuation française seule en début de ligne** : « Combien font six fois huit ? » laissait le « ? » seul sur la ligne suivante (porte parentale), de même pour « ! » et « : » ailleurs. `AppText` remplace au dessin l'espace avant ? ! : ; » (et après «) par une espace insécable (`src/core/frenchSpacing.ts`, testé). Les textes de `fr.ts` et la liste d'enregistrements ne changent pas.
4. **Réglages parents annoncés deux fois** par le lecteur d'écran sur le web : la ligne (nommée) puis l'interrupteur dessiné (sans nom). L'interrupteur dessiné est maintenant caché au lecteur d'écran.

## Réserves (non bloquantes)

- 🟡 Grille des 28 lettres dans « Progrès et rapport » : cases de 38 à 41 px de large (60 de haut). Écran d'adulte, information surtout à lire ; à agrandir si un parent s'en plaint.
- 🟡 La fête « Ta première sourate » et la fête d'unité ne se déclenchent qu'en terminant une unité depuis le chemin ; le robot ouvrant les leçons directement, elles n'ont pas été revues ici (elles l'ont été en relecture de #27 et #45).

## Ce que la recette web ne peut pas vérifier (à faire par Mehdi sur téléphone, `docs/TESTER-SUR-TELEPHONE.md`)

- ⬜ **Avec de vrais enfants** : le critère du cahier des charges (« compris sans adulte ») ne peut être validé que par l'observation de 2 ou 3 enfants de 4 à 10 ans. Suggestion : un Petit et un Grand, première leçon puis une leçon de la partie 4, sans aide, en notant où ils hésitent.
- ⬜ Voix de synthèse et sons des lettres sur l'appareil, micro de « répète après moi », vibrations, rappel parent (notification), fluidité du tracé et du chemin sur un téléphone d'entrée de gamme.
- ⬜ Audio du récitateur (A41b, bloquée).
- ⬜ Contenu pédagogique : toujours `à valider` par l'enseignant (`docs/A-VALIDER.md`).

## Avant publication

- États affichés aux parents (« À valider », « Provisoire »…) : question ouverte dans `docs/A-VALIDER.md`, à trancher par Mehdi.
- Comptes stores, nom définitif, adresse de contact : voir `docs/STORES.md` et `docs/A-VALIDER.md` (section A52). Rien n'a été lancé.

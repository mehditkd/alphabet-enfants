# Publier Alif — configuration EAS et règles des stores enfants (A52)

> Rien ici n'a été lancé : aucun build EAS, aucun compte créé, aucune soumission.
> Chaque étape qui coûte de l'argent ou publie quelque chose attend l'accord de Mehdi.
> Les règles des stores citées sont résumées de mémoire par l'équipe (la documentation en
> ligne n'était pas joignable depuis la session du 22/12) : **à revérifier** sur les pages
> officielles le jour de la soumission.

## 1. Ce qui est prêt dans le dépôt

| Fichier | Contenu |
|---|---|
| `app.json` | identifiant `com.mehditkd.alif` (iOS et Android), description, icônes, déclaration de confidentialité Apple (`ios.privacyManifests` : aucun suivi, aucune donnée collectée, raisons des API système reprises des bibliothèques installées), `usesNonExemptEncryption: false`, permissions Android inutiles bloquées (identifiant publicitaire `AD_ID`, stockage, fenêtres flottantes, médias), sauvegarde Android dans le cloud désactivée, audio **jamais** en arrière-plan |
| `eas.json` | profils `preview` (APK Android à installer soi-même, distribution interne) et `production` (numéro de build incrémenté par EAS). Aucune soumission automatique. |
| `docs/CONFIDENTIALITE.md` | politique de confidentialité (même texte que l'écran Parents → Confidentialité) |
| `tests/store-compliance.test.ts` | vérifie tout cela à chaque `npm run check` (et échoue si une bibliothèque ajoutée déclare une nouvelle raison d'API ou un traceur) |

Permissions finales vérifiées par `expo prebuild` dans un dossier temporaire (22/12) :
- Android (`app.json` + plugins) : `INTERNET`, `MODIFY_AUDIO_SETTINGS`, `RECORD_AUDIO`, `VIBRATE` ; en plus, à l'assemblage, `POST_NOTIFICATIONS` et `RECEIVE_BOOT_COMPLETED` (rappel local d'expo-notifications). `INTERNET` est gardée : React Native en a besoin pour le développement ; l'app n'ouvre aucune connexion (test « src never opens a network connection »).
- iOS : `NSMicrophoneUsageDescription` (texte en français), `ITSAppUsesNonExemptEncryption = false`, plus de mode audio en arrière-plan.

## 2. Ce que Mehdi doit faire (dans l'ordre, rien n'est obligatoire tout de suite)

1. **Choisir le nom définitif** (voir A50) : il change `expo.name`, et l'identifiant `com.mehditkd.alif` s'il faut (il ne pourra plus changer après la première publication).
2. **Compte Expo** (gratuit) : `npx eas-cli@latest login`, puis `npx eas-cli@latest init` dans le dossier (ajoute `extra.eas.projectId` et `owner` dans `app.json` — à committer).
3. **Premier essai Android gratuit** : `npx eas-cli@latest build --profile preview --platform android` → lien vers un APK à installer sur un téléphone Android. Le palier gratuit d'EAS inclut un nombre limité de builds par mois (file d'attente plus lente) : vérifier sur expo.dev avant de lancer.
4. **Comptes des stores (payants)** : Apple Developer Program (abonnement annuel) et Google Play Console (frais d'inscription unique). Uniquement quand Mehdi décide de publier.
5. **Héberger la politique de confidentialité** : les deux stores demandent une adresse web. Le plus simple : la page `docs/CONFIDENTIALITE.md` publiée avec GitHub Pages (branche `gh-pages` déjà utilisée pour l'aperçu), ou toute page à lui.
6. **Adresse e-mail de contact** à indiquer sur les deux fiches (la politique y renvoie).
7. Build de production : `npx eas-cli@latest build --profile production --platform all`, puis `npx eas-cli@latest submit` — seulement après les étapes 1 à 6.

## 3. Apple — catégorie Kids

| Exigence | Alif |
|---|---|
| Pas de publicité ni de SDK d'analyse ou de suivi tiers | ✅ aucun (test « no ads / analytics ») |
| Pas de lien vers l'extérieur, d'achat ni de demande d'avis sans porte parentale | ✅ aucun lien, aucun achat ; espace parents derrière la porte parentale (A30) |
| Pas de données personnelles envoyées | ✅ rien ne sort du téléphone |
| Politique de confidentialité | ✅ dans l'app ; adresse web à fournir (étape 5) |
| Déclaration « App Privacy » dans App Store Connect | répondre **« Données non collectées »** (Data Not Collected) |
| Tranche d'âge (une seule possible) | **à choisir par Mehdi** : 5 ans et moins, 6–8 ans ou 9–11 ans. Proposition : 6–8 ans (milieu de la cible 4–10 ans) |
| Classification d'âge | 4+ (aucun contenu sensible) |
| Chiffrement | « non » (déjà déclaré dans `app.json`) |
| Demande d'autorisation du micro | le message système s'affiche quand l'enfant arrive à un exercice parlé ; il n'est pas lisible par un enfant de 4 ans → voir `docs/A-VALIDER.md`, section A52 |

## 4. Google Play — programme Familles

| Exigence | Alif |
|---|---|
| Public cible (Contenu de l'app → Public cible) | cocher les tranches **5 ans et moins**, **6–8 ans**, **9–12 ans** (à confirmer par Mehdi) |
| SDK autorisés pour les familles uniquement | ✅ aucun SDK publicitaire ni d'analyse |
| Identifiant publicitaire | ✅ permission `AD_ID` retirée ; déclarer « l'app n'utilise pas l'identifiant publicitaire » |
| Formulaire « Sécurité des données » | **aucune donnée collectée, aucune donnée partagée**. Le son du micro reste sur l'appareil et n'est jamais transmis (selon la définition de Google, une donnée traitée seulement sur l'appareil n'est pas « collectée » — à revérifier le jour de la soumission) |
| Publicités | « Non, mon app ne contient pas de publicités » |
| Politique de confidentialité | adresse web (étape 5) |
| Classification du contenu (questionnaire IARC) | aucune violence, aucun contenu sensible → classification la plus basse attendue |
| Accès à l'app | aucune connexion requise ; l'espace parents s'ouvre avec la porte parentale (expliquer le calcul dans « Accès à l'app » pour les examinateurs) |
| Programme « Approuvé par les enseignants » | possible plus tard, gratuit, sur décision de Google |

## 5. Ce qui reste hors de cette tâche

- Captures d'écran et textes de fiche (les captures `docs/*.png` peuvent servir de base).
- Traductions de la fiche dans d'autres langues.
- Lancer un vrai build : attend l'accord de Mehdi (règle 6).

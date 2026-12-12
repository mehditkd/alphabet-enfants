# Journal de l'équipe

Entrées les plus récentes en haut.

## 2026-12-12 05:05 — développeur — A01
- Fait : charte visuelle (`src/components/theme.ts`, `docs/CHARTE.md`) : sable, indigo nuit, or lanterne, menthe pour « juste », abricot doux pour « pas encore » (jamais de rouge ni de croix) ; contrastes WCAG testés. Polices OFL Andika (latin, pour lecteurs débutants) et Noto Naskh Arabic, empreintes dans DATA-SOURCES et tests. Composants : BigButton 3D, AnswerCard à 6 états animés, ProgressBar, SpeakerButton (ondes + halo), AppText/ArabicText, icônes géométriques, Screen, vibrations légères ; respect de « réduire les animations ». Création de `src/i18n/fr.ts`. Démo jouable `/charte`.
- PR : https://github.com/mehditkd/alphabet-enfants/pull/1
- Décisions : polices copiées dans `assets/fonts/` (pas de dépendance npm) ; une famille par graisse (`Andika`, `Andika-Bold`…) pour la fiabilité Android/iOS/web ; erreur = carte abricot + petit point, la bonne réponse est montrée en menthe.
- Reste / problèmes : la démo appelle encore expo-speech directement (remplacé par `Voice` en A03). Vérifié sur le web seulement.

## 2026-12-12 07:55 — mise en place — A00
- Fait : projet Expo SDK 58 + TypeScript + Expo Router ; 28 lettres (`src/core/letters.ts`) ; maîtrise adaptative avec knowledge tracing, confusions et répétition espacée (`src/core/mastery.ts`) ; reconnaissance du tracé : forme, ordre et sens des traits (`src/core/trace.ts`) ; texte coranique officiel KFGQPC + test d'intégrité ; écran provisoire de lettres avec voix de synthèse.
- Prototype web jouable validé dans l'esprit par Mehdi (chemin, écoute, points, formes, tracé, Petits/Grands, Nour la lanterne).
- Souhait de Mehdi : « super intuitif, qui donne envie de revenir, avec un vrai système éducatif derrière, comme Duolingo ».
- Note : depuis le cloud, seuls GitHub et npm sont joignables par le terminal ; lire la doc avec WebFetch.

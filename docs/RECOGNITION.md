# Reconnaissance de la prononciation — étude (A61, 17/12/2026)

Demande de Mehdi : « intègre un système open source de reconnaissance de lettre si ça existe ».

## Ce qui existe

| Projet | Ce que ça fait | Pourquoi pas dans la V1 |
|---|---|---|
| **Quran Muaalem** (obadx, arXiv 2509.00094) — code, données et modèles annoncés open source | Détecte les erreurs de prononciation dans la récitation (phonèmes + sifāt), modèle wav2vec2-BERT multi-niveaux | Fait pour des versets récités, pas une lettre isolée dite par un enfant. Modèle de plusieurs centaines de millions de paramètres : trop lourd pour un téléphone, il faudrait un serveur → la voix de l'enfant partirait sur internet (interdit, SPEC). Licence à vérifier. |
| **IqraEval** (benchmark + modèles, huggingface.co/IqraEval) | Référence ouverte pour la détection d'erreurs de prononciation en arabe (récitation) | Même limite : versets, adultes, modèles serveur. |
| Recherche « lettres isolées » (arXiv 2508.19587, Applied Sciences 2021, projets universitaires) | Montre que les modèles généraux (wav2vec2) **ont du mal** sur les lettres isolées : pas de contexte, quelques centaines de ms, sons emphatiques proches | Pas de modèle prêt à l'emploi pour enfants, rien d'embarquable sur téléphone. |
| Reconnaissance vocale du téléphone (iOS SFSpeechRecognizer, Android SpeechRecognizer, whisper.rn, sherpa-onnx) | Transcrit des mots | Ne juge pas un point d'articulation (ح / ه), très mauvaise sur une syllabe seule ; demande une version compilée de l'app (pas Expo Go) ; selon l'appareil, peut passer par les serveurs Apple/Google. |

## Ce qui est fait dans la V1 (sans rien envoyer sur internet)

- **Répète après moi / Dis le son** : l'enfant appuie sur le micro, l'enregistrement s'arrête tout seul quand il a fini (`src/core/speech.ts`), il réécoute **sa voix puis le modèle** pour comparer.
- **Détection de voix** sur le téléphone : si l'enfant n'a rien dit (ou a chuchoté), Nour dit « Je ne t'ai pas entendu ».
- **Mode « Je vérifie la prononciation »** (espace parents) : l'adulte appuie sur « Bien dit / À refaire » ; c'est la seule note de prononciation enregistrée (compétence `say`).
- La voix est un fichier temporaire, remplacé au suivant ; jamais envoyée.

## Pour une V2 (décision de Mehdi)

1. Enregistrer avec l'accord des parents des exemples de lettres dites par des enfants (bien / mal), validés par l'enseignant.
2. Entraîner un **petit** classifieur (quelques Mo, ex. sur la base des travaux ci-dessus) qui tourne sur le téléphone.
3. Il faut alors une version compilée de l'app (pas Expo Go) : build local, sans service payant.

Sources : arXiv 2509.00094 (Quran Muaalem, obadx.github.io/quran-muaalem), arXiv 2506.07722 et huggingface.co/IqraEval, arXiv 2508.19587, doi:10.3390/app11062508.

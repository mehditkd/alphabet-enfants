# Points à valider par Mehdi

Décision du 2026-12-12 : Mehdi valide lui-même la pédagogie dans un premier temps. Chaque tâche ajoute ici ses points, avec une vérification simple à faire sur téléphone. Cocher `[x]` une fois validé (ou noter la correction voulue dans le journal).

## Programme (A05)

Où regarder : sur le téléphone, écran d'accueil → « Programme (à valider) » (touchez une leçon pour voir ses exercices et les choix proposés, Petits ou Grands). Version texte complète : `docs/CURRICULUM.md`.

- [ ] **Ordre des lettres** de la section 1 : ordre alphabétique de la Qaida, par paquets de 2 à 5 lettres : ا ب · ت ث · ج ح خ · د ذ ر ز · س ش ص ض · ط ظ ع غ · ف ق ك ل · م ن ه و ي.
- [ ] **Révision des lettres qui se ressemblent** en fin de section 1 : ب ت ث ن ي · ج ح خ · د ذ ر ز · س ش ص ض · ط ظ ع غ · ف ق و م (ce dernier groupe « boucles » est une proposition).
- [ ] **Verrou des unités** : on passe à l'unité suivante quand l'enfant reconnaît et associe le son de chaque lettre de l'unité. Le **tracé est travaillé mais ne bloque pas** (la motricité fine varie beaucoup entre 4 et 6 ans). D'accord ?
- [ ] **Longueur des leçons** : Petits 6 à 8 exercices (≈ 3 min), Grands 7 à 12 (≈ 5 min) ; choix de réponse : Petits 2 puis 3, Grands 3 puis 4.
- [ ] **Section 2** : formes début/milieu/fin pour les lettres qui s'attachent, seulement la forme finale pour ا د ذ ر ز و ; puis 3 leçons « J'assemble » avec des combinaisons de 2–3 lettres sans voyelles (dont quelques mots simples). Faut-il plutôt suivre exactement les combinaisons de la page 2 de la Qaida Nourania ?
- [ ] **Section 3** (lettres détachées) : 14 débuts de sourates, du plus simple (Alif Lâm Mîm) au plus long (Kâf Hâ Yâ ʿAyn Sâd). Texte lu depuis les données officielles.
- [ ] **Sections 4 à 8** : une unité par règle (fatha, kasra, damma, puis mélange ; tanwin ×3 ; madd alif/ya/waw ; soukoun ×3 ; chadda ×3), chacune suivie d’un mélange. Détail dans les sections A40c à A40g plus bas.
- [ ] **Section 9** : Al-Fâtiha, puis les sourates 114 à 101 dans cet ordre (en remontant depuis la fin du Coran, ordre habituel d’apprentissage). D'accord sur l'ordre et le point d'arrêt de la V1 ?

## Modèles de tracé (A13)

Où regarder : `docs/strokes-isolated.png` (ouvrir l'image sur le téléphone depuis GitHub) — numéro = ordre du trait, rond blanc = départ, flèche = arrivée. Version interactive : `node scripts/preview-strokes.mjs > /tmp/strokes.html`.

- [ ] **Règle générale** : le corps de la lettre d'abord, de droite à gauche, puis les points (de droite à gauche, le point du haut de ث ش en dernier).

Points les plus discutables (le modèle fait ainsi : est-ce juste ?) :
- [ ] **ه** : un seul trait qui part du haut et fait la boucle.
- [ ] **ك** : le corps d'abord (de haut en bas puis vers la gauche), puis le petit signe intérieur en second trait.
- [ ] **ح ج خ** : départ en haut à gauche du petit trait, vers la droite, puis la grande courbe vers le bas et la gauche ; points ensuite.
- [ ] **ص ض** : départ à la jonction à gauche de la boucle, la boucle, puis la queue vers la gauche.
- [ ] **ط ظ** : le corps (boucle) d'abord, puis le trait vertical de haut en bas, puis le point de ظ.

## Modèles de tracé des formes attachées (A13b)

Où regarder : `docs/strokes-initial.png`, `docs/strokes-medial.png`, `docs/strokes-final.png` (même lecture que pour A13 : numéro = ordre, rond blanc = départ, flèche = arrivée). Version interactive : `node scripts/preview-strokes.mjs initial` (ou `medial`, `final`). Les lettres ا د ذ ر ز و n'ont que la forme finale (elles ne s'attachent jamais à la lettre suivante).

- [ ] **Règle générale du début et de la fin** : forme du début = on commence comme la lettre seule et on finit sur l'attache à gauche ; formes du milieu et de la fin = on **part de l'attache à droite** (là où arrive le stylo depuis la lettre précédente).
- [ ] **On monte puis on redescend sans lever le doigt** sur un même trait quand on le rencontre en chemin : la dent de ـبـ ـب, la hampe de ـلـ ـل ـك, le haut de ـد ـر. D'accord, ou préférez-vous qu'on lève le doigt ?
- [ ] **ـا (alif final)** : tracé **de bas en haut** (on arrive par la droite et on monte), alors que l'alif seul se trace de haut en bas.
- [ ] **Boucles du milieu et de la fin** (ـفـ ـف ـق ـصـ ـص ـطـ ـط ـمـ ـم ـو) : on arrive par la droite, on longe le bas de la boucle vers la gauche, on monte, on passe par le haut vers la droite, on redescend, puis on repasse sous la boucle avant de continuer.
- [ ] **ـعـ ـع** : la tête en montant par la droite et en redescendant par la gauche (sens inverse des aiguilles d'une montre). **عـ** : la tête de droite à gauche, la petite lèvre vers la droite, puis retour vers l'attache.
- [ ] **ـجـ ـج** : on arrive par la droite, on va jusqu'au bout du chapeau et on revient, puis la descente.
- [ ] **كـ** : un seul trait depuis le haut. **ـكـ** : deux traits, la base d'abord (de droite à gauche), puis le trait du haut. **ـك** : comme ـل, puis le petit signe en dernier.
- [ ] **ه attaché** (هـ ـهـ ـه) : modèles les moins sûrs, à regarder en priorité.

## Noms des lettres (A06)

Où regarder : `/programme` (appui long sur « Parents » en bas du chemin) ou `docs/CURRICULUM.md`.

- [ ] **ح et ه** : jusqu'ici, les deux lettres auraient été affichées « Ha ». Pour que l'enfant ne voie jamais deux lettres du même nom, ه s'écrit **Ha** et ح s'écrit **Ḥa** (avec un point dessous, comme Ṭa et Ẓa pour ط et ظ). Préférez-vous une autre écriture (par exemple « Hâ » pour ه, ou des points aussi sur Ṣad / Ḍad pour être cohérent) ?

## Le chemin des leçons (A10)

Où regarder : l'écran d'accueil de l'app (le chemin). Pour les écrans adultes : appui long (1 seconde) sur « Parents » tout en bas du chemin.

- [ ] **Phrases de Nour sur le chemin** (`docs/RECORDING-LIST.md`, clés `path.*`) : « Touche la leçon qui brille pour commencer ! », « Pas encore ! D'abord, la leçon qui brille. », « Une nouvelle lettre t'attend : » + nom de la lettre, etc. Formulation adaptée à un enfant de 4 ans ?
- [ ] **Reprise avant l'unité suivante** : quand toutes les leçons d'une unité sont faites mais que les lettres ne sont pas encore bien sues, le chemin fait refaire la dernière leçon de l'unité (Nour dit « On s'entraîne encore un peu avec ces lettres »). Est-ce le bon comportement, ou préférez-vous laisser passer avec une révision plus tard ?
- [ ] **Premier lancement** : un profil « Mon enfant » (niveau Petits, objectif 1 leçon par jour) est créé tout seul pour que l'enfant puisse commencer tout de suite ; le parent le renommera et le réglera dans l'espace parent (A30).

## Le moteur de leçon (A11)

Où regarder : sur le chemin, toucher la leçon qui brille puis « Commencer ».

- [ ] **Petits : un seul toucher pour répondre.** Les Petits (4–6 ans) répondent en touchant une carte, sans bouton « Vérifier » (une action par écran). Les Grands touchent une carte puis « Vérifier » (ils peuvent changer d'avis). D'accord ?
- [ ] **Erreurs reposées en fin de leçon** : une question ratée revient à la fin (cartes dans un autre ordre), au plus 2 fois. La bonne réponse est montrée en vert, avec son nom dit à voix haute, sans aucun mot négatif.
- [ ] **Étoiles** : comptées sur les réponses du premier coup — 3 étoiles à partir de 90 % de bonnes réponses, 2 à partir de 70 %, sinon 1. Finir une leçon donne toujours au moins une étoile.
- [ ] **Relances** : si l'enfant ne fait rien pendant 12 secondes, Nour répète la consigne ; après une réponse, au bout de 9 secondes elle rappelle « Appuie sur le bouton pour continuer ».
- [ ] **Nouvelles phrases** (`docs/RECORDING-LIST.md`) : « Voici les formes de la lettre… », « Cette forme, c'est quelle lettre ? Touche-la. », « On revoit celles d'avant. Tu vas y arriver ! », « Tu veux t'arrêter ? Tu pourras continuer plus tard. », « Trois étoiles, c'est parfait ! ».
- [ ] **Assemblage** pas encore dans les leçons (il arrive avec A40) : les leçons sont donc un peu plus courtes pour l'instant. Le tracé y est depuis A14.

## L'espace parents (A30)

Où regarder : en bas du chemin, appui long (1 s) sur « Parents ».

- [ ] **Porte parentale** : une multiplication écrite en lettres (« Combien font sept fois huit ? », facteurs 3 à 9), réponse en chiffres sur un pavé. Mauvaise réponse → nouvelle question ; 3 erreurs de suite → pavé bloqué 30 s. Une fois ouverte, la porte reste ouverte 5 minutes (le temps de passer d'un écran parent à l'autre). Assez difficile pour un enfant de 8–10 ans qui connaît ses tables ?
- [ ] **Qui joue** : le parent choisit l'enfant qui joue (« Faire jouer ») ; un nouveau profil devient l'enfant qui joue. L'enfant ne change jamais de profil lui-même (pas de menu pour lui).
- [ ] **Niveaux** décrits aux parents : « Petits · 4 à 6 ans — 2 à 3 choix, tout à l'oral, un seul toucher pour répondre » ; « Grands · 6 à 10 ans — 3 à 4 choix, consignes écrites, bouton Vérifier ».
- [ ] **Pause de la série** : aujourd'hui et demain seulement, depuis la fiche de l'enfant (« Un jour de pause ne casse pas la série »). Faut-il pouvoir choisir plusieurs jours (vacances) ?
- [ ] **Rappel quotidien** (notification locale, pour le parent) : « Alif — C'est un bon moment pour une petite leçon avec Yasmine et Nour. » Heure réglable par pas de 15 min (18 h par défaut), sans son. D'accord avec le texte ?
- [ ] **Vitesse de la voix** : Lente / Normale / Rapide, appliquée à la voix de synthèse seulement (les enregistrements de Mehdi gardent leur vitesse).
- [ ] **Supprimer un profil** : définitif, après confirmation ; impossible de supprimer le dernier enfant.

## Exercices de reconnaissance (A12)

Où regarder : `docs/recognition-a12.png` (de gauche à droite : nouvelle lettre, « trouve par les points » avec son indice, erreur expliquée chez les Grands, « cette forme, c'est quelle lettre ? » avec ses formes). Sur le téléphone : leçon « Découvre Tha » (points) et section 2 (formes).

- [ ] **Les points en couleur** : dans « trouve la lettre avec ces points » et sur l'écran « Nouvelle lettre », les points des lettres sont dessinés en orange foncé, le corps en bleu nuit, pour que l'enfant regarde les points. D'accord ?
- [ ] **L'indice** (corps pâle + points à trouver, et « 2 points au-dessus » écrit pour les Grands) s'affiche tant que la lettre n'est pas bien reconnue (estimation < 0,6, soit environ 2 bonnes réponses), et toujours quand l'exercice revient après une erreur. Ensuite l'enfant ne fait qu'écouter et choisir parmi les lettres qui se ressemblent.
- [ ] **Nouvelle lettre** : l'enfant doit toucher la grande lettre une fois (il l'entend) avant que « Continuer » s'allume ; la lettre « respire » pour inviter à la toucher.
- [ ] **Après une erreur** (trouve par les points, Grands) : une ligne explique « Tha : 3 points au-dessus ».
- [ ] **Associer les formes** : après la réponse, les formes de la lettre s'affichent côte à côte dans le bandeau, celle demandée encadrée en or ; les Grands lisent aussi « au début / au milieu / à la fin » sous la forme.

## Exercice de tracé (A14)

Où regarder : `docs/trace-a14.png` (de gauche à droite : début du tracé de ب avec la route pâle, les pointillés et le point de départ vert avec sa flèche ; trait fait à l'envers avec le conseil « Commence par la droite » ; démonstration par la lumière de Nour ; ج terminé). Sur le téléphone : leçon « Découvre Alif » ou « Découvre Ba », 4e exercice.

- [ ] **Un trait à la fois** : l'enfant trace les traits du modèle dans l'ordre (le corps, puis les points). Chaque trait est vérifié quand le doigt se lève : réussi → il devient un trait propre à l'encre ; pas encore → il s'efface doucement, la zone tremble un peu et un conseil s'écrit. D'accord avec cette façon de faire (plutôt que de vérifier la lettre entière à la fin) ?
- [ ] **Conseils écrits** (jamais dits, décision A08) : « Commence là où la flèche clignote. », « Commence par la droite. », « D'abord le grand trait, les points à la fin. », « Touche le point qui clignote. », « Suis bien les pointillés. ». Les Petits s'appuient surtout sur le point vert qui clignote et la flèche qui court sur le début du trait.
- [ ] **3 essais puis démonstration** : après 3 essais ratés sur un trait, la lumière de Nour dessine le trait (« Regarde, Nour te montre. »), puis l'enfant réessaie avec plus de tolérance (« À toi ! »). Après 3 nouveaux essais, le trait se dessine tout seul pour que l'enfant ne soit jamais bloqué.
- [ ] **Tolérance** : un Petit peut s'écarter en moyenne d'environ 16 % de la zone d'écriture, un Grand d'environ 15 %, et 21 % après la démonstration. Un toucher très court là où un trait est attendu n'est pas compté comme une erreur. Trop facile, trop dur ?
- [ ] **Ce qui compte comme réussi** : la lettre écrite **sans démonstration** compte comme une bonne réponse (maîtrise, série, étoiles), même avec quelques essais ratés. Avec la démonstration, le bandeau reste vert (« Tu l'as écrite, bravo ! ») mais la compétence « tracer » ne progresse pas autant. Un tracé n'est jamais reposé en fin de leçon.
- [ ] **Ligne d'écriture** en pointillés sous la lettre, comme dans un cahier ; toutes les lettres à la même échelle (alif grand, dal petit, ra qui descend sous la ligne).

## Révision du jour (A15)

Où regarder : `docs/review-a15.png` (de gauche à droite : la feuille « Révision du jour » ouverte depuis le bouton aux flèches en haut du chemin, l'écran de début de la révision, la feuille une fois la révision faite). Sur le téléphone : le bouton apparaît en haut du chemin le lendemain d'une leçon (quand au moins 2 compétences sont « à revoir »).

- [ ] **Quand la proposer** : dès que l'enfant connaît au moins 2 lettres et qu'au moins 2 compétences sont arrivées à leur date de révision (répétition espacée : 10 min après une erreur, 1 jour, 3 jours, 7 jours…). Une seule révision par jour ; elle compte pour l'objectif du jour et la série.
- [ ] **Où la proposer** : un bouton rond (deux flèches, point doré qui respire) en haut du chemin, à côté du haut-parleur. Elle ne bloque jamais le chemin : la leçon qui brille reste la même. Faut-il plutôt la mettre sur le chemin comme une leçon à faire avant la suivante ?
- [ ] **Taille** : 6 exercices pour les Petits (environ 2 min), 9 pour les Grands ; au plus 1 tracé (Petits) ou 2 (Grands), jamais en premier.
- [ ] **Ce qui est revu** : reconnaître, son, tracé des lettres déjà travaillées (pas les formes attachées pour l'instant). D'abord ce qui est en retard (le moins su d'abord, et à égalité les lettres que l'enfant confond), puis ce qui n'est pas encore maîtrisé, puis ce qui a été vu il y a le plus longtemps. Une compétence par lettre avant d'en reprendre une deuxième, et jamais deux fois la même lettre d'affilée.
- [ ] **Confusions** : si l'enfant a déjà pris ت pour ث, un exercice sur ت vient juste après celui sur ث (contraste), et ت est proposée parmi les cartes de ث. Les lettres qui se ressemblent et que l'enfant connaît se trouvent « par les points ».

## Tutoriel de la première leçon (A16)

Où regarder : `docs/tutorial-a16.png` (de gauche à droite : « C'est parti ! », toucher la grande lettre, toucher la bonne carte, « Continuer » du bandeau, tracé guidé). Sur le téléphone : un nouvel enfant, leçon « Découvre Alif ».

- [ ] **La lumière de Nour au lieu d'une main** : le cahier des charges parle d'une « main animée » ; pour respecter la règle « aucune image d'être vivant », c'est une petite lumière dorée qui arrive, appuie (un anneau s'élargit) et se relève là où il faut toucher, et qui glisse le long du trait à écrire. Une main (dessin simple, sans visage) serait-elle acceptable, ou garde-t-on la lumière ?
- [ ] **Quand elle guide** : la première fois que chaque geste arrive dans la leçon (toucher la lettre puis « Continuer », choisir une carte, écrire au doigt), plus « C'est parti ! ». Les exercices suivants sont libres ; Nour dit alors « À toi maintenant ! » (Petits). Au début : « Touche là où la lumière te montre. » (Petits).
- [ ] **On ne peut pas se tromper** : pendant un choix guidé, les autres cartes sont pâles et ne réagissent pas ; toucher ailleurs fait revenir la lumière.
- [ ] **Ce qui compte** : un choix guidé n'est pas compté (ni maîtrise, ni étoiles : la réponse a été montrée). Le tracé guidé compte normalement (l'enfant écrit vraiment la lettre).
- [ ] **Une seule fois** : le tutoriel (et la salutation de Nour) ne revient pas quand l'enfant rejoue la leçon après l'avoir finie.

## Objectif du jour et série après la leçon (A20)

Où regarder : `docs/day-a20.png` (4e jour d'affilée, objectif de 2 leçons, 1 faite). Sur le téléphone : finir une leçon, puis « Continuer » sur l'écran des étoiles.

- [ ] **Un écran de plus après les étoiles** : il vient seulement tant que la leçon compte pour l'objectif du jour (et sur celle qui l'atteint). Une fois l'objectif atteint, les leçons suivantes ramènent directement au chemin. Préfères-tu cet écran à chaque leçon, ou seulement à la première du jour ?
- [ ] **Ce qu'on y voit** : Nour s'illumine davantage quand la série grandit, le nombre de jours passe de N à N+1, la semaine (lundi → dimanche) allume la pastille du jour, puis les étoiles de l'objectif se remplissent une à une. Aucun son, rien n'est dit ; une légère vibration à chaque étape.
- [ ] **Jamais de perte brutale** : un jour passé sans leçon est un rond pâle (« repos »), jamais rouge ni barré ; un jour de pause (choisi par le parent) a un croissant de lune bleu et ne casse pas la série. Après une interruption : « Une nouvelle série commence ! ».
- [ ] **Titres** (écrits) : « Objectif du jour atteint ! », « Ta plus longue série ! » (à partir de 2 jours), « Ta série grandit ! », « Ta série commence ! », « Encore une leçon de faite ! ». Le croissant de lune pour la pause te convient-il ?

## Progrès et rapport de la semaine (A31)

Où regarder : `docs/report-a31.png` (semaine, conseil, lettres avec le détail de ج, lettres qui se mélangent). Sur le téléphone : espace parents → « Progrès et rapport » sous le profil d'un enfant.

- [ ] **Lettre « maîtrisée »** : reconnaître la lettre et associer son son sont maîtrisés (estimation ≥ 0,9), ainsi que toute autre compétence déjà travaillée (tracé, formes). Sinon « en cours » dès la première réponse. Faut-il exiger aussi le tracé ?
- [ ] **Semaine** : du lundi au dimanche (comme l'écran de la journée), avec « semaine dernière » en choix. Leçons, temps, part de bonnes réponses, jours de lecture, lettres travaillées.
- [ ] **Confusions** : les deux sens sont regroupés (ب prise pour ت et ت pour ب) ; « réglé » quand les deux lettres sont reconnues de façon sûre. Trois au plus, celles à travailler d'abord.
- [ ] **Le conseil (un seul, dans cet ordre)** : première leçon pas encore faite → s'asseoir à côté ; aucune leçon cette semaine → moment fixe, 3 minutes ; deux lettres mélangées au moins 2 fois → les écrire côte à côte et compter les points (ou comparer la forme si les points sont pareils) ; moins de 60 % de bonnes réponses sur 10 réponses ou plus → refaire une leçon réussie ; tracé faible (< 0,5 après 2 essais) → tracer du doigt dans l'air, le sable, une feuille ; moins de 3 jours de lecture → la régularité ; 4 révisions ou plus en attente → le bouton de révision ; 5 jours ou plus et 85 % ou plus → proposer une leçon de plus par jour ; sinon → félicitations et « montre-moi une lettre ». Textes dans `src/i18n/fr.ts` (`parents.report.advice`) : à relire et corriger librement.

## Crédits et sources (A32)

Où regarder : `docs/credits-a32.png`. Sur le téléphone : espace parents → « Crédits et sources ».

- [ ] **Texte et police du Coran** : affichés « À confirmer » avec « Conditions d'usage du Complexe du Roi Fahd ». Une fois les conditions confirmées, passer `quranText` et `quranFont` en `ok` dans `src/core/credits.ts` (et la ligne de `DATA-SOURCES.md`). Faut-il citer le Complexe autrement (nom exact, mention demandée) ?
- [ ] **Votre voix** : « Voix de Mehdi, enregistrée pour Alif ». Voulez-vous être cité ainsi, autrement, ou pas nommé ?
- [ ] **Encart « Les données restent sur ce téléphone »** : « pas de publicité, pas de traceur, pas de compte, rien n'est envoyé ». C'est vrai aujourd'hui ; à garder vrai (et à relire avant la publication, avec la politique de confidentialité des stores, A52).
- [ ] **États affichés aux parents** (« Vérifié », « À confirmer », « À valider », « Provisoire ») : utiles pendant la V1 ; à mettre à jour avant la publication (A53), ou à masquer ?

## Trésors et maison des lettres (A21)

Où regarder : `docs/house-a21.png` (bouton maison sur le chemin, écran « Nouveau trésor ! », maison décorée). Sur le téléphone : bouton doré rond en bas à gauche du chemin ; après une leçon qui gagne un trésor, écran « Nouveau trésor ! ».

- [ ] **Ce qu'on gagne** : 12 motifs géométriques (étoile à 8 branches, rosace, zellige, arche) avec les étoiles des leçons (3, 6, 10, 15, 21, 28, 36, 45, 55, 66, 78, 91 étoiles au total, révisions et leçons refaites comprises) ; 8 lanternes avec la plus longue série de jours (1, 2, 3, 5, 7, 10, 14, 21 jours). La première leçon bien faite donne déjà un motif et une lanterne. Ces paliers te conviennent-ils ?
- [ ] **Rien ne se perd** : un trésor gagné reste pour toujours (la lanterne dépend de la *meilleure* série, pas de la série en cours). Rien ne s'achète, pas de monnaie.
- [ ] **La maison** : 3 crochets pour des lanternes, 6 niches pour des motifs, une frise « Mes lettres » avec les lettres apprises (touchées, elles sont dites en arabe) et Nour à la porte. L'enfant touche un trésor : il va à la place qui brille ; il touche une place pour la choisir ; il retouche le trésor pour l'enlever. Faut-il plus de places (pièces à débloquer) plus tard ?
- [ ] **Voix** : seule la consigne « Touche un trésor pour décorer ta maison. » est dite, aux Petits, les 2 premières visites (comme les consignes des leçons, A08) ; le haut-parleur la répète. Aucun son, aucune musique.
- [ ] **Écran « Nouveau trésor ! »** après les étoiles et l'écran de la journée, avec deux boutons : « Dans ma maison » (grand, doré) et « Plus tard ». Deux boutons pour un Petit, ou un seul ?

## Célébrations de fin d'unité et de partie (A22)

Où regarder : `docs/celebration-a22.png` (unité 4 de la partie 1, unité 7 de la partie 2, fin de la partie 2). Sur le téléphone : finir la dernière leçon d'une unité, quand ses lettres sont maîtrisées.

- [ ] **Quand fêter une unité** : au moment exact où l'unité suivante s'ouvre sur le chemin (toutes les leçons faites **et** les lettres maîtrisées). Si les lettres ne sont pas encore sûres, pas de fête : le chemin propose de refaire la dernière leçon, et la fête vient quand c'est acquis (même pendant une révision du jour). Faut-il plutôt fêter dès la dernière leçon finie ?
- [ ] **Fin de partie** : une seule grande fête (médaille dorée, toutes les lettres de la partie qui s'allument une à une) à la place de celle de l'unité. Pour la partie 2 (lettres attachées), les lettres sont montrées seules : faut-il montrer leurs formes attachées ?
- [ ] **Voix** : rien n'est dit automatiquement (pas de félicitations parlées, décision du 12/12) ; toucher une lettre dit son nom et son son. Le cahier des charges parle d'« animation et voix » : faut-il dire les lettres de l'unité une fois, ou une phrase enregistrée par vous ?
- [ ] **Ordre des écrans** après une leçon : étoiles → journée (objectif, série) → fête de l'unité → (trésors, A21) → chemin. Trop d'écrans d'affilée pour un petit ?
- [ ] La « grande fête de la première sourate lue » viendra avec la partie 9 (A41).

## Partie 2 — lettres attachées : la lettre dans un mot, écrire les formes attachées (A40a)

Où regarder : `docs/joined-a40a.png` et `docs/CURRICULUM.md` (partie 2 : chaque exercice « Lettre dans un mot » montre la chaîne de lettres). Sur le téléphone : leçons de la partie 2.

- [ ] **« Quelle est la lettre en couleur ? »** : une chaîne de 3 lettres attachées, sans voyelles, la lettre à trouver en couleur (les autres en pâle), trois petits traits dessous montrent sa place (début, milieu, fin) ; l'enfant touche la lettre seule parmi 3 (Petits) ou 4 (Grands) cartes. Est-ce un bon exercice pour cette étape de la Qaida ?
- [ ] **Les chaînes de lettres** : choisies automatiquement (toujours les mêmes) parmi 12 lettres aux formes bien différentes, jamais de la famille de la lettre cherchée, sans لا. Ce ne sont pas des mots voulus ; certaines forment par hasard un mot (ex. قلم, نور, من). Merci de vérifier la liste complète dans `docs/CURRICULUM.md` (aucune ne doit gêner) ; une chaîne peut être remplacée sur demande.
- [ ] **Écrire les formes attachées** : chaque leçon « Les formes de … » fait écrire la forme du début (Petits) et de la fin (Grands) ; ا د ذ ر ز و : la forme de fin. Les entraînements font écrire une forme par lettre (parfois celle du milieu, plus difficile pour un Petit : à garder ?). L'écriture ne bloque pas le passage à l'unité suivante, comme en partie 1.
- [ ] **Leçons « J'assemble »** : l'exercice « assembler » est jouable depuis A40a2 (voir la section A40a2 plus bas) ; chaque chaîne est d'abord vue avec une lettre en couleur, puis assemblée.
- [ ] **Ordre d'une leçon de formes** (Petits 7, Grands 10) : voir les formes → forme du début → la trouver dans un mot → forme de la fin → l'écrire → forme du milieu → la fin dans un mot ; Grands : le milieu dans un mot, écrire la fin, encore le milieu.

## Icône, écran de démarrage et nom de l'app (A50)

Où regarder : `docs/icon-a50.png` (icône iPhone, icône Android ronde, icône à thème d'Android 13, petites tailles, écran de démarrage). Sur le téléphone, ce n'est visible qu'avec une version installée (Expo Go garde sa propre icône) : sur le web, l'onglet montre la petite icône et l'app s'ouvre sur Nour qui s'illumine.

- [ ] **Icône** : Nour la lanterne dorée, allumée (4 perles, étoile dorée, comme après une longue série), sur un ciel indigo de nuit avec un treillis d'étoiles à huit branches et des rayons. Aucun texte (un enfant de 4 ans reconnaît la lanterne, pas un mot). D'accord, ou préférez-vous une lettre ا sur l'icône ?
- [ ] **Écran de démarrage** : la même lanterne sur la nuit (`#22234F`) ; dans l'app, elle grandit un peu comme si elle s'allumait puis la nuit s'efface vers le chemin (moins d'une seconde, simple fondu si « Réduire les animations »). Pas de son.
- [ ] **Nom de l'app** — trois propositions (le nom affiché reste « Alif » tant que vous n'avez pas choisi ; il se change dans `app.json`, `name`) :
  1. **Alif** — sous-titre sur les stores : « J'apprends à lire l'arabe ». Court, c'est la première lettre et le début de tout ; déjà le nom du projet. Risque : nom très courant, d'autres apps s'appellent déjà ainsi (le sous-titre aide à le trouver).
  2. **Les lettres de Nour** — met en avant la mascotte que l'enfant connaît, en français, facile à dire pour un enfant et à retrouver pour un parent. « Nour » (la lumière) rappelle la lanterne.
  3. **Alif et Nour** — garde « Alif » (le sujet : l'alphabet) et ajoute la mascotte, ce qui le rend plus facile à distinguer des autres « Alif ».
  Recommandation de l'équipe : 2 ou 3, plus faciles à distinguer sur les stores. Les stores n'ont pas pu être consultés depuis le cloud : vérifier sur l'App Store et Google Play que le nom choisi est libre (A52).

## Accessibilité et « sans adulte » (A51)

Où regarder : `docs/SANS-ADULTE.md` (grille écran par écran). Sur le téléphone, avec un profil Petits : touchez le bouton « Révision du jour » (flèches en rond, en haut du chemin) quand il apparaît.

- [ ] **Feuille « Révision du jour »** : Nour dit « On révise ! Touche le bouton pour commencer. » aux Petits, les 2 premières fois seulement (comme les consignes des exercices, A08). Rien n'est dit aux Grands ni quand la révision est faite. D'accord ?
- [ ] **Conseils de l'écriture au doigt** (« Commence par la droite », « N'oublie pas les points »…) : écrits seulement, donc invisibles pour un Petit, qui s'appuie sur le point qui clignote puis la démonstration de Nour. Faut-il les **dire** aux Petits (phrases déjà dans `RECORDING-LIST.md`) ou garder le silence (A08) ?
- [ ] **Croix pour quitter une leçon** : gardée un peu plus petite que les autres boutons (56 dp, 76 au doigt avec la marge), comme Duolingo, pour éviter les sorties par erreur ; une confirmation suit. D'accord ?

## Partie 3 — les lettres détachées qui ouvrent certaines sourates (A40b)

Où regarder : `docs/openings-a40b.png` (découvrir l'ouverture de la sourate 19, « Quelles lettres vois-tu ? », « Quel début de sourate entends-tu ? », barre de résultat) et `docs/CURRICULUM.md` (partie 3 : chaque exercice donne les lettres séparées et la référence, ex. 2:1). Sur le téléphone : la partie 3 s'ouvre après « J'assemble 3 ».

- [ ] **Texte affiché** : l'ouverture est le premier mot du verset dans les données officielles (KFGQPC, police Uthmanic Hafs), coupé au premier espace, avec tous ses signes (madd ٓ, et le signe de pause ۚ pour 10:1, 13:1, 27:1, 38:1, 50:1, 68:1) ; rien n'est tapé. Un test vérifie que les lettres entendues sont exactement celles du texte officiel. D'accord pour garder les signes de pause, ou faut-il montrer le verset entier quand il est court ?
- [ ] **Les 14 ouvertures et leur ordre** (3 unités, celles du squelette A05) : unité 1 — 2:1 (Alif Lâm Mîm), 10:1 (Alif Lâm Râ), 7:1 (Alif Lâm Mîm Sâd), 13:1 (Alif Lâm Mîm Râ) ; unité 2 — 20:1 (Ṭâ Hâ), 27:1 (Ṭâ Sîn), 26:1 (Ṭâ Sîn Mîm), 36:1 (Yâ Sîn) ; unité 3 — 38:1 (Sâd), 50:1 (Qâf), 68:1 (Nûn), 40:1 (Ḥâ Mîm), 42:2 (ʿAyn Sîn Qâf), 19:1 (Kâf Hâ Yâ ʿAyn Sâd). Les ouvertures identiques d'autres sourates (ex. 3:1, 29:1) ne sont pas répétées. Ordre et regroupement à valider.
- [ ] **Prononciation** : la voix dit le **nom** de chaque lettre l'une après l'autre (voix de synthèse : « alif, lām, mīm »), pas la récitation avec les allongements. Il faudrait un enregistrement de chaque ouverture récitée par l'enseignant : faut-il les ajouter à `RECORDING-LIST.md` (14 fichiers) ? Les noms de Ṭâ et Hâ sont dits « ṭā', hā' » alors qu'on récite « ṭā, hā » : à corriger avec les enregistrements.
- [ ] **Une leçon par ouverture** (Petits 7, Grands 10) : découvrir l'ouverture (toucher le texte ou chaque lettre pour l'entendre) → toucher sa 1re lettre à l'oreille → « Quelles lettres vois-tu ? » (cartes avec les lettres seules ; rien n'est dit, pour ne pas donner la réponse) → sa dernière lettre à l'oreille → « Quel début de sourate entends-tu ? » (la voix dit les lettres, l'enfant touche l'ouverture) → lire → retrouver. Puis un entraînement par unité qui mélange toutes ses ouvertures.
- [ ] **Choix** : 2 ouvertures (Petits) ou 3 (Grands), prises d'abord dans la même unité (elles se ressemblent, ex. 2:1 et 7:1 : il faut vraiment lire). Trop difficile pour un Petit ?
- [ ] **Passer à l'unité suivante** : chaque ouverture de l'unité doit être bien lue environ 3 fois (maîtrise ≥ 0,9), comme les lettres des parties 1 et 2. La partie 4 s'ouvre une fois la partie 3 finie.
- [ ] **Non fait** : pas d'écriture, aucun commentaire sur le sens de ces lettres ; la fête de fin d'unité montre les lettres de l'unité, pas les ouvertures.

## Partie 4 — les voyelles courtes : fatha, kasra, damma (A40c)

Où regarder : `docs/vowels-a40c.png` et `docs/CURRICULUM.md` (partie 4 : chaque exercice montre la syllabe et ce que l'enfant doit distinguer, « voyelles » ou « lettres »). Sur le téléphone : leçons de la partie 4 (ouvertes après les parties 1 et 2 tant que la partie 3 n'est pas jouable).

- [ ] **Ordre** (comme la Qaida) : une unité fatha, puis kasra, puis damma, puis les trois mélangées. Dans chaque unité, 4 leçons de 7 lettres (alphabet dans l'ordre) + un entraînement ; puis 2 leçons et un entraînement pour le mélange (18 leçons). D'accord ?
- [ ] **Exercices** : « Écoute la voyelle » (la voyelle en couleur sur une grande lettre et 4 petites, à toucher pour entendre ; Nour dit « La fatha, le petit trait au-dessus, fait a » aux Petits les 2 premières fois), « Touche ce que tu entends » (Nour dit une syllabe, l'enfant la touche), et pour les Grands « Comment ça se lit ? » (une syllabe écrite, trois cartes « ba / bi / bou » qui se disent quand on les touche). Est-ce un bon système pour cette étape ?
- [ ] **Distinguer les voyelles** : dès la kasra, la plupart des exercices montrent la même lettre avec les voyelles déjà vues (بَ / بِ, puis بَ / بِ / بُ) ; de temps en temps, la même voyelle sur d'autres lettres. Pour la fatha (seule voyelle connue), l'enfant distingue les lettres.
- [ ] **Lettres qui se ressemblent à l'oreille** jamais mises côte à côte quand l'enfant doit reconnaître la lettre au son : ء/ع, ح/ه, ت/ط, د/ض, ذ/ز/ظ, س/ص/ث, ك/ق (surtout avec la voix de synthèse). Liste à compléter ou à réduire ?
- [ ] **Alif** : la voyelle est écrite sur une hamza (أَ إِ أُ, comme dans `RECORDING-LIST.md`). La grande lettre de la première leçon est ب, pas أ, pour ne pas expliquer deux signes à la fois. D'accord, ou faut-il une explication de la hamza ?
- [ ] **Transcription en lettres latines** des cartes « Comment ça se lit ? » (Grands) : a / i / ou, et la consonne comme dans le nom des lettres (ḥ, ṣ, ḍ, ṭ, ẓ, ʿ, kh, gh, sh, th, dh). Lisible par un enfant de 6–10 ans ?
- [ ] **Couleur de la voyelle** : le signe est toujours dessiné en violet (la lettre en bleu nuit). Le garder, ou une couleur par voyelle ?
- [ ] **Verrou** : une unité s'ouvre quand la voyelle précédente est maîtrisée (fatha, puis kasra, puis damma ; les trois pour finir la partie).

## Partie 2 — l'exercice « J'assemble » (A40a2)

Où regarder : `docs/assemble-a40a2.png` et `docs/CURRICULUM.md` (unité « J'assemble les lettres », 3 leçons, 12 chaînes de 2 à 3 lettres, inchangées depuis A05). Sur le téléphone : partie 2, dernière unité.

- [ ] **Le geste** : la chaîne est dessinée en pâle (le modèle), les lettres seules sont sur des cartes dans le désordre (la carte de droite n'est jamais la première lettre). L'enfant touche les cartes dans l'ordre de lecture, de droite à gauche : chaque bonne carte remplit la lettre suivante de la chaîne en couleur, dans sa forme attachée, et Nour dit son nom. Est-ce le bon exercice pour « assembler un mot » à cette étape ?
- [ ] **Erreur** : une mauvaise carte bouge doucement (orange, jamais rouge), Nour dit son nom, la chaîne attend. Après 2 erreurs au même endroit, la lumière de Nour montre la bonne carte. L'exercice n'est pas redemandé à la fin de la leçon (comme l'écriture) ; une étoile compte seulement sans erreur, et la lettre manquée compte comme « pas encore sue ».
- [ ] **Consigne dite** (Petits, les 2 premières fois) : « Touche les lettres dans l'ordre, en commençant par la droite : » puis les noms des lettres de la chaîne dans l'ordre. Dire les noms aide l'enfant mais donne l'ordre : à garder ?
- [ ] **Grands** : une carte de plus, une lettre de la même forme qu'une lettre de la chaîne mais avec d'autres points (ex. ta pour une chaîne avec ba), pour regarder les points. Les Grands lisent aussi « Commence par la droite ».
- [ ] **Ordre d'une leçon** : Petits 8 exercices = pour chacune des 4 chaînes, trouver la lettre en couleur puis assembler ; Grands 12 = en plus, 4 formes du début seules ou lettres en couleur.

## Partie 5 — le tanwin (A40d)

Où regarder : `docs/tanwin-a40d.png` et `docs/CURRICULUM.md` (partie 5). Sur le téléphone : leçons de la partie 5, ouvertes quand les trois voyelles courtes de la partie 4 sont maîtrisées. Les syllabes sont construites par le code (lettre de `letters.ts` + tanwin, `phrases.ts`), les mêmes que dans `RECORDING-LIST.md` (section « Tanwin »).

- [ ] **Ordre** (comme la Qaida) : tanwin fath, puis tanwin kasr, puis tanwin damm, puis les trois mélangés. Dans chaque unité, 4 leçons de 7 lettres + un entraînement ; puis 2 leçons et un entraînement pour le mélange (18 leçons, même forme que la partie 4). D'accord ?
- [ ] **Ce que l'enfant distingue** : surtout le tanwin et sa voyelle courte sur la même lettre (« ba » ou « bane » ?), puis aussi les tanwins déjà vus (unité kasr : kasra, tanwin kasr, tanwin fath ; unité damm : damma, tanwin damm, tanwin fath, tanwin kasr). La voyelle courte est toujours parmi les cartes. Bon choix ?
- [ ] **Le alif du tanwin fath** : écrit après la lettre (comme dans la Qaida) ; Nour dit « Le alif ne se lit pas » et la phrase écrite des Grands le répète. Faut-il parler de l'arrêt (où l'on prononce le alif) ou le garder pour plus tard ?
- [ ] **Alif avec tanwin** : écrit sur une hamza (hamza avec tanwin fath au-dessus, avec tanwin kasr en dessous, avec tanwin damm au-dessus), sans alif de support pour le tanwin fath. Correct pour la Qaida ?
- [ ] **Forme du tanwin damm** : celle de la police (deux petits waws) ; Nour dit « deux petits waws au-dessus ». À reformuler ?
- [ ] **Ce que dit Nour** à la découverte : le nom du tanwin et où il est écrit, puis la syllabe en arabe. Le son n'est pas épelé en français (une voix de synthèse lit « an » comme un son nasal et « ane » comme un mot). À l'enregistrement, l'enseignant pourra dire « fait -an » directement : nouvelle phrase à écrire ?
- [ ] **Transcription latine** des cartes des Grands : « bane, bine, boune » (et « ane, ine, oune » pour alif) plutôt que « ban, bin, boun », que des enfants francophones liraient comme des sons nasals. Lisible ?
- [ ] **Verrou** : un tanwin s'ouvre quand le précédent est maîtrisé ; les trois pour finir la partie.

## Partie 6 — les voyelles longues (A40e)

Où regarder : `docs/madd-a40e.png` et `docs/CURRICULUM.md` (partie 6). Sur le téléphone : leçons de la partie 6, ouvertes quand les trois tanwins de la partie 5 sont maîtrisés. Les syllabes sont construites par le code (lettre de `letters.ts` + voyelle courte + alif, ya ou waw, `phrases.ts`), les mêmes que dans `RECORDING-LIST.md` (section « Voyelles longues — madd »). Seulement le madd naturel (deux temps) : aucune autre règle de madd.

- [ ] **Ordre** : madd avec alif (fatha + alif), puis avec ya (kasra + ya), puis avec waw (damma + waw), puis les trois mélangés — l'ordre du squelette A05. La Qaida suit-elle cet ordre, ou alif, waw, ya ? Même forme que les parties 4 et 5 (18 leçons).
- [ ] **Sans alif** : la lettre alif n'est pas lue avec un madd dans cette partie (27 lettres, la première leçon va de Ba à Kha). Faut-il ajouter la hamza avec madd (alif sur hamza + alif, hamza sous alif + ya, hamza + waw) ?
- [ ] **Ya et waw sans soukoun** : la lettre de prolongation est écrite sans soukoun (ex. ba + kasra + ya). Votre Qaida met-elle un soukoun dessus ? Et « ya + kasra + ya », « waw + damma + waw » : à garder ?
- [ ] **Ce que l'enfant distingue** : surtout le son long et le son court sur la même lettre (« ba » ou « baa » ?), puis aussi les madds déjà vus. Dans le mélange, les cartes montrent les sons longs et les sons courts. Bon choix ?
- [ ] **Couleur** : la voyelle courte ET la lettre de prolongation sont en violet (ce qui allonge le son), la lettre en noir. D'accord ?
- [ ] **Nom** : « Le madd avec alif / ya / waw » (écrit en grand). Nour dit par exemple : « Le madd avec alif : une fatha, puis un alif. Le son dure deux temps. Écoute : » puis la syllabe en arabe. « Deux temps » est-il parlant pour un enfant, ou faut-il une autre image (« deux fois plus long ») ?
- [ ] **Transcription latine** des cartes des Grands : « baa, bii, bouu » (voyelle écrite deux fois). Ou préférez-vous « bâ, bî, boû » ?
- [ ] **Voix de synthèse** : la différence court / long est faible avec la voix de synthèse ; l'enregistrement de l'enseignant (« ar.madd.* ») sera important pour cette partie.
- [ ] **Verrou** : un madd s'ouvre quand le précédent est maîtrisé ; les trois pour finir la partie.

## Partie 7 — le soukoun (A40f)

Où regarder : `docs/sukun-a40f.png` et `docs/CURRICULUM.md` (partie 7). Sur le téléphone : leçons de la partie 7, ouvertes quand les trois sons longs de la partie 6 sont maîtrisés. Les syllabes sont construites par le code (alif avec hamza + voyelle courte, puis une lettre de `letters.ts` avec soukoun, `phrases.ts`), les mêmes que dans `RECORDING-LIST.md` (section « Syllabes fermées — soukoun »). Aucune règle de tajwid (qalqala, etc.) n'est enseignée ici.

- [ ] **Forme des syllabes** : comme la première leçon de soukoun de la Qaida, la hamza porte la voyelle et la lettre porte le soukoun (« ab, ib, oub »). Faut-il ensuite d'autres lettres au début (« bab, min… ») ? Ce serait une nouvelle tâche.
- [ ] **Ordre** : soukoun après fatha, puis après kasra, puis après damma, puis les trois mélangés (4 unités, 18 leçons, comme les parties 4 à 6). Le squelette A05 prévoyait 2 unités (« Le soukoun », « Syllabes fermées ») : découpage plus progressif, d'accord ?
- [ ] **Lettres retirées** : pas de soukoun sur alif, waw et ya (25 lettres). Waw et ya avec soukoun font un son long ou un son « lin » (aw, ay) : autre leçon de la Qaida, à ajouter ?
- [ ] **Ce que l'enfant distingue** : surtout la syllabe fermée et la syllabe ouverte sur la même lettre (« ab » ou « ba » ?), puis les syllabes fermées déjà vues. Bon choix ?
- [ ] **Couleur** : la voyelle de la hamza ET le soukoun sont en violet, les lettres en noir. Ou seulement le soukoun ?
- [ ] **Nom et phrase de Nour** : « Le soukoun après « a » » (écrit). Nour dit : « Le soukoun, le petit rond sur la lettre : elle n'a pas de voyelle, on s'arrête dessus. Écoute : » puis la syllabe en arabe. Formulation adaptée à un enfant de 4 ans ?
- [ ] **Transcription latine** des cartes des Grands : « ab, ib, oub », « ash » ; avec noun et mim : « ane, ame » (sinon lu comme un son nasal en français). D'accord ?
- [ ] **Verrou** : chaque syllabe fermée s'ouvre quand la précédente est maîtrisée ; les trois pour finir la partie.

## Partie 8 — la chadda (A40g)

Où regarder : `docs/shadda-a40g.png` et `docs/CURRICULUM.md` (partie 8). Sur le téléphone : leçons de la partie 8, ouvertes quand les trois syllabes fermées de la partie 7 sont maîtrisées. Les syllabes sont construites par le code (alif avec hamza + voyelle courte, puis une lettre de `letters.ts` avec chadda et la même voyelle, `phrases.ts`), les mêmes que dans `RECORDING-LIST.md` (section « Chadda »). Aucune règle de tajwid (ghunna, idgham…) n'est enseignée ici.

- [ ] **Forme des syllabes** : comme la première leçon de chadda de la Qaida, la hamza porte une voyelle et la lettre porte la chadda avec la même voyelle (« abba, ibbi, oubbou »). Faut-il aussi des voyelles différentes (« abbi, abbou ») ou d'autres lettres au début ? Ce serait une nouvelle tâche.
- [ ] **Ordre** : chadda avec fatha, puis kasra, puis damma, puis les trois mélangées (4 unités, 18 leçons, comme les parties 4 à 7). Le squelette A05 prévoyait 2 unités (« La chadda », « Chadda et voyelles ») : découpage plus progressif, d'accord ?
- [ ] **Lettres** : les mêmes 25 lettres que le soukoun (pas alif, waw, ya). Waw et ya avec chadda (« awwa, iyya ») à ajouter plus tard ?
- [ ] **Ce que l'enfant distingue** : surtout la lettre doublée et la syllabe fermée sur la même lettre (« ab » ou « abba » ?), puisque la chadda = un soukoun puis la même lettre avec sa voyelle ; puis les chaddas déjà vues. Bon choix ?
- [ ] **Couleur** : la voyelle de la hamza, la chadda et sa voyelle sont en violet, les lettres en noir.
- [ ] **Nom et phrases** : écrit « La chadda avec « a » » ; aide écrite « Une petite dent sur la lettre : on la lit deux fois, « ab-ba » ». Nour dit : « La chadda, la petite dent sur la lettre : on lit la lettre deux fois. D'abord on s'arrête dessus, puis on la lit avec sa fatha. Écoute : » puis la syllabe en arabe. « Petite dent » (forme du signe) adapté à un enfant de 4 ans ?
- [ ] **Transcription latine** des cartes des Grands : « abba, ibbi, oubbou », « anna, amma » ; trait d'union quand la lettre s'écrit avec deux lettres latines (« ash-sha », « akh-kha »). D'accord ?
- [ ] **Verrou** : chaque chadda s'ouvre quand la précédente est maîtrisée ; les trois pour finir la partie (puis la partie 9).

## Partie 9 — lire le Coran (A41)

Où regarder : `docs/verses-a41.png` et `docs/CURRICULUM.md` (partie 9). Sur le téléphone : leçons de la partie 9, ouvertes quand les trois chaddas de la partie 8 sont maîtrisées (ou avec « Ouvrir toutes les leçons »). Le texte est uniquement celui des données officielles (`getVerse`, KFGQPC Hafs) coupé à ses espaces ; le nom des sourates vient de la liste officielle. Rien n'est tapé à la main.

- [ ] **Sans récitateur pour l'instant** : l'enfant lit le verset à voix haute lui-même, en touchant chaque mot (de droite à gauche). Il n'entend pas encore le verset récité : le récitateur (source et licence) attend la décision de Mehdi. Quand il sera choisi, une étape « Écoute » sera ajoutée avant la lecture. D'accord pour commencer ainsi ?
- [ ] **Ordre des sourates** : Al-Fâtiha, puis An-Nâs, Al-Falaq, Al-Ikhlâs… jusqu'à Al-Qâri'a (15 sourates, de la fin du juz 'Amma). Bon ordre ?
- [ ] **Leçons** : 2 versets par leçon au plus (12 mots au plus). Chaque verset : 1) lu avec la lumière de Nour sur le mot suivant (rien n'est compté), 2) ses mots remis dans l'ordre (4 mots au plus à la fois ; un long verset en plusieurs morceaux, le reste du verset visible en pâle), 3) lu tout seul. Dernière leçon de chaque sourate : « Toute la sourate », verset après verset (jusqu'à 11 versets pour Al-Qâri'a, même pour les Petits).
- [ ] **Ce qui est compté** : « lu tout seul » = tous les mots touchés dans l'ordre sans erreur. L'application ne peut pas entendre si la lecture est juste (pas de reconnaissance de la voix hors ligne, voir `docs/RECOGNITION.md`) : un adulte reste utile pour écouter.
- [ ] **Verrou** : la sourate suivante s'ouvre quand chaque verset est maîtrisé (lu seul sans erreur plusieurs fois).
- [ ] **Fête** : en finissant une sourate, « Tu as lu toute la sourate ! » avec son nom en arabe ; pour Al-Fâtiha « Ta première sourate ! » et une gerbe de lumières plus grande. Sans musique ni son.
- [ ] **Phrases de Nour** (dites en français) : « Lis le verset à voix haute. Touche chaque mot quand tu le lis, en suivant la lumière. » / « … en commençant par la droite. » / « Remets les mots du verset dans l'ordre, en commençant par la droite. »

## Jeux et prononciation (A61, retour de Mehdi du 17/12)

- **Rythme d'une leçon de lettre** : découvrir → répéter (micro) → retrouver → oui/non → son → écrire → chasse → dire le son seul. Grands : + lettre précédente, points ou intrus, pareil/différent, 2e écriture.
- **Jeux** : chasse (Petits 6 cases dont 2 bonnes, Grands 9 dont 3), oui/non (5 / 6 lettres), mémory lettre ↔ son (3 / 4 paires, lettres déjà apprises), intrus (4 cartes), pareil/différent à l'oreille, placer les points (famille de la lettre), défi éclair 30 s (réussi à partir de 5 / 8 lettres).
- **Règle A60** gardée : la lettre demandée est toujours déjà apprise ; une lettre inconnue peut être une mauvaise réponse, jamais un sosie inconnu.
- **Prononciation** : pas de note automatique (voir docs/RECOGNITION.md). Sans adulte, c'est de l'entraînement (rien d'enregistré) ; avec « Je vérifie la prononciation », l'adulte note « Bien dit / À refaire » (3 essais au plus).
- **Histoire de Nour** : une phrase par unité (la maison s'allume pièce par pièce) — textes à relire.
- Questions pour l'enseignant : le modèle à imiter est la syllabe avec fatha (أَ بَ تَ…) — faut-il plutôt faire répéter le **nom** de la lettre au début ?

## Publication dans les stores (A52)

Où regarder : `docs/STORES.md` (étapes et règles), `docs/CONFIDENTIALITE.md` ; sur le téléphone : espace parents → « Confidentialité ».

- [ ] **Identifiant de l'app** `com.mehditkd.alif` (iOS et Android) : il ne pourra plus changer après la première publication. À adapter au nom définitif ?
- [ ] **Tranche d'âge Apple** (une seule) : proposition 6–8 ans. Google : 5 ans et moins, 6–8 ans, 9–12 ans.
- [ ] **Sauvegarde Android dans le cloud désactivée** : rien ne quitte le téléphone, mais la progression est perdue en changeant de téléphone. D'accord ?
- [ ] **Autorisation du micro** : le message du système s'affiche à l'enfant au premier exercice parlé. Faut-il la demander plutôt depuis l'espace parents (réglage « Exercices parlés ») ?
- [ ] **Texte de la politique de confidentialité** (relire, adresse de contact à mettre sur les fiches).
- [ ] **Conditions d'usage du texte coranique KFGQPC** à confirmer avant publication (déjà noté dans `DATA-SOURCES.md`).

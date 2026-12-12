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
- [ ] **Sections 4 à 8** : une unité par règle (fatha, kasra, damma, puis mélange ; tanwin ×3 ; madd alif/ya/waw ; soukoun ; chadda). À détailler en A40.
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

Où regarder : écran d'accueil (grille des lettres) ou `docs/CURRICULUM.md`.

- [ ] **ح et ه** : jusqu'ici, les deux lettres auraient été affichées « Ha ». Pour que l'enfant ne voie jamais deux lettres du même nom, ه s'écrit **Ha** et ح s'écrit **Ḥa** (avec un point dessous, comme Ṭa et Ẓa pour ط et ظ). Préférez-vous une autre écriture (par exemple « Hâ » pour ه, ou des points aussi sur Ṣad / Ḍad pour être cohérent) ?

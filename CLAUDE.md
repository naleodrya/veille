# Filante : notes de travail

L'app s'appelait « Veille » jusqu'à la 0.15. L'ancien nom reste, exprès, là où le changer casserait quelque chose : le dépôt et son adresse, les clés `veille:*` du stockage, le cache `veille-`, le préfixe `VEILLE1.` des codes, `app: 'veille'` dans les parties, `globalThis.veille`, et les textes de l'histoire. Partout ailleurs, c'est Filante.

Créature virtuelle en PWA, pour iPhone (cible : 402×874, iOS 27). Aucun outil ne doit exiger un Mac. JavaScript sans framework ni compilation. Tout est en français, y compris les identifiants (sans accents).

## Règles

- **Pas de spoilers.** La personne qui joue est aussi celle qui demande. Ne raconte jamais l'histoire dans une réponse, un commit, une description de commande ou un README. Tout est dans `data/histoire/BIBLE-SPOILERS.md` : à lire avant d'écrire un texte, à tenir à jour.
- **Sa voix.** Elle parle d'elle au féminin, à la première personne, en phrases courtes. Logique littérale, humour décalé, parfois une phrase profonde par accident. Jamais mièvre, jamais enfantine. Pas d'emoji.
- **La personne qui joue n'a pas de genre** : « Te revoilà », pas « Tu es revenu ». Elle ne la voit pas : seulement un pouce, une vitesse, une chaleur.
- **Elle ne meurt jamais, on ne punit pas une absence.** Le lien ne baisse jamais.
- **La sauvegarde survit à tout.** Tout changement de l'état passe par `mettreANiveau` (`core/etat.js`) ou une migration (`core/sauvegarde.js`), avec un test. Avant une action risquée, `mettreDeCote` (`js/stockage.js`) ; dans l'atelier, tout ce qui change la partie passe par `puce` ou `essayer`, qui met la vraie à l'abri.
- Une forme se dessine avec un nombre fixe de points (`js/rendu/formes.js`) ; rien de brillant devant le visage. `ALLURES` dit comment elle bouge.
- `core/` ne connaît ni l'écran, ni l'horloge : l'heure est toujours un paramètre, le hasard vient d'une graine rangée dans l'état.
- Les discussions qui parlent de l'histoire vont dans `data/histoire/discussions.json`, pas dans `data/discussions/` : ce dossier-là se lit sans rien dévoiler.
- Textes, objets et histoire vivent dans `data/`. Un nouveau type de contenu se déclare aussi dans `outils/verifier.mjs`.
- Un mini-jeu (`js/jeux/`) ne touche ni à la page ni à la sauvegarde : il passe par `ctx`. Les robots de `outils/robots.mjs` y jouent pendant les tests.
- Une scène de l'histoire (`js/souvenirs.js`, `js/fins.js`) ne garde rien avant sa fin : la quitter en route ne perd rien. `core/histoire.js` décide quel souvenir remonte.
- Quatre boutons au refuge, pas un de plus : ce qui s'ajoute va dans un menu (`js/menus.js`) ou une page du carnet (`js/feuilles.js`, `ONGLETS`). Ses formes restent à deux touches du refuge.
- Une page vide ne s'affiche pas (`REMPLIE`, `js/feuilles.js`), un détail secondaire se replie (`details.pli`), le détail d'une tuile tient en quatre mots.
- Quand quelque chose change de place, on le dit une fois : une version de sauvegarde de plus (`MIGRATIONS`), et ses points dans `data/presence.json`, `nouveautes.versions`.
- Ce qu'elle ressent passe par `vivre` ou `noterMoment` (`core/moments.js`) : un geste nouveau se déclare dans `REGLAGES.emotions.par`, et dans `REGLAGES.plante.par` s'il nourrit la plante.
- **Quand ça ne va pas** (`js/presence.js`, `data/presence.json`) : la réponse reste dans `veille:toi`, hors de la partie, jamais exportée. Les textes peuvent être francs et sombres, vrais pour n'importe qui, mais jamais d'allusion déguisée à l'automutilation, aux cicatrices ou à un moyen de se blesser. « Au fond » parle clairement, sans blague, et garde toujours une vraie personne et le 3114 à portée. Rien n'y rapporte d'éclats.
- **« Écris-lui » n'envoie rien** : pas de réseau, pas d'IA. La détresse se lit avant tout le reste (`alertes`, `data/ecoute.json`) et ne laisse de trace nulle part, ni dans la partie, ni dans `veille:incompris`. Toute clé ajoutée ou retirée là se vérifie dans `tests/paroles.test.mjs`, dans les deux sens (phrases graves, façons de parler). Un emoji n'adoucit jamais une phrase grave. Sur le corps et les parents, jamais de plaisanterie.
- **Une phrase à la fois** (`js/regie.js`). Une réponse à un geste passe par `dire` (elle laisse finir de lire la précédente), ce qui vient d'elle-même par `confier` (il faut un vrai silence), un bandeau par `message`, qui fait la queue. Jamais de `parole.dire` direct au refuge, sauf une scène qui prend l'écran. `tests/regie.test.mjs` et l'étape `accueil` le vérifient.
- Ce qu'elle retient de la personne (`core/reflexion.js`, `etat.retenu.faits`) se dit au présent, se voit dans le carnet (« Toi ») et s'oublie d'un geste. Rien de ce qui touche à une phrase grave n'y entre : `alertes` passe avant. Ce qu'elle sait d'elle et de la partie est dans `core/savoir.js`, jamais inventé.
- Une classe CSS courte (`.lumiere`, `.vide`, `.grand`) existe peut-être déjà : chercher d'abord, et ranger tout sous la classe de l'écran.
- Une réplique se prend avec `piocher(chemin, liste)` : c'est ce qui l'empêche de revenir trop tôt.
- **Rien ne doit se répéter de la même façon.** Ce qui revient souvent a plusieurs formes, et on n'en ressert aucune trop tôt : `tourDuJour` (`core/lubies.js`) pour un par jour, `autreManiere` (`core/imprevus.js`) pour un geste, `choisirImprevu` pour une scène. Une nouveauté s'ajoute à ces listes plutôt qu'à côté.
- Un imprévu (`js/imprevus/`, textes dans `data/imprevus.json`) est une fonction `(ctx)`, comme un mini-jeu : tout attend à travers `ctx`, et le quitter ne compte rien. `outils/joueur.mjs` y joue pendant le parcours.
- Un calque posé dans `#app` prend le doigt, sauf `pointer-events: none !important` (`#app > *` l'emporte sinon). Un essai automatique passe donc par l'écran (`poserDoigt`, `outils/joueur.mjs`), jamais par `app.gestes` directement.
- Une variante (`js/jeux/variantes.js`, `core/variantes.js`) se place entre un jeu et l'écran : le jeu n'en sait rien. Un nouveau jeu dit dans `sauf` celles qui n'ont pas de sens pour lui.
- Un module que `js/refuge.js` importe n'appelle jamais `ajouterAppel` à son chargement : les imports tournent en rond et l'écran reste noir. Le faire dans `js/menus.js`.
- Rien de tout ça ne se présente quand la personne a répondu « au fond » ; un jour lourd, seulement les imprévus `doux`.
- Univers et visuels originaux : aucun nom, son ou image empruntés.
- Dépôt public : aucune information personnelle.

## Commandes

```
npm test             simulation, code, imports
npm run verifier     textes : format, longueur, branches, drapeaux, genre
npm run parcours     joue à l'app dans Chromium (Playwright requis, non installé par le projet) ; `-- accueil`, `causer`, `ecrire`, `duels` à `duels-3`, `retours`, `ecrans`, `monde`, `formes`, `partie`, `soins`, `jeux`, `temps` ou `imprevus-1` à `-6` pour une seule étape ; les lancer toutes en même temps va bien plus vite
npm run assembler    prépare site/ (ce qui est publié), avec le sw.js rempli et tous les textes réunis dans data/tout.json (js/donnees.js)
node outils/robots.mjs derive 40   fait jouer des robots à un mini-jeu, pour régler ses paliers
npm run essai        http://localhost:5173 ; DOSSIER=site npm run essai pour tester le hors-ligne
```

`main` est publiée par `.github/workflows/publier.yml`. Penser à `js/version.js` à chaque étape importante.

## iPhone

- `viewport-fit=cover` et barre d'état transparente. Les marges sont mesurées dans `mesurer()` (`js/ecran.js`), avec une table de secours. Aucune hauteur en `vh` : utiliser `--ecran`, `--haut`, `--bas`, `--clavier`.
- Le clavier d'iOS porte une barre (flèches et coche) que `visualViewport` peut oublier : `mesurerClavier` garde au moins la place d'un clavier complet sur iPhone, et remesure tant qu'on écrit.
- Le haut de l'écran reste d'une couleur unie sur toute la hauteur de `--haut` : iOS peut flouter cette zone.
- Pas de vibration, pas de notification programmée, 60 images par seconde.
- Mode silencieux : `navigator.audioSession.type` (`choisirSession`, `js/son.js`), `playback` par défaut, `ambient` si le réglage est coupé (la musique d'une autre app continue alors).
- Pas de `scrollIntoView` : il fait aussi glisser toute l'interface (icônes décalées). Faire défiler la seule zone avec `scrollTo`.
- Essayer au vrai tactile, avec les marges de l'encoche (CDP `Input.dispatchTouchEvent` et `Emulation.setSafeAreaInsetsOverride`), et en 375×667 avec le texte « Très grande » : un clic de souris ne montre ni un curseur bloqué, ni deux textes superposés.
- Safari et l'app installée ont chacun leur stockage : l'écran titre propose d'installer d'abord.
- Le diagnostic d'écran est en bas du mode développeur (Réglages, sept touches sur la version).

## Avancement

1. Version jouable : créature, soins, temps, sauvegarde, discussions. **Faite (0.1).**
2. Mini-jeux, monnaie, boutique, apparences, décors, niveaux, succès, objectifs du jour. **Faite (0.2).**
3. Évolutions, 10 formes. **Faites (0.3).**
4. Histoire : 5 chapitres, 30 souvenirs et 3 cachés, 6 grands choix, 4 fins. **Faite (0.4).**
5. Finitions : 185 discussions (quatre nouvelles par jour, de quoi tenir plus de cinq semaines), copies de secours. **Faites (0.5).**
6. Widget (0.5.1) : `widget/widget.js` tourne dans l'app Claude, pas dans la PWA. Il ne lit pas la partie : on y colle `codeWidget` (`core/simulation.js`), et il charge `widget/images/` depuis le site publié. L'ordre des formes dans `data/formes.json` numérote ces images : ne pas le changer.
7. Causer (conversation sans limite, `data/causerie/`, ne pèse jamais sur l'histoire : ni lien, ni drapeau ; seules les réponses aux questions sont retenues, dans `retenu`), trois mini-jeux, trouvailles, câlin, corrections du tactile. **Faits (0.6).**
8. Studio photo (`js/studio.js`), porter, chatouiller, tournis et gestes spontanés (`js/vie.js`), indications (`js/aides.js`), reflet net. **Faits (0.7).**
9. Journal (`core/journal.js`), saisons, fêtes et visiteur (`core/monde.js`, `js/monde.js`), album (base à part, hors sauvegarde), mode d'emploi, confort. **Faits (0.8).**
10. « Causer » étoffé : onze rubriques, un millier d'échanges. **Fait (0.9).**
    Répliques des interactions, rêves, journal et pensées élargis de même. **Fait (0.9).**
11. Son monde (`js/chez-elle.js`, `core/loisirs.js`, `data/loisirs.json`) : sorties et cartes postales, chambre. Rien n'y fane ni ne presse, et elle reste disponible pendant une sortie. **Fait (0.10).**
12. La chambre en plein écran (`js/chambre.js`) : elle en vrai, meubles en points (`js/rendu/meubles3d.js`), coins à découvrir, et les objets des souvenirs déjà retrouvés (jamais les autres). **Fait (0.11).**
13. Interface épurée : quatre boutons, trois jauges, carnet en quatre onglets, « Parler » réunit discuter et causer. Six émotions (`core/emotions.js`), une seule plante sans minuterie (`core/plante.js`), « Tu arrives comment ? » (`core/presence.js`), respirer ensemble (`js/respirer.js`), discussions plus franches (`franches.json`). Retirés : niveaux, défi, étagère, boîte à musique, jardin en pots, ce qui avait été payé est rendu (migration 1 → 2). **Fait (0.12).**
14. Rangement (`js/formes.js`, `js/succes.js`) : « Ses formes » dans « Son monde » et sous son nom, menus en tuiles, carnet en trois onglets sans page vide, réglages allégés (« Ta partie » à part), et le carnet dit ce qu'attend le prochain souvenir (`attenteSouvenir`, `core/histoire.js`). **Fait (0.13).**
15. Une présence qui se renouvelle : elle ne redit rien (`noterDite`, `core/discussions.js`), « Écris-lui » (`core/ecoute.js`, `js/ecrire.js`, `data/ecoute.json`), mémoire des réponses, goûts et rendez-vous (`core/retenir.js`), Causer en continu, réponses à ses pensées, duels (`core/duels.js`, `js/duels.js`), lubies et surprises (`core/lubies.js`), scènes de retour (`js/absences.js`). **Fait (0.14).**
16. « Écris-lui » étoffé : 334 thèmes, 3 500 mots, dix rayons (`data/ecoute/`, `RAYONS` dans `core/ecoute.js`). `~clé` : une simple mention, qui cède à tout autre thème. Un mot inconnu juste après une question d'elle est une réponse (`autres.recu`). Un mot n'est que dans un seul thème : le vérificateur et `tests/paroles.test.mjs` y veillent. **Fait (0.15).**
17. Ne plus s'ennuyer : nouveau nom et nouveau logo (`outils/icones/`), un temps (`js/temps.js`) et un air (`jour`, `js/son.js`) par jour, imprévus (`js/imprevus.js`), chantiers (`js/chantiers.js`), bazar (`js/bazar.js`), cinq gestes par soin (`js/manieres.js`), Fusion, Cadence et Rebond, les jeux autrement, gestes spontanés sans répétition (`js/vie.js`). **Fait (0.16).**
18. Elle écoute mieux (0.17.1 : emojis, « t'as dit quoi ? », réponses sûres sur le corps et les parents) : une phrase à la fois (`js/regie.js`), elle retient, compte et suit le fil (`core/phrases.js`, `reflexion.js`, `savoir.js`), rayon `appli`, Mosaïque et Liaisons, Quatre d'affilée et Le code, 350 répliques, textes en un fichier et mises à jour qui ne reprennent que ce qui change (`sw.js`, `outils/assembler.mjs`). **Fait (0.17).**
19. Ensuite : retours d'essai sur le vrai iPhone.

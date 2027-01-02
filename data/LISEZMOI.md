# Modifier les textes de Filante

Tout ce qu'elle dit est dans ce dossier. Pas besoin de toucher au code.

| Fichier | Contenu |
| --- | --- |
| `discussions/*.json` | Les discussions, rangées par thème |
| `discussions/index.json` | La liste des fichiers de discussions à charger (le dernier est dans `histoire/`, pour ne rien dévoiler) |
| `presence.json` | « Tu arrives comment ? » : la question, ses réponses, et ce qu'elle dit quand ça ne va pas. À modifier avec soin |
| `loisirs.json` | Ses sorties, sa plante (`fleurs`, `traces`, `plante`), sa chambre |
| `causerie/*.json` | Causer, dans le menu Parler : récits, questions, devinettes… Elle retient la réponse aux questions, rien d'autre |
| `ecoute.json` | « Écris-lui » : les mots qu'elle reconnaît (`cles`) et ce qu'elle répond. `alertes` ouvre les numéros d'aide : à modifier avec beaucoup de soin |
| `ecoute/*.json` | Les autres thèmes d'« Écris-lui », rangés par famille : manger, école, loisirs, nature, quotidien, gens, cœur, monde, elle, bavardage, et l'app elle-même (`appli`) |
| `reflexion.json` | Ce qu'elle répond quand elle retient, compte, suit le fil ou parle d'elle (`reponses`), ce qu'elle repense de toi (`pensees`), les capitales |
| `echanges.json` | Comment elle change de sujet, reparle d'une ancienne réponse, parie, réagit à ce qu'on dit de ses pensées |
| `duels.json` | Contre elle : quatre d'affilée, le code, morpion, mot caché (`mots`), « Je devine » (`questions`, `choses`) |
| `lubies.json` | Son idée fixe du jour |
| `absences.json` | Ce qu'on la surprend à faire en revenant |
| `surprises.json` | Les événements rares, un par semaine environ |
| `trouvailles.json` | Les petits objets qu'elle trouve : nom, commentaire, rareté (1 à 3) |
| `repliques.json` | Ses phrases courtes : accueil, soins, pensées à voix haute (une `suite` permet d'y répondre) |
| `reves.json` | Ce qu'elle raconte au réveil |
| `boutique.json` | Douceurs, teintes, regards, compagnons et décors : noms, prix, réactions |
| `objectifs.json` | Les objectifs du jour |
| `succes.json` | Les succès |
| `formes.json` | Ses formes : nom, indice, premiers mots, pensées. **Spoilers** sur les formes cachées |
| `temps.json` | Le temps qu'il fait chez elle, un par jour : ce qu'elle en dit (son dessin est dans `js/temps.js`) |
| `imprevus.json` | Les imprévus : leur annonce, leurs phrases, leurs listes (les scènes sont dans `js/imprevus/`) |
| `chantiers.json` | Ce que vous construisez : une idée, cinq étapes dessinées, une fin |
| `esquisses.json` | Des dessins au trait, pour les devinettes et ses gribouillages |
| `variantes.json` | Les mini-jeux autrement : nom, explication, répliques |
| `jeux.json` | Les mini-jeux : nom, explications, scores pour une, deux et trois étoiles |
| `arrivee.json` | La toute première rencontre |
| `histoire/` | **Attention, spoilers.** N'ouvre pas ce dossier si tu veux garder la surprise |

## Essayer une modification

Sur GitHub : ouvre le fichier, touche le crayon, modifie, puis « Commit changes ». Le site se met à jour en une à deux minutes. Si un fichier est mal écrit, l'ancienne version reste en ligne et l'onglet « Actions » dit où est l'erreur.

Sur ton PC (avec [Node.js](https://nodejs.org) installé), dans le dossier du projet :

```
npm run verifier     vérifie tous les textes
npm run essai        lance l'app sur http://localhost:5173
```

Dans l'app, le mode développeur permet de lancer n'importe quelle discussion par son nom.

## Écrire une discussion

```json
{
  "id": "mon-idee",
  "theme": "humains",
  "pensee": "Le titre de la bulle",
  "quand": { "moment": "soir" },
  "debut": [
    "[curiosite] Première phrase, avec une émotion.",
    "Une phrase sans émotion garde la précédente.",
    { "choix": {
      "Une réponse.": [
        "[joie] Ce qu'elle répond à ça."
      ],
      "Une autre réponse.": [
        "[doute] Ce qu'elle répond à ça."
      ]
    } },
    "[tendresse] Puis la discussion continue ici, quel que soit le choix."
  ]
}
```

Règles simples :

- L'`id` est unique, en minuscules, sans accent ni espace.
- Une phrase tient en 128 signes, une réponse en 40.
- `{nom}` est remplacé par son nom, `{jour}` par le nombre de jours depuis son arrivée.
- On ne donne jamais de genre à la personne qui joue : « Te revoilà » plutôt que « Tu es revenu ».

### Les émotions

`neutre` `joie` `rire` `tendresse` `curiosite` `doute` `surprise` `emerveillement` `tristesse` `fatigue` `gene` `malice` `peur` `boude` `serieuse` `concentration` `fierte` `ecoute` `endormie` `abimee`

### Ce qu'on peut mettre entre deux phrases

| Pas | Effet |
| --- | --- |
| `{ "choix": { "Réponse": [ … ] } }` | 2 à 4 réponses au choix |
| `{ "geste": "tourner" }` | Elle fait un geste : `cligner` `clignerfort` `clindoeil` `tourner` `sursaut` `gonfler` `retrecir` `trembler` `pulser` `ondes` `eteindre` `rallumer` `bug` `pluie` `eclats` `pencher` `disperser` `notes` |
| `{ "silence": 1200 }` | Une pause, en millièmes de seconde |
| `{ "note": "…" }` | Elle note quelque chose sur toi dans le carnet |
| `{ "mot": "Lundi", "sens": "…" }` | Un mot de plus dans son dictionnaire |
| `{ "drapeau": { "boisson": "the" } }` | Elle s'en souviendra |
| `{ "si": { … }, "alors": [ … ], "sinon": [ … ] }` | Selon ce qu'elle sait déjà |
| `{ "hasard": [ [ … ], [ … ] ] }` | Une branche tirée au sort chaque jour |
| `{ "effet": { "energie": 5 } }` | Change une jauge (`energie` `integrite` `lien`) ou une émotion (`joie` `calme` `curiosite` `tendresse` `malice` `melancolie`) |
| `{ "penchant": "malice" }` | Oriente son caractère : `tendresse` `malice` `eveil` `calme` |
| `{ "vers": "fin2" }` | Saute à une suite nommée, écrite dans `"suites": { "fin2": [ … ] }` |
| `{ "fin": true }` | Termine tout de suite |

### Quand une discussion peut apparaître (`quand`)

| Condition | Exemple |
| --- | --- |
| Moment de la journée | `"moment": "nuit"` ou `["soir", "nuit"]` (`matin` `midi` `apresmidi` `soir` `nuit`) |
| Heures précises | `"heures": [16, 17]` |
| Jour de la semaine | `"semaine": "lundi"` ou `"weekend"` |
| Date | `"dates": "12-31"` ou `"12-24/12-26"` |
| Lien | `"lienMin": 20` |
| Jours depuis l'arrivée | `"jourMin": 3` |
| Son humeur | `"humeur": "fatiguee"` |
| Ce qu'elle ressent le plus | `"emotion": "melancolie"` |
| Une émotion, de 0 à 100 | `"emotionMin": { "calme": 60 }`, `"emotionMax": { "curiosite": 36 }` |
| Comment on a dit arriver aujourd'hui | `"arrive": ["lourd", "fond"]` (`leger` `entre` `lourd` `fond`) |
| Plusieurs jours lourds dans la semaine | `"lourdsMin": 3` |
| Une jauge | `"jaugeMax": { "energie": 30 }` |
| Après une autre discussion | `"vu": "voisin-1", "attente": 1` (le lendemain) |
| Quelque chose qu'elle sait | `"drapeau": { "boisson": "the" }` |
| Absence, en heures | `"absenceMin": 26` |
| Mini-jeux | `"jeuMin": { "derive": 3 }`, `"etoilesMin": { "tous": 4 }`, `"recordMin": { "echo": 2000 }` |
| Ce qu'elle possède ou porte | `"possede": "lune"`, `"porte": "parapluie"` |
| Taille d'une collection | `"nombreMin": { "mots": 12 }` (`notes` `mots` `reves` `bribes` `discussions` `jeux` `succes` `objectifs` `douceurs` `gouts` `objets` `formes` `soirees` `imprevus` `chantiers` `variantes`…) |
| Nombre de jours de visite | `"visitesMin": 7` |
| Sa forme du moment, ou une forme déjà vue | `"forme": "corolle"`, `"formeVue": "corolle"` |
| Un rêve ou une bribe dans le carnet | `"reve": "…"`, `"bribe": "…"` |
| Un souvenir remis en ordre, ou pas encore | `"souvenir": "…"`, `"pasSouvenir": "…"` |
| Après une fin, ou avant | `"fin": true`, `"fin": false` |

Options : `"priorite"` (1 à 4 : passe devant les autres ; à partir de 3, même quand la journée a déjà été bavarde) et `"repetable": true` (peut revenir chaque jour, ou tous les trois jours avec `"delai": 3`).

Pour ajouter un fichier de discussions, inscris son nom dans `discussions/index.json`.

## Écrire un souvenir (spoilers)

Les chapitres sont dans `histoire/chapitre-1.json` à `chapitre-5.json`, les souvenirs cachés dans `secrets.json`, les fins dans `fins.json`. Un souvenir ressemble à ceci :

```json
{
  "id": "mon-souvenir",
  "titre": "Son titre",
  "jour": 12, "lien": 25,
  "image": "tasse",
  "avant": [ "Ce qu'elle dit avant." ],
  "texte": "Un texte court, avec un premier {0} et un second {1}.",
  "trous": [
    { "mots": ["juste", "faux", "faux aussi"], "vrai": 0, "bribe": "onze" },
    { "mots": ["un", "deux"], "libre": true }
  ],
  "apres": [ { "si": { "faux": "mon-souvenir" }, "alors": [ "…" ], "sinon": [ "…" ] } ]
}
```

- `image` : un objet dessiné dans `js/rendu/objets.js`.
- `bribe` : l'indice qui aide à trouver le mot. `libre` : tous les mots sont bons.
- `avant` et `apres` s'écrivent comme une discussion. En plus : `"grand": true` dans un choix qui compte, `{ "image": "…" }` pour montrer un objet, `{ "reporter": true }` pour remettre au lendemain.
- Balises : `{nom}`, `{jour}`, `{surnom}`, `{faux}`, et `{mot:mon-souvenir/0}` pour reprendre le mot choisi.

## Changer la boutique, les objectifs, les succès

- Une douceur : copie un bloc existant dans `boutique.json`, change l'`id`, le nom, le prix (en éclats), l'`effet` sur les jauges ou les émotions et ses trois réactions. Son dessin se trouve dans `js/icones.js`.
- Une teinte : trois couleurs, de la plus claire à la plus sombre, puis celle des reflets.
- Un objectif : `compte` dit ce qu'on compte dans la journée (`recharge`, `reparation`, `caresse`, `discussion`, `jeux`, `jeu:derive`, `douceurs`, `rires`, `moment:calin`…), `cible` combien.
- Un succès : `si` prend les mêmes conditions que les discussions.
- Une forme : ses textes sont dans `formes.json`, son dessin dans `js/rendu/formes.js`. `nait` dit ce qui la fait venir. Les jours et le lien demandés sont dans `core/reglages.js` (`evolution`).

## Dessiner en chiffres

Les chantiers et les esquisses se dessinent dans un carré de 0 à 100 (0,0 en haut à gauche). Chaque trait est une phrase :

- `"10,90 50,20 90,90"` : une ligne brisée qui passe par ces points ;
- `"o 50,50 20"` : un rond, son centre puis son rayon ;
- `"a 50,50 20 180 360"` : un arc, de tel angle à tel angle (0 à droite, 90 en bas).

Un chantier a cinq `etapes`, chacune avec sa `couleur`, ses `traits` et ce qu'elle en `dit`. Ajoute un bloc dans `chantiers.json` ou `esquisses.json` : rien d'autre à faire.

## Lui apprendre des mots

Dans l'app, Réglages montre ce qu'elle n'a pas compris (la ligne n'apparaît que s'il y a quelque chose). Ces phrases restent sur le téléphone. Pour qu'elle les comprenne, ajoute un sujet dans `ecoute.json`, ou dans le fichier de `ecoute/` qui lui va (`~` devant une clé en fait une simple mention : « ~ma mère » laisse passer « dispute ») :

```json
{ "id": "tapir", "cles": ["tapir*", "un tapir"], "reponses": ["[curiosite] « {echo} ». Je le note sous « nez ».", "[malice] Encore un animal dessiné un vendredi."] }
```

Écris les mots sans te soucier des accents ni des majuscules. `tapir*` attrape tout ce qui commence ainsi. `{echo}` reprend le mot écrit. `"action"` ajoute un bouton qui mène quelque part : `jeux`, `boutique`, `carnet`, `formes`, `reglages`, `aide`, `soins`, `sorties`, `chambre`, `studio`, ou une rubrique de Causer.

Dans `ecoute.json`, `signes` range les emojis et les smileys par famille (`"signes": ["😂", "xd"]`). Ils ne comptent que si le message n'est fait que de ça.

Le vérificateur signale ce qui manque.

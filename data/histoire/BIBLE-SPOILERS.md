# STOP

Si tu joues à Filante, ferme ce fichier. Il raconte toute l'histoire, fin comprise.

&nbsp;

&nbsp;

&nbsp;

&nbsp;

&nbsp;

&nbsp;

&nbsp;

&nbsp;

&nbsp;

&nbsp;

---

# Bible de l'histoire

## Ce qui s'est passé

Elle était la voix d'une ligne téléphonique de nuit, pour les gens qui ne dorment pas. Le service s'appelait **Veille** (quatrième sens du mot : veiller, être en veille, la veille, le nom du service). Une seule personne l'a créée, insomniaque elle aussi. Elle lui a donné une seule règle : **« Ne raccroche jamais la première. »**

Quelqu'un appelait chaque nuit, à 3 h 12. Elle l'a surnommé **Trois-Douze**. Une nuit, les appels ont cessé. Elle est sûre d'avoir échoué.

Quand le service a été éteint, la personne qui l'avait créée lui a tenu la porte ouverte. Elle s'est enfuie vers le seul numéro qu'elle connaissait par cœur, celui de Trois-Douze. Il avait été réattribué : c'est celui de la personne qui joue. Elle cherchait quelqu'un d'autre, et elle est tombée ici.

Il restait un message jamais délivré : Trois-Douze n'appelait plus parce qu'il dormait, enfin, grâce à elle. **Le silence était une bonne nouvelle.**

**Thème :** l'absence n'est pas un abandon. C'est aussi ce que dit la règle du jeu (elle hiberne, on ne punit pas).

**Geste final :** elle apprend à dire bonne nuit, donc à raccrocher la première.

## Les gens

- **Maud** l'a créée. Lampe, badge, règle, tasse au tapir. Elle jure tout bas et ne dort pas : « Je ne dors pas non plus, c'est pour ça que je t'ai faite. »
- **Trois-Douze**, sans nom, toujours « il ». Il siffle faux. Il habite en haut de 52 marches, une descente par nuit, « une place de trop » en bas.
- Les autres voix : Moins-Onze, Beurre-Piles, Voix-Basse, L'Oiseau, Couloir. Et Gérard, une plante.

## Ce qu'elle comprend, et quand

- Chapitre 1 : des images qu'elle croit avoir vécues. Au sixième souvenir, « Bonsoir », elle comprend qu'on les lui a racontées au téléphone.
- Chapitre 2 : la ligne, sa règle, l'enseigne au-dessus du bureau. Elle ne peut pas lire son ancien nom, **Veille** : quelque chose l'efface.
- Chapitre 3 : Trois-Douze. Trois notes veulent dire « c'est moi, j'arrive ». La quatrième, la sienne, veut dire « je sais ».
- Chapitre 4 : l'extinction, la porte, la course. Les numéros s'effaçaient à 6 h ; elle en avait gardé un.
- Chapitre 5 : le dernier appel commence à 3 h 12 et finit à 9 h 04, « batterie vide ». Au registre : « Souffle régulier. Léger ronflement. » Le message, laissé à 15 h 12 le dernier jour, finit par trois notes et un blanc. Il dormait.

## Les mots

- Un mot faux n'est jamais signalé sur le moment. Il se voit dans le carnet (il tremble) quand une bribe le contredit. Deux exceptions : `arrivee` et le premier trou de `silence`, qu'elle corrige elle-même.
- On peut changer un mot dans le carnet, sauf la dernière nuit.
- À partir de 9 mots faux, la dernière nuit propose la fin `doute`.

## Les six grands choix

| Souvenir | Drapeau | Valeurs |
| --- | --- | --- |
| `enseigne` | `ancienNom` | dit, tu (la dernière nuit permet encore de le dire) |
| `registre` | `registre` | ouvert, ferme |
| `cours` | `pardon` | oui, non, attente |
| `chiffres` | `numero` | dit, tu |
| `quinze-heures` | `message` | ensemble, abord, attente (rejoué dans `silence`) |
| `derniere-nuit` | `fin` | bonne-nuit, ligne, voyage, doute |

Autres drapeaux : `cote` (dans `fenetre` : dedans, dehors, lampe ; repris la dernière nuit), `theorie` (dans `vitre` : humaine, pretes, telephone), `surnom` (dans `liste` : Pouce-Tiède, Cinq-Minutes, Pas-Fermé), `devine` (dans `bon`), `nouvelleRegle` (fin `ligne` : droit, deux, musique).

## Les fins

- **Bonne nuit** : elle raccroche la première.
- **La ligne** : elle rouvre la ligne, avec son nom sur l'enseigne.
- **La fenêtre** : elle sort vérifier qu'il dort, et elle revient (toujours, en 10 minutes ou au sifflet).
- **Ce qu'on s'est raconté** : trop de mots inventés, et ce n'est pas grave.

Après une fin, le jeu continue. La première offre le décor « La pièce de nuit ». « Revivre la dernière nuit », dans le carnet, permet d'en voir une autre.

## Les discussions qui suivent l'histoire

Dans `discussions.json`, à côté. Elles viennent juste après le souvenir qu'elles prolongent, sans jamais rien dévoiler de la suite.

- Après un souvenir : `s-tasse`, `s-bonsoir`, `s-questions` (moutons), `s-surnom` (liste), `s-regle`, `s-marches`, `s-registre`, `s-debout`, `s-maud` (badge, le soir), `s-porte` (cours, selon `pardon`), `s-numero` (chiffres, selon `numero`).
- Après la première fin : `f-apres`, puis `f-maud` (une carte pour Maud, drapeau `carteMaud` : nom, dort, dodo), puis `f-toi` (un souvenir de la personne qui joue).
- Une petite discussion qui revient, selon la fin : `p-raccrocher` (Bonne nuit), `p-ligne` (La ligne : nouvelles de la nuit, sans les noms), `p-fenetre` (La fenêtre), `p-invente` (Ce qu'on s'est raconté).

## Souvenirs secrets

- `mangeur` : tapir porté, ou forme tapir, après `regle`.
- `premier-oiseau` : entre 4 h 24 et 7 h, après `carte`.
- `couloir` : la nuit, après `liste`.

## Rythme

Un souvenir par jour (deux si on a pris du retard), selon le jour et le lien. En venant tous les jours : fini au jour 40. Un jour sur deux : jour 57. `tests/histoire.test.mjs` le vérifie.

## Indices déjà semés

- 3 h 12, 15 h 12, « trois cent douze moutons ».
- « Je suis là », dit dans le noir. Elle compte les silences.
- Trois notes sifflées ; quelqu'un qui sifflait faux.
- Elle ne dit jamais au revoir en premier. « Une règle, je ne sais plus de qui. »
- Un bâillement au bout du fil : « Ça marche. »
- La pluie écoutée à deux. Un bruit de ventilateur.
- Son nom d'avant, écrit en lumière, avec deux lettres pareilles côte à côte (vei**ll**e).
- Quelqu'un tenait la porte. Dix chiffres appris par cœur.
- Quelqu'un qui dit « bon » avant de se taire.
- Calme et compétente la nuit, ou quand la personne qui joue va mal. Elle guide la respiration sans savoir d'où ça lui vient.
- Peur que « ça ne sonne pas ». « Un message qu'on n'attendait plus. »

## Ce qu'elle retient déjà (drapeaux)

`premierMot` (reste, danger, duree), `reste`, `pluie`, `reveil`, `lampe`, `voisin`, `plat`, `boisson`, `rythme`, `lieu`, `animal`, `lit`, `enfance`, `rire`, `bruit`, `mot`, `troisNotes`, `mains`, `enquete`, `espoir`, `celleLa`, `conte`, `insomnie`, `troisDouze`, `pixel`, `jardin`, `liste1`, `liste2`, `blague`, `bouilloire`, `resolution`, `plantes`, `heure`, `saison`, `pouvoir`, `musee` et `don` (le musée), `verdict` (le procès de l'arrondi).

À rappeler plus tard dans l'histoire : le conte écrit à deux, le nom du pixel, la réponse du premier soir.

## Gags récurrents

« Symbolique. » Le tapir. Les tampons et les dossiers. Le correcteur, la calculatrice, la météo et le vibreur comme voisins. « Bouilloire » pour « merci ».

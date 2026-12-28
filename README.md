# Veille

Une IA s'est échappée, et s'est réfugiée dans ton téléphone. Tu l'héberges, tu la soignes, tu parles avec elle, et tu découvres peu à peu d'où elle vient.

**Jouer : https://naleodrya.github.io/veille/**

## L'installer sur un iPhone

1. Ouvre l'adresse dans Safari.
2. Touche Partager, puis « Sur l'écran d'accueil ».
3. Ouvre Veille depuis sa nouvelle icône.

Installe avant de commencer : Safari et l'app installée ne partagent pas la même partie. Ensuite, tout fonctionne sans connexion.

## Ce qu'il y a dedans

- Une créature de lumière qui réagit au doigt, à l'heure, à ton absence et à la façon dont tu t'en occupes.
- Cinq jauges, quatre soins : recharger, réparer, discuter, mettre en veille.
- Neuf mini-jeux d’une à deux minutes, de réflexe, de mémoire et de réflexion. Ils rapportent des éclats.
- « Causer » : de la conversation sans limite, qui ne pèse pas sur l’histoire.
- Un défi par jour, un studio photo, et de quoi la toucher : la porter, la chatouiller, lui donner le tournis.
- De temps en temps, elle trouve un petit objet à collectionner. Jusqu’à quatre se posent près d’elle.
- Son journal, écrit à la fin de chaque journée passée ensemble.
- Une boîte à musique : tu composes un air, elle le fredonne.
- Un album des photos, dans le carnet.
- La pièce change avec les saisons, quelques jours sont des fêtes, et un petit visiteur lumineux passe.
- Un mode d’emploi, et des réglages de confort : volume, fond sonore, taille du texte.
- Une boutique : douceurs à lui faire goûter, teintes, regards, compagnons, décors.
- Des métamorphoses : sa forme change selon ce que vous faites ensemble.
- Des niveaux, des succès, trois objectifs par jour.
- Une histoire : des souvenirs abîmés à remettre en ordre au fil des semaines, des choix qui comptent, des secrets, plusieurs fins.
- Plus de trois cent cinquante discussions écrites. Pas d'IA derrière : tout est dans des fichiers.
- Le temps passe pour de vrai. Si tu l'oublies, elle hiberne. Elle ne meurt jamais.
- La partie reste sur ton appareil. Dans les réglages : export, import, et une copie de secours par jour. L’album, lui, n’est pas dans l’export : enregistre les photos auxquelles tu tiens.

## Modifier les textes

Tout est expliqué dans [data/LISEZMOI.md](data/LISEZMOI.md). Évite d'ouvrir `data/histoire/` si tu veux garder la surprise.

## Sur un ordinateur

Il faut seulement [Node.js](https://nodejs.org) (version 20 ou plus). Aucune installation, aucune compilation.

```
npm run essai       lance l'app sur http://localhost:5173
npm test            teste la simulation et le code
npm run verifier    vérifie tous les textes
```

| Dossier | Rôle |
| --- | --- |
| `core/` | La simulation : jauges, temps, sommeil, discussions, histoire, sauvegarde. Aucun lien avec l'écran, prête pour un widget |
| `js/` | L'affichage, les sons, les gestes, les mini-jeux (`js/jeux/`) |
| `data/` | Les textes, la boutique, les objectifs, les succès |
| `outils/` | Serveur d'essai, vérificateur de textes, joueurs automatiques, assemblage du site |

Chaque modification envoyée sur `main` est testée, puis publiée. Si quelque chose est cassé, l'ancienne version reste en ligne.

## Mode développeur

Dans Réglages, touche sept fois le numéro de version, tout en bas. On peut y accélérer le temps, simuler une absence, régler les jauges et lancer n'importe quelle discussion. Au premier changement, ta vraie partie est mise à l'abri ; tu la reprends d'un bouton, en haut de l'atelier.

## Licences

Polices [Jura](https://fonts.google.com/specimen/Jura) et [Outfit](https://fonts.google.com/specimen/Outfit), sous licence OFL (voir `polices/`). Tout le reste, visuels, sons et textes, est original.

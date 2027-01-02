# Filante

Une IA s'est échappée, et s'est réfugiée dans ton téléphone. Tu l'héberges, tu la soignes, tu parles avec elle, et tu découvres peu à peu d'où elle vient.

**Jouer : https://naleodrya.github.io/veille/**

## L'installer sur un iPhone

1. Ouvre l'adresse dans Safari.
2. Touche Partager, puis « Sur l'écran d'accueil ».
3. Ouvre Filante depuis sa nouvelle icône.

Installe avant de commencer : Safari et l'app installée ne partagent pas la même partie. Ensuite, tout fonctionne sans connexion.

## Ce qu'il y a dedans

- Une créature de lumière qui réagit au doigt, à l'heure, à ton absence et à la façon dont tu t'en occupes.
- Quatre boutons, et c'est tout : prendre soin, parler, jouer, son monde.
- Six émotions qui bougent avec ce que vous faites. Sa lumière, ses gestes et ses mots les suivent.
- Une question par jour, « Tu arrives comment ? », à laquelle on répond d'un geste. La réponse ne quitte pas le téléphone.
- Respirer ensemble, une minute, le pouce sur elle.
- Une plante qui pousse avec ce que vous vivez : chaque fleur garde la trace de quelques jours.
- Un temps différent chaque jour, chez elle : pluie, bulles, lanternes, aquarium… Il y en a dix-neuf, et ils réagissent au doigt.
- Des imprévus : vingt-trois petites scènes à jouer à deux, qui arrivent d’elles-mêmes ou quand on dit « Surprends-moi ». Toutes passent avant qu’une seule revienne.
- Un chantier : une chose à construire ensemble, un peu chaque jour, qui reste chez elle.
- Cinq façons de la recharger, cinq de la réparer. Jamais deux fois la même de suite.
- Quatorze mini-jeux d’une à deux minutes, de réflexe, de rythme, de mémoire et de logique. Ils rapportent des éclats.
- Les mêmes jeux, autrement : de nuit, à l’envers, en verre… Près de cent façons de jouer, et trois défis nouveaux par jour.
- Une idée fixe par jour, des scènes quand tu reviens, et de temps en temps quelque chose de rare.
- « Causer » : de la conversation sans limite, qui ne pèse pas sur l’histoire. Elle mène, change de sujet, et reparle de ce que tu as répondu.
- « Écris-lui » : tes propres mots. Elle reconnaît près de 380 thèmes, 4 000 mots ou expressions et plus de 200 emojis, retient ce que tu lui dis de toi, compte, suit le fil, et avoue quand elle ne comprend pas. Tout se passe sur le téléphone.
- Ses pensées à voix haute : on peut y répondre.
- Contre elle : quatre d’affilée, un code à percer, le morpion, un mot caché, et « Je devine ». Elle réfléchit vraiment, et s’applique quand tu gagnes.
- Un studio photo, et de quoi la toucher : la porter, la chatouiller, lui donner le tournis.
- De temps en temps, elle trouve un petit objet à collectionner.
- Son journal, écrit à la fin de chaque journée passée ensemble.
- Un album des photos, dans le carnet.
- La pièce change avec les saisons, quelques jours sont des fêtes, et un petit visiteur lumineux passe.
- Un mode d’emploi, et des réglages de confort : volume, fond sonore, taille du texte.
- Une boutique : douceurs à lui faire goûter, teintes, regards, compagnons, décors.
- Dix formes : elle change selon ce que vous faites ensemble. « Son monde », puis « Ses formes », montre celles qu’elle a prises et ce que demande la prochaine.
- Des succès, trois objectifs par jour.
- Une histoire : des souvenirs abîmés à remettre en ordre au fil des semaines, des choix qui comptent, des secrets, plusieurs fins. Le carnet dit quand viendra le prochain.
- Plus de trois cent cinquante discussions écrites. Pas d'IA derrière : tout est dans des fichiers.
- Le temps passe pour de vrai. Si tu l'oublies, elle hiberne. Elle ne meurt jamais.
- La partie reste sur ton appareil. Dans Réglages, puis « Ta partie » : export, import, et une copie de secours par jour. L’album, lui, n’est pas dans l’export : enregistre les photos auxquelles tu tiens.

## Si ça ne va pas

Filante parle parfois de fatigue, de solitude ou de nuits sans sommeil. Ce n'est pas un soin. Dans les réglages, ou quand tu réponds que ça ne va pas, « Quelqu'un à appeler » ouvre une personne que tu as choisie et des numéros gratuits. En France : 3114 (idées suicidaires, jour et nuit), 0 800 235 236 (Fil santé jeunes), 119 (enfance en danger), 112 ou 15 en cas de danger immédiat.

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
| `core/` | La simulation : jauges, émotions, plante, temps, sommeil, discussions, histoire, sauvegarde. Aucun lien avec l'écran, prête pour un widget |
| `js/` | L'affichage, les sons, les gestes, les mini-jeux (`js/jeux/`) |
| `data/` | Les textes, la boutique, les objectifs, les succès |
| `outils/` | Serveur d'essai, vérificateur de textes, joueurs automatiques, assemblage du site |

Chaque modification envoyée sur `main` est testée, puis publiée. Si quelque chose est cassé, l'ancienne version reste en ligne.

## Mode développeur

Dans Réglages, touche sept fois le numéro de version, tout en bas. On peut y accélérer le temps, simuler une absence, régler les jauges et les émotions, et lancer n'importe quelle discussion. Au premier changement, ta vraie partie est mise à l'abri ; tu la reprends d'un bouton, en haut de l'atelier.

## Licences

Polices [Jura](https://fonts.google.com/specimen/Jura) et [Outfit](https://fonts.google.com/specimen/Outfit), sous licence OFL (voir `polices/`). Tout le reste, visuels, sons et textes, est original.

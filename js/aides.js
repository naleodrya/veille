// De petites indications, une seule fois chacune, pour ce qui ne se devine pas.
import { app } from './app.js';
import { partie } from './partie.js';
import { message } from './ecran.js';
import { auCalme, SILENCES } from './regie.js';

const AIDES = [
  ['ressenti', 'Touche **son nom** pour voir ce qu’elle ressent.'],
  ['formes', '**Son monde** : toutes ses formes y sont.'],
  ['repondre', 'Quand elle pense tout haut, **touche sa phrase** pour lui répondre.'],
  ['porter', 'Garde le doigt posé sur elle, puis **déplace-le**.'],
  ['chatouille', '**Touche-la deux fois** très vite.'],
  ['respirer', '**Prendre soin** : vous pouvez respirer ensemble.'],
  ['plante', 'Sa **plante** pousse avec ce que vous vivez. Elle est dans son monde.'],
  ['tournis', 'Dessine des **cercles** autour d’elle.'],
  ['causer', '**Parler**, puis **Causer** : sans limite, pour le plaisir.'],
  ['ecrire', '**Parler** : tu peux lui **écrire** ce que tu veux.'],
  ['contre', '**Jouer** : elle accepte aussi de jouer **contre toi**.'],
  ['temps', 'Chaque jour, il fait **un autre temps** chez elle. Passe le doigt dedans.'],
  ['surprends', '**Jouer**, puis **Surprends-moi** : elle a toujours une idée.'],
  ['chantier', '**Son monde** : vous pouvez **construire** quelque chose à deux.'],
  ['visiteur', 'Une petite lumière passe parfois. **Touche-la.**'],
];

let prochaine = 30000; // rien pendant les premières secondes : elle vient d'arriver

/** À appeler à chaque battement : n'affiche quelque chose que de loin en loin, au refuge. */
export function conseiller() {
  const t = performance.now();
  // Pas de mode d'emploi à quelqu'un qui vient de dire que ça ne va pas.
  if (app.mode !== 'libre' || app.feuille || app.toi.arrive === 'fond') {
    prochaine = Math.max(prochaine, t + 5000);
    return;
  }
  if (t < prochaine || !auCalme(SILENCES.aide)) return;
  const aide = AIDES.find(([cle]) => !partie.etat.aides.includes(cle));
  if (!aide) return;
  prochaine = t + 90000;
  partie.modifier((e) => { e.aides.push(aide[0]); });
  message(aide[1], 4600);
}

// De petites indications, une seule fois chacune, pour ce qui ne se devine pas.
import { app } from './app.js';
import { partie } from './partie.js';
import { message } from './ecran.js';

const AIDES = [
  ['causer', '**Causer** : pour discuter sans limite, juste pour le plaisir.'],
  ['porter', 'Garde le doigt posé sur elle, puis **déplace-le**.'],
  ['chatouille', '**Touche-la deux fois** très vite.'],
  ['defi', '**Jouer** : un défi différent chaque jour.'],
  ['tournis', 'Dessine des **cercles** autour d’elle.'],
  ['photo', 'L’appareil photo, en haut, ouvre le **studio**.'],
  ['visiteur', 'Une petite lumière passe parfois. **Touche-la.**'],
  ['etagere', 'Dans le carnet, **Trouvés** : expose tes trouvailles près d’elle.'],
  ['boite', 'Dans **Jouer** : une boîte à musique. Elle chantera ton air.'],
];

let prochaine = 0;

/** À appeler à chaque battement : n'affiche quelque chose que de loin en loin, au refuge. */
export function conseiller() {
  const t = performance.now();
  if (app.mode !== 'libre' || app.feuille) {
    prochaine = Math.max(prochaine, t + 5000);
    return;
  }
  if (t < prochaine) return;
  const aide = AIDES.find(([cle]) => !partie.etat.aides.includes(cle));
  if (!aide) return;
  prochaine = t + 45000;
  partie.modifier((e) => { e.aides.push(aide[0]); });
  message(aide[1], 4600);
}

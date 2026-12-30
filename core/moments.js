// Un moment vécu ensemble. Un seul geste, quatre effets : ce qu'elle ressent, sa plante, son chantier, et son journal.
import { emouvoir, dominante } from './emotions.js';
import { nourrir } from './plante.js';
import { batir } from './chantiers.js';

/** Pour les moments déjà comptés ailleurs (soins, jeux, discussions). Modifie e. */
export function vivre(e, moment, fois = 1) {
  emouvoir(e, moment, fois);
  nourrir(e, moment, dominante(e).cle);
  batir(e, moment, fois);
}

/** Pour les autres : le journal les compte aussi. Modifie e. */
export function noterMoment(e, moment) {
  e.jour.moments[moment] = (e.jour.moments[moment] || 0) + 1;
  vivre(e, moment);
}

// Un moment vécu ensemble. Un seul geste, trois effets : ce qu'elle ressent, sa plante, et son journal.
import { emouvoir, dominante } from './emotions.js';
import { nourrir } from './plante.js';

/** Pour les moments déjà comptés ailleurs (soins, jeux, discussions). Modifie e. */
export function vivre(e, moment, fois = 1) {
  emouvoir(e, moment, fois);
  nourrir(e, moment, dominante(e).cle);
}

/** Pour les autres : le journal les compte aussi. Modifie e. */
export function noterMoment(e, moment) {
  e.jour.moments[moment] = (e.jour.moments[moment] || 0) + 1;
  vivre(e, moment);
}

// Les grandes cartes : un titre de chapitre, une fin.
import { el } from './ecran.js';
import { attendre, sortir } from './outils.js';

/** Montre une carte. Elle part d'elle-même, ou dès qu'on la touche. */
export async function montrerCarte(carte, duree) {
  let passer;
  const touche = new Promise((r) => { passer = r; });
  carte.addEventListener('click', () => passer());
  el.app.append(carte);
  await Promise.race([touche, attendre(duree)]);
  await sortir(carte, 'sort', 380);
}

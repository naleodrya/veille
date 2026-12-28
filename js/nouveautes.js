// Après une grande mise à jour : ce qui a changé, dit une seule fois.
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { h, typo, nombre } from './outils.js';
import { ouvrirFeuille } from './feuilles.js';
import { rafraichir } from './refuge.js';

export function annoncerNouveautes() {
  const { rendus = 0 } = partie.etat.nouveautes;
  const { dit, points, rendu } = donnees.presence.nouveautes;
  const { contenu, fermer } = ouvrirFeuille('J’ai rangé', { grande: true });
  contenu.append(
    h('p.elle-dit', {}, typo(dit)),
    ...points.map((p) => h('div.ligne', {}, h('div', {}, h('strong', {}, typo(p.titre)), h('small', {}, typo(p.texte))))),
    ...(rendus ? [h('div.ligne', {}, h('div', {}, h('strong', {}, typo(rendu.titre)), h('small', {}, typo(rendu.texte))), h('span.valeur', {}, `+${nombre(rendus)}`))] : []),
    h('button.verre.plein.large', { style: 'margin-top:20px', onclick: () => fermer() }, 'Voir'));
  // Dit une fois : rouvrir l'app ne le répète pas.
  partie.modifier((e) => { e.nouveautes = null; });
  rafraichir();
}

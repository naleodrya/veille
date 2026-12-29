// Après une grande mise à jour : ce qui a changé, dit une seule fois.
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { h, typo, nombre } from './outils.js';
import { ouvrirFeuille } from './feuilles.js';
import { ouvrirEcrire } from './ecrire.js';
import { rafraichir } from './refuge.js';

const ligne = ({ titre, texte }, ...fin) => h('div.ligne', {}, h('div', {}, h('strong', {}, typo(titre)), h('small', {}, typo(texte))), ...fin);

export function annoncerNouveautes() {
  const { version = 0, rendus = 0 } = partie.etat.nouveautes;
  const { versions, rendu } = donnees.presence.nouveautes;
  // Quelqu'un qui saute une version entend aussi ce qu'il a manqué, la plus récente d'abord.
  const manquees = versions.filter((v) => v.version >= version);
  const { contenu, fermer } = ouvrirFeuille('J’ai du nouveau', { grande: true });
  contenu.append(
    h('p.elle-dit', {}, typo(manquees[0].dit)),
    ...manquees.flatMap((v) => v.points).map((p) => ligne(p)),
    ...(rendus ? [ligne(rendu, h('span.valeur', {}, `+${nombre(rendus)}`))] : []),
    h('div.pile', { style: 'margin-top:20px' },
      h('button.verre.plein', { onclick: () => { fermer(); ouvrirEcrire(); } }, 'Lui écrire'),
      h('button.verre.discret', { onclick: () => fermer() }, 'Plus tard')));
  // Dit une fois : rouvrir l'app ne le répète pas.
  partie.modifier((e) => { e.nouveautes = null; });
  rafraichir();
}

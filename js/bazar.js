// Votre bazar : tout ce que les imprévus ont laissé. Trouvailles de pêche, colis gardés, phrases écrites à deux, dessins, records.
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { h, typo, dateTexte, nombre } from './outils.js';
import { ouvrirFeuille } from './feuilles.js';
import { image } from './esquisses.js';

const TEINTES = ['#5be3ff', '#ffd27a', '#c0a8ff', '#8ff0c8', '#ff8fc0'];
const RECORDS = { lancer: ['Lancer', (n) => `${n} m`], jongle: ['Rebonds', (n) => String(n)] };
const scene = (id) => donnees.imprevus.find((x) => x.id === id);

export const tailleBazar = (e) => Object.keys(e.bazar.prises).length + e.bazar.phrases.length + e.bazar.dessins.length;

export function ouvrirBazar() {
  const { prises, phrases, dessins, records } = partie.etat.bazar;
  const { contenu } = ouvrirFeuille('Votre bazar', { grande: true, classe: '.bazar' });
  const objets = [...scene('peche').prises, ...scene('colis').contenus];
  const eus = objets.filter((p) => prises[p.id]);
  const vide = !eus.length && !phrases.length && !dessins.length && !Object.keys(records).length;
  if (vide) {
    contenu.append(h('div.vide', {}, typo('Rien encore. Les imprévus laissent des choses derrière eux : des dessins, des phrases, une botte gauche.')));
    return;
  }
  if (dessins.length) {
    contenu.append(h('div.groupe.surtitre', {}, 'Tes dessins, accrochés'),
      h('div.galerie', {}, [...dessins].reverse().map((d) => h('figure', {},
        image(d.traits.map((t, i) => ({ traits: [t], couleur: TEINTES[i % 5] })), { taille: 104, ep: 3 }),
        h('figcaption', {}, typo(d.titre), h('time', {}, dateTexte(d.le)))))));
  }
  if (phrases.length) {
    contenu.append(h('div.groupe.surtitre', {}, 'Vos phrases'),
      ...[...phrases].reverse().map((p) => h('div.note', {}, h('p', {}, typo(p.texte)), h('time', {}, dateTexte(p.le)))));
  }
  if (Object.keys(records).length) {
    contenu.append(h('div.groupe.surtitre', {}, 'Records'),
      ...Object.entries(records).filter(([k]) => RECORDS[k]).map(([k, n]) => h('div.ligne', {}, h('div', {}, h('strong', {}, RECORDS[k][0])), h('span.valeur', {}, RECORDS[k][1](nombre(n))))));
  }
  if (eus.length) {
    contenu.append(h('div.groupe.surtitre', {}, typo(`Repêché et déballé : ${eus.length} sur ${objets.length}`)),
      h('div.etiquettes', {}, eus.map((p) => h('details.pli.trouve', {},
        h('summary', {}, h('strong', {}, typo(p.nom)), prises[p.id] > 1 ? h('span.valeur', {}, `×${prises[p.id]}`) : null),
        h('small', {}, typo(p.dit))))));
  }
}

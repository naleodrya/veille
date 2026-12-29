// La page « Journal » du carnet : les objectifs du jour, puis ce qu'elle écrit sur vos journées.
import * as V from '../core/index.js';
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { ajouterPage } from './feuilles.js';
import { h, typo, dateTexte } from './outils.js';
import { ICONES } from './icones.js';
import { REGLAGES } from '../core/reglages.js';

/** Le milieu d'une journée de jeu, à partir de son numéro. */
const dateDuJour = (j, decalage) => j * V.JOUR + (REGLAGES.heureNouveauJour + 12) * V.HEURE - decalage * V.MINUTE;

const plus = (n) => h('span.plus', {}, h('span', { html: ICONES.eclat }), `+${n}`);

function objectifs(e) {
  const liste = V.objectifsDuJour(e, donnees.objectifs);
  if (!liste.length) return [];
  return [
    h('div.groupe.surtitre', {}, typo(`Objectifs du jour : ${liste.filter((o) => o.fait).length} sur ${liste.length}`)),
    ...liste.map((o) => h(`div.objectif${o.fait ? '.fait' : ''}`, {},
      h('span.etat', { html: o.fait ? ICONES.coche : '' }),
      h('strong', {}, typo(o.texte), !o.fait && o.cible > 1 ? h('span.compte-obj', {}, `${o.compte} / ${o.cible}`) : null),
      plus(o.eclats ?? REGLAGES.objectifs.eclats))),
    h('p.pied-note', {}, typo(e.jour.objectifsFinis ? 'Les trois sont faits. D’autres viendront demain.' : `Les trois dans la journée : ${REGLAGES.objectifs.bonus} éclats de plus. Rien n’est perdu sinon.`)),
  ];
}

ajouterPage({
  cle: 'journal',
  nom: 'Journal',
  rendre(contenu) {
    const e = partie.etat;
    const noms = Object.fromEntries(donnees.jeux.map((j) => [j.id, j.nom]));
    const aujourdhui = V.faitsDuJour(e.jour);
    const pages = [...(aujourdhui ? [aujourdhui] : []), ...[...e.journal].reverse()];
    contenu.replaceChildren(...objectifs(e), h('div.groupe.surtitre', {}, 'Ce qu’elle écrit'), ...(pages.length
      ? pages.map((p, i) => h('div.note.page-journal', { style: `animation-delay:${Math.min(i, 6) * 40}ms` },
        h('dt', {}, p === aujourdhui ? 'Aujourd’hui, pour l’instant' : dateTexte(dateDuJour(p.j, e.decalage))),
        V.pageDuJour(p, donnees.journal, e.graine, noms).map((l) => h('p', {}, typo(l)))))
      : [h('div.vide', {}, typo('Page blanche. Passez un moment ensemble, elle l’écrira.'))]));
  },
});

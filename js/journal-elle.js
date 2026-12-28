// La page « Journal » du carnet : ce qu'elle écrit sur vos journées.
import * as V from '../core/index.js';
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { ajouterPage } from './feuilles.js';
import { h, typo, dateTexte } from './outils.js';
import { REGLAGES } from '../core/reglages.js';

/** Le milieu d'une journée de jeu, à partir de son numéro. */
const dateDuJour = (j, decalage) => j * V.JOUR + (REGLAGES.heureNouveauJour + 12) * V.HEURE - decalage * V.MINUTE;

ajouterPage({
  cle: 'journal',
  nom: 'Journal',
  rendre(contenu) {
    const e = partie.etat;
    const noms = Object.fromEntries(donnees.jeux.map((j) => [j.id, j.nom]));
    const aujourdhui = V.faitsDuJour(e.jour);
    const pages = [...(aujourdhui ? [aujourdhui] : []), ...[...e.journal].reverse()];
    contenu.scrollTop = 0;
    contenu.replaceChildren(...(pages.length
      ? pages.map((p, i) => h('div.note.page-journal', { style: `animation-delay:${Math.min(i, 6) * 40}ms` },
        h('dt', {}, p === aujourdhui ? 'Aujourd’hui, pour l’instant' : dateTexte(dateDuJour(p.j, e.decalage))),
        V.pageDuJour(p, donnees.journal, e.graine, noms).map((l) => h('p', {}, typo(l)))))
      : [h('div.vide', {}, typo('Page blanche. Passez un moment ensemble, elle l’écrira.'))]));
  },
});

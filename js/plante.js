// Sa plante : elle pousse avec ce qu'on vit. Chaque fleur garde la trace des jours qui l'ont faite.
import * as V from '../core/index.js';
import { REGLAGES } from '../core/reglages.js';
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { son } from './son.js';
import { h, typo, dateTexte } from './outils.js';
import { fleur as dessinFleur, plante as dessinPlante } from './dessins.js';
import { ouvrirFeuille } from './feuilles.js';
import { rafraichir } from './refuge.js';

const especes = () => donnees.loisirs.fleurs;
export const especeDe = (sorte) => especes().find((f) => f.sorte === sorte) ?? especes()[0];

const dateDuJour = (j) => dateTexte(j * V.JOUR + (REGLAGES.heureNouveauJour + 12) * V.HEURE - partie.etat.decalage * V.MINUTE);
function periode(f) {
  const [de, a] = [dateDuJour(f.de), dateDuJour(f.a)];
  if (de === a) return `Le ${a}`;
  // « Du 25 au 28 décembre » : le mois une seule fois.
  const [jour, ...mois] = de.split(' ');
  return `Du ${a.endsWith(mois.join(' ')) ? jour : de} au ${a}`;
}

/** Toujours la même phrase pour une même fleur. */
const fixe = (liste, cle) => liste[Math.floor(V.melanger(V.empreinte(cle) + partie.etat.graine) * liste.length) % liste.length];

/** Ce que la fleur raconte : ce qu'on faisait ces jours-là, puis comment elle allait. */
const chacune = (liste, i) => liste[(partie.etat.graine + i) % liste.length]; // deux fleurs de suite ne disent pas la même chose
const trace = (f, i) => `${chacune(especeDe(f.sorte).faits, i)} ${chacune(donnees.loisirs.traces[f.emotion] ?? [''], i)}`.trim();

function etapeDuBouton(e) {
  const k = V.bouton(e);
  return k < 0.02 ? 'vide' : k < 0.4 ? 'attend' : k < 0.8 ? 'gonfle' : 'presque';
}

/** Ouvre sa page. Se touche depuis « Son monde », ou dans la chambre. */
export function ouvrirPlante() {
  const e = partie.etat;
  const { fleurs, herbier } = e.plante;
  const neuves = V.fleursNeuves(e);
  const { contenu } = ouvrirFeuille('Sa plante', { grande: true, classe: '.monde' });
  const mots = donnees.loisirs.plante;
  const dit = V.lireLigne(fixe(neuves ? mots.ouverte : mots[etapeDuBouton(e)], `dit-${e.jour.numero}-${fleurs.length}`));
  if (neuves) {
    son.eclosion();
    partie.modifier((x) => { x.plante.vues = x.plante.fleurs.length; });
    rafraichir();
  }
  const anciennes = Object.entries(herbier).filter(([, n]) => n > 0);
  contenu.append(
    h('div.grande-plante', { html: dessinPlante(fleurs.map((f) => [f.sorte, especeDe(f.sorte).couleur]), V.bouton(e)) }),
    h('p.elle-dit', {}, typo(dit.texte)),
    h('p.explique', {}, typo('Pas d’arrosage, pas de minuterie. Parler, jouer, prendre soin d’elle, respirer : tout la nourrit, et la fleur dépend de ce que vous avez fait le plus.')),
    ...(fleurs.length ? [h('div.groupe.surtitre', {}, typo(fleurs.length > 1 ? `Ses ${fleurs.length} fleurs` : 'Sa première fleur'))] : []),
    ...fleurs.map((f, i) => [f, i]).reverse().map(([f, i], rang) => {
      const espece = especeDe(f.sorte);
      return h(`div.note.fleur${rang < neuves ? '.neuve' : ''}`, { style: `animation-delay:${Math.min(rang, 7) * 45}ms` },
        h('span.dessin', { html: dessinFleur(f.sorte, espece.couleur) }),
        h('dl', {}, h('dt', { style: `color:${espece.couleur}` }, typo(espece.nom)), h('p', {}, typo(trace(f, i)))),
        h('time', {}, typo(periode(f))));
    }),
    ...(anciennes.length ? [
      h('div.groupe.surtitre', {}, 'Celles de l’ancien jardin'),
      h('p.explique', {}, typo(anciennes.map(([id, n]) => `${especes().find((x) => x.id === id)?.nom ?? id}${n > 1 ? ` ×${n}` : ''}`).join(', ') + '.')),
    ] : []),
  );
}

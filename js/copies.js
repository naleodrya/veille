// Les copies de la partie gardées sur l'appareil : une par jour, et celles faites avant une action risquée.
import * as V from '../core/index.js';
import horloge from './horloge.js';
import { app } from './app.js';
import { partie } from './partie.js';
import { son } from './son.js';
import { message } from './ecran.js';
import { h, typo, dateTexte } from './outils.js';
import { ouvrirFeuille } from './feuilles.js';
import { copies, mettreDeCote, finirEssai } from './stockage.js';

const ORIGINES = {
  'cote:avant-import': 'Avant ton import',
  'cote:avant-essai': 'Avant tes essais',
  'cote:avant-atelier': 'Avant tes essais',
  'cote:avant-retour': 'Avant ton dernier retour en arrière',
};

const heure = (ms) => `${new Date(ms).getHours()} h ${String(new Date(ms).getMinutes()).padStart(2, '0')}`;

function quand(ms) {
  const jours = (t) => Math.floor((t - new Date(t).getTimezoneOffset() * V.MINUTE) / V.JOUR);
  const ecart = jours(Date.now()) - jours(ms);
  return ecart === 0 ? 'aujourd’hui' : ecart === 1 ? 'hier' : `le ${dateTexte(ms)}`;
}

/** « Vesper, jour 6, lien 24 % » */
export const decrire = ({ etat, le }) =>
  `${etat.nom || 'Sans nom'}, jour ${V.jourDepuisArrivee(etat, Math.max(le, etat.derniereVisite))}, lien ${Math.round(etat.jauges.lien)} %`;

/** Remplace la partie en cours par une copie, à l'heure réelle. L'actuelle rejoint les copies. */
export async function reprendreCopie({ etat }) {
  if (partie.etat?.arriveeFinie && !await mettreDeCote(partie.etat, partie.maintenant, 'avant-retour')) {
    message('Impossible de garder ta partie actuelle. Exporte-la d’abord.');
    return;
  }
  horloge.revenirAuReel();
  finirEssai();
  partie.etat = etat;
  partie.quitter();
  setTimeout(() => location.reload(), 250);
}

export async function ouvrirCopies() {
  const { contenu } = ouvrirFeuille('Copies de secours', { grande: true });
  const liste = await copies();
  if (!contenu.isConnected) return;
  if (!liste.length) {
    contenu.append(h('p.vide', {}, typo('Aucune copie pour l’instant. Il s’en fait une par jour, toute seule.')));
    return;
  }
  contenu.append(
    h('p.aide-copies', {}, typo('Une copie par jour, sur sept jours. Touche celle où tu veux revenir.')),
    ...liste.map((c) => {
      const jour = quand(c.le);
      return h('button.ligne.copie', { onclick: () => confirmer(c) },
        h('div', {}, h('strong', {}, typo(ORIGINES[c.cle] ?? jour[0].toUpperCase() + jour.slice(1))),
          h('small', {}, typo(`${decrire(c)}, ${ORIGINES[c.cle] ? `${jour} ` : ''}à ${heure(c.le)}`))));
    }));
}

function confirmer(copie) {
  const { contenu } = ouvrirFeuille('Revenir à cette copie');
  contenu.append(
    h('p', { style: 'font-size:18px;color:var(--vif)' }, typo(`${decrire(copie)}.`)),
    h('p', { style: 'margin-top:8px;font-size:16.5px' }, typo(`Gardée ${quand(copie.le)} à ${heure(copie.le)}. Elle prendra la place de ta partie actuelle, qui restera dans les copies.`)),
    h('div.pile', { style: 'margin-top:18px' },
      h('button.verre.plein', { onclick: () => { son.valider(); reprendreCopie(copie); } }, 'Reprendre cette copie'),
      h('button.verre.discret', { onclick: () => app.feuille?.fermer() }, 'Annuler')));
}

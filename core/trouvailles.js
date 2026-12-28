// Trouvailles : de temps en temps, elle tombe sur un petit objet. Il attend qu'on vienne le voir.
import { REGLAGES } from './reglages.js';
import { copier } from './etat.js';
import { vivre } from './moments.js';
import { numeroJour, HEURE } from './temps.js';
import { empreinte, melanger } from './hasard.js';

const aujourdhui = (e, maintenant) =>
  e.trouvailles.jour === numeroJour(maintenant, e.decalage) ? e.trouvailles.nombre : 0;

export function trouvailleEnVue(e, maintenant) {
  return e.arriveeFinie && !e.sommeil.actif && !e.hibernation.actif
    && maintenant >= e.trouvailles.prochaine && aujourdhui(e, maintenant) < REGLAGES.trouvailles.parJour;
}

/** Renvoie { etat, objet, nouveau, eclats }, ou objet = null s'il n'y a rien à voir. */
export function ramasser(etat, maintenant, catalogue) {
  if (!trouvailleEnVue(etat, maintenant) || !catalogue.length) return { etat, objet: null };
  const r = REGLAGES.trouvailles;
  const e = copier(etat);
  const t = e.trouvailles;
  const total = Object.values(t.objets).reduce((s, x) => s + x.n, 0);
  // Les objets jamais vus et les communs sortent plus souvent.
  const poids = catalogue.map((o) => r.poids[o.rarete - 1] * (t.objets[o.id] ? 1 : 4));
  let k = melanger(empreinte('trouvaille') + e.graine + total * 7919) * poids.reduce((s, p) => s + p, 0);
  const i = poids.findIndex((p) => (k -= p) < 0);
  const objet = catalogue[i < 0 ? catalogue.length - 1 : i];
  const nouveau = !t.objets[objet.id];
  t.objets[objet.id] = { n: (t.objets[objet.id]?.n ?? 0) + 1, le: maintenant };
  t.nombre = aujourdhui(e, maintenant) + 1;
  t.jour = numeroJour(maintenant, e.decalage);
  t.prochaine = maintenant + r.attente * HEURE;
  const eclats = r.eclats[objet.rarete - 1];
  e.eclats += eclats;
  vivre(e, 'trouvaille');
  return { etat: e, objet, nouveau, eclats };
}

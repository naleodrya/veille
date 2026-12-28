// Ce qui vit autour d'elle : les saisons, les jours de fête, le petit visiteur, l'étagère et sa mélodie.
import { REGLAGES } from './reglages.js';
import { copier } from './etat.js';
import { numeroJour } from './temps.js';

/** La saison d'une date locale { mois, jour }. */
export function saisonDe({ mois, jour }) {
  const k = mois * 100 + jour;
  if (k >= 1221 || k < 320) return 'hiver';
  if (k < 621) return 'printemps';
  return k < 922 ? 'ete' : 'automne';
}

/** La décoration du jour, s'il y en a une. « jourChezToi » compte depuis son arrivée. */
export function feteDe(date, jourChezToi) {
  if ([7, 30, 100, 200].includes(jourChezToi) || (jourChezToi > 0 && jourChezToi % 365 === 0)) return 'anniversaire';
  if (date.cle >= '12-20' || date.cle <= '01-02') return 'lumieres';
  if (date.cle >= '10-25' && date.cle <= '11-01') return 'citrouilles';
  return null;
}

/** Note dans la journée quelque chose qu'elle pourra raconter. Modifie e. */
export function noterMoment(e, cle) {
  e.jour.moments[cle] = (e.jour.moments[cle] || 0) + 1;
}

/** Le visiteur a été attrapé : quelques éclats, les premières fois de la journée. */
export function attraperVisiteur(etat, maintenant) {
  const e = copier(etat);
  const jour = numeroJour(maintenant, e.decalage);
  const v = e.visiteurs;
  if (v.jour !== jour) Object.assign(v, { jour, nombre: 0 });
  const eclats = v.nombre < REGLAGES.visiteur.parJour ? REGLAGES.visiteur.eclats : 0;
  v.nombre += 1;
  v.total += 1;
  e.eclats += eclats;
  noterMoment(e, 'visiteur');
  return { etat: e, eclats };
}

/** Met une trouvaille sur l'étagère, ou la range. expose vaut null s'il n'y a plus de place. */
export function exposer(etat, id) {
  if (!etat.trouvailles.objets[id]) return { etat, expose: null };
  const deja = etat.etagere.includes(id);
  if (!deja && etat.etagere.length >= REGLAGES.etagere.places) return { etat, expose: null };
  const e = copier(etat);
  e.etagere = deja ? e.etagere.filter((x) => x !== id) : [...e.etagere, id];
  return { etat: e, expose: !deja };
}

/** Sa mélodie : des couples [note, attente avant la suivante en millisecondes]. */
export function garderMelodie(etat, notes) {
  const e = copier(etat);
  e.melodie = notes
    .filter(([n]) => Number.isInteger(n) && n >= 0 && n < REGLAGES.melodie.lames)
    .slice(0, REGLAGES.melodie.longueur)
    .map(([n, attente]) => [n, Math.round(Math.min(900, Math.max(120, attente || 320)))]);
  if (e.melodie.length) noterMoment(e, 'melodie');
  return e;
}

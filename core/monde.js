// Ce qui vit autour d'elle : les saisons, les jours de fête, le petit visiteur.
import { REGLAGES } from './reglages.js';
import { copier } from './etat.js';
import { numeroJour } from './temps.js';
import { noterMoment } from './moments.js';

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

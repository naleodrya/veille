// Ses souvenirs : lequel remonte, ce qu'on en a reconstitué, ce qu'on a corrigé, et comment ça finit.
// Les textes sont dans data/histoire/ (spoilers).
import { REGLAGES } from './reglages.js';
import { copier, gagner, gagnerLien } from './etat.js';
import { vivre } from './moments.js';
import { numeroJour, MINUTE } from './temps.js';
import { contexte, verifie, appliquerBilan, totalFaux } from './discussions.js';
import { jourDepuisArrivee } from './simulation.js';

export { totalFaux };

/** Le mot juste d'un trou, ou null si tous les mots conviennent. Parfois il dépend de ce que le joueur a vécu. */
export function motJuste(trou, drapeaux = {}) {
  if (trou.libre) return null;
  const { vrai = 0 } = trou;
  return trou.mots[typeof vrai === 'object' ? vrai[drapeaux[vrai.drapeau]] ?? 0 : vrai];
}

export const motFaux = (trou, mot, drapeaux) => {
  const juste = motJuste(trou, drapeaux);
  return juste !== null && mot !== juste;
};

/** Combien de mots ne sont pas les bons dans un souvenir. */
export const compterFaux = (souvenir, mots, drapeaux) =>
  (souvenir.trous ?? []).filter((t, i) => motFaux(t, mots[i], drapeaux)).length;

/**
 * Le souvenir prêt à remonter, ou null. Un par jour ; un peu plus vite si on a pris du retard.
 * Ils viennent dans l'ordre : le jour et le lien demandés sont écrits avec chacun.
 */
export function souvenirEnVue(e, maintenant, souvenirs) {
  if (!e.arriveeFinie || e.hibernation.actif || e.sommeil.actif) return null;
  const c = contexte(e, maintenant);
  const jour = numeroJour(maintenant, e.decalage);
  const restent = souvenirs.filter((s) => !e.histoire.souvenirs[s.id]);
  const remis = (s) => e.histoire.reports[s.id] === jour;
  // Un souvenir secret n'attend pas son tour : son moment peut être bref.
  const secret = restent.find((s) => s.secret && !remis(s) && [s.si].flat().some((si) => verifie(si, c)));
  if (secret) return secret;

  const suite = restent.filter((s) => !s.secret);
  const prochain = suite[0];
  if (!prochain || remis(prochain) || prochain.jour > c.jour || prochain.lien > e.jauges.lien) return null;
  // Certains préfèrent le soir. Après quelques jours, tant pis : à toute heure.
  if (prochain.soir && c.jour < prochain.jour + 3 && !verifie({ heures: REGLAGES.histoire.soir }, c)) return null;
  const r = REGLAGES.histoire;
  const enRetard = suite.filter((s) => s.jour <= c.jour).length >= r.retard;
  const faits = e.histoire.jour === jour ? e.histoire.nombre : 0;
  return faits < (enRetard ? r.parJourEnRetard : r.parJour) ? prochain : null;
}

/**
 * Ce que le prochain souvenir attend, sans rien dire de lui :
 *   { attend: 'rien' } il est là ; 'lien' avec { lien } ; 'jours' avec { jours } ; 'soir' ; 'demain'.
 * null quand tous sont revenus.
 */
export function attenteSouvenir(e, maintenant, souvenirs) {
  const prochain = souvenirs.find((s) => !s.secret && !e.histoire.souvenirs[s.id]);
  if (!prochain) return null;
  // Pendant qu'elle dort, on regarde ce qui l'attend au réveil.
  const eveillee = { ...e, sommeil: { actif: false }, hibernation: { actif: false } };
  if (souvenirEnVue(eveillee, maintenant, souvenirs)) return { attend: 'rien' };
  const jours = prochain.jour - jourDepuisArrivee(e, maintenant);
  if (prochain.lien > e.jauges.lien) return { attend: 'lien', lien: prochain.lien };
  if (jours > 1) return { attend: 'jours', jours };
  if (jours === 1 || e.histoire.reports[prochain.id] === numeroJour(maintenant, e.decalage)) return { attend: 'demain' };
  const faits = e.histoire.jour === numeroJour(maintenant, e.decalage) ? e.histoire.nombre : 0;
  return { attend: prochain.soir && !faits ? 'soir' : 'demain' };
}

/** « Pas maintenant » : il se représentera demain. */
export function reporter(etat, maintenant, id) {
  const e = copier(etat);
  e.histoire.reports[id] = numeroJour(maintenant, e.decalage);
  return e;
}

/**
 * Enregistre un souvenir remis en ordre, ou repris avec d'autres mots.
 *   mots  : ceux que le joueur a choisis, un par trou
 *   bilans : ce qui s'est dit avant et après (voir creerLecteur)
 */
export function restaurer(etat, maintenant, souvenir, mots, ...bilans) {
  const e = copier(etat);
  const h = e.histoire;
  const avant = h.souvenirs[souvenir.id];
  const faux = compterFaux(souvenir, mots, e.drapeaux);
  h.souvenirs[souvenir.id] = { le: avant?.le ?? maintenant, mots: [...mots], faux };
  if (avant) {
    if (faux < avant.faux) h.corrections += 1;
  } else {
    if (!souvenir.secret) {
      const jour = numeroJour(maintenant, e.decalage);
      h.nombre = h.jour === jour ? h.nombre + 1 : 1;
      h.jour = jour;
    }
    gagner(e, 'souvenir');
    gagnerLien(e, REGLAGES.lien.souvenir);
    vivre(e, 'souvenir');
  }
  for (const bilan of bilans) appliquerBilan(e, bilan, maintenant);
  return e;
}

/** Elle est sortie voir quelqu'un. Elle revient toute seule, ou dès qu'on la siffle. */
export function partir(etat, maintenant) {
  const e = copier(etat);
  e.histoire.depart = maintenant;
  return e;
}
export const devraitRevenir = (e, maintenant) => Math.abs(maintenant - e.histoire.depart) > REGLAGES.histoire.voyage * MINUTE;
export function revenir(etat) {
  const e = copier(etat);
  e.histoire.depart = 0;
  // Dehors, elle ne s'est ni endormie ni épuisée : elle avait quelque chose à faire.
  Object.assign(e.hibernation, { actif: false });
  Object.assign(e.sommeil, { actif: false });
  e.jauges.energie = Math.max(e.jauges.energie, 60);
  for (const m of ['calme', 'curiosite']) e.emotions[m] = Math.max(e.emotions[m], 60);
  return e;
}

/** Une fin a été vécue. On peut en revivre une autre : la dernière compte. */
export function finir(etat, maintenant, id) {
  const e = copier(etat);
  if (!e.histoire.fins[id]) gagner(e, 'fin');
  e.histoire.fins[id] ??= maintenant;
  e.histoire.fin = id;
  e.possede[REGLAGES.histoire.cadeau] ??= 1;
  return e;
}

// Les imprévus : de petites scènes à jouer, qui arrivent quand elles veulent. Toutes passent avant que l'une revienne.
import { REGLAGES } from './reglages.js';
import { copier } from './etat.js';
import { contexte, verifie } from './discussions.js';
import { numeroJour, HEURE } from './temps.js';
import { empreinte, melanger } from './hasard.js';
import { noterMoment } from './moments.js';

export const PHRASES_MAX = 24;
export const DESSINS_MAX = 12;

/** Le prochain, parmi les moins vus. « doux » : seulement ceux qui ne bousculent pas. */
export function choisirImprevu(e, maintenant, liste, { doux = false, ctx = {} } = {}) {
  const c = contexte(e, maintenant, ctx);
  const possibles = liste.filter((x) => x.id !== e.imprevus.dernier && (!doux || x.doux) && verifie(x.quand, c));
  if (!possibles.length) return null;
  const vus = (x) => e.imprevus.vus[x.id] || 0;
  const moins = Math.min(...possibles.map(vus));
  const total = Object.values(e.imprevus.vus).reduce((s, n) => s + n, 0);
  const cle = (e.creeLe % 1000003) + total * 7919;
  return possibles.filter((x) => vus(x) === moins).sort((a, b) => melanger(empreinte(a.id) + cle) - melanger(empreinte(b.id) + cle))[0];
}

/** Celui qui se présente de lui-même en ce moment, ou null. Jamais le premier jour. */
export function imprevuEnVue(e, maintenant, liste, options) {
  const r = REGLAGES.imprevus;
  const i = e.imprevus;
  if (!e.arriveeFinie || e.jour.numero <= e.jours.premier) return null;
  if (i.jour === e.jour.numero && i.nombre >= r.parJour) return null;
  // Une horloge reculée ne bloque rien.
  if (maintenant >= i.le && maintenant - i.le < r.attente * HEURE) return null;
  return choisirImprevu(e, maintenant, liste, options);
}

/** reussite : de 0 à 3. Jouer sans fin reste permis ; seuls les premiers de la journée rapportent. */
export function terminerImprevu(etat, maintenant, id, reussite = 1) {
  const e = copier(etat);
  const r = REGLAGES.imprevus;
  const i = e.imprevus;
  const jour = numeroJour(maintenant, e.decalage);
  if (i.jour !== jour) Object.assign(i, { jour, nombre: 0 });
  const eclats = i.nombre < r.payes ? r.eclats[Math.max(0, Math.min(3, reussite))] : 0;
  i.nombre += 1;
  i.le = maintenant;
  i.dernier = id;
  i.vus[id] = (i.vus[id] || 0) + 1;
  e.eclats += eclats;
  noterMoment(e, 'imprevu');
  return { etat: e, eclats };
}

/* Ce qui reste des imprévus. Ces fonctions modifient e. */

export function noterPrise(e, id) {
  const nouveau = !e.bazar.prises[id];
  e.bazar.prises[id] = (e.bazar.prises[id] || 0) + 1;
  return nouveau;
}

export function noterPhrase(e, texte, le) {
  if (e.bazar.phrases.some((p) => p.texte === texte)) return;
  e.bazar.phrases = [...e.bazar.phrases, { texte, le }].slice(-PHRASES_MAX);
}

/** traits : des lignes de points [x, y], de 0 à 100. Arrondis et allégés : la sauvegarde reste petite. */
export function noterDessin(e, titre, traits, le) {
  const legers = traits.slice(0, 40).map((t) => {
    const pas = Math.max(1, Math.ceil(t.length / 28));
    return t.filter((_, i) => i % pas === 0 || i === t.length - 1).map(([x, y]) => [Math.round(x), Math.round(y)]);
  });
  e.bazar.dessins = [...e.bazar.dessins, { titre, traits: legers, le }].slice(-DESSINS_MAX);
}

/** Une façon de faire différente des dernières. « hasard » : de 0 à 1. Modifie e. */
export function autreManiere(e, soin, toutes, hasard) {
  const recentes = e.manieres[soin].slice(-Math.max(1, toutes.length - 2));
  const libres = toutes.filter((m) => !recentes.includes(m));
  // La première fois, toujours la première de la liste : la plus simple.
  const choisie = e.manieres[soin].length ? libres[Math.floor(hasard * libres.length) % libres.length] : toutes[0];
  e.manieres[soin] = [...e.manieres[soin], choisie].slice(-8);
  return choisie;
}

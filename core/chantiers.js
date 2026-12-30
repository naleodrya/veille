// Ses chantiers : quelque chose que vous construisez à deux, au fil de quelques jours. Tout ce qu'on fait ensemble y sert.
import { REGLAGES } from './reglages.js';
import { copier } from './etat.js';
import { empreinte, melanger } from './hasard.js';

export const chantierFini = (e) => Boolean(e.chantier.actuel) && e.chantier.etape >= REGLAGES.chantier.etapes;

/** Une étape vient d'être posée, et personne ne l'a encore vue. */
export const chantierNeuf = (e) => Boolean(e.chantier.actuel) && e.chantier.etape > e.chantier.vue;

/** Un moment vécu fait avancer le chantier. Modifie e. */
export function batir(e, moment, fois = 1) {
  const r = REGLAGES.chantier;
  const c = e.chantier;
  if (!c?.actuel || c.etape >= r.etapes) return;
  if (c.jour !== e.jour.numero) Object.assign(c, { jour: e.jour.numero, nombre: 0 });
  // La journée est finie pour le chantier : les points attendent demain, sans se perdre.
  c.points = Math.min(r.points * 2, c.points + (r.par[moment] ?? 0) * Math.max(0, fois));
  if (c.points < r.points || c.nombre >= r.parJour) return;
  c.points -= r.points;
  c.nombre += 1;
  c.etape += 1;
  if (c.etape >= r.etapes) {
    c.finis[c.actuel] = e.dernierCalcul;
    c.points = 0;
    e.eclats += r.eclats;
  }
}

/** Trois idées à choisir : d'abord ce qui n'a jamais été construit. */
export function propositionsChantier(e, chantiers) {
  if (e.chantier.actuel && !chantierFini(e)) return [];
  const jamais = chantiers.filter((c) => !(c.id in e.chantier.finis));
  const liste = (jamais.length >= 2 ? jamais : chantiers).filter((c) => c.id !== e.chantier.actuel);
  // L'ordre ne change qu'une fois quelque chose de fini : hésiter une journée ne fait pas défiler les idées.
  const cle = (e.creeLe % 1000003) + Object.keys(e.chantier.finis).length * 7919;
  const note = (c) => melanger(empreinte(c.id) + cle);
  return [...liste].sort((a, b) => note(a) - note(b)).slice(0, 3);
}

export function commencerChantier(etat, id) {
  const e = copier(etat);
  Object.assign(e.chantier, { actuel: id, etape: 0, points: 0, jour: e.jour.numero, nombre: 0, vue: 0 });
  return e;
}

export function voirChantier(etat) {
  const e = copier(etat);
  e.chantier.vue = e.chantier.etape;
  return e;
}

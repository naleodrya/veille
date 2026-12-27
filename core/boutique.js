// La boutique : acheter, porter, offrir. Les objets sont décrits dans data/boutique.json.
import { REGLAGES } from './reglages.js';
import { copier, gagnerLien, changerJauge } from './etat.js';
import { avancer } from './simulation.js';
import { empreinte, melanger } from './hasard.js';
import { niveau } from './niveaux.js';

/** Un objet se voit s'il n'est pas secret, ou s'il est déjà à elle. */
export const objetVisible = (e, objet) => !objet.secret || e.possede[objet.id] > 0;

/** rayon : "douceurs", "teintes", "regards", "orbites" ou "decors". */
export function acheter(etat, rayon, objet) {
  const consommable = rayon === 'douceurs';
  if (!consommable && (objet.prix === 0 || etat.possede[objet.id])) return { etat, ok: false, raison: 'deja' };
  if (niveau(etat).niveau < (objet.niveau ?? 1)) return { etat, ok: false, raison: 'niveau' };
  if (etat.eclats < objet.prix) return { etat, ok: false, raison: 'eclats', manque: objet.prix - etat.eclats };
  const e = copier(etat);
  e.eclats -= objet.prix;
  e.totaux.depenses += objet.prix;
  e.possede[objet.id] = (e.possede[objet.id] || 0) + 1;
  if (!consommable) e.tenue[rayon] = objet.id;
  return { etat: e, ok: true };
}

export function porter(etat, rayon, objet) {
  if (objet.prix !== 0 && !etat.possede[objet.id]) return { etat, ok: false };
  const e = copier(etat);
  e.tenue[rayon] = objet.id;
  return { etat: e, ok: true };
}

/** Ses goûts sont tirés une fois pour toutes, à partir de sa date d'arrivée : ils diffèrent d'une partie à l'autre. */
export function gout(etat, douceurs, id) {
  const note = (d) => melanger(empreinte(d.id) + (etat.creeLe % 1000003));
  const ordre = [...douceurs].sort((a, b) => note(a) - note(b)).map((d) => d.id);
  const rang = ordre.indexOf(id);
  const quart = Math.max(1, Math.round(ordre.length * 0.28));
  if (rang < quart) return 'adore';
  return rang >= ordre.length - quart ? 'bof' : 'aime';
}

/** Lui donner une douceur. Renvoie { etat, ok, avis, nouveau } ; raison « assez » si elle n'a plus de place. */
export function offrir(etat, maintenant, douceurs, id) {
  const objet = douceurs.find((d) => d.id === id);
  if (!objet || !etat.possede[id]) return { etat, ok: false, raison: 'aucune' };
  const r = REGLAGES.douceurs;
  if (etat.jour.douceurs >= r.parJour) return { etat, ok: false, raison: 'assez' };
  const e = avancer(etat, maintenant);
  const avis = gout(e, douceurs, id);
  e.possede[id] -= 1;
  if (!e.possede[id]) delete e.possede[id];
  const force = avis === 'adore' ? r.adore : avis === 'bof' ? r.bof : 1;
  for (const [jauge, points] of Object.entries(objet.effet ?? {})) changerJauge(e, jauge, points * force);
  gagnerLien(e, r.lien * force);
  const nouveau = !e.gouts[id];
  e.gouts[id] = avis;
  e.jour.douceurs += 1;
  e.totaux.douceurs += 1;
  return { etat: e, ok: true, avis, nouveau };
}

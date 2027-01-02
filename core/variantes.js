// Les mini-jeux autrement : la même règle, dans un monde qui a changé. L'effet lui-même est dans js/jeux/variantes.js.
import { REGLAGES } from './reglages.js';
import { avancer } from './simulation.js';
import { etoilesPour } from './jeux.js';
import { changerJauge, gagnerLien } from './etat.js';
import { emouvoir } from './emotions.js';
import { vivre } from './moments.js';
import { empreinte, melanger } from './hasard.js';

/** « paliers » : ce que valent les étoiles, par rapport au jeu normal. « sauf » : là où elle n'aurait pas de sens. */
export const VARIANTES = [
  { id: 'nuit', paliers: 0.7, sauf: ['echo', 'douane', 'paires', 'circuit', 'cadence', 'mosaique', 'liaisons'] },
  { id: 'envers', paliers: 0.7, sauf: ['douane', 'fusion', 'mosaique'] },
  { id: 'houle', paliers: 0.8, sauf: ['circuit', 'paires', 'mosaique'] },
  { id: 'fievre', paliers: 0.8, sauf: ['echo', 'circuit', 'douane', 'paires', 'mosaique', 'liaisons'] },
  { id: 'crescendo', paliers: 0.75, sauf: ['echo', 'circuit', 'douane', 'paires', 'mosaique', 'liaisons'] },
  { id: 'fragile', paliers: 0.9, sauf: ['circuit', 'douane', 'paires', 'echo', 'fusion', 'ricochet', 'cadence', 'tour', 'mosaique', 'liaisons'] },
  { id: 'minuscule', paliers: 0.75, sauf: ['douane', 'mosaique'] },
  { id: 'fantome', paliers: 0.75, sauf: ['echo', 'paires', 'circuit', 'douane', 'mosaique'] },
  { id: 'gris', paliers: 0.8, sauf: ['echo', 'douane', 'circuit', 'tour', 'fusion', 'cadence'] },
  { id: 'miroir', paliers: 0.85, sauf: ['douane', 'fusion', 'paires', 'tour', 'orbites', 'mosaique'] },
  { id: 'pluie-dor', paliers: 1.3, sauf: [] },
  { id: 'eclair', paliers: 0.42, sauf: ['derive', 'orbites', 'lucioles', 'tour', 'echo', 'fusion', 'rebond', 'cadence', 'ricochet'] },
];

export const variantesPour = (jeu) => VARIANTES.filter((v) => !v.sauf.includes(jeu));

const cleDe = (jeu, variante) => `${jeu}:${variante}`;
export const comboVus = (e) => Object.keys(e.variantes).length;
export const combosPossibles = (jeux) => jeux.reduce((s, j) => s + variantesPour(j.id).length, 0);

/** Les défis du jour : trois jeux et trois variantes différents, d'abord ce qui n'a jamais été joué. */
export function defisDuJour(e, jeux) {
  const cle = (e.creeLe % 1000003) + e.jour.numero * 7919;
  const pris = [];
  const tous = jeux.flatMap((j) => variantesPour(j.id).map((v) => ({ jeu: j.id, variante: v.id })));
  // Le tirage ne dépend que du jour : jouer un défi ne doit pas changer la liste sous le doigt.
  const note = (c) => melanger(empreinte(cleDe(c.jeu, c.variante)) + cle);
  for (const c of tous.sort((a, b) => note(a) - note(b))) {
    if (pris.length >= REGLAGES.variantes.parJour) break;
    if (!pris.some((p) => p.jeu === c.jeu || p.variante === c.variante)) pris.push(c);
  }
  return pris;
}

/** Comme terminerJeu, sans toucher au record : ce n'est pas la même partie. */
export function terminerVariante(etat, maintenant, jeu, idVariante, score) {
  const e = avancer(etat, maintenant);
  const r = REGLAGES.jeux;
  const v = VARIANTES.find((x) => x.id === idVariante);
  const cle = cleDe(jeu.id, v.id);
  const premiere = !(cle in e.variantes);
  const avant = e.variantes[cle] ?? 0;
  const etoiles = etoilesPour({ paliers: jeu.paliers.map((p) => p * v.paliers) }, score);
  const fiche = (e.jeux[jeu.id] ??= { parties: 0, record: 0, etoiles: 0 });
  const jour = (e.jour.jeux[jeu.id] ??= { parties: 0, meilleur: 0, etoiles: 0 });

  let eclats = r.eclats[etoiles];
  const plein = e.jour.eclatsJeux >= r.plafondEclats;
  if (plein) eclats = 1;
  e.jour.eclatsJeux += eclats;
  eclats += (premiere ? REGLAGES.variantes.decouverte : 0) + Math.max(0, etoiles - avant) * REGLAGES.variantes.etoile;
  e.eclats += eclats;
  e.variantes[cle] = Math.max(avant, etoiles);
  fiche.parties += 1;
  jour.parties += 1;
  jour.etoiles = Math.max(jour.etoiles, etoiles);
  vivre(e, 'jeu');
  emouvoir(e, 'etoile', etoiles);
  changerJauge(e, 'energie', r.energie);
  gagnerLien(e, r.lien);
  if (jeu.penchant && fiche.parties % r.penchantChaque === 0) e.penchants[jeu.penchant] += 1;
  return { etat: e, etoiles, nouvelles: Math.max(0, etoiles - avant), record: false, premiere, ancien: 0, eclats, plein };
}

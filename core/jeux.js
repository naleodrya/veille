// Ce que rapporte une partie de mini-jeu. Les règles de chaque jeu sont dans js/jeux/.
import { REGLAGES } from './reglages.js';
import { changerJauge, gagnerLien } from './etat.js';
import { avancer } from './simulation.js';
import { niveau } from './niveaux.js';

export const jeuOuvert = (e, jeu) => niveau(e).niveau >= (jeu.niveau ?? 1);

/** Trop peu d'énergie : elle demande d'abord une recharge. */
export const peutJouer = (e) => e.jauges.energie >= REGLAGES.jeux.energieMin;

/** Nombre d'étoiles, de 0 à 3. */
export const etoilesPour = (jeu, score) => jeu.paliers.filter((p) => score >= p).length;

export function terminerJeu(etat, maintenant, jeu, score) {
  const e = avancer(etat, maintenant);
  const r = REGLAGES.jeux;
  const fiche = (e.jeux[jeu.id] ??= { parties: 0, record: 0, etoiles: 0 });
  const jour = (e.jour.jeux[jeu.id] ??= { parties: 0, meilleur: 0, etoiles: 0 });
  const etoiles = etoilesPour(jeu, score);
  const ancien = fiche.record;
  const record = score > ancien;
  const nouvelles = Math.max(0, etoiles - fiche.etoiles);

  let eclats = r.eclats[etoiles] + (record && fiche.parties ? r.bonusRecord : 0);
  const plein = e.jour.eclatsJeux >= r.plafondEclats;
  if (plein) eclats = 1;
  e.jour.eclatsJeux += eclats;
  eclats += nouvelles * r.bonusEtoile;
  const xp = r.xp[etoiles];
  e.eclats += eclats;
  e.xp += xp;

  fiche.parties += 1;
  fiche.record = Math.max(ancien, score);
  fiche.etoiles = Math.max(fiche.etoiles, etoiles);
  jour.parties += 1;
  jour.meilleur = Math.max(jour.meilleur, score);
  jour.etoiles = Math.max(jour.etoiles, etoiles);

  changerJauge(e, 'curiosite', r.curiosite + etoiles);
  changerJauge(e, 'energie', r.energie);
  gagnerLien(e, r.lien);
  if (jeu.penchant && fiche.parties % r.penchantChaque === 0) e.penchants[jeu.penchant] += 1;

  return { etat: e, etoiles, nouvelles, record: record && fiche.parties > 1, premiere: fiche.parties === 1, ancien, eclats, xp, plein };
}

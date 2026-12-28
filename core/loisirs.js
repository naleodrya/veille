// Ses sorties et sa chambre. Les catalogues sont dans data/loisirs.json.
// Rien ici ne se perd ni ne fane : un retard ne coûte jamais rien.
import { REGLAGES } from './reglages.js';
import { copier } from './etat.js';
import { numeroJour, HEURE } from './temps.js';
import { empreinte, melanger } from './hasard.js';
import { noterMoment, vivre } from './moments.js';

/* ------------------------------- Sorties ------------------------------- */

export const lieuOuvert = (e, lieu) => e.sorties.total >= lieu.apres;

const aujourdhui = (s, jour) => (s.jour === jour ? s.nombre : 0);

export const sortiesRestantes = (e, maintenant) =>
  Math.max(0, REGLAGES.sorties.parJour - aujourdhui(e.sorties, numeroJour(maintenant, e.decalage)));

/** Ce qu'il reste à attendre, en millisecondes. Une horloge reculée ne rallonge jamais la sortie. */
export function resteSortie(e, maintenant) {
  const s = e.sorties.enCours;
  if (!s) return 0;
  return Math.max(0, Math.min(s.retour - maintenant, s.retour - s.depart));
}

export const carteArrivee = (e, maintenant) => Boolean(e.sorties.enCours) && resteSortie(e, maintenant) === 0;

export function envoyer(etat, maintenant, lieu) {
  if (!lieu || !lieuOuvert(etat, lieu)) return { etat, ok: false, raison: 'ferme' };
  if (etat.sorties.enCours) return { etat, ok: false, raison: 'deja' };
  if (!sortiesRestantes(etat, maintenant)) return { etat, ok: false, raison: 'assez' };
  const e = copier(etat);
  const s = e.sorties;
  const jour = numeroJour(maintenant, e.decalage);
  s.nombre = aujourdhui(s, jour) + 1;
  s.jour = jour;
  s.enCours = { lieu: lieu.id, depart: maintenant, retour: maintenant + lieu.heures * HEURE };
  noterMoment(e, 'sortie');
  return { etat: e, ok: true };
}

/** La carte est arrivée : on la range, avec les éclats. */
export function ouvrirCarte(etat, maintenant, catalogue) {
  if (!carteArrivee(etat, maintenant)) return { etat, carte: null };
  const e = copier(etat);
  const s = e.sorties;
  const lieu = catalogue.lieux.find((l) => l.id === s.enCours.lieu);
  s.enCours = null;
  // Un lieu retiré d'une version à l'autre : la sortie se termine sans carte.
  if (!lieu) return { etat: e, carte: null };
  const graineTirage = empreinte('carte') + e.graine + s.total * 7919;
  const jamaisVues = lieu.cartes.filter((c) => !s.cartes[c.id]);
  const choix = jamaisVues.length ? jamaisVues : lieu.cartes;
  const carte = choix[Math.floor(melanger(graineTirage) * choix.length) % choix.length];
  const nouvelle = !s.cartes[carte.id];
  s.cartes[carte.id] = maintenant;
  s.total += 1;
  const eclats = REGLAGES.sorties.eclats + Math.round(lieu.heures * REGLAGES.sorties.parHeure);
  e.eclats += eclats;
  vivre(e, 'carte');
  return { etat: e, carte, lieu, nouvelle, eclats };
}

/* ------------------------------- Chambre ------------------------------- */

/** Les places permises, en fraction de la pièce : le mur en haut, le sol en bas. */
export const ZONES = { mur: { x: [0.12, 0.88], y: [0.12, 0.46] }, sol: { x: [0.12, 0.88], y: [0.66, 0.9] } };

export const meubleAElle = (e, meuble) => meuble.prix === 0 || Boolean(e.chambre.achetes[meuble.id]);

export function acheterMeuble(etat, meuble) {
  if (!meuble || meubleAElle(etat, meuble)) return { etat, ok: false, raison: 'deja' };
  if (etat.eclats < meuble.prix) return { etat, ok: false, raison: 'eclats', manque: meuble.prix - etat.eclats };
  const e = copier(etat);
  e.eclats -= meuble.prix;
  e.totaux.depenses += meuble.prix;
  e.chambre.achetes[meuble.id] = true;
  return { etat: e, ok: true };
}

const dans = (v, [a, b]) => Math.round(Math.min(b, Math.max(a, Number.isFinite(v) ? v : (a + b) / 2)) * 1000) / 1000;
const placeDans = (zone, x, y) => ({ x: dans(x, ZONES[zone].x), y: dans(y, ZONES[zone].y) });

export function poserMeuble(etat, meuble, x, y) {
  if (!meuble || !meubleAElle(etat, meuble)) return { etat, ok: false };
  const e = copier(etat);
  e.chambre.poses[meuble.id] = placeDans(meuble.zone, x, y);
  noterMoment(e, 'meuble');
  return { etat: e, ok: true };
}

/** Sa plante vit dans la chambre : elle se déplace, mais ne se range pas. */
export function placerPlante(etat, x, y) {
  const e = copier(etat);
  e.plante.place = placeDans('sol', x, y);
  return { etat: e, ok: true };
}

export function rangerMeuble(etat, id) {
  if (!etat.chambre.poses[id]) return { etat, ok: false };
  const e = copier(etat);
  delete e.chambre.poses[id];
  return { etat: e, ok: true };
}

/** Deux meubles rapprochés forment un coin. Au mur et au sol, seule la largeur compte. */
function ensemble(a, b) {
  const { x, y } = REGLAGES.chambre.pres;
  const memeHauteur = (a.y < 0.56) !== (b.y < 0.56) || Math.abs(a.y - b.y) <= y;
  return Math.abs(a.x - b.x) <= x && memeHauteur;
}

/** Les coins formés pour la première fois. Rien ne se reperd quand on déplace les meubles. */
export function decouvrirCoins(etat, maintenant, coins) {
  const { poses, coins: connus } = etat.chambre;
  const nouveaux = coins.filter((c) => !connus[c.id] && poses[c.paire[0]] && poses[c.paire[1]] && ensemble(poses[c.paire[0]], poses[c.paire[1]]));
  if (!nouveaux.length) return { etat, nouveaux };
  const e = copier(etat);
  for (const c of nouveaux) e.chambre.coins[c.id] = maintenant;
  e.eclats += REGLAGES.chambre.eclats * nouveaux.length;
  noterMoment(e, 'coin');
  return { etat: e, nouveaux };
}

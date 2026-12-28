// Ses sorties, son jardin, sa chambre. Les catalogues sont dans data/loisirs.json.
// Rien ici ne se perd ni ne fane : un retard ne coûte jamais rien.
import { REGLAGES } from './reglages.js';
import { copier } from './etat.js';
import { numeroJour, HEURE } from './temps.js';
import { empreinte, melanger } from './hasard.js';
import { noterMoment } from './monde.js';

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

/** La carte est arrivée : on la range, avec les éclats et parfois une graine. */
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
  // Plus c'est loin, plus elle a de chances de rapporter une graine payante.
  let graine = null;
  if (melanger(graineTirage + 1) < Math.min(0.75, 0.2 + lieu.heures * 0.08)) {
    const rares = catalogue.graines.filter((g) => g.prix > 0 && g.prix <= 15 + lieu.heures * 10);
    graine = rares[Math.floor(melanger(graineTirage + 2) * rares.length) % rares.length] ?? null;
    if (graine) e.jardin.reserve[graine.id] = (e.jardin.reserve[graine.id] || 0) + 1;
  }
  return { etat: e, carte, lieu, nouvelle, eclats, graine };
}

/* ------------------------------- Jardin -------------------------------- */

/** De 0 (la graine) à 1 (la fleur). */
export function pousse(pot, graine, maintenant) {
  if (!pot || !graine) return 0;
  const duree = graine.heures * HEURE;
  const temps = Math.max(0, maintenant - pot.le) / duree;
  return Math.min(1, temps + pot.arrosages * REGLAGES.jardin.arrosage);
}

export const stade = (p) => (p >= 1 ? 3 : p >= 0.6 ? 2 : p >= 0.25 ? 1 : 0);

export const resteFleur = (pot, graine, maintenant) => (1 - pousse(pot, graine, maintenant)) * graine.heures * HEURE;

const potLibre = (e, i) => Number.isInteger(i) && i >= 0 && i < REGLAGES.jardin.pots && !e.jardin.pots[i];

export function planter(etat, maintenant, i, graine) {
  if (!graine || !potLibre(etat, i)) return { etat, ok: false, raison: 'occupe' };
  const enReserve = etat.jardin.reserve[graine.id] > 0;
  if (!enReserve && etat.eclats < graine.prix) return { etat, ok: false, raison: 'eclats', manque: graine.prix - etat.eclats };
  const e = copier(etat);
  if (enReserve) e.jardin.reserve[graine.id] -= 1;
  else {
    e.eclats -= graine.prix;
    e.totaux.depenses += graine.prix;
  }
  e.jardin.pots = Array.from({ length: REGLAGES.jardin.pots }, (_, k) => e.jardin.pots[k] ?? null);
  e.jardin.pots[i] = { graine: graine.id, le: maintenant, arrosages: 0, arrose: 0 };
  return { etat: e, ok: true };
}

export const aSoif = (e, pot, maintenant) => Boolean(pot) && pot.arrose !== numeroJour(maintenant, e.decalage);

export function arroser(etat, maintenant, i, graine) {
  const pot = etat.jardin.pots[i];
  if (!pot || pousse(pot, graine, maintenant) >= 1) return { etat, ok: false, raison: 'rien' };
  if (!aSoif(etat, pot, maintenant)) return { etat, ok: false, raison: 'deja' };
  const e = copier(etat);
  e.jardin.pots[i].arrosages += 1;
  e.jardin.pots[i].arrose = numeroJour(maintenant, e.decalage);
  noterMoment(e, 'arrosage');
  return { etat: e, ok: true };
}

export function cueillir(etat, maintenant, i, graine) {
  const pot = etat.jardin.pots[i];
  if (!pot || pot.graine !== graine?.id || pousse(pot, graine, maintenant) < 1) return { etat, ok: false };
  const e = copier(etat);
  e.jardin.pots[i] = null;
  const nouvelle = !e.jardin.herbier[graine.id];
  e.jardin.herbier[graine.id] = (e.jardin.herbier[graine.id] || 0) + 1;
  e.eclats += graine.recolte;
  noterMoment(e, 'fleur');
  return { etat: e, ok: true, eclats: graine.recolte, nouvelle };
}

export const fleurPrete = (e, maintenant, graines) =>
  e.jardin.pots.some((pot) => pot && pousse(pot, graines.find((g) => g.id === pot.graine), maintenant) >= 1);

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

export function poserMeuble(etat, meuble, x, y) {
  if (!meuble || !meubleAElle(etat, meuble)) return { etat, ok: false };
  const zone = ZONES[meuble.zone];
  const dans = (v, [a, b]) => Math.round(Math.min(b, Math.max(a, Number.isFinite(v) ? v : (a + b) / 2)) * 1000) / 1000;
  const e = copier(etat);
  e.chambre.poses[meuble.id] = { x: dans(x, zone.x), y: dans(y, zone.y) };
  noterMoment(e, 'meuble');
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

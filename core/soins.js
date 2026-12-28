// Ce que le joueur peut faire pour elle. Chaque fonction renvoie un nouvel état.
import { copier, changerJauge, gagnerLien, gagner, recalculerIntegrite, borner } from './etat.js';
import { avancer, finirSommeil } from './simulation.js';
import { emouvoir } from './emotions.js';
import { vivre } from './moments.js';
import { REGLAGES, EMOTIONS } from './reglages.js';

function compter(e, soin) {
  e.soins[soin] = (e.soins[soin] || 0) + 1;
  e.jour.soins[soin] = (e.jour.soins[soin] || 0) + 1;
}

/** duree : 1 = l'anneau est plein. Un peu plus loin, ça déborde. */
export function recharger(etat, maintenant, duree) {
  const e = avancer(etat, maintenant);
  const r = REGLAGES.recharge;
  const avant = e.jauges.energie;
  const parfait = duree >= r.zoneParfaite[0] && duree <= r.zoneParfaite[1];
  const deborde = duree > r.debordement;
  const part = borner(duree, 0, 1);
  changerJauge(e, 'energie', r.gainMin + (r.gainMax - r.gainMin) * part + (parfait ? r.bonusParfait : 0));
  if (parfait) {
    emouvoir(e, 'parfait');
    compter(e, 'parfait');
    gagner(e, 'parfait');
  }
  if (deborde) emouvoir(e, 'deborde');
  if (part > 0.25) {
    compter(e, 'recharge');
    gagnerLien(e, REGLAGES.lien.recharge + (parfait ? REGLAGES.lien.rechargeParfaite : 0));
    gagner(e, 'recharge');
    vivre(e, 'recharge');
  }
  return { etat: e, gain: e.jauges.energie - avant, parfait, deborde };
}

export const estPleine = (e) => e.jauges.energie >= REGLAGES.recharge.pleine;

export function reparer(etat, maintenant, idFragment) {
  const e = avancer(etat, maintenant);
  const i = e.fragments.findIndex((f) => f.id === idFragment);
  if (i < 0) return { etat: e, fait: false, restants: e.fragments.length };
  e.fragments.splice(i, 1);
  recalculerIntegrite(e);
  vivre(e, 'reparation');
  compter(e, 'reparation');
  gagnerLien(e, REGLAGES.lien.reparation);
  gagner(e, 'reparation');
  return { etat: e, fait: true, restants: e.fragments.length };
}

/** Une caresse d'environ une demi-seconde. */
export function caresser(etat, maintenant) {
  const e = avancer(etat, maintenant);
  emouvoir(e, 'caresse');
  compter(e, 'caresse');
  gagnerLien(e, REGLAGES.lien.caresse);
  if (e.soins.caresse % 12 === 0) e.penchants.tendresse += 1;
  return e;
}

/** Trop de petits coups d'affilée. */
export function agacer(etat, maintenant) {
  const e = avancer(etat, maintenant);
  emouvoir(e, 'agacement');
  return e;
}

export function endormir(etat, maintenant) {
  const e = avancer(etat, maintenant);
  if (e.sommeil.actif || e.hibernation.actif) return e;
  e.sommeil = { actif: true, depuis: maintenant };
  compter(e, 'veille');
  if (e.jour.soins.veille === 1) {
    gagnerLien(e, REGLAGES.lien.veille);
    gagner(e, 'veille');
    vivre(e, 'veille');
    e.penchants.calme += 1;
  }
  return e;
}

/** Quelques souffles ensemble. « cycles » : combien de respirations entières. */
export function respirer(etat, maintenant, cycles) {
  const e = avancer(etat, maintenant);
  if (cycles < REGLAGES.respirer.cycles) return e;
  compter(e, 'respirer');
  e.jour.moments.respirer = (e.jour.moments.respirer || 0) + 1;
  // Les premières fois du jour comptent pour elle ; ensuite, c'est seulement pour toi.
  if (e.jour.soins.respirer <= REGLAGES.respirer.parJour) {
    vivre(e, 'respirer');
    gagnerLien(e, REGLAGES.lien.respirer);
    if (e.jour.soins.respirer === 1) e.penchants.calme += 1;
  }
  return e;
}

/** Réveil par le joueur. tropTot : elle venait à peine de s'endormir. */
export function reveiller(etat, maintenant) {
  const e = avancer(etat, maintenant);
  if (!e.sommeil.actif) return { etat: e, heures: 0, tropTot: false };
  const heures = finirSommeil(e);
  const tropTot = heures < REGLAGES.sommeil.reveilTropTot;
  if (tropTot) emouvoir(e, 'tropTot');
  return { etat: e, heures, tropTot };
}

/** Applique { energie: 5, joie: 3, lien: 1, ... } en respectant les règles de chacune. */
export function appliquerEffet(e, effet) {
  for (const [jauge, delta] of Object.entries(effet || {})) {
    if (jauge === 'lien') gagnerLien(e, delta);
    else if (jauge in e.jauges || EMOTIONS.includes(jauge)) changerJauge(e, jauge, delta);
  }
}

/** Choisit un rêve encore jamais raconté, si elle en a un en attente. */
export function prendreReve(etat, reves) {
  if (!etat.reveEnAttente || !reves?.length) return { etat, reve: null };
  const e = copier(etat);
  const source = e.reveEnAttente;
  e.reveEnAttente = null;
  const deja = new Set(e.carnet.reves.map((r) => r.id));
  const possibles = reves.filter((r) => !deja.has(r.id) && (r.quand ?? 'sommeil') === source);
  const reserve = reves.filter((r) => !deja.has(r.id) && (r.quand ?? 'sommeil') === 'sommeil');
  const liste = possibles.length ? possibles : reserve;
  if (!liste.length) return { etat: e, reve: null };
  const reve = liste[Math.abs(e.graine) % liste.length];
  e.carnet.reves.push({ id: reve.id, le: e.dernierCalcul });
  emouvoir(e, 'reve');
  return { etat: e, reve };
}

/** Une bribe de mémoire remontée pendant une réparation. */
export function prendreBribe(etat, bribes) {
  const deja = new Set(etat.carnet.bribes.map((b) => b.id));
  const libres = (bribes || []).filter((b) => !deja.has(b.id) && (b.lienMin ?? 0) <= etat.jauges.lien);
  if (!libres.length) return { etat, bribe: null };
  const e = copier(etat);
  const bribe = libres[0];
  e.carnet.bribes.push({ id: bribe.id, le: e.dernierCalcul });
  return { etat: e, bribe };
}

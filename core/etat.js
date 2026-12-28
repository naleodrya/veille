// L'état complet d'une partie : un simple objet, sérialisable en JSON.
import { REGLAGES, PENCHANTS } from './reglages.js';
import { numeroJour } from './temps.js';
import { empreinte } from './hasard.js';

export const VERSION = 1;

export function creerEtat({ maintenant, decalage = 0, graine }) {
  const e = squelette();
  e.creeLe = maintenant;
  e.decalage = decalage;
  e.graine = (graine ?? empreinte(String(maintenant))) | 0;
  e.dernierCalcul = maintenant;
  e.derniereVisite = maintenant;
  e.jours.premier = numeroJour(maintenant, decalage);
  e.jours.dernier = e.jours.premier;
  e.jours.visites = 1;
  e.jour.numero = e.jours.premier;
  e.fragments = REGLAGES.fragments.auDepart.map((poids, i) => ({
    id: i + 1,
    poids,
    graine: (e.graine + i * 7919) | 0,
    neLe: maintenant,
  }));
  e.prochainFragment = e.fragments.length + 1;
  recalculerIntegrite(e);
  e.jalons.arrivee = maintenant;
  e.formes.vues.etincelle = maintenant;
  return e;
}

/** Tout ce qui repart à zéro chaque jour. */
export const journeeVide = (numero = 0) => ({
  numero,
  lien: 0,
  discussions: 0,
  propositions: [],
  soins: {},
  jeux: {},            // { derive: { parties: 2, meilleur: 340, etoiles: 1 } }
  eclatsJeux: 0,
  douceurs: 0,
  objectifs: [],       // [{ id, fait }]
  objectifsFinis: false,
  tard: false,         // passée avec elle après 22 h
  causeries: 0,
  moments: {},         // { calin: 2, visiteur: 1 } : pour son journal
});

function squelette() {
  const { depart } = REGLAGES;
  return {
    version: VERSION,
    creeLe: 0,
    decalage: 0,
    graine: 1,
    nom: '',
    arriveeFinie: false,
    dernierCalcul: 0,
    derniereVisite: 0,
    jauges: {
      energie: depart.energie,
      integrite: 100,
      stabilite: depart.stabilite,
      curiosite: depart.curiosite,
      lien: depart.lien,
    },
    fragments: [],
    prochainFragment: 1,
    sommeil: { actif: false, depuis: 0 },
    hibernation: { actif: false, depuis: 0 },
    reveEnAttente: null,
    jours: { premier: 0, dernier: 0, visites: 0 },
    jour: journeeVide(),
    soins: { recharge: 0, parfait: 0, reparation: 0, discussion: 0, veille: 0, caresse: 0 },
    penchants: Object.fromEntries(PENCHANTS.map((p) => [p, 0])),
    discussions: {},
    drapeaux: {},
    carnet: { notes: [], mots: [], reves: [], bribes: [] },
    jalons: {},
    eclats: 0,
    xp: 0,
    niveauVu: 1,         // dernier niveau fêté
    totaux: { objectifs: 0, joursPleins: 0, depenses: 0, douceurs: 0, soirees: 0 },
    jeux: {},            // { derive: { parties, record, etoiles } }
    succes: {},          // { id: date }
    possede: {},         // { id de l'objet: quantité }
    tenue: { teintes: 'origine', regards: 'origine', orbites: 'aucune', decors: 'refuge' },
    gouts: {},           // { douceur: "adore" | "aime" | "bof" }
    // Causer : ce qui a déjà été dit, par catégorie. Trouvailles : les objets, et quand vient le prochain.
    causerie: { vus: {}, total: 0 },
    trouvailles: { objets: {}, prochaine: 0, jour: 0, nombre: 0 },
    // Défi du jour, photos prises, indications déjà montrées.
    defi: { jour: 0, reussi: false, total: 0, choix: { jour: 0, jeu: '', regle: '' } },
    photos: 0,
    journal: [],      // une page de faits par journée passée
    etagere: [],      // trouvailles exposées près d'elle
    melodie: [],      // [[note, attente], …]
    visiteurs: { jour: 0, nombre: 0, total: 0 },
    aides: [],
    // Ses sorties et les cartes rapportées ; le jardin ; sa chambre.
    sorties: { enCours: null, cartes: {}, total: 0, jour: 0, nombre: 0 },
    jardin: { pots: [null, null, null, null], reserve: {}, herbier: {} },
    chambre: { achetes: {}, poses: {}, coins: {} },
    // Formes découvertes et leur date ; jour et relevé de la dernière métamorphose.
    formes: { actuelle: 'etincelle', vues: {}, le: 0, repere: null },
    // Souvenirs remis en ordre : { id: { le, mots, faux } } ; combien aujourd'hui ; « pas maintenant » ;
    // fins vécues ; depart : l'heure où elle est sortie, 0 si elle est là.
    histoire: { souvenirs: {}, jour: 0, nombre: 0, reports: {}, corrections: 0, fin: null, fins: {}, depart: 0 },
  };
}

/** Copie indépendante. */
export const copier = (etat) => JSON.parse(JSON.stringify(etat));

export const borner = (v, min, max) => Math.min(max, Math.max(min, v));

/** L'intégrité est simplement ce que les fragments corrompus lui laissent. */
export function recalculerIntegrite(e) {
  const perdu = e.fragments.reduce((s, f) => s + f.poids, 0);
  e.jauges.integrite = borner(100 - perdu, REGLAGES.plancher.integrite, 100);
}

export function changerJauge(e, jauge, delta) {
  if (jauge === 'integrite') return;
  e.jauges[jauge] = borner(e.jauges[jauge] + delta, REGLAGES.plancher[jauge] ?? 0, 100);
}

/** Le lien monte toujours, mais de moins en moins vite au fil de la journée. */
export function gagnerLien(e, points) {
  const { plafondJour, minimum } = REGLAGES.lien;
  const gain = points * Math.max(minimum, 1 - e.jour.lien / plafondJour);
  const avant = e.jauges.lien;
  e.jauges.lien = borner(avant + gain, 0, 100);
  e.jour.lien += e.jauges.lien - avant;
  return e.jauges.lien - avant;
}

export function gagner(e, source) {
  const g = REGLAGES.gains[source];
  if (!g) return;
  e.eclats += g.eclats;
  e.xp += g.xp;
}

/* ------------------------------------------------------------------ */
/* Versions de sauvegarde                                              */
/* ------------------------------------------------------------------ */

// Pour changer le format : augmenter VERSION et ajouter ici la fonction qui
// transforme l'ancienne version en nouvelle. Exemple : MIGRATIONS[1] = (e) => { ... }
const MIGRATIONS = {};

/** Met à jour une sauvegarde ancienne et complète les champs absents. */
export function mettreANiveau(brut) {
  if (!brut || typeof brut !== 'object') throw new Error('Sauvegarde vide.');
  let e = copier(brut);
  if (!Number.isInteger(e.version)) throw new Error('Sauvegarde sans numéro de version.');
  if (e.version > VERSION) {
    throw new Error("Cette sauvegarde vient d'une version plus récente de l'app. Mets l'app à jour d'abord.");
  }
  while (e.version < VERSION) {
    const suivante = MIGRATIONS[e.version];
    if (!suivante) throw new Error(`Impossible de convertir une sauvegarde en version ${e.version}.`);
    e = suivante(e) || e;
    e.version += 1;
  }
  e = completer(squelette(), e);
  if (!Number.isFinite(e.dernierCalcul) || !Number.isFinite(e.derniereVisite)) {
    throw new Error('Dates illisibles dans la sauvegarde.');
  }
  for (const [cle, valeur] of Object.entries(e.jauges)) {
    e.jauges[cle] = Number.isFinite(valeur) ? borner(valeur, 0, 100) : REGLAGES.depart[cle] ?? 50;
  }
  recalculerIntegrite(e);
  e.formes.vues.etincelle ??= e.creeLe;
  return e;
}

function completer(modele, valeur) {
  if (Array.isArray(modele)) return Array.isArray(valeur) ? valeur : modele;
  if (modele && typeof modele === 'object') {
    if (!valeur || typeof valeur !== 'object' || Array.isArray(valeur)) return modele;
    const sortie = { ...valeur };
    for (const cle of Object.keys(modele)) sortie[cle] = completer(modele[cle], valeur[cle]);
    return sortie;
  }
  return valeur === undefined ? modele : valeur;
}

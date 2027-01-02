// L'état complet d'une partie : un simple objet, sérialisable en JSON.
import { REGLAGES, PENCHANTS, EMOTIONS } from './reglages.js';
import { ressentir } from './emotions.js';
import { numeroJour } from './temps.js';
import { empreinte } from './hasard.js';

export const VERSION = 6;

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
  annonces: [],        // les invitations dont elle a déjà dit un mot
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
      lien: depart.lien,
    },
    emotions: { ...REGLAGES.emotions.depart },
    fragments: [],
    prochainFragment: 1,
    sommeil: { actif: false, depuis: 0 },
    hibernation: { actif: false, depuis: 0 },
    reveEnAttente: null,
    jours: { premier: 0, dernier: 0, visites: 0 },
    jour: journeeVide(),
    soins: { recharge: 0, parfait: 0, reparation: 0, discussion: 0, veille: 0, caresse: 0, respirer: 0 },
    penchants: Object.fromEntries(PENCHANTS.map((p) => [p, 0])),
    discussions: {},
    drapeaux: {},
    carnet: { notes: [], mots: [], reves: [], bribes: [] },
    jalons: {},
    eclats: 0,
    totaux: { objectifs: 0, joursPleins: 0, depenses: 0, douceurs: 0, soirees: 0 },
    jeux: {},            // { derive: { parties, record, etoiles } }
    succes: {},          // { id: date }
    possede: {},         // { id de l'objet: quantité }
    tenue: { teintes: 'origine', regards: 'origine', orbites: 'aucune', decors: 'refuge' },
    gouts: {},           // { douceur: "adore" | "aime" | "bof" }
    // Causer : ce qui a déjà été dit, par catégorie. Trouvailles : les objets, et quand vient le prochain.
    causerie: { vus: {}, total: 0 },
    trouvailles: { objets: {}, prochaine: 0, jour: 0, nombre: 0 },
    photos: 0,
    // Ce qu'elle a dit dernièrement, par liste, pour ne pas le redire : { chemin: [empreinte, …] }.
    dites: {},
    // Ce qu'elle retient de toi : réponses à ses questions, goûts et rendez-vous écrits, prénom ; ce qu'elle a déjà rappelé.
    // faits : { age, ville, 'nom:chat', 'prefere:couleur'… : { v, j } } ; fete : l'année du dernier anniversaire souhaité ;
    // dernier : de quoi on parlait la dernière fois { echo, j }, ou null.
    retenu: { reponses: {}, gouts: [], rdv: [], prenom: '', rappels: [], lubie: 0, faits: {}, fete: 0, dernier: null },
    // Quand tu viens : elle finit par le remarquer. pensees : le jour où elle a parlé de chaque chose.
    habitudes: { moments: {}, semaine: {}, jour: 0, pensees: {} },
    duels: {},          // { morpion: { toi, elle, nul } }
    rares: { jour: 0, vus: {} },
    // Le temps qu'il fait chez elle : le dernier jour où elle l'a dit, et ceux avec lesquels on a joué { id: fois }.
    temps: { dit: 0, joues: {} },
    // Imprévus : ceux du jour, l'heure du dernier, et combien de fois chacun a été vécu.
    imprevus: { jour: 0, nombre: 0, le: 0, dernier: '', vus: {} },
    // Ce qui reste des imprévus : la pêche { id: nombre }, les phrases écrites à deux, tes dessins, ses records.
    bazar: { prises: {}, phrases: [], dessins: [], records: {} },
    // Les dernières façons de la recharger et de la réparer, pour ne pas refaire la même.
    manieres: { recharge: [], reparation: [] },
    // Mini-jeux autrement : { "derive:nuit": étoiles }.
    variantes: {},
    // Ce que vous construisez : la chose en cours, son étape (0 à 5), et celles déjà finies { id: date }.
    chantier: { actuel: '', etape: 0, points: 0, jour: 0, nombre: 0, vue: 0, finis: {} },
    journal: [],      // une page de faits par journée passée
    visiteurs: { jour: 0, nombre: 0, total: 0 },
    aides: [],          // indications déjà montrées
    nouveautes: null,   // après une grande mise à jour : ce qu'il faut lui raconter une fois
    // Ses sorties et les cartes rapportées ; sa plante ; sa chambre.
    sorties: { enCours: null, cartes: {}, total: 0, jour: 0, nombre: 0 },
    // seve : pour la fleur en cours ; sortes : d'où elle vient ; herbier : les fleurs de l'ancien jardin.
    plante: { seve: 0, jour: 0, recu: 0, depuis: 0, sortes: {}, fleurs: [], vues: 0, herbier: {}, place: { x: 0.84, y: 0.7 } },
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

/** Change une jauge, ou une émotion si c'en est une. */
export function changerJauge(e, jauge, delta) {
  if (jauge === 'integrite') return;
  if (EMOTIONS.includes(jauge)) {
    ressentir(e, jauge, delta);
    return;
  }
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
  e.eclats += REGLAGES.gains[source] ?? 0;
}

/* ------------------------------------------------------------------ */
/* Versions de sauvegarde                                              */
/* ------------------------------------------------------------------ */

// Pour changer le format : augmenter VERSION et ajouter ici la fonction qui
// transforme l'ancienne version en nouvelle. Exemple : MIGRATIONS[1] = (e) => { ... }
// Une fonction déjà publiée ne change plus : elle garde ses propres nombres.
const MIGRATIONS = {
  // 0.12 : deux jauges deviennent des émotions, le jardin devient une seule plante.
  // Niveaux, défi, étagère et mélodie disparaissent. Les graines et les pots sont rendus en éclats.
  1(e) {
    const { stabilite, curiosite, ...jauges } = e.jauges ?? {};
    e.jauges = jauges;
    e.emotions = { calme: stabilite, curiosite };
    const prix = { trefle: 5, cloche: 10, pissenlit: 15, lanterne: 25, fougere: 35, etoile: 60, lune: 90 };
    const recolte = { mousse: 3, trefle: 10, cloche: 20, pissenlit: 28, lanterne: 50, fougere: 66, etoile: 108, lune: 165 };
    let rendus = 0;
    for (const [id, n] of Object.entries(e.jardin?.reserve ?? {})) rendus += (prix[id] ?? 0) * (n > 0 ? n : 0);
    // Ce qui poussait est payé comme si on l'avait cueilli.
    for (const pot of e.jardin?.pots ?? []) if (pot) rendus += recolte[pot.graine] ?? 0;
    e.eclats = (e.eclats || 0) + rendus;
    e.plante = { herbier: e.jardin?.herbier ?? {} };
    if (e.arriveeFinie) e.nouveautes = { version: 2, rendus };
    for (const cle of ['jardin', 'xp', 'niveauVu', 'defi', 'etagere', 'melodie']) delete e[cle];
  },
  // 0.13 : rien ne change dans la partie, mais des choses ont bougé à l'écran. On le lui dit une fois.
  2(e) {
    if (e.arriveeFinie) e.nouveautes ??= { version: 3 };
  },
  // 0.14 : elle retient ce qu'on lui dit. Tout est nouveau : rien à convertir, une chose à annoncer.
  3(e) {
    if (e.arriveeFinie) e.nouveautes ??= { version: 4 };
  },
  // 0.16 : un nouveau nom, et chaque jour devient différent. Rien à convertir, une chose à annoncer.
  4(e) {
    if (e.arriveeFinie) e.nouveautes ??= { version: 5 };
  },
  // 0.17 : elle retient des faits, connaît la partie, et deux jeux et deux duels arrivent.
  5(e) {
    if (e.arriveeFinie) e.nouveautes ??= { version: 6 };
  },
};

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
  for (const [cle, valeur] of Object.entries(e.emotions)) {
    e.emotions[cle] = Number.isFinite(valeur) ? borner(valeur, 0, 100) : REGLAGES.emotions.depart[cle] ?? 20;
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

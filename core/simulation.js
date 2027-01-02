// Le cœur de la simulation : ce qui se passe pendant que le temps s'écoule.
// Aucune dépendance à l'écran. Un widget peut appeler avancer() puis apercu().
import { faitsDuJour, PAGES_MAX } from './journal.js';
import { REGLAGES, PALIERS_LIEN } from './reglages.js';
import { MINUTE, HEURE, numeroJour, momentDe, heureLocale } from './temps.js';
import { copier, recalculerIntegrite, changerJauge, gagnerLien, gagner, journeeVide } from './etat.js';
import { tirer } from './hasard.js';
import { calmeAuRepos, dominante } from './emotions.js';
import { vivre } from './moments.js';
import { noterVisite } from './savoir.js';

const PAS = REGLAGES.pasMinutes * MINUTE;
const PAS_H = REGLAGES.pasMinutes / 60;

/** Rapproche une valeur de sa cible, avec une constante de temps en heures. */
const versCible = (valeur, cible, constante) => cible + (valeur - cible) * Math.exp(-PAS_H / constante);

/**
 * Fait passer le temps jusqu'à « maintenant ». Renvoie un nouvel état.
 * Appelable aussi souvent qu'on veut : le résultat ne dépend pas du découpage.
 */
export function avancer(etat, maintenant) {
  const e = copier(etat);

  // Horloge reculée (réglage manuel, retour du mode développeur) : on se recale sans rien changer.
  if (maintenant < e.dernierCalcul) {
    e.dernierCalcul = maintenant;
    e.derniereVisite = Math.min(e.derniereVisite, maintenant);
    if (e.sommeil.actif) e.sommeil.depuis = Math.min(e.sommeil.depuis, maintenant);
    // Sinon une sortie attendrait que l'heure revienne.
    const s = e.sorties.enCours;
    if (s && s.depart > maintenant) e.sorties.enCours = { ...s, depart: maintenant, retour: maintenant + s.retour - s.depart };
    return e;
  }

  const limite = e.derniereVisite + REGLAGES.hibernation.apres * HEURE;

  while (e.dernierCalcul + PAS <= maintenant) {
    if (e.hibernation.actif) {
      e.dernierCalcul += Math.floor((maintenant - e.dernierCalcul) / PAS) * PAS;
      break;
    }
    e.dernierCalcul += PAS;
    if (e.dernierCalcul >= limite) entrerEnHibernation(e);
    else unPas(e);
  }
  return e;
}

function unPas(e) {
  const r = REGLAGES;
  const j = e.jauges;
  const dort = e.sommeil.actif;

  j.energie = dort ? versCible(j.energie, 100, r.sommeil.energie) : versCible(j.energie, r.plancher.energie, r.chute.energie);

  // Ce qu'elle ressent revient doucement au repos ; le calme suit son corps, et le sommeil l'apaise.
  const m = e.emotions;
  for (const [cle, repos] of Object.entries(r.emotions.repos)) m[cle] = versCible(m[cle], repos, r.emotions.constante[cle]);
  m.calme = dort ? versCible(m.calme, 100, r.sommeil.calme) : versCible(m.calme, calmeAuRepos(j), r.emotions.constante.calme);

  // Un fragment corrompu peut apparaître, surtout si elle est agitée.
  const hasard = tirer(e);
  if (e.fragments.length < r.fragments.maximum) {
    const nervosite = 1 + Math.max(0, 60 - m.calme) / 100;
    const risque = r.fragments.parHeure * PAS_H * nervosite * (dort ? r.sommeil.ralentiFragments : 1);
    if (hasard < risque) ajouterFragment(e);
  }

  if (dort && e.dernierCalcul - e.sommeil.depuis >= r.sommeil.dureeMax * HEURE) finirSommeil(e);
}

export function ajouterFragment(e) {
  const { poidsMin, poidsMax } = REGLAGES.fragments;
  e.fragments.push({
    id: e.prochainFragment++,
    poids: Math.round(poidsMin + tirer(e) * (poidsMax - poidsMin)),
    graine: Math.floor(tirer(e) * 2147483647),
    neLe: e.dernierCalcul,
  });
  recalculerIntegrite(e);
}

/** Termine le sommeil. Renvoie sa durée en heures. */
export function finirSommeil(e) {
  const heures = Math.max(0, (e.dernierCalcul - e.sommeil.depuis) / HEURE);
  e.sommeil = { actif: false, depuis: 0 };
  if (heures >= REGLAGES.sommeil.minimumReve) e.reveEnAttente = 'sommeil';
  return heures;
}

function entrerEnHibernation(e) {
  e.sommeil = { actif: false, depuis: 0 };
  e.hibernation = { actif: true, depuis: e.dernierCalcul };
  e.reveEnAttente = 'hibernation';
}

/** Change de jour si besoin : remet à zéro ce qui est quotidien. */
export function verifierJour(e, maintenant) {
  const n = numeroJour(maintenant, e.decalage);
  if (n === e.jour.numero) return false;
  const page = e.arriveeFinie ? faitsDuJour(e.jour) : null;
  if (page) e.journal = [...e.journal.filter((p) => p.j !== page.j), page].slice(-PAGES_MAX);
  e.jour = journeeVide(n);
  return true;
}

/**
 * Le joueur ouvre l'app. Fait passer le temps, puis décrit le retour :
 * { type, heures, nouveauJour, dort, reveillee }
 * type : "premiere", "clin" (< 20 min), "court", "jour", "long" ou "hibernation".
 */
export function visiter(etat, maintenant, decalage) {
  const absence = Math.max(0, maintenant - etat.derniereVisite) / HEURE;
  const dormaitAvant = etat.sommeil.actif;
  const e = avancer(etat, maintenant);
  if (Number.isFinite(decalage)) e.decalage = decalage;

  let type = 'premiere';
  if (e.arriveeFinie) {
    if (e.hibernation.actif) type = 'hibernation';
    else if (absence < 0.34) type = 'clin';
    else if (absence < 6) type = 'court';
    else if (absence < 34) type = 'jour';
    else type = 'long';
  }

  const nouveauJour = verifierJour(e, maintenant);
  compterVisite(e);
  noterSoiree(e, maintenant);
  if (e.arriveeFinie && type !== 'clin') noterVisite(e, maintenant, momentDe(maintenant, e.decalage));
  e.derniereVisite = maintenant;

  return {
    etat: e,
    retour: {
      type,
      heures: absence,
      nouveauJour,
      dort: e.sommeil.actif,
      reveillee: dormaitAvant && !e.sommeil.actif && !e.hibernation.actif,
    },
  };
}

/** À appeler régulièrement tant que l'app est à l'écran. */
export function presence(etat, maintenant) {
  const e = avancer(etat, maintenant);
  if (!e.hibernation.actif) {
    verifierJour(e, maintenant);
    compterVisite(e);
    noterSoiree(e, maintenant);
  }
  e.derniereVisite = maintenant;
  return e;
}

/** La première visite d'un jour compte, et rapporte, même si l'app était restée ouverte. */
function compterVisite(e) {
  if (e.jour.numero <= e.jours.dernier) return;
  e.jours.visites += 1;
  e.jours.dernier = e.jour.numero;
  gagnerLien(e, REGLAGES.lien.visite);
  gagner(e, 'visite');
  vivre(e, 'visite');
}

/** Une visite tardive compte une fois par jour. */
function noterSoiree(e, maintenant) {
  if (e.jour.tard || !e.arriveeFinie) return;
  const h = heureLocale(maintenant, e.decalage);
  if (h < REGLAGES.heureTardive && h >= REGLAGES.heureNouveauJour) return;
  e.jour.tard = true;
  e.totaux.soirees += 1;
  vivre(e, 'soiree');
}

/** Elle sort d'hibernation. Aucune punition : ses jauges repartent d'un minimum confortable. */
export function sortirHibernation(etat, maintenant) {
  const e = copier(etat);
  const jours = Math.max(0, (maintenant - e.hibernation.depuis) / (24 * HEURE));
  e.hibernation = { actif: false, depuis: 0 };
  e.jalons.hibernation ??= maintenant;
  e.dernierCalcul = maintenant;
  e.derniereVisite = maintenant;
  const mini = REGLAGES.hibernation.jaugesAuReveil;
  e.jauges.energie = Math.max(e.jauges.energie, mini);
  e.emotions.calme = Math.max(e.emotions.calme, mini);
  while (e.fragments.length > 4) e.fragments.shift();
  recalculerIntegrite(e);
  gagnerLien(e, REGLAGES.lien.visite);
  return { etat: e, jours };
}

/* ------------------------------------------------------------------ */
/* Lecture de l'état                                                   */
/* ------------------------------------------------------------------ */

const HUMEUR_DE = { joie: 'joyeuse', calme: 'sereine', curiosite: 'curieuse', tendresse: 'tendre', malice: 'malicieuse', melancolie: 'melancolique' };

/** Son humeur : d'abord ce que dit son corps, sinon l'émotion qui domine. */
export function humeur(e) {
  const j = e.jauges;
  if (e.hibernation.actif) return 'hibernation';
  if (e.sommeil.actif) return 'endormie';
  if (j.energie < 18) return 'epuisee';
  if (j.integrite < 45) return 'abimee';
  if (e.emotions.calme < REGLAGES.emotions.agitee) return 'agitee';
  if (j.energie < 36) return 'fatiguee';
  const d = dominante(e);
  return d.cle === 'joie' && d.degre === 3 ? 'rayonnante' : HUMEUR_DE[d.cle];
}

export const NOMS_HUMEUR = {
  hibernation: 'en hibernation',
  endormie: 'en veille',
  epuisee: 'à bout de lumière',
  abimee: 'corrompue par endroits',
  agitee: 'agitée',
  fatiguee: 'fatiguée',
  rayonnante: 'rayonnante',
  joyeuse: 'joyeuse',
  curieuse: 'curieuse',
  sereine: 'sereine',
  tendre: 'tendre',
  malicieuse: 'malicieuse',
  melancolique: 'mélancolique',
};

const DU_CORPS = ['hibernation', 'endormie', 'epuisee', 'abimee', 'agitee', 'fatiguee'];

/** Comment elle est, en un mot : son corps s'il réclame, sinon ce qu'elle ressent et à quel point. */
export function motHumeur(e) {
  const h = humeur(e);
  return DU_CORPS.includes(h) ? NOMS_HUMEUR[h] : dominante(e).mot;
}

export function palierLien(lien) {
  let palier = PALIERS_LIEN[0];
  for (const p of PALIERS_LIEN) if (lien >= p.min) palier = p;
  const i = PALIERS_LIEN.indexOf(palier);
  return { ...palier, rang: i, suivant: PALIERS_LIEN[i + 1] ?? null };
}

/** Nombre de jours depuis l'arrivée, en comptant le premier. */
export const jourDepuisArrivee = (e, maintenant) =>
  Math.max(1, numeroJour(maintenant, e.decalage) - e.jours.premier + 1);

/** Ce que le widget doit savoir d'elle, en une ligne à coller : « veille-<rang de la forme>-<jour d'arrivée>-<nom> ». */
export const codeWidget = (e, formes) =>
  `veille-${Math.max(0, formes.findIndex((f) => f.id === e.formes.actuelle))}-${e.jours.premier}-${e.nom}`;

/** Ce dont elle a le plus besoin, ou null si tout va bien. */
export function besoin(e) {
  if (e.hibernation.actif) return 'eveil';
  if (e.sommeil.actif) return null;
  const j = e.jauges;
  if (j.energie < 40) return 'recharger';
  if (j.integrite < 72) return 'reparer';
  if (e.emotions.calme < REGLAGES.emotions.agitee) return 'veille';
  if (e.fragments.length) return 'reparer';
  return null;
}

/** Résumé compact pour un petit affichage (widget, export). */
export function apercu(etat, maintenant) {
  const e = avancer(etat, maintenant);
  return {
    nom: e.nom,
    humeur: humeur(e),
    humeurTexte: motHumeur(e),
    jauges: Object.fromEntries(Object.entries(e.jauges).map(([k, v]) => [k, Math.round(v)])),
    besoin: besoin(e),
    fragments: e.fragments.length,
    jour: jourDepuisArrivee(e, maintenant),
    moment: momentDe(maintenant, e.decalage),
    forme: e.formes.actuelle,
  };
}

export { changerJauge };

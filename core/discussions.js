// Le moteur des discussions : conditions, choix du jour, lecture, conséquences.
// Le format des fichiers est expliqué dans data/LISEZMOI.md.
import { REGLAGES, PENCHANTS } from './reglages.js';
import { numeroJour, heureLocale, momentDe, dateLocale } from './temps.js';
import { copier, gagnerLien, gagner } from './etat.js';
import { humeur, jourDepuisArrivee } from './simulation.js';
import { appliquerEffet } from './soins.js';
import { empreinte, melanger, choisir } from './hasard.js';
import { dominante } from './emotions.js';
import { vivre } from './moments.js';

const enListe = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);

/* ------------------------------------------------------------------ */
/* Conditions (« quand »)                                              */
/* ------------------------------------------------------------------ */

/** Tout ce qu'une condition peut regarder. */
export function contexte(etat, maintenant, { absence = 0, arrive = null, lourds = 0 } = {}) {
  return {
    etat,
    maintenant,
    absence,
    lourds, // combien de jours lourds, ces temps-ci
    arrive, // comment le joueur a dit qu'il arrivait aujourd'hui
    humeur: humeur(etat),
    emotion: dominante(etat).cle,
    moment: momentDe(maintenant, etat.decalage),
    heure: heureLocale(maintenant, etat.decalage),
    date: dateLocale(maintenant, etat.decalage),
    jour: jourDepuisArrivee(etat, maintenant),
  };
}

const depuisJours = (c, id) =>
  c.etat.discussions[id]
    ? numeroJour(c.maintenant, c.etat.decalage) - numeroJour(c.etat.discussions[id].le, c.etat.decalage)
    : -1;

function dansDates(valeur, cle) {
  return enListe(valeur).some((d) => {
    const [debut, fin] = d.split('/');
    if (!fin) return debut === cle;
    return debut <= fin ? cle >= debut && cle <= fin : cle >= debut || cle <= fin;
  });
}

function drapeauxOk(attendu, drapeaux) {
  return Object.entries(attendu).every(([cle, v]) =>
    v === true ? Boolean(drapeaux[cle]) : enListe(v).includes(drapeaux[cle]),
  );
}

const surJeux = (etat, jeu, cle) =>
  jeu === 'tous'
    ? Object.values(etat.jeux).reduce((s, x) => s + (x[cle] || 0), 0)
    : etat.jeux[jeu]?.[cle] ?? 0;

export const NOMBRES = {
  notes: (e) => e.carnet.notes.length,
  mots: (e) => e.carnet.mots.length,
  reves: (e) => e.carnet.reves.length,
  bribes: (e) => e.carnet.bribes.length,
  discussions: (e) => Object.keys(e.discussions).length,
  jeux: (e) => Object.keys(e.jeux).length,
  succes: (e) => Object.keys(e.succes).length,
  objectifs: (e) => e.totaux.objectifs,
  joursPleins: (e) => e.totaux.joursPleins,
  douceurs: (e) => e.totaux.douceurs,
  gouts: (e) => Object.keys(e.gouts).length,
  objets: (e) => Object.keys(e.possede).length,
  depenses: (e) => e.totaux.depenses,
  formes: (e) => Object.keys(e.formes.vues).length,
  soirees: (e) => e.totaux.soirees,
  souvenirs: (e) => Object.keys(e.histoire.souvenirs).length,
  corrections: (e) => e.histoire.corrections,
  fins: (e) => Object.keys(e.histoire.fins).length,
  causeries: (e) => e.causerie.total,
  trouvailles: (e) => Object.keys(e.trouvailles.objets).length,
  photos: (e) => e.photos,
  visiteurs: (e) => e.visiteurs.total,
  fleurs: (e) => e.plante.fleurs.length,
  imprevus: (e) => Object.keys(e.imprevus.vus).length,
  chantiers: (e) => Object.keys(e.chantier.finis).length,
  variantes: (e) => Object.keys(e.variantes).length,
  phrases: (e) => e.bazar.phrases.length,
  dessins: (e) => e.bazar.dessins.length,
  prises: (e) => Object.keys(e.bazar.prises).length,
  temps: (e) => Object.keys(e.temps.joues).length,
  faits: (e) => Object.keys(e.retenu.faits).length,
  manches: (e) => Object.values(e.duels).reduce((s, d) => s + (d.toi || 0), 0),
};

/** Combien de mots, dans ses souvenirs, ne sont pas les bons. */
export const totalFaux = (e) => Object.values(e.histoire.souvenirs).reduce((s, x) => s + (x.faux || 0), 0);

export const CONDITIONS = {
  lienMin: (v, c) => c.etat.jauges.lien >= v,
  lienMax: (v, c) => c.etat.jauges.lien <= v,
  jourMin: (v, c) => c.jour >= v,
  jourMax: (v, c) => c.jour <= v,
  moment: (v, c) => enListe(v).includes(c.moment),
  heures: ([de, a], c) => (de <= a ? c.heure >= de && c.heure < a : c.heure >= de || c.heure < a),
  semaine: (v, c) =>
    enListe(v).some((s) => (s === 'weekend' ? ['samedi', 'dimanche'].includes(c.date.semaine) : s === c.date.semaine)),
  dates: (v, c) => dansDates(v, c.date.cle),
  humeur: (v, c) => enListe(v).includes(c.humeur),
  jaugeMin: (v, c) => Object.entries(v).every(([j, n]) => c.etat.jauges[j] >= n),
  jaugeMax: (v, c) => Object.entries(v).every(([j, n]) => c.etat.jauges[j] <= n),
  // Ce qu'elle ressent : l'émotion qui domine, ou la force de l'une d'elles.
  emotion: (v, c) => enListe(v).includes(c.emotion),
  emotionMin: (v, c) => Object.entries(v).every(([m, n]) => c.etat.emotions[m] >= n),
  emotionMax: (v, c) => Object.entries(v).every(([m, n]) => c.etat.emotions[m] <= n),
  arrive: (v, c) => enListe(v).includes(c.arrive),
  lourdsMin: (v, c) => c.lourds >= v,
  soinMin: (v, c) => Object.entries(v).every(([s, n]) => (c.etat.soins[s] || 0) >= n),
  absenceMin: (v, c) => c.absence >= v,
  vu: (v, c) => enListe(v).every((id) => c.etat.discussions[id]),
  pasVu: (v, c) => enListe(v).every((id) => !c.etat.discussions[id]),
  // Jours à attendre après la dernière des discussions citées dans « vu ».
  attente: (v, c, quand) => enListe(quand.vu).every((id) => depuisJours(c, id) >= v),
  visitesMin: (v, c) => c.etat.jours.visites >= v,
  fragmentsMin: (v, c) => c.etat.fragments.length >= v,
  penchantMin: (v, c) => Object.entries(v).every(([p, n]) => (c.etat.penchants[p] || 0) >= n),
  // Mini-jeux : parties jouées, étoiles et records, par jeu ou au total ("tous").
  jeuMin: (v, c) => Object.entries(v).every(([j, n]) => surJeux(c.etat, j, 'parties') >= n),
  etoilesMin: (v, c) => Object.entries(v).every(([j, n]) => surJeux(c.etat, j, 'etoiles') >= n),
  recordMin: (v, c) => Object.entries(v).every(([j, n]) => surJeux(c.etat, j, 'record') >= n),
  // Tailles : combien d'entrées dans une collection du carnet, de succès, d'objets…
  nombreMin: (v, c) => Object.entries(v).every(([quoi, n]) => (NOMBRES[quoi]?.(c.etat) ?? 0) >= n),
  // Moments marquants, notés une fois pour toutes : "hibernation"…
  jalon: (v, c) => enListe(v).every((cle) => c.etat.jalons[cle]),
  possede: (v, c) => enListe(v).every((id) => c.etat.possede[id] > 0),
  porte: (v, c) => enListe(v).some((id) => Object.values(c.etat.tenue).includes(id)),
  // La forme qu'elle a en ce moment, ou une forme déjà découverte.
  forme: (v, c) => enListe(v).includes(c.etat.formes.actuelle),
  formeVue: (v, c) => enListe(v).every((id) => c.etat.formes.vues[id]),
  drapeau: (v, c) => drapeauxOk(v, c.etat.drapeaux),
  pasDrapeau: (v, c) => enListe(v).every((cle) => !c.etat.drapeaux[cle]),
  reve: (v, c) => enListe(v).every((id) => c.etat.carnet.reves.some((r) => r.id === id)),
  bribe: (v, c) => enListe(v).every((id) => c.etat.carnet.bribes.some((b) => b.id === id)),
  // L'histoire : souvenirs déjà remis en ordre, mots qu'on y a mis, fin vécue.
  souvenir: (v, c) => enListe(v).every((id) => c.etat.histoire.souvenirs[id]),
  pasSouvenir: (v, c) => enListe(v).every((id) => !c.etat.histoire.souvenirs[id]),
  // { "tasse/1": "tapir" } : le deuxième trou de « tasse » (on compte à partir de 0).
  mots: (v, c) => Object.entries(v).every(([cle, mot]) => {
    const [id, i] = cle.split('/');
    return enListe(mot).includes(c.etat.histoire.souvenirs[id]?.mots[i]);
  }),
  faux: (v, c) => enListe(v).some((id) => c.etat.histoire.souvenirs[id]?.faux > 0),
  fauxMin: (v, c) => totalFaux(c.etat) >= v,
  fauxMax: (v, c) => totalFaux(c.etat) <= v,
  pasFin: (v, c) => !enListe(v).includes(c.etat.histoire.fin),
  // true : n'importe quelle fin ; false : aucune encore ; sinon son nom.
  fin: (v, c) => (typeof v === 'boolean' ? Boolean(c.etat.histoire.fin) === v : enListe(v).includes(c.etat.histoire.fin)),
};

export function verifie(quand, c) {
  for (const [cle, valeur] of Object.entries(quand || {})) {
    const test = CONDITIONS[cle];
    if (!test || !test(valeur, c, quand)) return false;
  }
  return true;
}

/* ------------------------------------------------------------------ */
/* Ce dont elle a envie de parler                                      */
/* ------------------------------------------------------------------ */

function disponible(d, c) {
  const vue = c.etat.discussions[d.id];
  if (vue && !d.repetable) return false;
  if (vue && depuisJours(c, d.id) < (d.delai ?? 1)) return false;
  return verifie(d.quand, c);
}

/**
 * Renvoie { etat, propositions } : jusqu'à trois discussions au choix.
 * Elles restent les mêmes tant qu'on n'en a pas pris une.
 */
export function proposer(etat, maintenant, toutes, extra) {
  const e = copier(etat);
  const c = contexte(e, maintenant, extra);
  const { parJour, enMemeTemps } = REGLAGES.discussions;
  const parId = new Map(toutes.map((d) => [d.id, d]));
  const quotaAtteint = e.jour.discussions >= parJour;
  const permise = (d) => disponible(d, c) && (!quotaAtteint || d.repetable || (d.priorite ?? 0) >= 3);

  let liste = e.jour.propositions.map((id) => parId.get(id)).filter((d) => d && permise(d));

  const note = (d) =>
    (d.priorite ?? 0) * 7 + 10 * melanger(empreinte(d.id) + e.jour.numero * 7919 + (e.creeLe % 1000003));

  const candidates = toutes
    .filter((d) => !liste.includes(d) && permise(d))
    .sort((a, b) => Number(Boolean(a.repetable)) - Number(Boolean(b.repetable)) || note(b) - note(a));

  // Un événement (date, retour) passe devant ce qui était déjà proposé.
  const urgente = candidates.find((d) => (d.priorite ?? 0) >= 3);
  if (urgente && !liste.some((d) => (d.priorite ?? 0) >= 3)) {
    liste = [urgente, ...liste].slice(0, enMemeTemps);
  }
  for (const memeTheme of [false, true]) {
    for (const d of candidates) {
      if (liste.length >= enMemeTemps) break;
      if (liste.includes(d)) continue;
      if (!memeTheme && liste.some((x) => x.theme === d.theme)) continue;
      // Pas plus d'une petite discussion répétable à la fois.
      if (d.repetable && liste.some((x) => x.repetable)) continue;
      liste.push(d);
    }
  }

  e.jour.propositions = liste.map((d) => d.id);
  return { etat: e, propositions: liste };
}

/* ------------------------------------------------------------------ */
/* Lecture pas à pas                                                   */
/* ------------------------------------------------------------------ */

/** "[joie] Tu es là." devient { emotion: "joie", texte: "Tu es là." } */
export function lireLigne(ligne) {
  const m = /^\[([a-z]+)\]\s*/.exec(ligne);
  return m ? { emotion: m[1], texte: ligne.slice(m[0].length) } : { emotion: null, texte: ligne };
}

/**
 * Lecteur d'une discussion. suivant() renvoie la prochaine chose à montrer :
 *   { type: "dit", texte, emotion } | { type: "choix", options } |
 *   { type: "note" | "mot" | "geste" | "silence" | "demande", ... } | { type: "fin" }
 * Après un « choix », appeler repondre(numero).
 */
export function creerLecteur(discussion, etat, maintenant, extra) {
  const c = contexte(copier(etat), maintenant, extra);
  const bilan = { effets: [], notes: [], mots: [], drapeaux: {}, penchants: {}, choix: [], reporte: false };
  let file = [...discussion.debut];
  let options = null;
  // Les tirages au sort ne changent pas si on relance la même discussion au même moment.
  let tirage = empreinte(discussion.id)
    + numeroJour(maintenant, etat.decalage) * 31
    + (etat.discussions[discussion.id]?.fois ?? 0) * 977;

  const deplier = (suite) => {
    if (suite == null || suite === '') return [];
    if (Array.isArray(suite)) return suite;
    const nommee = discussion.suites?.[suite];
    if (!nommee) throw new Error(`Discussion « ${discussion.id} » : la suite « ${suite} » n'existe pas.`);
    return nommee;
  };

  function suivant() {
    while (file.length) {
      const pas = file.shift();
      if (typeof pas === 'string') return { type: 'dit', ...lireLigne(pas) };
      if (pas.choix) {
        options = Object.entries(pas.choix);
        return { type: 'choix', options: options.map(([texte]) => texte), grand: Boolean(pas.grand) };
      }
      if ('si' in pas) {
        file = [...deplier(verifie(pas.si, c) ? pas.alors : pas.sinon), ...file];
      } else if (pas.hasard) {
        tirage += 104729;
        // Un mot déjà dans son carnet ne ressort que s'il n'en reste aucun nouveau.
        const neuves = pas.hasard.filter((b) => !b.some((p) => p?.mot && c.etat.carnet.mots.some((m) => m.mot === p.mot)));
        file = [...deplier(choisir(neuves.length ? neuves : pas.hasard, melanger(tirage))), ...file];
      } else if ('vers' in pas) {
        file = [...deplier(pas.vers)];
      } else if (pas.fin) {
        file = [];
      } else if (pas.reporter) {
        // Un souvenir remis à demain.
        bilan.reporte = true;
        file = [];
      } else if (pas.drapeau) {
        Object.assign(bilan.drapeaux, pas.drapeau);
        Object.assign(c.etat.drapeaux, pas.drapeau);
      } else if (pas.effet) {
        bilan.effets.push(pas.effet);
      } else if (pas.penchant) {
        bilan.penchants[pas.penchant] = (bilan.penchants[pas.penchant] || 0) + 1;
      } else if (pas.note) {
        bilan.notes.push(pas.note);
        return { type: 'note', texte: pas.note, nouveau: !c.etat.carnet.notes.some((n) => n.texte === pas.note) };
      } else if (pas.mot) {
        bilan.mots.push({ mot: pas.mot, sens: pas.sens });
        return { type: 'mot', mot: pas.mot, sens: pas.sens, nouveau: !c.etat.carnet.mots.some((m) => m.mot === pas.mot) };
      } else if (pas.demande) {
        return { type: 'demande', quoi: pas.demande };
      } else if ('image' in pas) {
        return { type: 'image', image: pas.image };
      } else if (pas.geste) {
        return { type: 'geste', geste: pas.geste };
      } else if (pas.silence) {
        return { type: 'silence', duree: pas.silence };
      }
    }
    return { type: 'fin' };
  }

  function repondre(i) {
    const [texte, suite] = options[i];
    options = null;
    bilan.choix.push(texte);
    file = [...deplier(suite), ...file];
    return texte;
  }

  return {
    suivant,
    repondre,
    bilan,
    /** L'état vu par la discussion : ce qu'on vient d'y répondre compte déjà. */
    get etat() { return c.etat; },
  };
}

/** Enregistre une discussion terminée et applique ses conséquences. */
export function terminerDiscussion(etat, maintenant, discussion, bilan) {
  const e = copier(etat);
  const avant = e.discussions[discussion.id];
  e.discussions[discussion.id] = { le: maintenant, fois: (avant?.fois || 0) + 1, choix: bilan.choix };
  e.jour.propositions = e.jour.propositions.filter((id) => id !== discussion.id);
  if (!discussion.repetable) e.jour.discussions += 1;
  e.soins.discussion += 1;
  e.jour.soins.discussion = (e.jour.soins.discussion || 0) + 1;

  // Une vraie discussion nourrit sa curiosité ; une petite, un peu moins.
  vivre(e, discussion.repetable ? 'petite' : 'discussion');
  gagnerLien(e, REGLAGES.lien.discussion * (discussion.repetable ? 0.4 : 1));
  if (!discussion.repetable) gagner(e, 'discussion');
  appliquerBilan(e, bilan, maintenant);
  return e;
}

/** Les conséquences de ce qui s'est dit : jauges, émotions, caractère, carnet, ce qu'elle retient. Modifie e. */
export function appliquerBilan(e, bilan, maintenant) {
  for (const effet of bilan.effets) appliquerEffet(e, effet);
  for (const [p, n] of Object.entries(bilan.penchants)) if (PENCHANTS.includes(p)) e.penchants[p] += n;
  Object.assign(e.drapeaux, bilan.drapeaux);

  for (const texte of bilan.notes) {
    if (!e.carnet.notes.some((n) => n.texte === texte)) e.carnet.notes.push({ texte, le: maintenant });
  }
  for (const { mot, sens } of bilan.mots) {
    if (!e.carnet.mots.some((m) => m.mot === mot)) e.carnet.mots.push({ mot, sens, le: maintenant });
  }
}

/* ------------------------------------------------------------------ */
/* Répliques courtes                                                   */
/* ------------------------------------------------------------------ */

/**
 * Pioche une réplique dans une liste. Un élément est un texte, ou
 * { "texte": "...", "quand": {...} }. « recentes » évite de se répéter.
 */
export function piocherReplique(liste, c, hasard, recentes = []) {
  const possibles = (liste || [])
    .map((r) => (typeof r === 'string' ? { texte: r } : r))
    .filter((r) => verifie(r.quand, c));
  // Une réplique avec condition est plus précise : elle a deux fois plus de chances.
  const fraiches = possibles.filter((r) => !recentes.includes(r.texte));
  const reserve = (fraiches.length ? fraiches : possibles).flatMap((r) => (r.quand ? [r, r] : [r]));
  if (!reserve.length) return null;
  const pris = reserve[Math.min(reserve.length - 1, Math.floor(hasard * reserve.length))];
  // « suite » : ce qui s'ouvre quand on touche cette pensée pour y répondre.
  return { ...lireLigne(pris.texte), ...(pris.suite ? { suite: pris.suite } : {}) };
}

/** « 3 h 12 » */
function heureEcrite(maintenant, decalage) {
  const h = heureLocale(maintenant, decalage);
  const minutes = Math.floor((h % 1) * 60 + 1e-6);
  return minutes ? `${Math.floor(h)} h ${String(minutes).padStart(2, '0')}` : `${Math.floor(h)} h`;
}

/**
 * Remplace {nom}, {jour} (depuis l'arrivée), {heures} (depuis la dernière visite), {visites} (nombre de jours de visite),
 * {heure} (qu'il est), {surnom} (celui qu'elle a donné au joueur), {faux} (mots qui ne vont pas dans ses souvenirs)
 * et {mot:tasse/1} (le mot que le joueur a mis dans le deuxième trou de « tasse »).
 */
export function remplir(texte, etat, maintenant, { absence = 0 } = {}) {
  return texte
    .replaceAll('{nom}', etat.nom || 'elle')
    .replaceAll('{jour}', String(jourDepuisArrivee(etat, maintenant)))
    .replaceAll('{heures}', String(Math.max(1, Math.round(absence))))
    .replaceAll('{visites}', String(etat.jours.visites))
    .replaceAll('{heure}', heureEcrite(maintenant, etat.decalage))
    .replaceAll('{surnom}', etat.drapeaux.surnom || 'toi')
    .replaceAll('{faux}', String(totalFaux(etat)))
    .replace(/\{mot:([\w-]+)\/(\d)\}/g, (_, id, i) => etat.histoire.souvenirs[id]?.mots[i] ?? '…');
}

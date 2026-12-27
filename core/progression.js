// Objectifs du jour, succès et niveaux : ce qui récompense, sans jamais retirer.
import { REGLAGES } from './reglages.js';
import { copier } from './etat.js';
import { niveau } from './niveaux.js';
import { contexte, verifie } from './discussions.js';
import { empreinte, melanger } from './hasard.js';

/**
 * Un compteur de la journée. Exemples de clés :
 *   "recharge", "parfait", "caresse"… : soins ; "discussions" : nouvelles discussions ; "douceurs"
 *   "jeux" : parties jouées ; "differents" : jeux différents ; "etoiles" : meilleures étoiles obtenues
 *   "jeu:derive" : parties à ce jeu ; "score:derive" : meilleur score du jour
 */
export function compteDuJour(e, cle) {
  const [genre, quoi] = cle.split(':');
  const jeux = Object.values(e.jour.jeux);
  switch (genre) {
    case 'jeux': return jeux.reduce((s, j) => s + j.parties, 0);
    case 'differents': return jeux.length;
    case 'etoiles': return Math.max(0, ...jeux.map((j) => j.etoiles));
    case 'jeu': return e.jour.jeux[quoi]?.parties ?? 0;
    case 'score': return e.jour.jeux[quoi]?.meilleur ?? 0;
    case 'discussions': return e.jour.discussions;
    case 'douceurs': return e.jour.douceurs;
    case 'causeries': return e.jour.causeries;
    default: return e.jour.soins[genre] ?? 0;
  }
}

/** Choisit les objectifs du jour, un par famille, si ce n'est pas déjà fait. Modifie e. */
function tirerObjectifs(e, c, tous) {
  const connus = new Set(tous.map((o) => o.id));
  e.jour.objectifs = e.jour.objectifs.filter((o) => connus.has(o.id));
  if (e.jour.objectifs.length >= REGLAGES.objectifs.parJour) return;
  const pris = new Set(e.jour.objectifs.map((o) => tous.find((x) => x.id === o.id).famille));
  const note = (o) => melanger(empreinte(o.id) + e.jour.numero * 7919 + (e.creeLe % 1000003));
  const ordre = tous.filter((o) => verifie(o.quand, c)).sort((a, b) => note(b) - note(a));
  for (const memeFamille of [false, true]) {
    for (const o of ordre) {
      if (e.jour.objectifs.length >= REGLAGES.objectifs.parJour) return;
      if (e.jour.objectifs.some((x) => x.id === o.id) || (!memeFamille && pris.has(o.famille))) continue;
      pris.add(o.famille);
      e.jour.objectifs.push({ id: o.id, fait: false });
    }
  }
}

/** Les objectifs du jour, prêts à afficher : { id, texte, fait, compte, cible }. */
export function objectifsDuJour(e, tous) {
  return e.jour.objectifs
    .map((o) => ({ ...tous.find((x) => x.id === o.id), fait: o.fait }))
    .filter((o) => o.texte)
    .map((o) => ({ ...o, compte: o.fait ? o.cible : Math.min(o.cible, compteDuJour(e, o.compte)) }));
}

/**
 * Regarde ce qui vient d'être accompli. Renvoie { etat, evenements } :
 *   { type: "objectif" | "journee" | "succes" | "niveau", … }
 */
export function verifierProgres(etat, maintenant, { objectifs = [], succes = [] }) {
  if (!etat.arriveeFinie) return { etat, evenements: [] };
  const e = copier(etat);
  const evenements = [];
  const r = REGLAGES.objectifs;
  const recevoir = (eclats, xp) => {
    e.eclats += eclats;
    e.xp += xp;
  };

  if (!e.hibernation.actif) {
    tirerObjectifs(e, contexte(e, maintenant), objectifs);
    for (const o of e.jour.objectifs) {
      const def = objectifs.find((x) => x.id === o.id);
      if (o.fait || compteDuJour(e, def.compte) < def.cible) continue;
      o.fait = true;
      e.totaux.objectifs += 1;
      const eclats = def.eclats ?? r.eclats;
      recevoir(eclats, def.xp ?? r.xp);
      evenements.push({ type: 'objectif', objectif: def, eclats });
    }
    if (!e.jour.objectifsFinis && e.jour.objectifs.length && e.jour.objectifs.every((o) => o.fait)) {
      e.jour.objectifsFinis = true;
      e.totaux.joursPleins += 1;
      recevoir(r.bonus.eclats, r.bonus.xp);
      evenements.push({ type: 'journee', eclats: r.bonus.eclats });
    }
  }

  // Un succès peut en déclencher un autre (« dix succès ») : on repasse tant qu'il y en a.
  for (let tour = 0; tour < 4; tour++) {
    const c = contexte(e, maintenant);
    const neufs = succes.filter((s) => !e.succes[s.id] && verifie(s.si, c));
    if (!neufs.length) break;
    for (const s of neufs) {
      e.succes[s.id] = maintenant;
      recevoir(s.eclats ?? 0, s.xp ?? 5);
      evenements.push({ type: 'succes', succes: s, eclats: s.eclats ?? 0 });
    }
  }

  const n = niveau(e).niveau;
  if (n > e.niveauVu) {
    const eclats = (n - e.niveauVu) * REGLAGES.niveaux.eclats;
    evenements.push({ type: 'niveau', avant: e.niveauVu, niveau: n, eclats });
    e.eclats += eclats;
    e.niveauVu = n;
  }
  return evenements.length || !memeListe(etat.jour.objectifs, e.jour.objectifs) ? { etat: e, evenements } : { etat, evenements };
}

const memeListe = (a, b) => a.length === b.length && a.every((x, i) => x.id === b[i].id);

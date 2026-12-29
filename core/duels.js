// Jouer contre elle : morpion, mot à trouver, et « je devine à quoi tu penses ». Ni score, ni énergie : juste elle et toi.
import { copier } from './etat.js';
import { noterMoment } from './moments.js';

/* --------------------------------- Le morpion --------------------------------- */

const LIGNES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

/** Qui a gagné : { qui, ligne }, { qui: 'nul' } ou null si ça continue. Une case vaut 'toi', 'elle' ou null. */
export function issueMorpion(cases) {
  for (const ligne of LIGNES) {
    const [a, b, c] = ligne.map((i) => cases[i]);
    if (a && a === b && b === c) return { qui: a, ligne };
  }
  return cases.every(Boolean) ? { qui: 'nul' } : null;
}

const finit = (cases, qui) => {
  for (const ligne of LIGNES) {
    const vides = ligne.filter((i) => !cases[i]);
    if (vides.length === 1 && ligne.filter((i) => cases[i] === qui).length === 2) return vides[0];
  }
  return -1;
};

/** Où elle joue. « sagesse » de 0 à 1 : la chance qu'elle voie ton coup venir. */
export function coupMorpion(cases, hasard, sagesse = 0.75) {
  const gagne = finit(cases, 'elle');
  if (gagne >= 0) return gagne;
  const pare = finit(cases, 'toi');
  if (pare >= 0 && hasard() < sagesse) return pare;
  const vides = cases.map((c, i) => (c ? -1 : i)).filter((i) => i >= 0);
  if (vides.includes(4) && hasard() < sagesse) return 4;
  return vides[Math.floor(hasard() * vides.length)];
}

/* ------------------------------- Le mot à trouver ------------------------------- */

export const ERREURS_MAX = 7;
const nue = (c) => c.toLowerCase().replace('œ', 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Le mot tel qu'on le voit, avec les lettres proposées : ['c', null, 't']. */
export const motVisible = (mot, essais) => [...mot].map((c) => (!/\p{L}/u.test(c) || essais.includes(nue(c)) ? c : null));

/** { erreurs, fini, gagne } */
export function etatMot(mot, essais) {
  const lettres = new Set([...mot].map(nue));
  const erreurs = essais.filter((l) => !lettres.has(l)).length;
  const gagne = motVisible(mot, essais).every((c) => c !== null);
  return { erreurs, gagne, fini: gagne || erreurs >= ERREURS_MAX };
}

/* ------------------------------ Elle devine ------------------------------ */

/**
 * La prochaine chose à demander. « choses » : [{ id, nom, oui: ['vit', …] }], « questions » : { vit: '…' }.
 * « reponses » : { vit: true, … } ; null pour « je ne sais pas ».
 * Renvoie { question } ou { propose } : elle se lance quand elle est sûre, ou après seize questions.
 */
export function deviner(choses, questions, reponses, refusees = []) {
  const dites = Object.entries(reponses).filter(([, r]) => r !== null);
  const candidats = choses
    .filter((c) => !refusees.includes(c.id))
    // Une réponse de travers est pardonnée : personne n'est d'accord sur tout.
    .map((c) => ({ c, fautes: dites.filter(([q, r]) => c.oui.includes(q) !== r).length }))
    .sort((a, b) => a.fautes - b.fautes);
  if (!candidats.length) return { propose: null };
  const mieux = candidats[0].fautes;
  const reste = candidats.filter((x) => x.fautes === mieux);
  if (reste.length === 1 || Object.keys(reponses).length >= 16) return { propose: reste[0].c };
  // La question qui coupe le mieux en deux.
  let choix = null;
  for (const q of Object.keys(questions)) {
    if (q in reponses) continue;
    const oui = reste.filter((x) => x.c.oui.includes(q)).length;
    const ecart = Math.abs(oui - reste.length / 2);
    if (oui && oui < reste.length && (!choix || ecart < choix.ecart)) choix = { q, ecart };
  }
  return choix ? { question: choix.q } : { propose: reste[0].c };
}

/** Une partie finie. « issue » : 'toi', 'elle' ou 'nul'. */
export function terminerDuel(etat, jeu, issue) {
  const e = copier(etat);
  const d = e.duels[jeu] ?? { toi: 0, elle: 0, nul: 0 };
  d[issue] += 1;
  e.duels[jeu] = d;
  noterMoment(e, 'duel');
  return e;
}

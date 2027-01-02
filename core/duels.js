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

/* ------------------------------ Quatre d'affilée ------------------------------ */

export const COLONNES = 7;
export const RANGS = 6;
// Tous les groupes de quatre cases ; la case 0 est en haut à gauche.
const QUATRES = [];
for (let y = 0; y < RANGS; y++) for (let x = 0; x < COLONNES; x++) for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) {
  const bout = [x + dx * 3, y + dy * 3];
  if (bout[0] >= 0 && bout[0] < COLONNES && bout[1] < RANGS) QUATRES.push([0, 1, 2, 3].map((k) => (y + dy * k) * COLONNES + x + dx * k));
}
const PAR_CASE = Array.from({ length: COLONNES * RANGS }, (_, i) => QUATRES.filter((q) => q.includes(i)));

/** La case où tombe un jeton lâché dans cette colonne, ou -1 si elle est pleine. */
export function chute(cases, x) {
  for (let y = RANGS - 1; y >= 0; y--) if (!cases[y * COLONNES + x]) return y * COLONNES + x;
  return -1;
}

/** Qui a gagné, comme au morpion. « derniere » : la case qui vient d'être jouée, pour ne regarder qu'autour. */
export function issueQuatre(cases, derniere = null) {
  for (const ligne of derniere === null ? QUATRES : PAR_CASE[derniere]) {
    const qui = cases[ligne[0]];
    if (qui && ligne.every((i) => cases[i] === qui)) return { qui, ligne };
  }
  return cases.every(Boolean) ? { qui: 'nul' } : null;
}

/** Ce que vaut la position pour elle : les groupes encore ouverts, et le milieu. */
function valeur(cases) {
  let v = 0;
  for (const q of QUATRES) {
    let elle = 0;
    let toi = 0;
    for (const i of q) { if (cases[i] === 'elle') elle += 1; else if (cases[i] === 'toi') toi += 1; }
    if (elle && toi) continue;
    v += [0, 1, 6, 30, 0][elle] - [0, 1, 6, 34, 0][toi];
  }
  for (let y = 0; y < RANGS; y++) { const c = cases[y * COLONNES + 3]; v += c === 'elle' ? 4 : c === 'toi' ? -4 : 0; }
  return v;
}

const ORDRE = [3, 2, 4, 1, 5, 0, 6];
function chercher(cases, profondeur, qui, a, b) {
  let mieux = qui === 'elle' ? -Infinity : Infinity;
  let joue = false;
  for (const x of ORDRE) {
    const i = chute(cases, x);
    if (i < 0) continue;
    joue = true;
    cases[i] = qui;
    const fin = issueQuatre(cases, i);
    // Gagner tôt vaut mieux que gagner tard ; perdre tard, mieux que perdre tôt.
    const v = fin ? (fin.qui === 'nul' ? 0 : (qui === 'elle' ? 1 : -1) * (10000 + profondeur)) : profondeur ? chercher(cases, profondeur - 1, qui === 'elle' ? 'toi' : 'elle', a, b) : valeur(cases);
    cases[i] = null;
    if (qui === 'elle') { mieux = Math.max(mieux, v); a = Math.max(a, v); } else { mieux = Math.min(mieux, v); b = Math.min(b, v); }
    if (b <= a) break;
  }
  return joue ? mieux : 0;
}

/**
 * La colonne où elle joue. « force » de 0 à 1 : combien de coups elle voit venir, et à quel point elle hésite.
 * Une victoire à portée, elle la prend toujours ; la tienne, elle peut la manquer quand elle joue doucement.
 */
export function coupQuatre(depart, hasard, force = 0.5) {
  const cases = [...depart];
  const profondeur = Math.round(force * 5);
  const notes = [];
  for (const x of ORDRE) {
    const i = chute(cases, x);
    if (i < 0) continue;
    cases[i] = 'elle';
    const fin = issueQuatre(cases, i);
    const v = fin ? (fin.qui === 'nul' ? 0 : 20000) : profondeur ? chercher(cases, profondeur - 1, 'toi', -Infinity, Infinity) : valeur(cases);
    cases[i] = null;
    notes.push({ x, v: v + (Math.abs(v) < 9000 ? (hasard() - 0.5) * 60 * (1.1 - force) : 0) });
  }
  return notes.reduce((m, n) => (n.v > m.v ? n : m)).x;
}

/** Elle s'adapte : plus tu gagnes, plus elle réfléchit. Jamais imbattable d'entrée, jamais en train de faire semblant. */
export const forceDuel = (d = { toi: 0, elle: 0 }) => Math.min(1, Math.max(0.2, 0.42 + (d.toi - d.elle) * 0.13));

/* --------------------------------- Le code --------------------------------- */

export const LUMIERES = 6; // couleurs possibles
export const PLACES = 4;
export const ESSAIS_CODE = 8;
const CODES = Array.from({ length: LUMIERES ** PLACES }, (_, n) => Array.from({ length: PLACES }, (_, i) => Math.floor(n / LUMIERES ** i) % LUMIERES));

/** Ce qu'un essai apprend : « place » lumières au bon endroit, « ailleurs » justes mais mal placées. */
export function indicesCode(secret, essai) {
  let place = 0;
  let communes = 0;
  for (let i = 0; i < PLACES; i++) if (secret[i] === essai[i]) place += 1;
  for (let c = 0; c < LUMIERES; c++) communes += Math.min(secret.filter((x) => x === c).length, essai.filter((x) => x === c).length);
  return { place, ailleurs: communes - place };
}

/** Les codes encore possibles après ces essais : [{ essai, place, ailleurs }]. */
export const codesPossibles = (essais) => CODES.filter((c) => essais.every((e) => {
  const r = indicesCode(c, e.essai);
  return r.place === e.place && r.ailleurs === e.ailleurs;
}));

/**
 * Son prochain essai, d'après les seuls indices : elle ne voit jamais le code.
 * « force » de 0 à 1 : combien d'indices elle garde en tête, et si elle choisit l'essai qui en apprend le plus.
 */
export function chercherCode(essais, hasard, force = 0.5) {
  const un = (l) => l[Math.floor(hasard() * l.length) % l.length];
  if (!essais.length) {
    const a = Math.floor(hasard() * LUMIERES);
    const b = (a + 1 + Math.floor(hasard() * (LUMIERES - 1))) % LUMIERES;
    return [a, a, b, b];
  }
  // Distraite, elle ne tient compte que des derniers indices, sans jamais refaire le même essai.
  const garde = force >= 0.7 ? essais.length : 3 + Math.round(force * 2);
  const deja = new Set(essais.map((e) => e.essai.join()));
  const possibles = codesPossibles(essais.slice(-garde)).filter((c) => !deja.has(c.join()));
  if (force < 0.7 || possibles.length < 3) return un(possibles);
  // Parmi quelques essais, celui qui laissera le moins de codes possibles.
  let mieux = null;
  for (let k = 0; k < 24; k++) {
    const essai = un(possibles);
    const parts = new Map();
    for (const c of possibles) { const r = indicesCode(c, essai); const cle = r.place * 10 + r.ailleurs; parts.set(cle, (parts.get(cle) ?? 0) + 1); }
    const reste = [...parts.values()].reduce((s, n) => s + n * n, 0);
    if (!mieux || reste < mieux.reste) mieux = { essai, reste };
  }
  return mieux.essai;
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

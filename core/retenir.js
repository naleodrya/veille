// Ce qu'elle retient de vous deux : tes réponses quand elle interroge, ce que tu lui écris de simple,
// et vos vraies journées. Elle en reparle plus tard. Rien ici ne pèse sur l'histoire.
import { copier } from './etat.js';
import { empreinte, melanger, choisir } from './hasard.js';
import { lireLigne } from './discussions.js';
import { cle } from './ecoute.js';

const GOUTS_MAX = 40;
const RDV_MAX = 12;
const DITES_MAX = 160;

/* ------------------------- Ne pas redire la même chose ------------------------- */

/** Ce qui a été dit dernièrement, pour piocherReplique. Survit à la fermeture de l'app. */
export function ditesDe(e, chemin) {
  const deja = new Set(e.dites[chemin]);
  return { includes: (texte) => deja.has(cle(lireLigne(texte).texte)) };
}

/** Note une réplique dite. « taille » : celle de la liste, on se souvient des deux tiers. Modifie e. */
export function noterDite(e, chemin, texte, taille) {
  const garde = Math.min(DITES_MAX, Math.floor(taille * 0.67));
  const k = cle(lireLigne(texte).texte);
  e.dites[chemin] = garde > 0 ? [...(e.dites[chemin] ?? []).filter((x) => x !== k), k].slice(-garde) : [];
}

/* ------------------------------- Tes réponses ------------------------------- */

const jourDe = (e) => e.jour.numero;
const tirage = (e, quoi) => melanger(empreinte(quoi) + e.graine + jourDe(e) * 7919 + e.causerie.total * 977);

/** « il y a trois jours », « la semaine dernière »… */
export function ilYA(jours) {
  if (jours <= 0) return "aujourd'hui";
  if (jours === 1) return 'hier';
  if (jours === 2) return 'avant-hier';
  if (jours < 7) return `il y a ${jours} jours`;
  if (jours < 11) return 'il y a une semaine';
  if (jours < 45) return `il y a ${Math.round(jours / 7)} semaines`;
  return `il y a ${Math.round(jours / 30)} mois`;
}

const remplacer = (texte, valeurs) => Object.entries(valeurs).reduce((t, [k, v]) => t.replaceAll(`{${k}}`, String(v)), texte);
// Un mot posé au début d'une phrase prend sa majuscule : « Pixel ! Ton chat. »
const debutDePhrase = (texte, valeurs) => texte.replace(/([.!?]\s+)\{(\p{L}+)\}/gu, (tout, avant, k) => (k in valeurs ? avant + String(valeurs[k]).replace(/^./u, (c) => c.toUpperCase()) : tout));
const majuscule = (t) => t.replace(/^(\[[a-z]+\]\s*)?(.)/u, (_, e = '', c) => e + c.toUpperCase());
/** Remplit un gabarit ; la phrase garde sa majuscule, et « Oui ! » ne finit pas par un point de plus. */
export const completer = (texte, valeurs) => majuscule(remplacer(debutDePhrase(texte, valeurs), valeurs)).replace(/([!?…])\. »/g, '$1 »');
const ecrire = completer;
const nue = (question) => lireLigne(question).texte.replace(/^Tu préfères… /, 'Tu préfères ');

/** Range la réponse donnée à une de ses questions. Renvoie { etat, avant }. */
export function retenirReponse(etat, id, choix) {
  const e = copier(etat);
  const avant = e.retenu.reponses[id]?.c ?? null;
  e.retenu.reponses[id] = { c: choix, j: jourDe(e) };
  return { etat: e, avant };
}

/**
 * Prépare une question déjà choisie : si tu y as déjà répondu, elle compare ; sinon, parfois, elle parie d'avance.
 * Renvoie { debut, pari } ; « pari » est le choix qu'elle a deviné, ou null.
 */
export function preparerQuestion(e, question, textes) {
  const i = question.debut.findIndex((p) => p?.choix);
  if (i < 0) return { debut: question.debut, pari: null };
  const { choix } = question.debut[i];
  const reponses = Object.keys(choix);
  const de = (quoi, liste) => choisir(liste, tirage(e, quoi));
  const avant = e.retenu.reponses[question.id]?.c;
  const suite = (f) => [...question.debut.slice(0, i), { choix: Object.fromEntries(reponses.map((r) => [r, f(r, choix[r])])) }, ...question.debut.slice(i + 1)];
  if (avant && reponses.includes(avant)) {
    return { pari: null, debut: suite((r) => [ecrire(de(`meme-${question.id}`, r === avant ? textes.pareil : textes.change), { avant, reponse: r })]) };
  }
  const connues = Object.keys(e.retenu.reponses).length;
  if (connues < 4 || tirage(e, `pari-${question.id}`) > 0.3) return { debut: question.debut, pari: null };
  const pari = de(`devine-${question.id}`, reponses);
  return {
    pari,
    debut: [de('avant-pari', textes.pari), ...suite((r, fin) => [...(Array.isArray(fin) ? fin : []), ecrire(de(`fin-${question.id}`, r === pari ? textes.gagne : textes.perdu), { pari })])],
  };
}

/* ----------------------------- Ce que tu lui écris ----------------------------- */

/** Garde une chose que tu aimes ou non. Renvoie { etat, change } : change si tu disais l'inverse. */
export function retenirGout(etat, { quoi, sens }) {
  const e = copier(etat);
  const k = quoi.toLowerCase();
  const avant = e.retenu.gouts.find((g) => g.t.toLowerCase() === k);
  e.retenu.gouts = [...e.retenu.gouts.filter((g) => g !== avant), { t: quoi, s: sens, j: jourDe(e) }].slice(-GOUTS_MAX);
  return { etat: e, change: Boolean(avant && avant.s !== sens) };
}

export function retenirRendezVous(etat, { id, quoi, dans }) {
  const e = copier(etat);
  const j = jourDe(e) + dans;
  e.retenu.rdv = [...e.retenu.rdv.filter((r) => r.quoi !== quoi || r.j !== j), { id, quoi, j, dit: jourDe(e), fait: 0 }].slice(-RDV_MAX);
  return e;
}

/**
 * Un rendez-vous dont elle doit parler : le jour même (une fois), puis après (une fois, pendant six jours).
 * Renvoie { etat, discussion } ou null.
 */
export function rappelRendezVous(etat, evenements, textes) {
  const j = jourDe(etat);
  const r = etat.retenu.rdv.find((x) => (x.fait < 1 && x.j === j && x.dit < j) || (x.fait < 2 && x.j < j && j - x.j <= 6));
  if (!r) return null;
  const e = copier(etat);
  const copie = e.retenu.rdv.find((x) => x.quoi === r.quoi && x.j === r.j);
  const apres = r.j < j;
  copie.fait = apres ? 2 : 1;
  const epreuve = evenements.find((x) => x.id === r.id)?.epreuve ?? false;
  const v = { quoi: r.quoi };
  const de = (quoi, liste) => ecrire(choisir(liste, tirage(e, quoi)), v);
  if (!apres) return { etat: e, discussion: { id: 'retenu:jour', debut: [de('jour', epreuve ? textes.jourEpreuve : textes.jour)] } };
  const issues = epreuve ? textes.apresEpreuve : textes.apres;
  return {
    etat: e,
    discussion: { id: 'retenu:apres', debut: [de('apres', issues.question), { choix: Object.fromEntries(Object.entries(issues.choix).map(([c, l]) => [c, [de(c, l)]])) }] },
  };
}

/* ------------------------------ Elle en reparle ------------------------------ */

const deja = (e, cle2) => e.retenu.rappels.includes(cle2);
const noter = (e, cle2) => { e.retenu.rappels = [...e.retenu.rappels, cle2].slice(-60); };

/** Une de tes réponses, au moins deux jours plus tard. « questions » : questions et préférés réunis. */
function rappelReponse(e, questions, textes, ecart) {
  const possibles = Object.entries(e.retenu.reponses)
    .filter(([id, r]) => jourDe(e) - r.j >= ecart && !deja(e, `r:${id}`) && questions.some((q) => q.id === id));
  const pris = choisir(possibles, tirage(e, 'rappel'));
  if (!pris) return null;
  const [id, r] = pris;
  noter(e, `r:${id}`);
  const v = { reponse: r.c.replace(/\.$/, ''), quand: ilYA(jourDe(e) - r.j) };
  const de = (quoi, liste) => ecrire(choisir(liste, tirage(e, `${quoi}-${id}`)), v);
  return [
    de('ouvre', textes.ouvre), `[ecoute] « ${nue(questions.find((q) => q.id === id).debut[0])} »`, de('dit', textes.dit),
    { choix: { 'Toujours vrai.': [de('vrai', textes.vrai)], 'J’ai changé d’avis.': [de('avis', textes.avis)], 'J’avais dit ça ?': [de('oubli', textes.oubli)] } },
  ];
}

function rappelGout(e, textes, ecart) {
  const g = choisir(e.retenu.gouts.filter((x) => jourDe(e) - x.j >= ecart && !deja(e, `g:${x.t}`)), tirage(e, 'gout'));
  if (!g) return null;
  noter(e, `g:${g.t}`);
  const v = { quoi: g.t, quand: ilYA(jourDe(e) - g.j) };
  const l = g.s > 0 ? textes.gout : textes.degout;
  const de = (quoi, liste) => ecrire(choisir(liste, tirage(e, quoi)), v);
  return [de('gout-dit', l.dit), { choix: Object.fromEntries(Object.entries(l.choix).map(([c, x]) => [c, [de(c, x)]])) }];
}

/** Un vrai moment vécu, tiré d'une page de son journal. */
function rappelMoment(e, textes, nomsJeux, ecart) {
  const pages = e.journal.filter((p) => jourDe(e) - p.j >= ecart && !deja(e, `j:${p.j}`) && Object.keys(p.faits).some((f) => textes.moments[f]));
  const page = choisir(pages, tirage(e, 'page'));
  if (!page) return null;
  noter(e, `j:${page.j}`);
  const fait = choisir(Object.keys(page.faits).filter((f) => textes.moments[f]), tirage(e, 'fait'));
  const v = { quand: ilYA(jourDe(e) - page.j), n: page.faits[fait], jeu: nomsJeux[page.jeu] ?? 'un jeu' };
  const de = (quoi, liste) => ecrire(choisir(liste, tirage(e, `${quoi}-${page.j}`)), v);
  const m = textes.moments[fait];
  return [
    de('ouvre', textes.ouvre), de('moment', page.faits[fait] > 1 && m.plusieurs ? m.plusieurs : m.un),
    { choix: Object.fromEntries(Object.entries(textes.choix).map(([c, l]) => [c, [de(c, l)]])) },
  ];
}

/**
 * Quelque chose dont elle se souvient de vous deux, ou null s'il n'y a rien de neuf à dire.
 * « ecart » : combien de jours laisser passer.
 */
export function seSouvenir(etat, { questions, textes, nomsJeux = {}, ecart = 2 }) {
  const e = copier(etat);
  const sources = [() => rappelReponse(e, questions, textes.reponse, ecart), () => rappelGout(e, textes.ecrit, ecart), () => rappelMoment(e, textes.vecu, nomsJeux, ecart)];
  const d = Math.floor(tirage(e, `source-${e.retenu.rappels.length}`) * sources.length);
  for (let i = 0; i < sources.length; i++) {
    const debut = sources[(d + i) % sources.length]();
    if (debut) return { etat: e, discussion: { id: 'retenu:souvenir', debut } };
  }
  return null;
}

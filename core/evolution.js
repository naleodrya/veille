// Ses métamorphoses : quand elle change de forme, et vers laquelle.
// Les formes elles-mêmes sont décrites dans data/formes.json et dessinées dans js/rendu/formes.js.
import { REGLAGES, PENCHANTS } from './reglages.js';
import { copier, gagner } from './etat.js';
import { jourDepuisArrivee } from './simulation.js';
import { contexte, verifie } from './discussions.js';

/** Combien de fois elle a changé, sans compter les formes secrètes. */
const mues = (e, formes) => formes.filter((f) => !f.secret && !f.depart && e.formes.vues[f.id]).length;

/** Ce que demande la prochaine métamorphose : { jour, lien }, ou null si tout est découvert. */
export function prochaineMue(e, formes) {
  if (!formes.some((f) => !f.secret && !e.formes.vues[f.id])) return null;
  const { etapes, ensuite } = REGLAGES.evolution;
  const n = mues(e, formes);
  if (n < etapes.length) return etapes[n];
  const derniere = etapes[etapes.length - 1];
  return { jour: derniere.jour + ensuite * (n - etapes.length + 1), lien: derniere.lien };
}

/** Ce que tu as fait avec elle depuis sa dernière métamorphose. */
function depuis(e) {
  const avant = e.formes.repere ?? {};
  const ecart = (actuel, ancien) => Math.max(0, (actuel || 0) - (ancien || 0));
  const s = releve(e);
  return Object.fromEntries(Object.entries(s).map(([cle, v]) => [cle, ecart(v, avant[cle])]));
}

const releve = (e) => ({
  ...Object.fromEntries(PENCHANTS.map((p) => [p, e.penchants[p]])),
  jeux: Object.values(e.jeux).reduce((s, j) => s + j.parties, 0),
  discussions: e.soins.discussion,
  soins: e.soins.recharge + e.soins.reparation + e.totaux.douceurs,
});

/**
 * À quel point chaque forme ressemble à votre façon de vivre ensemble.
 * 1 = dans la moyenne ; au-dessus, c'est ce que vous faites le plus.
 */
export function affinites(e, formes) {
  const d = depuis(e);
  const { rythme } = REGLAGES.evolution;
  const somme = PENCHANTS.reduce((s, p) => s + d[p], 0);
  const activites = Object.keys(rythme);
  const parts = Object.fromEntries(activites.map((a) => [a, d[a] / rythme[a]]));
  const total = activites.reduce((s, a) => s + parts[a], 0);
  return Object.fromEntries(formes.filter((f) => f.nait).map((f) => [f.id, PENCHANTS.includes(f.nait)
    ? (somme ? (d[f.nait] / somme) * PENCHANTS.length : 1)
    : (total ? (parts[f.nait] / total) * activites.length : 1)]));
}

/** La forme qu'elle prendrait si c'était maintenant, ou null. */
export function tendance(e, formes) {
  const rang = mues(e, formes) === 0 ? 1 : 2;
  const a = affinites(e, formes);
  return formes
    .filter((f) => !f.secret && !f.depart && !e.formes.vues[f.id] && (f.rang ?? 1) <= rang)
    .sort((x, y) => a[y.id] - a[x.id])[0] ?? null;
}

/** La forme vers laquelle elle est prête à aller, ou null. */
export function mueEnVue(e, maintenant, formes) {
  if (!e.arriveeFinie || e.hibernation.actif) return null;
  const c = contexte(e, maintenant);
  // Une forme secrète arrive dès que son mystère est percé.
  const secrete = formes.find((f) => f.secret && !e.formes.vues[f.id] && verifie(f.si, c));
  if (secrete) return secrete;

  const p = prochaineMue(e, formes);
  if (!p || jourDepuisArrivee(e, maintenant) < p.jour || e.jauges.lien < p.lien) return null;
  // Jamais deux métamorphoses le même jour.
  if (e.formes.le && jourDepuisArrivee(e, maintenant) - e.formes.le < REGLAGES.evolution.repos) return null;
  return tendance(e, formes);
}

/** Elle change de forme. */
export function evoluer(etat, maintenant, id) {
  const e = copier(etat);
  e.formes.vues[id] = maintenant;
  e.formes.actuelle = id;
  e.formes.le = jourDepuisArrivee(e, maintenant);
  e.formes.repere = releve(e);
  e.jauges.energie = Math.max(e.jauges.energie, 70);
  e.jauges.stabilite = Math.max(e.jauges.stabilite, 70);
  gagner(e, 'evolution');
  return e;
}

/** Reprend une forme déjà découverte. */
export function reprendreForme(etat, id) {
  if (!etat.formes.vues[id]) return etat;
  const e = copier(etat);
  e.formes.actuelle = id;
  return e;
}

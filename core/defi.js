// Le défi du jour : un mini-jeu avec une règle en plus, et un bonus la première fois qu'on le réussit.
// Il ne compte ni pour les records ni pour les étoiles.
import { REGLAGES } from './reglages.js';
import { changerJauge, gagnerLien } from './etat.js';
import { avancer } from './simulation.js';
import { numeroJour } from './temps.js';
import { empreinte, melanger } from './hasard.js';
import { jeuOuvert } from './jeux.js';

export const REGLES_DEFI = {
  filet: { nom: 'Sans filet', texte: 'Une seule chance, ou moins de temps.' },
  vite: { nom: 'En accéléré', texte: 'Tout va plus vite.' },
};
// « vite » n'a de sens que là où quelque chose bouge tout seul.
const RAPIDES = ['derive', 'orbites', 'echo', 'lucioles', 'tour'];

export function defiDuJour(e, maintenant, jeux) {
  const ouverts = jeux.filter((j) => jeuOuvert(e, j));
  if (!ouverts.length) return null;
  const jour = numeroJour(maintenant, e.decalage);
  const tirage = (quoi) => melanger(empreinte(quoi) + e.graine + jour * 7919);
  const jeu = ouverts[Math.floor(tirage('defi-jeu') * ouverts.length) % ouverts.length];
  const regle = RAPIDES.includes(jeu.id) && tirage('defi-regle') < 0.5 ? 'vite' : 'filet';
  return { jeu, regle, cible: jeu.paliers[0], reussi: e.defi.jour === jour && e.defi.reussi };
}

export function terminerDefi(etat, maintenant, defi, score) {
  const e = avancer(etat, maintenant);
  const jour = numeroJour(maintenant, e.decalage);
  const deja = e.defi.jour === jour && e.defi.reussi;
  const gagne = score >= defi.cible;
  const premier = gagne && !deja;
  const eclats = premier ? REGLAGES.defi.eclats : 0;
  e.defi.jour = jour;
  e.defi.reussi = deja || gagne;
  if (premier) {
    e.defi.total += 1;
    e.eclats += eclats;
    e.xp += REGLAGES.defi.xp;
  }
  changerJauge(e, 'curiosite', REGLAGES.jeux.curiosite);
  changerJauge(e, 'energie', REGLAGES.jeux.energie);
  gagnerLien(e, REGLAGES.jeux.lien);
  return { etat: e, gagne, premier, eclats };
}

// Point d'entrée de la simulation. Aucun fichier de ce dossier ne dépend du
// navigateur : il suffit de donner l'état et l'heure.
export { REGLAGES, JAUGES, PENCHANTS, PALIERS_LIEN } from './reglages.js';
export { MINUTE, HEURE, JOUR, numeroJour, heureLocale, momentDe, dateLocale } from './temps.js';
export { VERSION, creerEtat, mettreANiveau, copier, borner } from './etat.js';
export {
  avancer, visiter, presence, sortirHibernation, humeur, NOMS_HUMEUR, palierLien,
  jourDepuisArrivee, besoin, apercu, ajouterFragment, verifierJour,
} from './simulation.js';
export {
  recharger, estPleine, reparer, caresser, agacer, endormir, reveiller, prendreReve, prendreBribe,
} from './soins.js';
export {
  contexte, verifie, CONDITIONS, proposer, creerLecteur, terminerDiscussion, piocherReplique, lireLigne, remplir,
} from './discussions.js';
export { encoder, decoder, versCode, depuisCode, somme } from './sauvegarde.js';
export { tirer, melanger, empreinte, choisir } from './hasard.js';

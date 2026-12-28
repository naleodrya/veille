// Point d'entrée de la simulation. Aucun fichier de ce dossier ne dépend du
// navigateur : il suffit de donner l'état et l'heure.
export { REGLAGES, JAUGES, PENCHANTS, JALONS, PALIERS_LIEN } from './reglages.js';
export { MINUTE, HEURE, JOUR, numeroJour, heureLocale, momentDe, dateLocale } from './temps.js';
export { VERSION, creerEtat, mettreANiveau, copier, borner, journeeVide } from './etat.js';
export { niveau, xpPourNiveau } from './niveaux.js';
export {
  avancer, visiter, presence, sortirHibernation, humeur, NOMS_HUMEUR, palierLien,
  jourDepuisArrivee, codeWidget, besoin, apercu, ajouterFragment, verifierJour,
} from './simulation.js';
export {
  recharger, estPleine, reparer, caresser, agacer, endormir, reveiller, prendreReve, prendreBribe,
} from './soins.js';
export {
  contexte, verifie, CONDITIONS, NOMBRES, proposer, creerLecteur, terminerDiscussion, piocherReplique, lireLigne, remplir,
} from './discussions.js';
export { verifierProgres, objectifsDuJour, compteDuJour } from './progression.js';
export { terminerJeu, etoilesPour, peutJouer, jeuOuvert } from './jeux.js';
export { CATEGORIES, composer } from './causerie.js';
export { trouvailleEnVue, ramasser } from './trouvailles.js';
export { REGLES_DEFI, defiDuJour, fixerDefi, terminerDefi } from './defi.js';
export { saisonDe, feteDe, noterMoment, attraperVisiteur, exposer, garderMelodie } from './monde.js';
export {
  lieuOuvert, sortiesRestantes, resteSortie, carteArrivee, envoyer, ouvrirCarte,
  pousse, stade, resteFleur, planter, aSoif, arroser, cueillir, fleurPrete,
  ZONES, meubleAElle, acheterMeuble, poserMeuble, rangerMeuble, decouvrirCoins,
} from './loisirs.js';
export { faitsDuJour, pageDuJour } from './journal.js';
export { acheter, porter, offrir, gout, objetVisible } from './boutique.js';
export { prochaineMue, affinites, tendance, mueEnVue, evoluer, reprendreForme } from './evolution.js';
export { motJuste, motFaux, compterFaux, totalFaux, souvenirEnVue, reporter, restaurer, partir, devraitRevenir, revenir, finir } from './histoire.js';
export { encoder, decoder, versCode, depuisCode, somme } from './sauvegarde.js';
export { tirer, melanger, empreinte, choisir } from './hasard.js';

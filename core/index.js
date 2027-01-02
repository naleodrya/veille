// Point d'entrée de la simulation. Aucun fichier de ce dossier ne dépend du
// navigateur : il suffit de donner l'état et l'heure.
export { REGLAGES, JAUGES, EMOTIONS, PENCHANTS, JALONS, PALIERS_LIEN } from './reglages.js';
export { MINUTE, HEURE, JOUR, numeroJour, heureLocale, momentDe, dateLocale } from './temps.js';
export { VERSION, creerEtat, mettreANiveau, copier, borner, journeeVide } from './etat.js';
export { ressentir, degre, dominante } from './emotions.js';
export { bouton, seveDemandee, fleursNeuves } from './plante.js';
export { ARRIVEES, arriveeDuJour, noterArrivee, joursLourds, numeroPropre } from './presence.js';
export { noterMoment, vivre } from './moments.js';
export {
  avancer, visiter, presence, sortirHibernation, humeur, motHumeur, NOMS_HUMEUR, palierLien,
  jourDepuisArrivee, codeWidget, besoin, apercu, ajouterFragment, verifierJour,
} from './simulation.js';
export {
  recharger, estPleine, reparer, caresser, agacer, respirer, endormir, reveiller, prendreReve, prendreBribe,
} from './soins.js';
export {
  contexte, verifie, CONDITIONS, NOMBRES, proposer, creerLecteur, terminerDiscussion, piocherReplique, lireLigne, remplir,
} from './discussions.js';
export { verifierProgres, objectifsDuJour, compteDuJour } from './progression.js';
export { terminerJeu, etoilesPour, peutJouer } from './jeux.js';
export { CATEGORIES, composer, enchainer } from './causerie.js';
export { comprendre, alerteDans, listeReponse, RAYONS, assemblerEcoute } from './ecoute.js';
export { decouper } from './phrases.js';
export { retenirFait, oublierFait, bilanFaits, anniversaireDuJour, direFait } from './reflexion.js';
export { savoir, TIENS, penseePersonnelle } from './savoir.js';
export {
  ditesDe, noterDite, ilYA, completer, retenirReponse, retenirGout, retenirRendezVous, rappelRendezVous, seSouvenir,
} from './retenir.js';
export { issueMorpion, coupMorpion, COLONNES, RANGS, chute, issueQuatre, coupQuatre, forceDuel, LUMIERES, PLACES, ESSAIS_CODE, indicesCode, codesPossibles, chercherCode, motVisible, etatMot, deviner, terminerDuel, ERREURS_MAX } from './duels.js';
export { tourDuJour, lubieDuJour, tempsDuJour, surpriseDuJour, noterSurprise } from './lubies.js';
export { imprevuEnVue, choisirImprevu, terminerImprevu, noterPrise, noterPhrase, noterDessin, autreManiere, DESSINS_MAX, PHRASES_MAX } from './imprevus.js';
export { propositionsChantier, commencerChantier, chantierFini, chantierNeuf, voirChantier } from './chantiers.js';
export { VARIANTES, variantesPour, defisDuJour, terminerVariante, comboVus, combosPossibles } from './variantes.js';
export { trouvailleEnVue, ramasser } from './trouvailles.js';
export { saisonDe, feteDe, attraperVisiteur } from './monde.js';
export {
  lieuOuvert, sortiesRestantes, resteSortie, carteArrivee, envoyer, ouvrirCarte,
  ZONES, meubleAElle, acheterMeuble, poserMeuble, placerPlante, rangerMeuble, decouvrirCoins,
} from './loisirs.js';
export { faitsDuJour, pageDuJour } from './journal.js';
export { acheter, porter, offrir, gout, objetVisible } from './boutique.js';
export { prochaineMue, affinites, tendance, mueEnVue, evoluer, reprendreForme } from './evolution.js';
export { motJuste, motFaux, compterFaux, totalFaux, souvenirEnVue, attenteSouvenir, reporter, restaurer, partir, devraitRevenir, revenir, finir } from './histoire.js';
export { encoder, decoder, versCode, depuisCode, somme } from './sauvegarde.js';
export { tirer, melanger, empreinte, choisir } from './hasard.js';

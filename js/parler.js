// « Parler » : ce qui lui trotte en tête, « Causer » pour le plaisir, et dire comment on va.
import * as V from '../core/index.js';
import { app, contexteDuJour, piocher, dire } from './app.js';
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { son } from './son.js';
import { parole } from './parole.js';
import { el, montrer, disposer } from './ecran.js';
import { h, typo, attendre } from './outils.js';
import { ICONES } from './icones.js';
import { entrerRefuge } from './refuge.js';
import { jouerDiscussion } from './discussion.js';
import { demanderArrivee } from './presence.js';
import { ouvrirEcrire } from './ecrire.js';

const TEINTES_THEME = {
  voisins: '#6fa0ff', humains: '#5be3ff', toi: '#ff7ac6', elle: '#a98bff', jeux: '#5cffc9', nuit: '#7f8cff',
  questions: '#c9a6ff', dates: '#eafaff', humeur: '#ff7ab0', petites: '#7f9cc4', souvenirs: '#ff9ed8',
};

/** Des bulles à choisir, sous elle. « bulles » reçoit prendre(action), à appeler quand un choix est fait. */
function ouvrirBulles(classe, bulles) {
  app.mode = 'choix';
  app.gestes = { bas: () => {}, bouge: () => {}, haut: () => fermer() };
  son.ouvrir();
  parole.effacer();
  montrer({ entete: true });
  disposer(app.scene, 'choix');
  app.scene.fixer(0, -0.3);
  app.scene.ressentir('curiosite', Infinity);

  let choisi = false;
  const ranger = () => {
    if (choisi) return false;
    choisi = true;
    zone.remove();
    app.scene.ressentir(null);
    return true;
  };
  function fermer() {
    if (!ranger()) return;
    son.fermer();
    entrerRefuge();
  }
  const prendre = (action) => () => {
    if (!ranger()) return;
    son.valider();
    app.scene.onde();
    action();
  };
  const zone = h(`div.pensees${classe}`, {}, bulles(prendre, fermer));
  el.app.append(zone);
}

export function ouvrirParler() {
  const { etat, propositions } = V.proposer(partie.etat, partie.maintenant, donnees.discussions, contexteDuJour());
  partie.etat = etat;
  partie.garder();
  ouvrirBulles('.parler', (prendre, fermer) => [
    h('div.surtitre', {}, propositions.length ? 'Ce qui lui trotte en tête' : 'Elle a tout dit pour l’instant'),
    ...propositions.map((d) => h(`button.verre.pensee${d.repetable ? '.petite' : ''}`, {
      style: `--teinte:${TEINTES_THEME[d.theme] ?? '#5be3ff'}`,
      onclick: prendre(async () => {
        await jouerDiscussion(d);
        entrerRefuge();
      }),
    }, typo(V.remplir(d.pensee, partie.etat, partie.maintenant)))),
    h('button.champ-faux', { 'data-cle': 'ecrire', onclick: prendre(() => ouvrirEcrire()) }, typo('Écris-lui quelque chose…'), h('i', { html: ICONES.envoyer })),
    h('div.deux', {},
      h('button.verre', { 'data-cle': 'causer', onclick: prendre(() => causer()) }, 'Causer'),
      h('button.verre', { 'data-cle': 'arrive', onclick: prendre(demanderArrivee) }, 'Dire où j’en suis')),
    h('button.verre.discret', { onclick: fermer }, 'Plus tard'),
  ]);
}

/* ---------------------------------- Causer ---------------------------------- */

/** Les rubriques, pour qui veut choisir. « choisir » reçoit la rubrique, ou null si on referme. */
function ouvrirRubriques(choisir) {
  ouvrirBulles('.causer', (prendre) => [
    h('div.surtitre', {}, 'Causer, pour le plaisir'),
    ...V.CATEGORIES.map((c) => h('button.verre.pensee', { style: `--teinte:${c.teinte}`, onclick: prendre(() => choisir(c.cle)) }, typo(c.nom))),
    h('button.verre.pensee', { 'data-cle': 'hasard', onclick: prendre(() => choisir('hasard')) }, 'Au hasard'),
    h('button.verre.discret', { onclick: prendre(() => choisir(null)) }, 'Assez causé'),
  ]);
}

const jourDe = (e) => e.jour.numero;
const texteEntier = (r) => (r.emotion ? `[${r.emotion}] ${r.texte}` : r.texte);

/** Quelque chose qu'elle se rappelle de vous deux, ou null. Le rappel compte comme fait. */
export function souvenirDeVous(ecart = 2) {
  const r = chercherSouvenir(ecart);
  if (!r) return null;
  partie.etat = r.etat;
  partie.garder();
  return r.discussion;
}

export const chercherSouvenir = (ecart = 2) => V.seSouvenir(partie.etat, {
  questions: [...donnees.causerie.questions, ...donnees.causerie.preferes],
  textes: donnees.echanges.souvenirs,
  nomsJeux: Object.fromEntries(donnees.jeux.map((j) => [j.id, j.nom])),
  ecart,
});

/** Sa question sur la lubie du jour, une fois par jour. */
function questionLubie() {
  const e = partie.etat;
  const lubie = V.lubieDuJour(e, donnees.lubies);
  if (!lubie || e.retenu.lubie === jourDe(e)) return null;
  partie.modifier((x) => { x.retenu.lubie = jourDe(x); });
  return { id: `lubie:${lubie.id}`, debut: lubie.debut };
}

/** Prépare un échange, le joue, et retient ce qu'il faut. Renvoie son bilan, ou null s'il n'y avait rien à dire. */
export async function jouerSujet(sujet, ouverture = null) {
  let discussion;
  let question = null;
  if (sujet === 'souvenir') discussion = souvenirDeVous();
  else if (sujet === 'lubie') discussion = questionLubie();
  else {
    const r = V.composer(partie.etat, sujet, donnees.causerie, donnees.echanges.questions);
    partie.etat = r.etat;
    partie.garder();
    ({ discussion, question } = r);
  }
  if (!discussion) return null;
  const debut = ouverture ? [texteEntier(ouverture), ...discussion.debut] : discussion.debut;
  const bilan = await jouerDiscussion({ ...discussion, debut }, { enregistrer: false });
  if (question && bilan.choix.length) partie.agir((e) => V.retenirReponse(e, question, bilan.choix[0]));
  return bilan;
}

/** « Causer » : elle mène, change de sujet quand elle veut, et on arrête quand on veut. */
export async function causer(premier = null) {
  const derniers = [];
  const absents = [];
  let demande = null; // ce que les boutons du haut viennent de demander
  let sujet = premier;
  const pousser = (quoi) => () => {
    son.touche();
    demande = quoi;
    app.finirDiscussion?.();
  };
  const barre = h('div.fil', { role: 'group', 'aria-label': 'La conversation' },
    h('button.fil-bouton', { 'data-cle': 'autre', onclick: pousser('autre') }, 'Autre chose'),
    h('button.fil-bouton', { 'data-cle': 'choisir', onclick: pousser('choisir') }, 'Choisir'),
    h('button.fil-bouton', { 'data-cle': 'assez', onclick: pousser('assez') }, 'Assez causé'));
  el.app.append(barre);

  while (demande !== 'assez') {
    if (demande === 'choisir') {
      barre.remove();
      sujet = await new Promise(ouvrirRubriques);
      if (sujet === null) {
        entrerRefuge();
        return;
      }
      if (sujet === 'hasard') sujet = V.CATEGORIES[Math.floor(Math.random() * V.CATEGORIES.length)].cle;
      el.app.append(barre);
    }
    const choisi = sujet !== null;
    const enchaine = derniers.length > 0 && !choisi && demande === null;
    demande = null;
    const suivant = sujet ?? V.enchainer(derniers, Math.random(), absents);
    sujet = null;
    const ouverture = enchaine && Math.random() < 0.6 ? piocher('transitions', donnees.echanges.transitions) : null;
    const bilan = await jouerSujet(suivant, ouverture);
    if (!bilan) absents.push(suivant);
    else {
      derniers.push(suivant);
      if (suivant === 'lubie') absents.push('lubie');
    }
    // Une respiration, et les boutons du haut ont le temps d'être touchés.
    if (bilan && demande === null) await attendre(260);
  }
  barre.remove();
  entrerRefuge();
  dire(piocher('assez', donnees.echanges.assez));
}

/* ------------------------- Ce qu'elle n'a pas oublié ------------------------- */

/** « Contrôle de maths demain » : elle en parle le jour même, puis après. */
export async function rappeler() {
  const r = V.rappelRendezVous(partie.etat, donnees.ecoute.evenements, donnees.ecoute.rappels);
  if (!r) return;
  partie.etat = r.etat;
  partie.garder();
  await jouerDiscussion(r.discussion, { enregistrer: false });
  entrerRefuge();
}

/* ---------------------------- Répondre à une pensée --------------------------- */

/** Trois façons de réagir, prises au hasard, pour une pensée qui n'a pas de suite à elle. */
function reactions() {
  const toutes = Object.entries(donnees.echanges.reactions);
  const trois = [];
  while (trois.length < 3) trois.push(...toutes.splice(Math.floor(Math.random() * toutes.length), 1));
  return { choix: Object.fromEntries(trois.map(([mot, l]) => [mot, [texteEntier(piocher(`reaction.${mot}`, l))]])) };
}

/** On a touché ce qu'elle pensait tout haut. « discussion » : un souvenir de vous deux, déjà prêt. */
export async function repondrePensee(pensee, discussion = null) {
  if (app.mode !== 'libre' || app.feuille) return;
  son.valider();
  parole.interrompre();
  partie.modifier((e) => V.noterMoment(e, 'reponse'));
  await jouerDiscussion(discussion ?? { id: 'pensee', debut: [texteEntier(pensee), ...(pensee.suite ?? [reactions()])] }, { enregistrer: false });
  entrerRefuge();
}

// « Parler » : ce qui lui trotte en tête, « Causer » pour le plaisir, et dire comment on va.
import * as V from '../core/index.js';
import { app, contexteDuJour } from './app.js';
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { son } from './son.js';
import { parole } from './parole.js';
import { el, montrer, disposer } from './ecran.js';
import { h, typo } from './outils.js';
import { entrerRefuge } from './refuge.js';
import { jouerDiscussion } from './discussion.js';
import { demanderArrivee } from './presence.js';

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
    h('div.deux', {},
      h('button.verre', { 'data-cle': 'causer', onclick: prendre(ouvrirCauserie) }, 'Causer'),
      h('button.verre', { 'data-cle': 'arrive', onclick: prendre(demanderArrivee) }, 'Dire où j’en suis')),
    h('button.verre.discret', { onclick: fermer }, 'Plus tard'),
  ]);
}

/** « Causer » : on choisit de quoi, elle répond, et on peut enchaîner sans fin. */
export function ouvrirCauserie() {
  ouvrirBulles('.causer', (prendre, fermer) => [
    h('div.surtitre', {}, 'Causer, pour le plaisir'),
    ...V.CATEGORIES.map((c) => h('button.verre.pensee', { style: `--teinte:${c.teinte}`, onclick: prendre(() => causer(c.cle)) }, typo(c.nom))),
    h('button.verre.pensee', { 'data-cle': 'hasard', onclick: prendre(() => causer(V.CATEGORIES[Math.floor(Math.random() * V.CATEGORIES.length)].cle)) }, 'Au hasard'),
    h('button.verre.discret', { onclick: fermer }, 'Assez causé'),
  ]);
}

async function causer(categorie) {
  const { etat, discussion } = V.composer(partie.etat, categorie, donnees.causerie);
  partie.etat = etat;
  partie.garder();
  await jouerDiscussion(discussion, { enregistrer: false });
  ouvrirCauserie();
}

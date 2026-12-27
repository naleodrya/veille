// L'écran « Causer » : on choisit de quoi, elle répond, et on peut enchaîner sans fin.
import * as V from '../core/index.js';
import { app } from './app.js';
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { son } from './son.js';
import { parole } from './parole.js';
import { el, montrer, disposer } from './ecran.js';
import { h, typo } from './outils.js';
import { entrerRefuge } from './refuge.js';
import { jouerDiscussion } from './discussion.js';

export function ouvrirCauserie() {
  app.mode = 'choix';
  app.gestes = { bas: () => {}, bouge: () => {}, haut: () => fermer() };
  son.ouvrir();
  parole.effacer();
  montrer({ entete: true });
  disposer(app.scene, 'choix');
  app.scene.fixer(0, -0.3);
  app.scene.ressentir('curiosite', Infinity);

  const zone = h('div.pensees.causer', {},
    h('div.surtitre', {}, 'Causer, pour le plaisir'),
    V.CATEGORIES.map((c) => h('button.verre.pensee', { style: `--teinte:${c.teinte}`, onclick: () => choisir(c.cle) }, typo(c.nom))),
    h('button.verre.discret', { onclick: () => fermer() }, 'Assez causé'));
  el.app.append(zone);

  let choisi = false;
  function fermer() {
    if (choisi) return;
    choisi = true;
    son.fermer();
    zone.remove();
    app.scene.ressentir(null);
    entrerRefuge();
  }
  async function choisir(categorie) {
    if (choisi) return;
    choisi = true;
    son.valider();
    app.scene.onde();
    zone.remove();
    const { etat, discussion } = V.composer(partie.etat, categorie, donnees.causerie);
    partie.etat = etat;
    partie.garder();
    await jouerDiscussion(discussion, { enregistrer: false });
    ouvrirCauserie();
  }
}

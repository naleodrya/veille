// Ce qu'elle porte et la forme qu'elle a. L'état dit quoi, la scène le montre.
import { app } from './app.js';
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import './rendu/objets.js';

let teinteVue = 'origine';

/** Applique une tenue à la scène. Sans argument : la sienne. */
export function habiller(tenue = partie.etat.tenue, net = false) {
  const { scene } = app;
  const { boutique } = donnees;
  const trouver = (rayon) => boutique[rayon].find((o) => o.id === tenue[rayon]) ?? boutique[rayon][0];
  const teinte = trouver('teintes');
  if (teinte.id !== teinteVue) {
    teinteVue = teinte.id;
    scene.teinter(teinte.prix ? teinte.couleurs : null);
  }
  scene.styleYeux = trouver('regards').style;
  scene.compagnon = trouver('orbites').id;
  scene.decorer(trouver('decors').id, net);
  scene.incarner(partie.etat.formes.actuelle, net);
}

/** Quand elle se souvient, elle ferme les yeux et devient la chose. Sans argument : elle redevient elle-même. */
export function devenir(objet = null, net = false) {
  const { scene } = app;
  scene.yeuxOuvertsCible = objet ? 0 : 1;
  scene.compagnonVisible = !objet;
  if (!objet) scene.brouillage = 0;
  scene.imposerForme(objet ? `objet-${objet}` : null);
  if (net) scene.figer();
}

// « Ses formes » : celles qu'elle a prises, celles qui restent, et ce que demande la prochaine.
import * as V from '../core/index.js';
import { app, dire } from './app.js';
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { son } from './son.js';
import { h, typo } from './outils.js';
import { ouvrirFeuille } from './feuilles.js';
import { habiller } from './tenue.js';
import { jouerMue } from './mue.js';
import { dessinerForme } from './rendu/apercu.js';

export const formeActuelle = () => donnees.formes.find((f) => f.id === partie.etat.formes.actuelle) ?? donnees.formes[0];
export const formesVues = () => donnees.formes.filter((f) => partie.etat.formes.vues[f.id]).length;
export const mueEnVue = () => V.mueEnVue(partie.etat, partie.maintenant, donnees.formes);

export function portrait(id, options) {
  const toile = document.createElement('canvas');
  dessinerForme(toile, id, options);
  return toile;
}

const mesure = (nom, a, b, suffixe = '') => h('div.mesure', {}, h('span', {}, nom),
  h('div.barre', { style: '--teinte:var(--cyan)' }, h('i', { style: `width:${Math.min(100, (a / b) * 100)}%` })),
  h('span', {}, h('b', {}, String(Math.min(a, b))), typo(` / ${b}${suffixe}`)));

/** Ce qui l'attend : une métamorphose prête, ou ce qui manque encore. */
function suite(fermer) {
  const e = partie.etat;
  const prete = mueEnVue();
  if (prete) {
    return [h('p', {}, typo('Elle est prête à changer.')),
      // Une scène ne démarre que depuis le refuge.
      app.mode === 'libre' ? h('button.verre.plein.large', { onclick: () => { fermer(); jouerMue(prete); } }, 'Changer avec elle') : null];
  }
  const prochaine = V.prochaineMue(e, donnees.formes);
  if (!prochaine) return [h('p', {}, typo(formesVues() < donnees.formes.length ? 'Elle a pris toutes les formes qu’on lui connaissait. Reste les autres.' : 'Elle les a toutes prises. Choisis celle que tu préfères.'))];
  return [
    h('p', {}, typo('Elle change en vivant avec toi, selon ce que vous faites le plus. Prochaine métamorphose :')),
    mesure('Jours', V.jourDepuisArrivee(e, partie.maintenant), prochaine.jour), mesure('Lien', Math.floor(e.jauges.lien), prochaine.lien, ' %'),
  ];
}

export function ouvrirFormes() {
  const e = partie.etat;
  const { contenu, fermer } = ouvrirFeuille('Ses formes', { grande: true });
  const proche = V.jourDepuisArrivee(e, partie.maintenant) > 1 ? V.tendance(e, donnees.formes) : null;
  contenu.append(
    h('div.prochaine', {}, suite(fermer)),
    h('div.groupe.surtitre', { style: 'margin:4px 0 12px' }, typo(`${formesVues()} sur ${donnees.formes.length}`)),
    h('div.formes', {}, donnees.formes.map((f, i) => {
      const connue = Boolean(e.formes.vues[f.id]);
      const actuelle = e.formes.actuelle === f.id;
      const mystere = f.secret && !connue;
      return h(`${connue ? 'button' : 'div'}.forme${connue ? '' : '.inconnue'}${actuelle ? '.actuelle' : ''}`, {
        'data-id': f.id,
        style: `animation-delay:${Math.min(i, 7) * 45}ms`,
        onclick: connue && !actuelle ? () => reprendre(f) : null,
      },
      h('div.portrait', {}, mystere ? h('span', {}, '?') : portrait(f.id, { taille: 108, ombre: !connue })),
      h('strong', {}, connue ? f.nom : '? ? ?'),
      h('small', {}, typo(connue ? f.texte : f.indice)),
      actuelle ? h('em', {}, 'Sa forme actuelle') : connue ? h('em', {}, 'Reprendre') : f === proche ? h('em', {}, 'Elle s’en approche') : null);
    })));
}

/** Elle reprend une forme déjà vécue : le panneau se ferme pour la voir faire. */
function reprendre(f) {
  son.valider();
  partie.agir((e) => V.reprendreForme(e, f.id));
  app.feuille?.fermer();
  setTimeout(() => {
    habiller();
    app.scene.geste('ondes');
    app.scene.gerbe(app.scene.place.cx, app.scene.place.cy, 50, [0.6, 0.9, 1], 0.9);
    if (app.mode === 'libre') dire('mue.reprise');
  }, 320);
}

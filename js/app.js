// Ce que les écrans partagent.
import * as V from '../core/index.js';
import { donnees } from './donnees.js';
import { partie } from './partie.js';
import { parole } from './parole.js';
import { resteALire, auCalme, enAccueil } from './regie.js';

export const app = {
  scene: null,
  mode: 'demarrage',
  gestes: null,       // { bas, bouge, haut } : ce que fait le doigt sur la scène
  surImage: null,     // appelé à chaque image par le mode en cours
  feuille: null,
  toi: {},            // comment le joueur a dit qu'il arrivait : { arrive, lourds }
  reglages: { arrivee: true, son: true, silencieux: true, ambiance: true, calme: false, volume: 1, nappe: 'douce', texte: 'normal' },
};

/** Ce que les textes peuvent savoir du moment, en plus de la partie. « toi » : voir presence.js. */
export const contexteDuJour = () => ({ absence: partie.retour?.heures, ...app.toi });

/** Pioche une réplique dans data/repliques.json. Chemin : "soins.recharge.parfait". */
export function replique(chemin) {
  let liste = donnees.repliques;
  for (const cle of chemin.split('.')) liste = liste?.[cle];
  return Array.isArray(liste) ? piocher(chemin, liste) : null;
}

/** Pioche dans une liste, en évitant ce qui a été dit dernièrement, même il y a plusieurs jours. */
export function piocher(chemin, liste) {
  const c = V.contexte(partie.etat, partie.maintenant, contexteDuJour());
  const r = V.piocherReplique(liste, c, Math.random(), V.ditesDe(partie.etat, chemin));
  // Rangé dans la partie sans rien déclencher : la prochaine sauvegarde l'emporte.
  if (r) V.noterDite(partie.etat, chemin, r.texte, liste.length);
  return r;
}

let attente = 0;
/**
 * Dit une réplique, puis la laisse s'effacer. Chemin, réplique déjà piochée, ou fonction qui la donne au dernier moment.
 * Une phrase encore en train d'être lue n'est jamais coupée : celle-ci attend son tour, et la dernière demandée l'emporte.
 *   patience : combien de ms attendre au plus ; au-delà, elle se tait. 0 pour les petites réactions au doigt.
 * Renvoie faux si elle n'a pas pu la dire jusqu'au bout.
 */
export async function dire(chemin, { patience = Infinity, ...options } = {}) {
  let reste = resteALire();
  if (reste > patience) return false;
  const ici = ++attente;
  if (reste > 0) {
    const { mode } = app;
    const { prise } = parole;
    // Si quelqu'un d'autre a parlé entre-temps, ce n'est plus son tour : elle se tait, sans effacer la phrase de l'autre.
    const depasse = () => ici !== attente || app.mode !== mode || app.feuille || parole.prise !== prise;
    while (reste > 0) {
      await new Promise((r) => { setTimeout(r, reste); });
      if (depasse()) return false;
      reste = resteALire();
    }
    // Entre les deux, un battement de vide : on voit que c'est une autre phrase.
    parole.effacer();
    await new Promise((r) => { setTimeout(r, 420); });
    if (depasse()) return false;
  }
  const r = typeof chemin === 'function' ? chemin() : typeof chemin === 'string' ? replique(chemin) : chemin;
  if (!r) return true;
  return parole.dire(r.texte, { emotion: r.emotion, attendre: 1700 + r.texte.length * 42, ...options });
}

/** Ce qui vient d'elle-même : seulement après un vrai silence. Sinon, elle garde ça pour elle, et renvoie faux. */
export function confier(chemin, silence, options = {}) {
  if (enAccueil() || !auCalme(silence)) return Promise.resolve(false);
  return dire(chemin, options);
}

export const distance = (x, y) => {
  const { cx, cy, R } = app.scene.place;
  return Math.hypot(x - cx, y - cy) / R;
};

// Ce que les écrans partagent.
import * as V from '../core/index.js';
import { donnees } from './donnees.js';
import { partie } from './partie.js';
import { parole } from './parole.js';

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

/** Dit une réplique, puis la laisse s'effacer. Chemin, ou réplique déjà piochée. */
export function dire(chemin, options = {}) {
  const r = typeof chemin === 'string' ? replique(chemin) : chemin;
  if (!r) return Promise.resolve(true);
  return parole.dire(r.texte, { emotion: r.emotion, attendre: 1700 + r.texte.length * 42, ...options });
}

export const distance = (x, y) => {
  const { cx, cy, R } = app.scene.place;
  return Math.hypot(x - cx, y - cy) / R;
};

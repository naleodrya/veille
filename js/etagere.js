// L'étagère : jusqu'à quatre trouvailles exposées près d'elle. On en touche une, elle en parle.
import * as V from '../core/index.js';
import { app, dire, replique } from './app.js';
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { son } from './son.js';
import { el, message } from './ecran.js';
import { h } from './outils.js';
import { occupee } from './vie.js';

// Un dessin au trait par objet, sur une grille de 24.
const TRAITS = {
  bouton: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16M9.5 10h.1M14.5 10h.1M9.500 14h.1M14.500 14h.1',
  trombone: 'M8 7v9a4 4 0 0 0 8 0V6a3 3 0 0 0-6 0v9a1.500 1.500 0 0 0 3 0V8',
  miette: 'M7 13l3-5l5 2l2 5l-6 2zM18 7h.1M6 7h.1',
  ticket: 'M7 3h10v18l-2-1.500L13 21l-2-1.500L9 21l-2-1.500zM10 8h4M10 12h4',
  piece: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16M14 9.500a3 3 0 1 0 0 5M8.500 12h4',
  bouchon: 'M8 6h8l1 12H7zM10 9v6M14 9v6',
  plume: 'M5 20c2-8 7-15 14-16c0 7-5 13-12 13M5 20l8-9',
  gomme: 'M4 14l8-8l7 7l-6 6H9zM8.500 9.500l7 7',
  elastique: 'M6 9c4-6 14-2 12 4s-12 9-13 3s5-1 1-7',
  pince: 'M9 3l3 9l3-9M12 12v9M9 14h6',
  grain: 'M12 5c6 2 6 12 0 14c-6-2-6-12 0-14M12 8v8',
  point: 'M12 10a2 2 0 1 0 0 4a2 2 0 1 0 0-4',
  bille: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16M8 10c2-4 8-2 6 2s-4 3-6 6',
  ficelle: 'M4 17c5 3 9-2 6-6s1-8 5-5s-1 9 5 10',
  confetti: 'M6 6l3 2M16 4l-1 4M18 13l-4 1M7 15l2-3M11 19l3-1M5 11h.1',
  capsule: 'M12 5l2 2l3-1v3l2 3l-2 3v3l-3-1l-2 2l-2-2l-3 1v-3l-2-3l2-3V6l3 1z',
  timbre: 'M5 5h14v14H5zM8 15l3-4l2 2l3-4M5 9h-1M5 13h-1M19 9h1M19 13h1',
  pepin: 'M12 4c4 4 5 9 3 13s-6 3-7 0s0-9 4-13',
  vis: 'M7 5h10v3H7zM10 8v10l2 3l2-3V8M10 12l4-1M10 16l4-1',
  craie: 'M5 17L16 6l3 3L8 20zM14 8l3 3',
  clef: 'M8 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8M12 12h9M18 12v4M21 12v3',
  de: 'M5 5h14v14H5zM9 9h.1M15 15h.1M12 12h.1',
  boussole: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M15 9l-2 4l-4 2l2-4z',
  coquillage: 'M12 20L4 10c2-8 14-8 16 0zM12 20V5M12 20L8 6M12 20l4-14',
  loupe: 'M10 4a6 6 0 1 0 0 12a6 6 0 1 0 0-12M14.500 14.500L20 20',
  marron: 'M12 5c8 2 9 14 0 14S4 7 12 5M8 16c2-2 6-2 8 0',
  grelot: 'M12 7a7 7 0 1 0 0 14a7 7 0 1 0 0-14M5 14h14M12 7V4M12 17v4',
  jeton: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8',
  marque: 'M8 3h8v18l-4-4l-4 4z',
  sablier: 'M6 3h12M6 21h12M7 3c0 6 10 8 10 18M17 3c0 6-10 8-10 18',
  lanterne: 'M9 6h6l2 3v7l-2 3H9l-2-3V9zM12 3v3M12 10v5',
  origami: 'M3 15l9-9l2 7l7-6l-5 12H9zM12 6l-3 13',
  lune: 'M15 4a8 8 0 1 0 5 12a7 7 0 0 1-5-12',
  etoile: 'M12 3l2.500 6.500L21 12l-6.500 2.500L12 21l-2.500-6.500L3 12l6.500-2.500z',
  aurore: 'M4 17c3-12 5 4 8-6s5 2 8-6M4 21c4-8 7 2 16-9',
  silence: 'M5 12h4M15 12h4M12 12h.1',
  arcenciel: 'M3 18a9 9 0 0 1 18 0M6.500 18a5.500 5.500 0 0 1 11 0M10 18a2 2 0 0 1 4 0',
  meteorite: 'M9 11a5 5 0 1 0 4 9a5 5 0 0 0-4-9M13 10l6-6M15 14l5-4M10 8l3-4',
};

export const dessin = (id) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${TRAITS[id] ?? TRAITS.etoile}"/></svg>`;

let vu = '';

/** Pose les objets exposés autour du socle. À rappeler quand la place ou le choix change. */
export function remplirEtagere() {
  const cle = partie.etat.etagere.join();
  if (cle === vu) return;
  vu = cle;
  // En arc devant le socle : au-dessus, les jauges et les invitations ; plus bas, les boutons.
  const places = [[-108, 94], [108, 94], [-38, 112], [38, 112]];
  el.etagere.replaceChildren(...partie.etat.etagere.map((id, i) => {
    const objet = donnees.trouvailles.find((o) => o.id === id);
    if (!objet) return null;
    const [dx, dy] = places[i];
    return h('button.expose', {
      'aria-label': objet.nom,
      style: `left:calc(50% + ${dx}px);top:calc(var(--sol-refuge) + ${dy}px);animation-delay:${-i * 1.3}s`,
      html: dessin(id),
      onclick: (ev) => {
        if (app.mode !== 'libre' || app.feuille) return;
        occupee();
        son.poc();
        const place = ev.currentTarget.getBoundingClientRect();
        app.scene.regarder(place.x + 22, place.y + 22);
        setTimeout(() => { if (app.mode === 'libre') app.scene.regarder(null); }, 2200);
        const redites = [objet.texte, ...(objet.encore ?? []).map((x) => V.lireLigne(x).texte)];
        dire({ texte: redites[Math.floor(Math.random() * redites.length)], emotion: 'curiosite' });
      },
    });
  }).filter(Boolean));
}

/** Depuis le carnet. */
export function basculerExposition(id) {
  const r = V.exposer(partie.etat, id);
  if (r.expose === null) {
    message('L’étagère est pleine : range d’abord un objet.');
    son.refuser();
    return;
  }
  partie.etat = r.etat;
  partie.garder();
  son.valider();
  if (r.expose) message(replique('etagere.pose').texte, 2400);
}

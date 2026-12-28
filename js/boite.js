// La boîte à musique : sept lames, seize notes au plus. Elle apprend l'air et le chante.
import * as V from '../core/index.js';
import { app, dire } from './app.js';
import { partie } from './partie.js';
import { son } from './son.js';
import { ouvrirFeuille } from './feuilles.js';
import { h, typo } from './outils.js';

const TEINTES = ['#ff6fae', '#ff9f5a', '#ffd95a', '#8dff9a', '#5be3ff', '#6f9bff', '#c48bff'];
let lectures = [];

export function arreterMelodie() {
  lectures.forEach(clearTimeout);
  lectures = [];
}

/** Joue un air ; elle bouge un peu à chaque note. */
export function jouerMelodie(notes, force = 1, surNote) {
  arreterMelodie();
  let quand = 0;
  notes.forEach(([n, attente], i) => {
    lectures.push(setTimeout(() => {
      son.lame(n, force);
      surNote?.(i);
      const { cx, cy, R } = app.scene.place;
      const a = (n / 6) * Math.PI + Math.PI;
      app.scene.gerbe(cx + Math.cos(a) * R * 1.4, cy + Math.sin(a) * R * 1.4, 7, couleur(n), 0.35);
      app.scene.sursaut(0.14);
    }, quand));
    quand += attente;
  });
}

const couleur = (n) => [1, 3, 5].map((i) => parseInt(TEINTES[n].slice(i, i + 2), 16) / 255);

export function ouvrirBoite() {
  const { contenu } = ouvrirFeuille('Boîte à musique', { classe: '.boite' });
  let notes = partie.etat.melodie.map((x) => [...x]);
  let dernier = 0;

  const portee = h('div.portee', { 'aria-label': 'Les notes de ton air' });
  const montrer = (actif = -1) => portee.replaceChildren(...(notes.length
    ? notes.map(([n], i) => h(`i${i === actif ? '.joue' : ''}`, { style: `--teinte:${TEINTES[n]};--haut:${6 - n}` }))
    : [h('p', {}, typo('Touche les lames pour composer un air.'))]));

  const toucher = (n) => {
    const t = performance.now();
    // L'attente entre deux notes garde ton rythme.
    if (notes.length && dernier) notes[notes.length - 1][1] = Math.min(900, Math.max(120, t - dernier));
    dernier = t;
    if (notes.length >= 16) notes = [];
    notes.push([n, 320]);
    son.reveiller();
    son.lame(n);
    app.scene.sursaut(0.14);
    app.scene.ressentir('ecoute', 2);
    montrer(notes.length - 1);
  };

  contenu.append(
    portee,
    h('div.lames', {}, TEINTES.map((teinte, n) => h('button.lame', {
      style: `--teinte:${teinte};--rang:${n}`,
      'aria-label': `Lame ${n + 1}`,
      onpointerdown: () => toucher(n),
    }))),
    h('div.boite-boutons', {},
      h('button.verre.discret', { onclick: () => { arreterMelodie(); notes = []; dernier = 0; montrer(); } }, 'Effacer'),
      h('button.verre', { onclick: () => { dernier = 0; jouerMelodie(notes, 1, montrer); } }, 'Écouter'),
      h('button.verre.plein', {
        onclick: () => {
          if (!notes.length) return;
          partie.etat = V.garderMelodie(partie.etat, notes);
          partie.garder();
          app.feuille?.fermer();
          app.scene.ressentir('joie', 4);
          jouerMelodie(partie.etat.melodie);
          dire('melodie.gardee', { emotion: 'joie' });
        },
      }, 'La garder')),
  );
  montrer();
}

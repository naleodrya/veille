// La pièce vit : la saison qui tombe doucement, les jours de fête, et un petit visiteur de passage.
import * as V from '../core/index.js';
import { app, dire } from './app.js';
import { partie } from './partie.js';
import { son } from './son.js';
import { mesures, message } from './ecran.js';
import { NEON } from './rendu/scene.js';
import { tempsLa } from './temps.js';

const AIRS = {
  hiver: { n: 26, v: 20, l: 1, couleurs: [[0.75, 0.88, 1], [1, 1, 1]] },
  printemps: { n: 16, v: 17, l: 2.2, couleurs: [[1, 0.6, 0.8], [1, 0.82, 0.9]] },
  ete: { n: 14, v: -6, l: 1, couleurs: [[0.85, 1, 0.45], [1, 0.9, 0.4]] },
  automne: { n: 15, v: 24, l: 2.4, couleurs: [[1, 0.62, 0.22], [0.9, 0.36, 0.18]] },
  anniversaire: { n: 22, v: 34, l: 2.4, couleurs: [[1, 0.45, 0.7], [0.4, 0.9, 1], [1, 0.85, 0.35], [0.65, 0.55, 1]] },
};

let t = 0;
let saison = 'hiver';
let fete = null;
let aRevoir = 0;
let visiteur = null;
let prochain = 0;

const entre = (a, b) => a + Math.random() * (b - a);

function pluie(air, force) {
  const { scene } = app;
  const { l, h, haut } = mesures;
  const { cx, cy, R } = scene.place;
  const n = app.reglages.calme ? Math.ceil(air.n / 3) : air.n;
  const hauteur = h - haut;
  for (let i = 0; i < n; i++) {
    const a = (i * 0.61803) % 1;
    const b = (i * 0.75488 + 0.13) % 1;
    const fond = 0.45 + 0.55 * ((i * 0.2717) % 1);
    const x = a * l + Math.sin(t * 0.5 + i * 1.7) * 14 * fond;
    const y = haut + ((((b * hauteur + t * air.v * fond) % hauteur) + hauteur) % hauteur);
    // Rien de brillant devant son visage.
    if (Math.hypot(x - cx, y - cy) < R * 1.35) continue;
    const q = 1 + fond * 1.6;
    const clignote = air.v < 0 ? Math.max(0, Math.sin(t * 1.3 + i * 2.3)) : 1;
    scene.neon(NEON.disque, x, y, q * air.l, q, air.couleurs[i % air.couleurs.length], (0.2 + fond * 0.28) * force * clignote,
      air.l > 1 ? { rot: t * 0.8 * fond + i } : {});
  }
}

function guirlande(force) {
  const { scene } = app;
  const { l, haut } = mesures;
  const teintes = [[1, 0.35, 0.35], [1, 0.8, 0.3], [0.35, 1, 0.6], [0.4, 0.7, 1]];
  const y0 = haut + (app.mode === 'studio' ? 26 : 62);
  for (let i = 0; i <= 16; i++) {
    const k = i / 16;
    const x = 8 + k * (l - 16);
    if (app.mode !== 'studio' && Math.abs(x - l / 2) < 28) continue; // la place du mot « Lien »
    const y = y0 + Math.abs(Math.sin(k * Math.PI * 3)) * 16;
    const i2 = (0.45 + 0.35 * Math.sin(t * 2.2 + i * 1.9)) * force;
    scene.neon(NEON.halo, x, y, 11, 11, teintes[i % 4], i2 * 0.35);
    scene.neon(NEON.disque, x, y, 2.6, 2.6, teintes[i % 4], i2);
  }
}

function citrouilles(force) {
  const { scene } = app;
  const { l, h } = mesures;
  for (let i = 0; i < 4; i++) {
    const x = [30, l - 34, 62, l - 66][i] + Math.sin(t * 0.6 + i) * 6;
    const y = h * [0.62, 0.66, 0.72, 0.58][i] + Math.sin(t * 0.9 + i * 2) * 9;
    scene.neon(NEON.halo, x, y, 20, 20, [1, 0.5, 0.1], 0.3 * force);
    scene.neon(NEON.disque, x, y, 4.5, 4, [1, 0.6, 0.15], 0.6 * force);
  }
}

function passer(dt) {
  const { scene } = app;
  if (app.mode !== 'libre' || app.feuille) {
    if (visiteur) finir();
    return;
  }
  const maintenant = performance.now();
  if (!visiteur) {
    prochain ||= maintenant + entre(35, 80) * 1000;
    if (maintenant < prochain) return;
    const { cy, R } = scene.place;
    const haute = Math.random() < 0.5;
    visiteur = { age: 0, sens: Math.random() < 0.5 ? 1 : -1, y0: cy + (haute ? entre(-1.65, -1.45) : entre(1.3, 1.6)) * R, x: -40, y: 0 };
  }
  const v = visiteur;
  v.age += dt;
  const k = v.age / 10;
  if (k >= 1) {
    finir();
    return;
  }
  v.x = v.sens > 0 ? -20 + k * (mesures.l + 40) : mesures.l + 20 - k * (mesures.l + 40);
  v.y = v.y0 + Math.sin(k * 11) * 28;
  const bat = 1 + Math.sin(t * 9) * 0.18;
  scene.neon(NEON.halo, v.x, v.y, 26 * bat, 26 * bat, [1, 0.82, 0.4], 0.55);
  scene.neon(NEON.disque, v.x, v.y, 4.5 * bat, 4.5 * bat, [1, 0.94, 0.75], 1);
  for (let i = 1; i < 5; i++) {
    scene.neon(NEON.disque, v.x - v.sens * i * 9, v.y0 + Math.sin((k - i * 0.008) * 11) * 28, 2.4, 2.4, [1, 0.8, 0.4], 0.5 - i * 0.1);
  }
  if (!app.doigtPose) scene.regarder(v.x, v.y);
}

function finir() {
  visiteur = null;
  prochain = performance.now() + entre(100, 240) * 1000;
  app.scene.regarder(null);
}

/** Le doigt a touché l'écran : le visiteur était-il là ? */
export function toucherVisiteur(x, y) {
  if (!visiteur || Math.hypot(x - visiteur.x, y - visiteur.y) > 46) return false;
  const { scene } = app;
  const { x: vx, y: vy } = visiteur;
  finir();
  const r = partie.agir(V.attraperVisiteur);
  scene.gerbe(vx, vy, 34, [1, 0.85, 0.45], 0.9);
  scene.ressentir('emerveillement', 1.8);
  son.etincelle(Math.floor(Math.random() * 8));
  son.bonus();
  if (r.eclats) message(`**+${r.eclats} éclats**`, 1600);
  dire('visiteur.attrape', { emotion: 'joie' });
  return true;
}

export function dessinerMonde(dt) {
  if (!partie.etat?.arriveeFinie || !['libre', 'studio', 'sommeil'].includes(app.mode)) {
    visiteur = null;
    return;
  }
  t += dt;
  if (performance.now() >= aRevoir) {
    const c = V.contexte(partie.etat, partie.maintenant);
    saison = V.saisonDe(c.date);
    fete = V.feteDe(c.date, c.jour);
    aRevoir = performance.now() + 15000;
  }
  const force = app.mode === 'sommeil' ? 0.45 : 1;
  // Quand il fait quelque chose de particulier chez elle, la saison se fait discrète.
  if (!tempsLa()) pluie(AIRS[saison], force);
  if (fete === 'anniversaire') pluie(AIRS.anniversaire, force);
  if (fete === 'lumieres') guirlande(force);
  if (fete === 'citrouilles') citrouilles(force);
  passer(dt);
}

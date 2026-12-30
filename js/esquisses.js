// Des dessins au trait, dans une boîte de 0 à 100. Les mêmes servent aux devinettes, à la vitre et aux chantiers.
//   "x,y x,y …"        une ligne brisée
//   "o x,y r"          un rond
//   "a x,y r de à"     un arc, en degrés (0 à droite, 90 en bas)
import { NEON } from './rendu/scene.js';

const faits = new Map();

/** Une écriture → une suite de points. */
export function points(ecrit) {
  if (Array.isArray(ecrit)) return ecrit;
  if (faits.has(ecrit)) return faits.get(ecrit);
  const mots = ecrit.split(' ');
  let p;
  if (mots[0] === 'o' || mots[0] === 'a') {
    const [cx, cy] = mots[1].split(',').map(Number);
    const r = Number(mots[2]);
    const [de, a] = mots[0] === 'o' ? [-90, 270] : [Number(mots[3]), Number(mots[4])];
    const n = Math.max(6, Math.round((Math.sqrt(r) * 4 * Math.abs(a - de)) / 360));
    p = Array.from({ length: n + 1 }, (_, i) => {
      const v = ((de + ((a - de) * i) / n) * Math.PI) / 180;
      return [cx + Math.cos(v) * r, cy + Math.sin(v) * r];
    });
  } else p = mots.map((m) => m.split(',').map(Number));
  faits.set(ecrit, p);
  return p;
}

const longueur = (p) => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);

/** Dessine en lumière. boite : { x, y, c } ; k : la part déjà tracée, de 0 à 1. */
export function tracer(scene, traits, boite, { k = 1, couleur = [0.7, 0.93, 1], i = 0.85, ep = 2 } = {}) {
  const e = boite.c / 100;
  const listes = traits.map(points);
  let reste = k >= 1 ? Infinity : k * listes.reduce((s, p) => s + longueur(p), 0);
  let bout = null;
  for (const p of listes) {
    for (let n = 1; n < p.length && reste > 0; n++) {
      const [a, b] = [p[n - 1], p[n]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 0.01;
      const part = Math.min(1, reste / l);
      reste -= l;
      bout = [boite.x + (a[0] + (b[0] - a[0]) * part) * e, boite.y + (a[1] + (b[1] - a[1]) * part) * e];
      scene.trait(boite.x + a[0] * e, boite.y + a[1] * e, bout[0], bout[1], ep, couleur, i);
    }
  }
  if (k < 1 && bout) scene.neon(NEON.halo, bout[0], bout[1], 16, 16, couleur, 0.8);
  return bout;
}

const NS = 'http://www.w3.org/2000/svg';
/** Le même dessin, en image pour les panneaux. couches : [{ traits, couleur, neuf }]. */
export function image(couches, { taille = 120, ep = 2.4 } = {}) {
  const svg = document.createElementNS(NS, 'svg');
  for (const [k, v] of Object.entries({ viewBox: '-4 -4 108 108', width: taille, height: taille, class: 'esquisse', 'aria-hidden': 'true' })) svg.setAttribute(k, v);
  for (const { traits, couleur = '#bfeaff', neuf = false, attente = false } of couches) {
    for (const t of traits) {
      const l = document.createElementNS(NS, 'polyline');
      const p = points(t);
      l.setAttribute('points', p.map((q) => q.map((v) => Math.round(v * 10) / 10).join(',')).join(' '));
      l.setAttribute('style', `fill:none;stroke:${couleur};stroke-width:${ep};stroke-linecap:round;stroke-linejoin:round;${neuf ? `--long:${Math.ceil(longueur(p))}` : ''}`);
      if (neuf) l.setAttribute('class', 'neuf');
      if (attente) l.setAttribute('class', 'attente');
      svg.append(l);
    }
  }
  return svg;
}

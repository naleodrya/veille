// Le temps qu'il fait chez elle : un par jour, tous différents. Chacun se dessine en lumière autour d'elle et répond au doigt.
//
// Un temps : { creer(m) → ce qu'il garde, dessiner(s, dt, t, f, m, doigt), toucher(s, x, y, m) }.
// m : les mesures de l'écran et sa place ; f : la force de l'image (elle monte à l'arrivée, baisse derrière un autre écran).
import * as V from '../core/index.js';
import { app, dire, piocher } from './app.js';
import { auCalme, SILENCES } from './regie.js';
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { son } from './son.js';
import { mesures } from './ecran.js';
import { NEON } from './rendu/scene.js';
import { borner } from './outils.js';

const TAU = Math.PI * 2;
const BLEU = [0.55, 0.85, 1];
const BLANC = [0.9, 0.97, 1];
const OR = [1, 0.84, 0.45];
const TEINTES = [[1, 0.45, 0.72], [0.4, 0.9, 1], [1, 0.85, 0.4], [0.6, 0.55, 1], [0.4, 1, 0.7]];
const alea = (i, k = 0) => ((i * [0.61803, 0.75488, 0.2717, 0.4142][k]) + 0.137 * k + 0.05) % 1;
const serie = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const entre = (a, b) => a + Math.random() * (b - a);

/** Rien de brillant devant son visage. */
const devantElle = (x, y, marge = 1.45) => {
  const { cx, cy, R } = app.scene.place;
  return Math.hypot(x - cx, y - cy) < R * marge;
};
function neon(genre, x, y, l, h, c, i, o) {
  if (!devantElle(x, y)) app.scene.neon(genre, x, y, l, h, c, i, o);
}
/** Un trait coupé là où il passerait devant elle. */
function trait(x1, y1, x2, y2, ep, c, i) {
  if (!devantElle((x1 + x2) / 2, (y1 + y2) / 2) && !devantElle(x1, y1) && !devantElle(x2, y2)) app.scene.trait(x1, y1, x2, y2, ep, c, i);
}
const pres = (d, x, y, r) => (d ? Math.max(0, 1 - Math.hypot(d.x - x, d.y - y) / r) : 0);

export const TEMPS = {
  averse: {
    creer: ({ l, h, haut }) => ({ gouttes: serie(46, (i) => ({ x: alea(i) * l, y: haut + alea(i, 1) * (h - haut), v: 330 + alea(i, 2) * 240 })), ronds: [] }),
    dessiner(s, dt, t, f, { l, h, haut }, d) {
      for (const g of s.gouttes) {
        g.y += g.v * dt;
        // Le doigt fait parapluie.
        if (d && Math.abs(g.x - d.x) < 62 && Math.abs(g.y - (d.y - 34 + ((g.x - d.x) / 62) ** 2 * 22)) < 12) {
          s.ronds.push({ x: g.x, y: g.y, a: 0 });
          g.y = haut - 20;
          g.x = Math.random() * l;
        }
        if (g.y > h * 0.98) {
          s.ronds.push({ x: g.x, y: h * 0.965, a: 0 });
          g.y = haut - 10;
          g.x = Math.random() * l;
        }
        trait(g.x, g.y, g.x - 2, g.y + 15, 1.2, BLEU, 0.36 * f);
      }
      s.ronds = s.ronds.filter((r) => (r.a += dt * 2.6) < 1).slice(-24);
      for (const r of s.ronds) neon(NEON.disque, r.x, r.y, 3 + r.a * 13, 1 + r.a * 4, BLEU, (1 - r.a) * 0.4 * f, { e: 1 });
      if (d) neon(NEON.arc, d.x, d.y - 14, 60, 34, BLANC, 0.5 * f, { e: 1.6, p: 1.35 });
    },
    toucher: () => son.poc(),
  },

  bulles: {
    creer: ({ l, h }) => ({ bulles: serie(13, (i) => ({ x: alea(i) * l, y: alea(i, 1) * h, r: 9 + alea(i, 2) * 19, i })) }),
    dessiner(s, dt, t, f, { l, h, haut }, d) {
      for (const b of s.bulles) {
        b.y -= (13 + 260 / b.r) * dt;
        b.x += Math.sin(t * 0.9 + b.i * 2) * 9 * dt;
        const p = pres(d, b.x, b.y, 90);
        if (p) { b.x += Math.sign(b.x - d.x || 1) * p * 60 * dt; }
        if (b.y < haut - b.r) Object.assign(b, { y: h + b.r, x: Math.random() * l });
        const c = TEINTES[b.i % 5];
        neon(NEON.disque, b.x, b.y, b.r, b.r, c, 0.5 * f, { e: 1.3 });
        neon(NEON.arc, b.x, b.y, b.r * 0.7, b.r * 0.7, BLANC, 0.4 * f, { e: 1.4, p: 0.5, rot: -0.7 });
      }
    },
    toucher(s, x, y, { h }) {
      const b = s.bulles.find((u) => Math.hypot(u.x - x, u.y - y) < u.r + 20);
      if (!b) return false;
      app.scene.gerbe(b.x, b.y, 12, TEINTES[b.i % 5], 0.55);
      son.briser();
      Object.assign(b, { y: h + 30 + Math.random() * 160, r: entre(9, 28) });
      return true;
    },
  },

  brume: {
    creer: ({ l, h, haut }) => ({ nappes: serie(20, (i) => ({ x: alea(i) * l, y: haut + 70 + alea(i, 1) * (h - haut - 60), r: 46 + alea(i, 2) * 48, v: 5 + alea(i, 3) * 9, clair: 0, i })) }),
    dessiner(s, dt, t, f, { l }, d) {
      for (const n of s.nappes) {
        n.x += n.v * dt * (n.i % 2 ? 1 : -1);
        if (n.x < -n.r) n.x = l + n.r;
        if (n.x > l + n.r) n.x = -n.r;
        // Le doigt l'écarte ; elle met du temps à revenir.
        n.clair = Math.max(n.clair - dt * 0.12, pres(d, n.x, n.y, n.r * 1.7) > 0.25 ? 1 : 0);
        if (Math.hypot(n.x - app.scene.place.cx, n.y - app.scene.place.cy) < app.scene.place.R * 1.6 + n.r * 0.5) continue;
        app.scene.neon(NEON.halo, n.x, n.y, n.r * 1.7, n.r * 0.85, [0.5, 0.62, 0.86], 0.2 * f * (1 - n.clair));
      }
      if (d) neon(NEON.halo, d.x, d.y, 26, 26, BLANC, 0.3 * f);
    },
    toucher: () => { son.frole(); return true; },
  },

  etoiles: {
    creer({ l, h, haut, cy, R }) {
      const places = [];
      for (let k = 0; k < 300 && places.length < 15; k++) {
        const p = { x: entre(24, l - 24), y: entre(haut + 74, h * 0.82), i: places.length };
        const loin = places.every((q) => Math.hypot(q.x - p.x, q.y - p.y) > 58);
        if (loin && Math.hypot(p.x - l / 2, p.y - cy) > R * 1.75) places.push(p);
      }
      return { places, fil: [], figures: [] };
    },
    dessiner(s, dt, t, f, m, d) {
      s.figures = s.figures.filter((g) => (g.a += dt / 26) < 1);
      for (const g of s.figures) {
        for (let k = 1; k < g.fil.length; k++) {
          const [a, b] = [s.places[g.fil[k - 1]], s.places[g.fil[k]]];
          app.scene.trait(a.x, a.y, b.x, b.y, 1.6, OR, 0.65 * f * (1 - g.a) * (0.85 + 0.15 * Math.sin(t * 2 + k)));
        }
      }
      for (let k = 1; k < s.fil.length; k++) {
        const [a, b] = [s.places[s.fil[k - 1]], s.places[s.fil[k]]];
        app.scene.trait(a.x, a.y, b.x, b.y, 1.4, BLEU, 0.6 * f);
      }
      if (s.fil.length && d) {
        const a = s.places[s.fil.at(-1)];
        app.scene.trait(a.x, a.y, d.x, d.y, 1, BLEU, 0.35 * f);
        const p = s.places.find((q) => Math.hypot(q.x - d.x, q.y - d.y) < 24);
        if (p && p.i !== s.fil.at(-1)) TEMPS.etoiles.relier(s, p.i);
      } else if (!d && s.fil.length) s.fil = [];
      for (const p of s.places) {
        const pris = s.fil.includes(p.i);
        const b = 0.55 + 0.35 * Math.sin(t * 1.6 + p.i * 2.1);
        neon(NEON.eclat, p.x, p.y, pris ? 12 : 8, pris ? 12 : 8, pris ? OR : BLANC, (pris ? 1 : b) * f);
        neon(NEON.halo, p.x, p.y, 18, 18, pris ? OR : BLEU, 0.3 * f);
      }
    },
    relier(s, i) {
      const boucle = s.fil.indexOf(i);
      s.fil.push(i);
      son.noeud(Math.min(9, s.fil.length));
      // Refermer la figure : c'est une constellation, et elle a un nom.
      if (boucle < 0 || s.fil.length - 1 - boucle < 3) return;
      s.figures.push({ fil: s.fil.slice(boucle), a: 0 });
      s.fil = [];
      son.vague();
      joue();
      const noms = donnees.temps.find((x) => x.id === 'etoiles').noms;
      dire(V.lireLigne(`[emerveillement] Celle-là, je l'appelle ${noms[Math.floor(Math.random() * noms.length)]}.`));
    },
    toucher(s, x, y) {
      const p = s.places.find((q) => Math.hypot(q.x - x, q.y - y) < 30);
      if (!p) return false;
      s.fil = [p.i];
      son.noeud(1);
      return true;
    },
  },

  lueurs: {
    creer: ({ l, h }) => ({ vol: serie(26, (i) => ({ x: alea(i) * l, y: h * (0.55 + alea(i, 1) * 0.4), vx: 0, vy: 0, i })) }),
    dessiner(s, dt, t, f, { l, h, haut }, d) {
      for (const v of s.vol) {
        const bx = d ? d.x + Math.cos(t * 2.4 + v.i * 0.9) * (24 + (v.i % 5) * 9) : l * (0.5 + 0.46 * Math.sin(t * 0.13 + v.i * 1.9));
        const by = d ? d.y + Math.sin(t * 2.1 + v.i * 1.4) * (24 + (v.i % 4) * 9) : h * (0.62 + 0.3 * Math.sin(t * 0.17 + v.i * 2.7));
        const k = d ? 5 : 0.5;
        v.vx += ((bx - v.x) * k - v.vx * 2) * dt;
        v.vy += ((by - v.y) * k - v.vy * 2) * dt;
        v.x += v.vx * dt;
        v.y = Math.max(haut + 30, v.y + v.vy * dt);
        const b = 0.35 + 0.65 * Math.max(0, Math.sin(t * 1.7 + v.i * 1.3));
        neon(NEON.halo, v.x, v.y, 13, 13, [0.85, 1, 0.4], b * 0.45 * f);
        neon(NEON.disque, v.x, v.y, 2.2, 2.2, [0.95, 1, 0.65], b * f);
      }
    },
    toucher: (s) => { son.etincelle(s.vol.length % 7); return true; },
  },

  flocons: {
    creer: ({ l, h, haut }) => ({ tas: new Float32Array(24), flocons: serie(38, (i) => ({ x: alea(i) * l, y: haut + alea(i, 1) * (h - haut), v: 26 + alea(i, 2) * 34, i })) }),
    dessiner(s, dt, t, f, { l, h, haut }, d) {
      const pas = l / 23;
      const sol = h - 4;
      for (const n of s.flocons) {
        n.y += n.v * dt;
        n.x += Math.sin(t * 0.8 + n.i) * 12 * dt;
        const p = pres(d, n.x, n.y, 95);
        if (p) { n.x += Math.sign(n.x - d.x || 1) * p * 230 * dt; n.y -= p * 170 * dt; }
        const k = borner(Math.round(n.x / pas), 0, 23);
        if (n.y > sol - s.tas[k]) {
          s.tas[k] = Math.min(58, s.tas[k] + 1.6);
          Object.assign(n, { y: haut - 8, x: Math.random() * l });
        }
        const q = 1.3 + (n.v - 26) / 17;
        neon(NEON.eclat, n.x, n.y, q * 2, q * 2, BLANC, 0.55 * f, { rot: t * 0.4 + n.i });
      }
      // La neige s'étale, et le doigt y laisse un creux.
      for (let k = 0; k < 24; k++) {
        const v = ((s.tas[k - 1] ?? s.tas[k]) + (s.tas[k + 1] ?? s.tas[k])) / 2;
        s.tas[k] += (v - s.tas[k]) * dt * 0.7;
        if (d && Math.abs(d.x - k * pas) < 26 && d.y > sol - s.tas[k] - 26) s.tas[k] = Math.max(0, s.tas[k] - dt * 90);
        if (k) app.scene.trait((k - 1) * pas, sol - s.tas[k - 1], k * pas, sol - s.tas[k], 2, BLANC, 0.42 * f);
      }
    },
    toucher: () => { son.frole(); return true; },
  },

  envers: {
    creer: ({ l, h }) => ({ choses: serie(15, (i) => ({ x: alea(i) * l, y: alea(i, 1) * h, v: 10 + alea(i, 2) * 26, r: 6 + alea(i, 3) * 9, tour: 0, i })) }),
    dessiner(s, dt, t, f, { l, h, haut }, d) {
      for (const c of s.choses) {
        // Tout tombe vers le haut ; le doigt remet un peu de poids.
        const p = pres(d, c.x, c.y, 120);
        c.y += (p ? p * 190 : -c.v) * dt;
        c.tour += dt * (0.3 + c.v * 0.02) * (c.i % 2 ? 1 : -1);
        if (c.y < haut - 20) Object.assign(c, { y: h + 20, x: Math.random() * l });
        if (c.y > h + 24) c.y = h + 20;
        neon([NEON.boite, NEON.hexagone, NEON.triangle, NEON.disque][c.i % 4], c.x, c.y, c.r, c.r, TEINTES[c.i % 5], 0.55 * f, { e: 1.7, rot: c.tour, p: 2 });
      }
    },
    toucher: () => { son.rebond(); return true; },
  },

  aurore: {
    creer: () => ({ creux: 0, x: 0 }),
    dessiner(s, dt, t, f, { l, haut, cy }, d) {
      s.creux += ((d ? 1 : 0) - s.creux) * dt * 3;
      if (d) s.x = d.x;
      for (let i = 0; i < 30; i++) {
        const x = (i / 29) * l;
        const v = Math.sin(t * 0.5 + i * 0.42) * 0.5 + 0.5;
        const pousse = Math.exp(-(((x - s.x) / 60) ** 2)) * s.creux;
        const c = [0.25 + 0.6 * (1 - v) + pousse * 0.4, 0.5 + 0.5 * v, 0.75];
        const demi = (cy - haut) * (0.4 + 0.24 * Math.sin(t * 0.4 + i * 0.7) + pousse * 0.4);
        app.scene.neon(NEON.halo, x, haut + 24 + (cy - haut) * 0.34 + Math.sin(t * 0.6 + i * 0.3) * 14, 19, demi, c, (0.12 + v * 0.1 + pousse * 0.16) * f);
      }
    },
    toucher: () => { son.vague(); return true; },
  },

  orage: {
    creer: () => ({ eclairs: [], prochain: 4 }),
    dessiner(s, dt, t, f, m) {
      s.prochain -= dt;
      if (s.prochain < 0) {
        s.prochain = entre(5, 11);
        TEMPS.orage.frapper(s, Math.random() < 0.5 ? entre(16, 70) : entre(m.l - 70, m.l - 16), m.h * entre(0.55, 0.8), m);
      }
      for (let i = 0; i < 7; i++) {
        const x = ((alea(i) * m.l * 1.4 + t * 7) % (m.l * 1.4)) - m.l * 0.2;
        app.scene.neon(NEON.halo, x, m.haut + 34 + alea(i, 1) * 40, 92, 30, [0.42, 0.4, 0.8], 0.17 * f);
      }
      s.eclairs = s.eclairs.filter((e) => (e.a += dt * (app.reglages.calme ? 0.8 : 1.7)) < 1);
      for (const e of s.eclairs) {
        const i = (1 - e.a) * (app.reglages.calme ? 0.5 : 0.95) * f;
        for (let k = 1; k < e.points.length; k++) trait(...e.points[k - 1], ...e.points[k], 2.2, [0.8, 0.78, 1], i);
        const [x, y] = e.points.at(-1);
        neon(NEON.halo, x, y, 60, 60, [0.7, 0.65, 1], i * 0.6);
      }
    },
    frapper(s, x, y, { haut }) {
      const n = 9;
      const x0 = x + entre(-60, 60);
      s.eclairs.push({ a: 0, points: serie(n + 1, (i) => [x0 + (x - x0) * (i / n) + (i && i < n ? entre(-15, 15) : 0), haut + 20 + ((y - haut - 20) * i) / n]) });
      son.briser();
    },
    toucher(s, x, y, m) { TEMPS.orage.frapper(s, x, y, m); app.scene.ressentir('surprise', 0.9); return true; },
  },

  aquarium: {
    creer: ({ l, h }) => ({ poissons: serie(9, (i) => ({ x: alea(i) * l, y: h * (0.14 + alea(i, 1) * 0.76), sens: i % 2 ? 1 : -1, v: 16 + alea(i, 2) * 24, q: 6 + alea(i, 3) * 7, elan: 0, i })), ronds: [] }),
    dessiner(s, dt, t, f, { l }, d) {
      for (const p of s.poissons) {
        // Un doigt posé attire ; un coup sur la vitre fait fuir.
        p.elan = Math.max(0, p.elan - dt * 0.9);
        const k = d && !p.elan ? pres(d, p.x, p.y, 220) : 0;
        if (k) {
          if (Math.abs(d.x - p.x) > 30) p.sens = Math.sign(d.x - p.x);
          p.y += (d.y - p.y) * dt * 0.8 * k;
        }
        p.x += p.sens * p.v * (1 + p.elan * 7) * dt;
        p.y += Math.sin(t * 1.2 + p.i * 2) * 7 * dt;
        if (p.x < -30) p.sens = 1;
        if (p.x > l + 30) p.sens = -1;
        const c = TEINTES[p.i % 5];
        neon(NEON.disque, p.x, p.y, p.q * 1.6, p.q * 0.8, c, 0.65 * f, { e: 1.6 });
        neon(NEON.triangle, p.x - p.sens * p.q * 2, p.y, p.q * 0.7, p.q * 0.7, c, 0.6 * f, { e: 1.4, rot: (p.sens > 0 ? 1 : -1) * Math.PI / 2 + Math.sin(t * 7 + p.i) * 0.25 });
        neon(NEON.disque, p.x + p.sens * p.q * 0.85, p.y - 1, 1.3, 1.3, BLANC, f);
      }
    },
    toucher(s, x, y) {
      for (const p of s.poissons) if (Math.hypot(p.x - x, p.y - y) < 130) Object.assign(p, { elan: 1, sens: Math.sign(p.x - x) || 1 });
      app.scene.gerbe(x, y, 4, BLEU, 0.3);
      son.poc();
      return true;
    },
  },

  harpe: {
    creer: ({ l }) => ({ cordes: serie(9, (i) => ({ x: ((i + 0.5) / 9) * l, a: 0, i })), avant: null }),
    dessiner(s, dt, t, f, { haut, h, cy, R }, d) {
      for (const c of s.cordes) {
        if (d && s.avant && (s.avant.x - c.x) * (d.x - c.x) < 0) {
          c.a = 1;
          son.noeud(c.i);
          app.scene.gerbe(c.x, d.y, 3, TEINTES[c.i % 5], 0.3);
        }
        c.a = Math.max(0, c.a - dt * 1.1);
        const y1 = haut + 66;
        const y2 = h * 0.86;
        const n = 14;
        for (let k = 0; k < n; k++) {
          const [a, b] = [k / n, (k + 1) / n];
          const o = (u) => Math.sin(u * Math.PI) * Math.sin(t * 46 + c.i) * 7 * c.a;
          trait(c.x + o(a), y1 + (y2 - y1) * a, c.x + o(b), y1 + (y2 - y1) * b, 1.1 + c.a, c.a ? TEINTES[c.i % 5] : BLEU, (0.17 + c.a * 0.7) * f);
        }
      }
      s.avant = d ? { ...d } : null;
    },
    toucher(s, x) {
      const c = s.cordes.find((u) => Math.abs(u.x - x) < 16);
      if (c) { c.a = 1; son.noeud(c.i); }
      return true;
    },
  },

  lanternes: {
    creer: ({ l, h }) => ({ vol: serie(9, (i) => ({ x: (0.06 + alea(i) * 0.88) * l, y: alea(i, 1) * h, v: 7 + alea(i, 2) * 8, feu: i % 3 ? 0 : 1, i })) }),
    dessiner(s, dt, t, f, { l, h, haut }) {
      for (const n of s.vol) {
        n.y -= n.v * dt;
        const x = n.x + Math.sin(t * 0.4 + n.i * 2) * 10;
        if (n.y < haut - 20) Object.assign(n, { y: h + 24, x: entre(20, l - 20), feu: 0 });
        const c = n.feu ? [1, 0.66, 0.28] : [0.42, 0.5, 0.75];
        neon(NEON.boite, x, n.y, 8.5, 11, c, (n.feu ? 0.85 : 0.5) * f, { e: 1.5, p: 4 });
        neon(NEON.boite, x, n.y + 13, 4, 1, c, 0.6 * f);
        if (n.feu) {
          neon(NEON.halo, x, n.y, 34, 36, [1, 0.6, 0.22], (0.4 + 0.08 * Math.sin(t * 7 + n.i)) * f);
          neon(NEON.disque, x, n.y + 3, 2.6, 4, [1, 0.9, 0.6], f);
        }
      }
    },
    toucher(s, x, y) {
      const n = s.vol.find((u) => !u.feu && Math.hypot(u.x - x, u.y - y) < 38);
      if (!n) return false;
      n.feu = 1;
      son.etincelle(n.i);
      app.scene.gerbe(n.x, n.y, 8, [1, 0.7, 0.3], 0.4);
      return true;
    },
  },

  rouages: {
    creer: ({ l, h }) => ({ v: 0.25, angle: 0, avant: null, roues: [[0.03, 0.62, 46, 10], [0.2, 0.7, 26, 6], [0.99, 0.55, 40, 9], [0.86, 0.63, 24, 6], [0.02, 0.16, 34, 8], [0.97, 0.13, 38, 9], [0.94, 0.78, 34, 8]].map(([x, y, r, dents], i) => ({ x: x * l, y: y * h, r, dents, sens: i % 2 ? -1 : 1 })) }),
    dessiner(s, dt, t, f, m, d) {
      if (d && s.avant) s.v += Math.hypot(d.x - s.avant.x, d.y - s.avant.y) * 0.008;
      s.avant = d ? { ...d } : null;
      s.v += (0.25 - s.v) * dt * 0.5;
      s.v = Math.min(5, s.v);
      const cran = Math.floor(s.angle * 2);
      s.angle += s.v * dt;
      if (s.v > 0.9 && Math.floor(s.angle * 2) !== cran) son.cran(Math.round(s.v * 2));
      for (const r of s.roues) {
        const a0 = (s.angle * 40 * r.sens) / r.r;
        const c = [0.95, 0.72, 0.4];
        neon(NEON.disque, r.x, r.y, r.r, r.r, c, 0.4 * f, { e: 1.8 });
        neon(NEON.disque, r.x, r.y, r.r * 0.32, r.r * 0.32, c, 0.5 * f, { e: 1.6 });
        for (let k = 0; k < r.dents; k++) {
          const a = a0 + (k / r.dents) * TAU;
          neon(NEON.boite, r.x + Math.cos(a) * (r.r + 4), r.y + Math.sin(a) * (r.r + 4), 4.5, 3.4, c, 0.55 * f, { rot: a, p: 1 });
          if (k % 2 === 0) trait(r.x + Math.cos(a) * r.r * 0.34, r.y + Math.sin(a) * r.r * 0.34, r.x + Math.cos(a) * r.r, r.y + Math.sin(a) * r.r, 1.2, c, 0.28 * f);
        }
      }
    },
    toucher: (s) => { s.v += 0.8; son.cran(4); return true; },
  },

  papillons: {
    creer: ({ l, h }) => ({ vol: serie(10, (i) => ({ x: alea(i) * l, y: h * (0.12 + alea(i, 1) * 0.76), a: 0, i })), calme: 0, avant: null }),
    dessiner(s, dt, t, f, { l, h, haut }, d) {
      // Un doigt immobile les fait venir ; un doigt qui bouge les disperse.
      const bouge = d && s.avant ? Math.hypot(d.x - s.avant.x, d.y - s.avant.y) : 0;
      s.calme = d ? (bouge > 2.5 ? 0 : s.calme + dt) : 0;
      s.avant = d ? { ...d } : null;
      for (const p of s.vol) {
        const pose = s.calme > 0.7 && p.i < 6;
        const bx = pose ? d.x + Math.cos(p.i * 1.05) * 34 : l * (0.5 + 0.48 * Math.sin(t * 0.21 + p.i * 1.7));
        const by = pose ? d.y - 20 + Math.sin(p.i * 1.05) * 34 : haut + 60 + (h * 0.8 - haut) * (0.5 + 0.5 * Math.sin(t * 0.16 + p.i * 2.9));
        const k = 1 - Math.exp(-dt * (pose ? 2.2 : 0.7));
        p.x += (bx - p.x) * k + Math.sin(t * 5 + p.i) * 0.5;
        p.y += (by - p.y) * k + Math.cos(t * 6 + p.i) * 0.6;
        const bat = Math.abs(Math.sin(t * (pose && Math.hypot(bx - p.x, by - p.y) < 14 ? 2 : 11) + p.i));
        const c = TEINTES[p.i % 5];
        for (const cote of [-1, 1]) {
          neon(NEON.disque, p.x + cote * (2 + 5 * bat), p.y - 2, 2 + 4.5 * bat, 6, c, 0.7 * f, { rot: cote * 0.5, e: 1.6 });
          neon(NEON.disque, p.x + cote * (1.6 + 3.4 * bat), p.y + 5, 1.5 + 3 * bat, 3.8, c, 0.5 * f, { rot: -cote * 0.5, e: 1.4 });
        }
        if (pose && Math.hypot(bx - p.x, by - p.y) < 16 && !p.a) { p.a = 1; son.etincelle(p.i); }
        if (!pose) p.a = 0;
      }
    },
    toucher: () => true,
  },

  maree: {
    creer: () => ({ ondes: [], niveau: 0.75 }),
    dessiner(s, dt, t, f, { l, h }, d) {
      s.ondes = s.ondes.filter((o) => (o.a += dt * 0.55) < 1);
      if (d && Math.random() < dt * 5) s.ondes.push({ x: d.x, a: 0.1 });
      const base = h * (s.niveau + 0.025 * Math.sin(t * 0.22));
      for (const [r, i] of [[0, 0.6], [1, 0.36], [2, 0.22]]) {
        const y = (x) => {
          let v = base + r * 24 + Math.sin(x * 0.021 + t * (0.9 - r * 0.2) + r) * 7 + Math.sin(x * 0.047 - t * 1.3) * 3;
          for (const o of s.ondes) {
            const q = Math.abs(x - o.x) - o.a * 260;
            v += Math.exp(-((q / 24) ** 2)) * -20 * (1 - o.a);
          }
          return v;
        };
        const n = 26;
        for (let k = 0; k < n; k++) app.scene.trait((k / n) * l, y((k / n) * l), ((k + 1) / n) * l, y(((k + 1) / n) * l), 1.8, r ? BLEU : BLANC, i * f);
      }
    },
    toucher(s, x, y) { s.ondes.push({ x, a: 0 }); app.scene.gerbe(x, y, 8, BLEU, 0.6); son.poc(); return true; },
  },

  pixels: {
    creer({ l, h, haut }) {
      const c = 30;
      const n = Math.ceil(l / c);
      return { c, n, haut, lignes: Math.ceil((h - haut) / c), feu: new Map() };
    },
    dessiner(s, dt, t, f, m, d) {
      const poser = (x, y, v) => { const k = `${x},${y}`; if ((s.feu.get(k) ?? 0) < v) s.feu.set(k, v); };
      if (d) {
        const x = Math.floor(d.x / s.c);
        const y = Math.floor((d.y - s.haut) / s.c);
        const neuf = !s.feu.has(`${x},${y}`);
        poser(x, y, 1);
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) poser(x + a, y + b, 0.45);
        if (neuf) son.lettre((x * 3 + y) % 12);
      }
      if (Math.random() < dt * 5) poser(Math.floor(Math.random() * s.n), Math.floor(Math.random() * s.lignes), entre(0.3, 0.8));
      for (const [k, v] of s.feu) {
        const w = v - dt * 0.42;
        if (w <= 0) { s.feu.delete(k); continue; }
        s.feu.set(k, w);
        const [x, y] = k.split(',').map(Number);
        neon(NEON.boite, (x + 0.5) * s.c, s.haut + (y + 0.5) * s.c, s.c * 0.42, s.c * 0.42, TEINTES[(x * 2 + y * 3 + 50) % 5], w * 0.6 * f, { p: 5, e: v > 0.95 ? 0 : 1.6 });
      }
    },
    toucher: () => true,
  },

  meteores: {
    creer: () => ({ vol: [], prochain: 0.6 }),
    dessiner(s, dt, t, f, { l, h, haut }) {
      s.prochain -= dt;
      if (s.prochain < 0 && s.vol.length < 5) {
        s.prochain = entre(0.7, 2.4);
        s.vol.push({ x: entre(-20, l * 0.9), y: haut - 10, vx: entre(50, 120), vy: entre(110, 210), i: Math.floor(Math.random() * 5) });
      }
      s.vol = s.vol.filter((m) => m.y < h + 30 && m.x < l + 40);
      for (const m of s.vol) {
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        for (let k = 0; k < 9; k++) neon(NEON.disque, m.x - m.vx * k * 0.028, m.y - m.vy * k * 0.028, 3.4 - k * 0.3, 3.4 - k * 0.3, k ? TEINTES[m.i] : BLANC, (1 - k / 9) * 0.8 * f);
        neon(NEON.halo, m.x, m.y, 18, 18, TEINTES[m.i], 0.4 * f);
      }
    },
    toucher(s, x, y) {
      const m = s.vol.find((u) => Math.hypot(u.x - x, u.y - y) < 52);
      if (!m) return false;
      s.vol = s.vol.filter((u) => u !== m);
      app.scene.gerbe(m.x, m.y, 26, TEINTES[m.i], 0.9);
      son.bonus();
      app.scene.ressentir('emerveillement', 1.2);
      return true;
    },
  },

  vent: {
    creer: ({ l, h, haut }) => ({ vx: 60, vy: 0, avant: null, brins: serie(30, (i) => ({ x: alea(i) * l, y: haut + alea(i, 1) * (h - haut), q: 0.5 + alea(i, 2), i })) }),
    dessiner(s, dt, t, f, { l, h, haut }, d) {
      // Le vent prend la direction du doigt, et la garde un moment.
      if (d && s.avant) {
        s.vx += (d.x - s.avant.x) * 5;
        s.vy += (d.y - s.avant.y) * 5;
      }
      s.avant = d ? { ...d } : null;
      const v = Math.hypot(s.vx, s.vy);
      if (v > 420) { s.vx *= 420 / v; s.vy *= 420 / v; }
      s.vx += (60 * Math.sign(s.vx || 1) - s.vx) * dt * 0.35;
      s.vy -= s.vy * dt * 0.6;
      for (const b of s.brins) {
        const ox = Math.sin(t * 0.9 + b.y * 0.012 + b.i) * 16;
        b.x += (s.vx * b.q + ox * 0.4) * dt;
        b.y += (s.vy * b.q + Math.cos(t + b.i) * 9) * dt;
        if (b.x > l + 30) b.x = -28; if (b.x < -30) b.x = l + 28;
        if (b.y > h + 20) b.y = haut; if (b.y < haut - 20) b.y = h;
        const long = 0.09 * b.q;
        trait(b.x - s.vx * long, b.y - s.vy * long, b.x, b.y, 1.3, b.i % 4 ? BLEU : [0.6, 1, 0.75], (0.2 + 0.2 * b.q) * f);
        if (b.i % 5 === 0) neon(NEON.disque, b.x, b.y, 5, 2.4, [0.5, 1, 0.6], 0.6 * f, { rot: t * 2 + b.i });
      }
    },
    toucher: () => { son.frole(); return true; },
  },

  billes: {
    creer: ({ l, h }) => ({ billes: serie(12, (i) => ({ x: 20 + alea(i) * (l - 40), y: h * 0.3 * alea(i, 1), vx: 0, vy: 0, r: 8 + alea(i, 2) * 9, i })) }),
    dessiner(s, dt, t, f, { l, h }, d) {
      const { cx, cy, R } = app.scene.place;
      const sol = h * 0.965;
      for (const b of s.billes) {
        b.vy += 760 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.vx *= 1 - dt * 0.5;
        const cogner = (x, y, r, force) => {
          const e = Math.hypot(b.x - x, b.y - y);
          if (e >= r + b.r || e === 0) return;
          const [nx, ny] = [(b.x - x) / e, (b.y - y) / e];
          b.x = x + nx * (r + b.r);
          b.y = y + ny * (r + b.r);
          const vn = b.vx * nx + b.vy * ny;
          if (vn < 0) { b.vx -= (1.6 * vn) * nx; b.vy -= (1.6 * vn) * ny; }
          b.vx += nx * force;
          b.vy += ny * force;
        };
        cogner(cx, cy, R * 1.5, 20);
        if (d) cogner(d.x, d.y, 34, 190);
        for (const o of s.billes) if (o !== b) cogner(o.x, o.y, o.r, 0);
        if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * 0.7; }
        if (b.x > l - b.r) { b.x = l - b.r; b.vx = -Math.abs(b.vx) * 0.7; }
        if (b.y > sol - b.r) {
          if (b.vy > 230) son.rebond();
          b.y = sol - b.r;
          b.vy = -b.vy * 0.55;
        }
        const c = TEINTES[b.i % 5];
        app.scene.neon(NEON.disque, b.x, b.y, b.r, b.r, c, 0.65 * f, { e: 1.8 });
        app.scene.neon(NEON.disque, b.x - b.r * 0.3, b.y - b.r * 0.3, 1.8, 1.8, BLANC, 0.8 * f);
      }
    },
    toucher(s, x, y) {
      for (const b of s.billes) {
        const e = Math.max(30, Math.hypot(b.x - x, b.y - y));
        if (e < 190) { b.vx += ((b.x - x) / e) * 420; b.vy -= 330; }
      }
      son.rebond();
      return true;
    },
  },
};

/* ------------------------------ Celui du jour ------------------------------ */

let t = 0;
let force = 0;
let encours = null; // { id, s, taille }
let essaye = null;  // l'atelier peut en imposer un
let calcule = {};

/** Le temps d'aujourd'hui, ou null. */
export function tempsLa() {
  if (!partie.etat?.arriveeFinie) return null;
  if (essaye) return donnees.temps.find((x) => x.id === essaye);
  // Demandé à chaque image : on ne refait le calcul que si le jour ou la partie change.
  const { jour, jours, creeLe } = partie.etat;
  const cle = `${jour.numero} ${jours.premier} ${creeLe}`;
  if (cle !== calcule.cle) calcule = { cle, temps: V.tempsDuJour(partie.etat, donnees.temps) };
  return calcule.temps;
}
export const essayerTemps = (id) => { essaye = id; };

const FORCES = { libre: 1, studio: 1, choix: 0.7, discussion: 0.5, sommeil: 0.4, recharge: 0.35, resultat: 0.4, ecrire: 0.3 };

export function dessinerTemps(dt) {
  const temps = FORCES[app.mode] ? tempsLa() : null;
  if (!temps || !TEMPS[temps.id]) {
    force = 0;
    return;
  }
  const { cx, cy, R } = app.scene.place;
  const m = { ...mesures, cx, cy, R };
  const taille = `${m.l}x${m.h}`;
  if (encours?.id !== temps.id || encours.taille !== taille) encours = { id: temps.id, taille, s: TEMPS[temps.id].creer(m) };
  const lent = app.reglages.calme ? 0.5 : 1;
  t += dt * lent;
  force += (FORCES[app.mode] * (app.feuille ? 0.5 : 1) - force) * Math.min(1, dt * 2.5);
  // Dans les autres écrans, le doigt sert à autre chose.
  const d = app.mode === 'libre' && !app.feuille && app.doigtLieu && !devantElle(app.doigtLieu.x, app.doigtLieu.y, 1.6) ? app.doigtLieu : null;
  TEMPS[temps.id].dessiner(encours.s, dt * lent, t, force, m, d);
}

let dernierMot = 0;
/** Jouer avec le temps qu'il fait compte une fois par jour, et la fait réagir de loin en loin. */
function joue() {
  const { id } = encours;
  if (!partie.etat.jour.moments.temps) {
    partie.modifier((e) => {
      V.noterMoment(e, 'temps');
      e.temps.joues[id] = (e.temps.joues[id] || 0) + 1;
    });
  }
}

let touches = 0;
/** Le doigt s'est posé à côté d'elle. Renvoie vrai si le temps a répondu. */
export function toucherTemps(x, y) {
  const temps = tempsLa();
  if (!temps || encours?.id !== temps.id) return false;
  const { cx, cy, R } = app.scene.place;
  const repondu = TEMPS[temps.id].toucher(encours.s, x, y, { ...mesures, cx, cy, R });
  if (repondu === false) return false;
  touches += 1;
  const maintenant = performance.now();
  if (touches >= 3 && maintenant - dernierMot > 40000 && auCalme(1500)) {
    dernierMot = maintenant;
    joue();
    dire(piocher(`temps.toucher.${temps.id}`, temps.toucher));
  }
  return true;
}

/** Une fois par jour, elle dit le temps qu'il fait. */
export function annoncerTemps() {
  if (app.mode !== 'libre' || app.feuille || app.doigtPose || !auCalme(SILENCES.annonce)) return;
  const temps = tempsLa();
  if (!temps || partie.etat.temps.dit === partie.etat.jour.numero) return;
  partie.modifier((e) => { e.temps.dit = e.jour.numero; });
  if (app.toi.arrive !== 'fond') dire(piocher(`temps.accueil.${temps.id}`, temps.accueil));
}

// Liaisons : relier les lumières pareilles sans que deux fils se croisent.
import { NEON } from '../rendu/scene.js';
import { poussieres, elanVisible } from './fond.js';
import { CYAN, BLEU, BLANC, VIOLET, ROSE, VERT, AMBRE, borner } from './couleurs.js';

const TEINTES = [CYAN, AMBRE, ROSE, VERT, VIOLET, [1, 0.48, 0.3], BLANC];
// Côté de la grille, nombre de paires.
const NIVEAUX = [[4, 3], [5, 4], [5, 4], [6, 5], [6, 5], [7, 6], [7, 6], [7, 7]];
const AUTOUR = [[0, -1], [1, 0], [0, 1], [-1, 0]];

/** Un seul chemin qui passe par toutes les cases, mélangé, puis coupé en morceaux : il y a donc toujours une solution. */
export function dessinerGrille(n, paires, hasard) {
  let chemin = [];
  for (let y = 0; y < n; y++) for (let k = 0; k < n; k++) chemin.push(y * n + (y % 2 ? n - 1 - k : k));
  for (let i = 0; i < n * n * 12; i++) {
    // Le bout du chemin se raccroche à une case voisine, et la boucle qui se forme s'ouvre ailleurs.
    if (hasard() < 0.5) chemin.reverse();
    const bout = chemin.at(-1);
    const [x, y] = [bout % n, Math.floor(bout / n)];
    const voisins = AUTOUR.map(([a, b]) => [x + a, y + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < n && b < n).map(([a, b]) => b * n + a).filter((c) => c !== chemin.at(-2));
    const k = chemin.indexOf(voisins[Math.floor(hasard() * voisins.length)]);
    chemin = [...chemin.slice(0, k + 1), ...chemin.slice(k + 1).reverse()];
  }
  let mieux = null;
  for (let essai = 0; essai < 60; essai++) {
    const coupes = [0];
    for (let i = 1; i < paires; i++) coupes.push(Math.round((n * n * (i + (hasard() - 0.5) * 0.9)) / paires));
    coupes.push(n * n);
    const fils = coupes.slice(1).map((c, i) => chemin.slice(coupes[i], c));
    // Deux bouts côte à côte se relient sans réfléchir : on en laisse le moins possible.
    const colles = fils.filter((f) => f.length < 3 || Math.abs(f[0] % n - f.at(-1) % n) + Math.abs(Math.floor(f[0] / n) - Math.floor(f.at(-1) / n)) < 2).length;
    if (!mieux || colles < mieux.colles) mieux = { fils, colles };
    if (!colles) break;
  }
  return mieux.fils;
}

export default function liaisons(ctx) {
  const { scene, zone, son, hasard } = ctx;
  const R = borner(zone.h * 0.045, 19, 32);
  const haut = zone.y + 66 + R * 2.5;
  let numero = 0;
  let g = null;
  let tenu = -1;   // le fil qu'on tire
  let resolu = 0;
  let fois = 1;
  let t = 0;

  function nouvelle() {
    const [n, paires] = NIVEAUX[Math.min(numero, NIVEAUX.length - 1)];
    numero += 1;
    const solution = dessinerGrille(n, paires, hasard);
    const cote = Math.min(82, (zone.l - 26) / n, (zone.y + zone.h - 12 - haut) / n);
    g = {
      n, cote, solution,
      bouts: solution.map((f) => [f[0], f.at(-1)]),
      fils: solution.map(() => []),
      faits: solution.map(() => false),
      eclat: solution.map(() => 0),
      x0: zone.cx - (n * cote) / 2,
      y0: haut + Math.max(0, (zone.y + zone.h - 12 - haut - n * cote) * 0.4),
      temps: 0,
    };
    resolu = 0;
  }

  const centre = (c) => [g.x0 + (c % g.n + 0.5) * g.cote, g.y0 + (Math.floor(c / g.n) + 0.5) * g.cote];
  const voisines = (a, b) => Math.abs(a % g.n - b % g.n) + Math.abs(Math.floor(a / g.n) - Math.floor(b / g.n)) === 1;
  const caseDe = (px, py) => {
    const x = Math.floor((px - g.x0) / g.cote);
    const y = Math.floor((py - g.y0) / g.cote);
    return x < 0 || y < 0 || x >= g.n || y >= g.n ? -1 : y * g.n + x;
  };

  function raccourcir(i, longueur) {
    g.fils[i].length = longueur;
    g.faits[i] = false;
  }

  /** Le fil tenu avance d'une case. Il recule sur lui-même, et coupe les autres en passant. */
  function avancer(c) {
    const fil = g.fils[tenu];
    const deja = fil.indexOf(c);
    if (deja >= 0) {
      if (deja < fil.length - 1) { raccourcir(tenu, deja + 1); son.frole(); }
      return true;
    }
    if (g.faits[tenu] || !voisines(fil.at(-1), c)) return false;
    const bout = g.bouts.findIndex((b) => b.includes(c));
    if (bout >= 0 && bout !== tenu) return false;
    g.fils.forEach((f, i) => {
      const k = i === tenu ? -1 : f.indexOf(c);
      if (k >= 0) { raccourcir(i, k); son.briser(); fois = 1; ctx.multiplier(1); }
    });
    fil.push(c);
    son.cran(fil.length);
    if (bout !== tenu) return true;
    g.faits[tenu] = true;
    g.eclat[tenu] = 1;
    if (!g.payes?.[tenu]) ctx.marquer(10 * fois, ...centre(c));
    (g.payes ??= {})[tenu] = true;
    son.noeud(g.faits.filter(Boolean).length + 1);
    if (g.faits.every(Boolean)) finir();
    return true;
  }

  function finir() {
    resolu = 0.001;
    tenu = -1;
    const pleine = g.fils.reduce((s, f) => s + f.length, 0) === g.n * g.n;
    if (fois < 5) fois += 1;
    ctx.multiplier(fois);
    ctx.marquer((15 + g.n * 8 + Math.max(0, Math.round((g.n * 4 - g.temps) * 3))) * (pleine ? 2 : 1), zone.cx, g.y0 - 16, pleine ? 'Sans un trou' : undefined);
    ctx.gagnerTemps(Math.max(4, 12 - numero));
    son.repare();
    scene.ressentir(pleine ? 'emerveillement' : 'joie', 1.3);
    scene.geste('ondes');
    for (const b of g.bouts) scene.gerbe(...centre(b[1]), 6, TEINTES[g.bouts.indexOf(b)], 0.5);
  }

  return {
    duree: 60,
    glisse: true,
    consigneY: zone.y + 8,
    demarrer() {
      scene.placer({ cx: zone.cx, cy: zone.y + 42 + R, R, solForce: 0 });
      scene.ressentir('concentration', Infinity);
      nouvelle();
    },
    bas(x, y) {
      if (resolu) return;
      const c = caseDe(x, y);
      if (c < 0) return;
      const bout = g.bouts.findIndex((b) => b.includes(c));
      if (bout >= 0) {
        tenu = bout;
        g.fils[bout] = [c];
        g.faits[bout] = false;
        son.touche();
      } else {
        tenu = g.fils.findIndex((f) => f.includes(c));
        if (tenu >= 0) avancer(c);
      }
      if (tenu >= 0) scene.regarder(x, y);
    },
    bouge(x, y) {
      if (resolu || tenu < 0) return;
      const c = caseDe(x, y);
      scene.regarder(x, y);
      // Un doigt rapide saute des cases : on refait le chemin une par une.
      for (let garde = 0; c >= 0 && garde < 16 && tenu >= 0; garde++) {
        const ici = g.fils[tenu].at(-1);
        if (ici === c) break;
        if (g.fils[tenu].includes(c)) { avancer(c); break; }
        const dx = c % g.n - ici % g.n;
        const dy = Math.floor(c / g.n) - Math.floor(ici / g.n);
        const pas = [ici + Math.sign(dx), ici + Math.sign(dy) * g.n];
        const [a, b] = Math.abs(dx) >= Math.abs(dy) ? pas : [pas[1], pas[0]];
        if (!(a !== ici && avancer(a)) && !(b !== ici && avancer(b))) break;
      }
    },
    haut() { tenu = -1; },
    image(dt) {
      t += dt;
      poussieres(scene, zone, t, VIOLET, { nombre: 20, vitesse: 8 });
      elanVisible(scene, zone, fois, t, VIOLET);
      if (resolu) {
        resolu += dt;
        if (resolu > 1.1) nouvelle();
      } else g.temps += dt;
      const { n, cote } = g;
      const q = cote / 2 - 2;
      for (let c = 0; c < n * n; c++) {
        const [x, y] = centre(c);
        scene.neon(NEON.boite, x, y, q, q, BLEU, 0.3, { e: 1.2, p: cote * 0.14 });
      }
      g.fils.forEach((f, i) => {
        const teinte = TEINTES[i];
        const e = g.eclat[i] = Math.max(0, g.eclat[i] - dt * 1.6);
        const force = (g.faits[i] ? 0.85 : 0.55) + e * 0.5 + (resolu ? 0.3 * Math.sin(t * 9 - i) : 0);
        for (let k = 0; k < f.length; k++) {
          const [x, y] = centre(f[k]);
          scene.neon(NEON.boite, x, y, q, q, teinte, 0.08, { p: cote * 0.14 });
          if (k) scene.trait(...centre(f[k - 1]), x, y, cote * 0.2, teinte, force);
        }
      });
      g.bouts.forEach(([a, b], i) => {
        for (const c of [a, b]) {
          const [x, y] = centre(c);
          const r = cote * 0.27 * (1 + g.eclat[i] * 0.25 + (tenu === i ? 0.1 * Math.sin(t * 8) : 0));
          scene.neon(NEON.disque, x, y, r, r, TEINTES[i], 0.3);
          scene.neon(NEON.disque, x, y, r, r, TEINTES[i], 1, { e: 2.6 });
          signe(i, x, y, r * 0.5);
        }
      });
    },
    voir: () => ({ g, prete: !resolu, centre }),
  };

  /** Un signe par paire : on les reconnaît sans les couleurs. */
  function signe(i, x, y, r) {
    if (i === 0) scene.neon(NEON.disque, x, y, r * 0.5, r * 0.5, BLANC, 1);
    else if (i === 1) scene.neon(NEON.triangle, x, y, r, r, BLANC, 1, { e: 1.8 });
    else if (i === 2) scene.trait(x - r * 0.8, y, x + r * 0.8, y, 2.2, BLANC, 1);
    else if (i === 3) scene.neon(NEON.boite, x, y, r * 0.7, r * 0.7, BLANC, 1, { e: 1.8 });
    else if (i === 4) scene.neon(NEON.eclat, x, y, r * 1.1, r * 1.1, BLANC, 1);
    else if (i === 5) scene.trait(x, y - r * 0.8, x, y + r * 0.8, 2.2, BLANC, 1);
    else {
      scene.trait(x - r * 0.7, y - r * 0.7, x + r * 0.7, y + r * 0.7, 2.2, BLANC, 1);
      scene.trait(x + r * 0.7, y - r * 0.7, x - r * 0.7, y + r * 0.7, 2.2, BLANC, 1);
    }
  }
}

// Circuit : tourner les pièces pour que le courant remonte jusqu'à elle.
import { NEON } from '../rendu/scene.js';
import { CYAN, BLEU, BLANC, VIOLET, AMBRE, meler, borner, suivre } from './couleurs.js';

// Quatre directions, une par bit : haut 1, droite 2, bas 4, gauche 8.
const VOISINS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const tourner = (masque, n) => {
  let m = masque;
  for (let i = 0; i < ((n % 4) + 4) % 4; i++) m = ((m << 1) | (m >> 3)) & 15;
  return m;
};
const TAILLES = [[3, 3], [3, 3], [3, 4], [4, 4], [4, 4], [4, 5], [5, 5], [5, 5], [5, 6]];

export default function circuit(ctx) {
  const { scene, zone, son, hasard } = ctx;
  const R = borner(zone.h * 0.062, 34, 52);
  const elleY = zone.y + R * 1.5 + 18;
  let t = 0;
  let numero = 0;
  let grille = null;
  let resolu = 0; // temps écoulé depuis la résolution
  let entree = 0;

  /** Un chemin au hasard du bas vers le haut, sans repasser par la même case. */
  function chemin(n, m) {
    const vise = Math.round(n * m * (0.42 + hasard() * 0.22));
    let meilleur = null;
    for (let essai = 0; essai < 260; essai++) {
      const pris = new Set();
      const route = [];
      let x = Math.floor(hasard() * n);
      let y = m - 1;
      for (;;) {
        pris.add(y * n + x);
        route.push([x, y]);
        if (y === 0 && route.length >= Math.min(vise, n * m - 1)) break;
        const suites = VOISINS.map(([dx, dy]) => [x + dx, y + dy]).filter(([a, b]) => a >= 0 && b >= 0 && a < n && b < m && !pris.has(b * n + a));
        if (!suites.length) break;
        [x, y] = suites[Math.floor(hasard() * suites.length)];
      }
      if (route.at(-1)[1] !== 0) continue;
      if (!meilleur || Math.abs(route.length - vise) < Math.abs(meilleur.length - vise)) meilleur = route;
      if (meilleur.length === vise) break;
    }
    return meilleur ?? Array.from({ length: m }, (_, i) => [0, m - 1 - i]);
  }

  function nouvelleGrille() {
    const [n, m] = TAILLES[Math.min(numero, TAILLES.length - 1)];
    numero += 1;
    const route = chemin(n, m);
    const cases = Array.from({ length: n * m }, () => {
      const g = hasard();
      return { masque: g < 0.42 ? 5 : g < 0.86 ? 3 : 7, tour: 0, angle: 0, w: 0, fixe: false, feu: 0 };
    });
    const vers = (de, a) => VOISINS.findIndex(([dx, dy]) => a[0] - de[0] === dx && a[1] - de[1] === dy);
    route.forEach(([x, y], i) => {
      const avant = i ? vers(route[i], route[i - 1]) : 2;
      const apres = i < route.length - 1 ? vers(route[i], route[i + 1]) : 0;
      const c = cases[y * n + x];
      c.masque = (1 << avant) | (1 << apres);
      if (hasard() < 0.14) c.masque |= 1 << Math.floor(hasard() * 4);
      if (numero > 3 && i > 0 && hasard() < 0.16) c.fixe = true;
    });
    const cote = Math.min(76, (zone.l * 0.9) / n, (zone.y + zone.h - 26 - (elleY + R * 1.55 + 26)) / m);
    grille = {
      n, m, cases, cote,
      x0: zone.cx - (n * cote) / 2,
      y0: elleY + R * 1.55 + 26 + (zone.y + zone.h - 26 - (elleY + R * 1.55 + 26) - m * cote) * 0.4,
      depart: route[0][0], sortie: route.at(-1)[0], longueur: route.length, temps: 0,
    };
    do {
      for (const c of cases) if (!c.fixe) c.tour = Math.floor(hasard() * 4);
      for (const c of cases) c.angle = c.tour;
      propager();
    } while (grille.gagne);
    entree = 0;
    resolu = 0;
  }

  /** Suit le courant depuis l'entrée ; note la distance de chaque case atteinte. */
  function propager() {
    const { n, m, cases, depart, sortie } = grille;
    for (const c of cases) c.rang = -1;
    grille.gagne = false;
    const debut = cases[(m - 1) * n + depart];
    if (!(tourner(debut.masque, debut.tour) & 4)) return;
    debut.rang = 0;
    const file = [[depart, m - 1]];
    while (file.length) {
      const [x, y] = file.shift();
      const c = cases[y * n + x];
      const masque = tourner(c.masque, c.tour);
      if (y === 0 && x === sortie && masque & 1) grille.gagne = true;
      VOISINS.forEach(([dx, dy], d) => {
        const a = x + dx;
        const b = y + dy;
        if (!(masque & (1 << d)) || a < 0 || b < 0 || a >= n || b >= m) return;
        const v = cases[b * n + a];
        if (v.rang >= 0 || !(tourner(v.masque, v.tour) & (1 << ((d + 2) % 4)))) return;
        v.rang = c.rang + 1;
        file.push([a, b]);
      });
    }
  }

  function gagner() {
    resolu = 0.001;
    const g = grille;
    const vitesse = Math.max(0, Math.round((g.longueur * 1.5 - g.temps) * 4));
    ctx.marquer(20 + g.longueur * 10 + vitesse, zone.cx, g.y0 - 14);
    ctx.gagnerTemps(Math.max(4, 11 - numero));
    son.repare();
    scene.ressentir(numero % 3 ? 'joie' : 'emerveillement', 1.2);
    scene.fixer(0, 0);
  }

  return {
    duree: 45,
    demarrer() {
      scene.placer({ cx: zone.cx, cy: elleY, R, solForce: 0 });
      scene.ressentir('curiosite', Infinity);
      nouvelleGrille();
    },
    bas(x, y) {
      if (!grille || resolu) return;
      const { n, m, cote, x0, y0, cases } = grille;
      const a = Math.floor((x - x0) / cote);
      const b = Math.floor((y - y0) / cote);
      if (a < 0 || b < 0 || a >= n || b >= m) return;
      const c = cases[b * n + a];
      scene.fixer(borner((x - zone.cx) / 180, -1, 1), -0.6);
      if (c.fixe) {
        c.refus = 0.3;
        son.refuser();
        return;
      }
      const avant = cases.filter((q) => q.rang >= 0).length;
      c.tour += 1;
      propager();
      const apres = cases.filter((q) => q.rang >= 0).length;
      son.cran(apres);
      if (apres > avant) scene.parler(0.5);
      if (grille.gagne) gagner();
    },
    image(dt) {
      t += dt;
      const g = grille;
      if (!g) return;
      entree = Math.min(1, entree + dt * 2.6);
      if (resolu) {
        resolu += dt;
        if (dt) {
          const { cx, cy } = scene.place;
          if (resolu < 0.75) scene.flux(g.x0 + (g.sortie + 0.5) * g.cote, cy + R * 1.4, 2, CYAN);
          if (resolu > 0.5 && !g.onde) {
            g.onde = true;
            scene.geste('ondes');
            scene.gerbe(cx, cy, 40, CYAN, 0.8);
          }
        }
        if (resolu > 1.05) {
          nouvelleGrille();
          return;
        }
      } else g.temps += dt;

      const { n, m, cote, x0, y0, cases } = g;
      const sortie = resolu > 0.8 ? 1 - (resolu - 0.8) / 0.25 : 1;
      const vis = entree * sortie;
      const ep = borner(cote * 0.085, 4, 6.5);

      // L'arrivée du courant, en bas, et le fil qui monte jusqu'à elle.
      const xe = x0 + (g.depart + 0.5) * cote;
      const ye = y0 + m * cote;
      scene.trait(xe, ye + 20, xe, ye, ep, CYAN, 0.9 * vis);
      scene.neon(NEON.halo, xe, ye + 18, 34, 34, CYAN, (0.6 + 0.2 * Math.sin(t * 6)) * vis);
      scene.neon(NEON.disque, xe, ye + 20, 7, 7, BLANC, vis);
      const xs = x0 + (g.sortie + 0.5) * cote;
      const feuSortie = g.gagne ? borner((resolu - 0.25) * 4, 0, 1) : 0;
      const cs = meler(BLEU, CYAN, feuSortie);
      scene.trait(xs, y0, xs, y0 - 13, ep, cs, (0.35 + 0.65 * feuSortie) * vis);
      scene.trait(xs, y0 - 13, zone.cx, y0 - 13, ep, cs, (0.35 + 0.65 * feuSortie) * vis);
      scene.neon(NEON.hexagone, zone.cx, y0 - 13, 7, 7, cs, (0.5 + 0.5 * feuSortie) * vis);

      for (let i = 0; i < cases.length; i++) {
        const c = cases[i];
        const cx = x0 + ((i % n) + 0.5) * cote;
        const cy = y0 + (Math.floor(i / n) + 0.5) * cote;
        // Rotation à ressort
        if (dt) {
          c.w += (420 * (c.tour - c.angle) - 26 * c.w) * dt;
          c.angle += c.w * dt;
        }
        c.refus = Math.max(0, (c.refus ?? 0) - dt);
        const allume = c.rang >= 0 ? 1 : 0;
        c.feu = suivre(c.feu, allume, allume ? 14 : 9, dt);
        const eclair = g.gagne && c.rang >= 0 ? Math.max(0, 1 - Math.abs(resolu * g.longueur * 2.1 - c.rang) * 0.4) : 0;
        const k = cote * 0.44 * (0.7 + 0.3 * entree);
        const tr = c.refus ? Math.sin(c.refus * 60) * 3 : 0;
        scene.neon(NEON.boite, cx + tr, cy, k, k, c.fixe ? VIOLET : BLEU, (0.07 + c.feu * 0.05) * vis, { p: 10 });
        scene.neon(NEON.boite, cx + tr, cy, k, k, c.fixe ? VIOLET : BLEU, (0.30 + c.feu * 0.18) * vis, { p: 10, e: 1.3 });
        if (c.fixe) for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) scene.neon(NEON.disque, cx + sx * k * 0.78, cy + sy * k * 0.78, 1.8, 1.8, VIOLET, 0.8 * vis);
        const teinte = meler(meler(BLEU, VIOLET, 0.15), CYAN, c.feu);
        const force = (0.55 + c.feu * 0.45 + eclair * 1.2) * vis;
        for (let d = 0; d < 4; d++) {
          if (!(c.masque & (1 << d))) continue;
          const angle = (d + c.angle) * (Math.PI / 2) - Math.PI / 2;
          const bout = cote * 0.5;
          scene.trait(cx, cy, cx + Math.cos(angle) * bout, cy + Math.sin(angle) * bout, ep, eclair > 0.2 ? BLANC : teinte, force);
        }
        if (c.feu > 0.05) scene.neon(NEON.halo, cx, cy, cote * 0.55, cote * 0.55, CYAN, (0.13 * c.feu + eclair * 0.4) * vis);
        if ((c.masque & 7) === 7 || c.masque === 15 || c.masque === 11 || c.masque === 13 || c.masque === 14) scene.neon(NEON.disque, cx, cy, ep * 0.95, ep * 0.95, teinte, force);
      }
      // Le temps presse : l'ambiance vire à l'ambre.
      if (ctx.temps < 8) scene.neon(NEON.halo, zone.cx, zone.y + zone.h, zone.l * 0.8, 150, AMBRE, 0.10 + 0.08 * Math.sin(t * 7));
    },
    voir: () => ({ grille, resolu, tourner, propager }),
  };
}

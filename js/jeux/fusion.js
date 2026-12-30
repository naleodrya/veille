// Fusion : des lumières tombent dans un bocal. Deux pareilles qui se touchent n'en font plus qu'une, plus grande.
import { NEON } from '../rendu/scene.js';
import { poussieres } from './fond.js';
import { CYAN, BLEU, BLANC, VIOLET, ROSE, VERT, AMBRE, CORROMPU, borner, suivre } from './couleurs.js';

const TEINTES = [CYAN, VERT, AMBRE, ROSE, VIOLET, BLEU, [1, 0.5, 0.3], [0.6, 1, 0.9], [1, 0.95, 0.6], BLANC];

export default function fusion(ctx) {
  const { scene, zone, son, hasard } = ctx;
  const R = borner(zone.l * 0.05, 15, 22);
  const large = Math.min(zone.l - 26, zone.h * 0.62);
  const g = zone.cx - large / 2;
  const d = zone.cx + large / 2;
  const sol = zone.y + zone.h - 16;
  const ligne = zone.y + 112;
  const rayon = (n) => large * (0.043 + n * 0.0222 + n * n * 0.00135);
  let billes = [];
  let viseur = zone.cx;
  let suivante = 0;
  let tenue = 0;
  let recharge = 0;
  let t = 0;
  let suite = 0;
  let depuisFusion = 9;
  let trop = 0;
  let vise = false;

  // Les cinq premières tailles seulement : le reste se construit.
  const tirer = () => Math.floor(hasard() ** 1.5 * 4.99);

  function lacher() {
    if (recharge > 0) return;
    const r = rayon(tenue);
    billes.push({ n: tenue, x: borner(viseur, g + r + 1, d - r - 1), y: zone.y + 62, vx: (hasard() - 0.5) * 4, vy: 60, r, age: 0 });
    tenue = suivante;
    suivante = tirer();
    recharge = 0.42;
    son.lancer(0.2);
    scene.sursaut(0.25);
  }

  /** Deux fois par image, puis on sépare : stable, même quand le bocal est plein. */
  function pas(dt) {
    for (const b of billes) {
      b.age += dt;
      b.vy += 1500 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
    }
    for (let k = 0; k < 4; k++) {
      for (let i = 0; i < billes.length; i++) {
        const a = billes[i];
        if (a.mort) continue;
        for (let j = i + 1; j < billes.length; j++) {
          const b = billes[j];
          if (b.mort) continue;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const min = a.r + b.r;
          const e = Math.hypot(dx, dy);
          if (e >= min) continue;
          if (a.n === b.n && a.n < TEINTES.length - 1) {
            fondre(a, b);
            break;
          }
          const nx = e ? dx / e : 1;
          const ny = e ? dy / e : 0;
          const m = b.r * b.r / (a.r * a.r + b.r * b.r);
          const pousse = (min - e) * 0.62;
          a.x -= nx * pousse * m;
          a.y -= ny * pousse * m;
          b.x += nx * pousse * (1 - m);
          b.y += ny * pousse * (1 - m);
          const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (v < 0) {
            a.vx += nx * v * m * 1.05;
            a.vy += ny * v * m * 1.05;
            b.vx -= nx * v * (1 - m) * 1.05;
            b.vy -= ny * v * (1 - m) * 1.05;
          }
        }
      }
      for (const b of billes) {
        if (b.x < g + b.r) { b.x = g + b.r; b.vx = Math.abs(b.vx) * 0.2; }
        if (b.x > d - b.r) { b.x = d - b.r; b.vx = -Math.abs(b.vx) * 0.2; }
        if (b.y > sol - b.r) { b.y = sol - b.r; b.vy = Math.min(0, -b.vy * 0.1); b.vx *= 0.97; }
      }
    }
    for (const b of billes) { b.vx *= 1 - dt * 1.6; b.vy *= 1 - dt * 0.4; }
    billes = billes.filter((b) => !b.mort);
  }

  function fondre(a, b) {
    b.mort = true;
    a.x = (a.x + b.x) / 2;
    a.y = (a.y + b.y) / 2;
    a.n += 1;
    a.r = rayon(a.n);
    a.vx = (a.vx + b.vx) / 2;
    a.vy = -70;
    a.age = 0.2;
    a.eclat = 1;
    suite = depuisFusion < 1.1 ? Math.min(3, suite + 1) : 1;
    depuisFusion = 0;
    ctx.multiplier(suite);
    ctx.marquer((a.n + 1) * (a.n + 2) * 2 * suite, a.x, a.y - a.r, a.n >= 6 ? 'Énorme' : undefined);
    son.noeud(Math.min(9, a.n + suite - 1));
    if (a.n >= 5) son.bonus();
    scene.gerbe(a.x, a.y, 8 + a.n * 4, TEINTES[a.n], 0.5 + a.n * 0.06);
    scene.ressentir(a.n >= 5 ? 'emerveillement' : 'joie', 0.8);
  }

  return {
    glisse: true,
    vies: 0,
    consigneY: zone.y + 8,
    demarrer() {
      tenue = tirer();
      suivante = tirer();
      scene.placer({ cx: viseur, cy: zone.y + 26, R, solForce: 0 });
      scene.ressentir('concentration', Infinity);
    },
    bas(x) { vise = true; viseur = borner(x, g, d); },
    bouge(x) { if (vise) viseur = borner(x, g, d); },
    haut() { if (vise) lacher(); vise = false; },
    image(dt) {
      t += dt;
      recharge = Math.max(0, recharge - dt);
      depuisFusion += dt;
      if (depuisFusion > 1.1 && suite > 1) { suite = 0; ctx.multiplier(1); }
      if (dt) { pas(dt / 2); pas(dt / 2); }
      const rt = rayon(tenue);
      const x = borner(viseur, g + rt + 1, d - rt - 1);
      scene.placer({ cx: suivre(scene.place?.cx ?? x, x, 24, dt), cy: zone.y + 26, R });
      scene.fixer(0, 0.7);

      poussieres(scene, zone, t, BLEU, { nombre: 14, vitesse: 6 });
      scene.trait(g - 3, ligne - 34, g - 3, sol + 3, 3, CYAN, 0.8);
      scene.trait(d + 3, ligne - 34, d + 3, sol + 3, 3, CYAN, 0.8);
      scene.trait(g - 3, sol + 3, d + 3, sol + 3, 3, CYAN, 0.8);
      // Au-dessus de cette ligne, le bocal déborde.
      const haute = billes.filter((b) => b.age > 1 && b.y - b.r < ligne);
      const alerte = billes.some((b) => b.age > 1 && b.y - b.r < ligne + 46);
      if (alerte) for (let k = 0; k < 12; k++) scene.neon(NEON.boite, g + ((k + 0.5) / 12) * large, ligne, large / 40, 1, CORROMPU, 0.4 + trop * 0.4);
      trop = haute.length ? trop + dt : Math.max(0, trop - dt * 2);
      if (trop > 1.6) ctx.terminer();

      if (recharge <= 0) {
        dessiner(x, zone.y + 62, rt, tenue, 1);
        scene.neon(NEON.boite, x, (zone.y + 62 + sol) / 2 + rt / 2, 0.7, (sol - zone.y - 62 - rt) / 2, TEINTES[tenue], vise ? 0.35 : 0.14);
      }
      const rs = Math.min(13, rayon(suivante) * 0.6);
      dessiner(zone.x + zone.l - 26, zone.y + 28, rs, suivante, 0.55);
      for (const b of billes) {
        b.eclat = Math.max(0, (b.eclat ?? 0) - dt * 3);
        const r = b.r * (1 + b.eclat * 0.12);
        dessiner(b.x, b.y, r, b.n, trop > 0 && b.y - b.r < ligne ? 0.55 + 0.45 * Math.sin(t * 20) : 1, b.eclat);
      }
    },
    /** Pour les parties automatiques des tests. */
    voir: () => ({ billes, tenue, suivante, g, d, sol, ligne, recharge, rayon }),
  };

  function dessiner(x, y, r, n, i, eclat = 0) {
    const c = TEINTES[n];
    scene.neon(NEON.disque, x, y, r, r, c, (0.2 + eclat * 0.5) * i);
    scene.neon(NEON.disque, x, y, r - 1.2, r - 1.2, c, 0.95 * i, { e: 2.2 });
    // Un signe par taille : on les reconnaît sans les couleurs.
    const cotes = n + 1;
    if (cotes <= 3) for (let k = 0; k < cotes; k++) scene.neon(NEON.disque, x + (k - (cotes - 1) / 2) * r * 0.42, y, r * 0.13, r * 0.13, BLANC, 0.9 * i);
    else if (cotes === 4) scene.neon(NEON.triangle, x, y, r * 0.4, r * 0.4, BLANC, 0.8 * i, { e: 1.8 });
    else if (cotes === 5) scene.neon(NEON.boite, x, y, r * 0.32, r * 0.32, BLANC, 0.8 * i, { e: 1.8 });
    else if (cotes === 6) scene.neon(NEON.hexagone, x, y, r * 0.4, r * 0.4, BLANC, 0.8 * i, { e: 1.8 });
    else scene.neon(NEON.eclat, x, y, r * (0.3 + cotes * 0.03), r * (0.3 + cotes * 0.03), BLANC, 0.9 * i, { rot: t * 0.3 });
  }
}

// Rebond : elle saute toute seule, de plus en plus haut. Le doigt la guide d'un côté à l'autre.
import { NEON } from '../rendu/scene.js';
import { poussieres } from './fond.js';
import { CYAN, BLEU, BLANC, VIOLET, AMBRE, VERT, CORROMPU, borner, suivre } from './couleurs.js';

export default function rebond(ctx) {
  const { scene, zone, son, hasard } = ctx;
  const R = borner(zone.l * 0.05, 15, 21);
  const G = 1250;
  const SAUT = 690;
  const hauteurSaut = (SAUT * SAUT) / (2 * G);
  const elle = { x: zone.cx, y: 0, vx: 0, vy: SAUT };
  let vue = 0;         // l'altitude du bas de l'écran
  let plus = 0;        // l'altitude la plus haute atteinte
  let compte = 0;
  let t = 0;
  let cible = null;
  let paliers = [];
  let choses = [];
  let dernier = 0;
  let invincible = 0;
  let suite = 0;
  const base = zone.y + zone.h - 30;
  const yDe = (alt) => base - (alt - vue);
  const larg = () => borner(zone.l * (0.24 - plus * 0.0000085), zone.l * 0.13, zone.l * 0.24);

  function semer() {
    while (dernier < vue + zone.h + 200) {
      const dur = Math.min(1, plus / 9000);
      dernier += hauteurSaut * (0.36 + hasard() * (0.22 + dur * 0.3));
      const x = zone.x + 40 + hasard() * (zone.l - 80);
      const h = hasard();
      const genre = dernier < 500 ? 'fixe' : h < 0.1 + dur * 0.22 ? 'mobile' : h < 0.2 + dur * 0.36 ? 'fragile' : h > 0.94 ? 'ressort' : 'fixe';
      paliers.push({ x, x0: x, alt: dernier, genre, p: hasard() * 6 });
      if (hasard() < 0.42) choses.push({ genre: 'lumiere', x: borner(x + (hasard() - 0.5) * 90, zone.x + 24, zone.x + zone.l - 24), alt: dernier + 46 + hasard() * 30 });
      // Un danger n'est jamais juste au-dessus d'un palier : on peut toujours passer.
      else if (dernier > 1100 && hasard() < 0.1 + dur * 0.16) choses.push({ genre: 'danger', x: x > zone.cx ? zone.x + 46 : zone.x + zone.l - 46, alt: dernier + 20, p: hasard() * 6 });
    }
  }

  function sauter(p) {
    const fort = p.genre === 'ressort';
    elle.vy = SAUT * (fort ? 1.62 : 1);
    if (p.genre === 'fragile') p.casse = 1;
    son[fort ? 'lancer' : 'rebond'](1);
    scene.sursaut(fort ? 0.6 : 0.24);
    if (fort) ctx.marquer(25, p.x, yDe(p.alt) - 20, 'Ressort');
  }

  return {
    glisse: true,
    vies: 3,
    demarrer() {
      paliers.push({ x: zone.cx, x0: zone.cx, alt: -8, genre: 'fixe', p: 0, large: zone.l * 0.4 });
      semer();
      scene.placer({ cx: elle.x, cy: yDe(elle.y) - R, R, solForce: 0 }, true);
      scene.ressentir('concentration', Infinity);
    },
    bas(x) { cible = x; },
    bouge(x) { cible = x; },
    haut() { cible = null; },
    image(dt) {
      t += dt;
      invincible = Math.max(0, invincible - dt);
      if (dt) {
        const voulue = cible === null ? 0 : borner((cible - elle.x) * 9, -620, 620);
        elle.vx = suivre(elle.vx, voulue, 14, dt);
        elle.x = borner(elle.x + elle.vx * dt, zone.x + R, zone.x + zone.l - R);
        const avant = elle.y;
        elle.vy -= G * dt;
        elle.y += elle.vy * dt;
        if (elle.vy < 0) {
          for (const p of paliers) {
            const demi = (p.large ?? larg()) / 2 + R * 0.45;
            if (p.casse || avant < p.alt || elle.y > p.alt || Math.abs(p.x - elle.x) > demi) continue;
            elle.y = p.alt;
            sauter(p);
            break;
          }
        }
        if (elle.y > plus) {
          plus = elle.y;
          const dizaines = Math.floor(plus / 40);
          if (dizaines > compte) { ctx.marquer(dizaines - compte); compte = dizaines; }
        }
        // L'écran monte un peu tout seul : on ne reste pas à l'abri sur le même palier.
        if (plus > 700) vue += Math.min(62, 6 + plus * 0.0045) * dt;
        vue = Math.max(vue, suivre(vue, Math.max(0, elle.y - zone.h * 0.42), 7, dt));
        // Tombée hors de l'écran : une vie, et une main la remonte.
        if (elle.y < vue - 60) {
          suite = 0;
          ctx.multiplier(1);
          ctx.blesser(elle.x, zone.y + zone.h - 20);
          elle.y = vue + 6;
          elle.vy = SAUT * 1.45;
          invincible = 1.6;
        }
        semer();
        paliers = paliers.filter((p) => p.alt > vue - 40);
        for (const p of paliers) if (p.casse > 9) p.casse = 0; // il repousse
        choses = choses.filter((c) => c.alt > vue - 40 && !c.prise);
      }
      const x = elle.x;
      const y = yDe(elle.y) - R;
      scene.placer({ cx: x, cy: y, R }, true);
      scene.fixer(borner(elle.vx / 500, -0.8, 0.8), elle.vy > 0 ? -0.6 : 0.6);
      scene.lumiere = invincible > 0 ? 0.55 + 0.45 * Math.sin(t * 34) : 1;

      poussieres(scene, zone, t, plus > 4000 ? VIOLET : BLEU, { nombre: 22, vitesse: -8, elan: -vue * 0.4 });
      for (const p of paliers) {
        if (p.genre === 'mobile') p.x = p.x0 + Math.sin(t * 1.4 + p.p) * Math.min(70, p.x0 - zone.x - 30, zone.x + zone.l - 30 - p.x0);
        if (p.casse) p.casse += dt * 2.6;
        const py = yDe(p.alt) + (p.casse ? (p.casse - 1) * 50 : 0);
        const l = (p.large ?? larg()) / 2;
        const c = { fixe: CYAN, mobile: VIOLET, fragile: [0.75, 0.8, 0.95], ressort: VERT }[p.genre];
        const i = p.casse ? Math.max(0, 1.4 - p.casse) * 2 : 1;
        if (p.genre === 'fragile') for (const k of [-0.68, 0, 0.68]) scene.neon(NEON.boite, p.x + k * l, py + 5, l * 0.27, 3.4, c, 0.8 * i, { p: 2, rot: p.casse ? k * (p.casse - 1) * 2 : 0 });
        else scene.neon(NEON.boite, p.x, py + 5, l, 4, c, 0.9, { p: 4, e: p.genre === 'mobile' ? 1.8 : 0 });
        if (p.genre === 'ressort') scene.neon(NEON.triangle, p.x, py - 7, 8, 8, VERT, 1, { e: 2 });
      }
      for (const c of choses) {
        const cy = yDe(c.alt);
        if (c.genre === 'lumiere') {
          scene.neon(NEON.eclat, c.x, cy, 9 + Math.sin(t * 5 + c.x), 9 + Math.sin(t * 5 + c.x), AMBRE, 1);
          scene.neon(NEON.halo, c.x, cy, 24, 24, AMBRE, 0.4);
          if (dt && Math.hypot(c.x - x, cy - y) < R + 15) {
            c.prise = true;
            suite += 1;
            const fois = 1 + Math.min(4, Math.floor(suite / 5));
            ctx.multiplier(fois);
            ctx.marquer(12 * fois, c.x, cy);
            son.etincelle(suite);
            scene.gerbe(c.x, cy, 8, AMBRE, 0.5);
          }
        } else {
          const cx = c.x + Math.sin(t * 1.1 + c.p) * 22;
          scene.neon(NEON.eclat, cx, cy, 21, 21, CORROMPU, 0.95, { rot: t * 1.4 });
          scene.neon(NEON.disque, cx, cy, 13, 13, CORROMPU, 0.8, { e: 2 });
          scene.neon(NEON.halo, cx, cy, 38, 38, CORROMPU, 0.35);
          if (dt && invincible <= 0 && Math.hypot(cx - x, cy - y) < R + 11) {
            invincible = 1.5;
            suite = 0;
            ctx.multiplier(1);
            ctx.blesser(cx, cy);
            elle.vy = Math.max(elle.vy, SAUT * 0.7);
          }
        }
      }
      scene.neon(NEON.halo, zone.cx, zone.y + zone.h + 12, zone.l * 0.6, 40, BLANC, 0.1);
    },
    voir: () => ({ elle, paliers, choses, vue, larg: larg(), R, SAUT, G, hauteurSaut }),
  };
}

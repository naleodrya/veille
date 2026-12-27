// Lucioles : des lumières naissent et s'éteignent. Les attraper avant, sans toucher les roses.
import { NEON } from '../rendu/scene.js';
import { poussieres, elanVisible } from './fond.js';
import { BLEU, CYAN, BLANC, CORROMPU, AMBRE, borner } from './couleurs.js';

export default function lucioles(ctx) {
  const { scene, zone, son, hasard } = ctx;
  const R = borner(zone.l * 0.06, 18, 28);
  const taille = borner(zone.l * 0.055, 17, 25);
  const elle = { x: zone.cx, y: zone.y + zone.h - R * 1.9 };
  const haut = zone.y + 86;
  const bas = elle.y - R * 2 - taille * 2;
  let t = 0;
  let attente = 0.4;
  let points = [];
  let suite = 0;
  let fois = 1;

  const duree = () => Math.max(0.2, 2.3 - t * 0.022);
  const intervalle = () => Math.max(0.34, 0.95 - t * 0.011);

  function naitre() {
    for (let essai = 0; essai < 20; essai++) {
      const x = zone.x + taille * 2 + hasard() * (zone.l - taille * 4);
      const y = haut + hasard() * (bas - haut);
      if (points.some((p) => Math.hypot(p.x - x, p.y - y) < taille * 3)) continue;
      const rose = t > 6 && hasard() < 0.22;
      const or = !rose && hasard() < 0.08;
      points.push({ x, y, rose, or, age: 0, vie: duree() * (or ? 0.75 : 1) });
      return;
    }
  }

  function casserSuite() {
    suite = 0;
    fois = 1;
    ctx.multiplier(1);
  }

  return {
    vies: 3,
    demarrer() {
      scene.placer({ cx: elle.x, cy: elle.y, R, solForce: 0 });
      scene.ressentir('concentration', Infinity);
    },
    bas(x, y) {
      let choisi = null;
      let proche = taille + 26;
      for (const p of points) {
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < proche) {
          proche = d;
          choisi = p;
        }
      }
      if (!choisi) return;
      points = points.filter((p) => p !== choisi);
      scene.regarder(choisi.x, choisi.y);
      if (choisi.rose) {
        casserSuite();
        ctx.blesser(choisi.x, choisi.y);
        return;
      }
      suite += 1;
      const n = 1 + Math.min(4, Math.floor(suite / 5));
      if (n !== fois) {
        fois = n;
        ctx.multiplier(fois);
      }
      // Attraper vite rapporte un peu plus.
      const vif = choisi.age < choisi.vie * 0.45 ? 5 : 0;
      ctx.marquer(((choisi.or ? 50 : 10) + vif) * fois, choisi.x, choisi.y - taille);
      son.noeud(Math.min(6, suite % 7));
      scene.gerbe(choisi.x, choisi.y, choisi.or ? 26 : 9, choisi.or ? AMBRE : CYAN, 0.6);
    },
    image(dt) {
      t += dt;
      attente -= dt;
      if (attente <= 0 && dt > 0) {
        attente = intervalle();
        naitre();
      }
      const eteintes = [];
      for (const p of points) {
        p.age += dt;
        if (p.age >= p.vie) eteintes.push(p);
      }
      if (eteintes.length) {
        points = points.filter((p) => p.age < p.vie);
        const perdue = eteintes.find((p) => !p.rose);
        if (perdue) {
          casserSuite();
          ctx.blesser(perdue.x, perdue.y);
        }
      }
      poussieres(scene, zone, t, BLEU, { nombre: 34 });
      elanVisible(scene, zone, fois, t, CYAN);
      for (const p of points) {
        const reste = 1 - p.age / p.vie;
        const c = p.rose ? CORROMPU : p.or ? AMBRE : CYAN;
        const q = taille * Math.min(1, 0.4 + p.age * 5);
        scene.neon(NEON.halo, p.x, p.y, q * 2.6, q * 2.6, c, 0.35 + reste * 0.3);
        // Les roses sont hérissées : on les reconnaît sans les couleurs.
        if (p.rose) scene.neon(NEON.eclat, p.x, p.y, q, q, c, 1, { rot: t * 1.5 });
        else scene.neon(NEON.disque, p.x, p.y, q * 0.5, q * 0.5, p.or ? AMBRE : BLANC, 1);
        scene.neon(NEON.arc, p.x, p.y, q, q, c, 0.8, { e: 2, p: Math.PI * reste });
      }
    },
    voir: () => ({ points }),
  };
}

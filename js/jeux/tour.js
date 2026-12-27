// Tour : un palier glisse, un toucher le pose. Ce qui dépasse tombe. Elle monte avec la tour.
import { NEON } from '../rendu/scene.js';
import { poussieres, elanVisible } from './fond.js';
import { CYAN, BLEU, BLANC, VIOLET, AMBRE, borner, suivre, meler } from './couleurs.js';

export default function tour(ctx) {
  const { scene, zone, son, hasard } = ctx;
  const R = borner(zone.l * 0.048, 15, 22);
  const epais = borner(zone.h * 0.042, 24, 32);
  const sol = zone.y + zone.h - 36;
  const depart = zone.l * 0.52;
  const paliers = [{ x: zone.cx, l: depart }];
  let mobile = null;
  let chutes = [];
  let decalage = 0;
  let parfaits = 0;
  let t = 0;
  let elleY = sol - epais * 1.5 - R * 1.6;

  const yDe = (i) => sol - i * epais + decalage;

  function nouveau() {
    const dessus = paliers[paliers.length - 1];
    const cote = hasard() < 0.5 ? -1 : 1;
    const vitesse = Math.min(zone.l * 1.15, zone.l * (0.42 + paliers.length * 0.022));
    mobile = { x: cote < 0 ? zone.x + dessus.l / 2 : zone.x + zone.l - dessus.l / 2, l: dessus.l, v: -cote * vitesse };
  }

  function poser() {
    const dessus = paliers[paliers.length - 1];
    const ecart = mobile.x - dessus.x;
    const commun = mobile.l - Math.abs(ecart);
    const y = yDe(paliers.length);
    if (commun <= 3) {
      chutes.push({ x: mobile.x, y, l: mobile.l, v: 0 });
      parfaits = 0;
      ctx.multiplier(1);
      ctx.blesser(mobile.x, y);
      nouveau();
      return;
    }
    const juste = Math.abs(ecart) < 6;
    parfaits = juste ? parfaits + 1 : 0;
    // La tour s'affine toujours un peu ; cinq poses parfaites de suite l'élargissent.
    let l = (juste ? mobile.l : commun) - 1 - Math.floor(paliers.length / 30);
    if (parfaits && parfaits % 5 === 0 && paliers.length < 40) l = Math.min(depart, l + 26);
    const x = juste ? dessus.x : dessus.x + ecart / 2;
    if (!juste) chutes.push({ x: x + Math.sign(ecart) * (commun / 2 + Math.abs(ecart) / 2), y, l: Math.abs(ecart), v: 0 });
    if (l <= 8) {
      ctx.terminer();
      return;
    }
    paliers.push({ x, l });
    const fois = 1 + Math.min(4, parfaits);
    ctx.multiplier(fois);
    ctx.marquer(20 * fois, x, y - epais, juste ? 'Parfait' : undefined);
    son.noeud(Math.min(6, parfaits));
    if (juste) scene.gerbe(x, y, 18, BLANC, 0.6);
    scene.sursaut(0.3);
    nouveau();
  }

  return {
    vies: 3,
    demarrer() {
      scene.placer({ cx: zone.cx, cy: elleY, R, solForce: 0 });
      scene.ressentir('concentration', Infinity);
      nouveau();
    },
    bas() {
      if (mobile) poser();
    },
    image(dt) {
      if (mobile) {
        mobile.x += mobile.v * dt;
        const min = zone.x + mobile.l / 2;
        const max = zone.x + zone.l - mobile.l / 2;
        if (mobile.x < min || mobile.x > max) {
          mobile.v = -mobile.v;
          mobile.x = borner(mobile.x, min, max);
        }
      }
      decalage = suivre(decalage, Math.max(0, (paliers.length - 7) * epais), 6, dt);
      const dessus = paliers[paliers.length - 1];
      // Au-dessus du palier qui glisse, pour ne jamais le cacher.
      elleY = suivre(elleY, yDe(paliers.length) - epais / 2 - R * 1.6, 9, dt);
      scene.placer({ cx: dessus.x, cy: elleY, R, solForce: 0 });
      t += dt;
      // Les poussières descendent avec la tour : on se sent monter.
      poussieres(scene, zone, t, BLEU, { nombre: 34, vitesse: 6, elan: -decalage * 0.5 });
      elanVisible(scene, zone, 1 + Math.min(4, parfaits), t, VIOLET);
      for (let k = 10; k <= paliers.length + 10; k += 10) {
        const y = yDe(k);
        if (y < zone.y + 70 || y > zone.y + zone.h) continue;
        for (let x = zone.x + 10; x < zone.x + zone.l - 10; x += 22) scene.trait(x, y, x + 9, y, 1.4, AMBRE, 0.35);
      }
      scene.trait(zone.x + 24, sol + epais / 2 + decalage, zone.x + zone.l - 24, sol + epais / 2 + decalage, 2.5, BLEU, 0.6);
      paliers.forEach((p, i) => {
        const y = yDe(i);
        if (y > zone.y + zone.h + epais) return;
        const c = meler(BLEU, i % 10 === 9 ? AMBRE : VIOLET, (i % 10) / 10);
        scene.neon(NEON.boite, p.x, y, p.l / 2, epais / 2 - 2, c, 0.85, { e: 2, p: 5 });
        scene.neon(NEON.boite, p.x, y, p.l / 2, epais / 2 - 2, c, 0.16, { p: 5 });
      });
      if (mobile) {
        const y = yDe(paliers.length);
        scene.neon(NEON.boite, mobile.x, y, mobile.l / 2, epais / 2 - 2, CYAN, 1, { e: 2.4, p: 5 });
      }
      chutes = chutes.filter((c) => c.y < zone.y + zone.h + 60);
      for (const c of chutes) {
        c.v += 1400 * dt;
        c.y += c.v * dt;
        scene.neon(NEON.boite, c.x, c.y, c.l / 2, epais / 2 - 2, BLEU, 0.45, { e: 1.5, p: 5 });
      }
    },
    voir: () => ({ mobile, dessus: paliers[paliers.length - 1], hauteur: paliers.length - 1 }),
  };
}

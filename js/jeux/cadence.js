// Cadence : quatre fils, des notes qui descendent. Une mélodie nouvelle à chaque partie, de plus en plus vive.
import { NEON } from '../rendu/scene.js';
import { elanVisible } from './fond.js';
import { CYAN, BLANC, VIOLET, ROSE, AMBRE, BLEU, CORROMPU, borner, suivre } from './couleurs.js';

const FILS = [CYAN, VIOLET, ROSE, AMBRE];

export default function cadence(ctx) {
  const { scene, zone, son, hasard } = ctx;
  const R = borner(zone.l * 0.06, 18, 25);
  const large = Math.min(zone.l - 24, 380);
  const pas = large / 4;
  const xDe = (k) => zone.cx + (k - 1.5) * pas;
  const but = zone.y + zone.h - Math.min(110, zone.h * 0.18);
  const haut = zone.y + 58;
  const fenetre = 0.15;
  let t = 0;
  let battement = 0;   // la prochaine demi-mesure à écrire
  let quand = 1.5;     // l'heure de cette demi-mesure
  let notes = [];
  let suite = 0;
  let k0 = 1;
  let motif = [];
  let mesure = 0;
  const appui = [0, 0, 0, 0];
  let clin = 0;

  const vitesse = () => 1.75 - Math.min(0.75, t * 0.011); // secondes de chute
  const demi = () => 0.36 - Math.min(0.2, t * 0.0018);    // durée d'une croche

  /** Un motif de huit croches, répété puis changé : c'est ce qui en fait une mélodie. */
  function ecrireMotif() {
    const dense = Math.min(0.82, 0.42 + t * 0.006);
    motif = Array.from({ length: 8 }, (_, i) => {
      if (i % 4 === 0 || hasard() < dense * (i % 2 ? 0.75 : 1)) {
        const saut = [-1, 1, 1, -1, 2, -2, 0][Math.floor(hasard() * 7)];
        k0 = k0 + saut < 0 || k0 + saut > 3 ? k0 - saut : k0 + saut;
        k0 = borner(k0, 0, 3);
        const accord = t > 25 && i === 0 && hasard() < 0.35;
        return accord ? [k0, (k0 + 2) % 4] : [k0];
      }
      return [];
    });
  }

  function rater(n) {
    n.rate = true;
    suite = 0;
    ctx.multiplier(1);
    ctx.blesser(xDe(n.k), but);
  }

  return {
    vies: 5,
    demarrer() {
      scene.placer({ cx: zone.cx, cy: zone.y + 28, R, solForce: 0 });
      scene.ressentir('ecoute', Infinity);
      scene.fixer(0, 0.5);
      ecrireMotif();
    },
    bas(x, y) {
      if (y < zone.y + zone.h * 0.3) return;
      const k = borner(Math.floor((x - (zone.cx - large / 2)) / pas), 0, 3);
      appui[k] = 1;
      const n = notes.filter((q) => q.k === k && !q.fait && !q.rate && Math.abs(q.quand - t) < fenetre + 0.05).sort((a, b) => a.quand - b.quand)[0];
      if (!n) {
        // Une touche dans le vide coupe l'élan, sans coûter de vie.
        if (suite) { suite = 0; ctx.multiplier(1); }
        son.rebond();
        return;
      }
      const ecart = Math.abs(n.quand - t);
      n.fait = true;
      suite += 1;
      const fois = 1 + Math.min(4, Math.floor(suite / 12));
      ctx.multiplier(fois);
      const parfait = ecart < 0.055;
      ctx.marquer((parfait ? 15 : 10) * fois, xDe(k), but - 40, parfait && suite % 4 === 0 ? 'Pile' : undefined);
      son.noeud(n.ton);
      if (parfait) scene.gerbe(xDe(k), but, 9, FILS[k], 0.55);
      scene.sursaut(parfait ? 0.32 : 0.18);
      clin = 1;
      if (suite === 24) scene.ressentir('joie', 2);
    },
    image(dt) {
      t += dt;
      while (quand < t + vitesse() + 0.1) {
        const i = battement % 8;
        for (const k of motif[i]) notes.push({ k, quand, ton: k * 2 + (mesure % 4 === 3 ? 1 : 0) + (i === 6 ? 1 : 0) });
        battement += 1;
        quand += demi();
        if (battement % 8 === 0) { mesure += 1; if (mesure % 2 === 0) ecrireMotif(); }
      }
      clin = suivre(clin, 0, 6, dt);
      scene.placer({ cx: zone.cx + Math.sin(t * 2.2) * 8, cy: zone.y + 28 - clin * 4, R });
      const niveau = 1 + Math.min(4, Math.floor(suite / 12));
      elanVisible(scene, zone, niveau, t, VIOLET);
      for (let k = 0; k < 4; k++) {
        appui[k] = suivre(appui[k], 0, 7, dt);
        scene.neon(NEON.boite, xDe(k), (haut + but) / 2 + 20, 0.8, (but - haut) / 2 + 20, FILS[k], 0.25 + appui[k] * 0.4);
        scene.neon(NEON.disque, xDe(k), but, pas * 0.32, pas * 0.32, FILS[k], 0.55 + appui[k] * 0.45, { e: 2 });
        if (appui[k] > 0.05) scene.neon(NEON.halo, xDe(k), but, pas * 0.7, pas * 0.7, FILS[k], appui[k] * 0.7);
      }
      scene.trait(zone.cx - large / 2, but, zone.cx + large / 2, but, 1, BLEU, 0.4);
      const chute = vitesse();
      notes = notes.filter((n) => {
        if (n.fait) return false;
        const p = 1 - (n.quand - t) / chute;
        const y = haut + (but - haut) * p;
        if (dt && !n.rate && t - n.quand > fenetre) rater(n);
        if (y > zone.y + zone.h + 20) return false;
        if (p < 0) return true;
        const c = n.rate ? CORROMPU : FILS[n.k];
        const r = pas * 0.27 * (0.55 + 0.45 * Math.min(1, p));
        const i = Math.min(1, p * 5) * (n.rate ? 0.4 : 1);
        scene.neon(NEON.disque, xDe(n.k), y, r, r, c, 0.4 * i);
        scene.neon(NEON.disque, xDe(n.k), y, r, r, c, i, { e: 2.6 });
        scene.neon(NEON.disque, xDe(n.k), y, r * 0.3, r * 0.3, BLANC, i);
        return true;
      });
    },
    voir: () => ({ notes, t, xDe, but, fenetre }),
  };
}

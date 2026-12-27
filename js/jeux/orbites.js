// Orbites : elle tourne toute seule, un toucher la fait changer d'orbite.
import { NEON } from '../rendu/scene.js';
import { CYAN, BLEU, BLANC, CORROMPU, VIOLET, borner, suivre } from './couleurs.js';

const TOUR = Math.PI * 2;
const ecartAngle = (a, b) => {
  const d = (((a - b) % TOUR) + TOUR) % TOUR;
  return d > Math.PI ? d - TOUR : d;
};

export default function orbites(ctx) {
  const { scene, zone, son, hasard } = ctx;
  const R = borner(zone.l * 0.05, 16, 23);
  const rayons = [zone.l * 0.225, zone.l * 0.385];
  const cx = zone.cx;
  const cy = zone.y + Math.min(zone.h * 0.47, zone.h - rayons[1] - 40);
  let t = 0;
  let a = -Math.PI / 2;
  let sens = 1;
  let orbite = 0;
  let r = rayons[0];
  let vague = 0;
  let depuis = 0;
  let entracte = 0.4;
  let lumieres = [];
  let barres = [];
  let invincible = 0;
  let fois = 1;
  let sansFaute = true;
  let pulsation = 0;
  const trace = [];

  const vitesse = () => Math.min(3.3, 1.55 + vague * 0.13);
  const libre = (angle, k, marge) => barres.every((b) => b.k !== k || Math.abs(ecartAngle(angle, b.a)) > b.demi + marge);

  function nouvelleVague() {
    vague += 1;
    depuis = 0;
    sansFaute = true;
    if (vague > 4 && vague % 2) sens = -sens;
    const w = vitesse();
    // Assez de temps pour réagir entre deux barrières, à n'importe quelle vitesse.
    const place = TOUR - 1.9;
    const nombre = Math.min(1 + Math.ceil(vague * 0.75), Math.max(2, Math.floor(place / (0.50 * w))));
    barres = [];
    for (let i = 0; i < nombre; i++) {
      const base = a + sens * (1.35 + ((i + 0.5) * place) / nombre + (hasard() - 0.5) * 0.25);
      const k = i && hasard() < 0.68 ? 1 - barres[i - 1].k : Math.floor(hasard() * 2);
      const mobile = vague > 5 && hasard() < 0.4;
      barres.push({ a: base, k, demi: (k ? 0.13 : 0.2) + hasard() * 0.07, w: mobile ? sens * -0.32 : 0, age: 0 });
    }
    lumieres = [];
    const total = Math.min(6 + Math.floor(vague / 2), 11);
    for (let essai = 0; lumieres.length < total && essai < 300; essai++) {
      const angle = a + sens * (0.9 + hasard() * (TOUR - 1.1));
      const k = Math.floor(hasard() * 2);
      if (!libre(angle, k, 0.2)) continue;
      if (lumieres.some((l) => Math.abs(ecartAngle(l.a, angle)) < 0.3 && (l.k === k || Math.abs(ecartAngle(l.a, angle)) < 0.22))) continue;
      lumieres.push({ a: angle, k, age: -lumieres.length * 0.05 });
    }
    if (vague > 1) ctx.annoncer(sens < 0 && vague > 4 && vague % 2 ? 'Demi-tour' : `Vague ${vague}`);
  }

  return {
    vies: 3,
    demarrer() {
      scene.placer({ cx: cx + Math.cos(a) * r, cy: cy + Math.sin(a) * r, R, solForce: 0 });
      scene.ressentir('concentration', Infinity);
    },
    bas() {
      orbite = 1 - orbite;
      son.saut(orbite);
      scene.sursaut(0.25);
    },
    image(dt) {
      t += dt;
      depuis += dt;
      if (entracte > 0) {
        entracte -= dt;
        if (entracte <= 0) nouvelleVague();
      }
      const w = vitesse();
      a += sens * w * dt;
      r = suivre(r, rayons[orbite], 19, dt);
      invincible = Math.max(0, invincible - dt);
      pulsation = suivre(pulsation, 0, 4, dt);
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      scene.placer({ cx: x, cy: y, R }, true);
      scene.fixer(-Math.sin(a) * sens * 0.7, -Math.cos(a) * sens * 0.6);
      scene.lumiere = invincible > 0 ? 0.55 + 0.45 * Math.sin(t * 34) : 1;

      // Les orbites et l'astre
      for (const [i, q] of rayons.entries()) {
        scene.neon(NEON.disque, cx, cy, q, q, BLEU, i === orbite ? 0.55 : 0.3, { e: 1.6 });
      }
      const e = 15 + pulsation * 9 + Math.sin(t * 2.2) * 1.5;
      scene.neon(NEON.eclat, cx, cy, e * 1.7, e * 1.7, BLANC, 0.85, { rot: t * 0.35 });
      scene.neon(NEON.halo, cx, cy, 74 + pulsation * 40, 74 + pulsation * 40, BLEU, 0.5);
      scene.neon(NEON.arc, cx, cy, 34, 34, CYAN, 0.45, { e: 1.6, p: 0.8, rot: -t * 0.8 });
      scene.neon(NEON.arc, cx, cy, 34, 34, VIOLET, 0.45, { e: 1.6, p: 0.6, rot: -t * 0.8 + Math.PI });

      if (dt) trace.unshift([x, y]);
      trace.length = Math.min(trace.length, 15);
      trace.forEach(([px, py], i) => scene.neon(NEON.halo, px, py, R * (1 - i * 0.045), R * (1 - i * 0.045), CYAN, 0.2 * (1 - i / 15)));

      for (const b of barres) {
        b.age += dt;
        if (b.fin) b.fin = Math.max(0, b.fin - dt * 3);
        // Si une vague dure, les barrières se mettent à dériver : on ne reste pas à l'abri.
        b.a += (b.w + (depuis > 13 ? 0.25 : 0)) * dt;
        const pret = b.age > 0.55;
        const force = b.fin !== undefined ? b.fin : pret ? 1 : 0.25 + 0.3 * Math.sin(b.age * 24);
        scene.neon(NEON.arc, cx, cy, rayons[b.k], rayons[b.k], CORROMPU, 1.05 * force, { e: 9, p: b.demi, rot: b.a + Math.PI / 2 });
        scene.neon(NEON.halo, cx + Math.cos(b.a) * rayons[b.k], cy + Math.sin(b.a) * rayons[b.k], 44, 44, CORROMPU, 0.36 * force);
        if (!dt || !pret || b.fin !== undefined || invincible > 0) continue;
        const surElle = Math.abs(r - rayons[b.k]) < R * 0.55 + 4;
        if (surElle && Math.abs(ecartAngle(a, b.a)) < b.demi + (R * 0.42) / rayons[b.k]) {
          invincible = 1.6;
          sansFaute = false;
          fois = 1;
          ctx.multiplier(1);
          ctx.blesser(x, y);
        }
      }

      lumieres = lumieres.filter((l) => {
        l.age += dt;
        const k = borner(l.age * 3, 0, 1);
        const lx = cx + Math.cos(l.a) * rayons[l.k];
        const ly = cy + Math.sin(l.a) * rayons[l.k];
        if (dt && Math.hypot(lx - x, ly - y) < R + 9) {
          ctx.marquer(10 * fois);
          son.etincelle(12 - lumieres.length + vague);
          scene.gerbe(lx, ly, 6, CYAN, 0.45);
          scene.parler(0.5);
          pulsation = Math.min(1, pulsation + 0.35);
          return false;
        }
        const q = (8 + Math.sin(t * 5 + l.a * 3)) * k;
        scene.neon(NEON.eclat, lx, ly, q, q, BLANC, 1.05);
        scene.neon(NEON.halo, lx, ly, 20 * k, 20 * k, CYAN, 0.36);
        return true;
      });

      if (dt && !lumieres.length && entracte <= 0 && vague) {
        entracte = 0.55;
        for (const b of barres) b.fin = 1;
        if (sansFaute && fois < 5) {
          fois += 1;
          ctx.multiplier(fois);
        }
        ctx.marquer(20 + vague * 5, cx, cy - 52);
        son.vague();
        pulsation = 1;
        scene.ressentir('joie', 0.8);
        setTimeout(() => ctx.enCours() && scene.ressentir('concentration', Infinity), 820);
      }
    },
    voir: () => ({ a, sens, orbite, r, rayons, barres, lumieres, w: vitesse(), R, vague, ecartAngle, invincible }),
  };
}

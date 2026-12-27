// Ricochet : on la tend comme une fronde, elle rebondit et casse la corruption.
import { NEON } from '../rendu/scene.js';
import { CYAN, BLEU, BLANC, CORROMPU, VIOLET, AMBRE, VERT, meler, borner, entre, suivre } from './couleurs.js';

export default function ricochet(ctx) {
  const { scene, zone, son, hasard } = ctx;
  const R = borner(zone.l * 0.06, 19, 27);
  const corps = R * 0.8;
  const bords = { g: zone.x + 14, d: zone.x + zone.l - 14, h: zone.y + 6, b: zone.y + zone.h - 6 };
  const depart = { x: zone.cx, y: bords.b - 74 };
  const elle = { ...depart, vx: 0, vy: 0 };
  let etape = 'vise'; // vise, vole, revient, passe
  let t = 0;
  let vol = 0;
  let niveau = 0;
  let tirs = 0;
  let chaine = 0;
  let cristaux = [];
  let lumieres = [];
  let murs = [];
  let tire = null;
  let attente = 0;
  const trace = [];

  const VITESSE = 960 * borner(zone.h / 770, 0.75, 1.1);
  const DUREE = 3.1;

  function nouveauNiveau() {
    niveau += 1;
    tirs = 3 + (niveau > 2 ? 1 : 0) + (niveau > 6 ? 1 : 0);
    ctx.essais(tirs);
    cristaux = [];
    lumieres = [];
    murs = [];
    const n = Math.min(3 + niveau, 11);
    const haut = bords.h + 34;
    const bas = depart.y - 190;
    const libre = (x, y, d) => [...cristaux, ...lumieres].every((c) => Math.hypot(c.x - x, c.y - y) > d);
    // Un dessin en miroir sur deux : plus joli, et plus facile à lire.
    const miroir = niveau % 2 === 1;
    for (let essai = 0; cristaux.length < n && essai < 500; essai++) {
      const x = entre(bords.g + 28, miroir ? zone.cx - 22 : bords.d - 28, hasard());
      const y = entre(haut, bas, hasard());
      if (!libre(x, y, 62)) continue;
      const pv = 1 + (hasard() < niveau * 0.07 ? 1 : 0) + (hasard() < (niveau - 5) * 0.06 ? 1 : 0);
      const mobile = niveau > 4 && hasard() < 0.25 ? 24 + hasard() * 26 : 0;
      const phase = hasard() * 6;
      const un = { x, y, bx: x, r: 19, pv, max: pv, mobile, phase, age: -cristaux.length * 0.04, choc: 0 };
      cristaux.push(un);
      if (miroir && cristaux.length < n) cristaux.push({ ...un, x: 2 * zone.cx - x, bx: 2 * zone.cx - x, mobile: -mobile, age: un.age });
    }
    if (niveau > 2) {
      const m = Math.min(1 + Math.floor(niveau / 3), 3);
      for (let i = 0; i < m; i++) {
        const x = entre(bords.g + 60, bords.d - 60, hasard());
        const y = entre(haut + 30, bas + 40, hasard());
        if (libre(x, y, 66)) murs.push({ x, y, l: 38, rot: (hasard() - 0.5) * 1.6 });
      }
    }
    for (let essai = 0; lumieres.length < 3 && essai < 100; essai++) {
      const x = entre(bords.g + 24, bords.d - 24, hasard());
      const y = entre(haut, bas + 60, hasard());
      if (libre(x, y, 48)) lumieres.push({ x, y, p: hasard() * 6 });
    }
    if (niveau > 1) ctx.annoncer(`Niveau ${niveau}`);
  }

  /** Avance une bille d'un petit pas et la fait rebondir. Renvoie ce qu'elle a touché. */
  function pas(b, dt, fantome) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    let touche = null;
    if (b.x < bords.g + corps) { b.x = bords.g + corps; b.vx = Math.abs(b.vx); touche = 'mur'; }
    if (b.x > bords.d - corps) { b.x = bords.d - corps; b.vx = -Math.abs(b.vx); touche = 'mur'; }
    if (b.y < bords.h + corps) { b.y = bords.h + corps; b.vy = Math.abs(b.vy); touche = 'mur'; }
    if (b.y > bords.b - corps) { b.y = bords.b - corps; b.vy = -Math.abs(b.vy); touche = 'mur'; }
    for (const m of murs) {
      const ux = Math.cos(m.rot);
      const uy = Math.sin(m.rot);
      const k = borner((b.x - m.x) * ux + (b.y - m.y) * uy, -m.l, m.l);
      if (renvoyer(b, m.x + ux * k, m.y + uy * k, corps + 5)) touche = 'mur';
    }
    for (const c of cristaux) {
      if (renvoyer(b, c.x, c.y, corps + c.r)) return fantome ? 'cristal' : c;
    }
    return touche;
  }

  function renvoyer(b, x, y, distance) {
    const dx = b.x - x;
    const dy = b.y - y;
    const d = Math.hypot(dx, dy);
    if (d >= distance || d === 0) return false;
    const nx = dx / d;
    const ny = dy / d;
    const vn = b.vx * nx + b.vy * ny;
    b.x = x + nx * distance;
    b.y = y + ny * distance;
    if (vn < 0) {
      b.vx -= 2 * vn * nx;
      b.vy -= 2 * vn * ny;
    }
    return vn < 0;
  }

  function frapper(c) {
    chaine += 1;
    c.pv -= 1;
    c.choc = 1;
    ctx.marquer(10 * chaine, c.x, c.y - 26);
    if (chaine > 1) ctx.multiplier(chaine);
    son.etincelle(chaine + 2);
    scene.sursaut(0.3);
    scene.gerbe(c.x, c.y, c.pv ? 8 : 22, c.pv ? CORROMPU : CYAN, c.pv ? 0.5 : 0.9);
    if (!c.pv) son.briser();
  }

  function finDuVol() {
    ctx.multiplier(1);
    if (!cristaux.length) {
      etape = 'passe';
      attente = 1;
      if (tirs) ctx.marquer(tirs * 40, depart.x, depart.y - 60, tirs > 1 ? `${tirs} tirs gardés` : 'un tir gardé');
      son.vague();
      scene.ressentir('joie', 1);
    } else if (!tirs) {
      etape = 'fin';
      attente = 0.7;
      scene.ressentir('gene', 2);
    } else {
      etape = 'vise';
      scene.ressentir('concentration', Infinity);
    }
  }

  const visee = () => {
    const dx = tire.x0 - tire.x;
    const dy = tire.y0 - tire.y;
    const d = Math.hypot(dx, dy);
    if (d < 22) return null;
    const force = borner(d / 110, 0.45, 1);
    return { x: dx / d, y: dy / d, force };
  };

  return {
    glisse: true,
    vies: 0,
    demarrer() {
      scene.placer({ cx: depart.x, cy: depart.y, R, solForce: 0 });
      scene.ressentir('concentration', Infinity);
      nouveauNiveau();
    },
    bas(x, y) {
      if (etape === 'vise') tire = { x0: x, y0: y, x, y };
    },
    bouge(x, y) {
      if (!tire) return;
      Object.assign(tire, { x, y });
    },
    haut() {
      if (!tire) return;
      const v = visee();
      tire = null;
      if (!v || etape !== 'vise') return;
      etape = 'vole';
      vol = 0;
      chaine = 0;
      tirs -= 1;
      ctx.essais(tirs);
      elle.vx = v.x * VITESSE * v.force;
      elle.vy = v.y * VITESSE * v.force;
      son.lancer(v.force);
      scene.ressentir('emerveillement', Infinity);
    },
    image(dt) {
      t += dt;
      for (const c of cristaux) {
        c.age += dt;
        c.choc = suivre(c.choc, 0, 6, dt);
        if (c.mobile) c.x = c.bx + Math.sin(t * 1.3 + c.phase) * c.mobile;
      }

      if (etape === 'vole' && dt) {
        vol += dt;
        const petits = 6;
        for (let i = 0; i < petits; i++) {
          const touche = pas(elle, dt / petits);
          if (touche === 'mur') son.rebond();
          else if (touche) frapper(touche);
        }
        cristaux = cristaux.filter((c) => c.pv > 0);
        lumieres = lumieres.filter((l) => {
          if (Math.hypot(l.x - elle.x, l.y - elle.y) > R + 12) return true;
          ctx.marquer(25, l.x, l.y - 18);
          son.bonus();
          scene.gerbe(l.x, l.y, 12, CYAN, 0.6);
          return false;
        });
        const frein = vol > DUREE * 0.6 ? 1.9 : 0.12;
        elle.vx *= Math.exp(-frein * dt);
        elle.vy *= Math.exp(-frein * dt);
        if (!cristaux.length || vol > DUREE || Math.hypot(elle.vx, elle.vy) < 90) {
          etape = 'revient';
          attente = 0.55;
        }
      } else if (etape === 'revient') {
        attente -= dt;
        elle.x = suivre(elle.x, depart.x, 9, dt);
        elle.y = suivre(elle.y, depart.y, 9, dt);
        if (attente <= 0) finDuVol();
      } else {
        elle.x = suivre(elle.x, depart.x, 9, dt);
        elle.y = suivre(elle.y, depart.y, 9, dt);
        if (etape === 'passe' || etape === 'fin') {
          attente -= dt;
          if (attente <= 0) {
            if (etape === 'fin') {
              ctx.terminer();
              return;
            }
            nouveauNiveau();
            etape = 'vise';
            scene.ressentir('concentration', Infinity);
          }
        }
      }

      // Pendant la visée, elle recule un peu, comme retenue par un élastique.
      const v = tire && etape === 'vise' ? visee() : null;
      const recul = v ? v.force * 26 : 0;
      const x = elle.x - (v?.x ?? 0) * recul;
      const y = elle.y - (v?.y ?? 0) * recul;
      scene.placer({ cx: x, cy: y, R }, true);
      if (v) scene.fixer(v.x * 0.8, -v.y * 0.8);
      else if (etape === 'vole') scene.fixer(borner(elle.vx / 700, -0.8, 0.8), borner(-elle.vy / 700, -0.8, 0.8));

      // Le cadre et le berceau
      scene.neon(NEON.boite, zone.cx, (bords.h + bords.b) / 2, (bords.d - bords.g) / 2, (bords.b - bords.h) / 2, BLEU, 0.42, { p: 26, e: 1.6 });
      scene.neon(NEON.disque, depart.x, depart.y, R * 1.7, R * 1.7, BLEU, etape === 'vise' ? 0.6 : 0.28, { e: 1.4 });
      if (v) {
        scene.trait(depart.x - v.y * R * 1.7, depart.y + v.x * R * 1.7, x, y, 1.6, CYAN, 0.6);
        scene.trait(depart.x + v.y * R * 1.7, depart.y - v.x * R * 1.7, x, y, 1.6, CYAN, 0.6);
        const f = { x: depart.x, y: depart.y, vx: v.x * VITESSE * v.force, vy: v.y * VITESSE * v.force };
        let rebonds = 0;
        for (let i = 0; i < 260 && rebonds < 2; i++) {
          const touche = pas(f, 0.0032, true);
          if (touche) rebonds += touche === 'cristal' ? 2 : 1;
          if (i % 9 === 4) scene.neon(NEON.disque, f.x, f.y, 2.6, 2.6, CYAN, 0.95 * (1 - i / 300));
        }
      }
      if (dt) trace.unshift([elle.x, elle.y]);
      trace.length = Math.min(trace.length, 12);
      if (etape === 'vole') trace.forEach(([a, b], i) => scene.neon(NEON.halo, a, b, R * (1.1 - i * 0.06), R * (1.1 - i * 0.06), CYAN, 0.24 * (1 - i / 12)));

      for (const m of murs) scene.neon(NEON.boite, m.x, m.y, m.l + 4, 4.5, VIOLET, 0.85, { rot: m.rot, p: 4.5 });
      for (const l of lumieres) {
        const q = 9 + Math.sin(t * 5 + l.p) * 1.4;
        scene.neon(NEON.eclat, l.x, l.y, q, q, BLANC, 1.05);
        scene.neon(NEON.halo, l.x, l.y, 24, 24, CYAN, 0.34);
      }
      for (const c of cristaux) {
        const k = borner(c.age * 3.4, 0, 1);
        const q = (c.r + 1.5) * k * (1 + c.choc * 0.22);
        const teinte = c.pv >= 3 ? AMBRE : c.pv === 2 ? meler(CORROMPU, VIOLET, 0.6) : CORROMPU;
        const rot = t * 0.4 + c.phase;
        scene.neon(NEON.hexagone, c.x, c.y, q, q, teinte, 0.2 + c.choc * 0.7, { rot });
        scene.neon(NEON.hexagone, c.x, c.y, q, q, teinte, 1, { rot, e: 2.2 });
        for (let i = 1; i < c.pv; i++) scene.neon(NEON.hexagone, c.x, c.y, q * (1 - i * 0.32), q * (1 - i * 0.32), teinte, 0.85, { rot, e: 1.6 });
        scene.neon(NEON.halo, c.x, c.y, 44, 44, teinte, (0.24 + c.choc * 0.6) * k);
      }
      if (etape === 'vise' && !tire) {
        // Une flèche douce rappelle le geste tant qu'on n'a pas tiré.
        const k = (t * 0.9) % 1;
        scene.neon(NEON.triangle, depart.x, depart.y - R * 2 - k * 16, 6, 6, VERT, 0.6 * (1 - k));
      }
    },
    voir: () => ({ etape, elle, depart, cristaux, lumieres, murs, bords, corps, VITESSE, pas, niveau, tirs }),
  };
}

// Cinq façons de la recharger, cinq de la réparer. Le résultat est le même : c'est le geste qui change.
//   Recharge : (ctx) => { aide, bas, bouge, haut, image(dt) }, et ctx.crediter(k) quand c'est fini (0,84 à 1 : parfait).
//   Réparation : (fragment, haut, cote, abandon) => promesse de 'fait' ou 'quitter'.
import * as V from '../core/index.js';
import { app } from './app.js';
import { son } from './son.js';
import { mesures } from './ecran.js';
import { h, borner, sortir } from './outils.js';
import { NEON } from './rendu/scene.js';

const CYAN = [0.45, 0.88, 1];
const BLANC = [0.8, 0.96, 1];
const OR = [1, 0.82, 0.45];
const TOUR = Math.PI * 2;

/* ================================ Recharger ================================ */

export const RECHARGES = {
  /** Tourner autour d'elle, comme une manivelle. */
  dynamo({ scene, crediter, monter }) {
    let avant = null;
    let k = 0;
    let doigt = null;
    let repos = 0;
    let roue = 0;
    const angle = (x, y) => Math.atan2(y - scene.place.cy, x - scene.place.cx);
    return {
      aide: 'Fais tourner ton doigt autour d’elle.',
      bas(x, y) { doigt = [x, y]; avant = angle(x, y); },
      bouge(x, y) {
        if (!doigt) return;
        doigt = [x, y];
        const a = angle(x, y);
        const d = ((((a - avant) % TOUR) + TOUR * 1.5) % TOUR) - Math.PI;
        avant = a;
        // Un demi-tour d'un coup, c'est un doigt qui traverse, pas qui tourne.
        if (Math.abs(d) > 1.6) return;
        repos = 0;
        roue += d;
        k += Math.abs(d) / (TOUR * 4.2);
        if (k >= 0.92) { k = 0; doigt = null; crediter(0.92); }
      },
      haut() { doigt = null; },
      image(dt) {
        repos += dt;
        if (repos > 0.35) k = Math.max(0, k - dt * 0.12);
        const { cx, cy, R } = scene.place;
        const r = R * 1.72;
        for (let i = 0; i < 12; i++) scene.neon(NEON.boite, cx + Math.cos(roue + (i / 12) * TOUR) * r, cy + Math.sin(roue + (i / 12) * TOUR) * r, 6, 1.6, CYAN, 0.4 + k * 0.6, { rot: roue + (i / 12) * TOUR });
        scene.neon(NEON.arc, cx, cy, r + 13, r + 13, BLANC, 0.9, { e: 3, p: Math.max(0.02, k * Math.PI) });
        if (doigt) { scene.neon(NEON.halo, doigt[0], doigt[1], 34, 34, CYAN, 0.8); if (repos < 0.1) scene.flux(...doigt, 1, CYAN); }
        monter(k);
      },
    };
  },

  /** Des cercles se referment sur elle : toucher quand ils arrivent. */
  pompe({ scene, crediter, monter, son: s }) {
    let t = -0.5;
    let rang = 0;
    let bons = 0;
    let eclat = 0;
    let touche = false;
    const periode = 0.98;
    const total = 5;
    return {
      aide: 'Touche quand le cercle arrive sur elle.',
      bas() {
        if (t < 0 || touche) return;
        const ecart = Math.abs(t - periode * 0.8);
        if (t < periode * 0.4) return;
        touche = true;
        if (ecart < 0.17) { bons += 1; eclat = 1; s.noeud(bons + 1); scene.sursaut(0.5); scene.gerbe(scene.place.cx, scene.place.cy, 18, CYAN, 0.7); }
        else s.rebond();
      },
      image(dt) {
        t += dt;
        eclat = Math.max(0, eclat - dt * 3);
        const { cx, cy, R } = scene.place;
        const but = R * 1.42;
        scene.neon(NEON.disque, cx, cy, but, but, touche && eclat ? BLANC : CYAN, 0.45 + eclat * 0.5, { e: 2 });
        if (t >= 0 && !touche) {
          const r = but + (1 - t / (periode * 0.8)) * R * 1.5;
          const pres = Math.abs(t - periode * 0.8) < 0.17;
          if (r > R * 0.9) scene.neon(NEON.disque, cx, cy, r, r, pres ? BLANC : CYAN, pres ? 1 : 0.7, { e: 3 });
        }
        for (let i = 0; i < total; i++) scene.neon(NEON.disque, cx + (i - (total - 1) / 2) * 20, cy - R * 1.85, 4, 4, i < bons ? BLANC : CYAN, i < rang + (touche ? 1 : 0) ? (i < bons ? 1 : 0.25) : 0.5, { e: i < bons ? 0 : 1.4 });
        monter(bons / total);
        if (t < periode * 1.02) return;
        t = 0;
        touche = false;
        rang += 1;
        if (rang < total) return;
        const score = bons;
        rang = 0;
        bons = 0;
        t = -1.1;
        crediter(score >= total - 1 ? 0.92 : 0.28 + score * 0.13);
      },
    };
  },

  /** Des gouttes de courant traînent partout : les lui rapporter, une par une ou en grappe. */
  gouttes({ scene, crediter, monter, v }) {
    const total = 6;
    let doigt = null;
    let gouttes = [];
    let rendues = 0;
    let t = 0;
    const semer = () => {
      rendues = 0;
      const haut = scene.place.cy + scene.place.R * 2.35;
      gouttes = Array.from({ length: total }, (_, i) => ({
        x: v.l * (0.14 + 0.72 * ((i * 0.618 + Math.random() * 0.2) % 1)),
        y: haut + (v.h - v.bas - 110 - haut) * ((i + 0.5) / total), p: Math.random() * 6 }));
    };
    semer();
    // Vu à chaque mouvement, et sur tout le trajet : un doigt rapide ne passe à travers rien.
    const ramasser = (x, y) => {
      const [ax, ay] = doigt ?? [x, y];
      const l2 = (x - ax) ** 2 + (y - ay) ** 2 || 1;
      for (const g of gouttes) {
        const k = borner(((g.x - ax) * (x - ax) + (g.y - ay) * (y - ay)) / l2, 0, 1);
        if (!g.prise && Math.hypot(g.x - ax - (x - ax) * k, g.y - ay - (y - ay) * k) < 38) { g.prise = true; son.poc(); }
      }
      doigt = [x, y];
    };
    return {
      aide: 'Ramasse les gouttes et rapporte-les-lui.',
      bas(x, y) { doigt = null; ramasser(x, y); },
      bouge(x, y) { if (doigt) ramasser(x, y); },
      haut() { doigt = null; },
      image(dt) {
        t += dt;
        const { cx, cy, R } = scene.place;
        let n = 0;
        gouttes = gouttes.filter((g) => {
          if (!doigt) g.prise = false;
          if (g.prise) {
            n += 1;
            const a = t * 3 + n;
            const [bx, by] = [doigt[0] + Math.cos(a) * 9 * n ** 0.6, doigt[1] - 26 + Math.sin(a) * 9 * n ** 0.6];
            g.x += (bx - g.x) * Math.min(1, dt * 14);
            g.y += (by - g.y) * Math.min(1, dt * 14);
          }
          const q = 7 + Math.sin(t * 3 + g.p) * 1.2;
          scene.neon(NEON.disque, g.x, g.y + (g.prise ? 0 : Math.sin(t * 1.4 + g.p) * 5), q, q, BLANC, 1);
          scene.neon(NEON.halo, g.x, g.y, 32, 32, CYAN, 0.75);
          if (g.prise && Math.hypot(g.x - cx, g.y - cy) < R * 1.25) {
            rendues += 1;
            son.noeud(rendues);
            scene.gerbe(g.x, g.y, 14, CYAN, 0.6);
            scene.flux(g.x, g.y, 8, CYAN);
            scene.sursaut(0.35);
            return false;
          }
          return true;
        });
        monter(rendues / total);
        if (!gouttes.length) { gouttes = []; crediter(0.92); semer(); }
      },
    };
  },

  /** Une luciole tourne autour d'elle : la suivre sans la perdre. */
  suivre({ scene, crediter, monter }) {
    let doigt = null;
    let k = 0;
    let t = Math.random() * 20;
    const sens = Math.random() < 0.5 ? -1 : 1;
    return {
      aide: 'Garde ton doigt sur la petite lumière.',
      bas(x, y) { doigt = [x, y]; },
      bouge(x, y) { if (doigt) doigt = [x, y]; },
      haut() { doigt = null; },
      image(dt) {
        const { cx, cy, R } = scene.place;
        const large = Math.min(R * 1.9, cx - 34);
        const avec = doigt && Math.hypot(doigt[0] - this.x, doigt[1] - this.y) < 46;
        t += dt * (avec ? 1.15 : 0.55) * sens;
        this.x = cx + Math.cos(t * 1.1) * large;
        this.y = cy + Math.sin(t * 1.1 * 1.5 + 0.6) * R * 1.35 + R * 0.35;
        k = borner(k + (avec ? dt / 3.6 : -dt * 0.1), 0, 1);
        scene.neon(NEON.disque, this.x, this.y, avec ? 9 : 7, avec ? 9 : 7, avec ? BLANC : OR, 1);
        scene.neon(NEON.halo, this.x, this.y, 46, 46, avec ? CYAN : OR, 0.9);
        scene.neon(NEON.disque, this.x, this.y, 30, 30, avec ? BLANC : OR, 0.5, { e: 1.6 });
        scene.neon(NEON.arc, this.x, this.y, 30, 30, BLANC, 1, { e: 3, p: Math.max(0.02, (k / 0.92) * Math.PI) });
        if (avec) scene.flux(this.x, this.y, 1, CYAN);
        monter(k);
        if (k >= 0.92) { k = 0; doigt = null; crediter(0.92); }
      },
      x: -99,
      y: -99,
    };
  },
};

/* ================================= Réparer ================================= */

const NS = 'http://www.w3.org/2000/svg';
const forme = (balise, attributs) => {
  const e = document.createElementNS(NS, balise);
  for (const [k, v] of Object.entries(attributs)) e.setAttribute(k, v);
  return e;
};
const COTE = 310;

/** Le cadre commun : un carré de 310 unités, le doigt dans ces unités-là, et la même fin pour tous. */
function etabli(haut, cote, abandon, preparer) {
  const { scene } = app;
  const svg = forme('svg', { viewBox: `0 0 ${COTE} ${COTE}`, width: cote, height: cote });
  const zone = h('div.glyphe', { style: `left:${(mesures.l - cote) / 2}px;top:${haut}px;width:${cote}px;height:${cote}px` });
  zone.append(svg);
  document.getElementById('app').append(zone);
  return new Promise((resoudre) => {
    let termine = false;
    const conclure = (issue) => {
      if (termine) return;
      termine = true;
      app.surImage = null;
      if (issue !== 'fait') { sortir(zone); resoudre(issue); return; }
      son.repare();
      const { cx, cy } = scene.place;
      for (let i = 0; i < 8; i++) scene.flux((mesures.l - cote) / 2 + (cote * ((i % 4) + 0.5)) / 4, haut + cote * (i < 4 ? 0.3 : 0.7), 7, CYAN);
      zone.classList.add('fini');
      setTimeout(() => { zone.remove(); scene.gerbe(cx, cy, 30, CYAN, 0.8); scene.onde(); }, 520);
      setTimeout(() => resoudre('fait'), 560);
    };
    abandon.then(conclure);
    const g = preparer({ svg, zone, fini: () => conclure('fait') });
    app.surImage = g.image ? (dt) => { if (!termine) g.image(dt); } : null;
    const lieu = (ev) => {
      const r = zone.getBoundingClientRect();
      return [((ev.clientX - r.left) / cote) * COTE, ((ev.clientY - r.top) / cote) * COTE];
    };
    let pose = false;
    zone.addEventListener('pointerdown', (ev) => {
      if (termine) return;
      son.reveiller();
      pose = true;
      try { zone.setPointerCapture(ev.pointerId); } catch { /* sans importance */ }
      g.bas?.(...lieu(ev));
    });
    zone.addEventListener('pointermove', (ev) => {
      if (!pose || termine) return;
      scene.regarder(ev.clientX, ev.clientY);
      g.bouge?.(...lieu(ev));
    });
    const lever = () => { if (pose && !termine) g.haut?.(); pose = false; };
    zone.addEventListener('pointerup', lever);
    zone.addEventListener('pointercancel', lever);
  });
}

const graine = (fragment) => {
  let g = fragment.graine;
  return () => V.melanger((g = (g + 0x6d2b79f5) | 0));
};

export const REPARATIONS = {
  /** Des parasites couvrent une plaque : on frotte. */
  frotter: {
    aide: 'Frotte pour enlever les parasites.',
    jouer: (fragment, haut, cote, abandon) => etabli(haut, cote, abandon, ({ svg, fini }) => {
      const hasard = graine(fragment);
      const nombre = 26 + fragment.poids * 2;
      svg.append(forme('rect', { class: 'plaque', x: 14, y: 14, width: 282, height: 282, rx: 40 }), forme('path', { class: 'trace', d: 'M95 160 L140 205 L222 112' }));
      const taches = Array.from({ length: Math.min(50, nombre) }, () => {
        const [x, y, l, e] = [34 + hasard() * 242, 34 + hasard() * 242, 16 + hasard() * 44, 6 + hasard() * 12];
        const r = forme('rect', { class: 'parasite', x: x - l / 2, y: y - e / 2, width: l, height: e, rx: 2, style: `animation-delay:${-hasard() * 2}s` });
        svg.append(r);
        return { x, y, r, reste: 2 };
      });
      let avant = null;
      let n = 0;
      const passer = (x, y) => {
        if (avant && Math.hypot(x - avant[0], y - avant[1]) < 7) return;
        avant = [x, y];
        for (const p of taches) {
          if (!p.reste || Math.hypot(p.x - x, p.y - y) > 34) continue;
          p.reste -= 1;
          p.r.style.opacity = 0.45;
          if (p.reste) continue;
          p.r.classList.add('parti');
          n += 1;
          if (n % 3 === 0) son.etincelle(n / 3);
          if (n === taches.length) fini();
        }
      };
      return { bas: passer, bouge: passer, haut() { avant = null; } };
    }),
  },

  /** Trois anneaux ouverts : tourner chacun jusqu'à ce que les ouvertures s'alignent. */
  anneaux: {
    aide: 'Tourne chaque anneau : son ouverture va en haut.',
    jouer: (fragment, haut, cote, abandon) => etabli(haut, cote, abandon, ({ svg, fini }) => {
      const hasard = graine(fragment);
      const c = COTE / 2;
      const anneaux = [52, 92, 132].map((r) => {
        const demi = 0.34 - r * 0.0011;
        const [x, y] = [Math.sin(demi) * r, -Math.cos(demi) * r];
        const g = forme('g', {});
        g.append(forme('path', { class: 'anneau', d: `M${x} ${y} A${r} ${r} 0 1 1 ${-x} ${y}` }), forme('circle', { class: 'noeud', cx: 0, cy: r, r: 7 }));
        svg.append(g);
        const a = { r, g, a: (0.9 + hasard() * 4.4), cale: false };
        return a;
      });
      svg.append(forme('path', { class: 'fleche-haut', d: `M${c - 9} 6 h18 l-9 12 z` }), forme('circle', { class: 'noeud pris', cx: c, cy: c, r: 13 }));
      const poser = (a) => a.g.setAttribute('transform', `translate(${c} ${c}) rotate(${(a.a * 180) / Math.PI})`);
      anneaux.forEach(poser);
      let tenu = null;
      let avant = 0;
      return {
        bas(x, y) {
          const d = Math.hypot(x - c, y - c);
          tenu = anneaux.filter((a) => !a.cale).sort((p, q) => Math.abs(p.r - d) - Math.abs(q.r - d))[0];
          avant = Math.atan2(y - c, x - c);
          anneaux.forEach((a) => a.g.classList.toggle('tenu', a === tenu));
        },
        bouge(x, y) {
          if (!tenu) return;
          const a = Math.atan2(y - c, x - c);
          const reste = () => ((((tenu.a % TOUR) + TOUR * 1.5) % TOUR) - Math.PI);
          const depuis = reste();
          tenu.a += ((((a - avant) % TOUR) + TOUR * 1.5) % TOUR) - Math.PI;
          avant = a;
          const ecart = reste();
          // Tout près, ou dépassé d'un coup de doigt rapide : il se cale.
          if (Math.abs(ecart) < 0.075 || (ecart * depuis < 0 && Math.abs(ecart - depuis) < 1)) {
            tenu.a = 0;
            tenu.cale = true;
            tenu.g.classList.add('cale');
            tenu.g.classList.remove('tenu');
            son.noeud(anneaux.filter((q) => q.cale).length * 2);
            app.scene.parler(0.7);
          }
          poser(tenu);
          if (tenu.cale) tenu = null;
          if (anneaux.every((q) => q.cale)) fini();
        },
        haut() { tenu?.g.classList.remove('tenu'); tenu = null; },
      };
    }),
  },

  /** Son onde est déréglée : le doigt règle la hauteur et le rythme, jusqu'à recouvrir l'autre. */
  onde: {
    aide: 'Glisse partout dans le cadre pour superposer les deux ondes.',
    jouer: (fragment, haut, cote, abandon) => etabli(haut, cote, abandon, ({ svg, zone, fini }) => {
      const hasard = graine(fragment);
      const but = { a: 0.25 + hasard() * 0.6, f: 0.2 + hasard() * 0.6 };
      const moi = { a: (but.a + 0.35 + hasard() * 0.3) % 1, f: (but.f + 0.35 + hasard() * 0.3) % 1 };
      let t = 0;
      let accord = 0;
      const chemin = (o) => {
        let d = '';
        for (let x = 0; x <= COTE; x += 5) d += `${x ? 'L' : 'M'}${x} ${(155 - Math.sin((x / COTE - 0.5) * (6 + o.f * 22) + t * 1.6) * (14 + o.a * 112) * Math.sin((x / COTE) * Math.PI)).toFixed(1)}`;
        return d;
      };
      const cible = forme('path', { class: 'onde-cible' });
      const mienne = forme('path', { class: 'trace' });
      const barre = forme('rect', { class: 'accord', x: 105, y: 298, width: 0, height: 5, rx: 2.5 });
      svg.append(forme('rect', { class: 'plaque', x: 0, y: 6, width: COTE, height: 298, rx: 34 }), cible, mienne, barre);
      let doigt = null;
      zone.essai = { but, moi }; // pour le parcours automatique
      return {
        bas(x, y) { doigt = { x, y, a: moi.a, f: moi.f }; },
        bouge(x, y) {
          if (!doigt) return;
          moi.a = borner(doigt.a - (y - doigt.y) / 260, 0, 1);
          moi.f = borner(doigt.f + (x - doigt.x) / 300, 0, 1);
        },
        haut() { doigt = null; },
        image(dt) {
          t += dt;
          const ecart = Math.hypot(moi.a - but.a, (moi.f - but.f) * 1.25);
          const ok = ecart < 0.075;
          const avant = accord;
          accord = borner(accord + (ok ? dt / 0.7 : -dt * 2), 0, 1);
          if (ok && !avant) son.noeud(4);
          mienne.classList.toggle('juste', ok);
          cible.setAttribute('d', chemin(but));
          mienne.setAttribute('d', chemin(moi));
          barre.setAttribute('width', accord * 100);
          if (accord >= 1) fini();
        },
      };
    }),
  },

  /** Une plaque en morceaux : remettre chaque éclat à sa place. */
  eclats: {
    aide: 'Remets chaque éclat à sa place.',
    jouer: (fragment, haut, cote, abandon) => etabli(haut, cote, abandon, ({ svg, fini }) => {
      const hasard = graine(fragment);
      // Un polygone coupé depuis un point intérieur : les morceaux s'emboîtent toujours.
      const n = borner(Math.round(fragment.poids / 3) + 3, 4, 6);
      const c = [155 + (hasard() - 0.5) * 26, 104 + (hasard() - 0.5) * 26];
      const bord = Array.from({ length: n * 2 }, (_, i) => {
        const a = (i / (n * 2)) * TOUR + (hasard() - 0.5) * 0.18;
        const r = 76 + hasard() * 24;
        return [155 + Math.cos(a) * r, 104 + Math.sin(a) * r];
      });
      const morceaux = Array.from({ length: n }, (_, i) => [c, bord[i * 2], bord[i * 2 + 1], bord[(i * 2 + 2) % (n * 2)]]);
      const texte = (m) => m.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ');
      svg.append(...morceaux.map((m) => forme('polygon', { class: 'creux', points: texte(m) })));
      const eclats = morceaux.map((m, i) => {
        const mx = m.reduce((s, p) => s + p[0], 0) / 4;
        const my = m.reduce((s, p) => s + p[1], 0) / 4;
        const p = forme('polygon', { class: 'eclat', points: texte(m) });
        svg.append(p);
        // Dispersés en bas et sur les côtés, jamais déjà en place.
        const x = 40 + (230 * ((i * 2 + 1) % n)) / Math.max(1, n - 1);
        return { p, mx, my, dx: x - mx, dy: 238 + (i % 2) * 20 - my, mis: false };
      });
      const poser = (e) => e.p.setAttribute('transform', `translate(${e.dx} ${e.dy})`);
      eclats.forEach(poser);
      let tenu = null;
      return {
        bas(x, y) {
          const e = eclats.filter((q) => !q.mis).sort((a, b) => Math.hypot(a.mx + a.dx - x, a.my + a.dy - y) - Math.hypot(b.mx + b.dx - x, b.my + b.dy - y))[0];
          if (!e || Math.hypot(e.mx + e.dx - x, e.my + e.dy - y) > 62) return;
          tenu = { e, x: x - e.dx, y: y - e.dy };
          svg.append(e.p);
          e.p.classList.add('tenu');
        },
        bouge(x, y) {
          if (!tenu) return;
          const { e } = tenu;
          e.dx = x - tenu.x;
          e.dy = y - tenu.y;
          if (Math.hypot(e.dx, e.dy) < 17) {
            Object.assign(e, { dx: 0, dy: 0, mis: true });
            e.p.classList.add('mis');
            e.p.classList.remove('tenu');
            tenu = null;
            son.noeud(eclats.filter((q) => q.mis).length + 1);
            app.scene.parler(0.7);
            if (eclats.every((q) => q.mis)) fini();
          }
          poser(e);
        },
        haut() { tenu?.e.p.classList.remove('tenu'); tenu = null; },
      };
    }),
  },
};

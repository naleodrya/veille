// Douane : des paquets se présentent, le règlement change. Admettre ou refuser, vite.
import { NEON } from '../rendu/scene.js';
import { tapir } from '../rendu/compagnons.js';
import { CYAN, BLEU, BLANC, ROSE, VERT, AMBRE, CORROMPU, borner, suivre } from './couleurs.js';

const FORMES = ['rond', 'carre', 'triangle'];
const COULEURS = ['bleu', 'rose', 'vert', 'jaune'];
const TEINTE = { bleu: CYAN, rose: ROSE, vert: VERT, jaune: AMBRE };
const LES = { rond: 'les ronds', carre: 'les carrés', triangle: 'les triangles' };
const LE = { bleu: 'le bleu', rose: 'le rose', vert: 'le vert', jaune: 'le jaune' };
const PLURIEL = { bleu: 'bleus', rose: 'roses', vert: 'verts', jaune: 'jaunes' };

export default function douane(ctx) {
  const { scene, zone, son, hasard } = ctx;
  const au = (liste) => liste[Math.floor(hasard() * liste.length)];
  const autre = (liste, sauf) => au(liste.filter((x) => x !== sauf));
  const R = borner(zone.h * 0.075, 40, 62);
  const elleY = zone.y + R * 1.45 + 6;
  const cote = Math.min(zone.l * 0.27, 112, zone.h * 0.15);
  const centre = { x: zone.cx, y: zone.y + zone.h * 0.60 };
  let t = 0;
  let regle = null;
  let numero = 0;
  let restants = 0;
  let traites = 0;
  let paquet = null;
  let partis = [];
  let pause = 0;
  let fois = 1;
  let serie = 0;
  let doigt = null;

  /** Une règle : { texte, test }. De plus en plus tordue. */
  const fabriques = [
    [0, () => { const f = au(FORMES); return { texte: LES[f], test: (p) => p.forme === f }; }],
    [0, () => { const c = au(COULEURS); return { texte: LE[c], test: (p) => p.couleur === c }; }],
    [2, () => { const f = au(FORMES); return { texte: `tout, sauf ${LES[f]}`, test: (p) => p.forme !== f }; }],
    [2, () => { const c = au(COULEURS); return { texte: `tout, sauf ${LE[c]}`, test: (p) => p.couleur !== c }; }],
    [3, () => ({ texte: 'les paquets vides', test: (p) => p.creux })],
    [3, () => { const n = au([2, 3]); return { texte: n === 2 ? 'les objets par deux' : 'les objets par trois', test: (p) => p.nombre === n }; }],
    [4, () => { const f = au(FORMES); const c = au(COULEURS); return { texte: `${LES[f]} ${PLURIEL[c]}`, test: (p) => p.forme === f && p.couleur === c, rare: [f, c] }; }],
    [4, () => { const c = au(COULEURS); const d = autre(COULEURS, c); return { texte: `${LE[c]} et ${LE[d]}`, test: (p) => p.couleur === c || p.couleur === d }; }],
    [5, () => { const f = au(FORMES); const c = au(COULEURS); return { texte: `${LES[f]}, sauf ${PLURIEL[c]}`, test: (p) => p.forme === f && p.couleur !== c }; }],
    [6, () => { const f = au(FORMES); const c = au(COULEURS); return { texte: `${LES[f]} et ${LE[c]}`, test: (p) => p.forme === f || p.couleur === c }; }],
    [7, () => ({ texte: 'ce qui n’est ni rose ni vide', test: (p) => p.couleur !== 'rose' && !p.creux })],
    [7, () => ({ texte: 'les paquets de plusieurs objets', test: (p) => p.nombre > 1 })],
  ];

  const temps = () => Math.max(1.15, 3.1 - traites * 0.032);

  function nouvelleRegle() {
    numero += 1;
    const permis = fabriques.filter(([n]) => numero > n && (numero < 7 || n > 1));
    const recentes = permis.slice(-6);
    let r;
    do r = au(hasard() < 0.65 ? recentes : permis)[1]();
    while (r.texte === regle?.texte);
    regle = r;
    restants = 5 + Math.floor(hasard() * 3);
    pause = numero === 1 ? 0.9 : 1.35;
    ctx.consigne(regle.texte, 'Laisse passer');
    if (numero > 1) {
      ctx.annoncer('Nouveau règlement');
      son.tampon();
    }
    scene.ressentir(numero % 2 ? 'serieuse' : 'malice', 1.3);
  }

  function nouveauPaquet() {
    const voulu = hasard() < 0.5;
    let p;
    for (let essai = 0; essai < 40; essai++) {
      p = { forme: au(FORMES), couleur: au(COULEURS), nombre: 1 + Math.floor(hasard() * 3), creux: hasard() < 0.3 };
      if (regle.rare && voulu) [p.forme, p.couleur] = regle.rare;
      if (regle.test(p) === voulu) break;
    }
    // Le tapir passe toujours. C'est le règlement.
    const tapir = traites > 8 && hasard() < 0.05;
    paquet = { ...p, tapir, admis: tapir || regle.test(p), x: centre.x, y: elleY - 20, age: 0, dx: 0, limite: temps() * (tapir ? 1.3 : 1) };
    scene.fixer(0, -0.7);
  }

  function juger(admettre) {
    if (!paquet || paquet.age < 0.12) return;
    const p = paquet;
    paquet = null;
    traites += 1;
    const juste = admettre === p.admis;
    p.vx = admettre ? 1 : -1;
    p.sort = 0;
    p.juste = juste;
    partis.push(p);
    ctx.tampon(admettre ? 'Admis' : 'Refusé', centre.x, centre.y + cote + 62, admettre);
    son.tampon();
    if (juste) {
      serie += 1;
      if (serie % 8 === 0 && fois < 5) {
        fois += 1;
        ctx.multiplier(fois);
      }
      const rapide = p.age < p.limite * 0.4 ? 5 : 0;
      ctx.marquer((10 + rapide + (p.tapir ? 40 : 0)) * fois, centre.x, centre.y - cote - 20);
      son.etincelle(serie);
      scene.ressentir(p.tapir ? 'emerveillement' : 'fierte', 0.7);
    } else faute();
    restants -= 1;
    if (restants <= 0) nouvelleRegle();
  }

  function faute() {
    serie = 0;
    fois = 1;
    ctx.multiplier(1);
    ctx.blesser(centre.x, centre.y);
    pause = Math.max(pause, 0.55);
  }

  return {
    vies: 3,
    consigneY: elleY + R * 1.5 + 14,
    demarrer() {
      scene.placer({ cx: zone.cx, cy: elleY, R, solForce: 0 });
      scene.ressentir('serieuse', Infinity);
      nouvelleRegle();
    },
    bas(x, y) { doigt = { x, y, t: 0 }; },
    bouge(x) {
      if (!doigt || !paquet) return;
      paquet.dx = (x - doigt.x) * 0.95;
      if (Math.abs(x - doigt.x) > 74) {
        doigt = null;
        juger(paquet.dx > 0);
      }
    },
    haut(x) {
      if (!doigt) return;
      const dx = x - doigt.x;
      const depart = doigt.x;
      doigt = null;
      // Un toucher simple marche aussi : moitié gauche ou moitié droite.
      if (Math.abs(dx) > 26) juger(dx > 0);
      else if (Math.abs(depart - zone.cx) > 40) juger(depart > zone.cx);
      else if (paquet) paquet.dx = 0;
    },
    image(dt) {
      t += dt;
      if (pause > 0) pause -= dt;
      else if (!paquet && dt) nouveauPaquet();

      // Deux portes de lumière : refuser à gauche, admettre à droite.
      const penche = paquet ? borner(paquet.dx / 74, -1, 1) : 0;
      for (const [s, c] of [[-1, CORROMPU], [1, VERT]]) {
        const x = zone.cx + s * (zone.l * 0.5 - 15);
        const f = 0.45 + Math.max(0, s * penche) * 0.9;
        scene.neon(NEON.boite, x, centre.y, 3, cote * 0.95, c, 0.8 * f, { p: 3 });
        scene.neon(NEON.halo, x, centre.y, 90, cote * 1.7, c, 0.4 * f);
        for (let k = 0; k < 3; k++) {
          const q = x - s * (20 + k * 12 + ((t * 14) % 12) * -s * s);
          scene.trait(q - s * 4, centre.y - 7, q + s * 3, centre.y, 2, c, 0.5 * f * (1 - k * 0.28));
          scene.trait(q - s * 4, centre.y + 7, q + s * 3, centre.y, 2, c, 0.5 * f * (1 - k * 0.28));
        }
      }

      if (paquet) {
        const p = paquet;
        p.age += dt;
        p.x = centre.x + p.dx;
        p.y = suivre(p.y, centre.y, 15, dt);
        const reste = 1 - p.age / p.limite;
        dessinerPaquet(p, 1, borner(reste, 0, 1));
        if (dt && reste <= 0) {
          paquet = null;
          traites += 1;
          p.vx = 0;
          p.sort = 0;
          partis.push(p);
          restants -= 1;
          faute();
          if (restants <= 0) nouvelleRegle();
        }
      }
      partis = partis.filter((p) => {
        p.sort += dt;
        p.x += p.vx * dt * 1150;
        if (!p.vx) p.y += dt * 260;
        dessinerPaquet(p, Math.max(0, 1 - p.sort * 3), 0);
        return p.sort < 0.35;
      });
    },
    voir: () => ({ paquet, pause, regle, zone }),
  };

  function dessinerPaquet(p, vis, reste) {
    const c = p.tapir ? BLANC : TEINTE[p.couleur];
    const rot = borner(p.dx / 300, -0.25, 0.25);
    const k = cote * (0.86 + 0.14 * Math.min(1, p.age * 8));
    scene.neon(NEON.boite, p.x, p.y, k, k, BLEU, 0.10 * vis, { p: 18, rot });
    scene.neon(NEON.boite, p.x, p.y, k, k, BLEU, 0.6 * vis, { p: 18, e: 1.6, rot });
    if (reste > 0) {
      // Le temps restant, sous le paquet.
      const l = k * 0.8 * reste;
      scene.neon(NEON.boite, p.x, p.y + k + 16, l, 2, reste < 0.35 ? AMBRE : CYAN, 0.9 * vis, { p: 2 });
    }
    if (p.tapir) {
      tapir(scene, p.x, p.y, k * 0.5, BLANC, vis, { pas: t * 6, devant: false });
      scene.neon(NEON.halo, p.x, p.y, k * 1.3, k * 1.3, CYAN, 0.35 * vis);
      return;
    }
    const r = k * (p.nombre === 1 ? 0.42 : p.nombre === 2 ? 0.27 : 0.24);
    const places = p.nombre === 1 ? [[0, 0]] : p.nombre === 2 ? [[-0.38, 0], [0.38, 0]] : [[0, -0.34], [-0.38, 0.32], [0.38, 0.32]];
    const [co, si] = [Math.cos(rot), Math.sin(rot)];
    for (const [a, b] of places) {
      const x = p.x + (a * co - b * si) * k;
      const y = p.y + (a * si + b * co) * k;
      const genre = { rond: NEON.disque, carre: NEON.boite, triangle: NEON.triangle }[p.forme];
      const q = p.forme === 'carre' ? r * 0.86 : p.forme === 'triangle' ? r * 1.02 : r;
      const dy = p.forme === 'triangle' ? r * 0.12 : 0;
      if (!p.creux) scene.neon(genre, x, y + dy, q, q, c, 0.62 * vis, { p: 5, rot });
      scene.neon(genre, x, y + dy, q, q, c, 1.05 * vis, { p: 5, e: 2.6, rot });
      scene.neon(NEON.halo, x, y, r * 2.2, r * 2.2, c, 0.28 * vis);
    }
  }
}

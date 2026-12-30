// Imprévus d'adresse et de patience.
import { NEON, TAU, CYAN, BLANC, ROSE, OR, VERT, TEINTES, borner, entre, auHasard, melanger, suite, pluriel } from './commun.js';
import { h, typo } from '../outils.js';

/* ------------------------------ Le nœud à démêler ------------------------------ */

const croise = (a, b, c, d) => {
  const o = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  return o(a, b, c) * o(a, b, d) < -1 && o(c, d, a) * o(c, d, b) < -1;
};

async function noeud(ctx) {
  const { scene, son, zone } = ctx;
  await ctx.dire('debut');
  ctx.consigne('Déplace les points. Plus aucun fil ne doit en croiser un autre.');
  const debut = ctx.temps;
  for (const [tour, n] of [6, 8].entries()) {
    // Un tour complet et quelques cordes qui ne se croisent pas : une solution existe toujours.
    const fils = suite(n, (i) => [i, (i + 1) % n]);
    const cordes = n === 6 ? [[0, 2], [2, 4]] : [[0, 2], [2, 5], [5, 7]];
    fils.push(...cordes);
    const ordre = melanger(suite(n, (i) => i));
    const points = suite(n, (i) => {
      const a = (ordre[i] / n) * TAU - Math.PI / 2;
      return { x: zone.cx + Math.cos(a) * zone.l * 0.36, y: zone.cy - 8 + Math.sin(a) * Math.min(zone.h * 0.38, zone.l * 0.4) };
    });
    let pris = null;
    let mal = new Set();
    const compter = () => {
      mal = new Set();
      fils.forEach((f, i) => fils.forEach((g, j) => {
        if (j <= i || f.some((k) => g.includes(k))) return;
        if (croise(points[f[0]], points[f[1]], points[g[0]], points[g[1]])) { mal.add(i); mal.add(j); }
      }));
      return mal.size;
    };
    if (!compter()) [points[0].x, points[3].x] = [points[3].x, points[0].x];
    compter();
    const [fin, finir] = ctx.issue();
    ctx.voir = () => ({ points, ordre });
    ctx.image((dt, t) => {
      fils.forEach(([a, b], i) => scene.trait(points[a].x, points[a].y, points[b].x, points[b].y, 2.4, mal.has(i) ? ROSE : VERT, mal.has(i) ? 0.85 : 0.75));
      points.forEach((p, i) => {
        const r = pris === i ? 16 : 11;
        scene.neon(NEON.disque, p.x, p.y, r, r, BLANC, 1);
        scene.neon(NEON.halo, p.x, p.y, r * 2.6, r * 2.6, CYAN, 0.5 + 0.1 * Math.sin(t * 3 + i));
      });
    });
    ctx.gestes({
      bas(x, y) {
        let d = 54;
        points.forEach((p, i) => { const e = Math.hypot(p.x - x, p.y - y); if (e < d) { d = e; pris = i; } });
        if (pris !== null) son.cran(pris);
      },
      bouge(x, y) {
        if (pris === null) return;
        points[pris] = { x: borner(x, zone.x + 16, zone.x + zone.l - 16), y: borner(y, zone.y, zone.y + zone.h - 10) };
        const avant = mal.size;
        const n2 = compter();
        if (n2 < avant) son.noeud(9 - Math.min(8, n2));
        scene.regarder(x, y);
      },
      haut() { pris = null; if (!compter()) finir(); },
    });
    await fin;
    ctx.gestes(null);
    son.repare();
    points.forEach((p) => scene.gerbe(p.x, p.y, 8, VERT, 0.5));
    await ctx.pause(700);
    if (!tour) await ctx.dire('milieu');
  }
  ctx.consigne(null);
  const duree = ctx.temps - debut;
  return { reussite: duree < 45 ? 3 : duree < 100 ? 2 : 1 };
}

/* --------------------------------- Équilibre --------------------------------- */

async function equilibre(ctx) {
  const { scene, son, zone, elle } = ctx;
  await ctx.dire('debut');
  ctx.consigne('Glisse le doigt pour pencher la planche.');
  const R = elle.R * 0.62;
  const pivot = { x: zone.cx, y: zone.y + zone.h * 0.74 };
  const demi = zone.l * 0.4;
  let pos = 0.1;
  let vit = 0;
  let pente = 0;
  let cible = 0;
  let chutes = 0;
  let tenu = 0;
  let coup = 3;
  const but = 20;
  ctx.voir = () => ({ pos, vit });
  const [fin, finir] = ctx.issue();
  ctx.image((dt, t) => {
    pente += (cible - pente) * Math.min(1, dt * 7);
    coup -= dt;
    // Un courant d'air, annoncé par un trait, de plus en plus fort.
    if (coup < 0) { coup = entre(2.2, 4); vit += (Math.random() < 0.5 ? -1 : 1) * (0.25 + tenu * 0.018); son.frole(); }
    vit += (pente * 2.7 + pos * 0.5) * dt;
    vit *= 1 - dt * 0.35;
    pos += vit * dt;
    tenu += dt;
    if (Math.abs(pos) > 1) {
      chutes += 1;
      scene.geste('trembler');
      scene.ressentir('surprise', 1);
      son.lancer(0.4);
      son.tampon();
      ctx.dis('chute');
      pos = 0; vit = 0; cible = 0; pente = 0; coup = 3;
      tenu = Math.max(0, tenu - 4);
    }
    const [cos, sin] = [Math.cos(pente), Math.sin(pente)];
    scene.trait(pivot.x - cos * demi, pivot.y - sin * demi, pivot.x + cos * demi, pivot.y + sin * demi, 6, Math.abs(pos) > 0.7 ? ROSE : CYAN, 1);
    scene.neon(NEON.triangle, pivot.x, pivot.y + 30, 22, 22, BLANC, 0.7, { e: 2 });
    scene.placer({ cx: pivot.x + cos * pos * demi + sin * R * 1.25, cy: pivot.y + sin * pos * demi - cos * R * 1.25, R, solForce: 0 });
    scene.neon(NEON.boite, zone.cx, zone.y + zone.h - 4, zone.l * 0.36, 3, CYAN, 0.25, { p: 3 });
    const k = Math.min(1, tenu / but);
    scene.neon(NEON.boite, zone.cx - zone.l * 0.36 * (1 - k), zone.y + zone.h - 4, zone.l * 0.36 * k, 3, VERT, 0.9, { p: 3 });
    if (tenu >= but) finir();
  });
  const pencher = (x) => { cible = borner((x - zone.cx) / (zone.l * 0.42), -1, 1) * 0.42; };
  ctx.gestes({ bas: pencher, bouge: pencher, haut() { cible = 0; } });
  await fin;
  ctx.gestes(null);
  ctx.consigne(null);
  scene.placer({ cx: elle.cx, cy: elle.cy, R: elle.R });
  son.bonus();
  await ctx.pause(400);
  return { reussite: chutes === 0 ? 3 : chutes < 3 ? 2 : 1, fin: chutes === 0 ? 'fin_bien' : 'fin' };
}

/* ---------------------------------- Gobelets ---------------------------------- */

async function gobelets(ctx) {
  const { scene, son, zone } = ctx;
  await ctx.dire('debut');
  const y = zone.y + zone.h * 0.5;
  const pas = Math.min(120, zone.l * 0.3);
  const places = [-1, 0, 1].map((k) => zone.cx + k * pas);
  const verres = [0, 1, 2].map((i) => ({ i, x: places[i], leve: 0, place: i }));
  let bille = 1;
  let justes = 0;
  let echange = null;
  const dessiner = (dt) => {
    if (echange) {
      echange.k = Math.min(1, echange.k + dt / echange.duree);
      const e = echange.k * echange.k * (3 - 2 * echange.k);
      const [a, b] = echange.v;
      a.x = echange.xa + (echange.xb - echange.xa) * e;
      b.x = echange.xb + (echange.xa - echange.xb) * e;
      a.dy = -Math.sin(e * Math.PI) * 26;
      b.dy = Math.sin(e * Math.PI) * 26;
      if (echange.k >= 1) { const f = echange.fini; a.dy = b.dy = 0; echange = null; f(); }
    }
    const v0 = verres.find((v) => v.i === bille);
    if (v0.leve > 0.05) {
      scene.neon(NEON.disque, v0.x, y + 22, 11, 11, OR, v0.leve);
      scene.neon(NEON.halo, v0.x, y + 22, 34, 34, OR, 0.7 * v0.leve);
    }
    for (const v of verres) {
      const [vx, vy] = [v.x, y + (v.dy || 0) - v.leve * 62];
      const c = TEINTES[[1, 3, 0][v.i]];
      const g = [[-30, 36], [-22, -34], [22, -34], [30, 36], [-30, 36]];
      for (let k = 1; k < 5; k++) scene.trait(vx + g[k - 1][0], vy + g[k - 1][1], vx + g[k][0], vy + g[k][1], 3, [1, 1, 1].map((_, j) => (echange || justes ? CYAN : c)[j]), 0.95);
      scene.neon(NEON.boite, vx, vy, 25, 34, CYAN, 0.12, { p: 6 });
    }
  };
  ctx.image(dessiner);
  const lever = async (v, haut) => {
    const de = v.leve;
    for (let k = 1; k <= 10; k++) { v.leve = de + (haut - de) * (k / 10); await ctx.pause(22); }
  };
  for (let tour = 0; tour < 4; tour++) {
    ctx.consigne('Suis la lumière.');
    const v0 = verres.find((v) => v.i === bille);
    await lever(v0, 1);
    son.etincelle(tour * 2);
    await ctx.pause(650);
    await lever(v0, 0);
    son.tampon();
    const n = 5 + tour * 2;
    for (let k = 0; k < n; k++) {
      const [a, b] = melanger(verres);
      await ctx.tenir(new Promise((fini) => { echange = { v: [a, b], xa: a.x, xb: b.x, k: 0, duree: Math.max(0.2, 0.44 - tour * 0.075), fini }; }));
      son.cran(k);
    }
    ctx.consigne('Où est-elle ?');
    const [choix, choisir] = ctx.issue();
    ctx.gestes({ bas(x, yy) { const v = verres.find((q) => Math.abs(q.x - x) < pas * 0.46 && Math.abs(yy - y) < 90); if (v) choisir(v); } });
    const v = await choix;
    ctx.gestes(null);
    await lever(v, 1);
    if (v.i === bille) {
      justes += 1;
      son.bonus();
      scene.ressentir('surprise', 1);
      if (tour < 3) ctx.dis('juste');
    } else {
      son.refuser();
      scene.ressentir('malice', 1.6);
      await lever(v0, 1);
      if (tour < 3) ctx.dis('faux');
    }
    await ctx.pause(1500);
    for (const q of verres) if (q.leve) await lever(q, 0);
  }
  ctx.consigne(null);
  return { reussite: Math.max(1, justes - 1), fin: justes >= 3 ? 'fin_bien' : 'fin', note: `${justes} sur 4` };
}

/* ------------------------------ Le chrono aveugle ------------------------------ */

async function chrono(ctx) {
  const { scene, son, zone, elle } = ctx;
  await ctx.dire('debut');
  const ecarts = [];
  for (const [tour, cible] of [auHasard([4, 5, 6]), auHasard([8, 9, 11])].entries()) {
    ctx.taire();
    ctx.consigne(`Touche l’écran, puis retouche-le quand tu penses que ${cible} secondes sont passées.`, zone.y + zone.h - 30);
    const grand = ctx.poser(h('div.chrono-geant', { style: `top:${zone.y + 20}px` }, typo(`${cible} s`)));
    let debut = 0;
    let vu = 0;
    const [fin, finir] = ctx.issue();
    ctx.image((dt, t) => {
      if (debut) vu = t - debut;
      const b = debut ? 1 : 1 + Math.sin(t * 4) * 0.05;
      scene.neon(NEON.disque, zone.cx, zone.cy + 20, 58 * b, 58 * b, debut ? ROSE : CYAN, 0.9, { e: 3 });
      // Rien ne bouge en rythme pendant qu'on compte : ce serait une horloge.
      if (debut) scene.neon(NEON.disque, zone.cx, zone.cy + 20, 14, 14, ROSE, 0.9);
      else scene.neon(NEON.triangle, zone.cx + 3, zone.cy + 20, 17, 17, CYAN, 0.9, { rot: Math.PI / 2 });
    });
    ctx.gestes({
      bas() {
        if (!debut) { debut = ctx.temps; son.decompte(2); scene.yeuxOuvertsCible = 0; ctx.consigne(null); grand.textContent = '…'; } else if (vu > 0.6) finir(vu);
      },
    });
    const mesure = await fin;
    ctx.gestes(null);
    scene.yeuxOuvertsCible = 1;
    son.decompte(1);
    const ecart = Math.abs(mesure - cible);
    ecarts.push(ecart / cible);
    grand.textContent = `${mesure.toFixed(2).replace('.', ',')} s`;
    // Elle aussi avait compté, à sa façon.
    const sien = cible + entre(-0.32, 0.32) * cible * (tour ? 0.7 : 1);
    await ctx.direTexte(`${ecart < cible * 0.06 ? 'Presque exact.' : mesure < cible ? 'Trop tôt.' : 'Trop tard.'} Moi, j'avais compté ${sien.toFixed(1).replace('.', ',')}.`, Math.abs(sien - cible) < ecart ? 'fierte' : 'surprise');
    grand.remove();
  }
  ctx.image(null);
  scene.placer({ cx: elle.cx, cy: elle.cy });
  const pire = Math.max(...ecarts);
  const moyen = (ecarts[0] + ecarts[1]) / 2;
  return { reussite: pire < 0.07 ? 3 : moyen < 0.14 ? 2 : 1, fin: moyen < 0.14 ? 'fin_bien' : 'fin' };
}

/* ----------------------------------- Pêche ----------------------------------- */

async function peche(ctx) {
  const { scene, son, zone, v } = ctx;
  await ctx.dire('debut');
  const eau = zone.y + zone.h * 0.3;
  const prises = [];
  let essai = 0;
  while (essai < 3) {
    ctx.consigne(essai ? `Encore ${pluriel(3 - essai, 'lancer')}. Touche l’eau.` : 'Touche l’eau pour lancer. Quand ça plonge, touche vite.');
    let bouchon = null;
    let etat = 'attend';
    let dans = 0;
    let faux = 0;
    const [fin, finir] = ctx.issue();
    ctx.image((dt, t) => {
      for (let k = 0; k < 3; k++) {
        const y0 = eau + k * zone.h * 0.2;
        for (let i = 0; i < 20; i++) {
          const f = (x) => y0 + Math.sin(x * 0.03 + t * (1.1 - k * 0.2) + k) * 5;
          const [a, b] = [zone.x + (i / 20) * zone.l, zone.x + ((i + 1) / 20) * zone.l];
          scene.trait(a, f(a), b, f(b), 1.8, CYAN, 0.6 - k * 0.17);
        }
      }
      for (let i = 0; i < 4; i++) {
        const x = zone.x + ((alea(i) * zone.l + t * (12 + i * 5)) % zone.l);
        scene.neon(NEON.disque, x, eau + zone.h * (0.28 + i * 0.13), 15, 5, [0.3, 0.45, 0.8], 0.35);
      }
      if (!bouchon) return;
      dans -= dt;
      const plonge = etat === 'mord';
      const y = bouchon.y + Math.sin(t * 2.6) * 3 + (plonge ? 15 : 0) + (faux > 0 ? 6 : 0);
      faux -= dt;
      scene.trait(v.cx, v.cy + v.R * 1.3, bouchon.x, y - 9, 1.1, BLANC, 0.45);
      scene.neon(NEON.disque, bouchon.x, y, 8, 10, plonge ? OR : ROSE, 1);
      scene.neon(NEON.halo, bouchon.x, y, plonge ? 62 : 26, plonge ? 62 : 26, plonge ? OR : ROSE, 0.6);
      if (etat === 'attend' && dans < 0) {
        // Une fois sur trois, ça tremble pour rien.
        if (Math.random() < 0.34) { faux = 0.28; dans = entre(0.8, 2.2); son.poc(); } else { etat = 'mord'; dans = 0.85; son.lancer(0.5); son.poc(); scene.ressentir('surprise', 0.8); }
      } else if (etat === 'mord' && dans < 0) finir('parti');
    });
    ctx.gestes({
      bas(x, y) {
        if (!bouchon) {
          if (y < eau - 30) return;
          bouchon = { x: borner(x, zone.x + 24, zone.x + zone.l - 24), y: borner(y, eau + 4, zone.y + zone.h - 30) };
          dans = entre(1.6, 4.4);
          son.rebond();
          scene.gerbe(bouchon.x, bouchon.y, 10, CYAN, 0.5);
          scene.regarder(bouchon.x, bouchon.y);
          ctx.consigne(null);
        } else if (etat === 'mord') finir('pris');
        else if (dans < 90) finir('tot');
      },
    });
    const issue = await fin;
    ctx.gestes(null);
    essai += 1;
    scene.regarder(null);
    if (issue === 'pris') {
      const deja = (p) => prises.includes(p.id) ? 9 : ctx.deja(p.id);
      const reste = ctx.x.prises.filter((p) => !prises.includes(p.id));
      const p = [...reste].sort((a, b) => deja(a) - deja(b) || Math.random() - 0.5)[Math.random() < 0.75 ? 0 : Math.floor(Math.random() * reste.length)];
      prises.push(p.id);
      son.bonus();
      scene.gerbe(bouchon.x, bouchon.y, 30, OR, 0.9);
      const carte = ctx.poser(h('div.prise', { style: `top:${zone.y + 14}px` }, typo(p.nom)));
      await ctx.direTexte(p.dit, 'joie');
      carte.remove();
    } else {
      son.refuser();
      await ctx.dire(issue);
    }
  }
  ctx.consigne(null);
  return { reussite: prises.length, fin: prises.length ? 'fin' : 'fin_rate', note: prises.length ? 'Rangé dans votre bazar' : null,
    garder: (e) => { for (const id of prises) e.bazar.prises[id] = (e.bazar.prises[id] || 0) + 1; } };
}
const alea = (i) => (i * 0.61803 + 0.2) % 1;

/* ----------------------------------- Course ----------------------------------- */

async function course(ctx) {
  const { scene, son, zone } = ctx;
  await ctx.dire('debut');
  const genres = [NEON.hexagone, NEON.triangle, NEON.boite, NEON.disque];
  const noms = melanger(ctx.x.coureurs).slice(0, 4);
  const couloir = (i) => zone.y + zone.h * (0.1 + i * 0.2);
  const [gauche, droite] = [zone.x + 30, zone.x + zone.l - 40];
  const pions = noms.map((nom, i) => ({ nom, i, x: 0, v: 0, forme: entre(0.9, 1.1), elan: 0, pause: 0 }));
  const etiquettes = pions.map((p, i) => ctx.poser(h('span.coureur', { style: `left:${gauche - 14}px;top:${couloir(i) - 34}px` }, typo(p.nom))));
  const dessiner = (t) => {
    pions.forEach((p, i) => {
      const y = couloir(i);
      const x = gauche + p.x * (droite - gauche);
      scene.neon(NEON.boite, (gauche + droite) / 2, y + 16, (droite - gauche) / 2 + 12, 0.8, CYAN, 0.35);
      const saute = p.v ? Math.abs(Math.sin(t * 11 * p.forme + i)) * 7 : 0;
      const c = TEINTES[i];
      scene.neon(genres[i], x, y - saute, 12, 12, c, 1, { e: 2.4, rot: genres[i] === NEON.hexagone ? p.x * 30 : Math.sin(t * 9 + i) * 0.12 });
      for (const o of [-1, 1]) scene.neon(NEON.disque, x + 2 + o * 3.4, y - saute - 1, 1.4, 2.6, BLANC, 1);
      if (p.elan > 0) scene.neon(NEON.halo, x, y, 34, 34, c, p.elan);
    });
    scene.trait(droite + 8, zone.y, droite + 8, zone.y + zone.h * 0.8, 2, BLANC, 0.7);
  };
  ctx.image((dt, t) => dessiner(t));
  const mien = await ctx.choisir(noms, { classe: '.quatre' });
  ctx.dis('pari');
  await ctx.pause(900);
  for (let k = 0; k < 3; k++) { son.decompte(k); await ctx.pause(420); }
  ctx.consigne('Tapote l’écran pour encourager le tien.');
  const arrivee = [];
  const [fin, finir] = ctx.issue();
  ctx.image((dt, t) => {
    for (const p of pions) {
      p.elan = Math.max(0, p.elan - dt * 2.2);
      if (p.x >= 1) continue;
      p.pause -= dt;
      // Chacun a ses petites absences ; celui qui traîne se réveille.
      if (p.pause < -entre(1.4, 5)) p.pause = entre(0.2, 0.55);
      const tete = Math.max(...pions.map((q) => q.x));
      p.v = p.pause > 0 ? 0.02 : (0.112 + (tete - p.x) * 0.09 + Math.sin(t * 1.3 * p.forme + p.i * 2) * 0.025) * p.forme + p.elan * 0.05;
      p.x = Math.min(1, p.x + p.v * dt);
      if (p.x >= 1) { arrivee.push(p.i); p.v = 0; son.etoile(4 - arrivee.length); if (arrivee.length === 1) scene.gerbe(droite, couloir(p.i), 40, TEINTES[p.i], 1); if (arrivee.length === 4) finir(); }
    }
    dessiner(t);
  });
  ctx.gestes({ bas(x, y) { const p = pions[mien]; if (p.x < 1) { p.elan = Math.min(1, p.elan + 0.24); son.cran(Math.round(p.x * 14)); scene.gerbe(x, y, 2, TEINTES[mien], 0.3); } } });
  await fin;
  ctx.gestes(null);
  ctx.consigne(null);
  await ctx.pause(500);
  etiquettes.forEach((e) => e.remove());
  const rang = arrivee.indexOf(mien);
  return { reussite: 3 - rang, fin: rang === 0 ? 'fin_bien' : rang === 3 ? 'fin_dernier' : 'fin', vars: { nom: noms[mien], premier: noms[arrivee[0]] } };
}

/* ---------------------------------- Jonglage ---------------------------------- */

async function jongle(ctx) {
  const { scene, son, m, zone, elle } = ctx;
  await ctx.dire('debut');
  ctx.consigne('Touche-la par en dessous. Elle ne doit pas toucher le sol.');
  const R = elle.R * 0.6;
  const p = { x: m.l / 2, y: zone.y, vx: 30, vy: 0 };
  let touches = 0;
  const sol = zone.y + zone.h - 6;
  const ancien = ctx.records.jongle ?? 0;
  const [fin, finir] = ctx.issue();
  const compteur = ctx.poser(h('div.chrono-geant', { style: `top:${m.haut + 20}px` }, '0'));
  ctx.image((dt) => {
    p.vy += (560 + touches * 13) * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.x < R * 1.3) { p.x = R * 1.3; p.vx = Math.abs(p.vx); }
    if (p.x > m.l - R * 1.3) { p.x = m.l - R * 1.3; p.vx = -Math.abs(p.vx); }
    if (p.y < m.haut + R * 1.5) { p.y = m.haut + R * 1.5; p.vy = Math.abs(p.vy) * 0.4; }
    scene.placer({ cx: p.x, cy: p.y, R, solForce: 0 }, true);
    scene.neon(NEON.boite, m.l / 2, sol, m.l * 0.42, 2, ROSE, 0.8);
    if (p.y > sol - R) finir();
  });
  ctx.gestes({
    bas(x, y) {
      if (Math.hypot(x - p.x, y - p.y) > R * 1.9 + 14) return;
      touches += 1;
      compteur.textContent = String(touches);
      p.vy = -430 - Math.min(140, touches * 5);
      p.vx = borner((p.x - x) * 5 + entre(-50, 50), -260, 260);
      son.noeud(touches % 10);
      scene.gerbe(x, y, 8, CYAN, 0.5);
      scene.sursaut(0.4);
      if (touches === 10) scene.ressentir('joie', 3);
    },
  });
  await fin;
  ctx.gestes(null);
  ctx.image(null);
  ctx.consigne(null);
  son.tampon();
  scene.geste('trembler');
  await ctx.pause(500);
  scene.placer({ cx: elle.cx, cy: elle.cy, R: elle.R });
  const record = touches > ancien;
  return { reussite: touches >= 25 ? 3 : touches >= 12 ? 2 : touches >= 5 ? 1 : 0, fin: record && ancien ? 'fin_record' : 'fin', vars: { n: touches },
    note: record ? `Record : ${touches}` : `Record : ${ancien}`, garder: (e) => { e.bazar.records.jongle = Math.max(ancien, touches); } };
}

/* -------------------------------- Boîte à rythme -------------------------------- */

async function rythme(ctx) {
  const { scene, son, zone } = ctx;
  await ctx.dire('debut');
  ctx.consigne('Allume des cases. Quand ça te plaît, laisse-la danser.', zone.y - 36);
  const PAS = 8;
  const VOIX = [(k) => son.etoile(k % 3), (k) => son.noeud(2 + (k % 4)), () => son.rebond(), () => son.tampon()];
  const grille = VOIX.map(() => suite(PAS, () => false));
  const c = Math.min((zone.l - 30) / PAS, (zone.h - 86) / 4);
  const x0 = zone.cx - (c * PAS) / 2;
  const y0 = zone.y + 14;
  let tete = -1;
  let tours = 0;
  let quand = 0;
  let dernier = null;
  const [fin, finir] = ctx.issue();
  const bouton = ctx.poser(h('div.reponses', {}, h('button.verre.plein', { onclick: () => finir() }, 'Voilà')));
  ctx.image((dt) => {
    quand -= dt;
    if (quand <= 0) {
      quand += 0.21;
      tete = (tete + 1) % PAS;
      if (!tete) tours += 1;
      const actifs = grille.map((l, v) => (l[tete] ? v : -1)).filter((v) => v >= 0);
      for (const v of actifs) VOIX[v](tete);
      if (actifs.length) scene.sursaut(0.16 + actifs.length * 0.1);
      if (actifs.includes(3)) scene.fixer(tete % 4 < 2 ? -0.5 : 0.5, 0.2);
    }
    grille.forEach((l, v) => l.forEach((a, k) => {
      const x = x0 + (k + 0.5) * c;
      const y = y0 + (v + 0.5) * c;
      const t = k === tete;
      scene.neon(NEON.boite, x, y, c * 0.39, c * 0.39, TEINTES[v], a ? (t ? 1 : 0.75) : t ? 0.4 : 0.22, { p: 6, e: a ? 0 : 1.5 });
      if (a && t) scene.neon(NEON.halo, x, y, c, c, TEINTES[v], 0.9);
    }));
  });
  const basculer = (x, y, glisse) => {
    const k = Math.floor((x - x0) / c);
    const v = Math.floor((y - y0) / c);
    if (k < 0 || k >= PAS || v < 0 || v > 3 || (glisse && dernier?.k === k && dernier?.v === v)) return;
    const val = glisse && dernier ? dernier.val : !grille[v][k];
    grille[v][k] = val;
    dernier = { k, v, val };
    if (val) VOIX[v](k);
  };
  ctx.gestes({ bas(x, y) { dernier = null; basculer(x, y); }, bouge(x, y) { if (dernier) basculer(x, y, true); }, haut() { dernier = null; } });
  await fin;
  bouton.remove();
  ctx.consigne(null);
  ctx.gestes(null);
  const n = grille.flat().filter(Boolean).length;
  scene.ressentir('joie', 6);
  if (n) { ctx.dis(n > 14 ? 'dense' : 'ecoute'); await ctx.pause(3600); }
  return { reussite: n >= 6 ? 3 : n >= 2 ? 2 : 1, fin: n ? 'fin' : 'fin_vide' };
}

export const SCENES = { noeud, equilibre, gobelets, chrono, peche, course, jongle, rythme };

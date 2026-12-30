// Imprévus où tout se passe avec elle et sa lumière.
import { NEON, TAU, CYAN, BLANC, ROSE, OR, VERT, VIOLET, TEINTES, borner, entre, auHasard, melanger, suite } from './commun.js';

/* ------------------------------ Cache-cache ------------------------------ */

async function cache(ctx) {
  const { scene, son, m, elle } = ctx;
  await ctx.dire('debut');
  ctx.taire();
  let erreurs = 0;
  const manches = [4, 6, 9];
  for (const [tour, n] of manches.entries()) {
    const colonnes = n === 4 ? 2 : 3;
    const rangs = Math.ceil(n / colonnes);
    const large = Math.min(m.l, 460);
    const place = m.h - m.bas - 100 - (m.haut + 96);
    const dy = Math.min(170, place / rangs);
    const haut = m.haut + 96 + (place - dy * rangs) / 2;
    const boites = suite(n, (i) => ({
      x: m.l / 2 + ((i % colonnes) - (colonnes - 1) / 2) * (large / colonnes), y: haut + dy * (Math.floor(i / colonnes) + 0.5), i, ouverte: 0, vide: false, tremble: 0,
    }));
    const taille = Math.min(large / colonnes, dy) * 0.34;
    let bonne = Math.floor(Math.random() * n);
    let indice = 1.4;
    let bouge = 4.5;
    let trouve = false;
    // Elle file se cacher : d'abord un saut hors de l'écran.
    scene.placer({ cx: m.l / 2, cy: -220, R: elle.R * 0.6 });
    son.lancer(0.6);
    const [fin, finir] = ctx.issue();
    ctx.image((dt, t) => {
      indice -= dt;
      bouge -= dt;
      if (indice < 0 && !trouve) {
        indice = entre(1.7, 2.8);
        boites[bonne].tremble = 1;
        // Une autre boîte tremble aussi, plus souvent à chaque manche.
        if (Math.random() < tour * 0.35) auHasard(boites.filter((b) => b.i !== bonne && !b.vide) || boites).tremble = 0.8;
        son.frole();
      }
      // À la dernière manche, elle change de cachette.
      if (tour === 2 && bouge < 0 && !trouve) {
        bouge = 4.5;
        const libres = boites.filter((b) => !b.vide && b.i !== bonne);
        if (libres.length) {
          const de = boites[bonne];
          const vers = auHasard(libres);
          scene.gerbe((de.x + vers.x) / 2, (de.y + vers.y) / 2, 10, CYAN, 0.5);
          bonne = vers.i;
          son.saut(true);
        }
      }
      for (const b of boites) {
        b.tremble = Math.max(0, b.tremble - dt * 1.4);
        const x = b.x + Math.sin(t * 38) * 4 * b.tremble;
        const c = TEINTES[b.i % 5];
        const i = b.vide ? 0.25 : 0.85;
        scene.neon(NEON.boite, x, b.y, taille, taille, c, i * 0.22, { p: 12 });
        scene.neon(NEON.boite, x, b.y, taille, taille, c, i, { p: 12, e: 2 });
        const leve = b.ouverte * 22;
        scene.neon(NEON.boite, x, b.y - taille - 7 - leve, taille * 1.12, 6, c, i, { p: 4, e: 2, rot: b.ouverte * 0.3 });
        if (b.vide) for (const o of [-1, 1]) scene.trait(x - 9, b.y - 9 * o, x + 9, b.y + 9 * o, 2, c, 0.4);
        // De temps en temps, deux yeux dans la fente.
        if (b.i === bonne && !trouve && b.tremble > 0.35) for (const o of [-1, 1]) scene.neon(NEON.disque, x + o * 8, b.y - taille * 0.45, 2.6, 4.6, BLANC, 1);
        if (b.vide) b.ouverte = Math.min(1, b.ouverte + dt * 6);
      }
    });
    ctx.gestes({
      bas(x, y) {
        const b = boites.find((q) => !q.vide && Math.abs(q.x - x) < taille + 14 && Math.abs(q.y - y) < taille + 20);
        if (!b || trouve) return;
        if (b.i === bonne) {
          trouve = true;
          scene.placer({ cx: b.x, cy: b.y, R: taille * 0.8 }, true);
          scene.gerbe(b.x, b.y, 40, BLANC, 1);
          scene.ressentir('rire', 2);
          scene.sursaut(1);
          son.bonus();
          finir();
        } else {
          erreurs += 1;
          b.vide = true;
          son.poc();
          scene.gerbe(b.x, b.y, 8, [0.5, 0.55, 0.7], 0.4);
          ctx.dis('rate');
        }
      },
    });
    await fin;
    ctx.gestes(null);
    await ctx.pause(700);
    ctx.image(null);
    scene.placer({ cx: elle.cx, cy: elle.cy, R: elle.R });
    if (tour < 2) await ctx.dire(`trouve${tour + 1}`);
  }
  return { reussite: erreurs < 2 ? 3 : erreurs < 5 ? 2 : 1, fin: erreurs < 2 ? 'fin_bien' : 'fin' };
}

/* -------------------------------- Le hoquet ------------------------------- */

async function hoquet(ctx) {
  const { scene, son, elle, m } = ctx;
  await ctx.dire('debut');
  ctx.consigne('Attends qu’elle regarde ailleurs, puis touche-la.');
  let peurs = 0;
  let vu = 0;
  let regarde = true;
  let prochain = 1.6;
  let hoquetDans = 1.2;
  const [fin, finir] = ctx.issue();
  scene.fixer(0, 0);
  ctx.image((dt) => {
    prochain -= dt;
    hoquetDans -= dt;
    if (hoquetDans < 0) {
      hoquetDans = entre(1.6, 3.4) + peurs * 0.7;
      scene.sursaut(0.8);
      scene.geste('clignerfort');
      son.saut(true);
      scene.gerbe(elle.cx, elle.cy - elle.R, 5, CYAN, 0.4);
    }
    if (prochain < 0) {
      regarde = !regarde;
      prochain = regarde ? entre(1.1, 2.6) : entre(0.75, 1.5) - peurs * 0.1;
      const cote = Math.random() < 0.5 ? -1 : 1;
      scene.fixer(regarde ? 0 : cote * 1.1, regarde ? 0 : entre(-0.5, 0.6));
    }
    for (let i = 0; i < 3; i++) scene.neon(i < peurs ? NEON.eclat : NEON.disque, m.l / 2 + (i - 1) * 34, ctx.zone.y + 40, i < peurs ? 12 : 6, i < peurs ? 12 : 6, i < peurs ? OR : CYAN, 0.9, { e: i < peurs ? 0 : 1.5 });
  });
  ctx.gestes({
    bas(x, y) {
      if (ctx.distance(x, y) > 1.6) return;
      scene.onde(x, y);
      if (regarde) {
        vu += 1;
        son.refuser();
        ctx.dis('vu');
        return;
      }
      peurs += 1;
      regarde = true;
      prochain = 2;
      scene.fixer(0, 0);
      scene.ressentir('surprise', 1.4);
      scene.sursaut(1.3);
      scene.geste('trembler');
      son.petitCri('surprise');
      if (peurs >= 3) finir();
      else ctx.dis('peur');
    },
  });
  await fin;
  ctx.gestes(null);
  ctx.consigne(null);
  ctx.image(null);
  await ctx.dire('silence');
  await ctx.pause(900);
  // Une fois sur trois, il en restait un.
  if (Math.random() < 0.34) {
    scene.sursaut(1);
    son.saut(true);
    scene.ressentir('gene', 2);
  }
  return { reussite: vu < 2 ? 3 : vu < 5 ? 2 : 1 };
}

/* -------------------------- Un, deux, trois, œil --------------------------- */

async function soleil(ctx) {
  const { scene, son, zone, elle, m } = ctx;
  await ctx.dire('debut');
  ctx.consigne('Garde le doigt posé pour avancer. Lève-le avant qu’elle ouvre les yeux.');
  const depart = zone.y + zone.h - 18;
  const but = elle.cy + elle.R * 1.7;
  let y = depart;
  let tenu = false;
  let pris = 0;
  let ouvert = true;
  let phase = 1.4;
  let compte = 0;
  let duree = 0;
  const [fin, finir] = ctx.issue();
  scene.fixer(0, 0.6);
  ctx.image((dt, t) => {
    phase -= dt;
    if (!ouvert) {
      // Elle compte : trois notes, de plus en plus irrégulières, puis elle regarde.
      const pas = Math.floor((1 - phase / duree) * 3);
      if (pas !== compte && pas < 3) { compte = pas; son.decompte(pas === 2 ? 1 : 0); }
    }
    if (phase < 0) {
      ouvert = !ouvert;
      duree = phase = ouvert ? entre(0.9, 1.7) : entre(1.1, 2.9);
      compte = 0;
      scene.yeuxOuvertsCible = ouvert ? 1 : 0;
      if (ouvert) son.cran(12); else son.decompte(0);
    }
    if (tenu && ouvert && phase < duree - 0.28) { // le temps de réagir
      tenu = false;
      pris += 1;
      y = Math.min(depart, y + zone.h * Math.max(0.1, 0.36 - pris * 0.06)); // de moins en moins loin : ça finit toujours
      scene.ressentir('malice', 1.2);
      scene.geste('trembler');
      son.refuser();
      ctx.dis('pris');
    }
    if (tenu) y -= dt * (zone.h / 6);
    for (let i = 0; i < 12; i++) {
      const ly = depart - ((depart - but) * i) / 11;
      scene.neon(NEON.boite, m.l / 2, ly, 26 - i, 1, CYAN, ly < y ? 0.22 : 0.6);
    }
    const b = 1 + Math.sin(t * 6) * 0.08;
    scene.neon(NEON.halo, m.l / 2, y, 44 * b, 44 * b, OR, tenu ? 0.8 : 0.45);
    scene.neon(NEON.disque, m.l / 2, y, 11 * b, 11 * b, OR, 1);
    if (y < but) finir();
  });
  ctx.gestes({ bas() { tenu = true; }, haut() { tenu = false; } });
  await fin;
  ctx.gestes(null);
  ctx.consigne(null);
  scene.yeuxOuvertsCible = 1;
  scene.gerbe(elle.cx, elle.cy, 60, OR, 1);
  scene.ressentir('joie', 2);
  son.bonus();
  await ctx.pause(500);
  return { reussite: pris === 0 ? 3 : pris < 3 ? 2 : 1, fin: pris === 0 ? 'fin_bien' : 'fin' };
}

/* --------------------------------- La panne -------------------------------- */

async function panne(ctx) {
  const { scene, son, m, elle } = ctx;
  scene.geste('eteindre');
  scene.sombreCible = 0.75;
  scene.decorForce = 0.08;
  son.endormir();
  await ctx.pause(900);
  scene.yeuxOuvertsCible = 1;
  await ctx.dire('debut');
  ctx.consigne('Ton doigt éclaire. Cherche les cinq fusibles.');
  const haut = elle.cy + elle.R * 1.6;
  const objets = [];
  for (let k = 0; k < 500 && objets.length < 16; k++) {
    const p = { x: entre(34, m.l - 34), y: entre(haut, m.h - m.bas - 104) };
    if (objets.every((o) => Math.hypot(o.x - p.x, o.y - p.y) > 52)) objets.push({ ...p, fusible: objets.length < 5, trouve: false, i: objets.length, rot: Math.random() * TAU });
  }
  let doigt = null;
  let trouves = 0;
  const debut = ctx.temps;
  const [fin, finir] = ctx.issue();
  ctx.image((dt, t) => {
    if (doigt) scene.neon(NEON.halo, doigt.x, doigt.y, 105, 105, [0.95, 0.9, 0.7], 0.26);
    for (const o of objets) {
      if (o.trouve) {
        scene.neon(NEON.halo, o.x, o.y, 30, 30, VERT, 0.6);
        scene.neon(NEON.boite, o.x, o.y, 5, 10, VERT, 1, { p: 3 });
        continue;
      }
      const v = doigt ? borner(1.25 - Math.hypot(o.x - doigt.x, o.y - doigt.y) / 92, 0, 1) : 0;
      if (!v) continue;
      if (o.fusible) {
        scene.neon(NEON.boite, o.x, o.y, 5, 10, OR, v, { p: 3, e: 1.8 });
        scene.trait(o.x, o.y - 5, o.x, o.y + 5, 1.4, OR, v);
      } else scene.neon([NEON.triangle, NEON.hexagone, NEON.disque, NEON.boite][o.i % 4], o.x, o.y, 9, o.i % 4 === 3 ? 5 : 9, VIOLET, v * 0.75, { e: 1.6, rot: o.rot });
    }
    scene.regarder(doigt?.x ?? null, doigt?.y);
  });
  const eclairer = (x, y) => { doigt = { x, y: y - 26 }; };
  const prendre = (x, y) => {
    const o = objets.find((q) => q.fusible && !q.trouve && Math.hypot(q.x - x, q.y - (y - 26)) < 26);
    if (!o) return;
    o.trouve = true;
    trouves += 1;
    son.noeud(trouves * 2);
    scene.gerbe(o.x, o.y, 14, VERT, 0.5);
    scene.sombreCible = 0.75 - trouves * 0.13;
    scene.lumiereCible = 0.05 + trouves * 0.12;
    if (trouves === 5) finir(); else if (trouves === 3) ctx.dis('presque');
  };
  ctx.gestes({ bas(x, y) { eclairer(x, y); prendre(x, y); }, bouge(x, y) { eclairer(x, y); prendre(x, y); }, haut() { doigt = null; } });
  await fin;
  ctx.gestes(null);
  ctx.consigne(null);
  const duree = ctx.temps - debut;
  scene.sombreCible = 0;
  scene.decorForce = 1;
  scene.geste('rallumer');
  son.eveil();
  scene.gerbe(elle.cx, elle.cy, 80, BLANC, 1.2);
  await ctx.pause(700);
  return { reussite: duree < 18 ? 3 : duree < 35 ? 2 : 1 };
}

/* ---------------------------- Fuites de lumière ---------------------------- */

async function fuites(ctx) {
  const { scene, son, zone, elle } = ctx;
  await ctx.dire('debut');
  ctx.consigne('Bouche les trous avant que tout parte.');
  let trous = [];
  let niveau = 1;
  let bouches = 0;
  let dans = 0.3;
  const duree = 24;
  const debut = ctx.temps;
  const [fin, finir] = ctx.issue();
  ctx.image((dt, t) => {
    const age = t - debut;
    dans -= dt;
    if (dans < 0 && age < duree - 1.5) {
      dans = Math.max(0.42, 1.15 - age * 0.032);
      for (let k = 0; k < 40; k++) {
        const p = { x: entre(zone.x + 34, zone.x + zone.l - 34), y: entre(zone.y + 24, zone.y + zone.h - 30), a: 0, i: Math.floor(Math.random() * 5) };
        if (trous.every((q) => Math.hypot(p.x - q.x, p.y - q.y) > 62)) { trous.push(p); son.lancer(0.2); break; }
      }
    }
    for (const q of trous) {
      q.a += dt;
      niveau = Math.max(0, niveau - dt * 0.03 * Math.min(1.5, q.a));
      const c = TEINTES[q.i];
      const r = 7 + Math.min(1, q.a) * 9;
      scene.neon(NEON.disque, q.x, q.y, r, r, c, 1);
      scene.neon(NEON.halo, q.x, q.y, r * 3.2, r * 3.2, c, 0.6);
      for (let k = 0; k < 5; k++) {
        const v = (t * 1.3 + k / 5 + q.i * 0.17) % 1;
        const a = q.i * 1.7 + k * 1.26;
        scene.neon(NEON.disque, q.x + Math.cos(a) * v * 44, q.y + Math.sin(a) * v * 44 - v * 14, 2.6, 2.6, c, 1 - v);
      }
    }
    const l = zone.l - 90;
    scene.neon(NEON.boite, zone.cx, zone.y + 4, l / 2, 4, CYAN, 0.35, { p: 4, e: 1.4 });
    scene.neon(NEON.boite, zone.cx - (l / 2) * (1 - niveau), zone.y + 4, (l / 2) * niveau, 3, niveau < 0.35 ? ROSE : CYAN, 0.9, { p: 3 });
    scene.lumiereCible = 0.35 + niveau * 0.65;
    if (niveau <= 0 || (age > duree && !trous.length)) finir();
  });
  ctx.gestes({
    bas(x, y) {
      const q = trous.filter((o) => Math.hypot(o.x - x, o.y - y) < 44).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
      if (!q) return;
      trous = trous.filter((o) => o !== q);
      bouches += 1;
      son.poc();
      son.cran(bouches % 12);
      scene.gerbe(q.x, q.y, 9, TEINTES[q.i], 0.4);
      scene.neon(NEON.boite, q.x, q.y, 14, 6, BLANC, 1, { p: 2, rot: 0.6 });
      if (bouches === 10) ctx.dis('milieu');
    },
  });
  await fin;
  ctx.gestes(null);
  ctx.consigne(null);
  scene.lumiereCible = 1;
  scene.gerbe(elle.cx, elle.cy, 40, CYAN, 0.8);
  return { reussite: niveau > 0.6 ? 3 : niveau > 0.25 ? 2 : niveau > 0 ? 1 : 0, fin: niveau > 0 ? 'fin' : 'fin_rate', note: `${bouches} trous bouchés` };
}

/* ---------------------------------- Mimes ---------------------------------- */

const MINES = {
  joie: 'La joie', rire: 'Le fou rire', tristesse: 'La tristesse', peur: 'La peur', boude: 'Elle boude', fatigue: 'La fatigue',
  surprise: 'La surprise', doute: 'Le doute', gene: 'La gêne', malice: 'La malice', fierte: 'La fierté', concentration: 'La concentration', emerveillement: 'L’émerveillement', serieuse: 'Le sérieux',
};
// Trop proches pour être mises face à face.
const JUMELLES = [['joie', 'rire', 'fierte'], ['concentration', 'serieuse'], ['surprise', 'emerveillement', 'peur'], ['doute', 'gene'], ['tristesse', 'fatigue'], ['boude', 'serieuse']];

async function mimes(ctx) {
  const { scene, son, elle, v } = ctx;
  await ctx.dire('debut');
  ctx.taire();
  scene.placer({ cy: elle.cy + elle.R * 0.9, R: elle.R * 1.5 });
  let justes = 0;
  const ordre = melanger(Object.keys(MINES)).slice(0, 5);
  for (const mine of ordre) {
    scene.fixer(0, 0);
    scene.ressentir(mine, Infinity);
    son.petitCri(mine);
    const loin = Object.keys(MINES).filter((k) => k !== mine && !JUMELLES.some((j) => j.includes(k) && j.includes(mine)));
    const choix = melanger([mine, ...melanger(loin).slice(0, 2)]);
    const n = await ctx.choisir(choix.map((k) => MINES[k]));
    const juste = choix[n] === mine;
    if (juste) justes += 1;
    son[juste ? 'bonus' : 'refuser']();
    if (juste) scene.gerbe(scene.place.cx, scene.place.cy, 24, OR, 0.8);
    ctx.disTexte(juste ? auHasard(ctx.x.oui) : `C'était : ${MINES[mine].toLowerCase()}. ${auHasard(ctx.x.non)}`, null);
    await ctx.pause(juste ? 1300 : 2300);
    ctx.taire();
  }
  scene.placer({ cy: v.cy, R: v.R });
  return { reussite: justes >= 5 ? 3 : justes >= 3 ? 2 : 1, fin: justes >= 4 ? 'fin_bien' : 'fin', note: `${justes} sur 5` };
}

/* --------------------------------- Lance-la -------------------------------- */

async function lancer(ctx) {
  const { scene, son, m, elle } = ctx;
  await ctx.dire('debut');
  ctx.consigne('Pose le doigt sur elle et lance-la vers le haut.');
  const sol = m.h - m.bas - 210;
  let meilleur = 0;
  const ancien = ctx.records.lancer ?? 0;
  const etoiles = suite(40, (i) => ({ x: ((i * 0.618) % 1) * m.l, y: ((i * 0.7549) % 1) * m.h, q: 0.4 + ((i * 0.27) % 1) }));
  const paliers = [[12, 'l’étagère'], [30, 'les nuages'], [60, 'les oiseaux, vexés'], [110, 'un satellite'], [180, 'la lune'], [260, 'un endroit sans nom']];
  for (let essai = 0; essai < 3; essai++) {
    scene.placer({ cx: m.l / 2, cy: sol, R: elle.R });
    let alt = 0;
    let vit = 0;
    let vole = false;
    let dernier = null;
    let elan = 0;
    let sommet = 0;
    let passe = 0;
    const [fin, finir] = ctx.issue();
    ctx.image((dt, t) => {
      if (vole) {
        vit -= 62 * dt;
        alt += vit * dt;
        if (alt > sommet) sommet = alt;
        while (passe < paliers.length && sommet > paliers[passe][0]) {
          son.etincelle(passe * 2);
          ctx.disTexte(`${Math.round(paliers[passe][0])} m : ${paliers[passe][1]}.`, 'emerveillement');
          passe += 1;
        }
        const haut = m.haut + elle.R * 2.4;
        scene.placer({ cx: m.l / 2 + Math.sin(t * 3) * 6, cy: Math.max(haut, sol - alt * 14) });
        scene.lourdeurCible = vit < 0 ? 0.2 : 0;
        if (alt <= 0 && vit < 0) {
          vole = false;
          scene.sursaut(1.6);
          scene.gerbe(m.l / 2, sol + elle.R, 30, CYAN, 0.8);
          son.tampon();
          finir();
        }
      }
      // Le décor défile vers le bas quand elle dépasse le haut de l'écran.
      const recul = Math.max(0, alt * 14 - (sol - m.haut - elle.R * 2.4));
      for (const e of etoiles) {
        const y = (e.y + recul * e.q) % m.h;
        const long = vole ? Math.min(40, Math.abs(vit) * 0.5 * e.q) : 0;
        if (y > m.haut) scene.trait(e.x, y - long, e.x, y, 1.4, BLANC, 0.3 * e.q * borner(alt / 20, 0.15, 1));
      }
      const ySol = sol + elle.R * 1.25 + recul;
      if (ySol < m.h) scene.neon(NEON.boite, m.l / 2, ySol, 90, 2, CYAN, 0.7);
    });
    ctx.gestes({
      bas(x, y) { if (!vole && ctx.distance(x, y) < 2) { dernier = { y, t: performance.now() }; elan = 0; scene.toucher(x, y, 1); } },
      bouge(x, y) {
        if (!dernier || vole) return;
        const t = performance.now();
        const v = (dernier.y - y) / Math.max(8, t - dernier.t);
        elan = elan * 0.55 + v * 0.45;
        dernier = { y, t };
        scene.placer({ cy: borner(y, sol - 120, sol + 40) });
      },
      haut() {
        if (!dernier || vole) return;
        dernier = null;
        scene.lacher();
        // Trop doux : elle retombe tout de suite, sans perdre l'essai.
        if (elan < 0.25) { scene.placer({ cy: sol }); return; }
        ctx.consigne(null);
        vit = borner(elan * 55, 22, 190);
        vole = true;
        scene.ressentir('surprise', 2);
        son.lancer(1);
        son.petitCri('surprise');
      },
    });
    await fin;
    ctx.gestes(null);
    meilleur = Math.max(meilleur, Math.round(sommet));
    await ctx.direTexte(`${Math.round(sommet)} m. ${auHasard(ctx.x.apres)}`, essai === 2 ? 'joie' : 'rire');
    if (essai < 2) ctx.consigne(`Encore ${2 - essai} essai${essai === 0 ? 's' : ''}.`);
  }
  const record = meilleur > ancien;
  return { reussite: meilleur > 180 ? 3 : meilleur > 80 ? 2 : 1, fin: record && ancien ? 'fin_record' : 'fin', vars: { n: meilleur }, note: record ? `Record : ${meilleur} m` : `Record : ${ancien} m`,
    garder: (e) => { e.bazar.records.lancer = Math.max(ancien, meilleur); } };
}

export const SCENES = { cache, hoquet, soleil, panne, fuites, mimes, lancer };

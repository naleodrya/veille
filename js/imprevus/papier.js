// Imprévus à lire, à dessiner, à ouvrir.
import * as V from '../../core/index.js';
import { NEON, CYAN, BLANC, ROSE, OR, VERT, VIOLET, TEINTES, borner, entre, auHasard, melanger, suite } from './commun.js';
import { h, typo } from '../outils.js';
import { tracer, points } from '../esquisses.js';

/* --------------------------- Le bouton qu'il ne faut pas toucher --------------------------- */

async function bouton(ctx) {
  const { scene, son, zone, m, elle } = ctx;
  await ctx.dire('debut');
  const b = { x: zone.cx, y: zone.cy, r: 46, enfonce: 0 };
  let presses = 0;
  let sage = 0;
  let fuite = false;
  let faux = [];
  let secousse = 0;
  const [fin, finir] = ctx.issue();
  const effets = [
    () => { scene.lumiereCible = 0.15; scene.yeuxOuvertsCible = 0; setTimeout(() => { scene.lumiereCible = 1; scene.yeuxOuvertsCible = 1; }, 900); },
    () => { scene.placer({ R: elle.R * 1.55 }); },
    () => { scene.placer({ R: elle.R * 0.4 }); },
    () => { scene.placer({ R: elle.R }); for (let k = 0; k < 6; k++) scene.gerbe(entre(30, m.l - 30), entre(m.haut + 40, m.h * 0.8), 22, TEINTES[k % 5], 1); son.niveau(); },
    () => { fuite = true; },
    () => { fuite = false; Object.assign(b, { x: zone.cx, y: zone.cy }); faux = suite(6, (i) => ({ x: zone.x + zone.l * (0.2 + 0.3 * (i % 3)), y: zone.y + zone.h * (i < 3 ? 0.24 : 0.74), r: 30 })); },
    () => { faux = []; scene.sombreCible = 0.5; secousse = 1.6; scene.geste('bug'); son.glitch(); setTimeout(() => { scene.sombreCible = 0; }, 1600); },
    () => { scene.geste('ondes'); scene.geste('tourner'); son.vague(); },
    () => { b.r = 20; },
    () => { b.r = 80; son.niveau(); },
  ];
  ctx.image((dt, t) => {
    sage += dt;
    b.enfonce = Math.max(0, b.enfonce - dt * 4);
    secousse = Math.max(0, secousse - dt);
    if (fuite) { b.x = zone.cx + Math.sin(t * 2.1) * (zone.l * 0.33); b.y = zone.cy + Math.cos(t * 2.9) * zone.h * 0.3; }
    for (const q of [b, ...faux]) {
      const x = q.x + (secousse ? entre(-6, 6) * secousse : 0);
      const y = q.y + b.enfonce * 7;
      scene.neon(NEON.disque, x, q.y + 12, q.r * 1.22, q.r * 1.1, [0.4, 0.5, 0.75], 0.7, { e: 2 });
      scene.neon(NEON.disque, x, y, q.r, q.r * 0.94, [1, 0.16, 0.28], q === b ? 0.95 : 0.7);
      scene.neon(NEON.halo, x, y, q.r * 2, q.r * 2, [1, 0.2, 0.3], 0.4 + 0.12 * Math.sin(t * 3));
    }
    // Tenir quatorze secondes sans y toucher, c'est une victoire aussi.
    if (sage > 14) finir('sage');
  });
  const lancer = () => {
    presses += 1;
    sage = 0;
    b.enfonce = 1;
    son.tampon();
    effets[(presses - 1) % effets.length]();
    ctx.disTexte(ctx.x.presses[Math.min(presses, ctx.x.presses.length) - 1], auHasard(['surprise', 'gene', 'malice', 'peur', 'rire']));
    if (presses >= ctx.x.presses.length) finir('tout');
  };
  ctx.gestes({
    bas(x, y) {
      if (Math.hypot(x - b.x, y - b.y) < b.r + 16) lancer();
      else if (faux.some((q) => Math.hypot(x - q.x, y - q.y) < q.r + 10)) { son.refuser(); scene.ressentir('malice', 1); }
    },
  });
  const issue = await fin;
  ctx.gestes(null);
  await ctx.pause(issue === 'tout' ? 2600 : 300);
  scene.placer({ R: elle.R });
  return { reussite: issue === 'tout' ? 3 : presses === 0 ? 3 : 2, fin: presses === 0 ? 'fin_sage' : issue === 'tout' ? 'fin' : 'fin_arret', note: presses ? `Pressé ${presses} fois` : 'Pas touché' };
}

/* -------------------------------------- Le colis -------------------------------------- */

async function colis(ctx) {
  const { scene, son, zone } = ctx;
  await ctx.dire('debut');
  const contenu = ctx.x.contenus[Math.floor(Math.random() * ctx.x.contenus.length)];
  const [cx, cy, r] = [zone.cx, zone.cy, Math.min(74, zone.h * 0.24)];
  const sens = melanger([[1, 0], [-1, 0], [0, 1], [0, -1]]);
  let etape = 0;
  let depart = null;
  let ouvre = 0;
  let secoue = 0;
  const [fin, finir] = ctx.issue();
  ctx.consigne('Tire les rubans, dans le sens des flèches.');
  ctx.image((dt, t) => {
    secoue = Math.max(0, secoue - dt * 2);
    if (etape >= 4) ouvre = Math.min(1, ouvre + dt * 2.4);
    const x = cx + Math.sin(t * 40) * 5 * secoue;
    scene.neon(NEON.boite, x, cy, r, r * 0.8, OR, 0.14, { p: 8 });
    scene.neon(NEON.boite, x, cy, r, r * 0.8, OR, 0.95, { p: 8, e: 2.4 });
    for (const o of [-1, 1]) scene.trait(x + o * r, cy - r * 0.8, x + o * r * (1 - Math.cos(ouvre * 2) * 1) , cy - r * 0.8 - Math.sin(ouvre * 2) * r, 3, OR, 0.95);
    sens.forEach(([dx, dy], i) => {
      if (i < etape) return;
      const k = i === etape ? 1 : 0.3;
      if (dx) scene.trait(x, cy, x + dx * r, cy, 7, ROSE, 0.8 * k);
      else scene.trait(x, cy, x, cy + dy * r * 0.8, 7, ROSE, 0.8 * k);
      if (i !== etape) return;
      const g = (t * 1.1) % 1;
      scene.neon(NEON.triangle, x + dx * (r + 14 + g * 34), cy + dy * (r + 4 + g * 34), 10, 10, BLANC, 1 - g, { rot: Math.atan2(dy, dx) + Math.PI / 2 });
    });
    if (ouvre >= 1) finir();
  });
  ctx.gestes({
    bas(x, y) { depart = [x, y]; secoue = 0.3; },
    bouge(x, y) {
      if (!depart || etape >= 4) return;
      const [dx, dy] = sens[etape];
      if ((x - depart[0]) * dx + (y - depart[1]) * dy < 52) return;
      depart = null;
      etape += 1;
      secoue = 1;
      son.noeud(etape * 2);
      scene.gerbe(cx + dx * r, cy + dy * r, 12, ROSE, 0.6);
    },
    haut() { depart = null; },
  });
  await fin;
  ctx.gestes(null);
  ctx.consigne(null);
  son.vague();
  scene.gerbe(cx, cy - r * 0.6, 60, OR, 1.1);
  const carte = ctx.poser(h('div.prise', { style: `top:${zone.y - 4}px` }, typo(contenu.nom)));
  await ctx.direTexte(contenu.dit, 'surprise');
  const choix = await ctx.choisir(ctx.x.sorts);
  await ctx.dire(`sort${choix + 1}`);
  carte.remove();
  return { reussite: 2, note: choix === 0 ? 'Rangé dans votre bazar' : null, garder: (e) => { if (choix === 0) V.noterPrise(e, contenu.id); } };
}

/* ------------------------------- Devine ce qu'elle dessine ------------------------------- */

async function devine(ctx) {
  const { scene, son, zone, donnees } = ctx;
  await ctx.dire('debut');
  ctx.taire();
  const tirage = melanger(donnees.esquisses);
  let points3 = 0;
  for (let tour = 0; tour < 3; tour++) {
    const sujet = tirage[tour];
    const autres = melanger(donnees.esquisses.filter((x) => x !== sujet)).slice(0, 3);
    const choix = melanger([sujet, ...autres]);
    const c = Math.min(zone.l * 0.72, zone.h - 60);
    const boite = { x: zone.cx - c / 2, y: zone.y - 58, c };
    let k = 0;
    ctx.image((dt) => {
      k = Math.min(1, k + dt / 13);
      const bout = tracer(scene, sujet.traits, boite, { k, couleur: TEINTES[tour + 1], ep: 2.6 });
      if (bout) scene.regarder(...bout);
    });
    const n = await ctx.choisir(choix.map((x) => x.nom.charAt(0).toUpperCase() + x.nom.slice(1)), { classe: '.quatre' });
    const juste = choix[n] === sujet;
    if (juste) points3 += k < 0.55 ? 2 : 1;
    son[juste ? 'bonus' : 'refuser']();
    ctx.disTexte(juste ? auHasard(k < 0.55 ? ctx.x.vite : ctx.x.juste) : `C'était ${sujet.nom}. ${auHasard(ctx.x.faux)}`, juste ? 'joie' : 'boude');
    k = 1;
    await ctx.pause(2100);
    ctx.taire();
  }
  return { reussite: points3 >= 5 ? 3 : points3 >= 3 ? 2 : points3 ? 1 : 0, fin: points3 >= 4 ? 'fin_bien' : 'fin' };
}

/* ------------------------------------ Ton dessin ------------------------------------ */

async function dessin(ctx) {
  const { scene, son, zone, elle } = ctx;
  const sujet = auHasard(ctx.x.sujets);
  await ctx.dire('debut', { sujet });
  ctx.consigne('Dessine avec le doigt. Rien n’est jugé. Enfin, presque.', zone.y - 32);
  const traits = [];
  let encours = null;
  const c = Math.min(zone.l - 36, zone.h - 60);
  const boite = { x: zone.cx - c / 2, y: zone.y + 18, c };
  const dedans = (x, y) => [borner(((x - boite.x) / c) * 100, 0, 100), borner(((y - boite.y) / c) * 100, 0, 100)];
  const [fin, finir] = ctx.issue();
  const bas = ctx.poser(h('div.reponses.deux', {},
    h('button.verre', { onclick: () => { traits.pop(); son.touche(); } }, 'Effacer un trait'),
    h('button.verre.plein', { onclick: () => finir() }, 'Voilà')));
  ctx.image(() => {
    scene.neon(NEON.boite, zone.cx, boite.y + c / 2, c / 2 + 8, c / 2 + 8, CYAN, 0.35, { p: 14, e: 1.4 });
    let reste = 560;
    traits.forEach((p, i) => {
      for (let k = 1; k < p.length && reste > 0; k++, reste--) scene.trait(boite.x + p[k - 1][0] * c / 100, boite.y + p[k - 1][1] * c / 100, boite.x + p[k][0] * c / 100, boite.y + p[k][1] * c / 100, 3.4, TEINTES[(i + 1) % 5], 0.95);
    });
  });
  ctx.gestes({
    bas(x, y) { if (x < boite.x - 12 || x > boite.x + c + 12 || y < boite.y - 12 || y > boite.y + c + 12 || traits.length >= 40) return; encours = [dedans(x, y)]; traits.push(encours); },
    bouge(x, y) {
      if (!encours) return;
      const p = dedans(x, y);
      const a = encours.at(-1);
      if (Math.hypot(p[0] - a[0], p[1] - a[1]) < 1.8) return;
      encours.push(p);
      scene.regarder(x, y);
      if (encours.length % 6 === 0) son.lettre(encours.length % 9);
    },
    haut() { if (encours && encours.length < 2) encours.push([encours[0][0] + 0.8, encours[0][1] + 0.8]); encours = null; },
  });
  await fin;
  ctx.gestes(null);
  ctx.consigne(null);
  bas.remove();
  scene.regarder(null);
  scene.placer({ cx: elle.cx, cy: elle.cy });
  const matiere = traits.reduce((s, p) => s + p.length, 0);
  if (!traits.length) return { reussite: 1, fin: 'fin_blanc' };
  await ctx.pause(700);
  await ctx.dire(matiere < 14 ? 'peu' : traits.length > 14 ? 'beaucoup' : 'avis', { sujet });
  const titre = auHasard(ctx.x.titres);
  await ctx.direTexte(`Je l'appelle « ${titre} ».`, 'fierte');
  return { reussite: matiere > 60 ? 3 : 2, note: 'Accroché dans votre bazar', garder: (e, le) => V.noterDessin(e, titre, traits, le) };
}

/* ------------------------------------ La vitre embuée ------------------------------------ */

async function buee(ctx) {
  const { scene, son, zone, donnees } = ctx;
  await ctx.dire('debut');
  ctx.consigne('Frotte la vitre.', zone.y - 14);
  const sujet = auHasard(donnees.esquisses);
  const c = Math.min(zone.l - 40, zone.h - 70);
  const boite = { x: zone.cx - c / 2, y: zone.y + 8, c };
  const N = 13;
  const pas = c / N;
  const buees = new Float32Array(N * N).fill(1);
  const segments = sujet.traits.flatMap((t) => { const p = points(t); return p.slice(1).map((q, i) => [p[i], q]); });
  let net = 0;
  const [fin, finir] = ctx.issue();
  ctx.image((dt, t) => {
    let clair = 0;
    for (let i = 0; i < N * N; i++) {
      const [x, y] = [i % N, Math.floor(i / N)];
      if (buees[i] < 0.5) clair += 1;
      if (buees[i] > 0.02) scene.neon(NEON.boite, boite.x + (x + 0.5) * pas, boite.y + (y + 0.5) * pas, pas * 0.5, pas * 0.5, [0.42, 0.55, 0.78], 0.34 * buees[i], { p: 3 });
    }
    for (const [a, b] of segments) {
      const mx = Math.floor(((a[0] + b[0]) / 200) * N);
      const my = Math.floor(((a[1] + b[1]) / 200) * N);
      const v = 1 - buees[borner(my, 0, N - 1) * N + borner(mx, 0, N - 1)];
      if (v > 0.05) scene.trait(boite.x + a[0] * c / 100, boite.y + a[1] * c / 100, boite.x + b[0] * c / 100, boite.y + b[1] * c / 100, 2.6, OR, v * (0.8 + 0.15 * Math.sin(t * 2)));
    }
    net = clair / (N * N);
    if (net > 0.62) finir();
  });
  const frotter = (x, y) => {
    for (let i = 0; i < N * N; i++) {
      const d = Math.hypot(boite.x + ((i % N) + 0.5) * pas - x, boite.y + (Math.floor(i / N) + 0.5) * pas - y);
      if (d < 34) buees[i] = Math.max(0, buees[i] - (d < 22 ? 0.6 : 0.25));
    }
    son.caresse(0.5);
  };
  ctx.gestes({ bas: frotter, bouge: frotter, haut() { son.caresse(0); } });
  await fin;
  son.caresse(0);
  ctx.gestes(null);
  ctx.consigne(null);
  buees.fill(0);
  son.bonus();
  await ctx.pause(500);
  await ctx.dire('vu', { sujet: sujet.nom });
  return { reussite: 2 };
}

/* ------------------------------------ Une phrase à deux ------------------------------------ */

async function phrase(ctx) {
  const { son, scene, zone } = ctx;
  await ctx.dire('debut');
  ctx.taire();
  const morceaux = [];
  const affiche = ctx.poser(h('div.phrase-deux', { style: `top:${ctx.v.parole}px` }));
  const cadavre = auHasard(ctx.x.moules);
  for (const etape of cadavre) {
    if (etape.elle) {
      const mot = auHasard(ctx.x.elle[etape.elle]);
      const s = h('span.elle', {}, typo(`${mot} `));
      affiche.append(s);
      morceaux.push(mot);
      son.motRendu(morceaux.length);
      scene.parler(1);
      scene.ressentir(auHasard(['malice', 'curiosite', 'joie']), 1.4);
      await ctx.pause(1000);
    } else {
      const choix = melanger(ctx.x.toi[etape.toi]).slice(0, 3);
      const n = await ctx.choisir(choix);
      affiche.append(h('span.toi-mot', {}, typo(`${choix[n]} `)));
      morceaux.push(choix[n]);
      son.motRendu(morceaux.length);
      await ctx.pause(350);
    }
  }
  const texte = `${morceaux.join(' ').replace(/^./, (c) => c.toUpperCase())}.`;
  scene.gerbe(zone.cx, ctx.v.parole + 40, 40, VIOLET, 0.9);
  son.niveau();
  scene.ressentir('rire', 3);
  await ctx.pause(2400);
  return { reussite: 2, note: 'Phrase gardée dans votre bazar', garder: (e, le) => V.noterPhrase(e, texte, le) };
}

/* ---------------------------------- Courrier pour quelqu'un d'autre ---------------------------------- */

async function courrier(ctx) {
  const { son, scene, zone } = ctx;
  await ctx.dire('debut');
  ctx.taire();
  // Jamais deux fois la même lettre de suite : on suit l'ordre, d'une fois sur l'autre.
  const lettre = ctx.x.lettres[ctx.rang % ctx.x.lettres.length];
  const papier = ctx.poser(h('div.lettre.verre', { style: `top:${ctx.v.parole - 4}px` },
    h('small', {}, typo(lettre.pour)), ...lettre.texte.map((l) => h('p', {}, typo(l))), h('em', {}, typo(lettre.de))));
  son.carnet();
  scene.regarder(zone.cx, zone.cy);
  const n = await ctx.choisir(lettre.reponses.map((r) => r.texte));
  papier.classList.add('sort');
  await ctx.pause(350);
  papier.remove();
  scene.regarder(null);
  son.lancer(0.5);
  const r = V.lireLigne(lettre.reponses[n].suite);
  await ctx.direTexte(r.texte, r.emotion);
  return { reussite: 2, fin: null };
}

/* ------------------------------------ Le curseur perdu ------------------------------------ */

async function curseur(ctx) {
  const { scene, son, m, zone, elle } = ctx;
  await ctx.dire('debut');
  ctx.consigne('Guide-le jusqu’à la sortie, sans le brusquer.');
  // Il a peur du doigt : il s'en écarte. Il faut le pousser, pas le tirer.
  const c = { x: zone.cx, y: zone.y + zone.h - 30, vx: 0, vy: 0, peur: 0 };
  const sortie = { x: Math.random() < 0.5 ? zone.x + 40 : zone.x + zone.l - 40, y: zone.y + 26 };
  const murs = suite(3, (i) => ({ y: zone.y + zone.h * (0.28 + i * 0.22), trou: zone.x + zone.l * entre(0.2, 0.8), v: (i % 2 ? 1 : -1) * entre(14, 30) }));
  let doigt = null;
  let peurs = 0;
  const [fin, finir] = ctx.issue();
  ctx.voir = () => ({ c, sortie, murs });
  ctx.image((dt, t) => {
    if (doigt) {
      const d = Math.hypot(c.x - doigt.x, c.y - doigt.y) || 1;
      if (d < 130) {
        const f = (1 - d / 130) * 620;
        c.vx += ((c.x - doigt.x) / d) * f * dt;
        c.vy += ((c.y - doigt.y) / d) * f * dt;
        if (d < 34 && c.peur <= 0) { c.peur = 1.2; peurs += 1; son.petitCri('peur'); c.vx *= 3; c.vy *= 3; }
      }
    }
    c.peur -= dt;
    c.vx *= 1 - dt * 2.4;
    c.vy *= 1 - dt * 2.4;
    const avant = c.y;
    c.x = borner(c.x + c.vx * dt, zone.x + 12, zone.x + zone.l - 12);
    c.y = borner(c.y + c.vy * dt, zone.y + 6, zone.y + zone.h);
    for (const w of murs) {
      w.trou += w.v * dt;
      if (w.trou < zone.x + 60 || w.trou > zone.x + zone.l - 60) w.v *= -1;
      if ((avant - w.y) * (c.y - w.y) <= 0 && Math.abs(c.x - w.trou) > 44) { c.y = avant; c.vy *= -0.5; son.cran(3); }
      scene.trait(zone.x + 6, w.y, w.trou - 48, w.y, 3, VIOLET, 0.85);
      scene.trait(w.trou + 48, w.y, zone.x + zone.l - 6, w.y, 3, VIOLET, 0.85);
    }
    const s = 1 + Math.sin(t * 3) * 0.1;
    scene.neon(NEON.disque, sortie.x, sortie.y, 20 * s, 20 * s, VERT, 0.9, { e: 2.4 });
    scene.neon(NEON.halo, sortie.x, sortie.y, 52, 52, VERT, 0.6);
    const tr = c.peur > 0 ? Math.sin(t * 60) * 2 : 0;
    const fleche = [[0, 0], [0, 23], [5.5, 18], [9.5, 26], [13, 24.5], [9.5, 16.5], [16.5, 16], [0, 0]];
    for (let k = 1; k < fleche.length; k++) scene.trait(c.x + tr + fleche[k - 1][0], c.y + fleche[k - 1][1], c.x + tr + fleche[k][0], c.y + fleche[k][1], 2.2, BLANC, 1);
    if (!doigt) scene.regarder(c.x, c.y);
    if (Math.hypot(c.x - sortie.x, c.y - sortie.y) < 26) finir();
  });
  const suivre = (x, y) => { doigt = { x, y }; };
  ctx.gestes({ bas: suivre, bouge: suivre, haut() { doigt = null; } });
  await fin;
  ctx.gestes(null);
  ctx.consigne(null);
  ctx.image(null);
  scene.gerbe(sortie.x, sortie.y, 40, VERT, 0.9);
  scene.regarder(null);
  scene.placer({ cx: elle.cx, cy: elle.cy });
  son.vague();
  void m;
  await ctx.pause(400);
  return { reussite: peurs === 0 ? 3 : peurs < 4 ? 2 : 1, fin: peurs === 0 ? 'fin_bien' : 'fin' };
}

export const SCENES = { bouton, colis, devine, dessin, buee, phrase, courrier, curseur };

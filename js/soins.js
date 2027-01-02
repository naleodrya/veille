// Les soins : recharger, réparer, mettre en veille. Et le réveil, l'hibernation.
import * as V from '../core/index.js';
import { app, dire, replique, distance } from './app.js';
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { son } from './son.js';
import { parole } from './parole.js';
import { el, montrer, disposer, consigne, mesures, message } from './ecran.js';
import { h, typo, attendre, borner, dureeTexte, sortir } from './outils.js';
import { entrerRefuge, rafraichir } from './refuge.js';
import { jouerDiscussion } from './discussion.js';
import { RECHARGES, REPARATIONS } from './manieres.js';


const CYAN = [0.45, 0.88, 1];
const BLANC = [0.8, 0.96, 1];
const boutonBas = (texte, action, classe = 'verre.discret') =>
  h('div.info', {}, h(`button.${classe}`, { onclick: action }, typo(texte)));

/* ================================ Recharger ================================ */

export function modeRecharge() {
  if (V.estPleine(partie.etat)) {
    dire('recharge.pleine');
    return;
  }
  const { scene } = app;
  app.mode = 'recharge';
  son.ouvrir();
  parole.effacer();
  montrer({});
  const v = disposer(scene, 'recharge');
  scene.anneauCible = 0;
  scene.modeChargeCible = 1;
  scene.charge = 0;
  scene.fixer(0, -0.1);

  const compteur = h('div.valeur', { style: `position:absolute;left:0;right:0;top:${v.haut + 34}px;text-align:center;font-size:30px` });
  const afficher = () => { compteur.textContent = typo(`${Math.round(partie.etat.jauges.energie)} %`); };
  afficher();
  const sousTitre = h('div.surtitre', { style: `position:absolute;left:0;right:0;top:${v.haut + 72}px;text-align:center` }, 'Énergie');
  const bas = h('div.info.cote-a-cote', {},
    h('button.verre.discret', { onclick: () => finir() }, 'Terminer'),
    h('button.verre.discret', { 'data-cle': 'autrement', onclick: () => { son.poc(); choisirManiere(); } }, 'Autrement'));
  el.app.append(compteur, sousTitre, bas);

  let doigt = null;
  let fini = false;

  // Le premier geste, celui de toujours : garder le doigt, relâcher au bon moment.
  const gestesDoigt = {
    bas(x, y) {
      if (fini || distance(x, y) > 1.75) return;
      doigt = { x, y, debut: performance.now(), prochain: 0 };
      parole.interrompre();
      consigne(null);
      scene.toucher(x, y, 1);
      scene.regarder(x, y);
      scene.ressentir('concentration', Infinity);
    },
    bouge(x, y) {
      if (!doigt) return;
      doigt.x = x;
      doigt.y = y;
      scene.toucher(x, y, 1);
    },
    haut: () => relacher(),
  };

  const imageDoigt = () => {
    if (!doigt) {
      scene.charge *= 0.86;
      return;
    }
    const t = performance.now();
    const duree = (t - doigt.debut) / 2300;
    scene.charge = duree;
    scene.lumiereCible = 1 + borner(duree, 0, 1) * 0.35;
    son.charge(duree);
    if (t > doigt.prochain) {
      doigt.prochain = t + 42;
      scene.flux(doigt.x, doigt.y, duree > 0.84 ? 4 : 2, duree > 0.84 && duree <= 1 ? BLANC : CYAN);
      if (duree > 0.84) scene.parler(0.35);
    }
    if (duree > 1.24) relacher();
  };

  /* Et les autres, dans js/manieres.js. Elle en propose une différente à chaque fois. */
  let aide = () => {};
  function choisirManiere() {
    if (fini) return;
    doigt = null;
    scene.lacher();
    scene.charge = 0;
    scene.lumiereCible = 1;
    son.finCharge();
    const nom = V.autreManiere(partie.etat, 'recharge', ['doigt', ...Object.keys(RECHARGES)], Math.random());
    const m = RECHARGES[nom]?.({ scene, son, v,
      crediter: (k) => { if (!fini) crediter(k); },
      monter(k) { scene.charge = Math.min(0.83, k); scene.lumiereCible = 1 + k * 0.35; } });
    aide = () => consigne(m ? m.aide : 'Garde le doigt sur elle, puis relâche dans la zone claire.', `top:${v.parole}px`);
    aide();
    globalThis.veille.maniere = nom;
    app.gestes = m ? {
      bas(x, y) { if (fini) return; parole.interrompre(); consigne(null); scene.regarder(x, y); scene.ressentir('concentration', Infinity); m.bas(x, y); },
      bouge(x, y) { if (fini) return; scene.regarder(x, y); m.bouge?.(x, y); },
      haut() { m.haut?.(); },
    } : gestesDoigt;
    app.surImage = m ? (dt) => { if (!fini) m.image(dt); } : imageDoigt;
  }
  choisirManiere();

  async function relacher() {
    if (!doigt || fini) return;
    const duree = (performance.now() - doigt.debut) / 2300;
    doigt = null;
    scene.lacher();
    scene.lumiereCible = 1;
    scene.fixer(0, 0);
    if (duree < 0.06) {
      son.finCharge();
      scene.ressentir(null);
      aide();
      return;
    }
    await crediter(duree);
  }

  async function crediter(duree) {
    const r = partie.agir((e, t) => V.recharger(e, t, duree));
    afficher();
    const { cx, cy } = scene.place;
    let cle = 'recharge.bien';
    if (r.parfait) {
      son.finCharge('parfait');
      scene.gerbe(cx, cy, 90, BLANC, 1.25);
      scene.geste('ondes');
      scene.sursaut(0.8);
      cle = 'recharge.parfait';
    } else if (r.deborde) {
      son.finCharge('deborde');
      scene.geste('bug');
      scene.sursaut(1);
      cle = 'recharge.deborde';
    } else {
      son.finCharge(duree > 0.25 ? 'bien' : null);
      scene.onde();
      if (duree < 0.3) cle = 'recharge.court';
    }
    const pleine = V.estPleine(partie.etat);
    dire(pleine ? 'recharge.finie' : cle);
    if (pleine) {
      fini = true;
      await attendre(1900);
      finir(true);
    }
  }

  function finir(muet) {
    if (app.mode !== 'recharge') return;
    if (!muet) {
      son.fermer();
      parole.effacer();
    }
    son.finCharge();
    app.surImage = null;
    [compteur, sousTitre, bas].forEach((x) => x.remove());
    scene.charge = 0;
    scene.ressentir(null);
    entrerRefuge();
  }
}

/* ================================= Réparer ================================= */

const COTE = 310;

/** Un petit dessin de points à relier, toujours le même pour un même fragment. */
function creerGlyphe(fragment) {
  let g = fragment.graine;
  const hasard = () => V.melanger((g = (g + 0x6d2b79f5) | 0));
  const nombre = borner(Math.round(fragment.poids / 2) + 1, 4, 7);
  const marge = 30;
  for (let essai = 0; essai < 60; essai++) {
    const points = [];
    for (let k = 0; k < 400 && points.length < nombre; k++) {
      const p = [marge + hasard() * (COTE - 2 * marge), marge + hasard() * (COTE - 2 * marge)];
      if (points.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 74)) points.push(p);
    }
    if (points.length < nombre) continue;
    demeler(points);
    const libre = points.every((p, i) =>
      points.every((q, j) => j === i || j === i + 1 || i >= points.length - 1 || distanceSegment(q, p, points[i + 1]) > 34));
    if (!libre) continue;
    const pieges = [];
    for (let k = 0; k < 300 && pieges.length < (nombre > 5 ? 2 : 1); k++) {
      const p = [18 + hasard() * (COTE - 36), 18 + hasard() * (COTE - 36)];
      const loin = points.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 50)
        && points.slice(1).every((q, i) => distanceSegment(p, points[i], q) > 42)
        && pieges.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 60);
      if (loin) pieges.push(p);
    }
    return { points, pieges };
  }
  return { points: [[60, 60], [230, 90], [90, 180], [220, 240]], pieges: [] };
}

function demeler(p) {
  const longueur = () => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
  for (let tour = 0; tour < 6; tour++) {
    for (let i = 0; i < p.length - 1; i++) {
      for (let j = i + 1; j < p.length; j++) {
        const avant = longueur();
        const copie = [...p];
        p.splice(i, j - i + 1, ...p.slice(i, j + 1).reverse());
        if (longueur() >= avant) p.splice(0, p.length, ...copie);
      }
    }
  }
}

function distanceSegment(p, a, b) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const t = borner(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy), 0, 1);
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}

const NS = 'http://www.w3.org/2000/svg';
const trait = (balise, attributs) => {
  const e = document.createElementNS(NS, balise);
  for (const [k, v] of Object.entries(attributs)) e.setAttribute(k, v);
  return e;
};

export async function modeReparation() {
  if (!partie.etat.fragments.length) {
    dire('reparation.rien');
    return;
  }
  const { scene } = app;
  app.mode = 'reparation';
  app.gestes = null;
  son.ouvrir();
  parole.effacer();
  montrer({});
  const v = disposer(scene, 'reparation');
  scene.anneauCible = 0;
  // Le dessin est centré entre les pastilles et le bouton du bas.
  const hautLibre = v.cy + v.R * 1.45 + 44;
  // Sur un petit écran, le dessin rétrécit pour laisser la consigne au-dessus du bouton.
  const place = v.h - v.bas - 66 - hautLibre;
  const taille = Math.min(COTE, Math.round(place - 62));
  const haut = hautLibre + Math.max(0, (place - taille) * 0.24);
  const compte = h('div.compte', { style: `top:${hautLibre - 22}px` }, partie.etat.fragments.map(() => h('i')));
  let quitter;
  const abandon = new Promise((r) => { quitter = () => r('quitter'); });
  const bas = boutonBas('Plus tard', () => quitter());
  el.app.append(compte, bas);

  let n = 0;
  let sorti = false;
  for (const fragment of [...partie.etat.fragments]) {
    scene.ressentir('concentration', Infinity);
    // Chaque fragment se répare d'une autre façon que le précédent.
    const nom = V.autreManiere(partie.etat, 'reparation', ['tracer', ...Object.keys(REPARATIONS)], Math.random());
    const m = REPARATIONS[nom];
    globalThis.veille.maniere = nom;
    if (m || partie.etat.soins.reparation < 2) consigne(m ? m.aide : 'Relie les points dans l’ordre où la lumière passe. Évite les points roses.', `top:${haut + taille + 14}px`);
    const issue = await (m ? m.jouer : jouerGlyphe)(fragment, haut, taille, abandon);
    if (issue === 'quitter') {
      sorti = true;
      break;
    }
    partie.agir((e, t) => V.reparer(e, t, fragment.id));
    compte.children[n].classList.add('fait');
    n += 1;
    consigne(null);
    scene.ressentir(n % 2 ? 'joie' : 'fierte', 1.6);
    const { etat, bribe } = V.prendreBribe(partie.etat, donnees.bribes);
    if (bribe) {
      partie.etat = etat;
      partie.garder();
      await montrerBribe(bribe.texte, haut + taille * 0.42);
    } else {
      await attendre(500);
    }
  }
  compte.remove();
  bas.remove();
  consigne(null);
  scene.regarder(null);
  scene.ressentir(null);
  if (sorti) son.fermer();
  entrerRefuge();
  if (n) dire(partie.etat.fragments.length ? 'reparation.un' : 'reparation.finie');
}

function jouerGlyphe(fragment, haut, cote, abandon) {
  const k = cote / COTE;
  const { scene } = app;
  const { points, pieges } = creerGlyphe(fragment);
  const svg = trait('svg', { viewBox: `0 0 ${COTE} ${COTE}`, width: cote, height: cote });
  const fantomes = points.slice(1).map((p, i) => trait('line', { class: 'lien-fantome', x1: points[i][0], y1: points[i][1], x2: p[0], y2: p[1] }));
  const halo = trait('polyline', { class: 'trace-halo' });
  const trace = trait('polyline', { class: 'trace' });
  const fil = trait('line', { class: 'fil', visibility: 'hidden' });
  const casses = pieges.map((p) => trait('circle', { class: 'casse', cx: p[0], cy: p[1], r: 9 }));
  const noeuds = points.map((p) => trait('circle', { class: 'noeud', cx: p[0], cy: p[1], r: 11 }));
  const guide = trait('circle', { r: 6, fill: '#eafcff', opacity: 0 });
  svg.append(...fantomes, halo, trace, fil, ...casses, ...noeuds, guide);
  const zone = h('div.glyphe.montre', { style: `left:${(mesures.l - cote) / 2}px;top:${haut}px;width:${cote}px;height:${cote}px` });
  zone.append(svg);
  el.app.append(zone);

  let pris = 0;
  let actif = false;
  let progres = performance.now();
  let bloque = 0;
  const debut = performance.now();

  const dessiner = () => {
    const suite = points.slice(0, pris).map((p) => p.join(',')).join(' ');
    trace.setAttribute('points', suite);
    halo.setAttribute('points', suite);
    noeuds.forEach((c, i) => {
      c.classList.toggle('pris', i < pris);
      c.setAttribute('r', i < pris ? 13 : 11);
    });
  };

  return new Promise((resoudre) => {
    let termine = false;
    const conclure = (issue) => {
      if (termine) return;
      termine = true;
      app.surImage = null;
      if (issue === 'fait') {
        son.repare();
        const { cx, cy } = scene.place;
        points.forEach((p) => scene.flux((mesures.l - cote) / 2 + p[0] * k, haut + p[1] * k, 9, CYAN));
        zone.classList.add('fini');
        setTimeout(() => { zone.remove(); scene.gerbe(cx, cy, 30, CYAN, 0.8); scene.onde(); }, 520);
        setTimeout(() => resoudre('fait'), 560);
      } else {
        sortir(zone);
        resoudre(issue);
      }
    };
    abandon.then(conclure);

    // Au début, puis dès qu'on hésite, la lumière montre le chemin.
    app.surImage = () => {
      const t = performance.now();
      const hesite = t - progres > 2300;
      const montre = t - debut < 1500 || hesite;
      zone.classList.toggle('montre', montre);
      noeuds.forEach((c, i) => c.classList.toggle('prochain', i === pris && (t - progres > 1500 || pris === 0)));
      if (montre && !termine) {
        const total = points.length - 1;
        const k = (((t - (hesite ? progres + 2300 : debut)) / 1400) % 1) * total;
        const i = Math.min(total - 1, Math.floor(k));
        guide.setAttribute('cx', points[i][0] + (points[i + 1][0] - points[i][0]) * (k - i));
        guide.setAttribute('cy', points[i][1] + (points[i + 1][1] - points[i][1]) * (k - i));
        guide.setAttribute('opacity', 0.95);
      } else guide.setAttribute('opacity', 0);
    };

    const lieu = (ev) => {
      const r = zone.getBoundingClientRect();
      return [(ev.clientX - r.left) / k, (ev.clientY - r.top) / k];
    };
    const avancer = (x, y) => {
      if (termine) return;
      const proche = (p, d) => Math.hypot(p[0] - x, p[1] - y) < d;
      if (pris < points.length && proche(points[pris], pris === 0 ? 36 : 27)) {
        pris += 1;
        progres = performance.now();
        son.noeud(pris);
        scene.parler(0.7);
        dessiner();
        if (pris === points.length) {
          fil.setAttribute('visibility', 'hidden');
          conclure('fait');
        }
        return;
      }
      if (performance.now() > bloque && pieges.some((p) => proche(p, 19))) {
        bloque = performance.now() + 700;
        progres = performance.now();
        son.glitch();
        scene.geste('bug');
        scene.ressentir('peur', 0.8);
        if (pris > 1) pris -= 1;
        dessiner();
      }
    };

    zone.addEventListener('pointerdown', (ev) => {
      son.reveiller();
      const [x, y] = lieu(ev);
      const depart = pris === 0 ? points[0] : points[pris - 1];
      actif = pris === 0 || Math.hypot(depart[0] - x, depart[1] - y) < 62 || Math.hypot(points[pris]?.[0] - x, points[pris]?.[1] - y) < 40;
      try { zone.setPointerCapture(ev.pointerId); } catch { /* sans importance */ }
      if (actif) avancer(x, y);
    });
    zone.addEventListener('pointermove', (ev) => {
      if (!actif || termine) return;
      const [x, y] = lieu(ev);
      scene.regarder(ev.clientX, ev.clientY);
      avancer(x, y);
      if (pris > 0 && pris < points.length) {
        const p = points[pris - 1];
        for (const [k, val] of Object.entries({ x1: p[0], y1: p[1], x2: x, y2: y, visibility: 'visible' })) fil.setAttribute(k, val);
      }
    });
    const lever = () => {
      actif = false;
      fil.setAttribute('visibility', 'hidden');
    };
    zone.addEventListener('pointerup', lever);
    zone.addEventListener('pointercancel', lever);
    dessiner();
  });
}

/** Une bribe de souvenir : le texte se remet en ordre sous tes yeux. */
async function montrerBribe(texte, haut) {
  const propre = typo(texte);
  const signes = '░▒▓/\\|—<>#·:';
  const p = h('div.bribe', { style: `top:${haut}px`, 'aria-label': propre });
  el.app.append(p);
  const debut = performance.now();
  const duree = 900;
  await new Promise((fini) => {
    const image = (t) => {
      const k = (t - debut) / duree;
      p.textContent = [...propre].map((c, i) => (c === ' ' || k > 0.25 + (0.75 * i) / propre.length ? c : signes[Math.floor(Math.random() * signes.length)])).join('');
      if (k < 1.02) requestAnimationFrame(image);
      else fini();
    };
    requestAnimationFrame(image);
  });
  p.textContent = propre;
  app.scene.ressentir('doute', 2);
  await Promise.race([attendre(1500 + propre.length * 38), new Promise((r) => document.addEventListener('pointerdown', r, { once: true }))]);
  await sortir(p);
}

/* ================================== Veille ================================= */

export function modeVeille() {
  const { scene } = app;
  app.mode = 'bascule';
  son.ouvrir();
  parole.effacer();
  montrer({});
  const v = disposer(scene, 'veille');
  scene.anneauCible = 0;
  scene.fixer(0, 0);
  dire('veille.avant', { garder: true });
  const course = Math.min(280, v.h * 0.32);
  const bouton = h('i');
  const lumiere = h('div.lumiere', { style: `top:${v.cy - course / 2}px;height:${course}px` }, bouton);
  const bas = boutonBas('Pas maintenant', () => annuler());
  el.app.append(lumiere, bas);
  consigne('Glisse vers le bas pour baisser la lumière.', `top:${v.haut + 40}px`);

  let depart = null;
  let p = 0;
  const regler = (valeur) => {
    p = valeur;
    bouton.style.top = `${p * 100}%`;
    bouton.style.opacity = 1 - p * 0.55;
    scene.lourdeurCible = p * 0.85;
    scene.sombreCible = p * 0.42;
    scene.lumiereCible = 1 - p * 0.35;
  };
  app.gestes = {
    bas(x, y) { depart = y; },
    bouge(x, y) {
      if (depart == null) return;
      const avant = p;
      regler(borner((y - depart) / course, 0, 1));
      if (Math.floor(avant * 6) !== Math.floor(p * 6)) son.noeud(5 - Math.floor(p * 6));
      if (p >= 0.97) {
        depart = null;
        bonneNuit();
      }
    },
    haut() {
      if (depart == null) return;
      depart = null;
      regler(0);
    },
  };

  async function bonneNuit() {
    app.gestes = null;
    lumiere.remove();
    bas.remove();
    consigne(null);
    regler(0.8);
    const nuit = replique('veille.derniere');
    await parole.dire(nuit.texte, { emotion: 'fatigue', attendre: false });
    const zone = h('div.reponses', {}, h('button.verre', {
      onclick: async () => {
        zone.remove();
        parole.effacer();
        son.endormir();
        partie.agir(V.endormir);
        scene.lourdeurCible = 0;
        scene.sombreCible = 0;
        scene.lumiereCible = 1;
        scene.ressentir(null);
        modeSommeil();
      },
    }, typo(`Bonne nuit, ${partie.etat.nom}.`)));
    el.app.append(zone);
  }

  function annuler() {
    son.fermer();
    lumiere.remove();
    bas.remove();
    parole.effacer();
    entrerRefuge();
  }
}

export function modeSommeil() {
  const { scene } = app;
  app.mode = 'sommeil';
  consigne(null);
  montrer({ entete: true });
  disposer(scene, 'veille');
  scene.anneauCible = 0.22;
  scene.fixer(0, -0.1);
  rafraichir();

  const texte = h('p', { style: 'color:var(--doux);font-size:16px' });
  const info = h('div.info', {}, texte, h('button.verre', { onclick: () => reveiller() }, 'La réveiller'));
  el.app.append(info);
  app.infoSommeil = info;
  let touches = 0;

  const maj = () => {
    const depuis = (partie.maintenant - partie.etat.sommeil.depuis) / V.HEURE;
    texte.textContent = typo(depuis < 0.02
      ? 'Elle s’endort. Tu peux fermer l’app, elle récupère.'
      : `Endormie depuis ${dureeTexte(depuis)}. Énergie ${Math.round(partie.etat.jauges.energie)} %.`);
  };
  maj();
  app.surBattement = () => {
    if (app.mode !== 'sommeil') return;
    if (!partie.etat.sommeil.actif) reveilNaturel();
    else maj();
  };

  app.gestes = {
    bas(x, y) {
      if (distance(x, y) < 1.4) scene.onde(x, y);
    },
    bouge() {},
    haut(x, y) {
      if (distance(x, y) > 1.4) return;
      touches += 1;
      if (touches % 3 === 0) {
        scene.ressentir('fatigue', 1.4);
        dire('veille.presque', { emotion: 'fatigue', patience: 0 });
      } else if (touches % 3 === 1) dire('veille.parle', { emotion: 'endormie', patience: 0 });
    },
  };

  async function reveiller() {
    app.surBattement = null;
    info.remove();
    parole.effacer();
    const r = partie.agir(V.reveiller);
    son.eveil();
    scene.ressentir(null);
    rafraichir();
    scene.cligner(3);
    entrerRefuge();
    await attendre(1500);
    await dire(r.tropTot ? 'veille.tropTot' : 'veille.reveil');
    if (app.mode === 'libre') await raconterReve();
  }
  async function reveilNaturel() {
    app.surBattement = null;
    info.remove();
    son.eveil();
    entrerRefuge();
    await attendre(1200);
    await dire('veille.seule');
    if (app.mode === 'libre') await raconterReve();
  }
}

/** Si un rêve attend, elle le raconte. Renvoie vrai si c'était le cas. */
export async function raconterReve() {
  const { etat, reve } = V.prendreReve(partie.etat, donnees.reves);
  partie.etat = etat;
  if (!reve) return false;
  partie.garder();
  await jouerDiscussion({ id: `reve:${reve.id}`, debut: reve.lignes }, { enregistrer: false });
  message('Rêve ajouté au **carnet**.');
  son.carnet();
  entrerRefuge();
  return true;
}

/* ================================ Hibernation ============================== */

export function modeHibernation() {
  const { scene } = app;
  app.mode = 'hibernation';
  montrer({ entete: true });
  const v = disposer(scene, 'veille');
  scene.anneauCible = 0;
  scene.fixer(0, 0);
  rafraichir();
  const depuis = partie.retour?.heures ?? 0;
  const info = h('div.info', { style: 'pointer-events:none' }, h('p', { style: 'font-size:17px;color:var(--texte);max-width:310px' },
    typo(`${depuis > 24 ? `${dureeTexte(depuis)} sans toi. ` : ''}Elle s’est figée pour t’attendre. Rien n’est perdu.`)));
  el.app.append(info);
  consigne('Réchauffe-la : garde le doigt posé sur elle.', `top:${v.haut + 78}px`);

  let doigt = null;
  app.gestes = {
    bas(x, y) {
      if (distance(x, y) > 1.6) return;
      doigt = { x, y, debut: performance.now(), prochain: 0 };
      scene.toucher(x, y, 0.8);
    },
    bouge(x, y) {
      if (doigt) Object.assign(doigt, { x, y });
    },
    haut() {
      doigt = null;
      scene.lacher();
      son.finCharge();
      scene.modeChargeCible = 0;
      scene.lumiereCible = 1;
    },
  };
  app.surImage = () => {
    if (!doigt) return;
    const t = performance.now();
    const k = (t - doigt.debut) / 2600;
    scene.modeChargeCible = 1;
    scene.charge = Math.min(k, 0.82);
    scene.lumiereCible = 1 + k * 1.6;
    son.charge(k * 0.7);
    if (t > doigt.prochain) {
      doigt.prochain = t + 50;
      scene.flux(doigt.x, doigt.y, 2, CYAN);
    }
    if (k >= 1) fondre();
  };

  async function fondre() {
    app.surImage = null;
    app.gestes = null;
    doigt = null;
    scene.lacher();
    son.finCharge();
    son.craquer();
    info.remove();
    consigne(null);
    scene.modeChargeCible = 0;
    scene.lumiereCible = 1;
    scene.gerbe(scene.place.cx, scene.place.cy, 160, BLANC, 1.5);
    scene.geste('ondes');
    scene.sursaut(1.2);
    partie.agir(V.sortirHibernation);
    rafraichir();
    await attendre(1900);
    son.eveil();
    scene.cligner(3);
    const lignes = donnees.repliques.hibernation;
    // Une autre scène d'un jour à l'autre.
    const suite = lignes[(Math.abs(partie.etat.graine) + Math.floor(partie.maintenant / 86400000)) % lignes.length];
    await jouerDiscussion({ id: 'hibernation', debut: suite }, { enregistrer: false });
    if (!(await raconterReve())) entrerRefuge();
  }
}

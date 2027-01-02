// La structure de l'écran : éléments permanents, mesures, disposition selon la vue.
import { h, typo, sortir, attendre } from './outils.js';
import { ICONES } from './icones.js';
import { occuper } from './regie.js';

export const el = {};

// Dans l'ordre de l'anneau, de gauche à droite.
export const JAUGES_ANNEAU = [
  { cle: 'energie', nom: 'Énergie', teinte: '#5be3ff', couleur: [0.30, 0.86, 1.0], seuil: 40, aide: 'Elle baisse quand elle est éveillée. Recharge-la du doigt, ou mets-la en veille.' },
  { cle: 'lien', nom: 'Lien', teinte: '#ff7ac6', couleur: [1.0, 0.36, 0.70], seuil: -1, aide: "Ce qui grandit entre vous. Il ne baisse jamais, même si tu t'absentes." },
  { cle: 'integrite', nom: 'Intégrité', teinte: '#5cffc9', couleur: [0.24, 1.0, 0.70], seuil: 58, aide: 'Des fragments corrompus apparaissent avec le temps. Répare-les.' },
];

/** Ses émotions, telles qu'on les montre : une couleur, et ce qui les fait bouger. */
export const EMOTIONS_VUES = {
  joie: { nom: 'Joie', teinte: '#ffe08a', aide: 'Jouer, lui offrir une douceur, réussir une recharge.' },
  calme: { nom: 'Calme', teinte: '#5be3ff', aide: 'Respirer ensemble, la veille, un corps bien chargé.' },
  curiosite: { nom: 'Curiosité', teinte: '#a98bff', aide: 'Discuter, sortir, trouver des choses.' },
  tendresse: { nom: 'Tendresse', teinte: '#ff7ac6', aide: 'Les caresses, les câlins, les confidences.' },
  malice: { nom: 'Malice', teinte: '#5cffc9', aide: 'Causer pour rire, la chatouiller, la faire tourner.' },
  melancolie: { nom: 'Mélancolie', teinte: '#7f8cff', aide: 'Les souvenirs, les rêves, les soirées tardives. Rien à réparer.' },
};

export const TEINTES_HUMEUR = {
  sereine: '#5be3ff', curieuse: '#a98bff', rayonnante: '#fff2c0', joyeuse: '#ffe08a', tendre: '#ff7ac6', malicieuse: '#5cffc9', melancolique: '#7f8cff',
  fatiguee: '#5f86c9', epuisee: '#4a68a8', abimee: '#ff3d96', agitee: '#c06bff', endormie: '#5f6fd8', hibernation: '#a9dcff',
};

/** Les quatre boutons du bas : tout part de là. */
export const MENUS = [
  { cle: 'soin', nom: 'Prendre soin' },
  { cle: 'parler', nom: 'Parler' },
  { cle: 'jouer', nom: 'Jouer' },
  { cle: 'monde', nom: 'Son monde' },
];

export const mesures = { l: 0, h: 0, haut: 0, bas: 0, installee: false, clavier: 0, decal: 0 };

let sonde;

/** L'app est-elle ouverte depuis l'écran d'accueil ? */
export const estInstallee = () =>
  matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true;

export const estIPhone = () => /iPhone|iPod/.test(navigator.userAgent);

const ENCOCHES = { 874: 62, 956: 62, 912: 68, 852: 59, 932: 59, 844: 47, 926: 47, 812: 50, 896: 48 };

export function mesurer() {
  sonde ??= document.body.appendChild(h('div', {
    style: 'position:fixed;visibility:hidden;pointer-events:none;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)',
    'aria-hidden': 'true',
  }));
  const style = getComputedStyle(sonde);
  mesures.installee = estInstallee();
  mesures.l = innerWidth;
  mesures.h = innerHeight;
  mesures.envHaut = parseFloat(style.paddingTop) || 0;
  mesures.envBas = parseFloat(style.paddingBottom) || 0;
  mesures.haut = mesures.envHaut;
  mesures.bas = mesures.envBas;
  // Certaines versions d'iOS annoncent des marges nulles dans une app installée : on se fie à la taille de l'écran.
  const encoche = ENCOCHES[Math.max(screen.width, screen.height)];
  if (mesures.installee && estIPhone() && encoche && innerHeight > innerWidth && mesures.haut === 0) {
    mesures.haut = encoche;
    mesures.bas = Math.max(mesures.bas, 34);
  }
  const racine = document.documentElement.style;
  racine.setProperty('--haut', `${mesures.haut}px`);
  racine.setProperty('--bas', `${mesures.bas}px`);
  racine.setProperty('--ecran', `${mesures.h}px`);
  return mesures;
}

/**
 * Hauteur du clavier, et décalage que l'iPhone ajoute parfois pour montrer le champ.
 * iOS oublie parfois la barre posée sur le clavier (flèches et coche), ou donne une hauteur prise en plein mouvement :
 * sur iPhone, on garde toujours au moins la place d'un clavier complet. Trop haut se voit, trop bas cache le champ.
 */
export function mesurerClavier() {
  const vv = globalThis.visualViewport;
  const saisie = Boolean(document.activeElement?.matches?.('input, textarea'));
  mesures.decal = saisie && vv ? Math.max(0, vv.offsetTop) : 0;
  const mesure = saisie && vv ? Math.max(0, mesures.h - vv.height - mesures.decal) : 0;
  const complet = saisie && estIPhone() && mesures.h > mesures.l ? Math.min(mesures.h * 0.46, 400) - mesures.decal : 0;
  mesures.clavier = Math.round(Math.max(mesure, complet));
  document.documentElement.style.setProperty('--clavier', `${mesures.clavier}px`);
  document.documentElement.style.setProperty('--decal', `${mesures.decal}px`);
  return mesures.clavier + mesures.decal > 80;
}

export function construireEcran() {
  const app = document.getElementById('app');
  el.app = app;
  el.nom = h('div.nom');
  el.humeur = h('div.humeur');
  el.hausse = h('span.hausse', { 'aria-hidden': 'true' });
  el.identite = h('button.identite', { 'aria-label': 'Ce qu’elle ressent', style: 'text-align:left' }, el.nom, h('div.ligne-humeur', {}, el.humeur, el.hausse));
  el.carnet = h('button.outil', { 'aria-label': 'Carnet', html: ICONES.carnet });
  el.reglages = h('button.outil', { 'aria-label': 'Réglages', html: ICONES.reglages });
  el.entete = h('div.entete.retrait', {}, el.identite, h('div.outils', {}, el.carnet, el.reglages));

  el.jauges = h('div.jauges.retrait');
  el.jauge = {};
  for (const j of JAUGES_ANNEAU) {
    el.jauge[j.cle] = h(`button.jauge.${j.cle}`, { 'aria-label': j.nom, style: `--teinte:${j.teinte}` }, h('i', { html: ICONES[j.cle] }), h('span', {}, j.nom));
    el.jauges.append(el.jauge[j.cle]);
  }

  el.texte = h('div');
  el.parole = h('div.parole', {}, el.texte);
  el.annonce = h('div.lecteur', { 'aria-live': 'polite' });

  el.soins = h('div.soins.retrait');
  el.menu = {};
  for (const m of MENUS) {
    el.menu[m.cle] = h('button.soin', { 'data-cle': m.cle }, h('span.rond', { html: ICONES[m.cle] }), h('span', {}, m.nom));
    el.soins.append(el.menu[m.cle]);
  }
  el.messages = h('div.messages', { 'aria-live': 'polite' });
  app.append(el.entete, el.jauges, el.parole, el.annonce, el.soins, el.messages,
    h('div.tourner', {}, h('p', {}, 'Remets ton téléphone à la verticale.'), h('small', {}, 'Elle glisse.')));
}

/** Montre ou cache les groupes permanents. */
export function montrer({ entete = false, jauges = false, soins = false }) {
  el.entete.classList.toggle('retrait', !entete);
  el.jauges.classList.toggle('retrait', !jauges);
  el.soins.classList.toggle('retrait', !soins);
  el.messages.classList.toggle('haut', !entete);
}

/** Pendant qu'on écrit son nom : elle tient entre le haut de l'écran et le champ, au-dessus du clavier. */
function placeSaisie(R) {
  const debut = mesures.haut + mesures.decal;
  const place = mesures.h - mesures.clavier - 168 - debut;
  const r = Math.max(34, Math.min(R, (place - 62) / 2.9));
  const cy = debut + r * 1.45 + 4;
  return { cy, R: r, solForce: 0, parole: cy + r * 1.45 + 14 };
}

/** Pendant qu'on lui écrit : comme pour le nom, mais ses réponses ont besoin de trois ou quatre lignes. */
function placeEcrire(R) {
  const ouvert = mesures.clavier > 0;
  const debut = mesures.haut + mesures.decal + (ouvert ? 0 : 58);
  const place = mesures.h - Math.max(mesures.clavier, mesures.bas) - 130 - debut;
  const r = Math.max(32, Math.min(ouvert ? R : R * 1.15, (place - 118) / 2.9));
  const cy = debut + r * 1.45 + 2;
  return { cy, R: r, solForce: ouvert ? 0 : 0.18, parole: cy + r * 1.45 + 12 };
}

/** Calcule la place de chaque chose pour une vue. Tout découle de la taille réelle de l'écran. */
export function disposer(scene, vue, net = false) {
  mesures.vue = vue;
  const { l, h: hauteur, haut, bas } = mesures;
  const utile = hauteur - haut - bas;
  const R = Math.min(l * 0.204, utile * 0.1055, 118);
  const cx = l / 2;
  const anneau = R * 1.9;
  const solSous = (cy, ecart) => cy + ecart - Math.min(l, 480) * 0.115;
  const refuge = haut + 58 + anneau + 36;
  const vues = {
    refuge: { cy: refuge, R, sol: solSous(refuge, anneau + 82), solForce: 1, parole: refuge + anneau + 82 + 46 },
    discussion: { cy: haut + 62 + R * 1.2 * 1.45, R: R * 1.2, solForce: 0.22 },
    choix: { cy: refuge, R, sol: solSous(refuge, anneau + 82), solForce: 0.25 },
    recharge: { cy: haut + utile * 0.42, R: R * 1.1, sol: haut + utile * 0.42 + R * 1.1 * 1.9 + 108, solForce: 0.7, parole: haut + utile * 0.42 + R * 1.1 * 1.52 + 30 },
    reparation: { cy: haut + 40 + R * 0.62 * 1.4, R: R * 0.62, solForce: 0.12 },
    veille: { cy: haut + utile * 0.42, R: R * 1.06, solForce: 0.7, parole: haut + utile * 0.42 + R * 1.06 * 1.5 + 36 },
    arrivee: { cy: haut + utile * 0.43, R: R * 1.12, solForce: 0.55 },
    saisie: placeSaisie(R),
    ecrire: placeEcrire(R),
    duel: { cy: haut + 58 + R * 0.66 * 1.4, R: R * 0.66, solForce: 0.1, parole: haut + 58 + R * 0.66 * 2.8 + 6 },
    // Un imprévu : elle en haut, sa parole dessous, et tout le reste pour jouer.
    imprevu: { cy: haut + 26 + R * 0.74 * 1.4, R: R * 0.74, solForce: 0.1, parole: haut + 26 + R * 0.74 * 2.8 + 4 },
    resultat: { cy: haut + 58 + R * 1.42, R: R * 0.94, solForce: 0.15, parole: haut + 58 + R * 2.95 },
  };
  // Boutique : de la place au-dessus d'elle (parapluie, couronne) et le comptoir dessous.
  const rb = Math.min(R * 0.92, utile * 0.092);
  vues.boutique = { cy: haut + 44 + rb * 1.95, R: rb, solForce: 0.7, parole: haut + 44 + rb * 1.95 + rb * 1.5 + 8, comptoir: Math.round(haut + 44 + rb * 1.95 + rb * 1.5 + 88) };
  vues.boutique.sol = vues.boutique.cy + rb * 1.75;
  // Souvenir : l'objet en haut, son texte dessous.
  const rs = Math.min(l * 0.215, utile * 0.106, 124);
  vues.souvenir = { cy: haut + 20 + rs * 1.36, R: rs, solForce: 0.06, texte: Math.round(haut + 20 + rs * 2.72 + 8) };
  const v = vues[vue] ?? vues.refuge;
  v.sol ??= solSous(v.cy, v.R * 1.9 + 92);
  v.parole ??= vue === 'discussion' || vue === 'arrivee' ? v.cy + v.R * 1.5 + 34 : v.cy + v.R * 1.9 + 60;
  scene.placer({ cx, cy: v.cy, R: v.R, sol: v.sol, solForce: v.solForce }, net);
  mesures.parole = Math.round(v.parole);
  document.documentElement.style.setProperty('--parole-haut', `${mesures.parole}px`);
  document.documentElement.style.setProperty('--sol', `${Math.round(v.sol)}px`);
  if (vue === 'duel') document.documentElement.style.setProperty('--duel-haut', `${mesures.parole + 96}px`);
  if (v.texte) document.documentElement.style.setProperty('--memoire-haut', `${v.texte}px`);

  if (vue === 'refuge' || vue === 'choix') {
    document.documentElement.style.setProperty('--sol-refuge', `${Math.round(v.sol)}px`);
    // Le lien en haut ; les deux autres au bout de leur arc, en bas, où leur nom a la place.
    const r = anneau + 20;
    JAUGES_ANNEAU.forEach((j, i) => {
      const a = ((i - 1) * 119 * Math.PI) / 180;
      const b = el.jauge[j.cle];
      b.style.left = `${cx + Math.sin(a) * r}px`;
      b.style.top = `${v.cy - Math.cos(a) * r}px`;
    });
  }
  return { ...v, cx, l, h: hauteur, haut, bas };
}

let messageLisible = 0;
/** Petit message en haut de l'écran. Accepte **gras**. Un seul à la fois, et chacun reste le temps d'être lu. */
export function message(texte, duree = 2800) {
  const devant = Boolean(document.querySelector('.feuille:not(.sort)'));
  const t = performance.now();
  // Devant un panneau, il répond à une touche : il vient tout de suite.
  const attente = devant ? 0 : Math.max(0, messageLisible - t);
  messageLisible = t + attente + Math.min(duree, 1900);
  occuper(attente + duree);
  if (attente) attendre(attente).then(() => poserMessage(texte, duree));
  else poserMessage(texte, duree);
}

function poserMessage(texte, duree) {
  const propre = typo(texte).replace(/[<&]/g, (c) => (c === '<' ? '&lt;' : '&amp;')).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  const m = h('div.message', { html: propre });
  // Devant un panneau ouvert : un seul message à la fois, en bas, pour ne rien cacher.
  const devant = Boolean(document.querySelector('.feuille:not(.sort)'));
  el.messages.classList.toggle('bas', devant);
  // Le bouton de mise à jour est aussi un « message » : lui reste.
  el.messages.querySelectorAll('div.message').forEach((x) => x.remove());
  el.messages.append(m);
  attendre(duree).then(() => sortir(m));
}

export function consigne(texte, position) {
  el.consigne?.remove();
  el.consigne = null;
  if (!texte) return;
  el.consigne = h('div.consigne', { style: position }, typo(texte));
  el.app.append(el.consigne);
}

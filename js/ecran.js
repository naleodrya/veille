// La structure de l'écran : éléments permanents, mesures, disposition selon la vue.
import { h, typo, sortir, attendre } from './outils.js';
import { ICONES } from './icones.js';

export const el = {};

// Dans l'ordre de l'anneau, de gauche à droite.
export const JAUGES_ANNEAU = [
  { cle: 'energie', nom: 'Énergie', teinte: '#5be3ff', couleur: [0.30, 0.86, 1.0], seuil: 40, aide: "Elle baisse quand elle est éveillée. Recharge-la du doigt, ou mets-la en veille." },
  { cle: 'integrite', nom: 'Intégrité', teinte: '#5cffc9', couleur: [0.24, 1.0, 0.70], seuil: 58, aide: 'Des fragments corrompus apparaissent avec le temps. Répare-les.' },
  { cle: 'lien', nom: 'Lien', teinte: '#ff7ac6', couleur: [1.0, 0.36, 0.70], seuil: -1, aide: "Ce qui grandit entre vous. Il ne baisse jamais, même si tu t'absentes." },
  { cle: 'curiosite', nom: 'Curiosité', teinte: '#a98bff', couleur: [0.58, 0.44, 1.0], seuil: 38, aide: "Son appétit de nouveauté. Discute avec elle, elle s'ennuie vite." },
  { cle: 'stabilite', nom: 'Stabilité', teinte: '#6fa0ff', couleur: [0.28, 0.50, 1.0], seuil: 38, aide: 'Son calme intérieur. Une caresse aide un peu, une vraie veille aide beaucoup.' },
];

export const TEINTES_HUMEUR = {
  sereine: '#5be3ff', curieuse: '#a98bff', rayonnante: '#b8f6ff', fatiguee: '#5f86c9', epuisee: '#4a68a8',
  abimee: '#ff3d96', agitee: '#c06bff', ennuyee: '#7f93c4', endormie: '#5f6fd8', hibernation: '#a9dcff',
};

export const SOINS = [
  { cle: 'recharger', nom: 'Recharger' },
  { cle: 'reparer', nom: 'Réparer' },
  { cle: 'discuter', nom: 'Discuter' },
  { cle: 'causer', nom: 'Causer' },
  { cle: 'jouer', nom: 'Jouer' },
  { cle: 'veille', nom: 'Veille' },
];

export const mesures = { l: 0, h: 0, haut: 0, bas: 0, installee: false, visible: 0, clavier: 0, decal: 0 };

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
  mesures.visible = globalThis.visualViewport?.height ?? mesures.h;
  return mesures;
}

/** Hauteur du clavier, et décalage que l'iPhone ajoute parfois pour montrer le champ. */
export function mesurerClavier() {
  const vv = globalThis.visualViewport;
  const saisie = Boolean(document.activeElement?.matches?.('input, textarea'));
  mesures.decal = saisie && vv ? Math.max(0, vv.offsetTop) : 0;
  mesures.clavier = saisie && vv ? Math.max(0, mesures.visible - vv.height - mesures.decal) : 0;
  document.documentElement.style.setProperty('--clavier', `${mesures.clavier}px`);
  return mesures.clavier + mesures.decal > 80;
}

export function construireEcran() {
  const app = document.getElementById('app');
  el.app = app;
  el.nom = h('div.nom');
  el.humeur = h('div.humeur');
  el.identite = h('button.identite', { 'aria-label': 'Voir comment elle va', style: 'text-align:left' }, el.nom, el.humeur);
  el.carnet = h('button.outil', { 'aria-label': 'Carnet', html: ICONES.carnet });
  el.studio = h('button.outil', { 'aria-label': 'Studio photo', html: ICONES.photo });
  el.reglages = h('button.outil', { 'aria-label': 'Réglages', html: ICONES.reglages });
  el.entete = h('div.entete.retrait', {}, el.identite, h('div.outils', {}, el.studio, el.carnet, el.reglages));

  // Sous l'en-tête : les objectifs du jour à gauche, les éclats à droite.
  el.points = h('span.points');
  el.jour = h('button.puce-tete', { 'aria-label': 'Aujourd’hui' }, el.points, h('span', {}, 'Aujourd’hui'));
  el.nbEclats = h('b', {}, '0');
  el.eclats = h('button.puce-tete.eclats', { 'aria-label': 'Boutique' }, h('span.icone', { html: ICONES.eclat }), el.nbEclats);
  el.sousTete = h('div.sous-tete.retrait', {}, el.jour, el.eclats);

  el.jauges = h('div.jauges.retrait');
  el.jauge = {};
  for (const j of JAUGES_ANNEAU) {
    el.jauge[j.cle] = h('button.jauge', { 'aria-label': j.nom, html: ICONES[j.cle], style: `--teinte:${j.teinte}` });
    el.jauges.append(el.jauge[j.cle]);
  }

  el.texte = h('div');
  el.parole = h('div.parole', {}, el.texte);
  el.etagere = h('div.etagere.retrait');
  el.annonce = h('div.lecteur', { 'aria-live': 'polite' });

  el.soins = h('div.soins.retrait');
  el.soin = {};
  for (const s of SOINS) {
    el.soin[s.cle] = h('button.soin', {}, h('span.rond', { html: ICONES[s.cle] }), h('span', {}, s.nom));
    el.soins.append(el.soin[s.cle]);
  }
  el.messages = h('div.messages', { 'aria-live': 'polite' });
  app.append(el.entete, el.sousTete, el.jauges, el.etagere, el.parole, el.annonce, el.soins, el.messages,
    h('div.tourner', {}, h('p', {}, 'Remets ton téléphone à la verticale.'), h('small', {}, 'Elle glisse.')));
}

/** Montre ou cache les groupes permanents. */
export function montrer({ entete = false, jauges = false, soins = false }) {
  el.entete.classList.toggle('retrait', !entete);
  el.sousTete.classList.toggle('retrait', !(entete && soins));
  el.jauges.classList.toggle('retrait', !jauges);
  el.soins.classList.toggle('retrait', !soins);
  el.etagere.classList.toggle('retrait', !soins);
  el.messages.classList.toggle('haut', !entete);
  // Le studio ne s'ouvre que depuis le refuge : ailleurs, pas de bouton qui ne fait rien.
  el.studio.hidden = !soins;
}

/** Pendant qu'on écrit son nom : elle tient entre le haut de l'écran et le champ, au-dessus du clavier. */
function placeSaisie(R) {
  const debut = mesures.haut + mesures.decal;
  const place = mesures.h - mesures.clavier - 168 - debut;
  const r = Math.max(34, Math.min(R, (place - 62) / 2.9));
  const cy = debut + r * 1.45 + 4;
  return { cy, R: r, solForce: 0, parole: cy + r * 1.45 + 14 };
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
  if (v.texte) document.documentElement.style.setProperty('--memoire-haut', `${v.texte}px`);

  if (vue === 'refuge' || vue === 'choix') {
    document.documentElement.style.setProperty('--sol-refuge', `${Math.round(v.sol)}px`);
    const r = anneau + 23;
    JAUGES_ANNEAU.forEach((j, i) => {
      const a = ((i - 2) * 62 * Math.PI) / 180;
      const b = el.jauge[j.cle];
      b.style.left = `${cx + Math.sin(a) * r}px`;
      b.style.top = `${v.cy - Math.cos(a) * r}px`;
    });
  }
  return { ...v, cx, l, h: hauteur, haut, bas };
}

/** Petit message en haut de l'écran. Accepte **gras**. */
export function message(texte, duree = 2800) {
  const propre = typo(texte).replace(/[<&]/g, (c) => (c === '<' ? '&lt;' : '&amp;')).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  const m = h('div.message', { html: propre });
  // Devant un panneau ouvert : un seul message à la fois, en bas, pour ne rien cacher.
  const devant = Boolean(document.querySelector('.feuille:not(.sort)'));
  el.messages.classList.toggle('bas', devant);
  // Le bouton de mise à jour est aussi un « message » : lui reste.
  const anciens = [...el.messages.querySelectorAll('div.message')];
  anciens.slice(0, Math.max(0, anciens.length - (devant ? 0 : 1))).forEach((x) => x.remove());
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

// Tout ce qui exprime une émotion : la forme des yeux et l'allure du corps.
//
// Yeux : l, h  demi-largeur et demi-hauteur ; e écart ; y hauteur ; ph/pb paupières haute et basse (0 à 1) ;
//        ah angle (positif : fâché, négatif : triste) ; ch/cb courbure des paupières ; rot rotation ;
//        pli courbe l'œil ; iris attention ; rouge joues ; d : différences de l'œil droit.
const NEUTRE = { l: 0.142, h: 0.25, e: 0.33, y: 0.05, ph: 0, ah: 0, ch: 0, pb: 0, cb: 0, rot: 0, pli: 0, iris: 0.25, rouge: 0, d: {} };

const yeux = (plus) => ({ ...NEUTRE, ...plus });

export const EXPRESSIONS = {
  neutre: yeux({}),
  joie: yeux({ l: 0.168, h: 0.235, pb: 0.34, cb: 0.62, y: 0.09, iris: 0, rouge: 0.25 }),
  rire: yeux({ l: 0.178, h: 0.22, pb: 0.48, cb: 0.7, y: 0.11, iris: 0, rouge: 0.4 }),
  tendresse: yeux({ l: 0.15, h: 0.235, ph: 0.14, ch: 0.1, pb: 0.2, cb: 0.32, iris: 0.4, rouge: 0.75 }),
  curiosite: yeux({ l: 0.148, h: 0.285, y: 0.08, iris: 0.65, rot: 0.05, d: { l: 0.132, h: 0.22, ph: 0.1, y: 0.03 } }),
  doute: yeux({ h: 0.235, ph: 0.34, ah: 0.12, iris: 0.45, d: { h: 0.27, ph: 0.02, ah: -0.12, y: 0.1 } }),
  surprise: yeux({ l: 0.156, h: 0.31, e: 0.36, y: 0.11, iris: 0.35 }),
  emerveillement: yeux({ l: 0.178, h: 0.315, e: 0.365, y: 0.1, iris: 0.95, rouge: 0.3 }),
  tristesse: yeux({ h: 0.225, ph: 0.26, ah: -0.62, pb: 0.04, y: -0.02, iris: 0.5 }),
  fatigue: yeux({ h: 0.215, ph: 0.48, ah: -0.16, y: -0.01, iris: 0.2 }),
  gene: yeux({ l: 0.132, h: 0.19, e: 0.3, ph: 0.12, pb: 0.16, cb: 0.2, y: 0.02, iris: 0.4, rouge: 1 }),
  malice: yeux({ l: 0.158, h: 0.225, ph: 0.36, ah: 0.36, pb: 0.18, cb: 0.4, iris: 0.35, d: { ph: 0.22, ah: 0.2 } }),
  peur: yeux({ l: 0.108, h: 0.185, e: 0.35, ph: 0.06, ah: -0.4, y: 0.07, iris: 0.1 }),
  boude: yeux({ l: 0.15, h: 0.2, ph: 0.42, ah: 0.62, pb: 0.05, y: 0.0, iris: 0.1 }),
  serieuse: yeux({ h: 0.23, ph: 0.2, ah: 0.05, iris: 0.5 }),
  concentration: yeux({ l: 0.158, h: 0.205, ph: 0.3, pb: 0.26, ah: 0.14, iris: 0.6 }),
  fierte: yeux({ l: 0.158, h: 0.22, ph: 0.42, pb: 0.14, cb: 0.32, y: 0.11, iris: 0.2, rouge: 0.3 }),
  ecoute: yeux({ l: 0.146, h: 0.262, ph: 0.05, iris: 0.7, y: 0.06 }),
  endormie: yeux({ l: 0.168, h: 0.017, pli: -0.055, y: -0.02, iris: 0 }),
  absente: yeux({ l: 0.13, h: 0.004, pli: 0, y: 0, iris: 0 }),
  abimee: yeux({ h: 0.225, ph: 0.12, ah: -0.2, iris: 0.2, d: { h: 0.16, l: 0.16, y: 0.01, rot: 0.1 } }),
};

/* ---------------------------------------------------------------- */

const COULEURS = {
  bleu: { c1: [0.36, 0.80, 1.0], c2: [0.055, 0.22, 0.95], c3: [0.52, 0.55, 1.0] },
  clair: { c1: [0.50, 0.93, 1.0], c2: [0.06, 0.34, 1.0], c3: [0.62, 0.80, 1.0] },
  curieux: { c1: [0.40, 0.80, 1.0], c2: [0.14, 0.18, 0.98], c3: [0.72, 0.50, 1.0] },
  sourd: { c1: [0.28, 0.56, 0.92], c2: [0.05, 0.13, 0.62], c3: [0.35, 0.38, 0.85] },
  trouble: { c1: [0.50, 0.62, 1.0], c2: [0.25, 0.10, 0.90], c3: [0.86, 0.38, 1.0] },
  nuit: { c1: [0.32, 0.46, 0.98], c2: [0.08, 0.10, 0.60], c3: [0.45, 0.36, 0.92] },
  glace: { c1: [0.55, 0.84, 1.0], c2: [0.06, 0.18, 0.55], c3: [0.70, 0.88, 1.0] },
  tendre: { c1: [0.58, 0.76, 1.0], c2: [0.26, 0.14, 0.92], c3: [1.0, 0.50, 0.82] },
  vert: { c1: [0.38, 0.94, 0.94], c2: [0.04, 0.32, 0.88], c3: [0.46, 1.0, 0.70] },
  pluie: { c1: [0.42, 0.62, 0.98], c2: [0.09, 0.12, 0.74], c3: [0.50, 0.46, 0.96] },
};

const meler = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const force = (a, k) => a.map((v) => v * k);

/** Décline trois couleurs choisies en boutique pour toutes ses humeurs. */
export function decliner([c1, c2, c3]) {
  const gris = Array(3).fill((c1[0] + c1[1] + c1[2]) / 3);
  return {
    bleu: { c1, c2, c3 },
    clair: { c1: meler(c1, [1, 1, 1], 0.26), c2: meler(c2, c1, 0.18), c3: meler(c3, [1, 1, 1], 0.28) },
    curieux: { c1, c2: meler(c2, [0.3, 0.1, 1], 0.15), c3: meler(c3, [0.8, 0.5, 1], 0.3) },
    sourd: { c1: force(meler(c1, gris, 0.25), 0.74), c2: force(c2, 0.62), c3: force(c3, 0.72) },
    trouble: { c1: meler(c1, [0.5, 0.5, 1], 0.35), c2: meler(c2, [0.3, 0.05, 0.8], 0.5), c3: [0.86, 0.38, 1.0] },
    nuit: { c1: force(meler(c1, [0.3, 0.4, 1], 0.3), 0.72), c2: force(meler(c2, [0.08, 0.1, 0.6], 0.4), 0.6), c3: force(c3, 0.7) },
    glace: { c1: meler(c1, [0.6, 0.86, 1], 0.5), c2: force(c2, 0.55), c3: meler(c3, [0.75, 0.9, 1], 0.5) },
    tendre: { c1: meler(c1, [1, 0.7, 0.9], 0.18), c2, c3: meler(c3, [1, 0.5, 0.82], 0.45) },
    vert: { c1: meler(c1, [0.4, 1, 0.8], 0.18), c2, c3: meler(c3, [0.46, 1, 0.7], 0.4) },
    pluie: { c1: force(meler(c1, [0.4, 0.55, 1], 0.25), 0.88), c2: force(c2, 0.74), c3: force(meler(c3, [0.5, 0.45, 1], 0.3), 0.88) },
  };
}

// Corps : souffle amplitude de respiration ; rythme sa vitesse ; vif vitesse générale ; lum lumière.
const CALME = {
  forme: 'etincelle', echelle: 1, souffle: 0.028, rythme: 1, vif: 1, lum: 1, pique: 0, affaisse: 0,
  glitch: 0, petale: 0.03, tremble: 0, ambiance: 1, couleurs: 'bleu', yeux: 'neutre', clignement: 1,
};
const corps = (plus) => ({ ...CALME, ...plus });

export const HUMEURS = {
  sereine: corps({}),
  curieuse: corps({ vif: 1.35, petale: 0.09, couleurs: 'curieux', yeux: 'neutre', souffle: 0.032, rythme: 1.15 }),
  rayonnante: corps({ lum: 1.18, vif: 1.25, petale: 0.17, souffle: 0.04, couleurs: 'clair', yeux: 'neutre' }),
  fatiguee: corps({ lum: 0.72, vif: 0.6, affaisse: 0.5, rythme: 0.7, couleurs: 'sourd', yeux: 'fatigue', petale: 0, clignement: 1.5 }),
  epuisee: corps({ lum: 0.5, vif: 0.35, affaisse: 0.95, rythme: 0.5, couleurs: 'sourd', yeux: 'fatigue', petale: 0, clignement: 2 }),
  abimee: corps({ lum: 0.9, glitch: 0.62, couleurs: 'trouble', yeux: 'abimee', petale: 0 }),
  agitee: corps({ vif: 2, pique: 0.34, tremble: 0.35, rythme: 1.9, couleurs: 'trouble', yeux: 'peur', petale: 0, clignement: 0.6 }),
  joyeuse: corps({ lum: 1.1, vif: 1.3, petale: 0.12, souffle: 0.036, rythme: 1.15, couleurs: 'clair' }),
  tendre: corps({ lum: 1.04, vif: 0.8, petale: 0.07, souffle: 0.036, rythme: 0.8, couleurs: 'tendre' }),
  malicieuse: corps({ lum: 1.06, vif: 1.6, petale: 0.06, pique: 0.07, rythme: 1.25, couleurs: 'vert', clignement: 0.8 }),
  melancolique: corps({ lum: 0.86, vif: 0.55, petale: 0.01, affaisse: 0.12, souffle: 0.034, rythme: 0.68, couleurs: 'pluie', clignement: 1.2 }),
  endormie: corps({ forme: 'cocon', echelle: 0.88, lum: 0.40, vif: 0.25, souffle: 0.05, rythme: 0.42, couleurs: 'nuit', yeux: 'endormie', petale: 0, ambiance: 0.42 }),
  hibernation: corps({ forme: 'cristal', echelle: 0.94, lum: 0.36, vif: 0.06, souffle: 0.006, rythme: 0.2, couleurs: 'glace', yeux: 'absente', petale: 0, ambiance: 0.34 }),
};

export const PALETTES = COULEURS;

// Gestes utilisables dans les discussions : { "geste": "tourner" }
export const GESTES = [
  'cligner', 'clignerfort', 'clindoeil', 'tourner', 'sursaut', 'gonfler', 'retrecir', 'trembler', 'pulser', 'ondes',
  'eteindre', 'rallumer', 'bug', 'pluie', 'eclats', 'pencher', 'disperser', 'notes', 'quatre',
];

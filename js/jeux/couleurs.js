// Les teintes des mini-jeux : lumière d'un côté, corruption de l'autre.
export const CYAN = [0.36, 0.86, 1.0];
export const BLEU = [0.22, 0.45, 1.0];
export const BLANC = [0.86, 0.97, 1.0];
export const VIOLET = [0.62, 0.42, 1.0];
export const ROSE = [1.0, 0.40, 0.76];
export const CORROMPU = [1.0, 0.13, 0.52];
export const VERT = [0.26, 1.0, 0.66];
export const AMBRE = [1.0, 0.70, 0.26];

export const meler = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
export const borner = (v, a, b) => Math.min(b, Math.max(a, v));
export const entre = (a, b, k) => a + (b - a) * k;
/** Rapproche une valeur de sa cible, quelle que soit la durée de l'image. */
export const suivre = (v, cible, vitesse, dt) => cible + (v - cible) * Math.exp(-vitesse * dt);

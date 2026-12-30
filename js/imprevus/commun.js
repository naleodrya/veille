// Ce que les scènes des imprévus partagent.
import { NEON } from '../rendu/scene.js';

export { NEON };
export const TAU = Math.PI * 2;
export const CYAN = [0.36, 0.86, 1];
export const BLANC = [0.88, 0.97, 1];
export const ROSE = [1, 0.4, 0.7];
export const OR = [1, 0.82, 0.42];
export const VERT = [0.35, 1, 0.68];
export const VIOLET = [0.66, 0.5, 1];
export const TEINTES = [ROSE, CYAN, OR, VIOLET, VERT];
export const borner = (v, a, b) => Math.min(b, Math.max(a, v));
export const entre = (a, b) => a + Math.random() * (b - a);
export const auHasard = (liste) => liste[Math.floor(Math.random() * liste.length)];
export const melanger = (liste) => {
  const l = [...liste];
  for (let i = l.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
};
export const suite = (n, f) => Array.from({ length: n }, (_, i) => f(i));
export const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;

// Les meubles de sa chambre, en volume : des traits dans l'espace, semés de points, comme elle.
// Unités : un meuble fait environ 2 de large ; y monte ; posé au sol, sa base est à y = -1.
import { ligne, boucle, rect, arc, arrondi, boite, tuyau, courbe, fort, suivre, dansDisque, dansRect, lueur } from './objets.js';

const TOUR = Math.PI * 2;
const { cos, sin, PI, abs } = Math;

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
const cercle = (x, y, r, z = 0) => arc(x, y, r, r, { z });
const plat = (y, rx, rz = rx, x = 0, z = 0) => arc(x, y, rx, rz, { plat: true, z });
const pieds = (w, haut, bas, p) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([a, b]) => ligne([a * w, haut, b * p], [a * w, bas, b * p]));

// « taille » : demi-largeur en points d'écran pour une profondeur moyenne. « bas » et « haut » : l'étendue en unités.
const M = (teinte, chaud, taille, traits, zone = null, { bas = -1, haut = 1 } = {}) => ({ teinte: hex(teinte), chaud: hex(chaud), taille, traits, zone, bas, haut });

export const MEUBLES_3D = {
  coussin: M('#a98bff', '#d9ccff', 34, () => [
    ...plat(-0.55, 1, 0.75), ...plat(-0.75, 0.9, 0.66), ...plat(-0.35, 0.9, 0.66), ...plat(-0.98, 0.6, 0.45), ...plat(-0.15, 0.55, 0.4),
    ...Array.from({ length: 8 }, (_, i) => courbe(1.1, (t) => { const a = (i / 8) * TOUR; const q = -PI / 2 + t * PI; return [cos(a) * cos(q) * 0.98, -0.57 + sin(q) * 0.45, sin(a) * cos(q) * 0.72]; })).flat(),
  ], dansDisque(0, -0.2, 0.14), { haut: -0.1 }),
  affiche: M('#8fb8ff', '#ffd98a', 26, () => [
    ...rect(0, 0, 0.8, 1.1), ...rect(0, 0, 0.7, 1.0), ...cercle(0, 0.32, 0.26, 0.02), ...ligne([-0.62, -0.7, 0.02], [-0.22, -0.2, 0.02], [0.05, -0.48, 0.02], [0.28, -0.28, 0.02], [0.62, -0.68, 0.02]),
  ], dansDisque(0, 0.32, 0.22, 0.03), { bas: -1.1, haut: 1.1 }),
  tapis: M('#6fb4ff', '#cfe6ff', 70, () => [
    ...plat(-1, 1.25, 0.75), ...plat(-1, 1.15, 0.68), ...plat(-1, 0.75, 0.45), ...plat(-1, 0.3, 0.18),
    ...Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * TOUR; return ligne([cos(a) * 1.25, -1, sin(a) * 0.75], [cos(a) * 1.4, -1, sin(a) * 0.84]); }).flat(),
  ], null, { bas: -1.2, haut: -0.6 }),
  plante: M('#6fe3a0', '#ffb996', 32, () => [
    ...plat(-0.35, 0.46), ...plat(-0.45, 0.48), ...plat(-1, 0.3), ...[0, 1, 2, 3, 4, 5].flatMap((i) => { const a = (i / 6) * TOUR; return ligne([cos(a) * 0.46, -0.35, sin(a) * 0.46], [cos(a) * 0.3, -1, sin(a) * 0.3]); }),
    ...[0, 1, 2, 3, 4, 5, 6].flatMap((i) => {
      const a = i * 2.4;
      const h = 0.35 + (i % 3) * 0.35;
      const bout = [cos(a) * (0.55 + (i % 2) * 0.25), h, sin(a) * 0.55];
      const tige = courbe(1.4, (t) => [bout[0] * t * t, -0.35 + (bout[1] + 0.35) * t, bout[2] * t * t]);
      const feuille = [-1, 1].flatMap((s) => courbe(0.6, (t) => [bout[0] * (0.62 + 0.55 * t) - s * sin(t * PI) * 0.16 * sin(a), bout[1] - 0.2 + 0.28 * t, bout[2] * (0.62 + 0.55 * t) + s * sin(t * PI) * 0.16 * cos(a)]));
      return [...tige, ...fort(1.4, feuille)];
    }),
  ], dansDisque(0, -0.65, 0.2, 0.3), { haut: 1.1 }),
  horloge: M('#cfe4ff', '#5be3ff', 28, () => [
    ...cercle(0, 0, 1), ...cercle(0, 0, 0.9), ...cercle(0, 0, 1, -0.2),
    ...Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * TOUR; return ligne([cos(a) * 0.72, sin(a) * 0.72, 0], [cos(a) * 0.84, sin(a) * 0.84, 0]); }).flat(),
  ], dansDisque(0, 0, 0.1), {}),
  lampe: M('#cfe4ff', '#ffd98a', 30, () => [
    ...plat(0.35, 0.62), ...plat(1.05, 0.3), ...[0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => { const a = (i / 8) * TOUR; return ligne([cos(a) * 0.62, 0.35, sin(a) * 0.62], [cos(a) * 0.3, 1.05, sin(a) * 0.3]); }),
    ...ligne([0, 0.4, 0], [0, -0.98, 0]), ...plat(-0.98, 0.42), ...plat(-0.92, 0.3),
  ], dansDisque(0, 0.55, 0.3), { haut: 1.1 }),
  etagere: M('#8fb8ff', '#ffb996', 40, () => [
    ...boite(0, 0, 0, 0.85, 1, 0.3), ...[-0.34, 0.33].flatMap((y) => boucle([-0.85, y, -0.3], [0.85, y, -0.3], [0.85, y, 0.3], [-0.85, y, 0.3])),
    ...[[-0.68, 0.33, 0.5], [-0.52, 0.33, 0.56], [-0.34, 0.33, 0.42], [0.2, 0.33, 0.52], [0.36, 0.33, 0.46], [-0.6, -0.34, 0.5], [-0.42, -0.34, 0.44], [0.5, -0.34, 0.55], [-0.1, -1, 0.5], [0.08, -1, 0.56], [0.26, -1, 0.4]]
      .flatMap(([x, y, h]) => rect(x, y + h / 2, 0.065, h / 2, 0.22)),
  ], dansDisque(0.5, -0.82, 0.13, 0.2), {}),
  miroir: M('#e6dcff', '#cfe6ff', 28, () => [
    ...arc(0, 0.1, 0.62, 0.95), ...arc(0, 0.1, 0.72, 1.06), ...arc(0, 0.1, 0.72, 1.06, { z: -0.15 }), ...ligne([-0.3, 0.55, 0.02], [0.05, 0.85, 0.02]), ...ligne([-0.35, 0.15, 0.02], [0.3, 0.7, 0.02]),
  ], null, { bas: -1, haut: 1.2 }),
  coffre: M('#ffcf96', '#ffd98a', 36, () => [
    ...boite(0, -0.65, 0, 0.9, 0.35, 0.5),
    ...[-0.9, -0.45, 0.45, 0.9].flatMap((x) => courbe(1.6, (t) => [x, -0.3 + sin(t * PI) * 0.42, cos(t * PI) * 0.5])),
    ...ligne([-0.9, 0.12, 0], [0.9, 0.12, 0]), ...rect(0, -0.38, 0.13, 0.16, 0.52),
  ], dansRect(0, -0.38, 0.09, 0.11, 0.54), { haut: 0.2 }),
  bureau: M('#cfa27a', '#ffd98a', 46, () => [
    ...boite(0, -0.08, 0, 1.15, 0.06, 0.55), ...pieds(1.05, -0.14, -1, 0.45), ...boite(0.6, -0.38, 0, 0.38, 0.22, 0.45), ...ligne([0.5, -0.38, 0.47], [0.7, -0.38, 0.47]),
    ...boucle([-0.75, 0, -0.25], [-0.25, 0, -0.25], [-0.25, 0, 0.2], [-0.75, 0, 0.2]), ...ligne([0.75, -0.02, -0.2], [0.75, 0.42, -0.2], [0.42, 0.66, -0.2]), ...cercle(0.36, 0.64, 0.12, -0.2),
  ], dansDisque(0.36, 0.6, 0.1, -0.2), { haut: 0.8 }),
  guirlande: M('#8fb8ff', '#ff9ed0', 60, () => [
    ...fort(1.5, courbe(5, (t) => { const x = -1.4 + t * 2.8; return [x, 0.2 - 0.32 * abs(sin(t * PI * 2)), 0]; })),
    ...Array.from({ length: 9 }, (_, i) => { const t = (i + 0.5) / 9; const x = -1.4 + t * 2.8; const y = 0.2 - 0.32 * abs(sin(t * PI * 2)) - 0.12; return cercle(x, y, 0.08); }).flat(),
  ], null, { bas: -0.35, haut: 0.3 }),
  fauteuil: M('#ff7ac6', '#ffb0da', 44, () => [
    ...boite(0, -0.5, 0.05, 0.62, 0.16, 0.5), ...arrondi(0, 0.28, 0.66, 0.66, 0.34, -0.48), ...arrondi(0, 0.28, 0.66, 0.66, 0.34, -0.66),
    ...[-0.82, 0.82].flatMap((x) => [...boite(x, -0.32, 0, 0.16, 0.34, 0.55), ...plat(0.05, 0.2, 0.55, x)]), ...pieds(0.85, -0.66, -1, 0.45),
  ], dansDisque(0, -0.3, 0.18, 0.1), { haut: 0.95 }),
  fenetre: M('#cfe4ff', '#ffe9b0', 44, () => [
    ...rect(0, 0, 1, 1.05), ...rect(0, 0, 0.88, 0.93), ...ligne([0, -0.93, 0], [0, 0.93, 0]), ...ligne([-0.88, 0, 0], [0.88, 0, 0]),
    ...boite(0, -1.12, 0.12, 1.1, 0.06, 0.14), ...arc(0.45, 0.48, 0.24, 0.24, { de: PI * 0.35, a: PI * 1.65 }), ...arc(0.55, 0.48, 0.18, 0.21, { de: PI * 0.45, a: PI * 1.55 }),
    ...[[-0.5, 0.6], [-0.32, 0.28], [-0.62, -0.45], [0.42, -0.55], [0.64, -0.22]].flatMap(([x, y]) => [...ligne([x - 0.04, y, 0], [x + 0.04, y, 0]), ...ligne([x, y - 0.04, 0], [x, y + 0.04, 0])]),
  ], dansDisque(0.36, 0.48, 0.1), { bas: -1.2, haut: 1.05 }),
  aquarium: M('#6ff0ff', '#ffb36b', 42, () => [
    ...boite(0, 0, 0, 0.95, 0.55, 0.45), ...pieds(0.85, -0.55, -1, 0.35), ...fort(1.3, courbe(2.2, (t) => [-0.95 + t * 1.9, 0.38 + sin(t * 14) * 0.035, 0.45])),
    ...[-0.6, -0.45, 0.65].flatMap((x, i) => courbe(0.8, (t) => [x + sin(t * 6 + i) * 0.07, -0.55 + t * (0.5 + i * 0.12), 0.1])),
    ...cercle(0.5, 0.12, 0.06), ...cercle(0.6, 0.27, 0.04),
  ], null, { haut: 0.6 }),
  piano: M('#cfe4ff', '#a98bff', 48, () => [
    ...boite(0, 0.05, -0.2, 1.05, 0.72, 0.25), ...boite(0, -0.32, 0.2, 1.05, 0.06, 0.2), ...pieds(0.98, -0.38, -1, 0.34),
    ...Array.from({ length: 13 }, (_, i) => ligne([-0.96 + i * 0.16, -0.25, 0.02], [-0.96 + i * 0.16, -0.25, 0.4])).flat(),
    ...[1, 2, 4, 5, 6, 8, 9, 11].flatMap((i) => fort(3, ligne([-0.96 + i * 0.16, -0.23, 0.04], [-0.96 + i * 0.16, -0.23, 0.22]))), ...rect(0, 0.32, 0.45, 0.24, 0.07),
  ], dansDisque(0, 0.32, 0.12, 0.08), { haut: 0.8 }),
  telescope: M('#9fc4ff', '#ffd98a', 38, () => {
    const centre = (t) => [-0.85 + t * 1.7, -0.05 + t * 0.95, 0];
    return [...tuyau(3.2, centre, (t) => 0.13 + t * 0.13, { fils: 7, bagues: 5 }), ...[[-0.6, -0.3], [0.65, -0.2], [0.05, 0.55]].flatMap(([x, z]) => ligne([0, 0.38, 0], [x, -1, z]))];
  }, dansDisque(0.85, 0.92, 0.1), { haut: 1.15 }),
};

/** Où s'ouvrent ses fleurs, en unités du meuble : une spirale autour de la tige. On en montre neuf au plus. */
export const FLEURS_VISIBLES = 9;
export const placeFleur = (i) => {
  const a = i * 2.4 + 0.5;
  const r = 0.34 + (i % 3) * 0.16;
  return [cos(a) * r, 0.02 + i * 0.13, sin(a) * r * 0.8];
};

/** Sa plante : le même pot, et une branche par fleur ouverte. Sans fleur, une pousse. */
export function plante3d(fleurs) {
  const n = Math.min(fleurs, FLEURS_VISIBLES);
  const cime = -0.05 + n * 0.12;
  return M('#6fe3a0', '#ffb996', 34, () => [
    ...plat(-0.45, 0.42), ...plat(-0.54, 0.44), ...plat(-1, 0.28),
    ...[0, 1, 2, 3, 4, 5].flatMap((i) => { const a = (i / 6) * TOUR; return ligne([cos(a) * 0.42, -0.45, sin(a) * 0.42], [cos(a) * 0.28, -1, sin(a) * 0.28]); }),
    ...fort(1.3, courbe(0.5 + n * 0.12, (t) => [sin(t * 4) * 0.05, -0.45 + (cime + 0.45) * t, cos(t * 4) * 0.04])),
    // Deux premières feuilles, toujours là.
    ...[-1, 1].flatMap((s) => [-1, 1].flatMap((c) => courbe(0.4, (t) => [s * t * 0.34, -0.22 + t * 0.16 + c * sin(t * PI) * 0.07, 0]))),
    ...Array.from({ length: n }, (_, i) => {
      const [x, y, z] = placeFleur(i);
      const d = y - 0.24;
      return [
        ...courbe(0.5, (t) => [x * t, d + (y - d) * t * t, z * t]),
        ...fort(2, arc(x, y, 0.1, 0.1, { z })),
      ];
    }).flat(),
  ], dansDisque(0, -0.7, 0.18, 0.28), { haut: Math.max(0.1, cime + 0.2) });
}

/** Remplit un nuage de points (x, y, z, chaud) pour un meuble : son nom, ou son modèle. */
export function nuage(meuble) {
  const m = MEUBLES_3D[meuble] ?? meuble;
  let s = 7;
  const h = () => {
    s = (Math.imul(s, 48271) % 2147483647 + 2147483647) % 2147483647;
    return s / 2147483647;
  };
  const traits = suivre(m.traits());
  const n = 1500;
  const nl = m.zone ? 260 : 0;
  const p = new Float32Array((n + nl) * 4);
  for (let i = 0; i < n; i++) p.set([...traits(i, n, h), 0], i * 4);
  const chaleur = m.zone && lueur(m.zone, { flou: 0.09, bord: 0.35 });
  for (let i = 0; i < nl; i++) p.set([...chaleur(i, nl, h), 1], (n + i) * 4);
  return p;
}

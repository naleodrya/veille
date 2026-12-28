// Ce qui lui tourne autour : dessins au trait, en néons, refaits à chaque image.
import { NEON } from './scene.js';

const BLANC = [0.84, 0.95, 1.0];
const AMBRE = [1.0, 0.76, 0.42];
const ROSE = [1.0, 0.48, 0.80];

/** Relie des points donnés dans un petit repère local (x à droite, y en bas). */
function dessin(scene, x, y, k, rot, traits, c, i, epaisseur, devant) {
  const co = Math.cos(rot);
  const si = Math.sin(rot);
  const p = ([a, b]) => [x + (a * co - b * si) * k, y + (a * si + b * co) * k];
  for (const ligne of traits) {
    for (let n = 1; n < ligne.length; n++) {
      const [x1, y1] = p(ligne[n - 1]);
      const [x2, y2] = p(ligne[n]);
      scene.trait(x1, y1, x2, y2, epaisseur, c, i, devant);
    }
  }
}

/** Un tapir. sens : 1 vers la droite, -1 vers la gauche ; pas : avancement de la marche. */
export function tapir(scene, x, y, k, c, i, { sens = -1, pas = 0, devant = true } = {}) {
  const s = -sens;
  const o = { devant };
  const marche = (n) => Math.sin(pas + n * 1.9) * k * 0.07;
  scene.neon(NEON.boite, x + s * k * 0.18, y - k * 0.05, k * 0.72, k * 0.42, c, 0.72 * i, { p: k * 0.4, ...o });
  scene.neon(NEON.boite, x - s * k * 0.68, y - k * 0.12, k * 0.34, k * 0.27, c, 0.78 * i, { p: k * 0.24, rot: s * 0.25, ...o });
  scene.neon(NEON.boite, x - s * k * 1.0, y + k * 0.13, k * 0.1, k * 0.23, c, 0.78 * i, { p: k * 0.1, rot: s * 0.35, ...o });
  scene.neon(NEON.triangle, x - s * k * 0.5, y - k * 0.45, k * 0.13, k * 0.13, c, 0.9 * i, o);
  [-0.24, 0.12, 0.42, 0.7].forEach((q, n) => scene.neon(NEON.boite, x + s * k * q + marche(n), y + k * 0.5, k * 0.08, k * 0.24, c, 0.75 * i, { p: k * 0.07, ...o }));
}

const COMPAGNONS = {
  lune(s, { x, y, R, t, c }) {
    const a = t * 0.42;
    const z = Math.sin(a);
    const px = x + Math.cos(a) * R * 1.62;
    // Orbite penchée : devant, elle passe sous le menton ; derrière, au-dessus de la tête.
    const py = y - R * 0.1 + z * R * 0.95;
    const q = R * (0.155 + z * 0.02);
    const devant = z > 0;
    s.neon(NEON.disque, px, py, q, q, c[1], 0.7, { devant });
    s.neon(NEON.arc, px, py, q * 0.88, q * 0.88, BLANC, 0.95, { e: q * 0.34, p: 1.25, rot: -0.9, devant });
    s.neon(NEON.disque, px + q * 0.25, py + q * 0.3, q * 0.16, q * 0.16, c[0], 0.5, { devant });
    s.neon(NEON.halo, px, py, q * 3.4, q * 3.4, c[0], 0.32, { devant });
  },

  bateau(s, { x, y, R, t }) {
    const a = t * 0.34;
    const z = Math.sin(a);
    const px = x + Math.cos(a) * R * 1.7;
    const py = y + R * 0.42 + z * R * 0.4 + Math.sin(t * 1.7) * R * 0.03;
    const k = R * (0.2 + z * 0.025);
    const rot = Math.sin(t * 1.25) * 0.14;
    dessin(s, px, py, k, rot, [
      [[-1.15, 0], [1.15, 0], [0.62, 0.62], [-0.62, 0.62], [-1.15, 0]],
      [[-0.52, 0], [0, -1.05], [0.52, 0]],
      [[0, -1.05], [0, 0]],
    ], BLANC, 0.95, 2, z > 0);
    s.neon(NEON.halo, px, py, k * 2.4, k * 2.4, BLANC, 0.18, { devant: z > 0 });
    for (const [e, i] of [[1.5, 0.4], [2.1, 0.22]]) s.neon(NEON.boite, px + Math.sin(t * 2 + e) * 3, py + k * (0.5 + e * 0.2), k * e * 0.6, 0.8, [0.4, 0.7, 1], i, { p: 0.8, devant: z > 0 });
  },

  papillons(s, { x, y, R, t, c }) {
    for (let n = 0; n < 3; n++) {
      const a = t * (0.5 + n * 0.09) + n * 2.1;
      const z = Math.sin(a);
      const px = x + Math.cos(a) * R * (1.45 + n * 0.14) + Math.sin(t * 3.1 + n) * R * 0.06;
      const py = y - R * 0.05 + z * R * 0.85 + Math.sin(t * 2.3 + n * 2) * R * 0.15;
      const k = R * 0.13;
      const aile = 0.25 + 0.75 * Math.abs(Math.sin(t * (8 + n) + n));
      const teinte = n === 1 ? AMBRE : c[0];
      dessin(s, px, py, k, Math.sin(t + n) * 0.3, [-1, 1].map((v) => [[0, 0.1], [v * aile * 1.15, -0.85], [v * aile * 1.3, -0.1], [0, 0.25], [v * aile * 0.8, 0.75], [0, 0.35]]), teinte, 0.8, 1.5, z > 0);
      s.trait(px, py - k * 0.25, px, py + k * 0.55, 2, BLANC, 0.9, z > 0);
      s.neon(NEON.halo, px, py, k * 3, k * 3, teinte, 0.24, { devant: z > 0 });
    }
  },

  glyphes(s, { x, y, R, t, c }) {
    const n = 26;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + t * 0.22;
      const z = Math.sin(a);
      const px = x + Math.cos(a) * R * 1.68;
      const py = y + z * R * 0.78 - Math.cos(a) * R * 0.2;
      const k = R * (0.052 + z * 0.014);
      const g = (i * 7 + 3) % 11;
      const f = (0.38 + 0.42 * (z * 0.5 + 0.5)) * (((i + Math.floor(t * 1.6)) % 13) === 0 ? 1.9 : 1);
      const large = Math.max(0.25, Math.abs(z) * 0.6 + 0.4);
      const signes = [
        [[[-1, -1], [1, -1], [1, 1]]], [[[-1, 0], [1, 0]], [[0, -1], [0, 1]]], [[[-1, 1], [0, -1], [1, 1]]], [[[-1, -1], [-1, 1], [1, 1]], [[1, -1], [1, -0.4]]],
        [[[-1, -1], [1, -1]], [[-1, 1], [1, 1]]], [[[0, -1], [0, 1]]], [[[-1, -1], [1, 1]], [[1, -1], [0.2, -0.2]]], [[[-1, 0], [0, -1], [1, 0], [0, 1], [-1, 0]]],
        [[[-1, 1], [-1, -1], [1, -1], [1, 1]]], [[[-1, -0.6], [1, -0.6]], [[-0.4, 0.6], [1, 0.6]]], [[[1, -1], [-1, 0], [1, 1]]],
      ][g];
      dessin(s, px, py, k, 0, signes.map((l) => l.map(([a2, b2]) => [a2 * large, b2 * 1.2])), i % 9 === 4 ? BLANC : c[0], f, 1.4, z > 0);
    }
  },

  parapluie(s, { x, y, R, t, c }) {
    const rot = Math.sin(t * 0.8) * 0.09 - 0.16;
    const py = y - R * 1.27 + Math.sin(t * 1.3) * R * 0.04;
    const px = x + R * 0.22;
    const r = R * 0.62;
    const o = { devant: true };
    s.neon(NEON.arc, px, py, r, r, c[0], 0.95, { e: 2.4, p: 1.42, rot, ...o });
    const co = Math.cos(rot);
    const si = Math.sin(rot);
    const pt = (a, b) => [px + a * co - b * si, py + a * si + b * co];
    // Le bord : quatre petits arcs, et les baleines qui montent à la pointe.
    const bords = [-0.98, -0.49, 0, 0.49, 0.98];
    for (let i = 1; i < 5; i++) {
      const [bx, by] = pt(((bords[i - 1] + bords[i]) / 2) * r, -r * 0.12);
      s.neon(NEON.arc, bx, by + r * 0.1, r * 0.25, r * 0.25, c[0], 0.6, { e: 1.6, p: 1.15, rot, ...o });
    }
    for (const b of [-0.49, 0, 0.49]) {
      const [x1, y1] = pt(0, -r);
      const [x2, y2] = pt(b * r, -r * 0.14);
      s.trait(x1, y1, x2, y2, 1.4, c[0], 0.42, true);
    }
    const [h1, h2] = pt(0, -r * 1.14);
    const [b1, b2] = pt(0, r * 0.34);
    s.trait(h1, h2, b1, b2, 2, BLANC, 0.7, true);
    s.neon(NEON.halo, px, py - r * 0.5, r * 1.5, r * 1.2, c[1], 0.4, o);
  },

  comete(s, { x, y, R, t }) {
    const a = t * 0.62;
    for (let i = 17; i >= 0; i--) {
      const q = a - i * 0.05;
      const z = Math.sin(q);
      const px = x + Math.cos(q) * R * 1.95;
      const py = y + z * R * 0.9 - Math.cos(q) * R * 0.5;
      const f = 1 - i / 18;
      const k = R * (0.17 * f + 0.02);
      s.neon(NEON.halo, px, py, k * 1.5, k * 1.5, i < 3 ? BLANC : [0.45, 0.8, 1], 0.55 * f * f, { devant: z > 0 });
      if (!i) {
        s.neon(NEON.disque, px, py, R * 0.065, R * 0.065, BLANC, 1.1, { devant: z > 0 });
        s.neon(NEON.halo, px, py, R * 0.5, R * 0.5, [0.45, 0.8, 1], 0.4, { devant: z > 0 });
      }
    }
  },

  couronne(s, { x, y, R, t }) {
    const py = y - R * 1.3 + Math.sin(t * 1.4) * R * 0.045;
    const rot = Math.sin(t * 0.9) * 0.07 + 0.08;
    const k = R * 0.44;
    const pointes = [[-1, 0.42], [-1.08, -0.42], [-0.5, 0.06], [0, -0.72], [0.5, 0.06], [1.08, -0.42], [1, 0.42], [-1, 0.42]];
    dessin(s, x, py, k, rot, [pointes, [[-0.98, 0.2], [0.98, 0.2]]], AMBRE, 0.95, 2.2, true);
    for (const [a, b] of [[-1.08, -0.5], [0, -0.82], [1.08, -0.5]]) {
      const px = x + (a * Math.cos(rot) - b * Math.sin(rot)) * k;
      const qy = py + (a * Math.sin(rot) + b * Math.cos(rot)) * k;
      s.neon(NEON.disque, px, qy, R * 0.036, R * 0.036, BLANC, 1.1, { devant: true });
    }
    s.neon(NEON.halo, x, py, k * 1.9, k * 1.3, AMBRE, 0.24, { devant: true });
  },

  tapir(s, { x, y, R, t }) {
    const a = t * 0.2;
    const z = Math.sin(a);
    const px = x + Math.cos(a) * R * 1.72;
    const py = y + R * 0.5 + z * R * 0.36;
    // Il s'arrête parfois, sans raison. Il réfléchit.
    tapir(s, px, py, R * (0.2 + z * 0.025), BLANC, z > 0 ? 1 : 0.65, { sens: z > 0 ? -1 : 1, pas: t * 5, devant: z > 0 });
    s.neon(NEON.halo, px, py, R * 0.5, R * 0.42, ROSE, 0.14, { devant: z > 0 });
  },
};

export const NOMS_COMPAGNONS = ['aucune', ...Object.keys(COMPAGNONS)];

/** À appeler à chaque image, avant de dessiner. */
export function dessinerCompagnon(scene, nom, infos) {
  COMPAGNONS[nom]?.(scene, infos);
}

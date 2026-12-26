// Les formes : chaque fonction place les particules autour de l'origine, rayon proche de 1.
// Les groupes (coque, noyau, anneau, halo) gardent toujours les mêmes particules,
// pour qu'une forme puisse se changer en une autre.

export const GROUPES = { coque: 6800, noyau: 1300, anneau: 1400, halo: 900 };
export const TOTAL = Object.values(GROUPES).reduce((a, b) => a + b, 0);

function alea(graine) {
  let s = graine | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Graines et groupe de chaque particule (données fixes). */
export function attributs() {
  const h = alea(1234);
  const g = new Float32Array(TOTAL * 4);
  let i = 0;
  let groupe = 0;
  for (const n of Object.values(GROUPES)) {
    for (let k = 0; k < n; k++, i++) g.set([h(), h(), h(), groupe], i * 4);
    groupe += 1;
  }
  return g;
}

function construire(graine, { coque, noyau, anneau, halo }) {
  const h = alea(graine);
  const p = new Float32Array(TOTAL * 3);
  let i = 0;
  const remplir = (n, f) => {
    for (let k = 0; k < n; k++, i++) p.set(f(k, n, h), i * 3);
  };
  remplir(GROUPES.coque, coque);
  remplir(GROUPES.noyau, noyau ?? noyauDoux);
  remplir(GROUPES.anneau, anneau ?? anneaux);
  remplir(GROUPES.halo, halo ?? nuee);
  return p;
}

const sphere = (h, r) => {
  const z = h() * 2 - 1;
  const a = h() * Math.PI * 2;
  const s = Math.sqrt(1 - z * z);
  return [s * Math.cos(a) * r, z * r, s * Math.sin(a) * r];
};

const noyauDoux = (k, n, h) => sphere(h, 0.1 + 0.42 * Math.pow(h(), 0.8));
const nuee = (k, n, h) => sphere(h, 1.12 + Math.pow(h(), 2.2) * 1.15);

/** Penche l'axe du tissage : les pôles tournent au lieu de rester figés en haut et en bas. */
const incliner = ([x, y, z], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z];

/** Trois cercles fins, un peu irréguliers. */
function anneaux(k, n, h) {
  const a = (k / n) * Math.PI * 2 * 3;
  const lequel = k % 3;
  const r = [1.30, 1.36, 1.52][lequel] + (h() - 0.5) * [0.012, 0.012, 0.03][lequel];
  return [Math.cos(a) * r, (h() - 0.5) * 0.012, Math.sin(a) * r];
}

/* ---------------------------------------------------------------- */

/** Forme de départ : une sphère tissée de fils de lumière dans les deux sens. */
function etincelle() {
  const fils = 34;
  const parFil = GROUPES.coque / fils;
  return construire(11, {
    coque: (k, n, h) => {
      const f = Math.floor(k / parFil);
      const t = (k % parFil) / parFil;
      const sens = f % 2 ? 1 : -1;
      const y = Math.cos(Math.PI * (0.03 + 0.94 * t));
      const s = Math.sqrt(1 - y * y);
      const a = (f / fils) * Math.PI * 2 + sens * t * Math.PI * 1.55;
      const r = (sens > 0 ? 1.02 : 0.95) + (h() - 0.5) * 0.012;
      return incliner([Math.cos(a) * s * r, y * r, Math.sin(a) * s * r], 0.42);
    },
  });
}

/** Sommeil : un seul fil enroulé serré, comme un cocon. */
function cocon() {
  return construire(23, {
    coque: (k, n, h) => {
      const t = (k + 0.5) / n;
      const y = 1 - 2 * t;
      const s = Math.sqrt(1 - y * y);
      const a = t * Math.PI * 2 * 26;
      const r = 0.93 + (h() - 0.5) * 0.01;
      return [Math.cos(a) * s * r, y * r * 0.93, Math.sin(a) * s * r];
    },
    noyau: (k, n, h) => sphere(h, 0.08 + 0.3 * h()),
    anneau: (k, n, h) => {
      const a = (k / n) * Math.PI * 2 * 3;
      const r = 1.13 + (k % 3) * 0.035 + (h() - 0.5) * 0.01;
      return [Math.cos(a) * r, 0, Math.sin(a) * r];
    },
  });
}

/** Hibernation : un cristal aux arêtes nettes. */
function cristal() {
  const f = (1 + Math.sqrt(5)) / 2;
  const s = [];
  for (const a of [-1, 1]) for (const b of [-f, f]) s.push([0, a, b], [a, b, 0], [b, 0, a]);
  const norme = Math.hypot(1, f);
  const som = s.map((v) => v.map((x) => x / norme));
  const aretes = [];
  for (let i = 0; i < 12; i++) {
    for (let j = i + 1; j < 12; j++) {
      if (Math.hypot(...som[i].map((x, q) => x - som[j][q])) < 1.1) aretes.push([som[i], som[j]]);
    }
  }
  const faces = [];
  for (let i = 0; i < 12; i++) {
    for (let j = i + 1; j < 12; j++) {
      for (let l = j + 1; l < 12; l++) {
        const d = (a, b) => Math.hypot(...som[a].map((x, q) => x - som[b][q]));
        if (d(i, j) < 1.1 && d(j, l) < 1.1 && d(i, l) < 1.1) faces.push([som[i], som[j], som[l]]);
      }
    }
  }
  return construire(37, {
    coque: (k, n, h) => {
      if (k < n * 0.62) {
        const [a, b] = aretes[k % aretes.length];
        const t = h();
        return a.map((x, q) => (x + (b[q] - x) * t) * 1.06 + (h() - 0.5) * 0.008);
      }
      // Lignes intérieures parallèles aux faces.
      const [a, b, c] = faces[k % faces.length];
      const e = 0.2 + 0.2 * (k % 4);
      const t = h();
      const u = a.map((x, q) => x + (b[q] - x) * e);
      const v = a.map((x, q) => x + (c[q] - x) * e);
      return u.map((x, q) => (x + (v[q] - x) * t) * 1.05);
    },
    noyau: (k, n, h) => sphere(h, 0.06 + 0.22 * h()),
    anneau: (k, n, h) => {
      const a = (k / n) * Math.PI * 2;
      const r = 1.34 + (h() - 0.5) * 0.01;
      return [Math.cos(a) * r, 0, Math.sin(a) * r];
    },
    halo: (k, n, h) => sphere(h, 1.1 + h() * 0.35),
  });
}

/** Un point minuscule : ce qu'il reste d'elle à l'arrivée. */
function graine() {
  return construire(41, {
    coque: (k, n, h) => sphere(h, 0.10 + 0.07 * h()),
    noyau: (k, n, h) => sphere(h, 0.10 * h()),
    anneau: (k, n, h) => sphere(h, 0.14 + 0.1 * h()),
    halo: (k, n, h) => sphere(h, 0.2 + 0.5 * h() * h()),
  });
}

const GENERATEURS = { etincelle, cocon, cristal, graine };
const pretes = new Map();

export function forme(nom) {
  if (!pretes.has(nom)) pretes.set(nom, (GENERATEURS[nom] ?? etincelle)());
  return pretes.get(nom);
}

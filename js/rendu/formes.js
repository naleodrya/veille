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

export function construire(graine, { coque, noyau, anneau, halo }) {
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

/* ---------------------------------------------------------------- */
/* Les formes de ses évolutions                                       */
/* ---------------------------------------------------------------- */

const TOUR = Math.PI * 2;
const melange = (a, b, t) => a + (b - a) * t;
const norme = (v) => { const n = Math.hypot(...v) || 1; return v.map((x) => x / n); };

/** Une boule tissée de fils croisés, de rayon r. k va de 0 à n. */
function tissee(k, n, h, r, fils, tours = 1.4) {
  const parFil = n / fils;
  const f = Math.floor(k / parFil);
  const t = (k % parFil) / parFil;
  const sens = f % 2 ? 1 : -1;
  const y = Math.cos(Math.PI * (0.04 + 0.92 * t));
  const s = Math.sqrt(1 - y * y);
  const a = (f / fils) * TOUR + sens * t * Math.PI * tours;
  const q = r + (h() - 0.5) * 0.012;
  return incliner([Math.cos(a) * s * q, y * q, Math.sin(a) * s * q], 0.42);
}

/** Des directions bien réparties autour d'une boule. */
const reparties = (n) => Array.from({ length: n }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / n;
  const s = Math.sqrt(1 - y * y);
  const a = i * Math.PI * (3 - Math.sqrt(5));
  return [Math.cos(a) * s, y, Math.sin(a) * s];
});

/** Deux directions perpendiculaires à d. */
function reperes(d) {
  const u = norme(Math.abs(d[1]) < 0.9 ? [d[2], 0, -d[0]] : [0, -d[2], d[1]]);
  return [u, [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]]];
}

/** Tendresse : assise au cœur d'une fleur ouverte. Chaque pétale est dessiné : deux bords et des nervures. */
function corolle() {
  const rangs = [
    { petales: 8, ecart: 0, lignes: [-1, 1, -0.45, 0, 0.45], points: 58, creux: [1.16, -0.78], bout: [1.74, 0.02], large: 0.50 },
    { petales: 8, ecart: 0.5, lignes: [-1, 1, -0.35, 0.35], points: 48, creux: [1.02, -0.50], bout: [1.34, 0.42], large: 0.40 },
    { petales: 6, ecart: 0.25, lignes: [-1, 1, 0], points: 36, creux: [0.90, -0.30], bout: [1.00, 0.52], large: 0.28 },
  ];
  // La liste de tous les traits, chacun avec son nombre de points.
  const traits = rangs.flatMap((rang) => Array.from({ length: rang.petales }, (_, i) => rang.lignes.map((v) => ({ rang, i, v }))).flat());
  const total = traits.reduce((q, t) => q + t.rang.points, 0);
  const debuts = [];
  traits.reduce((q, t) => { debuts.push(q); return q + t.rang.points; }, 0);
  return construire(53, {
    coque: (k, n, h) => {
      const boule = n - total;
      if (k < boule) return tissee(k, boule, h, 0.74, 24);
      const q = k - boule;
      let i = debuts.length - 1;
      while (debuts[i] > q) i -= 1;
      const { rang, i: petale, v } = traits[i];
      const bord = Math.abs(v) === 1;
      const u = ((q - debuts[i] + 0.5) / rang.points) * (bord ? 1 : 0.86);
      // Courbe douce : sous la boule, le creux, puis le bout qui se relève.
      const [r0, y0, r1, y1, r2, y2] = [0.30, -0.80, ...rang.creux, ...rang.bout];
      const e = 1 - u;
      const r = e * e * r0 + 2 * e * u * r1 + u * u * r2;
      const y = e * e * y0 + 2 * e * u * y1 + u * u * y2;
      const largeur = rang.large * Math.sin(Math.PI * u ** 0.8) ** 0.8;
      const a = ((petale + rang.ecart) / rang.petales) * TOUR + (v * largeur) / Math.max(0.55, r);
      // Le pétale est creusé : ses bords remontent vers le cœur.
      const rr = r - 0.10 * v * v * Math.sin(Math.PI * u);
      return [Math.cos(a) * rr, y + 0.12 * v * v * Math.sin(Math.PI * u), Math.sin(a) * rr];
    },
    // Des étamines, à la place des anneaux.
    anneau: (k, n, h) => {
      const brins = 22;
      const a = ((k % brins) / brins) * TOUR;
      if (k < n * 0.6) {
        const t = Math.floor(k / brins) / ((n * 0.6) / brins);
        return [Math.cos(a) * melange(0.70, 1.00, t), melange(-0.46, -0.04, t ** 1.4), Math.sin(a) * melange(0.70, 1.00, t)];
      }
      const o = sphere(h, 0.032 * h() ** 0.5);
      return [Math.cos(a) * 1.01 + o[0], -0.02 + o[1], Math.sin(a) * 1.01 + o[2]];
    },
    halo: (k, n, h) => {
      const a = h() * TOUR;
      const r = 0.9 + h() * 1.1;
      return [Math.cos(a) * r, -0.5 + h() * 1.9, Math.sin(a) * r];
    },
  });
}

/** Malice : une boule de piquants, le visage dégagé. */
function chardon() {
  const devant = ([x, y, z]) => z > 0.42 && Math.abs(x) < 0.72 && y > -0.42 && y < 0.55;
  const piquants = reparties(96).filter((d) => !devant(d));
  const longueurs = piquants.map((_, i) => 0.34 + 0.27 * ((i * 0.6180339) % 1));
  const ARETES = 4;
  return construire(59, {
    coque: (k, n, h) => {
      const boule = Math.floor(n * 0.29);
      if (k < boule) return tissee(k, boule, h, 0.74, 22);
      const q = k - boule;
      const i = q % piquants.length;
      const rang = Math.floor(q / piquants.length);
      const parArete = Math.ceil((n - boule) / piquants.length / ARETES);
      const t = Math.min(1, (Math.floor(rang / ARETES) + 0.5) / parArete);
      const d = piquants[i];
      const [u, v] = reperes(d);
      const a = ((rang % ARETES) / ARETES) * TOUR + i;
      const base = 0.13 * (1 - t);
      const l = 0.71 + longueurs[i] * t;
      // Chaque pointe se courbe un peu, comme une plume.
      return [0, 1, 2].map((x) => d[x] * l + (u[x] * Math.cos(a) + v[x] * Math.sin(a)) * base + (x === 1 ? 0.10 * t * t : 0));
    },
    anneau: (k, n, h) => {
      // Une étincelle au bout de chaque piquant.
      const i = k % piquants.length;
      const o = sphere(h, 0.026 * h());
      const l = 0.71 + longueurs[i];
      return piquants[i].map((x, q) => x * l + o[q] + (q === 1 ? 0.10 : 0));
    },
    halo: (k, n, h) => sphere(h, 1.2 + h() ** 2 * 0.9),
  });
}

/** Éveil : une lanterne de papier, ses cerceaux et ses fils. */
function lanterne() {
  const profil = (y) => 1.06 * Math.max(0, 1 - Math.abs(y / 1.02) ** 3) ** 0.5;
  return construire(61, {
    coque: (k, n, h) => {
      const q = k / n;
      if (q < 0.46) {
        // Côtes verticales, légèrement gonflées entre deux.
        const cotes = 18;
        const y = (h() * 2 - 1) * 0.93;
        const a = (Math.floor(h() * cotes) / cotes) * TOUR;
        return [Math.cos(a) * profil(y), y, Math.sin(a) * profil(y)];
      }
      if (q < 0.84) {
        const cerceaux = 11;
        const y = ((Math.floor(h() * cerceaux) + 0.5) / cerceaux) * 1.86 - 0.93;
        const a = h() * TOUR;
        const r = profil(y) * (1 - 0.035 * Math.abs(Math.sin(a * 9)));
        return [Math.cos(a) * r, y, Math.sin(a) * r];
      }
      // Les fils qui pendent.
      const fils = 14;
      const f = Math.floor(h() * fils);
      const t = h() ** 1.15;
      const r = 0.30 * (1 - 0.35 * t) * (0.45 + 0.55 * ((f * 0.618) % 1));
      const a = (f / fils) * TOUR;
      return [Math.cos(a) * r, -1.08 - t * (0.55 + 0.35 * ((f * 0.37) % 1)), Math.sin(a) * r];
    },
    noyau: (k, n, h) => {
      const p = sphere(h, 0.12 + 0.46 * h());
      return [p[0] * 0.9, p[1] * 1.25, p[2] * 0.9];
    },
    anneau: (k, n, h) => {
      const a = h() * TOUR;
      const q = k / n;
      if (q < 0.30) return [Math.cos(a) * 0.44, 0.97 + (h() < 0.5 ? 0 : 0.10), Math.sin(a) * 0.44];
      if (q < 0.60) return [Math.cos(a) * 0.40, -0.97 - (h() < 0.5 ? 0 : 0.09), Math.sin(a) * 0.40];
      if (q < 0.80) {
        // L'anse.
        const b = h() * Math.PI;
        return [Math.cos(b) * 0.40, 1.07 + Math.sin(b) * 0.40, 0];
      }
      // Quatre pampilles autour du cerceau du bas.
      const p = (k % 4) / 4;
      const t = h();
      const o = t > 0.8 ? sphere(h, 0.035) : [0, 0, 0];
      return [Math.cos(p * TOUR + 0.4) * 0.72 + o[0], -0.76 - Math.min(t, 0.8) * 0.46 + o[1], Math.sin(p * TOUR + 0.4) * 0.72 + o[2]];
    },
    halo: (k, n, h) => {
      const a = h() * TOUR;
      const r = 0.7 + h() * 1.15;
      return [Math.cos(a) * r, -1 + h() * 3, Math.sin(a) * r];
    },
  });
}

/** Calme : une ombrelle de lumière et de longs filaments. */
function meduse() {
  const lobes = 9;
  const cloche = (t, a) => {
    // t : 0 au sommet, 1 au bord.
    const angle = t * 1.82;
    const vague = Math.cos(a * lobes) * 0.055 * t ** 5;
    const r = Math.sin(Math.min(angle, 1.72)) * 1.10 + (t > 0.94 ? (t - 0.94) * 0.7 : 0);
    return [Math.cos(a) * r, Math.cos(angle) * 0.98 + 0.06 - vague, Math.sin(a) * r];
  };
  return construire(67, {
    coque: (k, n, h) => {
      const q = k / n;
      if (q < 0.34) {
        const cotes = lobes * 4;
        return cloche(h() ** 0.7, (Math.floor(h() * cotes) / cotes) * TOUR);
      }
      if (q < 0.54) {
        // Le bord, festonné, et deux rubans au-dessus.
        const etage = [1, 0.97, 0.86, 0.72][Math.floor(h() * 4)];
        return cloche(etage, h() * TOUR);
      }
      if (q < 0.82) {
        const filaments = 18;
        const f = Math.floor(h() * filaments);
        const t = h() ** 1.2;
        const a = ((f + 0.5) / filaments) * TOUR;
        const long = 1.15 + 0.55 * ((f * 0.618) % 1);
        const r = 1.02 - 0.30 * t;
        return [Math.cos(a) * r, -0.22 - t * long, Math.sin(a) * r];
      }
      // Les bras du milieu, plissés comme un ruban.
      const bras = 5;
      const b = Math.floor(h() * bras);
      const t = h();
      const a = (b / bras) * TOUR + 0.4;
      const pli = Math.sin(t * 26) * 0.085 * (1 - t * 0.5) * (h() < 0.5 ? 1 : -1);
      const r = 0.30 + 0.10 * t + pli;
      return [Math.cos(a) * r - Math.sin(a) * pli, -0.34 - t * 1.25, Math.sin(a) * r + Math.cos(a) * pli];
    },
    noyau: (k, n, h) => {
      const p = sphere(h, 0.12 + 0.36 * h());
      return [p[0], p[1] * 0.7 + 0.12, p[2]];
    },
    anneau: (k, n, h) => {
      // Un chapelet de lumière le long du bord.
      const perles = 27;
      const a = (Math.floor(h() * perles) / perles) * TOUR;
      const p = cloche(0.985, a);
      const o = sphere(h, 0.022);
      return p.map((x, i) => x + o[i]);
    },
    halo: (k, n, h) => {
      const a = h() * TOUR;
      const r = 0.5 + h() * 1.5;
      return [Math.cos(a) * r, 1.3 - h() * 3.1, Math.sin(a) * r];
    },
  });
}

/** Les soins, les douceurs : un nuage enroulé, des bras d'étoiles. */
function nebuleuse() {
  const bras = 3;
  return construire(71, {
    coque: (k, n, h) => {
      const q = k / n;
      if (q < 0.42) {
        // Des courants autour d'elle, comme sur une planète de gaz.
        const bandes = 12;
        const b = Math.floor(h() * bandes);
        const flou = h() < 0.6 ? 0.012 : 0.08;
        const lat = Math.max(-0.99, Math.min(0.99, ((b + 0.5) / bandes) * 1.92 - 0.96 + (h() + h() - 1) * flou));
        const a = h() * TOUR;
        const r = 0.82 + 0.018 * Math.sin(a * 3 + b * 1.7);
        const s = Math.sqrt(1 - lat * lat);
        return [Math.cos(a) * s * r, lat * r + 0.02 * Math.sin(a * 2 + b), Math.sin(a) * s * r];
      }
      const t = h() ** 0.72;
      const b = Math.floor(h() * bras);
      const large = 0.10 + 0.20 * (1 - t);
      const a = (b / bras) * TOUR + t * 3.5 + (h() + h() + h() - 1.5) * large * 1.5;
      const r = 0.96 + t * 0.78 + (h() + h() - 1) * large * 0.5;
      return [Math.cos(a) * r, (h() + h() - 1) * 0.10 * (1.2 - t), Math.sin(a) * r];
    },
    noyau: (k, n, h) => sphere(h, 0.1 + 0.5 * h()),
    anneau: (k, n, h) => {
      // Les étoiles brillantes des bras.
      const e = k % 60;
      const t = ((e * 0.618) % 1) ** 0.8;
      const a = ((e % bras) / bras) * TOUR + t * 3.5 + Math.sin(e * 7.3) * 0.16;
      const r = 0.96 + t * 0.78;
      const o = sphere(h, 0.03 * h());
      return [Math.cos(a) * r + o[0], Math.sin(e * 3.1) * 0.06 + o[1], Math.sin(a) * r + o[2]];
    },
    halo: (k, n, h) => sphere(h, 1.15 + h() * 1.0),
  });
}

/** Direction de sa chevelure. */
const QUEUE = norme([0.80, 0.58, -0.20]);

/** Les mini-jeux : une tête vive et une longue chevelure. */
function filante() {
  const [u, v] = reperes(QUEUE);
  // Une mèche part du bord de la tête et rejoint les autres.
  const meche = (a, t, r0, long, h) => {
    const r = r0 * Math.cos(Math.min(1, t * 1.05) * Math.PI * 0.5) ** 1.25 + 0.05 + 0.09 * t;
    const tour = a + t * 1.1;
    const f = 0.012 + 0.05 * t * t;
    return [0, 1, 2].map((q) => QUEUE[q] * (0.02 + t * long) + (u[q] * Math.cos(tour) + v[q] * Math.sin(tour)) * r
      + (h() - 0.5) * f - (q === 1 ? 0.22 * t * t : 0));
  };
  return construire(73, {
    coque: (k, n, h) => {
      const boule = Math.floor(n * 0.36);
      if (k < boule) return tissee(k, boule, h, 0.80, 24, 1.7);
      const meches = 44;
      const q = k - boule;
      const m = q % meches;
      const t = (Math.floor(q / meches) + 0.5) / ((n - boule) / meches);
      return meche((m / meches) * TOUR, t, 0.82, 1.75 + 0.75 * ((m * 0.618) % 1), h);
    },
    anneau: (k, n, h) => {
      // L'onde de choc, devant elle, bien de face.
      const arc = k % 3;
      const r = 1.10 + arc * 0.15;
      const ouvert = [0.98, 0.74, 0.46][arc];
      const a = Math.atan2(QUEUE[1], QUEUE[0]) + Math.PI + (((k / n) * 2 - 1) * ouvert);
      return [Math.cos(a) * r, Math.sin(a) * r, 0.05];
    },
    halo: (k, n, h) => {
      if (h() < 0.66) return meche(h() * TOUR, h(), 1.0 + h() * 0.3, 2.7, h);
      return sphere(h, 1.15 + h() * 0.9);
    },
  });
}

/** Les discussions : des points reliés. */
function constellation() {
  const h0 = alea(4242);
  const relier = (etoiles, voisins) => {
    const traits = new Map();
    etoiles.forEach((a, i) => {
      etoiles
        .map((b, j) => [Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), j])
        .filter(([, j]) => j !== i)
        .sort((x, y) => x[0] - y[0])
        .slice(0, voisins)
        .forEach(([, j]) => traits.set(`${Math.min(i, j)}-${Math.max(i, j)}`, [i, j]));
    });
    return [...traits.values()];
  };
  const etoiles = reparties(30).map((d) => {
    const r = 0.92 + h0() * 0.24;
    return norme(d.map((x) => x + (h0() - 0.5) * 0.34)).map((x) => x * r);
  });
  const traits = relier(etoiles, 3);
  const loin = Array.from({ length: 11 }, (_, i) => {
    const a = (i / 11) * TOUR + (h0() - 0.5) * 0.3;
    const r = 1.42 + h0() * 0.24;
    return [Math.cos(a) * r, (h0() - 0.5) * 0.42, Math.sin(a) * r];
  });
  return construire(79, {
    coque: (k, n, h) => {
      if (k < n * 0.60) {
        const [i, j] = traits[k % traits.length];
        const t = h();
        return etoiles[i].map((x, q) => melange(x, etoiles[j][q], t));
      }
      const i = k % etoiles.length;
      const gros = 0.035 + 0.035 * ((i * 0.618) % 1);
      const genre = h();
      const o = genre < 0.72 ? sphere(h, gros * h() ** 0.7) : [0, 0, 0];
      // Quatre branches fines pour les plus brillantes.
      if (genre >= 0.72) o[genre < 0.86 ? 0 : 1] = (h() * 2 - 1) * gros * 3.1;
      return etoiles[i].map((x, q) => x + o[q]);
    },
    noyau: (k, n, h) => sphere(h, 0.16 + 0.5 * h()),
    anneau: (k, n, h) => {
      const i = k % loin.length;
      if (k < n * 0.5) {
        const o = sphere(h, 0.04 * h());
        return loin[i].map((x, q) => x + o[q]);
      }
      // Des pointillés d'une étoile à la suivante.
      const t = (Math.floor(h() * 9) + 0.5 + (h() - 0.5) * 0.3) / 9;
      return loin[i].map((x, q) => melange(x, loin[(i + 1) % loin.length][q], t));
    },
    halo: (k, n, h) => sphere(h, 1.2 + h() * 1.3),
  });
}

/** Secrète : un disque noir et sa couronne. */
function eclipse() {
  const flamme = (a) => 0.16 + 0.20 * Math.max(0, Math.sin(a * 3 + 0.7)) ** 3 + 0.26 * Math.max(0, Math.sin(a * 5 + 2.1)) ** 6
    + 0.34 * Math.max(0, Math.cos(a - 2.4)) ** 12 + 0.30 * Math.max(0, Math.cos(a + 0.7)) ** 14;
  return construire(83, {
    coque: (k, n, h) => {
      const a = h() * TOUR;
      const q = k / n;
      if (q < 0.34) {
        const r = 1.0 + h() ** 2 * 0.03;
        return [Math.cos(a) * r, Math.sin(a) * r, -0.04 * h()];
      }
      // Des rayons fins, plus longs par endroits.
      const rayons = 150;
      const b = (Math.floor(h() * rayons) / rayons) * TOUR;
      const t = h() ** 1.7;
      const r = 1.01 + t * Math.min(0.66, flamme(b) * (0.6 + 0.8 * ((Math.floor(b * 24) * 0.618) % 1)) * 1.4);
      return [Math.cos(b) * r, Math.sin(b) * r, -0.05 - 0.12 * t];
    },
    noyau: (k, n, h) => {
      // Le dernier éclat avant le noir.
      const o = sphere(h, 0.10 * h() ** 1.8);
      const long = h() < 0.4 ? (h() * 2 - 1) * 0.30 : 0;
      return [0.72 + o[0] + long * 0.72, 0.70 + o[1] + long * 0.70, 0.02];
    },
    anneau: (k, n, h) => {
      const a = h() * TOUR;
      const lequel = k % 3;
      const r = [1.62, 1.66, 1.92][lequel] + (h() - 0.5) * 0.012;
      return [Math.cos(a) * r, Math.sin(a) * r, -0.3];
    },
    halo: (k, n, h) => {
      const a = h() * TOUR;
      const r = 1.05 + h() ** 1.6 * 1.3;
      return [Math.cos(a) * r, Math.sin(a) * r, -0.2 - h() * 0.4];
    },
  });
}

/** Secrète : un tapir. Symbolique. */
function tapir() {
  const tete = (y) => 0.88 * (1 + 0.12 * Math.max(0, -y));
  // La trompe descend devant, puis relève un peu le bout.
  const trompe = (t) => [-0.10 * t * t, -0.27 - 0.60 * Math.sin(t * 1.4), 0.82 + 0.26 * Math.sin(t * 2.5)];
  return construire(89, {
    coque: (k, n, h) => {
      const q = k / n;
      if (q < 0.56) {
        // Le poil : des mèches verticales.
        const meches = 58;
        const m = k % meches;
        const t = (Math.floor(k / meches) + h()) / ((n * 0.56) / meches);
        const y = Math.cos(Math.PI * (0.03 + 0.94 * t));
        const s = Math.sqrt(1 - y * y);
        const a = (m / meches) * TOUR + 0.05 * Math.sin(t * 9 + m);
        return [Math.cos(a) * s * tete(y) * 1.02, y * tete(y) * 0.94, Math.sin(a) * s * tete(y)];
      }
      if (q < 0.80) {
        // Quatre pattes courtes, avec leurs sabots.
        const p = k % 4;
        const a = h() * TOUR;
        const sabot = h() < 0.5;
        const t = sabot ? [1, 0.93, 0.80][Math.floor(h() * 3)] : h() * 0.8;
        const rayon = sabot ? 0.215 : 0.185;
        return [(p % 2 ? 0.50 : -0.50) + Math.cos(a) * rayon, -0.68 - t * 0.44, (p < 2 ? 0.36 : -0.36) + Math.sin(a) * rayon];
      }
      if (q < 0.97) {
        // La selle claire : des bandes autour du dos.
        const a = h() * TOUR;
        const z = -0.22 - 0.09 * Math.floor(h() * 5);
        const r = Math.sqrt(Math.max(0, 0.95 * 0.95 - z * z));
        return [Math.cos(a) * r, Math.sin(a) * r * 0.94, z];
      }
      // Une queue minuscule, très digne.
      const t = h();
      return [0.02, -0.10 + 0.18 * t, -0.90 - 0.24 * t];
    },
    noyau: (k, n, h) => sphere(h, 0.1 + 0.4 * h()),
    anneau: (k, n, h) => {
      const q = k / n;
      if (q < 0.56) {
        // La trompe : des bagues de plus en plus fines, un bout évasé.
        const bagues = 10;
        const b = k % bagues;
        const t = (b + 0.5) / bagues;
        const c = trompe(t);
        const a = (Math.floor(k / bagues) / ((n * 0.56) / bagues)) * TOUR;
        const r = melange(0.21, 0.115, t) * (b === bagues - 1 ? 1.35 : 1);
        const pente = 0.35 + t * 0.7;
        return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r * Math.cos(pente) * 0.6, c[2] + Math.sin(a) * r * Math.sin(pente)];
      }
      // Deux oreilles rondes, bordées de clair.
      const cote = k % 2 ? -1 : 1;
      const bord = q < 0.90;
      const a = h() * TOUR;
      const r = 0.27 * (bord ? [1, 0.93, 0.62][Math.floor(h() * 3)] : h() ** 0.5);
      const [x, y] = [Math.cos(a) * r * 0.80, Math.sin(a) * r * 1.10];
      const penche = -0.42 * cote;
      return [cote * 0.55 + x * Math.cos(penche) - y * Math.sin(penche), 0.90 + x * Math.sin(penche) + y * Math.cos(penche), 0.12];
    },
    halo: (k, n, h) => sphere(h, 1.25 + h() ** 2 * 1.0),
  });
}

/**
 * Allure de chaque forme.
 *   tourne  : vitesse de rotation [coque, noyau, anneau, halo] ; 0 = toujours de face
 *   balance : à la place, un lent va-et-vient (radians)
 *   bascule : penche la coque vers nous, pour la voir d'un peu plus haut
 *   incline : 1 = l'anneau garde son axe penché ; 0 = il reste droit
 *   roule   : tourne dans le plan de l'écran
 *   flux    : direction et force de l'ondulation des parties qui flottent
 *   net     : 1 = un objet dessiné, sans visage ni frémissement ; chaud : sa lueur est chaude
 */
const NORMALE = { tourne: [1, 1, 1, 1], balance: 0, bascule: 0, incline: 1, roule: 0, flux: [0, -1, 0, 0], petale: 1, net: 0, chaud: 0 };
const allure = (plus) => ({ ...NORMALE, ...plus });

export const ALLURES = {
  corolle: allure({ tourne: [0.45, 1, 0.45, 0.6], bascule: 0.40, incline: 0, petale: 0 }),
  chardon: allure({ tourne: [0, 1, 0, 1], balance: 0.16, incline: 0, petale: 0 }),
  lanterne: allure({ tourne: [0.6, 0.6, 0.6, 1.4], incline: 0, petale: 0, flux: [0, -1, 0, 0.07] }),
  meduse: allure({ tourne: [0.35, 1, 0.35, 0.5], incline: 0, petale: 0, flux: [0, -1, 0, 0.17] }),
  nebuleuse: allure({ tourne: [1.1, 1, 1.1, 1], bascule: 0.40, incline: 0, petale: 0.4 }),
  filante: allure({ tourne: [0, 1, 0, 0], balance: 0.07, incline: 0, petale: 0, flux: [...QUEUE, 0.15] }),
  constellation: allure({ tourne: [0.7, 0.4, 0.5, 1], petale: 0, incline: 0.7 }),
  eclipse: allure({ tourne: [0, 0, 0, 0], incline: 0, roule: 0.055, petale: 0 }),
  tapir: allure({ tourne: [0, 1, 0, 1], balance: 0.09, incline: 0, petale: 0 }),
};
/** Les objets de ses souvenirs s'ajoutent ici (voir objets.js) : { points, allure }. */
const inscrites = new Map();
export const allureDe = (nom) => {
  const i = inscrites.get(nom);
  if (i) return (i.lue ??= allure(i.allure()));
  return ALLURES[nom] ?? NORMALE;
};

const GENERATEURS = {
  etincelle, cocon, cristal, graine,
  corolle, chardon, lanterne, meduse, nebuleuse, filante, constellation, eclipse, tapir,
};
export const NOMS_FORMES = Object.keys(GENERATEURS);
const pretes = new Map();

export function forme(nom) {
  if (!pretes.has(nom)) pretes.set(nom, (inscrites.get(nom)?.points ?? GENERATEURS[nom] ?? etincelle)());
  return pretes.get(nom);
}

/** Ajoute une forme : une fonction qui place les points, une autre qui donne son allure. */
export function inscrireForme(nom, points, allureVoulue) {
  inscrites.set(nom, { points, allure: allureVoulue });
  pretes.delete(nom);
}
export const formeTapir = tapir;

// Les objets de ses souvenirs. Quand elle se souvient, elle ferme les yeux et ses particules dessinent la chose.
// Chaque objet est une liste de traits, plus une lueur chaude : là où il y a quelqu'un.
import { construire, inscrireForme, formeTapir } from './formes.js';

const TOUR = Math.PI * 2;
const { cos, sin, PI } = Math;

/* ------------------------------- Traits ------------------------------- */
// Un trait : { l: longueur, f: (t de 0 à 1) => [x, y, z] }

const vers = (a, b, t) => [0, 1, 2].map((i) => (a[i] || 0) + ((b[i] || 0) - (a[i] || 0)) * t);
const ecart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], (a[2] || 0) - (b[2] || 0));
const ligne = (...p) => p.slice(1).map((b, i) => ({ l: ecart(p[i], b), f: (t) => vers(p[i], b, t) }));
const boucle = (...p) => ligne(...p, p[0]);
const rect = (x, y, w, h, z = 0) => boucle([x - w, y - h, z], [x + w, y - h, z], [x + w, y + h, z], [x - w, y + h, z]);
const courbe = (l, f) => [{ l, f }];
/** Arc d'ellipse, de face ou posé à plat. */
const arc = (x, y, rx, ry = rx, { z = 0, plat = false, de = 0, a = TOUR } = {}) => courbe(Math.abs(a - de) * (rx + ry) / 2, (t) => {
  const q = de + (a - de) * t;
  return plat ? [x + cos(q) * rx, y, z + sin(q) * ry] : [x + cos(q) * rx, y + sin(q) * ry, z];
});
const arrondi = (x, y, w, h, r, z = 0) => [
  ...ligne([x - w + r, y - h, z], [x + w - r, y - h, z]), ...ligne([x + w, y - h + r, z], [x + w, y + h - r, z]),
  ...ligne([x + w - r, y + h, z], [x - w + r, y + h, z]), ...ligne([x - w, y + h - r, z], [x - w, y - h + r, z]),
  ...[[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].flatMap(([a, b, q]) => arc(x + a * (w - r), y + b * (h - r), r, r, { z, de: q * PI / 2, a: (q + 1) * PI / 2 })),
];
/** Une boîte : ses douze arêtes. */
const boite = (x, y, z, w, h, p) => [...rect(x, y, w, h, z - p), ...rect(x, y, w, h, z + p),
  ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([a, b]) => ligne([x + a * w, y + b * h, z - p], [x + a * w, y + b * h, z + p]))];
/** Plus ou moins de lumière sur certains traits. */
const fort = (k, traits) => traits.map((t) => ({ ...t, l: t.l * k }));
const deplacer = (traits, g) => traits.map(({ l, f }) => ({ l, f: (t) => g(f(t)) }));
const tourne = (a, axe = 'y') => (p) => {
  const [x, y, z = 0] = p;
  if (axe === 'y') return [x * cos(a) + z * sin(a), y, z * cos(a) - x * sin(a)];
  if (axe === 'x') return [x, y * cos(a) - z * sin(a), y * sin(a) + z * cos(a)];
  return [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a), z];
};
/** Un tuyau autour d'une courbe : quelques fils dans la longueur, quelques bagues. */
const tuyau = (l, centre, rayon, { fils = 6, bagues = 8 } = {}) => {
  const point = (t, a) => {
    const [c, d] = [centre(t), centre(Math.min(1, t + 0.01))];
    const e = t > 0.99 ? centre(t - 0.01) : c;
    const dir = [0, 1, 2].map((i) => (t > 0.99 ? c[i] - e[i] : d[i] - c[i]));
    const n = Math.hypot(...dir) || 1;
    const u = [-dir[1] / n, dir[0] / n, 0];
    const m = Math.hypot(...u) || 1;
    const r = typeof rayon === 'function' ? rayon(t) : rayon;
    return [c[0] + (u[0] / m) * cos(a) * r, c[1] + (u[1] / m) * cos(a) * r, c[2] + sin(a) * r];
  };
  return [
    ...Array.from({ length: fils }, (_, i) => ({ l, f: (t) => point(t, (i / fils) * TOUR) })),
    ...Array.from({ length: bagues }, (_, i) => ({ l: TOUR * 0.12, f: (t) => point(bagues > 1 ? i / (bagues - 1) : 0.5, t * TOUR) })),
  ];
};

/** Répartit les particules le long des traits. */
function suivre(traits, flou = 0.008) {
  const debuts = [];
  let total = 0;
  for (const t of traits) {
    debuts.push(total);
    total += t.l;
  }
  return (k, n, h) => {
    const q = ((k + h()) / n) * total;
    let a = 0;
    let b = traits.length - 1;
    while (a < b) {
      const m = (a + b + 1) >> 1;
      if (debuts[m] <= q) a = m;
      else b = m - 1;
    }
    const p = traits[a].f(Math.min(1, (q - debuts[a]) / traits[a].l));
    return [p[0] + (h() - 0.5) * flou, p[1] + (h() - 0.5) * flou, (p[2] || 0) + (h() - 0.5) * flou];
  };
}

/* ------------------------------- Lueurs ------------------------------- */

const dansDisque = (x, y, r, z = 0) => (h) => {
  const a = h() * TOUR;
  const q = r * h() ** 0.5;
  return [x + cos(a) * q, y + sin(a) * q, z];
};
const dansRect = (x, y, w, h2, z = 0) => (h) => [x + (h() * 2 - 1) * w, y + (h() * 2 - 1) * h2, z];
/** Remplit une zone, et déborde un peu autour. */
const lueur = (zone, { flou = 0.10, bord = 0.3 } = {}) => (k, n, h) => {
  const p = zone(h);
  if (k > n * bord) return p;
  const a = h() * TOUR;
  const r = flou * h() ** 0.6 * 2;
  return [p[0] + cos(a) * r, p[1] + sin(a) * r, (p[2] || 0) + 0.02];
};
const melee = (...zones) => (h) => zones[Math.floor(h() * zones.length)](h);
const poussiere = (k, n, h) => {
  const a = h() * TOUR;
  const r = 1.15 + h() * 1.0;
  return [cos(a) * r, sin(a) * r * 0.95, (h() - 0.5) * 1.6];
};

/* ------------------------------- Objets ------------------------------- */

const FENETRES = [];
for (let c = 0; c < 4; c++) for (let r = 0; r < 5; r++) FENETRES.push([-0.66 + c * 0.44, 0.84 - r * 0.42]);
const ALLUMEE = FENETRES[11];

function facade(allumee) {
  const vitre = ([x, y]) => [...rect(x, y, 0.13, 0.145, 0.27), ...fort(0.6, ligne([x, y - 0.145, 0.27], [x, y + 0.145, 0.27]))];
  return {
    traits: [
      ...boite(0, 0, 0, 0.94, 1.12, 0.26), ...FENETRES.flatMap((f) => fort(f === ALLUMEE && allumee ? 2 : 0.62, vitre(f))),
      ...ligne([-1.0, 1.12, 0.30], [1.0, 1.12, 0.30]), ...rect(0.0, -1.0, 0.12, 0.12, 0.27),
    ],
    details: [...ligne([-1.7, -1.13, 0.4], [1.7, -1.13, 0.4]), ...ligne([0.55, 1.12, 0], [0.55, 1.42, 0]), ...ligne([0.45, 1.36, 0], [0.65, 1.36, 0]), ...ligne([0.48, 1.29, 0], [0.62, 1.29, 0])],
    lueur: allumee ? lueur(dansRect(...ALLUMEE, 0.125, 0.14, 0.27), { bord: 0.24, flou: 0.16 }) : lueur(dansDisque(-1.15, 1.02, 0.17), { bord: 0.3 }),
  };
}

/** Un tapir, de profil, comme sur la tasse. */
const PROFIL_TAPIR = [[-0.36, -0.05], [-0.33, 0.04], [-0.25, 0.09], [-0.20, 0.17], [-0.13, 0.12], [0.02, 0.15], [0.18, 0.13], [0.27, 0.04],
  [0.28, -0.07], [0.27, -0.21], [0.20, -0.21], [0.18, -0.09], [0.04, -0.10], [-0.05, -0.09], [-0.07, -0.21], [-0.14, -0.21], [-0.15, -0.06], [-0.24, -0.02], [-0.30, -0.08]];

function tasse() {
  const rayon = (y) => 0.60 - 0.17 * ((0.38 - y) / 0.95) ** 1.6;
  const sur = ([x, y]) => {
    const yy = y - 0.06;
    const r = rayon(yy) + 0.012;
    return [sin(x / r) * r, yy, cos(x / r) * r];
  };
  const anse = (e) => courbe(1.2, (t) => {
    const a = -1.35 + t * 2.7;
    return [0.50 + cos(a) * (0.32 + e), -0.06 + sin(a) * (0.30 + e), 0];
  });
  return {
    traits: [
      ...fort(1.6, arc(0, 0.38, 0.60, 0.60, { plat: true })), ...arc(0, 0.34, 0.585, 0.585, { plat: true }), ...arc(0, -0.57, 0.43, 0.43, { plat: true }),
      ...Array.from({ length: 22 }, (_, i) => courbe(0.42, (t) => {
        const a = (i / 22) * TOUR;
        const y = 0.38 - t * 0.95;
        return [cos(a) * rayon(y), y, sin(a) * rayon(y)];
      })).flat(),
      ...fort(1.3, anse(0.05)), ...anse(-0.03),
      ...fort(1.2, arc(0, -0.60, 0.92, 0.92, { plat: true })), ...arc(0, -0.63, 0.56, 0.56, { plat: true }), ...fort(0.6, arc(0, -0.62, 0.86, 0.86, { plat: true })),
    ],
    // Le tapir, et le bord de la table, bien trop près.
    details: [...fort(2.6, ligne(...PROFIL_TAPIR.map(sur), sur(PROFIL_TAPIR[0]))), ...fort(1.1, ligne([-1.8, -0.70, 0.30], [1.8, -0.70, 0.30])), ...fort(0.7, ligne([-1.8, -0.78, 0.30], [1.8, -0.78, 0.30]))],
    lueur: lueur((h) => { const p = dansDisque(0, 0, 0.56)(h); return [p[0], 0.33, p[1]]; }, { bord: 0.12 }),
    air: (k, n, h) => {
      if (k > n * 0.45) return poussiere(k, n, h);
      const t = h();
      return [(k % 3 - 1) * 0.22 + sin(t * 5 + (k % 3) * 2) * 0.09 * (0.4 + t), 0.48 + t * 0.85, (h() - 0.5) * 0.1];
    },
    allure: { bascule: 0.34, flux: [0, 1, 0, 0.10] },
  };
}

const VITRE_GOUTTES = [[-0.62, 0.55, 0.5], [-0.35, 0.15, 0.7], [-0.18, 0.72, 0.3], [0.22, 0.42, 0.9], [0.46, 0.78, 0.35], [0.62, 0.05, 0.55], [-0.55, -0.35, 0.4], [0.32, -0.5, 0.35], [-0.12, -0.62, 0.25], [0.68, -0.6, 0.2]];
function vitre() {
  return {
    traits: [
      ...boite(0, 0, 0, 0.86, 1.06, 0.05), ...rect(0, 0, 0.79, 0.99, 0.02), ...fort(1.3, ligne([0, -1.0, 0.02], [0, 1.0, 0.02])), ...fort(1.3, ligne([-0.8, 0.12, 0.02], [0.8, 0.12, 0.02])),
      ...VITRE_GOUTTES.flatMap(([x, y, l]) => [...fort(1.4, arc(x, y, 0.040, 0.052, { z: 0.08 })), ...fort(0.8, courbe(l * 0.8, (t) => [x + sin(t * 9 + x * 9) * 0.012, y + 0.05 + t * l * 0.6, 0.06]))]),
      ...ligne([-1.02, -1.10, 0.18], [1.02, -1.10, 0.18]), ...ligne([-1.02, -1.10, -0.05], [-1.02, -1.10, 0.18]), ...ligne([1.02, -1.10, -0.05], [1.02, -1.10, 0.18]),
    ],
    // Un téléphone, collé contre le verre.
    details: [...fort(1.5, deplacer(arrondi(0, 0, 0.13, 0.25, 0.04, 0.16), (p) => { const q = tourne(-0.18, 'z')(p); return [q[0] - 0.42, q[1] - 0.68, q[2]]; }))],
    lueur: lueur(melee(dansDisque(0.42, 0.62, 0.15, -0.3), dansDisque(-0.42, -0.66, 0.10, 0.16)), { bord: 0.4, flou: 0.16 }),
    air: (k, n, h) => {
      const x = ((k * 0.618) % 1) * 3.4 - 1.7;
      const y = ((k * 0.377) % 1) * 2.8 - 1.3;
      return [x - h() * 0.03, y + h() * 0.17, -0.5 - h() * 0.5];
    },
  };
}

function flocon() {
  const branche = (a) => deplacer([
    ...fort(1.5, ligne([0.14, 0, 0], [1.08, 0, 0])),
    ...[[0.38, 0.22], [0.60, 0.30], [0.82, 0.18]].flatMap(([x, l]) => [1, -1].flatMap((s) => ligne([x, 0, 0], [x + l * 0.62, s * l * 0.78, 0.03 * s]))),
    ...boucle([1.08, 0, 0], [1.13, 0.05, 0], [1.18, 0, 0], [1.13, -0.05, 0]),
  ], tourne(a, 'z'));
  return {
    traits: [...Array.from({ length: 6 }, (_, i) => branche((i / 6) * TOUR + PI / 6)).flat(),
      ...boucle(...Array.from({ length: 6 }, (_, i) => [cos((i / 6) * TOUR) * 0.30, sin((i / 6) * TOUR) * 0.30, 0]))],
    details: Array.from({ length: 7 }, (_, i) => {
      const [x, y, r] = [[-1.35, 0.7, 0.10], [1.30, 0.95, 0.08], [1.45, -0.35, 0.12], [-1.45, -0.55, 0.09], [0.75, -1.25, 0.07], [-0.75, 1.30, 0.07], [-0.55, -1.30, 0.08]][i];
      return [0, 1, 2].flatMap((q) => ligne([x - cos(q * PI / 3) * r, y - sin(q * PI / 3) * r, 0.1], [x + cos(q * PI / 3) * r, y + sin(q * PI / 3) * r, 0.1]));
    }).flat(),
    lueur: lueur(dansDisque(0, 0, 0.12), { bord: 0.6, flou: 0.2 }),
    chaud: 0.75,
    allure: { balance: 0.5 },
  };
}

/** Des notes sifflées. La dernière manque, ou répond. */
function notes(quatrieme) {
  const places = [[-1.02, 0.10], [-0.36, 0.52], [0.30, -0.20], [1.0, 0.24]];
  const fil = (de, a, l) => courbe(l, (t) => {
    const [x0, y0] = de;
    const [x1, y1] = a;
    return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * (0.5 - 0.5 * cos(t * PI)) + sin(t * TOUR * 3) * 0.035, sin(t * PI) * 0.14];
  });
  const [a, b, c, d] = places;
  const bulle = ([x, y], r) => [...fort(1.5, arc(x, y, r)), ...arc(x, y, r, r * 0.32, { plat: true }), ...fort(0.8, arc(x, y, r * 0.34, r))];
  return {
    traits: [...bulle(a, 0.22), ...bulle(b, 0.22), ...bulle(c, 0.22), ...fort(1.4, fil(a, b, 0.9)), ...fort(1.4, fil(b, c, 1.1)),
      ...(quatrieme ? [...bulle(d, 0.30), ...fort(1.4, fil(c, d, 0.9)), ...Array.from({ length: 10 }, (_, i) => ligne([d[0] + cos(i * TOUR / 10) * 0.38, d[1] + sin(i * TOUR / 10) * 0.38, 0], [d[0] + cos(i * TOUR / 10) * 0.50, d[1] + sin(i * TOUR / 10) * 0.50, 0])).flat()]
        : Array.from({ length: 14 }, (_, i) => fort(0.8, arc(d[0], d[1], 0.24, 0.24, { de: (i / 14) * TOUR, a: ((i + 0.5) / 14) * TOUR }))).flat())],
    details: Array.from({ length: 5 }, (_, i) => fort(0.7, ligne([-1.5, 0.62 - i * 0.22, -0.35], [1.5, 0.62 - i * 0.22, -0.35]))).flat(),
    lueur: lueur(quatrieme ? dansDisque(...d, 0.15) : melee(dansDisque(...a, 0.09), dansDisque(...b, 0.09), dansDisque(...c, 0.09)), { bord: 0.35 }),
  };
}

function combine() {
  const centre = (t) => [-0.70 + 1.40 * t, 0.30 + 0.20 * (1 - (2 * t - 1) ** 4), 0];
  const coupe = (x) => [
    ...[[0.26, 0.19], [0.18, 0.27], [0.08, 0.30], [-0.03, 0.31]].flatMap(([y, r], i) => fort(i === 3 ? 1.5 : 1, arc(x, y, r, r, { plat: true }))),
    ...Array.from({ length: 12 }, (_, i) => ligne([x + cos(i / 12 * TOUR) * 0.27, 0.18, sin(i / 12 * TOUR) * 0.27], [x + cos(i / 12 * TOUR) * 0.31, -0.03, sin(i / 12 * TOUR) * 0.31])).flat(),
    ...fort(1.3, arc(x, -0.08, 0.24, 0.24, { plat: true })), ...arc(x, -0.08, 0.13, 0.13, { plat: true }),
  ];
  const pencher = tourne(0.28, 'z');
  return {
    traits: deplacer([...tuyau(1.9, centre, (t) => 0.125 + 0.035 * (t * 2 - 1) ** 4, { fils: 9, bagues: 9 }), ...coupe(-0.74), ...coupe(0.74)], (p) => { const q = pencher(p); return [q[0], q[1] + 0.12, q[2]]; }),
    // Le fil en spirale.
    details: courbe(7, (t) => {
      const [x, y] = [-0.72 - 0.10 * sin(t * PI), -0.22 - 0.95 * t];
      return [x + 0.5 * t * t * 1.5 + cos(t * TOUR * 15) * 0.085, y + 0.25 * t * t, sin(t * TOUR * 15) * 0.085];
    }),
    lueur: lueur((h) => { const p = dansDisque(0, 0, 0.17)(h); const q = pencher([-0.74 + p[0], -0.09, p[1]]); return [q[0], q[1] + 0.12, q[2]]; }, { bord: 0.35 }),
    allure: { bascule: 0.12 },
  };
}

const LUNE = (x, y, r, z = 0) => [...arc(x, y, r, r, { z, de: 0.75, a: 5.2 }), ...courbe(r * 2.6, (t) => {
  const [a, b] = [0.75, 5.2 - TOUR];
  const q = a + (b - a) * t;
  return [x + r * 0.50 + cos(PI - q * 1.0 + PI) * -r * 0.62 - r * 0.42, y + sin(q) * r * 0.98, z];
})];

function carte() {
  const pose = (p) => { const q = tourne(0.13, 'z')(p); return [q[0], q[1], q[2]]; };
  return {
    traits: deplacer([
      ...fort(1.5, arrondi(0, 0, 1.12, 0.70, 0.12, 0.03)), ...arrondi(0, 0, 1.12, 0.70, 0.12, -0.03), ...fort(0.7, arrondi(0, 0, 1.03, 0.61, 0.08, 0.03)),
      ...[[0.34, 0.62], [0.14, 0.50], [-0.18, 0.60], [-0.34, 0.36]].flatMap(([y, w], i) => fort(i < 2 ? 2 : 1, ligne([-0.16, y, 0.03], [-0.16 + w * 1.6, y, 0.03]))),
    ], pose),
    details: deplacer([...fort(1.6, arc(-0.60, 0.04, 0.27, 0.27, { z: 0.03, de: 1.05, a: 5.23 })), ...fort(1.6, arc(-0.44, 0.04, 0.235, 0.235, { z: 0.03, de: 1.57, a: 4.71 }))], pose),
    lueur: (k, n, h) => {
      // Un croissant : le disque moins un disque.
      let p;
      do p = dansDisque(-0.60, 0.04, 0.27, 0.03)(h); while (Math.hypot(p[0] + 0.44, p[1] - 0.04) < 0.24);
      return pose(k < n * 0.25 ? [p[0] + (h() - 0.5) * 0.2, p[1] + (h() - 0.5) * 0.2, 0.05] : p);
    },
    allure: { balance: 0.42 },
  };
}

function mouton() {
  const bete = (x, y, s, z) => {
    const bosses = 13;
    const toison = courbe(6 * s, (t) => {
      const a = t * TOUR;
      const r = 0.80 + 0.10 * Math.abs(sin(a * bosses / 2));
      return [x + cos(a) * r * s * 1.05, y + sin(a) * r * s * 0.88, z];
    });
    const boucles = Array.from({ length: 9 }, (_, i) => {
      const a = (i / 9) * TOUR + 0.3;
      return courbe(0.5 * s, (t) => [x + cos(a) * 0.62 * s + cos(t * 5) * 0.09 * s * (1 - t * 0.5), y + sin(a) * 0.52 * s + sin(t * 5) * 0.09 * s * (1 - t * 0.5), z + 0.04]);
    }).flat();
    const yeux = [-1, 1].flatMap((c) => [...fort(2, arc(x + c * 0.15 * s, y + 0.06 * s, 0.115 * s, 0.13 * s, { z: z + 0.16 })), ...fort(2.4, arc(x + c * 0.15 * s, y + 0.05 * s, 0.045 * s, 0.05 * s, { z: z + 0.17 }))]);
    return [
      ...fort(1.5, toison), ...boucles, ...fort(1.3, arc(x, y - 0.04 * s, 0.36 * s, 0.43 * s, { z: z + 0.14 })), ...yeux,
      ...[-1, 1].flatMap((c) => arc(x + c * 0.46 * s, y + 0.12 * s, 0.13 * s, 0.07 * s, { z: z + 0.10 })),
      ...ligne([x - 0.07 * s, y - 0.24 * s, z + 0.17], [x, y - 0.29 * s, z + 0.17], [x + 0.07 * s, y - 0.24 * s, z + 0.17]),
      ...[-0.38, -0.26, 0.26, 0.38].flatMap((dx) => ligne([x + dx * s, y - 0.80 * s, z], [x + dx * s, y - 1.12 * s, z])),
    ];
  };
  return {
    traits: [...bete(0, 0.02, 0.92, 0.1), ...fort(0.75, bete(-1.22, 0.10, 0.42, -0.6)), ...fort(0.75, bete(1.22, 0.10, 0.42, -0.6))],
    details: [...ligne([-1.8, -1.03, 0.1], [1.8, -1.03, 0.1]), ...[-1.5, -0.8, 0.7, 1.45].flatMap((x) => [-0.05, 0, 0.05].flatMap((d) => ligne([x, -1.03, 0.1], [x + d * 1.4, -0.90, 0.1])))],
    lueur: lueur(melee(...[-1, 1].map((c) => dansDisque(c * 0.138, 0.066, 0.036, 0.29))), { bord: 0.5, flou: 0.16 }),
    allure: { balance: 0.12 },
  };
}

function onde() {
  const barres = 57;
  const hauteur = (i) => {
    const x = i / (barres - 1);
    const parle = x < 0.27 ? sin((x / 0.27) * PI) : x > 0.80 ? sin(((x - 0.80) / 0.20) * PI) : 0;
    return 0.022 + 0.72 * parle * (0.35 + 0.65 * Math.abs(sin(i * 1.9) * cos(i * 0.73)));
  };
  return {
    traits: [...Array.from({ length: barres }, (_, i) => {
      const x = -1.38 + (i / (barres - 1)) * 2.76;
      const y = hauteur(i);
      return fort(1.5, ligne([x, -y, 0], [x, y, 0]));
    }).flat(), ...ligne([-1.45, 0, 0], [1.45, 0, 0])],
    // Le silence, mesuré.
    details: [...Array.from({ length: 8 }, (_, i) => fort(1.2, ligne([-0.60 + i * 0.196, -0.20, 0], [-0.60 + i * 0.196, i % 7 ? -0.27 : -0.36, 0]))).flat(), ...fort(0.7, ligne([-0.60, -0.20, 0], [0.77, -0.20, 0])),
      ...arrondi(0, 0, 1.56, 0.98, 0.2, -0.12)],
    lueur: lueur((h) => [-0.60 + h() * 1.37, (h() - 0.5) * 0.02, 0.02], { bord: 0.35, flou: 0.09 }),
    allure: { balance: 0.34 },
  };
}

/** Une écriture à la main : une ligne qui ondule, avec des blancs entre les mots. */
const ecriture = (x, y, l, graine, z = 0.02) => {
  const traits = [];
  let q = 0;
  for (let i = 0; q < l - 0.06; i++) {
    const mot = Math.min(l - q, 0.14 + 0.22 * ((graine * 0.37 + i * 0.618) % 1));
    const d = q;
    traits.push(...courbe(mot * 2.2, (t) => [x + d + mot * t + sin(t * mot * 70) * 0.018, y + sin(t * mot * 62 + graine) * 0.042 * (0.6 + 0.4 * sin(t * mot * 23 + graine)), z]));
    q += mot + 0.07;
  }
  return traits;
};

function liste() {
  const pose = tourne(-0.09, 'z');
  const dents = Array.from({ length: 15 }, (_, i) => [-0.72 + (i / 14) * 1.44, -1.10 + (i % 2) * 0.07, 0]);
  const lignes = [0.52, 0.10, -0.32];
  return {
    traits: deplacer([
      ...fort(1.4, ligne([-0.72, -1.10, 0], [-0.72, 1.05, 0], [0.72, 1.05, 0], [0.72, -1.10, 0])), ...fort(1.4, ligne(...dents)),
      ...lignes.flatMap((y, i) => [...fort(1.5, rect(-0.48, y, 0.075, 0.075, 0.02)), ...fort(1.8, ecriture(-0.27, y, [0.55, 0.42, 0.72][i], i + 2))]),
    ], pose),
    details: deplacer([...fort(2, ligne([-0.53, 0.52, 0.03], [-0.48, 0.45, 0.03], [-0.36, 0.63, 0.03])), ...fort(1.4, ligne([-0.27, -0.44, 0.02], [0.45, -0.42, 0.02])), ...fort(0.6, [0.80, -0.62, -0.84].flatMap((y) => ligne([-0.56, y, 0], [0.56, y, 0])))], pose),
    lueur: (k, n, h) => pose(lueur(dansRect(0.09, -0.32, 0.40, 0.05, 0.03), { bord: 0.45, flou: 0.12 })(k, n, h)),
    allure: { balance: 0.38 },
  };
}

function regle() {
  const pose = tourne(0.07, 'z');
  return {
    traits: deplacer([
      ...fort(1.4, ligne([-0.98, 0.78, 0], [0.98, 0.78, 0], [0.98, -0.52, 0], [0.70, -0.80, 0], [-0.98, -0.80, 0], [-0.98, 0.78, 0])), ...ligne([0.98, -0.52, 0], [0.72, -0.50, 0.10], [0.70, -0.80, 0]),
      ...fort(2.1, ecriture(-0.72, 0.18, 1.42, 1)), ...fort(2.1, ecriture(-0.72, -0.14, 1.1, 5)),
      ...fort(0.5, [0.44, -0.40].flatMap((y) => ligne([-0.80, y, 0], [0.80, y, 0]))),
    ], pose),
    details: deplacer([...fort(1.6, deplacer(rect(0, 0, 0.26, 0.085, 0.05), (p) => { const q = tourne(-0.12, 'z')(p); return [q[0], q[1] + 0.80, q[2]]; })), ...fort(1.8, ligne([-0.70, -0.27, 0.02], [0.36, -0.25, 0.02])), ...fort(1.8, ligne([-0.66, -0.33, 0.02], [0.30, -0.31, 0.02]))], pose),
    lueur: (k, n, h) => pose(lueur(dansRect(0, 0.02, 0.72, 0.26, 0.02), { bord: 0.4, flou: 0.14 })(k, n, h)),
    chaud: 0.85,
    allure: { balance: 0.36 },
  };
}

/** Des lettres en tube de néon. Seulement celles dont elle a besoin. */
const LETTRES = {
  V: [[[0, 1], [0.5, 0], [1, 1]]], E: [[[1, 1], [0, 1], [0, 0], [1, 0]], [[0, 0.52], [0.8, 0.52]]], I: [[[0.5, 1], [0.5, 0]]], L: [[[0, 1], [0, 0], [1, 0]]],
};
const enTubes = (mot, large, haut) => {
  const pas = large / mot.length;
  return [...mot].flatMap((c, i) => LETTRES[c].map((t) => t.map(([x, y]) => [-large / 2 + pas * (i + 0.17 + x * 0.66), (y - 0.5) * haut, 0.12])));
};
const CADRE = [
  ...fort(1.2, arrondi(0, 0, 1.36, 0.52, 0.16, 0.04)), ...arrondi(0, 0, 1.36, 0.52, 0.16, -0.10), ...fort(0.8, arrondi(0, 0, 1.27, 0.43, 0.11, 0.04)),
  ...ligne([-0.8, 0.52, -0.03], [-0.8, 1.02, -0.3]), ...ligne([0.8, 0.52, -0.03], [0.8, 1.02, -0.3]), ...fort(0.8, ligne([-1.7, 1.02, -0.3], [1.7, 1.02, -0.3])),
];
function enseigne() {
  const tubes = enTubes('VEILLE', 2.32, 0.52).flatMap((p) => ligne(...p));
  const eclaire = suivre(tubes, 0.03);
  return {
    traits: [...CADRE, ...fort(2.6, tubes)],
    details: [
      // Un mur de briques, à peine.
      ...fort(0.45, [-0.72, -0.94, -1.16].flatMap((y, r) => [...ligne([-1.6, y, -0.2], [1.6, y, -0.2]), ...Array.from({ length: 6 }, (_, i) => ligne([-1.35 + i * 0.5 + (r % 2) * 0.25, y, -0.2], [-1.35 + i * 0.5 + (r % 2) * 0.25, y - 0.22, -0.2])).flat()])),
      ...fort(1.6, tubes),
    ],
    lueur: (k, n, h) => { const p = eclaire(k, n, h); return k % 3 ? p : [p[0] + (h() - 0.5) * 0.16, p[1] + (h() - 0.5) * 0.16, p[2]]; },
    chaud: 0,
    allure: { balance: 0.30 },
  };
}

function horloge() {
  const aiguille = (degres, l, e) => {
    const a = (degres * PI) / 180;
    const [x, y] = [sin(a), cos(a)];
    return [...ligne([-x * 0.12 - y * e, -y * 0.12 + x * e, 0.09], [x * l, y * l, 0.09]), ...ligne([-x * 0.12 + y * e, -y * 0.12 - x * e, 0.09], [x * l, y * l, 0.09]), ...ligne([-x * 0.12, -y * 0.12, 0.09], [x * l, y * l, 0.09])];
  };
  return {
    traits: [
      ...fort(1.5, arc(0, 0, 1.12, 1.12, { z: 0.06 })), ...arc(0, 0, 1.12, 1.12, { z: -0.10 }), ...fort(0.7, arc(0, 0, 1.02, 1.02, { z: 0.06 })),
      ...Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * TOUR; const r = i % 3 ? 0.88 : 0.80; return fort(i % 3 ? 1.2 : 2.2, ligne([sin(a) * r, cos(a) * r, 0.05], [sin(a) * 0.97, cos(a) * 0.97, 0.05])); }).flat(),
      // Trois heures douze.
      ...fort(3, aiguille(96, 0.52, 0.045)), ...fort(2.4, aiguille(72, 0.80, 0.03)), ...fort(2, arc(0, 0, 0.07, 0.07, { z: 0.10 })),
    ],
    details: Array.from({ length: 60 }, (_, i) => { const a = (i / 60) * TOUR; return arc(sin(a) * 0.945, cos(a) * 0.945, 0.008, 0.008, { z: 0.05 }); }).flat(),
    // Le quart d'heure où tout se joue.
    lueur: (k, n, h) => { const a = ((72 + 24 * h()) * PI) / 180; const r = 0.12 + 0.62 * h() ** 0.6; return [sin(a) * r, cos(a) * r, 0.04]; },
    allure: { balance: 0.36 },
  };
}

function escalier(marche) {
  const n = 9;
  const [dx, dy, p] = [0.25, 0.225, 0.42];
  const coin = (i) => [-1.15 + i * dx, -1.05 + i * dy];
  const marches = Array.from({ length: n }, (_, i) => {
    const [x, y] = coin(i);
    return [-p, p].flatMap((z) => ligne([x, y, z], [x, y + dy, z], [x + dx, y + dy, z])).concat(ligne([x, y + dy, -p], [x, y + dy, p]), fort(0.7, ligne([x + dx, y + dy, -p], [x + dx, y + dy, p])));
  }).flat();
  const [fx, fy] = coin(n);
  const [mx, my] = [coin(marche)[0] + dx * 0.55, coin(marche)[1] + dy];
  return {
    traits: [...fort(1.2, marches), ...ligne([fx, fy, -p], [fx + 0.35, fy, -p]), ...ligne([fx, fy, p], [fx + 0.35, fy, p]),
      ...[0, 2, 4, 6, 8].flatMap((i) => { const [x, y] = coin(i); return fort(0.7, ligne([x + dx / 2, y + dy, p], [x + dx / 2, y + dy + 0.42, p])); }),
      ...ligne([coin(0)[0] + dx / 2, coin(0)[1] + dy + 0.42, p], [coin(8)[0] + dx / 2, coin(8)[1] + dy + 0.42, p])],
    details: [...fort(1.4, rect(fx + 0.20, fy + 0.37, 0.15, 0.37, -p)), ...fort(0.8, ligne([-1.7, -1.05, 0], [-1.15, -1.05, 0]))],
    // Quelqu'un est assis là.
    lueur: lueur(melee(dansDisque(mx, my + 0.09, 0.085, 0.02), dansDisque(mx - 0.01, my + 0.23, 0.05, 0.02)), { bord: 0.45, flou: 0.20 }),
    allure: { balance: 0.42, bascule: 0.10 },
  };
}

function oreiller() {
  const forme = (e, s) => courbe(5 * s, (t) => {
    const a = t * TOUR;
    const [c, d] = [cos(a), sin(a)];
    const coin = 1 + 0.13 * (2 * Math.abs(c * d)) ** 3;
    return [Math.sign(c) * Math.abs(c) ** 0.62 * 1.12 * s * coin, Math.sign(d) * Math.abs(d) ** 0.62 * 0.72 * s * coin - 0.12, e];
  });
  const pli = (a, l) => courbe(l, (t) => [cos(a) * (1.02 - t * l) * 1.1, sin(a) * (0.98 - t * l) * 0.66 - 0.12, 0.12 + 0.22 * t]);
  const tel = (p) => { const q = tourne(0.42, 'z')(p); return [q[0] + 0.30, q[1] - 0.06, q[2]]; };
  return {
    traits: [...fort(1.4, forme(0, 1)), ...forme(0.20, 0.88), ...fort(0.7, forme(0.30, 0.70)), ...fort(0.8, forme(-0.12, 0.96)), ...[0.55, 0.75, 2.4, 2.6, 3.7, 3.9, 5.5, 5.7].flatMap((a) => fort(1.2, pli(a, 0.42)))],
    details: deplacer([...fort(1.6, arrondi(0, 0, 0.18, 0.36, 0.05, 0.42)), ...arrondi(0, 0, 0.18, 0.36, 0.05, 0.36)], tel),
    lueur: (k, n, h) => tel(lueur(dansRect(0, 0, 0.145, 0.30, 0.43), { bord: 0.4, flou: 0.16 })(k, n, h)),
    allure: { balance: 0.30, bascule: 0.24 },
  };
}

function registre() {
  const page = (c) => {
    const f = (x, y) => [c * x, y, 0.16 * sin(Math.min(1, x / 1.18) * PI) + 0.02];
    const bord = (y) => courbe(1.2, (t) => f(t * 1.18, y));
    return [...fort(1.3, bord(0.84)), ...fort(1.3, bord(-0.84)), ...ligne(f(1.18, 0.84), f(1.18, -0.84)),
      ...Array.from({ length: 8 }, (_, i) => fort(i === 7 && c > 0 ? 0.35 : 1, courbe(0.9, (t) => f(0.13 + t * (i === 7 && c > 0 ? 0.92 : 0.60 + 0.32 * ((i * 0.618 + c) % 1 + 1) % 1 * 0.9), 0.62 - i * 0.175)))).flat()];
  };
  const pencher = tourne(-0.10, 'z');
  return {
    traits: deplacer([...page(-1), ...page(1), ...fort(1.4, ligne([0, 0.84, 0], [0, -0.84, 0])), ...ligne([-1.24, 0.90, 0.0], [1.24, 0.90, 0.0]), ...ligne([-1.24, -0.90, 0.0], [1.24, -0.90, 0.0]), ...ligne([-1.24, 0.90, 0.0], [-1.24, -0.90, 0.0]), ...ligne([1.24, 0.90, 0.0], [1.24, -0.90, 0.0])], pencher),
    details: deplacer([...fort(1.6, ligne([0.10, -0.90, 0.1], [0.06, -1.24, 0.12], [0.14, -1.18, 0.12], [0.20, -1.26, 0.12], [0.18, -0.90, 0.1])), ...fort(1.2, rect(0.60, -0.43, 0.52, 0.07, 0.20))], pencher),
    // La dernière ligne écrite. Après, plus rien.
    lueur: (k, n, h) => pencher(lueur(dansRect(0.58, -0.43, 0.47, 0.035, 0.19), { bord: 0.35, flou: 0.10 })(k, n, h)),
    allure: { balance: 0.30, bascule: 0.34 },
  };
}

function ampoule() {
  const profil = (t) => (t < 0.72
    ? [sin((t / 0.72) * 2.55) * 0.70, 0.34 + cos((t / 0.72) * 2.55) * 0.74]
    : [0.39 - 0.14 * ((t - 0.72) / 0.28) ** 0.6, -0.27 - ((t - 0.72) / 0.28) * 0.17]);
  return {
    traits: [
      ...Array.from({ length: 12 }, (_, i) => courbe(i % 3 ? 1.1 : 2.4, (t) => { const [r, y] = profil(t); const a = (i / 12) * TOUR; return [cos(a) * r, y, sin(a) * r]; })).flat(),
      ...fort(1.2, [0.22, 0.45, 0.66].flatMap((t) => arc(0, profil(t)[1], profil(t)[0], profil(t)[0], { plat: true }))),
      ...[-0.46, -0.55, -0.64, -0.73, -0.82].flatMap((y, i) => fort(1.8, arc(0, y, 0.26 - (i === 4 ? 0.06 : 0), 0.26, { plat: true }))), ...arc(0, -0.92, 0.10, 0.10, { plat: true }),
      ...ligne([-0.12, -0.42, 0], [-0.22, 0.20, 0]), ...ligne([0.12, -0.42, 0], [0.22, 0.20, 0]),
    ],
    details: Array.from({ length: 11 }, (_, i) => { const a = -0.35 + (i / 10) * (PI + 0.70); return fort(1.3, ligne([cos(a) * 0.98, 0.34 + sin(a) * 0.98, 0], [cos(a) * (1.14 + (i % 2) * 0.10), 0.34 + sin(a) * (1.14 + (i % 2) * 0.10), 0])); }).flat(),
    lueur: (k, n, h) => {
      if (k < n * 0.35) return dansDisque(0, 0.34, 0.40)(h);
      const t = h();
      return [-0.22 + t * 0.44, 0.20 + (0.13 - 0.02) * Math.abs(((t * 5) % 1) * 2 - 1) + 0.02, 0];
    },
    allure: { bascule: 0.10 },
  };
}

function badge() {
  const pose = tourne(-0.10, 'z');
  return {
    traits: deplacer([
      ...fort(1.5, arrondi(0, -0.22, 0.66, 0.86, 0.10, 0.03)), ...arrondi(0, -0.22, 0.66, 0.86, 0.10, -0.03), ...fort(1.2, arrondi(0, 0.50, 0.13, 0.035, 0.03, 0.03)),
      ...fort(1.2, arrondi(0, 0.04, 0.34, 0.34, 0.05, 0.03)), ...fort(1.6, ligne([-0.42, -0.50, 0.03], [0.42, -0.50, 0.03])), ...ligne([-0.32, -0.66, 0.03], [0.32, -0.66, 0.03]),
      ...Array.from({ length: 13 }, (_, i) => fort(1.6, ligne([-0.36 + i * 0.06, -0.80, 0.03], [-0.36 + i * 0.06, -0.93, 0.03]))).flat().filter((_, i) => i % 5 !== 3),
      // Le visage est effacé : il en reste des poussières.
      ...Array.from({ length: 18 }, (_, i) => arc(cos((i / 18) * TOUR) * 0.175, 0.085 + sin((i / 18) * TOUR) * 0.215, 0.007, 0.007, { z: 0.03 })).flat(),
      ...Array.from({ length: 9 }, (_, i) => arc(-0.28 + i * 0.07, -0.285 + 0.085 * sin((i / 8) * PI) ** 0.6, 0.007, 0.007, { z: 0.03 })).flat(),
    ], pose),
    details: deplacer([...[-0.035, 0.035].flatMap((d) => [...ligne([d, 0.52, 0.03], [-0.50 + d, 1.42, -0.2]), ...ligne([d, 0.52, 0.03], [0.56 + d, 1.42, -0.2])]), ...fort(1.4, arc(0, 0.56, 0.055, 0.055, { z: 0.05 }))], pose),
    lueur: (k, n, h) => {
      // Le sourire, non.
      const a = PI * (1.18 + 0.64 * h());
      const p = [cos(a) * 0.185, 0.045 + sin(a) * 0.165 + (h() - 0.5) * 0.018, 0.05];
      return pose(k < n * 0.25 ? [p[0] + (h() - 0.5) * 0.13, p[1] + (h() - 0.5) * 0.13, 0.05] : p);
    },
    allure: { balance: 0.40 },
  };
}

function repondeur() {
  const bobine = (x) => [...fort(1.4, arc(x, 0.10, 0.27, 0.27, { z: 0.24 })), ...arc(x, 0.10, 0.10, 0.10, { z: 0.24 }), ...arc(x, 0.10, 0.20, 0.20, { z: 0.24 }), ...[0, 1, 2].flatMap((i) => ligne([x + cos(i * TOUR / 3 + 0.4) * 0.10, 0.10 + sin(i * TOUR / 3 + 0.4) * 0.10, 0.24], [x + cos(i * TOUR / 3 + 0.4) * 0.27, 0.10 + sin(i * TOUR / 3 + 0.4) * 0.27, 0.24]))];
  return {
    traits: [
      ...fort(1.2, boite(0, 0, 0, 1.12, 0.58, 0.22)), ...bobine(-0.62), ...bobine(0.04), ...arrondi(-0.29, 0.10, 0.70, 0.36, 0.08, 0.23), ...ligne([-0.62, -0.17, 0.24], [0.04, -0.17, 0.24]),
      ...Array.from({ length: 6 }, (_, i) => ligne([0.60, 0.34 - i * 0.07, 0.23], [0.98, 0.34 - i * 0.07, 0.23])).flat(),
      ...[0, 1, 2, 3].flatMap((i) => fort(1.1, arrondi(-0.82 + i * 0.34, -0.42, 0.12, 0.055, 0.03, 0.23))),
    ],
    details: [...fort(1.6, arc(0.79, -0.30, 0.10, 0.10, { z: 0.24 })), ...[0.18, 0.26].flatMap((r) => fort(0.8, arc(0.79, -0.30, r, r, { z: 0.24, de: -0.9, a: 0.9 }))), ...ligne([-1.7, -0.60, 0.3], [1.7, -0.60, 0.3])],
    lueur: lueur(dansDisque(0.79, -0.30, 0.075, 0.25), { bord: 0.5, flou: 0.20 }),
    allure: { balance: 0.42, bascule: 0.22 },
  };
}

function porte() {
  const ouvrir = (p) => { const q = tourne(1.05)([p[0] + 0.52, p[1], p[2] || 0]); return [q[0] - 0.52, q[1], q[2]]; };
  return {
    traits: [
      ...fort(1.5, ligne([-0.56, -1.06, 0], [-0.56, 0.86, 0], [0.56, 0.86, 0], [0.56, -1.06, 0])), ...ligne([-0.66, -1.06, 0], [-0.66, 0.96, 0], [0.66, 0.96, 0], [0.66, -1.06, 0]),
      ...fort(1.2, deplacer([...rect(0, -0.10, 0.52, 0.95, 0), ...fort(0.8, rect(0, 0.36, 0.34, 0.32, 0)), ...fort(0.8, rect(0, -0.56, 0.34, 0.32, 0)), ...fort(2, arc(0.40, -0.12, 0.045, 0.045, { z: 0.03 }))], ouvrir)),
    ],
    details: [
      ...fort(1.6, ligne([-0.42, 1.14, 0.05], [0.42, 1.14, 0.05])), ...fort(0.9, arrondi(0, 1.14, 0.56, 0.09, 0.08, 0.05)),
      // La lumière sur le sol, dehors.
      ...fort(0.8, ligne([-0.52, -1.06, 0], [-1.05, -1.32, 1.1], [1.05, -1.32, 1.1], [0.52, -1.06, 0])), ...fort(0.6, ligne([-1.7, -1.06, -0.05], [1.7, -1.06, -0.05])),
    ],
    lueur: (k, n, h) => {
      if (k < n * 0.55) return [(h() * 2 - 1) * 0.50, -1.05 + h() * 1.88, -0.03];
      const t = h() ** 1.4;
      return [(h() * 2 - 1) * (0.52 + 0.45 * t), -1.06 - 0.24 * t, t];
    },
    allure: { balance: 0.26, bascule: 0.06 },
  };
}

const SEGMENTS = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abfgcd' };
const COINS = { a: [[-1, 1], [1, 1]], b: [[1, 1], [1, 0]], c: [[1, 0], [1, -1]], d: [[1, -1], [-1, -1]], e: [[-1, -1], [-1, 0]], f: [[-1, 0], [-1, 1]], g: [[-1, 0], [1, 0]] };
function clavier() {
  const touches = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', ''].map((c, i) => ({ c, x: -0.60 + (i % 3) * 0.60, y: 0.84 - Math.floor(i / 3) * 0.56 }));
  const chiffre = ({ c, x, y }) => [...(SEGMENTS[c] ?? '')].flatMap((s) => { const [[a, b], [d, e]] = COINS[s]; return ligne([x + a * 0.055, y + b * 0.095, 0.08], [x + d * 0.055, y + e * 0.095, 0.08]); });
  const visible = touches.filter((t) => t.c);
  return {
    traits: [...fort(1.2, arrondi(0, 0, 0.98, 1.20, 0.20, 0.0)), ...arrondi(0, 0, 0.98, 1.20, 0.20, -0.12), ...visible.flatMap((t) => [...arc(t.x, t.y, 0.20, 0.20, { z: 0.06 }), ...fort(0.6, arc(t.x, t.y, 0.20, 0.20, { z: 0.0 }))])],
    details: visible.flatMap((t) => fort(2, chiffre(t))),
    lueur: lueur(melee(...visible.map((t) => dansDisque(t.x, t.y, 0.17, 0.05))), { bord: 0.2, flou: 0.1 }),
    chaud: 0.55,
    allure: { balance: 0.36 },
  };
}

/** Une empreinte : tout ce qu'elle connaît de la personne qui joue. */
function pouce() {
  const boucles = Array.from({ length: 10 }, (_, i) => {
    const r = 0.085 * (i + 1);
    const trous = [0.13, 0.31, 0.52, 0.74].map((q) => (q + i * 0.137) % 1);
    return courbe(r * 5.4, (t) => {
      const u = trous.some((q) => Math.abs(t - q) < 0.018) ? t + 0.036 : t;
      const a = PI * (-0.12 + 1.24 * u);
      const bas = Math.max(0, Math.abs(u - 0.5) * 2 - 0.80) * 5;
      return [cos(a) * r * 0.86 + sin(i * 1.3 + a * 2) * 0.012, 0.20 + sin(a) * r * 1.12 - bas * (0.16 + 0.05 * i), 0.10 - r * 0.22];
    });
  }).flat();
  const bas = Array.from({ length: 7 }, (_, i) => courbe(1.4, (t) => {
    const x = (t * 2 - 1) * (0.70 - i * 0.055);
    return [x, -0.46 - i * 0.095 + 0.16 * cos(x * 2.4) + 0.012 * sin(x * 14 + i), 0.0];
  })).flat();
  return {
    traits: [...fort(1.2, boucles), ...bas],
    details: courbe(5.4, (t) => { const a = t * TOUR; return [cos(a) * 0.98 * (1 - 0.04 * sin(a)), sin(a) * 1.24 - 0.02, -0.06]; }),
    lueur: lueur((h) => { const p = dansDisque(0, 0, 0.5)(h); return [p[0] * 0.95, p[1] * 1.3 + 0.10, 0.02]; }, { bord: 0.1 }),
    chaud: 0.9,
    allure: { balance: 0.30 },
  };
}

function cle() {
  const pose = (p) => { const q = tourne(-0.42, 'z')(p); return [q[0] + 0.02, q[1] + 0.12, q[2]]; };
  const dents = [[0.98, 0.07], [0.98, -0.07], [0.90, -0.07], [0.90, -0.24], [0.80, -0.24], [0.80, -0.14], [0.72, -0.14], [0.72, -0.28], [0.62, -0.28], [0.62, -0.07], [-0.34, -0.07]];
  return {
    traits: deplacer([-0.05, 0.05].flatMap((z) => [...fort(1.4, arc(-0.68, 0, 0.38, 0.38, { z })), ...arc(-0.68, 0, 0.24, 0.24, { z }), ...fort(1.4, ligne([-0.34, 0.07, z], ...dents.map(([x, y]) => [x, y, z])))]).concat(ligne([0.98, 0, -0.05], [0.98, 0, 0.05])), pose),
    // Une étiquette, avec un numéro dessus.
    details: [...fort(1.1, courbe(0.9, (t) => [-0.86 + 0.02 * sin(t * 6) + t * 0.05, 0.42 - t * 0.62, 0.05])), ...fort(1.6, arrondi(-0.82, -0.62, 0.34, 0.40, 0.08, 0.05)), ...fort(1.8, [0, 1, 2].flatMap((i) => ligne([-1.02 + i * 0.05, -0.52 - i * 0.15, 0.06], [-0.60 - i * 0.05, -0.52 - i * 0.15, 0.06])))],
    lueur: lueur(dansRect(-0.82, -0.66, 0.24, 0.22, 0.05), { bord: 0.35, flou: 0.14 }),
    allure: { balance: 0.42 },
  };
}

/** Un nœud qui ne se défait pas en tirant dessus. */
function noeud() {
  const c = (t) => { const a = t * TOUR; return [(sin(a) + 2 * sin(2 * a)) * 0.38, (cos(a) - 2 * cos(2 * a)) * 0.38, -sin(3 * a) * 0.36]; };
  return {
    traits: tuyau(9, c, 0.13, { fils: 7, bagues: 46 }),
    details: fort(1, courbe(9, c)),
    lueur: lueur(dansDisque(0, 0, 0.14), { bord: 0.7, flou: 0.18 }),
    chaud: 0.3,
    allure: { balance: 0.55 },
  };
}

function soleil() {
  const y = 0.18;
  return {
    traits: [
      ...fort(1.6, arc(0, y, 0.52)), ...fort(0.7, arc(0, y, 0.44)),
      ...Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * TOUR; const l = i % 2 ? 0.20 : 0.34; return fort(1.3, ligne([cos(a) * 0.66, y + sin(a) * 0.66, 0], [cos(a) * (0.66 + l), y + sin(a) * (0.66 + l), 0])); }).flat(),
      // Les toits, enfin éclairés.
      ...fort(1.2, ligne([-1.6, -0.98, 0.2], [-1.25, -0.98, 0.2], [-0.95, -0.72, 0.2], [-0.65, -0.98, 0.2], [-0.30, -0.98, 0.2], [-0.30, -0.80, 0.2], [0.18, -0.80, 0.2], [0.18, -0.98, 0.2], [0.52, -0.98, 0.2], [0.86, -0.66, 0.2], [1.20, -0.98, 0.2], [1.6, -0.98, 0.2])),
      ...[-0.95, 0.86].flatMap((x) => rect(x, -1.10, 0.07, 0.08, 0.2)), ...[-0.18, 0.06].flatMap((x) => rect(x, -0.98, 0.05, 0.07, 0.2)),
    ],
    details: ligne([-1.6, -1.26, 0.2], [1.6, -1.26, 0.2]),
    lueur: lueur(dansDisque(0, y, 0.48), { bord: 0.3, flou: 0.16 }),
    allure: { balance: 0.22 },
  };
}

function veilleuse() {
  const dome = (t) => [cos(t * PI / 2) ** 0.72 * 0.86, 0.06 + sin(t * PI / 2) * 0.74];
  return {
    traits: [
      ...Array.from({ length: 16 }, (_, i) => courbe(1.0, (t) => { const [r, y] = dome(t); const a = (i / 16) * TOUR; return [cos(a) * r, y, sin(a) * r]; })).flat(),
      ...fort(1.9, arc(0, 0.06, 0.86, 0.86, { plat: true })), ...[0.35, 0.68].flatMap((t) => arc(0, dome(t)[1], dome(t)[0], dome(t)[0], { plat: true })), ...fort(1.3, arc(0, 0.84, 0.06, 0.06, { plat: true })),
      ...Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * TOUR; return courbe(0.8, (t) => { const r = 0.15 + 0.30 * t ** 3; return [cos(a) * r, 0.02 - t * 0.82, sin(a) * r]; }); }).flat(),
      ...fort(1.5, arc(0, -0.80, 0.45, 0.45, { plat: true })), ...arc(0, -0.86, 0.48, 0.48, { plat: true }),
    ],
    details: [...fort(0.7, arc(0, -0.88, 1.25, 1.25, { plat: true })), ...fort(0.5, arc(0, -0.88, 0.95, 0.95, { plat: true }))],
    lueur: (k, n, h) => {
      const a = h() * TOUR;
      if (k < n * 0.62) { const r = 0.80 * h() ** 0.5; return [cos(a) * r, 0.05 + 0.34 * h() * (1 - r), sin(a) * r]; }
      const t = h();
      const r = (0.50 + 0.55 * t) * h() ** 0.5;
      return [cos(a) * r, 0.02 - t * 0.88, sin(a) * r];
    },
    allure: { bascule: 0.20 },
  };
}

function oiseau() {
  const corps = [[-0.98, 0.34], [-0.80, 0.42], [-0.70, 0.58], [-0.48, 0.66], [-0.28, 0.58], [-0.18, 0.40], [0.10, 0.22], [0.48, 0.02], [0.98, -0.32], [0.86, -0.40], [0.44, -0.24], [0.16, -0.36], [-0.18, -0.38], [-0.50, -0.24], [-0.68, 0.02], [-0.76, 0.28]];
  const lisse = courbe(5, (t) => {
    // Une courbe douce par tous les points (Catmull-Rom).
    const n = corps.length;
    const q = t * n;
    const i = Math.floor(q) % n;
    const u = q - Math.floor(q);
    const [a, b, c, d] = [-1, 0, 1, 2].map((k) => corps[(i + k + n) % n]);
    return [0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u ** 3)).concat(0.04);
  });
  const fil = (x) => -0.62 - 0.10 * (1 - (x / 1.8) ** 2);
  return {
    traits: [...fort(2, lisse), ...fort(1.1, deplacer(lisse, ([x, y]) => [x * 0.86 + 0.02, y * 0.86 + 0.02, 0.10])),
      ...[0, 1, 2, 3].flatMap((i) => courbe(0.7, (t) => [-0.10 + i * 0.10 + t * 0.62, 0.16 - i * 0.09 - t * 0.34 - 0.10 * sin(t * PI), 0.16])),
      ...fort(1.6, arc(-0.52, 0.42, 0.055, 0.055, { z: 0.14 })),
      ...ligne([-0.18, -0.38, 0], [-0.20, fil(-0.2), 0]), ...ligne([0.02, -0.38, 0], [0.0, fil(0), 0])],
    details: [...fort(1.4, courbe(3.6, (t) => { const x = -1.8 + t * 3.6; return [x, fil(x), 0]; })), ...fort(0.8, courbe(3.6, (t) => { const x = -1.8 + t * 3.6; return [x, fil(x) - 0.24, -0.3]; })),
      ...[0, 1, 2].flatMap((i) => arc(-1.16 - i * 0.16, 0.56 + (i % 2) * 0.16, 0.05, 0.05, { z: 0.05 }))],
    // Le jour, qui n'en est pas encore un.
    lueur: (k, n, h) => { const x = (h() * 2 - 1) * 1.5; return [x, -1.02 + 0.20 * h() ** 2 * (1 - (x / 1.6) ** 2), -0.4]; },
    allure: { balance: 0.26 },
  };
}

// Les mêmes outils dessinent les meubles de sa chambre (meubles3d.js).
export { ligne, boucle, rect, arc, arrondi, boite, tuyau, courbe, fort, deplacer, tourne, suivre, dansDisque, dansRect, lueur };

const OBJETS = {
  fenetre: () => facade(true), 'fenetre-eteinte': () => facade(false), flocon, tasse, vitre, notes: () => notes(false), 'quatre-notes': () => notes(true),
  combine, carte, mouton, onde, liste, regle, enseigne, horloge, escalier: () => escalier(0), marches: () => escalier(5), oreiller, registre,
  ampoule, badge, repondeur, porte, clavier, pouce, cle, noeud, soleil, veilleuse, oiseau,
};
export const NOMS_OBJETS = [...Object.keys(OBJETS), 'tapir'];

const ALLURE = { tourne: [0, 0, 0, 0.4], balance: 0.32, incline: 0, petale: 0, net: 1 };

function dessiner({ traits, details, lueur: chaleur, air = poussiere }) {
  return construire(101, { coque: suivre(traits), noyau: chaleur, anneau: suivre(details), halo: air });
}
for (const [nom, creer] of Object.entries(OBJETS)) {
  // Rien n'est calculé tant que l'objet n'est pas demandé, sauf son allure.
  let objet;
  const lire = () => (objet ??= creer());
  inscrireForme(`objet-${nom}`, () => dessiner(lire()), () => ({ ...ALLURE, chaud: lire().chaud ?? 1, ...lire().allure }));
}
inscrireForme('objet-tapir', formeTapir, () => ({ ...ALLURE, balance: 0.4, chaud: 1 }));

/** Une enseigne à son nom : les lettres sont lues dans une image dessinée exprès. */
export function preparerEnseigne(nom) {
  const c = document.createElement('canvas');
  const x = c.getContext('2d', { willReadFrequently: true });
  const texte = nom.toUpperCase();
  c.width = 640;
  c.height = 150;
  let corps = 104;
  do {
    x.font = `500 ${corps}px Jura, sans-serif`;
    corps -= 4;
  } while (x.measureText(texte).width > 600 && corps > 30);
  x.fillStyle = '#fff';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(texte, 320, 78);
  const { data } = x.getImageData(0, 0, 640, 150);
  const points = [];
  for (let j = 0; j < 150; j += 1) for (let i = 0; i < 640; i += 1) if (data[(j * 640 + i) * 4] > 120) points.push([(i - 320) / 640 * 2.5, -(j - 75) / 640 * 2.5, 0.12]);
  if (!points.length) points.push([0, 0, 0.12]);
  const lettre = (k, n, h) => { const p = points[Math.floor(h() * points.length)]; return [p[0] + (h() - 0.5) * 0.01, p[1] + (h() - 0.5) * 0.01, p[2]]; };
  const cadre = suivre(CADRE);
  inscrireForme('objet-nom', () => construire(103, {
    coque: (k, n, h) => (k < n * 0.45 ? cadre(k, n * 0.45, h) : lettre(k, n, h)),
    noyau: (k, n, h) => { const p = lettre(k, n, h); return k % 3 ? p : [p[0] + (h() - 0.5) * 0.16, p[1] + (h() - 0.5) * 0.16, p[2]]; },
    anneau: lettre,
    halo: poussiere,
  }), () => ({ ...ALLURE, chaud: 0, balance: 0.26 }));
  return 'objet-nom';
}

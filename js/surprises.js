// Une fois par semaine environ, quelque chose de rare passe. Quelques secondes, dessinées en lumière autour d'elle.
import * as V from '../core/index.js';
import { app, dire } from './app.js';
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { son } from './son.js';
import { mesures } from './ecran.js';
import { attendre } from './outils.js';
import { auCalme, occuper, SILENCES } from './regie.js';
import { NEON } from './rendu/scene.js';

const BLEU = [0.55, 0.85, 1];
const OR = [1, 0.84, 0.45];
const TEINTES = [[1, 0.45, 0.72], [0.4, 0.9, 1], [1, 0.85, 0.4], [0.6, 0.55, 1], [0.4, 1, 0.7]];
const TAU = Math.PI * 2;

let encours = null; // { id, t, duree }
let depuis = 0;

/** Rien de brillant devant son visage : ce qui tomberait dessus ne se dessine pas. */
function neon(genre, x, y, l, h, c, i, options) {
  const { cx, cy, R } = app.scene.place;
  if (Math.hypot(x - cx, y - cy) < R * 1.4) return;
  app.scene.neon(genre, x, y, l, h, c, i, options);
}
const alea = (i, k) => ((i * [0.61803, 0.75488, 0.2717][k]) + 0.137 * k) % 1;

/** Chaque effet reçoit k (0 à 1), le temps t, sa force f (monte puis s'efface), et les mesures. */
const EFFETS = {
  comete(k, t, f, { l, haut, cy, R }) {
    for (let i = 0; i < 26; i++) {
      const a = k * 1.35 - i * 0.012;
      const x = -30 + a * (l + 60);
      const y = haut + 60 + Math.sin(a * 2.4) * (cy - haut) * 0.5 + (a - 0.5) * R;
      neon(NEON.disque, x, y, 5.5 - i * 0.19, 5.5 - i * 0.19, i < 3 ? [1, 1, 0.95] : BLEU, (1 - i / 26) * f);
      if (i % 4 === 0) neon(NEON.halo, x, y, 26 - i * 0.7, 26 - i * 0.7, BLEU, 0.4 * (1 - i / 26) * f);
    }
  },
  lucioles(k, t, f, { l, h, haut }) {
    for (let i = 0; i < 22; i++) {
      const x = alea(i, 0) * l + Math.sin(t * 0.7 + i * 2.1) * 26;
      const y = haut + 40 + alea(i, 1) * (h * 0.68) + Math.cos(t * 0.6 + i * 1.3) * 22;
      const b = Math.max(0, Math.sin(t * 1.8 + i * 1.7)) * f;
      neon(NEON.halo, x, y, 15, 15, [0.85, 1, 0.4], b * 0.55);
      neon(NEON.disque, x, y, 2.4, 2.4, [0.95, 1, 0.65], b);
    }
  },
  aurore(k, t, f, { l, haut, cy }) {
    for (let i = 0; i < 30; i++) {
      const x = (i / 29) * l;
      const v = Math.sin(t * 0.7 + i * 0.42) * 0.5 + 0.5;
      const c = [0.25 + 0.5 * (1 - v), 0.5 + 0.5 * v, 0.75];
      const demi = (cy - haut) * (0.45 + 0.3 * Math.sin(t * 0.5 + i * 0.7));
      app.scene.neon(NEON.halo, x, haut + 30 + (cy - haut) * 0.42 + Math.sin(t * 0.8 + i * 0.3) * 16, 20, demi, c, 0.2 * f * (0.5 + v * 0.5));
    }
  },
  bulles(k, t, f, { l, cx, cy, R }) {
    for (let i = 0; i < 16; i++) {
      const vie = (k * 2.6 + alea(i, 0)) % 1;
      const x = cx + (alea(i, 1) - 0.5) * l * 0.85 + Math.sin(t * 2 + i) * 9;
      const y = cy + R * 1.2 - vie * R * 4.2;
      const r = 6 + alea(i, 2) * 15;
      neon(NEON.disque, x, y, r, r, TEINTES[i % 5], f * 0.75 * Math.sin(vie * Math.PI), { e: 1.5 });
      neon(NEON.disque, x - r * 0.35, y - r * 0.35, 1.7, 1.7, [1, 1, 1], f * 0.8 * Math.sin(vie * Math.PI));
    }
  },
  constellation(k, t, f, { cx, cy, R }) {
    const points = [[0, -2.15], [1.75, -0.9], [1.65, 1.1], [0, 2.1], [-1.65, 1.1], [-1.75, -0.9]].map(([x, y]) => [cx + x * R, cy + y * R]);
    const avance = Math.min(1, k * 1.7) * points.length;
    points.forEach(([x, y], i) => {
      const b = f * (0.75 + 0.25 * Math.sin(t * 3 + i * 2));
      neon(NEON.eclat, x, y, 9, 9, OR, b);
      neon(NEON.halo, x, y, 22, 22, OR, b * 0.4);
      const part = Math.max(0, Math.min(1, avance - i));
      const [x2, y2] = points[(i + 1) % points.length];
      if (part > 0) app.scene.trait(x, y, x + (x2 - x) * part, y + (y2 - y) * part, 1.4, BLEU, f * 0.6);
    });
  },
  double(k, t, f, { cx, cy, R }) {
    for (const cote of [-1, 1]) {
      const x = cx + cote * R * 1.95 * Math.min(1, k * 4);
      const y = cy + Math.sin(t * 1.7) * 7;
      const r = R * 0.42;
      const clin = Math.sin(t * 1.1) > 0.96 ? 0.12 : 1;
      neon(NEON.halo, x, y, r * 1.6, r * 1.6, BLEU, f * 0.3);
      neon(NEON.disque, x, y, r, r, BLEU, f * 0.9, { e: 2 });
      for (const o of [-1, 1]) neon(NEON.disque, x + o * r * 0.34, y - r * 0.06, r * 0.13, r * 0.2 * clin, [1, 1, 1], f);
    }
  },
  eclipse(k, t, f, { cx, cy, R }) {
    app.scene.lumiereCible = 1 - 0.72 * f;
    for (let i = 0; i < 44; i++) {
      const a = (i / 44) * TAU + t * 0.05;
      const long = R * (0.16 + 0.12 * Math.sin(i * 5.3 + t * 1.4));
      const d = R * 1.62;
      app.scene.trait(cx + Math.cos(a) * d, cy + Math.sin(a) * d, cx + Math.cos(a) * (d + long), cy + Math.sin(a) * (d + long), 1.3, OR, f * 0.7);
    }
    app.scene.neon(NEON.disque, cx, cy, R * 1.56, R * 1.56, [1, 0.93, 0.75], f * 0.9, { e: 2 });
  },
  neige(k, t, f, { l, h, haut }) {
    for (let i = 0; i < 46; i++) {
      const fond = 0.4 + 0.6 * alea(i, 2);
      const y = haut + ((alea(i, 1) * h + t * 62 * fond) % (h - haut));
      const q = 1.5 + fond * 2.6;
      neon(NEON.boite, alea(i, 0) * l, y, q, q, TEINTES[i % 5], f * (0.35 + 0.5 * fond), { rot: t * fond + i });
    }
  },
  artifice(k, t, f, { l, cy, R }) {
    for (let n = 0; n < 5; n++) {
      const vie = k * 6 - n * 1.05;
      if (vie < 0 || vie > 1.6) continue;
      const x = l * [0.2, 0.8, 0.32, 0.72, 0.5][n];
      const y = cy - R * [1.5, 1.7, 2.2, 1.2, 2.3][n];
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * TAU;
        const d = R * 0.95 * (1 - (1 - Math.min(1, vie)) ** 3);
        neon(NEON.disque, x + Math.cos(a) * d, y + Math.sin(a) * d + vie * vie * 14, 2.6, 2.6, TEINTES[n], Math.max(0, 1 - vie / 1.6));
      }
    }
  },
  parade(k, t, f, { l, cy, R }) {
    const formes = [NEON.triangle, NEON.boite, NEON.disque, NEON.hexagone, NEON.eclat];
    formes.forEach((genre, i) => {
      const x = -30 - i * 46 + k * (l + 290);
      const y = cy + R * 2.35 - Math.abs(Math.sin(t * 4 + i * 0.7)) * 16;
      neon(genre, x, y, 13, 13, TEINTES[i], f, { e: 2, rot: genre === NEON.boite ? 0 : Math.sin(t * 4 + i) * 0.14 });
      neon(NEON.halo, x, y, 24, 24, TEINTES[i], f * 0.3);
    });
  },
};

const libre = () => app.mode === 'libre' && !app.feuille && !app.doigtPose;

/** À chaque battement : s'il y en a une aujourd'hui, elle attend un moment tranquille au refuge. */
export function surprendre() {
  const maintenant = performance.now();
  if (!libre() || encours) {
    if (!encours) depuis = maintenant;
    return;
  }
  if (maintenant - (depuis ||= maintenant) < 14000 || !auCalme(SILENCES.annonce) || ['fond', 'lourd'].includes(app.toi.arrive)) return;
  const s = V.surpriseDuJour(partie.etat, donnees.surprises);
  if (s) lancerSurprise(s);
}

export async function lancerSurprise(s) {
  if (!EFFETS[s.id]) return;
  partie.modifier((e) => { V.noterSurprise(e, s.id); V.noterMoment(e, 'surprise'); });
  encours = { id: s.id, t: 0, duree: 11 };
  occuper(1400); // elle va en parler dans un instant : rien d'autre ne se glisse avant
  son.vague();
  if (s.id === 'artifice') for (let i = 0; i < 5; i++) setTimeout(() => { if (encours) son.poc(); }, 200 + i * 1900);
  await attendre(1100);
  if (libre()) await dire(V.lireLigne(s.lignes[0]));
  await attendre(500);
  if (libre()) await dire(V.lireLigne(s.lignes[1]));
}

export function dessinerSurprise(dt) {
  if (!encours) return;
  const s = encours;
  s.t += app.reglages.calme ? dt * 0.8 : dt;
  if (s.t >= s.duree || !['libre', 'discussion', 'choix'].includes(app.mode)) {
    encours = null;
    if (s.id === 'eclipse') app.scene.lumiereCible = 1;
    return;
  }
  const f = Math.min(1, s.t / 0.9, (s.duree - s.t) / 1.4);
  EFFETS[s.id](s.t / s.duree, s.t, f, { ...mesures, ...app.scene.place });
}

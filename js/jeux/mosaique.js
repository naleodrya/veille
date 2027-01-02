// Mosaïque : des chiffres au bord disent combien de cases s'allument à la suite. Une image se cache dessous.
// Toutes les images se trouvent par logique, sans jamais deviner : « seDeduit » le vérifie, dans les tests aussi.
import { NEON } from '../rendu/scene.js';
import { poussieres, elanVisible } from './fond.js';
import { CYAN, BLEU, BLANC, VIOLET, ROSE, VERT, AMBRE, CORROMPU, borner } from './couleurs.js';

/** Nom, teinte, lignes : « # » s'allume. */
export const IMAGES = [
  ['Un cœur', ROSE, '.#.#. ##### ##### .###. ..#..'],
  ['Une maison', AMBRE, '..#.. .###. ##### ##.## ##.##'],
  ['Une croix', VERT, '..#.. ..#.. ##### ..#.. ..#..'],
  ['Une tasse', CYAN, '####. ##### ####. ####. .##..'],
  ['Un champignon', ROSE, '.###. ##### ##### ..#.. .###.'],
  ['Une flèche', VERT, '..#.. .###. ##### ..#.. ..#..'],
  ['Une lettre', BLANC, '##### ##.## #.#.# #...# #####'],
  ['Une fleur', ROSE, '.#.#. ##### .###. ..#.. .##..'],
  ['Un chat', AMBRE, '#...# ##### #.#.# ##### .###.'],
  ['Une note', VIOLET, '..### ..#.# ..#.. ###.. ###..'],
  ['Une ampoule', AMBRE, '.###. ##### ##### .###. .###.'],
  ['Un escalier', BLEU, '#.... ##... ###.. ####. #####'],
  ['Une clé', AMBRE, '###.. #.#.. ##### ###.# ....#'],
  ['Un sablier', CYAN, '##### .###. ..#.. .###. #####'],
  ['Un parapluie', VIOLET, '..##.. .####. ###### ..#... ..#.#. ..##..'],
  ['Un bateau', CYAN, '..#... ..##.. ..###. ..#... ###### .####.'],
  ['Un poisson', CYAN, '...... .###.# ###### ##.### .###.# ......'],
  ['Une lune', AMBRE, '..###. .##... ##.... ##.... .##... ..###.'],
  ['Un arbre', VERT, '..##.. .####. ###### .####. ..##.. ..##..'],
  ['Un fantôme', BLANC, '.####. ###### #.##.# ###### ###### #.##.#'],
  ['Une cerise', ROSE, '...##. ..#.#. .#..#. ##.### ##.### ......'],
  ['Un cadenas', AMBRE, '.####. .#..#. ###### ##..## ###### ######'],
  ['Un téléphone', BLEU, '.####. .#..#. .#..#. .#..#. .####. .####.'],
  ['Une pomme', VERT, '...##. ..#... .####. ###### ###### .####.'],
  ['Une fusée', CYAN, '...#... ..###.. ..#.#.. ..###.. .#####. ####### #.###.#'],
  ['Un tapir, de profil', VIOLET, '....... ....... #####.. ####### ######. ##..##. ##..##.'],
  ['Un vaisseau', VERT, '..#.#.. ...#... .#####. ##.#.## ####### #.###.# ..#.#..'],
  ['Un cactus', VERT, '...#... .#.#... .#.#.#. .###.#. ...###. ...#... ..###..'],
  ['Une couronne', AMBRE, '#..#..# #..#..# ##.#.## ####### ####### ....... #######'],
  ['Un papillon', ROSE, '##...## ###.### .#####. ..###.. .#####. ###.### ##...##'],
  ['Un robot', CYAN, '..###.. ...#... .#####. .#.#.#. .#####. ..#.#.. .##.##.'],
  ['Une étoile', AMBRE, '...#... ..###.. ####### .#####. .#####. .##.##. ##...##'],
  ['Un canard', AMBRE, '..##... .####.. ..##... ..##### ..##### ..####. ...#...'],
  ['Une cloche', ROSE, '...#... ..###.. .#####. .#####. .#####. ####### ...#...'],
  ['Un cerf-volant', VERT, '...#... ..###.. .##.##. ..###.. ...#... ..##... ..#....'],
  ['Un gâteau', ROSE, '...#.... ...#.... .######. .#.##.#. ######## ##.##.## ######## ########'],
  ['Un escargot', VIOLET, '........ .####..# ##..##.# #.##.### #.#..### ##.###.. .####... ########'],
  ['Un ver luisant', VERT, '......## .....### .....##. ##..###. ######.. .####... ........ ########'],
  ['Une théière', CYAN, '...##... ..####.. .######. ######.# #####..# .######. ..####.. .######.'],
  ['Une baleine', BLEU, '.#.#.... ..#..... ..#....# .####.## ######## ##.##### ######.. .####...'],
  ['Un crabe', ROSE, '##....## #......# ##.##.## .######. .#.##.#. ######## #.####.# #......#'],
  ['Un hibou', VIOLET, '#......# ######## #..##..# #.####.# ###..### .######. .######. ..#..#..'],
  ['Une île', VERT, '..##.##. .###.### .#.##..# ....#... ....#... ...##... .######. ########'],
  ['Elle', CYAN, '..####.. .######. ######## ##.##.## ##.##.## ######## .######. ..####..'],
].map(([nom, teinte, l]) => ({ nom, teinte, lignes: l.split(' ').map((x) => [...x].map((c) => c === '#')) }));

/** Les longueurs des suites allumées : [vrai, vrai, faux, vrai] → [2, 1]. */
export function suites(ligne) {
  const s = [];
  let n = 0;
  for (const v of [...ligne, false]) {
    if (v) n += 1;
    else if (n) { s.push(n); n = 0; }
  }
  return s;
}

const colonne = (lignes, x) => lignes.map((l) => l[x]);

/** Ce qu'une ligne permet d'affirmer : pour chaque case, vrai, faux ou null. */
function deduire(indices, connu) {
  const n = connu.length;
  const peutPlein = Array(n).fill(false);
  const peutVide = Array(n).fill(false);
  const poser = (i, depuis, prise) => {
    if (i === indices.length) {
      for (let x = depuis; x < n; x++) if (connu[x] === true) return;
      for (let x = 0; x < n; x++) (prise[x] ? peutPlein : peutVide)[x] = true;
      return;
    }
    for (let x = depuis; x + indices[i] <= n; x++) {
      if (x > depuis && connu[x - 1] === true) return;
      if (connu.slice(x, x + indices[i]).includes(false) || connu[x + indices[i]] === true) continue;
      const suite = [...prise];
      for (let k = 0; k < indices[i]; k++) suite[x + k] = true;
      poser(i + 1, x + indices[i] + 1, suite);
    }
  };
  poser(0, 0, Array(n).fill(false));
  return connu.map((v, x) => (peutPlein[x] && peutVide[x] ? null : peutPlein[x]));
}

/** L'image se trouve-t-elle ligne après ligne, sans jamais deviner ? */
export function seDeduit(lignes) {
  const n = lignes[0].length;
  const su = lignes.map((l) => l.map(() => null));
  const parLigne = lignes.map(suites);
  const parColonne = lignes[0].map((_, x) => suites(colonne(lignes, x)));
  for (let change = true; change;) {
    change = false;
    parLigne.forEach((s, y) => deduire(s, su[y]).forEach((v, x) => { if (v !== su[y][x]) { su[y][x] = v; change = true; } }));
    for (let x = 0; x < n; x++) deduire(parColonne[x], colonne(su, x)).forEach((v, y) => { if (v !== su[y][x]) { su[y][x] = v; change = true; } });
  }
  return su.every((l) => l.every((v) => v !== null));
}

// Sept barres par chiffre, comme sur la calculatrice.
const BARRES = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f];
function chiffre(scene, n, x, y, h, c, i) {
  const a = h * 0.27;
  const b = h / 2;
  const m = BARRES[n];
  const e = Math.max(1.5, h * 0.13);
  if (m & 1) scene.trait(x - a, y - b, x + a, y - b, e, c, i);
  if (m & 2) scene.trait(x + a, y - b, x + a, y, e, c, i);
  if (m & 4) scene.trait(x + a, y, x + a, y + b, e, c, i);
  if (m & 8) scene.trait(x - a, y + b, x + a, y + b, e, c, i);
  if (m & 16) scene.trait(x - a, y, x - a, y + b, e, c, i);
  if (m & 32) scene.trait(x - a, y - b, x - a, y, e, c, i);
  if (m & 64) scene.trait(x - a, y, x + a, y, e, c, i);
}

const TAILLES = [5, 5, 6, 6, 7, 7, 8];

export default function mosaique(ctx) {
  const { scene, zone, son, hasard } = ctx;
  const R = borner(zone.h * 0.042, 18, 30);
  const haut = zone.y + 70 + R * 2.5;
  const vues = new Set();
  let numero = 0;
  let g = null;      // la grille en cours
  let fois = 1;
  let trace = false; // le doigt est posé et n'a pas fait d'erreur
  let resolu = 0;
  let t = 0;

  function choisir() {
    const taille = TAILLES[Math.min(numero, TAILLES.length - 1)];
    let libres = IMAGES.filter((m) => m.lignes.length === taille && !vues.has(m.nom));
    if (!libres.length) { vues.clear(); libres = IMAGES.filter((m) => m.lignes.length === taille); }
    const m = libres[Math.floor(hasard() * libres.length)];
    vues.add(m.nom);
    // Une fois sur deux, l'image regarde de l'autre côté : la même ne se reconnaît pas tout de suite.
    return { ...m, lignes: hasard() < 0.5 ? m.lignes.map((l) => [...l].reverse()) : m.lignes };
  }

  function nouvelle() {
    const m = choisir();
    numero += 1;
    const n = m.lignes.length;
    const parLigne = m.lignes.map(suites);
    const parColonne = m.lignes[0].map((_, x) => suites(colonne(m.lignes, x)));
    const maxL = Math.max(...parLigne.map((s) => s.length));
    const maxC = Math.max(...parColonne.map((s) => s.length));
    const h = borner(zone.l * 0.038, 12, 17);
    const gauche = maxL * h * 1.3 + 8;
    const dessus = maxC * h * 1.35 + 8;
    const cote = Math.min(62, (zone.l - 20 - gauche) / n, (zone.y + zone.h - 10 - haut - dessus) / n);
    const large = gauche + cote * n;
    g = {
      ...m, n, parLigne, parColonne, h, cote,
      x0: zone.cx - large / 2 + gauche,
      y0: haut + dessus + Math.max(0, (zone.y + zone.h - 10 - haut - dessus - cote * n) * 0.3),
      // 0 : à trouver, 1 : allumée, -1 : on sait qu'elle est vide
      etat: m.lignes.map((l) => l.map(() => 0)),
      eclat: m.lignes.map((l) => l.map(() => 0)),
      reste: m.lignes.flat().filter(Boolean).length,
      rate: null, erreurs: 0, temps: 0,
    };
    for (let i = 0; i < n; i++) { finir(i, true); finir(i, false); }
    resolu = 0;
  }

  const allumees = (i, enLigne) => Array.from({ length: g.n }, (_, k) => (enLigne ? g.etat[i][k] : g.etat[k][i]) === 1);
  const faite = (i, enLigne) => String(suites(allumees(i, enLigne))) === String((enLigne ? g.parLigne : g.parColonne)[i]);
  /** Une ligne complète se barre toute seule : il ne reste qu'à penser aux autres. */
  function finir(i, enLigne) {
    if (!faite(i, enLigne)) return;
    for (let k = 0; k < g.n; k++) {
      const [x, y] = enLigne ? [k, i] : [i, k];
      if (!g.etat[y][x]) g.etat[y][x] = -1;
    }
  }

  function toucher(px, py, premier) {
    if (!g || resolu) return;
    const x = Math.floor((px - g.x0) / g.cote);
    const y = Math.floor((py - g.y0) / g.cote);
    if (x < 0 || y < 0 || x >= g.n || y >= g.n || g.etat[y][x]) return;
    const cx = g.x0 + (x + 0.5) * g.cote;
    const cy = g.y0 + (y + 0.5) * g.cote;
    scene.regarder(cx, cy);
    if (!g.lignes[y][x]) {
      // Une erreur ne casse rien : la case se barre, et un peu de temps s'en va.
      g.etat[y][x] = -1;
      g.rate = { x, y, k: 1 };
      g.erreurs += 1;
      trace = false;
      fois = 1;
      ctx.multiplier(1);
      ctx.gagnerTemps(-4);
      son.refuser();
      scene.ressentir('gene', 0.9);
      return;
    }
    g.etat[y][x] = 1;
    g.eclat[y][x] = 1;
    g.reste -= 1;
    ctx.marquer(5 * fois);
    son.cran(Math.min(12, g.n * g.n - g.reste) % 13);
    if (premier) trace = true;
    const avant = [faite(y, true), faite(x, false)].filter(Boolean).length;
    finir(y, true);
    finir(x, false);
    if (avant) {
      if (fois < 5) fois += 1;
      ctx.multiplier(fois);
      ctx.marquer(10 * avant * fois, cx, cy - g.cote * 0.4);
    }
    if (g.reste > 0) return;
    resolu = 0.001;
    trace = false;
    ctx.marquer(40 + g.n * g.n * 2 + Math.max(0, Math.round((g.n * 7 - g.temps) * 3)), zone.cx, g.y0 - 20, g.erreurs ? undefined : 'Parfait');
    ctx.gagnerTemps(Math.max(6, 18 - numero));
    ctx.annoncer(g.nom);
    son.repare();
    scene.ressentir(numero % 3 ? 'joie' : 'emerveillement', 1.6);
    scene.geste('ondes');
  }

  return {
    duree: 75,
    glisse: true,
    consigneY: zone.y + 8,
    demarrer() {
      scene.placer({ cx: zone.cx, cy: zone.y + 44 + R, R, solForce: 0 });
      scene.ressentir('concentration', Infinity);
      nouvelle();
    },
    bas(x, y) { trace = true; toucher(x, y, true); },
    bouge(x, y) { if (trace) toucher(x, y, false); },
    haut() { trace = false; },
    image(dt) {
      t += dt;
      poussieres(scene, zone, t, g.teinte, { nombre: 18, vitesse: 7 });
      elanVisible(scene, zone, fois, t, g.teinte);
      if (resolu) {
        resolu += dt;
        if (resolu > 1.5) nouvelle();
      } else g.temps += dt;
      if (g.rate && (g.rate.k -= dt * 1.8) <= 0) g.rate = null;
      const { cote, x0, y0, n, h } = g;
      const q = cote / 2 - 2;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const cx = x0 + (x + 0.5) * cote;
        const cy = y0 + (y + 0.5) * cote;
        const e = g.eclat[y][x] = Math.max(0, g.eclat[y][x] - dt * 2.4);
        const v = g.etat[y][x];
        if (v === 1) {
          const onde = resolu ? 0.5 + 0.5 * Math.sin(t * 7 - (x + y) * 0.7) : 0;
          scene.neon(NEON.boite, cx, cy, q + e * 2, q + e * 2, g.teinte, 0.62 + e * 0.5 + onde * 0.3, { p: cote * 0.16 });
        } else {
          scene.neon(NEON.boite, cx, cy, q, q, BLEU, (x + y) % 2 ? 0.34 : 0.46, { e: 1.4, p: cote * 0.16 });
          if (v === -1 && !resolu) {
            const r = cote * 0.12;
            const rate = g.rate?.x === x && g.rate.y === y ? g.rate.k : 0;
            const c = rate ? CORROMPU : BLEU;
            scene.trait(cx - r, cy - r, cx + r, cy + r, 1.6, c, 0.5 + rate);
            scene.trait(cx - r, cy + r, cx + r, cy - r, 1.6, c, 0.5 + rate);
          }
        }
      }
      // Tous les cinq, un repère plus clair, comme sur du papier quadrillé.
      if (n > 5) {
        scene.trait(x0 + 5 * cote, y0, x0 + 5 * cote, y0 + n * cote, 1.2, CYAN, 0.3);
        scene.trait(x0, y0 + 5 * cote, x0 + n * cote, y0 + 5 * cote, 1.2, CYAN, 0.3);
      }
      if (resolu) return;
      for (let i = 0; i < n; i++) {
        const [l, c] = [faite(i, true), faite(i, false)];
        const sl = g.parLigne[i].length ? g.parLigne[i] : [0];
        const sc = g.parColonne[i].length ? g.parColonne[i] : [0];
        sl.forEach((k, j) => chiffre(scene, k, x0 - 12 - (sl.length - 1 - j) * h * 1.3, y0 + (i + 0.5) * cote, h, l ? BLEU : BLANC, l ? 0.35 : 0.95));
        sc.forEach((k, j) => chiffre(scene, k, x0 + (i + 0.5) * cote, y0 - 13 - (sc.length - 1 - j) * h * 1.35, h, c ? BLEU : BLANC, c ? 0.35 : 0.95));
      }
    },
    voir: () => ({ g, prete: !resolu }),
  };
}

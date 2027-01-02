// Des joueurs automatiques pour les mini-jeux : ils jouent sans écran, à toute vitesse.
// Servent aux tests (rien ne plante, tout se termine) et à régler les paliers d'étoiles.
//   node outils/robots.mjs            tous les jeux, trois niveaux d'adresse
//   node outils/robots.mjs derive 60  un seul jeu, 60 parties
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { melanger } from '../core/hasard.js';
import derive from '../js/jeux/derive.js';
import orbites from '../js/jeux/orbites.js';
import circuit from '../js/jeux/circuit.js';
import echo from '../js/jeux/echo.js';
import douane from '../js/jeux/douane.js';
import ricochet from '../js/jeux/ricochet.js';
import lucioles from '../js/jeux/lucioles.js';
import paires from '../js/jeux/paires.js';
import tour from '../js/jeux/tour.js';
import fusion from '../js/jeux/fusion.js';
import cadence from '../js/jeux/cadence.js';
import rebond from '../js/jeux/rebond.js';
import mosaique from '../js/jeux/mosaique.js';
import liaisons from '../js/jeux/liaisons.js';
import { habiller } from '../js/jeux/variantes.js';

export const JEUX = { derive, orbites, circuit, echo, douane, ricochet, lucioles, paires, tour, fusion, cadence, rebond, mosaique, liaisons };

/** Une fausse scène et de faux sons : ils acceptent tout. */
const muet = () => new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });

const borner = (v, a, b) => Math.min(b, Math.max(a, v));

/* Chaque robot reçoit (jeu, adresse de 0 à 1, hasard) et renvoie ce qu'il fait à chaque image. */
const ROBOTS = {
  derive(jeu, adresse, hasard) {
    let voulu = null;
    let reflexion = 0;
    let bruit = 0;
    return (dt) => {
      const v = jeu.voir();
      reflexion -= dt;
      if (reflexion <= 0) {
        reflexion = 0.30 - 0.20 * adresse;
        bruit = (hasard() - 0.5) * 46 * (1 - adresse);
        let meilleur = Infinity;
        for (let i = 0; i <= 26; i++) {
          const x = v.gauche + ((v.droite - v.gauche) * i) / 26;
          let cout = Math.abs(x - v.elle.x) * 0.05;
          for (const o of v.dangers) {
            const dy = v.elle.y - o.y;
            const bord = o.r + v.touche + 10;
            if (dy < -bord || dy > 260 + 190 * adresse) continue;
            const temps = Math.max(0, dy - bord) / v.vitesse;
            // Traverser un obstacle qui est à sa hauteur, c'est le toucher.
            if (o.genre !== 'porte' && dy < bord + 30 && (o.x - v.elle.x) * (o.x - x) < 0) cout += 900;
            const marge = o.genre === 'porte' ? o.trou / 2 - v.touche - 6 - Math.abs(x - o.x) : Math.abs(x - o.x) - o.r - v.touche - 8;
            if (marge < 0) cout += (260 + Math.min(0, marge) * -3) / (0.3 + temps);
            // Peut-on y arriver à temps ?
            if (Math.abs(x - v.elle.x) / 640 > temps + 0.05 && marge < 0) cout += 200;
          }
          for (const l of v.lumieres) {
            const dy = v.elle.y - l.y;
            if (dy > 0 && dy < 330 && Math.abs(l.x - x) < 24) cout -= 13 / (0.4 + dy / v.vitesse);
          }
          if (cout < meilleur) {
            meilleur = cout;
            voulu = x;
          }
        }
      }
      const pas = (520 + 700 * adresse) * dt;
      jeu.haut();
      jeu.bas(0, 0);
      jeu.bouge(borner(voulu + bruit - v.cible.x, -pas, pas) / 1.25, 0);
    };
  },

  orbites(jeu, adresse, hasard) {
    let delai = 0;
    return (dt) => {
      const v = jeu.voir();
      delai -= dt;
      if (delai > 0) return;
      const devant = (k) => {
        let danger = Infinity;
        for (const b of v.barres) {
          if (b.k !== k || b.fin !== undefined) continue;
          const d = v.ecartAngle(b.a, v.a) * v.sens;
          if (d > -b.demi - 0.3 && d < 2) danger = Math.min(danger, d - b.demi - (v.R * 0.42) / v.rayons[k]);
        }
        let lumiere = Infinity;
        for (const l of v.lumieres) {
          const d = v.ecartAngle(l.a, v.a) * v.sens;
          if (l.k === k && d > 0) lumiere = Math.min(lumiere, d);
        }
        return { danger, lumiere };
      };
      const ici = devant(v.orbite);
      const la = devant(1 - v.orbite);
      const reaction = v.w * (0.20 + 0.10 * (1 - adresse));
      const passage = v.w * 0.17;
      const sur = la.danger > passage + 0.12;
      let change = false;
      if (ici.danger < reaction + 0.18 && la.danger > ici.danger) change = true;
      else if (sur && la.lumiere < ici.lumiere && la.lumiere < 0.75 && la.lumiere > passage && la.danger > la.lumiere + 0.1) change = true;
      if (!change) return;
      if (hasard() < 0.10 * (1 - adresse)) { delai = 0.22; return; } // il hésite
      jeu.bas(0, 0);
      delai = 0.17 + 0.12 * (1 - adresse);
    };
  },

  circuit(jeu, adresse, hasard) {
    let vu = null;
    let plan = [];
    let attente = 0;
    const V = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    function resoudre(g, tourner) {
      const pris = new Set();
      const tours = new Map();
      const aller = (x, y, entree) => {
        const i = y * g.n + x;
        if (x < 0 || y < 0 || x >= g.n || y >= g.m || pris.has(i)) return false;
        pris.add(i);
        const c = g.cases[i];
        for (let q = 0; q < (c.fixe ? 1 : 4); q++) {
          const tour = c.tour + q;
          const m = tourner(c.masque, tour);
          if (!(m & (1 << entree))) continue;
          tours.set(i, q);
          if (y === 0 && x === g.sortie && m & 1) return true;
          for (let d = 0; d < 4; d++) {
            if (d === entree || !(m & (1 << d))) continue;
            if (aller(x + V[d][0], y + V[d][1], (d + 2) % 4)) return true;
          }
          tours.delete(i);
        }
        pris.delete(i);
        return false;
      };
      return aller(g.depart, g.m - 1, 2) ? tours : null;
    }
    return (dt) => {
      const { grille: g, resolu, tourner } = jeu.voir();
      if (!g || resolu) return;
      if (g !== vu) {
        vu = g;
        const tours = resoudre(g, tourner);
        if (!tours) throw new Error('Circuit : grille sans solution');
        plan = [...tours].flatMap(([i, q]) => Array(q).fill(i));
        // Un humain tâtonne : quelques gestes en trop, et du temps pour comprendre.
        const trop = Math.round(plan.length * (1 - adresse) * 0.9);
        for (let k = 0; k < trop; k++) plan.splice(Math.floor(hasard() * plan.length), 0, ...Array(4).fill(plan[Math.floor(hasard() * plan.length)] ?? 0));
        attente = 0.5 + (1.5 - adresse) * 0.16 * g.n * g.m;
      }
      attente -= dt;
      if (attente > 0 || !plan.length) return;
      const i = plan.shift();
      jeu.bas(g.x0 + ((i % g.n) + 0.5) * g.cote, g.y0 + (Math.floor(i / g.n) + 0.5) * g.cote);
      attente = 0.40 - 0.24 * adresse;
    };
  },

  echo(jeu, adresse, hasard) {
    let attente = 0;
    return (dt) => {
      const v = jeu.voir();
      if (v.etape !== 'joue') { attente = 0.45; return; }
      attente -= dt;
      if (attente > 0) return;
      const n = v.suite.length;
      const oubli = Math.max(0.004, (n - (4 + 5 * adresse)) * 0.014);
      const i = hasard() < oubli ? (v.attendu + 1) % 6 : v.attendu;
      jeu.bas(...v.place(i));
      attente = 0.5 - 0.22 * adresse;
    };
  },

  douane(jeu, adresse, hasard) {
    let vu = null;
    let decision = 0;
    return () => {
      const v = jeu.voir();
      if (!v.paquet) return;
      if (v.paquet !== vu) {
        vu = v.paquet;
        decision = 1.25 - 0.62 * adresse + hasard() * 0.45;
      }
      if (v.paquet.age < Math.min(decision, v.paquet.limite - 0.06 + (hasard() - adresse) * 0.05)) return;
      const erreur = 0.10 - 0.075 * adresse + (v.paquet.limite < 1.7 ? 0.05 : 0);
      const admettre = hasard() < erreur ? !v.paquet.admis : v.paquet.admis;
      jeu.bas(v.zone.cx, 0);
      jeu.bouge(v.zone.cx + (admettre ? 90 : -90), 0);
      jeu.haut(v.zone.cx, 0);
    };
  },

  lucioles(jeu, adresse, hasard) {
    let attente = 0;
    return (dt) => {
      attente -= dt;
      if (attente > 0) return;
      const cible = jeu.voir().points.find((p) => !p.rose && p.age > 0.5 - 0.3 * adresse);
      if (!cible) return;
      jeu.bas(cible.x, cible.y);
      attente = 0.55 - 0.35 * adresse + hasard() * 0.15;
    };
  },

  paires(jeu, adresse, hasard) {
    const retenues = new Map(); // carte -> signe
    let attente = 0;
    let vues = null;
    return (dt) => {
      const v = jeu.voir();
      if (v.cartes !== vues) {
        vues = v.cartes;
        retenues.clear();
      }
      for (const i of v.ouvertes) retenues.set(i, v.cartes[i].signe);
      attente -= dt;
      if (attente > 0 || !v.prete) return;
      const libres = v.cartes.map((k, i) => i).filter((i) => !v.cartes[i].trouvee && !v.ouvertes.includes(i));
      if (!libres.length) return;
      const sait = (signe) => hasard() < 0.25 + 0.7 * adresse && libres.find((i) => retenues.get(i) === signe);
      let choix = v.ouvertes.length ? sait(v.cartes[v.ouvertes[0]].signe) : libres.find((i) => libres.some((j) => j !== i && retenues.get(j) === retenues.get(i) && retenues.has(i)));
      if (typeof choix !== 'number') choix = libres[Math.floor(hasard() * libres.length)];
      jeu.bas(v.cartes[choix].x, v.cartes[choix].y);
      attente = 1.1 - 0.7 * adresse;
    };
  },

  tour(jeu, adresse, hasard) {
    let attente = 0.5;
    let vise = 0;
    return (dt) => {
      const v = jeu.voir();
      attente -= dt;
      if (attente > 0 || !v.mobile) return;
      // Il touche quand le palier passe près du but, avec une erreur qui dépend de l'adresse.
      const ecart = v.mobile.x - v.dessus.x - vise;
      if (Math.abs(ecart) > Math.abs(v.mobile.v) * dt) return;
      jeu.bas(0, 0);
      attente = 0.35;
      vise = (hasard() - 0.5) * 90 * (1.05 - adresse);
    };
  },

  /** Il lâche au-dessus d'une pareille, sinon à côté d'une à peine plus grande, sinon là où c'est bas. */
  fusion(jeu, adresse, hasard) {
    let attente = 0.5;
    return (dt) => {
      const v = jeu.voir();
      attente -= dt;
      if (attente > 0 || v.recharge > 0) return;
      attente = 0.75 - adresse * 0.25;
      let mieux = -Infinity;
      let ou = (v.g + v.d) / 2;
      for (let i = 0; i <= 24; i++) {
        const x = v.g + ((v.d - v.g) * i) / 24;
        const r = v.rayon(v.tenue);
        const dessous = v.billes.filter((b) => Math.abs(b.x - x) < b.r + r * 0.6).sort((a, b) => (a.y - a.r) - (b.y - b.r))[0];
        const haut = dessous ? dessous.y - dessous.r : v.sol;
        let note = (haut - v.ligne) / 90 + (hasard() - 0.5) * 7 * (1.05 - adresse);
        if (dessous?.n === v.tenue) note += 6;
        else if (dessous && dessous.n === v.tenue + 1) note += 1.4;
        if (note > mieux) { mieux = note; ou = x; }
      }
      jeu.bas(ou, 0);
      jeu.haut(ou, 0);
    };
  },

  cadence(jeu, adresse, hasard) {
    const vues = new Map();
    return () => {
      const v = jeu.voir();
      for (const n of v.notes) {
        if (n.fait || n.rate) continue;
        if (!vues.has(n)) vues.set(n, hasard() < 0.09 * (1.02 - adresse) ? null : (hasard() - 0.5) * 0.36 * (1.1 - adresse));
        const ecart = vues.get(n);
        if (ecart !== null && v.t >= n.quand + ecart && !n.essaye) { n.essaye = true; jeu.bas(v.xDe(n.k), v.but); }
      }
    };
  },

  /** Il vise le palier le plus haut qu'il peut atteindre, en évitant ce qui est rose. */
  rebond(jeu, adresse, hasard) {
    let but = null;
    let revoir = 0;
    return (dt) => {
      const v = jeu.voir();
      revoir -= dt;
      if (revoir <= 0 || !but || but.casse) {
        revoir = 0.28 - adresse * 0.16;
        const possibles = v.paliers.filter((p) => !p.casse && p.alt > v.vue + 6 && p.alt < v.elle.y + (v.elle.vy > 0 ? (v.elle.vy ** 2) / (2 * v.G) - 14 : -4));
        const note = (p) => p.alt - Math.abs(p.x - v.elle.x) * 0.3 - (p.genre === 'fragile' ? 30 : 0) - (v.choses.some((c) => c.genre === 'danger' && Math.hypot(c.x - p.x, c.alt - p.alt) < 90) ? 160 : 0) + (hasard() - 0.5) * 190 * (1.05 - adresse);
        but = possibles.sort((a, b) => note(b) - note(a))[0] ?? but;
        if (but) but.erreur = (hasard() - 0.5) * 84 * (1.05 - adresse);
      }
      if (but) jeu[but.tenu ? 'bouge' : 'bas'](but.x + (but.erreur ?? 0), 0);
    };
  },

  /** Il raisonne plus ou moins vite, et se trompe parfois de case. */
  mosaique(jeu, adresse, hasard) {
    let attente = 1.2;
    return (dt) => {
      const { g, prete } = jeu.voir();
      attente -= dt;
      if (attente > 0) return;
      if (!prete) { attente = 1.2 - adresse * 0.6; return; }
      attente = (1.9 - adresse * 1.35) * (0.6 + hasard() * 0.8);
      const libres = [];
      g.etat.forEach((l, y) => l.forEach((v, x) => { if (!v) libres.push([x, y, g.lignes[y][x]]); }));
      const faux = hasard() < 0.13 * (1.02 - adresse);
      const choix = libres.filter((c) => c[2] !== faux);
      const [x, y] = (choix.length ? choix : libres)[Math.floor(hasard() * (choix.length || libres.length))];
      jeu.bas(g.x0 + (x + 0.5) * g.cote, g.y0 + (y + 0.5) * g.cote);
      jeu.haut();
    };
  },

  /** Il tire les fils de la solution, case après case ; moins adroit, il en lâche en route et recommence. */
  liaisons(jeu, adresse, hasard) {
    let attente = 1;
    let suite = null;
    return (dt) => {
      const { g, prete, centre } = jeu.voir();
      attente -= dt;
      if (attente > 0) return;
      if (!prete) { suite = null; attente = 1 - adresse * 0.5; return; }
      if (!suite?.reste.length) {
        if (suite) jeu.haut();
        const i = g.faits.findIndex((f) => !f);
        if (i < 0) return;
        suite = { i, reste: [...g.solution[i]], pose: false };
        attente = (2.4 - adresse * 1.9) * (0.5 + hasard());
        return;
      }
      if (suite.pose && hasard() < 0.035 * (1 - adresse)) { jeu.haut(); suite = null; attente = 0.8; return; }
      jeu[suite.pose ? 'bouge' : 'bas'](...centre(suite.reste.shift()));
      suite.pose = true;
      attente = 0.16 - adresse * 0.11;
    };
  },

  ricochet(jeu, adresse, hasard) {
    let attente = 0;
    return (dt) => {
      const v = jeu.voir();
      if (v.etape !== 'vise') { attente = 0.7; return; }
      attente -= dt;
      if (attente > 0) return;
      attente = 0.7;
      let mieux = null;
      const essais = Math.round(3 + adresse * 22);
      for (let k = 0; k < essais; k++) {
        const a = -Math.PI / 2 + (hasard() - 0.5) * 2.4;
        const b = { x: v.depart.x, y: v.depart.y, vx: Math.cos(a) * v.VITESSE, vy: Math.sin(a) * v.VITESSE };
        let touches = 0;
        for (let i = 0; i < 420 && touches < 1 + adresse * 4; i++) if (v.pas(b, 0.004, true) === 'cristal') touches += 1;
        if (!mieux || touches > mieux.touches) mieux = { a, touches };
      }
      const a = mieux.a + (hasard() - 0.5) * 0.16 * (1 - adresse);
      jeu.bas(200, 500);
      jeu.bouge(200 - Math.cos(a) * 130, 500 - Math.sin(a) * 130);
      jeu.haut(0, 0);
    };
  },
};

/** Joue une partie entière. Renvoie { score, duree, fini }. robot = null : personne ne touche l'écran. */
export function jouerPartie(nom, { graine = 1, adresse = 0.5, robot = true, variante = null, zone, limite = 900, pas = 1 / 60, surImage } = {}) {
  let g = graine * 7919 + 13;
  const hasard = () => melanger((g = (g + 0x6d2b79f5) | 0));
  zone ??= { x: 0, y: 126, l: 402, h: 708 };
  zone = { ...zone, cx: zone.x + zone.l / 2, cy: zone.y + zone.h / 2 };
  const scene = muet();
  scene.place = { cx: 200, cy: 300, R: 40 };
  const p = { score: 0, vies: 0, temps: 0, fini: false, duree: 0, blessures: 0, essais: 0 };
  const ctx = {
    scene, zone, son: muet(), hasard,
    get temps() { return p.temps; },
    enCours: () => !p.fini,
    marquer(n) {
      if (!Number.isFinite(n) || n < 0) throw new Error(`${nom} : points invalides (${n})`);
      if (!p.fini) p.score += n;
    },
    multiplier() {}, annoncer() {}, consigne() {}, tampon() {},
    blesser() {
      p.blessures += 1;
      p.vies -= 1;
      if (p.vies <= 0) p.fini = true;
    },
    essais(n) { p.essais = n; },
    gagnerTemps(s) { p.temps = Math.max(0, Math.min(p.temps + s, 99)); },
    terminer() { p.fini = true; },
  };
  const jeu = variante ? habiller(variante, JEUX[nom], ctx) : JEUX[nom](ctx);
  p.vies = jeu.vies ?? 0;
  p.temps = jeu.duree ?? 0;
  jeu.demarrer();
  // Le robot vise dans le jeu ; un doigt, lui, toucherait l'écran transformé.
  const main = variante ? { ...jeu, bas: (x, y) => jeu.bas(...jeu.toucher(x, y)), bouge: (x, y) => jeu.bouge(...jeu.toucher(x, y)), haut: (x, y) => jeu.haut(x, y) } : jeu;
  const agir = typeof robot === 'function' ? robot(main, adresse, hasard) : robot ? ROBOTS[nom](main, adresse, hasard) : () => {};
  while (!p.fini && p.duree < limite) {
    p.duree += pas;
    if (jeu.duree) {
      p.temps -= pas;
      if (p.temps <= 0) p.fini = true;
    }
    agir(pas);
    if (!p.fini) jeu.image(pas);
    surImage?.(jeu, p);
  }
  return p;
}

/* ------------------------------ Étalonnage ------------------------------ */

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [, , seul, combien = '40'] = process.argv;
  const fiches = JSON.parse(readFileSync(new URL('../data/jeux.json', import.meta.url), 'utf8'));
  for (const nom of seul ? [seul] : Object.keys(JEUX)) {
    const { paliers } = fiches.find((j) => j.id === nom);
    console.log(`\n${nom}  paliers ${paliers.join(' / ')}`);
    for (const [qui, adresse] of [['débute', 0.1], ['moyen', 0.45], ['habile', 0.75], ['expert', 1]]) {
      const parties = Array.from({ length: Number(combien) }, (_, i) => jouerPartie(nom, { graine: i + 1, adresse })).sort((a, b) => a.score - b.score);
      const q = (k) => parties[Math.floor((parties.length - 1) * k)];
      const duree = [...parties].sort((a, b) => a.duree - b.duree)[Math.floor(parties.length / 2)].duree;
      const etoiles = [1, 2, 3].map((n) => `${Math.round((parties.filter((x) => x.score >= paliers[n - 1]).length / parties.length) * 100)} %`);
      console.log(`  ${qui.padEnd(7)} score ${String(q(0.1).score).padStart(6)} ${String(q(0.5).score).padStart(6)} ${String(q(0.9).score).padStart(6)}   ${Math.round(duree)} s   étoiles ${etoiles.join(' ')}`);
    }
  }
}

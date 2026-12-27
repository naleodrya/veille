// Paires : des cartes retournées, deux à deux. Chaque grille finie rend un peu de temps.
import { NEON } from '../rendu/scene.js';
import { poussieres, elanVisible } from './fond.js';
import { CYAN, BLEU, BLANC, VIOLET, ROSE, VERT, AMBRE, borner } from './couleurs.js';

const TEINTES = [CYAN, AMBRE, VIOLET, ROSE, BLANC, VERT, [0.30, 0.56, 1.0], [1.0, 0.45, 0.35]];

export default function paires(ctx) {
  const { scene, zone, son, hasard } = ctx;
  const R = borner(zone.l * 0.05, 16, 23);
  const haut = zone.y + 68 + R * 3.2;
  const colonnes = 4;
  const cote = Math.min((zone.l - 36) / colonnes, (zone.y + zone.h - haut - 8) / 4);
  const x0 = zone.cx - (cote * colonnes) / 2;
  let grille = 0;
  let cartes = [];
  let ouvertes = [];
  let attente = 0;
  let voile = 0; // temps pendant lequel toutes les cartes restent visibles
  let fois = 1;
  let t = 0;

  function distribuer() {
    const lignes = grille ? 4 : 3;
    const signes = [];
    for (let i = 0; i < (colonnes * lignes) / 2; i++) signes.push(i, i);
    for (let i = signes.length - 1; i > 0; i--) {
      const j = Math.floor(hasard() * (i + 1));
      [signes[i], signes[j]] = [signes[j], signes[i]];
    }
    cartes = signes.map((signe, i) => ({
      signe,
      trouvee: false,
      x: x0 + (i % colonnes) * cote + cote / 2,
      y: haut + Math.floor(i / colonnes) * cote + cote / 2,
    }));
    ouvertes = [];
    voile = grille ? 1.6 : 2;
    ctx.consigne('Regarde bien');
  }

  function dessinerSigne(n, x, y, r) {
    const c = TEINTES[n];
    if (n === 0) scene.neon(NEON.eclat, x, y, r * 1.2, r * 1.2, c, 1);
    else if (n === 1) scene.neon(NEON.disque, x, y, r * 0.8, r * 0.8, c, 1, { e: 2.4 });
    else if (n === 2) scene.neon(NEON.triangle, x, y, r, r, c, 1, { e: 2.4 });
    else if (n === 3) scene.neon(NEON.boite, x, y, r * 0.7, r * 0.7, c, 1, { e: 2.4, p: 2 });
    else if (n === 4) {
      scene.trait(x - r * 0.8, y, x + r * 0.8, y, 2.4, c, 1);
      scene.trait(x, y - r * 0.8, x, y + r * 0.8, 2.4, c, 1);
    } else if (n === 5) {
      scene.trait(x - r * 0.8, y - r * 0.45, x + r * 0.8, y - r * 0.45, 2.4, c, 1);
      scene.trait(x - r * 0.8, y + r * 0.45, x + r * 0.8, y + r * 0.45, 2.4, c, 1);
    } else if (n === 6) scene.neon(NEON.hexagone, x, y, r * 0.9, r * 0.9, c, 1, { e: 2.4 });
    else {
      scene.trait(x - r * 0.7, y - r * 0.7, x + r * 0.7, y + r * 0.7, 2.4, c, 1);
      scene.trait(x + r * 0.7, y - r * 0.7, x - r * 0.7, y + r * 0.7, 2.4, c, 1);
    }
  }

  return {
    duree: 60,
    consigneY: zone.y + 6,
    demarrer() {
      scene.placer({ cx: zone.cx, cy: zone.y + 66 + R, R, solForce: 0 });
      scene.ressentir('curiosite', Infinity);
      distribuer();
    },
    bas(x, y) {
      if (voile > 0 || attente > 0) return;
      const i = cartes.findIndex((k) => Math.abs(k.x - x) < cote / 2 && Math.abs(k.y - y) < cote / 2);
      if (i < 0 || cartes[i].trouvee || ouvertes.includes(i)) return;
      ouvertes.push(i);
      son.echo(cartes[i].signe % 6);
      scene.regarder(cartes[i].x, cartes[i].y);
      if (ouvertes.length < 2) return;
      const [a, b] = ouvertes.map((k) => cartes[k]);
      if (a.signe !== b.signe) {
        attente = 0.7;
        fois = 1;
        ctx.multiplier(1);
        return;
      }
      a.trouvee = b.trouvee = true;
      ouvertes = [];
      ctx.marquer(40 * fois, b.x, b.y - cote * 0.3);
      if (fois < 5) ctx.multiplier(++fois);
      scene.gerbe(a.x, a.y, 10, TEINTES[a.signe], 0.5);
      scene.gerbe(b.x, b.y, 10, TEINTES[b.signe], 0.5);
      scene.ressentir('joie', 0.8);
      if (cartes.every((k) => k.trouvee)) {
        grille += 1;
        ctx.marquer(100, zone.cx, haut);
        const rendu = Math.max(0, 22 - grille * 4);
        if (rendu) ctx.gagnerTemps(rendu);
        son.vague();
        scene.geste('ondes');
        attente = 0.6;
      }
    },
    image(dt) {
      if (voile > 0) {
        voile -= dt;
        if (voile <= 0) ctx.consigne(null);
      }
      if (attente > 0) {
        attente -= dt;
        if (attente <= 0) {
          if (cartes.every((k) => k.trouvee)) distribuer();
          else ouvertes = [];
        }
      }
      t += dt;
      poussieres(scene, zone, t, VIOLET, { nombre: 30, vitesse: 8 });
      elanVisible(scene, zone, fois, t, VIOLET);
      const q = cote * 0.44;
      cartes.forEach((k, i) => {
        const vue = voile > 0 || k.trouvee || ouvertes.includes(i);
        const souffle = vue ? 0 : Math.max(0, Math.sin(t * 1.8 - i * 0.45)) * 0.3;
        scene.neon(NEON.boite, k.x, k.y, q, q, vue ? TEINTES[k.signe] : BLEU, vue ? (k.trouvee ? 0.25 : 0.85) : 0.55 + souffle, { e: 2, p: 9 });
        if (k.trouvee) scene.neon(NEON.halo, k.x, k.y, q * 1.7, q * 1.7, TEINTES[k.signe], 0.12 + Math.sin(t * 2 + i) * 0.04);
        if (vue) dessinerSigne(k.signe, k.x, k.y, q * 0.5);
        else scene.neon(NEON.disque, k.x, k.y, 4, 4, BLEU, 0.8);
      });
    },
    voir: () => ({ cartes, ouvertes, prete: voile <= 0 && attente <= 0 }),
  };
}

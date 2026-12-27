// Dérive : elle remonte le courant de données. Attraper la lumière, éviter la corruption.
import { NEON } from '../rendu/scene.js';
import { CYAN, BLEU, BLANC, CORROMPU, VERT, VIOLET, AMBRE, meler, borner, entre, suivre } from './couleurs.js';

const BONUS = {
  bouclier: { couleur: VERT, duree: 14 },
  aimant: { couleur: VIOLET, duree: 7 },
  ralenti: { couleur: AMBRE, duree: 5 },
};

export default function derive(ctx) {
  const { scene, zone, son, hasard } = ctx;
  const R = borner(zone.l * 0.066, 20, 30);
  const touche = R * 0.56; // rayon de collision, plus petit qu'elle : la partie est indulgente
  const gauche = zone.x + 16;
  const droite = zone.x + zone.l - 16;
  const largeur = droite - gauche;
  const elle = { x: zone.cx, y: zone.y + zone.h * 0.74 };
  const cible = { ...elle };
  let ancre = null;
  let t = 0;
  let distance = 0;
  let reste = 0;
  let prochain = 0.5;
  let prochainBonus = 13;
  let serie = 0;
  let fois = 1;
  let invincible = 0;
  let dernierMotif = null;
  let lumieres = [];
  let dangers = [];
  let bonus = [];
  const effets = { bouclier: 0, aimant: 0, ralenti: 0 };
  const sillage = [];
  const filets = Array.from({ length: 24 }, () => ({ x: zone.x + hasard() * zone.l, y: hasard() * zone.h, z: 0.3 + hasard() * 0.7 }));

  const niveau = () => borner(t / 80, 0, 1);
  const vitesse = () => entre(195, 420, niveau()) * (zone.h / 770) * (effets.ralenti > 0 ? 0.55 : 1);
  const lumiere = (x, y) => lumieres.push({ x: borner(x, gauche + 8, droite - 8), y, p: hasard() * 6 });

  /* Chaque motif arrive par le haut ; il renvoie la hauteur qu'il occupe. */
  const motifs = {
    ruban(y) {
      const x0 = gauche + 60 + hasard() * (largeur - 120);
      const sens = hasard() < 0.5 ? -1 : 1;
      const ampli = 30 + hasard() * 55;
      for (let i = 0; i < 8; i++) lumiere(x0 + Math.sin(i * 0.55) * ampli * sens, y - i * 31);
      return 250;
    },
    semis(y, d) {
      const colonnes = 5;
      const libre = Math.floor(hasard() * colonnes);
      const combien = 2 + Math.floor(d * 2.6);
      const places = [0, 1, 2, 3, 4].filter((c) => c !== libre).sort(() => hasard() - 0.5).slice(0, combien);
      for (const c of places) {
        const r = 15 + hasard() * 9;
        dangers.push({ genre: 'bloc', x: gauche + ((c + 0.5) * largeur) / colonnes, y: y - hasard() * 70, r, rot: hasard() * 6, w: hasard() * 2 - 1 });
      }
      lumiere(gauche + ((libre + 0.5) * largeur) / colonnes, y - 20);
      lumiere(gauche + ((libre + 0.5) * largeur) / colonnes, y - 52);
      return 110;
    },
    porte(y, d) {
      const trou = entre(172, 112, d);
      const x = gauche + trou / 2 + hasard() * (largeur - trou);
      const danse = d > 0.45 ? 34 * hasard() : 0;
      dangers.push({ genre: 'porte', x, y, r: 8, trou, danse, base: x, phase: hasard() * 6 });
      for (let i = 0; i < 3; i++) lumiere(x, y + 26 - i * 28);
      return 80;
    },
    diagonale(y, d) {
      const sens = hasard() < 0.5 ? 1 : -1;
      const n = 4;
      for (let i = 0; i < n; i++) {
        const k = (i / n) * 0.78;
        dangers.push({ genre: 'mine', x: sens > 0 ? gauche + 14 + k * largeur : droite - 14 - k * largeur, y: y - i * 46, r: 12 + d * 3, p: i });
      }
      lumiere(sens > 0 ? droite - 24 : gauche + 24, y - 100);
      lumiere(sens > 0 ? droite - 24 : gauche + 24, y - 136);
      return 200;
    },
    balancier(y, d) {
      dangers.push({ genre: 'balancier', x: zone.cx, y, r: 22, base: zone.cx, ampli: largeur * 0.36, phase: hasard() * 6, w: 1.5 + d });
      return 90;
    },
    couloir(y) {
      const x = gauche + 90 + hasard() * (largeur - 180);
      const pente = (hasard() - 0.5) * 70;
      for (let i = 0; i < 4; i++) {
        const cx = borner(x + pente * (i / 3), gauche + 72, droite - 72);
        dangers.push({ genre: 'mine', x: cx - 66, y: y - i * 52, r: 12, p: i }, { genre: 'mine', x: cx + 66, y: y - i * 52, r: 12, p: i + 2 });
        lumiere(cx, y - i * 52);
      }
      return 230;
    },
  };
  const choisirMotif = (d) => {
    const permis = ['semis', 'semis', 'ruban', 'porte', ...(d > 0.12 ? ['diagonale', 'couloir'] : []), ...(d > 0.28 ? ['balancier', 'porte', 'semis'] : [])]
      .filter((m) => m !== dernierMotif);
    return permis[Math.floor(hasard() * permis.length)];
  };

  function heurte(o) {
    if (o.genre === 'porte') {
      if (Math.abs(elle.y - o.y) > o.r + touche) return false;
      return Math.abs(elle.x - o.x) > o.trou / 2 - touche;
    }
    return Math.hypot(elle.x - o.x, elle.y - o.y) < o.r + touche;
  }

  function choc(o) {
    if (effets.bouclier > 0) {
      effets.bouclier = 0;
      invincible = 1;
      son.finCharge('deborde');
      scene.gerbe(elle.x, elle.y, 40, VERT, 1);
      o.passe = true;
      return;
    }
    serie = 0;
    fois = 1;
    ctx.multiplier(1);
    invincible = 1.5;
    ctx.blesser(elle.x, elle.y);
  }

  return {
    glisse: true,
    vies: 3,
    demarrer() {
      scene.placer({ cx: elle.x, cy: elle.y, R, solForce: 0 });
      scene.ressentir('concentration', Infinity);
    },
    // Le doigt se pose n'importe où : elle suit son déplacement, pas sa position.
    bas(x, y) { ancre = { x, y, ex: cible.x, ey: cible.y }; },
    bouge(x, y) {
      if (!ancre) return;
      cible.x = ancre.ex + (x - ancre.x) * 1.25;
      cible.y = ancre.ey + (y - ancre.y) * 1.25;
      const bx = borner(cible.x, gauche + R * 0.7, droite - R * 0.7);
      const by = borner(cible.y, zone.y + zone.h * 0.3, zone.y + zone.h - R * 1.6);
      // Au bord, le point de départ glisse : le doigt répond tout de suite en repartant.
      ancre.ex += bx - cible.x;
      ancre.ey += by - cible.y;
      cible.x = bx;
      cible.y = by;
    },
    haut() { ancre = null; },

    image(dt) {
      t += dt;
      const v = vitesse();
      const pas = v * dt;
      const d = niveau();
      invincible = Math.max(0, invincible - dt);
      for (const k of Object.keys(effets)) effets[k] = Math.max(0, effets[k] - dt);

      if (dt) {
        distance += pas;
        reste += pas / 15;
        if (reste >= 1) {
          ctx.marquer(Math.floor(reste));
          reste %= 1;
        }
        prochain -= pas / 200;
        if (prochain <= 0) {
          dernierMotif = choisirMotif(d);
          const occupe = motifs[dernierMotif](zone.y - 40, d);
          prochain = (occupe + entre(120, 66, d)) / 200;
        }
        prochainBonus -= dt;
        if (prochainBonus <= 0) {
          prochainBonus = 15 + hasard() * 6;
          const noms = Object.keys(BONUS);
          bonus.push({ genre: noms[Math.floor(hasard() * noms.length)], x: gauche + 40 + hasard() * (largeur - 80), y: zone.y - 90 });
        }
        elle.x = suivre(elle.x, cible.x, 17, dt);
        elle.y = suivre(elle.y, cible.y, 17, dt);
      }
      scene.placer({ cx: elle.x, cy: elle.y, R }, true);
      scene.fixer(borner((cible.x - elle.x) / 40, -0.8, 0.8), 0.45);
      scene.lumiere = invincible > 0 ? 0.55 + 0.45 * Math.sin(t * 34) : 1;

      // Le courant
      for (const f of filets) {
        f.y += pas * (0.7 + f.z * 0.9);
        if (f.y > zone.h + 40) {
          f.y = -40;
          f.x = zone.x + hasard() * zone.l;
        }
        scene.neon(NEON.boite, f.x, zone.y + f.y, 0.8, 9 + v * 0.05 * f.z, BLEU, 0.10 + 0.16 * f.z, { p: 0.8 });
      }
      for (const p of sillage) p.y += pas * 0.9;
      if (dt) sillage.unshift({ x: elle.x, y: elle.y + R * 0.7 });
      sillage.length = Math.min(sillage.length, 13);
      sillage.forEach((p, i) => scene.neon(NEON.halo, p.x, p.y, R * (0.9 - i * 0.05), R * (0.9 - i * 0.05), CYAN, 0.16 * (1 - i / 13)));

      // La lumière à prendre
      const attire = effets.aimant > 0 ? 190 : 0;
      lumieres = lumieres.filter((l) => {
        l.y += pas;
        const dx = elle.x - l.x;
        const dy = elle.y - l.y;
        const ecart = Math.hypot(dx, dy);
        if (attire && ecart < attire && dt) {
          const k = Math.min(1, (dt * 620) / (ecart + 1));
          l.x += dx * k;
          l.y += dy * k;
        }
        if (ecart < R * 0.95 + 9) {
          serie += 1;
          if (serie % 14 === 0 && fois < 5) {
            fois += 1;
            ctx.multiplier(fois);
          }
          ctx.marquer(10 * fois);
          son.etincelle(serie);
          scene.gerbe(l.x, l.y, 4, CYAN, 0.35);
          scene.parler(0.4);
          return false;
        }
        const e = 7.5 + Math.sin(t * 5 + l.p) * 1.4;
        scene.neon(NEON.eclat, l.x, l.y, e, e, BLANC, 1.05);
        scene.neon(NEON.halo, l.x, l.y, 19, 19, CYAN, 0.34);
        return l.y < zone.y + zone.h + 30;
      });

      bonus = bonus.filter((b) => {
        b.y += pas * 0.85;
        const { couleur } = BONUS[b.genre];
        if (Math.hypot(elle.x - b.x, elle.y - b.y) < R + 15) {
          effets[b.genre] = BONUS[b.genre].duree;
          son.bonus();
          scene.gerbe(b.x, b.y, 26, couleur, 0.9);
          ctx.annoncer({ bouclier: 'Bouclier', aimant: 'Aimant', ralenti: 'Ralenti' }[b.genre]);
          return false;
        }
        scene.neon(NEON.disque, b.x, b.y, 17, 17, couleur, 0.9, { e: 2 });
        dessinerBonus(b.genre, b.x, b.y, couleur);
        scene.neon(NEON.halo, b.x, b.y, 42, 42, couleur, 0.3 + 0.12 * Math.sin(t * 5));
        return b.y < zone.y + zone.h + 40;
      });

      // La corruption à éviter
      dangers = dangers.filter((o) => {
        o.y += pas;
        if (o.genre === 'porte' && o.danse) o.x = borner(o.base + Math.sin(t * 1.5 + o.phase) * o.danse, gauche + o.trou / 2, droite - o.trou / 2);
        if (o.genre === 'balancier') o.x = o.base + Math.sin(t * o.w + o.phase) * o.ampli;
        if (dt && !o.passe && invincible <= 0 && heurte(o)) choc(o);
        if (dt && !o.passe && o.y > elle.y + o.r + touche) {
          o.passe = true;
          if (o.genre !== 'porte' && Math.abs(o.x - elle.x) < o.r + touche + 13 && invincible <= 0) {
            ctx.marquer(5 * fois, o.x, elle.y - 26, 'frôlé');
            son.frole();
          }
        }
        dessinerDanger(o);
        return o.y < zone.y + zone.h + 50;
      });

      if (effets.bouclier > 0) {
        const fin = effets.bouclier < 2.5 ? 0.5 + 0.5 * Math.sin(t * 14) : 1;
        scene.neon(NEON.disque, elle.x, elle.y, R * 1.62, R * 1.62, VERT, 0.8 * fin, { e: 2 });
      }
      if (effets.aimant > 0) scene.neon(NEON.disque, elle.x, elle.y, 40 + ((t * 90) % 60), 40 + ((t * 90) % 60), VIOLET, 0.3 * (1 - ((t * 90) % 60) / 60), { e: 1.5 });
      if (effets.ralenti > 0) scene.neon(NEON.halo, elle.x, elle.y, 120, 120, AMBRE, 0.12);
    },
    /** Pour les parties automatiques des tests. */
    voir: () => ({ elle, cible, lumieres, dangers, bonus, vitesse: vitesse(), gauche, droite, touche, invincible }),
  };

  function dessinerBonus(genre, x, y, c) {
    if (genre === 'bouclier') scene.neon(NEON.hexagone, x, y, 7, 7, c, 1, { e: 2 });
    else if (genre === 'aimant') scene.neon(NEON.arc, x, y + 1, 6, 6, c, 1, { e: 3, p: 1.7, rot: Math.PI });
    else {
      scene.neon(NEON.boite, x - 3.5, y, 1.4, 6, c, 1, { p: 1 });
      scene.neon(NEON.boite, x + 3.5, y, 1.4, 6, c, 1, { p: 1 });
    }
  }

  function dessinerDanger(o) {
    const i = o.passe ? 0.4 : 1;
    if (o.genre === 'porte') {
      const g = o.x - o.trou / 2;
      const dr = o.x + o.trou / 2;
      const c = CORROMPU;
      for (const [x1, x2] of [[zone.x - 10, g], [dr, zone.x + zone.l + 10]]) {
        const l = (x2 - x1) / 2;
        if (l < 2) continue;
        scene.neon(NEON.boite, x1 + l, o.y, l, o.r, c, 0.16 * i, { p: 4 });
        scene.neon(NEON.boite, x1 + l, o.y, l, o.r, c, 0.95 * i, { p: 4, e: 2 });
      }
      for (const x of [g, dr]) scene.neon(NEON.halo, x, o.y, 30, 30, c, 0.5 * i);
      return;
    }
    const vibre = Math.sin(t * 9 + (o.p ?? 0)) * 1.2;
    if (o.genre === 'bloc') {
      o.rot += o.w * 0.016;
      scene.neon(NEON.hexagone, o.x, o.y, o.r + 2, o.r + 2, CORROMPU, 0.17 * i, { rot: o.rot });
      scene.neon(NEON.hexagone, o.x, o.y, o.r + 2, o.r + 2, CORROMPU, 0.95 * i, { rot: o.rot, e: 2.2 });
      scene.neon(NEON.hexagone, o.x, o.y, o.r * 0.45, o.r * 0.45, CORROMPU, 0.6 * i, { rot: -o.rot, e: 1.4 });
    } else {
      const c = meler(CORROMPU, VIOLET, 0.15);
      scene.neon(NEON.eclat, o.x, o.y, o.r * 1.55 + vibre, o.r * 1.55 + vibre, c, 0.95 * i, { rot: t * 1.4 + (o.p ?? 0) });
      scene.neon(NEON.disque, o.x, o.y, o.r * 0.95, o.r * 0.95, c, 0.8 * i, { e: 2 });
      scene.neon(NEON.halo, o.x, o.y, o.r * 2.6, o.r * 2.6, c, 0.3 * i);
    }
  }
}

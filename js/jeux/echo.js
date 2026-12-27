// Écho : elle joue une mélodie de lumière, il faut la rejouer.
import { NEON } from '../rendu/scene.js';
import { CYAN, BLEU, BLANC, VIOLET, ROSE, VERT, borner, suivre } from './couleurs.js';

const TEINTES = [CYAN, [0.30, 0.56, 1.0], VIOLET, ROSE, [0.62, 0.92, 1.0], VERT];
const NOTES = [0, 2, 4, 5, 3, 1]; // les voisins ne se suivent pas dans la gamme : la mélodie danse

export default function echo(ctx) {
  const { scene, zone, son, hasard } = ctx;
  const rayon = Math.min(zone.l * 0.345, zone.h * 0.25);
  const R = rayon * 0.43;
  const cx = zone.cx;
  const cy = zone.y + zone.h * 0.46;
  const noeud = borner(rayon * 0.235, 26, 36);
  let t = 0;
  let manche = 0;
  let suite = [];
  let etape = 'pause';
  let attente = 0.5;
  let index = 0;
  let twist = null;
  let tourne = 0;       // cran de rotation du cercle
  let angle = 0;
  let depuis = 0;       // temps depuis la dernière note jouée
  let fois = 1;
  const feux = [0, 0, 0, 0, 0, 0];
  const erreurs = [0, 0, 0, 0, 0, 0];

  const place = (i) => {
    const q = -Math.PI / 2 + (i * Math.PI) / 3 + angle;
    return [cx + Math.cos(q) * rayon, cy + Math.sin(q) * rayon];
  };
  const pas = () => Math.max(0.30, 0.56 - manche * 0.022);
  const LIMITE = 5;

  function allumer(i, force = 1) {
    feux[i] = force;
    son.echo(NOTES[i]);
    const [x, y] = place(i);
    scene.regarder(x, y);
    scene.gerbe(x, y, 5, TEINTES[i], 0.4);
    scene.parler(0.9);
  }

  function nouvelleManche() {
    manche += 1;
    const ajout = manche === 1 ? 3 : 1;
    for (let k = 0; k < ajout; k++) {
      let n;
      do n = Math.floor(hasard() * 6);
      while (suite.length > 1 && n === suite.at(-1) && n === suite.at(-2));
      suite.push(n);
    }
    twist = manche >= 4 && manche % 3 === 1 ? 'envers' : manche >= 6 && manche % 3 === 0 ? 'tourne' : null;
    ecouter();
  }

  function ecouter() {
    etape = 'ecoute';
    index = 0;
    attente = 0.55;
    scene.ressentir('concentration', Infinity);
    ctx.consigne(twist === 'envers' ? 'Écoute bien : à l’envers' : 'Écoute');
  }

  function aToi() {
    etape = 'joue';
    index = 0;
    depuis = 0;
    scene.regarder(null);
    scene.fixer(0, -0.1);
    scene.ressentir('curiosite', Infinity);
    ctx.consigne(twist === 'envers' ? 'À toi, à l’envers' : 'À toi');
  }

  function rate(i) {
    etape = 'pause';
    attente = 1.25;
    fois = 1;
    ctx.multiplier(1);
    if (i >= 0) erreurs[i] = 1;
    const bon = attendu();
    feux[bon] = 1; // montre ce qu'il fallait
    ctx.consigne('Raté. Réécoute');
    ctx.blesser(...(i >= 0 ? place(i) : [cx, cy]));
    apres = ecouter;
  }
  const attendu = () => (twist === 'envers' ? suite[suite.length - 1 - index] : suite[index]);
  let apres = nouvelleManche;

  return {
    vies: 3,
    consigneY: cy - rayon - noeud - 88,
    demarrer() {
      scene.placer({ cx, cy, R, solForce: 0 });
      scene.ressentir('malice', 1.5);
    },
    bas(x, y) {
      if (etape !== 'joue') return;
      let i = -1;
      let proche = noeud + 20;
      for (let k = 0; k < 6; k++) {
        const [a, b] = place(k);
        const d = Math.hypot(a - x, b - y);
        if (d < proche) {
          proche = d;
          i = k;
        }
      }
      if (i < 0) return;
      if (i !== attendu()) {
        rate(i);
        return;
      }
      allumer(i);
      ctx.marquer(10 * fois);
      depuis = 0;
      index += 1;
      if (index < suite.length) return;
      etape = 'pause';
      attente = 0.95;
      apres = nouvelleManche;
      ctx.marquer((twist ? 40 : 20) * fois, cx, cy - rayon - noeud - 8);
      if (fois < 5) {
        fois += 1;
        ctx.multiplier(fois);
      }
      ctx.consigne(null);
      son.vague();
      scene.regarder(null);
      scene.ressentir(manche % 3 ? 'joie' : 'emerveillement', 1);
      scene.geste('ondes');
    },
    image(dt) {
      t += dt;
      if (etape === 'pause') {
        attente -= dt;
        if (attente <= 0) apres();
      } else if (etape === 'ecoute') {
        attente -= dt;
        if (attente <= 0) {
          if (index < suite.length) {
            allumer(suite[index]);
            index += 1;
            attente = pas();
            if (index === suite.length) attente += 0.12;
          } else if (twist === 'tourne' && etape === 'ecoute') {
            etape = 'tourne';
            tourne += hasard() < 0.5 ? 1 : -1;
            attente = 0.75;
            son.caresse(0);
            son.saut(1);
            ctx.consigne('Elle tourne');
          } else aToi();
        }
      } else if (etape === 'tourne') {
        attente -= dt;
        if (attente <= 0) aToi();
      } else if (etape === 'joue') {
        depuis += dt;
        if (depuis > LIMITE) rate(-1);
      }
      angle = suivre(angle, (tourne * Math.PI) / 3, 7, dt);

      const actif = etape === 'joue';
      scene.neon(NEON.disque, cx, cy, rayon, rayon, BLEU, 0.26, { e: 1.2 });
      if (actif) {
        // Le temps de réponse se referme autour d'elle.
        const k = borner(1 - depuis / LIMITE, 0, 1);
        scene.neon(NEON.arc, cx, cy, rayon * 0.64, rayon * 0.64, k < 0.35 ? ROSE : CYAN, 0.55, { e: 2, p: Math.PI * k });
      }
      for (let i = 0; i < 6; i++) {
        feux[i] = suivre(feux[i], 0, etape === 'pause' ? 2.4 : 5.5, dt);
        erreurs[i] = suivre(erreurs[i], 0, 3, dt);
        const [x, y] = place(i);
        const c = erreurs[i] > 0.1 ? [1, 0.12, 0.5] : TEINTES[i];
        const f = Math.max(feux[i], erreurs[i]);
        const q = noeud * (1 + f * 0.16);
        scene.neon(NEON.hexagone, x, y, q, q, c, 0.10 + f * 0.75, { rot: angle + Math.PI / 6 });
        scene.neon(NEON.hexagone, x, y, q, q, c, (actif ? 0.85 : 0.5) + f * 0.6, { rot: angle + Math.PI / 6, e: 2 });
        // Un signe différent par nœud : on peut jouer sans distinguer les couleurs.
        dessinerSigne(i, x, y, noeud * 0.36, f > 0.25 ? BLANC : c, 0.75 + f);
        if (f > 0.02) scene.neon(NEON.halo, x, y, noeud * 3.2, noeud * 3.2, c, f * 0.75);
        if (f > 0.05) scene.trait(cx + (x - cx) * 0.5, cy + (y - cy) * 0.5, cx + (x - cx) * 0.74, cy + (y - cy) * 0.74, 2.4, c, f * 0.8);
      }
      // Avancement dans la mélodie
      const n = suite.length;
      const large = Math.min(16, (zone.l * 0.8) / Math.max(1, n));
      for (let k = 0; k < n; k++) {
        const fait = etape === 'joue' ? k < index : etape === 'pause' ? apres === nouvelleManche : false;
        scene.neon(NEON.disque, cx + (k - (n - 1) / 2) * large, cy + rayon + noeud + 40, 3.4, 3.4, fait ? CYAN : BLEU, fait ? 1.1 : 0.5);
      }
    },
    voir: () => ({ etape, attendu: etape === 'joue' ? attendu() : -1, place, suite, manche }),
  };

  function dessinerSigne(i, x, y, r, c, f) {
    if (i === 0) scene.neon(NEON.eclat, x, y, r * 1.3, r * 1.3, c, f);
    else if (i === 1) scene.neon(NEON.disque, x, y, r * 0.8, r * 0.8, c, f, { e: 2 });
    else if (i === 2) scene.neon(NEON.triangle, x, y, r * 0.95, r * 0.95, c, f, { e: 2 });
    else if (i === 3) scene.neon(NEON.boite, x, y, r * 0.72, r * 0.72, c, f, { e: 2, p: 2 });
    else if (i === 4) {
      scene.trait(x - r * 0.8, y, x + r * 0.8, y, 2, c, f);
      scene.trait(x, y - r * 0.8, x, y + r * 0.8, 2, c, f);
    } else {
      scene.trait(x - r * 0.8, y - r * 0.45, x + r * 0.8, y - r * 0.45, 2, c, f);
      scene.trait(x - r * 0.8, y + r * 0.45, x + r * 0.8, y + r * 0.45, 2, c, f);
    }
  }
}

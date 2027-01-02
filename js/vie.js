// Ce qu'elle fait d'elle-même quand on la laisse tranquille.
import * as V from '../core/index.js';
import { app, confier } from './app.js';
import { auCalme, SILENCES } from './regie.js';
import { partie } from './partie.js';
import { son } from './son.js';
import { disposer } from './ecran.js';
import { attendre, borner } from './outils.js';
import { donnees } from './donnees.js';
import { tracer } from './esquisses.js';
import { NEON } from './rendu/scene.js';

let prochain = 0;
/** Un mot sur ce qu'elle vient de faire, si rien d'autre ne s'est dit depuis un moment. */
const commenter = (chemin, chance = 0.55, options) => { if (Math.random() < chance) confier(chemin, SILENCES.geste, options); };
const entre = (a, b) => a + Math.random() * (b - a);
// Jamais pendant qu'on la tient : elle partirait de sous le doigt.
const libre = () => app.mode === 'libre' && !app.feuille && !app.doigtPose && !document.hidden;
const attendrePlus = () => { prochain = performance.now() + entre(9, 17) * 1000; };
/** Le doigt vient de la toucher : elle ne commence rien tout de suite. */
export const occupee = attendrePlus;

// Ce qu'elle fait apparaître autour d'elle, le temps d'un geste. Une seule chose à la fois : (dt, t, force) => rien.
let numero = null;
const montrer = (dessin, duree) => { numero = { dessin, duree, t: 0 }; return attendre(duree * 1000); };
export function dessinerVie(dt) {
  if (!numero) return;
  numero.t += dt;
  const { t, duree, dessin } = numero;
  if (t > duree || app.mode !== 'libre') { numero = null; return; }
  dessin(dt, t, borner(Math.min(t * 3, (duree - t) * 1.6), 0, 1));
}

const GESTES = {
  async regarder() {
    const cote = Math.random() < 0.5 ? -1 : 1;
    app.scene.fixer(cote * 0.8, entre(-0.3, 0.5));
    await attendre(900);
    if (!libre()) return;
    app.scene.fixer(-cote * 0.6, entre(-0.2, 0.4));
    await attendre(800);
    if (libre()) app.scene.regarder(null);
  },
  async bailler() {
    app.scene.ressentir('fatigue', 2);
    app.scene.geste('gonfler');
    await attendre(700);
    if (libre()) app.scene.geste('retrecir');
    if (libre()) commenter('vie.bailler', 0.5, { emotion: 'fatigue' });
  },
  async eternuer() {
    app.scene.ressentir('gene', 1);
    app.scene.geste('gonfler');
    await attendre(650);
    if (!libre()) return;
    app.scene.geste('sursaut');
    app.scene.geste('clignerfort');
    const { cx, cy } = app.scene.place;
    app.scene.gerbe(cx, cy, 36, [0.7, 0.92, 1], 1);
    son.petitCri('surprise');
    await attendre(500);
    if (libre()) commenter('vie.eternuer', 0.7, { emotion: 'gene' });
  },
  async bondir() {
    app.scene.ressentir('joie', 1.8);
    for (let i = 0; i < 3 && libre(); i++) {
      app.scene.sursaut(0.55);
      son.noeud(i + 1);
      await attendre(300);
    }
  },
  async pirouette() {
    app.scene.ressentir('malice', 1.8);
    app.scene.geste('tourner');
    app.scene.geste('clindoeil');
  },
  // Elle se penche hors de sa place, comme pour voir ce qu'il y a à côté.
  async explorer() {
    const chez = { ...app.scene.placeCible };
    const cote = Math.random() < 0.5 ? -1 : 1;
    app.scene.ressentir('curiosite', 2.6);
    app.scene.placer({ cx: chez.cx + cote * chez.R * 0.9, cy: chez.cy - chez.R * 0.15 });
    app.scene.fixer(cote * 0.9, 0);
    await attendre(1500);
    // Si l'écran a changé ou qu'on la porte, sa place est déjà réglée ailleurs.
    if (app.mode !== 'libre' || app.scene.anneauCible === 0) return;
    disposer(app.scene, 'refuge');
    app.scene.regarder(null);
  },
  // Elle s'approche de toi, et reste là un instant.
  async approcher() {
    const chez = { ...app.scene.placeCible };
    app.scene.ressentir('tendresse', 3);
    app.scene.placer({ R: chez.R * 1.12, cy: chez.cy + chez.R * 0.12 });
    app.scene.fixer(0, 0);
    await attendre(2100);
    if (app.mode !== 'libre' || app.scene.anneauCible === 0) return;
    disposer(app.scene, 'refuge');
    app.scene.regarder(null);
  },
  // Un long souffle, les yeux un peu ailleurs.
  async soupirer() {
    app.scene.ressentir('tristesse', 2.4);
    app.scene.fixer(0.25, 0.6);
    app.scene.gonfle.cible = 1.07;
    await attendre(1500);
    app.scene.gonfle.cible = 0.95;
    await attendre(1700);
    app.scene.gonfle.cible = 1;
    if (libre()) app.scene.regarder(null);
  },
  // Elle trace un dessin en l'air, à côté d'elle, puis le laisse partir.
  async griffonner() {
    const d = donnees.esquisses[Math.floor(Math.random() * donnees.esquisses.length)];
    const cote = Math.random() < 0.5 ? -1 : 1;
    const { cx, cy, R } = app.scene.place;
    const c = Math.min(88, cx - 26);
    const boite = { x: cote < 0 ? cx - R * 1.35 - c * 0.62 : cx + R * 1.35 - c * 0.38, y: cy - R * 1.72, c };
    boite.x = borner(boite.x, 14, cx * 2 - c - 14);
    const couleur = [[0.7, 0.93, 1], [1, 0.84, 0.5], [1, 0.62, 0.82], [0.6, 1, 0.8]][Math.floor(Math.random() * 4)];
    app.scene.ressentir('concentration', 3.4);
    await montrer((dt, t, f) => {
      const bout = tracer(app.scene, d.traits, boite, { k: borner(t / 2.8, 0, 1), couleur, i: 0.9 * f, ep: 1.8 });
      if (bout && t < 2.8) app.scene.regarder(...bout);
    }, 5.2);
    if (!libre()) return;
    app.scene.regarder(null);
    commenter('vie.griffonner', 0.7);
  },
  // Trois lumières au-dessus de la tête, et beaucoup d'assurance.
  async jongler() {
    app.scene.ressentir('concentration', 4);
    await montrer((dt, t, f) => {
      const { cx, cy, R } = app.scene.place;
      for (let i = 0; i < 3; i++) {
        const k = (t * 0.72 + i / 3) % 1;
        const x = cx + Math.cos(Math.PI * (1 - k)) * R * 1.5;
        const y = cy - R * 0.35 - Math.sin(Math.PI * k) * R * 1.55;
        const c = [[1, 0.6, 0.8], [0.5, 0.9, 1], [1, 0.85, 0.45]][i];
        app.scene.neon(NEON.disque, x, y, 6, 6, c, f);
        app.scene.neon(NEON.halo, x, y, 26, 26, c, 0.7 * f);
        if (k > 0.45 && k < 0.55) app.scene.regarder(x, y);
      }
    }, 4.4);
    if (!libre()) return;
    app.scene.regarder(null);
    app.scene.sursaut(0.4);
    commenter('vie.jongler');
  },
  // Elle s'éteint, et revient ailleurs que prévu.
  async disparaitre() {
    app.scene.ressentir('malice', 1);
    await attendre(500);
    if (!libre()) return;
    app.scene.lumiereCible = 0.06;
    await attendre(1500);
    app.scene.lumiereCible = 1;
    if (!libre()) return;
    son.petitCri('joie');
    app.scene.sursaut(0.9);
    app.scene.geste('ondes');
    commenter('vie.disparaitre', 0.7);
  },
  // Une poussière de lumière lui tourne autour, et elle ne la quitte pas des yeux.
  async mouche() {
    const s = Math.random() * 9;
    app.scene.ressentir('curiosite', 5);
    await montrer((dt, t, f) => {
      const { cx, cy, R } = app.scene.place;
      const a = s + t * 1.7 + Math.sin(t * 2.3) * 0.9;
      const r = R * (1.62 + 0.22 * Math.sin(t * 5.1));
      const [x, y] = [borner(cx + Math.cos(a) * r, 14, cx * 2 - 14), cy + Math.sin(a) * r * 0.85];
      app.scene.neon(NEON.disque, x, y, 2.6, 2.6, [1, 0.92, 0.7], f);
      app.scene.neon(NEON.halo, x, y, 17, 17, [1, 0.8, 0.4], 0.9 * f);
      app.scene.regarder(x, y);
    }, 5);
    if (!libre()) return;
    app.scene.regarder(null);
    commenter('vie.mouche');
  },
  async etirer() {
    app.scene.geste('gonfler');
    app.scene.ressentir('concentration', 1.2);
    await attendre(600);
    if (!libre()) return;
    app.scene.geste('pulser');
    app.scene.ressentir('joie', 1.2);
  },
};

// Ce qu'elle ressent se voit dans ce qu'elle fait.
const DU_COEUR = {
  joie: ['bondir', 'pirouette', 'jongler'], calme: ['etirer', 'griffonner'], curiosite: ['explorer', 'mouche', 'griffonner'],
  tendresse: ['approcher', 'griffonner'], malice: ['pirouette', 'disparaitre', 'jongler'], melancolie: ['soupirer', 'regarder', 'griffonner'],
};
// Les derniers gestes : elle ne refait pas le même avant d'en avoir fait quatre autres.
let faits = [];

export function vivre() {
  const t = performance.now();
  if (!libre() || !auCalme(1500)) {
    prochain = Math.max(prochain, t + 4000);
    return;
  }
  if (!prochain) attendrePlus();
  if (t < prochain) return;
  attendrePlus();
  const fatiguee = partie.etat.jauges.energie < 30 || V.contexte(partie.etat, partie.maintenant).moment === 'nuit';
  const { cle, degre } = V.dominante(partie.etat);
  // La personne a dit que ça n'allait pas du tout : elle reste près, sans faire le clown.
  if (app.toi.arrive === 'fond') {
    GESTES[!app.reglages.calme && Math.random() < 0.6 ? 'approcher' : 'regarder']();
    return;
  }
  const possible = (g) => (fatiguee ? !['bondir', 'pirouette', 'jongler', 'disparaitre'].includes(g) : g !== 'bailler')
    && (g !== 'approcher' || cle === 'tendresse') && (g !== 'soupirer' || cle === 'melancolie');
  // Plus elle le ressent, plus elle le montre.
  const envies = Math.random() < 0.2 + degre * 0.2 ? DU_COEUR[cle] : Object.keys(GESTES);
  const possibles = app.reglages.calme ? [] : envies.filter(possible);
  const neufs = possibles.filter((g) => !faits.includes(g));
  const autres = app.reglages.calme || neufs.length ? neufs : Object.keys(GESTES).filter((g) => possible(g) && !faits.includes(g));
  const choisi = autres[Math.floor(Math.random() * autres.length)] ?? 'regarder';
  faits = [...faits, choisi].slice(-4);
  GESTES[choisi]();
}

/** Pour l'atelier et le parcours : un geste précis, tout de suite. */
export const GESTES_VIE = Object.keys(GESTES);
export const essayerGeste = (nom) => GESTES[nom]();

// Ce qu'elle fait d'elle-même quand on la laisse tranquille.
import * as V from '../core/index.js';
import { app, dire } from './app.js';
import { partie } from './partie.js';
import { son } from './son.js';
import { el, disposer } from './ecran.js';
import { attendre } from './outils.js';

let prochain = 0;
const entre = (a, b) => a + Math.random() * (b - a);
// Jamais pendant qu'on la tient : elle partirait de sous le doigt.
const libre = () => app.mode === 'libre' && !app.feuille && !app.doigtPose && !document.hidden;
const attendrePlus = () => { prochain = performance.now() + entre(9, 17) * 1000; };
/** Le doigt vient de la toucher : elle ne commence rien tout de suite. */
export const occupee = attendrePlus;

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
    if (libre() && Math.random() < 0.5) dire('vie.bailler', { emotion: 'fatigue' });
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
    if (libre()) dire('vie.eternuer', { emotion: 'gene' });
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
  joie: ['bondir', 'pirouette'], calme: ['etirer', 'regarder'], curiosite: ['explorer', 'regarder'],
  tendresse: ['approcher'], malice: ['pirouette', 'eternuer'], melancolie: ['soupirer', 'regarder'],
};

export function vivre() {
  const t = performance.now();
  if (!libre() || el.texte.querySelector('p')) {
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
  const possible = (g) => (fatiguee ? !['bondir', 'pirouette'].includes(g) : g !== 'bailler')
    && (g !== 'approcher' || cle === 'tendresse') && (g !== 'soupirer' || cle === 'melancolie');
  // Plus elle le ressent, plus elle le montre.
  const envies = Math.random() < 0.2 + degre * 0.2 ? DU_COEUR[cle] : Object.keys(GESTES);
  const possibles = app.reglages.calme ? [] : envies.filter(possible);
  GESTES[possibles[Math.floor(Math.random() * possibles.length)] ?? 'regarder']();
}

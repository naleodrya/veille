// Le retour : on la surprend parfois au milieu de quelque chose. Sinon, elle dit bonjour, à sa façon ou à celle du jour.
import * as V from '../core/index.js';
import { app, dire, piocher } from './app.js';
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { el, disposer, mesures } from './ecran.js';
import { son } from './son.js';
import { attendre } from './outils.js';
import { occupee } from './vie.js';

/** Où on la trouve. Chaque pose part de sa place habituelle. */
const POSES = {
  cote: ({ cx, cy, R }) => ({ cx: cx + (Math.random() < 0.5 ? -1 : 1) * (mesures.l / 2 - R * 0.55), cy: cy + R * 0.4, R: R * 0.86 }),
  haut: ({ cx, cy, R }) => ({ cx, cy: Math.max(mesures.haut + R * 1.1, cy - R * 0.9), R: R * 0.8 }),
  loin: ({ cx, cy, R }) => ({ cx: cx + R * 0.7, cy: cy - R * 0.1, R: R * 0.45 }),
  pres: ({ cx, cy, R }) => ({ cx, cy: cy + R * 0.25, R: R * 1.32 }),
  dort: ({ cx, cy, R }) => ({ cx, cy: cy + R * 0.5, R: R * 0.9 }),
  danse: ({ cx, cy, R }) => ({ cx, cy, R: R * 0.92 }),
};

const estLa = () => app.mode === 'libre' && !app.feuille && !app.doigtPose;

export async function jouerScene(scene) {
  const s = app.scene;
  const chez = { ...s.placeCible };
  occupee();
  s.anneauCible = 0;
  el.jauges.classList.add('retrait');
  s.placer(POSES[scene.pose](chez), true);
  if (scene.pose === 'dort') s.yeuxOuvertsCible = 0;
  else s.fixer(scene.pose === 'cote' ? 0.8 : 0.4, scene.pose === 'haut' ? 0.6 : 0.3);
  const danse = scene.pose === 'danse' ? setInterval(() => {
    if (!estLa()) return;
    const p = POSES.danse(chez);
    s.placer({ cx: p.cx + (Math.random() - 0.5) * chez.R * 1.5, cy: p.cy - Math.random() * chez.R * 0.4 });
    s.geste('tourner');
  }, 620) : 0;

  await attendre(scene.pose === 'dort' || danse ? 1500 : 900);
  if (estLa()) await dire(V.lireLigne(scene.lignes[0]), { attendre: 1500 + scene.lignes[0].length * 34 });
  clearInterval(danse);
  // Elle s'aperçoit qu'on est là, et reprend sa place.
  s.yeuxOuvertsCible = 1;
  if (app.mode !== 'libre') return;
  s.fixer(0, 0);
  s.sursaut(0.6);
  son.petitCri('surprise');
  disposer(s, 'refuge');
  s.anneauCible = 1;
  el.jauges.classList.remove('retrait');
  await attendre(450);
  if (estLa()) await dire(V.lireLigne(scene.lignes[1]));
}

/** Le premier mot du retour. */
export async function accueillirRetour(retour) {
  const calme = ['fond', 'lourd'].includes(app.toi.arrive);
  if (!retour.reveillee && !calme && Math.random() < 0.45) {
    const possibles = donnees.absences.filter((a) => a.type.includes(retour.type)).map((a) => ({ texte: a.lignes[0], quand: a.quand }));
    const r = possibles.length ? piocher('absences', possibles) : null;
    const scene = r && donnees.absences.find((a) => V.lireLigne(a.lignes[0]).texte === r.texte);
    if (scene) {
      await jouerScene(scene);
      app.scene.regarder(null);
      return;
    }
  }
  await attendre(700);
  if (app.mode !== 'libre') return;
  app.scene.fixer(0, 0);
  const lubie = V.lubieDuJour(partie.etat, donnees.lubies);
  // La première fois de la journée, son idée fixe du jour passe souvent avant le bonjour.
  const fixe = !retour.reveillee && !calme && lubie && retour.nouveauJour && Math.random() < 0.6;
  await dire(retour.reveillee ? 'veille.seule' : fixe ? piocher(`lubie.${lubie.id}.accueil`, lubie.accueil) : `accueil.${retour.type}`);
  app.scene.regarder(null);
}

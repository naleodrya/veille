// Respirer ensemble : elle gonfle, on inspire ; elle rétrécit, on expire. Rien à réussir.
import * as V from '../core/index.js';
import { app, dire, replique, distance } from './app.js';
import { partie } from './partie.js';
import { son } from './son.js';
import { parole } from './parole.js';
import { el, montrer, disposer } from './ecran.js';
import { h, typo } from './outils.js';
import { entrerRefuge } from './refuge.js';

const { inspire, expire, cycles: ASSEZ } = V.REGLAGES.respirer;
const PROPOSES = 6; // une minute : elle le dit, sans arrêter

/** Joue l'exercice et renvoie le nombre de souffles entiers. À l'appelant de décider de la suite. */
export function respirer() {
  const { scene } = app;
  app.mode = 'respirer';
  parole.effacer();
  montrer({});
  const v = disposer(scene, 'veille');
  scene.placer({ solForce: 0.2 }); // les mots passent devant le socle
  Object.assign(scene, { anneauCible: 0, modeChargeCible: 0 });
  scene.fixer(0, 0);
  scene.ressentir('ecoute', Infinity);

  const mot = h('div.souffle-mot', { 'aria-live': 'off' });
  const aide = h('div.souffle-aide', {}, typo('Si tu veux, pose ton pouce sur elle.'));
  const bloc = h('div.souffle', { style: `top:${v.parole}px` }, mot, aide);
  const bouton = h('button.verre.discret', { onclick: () => finir() }, 'Arrêter');
  const bas = h('div.info', {}, bouton);
  el.app.append(bloc, bas);

  let temps = -1.6; // un instant pour s'installer
  let phase = '';
  let souffles = 0;
  let pouce = false;
  let resoudre;
  const fini = new Promise((ok) => { resoudre = ok; });

  const changer = (nom, texte) => {
    phase = nom;
    mot.textContent = texte;
    mot.classList.remove('vu');
    void mot.offsetWidth;
    mot.classList.add('vu');
  };

  app.gestes = {
    bas(x, y) {
      pouce = distance(x, y) < 1.9;
      if (pouce) scene.toucher(x, y, 0.55);
    },
    bouge(x, y) { if (pouce) scene.toucher(x, y, 0.55); },
    haut() { pouce = false; scene.lacher(); },
  };

  app.surImage = (dt) => {
    temps += dt;
    if (temps < 0) return;
    const t = temps % (inspire + expire);
    const n = Math.floor(temps / (inspire + expire));
    if (n > souffles) {
      souffles = n;
      if (n === 1) aide.classList.add('partie');
      if (n === PROPOSES) {
        bouton.textContent = 'C’est bon';
        const r = replique('respirer.minute');
        if (r) {
          aide.textContent = typo(r.texte);
          aide.classList.remove('partie');
        }
      }
    }
    const monte = t < inspire;
    if (monte && phase !== 'inspire') changer('inspire', 'Inspire');
    if (!monte && phase !== 'expire') changer('expire', 'Souffle');
    // Une courbe douce : lente au départ, lente à l'arrivée.
    const k = monte ? t / inspire : 1 - (t - inspire) / expire;
    const doux = k * k * (3 - 2 * k);
    scene.gonfle.cible = 0.82 + doux * 0.4;
    scene.lumiereCible = 0.8 + doux * (pouce ? 0.45 : 0.32);
  };

  function finir() {
    if (app.mode !== 'respirer') return;
    app.surImage = null;
    app.gestes = null;
    son.fermer();
    bloc.remove();
    bas.remove();
    scene.gonfle.cible = 1;
    scene.lumiereCible = 1;
    scene.lacher();
    scene.ressentir(null);
    if (souffles >= ASSEZ) partie.agir((e, t) => V.respirer(e, t, souffles));
    resoudre(souffles);
  }
  return fini;
}

export async function modeRespirer() {
  son.ouvrir();
  const souffles = await respirer();
  entrerRefuge();
  dire(souffles >= ASSEZ ? 'respirer.apres' : 'respirer.court');
}

// Un geste partagé par l'arrivée et la métamorphose : poser le doigt sur elle, et le garder.
import { app, distance } from './app.js';
import { son } from './son.js';

const CYAN = [0.5, 0.88, 1];

/**
 * Attend que le doigt soit resté posé assez longtemps. Relâcher ne fait que ralentir.
 *   duree   : secondes à tenir
 *   chaque  : appelé à chaque image avec la force, de 0 à 1
 *   etapes  : [[force, action], …], chacune jouée une seule fois
 */
export function garderLeDoigt({ duree = 3.4, chaque, etapes = [], couleur = CYAN }) {
  const { scene } = app;
  const reste = [...etapes];
  let force = 0;
  let doigt = null;
  return new Promise((resoudre) => {
    app.gestes = {
      bas(x, y) {
        if (distance(x, y) > 1.8) return;
        doigt = { x, y, prochain: 0 };
      },
      bouge(x, y) { if (doigt) Object.assign(doigt, { x, y }); },
      haut() {
        doigt = null;
        son.finCharge();
      },
    };
    app.surImage = (dt) => {
      force = Math.max(0, force + (doigt ? dt / duree : -dt / 5));
      if (doigt) {
        son.charge(force * 0.95);
        const t = performance.now();
        if (t > doigt.prochain) {
          doigt.prochain = t + 55;
          scene.flux(doigt.x, doigt.y, 2, couleur);
          scene.converger(1 + Math.round(force * 5), couleur);
        }
      }
      chaque?.(force, dt);
      while (reste.length && force > reste[0][0]) reste.shift()[1]();
      if (force < 1) return;
      app.surImage = null;
      app.gestes = null;
      son.finCharge('parfait');
      resoudre();
    };
  });
}

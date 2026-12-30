// Les mini-jeux autrement. Un jeu ne sait pas qu'on le transforme : on se place entre lui et l'écran.
//   ce qu'il dessine passe par « vers » (et le doigt par « depuis », l'inverse) ;
//   « eclairer » décide de la force d'un point, « teindre » de sa couleur, « temps » de la vitesse.
// La liste, les étoiles et les jeux exclus de chaque variante sont dans core/variantes.js.
import { NEON } from '../rendu/scene.js';
import { AMBRE, BLANC, CYAN, borner } from './couleurs.js';

/** Un effet : { vers, depuis, tourne, eclairer, teindre, temps, points, vies, duree, dessus, doigt }. */
const EFFETS = {
  nuit({ zone, scene }) {
    let doigt = null;
    const portee = Math.min(zone.l, zone.h) * 0.42;
    return {
      eclairer(x, y) {
        const p = scene.place;
        const d = Math.min(Math.hypot(x - p.cx, y - p.cy) / portee, doigt ? Math.hypot(x - doigt[0], y - doigt[1]) / (portee * 0.85) : 9);
        return borner(1.55 - d * 1.35, 0.045, 1);
      },
      doigt(x, y) { doigt = x == null ? null : [x, y]; },
    };
  },
  envers: ({ zone }) => ({ vers: (x, y) => [2 * zone.cx - x, 2 * zone.cy - y], depuis: (x, y) => [2 * zone.cx - x, 2 * zone.cy - y], tourne: () => Math.PI }),
  houle({ zone }) {
    let a = 0;
    const tourner = (x, y, s) => {
      const [c, n] = [Math.cos(a * s), Math.sin(a * s)];
      return [zone.cx + (x - zone.cx) * c - (y - zone.cy) * n, zone.cy + (x - zone.cx) * n + (y - zone.cy) * c];
    };
    return { temps: (dt, t) => { a = 0.2 * Math.sin(t * 0.75); return dt; }, vers: (x, y) => tourner(x, y, 1), depuis: (x, y) => tourner(x, y, -1), tourne: () => a };
  },
  fievre: () => ({ temps: (dt) => dt * 1.38 }),
  crescendo: () => ({ temps: (dt, t) => dt * Math.min(1.75, 0.85 + t * 0.011) }),
  fragile: () => ({ vies: 1, points: 2 }),
  minuscule: ({ zone }) => ({ vers: (x, y) => [zone.cx + (x - zone.cx) * 0.58, zone.cy + (y - zone.cy) * 0.58], depuis: (x, y) => [zone.cx + (x - zone.cx) / 0.58, zone.cy + (y - zone.cy) / 0.58], taille: 0.58 }),
  fantome({ scene }) {
    let f = 1;
    return { temps: (dt, t) => { f = 0.1 + 0.9 * borner(0.62 + 0.95 * Math.sin(t * 2.3), 0, 1); return dt; },
      eclairer: (x, y) => (Math.hypot(x - scene.place.cx, y - scene.place.cy) < scene.place.R * 2 ? 1 : f) };
  },
  gris: () => ({ teindre: (c) => { const v = 0.3 + 0.55 * (c[0] * 0.33 + c[1] * 0.4 + c[2] * 0.27); return [v * 0.92, v * 0.97, v * 1.05]; } }),
  // L'image ne change pas ; c'est le doigt qui agit de l'autre côté.
  miroir({ zone, scene }) {
    let lieu = null;
    return {
      depuis: (x, y) => [2 * zone.cx - x, y],
      doigt(x, y) { lieu = x == null ? null : [2 * zone.cx - x, y]; },
      dessus(dt, t) {
        scene.trait(zone.cx, zone.y + 40, zone.cx, zone.y + zone.h - 10, 1, CYAN, 0.12);
        if (lieu) scene.neon(NEON.disque, lieu[0], lieu[1], 17 + Math.sin(t * 6) * 1.5, 17 + Math.sin(t * 6) * 1.5, BLANC, 0.7, { e: 1.6 });
      },
    };
  },
  'pluie-dor'(ctx) {
    const { zone, scene, hasard } = ctx;
    let or = [];
    let dans = 2.5;
    return {
      dessus(dt, t) {
        dans -= dt;
        if (dans < 0) {
          dans = 2.6 + hasard() * 2.4;
          or.push({ x: zone.x + 40 + hasard() * (zone.l - 80), y: zone.y + 10, v: 80 + hasard() * 50 });
        }
        or = or.filter((o) => o.y < zone.y + zone.h);
        for (const o of or) {
          o.y += o.v * dt;
          scene.neon(NEON.eclat, o.x, o.y, 16, 16, AMBRE, 1, { rot: t });
          scene.neon(NEON.halo, o.x, o.y, 44, 44, AMBRE, 0.65);
        }
      },
      /** Le doigt a pris une étoile : le jeu ne reçoit pas ce toucher. */
      attraper(x, y) {
        const o = or.find((q) => Math.hypot(q.x - x, q.y - y) < 44);
        if (!o) return false;
        or = or.filter((q) => q !== o);
        ctx.marquer(ctx.valeurOr ?? 50, o.x, o.y, 'Or');
        ctx.son.bonus();
        scene.gerbe(o.x, o.y, 24, AMBRE, 0.9);
        return true;
      },
    };
  },
  eclair: () => ({ duree: 0.45 }),
};

/** Le même jeu, transformé : habiller('nuit', derive, ctx) a la même forme que derive(ctx). */
export function habiller(variante, creer, ctx) {
  const vraie = ctx.scene;
  const fx = EFFETS[variante](ctx);
  const vers = fx.vers ?? ((x, y) => [x, y]);
  const k = fx.taille ?? 1;
  // Sa place, telle que le jeu l'a demandée : il la relit parfois.
  const place = { ...(vraie.place ?? { cx: ctx.zone.cx, cy: ctx.zone.cy, R: 30 }) };
  const redefinis = {
    get place() { return fx.vers ? place : vraie.place; },
    neon(genre, x, y, l, h, c, i = 1, o = {}) {
      const [a, b] = vers(x, y);
      const e = i * (fx.eclairer ? fx.eclairer(a, b) : 1);
      vraie.neon(genre, a, b, l * k, h * k, fx.teindre ? fx.teindre(c) : c, e, { ...o, rot: (o.rot ?? 0) + (fx.tourne?.() ?? 0), p: genre === NEON.arc ? o.p ?? 0 : (o.p ?? 0) * k });
    },
    trait(x1, y1, x2, y2, ep, c, i = 1, devant = false) {
      const [a, b] = vers(x1, y1);
      const [d, e] = vers(x2, y2);
      vraie.trait(a, b, d, e, ep * (k < 1 ? 0.75 : 1), fx.teindre ? fx.teindre(c) : c, i * (fx.eclairer ? fx.eclairer((a + d) / 2, (b + e) / 2) : 1), devant);
    },
    placer(ou, net) {
      Object.assign(place, ou);
      const v = { ...ou };
      if ('cx' in ou || 'cy' in ou) [v.cx, v.cy] = vers(place.cx, place.cy);
      if ('R' in ou) v.R = ou.R * k;
      vraie.placer(v, net);
    },
    gerbe(x, y, n, c, force) { vraie.gerbe(...vers(x, y), n, fx.teindre ? fx.teindre(c) : c, force); },
    flux(x, y, n, c) { vraie.flux(...vers(x, y), n, c); },
    onde(x, y) { if (x === undefined) vraie.onde(); else vraie.onde(...vers(x, y)); },
    regarder(x, y) { if (x == null) vraie.regarder(null); else vraie.regarder(...vers(x, y)); },
  };
  const scene = new Proxy(vraie, {
    get: (o, cle) => {
      if (cle in redefinis) return redefinis[cle];
      const v = o[cle];
      return typeof v === 'function' ? v.bind(o) : v;
    },
    set: (o, cle, v) => { o[cle] = v; return true; },
  });
  const dedans = Object.create(ctx, {
    scene: { value: scene },
    marquer: { value: (n, x, y, texte) => ctx.marquer(Math.round(n * (fx.points ?? 1)), ...(x === undefined ? [undefined, undefined] : vers(x, y)), texte) },
    blesser: { value: (x, y) => ctx.blesser(...vers(x, y)) },
    tampon: { value: (texte, x, y, admis) => ctx.tampon(texte, ...vers(x, y), admis) },
  });
  const jeu = creer(dedans);
  const depuis = fx.depuis ?? ((x, y) => [x, y]);
  let t = 0;
  let avale = false;
  return {
    ...jeu,
    vies: jeu.vies ? fx.vies ?? jeu.vies : jeu.vies,
    duree: fx.duree ? (jeu.duree ?? 80) * fx.duree : jeu.duree,
    image(dt) {
      t += dt;
      const ralenti = fx.temps ? fx.temps(dt, t) : dt;
      jeu.image(dt ? ralenti : 0);
      fx.dessus?.(dt, t);
    },
    bas(x, y) {
      fx.doigt?.(x, y);
      // Dans un jeu de réflexe, l'étoile ne vole pas le toucher ; ailleurs, elle le garde pour elle.
      avale = (fx.attraper?.(x, y) ?? false) && !jeu.vies;
      if (!avale) jeu.bas?.(...depuis(x, y));
    },
    bouge(x, y) {
      fx.doigt?.(x, y);
      if (avale) return;
      fx.attraper?.(x, y);
      jeu.bouge?.(...depuis(x, y));
    },
    haut(x, y) {
      fx.doigt?.(null);
      if (!avale) jeu.haut?.(...(x === undefined ? [] : depuis(x, y)));
      avale = false;
    },
    /** Pour les robots : ils visent dans le jeu, le doigt touche l'écran. */
    toucher: (x, y) => (fx.vers && fx.depuis ? vers(x, y) : depuis(x, y)),
  };
}

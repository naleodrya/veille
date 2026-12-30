// Les imprévus : de petites scènes à deux, qui arrivent d'elles-mêmes au refuge ou quand on dit « Surprends-moi ».
//
// Chaque scène est une fonction (ctx) => { reussite: 0 à 3, fin: 'clé de ses derniers mots', garder: (e) => … }.
// Elle ne touche ni à la page ni à la sauvegarde : elle passe par ctx, et tout attend à travers ctx.
// Quitter en route interrompt ce qu'elle attendait, et rien n'est compté.
import * as V from '../core/index.js';
import { app, dire, piocher, distance, contexteDuJour } from './app.js';
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { son } from './son.js';
import { parole, ajusterParole } from './parole.js';
import { el, montrer, disposer, consigne, mesures, message } from './ecran.js';
import { h, typo, sortir } from './outils.js';
import { ICONES } from './icones.js';
import { ajouterAppel, entrerRefuge } from './refuge.js';
import * as lumiere from './imprevus/lumiere.js';
import * as adresse from './imprevus/adresse.js';
import * as papier from './imprevus/papier.js';

export const SCENES = { ...lumiere.SCENES, ...adresse.SCENES, ...papier.SCENES };

const PARTI = Symbol('parti');

const options = () => ({ doux: app.toi.arrive === 'lourd', ctx: contexteDuJour() });
/** Celui qui se présente tout seul. Rien quand la personne a dit que ça n'allait pas du tout. */
const enVue = () => (app.toi.arrive === 'fond' ? null : V.imprevuEnVue(partie.etat, partie.maintenant, donnees.imprevus, options()));

ajouterAppel(() => {
  const x = enVue();
  if (!x) return null;
  const n = partie.etat.imprevus.vus[x.id] || 0;
  return { cle: `imprevu-${x.id}-${n}`, texte: x.appel, icone: ICONES[x.icone] ?? ICONES.imprevu, teinte: x.teinte ?? '#ffd27a',
    dit: () => piocher(`imprevus.${x.id}.dit`, x.dit), action: () => jouerImprevu(x) };
});

/** « Surprends-moi » : le moins vu, sans attendre. */
export function surprendsMoi() {
  const x = V.choisirImprevu(partie.etat, partie.maintenant, donnees.imprevus, options());
  if (x) jouerImprevu(x);
}

export async function jouerImprevu(x) {
  const { scene } = app;
  if (app.mode === 'imprevu') return;
  app.mode = 'imprevu';
  app.gestes = null;
  parole.interrompre();
  consigne(null);
  montrer({});
  scene.regarder(null);
  scene.lacher();
  Object.assign(scene, { anneauCible: 0, modeChargeCible: 0, compagnonVisible: false });
  const v = disposer(scene, 'imprevu');

  let partir;
  let parti = false;
  const depart = new Promise((_, non) => { partir = () => { parti = true; non(PARTI); }; });
  depart.catch(() => {});
  /** Tout ce qu'une scène attend passe par ici : quitter l'interrompt. */
  const tenir = (promesse) => {
    const p = Promise.race([promesse, depart]);
    p.catch(() => {}); // une attente abandonnée en route n'est pas une erreur
    return p;
  };

  const cadre = h('div.imprevu');
  const bas = h('div.info.imprevu-bas', {}, h('button.verre.discret', { onclick: () => partir() }, 'Une autre fois'));
  el.app.append(cadre, bas);

  const texteDe = (cle, vars) => {
    const liste = x.lignes?.[cle];
    const r = liste && piocher(`imprevus.${x.id}.${cle}`, liste);
    if (!r) return null;
    return { ...r, texte: Object.entries(vars ?? {}).reduce((s, [k, val]) => s.replaceAll(`<${k}>`, val), r.texte) };
  };
  let temps = 0;
  const debutParole = v.parole;
  const yZone = debutParole + 104;
  const ctx = {
    scene, son, donnees, x, v, elle: { cx: v.cx, cy: v.cy, R: v.R },
    m: mesures,
    /** Où jouer : sous sa parole, au-dessus du bouton. */
    zone: { x: Math.max(0, (v.l - 460) / 2), y: yZone, l: Math.min(v.l, 460), h: v.h - v.bas - 104 - yZone, cx: v.l / 2, get cy() { return this.y + this.h / 2; } },
    hasard: Math.random,
    calme: app.reglages.calme,
    get temps() { return temps; },
    get records() { return partie.etat.bazar.records; },
    /** Combien de fois cette chose a déjà été rapportée, et combien de fois cette scène a été jouée. */
    deja: (id) => partie.etat.bazar.prises[id] || 0,
    rang: partie.etat.imprevus.vus[x.id] || 0,
    tenir,
    pause: (ms) => tenir(new Promise((r) => { setTimeout(r, ms); })),
    /** Elle parle, et la scène attend qu'elle ait fini. */
    async dire(cle, vars) {
      const r = texteDe(cle, vars);
      if (r) await tenir(parole.dire(r.texte, { emotion: r.emotion, attendre: 900 + r.texte.length * 30, garder: true }));
    },
    /** Elle parle pendant que ça continue. */
    dis(cle, vars) {
      const r = texteDe(cle, vars);
      if (r) parole.dire(r.texte, { emotion: r.emotion, attendre: 1500 + r.texte.length * 40 });
    },
    disTexte: (texte, emotion) => parole.dire(texte, { emotion, attendre: 1500 + texte.length * 40 }),
    direTexte: (texte, emotion) => tenir(parole.dire(texte, { emotion, attendre: 1000 + texte.length * 32, garder: true })),
    taire: () => parole.effacer(),
    consigne: (texte, y) => consigne(texte, `top:${Math.round(y ?? v.h - v.bas - 96)}px`),
    image: (f) => { app.surImage = f ? (dt) => { temps += dt; f(dt, temps); } : null; },
    gestes: (g) => { app.gestes = g ? { bas() {}, bouge() {}, haut() {}, ...g } : null; },
    distance,
    /** Ajoute un élément à la scène ; il part avec elle. */
    poser(e) { cadre.append(e); return e; },
    /** Des réponses à toucher. Renvoie le numéro choisi. */
    choisir(textes, { classe = '' } = {}) {
      return tenir(new Promise((ok) => {
        const zone = h(`div.reponses${classe}`, {}, textes.map((texte, i) => h('button.verre', {
          style: `animation-delay:${i * 60}ms`,
          onclick: () => { son.valider(); sortir(zone, 'sort', 180); ok(i); },
        }, typo(texte))));
        cadre.append(zone);
        ajusterParole();
      }));
    },
    /** Une promesse à résoudre depuis un geste : const [fin, finir] = ctx.issue(). */
    issue() {
      let ok;
      const p = new Promise((r) => { ok = r; });
      return [tenir(p), ok];
    },
    /** Pour les parties automatiques des tests : la scène y montre où elle en est. */
    voir: () => ({}),
  };

  globalThis.veille.imprevu = ctx;
  let r = null;
  try {
    r = await tenir(SCENES[x.id](ctx));
  } catch (erreur) {
    if (erreur !== PARTI) console.error(erreur);
  }
  app.surImage = null;
  app.gestes = null;
  parole.interrompre();
  consigne(null);
  cadre.remove();
  bas.remove();
  Object.assign(scene, { compagnonVisible: true, decorForce: 1, lumiereCible: 1, sombreCible: 0, yeuxOuvertsCible: 1, lourdeurCible: 0 });
  scene.imposerForme(null);
  scene.fixer(null);
  scene.ressentir(null);
  globalThis.veille.imprevu = null;
  if (!r) {
    if (parti) son.fermer();
    entrerRefuge();
    return;
  }
  const gain = partie.agir((e, t) => V.terminerImprevu(e, t, x.id, r.reussite));
  if (r.garder) partie.modifier((e) => r.garder(e, partie.maintenant));
  partie.garderMaintenant();
  entrerRefuge();
  if (gain.eclats) {
    son.piece();
    message(`**+${gain.eclats} éclats**${r.note ? ` · ${r.note}` : ''}`, 2600);
  } else if (r.note) message(r.note, 2600);
  const fin = texteDe(r.fin ?? 'fin', r.vars);
  if (fin) dire(fin);
}

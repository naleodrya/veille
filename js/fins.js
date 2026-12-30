// Comment ça finit. Chaque fin a sa mise en scène ici, et ses textes dans data/histoire/fins.json.
import * as V from '../core/index.js';
import { app } from './app.js';
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { son } from './son.js';
import { parole } from './parole.js';
import { el, montrer, disposer, message, mesures } from './ecran.js';
import { h, typo, attendre, sortir } from './outils.js';
import { ICONES } from './icones.js';
import { devenir, habiller } from './tenue.js';
import { preparerEnseigne } from './rendu/objets.js';
import { jouerDiscussion } from './discussion.js';
import { entrerRefuge } from './refuge.js';
import { montrerCarte } from './cartes.js';
import { verifierProgres } from './progres.js';

const CHAUD = [1, 0.78, 0.5];
const CYAN = [0.55, 0.9, 1];

export async function jouerFin(id) {
  const fin = donnees.fins.find((f) => f.id === id) ?? donnees.fins[0];
  await jouerDiscussion({ id: `fin-${fin.id}`, debut: fin.scene, suites: fin.suites }, { enregistrer: false, vue: 'arrivee' });
  app.mode = 'souvenir';
  montrer({});
  parole.effacer();
  await MISES[fin.id]();
  // Sortie, elle ne revient qu'à son heure : la suite se joue à son retour.
  if (partie.etat.histoire.depart) return;
  await conclure(fin);
}

async function conclure(fin) {
  const premiere = !Object.keys(partie.etat.histoire.fins).length;
  partie.agir((e, t) => V.finir(e, t, fin.id));
  partie.garderMaintenant();
  son.souvenirRemis();
  // L'enseigne reste allumée derrière sa carte. Les autres fins s'effacent.
  if (fin.id !== 'ligne') app.scene.sombreCible = Math.max(app.scene.sombreCible, 0.86);
  await montrerCarte(h(`button.fin.fin-${fin.id}`, {},
    h('span.surtitre', {}, 'Filante'),
    h('span.nom-chapitre', {}, typo(fin.titre)),
    h('span.trait'),
    h('span.origine', {}, typo(V.remplir(fin.texte, partie.etat, partie.maintenant))),
    h('span.invite', {}, 'Touche l’écran')), 90000);
  app.scene.sombreCible = 0;
  app.scene.lumiereCible = 1;
  devenir(null);
  await attendre(900);
  await jouerDiscussion({ id: `suite-${fin.id}`, debut: fin.suite, suites: fin.suites }, { enregistrer: false, vue: 'arrivee' });
  devenir(null);
  habiller();
  entrerRefuge();
  if (premiere) message('Nouveau décor dans la boutique : **La pièce de nuit**.', 5200);
  verifierProgres();
}

const MISES = {
  /** Elle raccroche la première : l'écran s'éteint, et c'est elle qui l'a voulu. */
  'bonne-nuit': async () => {
    const { scene } = app;
    scene.ressentir('tendresse', Infinity);
    scene.lourdeurCible = 0.85;
    await attendre(1100);
    son.quatreNotes();
    await attendre(1900);
    scene.yeuxOuvertsCible = 0;
    scene.lumiereCible = 0.32;
    son.endormir();
    await attendre(1500);
    scene.sombreCible = 0.97;
    scene.lumiereCible = 0.1;
    await attendre(2100);
    son.raccrocher();
    await attendre(2200);
    scene.lourdeurCible = 0;
  },

  /** La ligne rouvre, avec son nom dessus. */
  ligne: async () => {
    const { scene } = app;
    disposer(scene, 'souvenir');
    scene.sombreCible = 0.3;
    devenir('combine');
    await attendre(1500);
    for (let i = 0; i < 2; i++) {
      son.sonnerie();
      scene.sursaut(0.35);
      await attendre(1500);
    }
    preparerEnseigne(partie.etat.nom);
    scene.imposerForme('objet-nom');
    scene.brouillage = 0.5;
    await attendre(700);
    son.glitch();
    scene.sombreCible = 0;
    await attendre(1100);
    scene.brouillage = 0;
    scene.gerbe(scene.place.cx, scene.place.cy, 70, CYAN, 1);
    son.niveau();
    await attendre(2600);
  },

  /** Elle sort. Le refuge reste allumé. */
  voyage: async () => {
    const { scene } = app;
    scene.yeuxOuvertsCible = 0;
    scene.compagnonVisible = false;
    scene.imposerForme('graine');
    son.battement(0.4);
    await attendre(2000);
    scene.gerbe(scene.place.cx, scene.place.cy, 50, CHAUD, 0.9);
    scene.placer({ cy: -140 });
    son.lancer(1);
    await attendre(1500);
    partie.agir(V.partir);
    partie.garderMaintenant();
    attendreRetour(true);
  },

  /** Les morceaux ne tiennent pas ensemble : on les revoit tous, trop vite. */
  doute: async () => {
    const { scene } = app;
    disposer(scene, 'souvenir');
    const vus = ['fenetre', 'flocon', 'tasse', 'vitre', 'notes', 'combine', 'escalier', 'oreiller', 'badge', 'porte', 'clavier'];
    for (const [i, objet] of vus.entries()) {
      devenir(objet, true);
      scene.brouillage = 0.35 + 0.05 * i;
      son.glitch();
      await attendre(app.reglages.calme ? 700 : 420 - i * 16);
    }
    devenir(null);
    scene.dispersionCible = 0.75;
    await attendre(1700);
    scene.dispersionCible = 0;
    disposer(scene, 'arrivee');
    son.repare();
    await attendre(1500);
  },
};

/** Le refuge sans elle. On peut siffler, attendre, ou s'en aller : elle revient dans tous les cas. */
export function attendreRetour(apresDepart = false) {
  const { scene } = app;
  app.mode = 'souvenir';
  app.gestes = null;
  montrer({});
  parole.effacer();
  habiller(undefined, !apresDepart);
  const v = disposer(scene, 'refuge', !apresDepart);
  Object.assign(scene, { anneauCible: 0, yeuxOuvertsCible: 0, compagnonVisible: false, lumiereCible: 0.4, sombreCible: 0.1 });
  scene.placer({ cy: -140, solForce: 0.9 }, !apresDepart);
  scene.imposerForme('graine');
  app.surTaille = () => scene.placer({ cy: -140, solForce: 0.9 }, true);

  const sifflees = new Set();
  let finie = false;
  const notes = [0, 1, 2].map((i) => h('button.sifflet', {
    'aria-label': `Note ${i + 1}`,
    html: ICONES.note,
    onclick: (ev) => {
      if (finie) return;
      son.reveiller();
      son.siffler(i);
      ev.currentTarget.classList.add('sifflee');
      sifflees.add(i);
      const b = ev.currentTarget.getBoundingClientRect();
      scene.gerbe(b.left + b.width / 2, b.top, 10, CYAN, 0.5);
      if (sifflees.size === 3) ramener(1500);
    },
  }));
  const aide = h('p.origine', {}, typo('Elle revient toute seule. Tu peux aussi laisser l’app et repasser plus tard.'));
  const panneau = h('div.dehors', { style: `top:${Math.round(v.cy - v.R * 1.35)}px` },
    h('span.surtitre', {}, 'Elle est sortie'),
    h('p', {}, typo(`« Je reviens. Ne reste pas debout. »`)),
    h('div.sifflets', {}, notes), aide);
  const siffler = setTimeout(() => { if (!finie) aide.textContent = typo('Trois notes, peut-être. Même fausses.'); }, 16000);
  attendre(apresDepart ? 900 : 200).then(() => { if (!finie) el.app.append(panneau); });

  app.surImage = () => {
    if (!finie && !document.hidden && V.devraitRevenir(partie.etat, partie.maintenant)) ramener(600);
  };

  async function ramener(delai) {
    if (finie) return;
    finie = true;
    clearTimeout(siffler);
    app.surImage = null;
    app.surTaille = null;
    await attendre(delai);
    son.laQuatrieme();
    await attendre(1300);
    sortir(panneau, 'sort', 500);
    partie.agir(V.revenir);
    partie.garderMaintenant();
    const place = disposer(scene, 'arrivee');
    scene.lumiereCible = 1.2;
    scene.sombreCible = 0;
    await attendre(900);
    son.eveil();
    scene.gerbe(mesures.l / 2, place.cy, 60, CHAUD, 1);
    scene.imposerForme(null);
    scene.geste('ondes');
    await attendre(1500);
    scene.lumiereCible = 1;
    devenir(null);
    scene.ressentir('joie', Infinity);
    await conclure(donnees.fins.find((f) => f.id === 'voyage'));
  }
}

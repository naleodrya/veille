// Les discussions : le choix d'un sujet, puis la conversation elle-même.
import * as V from '../core/index.js';
import { app, dire } from './app.js';
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { son } from './son.js';
import { parole, ajusterParole } from './parole.js';
import { el, montrer, disposer, message, mesures } from './ecran.js';
import { h, typo, attendre } from './outils.js';
import { entrerRefuge } from './refuge.js';
import { devenir } from './tenue.js';

export const TEINTES_THEME = {
  voisins: '#6fa0ff', humains: '#5be3ff', toi: '#ff7ac6', elle: '#a98bff', jeux: '#5cffc9', nuit: '#7f8cff',
  questions: '#c9a6ff', dates: '#eafaff', humeur: '#ff7ab0', petites: '#7f9cc4', souvenirs: '#ff9ed8',
};

/** Montre jusqu'à trois sujets qui lui trottent en tête. */
export function ouvrirPensees() {
  const { etat, propositions } = V.proposer(partie.etat, partie.maintenant, donnees.discussions, { absence: partie.retour?.heures });
  partie.etat = etat;
  partie.garder();
  if (!propositions.length) {
    dire('discuter.rien');
    return;
  }
  app.mode = 'choix';
  app.gestes = { bas: () => {}, bouge: () => {}, haut: () => fermer() };
  son.ouvrir();
  parole.effacer();
  montrer({ entete: true, jauges: true });
  disposer(app.scene, 'choix');
  app.scene.fixer(0, -0.3);
  app.scene.ressentir('curiosite', Infinity);

  const zone = h('div.pensees', {},
    h('div.surtitre', {}, 'Ce qui lui trotte en tête'),
    propositions.map((d) => h(`button.verre.pensee${d.repetable ? '.petite' : ''}`, {
      style: `--teinte:${TEINTES_THEME[d.theme] ?? '#5be3ff'}`,
      onclick: () => choisir(d),
    }, typo(V.remplir(d.pensee, partie.etat, partie.maintenant)))),
    h('button.verre.discret', { onclick: () => fermer() }, 'Plus tard'));
  el.app.append(zone);

  let choisi = false;
  function fermer() {
    if (choisi) return;
    choisi = true;
    son.fermer();
    zone.remove();
    app.scene.ressentir(null);
    entrerRefuge();
  }
  async function choisir(d) {
    if (choisi) return;
    choisi = true;
    son.valider();
    app.scene.onde();
    zone.remove();
    await jouerDiscussion(d);
    entrerRefuge();
  }
}

/**
 * Joue une discussion jusqu'au bout.
 *   enregistrer : compte dans la partie (faux pour un rêve ou un aperçu)
 *   demande     : fonction appelée quand le texte attend une saisie (le nom)
 *   etat        : pour les conditions, quand la partie n'est pas encore à jour (un souvenir en cours)
 */
export async function jouerDiscussion(discussion, { enregistrer = true, vue = 'discussion', demande = null, etat = partie.etat } = {}) {
  const { scene } = app;
  app.mode = 'discussion';
  app.gestes = null;
  montrer({});
  scene.anneauCible = 0;
  scene.modeChargeCible = 0;
  disposer(scene, vue);
  scene.lacher();
  scene.fixer(0, 0);
  const capteur = h('div', { style: 'position:absolute;inset:0;touch-action:none' });
  capteur.addEventListener('pointerdown', () => { son.reveiller(); parole.toucher(); });
  el.app.append(capteur);

  const lecteur = V.creerLecteur(discussion, etat, partie.maintenant, { absence: partie.retour?.heures });
  let emotion = 'neutre';
  let pas = lecteur.suivant();
  while (pas.type !== 'fin') {
    if (pas.type === 'dit') {
      emotion = pas.emotion ?? emotion;
      const suivant = lecteur.suivant();
      const enchaine = suivant.type === 'choix' || suivant.type === 'demande';
      await parole.dire(pas.texte, { emotion, attendre: !enchaine, dialogue: true, etat: lecteur.etat });
      pas = suivant;
      continue;
    }
    if (pas.type === 'choix') {
      const i = await proposerReponses(pas.options, pas.grand);
      parole.rappeler(lecteur.repondre(i));
    } else if (pas.type === 'geste') {
      faireGeste(pas.geste);
      await attendre(260);
    } else if (pas.type === 'silence') {
      parole.effacer();
      scene.ressentir(emotion, Infinity);
      await attendre(pas.duree);
    } else if ((pas.type === 'note' || pas.type === 'mot') && pas.nouveau) {
      son.carnet();
      message(pas.type === 'note' ? 'Elle a noté quelque chose **sur toi**.' : `Nouveau mot : **${pas.mot}**`);
    } else if (pas.type === 'image') {
      devenir(pas.image);
      son.glitch();
      await attendre(900);
    } else if (pas.type === 'demande') {
      await demande?.(pas.quoi);
    }
    pas = lecteur.suivant();
  }
  parole.effacer();
  capteur.remove();
  scene.ressentir(emotion, 1.2);
  if (enregistrer) partie.agir((e, t) => V.terminerDiscussion(e, t, discussion, lecteur.bilan));
  return lecteur.bilan;
}

export function faireGeste(nom) {
  if (nom === 'notes') {
    son.troisNotes();
    app.scene.geste('ondes');
    return;
  }
  if (nom === 'quatre') {
    son.quatreNotes();
    app.scene.geste('ondes');
    return;
  }
  if (nom === 'bug') son.glitch();
  if (nom === 'sursaut') son.petitCri('surprise');
  app.scene.geste(nom);
}

function proposerReponses(options, grand = false) {
  return new Promise((resoudre) => {
    app.scene.fixer(0, -0.34);
    const retour = setTimeout(() => app.scene.fixer(0, 0), 1100);
    const zone = h(`div.reponses${grand ? '.grand' : ''}`, {}, grand ? h('div.surtitre', {}, 'Ce choix compte') : null, options.map((texte, i) => h('button.verre', {
      onclick: async (ev) => {
        if (zone.classList.contains('choisi')) return;
        clearTimeout(retour);
        zone.classList.add('choisi');
        ev.currentTarget.classList.add('elue');
        son.valider();
        app.scene.fixer(0, 0);
        app.scene.onde(mesures.l / 2, app.scene.place.cy + app.scene.place.R * 0.6);
        await attendre(330);
        zone.remove();
        resoudre(i);
      },
    }, typo(texte))));
    el.app.append(zone);
    ajusterParole();
  });
}

// La conversation elle-même : ses phrases, les réponses, et ce qui se passe entre les deux.
import * as V from '../core/index.js';
import { app, contexteDuJour } from './app.js';
import { partie } from './partie.js';
import { son } from './son.js';
import { parole, ajusterParole } from './parole.js';
import { el, montrer, disposer, message, mesures } from './ecran.js';
import { h, typo, attendre } from './outils.js';
import { devenir } from './tenue.js';

/**
 * Joue une discussion jusqu'au bout.
 *   enregistrer : compte dans la partie (faux pour un rêve ou un aperçu)
 *   demande     : fonction appelée quand le texte attend autre chose qu'une réponse (le nom, respirer…)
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

  const lecteur = V.creerLecteur(discussion, etat, partie.maintenant, contexteDuJour());
  let emotion = 'neutre';
  let arretee = false;
  let laisser = null;
  // « Autre chose » ou « Assez causé » : la discussion s'arrête où elle en est.
  const finir = () => {
    arretee = true;
    parole.interrompre();
    laisser?.();
  };
  app.finirDiscussion = finir;
  let pas = lecteur.suivant();
  while (pas.type !== 'fin' && !arretee) {
    if (pas.type === 'dit') {
      emotion = pas.emotion ?? emotion;
      const suivant = lecteur.suivant();
      const enchaine = suivant.type === 'choix' || suivant.type === 'demande';
      await parole.dire(pas.texte, { emotion, attendre: !enchaine, dialogue: true, etat: lecteur.etat });
      pas = suivant;
      continue;
    }
    if (pas.type === 'choix') {
      const i = await proposerReponses(pas.options, pas.grand, (f) => { laisser = f; });
      laisser = null;
      if (i < 0) break;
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
      // Le temps de cette demande, le doigt n'est plus pour le texte ; ensuite, la discussion reprend sa place.
      // Un instant d'abord : le doigt qui a passé la phrase ne doit rien toucher de ce qui s'ouvre (un numéro, par exemple).
      await attendre(380);
      capteur.style.display = 'none';
      await demande?.(pas.quoi);
      capteur.style.display = '';
      if (app.mode !== 'discussion') {
        app.mode = 'discussion';
        app.gestes = null;
        montrer({});
        disposer(scene, vue);
      }
    }
    pas = lecteur.suivant();
  }
  if (app.finirDiscussion === finir) app.finirDiscussion = null;
  parole.effacer();
  capteur.remove();
  scene.ressentir(emotion, 1.2);
  if (enregistrer && !arretee) partie.agir((e, t) => V.terminerDiscussion(e, t, discussion, lecteur.bilan));
  return Object.assign(lecteur.bilan, { arretee });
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

function proposerReponses(options, grand = false, surArret = null) {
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
    surArret?.(() => {
      if (zone.classList.contains('choisi')) return;
      zone.classList.add('choisi');
      clearTimeout(retour);
      zone.remove();
      app.scene.fixer(0, 0);
      resoudre(-1);
    });
    el.app.append(zone);
    ajusterParole();
  });
}

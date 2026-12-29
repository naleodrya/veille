// « Tu arrives comment ? » : une question par jour, un seul geste, et elle prend le ton qu'il faut.
// La réponse et la personne à appeler restent sur cet appareil, hors de la partie : jamais exportées, jamais envoyées.
import * as V from '../core/index.js';
import { app, dire, piocher } from './app.js';
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { son } from './son.js';
import { parole, ajusterParole } from './parole.js';
import { el, montrer, disposer, message } from './ecran.js';
import { h, typo } from './outils.js';
import { ICONES } from './icones.js';
import { entrerRefuge, ajouterSuivi } from './refuge.js';
import { ouvrirFeuille } from './feuilles.js';
import { jouerDiscussion } from './discussion.js';
import { respirer } from './respirer.js';

const CLE = 'veille:toi';
let memo = {};
try {
  memo = JSON.parse(localStorage.getItem(CLE) || '{}') ?? {};
} catch { /* illisible : on repart d'une page blanche */ }

function garder(suivant) {
  memo = suivant;
  try {
    localStorage.setItem(CLE, JSON.stringify(memo));
    return true;
  } catch {
    return false;
  }
}

const jour = () => V.numeroJour(partie.maintenant, partie.etat.decalage);
// Quelqu'un a écrit que ça n'allait pas : elle garde ce ton jusqu'à la fermeture de l'app. Rien n'en est écrit nulle part.
let grave = false;
const majToi = () => { app.toi = { arrive: grave ? 'fond' : V.arriveeDuJour(memo, jour()), lourds: V.joursLourds(memo, jour()) }; };
export function prendreAuSerieux() {
  grave = true;
  majToi();
}
ajouterSuivi(() => { if (partie.etat) majToi(); });

const LUMIERES = [
  ['fond', 'Au fond', '#5a63c8'], ['lourd', 'Lourd', '#7f9cff'], ['entre', 'Entre deux', '#5be3ff'], ['leger', 'Léger', '#ffe9a8'],
];

/** À l'arrivée : seulement si on ne l'a pas encore dit aujourd'hui, et pas le tout premier jour. */
export function peutDemander() {
  majToi();
  return app.reglages.arrivee && !app.toi.arrive && app.mode === 'libre' && !app.feuille
    && V.jourDepuisArrivee(partie.etat, partie.maintenant) >= 2;
}

/** Quatre lumières à la place des quatre boutons. Toucher ailleurs, ou attendre, passe la question. */
export function demanderArrivee() {
  app.mode = 'arrive';
  app.gestes = { bas() {}, bouge() {}, haut: () => fermer() };
  montrer({ entete: true, jauges: true });
  disposer(app.scene, 'refuge');
  const zone = h('div.arrivees', { role: 'group', 'aria-label': 'Tu arrives comment ?' },
    LUMIERES.map(([cle, nom, teinte]) => h('button.arrivee', { 'data-cle': cle, style: `--teinte:${teinte}`, onclick: () => repondre(cle) }, h('i'), h('span', {}, nom))));
  el.app.append(zone);
  dire(piocher('presence.question', donnees.presence.question), { garder: true });
  ajusterParole();
  let fait = false;
  const minuterie = setTimeout(() => fermer(), 25000);

  function ranger() {
    fait = true;
    clearTimeout(minuterie);
    zone.remove();
    parole.effacer();
  }
  function fermer() {
    if (fait) return;
    ranger();
    if (app.mode === 'arrive') entrerRefuge();
  }
  async function repondre(etat) {
    if (fait) return;
    ranger();
    son.valider();
    const premiere = !V.arriveeDuJour(memo, jour());
    garder(V.noterArrivee(memo, jour(), etat));
    majToi();
    if (premiere && etat !== 'entre') partie.modifier((e) => V.vivre(e, etat === 'leger' ? 'legerete' : 'confidence'));
    if (etat === 'leger' || etat === 'entre') {
      entrerRefuge();
      dire(piocher(`presence.${etat}`, donnees.presence[etat]));
      return;
    }
    await jouerDiscussion(discussionPour(etat), { enregistrer: false, demande: agir });
    entrerRefuge();
  }
}

/** Une manière de répondre par jour, pour que ça ne sonne pas comme un formulaire. */
function discussionPour(etat) {
  const liste = donnees.presence[etat];
  return liste[jour() % liste.length];
}

/** Le même échange que « Au fond », pour quelqu'un qui l'a écrit avec ses mots. */
export const direAuFond = () => jouerDiscussion(discussionPour('fond'), { enregistrer: false, demande: agir });

/** Ce qu'une réponse peut déclencher pendant la discussion. */
const agir = (quoi) => ({ respirer, quelquun: () => ouvrirQuelquun(), danger: () => ouvrirQuelquun({ danger: true }) })[quoi]?.();

/* ---------------------------- Quelqu'un à appeler ---------------------------- */

const lien = (href, nom, detail, classe = '') => h(`a.appeler${classe}`, { href }, h('span.rond', { html: ICONES.telephone }), h('span.mots', {}, h('strong', {}, typo(nom)), h('small', {}, typo(detail))));

/** Des vrais gens. Ici, elle se tait : on parle clairement. Renvoie une promesse tenue à la fermeture. */
export function ouvrirQuelquun({ danger = false, violence = false } = {}) {
  return new Promise((ferme) => {
    const { contenu } = ouvrirFeuille(danger ? 'Maintenant' : 'Quelqu’un', { grande: true, fermeture: ferme });
    const dessiner = () => {
      const c = memo.contact;
      const proche = c ? [
        lien(`tel:${c.numero}`, `Appeler ${c.nom}`, 'La personne que tu as choisie.', '.proche'),
        lien(`sms:${c.numero}?&body=${encodeURIComponent('Tu es là ? J’ai besoin de parler.')}`, `Écrire à ${c.nom}`, 'Un message court est déjà prêt. Tu peux le changer.', '.proche'),
      ] : [];
      const urgences = [
        lien('tel:112', '112, ou 15', 'Danger immédiat, blessure, ou peur de ce qui va se passer.', danger ? '.urgent' : ''),
        lien('tel:3114', '3114', 'Idées suicidaires, ou envie de te faire du mal. Gratuit, jour et nuit, des soignants répondent.', danger ? '.urgent' : ''),
      ];
      const maltraitance = lien('tel:119', '119', 'Tu as moins de 21 ans, et quelqu’un te fait du mal, chez toi ou ailleurs. Gratuit, jour et nuit.', violence ? '.urgent' : '');
      contenu.replaceChildren(
        h('p.franc', {}, typo(danger
          ? 'Appelle maintenant. Tu n’as pas besoin de savoir quoi dire : « ça ne va pas » suffit. Si tu peux, ne reste pas là où tu es sans personne, et éloigne ce qui pourrait te blesser.'
          : violence ? 'Ce n’est pas ta faute. Tu peux raconter un petit bout seulement, la personne au téléphone fera le reste. Si tu es en danger là, maintenant, appelle le 112.'
          : 'Dire que ça ne va pas à une personne, c’est déjà beaucoup. Pas besoin d’expliquer bien.')),
        ...(violence ? [maltraitance] : []),
        ...(danger ? [...urgences, ...proche] : [...proche, ...(c ? [] : [formulaire(dessiner)]), ...urgences]),
        lien('tel:0800235236', '0 800 235 236', 'Fil santé jeunes, de 12 à 25 ans. Anonyme et gratuit, tous les jours de 9 h à 23 h.'),
        ...(violence ? [] : [maltraitance]),
        h('p.pied-note', {}, typo('Ces numéros sont ceux de la France. Ailleurs, appelle les urgences de ton pays.')),
        ...(c ? [h('button.verre.discret.large', { onclick: () => { garder({ ...memo, contact: undefined }); dessiner(); } }, 'Changer de personne')] : []),
      );
      contenu.scrollTop = 0;
    };
    dessiner();
  });
}

function formulaire(apres) {
  const champ = (attributs) => h('input', { type: 'text', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', ...attributs });
  const nom = champ({ maxlength: 24, placeholder: 'Son prénom', 'aria-label': 'Son prénom' });
  const numero = champ({ maxlength: 24, inputmode: 'tel', placeholder: 'Son numéro', 'aria-label': 'Son numéro' });
  return h('div.qui', {},
    h('strong', {}, 'Choisir une personne'),
    h('p', {}, typo('Une personne à qui tu pourrais écrire un soir difficile. Son nom et son numéro restent sur ce téléphone.')),
    nom, numero,
    h('button.verre.plein', {
      onclick: () => {
        const n = V.numeroPropre(numero.value);
        const qui = nom.value.replace(/[<>]/g, '').trim();
        if (!qui || !n) {
          son.refuser();
          message(qui ? 'Ce numéro ne ressemble pas à un numéro.' : 'Il manque son prénom.');
          return;
        }
        if (!garder({ ...memo, contact: { nom: qui, numero: n } })) {
          message('Impossible de le garder sur cet appareil.');
          return;
        }
        son.valider();
        apres();
      },
    }, 'Garder'));
}

/** Réglages : oublier les réponses, pas la personne choisie. */
export function oublierArrivees() {
  garder({ ...memo, arrivees: [] });
  majToi();
  message('Oublié.');
}

// « Écris-lui » : une phrase libre, comprise ici même. Rien ne quitte le téléphone.
// D'abord, on regarde si la personne va mal ; dans ce cas, pas de blague, et rien n'est gardé.
import * as V from '../core/index.js';
import { app, piocher } from './app.js';
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { son } from './son.js';
import { parole, ajusterParole } from './parole.js';
import { el, montrer, disposer, message } from './ecran.js';
import { h, typo } from './outils.js';
import { ICONES } from './icones.js';
import { entrerRefuge } from './refuge.js';
import { jouerDiscussion } from './discussion.js';
import { jouerSujet, souvenirDeVous } from './parler.js';
import { ouvrirJeux } from './jeux/moteur.js';
import { ouvrirQuelquun, direAuFond, prendreAuSerieux } from './presence.js';
import { ouvrirFeuille, surRatees } from './feuilles.js';

const MAX = 140;
// Ce qu'un sujet peut ouvrir, en plus de sa réponse.
const SUITES = {
  recits: 'Raconte.', blagues: 'Une blague.', devinettes: 'Une devinette.', vraifaux: 'Vrai ou faux ?', inventions: 'Invente.',
  souviens: 'Dis-moi.', jeux: 'On joue.',
};

/* -------------------- Les phrases qu'elle n'a pas comprises ------------------- */

const CLE = 'veille:incompris';
const lireRatees = () => {
  try {
    const l = JSON.parse(localStorage.getItem(CLE) || '[]');
    return Array.isArray(l) ? l : [];
  } catch {
    return [];
  }
};
function noterRatee(texte) {
  try {
    localStorage.setItem(CLE, JSON.stringify([...lireRatees().filter((x) => x !== texte), texte].slice(-60)));
  } catch { /* tant pis : ce n'est qu'une aide */ }
}

/** Une ligne pour les réglages, seulement s'il y a quelque chose à montrer. */
function ligneRatees() {
  const n = lireRatees().length;
  if (!n) return null;
  return h('button.verre.discret', { 'data-cle': 'ratees', onclick: ouvrirRatees }, typo(`Ce qu'elle n'a pas compris (${n})`));
}

surRatees(ligneRatees);

function ouvrirRatees() {
  const { contenu, fermer } = ouvrirFeuille('Pas compris', { grande: true });
  const zone = h('textarea', { readonly: true, 'aria-label': 'Phrases pas comprises', style: 'min-height:240px;word-break:normal' });
  zone.value = lireRatees().join('\n');
  contenu.append(
    h('p', { style: 'color:var(--texte);font-size:16px;margin-bottom:12px' }, typo('Ces phrases restent sur ce téléphone. Tu peux les copier pour lui apprendre de nouveaux mots. Relis-les avant de les envoyer.')),
    zone,
    h('div.pile', {},
      h('button.verre', {
        onclick: async () => {
          try {
            await navigator.clipboard.writeText(zone.value);
            son.valider();
            message('Phrases copiées.');
          } catch {
            zone.focus();
            zone.select();
          }
        },
      }, 'Copier'),
      h('button.verre.discret', { onclick: () => { localStorage.removeItem(CLE); fermer(); message('Effacé.'); } }, 'Tout effacer')));
}

/* --------------------------------- Écrire --------------------------------- */

let zone = null;
let tour = 0;
let questionPosee = false; // sa dernière phrase attend une réponse

export function ouvrirEcrire({ accueil = true } = {}) {
  app.mode = 'ecrire';
  app.gestes = { bas: () => champ.blur(), bouge() {}, haut() {} };
  montrer({});
  app.scene.anneauCible = 0;
  disposer(app.scene, 'ecrire');
  app.scene.fixer(0, -0.25);
  app.scene.ressentir('ecoute', Infinity);

  const champ = h('input', { type: 'text', maxlength: MAX, placeholder: 'Écris-lui…', autocomplete: 'off', autocapitalize: 'sentences', enterkeyhint: 'send', 'aria-label': 'Écris-lui' });
  const envoi = h('button.envoyer', { type: 'submit', 'aria-label': 'Envoyer', html: ICONES.envoyer });
  const idees = h('div.idees');
  const formulaire = h('form.ecrire', { onsubmit: (ev) => { ev.preventDefault(); envoyer(champ.value); } }, idees, h('div.saisir', {}, champ, envoi));
  const barre = h('div.fil.droite', {}, h('button.fil-bouton', { type: 'button', 'data-cle': 'fermer', onclick: () => fermer() }, 'Assez écrit'));
  // Toucher le bouton d'envoi ne doit pas ranger le clavier entre deux phrases.
  envoi.addEventListener('pointerdown', (ev) => ev.preventDefault());
  champ.addEventListener('input', () => app.scene.parler(0.35));
  app.surClavier = (ouvert) => {
    formulaire.classList.toggle('saisie', ouvert);
    disposer(app.scene, 'ecrire');
    ajusterParole();
    setTimeout(ajusterParole, 320);
  };
  el.app.append(barre, formulaire);
  zone = { champ, idees, formulaire, barre };
  proposer();
  if (accueil) repondre(piocher('ecoute.invites', donnees.ecoute.invites));
  champ.focus({ preventScroll: true });
}

function ranger() {
  if (!zone) return;
  zone.champ.blur();
  zone.formulaire.remove();
  zone.barre.remove();
  zone = null;
  tour += 1;
  questionPosee = false;
  app.surClavier = null;
  parole.effacer();
}

function fermer() {
  ranger();
  son.fermer();
  entrerRefuge();
}

const repondre = (r) => parole.dire(r.texte, { emotion: r.emotion ?? 'neutre', dialogue: true, garder: true });

/** Des phrases toutes prêtes, ou la suite de ce qu'elle vient de dire. */
function proposer(action = null) {
  const bouton = (texte, faire) => h('button.idee', { type: 'button', onclick: faire }, typo(texte));
  zone.idees.classList.toggle('proposee', Boolean(action));
  if (action) {
    zone.idees.replaceChildren(bouton(SUITES[action], () => continuer(action)));
    return;
  }
  const idees = donnees.ecoute.idees;
  const d = Math.floor(Math.random() * idees.length);
  zone.idees.replaceChildren(...[0, 1, 2].map((i) => idees[(d + i * 3) % idees.length]).map((t) => bouton(t, () => envoyer(t))));
}

/** Elle passe à ce qu'elle a proposé, puis on se retrouve ici. */
async function continuer(action) {
  ranger();
  son.valider();
  if (action === 'jeux') {
    entrerRefuge();
    ouvrirJeux();
    return;
  }
  if (action === 'souviens') await jouerDiscussion(souvenirDeVous(0) ?? { id: 'retenu:rien', debut: ['[tendresse] Pour l’instant, on se fabrique des souvenirs. Je préviens quand il y en a un de mûr.'] }, { enregistrer: false });
  else await jouerSujet(action);
  ouvrirEcrire({ accueil: false });
}

const quandTexte = (dans) => ["aujourd'hui", 'demain', 'après-demain'][dans] ?? `dans ${dans} jours`;

async function envoyer(brut) {
  const texte = brut.replace(/\s+/g, ' ').trim().slice(0, MAX);
  if (!texte || !zone) return;
  const ici = ++tour;
  zone.champ.value = '';
  son.touche();
  const { ecoute, causerie } = donnees;
  const c = V.comprendre(texte, { ecoute, demandes: causerie.demandes, semaine: V.dateLocale(partie.maintenant, partie.etat.decalage).semaine });
  if (c.alerte) {
    await alerte(c.alerte, texte);
    return;
  }
  app.scene.onde();
  partie.modifier((e) => V.noterMoment(e, 'ecrire'));

  const attendue = questionPosee;
  questionPosee = false;
  let liste = V.listeReponse(c, ecoute, { attendue });
  const valeurs = { echo: raccourcir(c.echo ?? texte) };
  if (c.type === 'gout') {
    const { change } = partie.agir((e) => V.retenirGout(e, c.gout));
    valeurs.echo = c.gout.quoi;
    if (change) liste = ['ecoute.changeGout', ecoute.autres.changeGout];
  } else if (c.type === 'rendezvous') {
    partie.agir((e) => V.retenirRendezVous(e, c.rdv));
    Object.assign(valeurs, { quoi: c.rdv.quoi, quand: quandTexte(c.rdv.dans) });
  } else if (c.type === 'prenom') {
    if (c.prenom) partie.modifier((e) => { e.retenu.prenom = c.prenom; });
    else if (partie.etat.retenu.prenom) liste = ['ecoute.monPrenom', ecoute.autres.monPrenom];
    valeurs.prenom = partie.etat.retenu.prenom;
  } else if (c.type === 'question' || (c.type === 'incompris' && !attendue)) noterRatee(texte);

  const r = piocher(liste[0], liste[1]);
  if (!r) return;
  questionPosee = /\?$/.test(r.texte.trim());
  parole.rappeler(texte);
  proposer(c.negation ? null : c.sujet?.action);
  await repondre({ emotion: r.emotion, texte: V.completer(r.texte, valeurs) });
  // Une phrase plus tard, ses pastilles reviennent d'elles-mêmes.
  if (ici === tour && zone) ajusterParole();
}

const raccourcir = (t) => (t.length > 24 ? `${t.slice(0, 23).trimEnd()}…` : t);

/** Quelqu'un va mal. Rien n'est noté, ni dans la partie, ni ailleurs. */
async function alerte(niveau, texte) {
  const { reponses } = donnees.ecoute.alertes;
  prendreAuSerieux();
  zone.champ.blur();
  if (niveau === 'fond') {
    ranger();
    parole.rappeler(texte);
    await direAuFond();
    entrerRefuge();
    return;
  }
  zone.idees.replaceChildren();
  parole.rappeler(texte);
  const r = V.lireLigne(reponses[niveau]);
  // Un temps pour lire, puis les numéros s'ouvrent d'eux-mêmes.
  await parole.dire(r.texte, { emotion: r.emotion, dialogue: true, attendre: 1800, garder: true });
  await ouvrirQuelquun({ danger: niveau === 'danger', violence: niveau === 'violence' });
  if (!zone) return;
  zone.idees.classList.add('proposee');
  zone.idees.replaceChildren(h('button.idee', { type: 'button', onclick: () => ouvrirQuelquun({ danger: niveau === 'danger', violence: niveau === 'violence' }) }, 'Revoir les numéros'));
  repondre(V.lireLigne(reponses.apres[Math.floor(Math.random() * reponses.apres.length)]));
}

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
  boutique: 'Ouvrir la boutique.', carnet: 'Ouvrir le carnet.', formes: 'Voir ses formes.', reglages: 'Ouvrir les réglages.', aide: 'Lire le mode d’emploi.',
  soins: 'Prendre soin d’elle.', sorties: 'Choisir un lieu.', chambre: 'Voir sa chambre.', studio: 'Prendre une photo.',
};
// Un endroit de l'app dont on vient de parler : elle y emmène.
const PORTES = {
  jeux: () => ouvrirJeux(),
  boutique: async () => (await import('./boutique.js')).ouvrirBoutique(),
  carnet: async () => (await import('./feuilles.js')).ouvrirCarnet(),
  formes: async () => (await import('./formes.js')).ouvrirFormes(),
  reglages: async () => (await import('./feuilles.js')).ouvrirReglages(),
  aide: async () => (await import('./mode-emploi.js')).ouvrirModeEmploi(),
  soins: async () => (await import('./menus.js')).ouvrirSoins(),
  sorties: async () => (await import('./sorties.js')).ouvrirSorties(),
  chambre: async () => (await import('./chambre.js')).ouvrirChambre(),
  studio: async () => (await import('./studio.js')).ouvrirStudio(),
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
// Ce dont on vient de parler : { chemin, liste, valeurs } pour « pourquoi ? », qui et attend pour « il s'appelle comment ? ».
let fil = null;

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
  if (accueil) saluer();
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
  fil = null;
  app.surClavier = null;
  parole.effacer();
}

function fermer() {
  ranger();
  son.fermer();
  entrerRefuge();
}

const repondre = (r, options) => parole.dire(r.texte, { emotion: r.emotion ?? 'neutre', dialogue: true, garder: true, ...options });
const deReflexion = (clef, valeurs = {}) => {
  const r = piocher(`reflexion.${clef}`, donnees.reflexion.reponses[clef]);
  return r && { ...r, texte: V.completer(r.texte, valeurs) };
};

/** Le premier mot : parfois, elle reprend là où on s'était arrêté la dernière fois. */
function saluer() {
  const { dernier } = partie.etat.retenu;
  if (dernier && dernier.j < partie.etat.jour.numero && !['fond', 'lourd'].includes(app.toi.arrive)) {
    partie.modifier((e) => { e.retenu.dernier = null; });
    questionPosee = true;
    repondre(deReflexion('reprise', { echo: dernier.echo }));
    return;
  }
  repondre(piocher('ecoute.invites', donnees.ecoute.invites));
}

// Ce qu'on répond le plus souvent, à portée de pouce : ce ne sont que des phrases déjà écrites.
const REPONDRE = ['Oui.', 'Non.', 'Je sais pas.'];
const RELANCER = [['Pourquoi ?', 'Continue.'], ['Comment ça ?', 'Continue.'], ['Explique.', 'Et alors ?']];

/** Des phrases toutes prêtes, ou la suite de ce qu'elle vient de dire. « encore » : une phrase qu'on a envie de relancer. */
function proposer(action = null, { suite = false, encore = '' } = {}) {
  const bouton = (texte, faire) => h('button.idee', { type: 'button', onclick: faire }, typo(texte));
  zone.idees.classList.toggle('proposee', Boolean(action));
  if (action) {
    zone.idees.replaceChildren(bouton(SUITES[action], () => continuer(action)));
    return;
  }
  const idees = donnees.ecoute.idees;
  const d = Math.floor(Math.random() * idees.length);
  const neuves = [0, 1, 2].map((i) => idees[(d + i * 3) % idees.length]);
  const phrases = questionPosee ? REPONDRE : suite ? [...RELANCER[d % RELANCER.length], neuves[0]] : neuves;
  zone.idees.replaceChildren(
    ...(encore ? [bouton('Encore.', () => envoyer(encore))] : []),
    ...phrases.slice(0, encore ? 2 : 3).map((t) => bouton(t, () => envoyer(t))));
}

/** Elle passe à ce qu'elle a proposé, puis on se retrouve ici. */
async function continuer(action) {
  ranger();
  son.valider();
  if (PORTES[action]) {
    entrerRefuge();
    await PORTES[action]();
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
  const attendue = questionPosee;
  const c = V.comprendre(texte, {
    ecoute, demandes: causerie.demandes, semaine: V.dateLocale(partie.maintenant, partie.etat.decalage).semaine,
    etat: partie.etat, maintenant: partie.maintenant, monde: donnees, fil, attendue,
  });
  if (c.alerte) {
    await alerte(c.alerte, texte);
    return;
  }
  app.scene.onde();
  partie.modifier((e) => V.noterMoment(e, 'ecrire'));

  questionPosee = false;
  let liste = V.listeReponse(c, ecoute, { attendue });
  const valeurs = { echo: raccourcir(c.echo ?? texte), ...c.valeurs };
  const change = rangerFait(c);
  if (change && c.type === 'fait') {
    liste = ['reflexion.changeFait', donnees.reflexion.reponses.changeFait];
    valeurs.avant = change;
  }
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

  // « Pourquoi ? » : une autre phrase sur le même sujet, avec de quoi faire le lien.
  const avant = c.refaire ? fil : null;
  const r = avant ? piocher(avant.chemin, avant.liste) : piocher(liste[0], liste[1]);
  if (!r) return;
  const dit = { emotion: r.emotion, texte: V.completer(r.texte, avant?.valeurs ?? valeurs) };
  const lien = avant && deReflexion(c.clef);
  if (lien && lien.texte.length + dit.texte.length < 126) dit.texte = `${lien.texte} ${dit.texte}`;
  questionPosee = /\?$/.test(dit.texte.trim());
  if (!avant && c.type !== 'recu') fil = { chemin: liste[0], liste: liste[1]?.length > 1 ? liste[1] : null, valeurs };
  fil = { ...fil, attend: c.attend ?? null, qui: c.qui ?? (c.fait?.k.startsWith('nom:') ? c.fait.k.slice(4) : fil?.qui ?? null) };
  if (!/^redit/.test(c.clef ?? '')) fil.dit = dit.texte;
  retenirSujet(c);
  parole.rappeler(texte);
  proposer(c.negation ? null : c.sujet?.action, { suite: Boolean(fil.liste) && ['sujet', 'demande', 'gout', 'suite'].includes(c.type), encore: RELANCABLES.has(c.clef) ? texte : '' });
  await repondre(dit);
  // Une phrase plus tard, ses pastilles reviennent d'elles-mêmes.
  if (ici === tour && zone) ajusterParole();
}

const RELANCABLES = new Set(['piece', 'de', 'nombre', 'poeme']);

/** Range, corrige ou efface un fait. Renvoie ce qu'elle croyait savoir, si ça vient de changer. */
function rangerFait(c) {
  if (c.fait) return partie.agir((e) => V.retenirFait(e, c.fait)).avant;
  if (c.type === 'note' && c.matiere) {
    // Une note arrive : elle ne redemandera pas comment s'est passé ce contrôle-là.
    partie.modifier((e) => {
      const r = e.retenu.rdv.find((x) => x.j <= e.jour.numero && x.fait < 2 && x.quoi.toLowerCase().includes(c.matiere.slice(0, 4)));
      if (r) r.fait = 2;
    });
  }
  if (c.type !== 'oubli') return null;
  partie.modifier((e) => {
    if (c.tout) Object.assign(e.retenu, { faits: {}, gouts: [], rdv: [], prenom: '', dernier: null });
    if (c.prenom) e.retenu.prenom = '';
    for (const k of c.cles ?? []) delete e.retenu.faits[k];
  });
  return null;
}

/** De quoi on parlait : elle y reviendra un autre jour. Jamais d'un sujet lourd, jamais d'un mot bancal. */
function retenirSujet(c) {
  const echo = c.type === 'gout' ? c.gout.quoi : c.type === 'sujet' && !c.negation ? c.echo : null;
  if (!echo || c.sujet?.ton === 'lourd' || c.sujet?.leger || !/^(?:(?:le|la|les|mon|ma|mes|un|une|des) |l'|l’)?[\p{L}-]{4,18}$/iu.test(echo) || /(é|ée|és|ées|er|ir|ait|ais|ez)$/i.test(echo)) return;
  partie.modifier((e) => { e.retenu.dernier = { echo: echo.replace(/^mes /i, 'tes ').replace(/^mon /i, 'ton ').replace(/^ma /i, 'ta '), j: e.jour.numero }; });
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

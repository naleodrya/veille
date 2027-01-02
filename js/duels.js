// Jouer contre elle : quatre d'affilée, le code, morpion, mot caché, « je devine ». Rien à gagner, à part le droit d'en parler.
import * as V from '../core/index.js';
import { app, piocher } from './app.js';
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { son } from './son.js';
import { parole, ajusterParole } from './parole.js';
import { el, montrer, disposer } from './ecran.js';
import { h, typo, attendre } from './outils.js';
import { entrerRefuge } from './refuge.js';
import { verifierProgres } from './progres.js';

let table = null;
let fini = true; // on a quitté la partie : tout ce qui attendait s'arrête

const dit = (jeu, quoi, valeurs = {}) => {
  const r = piocher(`duels.${jeu}.${quoi}`, donnees.duels[jeu][quoi]);
  return parole.dire(V.completer(r.texte, valeurs), { emotion: r.emotion, dialogue: true, garder: true });
};

export function jouerDuel(jeu) {
  app.mode = 'duel';
  app.gestes = null;
  parole.interrompre();
  montrer({});
  Object.assign(app.scene, { anneauCible: 0, modeChargeCible: 0 });
  app.scene.lacher();
  disposer(app.scene, 'duel');
  app.scene.fixer(0, 0.5);
  const score = h('span.score-duel');
  const barre = h('div.fil', {}, score, h('button.fil-bouton', { 'data-cle': 'assez', onclick: quitter }, 'Assez joué'));
  table = h(`div.duel.${jeu}`);
  el.app.append(barre, table);
  fini = false;

  function quitter() {
    if (fini) return;
    fini = true;
    son.fermer();
    barre.remove();
    table.remove();
    parole.effacer();
    entrerRefuge();
    verifierProgres();
  }
  const compter = () => {
    const d = partie.etat.duels[jeu] ?? { toi: 0, elle: 0 };
    score.textContent = typo(`Toi ${d.toi} · Elle ${d.elle}`);
  };
  compter();
  const nouvelle = () => ({ quatre, code, morpion, mot, devine })[jeu]({
    /** La partie est finie : elle commente, et on peut recommencer. */
    async finir(issue, valeurs) {
      partie.agir((e) => V.terminerDuel(e, jeu, issue));
      compter();
      if (issue === 'toi') { son.valider(); app.scene.sursaut(0.6); } else if (issue === 'elle') { son.bonus(); app.scene.geste('ondes'); }
      dit(jeu, issue, valeurs);
      await attendre(700);
      if (fini) return;
      table.append(h('button.verre.plein.encore', { onclick: () => { son.touche(); nouvelle(); } }, 'Encore'));
      ajusterParole();
    },
  });
  nouvelle();
}

/* --------------------------------- Morpion -------------------------------- */

const CROIX = '<svg viewBox="0 0 48 48"><path d="M13 13 35 35M35 13 13 35"/></svg>';
const ROND = '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="12.500"/></svg>';
let quiCommence = 'toi';

async function morpion({ finir }) {
  const cases = Array(9).fill(null);
  let tour = quiCommence;
  quiCommence = quiCommence === 'toi' ? 'elle' : 'toi';
  const boutons = cases.map((_, i) => h('button.case', { 'aria-label': `Case ${i + 1}, vide`, onclick: () => poser(i) }));
  const moi = h('div.grille', {}, boutons);
  table.replaceChildren(moi);
  const ici = () => !fini && moi.isConnected;

  function marquer(i, qui) {
    cases[i] = qui;
    boutons[i].innerHTML = qui === 'toi' ? CROIX : ROND;
    boutons[i].classList.add(qui);
    boutons[i].setAttribute('aria-label', `Case ${i + 1}, ${qui === 'toi' ? 'à toi' : 'à elle'}`);
    const issue = V.issueMorpion(cases);
    if (!issue) return false;
    tour = null;
    for (const k of issue.ligne ?? []) boutons[k].classList.add('gagne');
    finir(issue.qui);
    return true;
  }
  function poser(i) {
    if (tour !== 'toi' || cases[i]) return;
    son.poc();
    tour = 'elle';
    if (!marquer(i, 'toi')) elleJoue();
  }
  async function elleJoue() {
    app.scene.ressentir('concentration', 1.4);
    await attendre(650 + Math.random() * 700);
    if (!ici()) return;
    const avant = [...cases];
    const i = V.coupMorpion(cases, Math.random);
    son.noeud(4);
    if (marquer(i, 'elle')) return;
    tour = 'toi';
    // Elle parle surtout quand elle vient de te bloquer.
    const pare = V.issueMorpion(avant.map((c, k) => (k === i ? 'toi' : c)))?.qui === 'toi';
    if (pare || Math.random() < 0.3) dit('morpion', pare ? 'pare' : 'coup');
  }
  if (tour === 'elle') {
    dit('morpion', 'suite');
    await attendre(900);
    if (ici()) elleJoue();
  } else dit('morpion', 'debut');
}

/* ----------------------------- Quatre d'affilée ---------------------------- */

async function quatre({ finir }) {
  const { COLONNES, RANGS } = V;
  const cases = Array(COLONNES * RANGS).fill(null);
  const force = V.forceDuel(partie.etat.duels.quatre);
  let tour = quiCommence;
  quiCommence = quiCommence === 'toi' ? 'elle' : 'toi';
  const trous = cases.map(() => h('i'));
  const colonnes = Array.from({ length: COLONNES }, (_, x) => h('button.colonne', { 'aria-label': `Colonne ${x + 1}`, onclick: () => poser(x) },
    Array.from({ length: RANGS }, (_, y) => trous[y * COLONNES + x])));
  const moi = h('div.quatre-grille', {}, colonnes);
  table.replaceChildren(moi);
  const ici = () => !fini && moi.isConnected;
  const tourDe = (qui) => { tour = qui; moi.classList.toggle('attend', qui !== 'toi'); };
  tourDe(tour);

  /** Vrai si la partie est finie. */
  function lacher(x, qui) {
    const i = V.chute(cases, x);
    cases[i] = qui;
    trous[i].className = qui;
    trous[i].style.setProperty('--chute', Math.floor(i / COLONNES) + 1);
    moi.querySelector('.dernier')?.classList.remove('dernier');
    trous[i].classList.add('dernier');
    if (V.chute(cases, x) < 0) colonnes[x].disabled = true;
    son.lancer(0.1);
    setTimeout(() => ici() && son.poc(), 240);
    const issue = V.issueQuatre(cases, i);
    if (!issue) return false;
    tourDe(null);
    for (const k of issue.ligne ?? []) trous[k].classList.add('gagne');
    moi.querySelector('.dernier')?.classList.remove('dernier');
    finir(issue.qui);
    return true;
  }
  function poser(x) {
    if (tour !== 'toi' || V.chute(cases, x) < 0) return;
    tourDe('elle');
    if (!lacher(x, 'toi')) elleJoue();
  }
  /** Gagnerait-on tout de suite en jouant là ? */
  const gagneEn = (x, qui) => {
    const i = V.chute(cases, x);
    if (i < 0) return false;
    const essai = [...cases];
    essai[i] = qui;
    return V.issueQuatre(essai, i)?.qui === qui;
  };
  async function elleJoue() {
    app.scene.ressentir('concentration', 2);
    app.scene.fixer((Math.random() - 0.5) * 0.8, 0.6);
    await attendre(700 + Math.random() * 900);
    if (!ici()) return;
    const x = V.coupQuatre(cases, Math.random, force);
    const pare = gagneEn(x, 'toi');
    if (lacher(x, 'elle')) return;
    tourDe('toi');
    app.scene.fixer(0, 0.5);
    // Elle annonce quand elle en a trois : ce n'est pas une embuscade.
    const menace = [...Array(COLONNES).keys()].some((k) => gagneEn(k, 'elle'));
    if (pare || menace || Math.random() < 0.16) dit('quatre', pare ? 'pare' : menace ? 'menace' : 'coup');
  }
  if (tour === 'elle') {
    dit('quatre', 'suite');
    await attendre(1100);
    if (ici()) elleJoue();
  } else dit('quatre', 'debut');
}

/* --------------------------------- Le code -------------------------------- */

// Une couleur et un signe : on les reconnaît sans les couleurs.
const SIGNES = ['<circle cx="12" cy="12" r="3.400"/>', '<path d="M12 7.200 16.600 15.600H7.400z"/>', '<path d="M7 12h10"/>', '<path d="M8.200 8.200h7.600v7.600H8.200z"/>', '<path d="M12 7v10M7 12h10"/>', '<path d="M8.300 8.300l7.400 7.400M15.700 8.300l-7.400 7.400"/>'];
const NOMS = ['bleu rond', 'jaune triangle', 'rose trait', 'vert carré', 'violet croix', 'orange croisée'];
const lumiere = (c, tag = 'i') => {
  const x = h(`${tag}.pion${c === null ? '.libre' : `.l${c}`}`, { 'aria-label': c === null ? 'vide' : NOMS[c] });
  if (c !== null) x.innerHTML = `<svg viewBox="0 0 24 24">${SIGNES[c]}</svg>`;
  return x;
};
/** Un essai et ce qu'il apprend : un point plein par lumière bien placée, un cercle par lumière ailleurs. */
const ligneCode = ({ essai, place, ailleurs }) => h('div.essai', {}, essai.map((c) => lumiere(c)),
  h('span.indices', { 'aria-label': `${place} à leur place, ${ailleurs} ailleurs` }, Array.from({ length: V.PLACES }, (_, i) => h(`b${i < place ? '.place' : i < place + ailleurs ? '.ailleurs' : ''}`))));

async function code({ finir }) {
  const force = V.forceDuel(partie.etat.duels.code);
  const moi = h('div.code-jeu');
  table.replaceChildren(moi);
  const ici = () => !fini && moi.isConnected;

  /** Compose quatre lumières avec les six. Renvoie les quatre, ou null si on a quitté. */
  function composer(titre, bouton) {
    return new Promise((resoudre) => {
      const choix = Array(V.PLACES).fill(null);
      const places = h('div.essai.a-placer');
      const valider = h('button.verre.plein', { disabled: true, onclick: () => { son.touche(); zone.remove(); resoudre(ici() ? choix : null); } }, typo(bouton));
      const montrerChoix = () => {
        places.replaceChildren(...choix.map((c, i) => {
          const x = lumiere(c, 'button');
          x.addEventListener('click', () => { if (choix[i] === null) return; son.frole(); choix[i] = null; montrerChoix(); });
          return x;
        }));
        valider.disabled = choix.includes(null);
      };
      const palette = h('div.pions', {}, Array.from({ length: V.LUMIERES }, (_, c) => {
        const x = lumiere(c, 'button');
        x.addEventListener('click', () => {
          const i = choix.indexOf(null);
          if (i < 0) return;
          son.noeud(c);
          choix[i] = c;
          montrerChoix();
        });
        return x;
      }));
      const zone = h('div.zone-code', {}, titre ? h('div.surtitre', {}, typo(titre)) : null, places, palette, valider);
      montrerChoix();
      moi.append(zone);
      ajusterParole();
    });
  }

  // 1. Tu cherches le sien.
  const secret = Array.from({ length: V.PLACES }, () => Math.floor(Math.random() * V.LUMIERES));
  const essais = h('div.essais');
  moi.append(essais);
  dit('code', 'debut');
  let toi = 0;
  let trouve = false;
  while (!trouve && toi < V.ESSAIS_CODE) {
    const essai = await composer(`Essai ${toi + 1} sur ${V.ESSAIS_CODE}`, 'J’essaie.');
    if (!essai || !ici()) return;
    toi += 1;
    const r = V.indicesCode(secret, essai);
    essais.append(ligneCode({ essai, ...r }));
    trouve = r.place === V.PLACES;
    if (!trouve && toi < V.ESSAIS_CODE) {
      son.cran(r.place * 3 + r.ailleurs);
      if (toi === 1 || Math.random() < 0.4) dit('code', r.place + r.ailleurs >= 3 ? 'proche' : r.place + r.ailleurs ? 'moyen' : 'rien');
    }
  }
  if (trouve) { son.valider(); app.scene.sursaut(0.5); } else { toi += 1; son.bonus(); essais.append(h('div.surtitre', {}, 'C’était'), h('div.essai', {}, secret.map((c) => lumiere(c)))); }
  await dit('code', trouve ? 'trouve' : 'rate');
  await attendre(1500);
  if (!ici()) return;

  // 2. Elle cherche le tien. Elle n'a que les indices : chercherCode ne reçoit jamais le code.
  essais.replaceChildren();
  dit('code', 'cache');
  const tien = await composer('À toi d’en cacher un', 'C’est caché.');
  if (!tien || !ici()) return;
  const cache = h('div.essai.cachee', {}, tien.map((c) => lumiere(c)));
  moi.prepend(cache);
  dit('code', 'cherche');
  await attendre(1500);
  const siens = [];
  while (siens.at(-1)?.place !== V.PLACES && siens.length < V.ESSAIS_CODE) {
    app.scene.ressentir('concentration', 1.6);
    await attendre(900 + Math.random() * 500);
    if (!ici()) return;
    const essai = V.chercherCode(siens, Math.random, force);
    siens.push({ essai, ...V.indicesCode(tien, essai) });
    essais.append(ligneCode(siens.at(-1)));
    son.noeud(siens.length);
  }
  const elle = siens.at(-1).place === V.PLACES ? siens.length : V.ESSAIS_CODE + 1;
  const en = (n) => (n > V.ESSAIS_CODE ? 'pas trouvé' : n === 1 ? '1 essai' : `${n} essais`);
  await attendre(600);
  if (!ici()) return;
  moi.append(h('div.surtitre', {}, typo(`Toi : ${en(toi)} · Elle : ${en(elle)}`)));
  finir(toi < elle ? 'toi' : elle < toi ? 'elle' : 'nul');
}

/* -------------------------------- Mot caché ------------------------------- */

async function mot({ finir }) {
  const { mots } = donnees.duels;
  // Le mot est mémorisé comme une réplique : il ne revient pas avant longtemps.
  const r = piocher('duels.mots', mots.map((m) => m.mot));
  const { mot: cache, indice } = mots.find((m) => m.mot === r.texte);
  const essais = [];
  let indiceDit = false;
  const place = h('div.lettres', { 'aria-live': 'polite' });
  const vies = h('div.vies', { 'aria-hidden': 'true' });
  const aide = h('p.indice');
  const clavier = h('div.touches', {}, [...'abcdefghijklmnopqrstuvwxyz'].map((l) => h('button.touche', { 'data-lettre': l, onclick: (ev) => essayer(l, ev.currentTarget) }, l.toUpperCase())));
  table.replaceChildren(place, vies, aide, clavier);
  montrerMot();
  dit('mot', 'debut');

  function montrerMot() {
    const { erreurs, fini: bout } = V.etatMot(cache, essais);
    place.style.setProperty('--n', [...cache].length);
    place.replaceChildren(...V.motVisible(cache, essais).map((c, i) => h(`span${c ? '.vue' : bout ? '.ratee' : ''}`, {}, c ?? (bout ? [...cache][i] : ''))));
    vies.replaceChildren(...Array.from({ length: V.ERREURS_MAX }, (_, i) => h(`i${i < V.ERREURS_MAX - erreurs ? '' : '.perdue'}`)));
  }
  function essayer(l, bouton) {
    if (essais.includes(l) || V.etatMot(cache, essais).fini) return;
    const avant = V.etatMot(cache, essais).erreurs;
    essais.push(l);
    const e = V.etatMot(cache, essais);
    const juste = e.erreurs === avant;
    bouton.classList.add(juste ? 'juste' : 'faux');
    bouton.disabled = true;
    montrerMot();
    if (juste) son.noeud(essais.length % 8);
    else son.refuser();
    if (e.fini) {
      clavier.remove();
      if (!e.gagne) aide.textContent = '';
      finir(e.gagne ? 'toi' : 'elle', { mot: cache });
      return;
    }
    if (e.erreurs >= 3 && !indiceDit) {
      indiceDit = true;
      aide.textContent = typo(`Indice : ${indice}`);
      dit('mot', 'indice');
      ajusterParole();
    } else if (Math.random() < (juste ? 0.3 : 0.45)) dit('mot', juste ? 'bon' : 'rate');
  }
}

/* -------------------------------- Je devine ------------------------------- */

async function devine({ finir }) {
  const { choses, questions } = donnees.duels;
  const reponses = {};
  const refusees = [];
  let n = 0;
  dit('devine', 'debut');
  let r = await demander(['C’est bon, j’y pense.']);
  while (r !== null) {
    const suite = V.deviner(choses, questions, reponses, refusees);
    if (suite.question) {
      n += 1;
      app.scene.ressentir('concentration', 2);
      parole.dire(questions[suite.question], { emotion: 'curiosite', dialogue: true, garder: true });
      r = await demander(['Oui.', 'Non.', 'Je ne sais pas.'], n);
      if (r === null) return;
      reponses[suite.question] = [true, false, null][r];
      continue;
    }
    if (!suite.propose || refusees.length >= 3) {
      finir('toi');
      return;
    }
    dit('devine', 'propose', { nom: suite.propose.nom });
    r = await demander(['Oui, c’est ça.', 'Non.'], n);
    if (r === null) return;
    if (r === 0) {
      table.replaceChildren();
      finir('elle');
      return;
    }
    refusees.push(suite.propose.id);
    if (refusees.length === 1) {
      dit('devine', 'encore');
      await attendre(2200);
      if (fini) return;
    }
  }
}

/** Des boutons, et l'indice de celui qu'on touche. null si on a quitté la partie. */
function demander(textes, n = 0) {
  if (fini) return Promise.resolve(null);
  return new Promise((resoudre) => {
    const boutons = textes.map((t, i) => h('button.verre', {
      onclick: () => {
        son.touche();
        table.replaceChildren();
        resoudre(fini ? null : i);
      },
    }, typo(t)));
    table.replaceChildren(h('div.surtitre', {}, n ? `Question ${n}` : ''), ...boutons);
    ajusterParole();
  });
}

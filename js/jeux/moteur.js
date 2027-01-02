// Le moteur commun des mini-jeux : choix du jeu, compte à rebours, score, vies, pause, résultat.
//
// Chaque jeu est une fonction (ctx) => { image(dt), bas, bouge, haut, demarrer, vies ou duree }.
// Il dessine avec ctx.scene.neon(…) et raconte ce qui se passe avec ctx.marquer, ctx.blesser…
// Il ne touche ni à la page ni à la sauvegarde : les tests peuvent donc y jouer tout seuls.
import * as V from '../../core/index.js';
import { app, dire, piocher, replique } from '../app.js';
import { partie } from '../partie.js';
import { donnees } from '../donnees.js';
import { son } from '../son.js';
import { parole } from '../parole.js';
import { el, montrer, disposer, consigne, mesures } from '../ecran.js';
import { h, typo, attendre, nombre } from '../outils.js';
import { ICONES } from '../icones.js';
import { ouvrirFeuille } from '../feuilles.js';
import { entrerRefuge } from '../refuge.js';
import { verifierProgres } from '../progres.js';
import { jouerDuel } from '../duels.js';
import { habiller } from './variantes.js';
import { surprendsMoi } from '../imprevus.js';
import derive from './derive.js';
import orbites from './orbites.js';
import circuit from './circuit.js';
import echo from './echo.js';
import douane from './douane.js';
import ricochet from './ricochet.js';
import lucioles from './lucioles.js';
import paires from './paires.js';
import tour from './tour.js';
import fusion from './fusion.js';
import cadence from './cadence.js';
import rebond from './rebond.js';
import mosaique from './mosaique.js';
import liaisons from './liaisons.js';

export const JEUX = { derive, orbites, circuit, echo, douane, ricochet, lucioles, paires, tour, fusion, cadence, rebond, mosaique, liaisons };

/* ============================== Choisir un jeu ============================== */

export const etoilesHtml = (n) =>
  h('span.etoiles', { 'aria-label': `${n} étoile${n > 1 ? 's' : ''} sur 3` }, [0, 1, 2].map((i) => h(`i${i < n ? '.pleine' : ''}`, { html: ICONES.etoile })));

const varianteLa = (id) => donnees.variantes.find((v) => v.id === id);

export function ouvrirJeux() {
  const e = partie.etat;
  const { contenu, fermer } = ouvrirFeuille('Jouer', { classe: '.jeux' });
  const peut = V.peutJouer(e);
  const defi = ({ jeu, variante }) => {
    const j = donnees.jeux.find((x) => x.id === jeu);
    const v = varianteLa(variante);
    const vu = e.variantes[`${jeu}:${variante}`];
    return h('button.defi', { disabled: !peut, 'data-defi': `${jeu}:${variante}`, onclick: () => { fermer(); jouer(j, variante); } },
      h('span.icone-jeu', { html: ICONES[`jeu_${jeu}`] }),
      h('span', {}, h('strong', {}, typo(v.nom)), h('small', {}, j.nom)),
      vu === undefined ? h('em', {}, 'Inédit') : etoilesHtml(vu));
  };
  const vues = V.comboVus(e);
  contenu.append(...[
    h('div.surtitre.groupe', {}, 'Aujourd’hui seulement'),
    h('div.defis', {}, V.defisDuJour(e, donnees.jeux).map(defi),
      h('button.defi.hasard', { onclick: () => { fermer(); surprendsMoi(); } },
        h('span.icone-jeu', { html: ICONES.imprevu }),
        h('span', {}, h('strong', {}, 'Surprends-moi'), h('small', {}, typo('Elle a toujours une idée'))))),
    vues ? h('p.decouvertes', {}, typo(`${vues} façon${vues > 1 ? 's' : ''} de jouer découverte${vues > 1 ? 's' : ''} sur ${V.combosPossibles(donnees.jeux)}`)) : null,
    h('div.surtitre.groupe', {}, 'Contre elle'),
    h('div.contre', {}, donnees.duels.jeux.map((d) => h('button.verre', { 'data-duel': d.id, onclick: () => { fermer(); jouerDuel(d.id); } }, typo(d.nom)))),
    h('div.surtitre.groupe', {}, 'Avec elle')].filter(Boolean));
  if (!V.peutJouer(e)) contenu.append(h('p.sans-energie', {}, typo('Elle n’a plus assez d’énergie pour jouer. Recharge-la d’abord.')));
  contenu.append(h('div.cartes-jeux', {}, donnees.jeux.map((jeu, i) => {
    const fiche = e.jeux[jeu.id];
    return h('button.carte-jeu', {
      style: `animation-delay:${i * 45}ms`,
      disabled: !V.peutJouer(e),
      onclick: () => {
        fermer();
        jouer(jeu);
      },
    },
    h('span.icone-jeu', { html: ICONES[`jeu_${jeu.id}`] }),
    h('strong', {}, jeu.nom),
    h('small', {}, jeu.genre),
    etoilesHtml(fiche?.etoiles ?? 0),
    h('span.record', {}, fiche ? typo(`Record ${nombre(fiche.record)}`) : 'Nouveau'));
  })));
}

/* ================================= Une partie ================================ */

function zoneDeJeu() {
  const l = Math.min(mesures.l, 460);
  const y = mesures.haut + 64;
  const hauteur = mesures.h - Math.max(mesures.bas, 12) - 6 - y;
  return { x: (mesures.l - l) / 2, y, l, h: hauteur, cx: mesures.l / 2, cy: y + hauteur / 2 };
}

export async function jouer(jeu, variante = null) {
  const { scene } = app;
  app.mode = 'jeu';
  app.gestes = null;
  parole.interrompre();
  consigne(null);
  montrer({});
  scene.anneauCible = 0;
  scene.modeChargeCible = 0;
  scene.compagnonVisible = false;
  scene.decorForce = 0.4;
  scene.lacher();

  let etat = 'avant'; // avant, joue, pause, fini
  let score = 0;
  let affiche = 0;
  let vies = 0;
  let total = 0;
  let temps = 0;
  let dernierBip = 0;
  const zone = zoneDeJeu();
  const taille = `${mesures.l}x${mesures.h}`;

  /* Le tableau de bord */
  const elScore = h('div.score', {}, '0');
  const elFois = h('div.fois');
  const elReste = h('div.reste');
  const pause = h('button.outil', { 'aria-label': 'Pause', html: ICONES.pause, onclick: () => mettreEnPause() });
  const barre = h('div.chrono', {}, h('i'));
  const elRegle = h('div.regle');
  const flottants = h('div.flottants');
  const cadre = h('div.jeu', {},
    h('div.tableau', {}, pause, h('div.centre', {}, elScore, elFois), elReste), barre, elRegle, flottants);
  el.app.append(cadre);

  const flotter = (texte, x, y, classe = '') => {
    while (flottants.children.length > 7) flottants.firstChild.remove();
    const f = h(`span${classe}`, { style: `left:${x}px;top:${y}px` }, typo(texte));
    f.addEventListener('animationend', () => f.remove());
    flottants.append(f);
  };
  const montrerVies = (n, total = n) => {
    elReste.replaceChildren(...Array.from({ length: total }, (_, i) => h(`i${i < n ? '' : '.perdue'}`)));
    elReste.setAttribute('aria-label', `${n} restants`);
  };

  const ctx = {
    scene, zone, son,
    hasard: Math.random,
    get temps() { return temps; },
    enCours: () => etat === 'joue' && app.mode === 'jeu',
    marquer(points, x, y, texte) {
      if (etat !== 'joue') return;
      score += points;
      if (x !== undefined) flotter(texte ? `${texte} +${points}` : `+${points}`, x, y);
    },
    multiplier(n) {
      elFois.textContent = n > 1 ? `×${n}` : '';
      if (n > 1) rejouerAnimation(elFois);
    },
    blesser(x, y) {
      if (etat !== 'joue') return;
      vies -= 1;
      montrerVies(vies, total);
      son.glitch();
      scene.geste('bug');
      scene.gerbe(x, y, 26, [1, 0.2, 0.55], 0.9);
      scene.ressentir('peur', 0.9);
      cadre.classList.add('choc');
      setTimeout(() => cadre.classList.remove('choc'), 320);
      setTimeout(() => ctx.enCours() && scene.ressentir('concentration', Infinity), 950);
      if (vies <= 0) finir();
    },
    essais(n) { montrerVies(n); },
    gagnerTemps(s) {
      temps = Math.max(0, Math.min(temps + s, 99));
      flotter(`${s < 0 ? '−' : '+'}${Math.abs(s)} s`, mesures.l - 46, mesures.haut + 96, '.temps');
    },
    annoncer(texte) {
      flottants.querySelector('.annonce-jeu')?.remove();
      flotter(texte, mesures.l / 2, zone.y + zone.h * 0.2, '.annonce-jeu');
    },
    consigne(texte, titre) {
      elRegle.replaceChildren(...(texte ? [titre ? h('small', {}, titre) : null, h('strong', {}, typo(texte))].filter(Boolean) : []));
      if (texte) rejouerAnimation(elRegle);
    },
    tampon(texte, x, y, admis) {
      flotter(texte, x, y, admis ? '.tampon.admis' : '.tampon');
    },
    terminer: () => finir(),
  };

  ctx.valeurOr = Math.max(1, Math.round(jeu.paliers[0] * 0.05));
  const regles = variante ? habiller(variante, JEUX[jeu.id], ctx) : JEUX[jeu.id](ctx);
  vies = total = regles.vies ?? 0;
  temps = regles.duree ?? 0;
  if (total) montrerVies(vies);
  barre.classList.toggle('cache', !regles.duree);
  elRegle.style.top = `${regles.consigneY ?? zone.y + 14}px`;
  const montrerTemps = () => {
    if (!regles.duree) return;
    elReste.textContent = String(Math.max(0, Math.ceil(temps)));
    elReste.classList.toggle('presse', temps < 8);
    barre.firstChild.style.transform = `scaleX(${Math.min(1, temps / 60)})`;
    if (temps < 5.5 && Math.ceil(temps) !== dernierBip && etat === 'joue') {
      dernierBip = Math.ceil(temps);
      son.decompte(1);
    }
  };

  regles.demarrer();
  montrerTemps();
  globalThis.veille.jeu = { id: jeu.id, jeu: regles, ctx, etat: () => etat, score: () => score, finir: () => finir() };

  app.surImage = (dt) => {
    const actif = etat === 'joue';
    if (actif && regles.duree) {
      temps -= dt;
      montrerTemps();
      if (temps <= 0) finir();
    }
    regles.image(actif ? dt : 0);
    if (affiche !== score) {
      affiche += Math.ceil((score - affiche) * 0.22);
      elScore.textContent = nombre(affiche);
    }
  };

  /* Pause : à la main, ou quand l'app passe en arrière-plan */
  let panneau = null;
  function mettreEnPause() {
    if (etat !== 'joue') return;
    etat = 'pause';
    app.gestes = null;
    son.fermer();
    panneau = h('div.jeu-pause', {},
      h('h2', {}, 'En pause'),
      h('button.verre.plein', { onclick: reprendre }, 'Reprendre'),
      h('button.verre', { onclick: () => { quitter(); jouer(jeu, variante); } }, 'Recommencer'),
      h('button.verre.discret', { onclick: () => { quitter(); entrerRefuge(); dire('jeux.abandon'); } }, 'Quitter la partie'));
    el.app.append(panneau);
  }
  async function reprendre() {
    panneau?.remove();
    panneau = null;
    // L'écran a changé de taille pendant la pause : la partie n'est plus à la bonne échelle.
    if (taille !== `${mesures.l}x${mesures.h}`) {
      quitter();
      jouer(jeu, variante);
      return;
    }
    app.gestes = attente;
    await decompter(2);
    if (etat !== 'pause' || panneau) return;
    lancer();
    if (document.hidden) mettreEnPause();
  }
  function quitter() {
    etat = 'fini';
    app.surImage = null;
    app.gestes = null;
    app.pause = null;
    panneau?.remove();
    cadre.remove();
    remettre();
    scene.regarder(null);
    scene.ressentir(null);
  }
  app.pause = mettreEnPause;

  async function decompter(n) {
    for (let i = n; i > 0; i--) {
      if (app.mode !== 'jeu' || etat === 'fini') return;
      son.decompte(0);
      const c = h('div.decompte', {}, String(i));
      cadre.append(c);
      await attendre(520);
      c.remove();
    }
    son.decompte(2);
  }

  const gestes = {
    bas: (x, y) => regles.bas?.(x, y),
    bouge: (x, y) => regles.bouge?.(x, y),
    haut: (x, y) => regles.haut?.(x, y),
  };
  // Un doigt posé pendant le compte à rebours ne doit pas être perdu.
  let pose = null;
  const attente = {
    bas: (x, y) => { pose = [x, y]; },
    bouge: (x, y) => { if (pose) pose = [x, y]; },
    haut: () => { pose = null; },
  };
  const lancer = () => {
    etat = 'joue';
    app.gestes = gestes;
    // Pour les jeux où l'on glisse ; ailleurs, ce toucher serait un coup joué par erreur.
    if (pose && regles.glisse) gestes.bas(...pose);
    pose = null;
  };

  /* La toute première fois : trois lignes d'explication. */
  if (!partie.etat.jeux[jeu.id]) {
    await new Promise((ok) => {
      const notice = h('div.jeu-notice.verre', {},
        h('span.icone-jeu', { html: ICONES[`jeu_${jeu.id}`] }),
        h('h2', {}, jeu.nom),
        h('ol', {}, jeu.notice.map((l) => h('li', {}, typo(l)))),
        h('button.verre.plein', { onclick: () => { son.valider(); notice.remove(); ok(); } }, 'Commencer'),
        h('button.verre.discret', { onclick: () => { notice.remove(); quitter(); entrerRefuge(); } }, 'Plus tard'));
      el.app.append(notice);
    });
    if (etat === 'fini') return;
  }
  app.gestes = attente;
  if (variante) {
    const v = varianteLa(variante);
    cadre.append(h('div.annonce-variante', {}, h('small', {}, jeu.nom), h('strong', {}, typo(v.nom)), h('span', {}, typo(v.texte))));
    await attendre(1500);
  }
  await decompter(3);
  cadre.querySelector('.annonce-variante')?.remove();
  if (etat !== 'avant' || app.mode !== 'jeu') return;
  lancer();
  if (document.hidden) mettreEnPause();

  /* Fin de partie */
  async function finir() {
    if (etat !== 'joue') return;
    etat = 'fini';
    app.gestes = null;
    app.pause = null;
    son.finPartie();
    cadre.classList.add('fin');
    await attendre(850);
    app.surImage = null;
    cadre.remove();
    remettre();
    montrerResultat(jeu, score, variante);
  }
}

/** Rend à la scène ce que le jeu avait mis de côté. */
function remettre() {
  Object.assign(app.scene, { lumiere: 1, compagnonVisible: true, decorForce: 1 });
}

const rejouerAnimation = (x) => {
  x.style.animation = 'none';
  void x.offsetWidth;
  x.style.animation = '';
};

/* ================================== Résultat ================================= */

async function montrerResultat(jeu, score, variante) {
  const { scene } = app;
  const r = partie.agir((e, t) => (variante ? V.terminerVariante(e, t, jeu, variante, score) : V.terminerJeu(e, t, jeu, score)));
  partie.garderMaintenant();
  app.mode = 'resultat';
  app.gestes = {
    bas: (x, y) => { scene.onde(x, y); son.poc(); scene.cligner(1); },
    bouge() {},
    haut() {},
  };
  const v = disposer(scene, 'resultat');
  scene.fixer(0, -0.1);
  scene.ressentir(r.etoiles > 1 || r.record ? 'joie' : r.etoiles ? 'fierte' : 'gene', 2);

  const nombreEl = h('div.grand-score', {}, '0');
  const etoiles = etoilesHtml(0);
  const gain = h('div.gain', {}, h('span', { html: ICONES.eclat }), h('b', {}, `+${r.eclats}`));
  const bloc = h('div.resultat', { style: `top:${v.parole + 74}px` },
    h('div.surtitre', {}, variante ? typo(`${jeu.nom} · ${varianteLa(variante).nom}`) : jeu.nom), etoiles, nombreEl,
    h('div.ligne-record', {}, variante ? (r.premiere ? 'Nouvelle façon de jouer' : typo('Une partie pas comme les autres')) : r.record ? 'Nouveau record' : r.premiere ? 'Première partie' : typo(`Record : ${nombre(Math.max(r.ancien, score))}`)),
    gain);
  const fin = (action) => () => {
    if (app.mode !== 'resultat') return;
    bloc.remove();
    bas.remove();
    parole.interrompre();
    scene.regarder(null);
    scene.ressentir(null);
    action();
  };
  // Le même jeu, autrement : d'abord une façon jamais essayée.
  const peut = V.peutJouer(partie.etat);
  const possibles = V.variantesPour(jeu.id).map((x) => x.id).filter((x) => x !== variante);
  const neuves = possibles.filter((x) => !(`${jeu.id}:${x}` in partie.etat.variantes));
  const autre = (neuves.length ? neuves : possibles)[Math.floor(Math.random() * (neuves.length || possibles.length))];
  const bas = h('div.pied', {},
    peut
      ? h('div.deux', {},
        h('button.verre.plein', { onclick: fin(() => jouer(jeu, variante)) }, 'Rejouer'),
        h('button.verre.plein.et-si', { 'aria-label': typo(`Et si… ${varianteLa(autre).nom}`), onclick: fin(() => jouer(jeu, autre)) }, typo(`${varianteLa(autre).nom} ?`)))
      : h('button.verre.plein', { onclick: fin(() => entrerRefuge()) }, 'La recharger'),
    h('div.deux', {},
      h('button.verre', { onclick: fin(() => { entrerRefuge(); ouvrirJeux(); }) }, 'Autres jeux'),
      h('button.verre', { onclick: fin(() => entrerRefuge()) }, 'Terminer')));
  el.app.append(bloc, bas);

  // Sa réaction : souvent propre au jeu, sinon selon le résultat.
  const chemin = r.record ? 'jeux.record' : `jeux.etoiles${r.etoiles}`;
  const special = variante && Math.random() < 0.7 && piocher(`variantes.${variante}`, varianteLa(variante).dit);
  const mot = special || (!r.record && Math.random() < 0.5 && replique(`jeux.${jeu.id}`)) || replique(chemin);
  if (mot) parole.dire(mot.texte, { emotion: mot.emotion, attendre: false });

  const debut = performance.now();
  await new Promise((ok) => {
    const image = (t) => {
      const k = Math.min(1, (t - debut) / 750);
      nombreEl.textContent = nombre(Math.round(score * (1 - (1 - k) ** 3)));
      if (k < 1 && bloc.isConnected) requestAnimationFrame(image);
      else ok();
    };
    requestAnimationFrame(image);
  });
  for (let i = 0; i < r.etoiles && bloc.isConnected; i++) {
    etoiles.children[i].classList.add('pleine');
    son.etoile(i);
    await attendre(230);
  }
  if (!bloc.isConnected) return;
  if (r.eclats) {
    gain.classList.add('vu');
    son.piece();
  }
  if (r.record) {
    son.etoile(4);
    scene.gerbe(scene.place.cx, scene.place.cy, 70, [0.7, 0.95, 1], 1.1);
    scene.geste('ondes');
  }
  verifierProgres();
}

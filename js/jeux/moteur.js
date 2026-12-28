// Le moteur commun des mini-jeux : choix du jeu, compte à rebours, score, vies, pause, résultat.
//
// Chaque jeu est une fonction (ctx) => { image(dt), bas, bouge, haut, demarrer, vies ou duree }.
// Il dessine avec ctx.scene.neon(…) et raconte ce qui se passe avec ctx.marquer, ctx.blesser…
// Il ne touche ni à la page ni à la sauvegarde : les tests peuvent donc y jouer tout seuls.
import { ouvrirBoite } from '../boite.js';
import * as V from '../../core/index.js';
import { app, dire, replique } from '../app.js';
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
import derive from './derive.js';
import orbites from './orbites.js';
import circuit from './circuit.js';
import echo from './echo.js';
import douane from './douane.js';
import ricochet from './ricochet.js';
import lucioles from './lucioles.js';
import paires from './paires.js';
import tour from './tour.js';

export const JEUX = { derive, orbites, circuit, echo, douane, ricochet, lucioles, paires, tour };

/* ============================== Choisir un jeu ============================== */

export const etoilesHtml = (n) =>
  h('span.etoiles', { 'aria-label': `${n} étoile${n > 1 ? 's' : ''} sur 3` }, [0, 1, 2].map((i) => h(`i${i < n ? '.pleine' : ''}`, { html: ICONES.etoile })));

export function ouvrirJeux() {
  const fixe = V.fixerDefi(partie.etat, partie.maintenant, donnees.jeux);
  if (fixe !== partie.etat) {
    partie.etat = fixe;
    partie.garder();
  }
  const e = partie.etat;
  const { contenu, fermer } = ouvrirFeuille('Jouer', { classe: '.jeux' });
  if (!V.peutJouer(e)) contenu.append(h('p.sans-energie', {}, typo('Elle n’a plus assez d’énergie pour jouer. Recharge-la d’abord.')));
  const defi = V.defiDuJour(e, partie.maintenant, donnees.jeux);
  if (defi) {
    contenu.append(h(`button.carte-defi${defi.reussi ? '.reussi' : ''}`, {
      disabled: !V.peutJouer(e),
      onclick: () => { fermer(); jouer(defi.jeu, defi); },
    },
    h('small', {}, defi.reussi ? 'Défi du jour réussi' : 'Défi du jour'),
    h('strong', {}, typo(`${defi.jeu.nom} : ${V.REGLES_DEFI[defi.regle].nom.toLowerCase()}`)),
    h('span', {}, typo(`${V.REGLES_DEFI[defi.regle].texte} Marque ${nombre(defi.cible)} points.`))));
  }
  contenu.append(h('button.carte-defi.carte-boite', { onclick: () => { fermer(); ouvrirBoite(); } },
    h('small', {}, 'Avec elle'), h('strong', {}, 'Boîte à musique'), h('span', {}, typo('Compose un air. Elle le chantera.'))));
  contenu.append(h('div.cartes-jeux', {}, donnees.jeux.map((jeu, i) => {
    const ouvert = V.jeuOuvert(e, jeu);
    const fiche = e.jeux[jeu.id];
    return h(`button.carte-jeu${ouvert ? '' : '.fermee'}`, {
      style: `animation-delay:${i * 45}ms`,
      disabled: !ouvert || !V.peutJouer(e),
      onclick: () => {
        fermer();
        jouer(jeu);
      },
    },
    h('span.icone-jeu', { html: ouvert ? ICONES[`jeu_${jeu.id}`] : ICONES.cadenas }),
    h('strong', {}, jeu.nom),
    h('small', {}, ouvert ? jeu.genre : typo(`Au niveau ${jeu.niveau}`)),
    ouvert ? etoilesHtml(fiche?.etoiles ?? 0) : null,
    ouvert ? h('span.record', {}, fiche ? typo(`Record ${nombre(fiche.record)}`) : 'Nouveau') : null);
  })));
}

/* ================================= Une partie ================================ */

function zoneDeJeu() {
  const l = Math.min(mesures.l, 460);
  const y = mesures.haut + 64;
  const hauteur = mesures.h - Math.max(mesures.bas, 12) - 6 - y;
  return { x: (mesures.l - l) / 2, y, l, h: hauteur, cx: mesures.l / 2, cy: y + hauteur / 2 };
}

export async function jouer(jeu, defi = null) {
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
      temps = Math.min(temps + s, 99);
      flotter(`+${s} s`, mesures.l - 46, mesures.haut + 96, '.temps');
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

  const regles = JEUX[jeu.id](ctx);
  const filet = defi?.regle === 'filet';
  const allure = defi?.regle === 'vite' ? 1.35 : 1;
  vies = total = regles.vies ? (filet ? 1 : regles.vies) : 0;
  temps = (regles.duree ?? 0) * (filet ? 0.6 : 1);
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
    regles.image(actif ? dt * allure : 0);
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
      h('button.verre', { onclick: () => { quitter(); jouer(jeu, defi); } }, 'Recommencer'),
      h('button.verre.discret', { onclick: () => { quitter(); entrerRefuge(); dire('jeux.abandon'); } }, 'Quitter la partie'));
    el.app.append(panneau);
  }
  async function reprendre() {
    panneau?.remove();
    panneau = null;
    // L'écran a changé de taille pendant la pause : la partie n'est plus à la bonne échelle.
    if (taille !== `${mesures.l}x${mesures.h}`) {
      quitter();
      jouer(jeu, defi);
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
  await decompter(3);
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
    montrerResultat(jeu, score, defi);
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

async function montrerResultat(jeu, score, defi) {
  const { scene } = app;
  const r = defi
    ? { etoiles: 0, record: false, premiere: false, ancien: 0, ...partie.agir((e, t) => V.terminerDefi(e, t, defi, score)) }
    : partie.agir((e, t) => V.terminerJeu(e, t, jeu, score));
  partie.garderMaintenant();
  app.mode = 'resultat';
  app.gestes = {
    bas: (x, y) => { scene.onde(x, y); son.poc(); scene.cligner(1); },
    bouge() {},
    haut() {},
  };
  const v = disposer(scene, 'resultat');
  scene.fixer(0, -0.1);
  scene.ressentir(r.etoiles > 1 || r.record || r.gagne ? 'joie' : r.etoiles ? 'fierte' : 'gene', 2);

  const nombreEl = h('div.grand-score', {}, '0');
  const etoiles = etoilesHtml(0);
  const gain = h('div.gain', {}, h('span', { html: ICONES.eclat }), h('b', {}, `+${r.eclats}`));
  const bloc = h('div.resultat', { style: `top:${v.parole + 74}px` },
    h('div.surtitre', {}, defi ? `Défi : ${jeu.nom}` : jeu.nom), defi ? null : etoiles, nombreEl,
    h('div.ligne-record', {}, defi ? typo(r.gagne ? (r.premier ? 'Défi réussi' : 'Réussi, encore') : `Il fallait ${nombre(defi.cible)}`) : r.record ? 'Nouveau record' : r.premiere ? 'Première partie' : typo(`Record : ${nombre(Math.max(r.ancien, score))}`)),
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
  const bas = h('div.pied', {},
    h('button.verre.plein', { onclick: fin(() => (V.peutJouer(partie.etat) ? jouer(jeu, defi) : entrerRefuge())) }, V.peutJouer(partie.etat) ? 'Rejouer' : 'La recharger'),
    h('div.deux', {},
      h('button.verre', { onclick: fin(() => { entrerRefuge(); ouvrirJeux(); }) }, 'Autres jeux'),
      h('button.verre', { onclick: fin(() => entrerRefuge()) }, 'Terminer')));
  el.app.append(bloc, bas);

  // Sa réaction : souvent propre au jeu, sinon selon le résultat.
  const chemin = r.record ? 'jeux.record' : `jeux.etoiles${defi && r.gagne ? 2 : r.etoiles}`;
  const mot = (!r.record && Math.random() < 0.5 && replique(`jeux.${jeu.id}`)) || replique(chemin);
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

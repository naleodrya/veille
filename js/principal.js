// Démarrage de l'app, boucle d'affichage, allées et venues.
import * as V from '../core/index.js';
import horloge from './horloge.js';
import { app, dire, piocher } from './app.js';
import { partie } from './partie.js';
import { chargerDonnees, donnees } from './donnees.js';
import { charger, proteger, reconnaitreEssai } from './stockage.js';
import { son } from './son.js';
import { parole } from './parole.js';
import * as regie from './regie.js';
import { Scene } from './rendu/scene.js';
import { el, construireEcran, mesurer, mesurerClavier, disposer, message, mesures, JAUGES_ANNEAU } from './ecran.js';
import { h, typo, attendre } from './outils.js';
import { entrerRefuge, rafraichir, battementRefuge, expliquerJauge, surPensee } from './refuge.js';
import { habiller } from './tenue.js';
import { verifierProgres } from './progres.js';
import { ouvrirJeux } from './jeux/moteur.js';
import { ouvrirParler } from './parler.js';
import { ouvrirRessenti } from './ressenti.js';
import { peutDemander, demanderArrivee } from './presence.js';
import { dessinerMonde } from './monde.js';
import { dessinerTemps, annoncerTemps } from './temps.js';
import { vivre, dessinerVie } from './vie.js';
import { surprendre, dessinerSurprise } from './surprises.js';
import { accueillirRetour } from './absences.js';
import { rappeler, repondrePensee, chercherSouvenir } from './parler.js';
import './ecrire.js';
import { conseiller } from './aides.js';
import { modeSommeil, modeHibernation, raconterReve } from './soins.js';
import { ouvrirCarnet, ouvrirReglages, carnetNonLu, appliquerReglages } from './feuilles.js';
import { ecranTitre, jouerArrivee } from './arrivee.js';
import { montrerTemoin } from './atelier.js';
import './mue.js'; // l'ordre de ces lignes est celui des invitations au pied de sa lumière
import './souvenirs.js';
import { attendreRetour } from './fins.js';
import './trouvailles.js';
import { ouvrirSoins, ouvrirMonde } from './menus.js';
import { dessinerChantier } from './chantiers.js';
import './imprevus.js';
import './journal-elle.js'; // les autres pages du carnet
import './album.js';
import './succes.js';
import { annoncerNouveautes } from './nouveautes.js';
import { surveillerMisesAJour } from './miseajour.js';

const parametres = new URLSearchParams(location.search);

async function demarrer() {
  construireEcran();
  mesurer();
  try {
    app.reglages = { ...app.reglages, calme: matchMedia('(prefers-reduced-motion: reduce)').matches, ...JSON.parse(localStorage.getItem('veille:reglages') || '{}') };
  } catch { /* réglages par défaut */ }

  // Les textes arrivent pendant que la carte graphique se prépare : l'un n'attend pas l'autre.
  const lecture = Promise.all([charger(), chargerDonnees()]);
  lecture.catch(() => {});
  app.scene = new Scene(document.getElementById('scene'), {
    qualite: Number(parametres.get('finesse')) || 1,
    adaptative: !parametres.has('finesse'),
    mouvementReduit: app.reglages.calme,
  });
  parole.scene = app.scene;
  const [sauvegarde] = await lecture;
  if (horloge.truquee) await reconnaitreEssai();
  app.scene.jauges([0, 0, 0], [0, 0, 0], JAUGES_ANNEAU.map((j) => j.couleur));
  redimensionner(true);
  brancher();
  appliquerReglages();

  partie.demarrer(sauvegarde?.etat);
  if (sauvegarde && !sauvegarde.etat) {
    message('Ta sauvegarde est illisible. Si tu as un export, touche « J’ai déjà une partie ».', 8000);
  }

  const premiere = !partie.etat.arriveeFinie;
  if (!premiere) {
    // Pendant le titre, elle est déjà là, telle qu'elle est vraiment.
    partie.visiter();
    habiller(partie.etat.tenue, true);
    rafraichir();
    disposer(app.scene, 'refuge', true);
    app.scene.figer();
  }
  requestAnimationFrame(image);
  document.getElementById('attente')?.remove();
  son.jour(partie.etat.jour.numero);
  await ecranTitre({ premiere });
  appliquerReglages();
  app.pret = true;
  surPensee(repondrePensee, chercherSouvenir);
  proteger();

  if (premiere) await jouerArrivee();
  else await accueillir(partie.retour);

  setInterval(battre, 1000);
  surveillerMisesAJour();
}

/* ------------------------------- Accueil ------------------------------- */

async function accueillir(retour) {
  if (partie.etat.histoire.depart) {
    attendreRetour();
    return;
  }
  if (partie.etat.hibernation.actif) {
    modeHibernation();
    return;
  }
  if (partie.etat.sommeil.actif) {
    modeSommeil();
    return;
  }
  // Tant qu'elle accueille, rien d'autre ne parle ni ne s'affiche ; le reste vient ensuite, une chose à la fois.
  regie.accueillir(true);
  try {
    await direBonjour(retour);
  } finally {
    regie.accueillir(false);
  }
}

async function direBonjour(retour) {
  entrerRefuge();
  if (partie.etat.nouveautes) {
    await attendre(700);
    annoncerNouveautes();
    return;
  }
  if (V.rappelRendezVous(partie.etat, donnees.ecoute.evenements, donnees.ecoute.rappels)) {
    await attendre(700);
    if (app.mode === 'libre' && !app.feuille) await rappeler();
    return;
  }
  if (V.anniversaireDuJour(partie.etat, partie.maintenant)) {
    await attendre(700);
    await feterAnniversaire();
    return;
  }
  if (retour.type === 'clin') {
    app.scene.ressentir('joie', 1.5);
    return;
  }
  await accueillirRetour(retour);
  if (app.mode === 'libre') await raconterReve();
  // Puis, une fois par jour, une question qu'on peut laisser passer.
  await attendre(1600);
  if (peutDemander() && !app.doigtPose) demanderArrivee();
}

/** Ton anniversaire, si tu le lui as écrit un jour : une fois, et un petit cadeau. */
async function feterAnniversaire() {
  const { fete, feteCadeau } = donnees.reflexion.reponses;
  const { annee } = V.dateLocale(partie.maintenant, partie.etat.decalage);
  const n = V.REGLAGES.gains.anniversaire;
  partie.modifier((e) => { e.retenu.fete = annee; e.eclats += n; });
  partie.garder();
  app.scene.ressentir('joie', 6);
  app.scene.geste('ondes');
  await dire(piocher('reflexion.fete', fete));
  const r = piocher('reflexion.feteCadeau', feteCadeau);
  await dire({ ...r, texte: V.completer(r.texte, { n }) });
}

/* ------------------------------- Boucle ------------------------------- */

let derniere = 0;
let saute = false;

function image(t) {
  requestAnimationFrame(image);
  if (document.hidden) {
    derniere = 0;
    return;
  }
  // En veille ou derrière un panneau, une image sur deux suffit : la batterie respire.
  const eco = app.mode === 'sommeil' || app.mode === 'hibernation' || (app.feuille && app.mode === 'libre');
  saute = eco && !saute;
  if (saute) return;
  const dt = derniere ? (t - derniere) / 1000 : 1 / 60;
  derniere = t;
  app.surImage?.(Math.min(dt, 0.05));
  dessinerMonde(Math.min(dt, 0.05));
  dessinerTemps(Math.min(dt, 0.05));
  dessinerChantier(Math.min(dt, 0.05));
  dessinerVie(Math.min(dt, 0.05));
  dessinerSurprise(Math.min(dt, 0.05));
  app.scene.dessiner(dt);
}

function battre() {
  if (document.hidden || !app.pret || !partie.etat) return;
  partie.battre();
  if (partie.etat.arriveeFinie) {
    rafraichir();
    // Dans cet ordre : le premier qui parle fait taire les suivants jusqu'au prochain silence.
    verifierProgres();
    surprendre();
    annoncerTemps();
    battementRefuge();
    conseiller();
    vivre();
    app.surBattement?.();
    const lu = !carnetNonLu(partie.etat);
    const p = el.carnet.querySelector('.pastille');
    if (lu) p?.remove();
    else if (!p) el.carnet.append(h('span.pastille.point'));
  }
  montrerTemoin();
  if (Date.now() % 20000 < 1000) partie.garder();
}

/* ------------------------------ Événements ----------------------------- */

/** Un curseur, ou quelque chose qui a vraiment de quoi défiler : là, le doigt peut glisser. */
function peutGlisser(n) {
  for (; n && n !== document.body; n = n.parentElement) {
    if (n.matches?.('input[type=range]')) return true;
    const s = getComputedStyle(n);
    if (/auto|scroll/.test(s.overflowX) && n.scrollWidth > n.clientWidth) return true;
    if (/auto|scroll/.test(s.overflowY) && n.scrollHeight > n.clientHeight) return true;
  }
  return false;
}

function brancher() {
  const { scene } = app;
  const c = scene.canvas;
  let doigt = null;
  c.addEventListener('pointerdown', (ev) => {
    son.reveiller();
    // Un doigt « principal » veut dire qu'aucun autre n'est posé : si iOS a oublié
    // d'annoncer qu'un doigt s'était levé, on ne reste pas bloqué dessus.
    if (doigt != null && !ev.isPrimary) return;
    doigt = ev.pointerId;
    app.doigtPose = true;
    try { c.setPointerCapture(ev.pointerId); } catch { /* sans importance */ }
    app.doigtLieu = { x: ev.clientX, y: ev.clientY };
    app.gestes?.bas?.(ev.clientX, ev.clientY);
  });
  c.addEventListener('pointermove', (ev) => {
    if (ev.pointerId === doigt) app.doigtLieu = { x: ev.clientX, y: ev.clientY };
    if (ev.pointerId === doigt) app.gestes?.bouge?.(ev.clientX, ev.clientY);
  });
  for (const type of ['pointerup', 'pointercancel']) {
    c.addEventListener(type, (ev) => {
      if (ev.pointerId !== doigt) return;
      doigt = null;
      app.doigtPose = false;
      app.doigtLieu = null;
      son.reveiller();
      app.gestes?.haut?.(ev.clientX, ev.clientY);
    });
  }
  // iOS : pas de zoom, pas de menu, pas de défilement élastique.
  for (const type of ['gesturestart', 'contextmenu', 'selectstart']) {
    document.addEventListener(type, (ev) => {
      if (!ev.target.closest?.('input, textarea, pre')) ev.preventDefault();
    });
  }
  document.addEventListener('touchmove', (ev) => {
    if (!peutGlisser(ev.target)) ev.preventDefault();
  }, { passive: false });

  const seulementLibre = (f) => () => { if (app.mode === 'libre' && !app.feuille) f(); };
  el.menu.soin.addEventListener('click', seulementLibre(ouvrirSoins));
  el.menu.parler.addEventListener('click', seulementLibre(ouvrirParler));
  el.menu.jouer.addEventListener('click', seulementLibre(ouvrirJeux));
  el.menu.monde.addEventListener('click', seulementLibre(ouvrirMonde));
  el.carnet.addEventListener('click', () => ouvrirCarnet());
  el.reglages.addEventListener('click', () => ouvrirReglages());
  el.identite.addEventListener('click', () => ouvrirRessenti());
  for (const j of JAUGES_ANNEAU) el.jauge[j.cle].addEventListener('click', () => expliquerJauge(j.cle));

  addEventListener('resize', () => redimensionner());
  addEventListener('orientationchange', () => setTimeout(redimensionner, 300));
  // iOS peut agrandir la page juste après l'ouverture : on remesure un peu plus tard.
  for (const ms of [250, 900, 2000]) setTimeout(redimensionner, ms);

  const clavier = () => {
    const ouvert = mesurerClavier();
    app.surClavier?.(ouvert);
  };
  // iOS ne prévient pas toujours quand le clavier a fini de monter : on regarde de nous-mêmes tant qu'on écrit.
  let veilleur = 0;
  const surveiller = () => {
    clearInterval(veilleur);
    if (!document.activeElement?.matches?.('input, textarea')) return;
    clavier();
    veilleur = setInterval(() => {
      const avant = `${mesures.clavier} ${mesures.decal}`;
      const ouvert = mesurerClavier();
      if (`${mesures.clavier} ${mesures.decal}` !== avant) app.surClavier?.(ouvert);
      if (!document.activeElement?.matches?.('input, textarea')) clearInterval(veilleur);
    }, 300);
  };
  addEventListener('focusin', surveiller);
  for (const type of ['resize', 'scroll']) globalThis.visualViewport?.addEventListener(type, clavier);
  addEventListener('focusout', () => setTimeout(() => {
    if (document.activeElement?.matches?.('input, textarea')) return;
    clavier();
    scrollTo(0, 0);
  }, 60));

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      app.doigtPose = false;
      app.doigtLieu = null;
      app.pause?.();
      partie.quitter();
      son.suspendre();
    } else revenir();
  });
  addEventListener('pagehide', () => partie.quitter());
}

let taille = '';
function redimensionner(force) {
  if (!force && document.activeElement?.matches?.('input, textarea')) return;
  const m = mesurer();
  const nouvelle = `${m.l}x${m.h}x${devicePixelRatio}x${m.haut}`;
  if (nouvelle === taille && force !== true) return;
  taille = nouvelle;
  app.scene.redimensionner(m.l, m.h, devicePixelRatio, m.haut);
  if (app.mode === 'jeu') {
    app.pause?.();
    return;
  }
  // La chambre calcule ses places elle-même.
  if (app.mode === 'chambre') {
    app.surTaille?.();
    return;
  }
  // Une scène de l'histoire change de vue en route : on garde celle du moment.
  const vue = ['souvenir', 'imprevu'].includes(app.mode) ? mesures.vue : { libre: 'refuge', choix: 'choix', discussion: 'discussion', arrivee: 'arrivee', mue: 'arrivee', recharge: 'recharge', sommeil: 'veille', hibernation: 'veille', bascule: 'veille', respirer: 'veille', reparation: 'reparation', boutique: 'boutique', resultat: 'resultat', ecrire: 'ecrire', duel: 'duel' }[app.mode] ?? 'refuge';
  disposer(app.scene, vue, true);
  app.surTaille?.();
}

/** L'app revient à l'écran après un passage en arrière-plan. */
async function revenir() {
  derniere = 0;
  son.reprendre();
  if (!app.pret || !partie.etat?.arriveeFinie) return;
  const etaitLibre = app.mode === 'libre' && !app.feuille;
  const dormait = partie.etat.sommeil.actif;
  const retour = partie.visiter();
  rafraichir();
  // Une longue absence mérite un vrai accueil : on repart proprement.
  if (partie.etat.hibernation.actif || (retour.heures > 0.34 && (etaitLibre || dormait))) {
    // Déjà en train de dormir ou d'être réchauffée à l'écran : revenir dans l'app ne recharge rien.
    const veillait = app.mode === 'sommeil';
    if (app.mode === 'hibernation' || (veillait && !partie.etat.hibernation.actif)) return;
    app.feuille?.fermer();
    // Partie en veille, retrouvée en hibernation : l'écran de veille laisse la place.
    if (veillait) {
      app.surBattement = null;
      app.infoSommeil?.remove();
      parole.effacer();
    }
    if (etaitLibre || veillait) await accueillir(retour);
    else location.reload();
  }
}

/* ------------------------------- Secours ------------------------------- */

demarrer().catch((erreur) => {
  console.error(erreur);
  document.getElementById('attente')?.remove();
  const e = h('div.titre', { style: 'padding:30px' },
    h('h2', { style: 'font:400 26px Jura' }, 'Quelque chose bloque'),
    h('p', { style: 'max-width:320px;font-size:17px' }, typo(erreur.message === 'WebGL2 indisponible'
      ? 'Cet appareil ne permet pas l’affichage 3D dont Filante a besoin.'
      : erreur.message)),
    h('p', { style: 'max-width:320px;font-size:15px;color:var(--doux)' }, 'Ta partie n’est pas touchée.'),
    h('button.verre', { onclick: () => location.reload() }, 'Réessayer'),
    h('button.verre', { style: 'margin-top:12px', onclick: () => globalThis.veilleReparer() }, 'Retélécharger l’app'));
  document.getElementById('app').append(e);
});

// Accès pour les tests automatiques et la console.
globalThis.veille = { app, partie, donnees, horloge, parole, son, V, mesures, regie };

// Sa chambre : la même lumière qu'ailleurs, elle en vrai, et des meubles en points qu'on place au doigt.
import * as V from '../core/index.js';
import { app, dire } from './app.js';
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { son } from './son.js';
import { parole } from './parole.js';
import { el, montrer, mesures, message } from './ecran.js';
import { h, typo, nombre, borner, attendre } from './outils.js';
import { ICONES } from './icones.js';
import { meuble as vignette } from './dessins.js';
import { MEUBLES_3D, nuage, plante3d, placeFleur, FLEURS_VISIBLES } from './rendu/meubles3d.js';
import { forme, GROUPES } from './rendu/formes.js';
import './rendu/objets.js';
import { entrerRefuge } from './refuge.js';
import { verifierProgres } from './progres.js';
import { ouvrirPlante, especeDe } from './plante.js';

const PLANTE = 'p:plante';
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);

const nuages = new Map();
const choisir = (liste) => liste[Math.floor(Math.random() * liste.length)];

/** Un souvenir retrouvé devient un objet à poser : on reprend le dessin qu'elle en fait. */
function nuageSouvenir(image) {
  const points = forme(`objet-${image}`);
  const sortie = [];
  let debut = 0;
  // Traits, lueur chaude et détails ; la poussière autour reste dehors. Un point sur quatre suffit.
  for (const [groupe, n] of Object.entries(GROUPES)) {
    if (groupe !== 'halo') for (let i = debut; i < debut + n; i += 4) sortie.push(points[i * 3], points[i * 3 + 1], points[i * 3 + 2], groupe === 'noyau' ? 1 : 0);
    debut += n;
  }
  return new Float32Array(sortie);
}

/** Ses souvenirs déjà retrouvés, sous la forme de choses à poser. Rien de ce qui reste à découvrir. */
const objetsSouvenirs = () => donnees.souvenirs.filter((s) => partie.etat.histoire.souvenirs[s.id]).map((s) => ({
  id: `s:${s.id}`, nom: s.titre, prix: 0, zone: 'sol', image: s.image,
  modele: { teinte: [0.55, 0.86, 1], chaud: [1, 0.78, 0.45], taille: 26, bas: -1.1, haut: 1.1 },
}));

export function ouvrirChambre() {
  const { scene } = app;
  const { meubles, coins, chambre: mots, objets: motsObjets } = donnees.loisirs;
  const nFleurs = Math.min(partie.etat.plante.fleurs.length, FLEURS_VISIBLES);
  const plante = { id: PLANTE, nom: 'Sa plante', prix: 0, zone: 'sol', modele: plante3d(nFleurs) };
  const catalogue = () => [...meubles, ...objetsSouvenirs()];
  const trouver = (id) => (id === PLANTE ? plante : catalogue().find((m) => m.id === id));
  const places = () => ({ ...partie.etat.chambre.poses, [PLANTE]: partie.etat.plante.place });
  const modele = (m) => m.modele ?? MEUBLES_3D[m.id];

  app.mode = 'chambre';
  son.ouvrir();
  parole.effacer();
  montrer({});
  scene.anneauCible = 0;
  scene.lacher();
  scene.decorForce = 0.7;

  let onglet = 'meubles';
  let choisi = null;
  let doigt = null;
  let lampeAllumee = true;
  let prochaine = performance.now() + 7000;
  let temps = 0;
  const naissances = new Map(); // id -> de 0 à 1 : un meuble s'assemble quand on le pose
  const piece = { haut: 0, mur: 0, bas: 0, l: 0 };
  const elle = { x: 0.5, d: 0.6, R: 44 };

  const compte = h('b');
  const tete = h('div.boutique-tete', {}, h('h2', {}, 'Sa chambre'),
    h('div.outils', {}, h('span.bourse', {}, h('span', { html: ICONES.eclat }), compte),
      h('button.outil', { 'aria-label': 'Fermer', html: ICONES.fermer, onclick: () => fermer() })));
  const barre = h('div.onglets', { role: 'tablist' }, [['meubles', 'Meubles'], ['souvenirs', 'Souvenirs'], ['coins', 'Coins']].map(([cle, nom]) =>
    h('button.onglet', { role: 'tab', 'data-cle': cle, onclick: () => { son.touche(); onglet = cle; dessiner(); } }, nom)));
  const outil = h('div.outil-meuble');
  const rangee = h('div.rangee-chambre');
  const comptoir = h('section.comptoir.tiroir', {}, barre, outil, rangee);
  el.app.append(tete, comptoir);

  /* ------------------------------ Géométrie ------------------------------ */

  function mesurerPiece() {
    const haut = mesures.haut;
    const tiroir = mesures.h - mesures.bas - 218;
    comptoir.style.top = `${tiroir}px`;
    piece.l = Math.min(mesures.l, 520);
    piece.gauche = (mesures.l - piece.l) / 2;
    piece.haut = haut + 138;
    piece.bas = tiroir - 10;
    piece.mur = piece.haut + (piece.bas - piece.haut) * 0.44;
    elle.R = Math.min(44, piece.l * 0.11, (piece.bas - piece.haut) * 0.13);
    mesures.parole = haut + 58;
    document.documentElement.style.setProperty('--parole-haut', `${mesures.parole}px`);
  }

  /** De la place gardée dans la partie (x, y entre 0 et 1) à l'écran. */
  function projeter(m, p) {
    const x = piece.gauche + piece.l / 2 + (p.x - 0.5) * piece.l;
    if (m.zone === 'mur') {
      const [a, b] = V.ZONES.mur.y;
      return { x, y: piece.haut + 30 + ((p.y - a) / (b - a)) * Math.max(10, piece.mur - piece.haut - 68), k: 0.92, d: -1 };
    }
    const [a, b] = V.ZONES.sol.y;
    const d = (p.y - a) / (b - a);
    return { x, y: piece.mur + 18 + d * Math.max(10, piece.bas - piece.mur - 26), k: 0.78 + 0.38 * d, d };
  }

  /** L'inverse : d'un point de l'écran à une place permise. */
  function deprojeter(m, sx, sy) {
    const z = V.ZONES[m.zone];
    const t = m.zone === 'mur'
      ? (sy - piece.haut - 30) / Math.max(10, piece.mur - piece.haut - 68)
      : (sy - piece.mur - 18) / Math.max(10, piece.bas - piece.mur - 26);
    return { x: borner(0.5 + (sx - piece.gauche - piece.l / 2) / piece.l, ...z.x), y: borner(z.y[0] + t * (z.y[1] - z.y[0]), ...z.y) };
  }

  const placeDe = (id) => (doigt?.id === id && doigt.place ? doigt.place : places()[id]);

  /** Ce qui est posé, avec sa boîte à l'écran, du fond vers l'avant. */
  function poses() {
    return Object.keys(places()).map((id) => {
      const m = trouver(id);
      if (!m) return null;
      const mo = modele(m);
      const e = projeter(m, placeDe(id));
      // Sur un petit écran, tout rapetisse avec la pièce.
      const s = mo.taille * e.k * 0.92 * Math.min(piece.l / 390, (piece.bas - piece.haut) / 400);
      // Au sol, la base du meuble touche le point ; au mur, c'est son centre.
      const cy = m.zone === 'mur' ? e.y : e.y + mo.bas * s;
      return { id, m, mo, s, x: e.x, y: cy, d: e.d, sol: e.y, haut: cy - mo.haut * s, bas: cy - mo.bas * s };
    }).filter(Boolean).sort((a, b) => a.d - b.d);
  }

  /* -------------------------------- Elle --------------------------------- */

  function placerElle(net = false) {
    const sol = piece.mur + 18 + elle.d * (piece.bas - piece.mur - 26);
    scene.placer({
      cx: piece.gauche + borner(elle.x * piece.l, elle.R * 1.3, piece.l - elle.R * 1.3),
      cy: Math.max(piece.haut + elle.R, sol - elle.R * 1.5),
      R: elle.R, sol: sol + elle.R * 0.15, solForce: 0.3,
    }, net);
  }

  function aller(x, d) {
    elle.x = x;
    elle.d = borner(d, 0, 1);
    placerElle();
  }

  /** Elle se met à côté d'un meuble et le regarde. */
  function visiter(c) {
    const xm = (c.x - piece.gauche) / piece.l;
    aller(xm + (xm > 0.5 ? -0.24 : 0.24), c.d < 0 ? 0.35 : c.d + 0.06);
    setTimeout(() => { if (app.mode === 'chambre') scene.regarder(c.x, c.y); }, 350);
    setTimeout(() => { if (app.mode === 'chambre') scene.regarder(null); }, 2600);
  }

  function commenter(c) {
    const ligne = c.id === PLANTE ? choisir(donnees.loisirs.plante.touche) : c.m.image ? choisir(motsObjets) : choisir([c.m.texte, ...c.m.encore]);
    dire(V.lireLigne(ligne), { patience: 0 });
  }

  /* ------------------------------- Actions -------------------------------- */

  async function verifierCoins() {
    const r = partie.agir((e, t) => V.decouvrirCoins(e, t, coins));
    if (!r.nouveaux.length) return false;
    const c = r.nouveaux[0];
    son.bonus();
    message(`Coin découvert : **${c.nom}**. +${V.REGLAGES.chambre.eclats * r.nouveaux.length} éclats`, 3600);
    scene.gerbe(scene.place.cx, scene.place.cy, 48, [1, 0.85, 0.5], 1);
    scene.sursaut(0.7);
    dessiner();
    prochaine = performance.now() + 9000;
    await attendre(300);
    if (app.mode === 'chambre') dire(V.lireLigne(c.texte));
    return true;
  }

  function poser(m, place) {
    if (!partie.agir((e) => (m === plante ? V.placerPlante(e, place.x, place.y) : V.poserMeuble(e, m, place.x, place.y))).ok) return;
    choisi = m.id;
    dessiner();
  }

  /** Ce que fait un meuble quand on le touche, en plus de ce qu'elle en dit. */
  async function animer(c) {
    if (c.id === 'lampe') {
      lampeAllumee = !lampeAllumee;
      son.cran(lampeAllumee ? 10 : 4);
    } else if (c.id === 'piano') {
      const air = [0, 2, 4, 7, 4].map((n) => n + Math.floor(Math.random() * 3));
      for (const [i, n] of air.entries()) {
        await attendre(i ? 190 : 0);
        if (app.mode !== 'chambre') return;
        son.etincelle(n);
        scene.gerbe(c.x + (i - 2) * c.s * 0.35, c.haut, 5, [0.75, 0.65, 1], 0.4);
      }
    } else son.poc();
  }

  function toucher(c) {
    choisi = c.id;
    dessiner();
    animer(c);
    visiter(c);
    commenter(c);
    prochaine = performance.now() + 12000;
  }

  function toucherListe(m) {
    if (!V.meubleAElle(partie.etat, m)) {
      const r = partie.agir((e) => V.acheterMeuble(e, m));
      if (!r.ok) {
        son.refuser();
        message(`Il manque **${r.manque} éclats**.`, 2000);
        return;
      }
      son.bonus();
    } else son.touche();
    const nouveau = !partie.etat.chambre.poses[m.id];
    if (nouveau) {
      // La place la plus dégagée, pour ne pas tout empiler.
      const z = V.ZONES[m.zone];
      const pris = Object.entries(places()).filter(([id]) => trouver(id)?.zone === m.zone).map(([, p]) => p);
      const hauteurs = m.zone === 'mur' ? [0.24, 0.4] : [0.75, 0.86, 0.68];
      const essais = hauteurs.flatMap((y) => [0.5, 0.2, 0.8, 0.35, 0.65].map((x) => ({ x, y })));
      const degage = (p) => Math.min(9, ...pris.map((q) => Math.hypot(p.x - q.x, (p.y - q.y) * 2.2)));
      const place = essais.reduce((a, b) => (degage(b) > degage(a) + 0.04 ? b : a));
      poser(m, { x: place.x, y: borner(place.y, ...z.y) });
      naissances.set(m.id, 0);
      son.etincelle(Math.floor(Math.random() * 8));
    }
    choisi = m.id;
    dessiner();
    const c = poses().find((x) => x.id === m.id);
    if (!c) return;
    visiter(c);
    prochaine = performance.now() + 12000;
    if (nouveau) verifierCoins().then((coin) => { if (!coin && app.mode === 'chambre') commenter(c); });
    else commenter(c);
  }

  /* ------------------------------- Le tiroir ------------------------------ */

  function carte(m) {
    const e = partie.etat;
    const aElle = V.meubleAElle(e, m);
    const pose = Boolean(e.chambre.poses[m.id]);
    return h(`button.objet${choisi === m.id ? '.choisi' : ''}`, { onclick: () => toucherListe(m), 'aria-label': m.nom, 'data-id': m.id },
      h('span.vignette', { html: m.image ? ICONES.souvenir : vignette(m.id) }), h('span.nom-objet', {}, typo(m.nom)),
      pose ? h('span.prix.porte', {}, 'Posé') : aElle ? h('span.prix.acquis', {}, 'À elle') : h('span.prix', {}, h('span', { html: ICONES.eclat }), String(m.prix)));
  }

  function dessiner() {
    const e = partie.etat;
    compte.textContent = nombre(e.eclats);
    for (const o of barre.children) o.setAttribute('aria-selected', o.dataset.cle === onglet);
    const m = places()[choisi] && trouver(choisi);
    outil.replaceChildren(...(m
      ? [h('span.quoi', {}, typo(m.nom)), m === plante ? h('button.puce-photo', { onclick: ouvrirPlante }, 'Ses fleurs') : h('button.puce-photo', {
        onclick: () => {
          partie.agir((x) => V.rangerMeuble(x, m.id));
          choisi = null;
          son.fermer();
          dessiner();
        },
      }, 'Ranger')]
      : [h('span.doux', {}, typo(onglet === 'coins' ? 'Rapproche deux meubles qui vont ensemble.' : 'Glisse les choses. Touche le sol : elle y va.'))]));
    outil.hidden = onglet === 'coins';
    const place = rangee.scrollLeft;
    const haut = rangee.scrollTop;
    rangee.classList.toggle('liste', onglet === 'coins');
    let contenu;
    if (onglet === 'meubles') contenu = meubles.map(carte);
    else if (onglet === 'souvenirs') {
      const trouves = objetsSouvenirs();
      contenu = trouves.length ? trouves.map(carte) : [h('p.vide', {}, typo('Les choses de son passé viendront ici, quand elle s’en souviendra.'))];
    } else {
      contenu = [h('p.surtitre', {}, `Coins découverts : ${coins.filter((c) => e.chambre.coins[c.id]).length} sur ${coins.length}`),
        ...coins.map((c) => h(`div.coin${e.chambre.coins[c.id] ? '.vu' : ''}`, {},
          h('strong', {}, typo(e.chambre.coins[c.id] ? c.nom : '?')),
          h('small', {}, typo(e.chambre.coins[c.id] ? c.paire.map((id) => trouver(id).nom).join(' et ') : c.indice))))];
    }
    rangee.replaceChildren(...contenu);
    rangee.scrollLeft = place;
    rangee.scrollTop = haut;
  }

  /* -------------------------------- Le doigt ------------------------------ */

  app.gestes = {
    bas(x, y) {
      scene.regarder(x, y);
      const { cx, cy, R } = scene.place;
      if (Math.hypot(x - cx, y - cy) < R * 1.25) {
        doigt = { elle: true, x0: x, y0: y, bouge: false };
        scene.toucher(x, y, 0.8);
        return;
      }
      // Le plus en avant d'abord ; le tapis, à plat, en dernier.
      const touches = poses().reverse().filter((c) => Math.abs(x - c.x) < Math.max(26, c.s * 1.15) && y > Math.min(c.haut, c.y - 26) - 6 && y < Math.max(c.bas, c.y + 26) + 6);
      const c = touches.find((t) => t.id !== 'tapis') ?? touches[0];
      doigt = c ? { id: c.id, c, x0: x, y0: y, dx: c.x - x, dy: (c.m.zone === 'mur' ? c.y : c.sol) - y, bouge: false } : { x0: x, y0: y, bouge: false };
    },
    bouge(x, y) {
      if (!doigt) return;
      scene.regarder(x, y);
      if (!doigt.bouge && Math.hypot(x - doigt.x0, y - doigt.y0) < 9) return;
      doigt.bouge = true;
      if (doigt.elle) {
        elle.x = borner((x - piece.gauche) / piece.l, 0.1, 0.9);
        elle.d = borner((y + elle.R * 1.5 - piece.mur - 18) / (piece.bas - piece.mur - 26), 0, 1);
        placerElle();
      } else if (doigt.id) {
        doigt.place = deprojeter(doigt.c.m, x + doigt.dx, y + doigt.dy);
        choisi = doigt.id;
      }
    },
    haut(x, y) {
      const d = doigt;
      doigt = null;
      scene.lacher();
      scene.regarder(null);
      if (!d) return;
      prochaine = performance.now() + 9000;
      if (d.elle) {
        scene.sursaut(0.4);
        son.poc();
        dire(d.bouge ? 'toucher.lache' : 'toucher.simple', { patience: 0 });
      } else if (d.id && d.bouge) {
        // Après un glissé, la place est gardée, elle vient voir.
        poser(d.c.m, d.place);
        son.poc();
        verifierCoins().then((coin) => {
          const c = !coin && app.mode === 'chambre' && poses().find((z) => z.id === d.id);
          if (c) visiter(c);
        });
      } else if (d.id) toucher(d.c);
      else if (!d.bouge && y > piece.mur - 10 && y < piece.bas + 8) {
        son.frole();
        scene.gerbe(x, y, 10, [0.5, 0.85, 1], 0.35);
        aller((x - piece.gauche) / piece.l, (y - piece.mur - 18) / (piece.bas - piece.mur - 26));
        if (Math.random() < 0.3) dire(V.lireLigne(choisir(mots.ici)), { patience: 0 });
      }
    },
  };

  /* ------------------------------- Chaque image --------------------------- */

  function lignesDeLaPiece() {
    const { l, gauche, haut, mur, bas } = piece;
    const bleu = [0.32, 0.6, 1];
    scene.trait(gauche + 6, mur, gauche + l - 6, mur, 1.4, bleu, 0.55);
    const cx = gauche + l / 2;
    // Le plancher : des lames qui s'écartent en venant vers toi.
    for (let i = -4; i <= 4; i++) scene.trait(cx + i * l * 0.095, mur + 2, cx + i * l * 0.19, bas + 8, 1, bleu, 0.16);
    for (const k of [0.22, 0.5, 0.82]) scene.trait(gauche + 4, mur + (bas - mur) * k, gauche + l - 4, mur + (bas - mur) * k, 1, bleu, 0.1);
    for (const x of [gauche + 7, gauche + l - 7]) scene.trait(x, haut - 4, x, mur, 1.2, bleu, 0.3);
  }

  /** Les petites choses vivantes : l'heure vraie, le poisson, la guirlande. */
  function details(c) {
    if (c.id === 'horloge') {
      const d = new Date(partie.maintenant);
      const aiguille = (tour, long, ep) => {
        const a = tour * Math.PI * 2;
        scene.trait(c.x, c.y, c.x + Math.sin(a) * c.s * long, c.y - Math.cos(a) * c.s * long, ep, [0.4, 0.95, 1], 0.95);
      };
      aiguille(((d.getHours() % 12) + d.getMinutes() / 60) / 12, 0.45, 2.4);
      aiguille(d.getMinutes() / 60, 0.7, 1.6);
    } else if (c.id === 'aquarium') {
      const sens = Math.cos(temps * 0.5) >= 0 ? 1 : -1;
      const x = c.x + Math.sin(temps * 0.5) * c.s * 0.55;
      const y = c.y + Math.sin(temps * 1.3) * c.s * 0.1;
      const orange = [1, 0.6, 0.3];
      scene.neon(0, x, y, c.s * 0.17, c.s * 0.11, orange, 0.95);
      scene.trait(x - sens * c.s * 0.16, y, x - sens * c.s * 0.3, y - c.s * 0.1, 2, orange, 0.8);
      scene.trait(x - sens * c.s * 0.16, y, x - sens * c.s * 0.3, y + c.s * 0.1, 2, orange, 0.8);
    } else if (c.id === 'guirlande') {
      const teintes = [[1, 0.45, 0.75], [1, 0.85, 0.5], [0.4, 0.9, 1], [0.45, 0.95, 0.65], [0.66, 0.55, 1]];
      for (let i = 0; i < 9; i++) {
        const t = (i + 0.5) / 9;
        const force = 0.45 + 0.4 * Math.sin(temps * 2 + i * 1.7);
        scene.neon(0, c.x + (-1.4 + t * 2.8) * c.s, c.y - (0.2 - 0.32 * Math.abs(Math.sin(t * Math.PI * 2)) - 0.12) * c.s, 3, 3, teintes[i % 5], force);
      }
    } else if (c.id === PLANTE) {
      // Ses dernières fleurs, chacune de sa couleur ; elles bougent à peine, comme s'il y avait de l'air.
      partie.etat.plante.fleurs.slice(-FLEURS_VISIBLES).forEach((f, i) => {
        const [x, y] = placeFleur(i);
        const teinte = rgb(especeDe(f.sorte).couleur);
        const px = c.x + (x + Math.sin(temps * 0.8 + i) * 0.02) * c.s;
        scene.neon(6, px, c.y - y * c.s, c.s * 0.34, c.s * 0.34, teinte, 0.3);
        scene.neon(0, px, c.y - y * c.s, c.s * 0.1, c.s * 0.1, teinte, 0.9);
      });
    } else if (c.id === 'lampe' && lampeAllumee) {
      scene.neon(6, c.x, c.y - c.s * 0.6, c.s * 2.2, c.s * 2.2, [1, 0.8, 0.45], 0.22);
    }
  }

  app.surImage = (dt) => {
    temps += dt;
    lignesDeLaPiece();
    const liste = poses();
    const { cx, cy, R } = scene.place;
    scene.poserChoses(liste.map((c) => {
      const cle = c.m.image ? `souvenir-${c.m.image}` : c.id === PLANTE ? `plante-${nFleurs}` : c.id;
      let points = nuages.get(cle);
      if (!points) nuages.set(cle, points = c.m.image ? nuageSouvenir(c.m.image) : nuage(c.m.modele ?? c.id));
      const nait = Math.min(1, (naissances.get(c.id) ?? 1) + dt * 1.4);
      naissances.set(c.id, nait);
      details(c);
      // Rien de brillant devant son visage : ce qu'elle cache s'atténue.
      const devant = Math.hypot(c.x - cx, c.y - cy) < R * 1.2 ? 0.45 : 1;
      const eteinte = c.id === 'lampe' && !lampeAllumee ? 0.45 : 1;
      return {
        cle, points, x: c.x, y: c.y, s: c.s, teinte: c.mo.teinte, chaud: c.mo.chaud, nait,
        lum: (choisi === c.id ? 1.35 : 0.95) * devant * eteinte,
        rot: [c.id === 'tapis' ? 0.42 : 0.2, c.m.zone === 'mur' ? 0 : (c.x - piece.gauche - piece.l / 2) / piece.l * -0.7 + Math.sin(temps * 0.4 + c.x) * 0.05, 0],
      };
    }));
    const sel = liste.find((c) => c.id === choisi);
    if (sel) scene.neon(5, sel.x, sel.m.zone === 'mur' ? sel.bas + 8 : sel.sol + 3, sel.s * 1.2, sel.s * 0.3, [0.4, 0.9, 1], 0.6, { e: 1.6, p: Math.PI });

    // Quand on la laisse faire, elle se promène.
    if (!doigt && performance.now() > prochaine && !document.hidden) {
      prochaine = performance.now() + 9000 + Math.random() * 8000;
      const c = liste.length && Math.random() < 0.75 ? choisir(liste) : null;
      if (c) visiter(c);
      else aller(0.18 + Math.random() * 0.64, Math.random());
      if (Math.random() < 0.5) {
        if (c && Math.random() < 0.6) commenter(c);
        else dire(V.lireLigne(choisir(mots.promenade)), { patience: 0 });
      }
    }
  };

  function fermer() {
    if (app.mode !== 'chambre') return;
    son.fermer();
    parole.interrompre();
    tete.remove();
    comptoir.remove();
    app.surImage = null;
    app.surTaille = null;
    scene.poserChoses([]);
    scene.decorForce = 1;
    scene.regarder(null);
    scene.ressentir(null);
    entrerRefuge();
    verifierProgres();
  }
  app.fermerChambre = fermer;

  app.surTaille = () => {
    mesurerPiece();
    placerElle(true);
  };
  mesurerPiece();
  placerElle();
  dessiner();
  attendre(500).then(async () => {
    if (app.mode !== 'chambre' || await verifierCoins()) return;
    const vide = !Object.keys(partie.etat.chambre.poses).length;
    if (app.mode === 'chambre') dire(V.lireLigne(choisir(vide ? mots.vide : mots.promenade)));
  });
}

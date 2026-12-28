// Le studio photo : on la place, on choisit son air et la pièce, on déclenche.
// Rien de ce qu'on essaie ici ne change sa vraie tenue.
import * as V from '../core/index.js';
import { app } from './app.js';
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { son } from './son.js';
import { parole } from './parole.js';
import { el, montrer, disposer, message, mesures, estIPhone } from './ecran.js';
import { h, typo, borner, dateTexte } from './outils.js';
import { ICONES } from './icones.js';
import { habiller } from './tenue.js';
import { entrerRefuge } from './refuge.js';
import { ouvrirCarnet } from './feuilles.js';

// « mode » est à la fois le mélange CSS de l'aperçu et celui de la photo : les deux se ressemblent.
const FILTRES = [
  { id: 'aucun', nom: 'Nature' },
  { id: 'noir', nom: 'Noir et blanc', couleur: '#808080', mode: 'saturation', force: 1 },
  { id: 'chaud', nom: 'Chaud', couleur: '#ff9a3c', mode: 'soft-light', force: 0.75 },
  { id: 'froid', nom: 'Froid', couleur: '#2f7bff', mode: 'soft-light', force: 0.75 },
  { id: 'bonbon', nom: 'Bonbon', couleur: '#ff4fc3', mode: 'soft-light', force: 0.8 },
  { id: 'vieux', nom: 'Vieux tirage', couleur: '#a9845c', mode: 'color', force: 0.7 },
];
const AIRS = [
  ['neutre', 'Sage'], ['joie', 'Joie'], ['rire', 'Rire'], ['malice', 'Malice'], ['tendresse', 'Tendre'], ['surprise', 'Surprise'],
  ['emerveillement', 'Éblouie'], ['curiosite', 'Curieuse'], ['boude', 'Boude'], ['fierte', 'Fière'], ['gene', 'Gênée'], ['fatigue', 'Fatiguée'],
];

// Chargé à la demande : la page « Album » du carnet garde ainsi sa place parmi les autres.
let garderPhoto;
let partagerImage;
let nomPhoto;
const chargerAlbum = () => import('./album.js').then((m) => ({ garderPhoto, partagerImage, nomPhoto } = m));

export function ouvrirStudio() {
  chargerAlbum();
  const { scene } = app;
  const e = partie.etat;
  app.mode = 'studio';
  son.ouvrir();
  parole.effacer();
  montrer({});

  const reglages = { ...e.tenue, forme: e.formes.actuelle, air: 'joie', filtre: 'aucun', taille: 1, legende: true };
  let position = { x: 0, y: 0 }; // son décalage, en parts du cadre
  let cadre;

  const voile = h('div.voile-photo');
  document.body.insertBefore(voile, document.getElementById('bandeau'));
  const titre = h('div.legende-photo', {}, h('strong', {}, e.nom), h('small', {}, dateTexte(partie.maintenant)));
  const vue = h('div.cadre-photo', {}, titre);
  const choix = h('div.choix-photo');
  const onglets = h('div.onglets');
  const declencheur = h('button.declencheur', { 'aria-label': 'Prendre la photo', onclick: () => photographier() });
  const panneau = h('div.studio', {}, onglets, choix,
    h('div.studio-bas', {}, h('button.verre.discret', { onclick: () => fermer() }, 'Quitter'), declencheur,
      h('button.verre.discret', { onclick: () => { fermer(); ouvrirCarnet('album'); } }, 'Album')));
  el.app.append(vue, panneau);

  function placer(net = false) {
    const haut = mesures.haut + 12;
    const libre = mesures.h - haut - panneau.offsetHeight - Math.max(mesures.bas, 12) - 8;
    const l = Math.min(mesures.l - 24, libre * 0.82, 460);
    cadre = { x: (mesures.l - l) / 2, y: haut + Math.max(0, (libre - l / 0.82) / 2), l, h: l / 0.82 };
    for (const x of [vue, voile]) Object.assign(x.style, { left: `${cadre.x}px`, top: `${cadre.y}px`, width: `${cadre.l}px`, height: `${cadre.h}px` });
    const R = cadre.l * 0.21 * reglages.taille;
    scene.placer({
      cx: mesures.l / 2 + position.x * cadre.l,
      cy: cadre.y + cadre.h * (0.46 + position.y),
      R, sol: cadre.y + cadre.h * 0.8, solForce: 0.8,
    }, net);
  }

  function appliquer() {
    habiller(reglages);
    scene.imposerForme(reglages.forme);
    scene.ressentir(reglages.air, Infinity);
    const f = FILTRES.find((x) => x.id === reglages.filtre);
    Object.assign(voile.style, f.mode ? { background: f.couleur, mixBlendMode: f.mode, opacity: f.force } : { background: 'none', opacity: 0 });
    titre.hidden = !reglages.legende;
  }

  const possedes = (rayon) => donnees.boutique[rayon].filter((o) => o.prix === 0 || e.possede[o.id] > 0);
  const groupes = {
    Air: () => [['air', AIRS]],
    Elle: () => [
      ['forme', donnees.formes.filter((f) => e.formes.vues[f.id]).map((f) => [f.id, f.nom])],
      ['regards', possedes('regards').map((o) => [o.id, o.nom])],
      ['teintes', possedes('teintes').map((o) => [o.id, o.nom])],
      ['orbites', possedes('orbites').map((o) => [o.id, o.nom])],
    ],
    Pièce: () => [
      ['decors', possedes('decors').map((o) => [o.id, o.nom])],
      ['filtre', FILTRES.map((f) => [f.id, f.nom])],
    ],
    Cadre: () => [['legende', [[true, 'Avec son nom'], [false, 'Sans texte']]]],
  };

  function montrerGroupe(nom) {
    for (const o of onglets.children) o.setAttribute('aria-selected', o.textContent === nom);
    const rangees = groupes[nom]().map(([cle, options]) => {
      const rangee = h('div.rangee-photo', {}, options.map(([valeur, texte]) => h('button.puce-photo', {
        'aria-pressed': String(reglages[cle] === valeur),
        onclick: (ev) => {
          reglages[cle] = valeur;
          for (const b of rangee.children) b.setAttribute('aria-pressed', String(b === ev.currentTarget));
          son.touche();
          appliquer();
        },
      }, typo(texte))));
      return rangee;
    });
    if (nom === 'Cadre') {
      const curseur = h('input', { type: 'range', min: 0.5, max: 1.7, step: 0.02, 'aria-label': 'Sa taille' });
      curseur.value = reglages.taille;
      curseur.addEventListener('input', () => { reglages.taille = Number(curseur.value); placer(true); });
      rangees.push(h('label.taille-photo', {}, h('span', {}, 'Taille'), curseur),
        h('p.aide-photo', {}, typo('Glisse le doigt sur l’image pour la déplacer.')));
    }
    choix.replaceChildren(...rangees);
    choix.scrollTop = 0;
  }
  onglets.append(...Object.keys(groupes).map((nom) => h('button.onglet', { onclick: () => { son.touche(); montrerGroupe(nom); } }, nom)));

  let doigt = null;
  app.gestes = {
    bas(x, y) {
      doigt = { x, y, px: position.x, py: position.y };
      scene.regarder(x, y);
    },
    bouge(x, y) {
      if (!doigt) return;
      position = {
        x: borner(doigt.px + (x - doigt.x) / cadre.l, -0.42, 0.42),
        y: borner(doigt.py + (y - doigt.y) / cadre.h, -0.34, 0.4),
      };
      placer();
      scene.regarder(x, y);
    },
    haut() {
      doigt = null;
      scene.regarder(null);
    },
  };

  function developper() {
    // Le dessin n'est lisible que dans la foulée : on le refait juste avant de le copier.
    scene.dessiner(0);
    const source = scene.canvas;
    const k = source.width / mesures.l;
    const sortie = h('canvas');
    sortie.width = 1230;
    sortie.height = 1500;
    const c = sortie.getContext('2d');
    c.drawImage(source, cadre.x * k, cadre.y * k, cadre.l * k, cadre.h * k, 0, 0, sortie.width, sortie.height);
    const f = FILTRES.find((x) => x.id === reglages.filtre);
    if (f.mode) {
      c.globalCompositeOperation = f.mode;
      c.globalAlpha = f.force;
      c.fillStyle = f.couleur;
      c.fillRect(0, 0, sortie.width, sortie.height);
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = 1;
    }
    if (reglages.legende) {
      c.textAlign = 'center';
      c.shadowColor = 'rgba(3, 5, 11, .9)';
      c.shadowBlur = 18;
      c.fillStyle = '#e8f7ff';
      c.font = '400 64px Jura, sans-serif';
      c.fillText(e.nom, sortie.width / 2, sortie.height - 118);
      c.fillStyle = '#d6e8ff';
      c.font = '500 36px Jura, sans-serif';
      c.fillText(dateTexte(partie.maintenant), sortie.width / 2, sortie.height - 62);
    }
    return sortie;
  }

  let occupe = false;
  function photographier() {
    if (occupe) return;
    occupe = true;
    const image = developper();
    son.valider();
    scene.cligner(1);
    image.toBlob((blob) => {
      if (!blob || app.mode !== 'studio') {
        occupe = false;
        return;
      }
      montrerTirage(blob);
    }, 'image/jpeg', 0.93);
  }

  function montrerTirage(blob) {
    const url = URL.createObjectURL(blob);
    const le = partie.maintenant;
    const etatAlbum = h('p.etat-album', {}, '…');
    const ranger = () => {
      tirage.remove();
      URL.revokeObjectURL(url);
      occupe = false;
    };
    const tirage = h('div.tirage', {},
      h('img', { src: url, alt: 'La photo' }),
      etatAlbum,
      h('button.verre.plein', { onclick: () => partagerImage(blob, url, nomPhoto(le, blob)) }, 'Enregistrer ou partager'),
      h('button.verre', { onclick: ranger }, 'Une autre'));
    el.app.append(tirage);
    partie.modifier((etat) => {
      etat.photos += 1;
      V.noterMoment(etat, 'photo');
    });
    garderPhoto(blob, le).then((r) => {
      etatAlbum.textContent = typo({
        gardee: 'Rangée dans l’album, dans le carnet.',
        pleine: 'Album plein : retire une photo pour en garder d’autres.',
        echec: 'L’album n’a pas pu la garder. Enregistre-la.',
      }[r]);
    });
  }

  function fermer() {
    son.fermer();
    voile.remove();
    vue.remove();
    panneau.remove();
    el.app.querySelector('.tirage')?.remove();
    app.surTaille = null;
    scene.imposerForme(null);
    habiller();
    scene.ressentir(null);
    scene.regarder(null);
    entrerRefuge();
  }

  montrerGroupe('Air');
  disposer(scene, 'refuge');
  scene.anneauCible = 0; // pas de jauges sur la photo
  placer();
  appliquer();
  app.surTaille = () => placer(true);
}

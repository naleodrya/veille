// Ses chantiers : une chose construite à deux, un morceau à la fois. Elle grandit au refuge, à côté d'elle.
import * as V from '../core/index.js';
import { app } from './app.js';
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { son } from './son.js';
import { mesures } from './ecran.js';
import { h, typo, dateTexte } from './outils.js';
import { ouvrirFeuille } from './feuilles.js';
import { tracer, image } from './esquisses.js';

export const chantierLa = (id = partie.etat.chantier.actuel) => donnees.chantiers.find((c) => c.id === id);
const couleurNeon = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const MOTS = ['tout reste à faire', 'c’est commencé', 'ça prend forme', 'on y est presque', 'il manque un détail', 'terminé'];

/** Le détail de sa tuile, dans « Son monde ». */
export function detailChantier(e) {
  const c = chantierLa(e.chantier.actuel);
  if (!c) return 'Rien en cours';
  return V.chantierFini(e) ? 'C’est fini !' : `Étape ${e.chantier.etape} sur ${REGLES.etapes}`;
}
const REGLES = V.REGLAGES.chantier;

const couches = (c, etape, { neuf = false, attente = true } = {}) => c.etapes.map((x, i) => ({
  traits: x.traits, couleur: x.couleur, neuf: neuf && i === etape - 1, attente: attente && i >= etape,
})).filter((x, i) => i < etape || (attente && i === etape));

/* ------------------------------- Au refuge ------------------------------- */

/** Où il se dresse : au bout du sol, à droite, sous le bout de l'anneau. */
function place() {
  const { cx, cy, R } = app.scene.placeCible;
  const c = Math.min(74, R * 0.92);
  return { x: Math.min(mesures.l - c - 14, cx + Math.min(230, mesures.l * 0.5) - c - 10), y: cy + R * 1.9 + 62 - c * 0.35, c };
}

let t = 0;
export function dessinerChantier(dt) {
  if (app.mode !== 'libre' || !partie.etat?.arriveeFinie) return;
  const { actuel, vue } = partie.etat.chantier;
  const c = chantierLa(actuel);
  if (!c) return;
  t += dt;
  const b = place();
  c.etapes.slice(0, vue).forEach((x, i) => {
    const vit = vue >= REGLES.etapes ? 0.12 * Math.sin(t * 1.4 + i * 1.3) : 0;
    tracer(app.scene, x.traits, b, { couleur: couleurNeon(x.couleur), i: 0.62 + vit, ep: 1.3 });
  });
  if (!vue) tracer(app.scene, c.etapes[0].traits, b, { couleur: [0.5, 0.65, 0.9], i: 0.2, ep: 1.1 });
}

export function dansChantier(x, y) {
  if (!partie.etat.chantier.actuel) return false;
  const b = place();
  return x > b.x - 10 && x < b.x + b.c + 12 && y > b.y - 10 && y < b.y + b.c + 10;
}

/** Le doigt a touché le chantier. */
export function toucherChantier(x, y) {
  if (!dansChantier(x, y)) return false;
  son.valider();
  ouvrirChantier();
  return true;
}

/* -------------------------------- Le panneau ------------------------------- */

export function ouvrirChantier() {
  const neuf = V.chantierNeuf(partie.etat);
  const e = partie.etat;
  const c = chantierLa();
  if (!c) return choisirChantier();
  if (neuf) {
    partie.agir((x) => V.voirChantier(x));
    son.repare();
    app.scene.ressentir('joie', 2);
  }
  const { contenu, fermer } = ouvrirFeuille(c.nom, { classe: '.chantier' });
  const { etape } = e.chantier;
  const fini = V.chantierFini(e);
  const dit = V.lireLigne(fini && neuf ? c.fin : etape ? c.etapes[etape - 1].dit : `[joie] ${c.idee}`);
  contenu.append(
    h('div.plan', {}, image(couches(c, etape, { neuf }), { taille: 220 })),
    h('p.elle-dit', {}, typo(dit.texte)),
    h('div.surtitre.centre', {}, typo(fini ? `Fini le ${dateTexte(e.chantier.finis[c.id])}` : `Étape ${etape} sur ${REGLES.etapes} : ${MOTS[etape]}`)),
    fini ? null : h('p.aide-centre', {}, typo('Tout ce que vous faites ensemble apporte un morceau : jouer, parler, prendre soin d’elle. Jusqu’à deux étapes par jour.')),
    fini ? h('div.pile', {}, h('button.verre.plein', { onclick: () => { fermer(); choisirChantier(); } }, 'Commencer autre chose')) : null,
    ...dejaFinis(e, c.id));
  return null;
}

function dejaFinis(e, sauf) {
  const finis = Object.entries(e.chantier.finis).filter(([id]) => id !== sauf && chantierLa(id));
  if (!finis.length) return [];
  return [h('div.groupe.surtitre', {}, 'Déjà construits'),
    h('div.galerie', {}, finis.map(([id, le]) => {
      const c = chantierLa(id);
      return h('figure', {}, image(couches(c, REGLES.etapes, { attente: false }), { taille: 92 }), h('figcaption', {}, typo(c.nom), h('time', {}, dateTexte(le))));
    }))];
}

export function choisirChantier() {
  const e = partie.etat;
  const idees = V.propositionsChantier(e, donnees.chantiers);
  const { contenu, fermer } = ouvrirFeuille('On construit quoi ?', { classe: '.chantier' });
  contenu.append(
    h('p.elle-dit', {}, typo(Object.keys(e.chantier.finis).length ? 'J’ai encore des idées. Elles prennent de la place.' : 'J’ai trois idées. Tu en choisis une, et on la fait à deux, un peu chaque jour.')),
    h('div.projets', {}, idees.map((c, i) => h('button.projet.verre', {
      style: `animation-delay:${i * 70}ms`,
      onclick: () => {
        partie.agir((x) => V.commencerChantier(x, c.id));
        son.niveau();
        fermer();
        ouvrirChantier();
      },
    }, image(couches(c, REGLES.etapes, { attente: false }), { taille: 74 }), h('span', {}, h('strong', {}, typo(c.nom)), h('small', {}, typo(c.idee)))))),
    ...dejaFinis(e, ''));
}

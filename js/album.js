// L'album des photos du studio. Elles sont rangées à part de la partie : les images sont lourdes,
// et rien de ce qui arrive ici ne peut abîmer la sauvegarde.
import { app } from './app.js';
import { son } from './son.js';
import { ajouterPage } from './feuilles.js';
import { el, message, estIPhone } from './ecran.js';
import { h, typo, dateTexte } from './outils.js';

const BASE = 'veille-album';
const MAGASIN = 'photos';
export const PHOTOS_MAX = 60;

let base = null;
function ouvrir() {
  base ??= new Promise((ok) => {
    if (!('indexedDB' in globalThis)) return ok(null);
    setTimeout(() => ok(null), 4000);
    try {
      const r = indexedDB.open(BASE, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(MAGASIN, { keyPath: 'id', autoIncrement: true });
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ok(null);
    } catch {
      ok(null);
    }
  });
  return base;
}

async function operation(mode, action) {
  const b = await ouvrir();
  if (!b) return undefined;
  return new Promise((ok) => {
    try {
      const t = b.transaction(MAGASIN, mode);
      const r = action(t.objectStore(MAGASIN));
      t.oncomplete = () => ok(r?.result ?? true);
      t.onerror = () => ok(undefined);
      t.onabort = () => ok(undefined);
    } catch {
      ok(undefined);
    }
  });
}

export const listerPhotos = async () => (await operation('readonly', (m) => m.getAll())) || [];
const retirerPhoto = (id) => operation('readwrite', (m) => m.delete(id));
export const effacerAlbum = () => operation('readwrite', (m) => m.clear());

/** Renvoie « gardee », « pleine » (on ne jette jamais une photo à ta place) ou « echec ». */
export async function garderPhoto(blob, le) {
  const n = await operation('readonly', (m) => m.count());
  if (Number(n) >= PHOTOS_MAX) return 'pleine';
  return (await operation('readwrite', (m) => m.add({ le, blob }))) === undefined ? 'echec' : 'gardee';
}

/** Partage ou enregistre une image. */
export async function partagerImage(blob, url, nom) {
  const fichier = new File([blob], nom, { type: blob.type });
  if (estIPhone() && navigator.canShare?.({ files: [fichier] })) {
    try {
      await navigator.share({ files: [fichier] });
      return;
    } catch (erreur) {
      if (erreur.name === 'AbortError') return;
    }
  }
  const lien = h('a', { href: url, download: nom });
  document.body.append(lien);
  lien.click();
  lien.remove();
  message('Photo enregistrée.');
}

export const nomPhoto = (le, blob) => `veille-photo-${le}.${blob.type.includes('png') ? 'png' : 'jpg'}`;

let adresses = [];

function voir(photo, url, rafraichirPage) {
  let sur = false;
  const fermer = () => vue.remove();
  const retirer = h('button.verre.discret', {
    onclick: async () => {
      // Deux touches : on ne perd pas une photo par accident.
      if (!sur) {
        sur = true;
        retirer.textContent = 'Vraiment la retirer ?';
        return;
      }
      await retirerPhoto(photo.id);
      fermer();
      rafraichirPage();
    },
  }, 'Retirer de l’album');
  const vue = h('div.tirage', {},
    h('img', { src: url, alt: 'Une photo d’elle' }),
    h('button.verre.plein', { onclick: () => partagerImage(photo.blob, url, nomPhoto(photo.le, photo.blob)) }, 'Enregistrer ou partager'),
    h('button.verre', { onclick: fermer }, 'Fermer'),
    retirer);
  el.app.append(vue);
}

ajouterPage({
  cle: 'album',
  nom: 'Album',
  async rendre(contenu, revenir) {
    contenu.scrollTop = 0;
    contenu.replaceChildren(h('div.vide', {}, '…'));
    const photos = (await listerPhotos()).sort((a, b) => b.le - a.le);
    // On a pu changer de page pendant la lecture.
    if (!contenu.isConnected || app.feuille?.contenu !== contenu
      || contenu.closest('.feuille')?.querySelector('.onglet[aria-selected=true]')?.dataset.cle !== 'album') return;
    adresses.forEach((u) => URL.revokeObjectURL(u));
    adresses = photos.map((p) => URL.createObjectURL(p.blob));
    contenu.replaceChildren(...(photos.length
      ? [h('p.surtitre', {}, `${photos.length} sur ${PHOTOS_MAX}`), h('div.album', {}, photos.map((p, i) => h('button.cliche', {
        'aria-label': `Photo du ${dateTexte(p.le)}`,
        onclick: () => { son.touche(); voir(p, adresses[i], revenir); },
      }, h('img', { src: adresses[i], alt: '', loading: 'lazy' }))))]
      : [h('div.vide', {}, typo('Aucune photo. Le studio est en haut de l’écran, sous l’appareil photo.'))]));
  },
});

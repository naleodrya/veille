// Garde la partie sur l'appareil, en plusieurs exemplaires :
//   localStorage : deux emplacements écrits à tour de rôle (une écriture coupée n'abîme jamais les deux)
//   IndexedDB    : une copie de secours, plus une par jour sur les sept derniers jours
// Au chargement, on relit tout et on garde l'exemplaire valide le plus récent.
import { encoder, decoder } from '../core/index.js';

const CLES = ['veille:a', 'veille:b'];
const BASE = 'veille';
const MAGASIN = 'parties';
const COPIES_JOUR = 7;

let numero = 0;
let base = null;

function ouvrirBase() {
  base ??= new Promise((ok) => {
    if (!('indexedDB' in globalThis)) return ok(null);
    setTimeout(() => ok(null), 4000); // iOS laisse parfois l'ouverture sans réponse
    let r;
    try {
      r = indexedDB.open(BASE, 1);
    } catch {
      return ok(null);
    }
    r.onupgradeneeded = () => r.result.createObjectStore(MAGASIN);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ok(null);
    r.onblocked = () => ok(null);
  });
  return base;
}

async function operation(mode, action) {
  const b = await ouvrirBase();
  if (!b) return undefined;
  return new Promise((ok) => {
    try {
      const t = b.transaction(MAGASIN, mode);
      const r = action(t.objectStore(MAGASIN));
      t.oncomplete = () => ok(r?.result);
      t.onerror = () => ok(undefined);
      t.onabort = () => ok(undefined);
    } catch {
      ok(undefined);
    }
  });
}

function lireLocal(cle) {
  try {
    return localStorage.getItem(cle);
  } catch {
    return null;
  }
}

/** Renvoie { etat, le } ou null s'il n'y a pas de partie. */
export async function charger() {
  const textes = CLES.map(lireLocal);
  textes.push(await operation('readonly', (m) => m.get('courante')));
  const cles = (await operation('readonly', (m) => m.getAllKeys())) || [];
  for (const cle of cles.filter((c) => String(c).startsWith('jour:'))) {
    textes.push(await operation('readonly', (m) => m.get(cle)));
  }

  let meilleure = null;
  let abimees = 0;
  for (const texte of textes) {
    if (!texte) continue;
    try {
      const s = decoder(texte);
      if (!meilleure || s.numero > meilleure.numero) meilleure = s;
    } catch (erreur) {
      abimees += 1;
      console.warn('Exemplaire illisible, ignoré :', erreur.message);
    }
  }
  if (!meilleure) return abimees ? { etat: null, abimees } : null;
  numero = meilleure.numero;
  return { ...meilleure, abimees };
}

/** Écrit la partie. Renvoie false si aucun emplacement n'a accepté. */
export function sauver(etat, maintenant) {
  numero += 1;
  const texte = encoder(etat, { numero, le: maintenant });
  let ecrit = false;
  try {
    localStorage.setItem(CLES[numero % 2], texte);
    ecrit = true;
  } catch (erreur) {
    console.warn('localStorage refuse :', erreur?.name);
  }
  // Une copie différée suffit pour IndexedDB.
  planifierCopie(texte, etat);
  return ecrit;
}

let copieEnAttente = null;
let minuterie = 0;
function planifierCopie(texte, etat) {
  copieEnAttente = { texte, jour: etat.jour.numero };
  if (minuterie) return;
  minuterie = setTimeout(copierMaintenant, 1500);
}

export async function copierMaintenant() {
  clearTimeout(minuterie);
  minuterie = 0;
  if (!copieEnAttente) return;
  const { texte, jour } = copieEnAttente;
  copieEnAttente = null;
  await operation('readwrite', (m) => {
    m.put(texte, 'courante');
    m.put(texte, `jour:${String(jour).padStart(7, '0')}`);
  });
  const cles = ((await operation('readonly', (m) => m.getAllKeys())) || []).filter((c) => String(c).startsWith('jour:')).sort();
  for (const vieille of cles.slice(0, -COPIES_JOUR)) await operation('readwrite', (m) => m.delete(vieille));
}

/** Copie à part, avant une action risquée (import, mode développeur). */
export const mettreDeCote = (etat, maintenant, nom) =>
  operation('readwrite', (m) => m.put(encoder(etat, { numero, le: maintenant }), `cote:${nom}`));

export async function reprendreDeCote(nom) {
  const texte = await operation('readonly', (m) => m.get(`cote:${nom}`));
  return texte ? decoder(texte).etat : null;
}

export async function toutEffacer() {
  clearTimeout(minuterie);
  minuterie = 0;
  copieEnAttente = null;
  for (const cle of CLES) {
    try {
      localStorage.removeItem(cle);
    } catch { /* rien à effacer */ }
  }
  await operation('readwrite', (m) => m.clear());
  numero = 0;
}

/** Demande à Safari de ne pas effacer la partie s'il manque de place. */
export async function proteger() {
  try {
    if (await navigator.storage?.persisted?.()) return true;
    return Boolean(await navigator.storage?.persist?.());
  } catch {
    return false;
  }
}

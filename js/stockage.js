// Garde la partie sur l'appareil, en plusieurs exemplaires :
//   localStorage : deux emplacements écrits à tour de rôle (une écriture coupée n'abîme jamais les deux)
//   IndexedDB    : une copie de secours, une par jour sur les sept derniers jours, et celles mises de côté
//                  avant une action risquée (import, essai en mode développeur, retour en arrière)
// Au chargement, on relit tout et on garde l'exemplaire valide le plus récent.
import { encoder, decoder, numeroJour } from '../core/index.js';

const CLES = ['veille:a', 'veille:b'];
const BASE = 'veille';
const MAGASIN = 'parties';
const COPIES_JOUR = 7;
const COTE = 'cote:';
const ESSAI = 'veille:essai';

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
  const jours = cles.filter((c) => String(c).startsWith('jour:'));
  textes.push(...await Promise.all(jours.map((cle) => operation('readonly', (m) => m.get(cle)))));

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
  planifierCopie(texte);
  return ecrit;
}

let copieEnAttente = null;
let minuterie = 0;
function planifierCopie(texte) {
  copieEnAttente = texte;
  if (minuterie) return;
  minuterie = setTimeout(copierMaintenant, 1500);
}

export async function copierMaintenant() {
  clearTimeout(minuterie);
  minuterie = 0;
  if (!copieEnAttente) return;
  const texte = copieEnAttente;
  copieEnAttente = null;
  // Les copies du jour suivent le vrai calendrier, et une partie d'essai n'en prend jamais la place.
  const jour = numeroJour(Date.now(), -new Date().getTimezoneOffset());
  await operation('readwrite', (m) => {
    m.put(texte, 'courante');
    if (!essai) m.put(texte, `jour:${String(jour).padStart(7, '0')}`);
  });
  const loin = (cle) => Math.abs(Number(cle.slice(5)) - jour);
  const cles = (await toutesLesCles()).filter((c) => c.startsWith('jour:')).sort((a, b) => loin(a) - loin(b));
  for (const vieille of cles.slice(COPIES_JOUR)) await operation('readwrite', (m) => m.delete(vieille));
}

const toutesLesCles = async () => ((await operation('readonly', (m) => m.getAllKeys())) || []).map(String);

/** Copie à part, avant une action risquée. Renvoie false si rien n'a pu être gardé. */
export async function mettreDeCote(etat, maintenant, nom) {
  const texte = encoder(etat, { numero, le: maintenant });
  if (await operation('readwrite', (m) => m.put(texte, COTE + nom)) !== undefined) return true;
  try {
    localStorage.setItem(`veille:${COTE}${nom}`, texte);
    return true;
  } catch {
    return false;
  }
}

/** Une copie mise de côté : { cle, etat, le }, ou null. */
export async function lireDeCote(nom) {
  const texte = (await operation('readonly', (m) => m.get(COTE + nom))) ?? lireLocal(`veille:${COTE}${nom}`);
  try {
    return texte ? { cle: COTE + nom, ...decoder(texte) } : null;
  } catch {
    return null;
  }
}

/** Toutes les copies où l'on peut revenir, de la plus récente à la plus ancienne. */
export async function copies() {
  const liste = await Promise.all(['avant-import', 'avant-essai', 'avant-retour'].map(lireDeCote));
  for (const cle of (await toutesLesCles()).filter((c) => c.startsWith('jour:') || c === `${COTE}avant-atelier`)) {
    try {
      liste.push({ cle, ...decoder(await operation('readonly', (m) => m.get(cle))) });
    } catch { /* copie abîmée : on ne la propose pas */ }
  }
  return liste.filter((c) => c?.etat.arriveeFinie).sort((a, b) => b.le - a.le);
}

/* Partie d'essai : le mode développeur l'a changée, la vraie attend de côté. */

let essai = lireLocal(ESSAI) !== null;
let abri = null;
export const enEssai = () => essai;

/** Met la vraie partie à l'abri, une seule fois, avant le premier changement. Renvoie false si c'est impossible. */
export function commencerEssai(etat, maintenant) {
  if (essai) return abri ?? Promise.resolve(true);
  try {
    localStorage.setItem(ESSAI, String(Date.now()));
  } catch {
    return Promise.resolve(false);
  }
  essai = true;
  abri = mettreDeCote(etat, maintenant, 'avant-essai').then((ok) => {
    if (!ok) finirEssai();
    return ok;
  });
  return abri;
}

/** Un essai commencé avec la 0.4, où la copie portait un autre nom. À appeler si l'heure est déjà truquée au démarrage. */
export async function reconnaitreEssai() {
  if (essai) return;
  const ancienne = await operation('readonly', (m) => m.get(`${COTE}avant-atelier`));
  if (!ancienne || essai) return;
  try {
    localStorage.setItem(ESSAI, String(Date.now()));
  } catch {
    return;
  }
  essai = true;
  await operation('readwrite', (m) => {
    m.put(ancienne, `${COTE}avant-essai`);
    m.delete(`${COTE}avant-atelier`);
  });
}

export function finirEssai() {
  essai = false;
  abri = null;
  try {
    localStorage.removeItem(ESSAI);
  } catch { /* rien à effacer */ }
}

export async function toutEffacer() {
  clearTimeout(minuterie);
  minuterie = 0;
  copieEnAttente = null;
  finirEssai();
  try {
    for (const cle of Object.keys(localStorage)) if (CLES.includes(cle) || ['veille:toi', 'veille:incompris'].includes(cle) || cle.startsWith(`veille:${COTE}`)) localStorage.removeItem(cle);
  } catch { /* rien à effacer */ }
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

// Mettre une partie en texte et la relire, avec contrôle d'intégrité.
// Ne touche ni au disque ni au navigateur : voir js/stockage.js pour ça.
import { VERSION, mettreANiveau } from './etat.js';

const PREFIXE = 'VEILLE1.';

/** Somme de contrôle rapide (cyrb53) : détecte une copie abîmée ou tronquée. */
export function somme(texte) {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < texte.length; i++) {
    const n = texte.charCodeAt(i);
    a = Math.imul(a ^ n, 2654435761);
    b = Math.imul(b ^ n, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

/** « numero » augmente à chaque écriture : au chargement, le plus grand gagne. */
export function encoder(etat, { numero = 0, le = 0 } = {}) {
  const contenu = JSON.stringify(etat);
  return JSON.stringify({ app: 'veille', version: VERSION, numero, le, somme: somme(contenu), etat: contenu });
}

/** Renvoie { etat, numero, le } ou lève une erreur claire. */
export function decoder(texte) {
  let boite;
  try {
    boite = JSON.parse(texte);
  } catch {
    throw new Error('Ce texte n’est pas une sauvegarde lisible.');
  }
  if (boite?.app !== 'veille' || typeof boite.etat !== 'string') {
    throw new Error('Ce n’est pas une sauvegarde de Filante.');
  }
  if (somme(boite.etat) !== boite.somme) throw new Error('Sauvegarde abîmée ou incomplète.');
  return { etat: mettreANiveau(JSON.parse(boite.etat)), numero: boite.numero || 0, le: boite.le || 0 };
}

/* Code à copier-coller : le même contenu en base64, sans dépendre du navigateur. */
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

function enOctets(texte) {
  const brut = unescape(encodeURIComponent(texte));
  return Array.from(brut, (c) => c.charCodeAt(0));
}

export function versCode(etat, options) {
  const o = enOctets(encoder(etat, options));
  let s = PREFIXE;
  for (let i = 0; i < o.length; i += 3) {
    const n = (o[i] << 16) | ((o[i + 1] ?? 0) << 8) | (o[i + 2] ?? 0);
    s += ALPHABET[(n >> 18) & 63] + ALPHABET[(n >> 12) & 63];
    if (i + 1 < o.length) s += ALPHABET[(n >> 6) & 63];
    if (i + 2 < o.length) s += ALPHABET[n & 63];
  }
  return s;
}

/** Accepte un code « VEILLE1.… » ou le contenu d'un fichier exporté. */
export function depuisCode(saisie) {
  const texte = String(saisie).trim();
  if (texte.startsWith('{')) return decoder(texte);
  const propre = texte.replace(/\s+/g, '');
  if (!propre.startsWith(PREFIXE)) throw new Error('Un code Filante commence par « VEILLE1. »');
  const corps = propre.slice(PREFIXE.length);
  let brut = '';
  for (let i = 0; i < corps.length; i += 4) {
    const v = [0, 1, 2, 3].map((k) => (i + k < corps.length ? ALPHABET.indexOf(corps[i + k]) : 0));
    if (v.includes(-1)) throw new Error('Ce code contient des caractères inattendus.');
    const n = (v[0] << 18) | (v[1] << 12) | (v[2] << 6) | v[3];
    brut += String.fromCharCode((n >> 16) & 255);
    if (i + 2 < corps.length) brut += String.fromCharCode((n >> 8) & 255);
    if (i + 3 < corps.length) brut += String.fromCharCode(n & 255);
  }
  let json;
  try {
    json = decodeURIComponent(escape(brut));
  } catch {
    throw new Error('Code incomplet : vérifie que tu l’as copié en entier.');
  }
  return decoder(json);
}

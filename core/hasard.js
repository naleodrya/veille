// Hasard reproductible : la graine vit dans l'état, donc la même partie
// donne toujours la même suite d'événements.

/** Tire un nombre entre 0 et 1 et fait avancer etat.graine. */
export function tirer(etat) {
  etat.graine = (etat.graine + 0x6d2b79f5) | 0;
  return melanger(etat.graine);
}

/** Version sans état : même entrée, même sortie. */
export function melanger(n) {
  let t = n | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Transforme un texte en nombre. */
export function empreinte(texte) {
  let h = 2166136261;
  for (let i = 0; i < texte.length; i++) {
    h ^= texte.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h | 0;
}

export function choisir(liste, hasard) {
  return liste.length ? liste[Math.min(liste.length - 1, Math.floor(hasard * liste.length))] : undefined;
}

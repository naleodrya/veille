// Petits outils partagés par l'interface.

/** Crée un élément : h('button.verre', { onclick }, 'texte', enfant) */
export function h(description, attributs = {}, ...enfants) {
  const [balise, ...classes] = description.split('.');
  const el = document.createElement(balise || 'div');
  if (classes.length) el.className = classes.join(' ');
  for (const [cle, v] of Object.entries(attributs || {})) {
    if (v == null || v === false) continue;
    if (cle.startsWith('on')) el.addEventListener(cle.slice(2), v);
    else if (cle === 'html') el.innerHTML = v;
    else if (cle === 'style') el.style.cssText = v;
    else el.setAttribute(cle, v === true ? '' : v);
  }
  for (const e of enfants.flat()) if (e != null && e !== false) el.append(e);
  return el;
}

/** Typographie française : apostrophes courbes, espaces insécables. */
export function typo(texte) {
  return texte
    .replace(/'/g, '’')
    .replace(/\.\.\./g, '…')
    .replace(/ ([?!;])/g, '\u202f$1')
    .replace(/ (:|»|%)/g, '\u00a0$1')
    .replace(/« /g, '«\u00a0')
    .replace(/(\d) (h|min|jours?|heures?|minutes?|secondes?)\b/g, '$1\u00a0$2');
}

/** 12 450, avec une espace fine insécable. */
export const nombre = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '\u202f');

export const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

export const borner = (v, a, b) => Math.min(b, Math.max(a, v));

/** « 3 h 12 », « 25 min », « 4 jours » */
export function dureeTexte(heures) {
  if (heures < 1 / 60) return "à l'instant";
  if (heures < 1) return `${Math.round(heures * 60)} min`;
  if (heures < 24) {
    const total = Math.round(heures * 60);
    const h2 = Math.floor(total / 60);
    const m = total % 60;
    return m && h2 < 10 ? `${h2} h ${String(m).padStart(2, '0')}` : `${h2} h`;
  }
  const j = Math.round(heures / 24);
  return `${j} jour${j > 1 ? 's' : ''}`;
}

export function dateTexte(ms) {
  return new Date(ms).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
}

/** Joue une animation d'entrée ou de sortie définie en CSS, puis résout. */
export function sortir(el, classe = 'sort', ms = 260) {
  if (!el || !el.isConnected) return Promise.resolve();
  el.classList.add(classe);
  return attendre(ms).then(() => el.remove());
}

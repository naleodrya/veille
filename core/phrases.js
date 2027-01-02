// Découper et comparer des phrases écrites vite : fautes, abréviations, apostrophes oubliées.
// Partagé par ecoute.js (les thèmes) et reflexion.js (ce qu'elle retient, ce qu'elle sait faire).
export const sansAccents = (t) => t.toLowerCase().replaceAll('œ', 'oe').replaceAll('æ', 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const lettres = (t) => sansAccents(t).replace(/[^a-z0-9*]+/g, ' ').trim();
/** « saluuuut » devient « salut » ; « coool », « col » : l'à-peu-près rattrape le reste. */
const calmer = (mot) => mot.replace(/([a-z])\1{2,}/g, '$1').replace(/([aiun])\1$/, '$1');
/** « jmange », « jregarde » : aucun mot français ne commence comme ça, c'est un « je » pressé. */
const PRESSE = /^j([bcdfghklmnpqrstvwxz][a-z]{2,})$/;

const VOYELLE = /^[aeiouyh]/;
/** Mots qui décident si « tes » veut dire « tu es », et « tas » « tu as ». */
const APRES_TU_ES = new Set('trop qui belle la ou nulle mignonne drole gentille bete moche vraiment tellement geniale cool pas une un reelle vivante vraie'.split(' '));
const APRES_TU_AS = new Set('un une faim peur quoi pas des deja quel quelle froid raison'.split(' '));
export const VIDES = new Set(('a ai ait au aussi aux avec bien c ca ce cela ces cet cette comme d dans de des donc du elle elles en encore enfin est et etait ete etre eu fait faire faut ici il ils j jai je juste l la le les leur lui m ma mais me meme mes moi mon n ne nos notre nous on ont ou oui non par pas peu peut plus pour quand que quel quelle quelqu quelque qu qui quoi s sa sais sans se ses si son sont suis sur t ta te tes toi ton tout toute tous tres trop tu un une va vais vas veux voila votre vous y pourquoi comment combien est ce aujourd hui hier demain soir matin chose truc voir dit dire vraiment tellement manque manques manquer').split(' '));

/** Découpe en mots simples. Chaque mot se souvient du mot écrit : [{ n: 'fatigue', o: 'Fatiguée' }]. */
export function decouper(texte, abreviations = {}) {
  const bruts = texte.replace(/[’ʼ`]/g, "'").split(/[^\p{L}\p{N}'-]+/u).filter(Boolean);
  const sortie = [];
  bruts.forEach((brut, i) => {
    const o = brut.replace(/^['-]+|['-]+$/g, '');
    const mot = calmer(sansAccents(o));
    const suivant = sansAccents(bruts[i + 1] ?? '');
    const avant = sortie.at(-1)?.n;
    let long = Object.hasOwn(abreviations, mot) ? abreviations[mot] : null;
    if (!long && PRESSE.test(mot)) long = `je ${mot.slice(1)}`;
    if (mot === 'cv' && i === 0 && bruts.length < 4) long = 'ca va';
    if (mot === 't' && VOYELLE.test(suivant)) long = null;
    if (mot === 'c' && suivant.startsWith('e')) long = null;
    if (mot === 'g' && !suivant) long = null;
    // « t'es », « t'aimes » : le « t » est un « tu » ; dans « je t'aime », non.
    if (/^t'(es|as|\w+s)$/.test(mot) && avant !== 'je') long = `tu ${mot.slice(2)}`;
    if (mot === 'tes') long = APRES_TU_ES.has(suivant) ? 'tu es' : null;
    if (mot === 'tas') long = APRES_TU_AS.has(suivant) ? 'tu as' : null;
    if (mot === 'sa') long = suivant.startsWith('va') || suivant.startsWith('fait') ? 'ca' : null;
    if (mot === 'ds') long = ['un', 'le', 'mon', 'ton', 'de', 'en', 'gros'].includes(avant) ? 'controle' : 'dans';
    for (const n of lettres(long ?? mot).split(' ')) if (n) sortie.push({ n, o });
  });
  return sortie;
}

/* ------------------------------ Correspondances ------------------------------ */

/** Une faute de frappe près : une lettre changée, oubliée, ajoutée, ou deux échangées. */
export function presque(a, b) {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1 || a[0] !== b[0]) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  let ja = a.length - 1;
  let jb = b.length - 1;
  while (ja >= i && jb >= i && a[ja] === b[jb]) { ja--; jb--; }
  const ra = ja - i + 1;
  const rb = jb - i + 1;
  if (ra <= 1 && rb <= 1) return true;
  return ra === 2 && rb === 2 && a[i] === b[i + 1] && a[i + 1] === b[i];
}

const pareil = (mot, cle) => (cle.endsWith('*') ? mot.startsWith(cle.slice(0, -1)) : mot === cle);

/** Où une expression se trouve dans la phrase, ou -1. « cle* » : tout ce qui commence ainsi. */
export function trouver(mots, expression, depart = 0) {
  const cles = lettres(expression).split(' ');
  for (let i = depart; i + cles.length <= mots.length; i++) if (cles.every((c, k) => pareil(mots[i + k].n, c))) return i;
  return -1;
}

export const contient = (mots, liste = []) => liste.find((x) => trouver(mots, x) >= 0) ?? null;

/* -------------------------------- Les jours ------------------------------- */

const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const CHIFFRES = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, dix: 10 };

/** Dans combien de jours, ou null. « semaine » : le jour qu'il est. */
export function quandDans(mots, semaine) {
  if (trouver(mots, 'apres demain') >= 0) return 2;
  if (trouver(mots, 'demain') >= 0) return 1;
  if (['ce soir', 'tout a l heure', 'aujourd hui', 'cet apres midi', 'ce matin'].some((x) => trouver(mots, x) >= 0)) return 0;
  if (trouver(mots, 'semaine prochaine') >= 0 || trouver(mots, 'dans une semaine') >= 0) return 7;
  const i = trouver(mots, 'dans');
  if (i >= 0 && /^jours?$/.test(mots[i + 2]?.n ?? '')) {
    const n = CHIFFRES[mots[i + 1].n] ?? Number(mots[i + 1].n);
    if (n > 0 && n <= 30) return n;
  }
  const j = JOURS.findIndex((x) => trouver(mots, x) >= 0);
  const passe = j >= 0 && trouver(mots, `${JOURS[j]} dernier`) >= 0;
  return j >= 0 && !passe ? ((j - JOURS.indexOf(semaine) + 6) % 7) + 1 : null;
}

/** Les mots où une idée s'arrête. */
export const COUPE = new Set('et mais parce car quand que qui si alors donc sauf surtout depuis pour'.split(' '));

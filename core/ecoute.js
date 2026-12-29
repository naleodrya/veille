// Écris-lui : comprendre une phrase libre, sans réseau et sans intelligence artificielle.
// On nettoie, on regarde d'abord si quelqu'un va mal, puis on cherche un sujet connu. Rien ne sort du téléphone.
import { empreinte } from './hasard.js';

const sansAccents = (t) => t.toLowerCase().replaceAll('œ', 'oe').replaceAll('æ', 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const lettres = (t) => sansAccents(t).replace(/[^a-z0-9*]+/g, ' ').trim();
/** « saluuuut » devient « salut » ; « coool », « col » : l'à-peu-près rattrape le reste. */
const calmer = (mot) => mot.replace(/([a-z])\1{2,}/g, '$1');

/** Les rayons de `data/ecoute/` : des thèmes en plus, rangés par famille. */
export const RAYONS = ['manger', 'ecole', 'loisirs', 'nature', 'quotidien', 'gens', 'coeur', 'monde', 'elle', 'bavardage'];
/** Tout ce qu'elle reconnaît : la base d'abord, puis les rayons. */
export const assemblerEcoute = (base, rayons) => ({ ...base, sujets: [...base.sujets, ...rayons.flat()] });

const VOYELLE = /^[aeiouyh]/;
/** Mots qui décident si « tes » veut dire « tu es », et « tas » « tu as ». */
const APRES_TU_ES = new Set('trop qui belle la ou nulle mignonne drole gentille bete moche vraiment tellement geniale cool pas une un reelle vivante vraie'.split(' '));
const APRES_TU_AS = new Set('un une faim peur quoi pas des deja quel quelle froid raison'.split(' '));
const VIDES = new Set(('a ai ait au aussi aux avec bien c ca ce cela ces cet cette comme d dans de des donc du elle elles en encore enfin est et etait ete etre eu fait faire faut ici il ils j jai je juste l la le les leur lui m ma mais me meme mes moi mon n ne nos notre nous on ont ou oui non par pas peu peut plus pour quand que quel quelle quelqu quelque qu qui quoi s sa sais sans se ses si son sont suis sur t ta te tes toi ton tout toute tous tres trop tu un une va vais vas veux voila votre vous y pourquoi comment combien est ce aujourd hui hier demain soir matin chose truc voir dit dire vraiment tellement manque manques manquer').split(' '));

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
function presque(a, b) {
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

const contient = (mots, liste = []) => liste.find((x) => trouver(mots, x) >= 0) ?? null;

/* -------------------------------- D'abord -------------------------------- */

/**
 * Quelqu'un va-t-il mal ? 'danger', 'violence', 'fond', ou null.
 * Dans le doute, on demande : mieux vaut ouvrir une page pour rien que rater quelqu'un.
 */
export function alerteDans(mots, alertes) {
  // Les façons de parler s'enlèvent d'abord ; ce qui reste est lu sérieusement.
  let reste = mots;
  for (const facon of alertes.facons) {
    const n = lettres(facon).split(' ').length;
    for (let i = trouver(reste, facon); i >= 0; i = trouver(reste, facon)) reste = [...reste.slice(0, i), { n: '-', o: '' }, ...reste.slice(i + n)];
  }
  for (const niveau of ['danger', 'violence', 'fond']) if (contient(reste, alertes[niveau])) return niveau;
  return null;
}

/* --------------------------------- Le sujet -------------------------------- */

/** Le sujet le mieux reconnu : { sujet, echo, negation, force } ou null. */
function sujetDans(mots, sujets) {
  let mieux = null;
  const retenir = (sujet, i, n, force) => {
    if (mieux && mieux.force >= force) return;
    // « J'arrive pas à me concentrer » parle bien de concentration.
    const bloque = mots.slice(Math.max(0, i - 5), i).some((m) => ['arrive', 'arrives', 'peux', 'reussis'].includes(m.n));
    const negation = n < 3 && !bloque && mots.slice(Math.max(0, i - 2), i).some((m) => ['pas', 'jamais', 'aucun', 'aucune'].includes(m.n));
    mieux = { sujet, force, negation, echo: mots[i].o === mots[i + n - 1].o ? mots[i].o : mots.slice(i, i + n).map((m) => m.o).filter((o, k, t) => o !== t[k - 1]).join(' ') };
  };
  for (const sujet of sujets) {
    for (const cle of sujet.cles) {
      const cles = lettres(cle).split(' ');
      const i = trouver(mots, cle);
      if (i >= 0) {
        // « salut » compte moins que ce qui le suit : « salut, je suis crevé » parle de fatigue.
        // « ~ma mère » : une simple mention. « Je me dispute avec ma mère » parle de dispute.
        retenir(sujet, i, cles.length, (cle.startsWith('~') ? 0.3 : 1) * (cle.replace(/[^\p{L}]/gu, '').length + cles.length * 2) * (sujet.leger ? 0.3 : sujet.fort ? 1.7 : 1));
      } else if (cles.length === 1 && cles[0].length >= 6) {
        const nu = cles[0].replace('*', '');
        const k = mots.findIndex((m) => m.n.length >= 6 && !VIDES.has(m.n) && presque(m.n, nu));
        if (k >= 0) retenir(sujet, k, 1, nu.length * 0.6);
      }
    }
  }
  return mieux;
}

const utiles = (mots) => mots.map((m) => m.n).filter((n) => !['tu', 'c', 'est', 'est', 'ce', 'que', 'qu', 'ca', 'as', 'un', 'une', 'la', 'le', 'de', 'des', 'les', 'l', 'd', 'moi', 'quoi', 'parfois', 'fois'].includes(n));

/** Une de ses questions préférées, posée presque avec les mêmes mots. */
function demandeDans(mots, demandes) {
  const a = new Set(utiles(mots));
  let mieux = null;
  for (const d of demandes) {
    const b = new Set(utiles(decouper(d.question)));
    if (!b.size) continue;
    const communs = [...a].filter((x) => [...b].some((y) => x === y || (x.length >= 6 && presque(x, y)))).length;
    const note = communs / Math.max(a.size, b.size);
    if (note >= 0.6 && (!mieux || note > mieux.note)) mieux = { demande: d, note };
  }
  return mieux;
}

/* ------------------------------ Ce qu'elle retient ----------------------------- */

const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const CHIFFRES = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, dix: 10 };

/** Dans combien de jours, ou null. « semaine » : le jour qu'il est. */
function quandDans(mots, semaine) {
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

function rendezVousDans(mots, evenements, semaine) {
  const dans = quandDans(mots, semaine);
  if (dans === null) return null;
  for (const ev of evenements) {
    if (!contient(mots, ev.cles)) continue;
    const matiere = ev.matieres ? Object.entries(ev.matieres).find(([, cles]) => contient(mots, cles))?.[0] : null;
    return { id: ev.id, quoi: matiere ? `${ev.nom} ${matiere}` : ev.nom, dans };
  }
  return null;
}

const COUPE = new Set('et mais parce car quand que qui si alors donc sauf surtout depuis pour'.split(' '));
/** « J'adore les trains » : { quoi: 'les trains', sens: 1 }. Seulement quelque chose de court et de simple. */
function goutDans(mots) {
  for (const [debut, sens] of [['j aime pas', -1], ['j aime plus', -1], ['je deteste', -1], ['je n aime pas', -1], ['je supporte pas', -1], ['j aime', 1], ['j adore', 1], ['je kiffe', 1], ['je prefere', 1]]) {
    const i = trouver(mots, debut);
    if (i < 0) continue;
    let suite = mots.slice(i + lettres(debut).split(' ').length);
    while (['bien', 'trop', 'beaucoup', 'vraiment', 'surtout', 'du', 'tout'].includes(suite[0]?.n)) suite = suite.slice(1);
    const fin = suite.findIndex((m) => COUPE.has(m.n));
    if (fin >= 0) suite = suite.slice(0, fin);
    if (!suite.length || suite.length > 5 || ['pas', 'ca', 'toi', 'te', 't', 'l', 'personne', 'etre', 'ta', 'ton', 'tes', 'me', 'm', 'se'].includes(suite[0].n) || !suite.some((m) => !VIDES.has(m.n) && m.n.length > 2)) return null;
    const quoi = suite.map((m) => m.o).filter((o, k, t) => o !== t[k - 1]).join(' ').slice(0, 32);
    return { quoi, sens };
  }
  return null;
}

function prenomDans(mots) {
  for (const debut of ['je m appelle', 'mon prenom c est', 'mon prenom est', 'mon nom c est', 'appelle moi']) {
    const i = trouver(mots, debut);
    const m = i >= 0 && mots[i + lettres(debut).split(' ').length];
    if (m && m.n.length > 1 && !VIDES.has(m.n) && !['comment', 'plus', 'demain'].includes(m.n)) {
      const nom = m.o.slice(0, 16);
      return nom[0].toUpperCase() + nom.slice(1);
    }
  }
  return null;
}

/* --------------------------------- Tout ensemble -------------------------------- */

const SONDES = [['aime', ['tu aimes', 'tu adores', 'tu preferes', 'tu detestes', 'tu kiffes']], ['pourquoi', ['pourquoi']], ['comment', ['comment']], ['combien', ['combien']], ['ou', ['c est ou', 'tu es ou', 'ou est', 'ou sont', 'd ou']], ['quand', ['c est quand', 'quand est ce', 'quand']], ['qui', ['c est qui', 'qui est', 'qui a']], ['quoi', ['c est quoi', 'qu est ce', 'quoi', 'quel*']], ['oui-non', ['est ce', 'tu']]];

/**
 * Comprend une phrase. Renvoie :
 *   alerte  : 'danger' | 'violence' | 'fond' | null. S'il y en a une, rien d'autre n'est lu ni retenu.
 *   type    : 'rendezvous' | 'prenom' | 'demande' | 'sujet' | 'gout' | 'question' | 'court' | 'confie' | 'incompris'
 */
export function comprendre(texte, { ecoute, demandes = [], semaine = 'lundi' }) {
  let mots = decouper(texte, ecoute.abreviations);
  const alerte = alerteDans(mots, ecoute.alertes);
  if (alerte) return { alerte, type: 'alerte' };
  // « En train de » n'est pas un voyage.
  const i = trouver(mots, 'en train de');
  if (i >= 0) mots = [...mots.slice(0, i), ...mots.slice(i + 3)];
  const question = /\?/.test(texte) || /^(pourquoi|comment|combien|quand|quel|est ce|qui|c est quoi|tu (aimes|sais|as|es|connais|veux|peux|preferes))/.test(mots.map((m) => m.n).join(' '));
  const echo = [...mots].filter((m) => !VIDES.has(m.n) && m.n.length > 2).sort((a, b) => b.n.length - a.n.length)[0]?.o ?? null;
  const base = { alerte: null, question, echo };
  if (!mots.length) return { ...base, type: 'incompris', vide: true };

  const rdv = question ? null : rendezVousDans(mots, ecoute.evenements, semaine);
  if (rdv) return { ...base, type: 'rendezvous', rdv };
  const prenom = prenomDans(mots);
  if (prenom) return { ...base, type: 'prenom', prenom };
  if (trouver(mots, 'comment je m appelle') >= 0 || trouver(mots, 'mon prenom') >= 0) return { ...base, type: 'prenom', prenom: null };

  const s = sujetDans(mots, ecoute.sujets);
  const d = question ? demandeDans(mots, demandes) : null;
  if (d && (d.note > 0.85 || !s || s.force < 14)) return { ...base, type: 'demande', demande: d.demande };
  const gout = question ? null : goutDans(mots);
  if (gout && (!s || s.sujet.ton !== 'lourd')) return { ...base, type: 'gout', gout, sujet: s?.sujet ?? null, echo: gout.quoi };
  if (s) return { ...base, type: 'sujet', sujet: s.sujet, echo: s.echo, negation: s.negation };

  const court = ecoute.courts.find((c) => c.cles.some((x) => lettres(x) === mots.map((m) => m.n).join(' ')));
  if (court) return { ...base, type: 'court', court };
  if (/^\d+$/.test(mots.map((m) => m.n).join(''))) return { ...base, type: 'court', court: ecoute.courts.find((c) => c.id === 'nombre'), echo: mots[0].o };
  if (question) return { ...base, type: 'question', sorte: SONDES.find(([, l]) => contient(mots, l))?.[0] ?? 'oui-non' };
  return { ...base, type: 'incompris' };
}

/**
 * Une réponse à ce qui a été compris : la liste où piocher, et son nom pour ne pas se répéter.
 * « attendue » : elle vient de poser une question. Un mot inconnu est alors une réponse, pas un mystère.
 */
export function listeReponse(c, ecoute, { attendue = false } = {}) {
  const autres = ecoute.autres;
  if (attendue && c.type === 'incompris' && c.echo) return ['ecoute.recu', autres.recu];
  switch (c.type) {
    case 'sujet': return c.negation ? ['ecoute.negation', autres.negation] : [`ecoute.${c.sujet.id}`, c.sujet.reponses];
    case 'demande': return [`demande.${c.demande.id}`, c.demande.reponses];
    case 'gout': return c.gout.sens > 0 ? ['ecoute.gout', autres.gout] : ['ecoute.degout', autres.degout];
    case 'court': return [`ecoute.court.${c.court.id}`, c.court.reponses];
    case 'question': return [`ecoute.question.${c.sorte}`, ecoute.questions[c.sorte]];
    case 'rendezvous': return ['ecoute.rendezvous', autres.rendezvous];
    case 'prenom': return c.prenom ? ['ecoute.prenom', autres.prenom] : ['ecoute.sansPrenom', autres.sansPrenom];
    default: return c.echo ? ['ecoute.incompris', autres.incompris] : ['ecoute.vide', autres.vide];
  }
}

/** Pour reconnaître une phrase déjà dite sans la garder en entier. */
export const cle = (texte) => (empreinte(texte) >>> 0).toString(36);

// Écris-lui : comprendre une phrase libre, sans réseau et sans intelligence artificielle.
// On nettoie, on regarde d'abord si quelqu'un va mal, puis on cherche un sujet connu. Rien ne sort du téléphone.
import { empreinte } from './hasard.js';
import { lettres, VIDES, COUPE, decouper, presque, trouver, contient, quandDans } from './phrases.js';
import { reflechir } from './reflexion.js';

/** Les rayons de `data/ecoute/` : des thèmes en plus, rangés par famille. */
export const RAYONS = ['manger', 'ecole', 'loisirs', 'nature', 'quotidien', 'gens', 'coeur', 'monde', 'elle', 'bavardage', 'appli'];
/** Tout ce qu'elle reconnaît : la base d'abord, puis les rayons. */
export const assemblerEcoute = (base, rayons, reflexion = null) => ({ ...base, sujets: [...base.sujets, ...rayons.flat()], reflexion });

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

/**
 * Un message fait seulement de petits dessins ou d'un smiley : le premier qu'elle connaît, ou « autre ». Sinon null.
 * Dans une phrase, les mots passent avant : le dessin n'y change rien, surtout pas une alerte.
 */
export function signeDans(texte, signes = []) {
  const nu = texte.toLowerCase().replace(/[\s\u200d\ufe0e\ufe0f]|\ud83c[\udffb-\udfff]/g, '');
  if (!nu) return null;
  const visage = nu.replace(/(?<=[:;=x8])[-o](?=[)(\]d/|p3])/g, '').replace(/(.)\1+/gu, '$1');
  const exact = signes.find((s) => s.signes.includes(visage) || s.signes.includes(nu));
  if (exact) return exact;
  if (/[\p{L}\p{N}]/u.test(nu) || !/\p{Extended_Pictographic}/u.test(nu)) return null;
  for (const c of nu) { const s = signes.find((x) => x.signes.includes(c)); if (s) return s; }
  return signes.find((s) => s.id === 'autre') ?? null;
}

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

/** « J'adore les trains » : { quoi: 'les trains', sens: 1 }. Seulement quelque chose de court et de simple. */
function goutDans(mots) {
  for (const [debut, sens] of [['j aime pas', -1], ['j aime plus', -1], ['je deteste', -1], ['je n aime pas', -1], ['je supporte pas', -1], ['j aime', 1], ['j adore', 1], ['je kiffe', 1], ['je prefere', 1]]) {
    const i = trouver(mots, debut);
    if (i < 0) continue;
    let suite = mots.slice(i + lettres(debut).split(' ').length);
    while (['bien', 'trop', 'beaucoup', 'vraiment', 'surtout', 'du', 'tout'].includes(suite[0]?.n)) suite = suite.slice(1);
    const fin = suite.findIndex((m) => COUPE.has(m.n));
    if (fin >= 0) suite = suite.slice(0, fin);
    if (!suite.length || suite.length > 5 || suite.at(-1).n === 'toi' || ['pas', 'ca', 'toi', 'te', 't', 'l', 'personne', 'quelqu', 'etre', 'ta', 'ton', 'tes', 'me', 'm', 'se'].includes(suite[0].n) || !suite.some((m) => !VIDES.has(m.n) && m.n.length > 2) || suite.slice(0, 2).some((m) => ['fille', 'garcon', 'mec', 'meuf', 'gars', 'type'].includes(m.n))) return null;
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
 *   type    : ceux de reflexion.js ('fait', 'memoire', 'oubli', 'note', 'talent', 'savoir'), ou
 *             'rendezvous' | 'prenom' | 'demande' | 'sujet' | 'gout' | 'question' | 'court' | 'signe' | 'surElle' | 'confie' | 'incompris'
 */
export function comprendre(texte, { ecoute, demandes = [], semaine = 'lundi', ...contexte }) {
  let mots = decouper(texte, ecoute.abreviations);
  // Un visage qui rit vaut « mdr » : « jpp 😂 » se lit comme « jpp mdr ». Le reste n'est jamais adouci.
  const rire = ecoute.signes?.find((s) => s.id === 'rire');
  const visages = rire?.signes.filter((x) => /\p{Extended_Pictographic}/u.test(x) && texte.includes(x)) ?? [];
  const ecrit = visages.length ? decouper(visages.reduce((t, x) => t.replaceAll(x, ' mdr '), texte), ecoute.abreviations) : mots;
  const alerte = alerteDans(ecrit, ecoute.alertes);
  if (alerte) return { alerte, type: 'alerte' };
  // « En train de » n'est pas un voyage.
  const signe = signeDans(texte, ecoute.signes);
  if (signe) return { alerte: null, question: false, echo: null, type: 'signe', signe };
  const i = trouver(mots, 'en train de');
  if (i >= 0) mots = [...mots.slice(0, i), ...mots.slice(i + 3)];
  const question = /\?/.test(texte) || /^(pourquoi|comment|combien|quand|quel|est ce|qui|c est quoi|tu (aimes|sais|as|es|connais|veux|peux|preferes))/.test(mots.map((m) => m.n).join(' '));
  const echo = [...mots].filter((m) => !VIDES.has(m.n) && m.n.length > 2).sort((a, b) => b.n.length - a.n.length)[0]?.o ?? null;
  const base = { alerte: null, question, echo, demande: /\?/.test(texte) };
  if (!mots.length) return { ...base, type: 'incompris', vide: true };

  // Ce qu'elle sait retenir, calculer ou raconter de votre partie passe avant les thèmes.
  const r = ecoute.reflexion ? reflechir(texte, mots, { ...contexte, question, semaine, capitales: ecoute.reflexion.capitales }) : null;
  if (r && r.seul !== false) return { ...base, ...r };
  // Un fait glissé dans une phrase plus longue se retient, mais c'est au reste qu'elle répond.
  if (r) {
    const reste = themeDe(mots, { ecoute, demandes, semaine, question, base });
    return ['incompris', 'question'].includes(reste.type) ? { ...base, ...r } : { ...reste, fait: r.fait };
  }
  const reste = themeDe(mots, { ecoute, demandes, semaine, question, base });
  // Des mots inconnus, mais ça rit : c'est au rire qu'elle répond.
  return reste.type === 'incompris' && visages.length ? { ...base, type: 'signe', signe: rire } : reste;
}

function themeDe(mots, { ecoute, demandes, semaine, question, base }) {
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

  // « Bah oui », « ah non » : le premier mot ne change rien au reste.
  const phrase = mots.map((m) => m.n).join(' ');
  const nue = phrase.replace(/^((bah|ben|euh|heu|ah|oh|bon|hein|mais|eh|beh) )+/, '');
  const court = [phrase, nue].map((t) => ecoute.courts.find((c) => c.cles.some((x) => lettres(x) === t))).find(Boolean);
  if (court) return { ...base, type: 'court', court };
  if (/^\d+$/.test(mots.map((m) => m.n).join(''))) return { ...base, type: 'court', court: ecoute.courts.find((c) => c.id === 'nombre'), echo: mots[0].o };
  // « T'es bizarre », sans point d'interrogation : ce n'est pas une question, c'est un avis.
  if (/^tu es /.test(phrase) && !base.demande && base.echo) return { ...base, type: 'surElle' };
  if (question) return { ...base, type: 'question', sorte: SONDES.find(([, l]) => contient(mots, l))?.[0] ?? 'oui-non' };
  return { ...base, type: 'incompris' };
}

/**
 * Une réponse à ce qui a été compris : la liste où piocher, et son nom pour ne pas se répéter.
 * « attendue » : elle vient de poser une question. Un mot inconnu est alors une réponse, pas un mystère.
 */
export function listeReponse(c, ecoute, { attendue = false } = {}) {
  const autres = ecoute.autres;
  if (c.clef) return [`reflexion.${c.clef}`, ecoute.reflexion.reponses[c.clef]];
  if (attendue && c.type === 'incompris' && c.echo) return ['ecoute.recu', autres.recu];
  switch (c.type) {
    case 'sujet': return c.negation ? ['ecoute.negation', autres.negation] : [`ecoute.${c.sujet.id}`, c.sujet.reponses];
    case 'demande': return [`demande.${c.demande.id}`, c.demande.reponses];
    case 'gout': return c.gout.sens > 0 ? ['ecoute.gout', autres.gout] : ['ecoute.degout', autres.degout];
    case 'court': return [`ecoute.court.${c.court.id}`, c.court.reponses];
    case 'signe': return [`ecoute.signe.${c.signe.id}`, c.signe.reponses];
    case 'surElle': return ['ecoute.surElle', autres.surElle];
    case 'question': return [`ecoute.question.${c.sorte}`, ecoute.questions[c.sorte]];
    case 'rendezvous': return ['ecoute.rendezvous', autres.rendezvous];
    case 'prenom': return c.prenom ? ['ecoute.prenom', autres.prenom] : ['ecoute.sansPrenom', autres.sansPrenom];
    default: return c.echo ? ['ecoute.incompris', autres.incompris] : ['ecoute.vide', autres.vide];
  }
}

/** Pour reconnaître une phrase déjà dite sans la garder en entier. */
export const cle = (texte) => (empreinte(texte) >>> 0).toString(36);

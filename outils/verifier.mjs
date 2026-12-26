// Vérifie tous les fichiers de textes, et explore chaque branche des discussions.
//   npm run verifier
// Une erreur bloque la publication ; un avertissement est seulement signalé.
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { creerEtat, creerLecteur, terminerDiscussion, proposer, CONDITIONS, PENCHANTS, HEURE, JOUR, JAUGES, NOMS_HUMEUR } from '../core/index.js';
import { EXPRESSIONS, GESTES } from '../js/rendu/expressions.js';

const RACINE = fileURLToPath(new URL('..', import.meta.url));
const LIGNE_MAX = 128;
const REPONSE_MAX = 40;
const PENSEE_MAX = 42;

const erreurs = [];
const avis = [];
const err = (ou, quoi) => erreurs.push(`${ou} : ${quoi}`);
const avertir = (ou, quoi) => avis.push(`${ou} : ${quoi}`);

/* ------------------------------ Lecture ------------------------------ */

function lire(chemin) {
  let texte;
  try {
    texte = readFileSync(RACINE + chemin, 'utf8');
  } catch {
    err(chemin, 'fichier introuvable');
    return null;
  }
  try {
    return JSON.parse(texte);
  } catch (erreur) {
    const position = Number(/position (\d+)/.exec(erreur.message)?.[1]);
    const ligne = Number.isFinite(position) ? texte.slice(0, position).split('\n').length : /line (\d+)/.exec(erreur.message)?.[1] ?? '?';
    err(chemin, `le JSON est mal écrit vers la ligne ${ligne}. Souvent : une virgule en trop ou oubliée, ou un guillemet non fermé. (${erreur.message})`);
    return null;
  }
}

/* --------------------------- Lignes de texte -------------------------- */

const emoji = /\p{Extended_Pictographic}/u;
// Le joueur n'a pas de genre dans les textes.
const genre = /\btu (?:es|étais|seras) (?:\w+ )?(?:allée?|venue?|partie?|restée?|arrivée?|rentrée?|tombée?|née?|prête?|seule?|contente?|sûre?|fatiguée?|revenue?|obligée?|perdue?)\b/iu;
let mots = 0;
let lignes = 0;

function verifierLigne(texte, ou) {
  if (typeof texte !== 'string') return err(ou, `attendu un texte, trouvé ${JSON.stringify(texte).slice(0, 60)}`);
  const m = /^\[([^\]]*)\]\s*/.exec(texte);
  if (m && !(m[1] in EXPRESSIONS)) err(ou, `émotion inconnue « ${m[1]} ». Possibles : ${Object.keys(EXPRESSIONS).join(', ')}`);
  const nu = m ? texte.slice(m[0].length) : texte;
  if (!nu.trim()) err(ou, 'ligne vide');
  if (nu.length > LIGNE_MAX) avertir(ou, `ligne longue (${nu.length} signes) : « ${nu.slice(0, 50)}… »`);
  if (emoji.test(nu)) err(ou, `emoji dans « ${nu} »`);
  if (genre.test(nu)) avertir(ou, `cette phrase donne peut-être un genre au joueur : « ${nu} »`);
  for (const balise of nu.match(/\{[^}]*\}/g) ?? []) {
    if (!['{nom}', '{jour}', '{heures}', '{heure}'].includes(balise)) err(ou, `balise inconnue ${balise}`);
  }
  lignes += 1;
  mots += nu.split(/\s+/).length;
}

/* ------------------------------ Conditions ----------------------------- */

const MOMENTS = ['matin', 'midi', 'apresmidi', 'soir', 'nuit'];
const SEMAINE = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche', 'weekend'];
const liste = (v) => (Array.isArray(v) ? v : [v]);
const drapeauxLus = new Map();
const drapeauxPoses = new Map();
const idsCites = [];

function verifierQuand(quand, ou) {
  if (quand == null) return;
  if (typeof quand !== 'object' || Array.isArray(quand)) return err(ou, '« quand » doit être un objet { … }');
  for (const [cle, v] of Object.entries(quand)) {
    if (!(cle in CONDITIONS)) {
      err(ou, `condition inconnue « ${cle} ». Possibles : ${Object.keys(CONDITIONS).join(', ')}`);
      continue;
    }
    const inconnus = (permis) => liste(v).filter((x) => !permis.includes(x)).forEach((x) => err(ou, `« ${cle} » : valeur inconnue « ${x} »`));
    if (cle === 'moment') inconnus(MOMENTS);
    if (cle === 'semaine') inconnus(SEMAINE);
    if (cle === 'humeur') inconnus(Object.keys(NOMS_HUMEUR));
    if (cle === 'jaugeMin' || cle === 'jaugeMax') Object.keys(v).filter((x) => !JAUGES.includes(x)).forEach((x) => err(ou, `jauge inconnue « ${x} »`));
    if (cle === 'dates') liste(v).filter((d) => !/^\d\d-\d\d(\/\d\d-\d\d)?$/.test(d)).forEach((d) => err(ou, `date « ${d} » : attendu "12-31" ou "12-24/12-26"`));
    if (cle === 'heures' && !(Array.isArray(v) && v.length === 2 && v.every(Number.isFinite))) err(ou, '« heures » : attendu [de, à], par exemple [22, 24]');
    if (cle === 'vu' || cle === 'pasVu') liste(v).forEach((id) => idsCites.push([id, ou]));
    if (cle === 'attente' && !quand.vu) err(ou, '« attente » a besoin de « vu »');
    if (cle === 'drapeau') for (const [d, val] of Object.entries(v)) noterLecture(d, val, ou);
    if (cle === 'pasDrapeau') liste(v).forEach((d) => noterLecture(d, true, ou));
  }
}

function noterLecture(drapeau, valeur, ou) {
  if (!drapeauxLus.has(drapeau)) drapeauxLus.set(drapeau, []);
  liste(valeur).forEach((v) => drapeauxLus.get(drapeau).push([v, ou]));
}

/* --------------------------- Pas d'une discussion ----------------------- */

const PAS = ['choix', 'si', 'alors', 'sinon', 'vers', 'fin', 'drapeau', 'effet', 'penchant', 'note', 'mot', 'sens', 'geste', 'silence', 'demande', 'hasard'];

function verifierPas(pas, ou, suites) {
  if (typeof pas === 'string') return verifierLigne(pas, ou);
  if (!pas || typeof pas !== 'object' || Array.isArray(pas)) return err(ou, `pas incompréhensible : ${JSON.stringify(pas).slice(0, 80)}`);
  for (const cle of Object.keys(pas)) if (!PAS.includes(cle)) err(ou, `mot-clé inconnu « ${cle} ». Possibles : ${PAS.join(', ')}`);
  if (pas.choix) {
    const options = Object.entries(pas.choix);
    if (options.length < 2 || options.length > 4) err(ou, `un choix doit avoir 2 à 4 réponses (ici ${options.length})`);
    for (const [texte, suite] of options) {
      if (/^\d+$/.test(texte)) err(ou, `la réponse « ${texte} » est un nombre seul : ajoute un mot, sinon l'ordre des réponses change`);
      if (texte.length > REPONSE_MAX) avertir(ou, `réponse longue (${texte.length} signes) : « ${texte} »`);
      if (emoji.test(texte)) err(ou, `emoji dans « ${texte} »`);
      verifierSuite(suite, `${ou} › « ${texte} »`, suites);
    }
  }
  if ('si' in pas) {
    verifierQuand(pas.si, ou);
    verifierSuite(pas.alors, `${ou} › alors`, suites);
    verifierSuite(pas.sinon, `${ou} › sinon`, suites);
  }
  if ('hasard' in pas) {
    if (!Array.isArray(pas.hasard) || !pas.hasard.length) err(ou, '« hasard » attend une liste de listes');
    else pas.hasard.forEach((b, i) => (Array.isArray(b) ? verifierSuite(b, `${ou} › hasard ${i + 1}`, suites) : err(ou, 'chaque branche de « hasard » doit être une liste [ … ]')));
  }
  if ('vers' in pas) verifierSuite(pas.vers, ou, suites);
  if (pas.geste && !GESTES.includes(pas.geste)) err(ou, `geste inconnu « ${pas.geste} ». Possibles : ${GESTES.join(', ')}`);
  if (pas.penchant && !PENCHANTS.includes(pas.penchant)) err(ou, `penchant inconnu « ${pas.penchant} ». Possibles : ${PENCHANTS.join(', ')}`);
  if ('silence' in pas && !(pas.silence > 0 && pas.silence <= 12000)) err(ou, '« silence » est une durée en millièmes de seconde, entre 1 et 12000');
  if (pas.effet) Object.keys(pas.effet).filter((j) => !JAUGES.includes(j)).forEach((j) => err(ou, `effet : jauge inconnue « ${j} »`));
  if (pas.mot && !pas.sens) err(ou, `le mot « ${pas.mot} » n'a pas de « sens »`);
  if (pas.note) verifierLigne(pas.note, `${ou} › note`);
  if (pas.sens) verifierLigne(pas.sens, `${ou} › mot`);
  if (pas.drapeau) {
    for (const [d, v] of Object.entries(pas.drapeau)) {
      if (!drapeauxPoses.has(d)) drapeauxPoses.set(d, new Set());
      drapeauxPoses.get(d).add(v);
    }
  }
}

function verifierSuite(suite, ou, suites) {
  if (suite == null || suite === '') return;
  if (typeof suite === 'string') {
    if (!suites?.[suite]) err(ou, `la suite « ${suite} » n'existe pas dans « suites »`);
    return;
  }
  if (!Array.isArray(suite)) return err(ou, 'attendu une liste [ … ] ou le nom d’une suite');
  suite.forEach((p) => verifierPas(p, ou, suites));
}

/* ------------------------------ Discussions ----------------------------- */

const CLES = ['id', 'theme', 'pensee', 'quand', 'priorite', 'repetable', 'delai', 'debut', 'suites'];
const index = lire('data/discussions/index.json');
const discussions = [];
const vus = new Map();

for (const fichier of index?.fichiers ?? []) {
  const paquet = lire(`data/discussions/${fichier}`);
  if (!Array.isArray(paquet)) {
    if (paquet) err(fichier, 'attendu une liste de discussions [ … ]');
    continue;
  }
  for (const d of paquet) {
    const ou = `${fichier} › ${d.id ?? '(sans id)'}`;
    for (const cle of Object.keys(d)) if (!CLES.includes(cle)) err(ou, `mot-clé inconnu « ${cle} »`);
    if (!/^[a-z0-9-]+$/.test(d.id ?? '')) err(ou, 'l’id doit être en minuscules, chiffres et tirets');
    if (vus.has(d.id)) err(ou, `id déjà utilisé dans ${vus.get(d.id)}`);
    vus.set(d.id, fichier);
    if (!d.theme) err(ou, 'il manque « theme »');
    if (!d.pensee) err(ou, 'il manque « pensee » (le titre de la bulle)');
    else if (d.pensee.length > PENSEE_MAX) avertir(ou, `titre long (${d.pensee.length} signes) : « ${d.pensee} »`);
    if (!Array.isArray(d.debut) || !d.debut.length) {
      err(ou, 'il manque « debut »');
      continue;
    }
    verifierQuand(d.quand, ou);
    d.debut.forEach((p) => verifierPas(p, ou, d.suites));
    for (const [nom, suite] of Object.entries(d.suites ?? {})) verifierSuite(suite, `${ou} › suite ${nom}`, d.suites);
    discussions.push({ ...d, fichier });
  }
}
for (const f of readdirSync(`${RACINE}data/discussions`)) {
  if (f.endsWith('.json') && f !== 'index.json' && !index?.fichiers.includes(f)) avertir('index.json', `le fichier ${f} existe mais n'est pas dans la liste : il ne sera pas chargé`);
}
for (const [id, ou] of idsCites) if (!vus.has(id)) err(ou, `cite la discussion « ${id} », qui n'existe pas`);

/* ----------------------------- Autres textes ---------------------------- */

const repliques = lire('data/repliques.json') ?? {};
const ATTENDUES = [
  'accueil.court', 'accueil.jour', 'accueil.long', 'pensees', 'toucher.simple', 'toucher.oeil', 'toucher.trop', 'toucher.caresse',
  'recharge.parfait', 'recharge.bien', 'recharge.court', 'recharge.deborde', 'recharge.pleine', 'recharge.finie',
  'reparation.rien', 'reparation.un', 'reparation.finie',
  'veille.avant', 'veille.derniere', 'veille.presque', 'veille.parle', 'veille.tropTot', 'veille.reveil', 'veille.seule', 'discuter.rien',
];
for (const chemin of ATTENDUES) {
  const l = chemin.split('.').reduce((o, c) => o?.[c], repliques);
  if (!Array.isArray(l) || !l.length) {
    err('repliques.json', `il manque la liste « ${chemin} »`);
    continue;
  }
  if (!l.some((r) => typeof r === 'string')) avertir('repliques.json', `« ${chemin} » n'a que des répliques à condition : il peut n'y avoir rien à dire`);
  l.forEach((r) => {
    verifierLigne(typeof r === 'string' ? r : r?.texte, `repliques.json › ${chemin}`);
    if (typeof r === 'object') verifierQuand(r.quand, `repliques.json › ${chemin}`);
  });
}
(repliques.hibernation ?? []).forEach((s, i) => s.forEach((p) => verifierPas(p, `repliques.json › hibernation ${i + 1}`)));

const uniques = (fichier, l) => {
  const ids = new Set();
  for (const x of l ?? []) {
    if (!x.id) err(fichier, `élément sans id : ${JSON.stringify(x).slice(0, 60)}`);
    if (ids.has(x.id)) err(fichier, `id en double « ${x.id} »`);
    ids.add(x.id);
  }
};
const reves = lire('data/reves.json');
uniques('reves.json', reves);
for (const r of reves ?? []) {
  if (!r.resume) err(`reves.json › ${r.id}`, 'il manque « resume »');
  (r.lignes ?? []).forEach((l) => verifierPas(l, `reves.json › ${r.id}`));
}
const bribes = lire('data/histoire/bribes.json');
uniques('bribes.json', bribes);
(bribes ?? []).forEach((b) => verifierLigne(b.texte, `bribes.json › ${b.id}`));
const arrivee = lire('data/arrivee.json');
arrivee?.rencontre?.debut?.forEach((p) => verifierPas(p, 'arrivee.json', arrivee.rencontre.suites));
if (arrivee && !JSON.stringify(arrivee.rencontre).includes('"demande":"nom"')) err('arrivee.json', 'la rencontre doit contenir { "demande": "nom" }');

for (const [d, lectures] of drapeauxLus) {
  const poses = drapeauxPoses.get(d);
  for (const [valeur, ou] of lectures) {
    if (!poses) err(ou, `attend le drapeau « ${d} », que rien ne pose`);
    else if (valeur !== true && !poses.has(valeur)) err(ou, `attend « ${d} = ${valeur} », que rien ne pose. Valeurs posées : ${[...poses].join(', ')}`);
  }
}

/* ---------------------- Exploration de chaque branche -------------------- */

const maintenant = Date.UTC(2027, 0, 12, 19);
const base = creerEtat({ maintenant: maintenant - 20 * JOUR, decalage: 60, graine: 3 });
base.nom = 'Essai';
base.derniereVisite = base.dernierCalcul = maintenant;
let chemins = 0;

function explorer(d) {
  // On rejoue la discussion depuis le début pour chaque suite de réponses possible.
  const file = [[]];
  let tours = 0;
  while (file.length && tours < 400) {
    tours += 1;
    const reponses = file.pop();
    const lecteur = creerLecteur(d, base, maintenant);
    const reste = [...reponses];
    let dites = 0;
    for (let n = 0; ; n++) {
      if (n > 300) {
        err(`${d.fichier} › ${d.id}`, 'cette discussion ne se termine jamais');
        return;
      }
      const pas = lecteur.suivant();
      if (pas.type === 'dit') dites += 1;
      if (pas.type === 'choix') {
        if (reste.length) lecteur.repondre(reste.shift());
        else {
          pas.options.forEach((_, i) => file.push([...reponses, i]));
          break;
        }
      }
      if (pas.type === 'fin') {
        chemins += 1;
        if (!dites) err(`${d.fichier} › ${d.id}`, 'un chemin se termine sans qu’elle ait dit un mot');
        terminerDiscussion(base, maintenant, d, lecteur.bilan);
        break;
      }
    }
  }
}
if (!erreurs.length) discussions.forEach(explorer);

/* ------------------------- Rythme sur trente jours ----------------------- */

function rythme() {
  let e = { ...base, discussions: {}, drapeaux: {} };
  const parJour = [];
  for (let j = 1; j <= 30; j++) {
    const t = e.creeLe + j * JOUR + (j % 3 === 0 ? 1 : 0) * HEURE;
    e.jauges = { ...e.jauges, energie: 70, stabilite: 65, curiosite: 60, lien: Math.min(100, 4 + j * 3) };
    e.jour = { numero: -j, lien: 0, discussions: 0, propositions: [], soins: {} };
    e.fragments = [];
    let n = 0;
    for (let k = 0; k < 6; k++) {
      const r = proposer(e, t, discussions);
      e = r.etat;
      const d = r.propositions.find((x) => !x.repetable);
      if (!d) break;
      const lecteur = creerLecteur(d, e, t);
      for (let pas = lecteur.suivant(); pas.type !== 'fin'; pas = lecteur.suivant()) if (pas.type === 'choix') lecteur.repondre((j + k) % pas.options.length);
      e = terminerDiscussion(e, t, d, lecteur.bilan);
      n += 1;
    }
    parJour.push(n);
  }
  return parJour;
}

/* -------------------------------- Résultat ------------------------------- */

for (const a of avis) console.log(`  avis    ${a}`);
for (const e of erreurs) console.log(`  ERREUR  ${e}`);
console.log(`${discussions.length} discussions, ${lignes} lignes, ${mots} mots, ${chemins} chemins explorés.`);
if (!erreurs.length) console.log(`Nouvelles discussions par jour, en parlant six fois par jour : ${rythme().join(' ')}`);
console.log(erreurs.length ? `${erreurs.length} erreur(s) à corriger.` : `Tout est bon${avis.length ? `, avec ${avis.length} avis` : ''}.`);
process.exit(erreurs.length ? 1 : 0);

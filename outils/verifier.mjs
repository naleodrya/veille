// Vérifie tous les fichiers de textes, et explore chaque branche des discussions.
//   npm run verifier
// Une erreur bloque la publication ; un avertissement est seulement signalé.
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  creerEtat, RAYONS, assemblerEcoute, decouper, creerLecteur, terminerDiscussion, proposer, journeeVide, compteDuJour,
  CATEGORIES, CONDITIONS, NOMBRES, JALONS, PENCHANTS, HEURE, JOUR, JAUGES, EMOTIONS, ARRIVEES, NOMS_HUMEUR, REGLAGES, restaurer, motJuste,
} from '../core/index.js';
import { EXPRESSIONS, GESTES } from '../js/rendu/expressions.js';
import { DECORS } from '../js/rendu/decors.js';
import { NOMS_FORMES } from '../js/rendu/formes.js';
import { NOMS_OBJETS } from '../js/rendu/objets.js';
import { NOMS_COMPAGNONS } from '../js/rendu/compagnons.js';
import { ICONES, OBJETS } from '../js/icones.js';
import { MEUBLES } from '../js/dessins.js';
import { MEUBLES_3D } from '../js/rendu/meubles3d.js';
import { JEUX } from './robots.mjs';
import { VARIANTES } from '../core/variantes.js';
import { points } from '../js/esquisses.js';
import { SCENES as lumiere } from '../js/imprevus/lumiere.js';
import { SCENES as adresse } from '../js/imprevus/adresse.js';
import { SCENES as papier } from '../js/imprevus/papier.js';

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
const BALISES = ['{nom}', '{jour}', '{heures}', '{heure}', '{visites}', '{surnom}', '{faux}'];
const motsCites = [];
const souvenirsCites = [];
const finsCitees = [];
const carnetCite = [];
let mots = 0;
let lignes = 0;

function verifierLigne(texte, ou, max = LIGNE_MAX) {
  if (typeof texte !== 'string') return err(ou, `attendu un texte, trouvé ${JSON.stringify(texte).slice(0, 60)}`);
  const m = /^\[([^\]]*)\]\s*/.exec(texte);
  if (m && !(m[1] in EXPRESSIONS)) err(ou, `émotion inconnue « ${m[1]} ». Possibles : ${Object.keys(EXPRESSIONS).join(', ')}`);
  const nu = m ? texte.slice(m[0].length) : texte;
  if (!nu.trim()) err(ou, 'ligne vide');
  if (nu.length > max) avertir(ou, `ligne longue (${nu.length} signes) : « ${nu.slice(0, 50)}… »`);
  if (emoji.test(nu)) err(ou, `emoji dans « ${nu} »`);
  if (genre.test(nu)) avertir(ou, `cette phrase donne peut-être un genre au joueur : « ${nu} »`);
  for (const balise of nu.match(/\{[^}]*\}/g) ?? []) {
    const m = /^\{mot:([\w-]+)\/(\d)\}$/.exec(balise);
    if (m) motsCites.push([`${m[1]}/${m[2]}`, null, ou]);
    else if (!BALISES.includes(balise)) err(ou, `balise inconnue ${balise}`);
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
const formesCitees = [];
const objetsCites = [];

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
    if (cle === 'emotion') inconnus(EMOTIONS);
    if (cle === 'emotionMin' || cle === 'emotionMax') Object.keys(v).filter((x) => !EMOTIONS.includes(x)).forEach((x) => err(ou, `émotion inconnue « ${x} »`));
    if (cle === 'arrive') inconnus(ARRIVEES);
    if (cle === 'dates') liste(v).filter((d) => !/^\d\d-\d\d(\/\d\d-\d\d)?$/.test(d)).forEach((d) => err(ou, `date « ${d} » : attendu "12-31" ou "12-24/12-26"`));
    if (cle === 'heures' && !(Array.isArray(v) && v.length === 2 && v.every(Number.isFinite))) err(ou, '« heures » : attendu [de, à], par exemple [22, 24]');
    if (cle === 'vu' || cle === 'pasVu') liste(v).forEach((id) => idsCites.push([id, ou]));
    if (cle === 'attente' && !quand.vu) err(ou, '« attente » a besoin de « vu »');
    if (cle === 'drapeau') for (const [d, val] of Object.entries(v)) noterLecture(d, val, ou);
    if (cle === 'pasDrapeau') liste(v).forEach((d) => noterLecture(d, true, ou));
    const cles = (permis, quoi) => Object.keys(v).filter((x) => !permis.includes(x)).forEach((x) => err(ou, `« ${cle} » : ${quoi} « ${x} ». Possibles : ${permis.join(', ')}`));
    if (cle === 'penchantMin') cles(PENCHANTS, 'penchant inconnu');
    if (cle === 'nombreMin') cles(Object.keys(NOMBRES), 'compteur inconnu');
    if (['jeuMin', 'etoilesMin', 'recordMin'].includes(cle)) cles([...Object.keys(JEUX), 'tous'], 'jeu inconnu');
    if (cle === 'jalon') inconnus(JALONS);
    if (cle === 'possede' || cle === 'porte') liste(v).forEach((id) => objetsCites.push([id, ou]));
    if (cle === 'forme' || cle === 'formeVue') liste(v).forEach((id) => formesCitees.push([id, ou]));
    if (['souvenir', 'pasSouvenir', 'faux'].includes(cle)) liste(v).forEach((id) => souvenirsCites.push([id, ou]));
    if (cle === 'mots') Object.entries(v).forEach(([trou, mot]) => liste(mot).forEach((x) => motsCites.push([trou, x, ou])));
    if ((cle === 'fin' && typeof v !== 'boolean') || cle === 'pasFin') liste(v).forEach((id) => finsCitees.push([id, ou]));
    if (cle === 'reve' || cle === 'bribe') liste(v).forEach((id) => carnetCite.push([cle, id, ou]));
  }
}

function noterLecture(drapeau, valeur, ou) {
  if (!drapeauxLus.has(drapeau)) drapeauxLus.set(drapeau, []);
  liste(valeur).forEach((v) => drapeauxLus.get(drapeau).push([v, ou]));
}

/* --------------------------- Pas d'une discussion ----------------------- */

const PAS = ['choix', 'si', 'alors', 'sinon', 'vers', 'fin', 'drapeau', 'effet', 'penchant', 'note', 'mot', 'sens', 'geste', 'silence', 'demande', 'hasard', 'grand', 'image', 'reporter'];

const EFFETS = [...JAUGES, ...EMOTIONS];
const DEMANDES = ['nom', 'respirer', 'quelquun', 'danger'];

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
  if (pas.image && !NOMS_OBJETS.includes(pas.image)) err(ou, `image inconnue « ${pas.image} ». Possibles : ${NOMS_OBJETS.join(', ')}`);
  if (pas.geste && !GESTES.includes(pas.geste)) err(ou, `geste inconnu « ${pas.geste} ». Possibles : ${GESTES.join(', ')}`);
  if (pas.penchant && !PENCHANTS.includes(pas.penchant)) err(ou, `penchant inconnu « ${pas.penchant} ». Possibles : ${PENCHANTS.join(', ')}`);
  if ('silence' in pas && !(pas.silence > 0 && pas.silence <= 12000)) err(ou, '« silence » est une durée en millièmes de seconde, entre 1 et 12000');
  if (pas.effet) Object.keys(pas.effet).filter((j) => !EFFETS.includes(j)).forEach((j) => err(ou, `effet inconnu « ${j} ». Possibles : ${EFFETS.join(', ')}`));
  if (pas.demande && !DEMANDES.includes(pas.demande)) err(ou, `demande inconnue « ${pas.demande} ». Possibles : ${DEMANDES.join(', ')}`);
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

/* ----------------------------- Autres textes ---------------------------- */

const repliques = lire('data/repliques.json') ?? {};
const ATTENDUES = [
  'accueil.court', 'accueil.jour', 'accueil.long', 'pensees', 'toucher.simple', 'toucher.oeil', 'toucher.trop', 'toucher.caresse', 'toucher.calin', 'toucher.porte', 'toucher.lache', 'toucher.chatouille', 'toucher.tournis', 'vie.bailler', 'vie.eternuer', 'vie.griffonner', 'vie.jongler', 'vie.disparaitre', 'vie.mouche', 'visiteur.attrape', 'respirer.apres', 'respirer.court', 'respirer.minute', ...EMOTIONS.map((x) => `ressenti.${x}`),
  'recharge.parfait', 'recharge.bien', 'recharge.court', 'recharge.deborde', 'recharge.pleine', 'recharge.finie',
  'reparation.rien', 'reparation.un', 'reparation.finie',
  'jeux.fatigue', 'jeux.abandon', 'jeux.record', 'jeux.etoiles0', 'jeux.etoiles1', 'jeux.etoiles2', 'jeux.etoiles3', ...Object.keys(JEUX).map((j) => `jeux.${j}`),
  'boutique.accueil', 'boutique.pauvre', 'boutique.assez', 'boutique.teintes', 'boutique.regards', 'boutique.orbites', 'boutique.decors',
  'progres.journee', 'mue.appel', 'mue.avant', 'mue.reprise',
  'veille.avant', 'veille.derniere', 'veille.presque', 'veille.parle', 'veille.tropTot', 'veille.reveil', 'veille.seule', 'discuter.rien',
  'souvenir.appel', 'souvenir.secret', 'souvenir.corrige', 'souvenir.change',
];
for (const chemin of ATTENDUES) {
  const l = chemin.split('.').reduce((o, c) => o?.[c], repliques);
  if (!Array.isArray(l) || !l.length) {
    err('repliques.json', `il manque la liste « ${chemin} »`);
    continue;
  }
  if (!l.some((r) => typeof r === 'string')) avertir('repliques.json', `« ${chemin} » n'a que des répliques à condition : il peut n'y avoir rien à dire`);
  l.forEach((r) => {
    if (r?.suite) {
      verifierSuite(r.suite, `repliques.json › ${chemin} › suite`);
      if (chemin !== 'pensees') err('repliques.json', `« ${chemin} » : seules les pensées ont une « suite »`);
    }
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

/* ------------------------- Causer et trouvailles ------------------------- */

// Ces échanges ne sont pas enregistrés : rien de ce qu'ils poseraient ne serait retenu.
const retenu = /"(note|mot|drapeau|effet|penchant|image|demande)":/;
let echanges = 0;
for (const { cle } of CATEGORIES) {
  const nom = `causerie/${cle}.json`;
  const l = lire(`data/${nom}`) ?? [];
  uniques(nom, l);
  if (!l.length) err(nom, 'la liste est vide');
  echanges += l.length;
  for (const x of l) {
    const ou = `${nom} › ${x.id}`;
    if (retenu.test(JSON.stringify(x))) err(ou, 'une causerie ne peut rien retenir : ni note, ni mot, ni drapeau, ni effet, ni penchant');
    if (cle === 'demandes') {
      if (!x.question || x.question.length > REPONSE_MAX) err(ou, `« question » : un texte de ${REPONSE_MAX} signes au plus`);
      (x.reponses?.length ? x.reponses : ['']).forEach((r) => verifierLigne(r, ou));
    } else if (cle === 'inventions') {
      if (!x.morceaux?.every((m) => m.length)) err(ou, '« morceaux » : des listes non vides');
      x.morceaux?.forEach((m, i) => m.forEach((t) => verifierLigne(i ? t : `[${x.emotion}] ${t}`, ou)));
    } else if (cle === 'chifoumi') x.lignes?.forEach((t) => verifierLigne(t, ou));
    else (x.debut ?? []).forEach((p) => verifierPas(p, ou));
  }
}
const journal = lire('data/journal.json');
for (const cle of ['ouverture', 'fin', 'calme']) (journal?.[cle]?.length ? journal[cle] : ['']).forEach((t) => verifierLigne(t, `journal.json › ${cle}`));
for (const [cle, formes] of Object.entries(journal?.sujets ?? {})) {
  if (!formes.un?.length) err(`journal.json › ${cle}`, 'il manque « un »');
  // {n} et {jeu} sont remplis à la lecture : on les vérifie une fois remplacés.
  [...(formes.un ?? []), ...(formes.plusieurs ?? [])].forEach((t) => verifierLigne(t.replaceAll('{n}', '12').replaceAll('{jeu}', 'Lucioles'), `journal.json › ${cle}`));
}
for (const s of lire('data/aide.json') ?? []) {
  if (!s.titre || !s.lignes?.length) err('aide.json', 'chaque partie a un « titre » et des « lignes »');
  s.lignes?.forEach((t) => verifierLigne(t, `aide.json › ${s.titre}`));
}

/* ---------------- Lui écrire, causer sans fin, jouer contre elle ---------------- */

// Une fois les accents retirés, « dés » devient « des ».
const PIEGES = 'a ai as au ce de des du en es est et ete ou on la le les ma me mes mon ne ni pas par plus pour que qui sa se ses si son sur ta te tes ton tu un une va vu y tout tour porte marche'.split(' ');
// Ce qui est rempli au moment de le dire, avec une valeur d'une longueur ordinaire.
const REMPLIS = {
  echo: 'pamplemousse', quoi: 'ton contrôle de maths', quand: 'il y a 12 jours', reponse: 'Ça dépend du fromage', avant: 'Ça dépend.', pari: 'Ça dépend.', n: '12', jeu: 'Lucioles', prenom: 'Camille', mot: 'pamplemousse', nom: 'un pamplemousse',
};
const remplir = (x, sauf = []) => JSON.parse(Object.entries(REMPLIS).filter(([k]) => !sauf.includes(k)).reduce((t, [k, v]) => t.replaceAll(`{${k}}`, v), JSON.stringify(x)));
const listeDe = (l, ou, mini = 1) => {
  if (!Array.isArray(l) || l.length < mini) {
    err(ou, `attendu une liste d'au moins ${mini} phrase${mini > 1 ? 's' : ''}`);
    return;
  }
  l.forEach((r) => {
    verifierLigne(typeof r === 'string' ? r : r?.texte, ou);
    if (r?.quand) verifierQuand(r.quand, ou);
  });
  const nus = l.map((r) => (typeof r === 'string' ? r : r.texte));
  if (new Set(nus).size !== nus.length) err(ou, 'une phrase est en double');
};
const choixDe = (choix, ou) => {
  const reponses = Object.keys(choix ?? {});
  if (reponses.length < 2 || reponses.length > 4) err(ou, 'deux à quatre réponses');
  reponses.forEach((r) => { if (r.length > REPONSE_MAX) err(ou, `réponse trop longue « ${r} »`); listeDe(choix[r], `${ou} › ${r}`); });
};

const ecoute = remplir(assemblerEcoute(lire('data/ecoute.json') ?? { sujets: [] }, RAYONS.map((r) => lire(`data/ecoute/${r}.json`) ?? []), lire('data/reflexion.json')), ['nom']);
uniques('data/ecoute', ecoute.sujets);

// Ce qu'elle retient et sait faire : chaque phrase, avec des valeurs aussi longues qu'en vrai.
const SAVOIRS = { phrase: 'Je lisais ta phrase. Avant, j’attendais ta phrase.', metier: 'vétérinaire', qui: 'ton meilleur ami', valeur: 'la tarte au citron', age: '16', date: '12 septembre', dans: 'dans 112 jours', ville: 'à Clermont-Ferrand', classe: 'terminale', calcul: '12 × 7', resultat: '84', face: 'Face', choix: 'la montagne', autre: 'la mer', jours: 'jours', fete: 'la fête de la musique', pays: 'du Japon', envers: 'essuomelpmap', note: '18', ou: ' en physique', humeur: 'dévorée de curiosité', record: '12 400', parties: '24 parties', forme: 'Nébuleuse', chantier: 'un phare de poche', etape: '3', sur: '5', fleurs: '3 fleurs', lubie: 'les cuillères', temps: 'une brume épaisse', jour: 'mercredi', texte: 'Trois parties de Dérive, et un câlin.', faits: 'ton chat (Pixel), ta sœur (Léa), ton âge (16 ans)' };
const reflexion = lire('data/reflexion.json') ?? {};
for (const bloc of ['reponses', 'pensees']) {
  for (const [clef, l] of Object.entries(reflexion[bloc] ?? {})) {
    const ou = `reflexion.json › ${bloc} › ${clef}`;
    const plein = JSON.parse(Object.entries({ ...REMPLIS, nom: 'Pixel', quoi: 'ta couleur préférée', ...SAVOIRS }).reduce((t, [k, v]) => t.replaceAll(`{${k}}`, v), JSON.stringify(l)));
    listeDe(plein, ou);
    for (const r of plein) if (/\{\w+\}/.test(r)) err(ou, `une valeur inconnue dans « ${r} »`);
  }
}
for (const [pays, v] of Object.entries(reflexion.capitales ?? {})) if (!Array.isArray(v) || v.length !== 2 || pays !== pays.toLowerCase()) err(`reflexion.json › capitales › ${pays}`, 'attendu ["du Japon", "Tokyo"]');
const clesVues = new Map();
for (const s of ecoute.sujets) {
  for (const c of s.cles ?? []) {
    const nue = decouper(c.replaceAll('*', 'zz')).map((m) => m.n).join(' ');
    if (clesVues.has(nue)) err(`ecoute › ${s.id}`, `« ${c} » est déjà dans « ${clesVues.get(nue)} »`);
    clesVues.set(nue, s.id);
    if (nue.replaceAll('zz', '').length < 2) err(`ecoute › ${s.id}`, `« ${c} » est trop court`);
    if (PIEGES.includes(nue)) err(`ecoute › ${s.id}`, `« ${c} » se confond avec un petit mot courant`);
  }
}
for (const s of ecoute.sujets ?? []) {
  const ou = `ecoute.json › ${s.id}`;
  if (!s.cles?.length) err(ou, 'il manque « cles »');
  if (s.action && !['recits', 'blagues', 'devinettes', 'vraifaux', 'inventions', 'souviens', 'jeux', 'boutique', 'carnet', 'formes', 'reglages', 'aide', 'soins', 'sorties', 'chambre', 'studio'].includes(s.action)) err(ou, `action inconnue « ${s.action} »`);
  listeDe(s.reponses, ou, 2);
}
(ecoute.courts ?? []).forEach((c) => listeDe(c.reponses, `ecoute.json › courts › ${c.id}`, 2));
const vusSignes = new Map();
for (const s of ecoute.signes ?? []) {
  listeDe(s.reponses, `ecoute.json › signes › ${s.id}`, 2);
  for (const x of s.signes) {
    if (vusSignes.has(x)) err(`ecoute.json › signes › ${s.id}`, `« ${x} » est déjà dans « ${vusSignes.get(x)} »`);
    if (/[\ufe0e\ufe0f]/.test(x)) err(`ecoute.json › signes › ${s.id}`, `« ${x} » porte un caractère invisible (sélecteur de variante)`);
    vusSignes.set(x, s.id);
  }
}
for (const id of ['autre', 'triste', 'inquiet']) if (!ecoute.signes?.some((s) => s.id === id)) err('ecoute.json › signes', `il manque « ${id} »`);
for (const id of ['nombre']) if (!ecoute.courts?.some((c) => c.id === id)) err('ecoute.json › courts', `il manque « ${id} »`);
for (const sorte of ['aime', 'pourquoi', 'comment', 'combien', 'ou', 'quand', 'qui', 'quoi', 'oui-non']) listeDe(ecoute.questions?.[sorte], `ecoute.json › questions › ${sorte}`, 2);
for (const quoi of ['negation', 'gout', 'degout', 'changeGout', 'rendezvous', 'prenom', 'sansPrenom', 'monPrenom', 'incompris', 'vide', 'recu']) listeDe(ecoute.autres?.[quoi], `ecoute.json › autres › ${quoi}`);
listeDe(ecoute.invites, 'ecoute.json › invites', 3);
uniques('ecoute.json › evenements', ecoute.evenements);
for (const quoi of ['jour', 'jourEpreuve']) listeDe(ecoute.rappels?.[quoi], `ecoute.json › rappels › ${quoi}`);
for (const quoi of ['apres', 'apresEpreuve']) {
  listeDe(ecoute.rappels?.[quoi]?.question, `ecoute.json › rappels › ${quoi}`);
  choixDe(ecoute.rappels?.[quoi]?.choix, `ecoute.json › rappels › ${quoi}`);
}
for (const quoi of ['facons', 'danger', 'violence', 'fond']) if (!ecoute.alertes?.[quoi]?.length) err('ecoute.json › alertes', `il manque « ${quoi} »`);
for (const quoi of ['danger', 'violence']) verifierLigne(ecoute.alertes?.reponses?.[quoi], `ecoute.json › alertes › ${quoi}`);
listeDe(ecoute.alertes?.reponses?.apres, 'ecoute.json › alertes › apres');

const mots2 = remplir(lire('data/echanges.json') ?? {}, ['nom']);
listeDe(mots2.transitions, 'echanges.json › transitions', 10);
listeDe(mots2.assez, 'echanges.json › assez', 3);
for (const quoi of ['pareil', 'change', 'pari', 'gagne', 'perdu']) listeDe(mots2.questions?.[quoi], `echanges.json › questions › ${quoi}`, 2);
for (const quoi of ['ouvre', 'dit', 'vrai', 'avis', 'oubli']) listeDe(mots2.souvenirs?.reponse?.[quoi], `echanges.json › reponse › ${quoi}`, 2);
for (const quoi of ['gout', 'degout']) {
  listeDe(mots2.souvenirs?.ecrit?.[quoi]?.dit, `echanges.json › ecrit › ${quoi}`);
  choixDe(mots2.souvenirs?.ecrit?.[quoi]?.choix, `echanges.json › ecrit › ${quoi}`);
}
listeDe(mots2.souvenirs?.vecu?.ouvre, 'echanges.json › vecu');
choixDe(mots2.souvenirs?.vecu?.choix, 'echanges.json › vecu');
for (const [quoi, m] of Object.entries(mots2.souvenirs?.vecu?.moments ?? {})) {
  if (!journal?.sujets?.[quoi]) err(`echanges.json › vecu › ${quoi}`, 'son journal ne note rien de ce nom');
  listeDe(m.un ?? m.plusieurs, `echanges.json › vecu › ${quoi}`);
  if (m.plusieurs) listeDe(m.plusieurs, `echanges.json › vecu › ${quoi}`);
}
if (Object.keys(mots2.reactions ?? {}).length < 4) err('echanges.json › reactions', 'au moins quatre façons de réagir');
for (const [quoi, l] of Object.entries(mots2.reactions ?? {})) {
  if (quoi.length > REPONSE_MAX) err('echanges.json › reactions', `réponse trop longue « ${quoi} »`);
  listeDe(l, `echanges.json › reactions › ${quoi}`, 3);
}

const lubies = lire('data/lubies.json') ?? [];
uniques('lubies.json', lubies);
for (const x of lubies) {
  const ou = `lubies.json › ${x.id}`;
  listeDe(x.accueil, ou, 2);
  listeDe(x.pensees, ou, 2);
  if (!Array.isArray(x.debut)) err(ou, 'il manque « debut »');
  x.debut?.forEach((p) => verifierPas(p, ou));
}
const absences = lire('data/absences.json') ?? [];
uniques('absences.json', absences);
for (const x of absences) {
  const ou = `absences.json › ${x.id}`;
  if (!x.type?.length || x.type.some((t) => !['court', 'jour', 'long'].includes(t))) err(ou, '« type » : court, jour ou long');
  if (!['cote', 'haut', 'loin', 'pres', 'dort', 'danse'].includes(x.pose)) err(ou, `pose inconnue « ${x.pose} »`);
  if (x.lignes?.length !== 2) err(ou, 'deux phrases : avant et après t’avoir vu');
  x.lignes?.forEach((t) => verifierLigne(t, ou));
  verifierQuand(x.quand, ou);
}
for (const t of ['court', 'jour', 'long']) if (absences.filter((x) => x.type?.includes(t) && !x.quand).length < 5) err('absences.json', `au moins cinq scènes sans condition pour « ${t} »`);
const surprises = lire('data/surprises.json') ?? [];
uniques('surprises.json', surprises);
const codeSurprises = readFileSync(`${RACINE}js/surprises.js`, 'utf8');
for (const x of surprises) {
  if (!codeSurprises.includes(`\n  ${x.id}(k, t, f`)) err(`surprises.json › ${x.id}`, 'aucun effet de ce nom dans js/surprises.js');
  if (x.lignes?.length !== 2) err(`surprises.json › ${x.id}`, 'deux phrases attendues');
  x.lignes?.forEach((t) => verifierLigne(t, `surprises.json › ${x.id}`));
}
const duels = remplir(lire('data/duels.json') ?? {});
for (const [jeu, quoi] of [['quatre', ['debut', 'suite', 'coup', 'pare', 'menace', 'toi', 'elle', 'nul']], ['code', ['debut', 'proche', 'moyen', 'rien', 'trouve', 'rate', 'cache', 'cherche', 'toi', 'elle', 'nul']], ['morpion', ['debut', 'suite', 'coup', 'pare', 'toi', 'elle', 'nul']], ['mot', ['debut', 'bon', 'rate', 'indice', 'toi', 'elle']], ['devine', ['debut', 'propose', 'encore', 'elle', 'toi']]]) {
  if (!duels.jeux?.some((j) => j.id === jeu)) err('duels.json', `« jeux » : il manque ${jeu}`);
  quoi.forEach((q) => listeDe(duels[jeu]?.[q], `duels.json › ${jeu} › ${q}`));
}
for (const m of duels.mots ?? []) {
  if (!/^[\p{L}-]{4,12}$/u.test(m.mot)) err(`duels.json › ${m.mot}`, 'un mot de 4 à 12 lettres, sans espace');
  if (m.indice?.toLowerCase().includes(m.mot)) err(`duels.json › ${m.mot}`, 'l’indice contient le mot');
  verifierLigne(m.indice, `duels.json › ${m.mot}`);
}
if (new Set(duels.mots?.map((m) => m.mot)).size !== duels.mots?.length) err('duels.json › mots', 'un mot en double');
Object.values(duels.questions ?? {}).forEach((q) => verifierLigne(q, 'duels.json › questions'));
uniques('duels.json › choses', duels.choses);
for (const c of duels.choses ?? []) for (const q of c.oui) if (!duels.questions?.[q]) err(`duels.json › ${c.id}`, `question inconnue « ${q} »`);

const entier = (n, min = 0) => Number.isInteger(n) && n >= min;
const court = (texte, max, ou) => {
  if (typeof texte !== 'string' || !texte) err(ou, 'il manque un texte');
  else if (texte.length > max) avertir(ou, `texte long (${texte.length} signes, ${max} conseillés) : « ${texte} »`);
};

const loisirs = lire('data/loisirs.json') ?? {};
for (const [cle, l] of [['lieux', loisirs.lieux], ['fleurs', loisirs.fleurs], ['meubles', loisirs.meubles]]) {
  if (!l?.length) err('loisirs.json', `la liste « ${cle} » est vide`);
  uniques(`loisirs.json › ${cle}`, l);
}
uniques('loisirs.json › cartes', loisirs.lieux?.flatMap((l) => l.cartes));
for (const l of loisirs.lieux ?? []) {
  const ou = `loisirs.json › ${l.id}`;
  court(l.nom, 24, ou);
  if (!(l.heures > 0) || !entier(l.apres)) err(ou, '« heures » et « apres » sont attendus');
  verifierLigne(l.depart, ou);
  l.cartes?.forEach((c) => verifierLigne(c.texte, `${ou} › ${c.id}`));
}
if (!loisirs.lieux?.some((l) => l.apres === 0)) err('loisirs.json', 'un lieu au moins doit être ouvert dès le départ');
for (const f of loisirs.fleurs ?? []) {
  const ou = `loisirs.json › ${f.id}`;
  court(f.nom, 22, ou);
  if (!/^#[0-9a-f]{6}$/i.test(f.couleur)) err(ou, '« couleur » : une couleur comme "#5cccff"');
  if (!f.faits?.length) err(ou, 'il manque « faits »');
  f.faits?.forEach((t) => verifierLigne(t, ou));
}
for (const sorte of Object.keys(REGLAGES.plante.sortes)) if (loisirs.fleurs?.filter((f) => f.sorte === sorte).length !== 1) err('loisirs.json', `une fleur, et une seule, est attendue pour « ${sorte} »`);
for (const x of EMOTIONS) if (!loisirs.traces?.[x]?.length) err('loisirs.json › traces', `il manque « ${x} »`);
for (const x of ['vide', 'attend', 'gonfle', 'presque', 'ouverte', 'touche']) if (!loisirs.plante?.[x]?.length) err('loisirs.json › plante', `il manque « ${x} »`);
for (const x of loisirs.meubles ?? []) {
  const ou = `loisirs.json › ${x.id}`;
  court(x.nom, 20, ou);
  if (!entier(x.prix) || !['mur', 'sol'].includes(x.zone)) err(ou, '« prix » et « zone » (mur ou sol) sont attendus');
  if (!MEUBLES[x.id]) err(ou, 'il manque son dessin dans js/dessins.js');
  [x.texte, ...(x.encore ?? [])].forEach((t) => verifierLigne(t, ou));
}
uniques('loisirs.json › coins', loisirs.coins);
for (const k of loisirs.coins ?? []) {
  const ou = `loisirs.json › ${k.id}`;
  court(k.nom, 24, ou);
  court(k.indice, 62, ou);
  if (k.paire?.length !== 2 || k.paire.some((id) => !loisirs.meubles?.some((x) => x.id === id))) err(ou, '« paire » : deux meubles existants');
  verifierLigne(k.texte, ou);
}
loisirs.objets?.forEach((t) => verifierLigne(t, 'loisirs.json › objets'));
for (const x of loisirs.meubles ?? []) if (!MEUBLES_3D[x.id]) err(`loisirs.json › ${x.id}`, 'il manque son volume dans js/rendu/meubles3d.js');
for (const [cle, l] of [...Object.entries(loisirs.plante ?? {}), ...Object.entries(loisirs.traces ?? {}), ...Object.entries(loisirs.chambre ?? {})]) l.forEach((t) => verifierLigne(t, `loisirs.json › ${cle}`));

/* ------------------------- « Tu arrives comment ? » ------------------------- */

const presence = lire('data/presence.json') ?? {};
const dialoguesPresence = [];
for (const cle of ['question', 'leger', 'entre']) (presence[cle]?.length ? presence[cle] : ['']).forEach((t) => verifierLigne(t, `presence.json › ${cle}`));
for (const cle of ['lourd', 'fond']) {
  uniques(`presence.json › ${cle}`, presence[cle]);
  if (!presence[cle]?.length) err('presence.json', `il manque « ${cle} »`);
  for (const d of presence[cle] ?? []) {
    const ou = `presence.json › ${d.id}`;
    d.debut.forEach((p) => verifierPas(p, ou, d.suites));
    for (const [nom, suite] of Object.entries(d.suites ?? {})) verifierSuite(suite, `${ou} › suite ${nom}`, d.suites);
    dialoguesPresence.push({ ...d, fichier: 'presence.json' });
    // Quand ça ne va pas, une vraie personne doit toujours être à portée.
    const texte = JSON.stringify(d);
    for (const quoi of cle === 'fond' ? ['respirer', 'quelquun', 'danger'] : ['quelquun']) if (!texte.includes(`"demande":"${quoi}"`)) err(ou, `il manque { "demande": "${quoi}" }`);
  }
}
const nouvelles = presence.nouveautes?.versions ?? [];
if (!nouvelles.length || nouvelles.some((v) => !v.dit || !v.points?.length)) err('presence.json', 'il manque « nouveautes »');
nouvelles.forEach((v) => verifierLigne(v.dit, 'presence.json › nouveautes'));
[presence.nouveautes?.rendu, ...nouvelles.flatMap((v) => v.points ?? [])].forEach((p) => { court(p?.titre, 40, 'presence.json › nouveautes'); verifierLigne(p?.texte, 'presence.json › nouveautes'); });

const trouvailles = lire('data/trouvailles.json') ?? [];
uniques('trouvailles.json', trouvailles);
for (const o of trouvailles) {
  const ou = `trouvailles.json › ${o.id}`;
  if (![1, 2, 3].includes(o.rarete)) err(ou, '« rarete » vaut 1, 2 ou 3');
  if (!o.nom || o.nom.length > 32) err(ou, '« nom » : 32 signes au plus');
  verifierLigne(o.texte, ou);
  o.encore?.forEach((x) => verifierLigne(x, ou));
}

/* --------------------- Jeux, objectifs, succès, boutique ------------------ */

const jeux = lire('data/jeux.json') ?? [];
uniques('jeux.json', jeux);
for (const j of jeux) {
  const ou = `jeux.json › ${j.id}`;
  if (!(j.id in JEUX)) err(ou, 'aucun jeu de ce nom dans js/jeux/');
  if (!ICONES[`jeu_${j.id}`]) err(ou, `il manque l'icône jeu_${j.id} dans js/icones.js`);
  if (!(j.paliers?.length === 3 && j.paliers.every((p, i) => entier(p, 1) && (!i || p > j.paliers[i - 1])))) err(ou, '« paliers » : trois scores qui augmentent');
  if (!PENCHANTS.includes(j.penchant)) err(ou, `penchant inconnu « ${j.penchant} »`);
  if (j.notice?.length !== 3) err(ou, '« notice » : trois lignes attendues');
  j.notice?.forEach((l) => verifierLigne(l, ou));
}
for (const nom of Object.keys(JEUX)) if (!jeux.some((j) => j.id === nom)) err('jeux.json', `le jeu « ${nom} » n'y est pas`);

const variantes = lire('data/variantes.json') ?? [];
uniques('variantes.json', variantes);
for (const v of variantes) {
  const ou = `variantes.json › ${v.id}`;
  if (!VARIANTES.some((x) => x.id === v.id)) err(ou, 'inconnue dans core/variantes.js');
  court(v.nom, 18, ou);
  court(v.texte, 52, ou);
  if (!(v.dit?.length >= 3)) err(ou, '« dit » : trois répliques au moins');
  v.dit?.forEach((l) => verifierLigne(l, ou));
}
for (const v of VARIANTES) {
  if (!variantes.some((x) => x.id === v.id)) err('variantes.json', `il manque « ${v.id} »`);
  v.sauf.filter((j) => !(j in JEUX)).forEach((j) => err('core/variantes.js', `jeu inconnu « ${j} »`));
}

/* ------------- Ce qui change : temps, imprévus, dessins, chantiers ------------- */

/** Toutes les phrases rangées quelque part, à n'importe quelle profondeur. */
const phrases = (x) => (typeof x === 'string' ? [x] : x && typeof x === 'object' ? Object.values(x).flatMap(phrases) : []);
const dessinables = (traits, ou) => {
  if (!traits?.length) err(ou, 'il manque « traits »');
  for (const t of traits ?? []) if (!points(t).length || points(t).flat().some((v) => !Number.isFinite(v) || v < -6 || v > 106)) err(ou, `trait illisible ou hors du cadre : « ${t} »`);
};

(repliques.titre ?? []).forEach((l) => court(l, 48, 'repliques.json › titre'));
if (!(repliques.titre?.length > 5)) err('repliques.json', 'il manque « titre » : les phrases de l’écran titre');

const temps = lire('data/temps.json') ?? [];
const codeTemps = readFileSync(`${RACINE}js/temps.js`, 'utf8');
uniques('temps.json', temps);
for (const t of temps) {
  const ou = `temps.json › ${t.id}`;
  if (!new RegExp(`^  ${t.id}: \\{`, 'm').test(codeTemps)) err(ou, 'ce temps n’est pas dessiné dans js/temps.js');
  court(t.nom, 34, ou);
  for (const cle of ['accueil', 'pensees', 'toucher']) {
    if (!(t[cle]?.length >= 3)) err(ou, `« ${cle} » : trois phrases au moins`);
    t[cle]?.forEach((l) => verifierLigne(l, `${ou} › ${cle}`));
  }
}

const SCENES = { ...lumiere, ...adresse, ...papier };
const imprevus = lire('data/imprevus.json') ?? [];
uniques('imprevus.json', imprevus);
for (const x of imprevus) {
  const ou = `imprevus.json › ${x.id}`;
  if (!SCENES[x.id]) err(ou, 'aucune scène de ce nom dans js/imprevus/');
  court(x.nom, 30, ou);
  court(x.appel, 34, ou);
  if (!x.dit?.length || !x.lignes?.debut) err(ou, 'il manque « dit » ou « lignes.debut »');
  phrases(x).forEach((l) => verifierLigne(l, ou));
  for (const l of x.lettres ?? []) for (const r of l.reponses) if (r.texte.length > REPONSE_MAX) avertir(ou, `réponse longue : « ${r.texte} »`);
  for (const moule of x.moules ?? []) for (const trou of moule) for (const [qui, quoi] of Object.entries(trou)) if (!(x[qui]?.[quoi]?.length > 3)) err(ou, `pas assez de « ${qui}.${quoi} »`);
}
for (const id of Object.keys(SCENES)) if (!imprevus.some((x) => x.id === id)) err('imprevus.json', `la scène « ${id} » n'y est pas`);

const esquisses = lire('data/esquisses.json') ?? [];
uniques('esquisses.json', esquisses);
for (const d of esquisses) {
  court(d.nom, 24, `esquisses.json › ${d.id}`);
  dessinables(d.traits, `esquisses.json › ${d.id}`);
}

const chantiers = lire('data/chantiers.json') ?? [];
uniques('chantiers.json', chantiers);
for (const c of chantiers) {
  const ou = `chantiers.json › ${c.id}`;
  court(c.nom, 30, ou);
  verifierLigne(c.idee, ou);
  verifierLigne(c.fin, ou);
  if (c.etapes?.length !== 5) err(ou, 'cinq étapes attendues');
  c.etapes?.forEach((e, i) => { dessinables(e.traits, `${ou} › étape ${i + 1}`); verifierLigne(e.dit, `${ou} › étape ${i + 1}`); });
  if (!(c.pensees?.length >= 2)) err(ou, 'il manque « pensees »');
  c.pensees?.forEach((l) => verifierLigne(l, ou));
}

const objectifs = lire('data/objectifs.json') ?? [];
uniques('objectifs.json', objectifs);
const temoin = creerEtat({ maintenant: 0, graine: 1 });
for (const o of objectifs) {
  const ou = `objectifs.json › ${o.id}`;
  if (!['soin', 'lien', 'jeu'].includes(o.famille)) err(ou, `famille inconnue « ${o.famille} »`);
  court(o.texte, 42, ou);
  if (!entier(o.cible, 1)) err(ou, '« cible » doit être un nombre entier');
  const [genre, quoi] = String(o.compte).split(':');
  if (!['jeux', 'differents', 'etoiles', 'jeu', 'score', 'discussions', 'douceurs', 'causeries', 'moment', 'rires'].includes(genre) && !(genre in temoin.soins)) err(ou, `compteur inconnu « ${o.compte} »`);
  if (genre === 'moment') {
    if (!(quoi in REGLAGES.emotions.par)) err(ou, `moment inconnu « ${quoi} »`);
  } else if (quoi && !(quoi in JEUX)) err(ou, `jeu inconnu « ${quoi} »`);
  if (!Number.isFinite(compteDuJour(temoin, o.compte))) err(ou, 'compteur illisible');
  verifierQuand(o.quand, ou);
}
for (const f of ['soin', 'lien', 'jeu']) if (!objectifs.some((o) => o.famille === f && !o.quand)) err('objectifs.json', `la famille « ${f} » n'a aucun objectif sans condition`);

const succes = lire('data/succes.json') ?? [];
uniques('succes.json', succes);
for (const s of succes) {
  const ou = `succes.json › ${s.id}`;
  if (!['soins', 'lien', 'jeux', 'chambre', 'formes', 'temps', 'histoire', 'secrets'].includes(s.groupe)) err(ou, `groupe inconnu « ${s.groupe} »`);
  court(s.nom, 30, ou);
  court(s.texte, 62, ou);
  if (!s.si) err(ou, 'il manque « si »');
  verifierQuand(s.si, ou);
}

const boutique = lire('data/boutique.json') ?? {};
const couleursCss = readFileSync(`${RACINE}css/boutique.css`, 'utf8');
const objets = new Map();
for (const rayon of ['douceurs', 'teintes', 'regards', 'orbites', 'decors']) {
  const l = boutique[rayon] ?? [];
  if (!l.length) err('boutique.json', `le rayon « ${rayon} » est vide`);
  uniques(`boutique.json › ${rayon}`, l);
  if (rayon !== 'douceurs' && l.filter((o) => o.prix === 0).length !== 1) err('boutique.json', `« ${rayon} » : un seul objet gratuit, celui du départ`);
  for (const o of l) {
    const ou = `boutique.json › ${o.id}`;
    if (o.prix > 0 && objets.has(o.id)) err(ou, `id déjà utilisé dans le rayon « ${objets.get(o.id)} »`);
    objets.set(o.id, rayon);
    court(o.nom, 26, ou);
    court(o.texte, 74, ou);
    if (!entier(o.prix)) err(ou, '« prix » doit être un nombre entier');
    if (rayon === 'teintes' && !(o.couleurs?.length === 3 && o.couleurs.every((c) => /^#[0-9a-f]{6}$/i.test(c)))) err(ou, '« couleurs » : trois couleurs comme "#5cccff"');
    if (rayon === 'regards' && !entier(o.style)) err(ou, 'il manque « style »');
    if (rayon === 'regards' && !OBJETS[`regard_${o.id}`]) err(ou, `il manque le dessin regard_${o.id} dans js/icones.js`);
    if (rayon === 'orbites' && o.prix && !NOMS_COMPAGNONS.includes(o.id)) err(ou, 'il manque dans js/rendu/compagnons.js');
    if ((rayon === 'orbites' || rayon === 'douceurs') && !OBJETS[o.id]) err(ou, 'il manque son dessin dans js/icones.js');
    if (rayon === 'decors' && !DECORS[o.id]) err(ou, 'il manque dans js/rendu/decors.js');
    if (rayon === 'decors' && !couleursCss.includes(`.decor-${o.id} `)) err(ou, `il manque .decor-${o.id} dans css/boutique.css`);
    if (rayon === 'douceurs') {
      Object.keys(o.effet ?? {}).filter((j) => !EFFETS.includes(j)).forEach((j) => err(ou, `effet inconnu « ${j} »`));
      for (const a of ['adore', 'aime', 'bof']) {
        if (!o.reactions?.[a]?.length) err(ou, `il manque la réaction « ${a} »`);
        else o.reactions[a].forEach((x) => verifierLigne(x, ou));
        o.encore?.[a]?.forEach((x) => verifierLigne(x, ou));
      }
    }
  }
}
for (const [id, ou] of objetsCites) if (!objets.has(id)) err(ou, `cite l'objet « ${id} », qui n'existe pas`);

/* -------------------------------- Formes -------------------------------- */

const formes = lire('data/formes.json') ?? [];
uniques('formes.json', formes);
const ACTIVITES = [...PENCHANTS, 'jeux', 'discussions', 'soins'];
for (const f of formes) {
  const ou = `formes.json › ${f.id}`;
  if (!NOMS_FORMES.includes(f.id)) err(ou, 'cette forme n’est pas dessinée dans js/rendu/formes.js');
  court(f.nom, 16, ou);
  court(f.texte, 66, ou);
  court(f.origine, 44, ou);
  if (!f.pensees?.length) err(ou, 'il manque « pensees »');
  else f.pensees.forEach((l) => verifierLigne(l, `${ou} › pensees`));
  if (f.depart) continue;
  court(f.indice, 74, ou);
  if (!f.naissance?.length) err(ou, 'il manque « naissance »');
  else f.naissance.forEach((p) => verifierPas(p, `${ou} › naissance`));
  if (f.secret) {
    if (!f.si) err(ou, 'une forme secrète a besoin de « si »');
    verifierQuand(f.si, ou);
  } else {
    if (!ACTIVITES.includes(f.nait)) err(ou, `« nait » inconnu « ${f.nait} ». Possibles : ${ACTIVITES.join(', ')}`);
    if (![1, 2].includes(f.rang)) err(ou, '« rang » vaut 1 ou 2');
  }
}
if (formes.filter((f) => f.depart).length !== 1) err('formes.json', 'une seule forme de départ attendue');
for (const [id, ou] of formesCitees) if (!formes.some((f) => f.id === id)) err(ou, `cite la forme « ${id} », qui n'existe pas`);

/* ------------------------------- Histoire ------------------------------- */

const chapitres = ['chapitre-1', 'chapitre-2', 'chapitre-3', 'chapitre-4', 'chapitre-5', 'secrets'].map((c) => lire(`data/histoire/${c}.json`)).filter(Boolean);
const souvenirs = new Map();
let precedent = { jour: 0, lien: 0 };
for (const c of chapitres) {
  court(c.titre, 34, c.id);
  if (!c.secret) court(c.fin, 74, c.id);
  for (const s of c.souvenirs) {
    const ou = `${c.id} › ${s.id}`;
    for (const cle of Object.keys(s)) if (!['id', 'titre', 'jour', 'lien', 'si', 'image', 'soir', 'derniere', 'avant', 'texte', 'trous', 'apres', 'suites'].includes(cle)) err(ou, `mot-clé inconnu « ${cle} »`);
    if (souvenirs.has(s.id)) err(ou, 'id déjà utilisé');
    souvenirs.set(s.id, s);
    court(s.titre, 26, ou);
    if (!NOMS_OBJETS.includes(s.image)) err(ou, `image inconnue « ${s.image} ». Possibles : ${NOMS_OBJETS.join(', ')}`);
    if (c.secret) {
      if (!s.si) err(ou, 'un souvenir secret a besoin de « si »');
      liste(s.si).forEach((q) => verifierQuand(q, ou));
    } else {
      if (!(entier(s.jour, 1) && entier(s.lien, 1))) err(ou, '« jour » et « lien » doivent être des nombres entiers');
      if (s.jour < precedent.jour || s.lien < precedent.lien) err(ou, 'le jour et le lien ne peuvent pas baisser d’un souvenir au suivant');
      precedent = s;
    }
    const nu = s.texte.replace(/\{\d\}/g, '');
    verifierLigne(nu, ou, 320);
    const trous = s.trous ?? [];
    const cites = (s.texte.match(/\{\d\}/g) ?? []).map((x) => Number(x[1]));
    if (cites.join() !== trous.map((_, i) => i).join()) err(ou, `le texte cite les trous ${cites.join(', ')}, et il y en a ${trous.length} (à partir de 0, dans l'ordre)`);
    trous.forEach((t, i) => {
      if (!(t.mots?.length >= 2 && t.mots.length <= 3) || new Set(t.mots).size !== t.mots.length) err(ou, `trou ${i} : deux ou trois mots différents attendus`);
      t.mots?.forEach((m) => { verifierLigne(m, ou); if (m.length > 20) avertir(ou, `mot long « ${m} »`); });
      if (t.libre && (t.vrai !== undefined || t.bribe)) err(ou, `trou ${i} : « libre » veut dire que tout convient, sans « vrai » ni « bribe »`);
      if (!t.libre && t.vrai === undefined) err(ou, `trou ${i} : il manque « vrai » (ou « libre »)`);
      if (typeof t.vrai === 'object') Object.keys(t.vrai).filter((k) => k !== 'drapeau').forEach((k) => noterLecture(t.vrai.drapeau, k, ou));
      if (t.bribe) carnetCite.push(['bribe', t.bribe, ou]);
      if (t.indice) verifierLigne(t.indice, ou);
    });
    for (const quoi of ['avant', 'apres']) {
      if (!s[quoi]?.length) err(ou, `il manque « ${quoi} »`);
      else s[quoi].forEach((p) => verifierPas(p, `${ou} › ${quoi}`, s.suites));
    }
    for (const [nom, suite] of Object.entries(s.suites ?? {})) verifierSuite(suite, `${ou} › suite ${nom}`, s.suites);
  }
}
if ([...souvenirs.values()].filter((s) => s.derniere).length !== 1) err('histoire', 'un seul souvenir doit être marqué « derniere »');

const fins = lire('data/histoire/fins.json') ?? [];
uniques('fins.json', fins);
for (const f of fins) {
  const ou = `fins.json › ${f.id}`;
  court(f.titre, 26, ou);
  verifierLigne(f.texte, ou);
  for (const quoi of ['scene', 'suite']) f[quoi]?.length ? f[quoi].forEach((p) => verifierPas(p, `${ou} › ${quoi}`, f.suites)) : err(ou, `il manque « ${quoi} »`);
}
for (const id of drapeauxPoses.get('fin') ?? []) if (!fins.some((f) => f.id === id)) err('histoire', `la fin « ${id} » n'existe pas dans fins.json`);
if (!objets.has(REGLAGES.histoire.cadeau)) err('reglages.js', `le cadeau « ${REGLAGES.histoire.cadeau} » n'est pas dans la boutique`);

for (const [id, ou] of idsCites) if (!vus.has(id)) err(ou, `cite la discussion « ${id} », qui n'existe pas`);
for (const [id, ou] of souvenirsCites) if (!souvenirs.has(id)) err(ou, `cite le souvenir « ${id} », qui n'existe pas`);
for (const [id, ou] of finsCitees) if (!fins.some((f) => f.id === id)) err(ou, `cite la fin « ${id} », qui n'existe pas`);
for (const [quoi, id, ou] of carnetCite) if (!(quoi === 'reve' ? reves : bribes)?.some((x) => x.id === id)) err(ou, `cite ${quoi === 'reve' ? 'le rêve' : 'la bribe'} « ${id} », qui n'existe pas`);
for (const [cle, mot, ou] of motsCites) {
  const [id, i] = cle.split('/');
  const trou = souvenirs.get(id)?.trous?.[i];
  if (!trou) err(ou, `cite le trou « ${cle} », qui n'existe pas`);
  else if (mot !== null && !trou.mots.includes(mot)) err(ou, `« ${cle} » ne propose pas le mot « ${mot} ». Possibles : ${trou.mots.join(', ')}`);
}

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

function explorer(d, etat = base, contexte = {}) {
  // On rejoue la discussion depuis le début pour chaque suite de réponses possible.
  const file = [[]];
  let tours = 0;
  while (file.length && tours < 400) {
    tours += 1;
    const reponses = file.pop();
    const lecteur = creerLecteur(d, etat, maintenant, contexte);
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
        terminerDiscussion(etat, maintenant, d, lecteur.bilan);
        if (reste.length) err(`${d.fichier} › ${d.id}`, 'des réponses en trop');
        break;
      }
    }
  }
}
if (!erreurs.length) {
  discussions.forEach((d) => explorer(d));
  for (const lourds of [1, 4]) dialoguesPresence.forEach((d) => explorer(d, base, { arrive: 'lourd', lourds }));
  formes.filter((f) => f.naissance).forEach((f) => explorer({ id: `naissance-${f.id}`, fichier: 'formes.json', debut: f.naissance }));
  lubies.forEach((x) => explorer({ ...x, id: `lubie-${x.id}`, fichier: 'lubies.json' }));
  repliques.pensees.filter((p) => p.suite).forEach((p, i) => explorer({ id: `pensee-${i}`, fichier: 'repliques.json', debut: p.suite }));
  explorerHistoire();
}

/** Chaque souvenir et chaque fin, avec chaque mot possible et chaque chose qu'elle peut avoir retenue. */
function explorerHistoire() {
  let complet = base;
  for (const s of souvenirs.values()) complet = restaurer(complet, maintenant, s, (s.trous ?? []).map((t) => motJuste(t, {}) ?? t.mots[0]));
  const lus = (texte) => [...drapeauxPoses].flatMap(([d, valeurs]) => (texte.includes(`"${d}"`) ? [...valeurs].map((v) => ({ [d]: v })) : []));
  const avec = (e, drapeaux) => ({ ...e, drapeaux: { ...e.drapeaux, ...drapeaux } });
  for (const s of souvenirs.values()) {
    const justes = (s.trous ?? []).map((t) => motJuste(t, {}) ?? t.mots[0]);
    const essais = [justes, ...(s.trous ?? []).flatMap((t, i) => t.mots.map((m) => justes.map((x, k) => (k === i ? m : x))))];
    for (const drapeaux of [{}, ...lus(JSON.stringify(s))]) {
      const e = avec(complet, drapeaux);
      explorer({ id: s.id, fichier: 'souvenir', debut: s.avant, suites: s.suites }, e);
      for (const m of essais) explorer({ id: s.id, fichier: 'souvenir', debut: s.apres, suites: s.suites }, restaurer(e, maintenant, s, m));
    }
    explorer({ id: s.id, fichier: 'souvenir (déjà fini)', debut: s.avant, suites: s.suites }, { ...complet, histoire: { ...complet.histoire, fin: 'ligne' } });
  }
  for (const f of fins) {
    for (const drapeaux of [{}, ...lus(JSON.stringify(f))]) {
      explorer({ id: `scene-${f.id}`, fichier: 'fins.json', debut: f.scene, suites: f.suites }, avec(complet, drapeaux));
      explorer({ id: `suite-${f.id}`, fichier: 'fins.json', debut: f.suite, suites: f.suites }, avec(complet, drapeaux));
    }
  }
}

/* ------------------------- Rythme sur trente jours ----------------------- */

function rythme() {
  let e = { ...base, discussions: {}, drapeaux: {} };
  const parJour = [];
  for (let j = 1; j <= 45; j++) {
    const t = e.creeLe + j * JOUR + (j % 3 === 0 ? 1 : 0) * HEURE;
    e.jauges = { ...e.jauges, energie: 70, lien: Math.min(100, 4 + j * 3) };
    e.jour = journeeVide(-j);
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
console.log(`${souvenirs.size} souvenirs, ${[...souvenirs.values()].flatMap((s) => s.trous ?? []).filter((t) => !t.libre).length} mots à retrouver, ${fins.length} fins.`);
console.log(`${discussions.length} discussions, ${lignes} lignes, ${mots} mots, ${chemins} chemins explorés.`);
if (!erreurs.length) console.log(`Nouvelles discussions par jour, en parlant six fois par jour : ${rythme().join(' ')}`);
console.log(erreurs.length ? `${erreurs.length} erreur(s) à corriger.` : `Tout est bon${avis.length ? `, avec ${avis.length} avis` : ''}.`);
process.exit(erreurs.length ? 1 : 0);

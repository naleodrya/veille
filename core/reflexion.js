// Ce qu'elle retient de toi, ce qu'elle sait faire (compter, choisir, dater) et comment elle suit le fil.
// Seulement des tournures précises : tout ce qui n'y ressemble pas continue vers les thèmes d'ecoute.js.
// Toujours appelé après les alertes : quelqu'un qui va mal n'arrive jamais jusqu'ici.
import { copier } from './etat.js';
import { empreinte, melanger, choisir } from './hasard.js';
import { dateLocale, JOUR } from './temps.js';
import { lettres, COUPE, VIDES } from './phrases.js';
import { savoir } from './savoir.js';

const FAITS_MAX = 60;

/* --------------------------------- Lire --------------------------------- */

/** Une phrase prête à être fouillée : le texte simple, et de quoi retrouver les mots comme ils ont été écrits. */
function phrase(mots) {
  const debuts = [];
  let n = 0;
  for (const m of mots) { debuts.push(n); n += m.n.length + 1; }
  const simple = mots.map((m) => m.n).join(' ');
  /** Les mots d'origine entre deux positions, sans redire « s'appelle » deux fois. */
  const ecrit = (a, b) => mots.filter((_, i) => debuts[i] >= a && debuts[i] < b).map((m) => m.o).filter((o, k, t) => o !== t[k - 1]).join(' ');
  return {
    simple,
    /** Cherche ; renvoie null, ou { 0, 1…, o: (k) => le groupe k tel qu'écrit }. */
    lire(regex) {
      const r = new RegExp(regex.source, `d${regex.flags}`).exec(simple);
      if (!r) return null;
      return Object.assign(r, { o: (k) => (r.indices[k] ? ecrit(...r.indices[k]) : '') });
    },
  };
}

/** Garde le début d'une suite de mots, jusqu'à ce que l'idée change. */
function court(texte, max = 4) {
  const l = texte.split(' ');
  const fin = l.findIndex((m, i) => i > 0 && COUPE.has(lettres(m)));
  return l.slice(0, Math.min(max, fin < 0 ? l.length : fin)).join(' ').slice(0, 28).trim();
}

const capitale = (t) => t.charAt(0).toUpperCase() + t.slice(1);

/* -------------------------------- Les proches ------------------------------- */

// Chaque mot, et s'il est féminin : « ta sœur », « ton chat ».
const PROCHES = {
  chat: 0, chatte: 1, chaton: 0, chien: 0, chienne: 1, chiot: 0, lapin: 0, lapine: 1, hamster: 0, poisson: 0, oiseau: 0, perruche: 1, perroquet: 0, cheval: 0, jument: 1, poney: 0,
  tortue: 1, serpent: 0, lezard: 0, gecko: 0, rat: 0, souris: 1, furet: 0, 'cochon d inde': 0, poule: 1, chevre: 1, ane: 0,
  frere: 0, soeur: 1, 'grand frere': 0, 'grande soeur': 1, 'petit frere': 0, 'petite soeur': 1, 'demi frere': 0, 'demi soeur': 1, jumeau: 0, jumelle: 1, mere: 1, pere: 0, maman: 1, papa: 0, cousin: 0, cousine: 1,
  oncle: 0, tante: 1, neveu: 0, niece: 1, 'grand mere': 1, 'grand pere': 0, mamie: 1, papi: 0, parrain: 0, marraine: 1, fils: 0, fille: 1, mari: 0, femme: 1, bebe: 0,
  ami: 0, amie: 1, 'meilleur ami': 0, 'meilleure amie': 1, 'meilleur pote': 0, 'meilleure pote': 1, pote: 0, copain: 0, copine: 1, voisin: 0, voisine: 1, coloc: 0, prof: 0, coach: 0, patron: 0, patronne: 1,
  voiture: 1, velo: 0, moto: 1, scooter: 0, ordi: 0, plante: 1, peluche: 1, doudou: 0, guitare: 1,
};
const QUI = Object.keys(PROCHES).sort((a, b) => b.length - a.length).join('|');
const ACCENTS = { soeur: 'sœur', 'demi soeur': 'demi-sœur', 'grande soeur': 'grande sœur', 'petite soeur': 'petite sœur', frere: 'frère', 'grand frere': 'grand frère', 'petit frere': 'petit frère', 'demi frere': 'demi-frère', mere: 'mère', pere: 'père', 'grand mere': 'grand-mère', 'grand pere': 'grand-père', niece: 'nièce', bebe: 'bébé', velo: 'vélo', lezard: 'lézard', ane: 'âne', chevre: 'chèvre', 'cochon d inde': "cochon d'Inde" };
const mot = (qui) => ACCENTS[qui] ?? qui;
/** « ton chat », « ta sœur », « ton amie ». */
export const aToi = (qui) => `${PROCHES[qui] && !/^[aeiou]/.test(qui) ? 'ta' : 'ton'} ${mot(qui)}`;

const PREFERES = {
  couleur: 1, film: 0, serie: 1, jeu: 0, 'jeu video': 0, livre: 0, matiere: 1, plat: 0, chanson: 1, groupe: 0, chanteur: 0, chanteuse: 1, artiste: 0, animal: 0, sport: 0, saison: 1, manga: 0, anime: 0, dessert: 0, jour: 0, personnage: 0, fruit: 0, gateau: 0, glace: 1, equipe: 1, joueur: 0, mot: 0, chiffre: 0, nombre: 0, moment: 0, prof: 0, acteur: 0, actrice: 1, youtubeur: 0, streamer: 0, pizza: 1, musique: 1, pays: 0, ville: 1, boisson: 1, fleur: 1, odeur: 1,
};
export const PREF = Object.keys(PREFERES).sort((a, b) => b.length - a.length).join('|');
const PREF_ACCENTS = { serie: 'série', matiere: 'matière', 'jeu video': 'jeu vidéo', gateau: 'gâteau', equipe: 'équipe' };
const prefere = (quoi) => `${PREFERES[quoi] && !/^[aeiou]/.test(quoi) ? 'ta' : 'ton'} ${PREF_ACCENTS[quoi] ?? quoi} ${PREFERES[quoi] ? 'préférée' : 'préféré'}`;

const ACTIVITES = { foot: 'le foot', football: 'le foot', basket: 'le basket', tennis: 'le tennis', danse: 'la danse', piano: 'le piano', guitare: 'la guitare', batterie: 'la batterie', basse: 'la basse', violon: 'le violon', chant: 'le chant', natation: 'la natation', judo: 'le judo', rugby: 'le rugby', hand: 'le hand', volley: 'le volley', escalade: 'l’escalade', dessin: 'le dessin', theatre: 'le théâtre', equitation: 'l’équitation', skate: 'le skate', velo: 'le vélo', course: 'la course', muscu: 'la muscu', boxe: 'la boxe', karate: 'le karaté', gym: 'la gym', badminton: 'le badminton', couture: 'la couture', photo: 'la photo' };
const CLASSES = { cp: 'CP', ce1: 'CE1', ce2: 'CE2', cm1: 'CM1', cm2: 'CM2', '6e': 'sixième', '6eme': 'sixième', sixieme: 'sixième', '5e': 'cinquième', '5eme': 'cinquième', cinquieme: 'cinquième', '4e': 'quatrième', '4eme': 'quatrième', quatrieme: 'quatrième', '3e': 'troisième', '3eme': 'troisième', troisieme: 'troisième', seconde: 'seconde', '2nde': 'seconde', '2de': 'seconde', premiere: 'première', '1ere': 'première', terminale: 'terminale', tle: 'terminale', term: 'terminale', licence: 'licence', master: 'master', prepa: 'prépa', bts: 'BTS', fac: 'fac', apprentissage: 'apprentissage', alternance: 'alternance' };
const CLASSE = Object.keys(CLASSES).join('|');

// Un métier, à sa terminaison ; et les mots qui lui ressemblent sans en être un.
const METIER = /(eur|euse|ier|iere|iste|ien|ienne|logue|trice|pilote|avocate?|architecte|interprete|prof|professeure?|veto|veterinaire|astronaute|juge|maire|presidente?|chef|cheffe|medecin|sage femme|agent|hacker|streamer|gamer|youtuber|designer|developpeuse?|artisan|marin|clown|poete|notaire|libraire|mannequin|gendarme)$/;
const PAS_METIER = /^(meilleure?|interieur|exterieur|superieur|dernier|derniere|premier|premiere|entier|entiere|bien|ancien|rien|mien|tien|sien|combien|seule?|leur|ailleurs|majeure?|mineure?)$/;

/* --------------------------------- Les dates -------------------------------- */

const MOIS = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'];
const MOIS_ECRITS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const LONGUEURS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const FETES = { noel: ['12-25', 'Noël'], halloween: ['10-31', 'Halloween'], 'nouvel an': ['01-01', 'le nouvel an'], ete: ['06-21', 'l’été'], printemps: ['03-20', 'le printemps'], automne: ['09-22', 'l’automne'], hiver: ['12-21', 'l’hiver'], 'saint valentin': ['02-14', 'la Saint-Valentin'], 'poisson d avril': ['04-01', 'le premier avril'], chandeleur: ['02-02', 'la Chandeleur'], 'fete de la musique': ['06-21', 'la fête de la musique'] };

const jourMois = (cle) => {
  const [m, j] = cle.split('-').map(Number);
  return `${j === 1 ? '1er' : j} ${MOIS_ECRITS[m - 1]}`;
};
const cleDate = (j, mois) => {
  const m = MOIS.indexOf(mois);
  const n = ['premier', '1er'].includes(j) ? 1 : Number(j);
  return m >= 0 && n >= 1 && n <= LONGUEURS[m] ? `${String(m + 1).padStart(2, '0')}-${String(n).padStart(2, '0')}` : null;
};
/** Combien de jours d'ici la prochaine fois que cette date revient. 0 : c'est aujourd'hui. */
export function joursAvant(cle, maintenant, decalage) {
  const d = dateLocale(maintenant, decalage);
  const [m, j] = cle.split('-').map(Number);
  const ici = Date.UTC(d.annee, d.mois - 1, d.jour);
  const de = (annee) => Date.UTC(annee, m - 1, j);
  return Math.round(((de(d.annee) < ici ? de(d.annee + 1) : de(d.annee)) - ici) / JOUR);
}
const dansJours = (n) => (n === 0 ? "aujourd'hui" : n === 1 ? 'demain' : `dans ${n} jours`);

/* --------------------------------- Les faits -------------------------------- */

const fait = (k, v, clef, valeurs, seul = true) => ({ type: 'fait', fait: { k, v }, clef, valeurs, seul });
// Après « mon chat s'appelle », ce qui n'est pas un nom.
const PAS_NOM = new Set('comment plus pas quoi pareil comme toujours encore jamais rien il elle demain'.split(' '));
const nomPropre = (texte) => {
  const t = court(texte, 2);
  const premier = lettres(t.split(' ')[0] ?? '');
  return premier && !PAS_NOM.has(premier) ? capitale(t).slice(0, 20) : null;
};

/** Ce que la phrase apprend d'elle-même. « seul » : elle ne disait rien d'autre. */
function faitDans(p, ctx) {
  let r = p.lire(new RegExp(`(?:^| )(?:mon|ma) (${QUI})(?: il| elle)? (?:s appelle|se nomme|s appelait) (.+)$`))
    ?? p.lire(new RegExp(`(?:nom|prenom) de (?:mon|ma) (${QUI}) (?:c est|est) (.+)$`))
    ?? p.lire(new RegExp(`j ai (?:un|une) (${QUI}) (?:qui s appelle|nommee?|appelee?|du nom de) (.+)$`));
  if (r) {
    const nom = nomPropre(r.o(2));
    if (nom) return fait(`nom:${r[1]}`, nom, /s appelait/.test(r[0]) ? 'nomPasse' : 'nomRetenu', { nom, qui: aToi(r[1]) }, r[2].split(' ').length <= 3);
  }
  // « Il s'appelle Pixel », juste après en avoir parlé.
  const qui = ctx.fil?.qui;
  r = qui && (p.lire(/^(?:il|elle) s appelle (.+)$/) ?? (ctx.fil.attend === 'nom' && !ctx.question && p.simple.split(' ').length <= 3 ? p.lire(/^(?:c est |son nom c est )?(.+)$/) : null));
  if (r && !VIDES.has(r[1].split(' ')[0])) {
    const nom = nomPropre(r.o(1));
    if (nom && !/^(aucun|secret|devine)/i.test(nom)) return fait(`nom:${qui}`, nom, 'nomRetenu', { nom, qui: aToi(qui) });
  }
  r = p.lire(new RegExp(`^(?:et |ben |bah |sinon |moi )?j ai (un|une|deux|trois|quatre|cinq|[2-9]) (${QUI})s?(?: et (?:un|une|deux|trois|quatre|[2-9]) (${QUI})s?)?$`));
  if (r) {
    // Elle demande un nom : celui qu'elle ne connaît pas encore.
    const inconnu = ['un', 'une'].includes(r[1]) && [r[2], r[3]].find((x) => x && !ctx.etat?.retenu.faits[`nom:${x}`]);
    return { ...fait(`a:${r[2]}`, r[0].replace(/^.*?j ai /, ''), inconnu ? 'aUn' : 'aPlusieurs', { qui: aToi(inconnu || r[2]) }), qui: inconnu || r[2], attend: inconnu ? 'nom' : null };
  }
  r = p.lire(/(?:^| )j ai (\d{1,2}) ans(?: |$)/) ?? p.lire(/(?:^| )je viens d avoir (\d{1,2}) ans(?: |$)/);
  if (r && Number(r[1]) >= 5 && !/ ans (de|d) /.test(p.simple)) return fait('age', Number(r[1]), 'ageRetenu', { age: r[1] }, p.simple.split(' ').length <= 6);
  r = p.lire(/(?:mon anniversaire|mon anniv|je suis nee?|ma naissance)(?: c)?(?: est| tombe)?(?: le)? (premier|1er|\d{1,2}) (\p{L}+)/u);
  const date = r && cleDate(r[1], r[2]);
  if (date) return fait('anniversaire', date, 'annivRetenu', { date: jourMois(date), dans: ctx.maintenant ? dansJours(joursAvant(date, ctx.maintenant, ctx.etat?.decalage)) : 'un jour' }, true);
  if (ctx.maintenant && /^(ah |au fait |et )?(aujourd hui )?(c est |j ai )?(aujourd hui )?mon (anniversaire|anniv)( aujourd hui)?( !)?$/.test(p.simple)) {
    return fait('anniversaire', dateLocale(ctx.maintenant, ctx.etat?.decalage).cle, 'fete', {});
  }
  r = p.lire(/(?:^| )(?:j habite|je vis|je viens) (a|au|aux|en|pres de|vers) (.+)$/);
  if (r && !/^(seul|cote|deux|trois|loin|peine|campagne|ville|montagne|mer|appart|bout|la|l|ma|mon|un|une|train|cours|colocation|couple|plein|paix|d|de|chez)( |$)/.test(r[2])) {
    const lieu = capitale(court(r.o(2), 3));
    return fait('ville', `${{ a: 'à', 'pres de': 'près de' }[r[1]] ?? r[1]} ${lieu}`, 'villeRetenue', { ville: lieu }, r[2].split(' ').length <= 4);
  }
  r = p.lire(new RegExp(`(?:^| )(?:mon|ma) (${PREF}) preferee?(?: du monde| de tous les temps)? (?:c est|est|ce sont|reste) (.+)$`));
  if (r) return fait(`prefere:${r[1]}`, court(r.o(2)), 'prefereRetenu', { quoi: prefere(r[1]), valeur: court(r.o(2)) });
  r = p.lire(new RegExp(`^(.+) (?:c est|est) (?:mon|ma) (${PREF}) preferee?$`));
  if (r && r[1].split(' ').length <= 5) return fait(`prefere:${r[2]}`, court(r.o(1)), 'prefereRetenu', { quoi: prefere(r[2]), valeur: court(r.o(1)) });
  r = p.lire(/(?:^| )(?:je veux|je voudrais|j aimerais|je reve de|je reve d|mon reve c est de|mon reve c est d) (?:devenir|etre) (?:une? )?(.+)$/);
  if (r) {
    const [premier] = r[1].split(' ');
    if (METIER.test(premier) && !PAS_METIER.test(premier)) return fait('metier', court(r.o(1), 3).replace(/^une? /i, ''), 'metierRetenu', { metier: court(r.o(1), 3).replace(/^une? /i, '') }, r[1].split(' ').length <= 4);
  }
  r = p.lire(new RegExp(`(?:^| )(?:je suis|je rentre|je passe) en (?:classe de )?(${CLASSE})(?: |$)`));
  if (r) return fait('classe', CLASSES[r[1]], 'classeRetenue', { classe: CLASSES[r[1]] }, p.simple.split(' ').length <= 6);
  r = p.lire(new RegExp(`(?:^| )je (?:fais|joue|pratique) (?:du|de la|de l|au|a la|le|la) (${Object.keys(ACTIVITES).join('|')})(?: |$)`));
  if (r) return fait(`fait:${r[1] === 'football' ? 'foot' : r[1]}`, ACTIVITES[r[1]], 'activiteRetenue', { quoi: ACTIVITES[r[1]] }, false);
  return null;
}

/** Range un fait. Renvoie { etat, avant } : ce qu'elle croyait savoir, ou null. */
export function retenirFait(etat, { k, v }) {
  const e = copier(etat);
  const avant = e.retenu.faits[k]?.v ?? null;
  delete e.retenu.faits[k];
  e.retenu.faits[k] = { v, j: e.jour.numero };
  const cles = Object.keys(e.retenu.faits);
  for (const c of cles.slice(0, Math.max(0, cles.length - FAITS_MAX))) delete e.retenu.faits[c];
  return { etat: e, avant: avant === v ? null : avant };
}

export function oublierFait(etat, k) {
  const e = copier(etat);
  delete e.retenu.faits[k];
  return e;
}

/** Un fait en clair, pour son carnet : { titre, valeur }. */
export function direFait(k, v) {
  const [sorte, quoi] = k.split(':');
  const titre = {
    age: () => 'Ton âge', anniversaire: () => 'Ton anniversaire', ville: () => 'Chez toi', classe: () => 'Ta classe', metier: () => 'Plus tard',
    nom: () => capitale(aToi(quoi)), a: () => 'À la maison', prefere: () => capitale(prefere(quoi)), fait: () => 'Tu fais',
  }[sorte]?.() ?? capitale(quoi ?? sorte);
  const valeur = sorte === 'age' ? `${v} ans` : sorte === 'anniversaire' ? `le ${jourMois(v)}` : sorte === 'a' ? v.replace(/\b(\p{L}+(?: d inde)?)(s?)\b/gu, (t, m, s) => (ACCENTS[m] ? ACCENTS[m] + s : t)) : String(v);
  return { titre, valeur };
}

/** Tout ce qu'elle a retenu, du plus récent au plus ancien : [{ k, titre, valeur }]. Un nom remplace « un chat ». */
export function bilanFaits(e) {
  const f = e.retenu.faits;
  return Object.keys(f).reverse().filter((k) => !(k.startsWith('a:') && f[`nom:${k.slice(2)}`])).map((k) => ({ k, ...direFait(k, f[k].v) }));
}

/** Son anniversaire à fêter aujourd'hui, une seule fois par an ? */
export const anniversaireDuJour = (e, maintenant) => {
  const d = dateLocale(maintenant, e.decalage);
  return e.retenu.faits.anniversaire?.v === d.cle && e.retenu.fete !== d.annee;
};

/* -------------------------------- Se souvenir ------------------------------- */

const memoire = (clef, valeurs, plus = {}) => ({ type: 'memoire', clef, valeurs, ...plus });

/** Une question sur ce qu'elle a retenu : une vraie réponse, ou l'aveu qu'on ne le lui a jamais dit. */
function rappelDans(p, { etat, maintenant, question: ctxQuestion }) {
  const f = etat?.retenu.faits ?? {};
  const inconnu = (quoi, plus) => memoire('inconnu', { quoi }, plus);
  let r = p.lire(new RegExp(`(?:comment|nom|prenom|nomme).*(?:^| )(?:mon|ma) (${QUI})(?: |$)`)) ?? p.lire(new RegExp(`^(?:mon|ma) (${QUI}) .*(?:appelle comment|comment il s appelle|c est quoi son nom)`));
  if (r && /appell|nom|comment/.test(p.simple) && !/comment (va|faire|gerer|dire|je|on|calmer|rendre|aider)/.test(p.simple)) {
    const v = f[`nom:${r[1]}`]?.v;
    return v ? memoire('nomConnu', { nom: v, qui: aToi(r[1]) }) : inconnu(`le nom de ${aToi(r[1])}`, { qui: r[1], attend: 'nom' });
  }
  r = p.lire(new RegExp(`(?:je t ai|je t avais|je t en ai) (?:deja )?(?:parle|dit|raconte).* (?:mon|ma) (${QUI})(?: |$)`));
  if (r && ctxQuestion) {
    const v = f[`nom:${r[1]}`]?.v;
    return v ? memoire('nomConnu', { nom: v, qui: aToi(r[1]) }) : inconnu(`le nom de ${aToi(r[1])}`, { qui: r[1], attend: 'nom' });
  }
  if (/(j ai quel age|quel age j ai|mon age)/.test(p.simple)) return f.age ? memoire('ageConnu', { age: f.age.v }) : inconnu('ton âge');
  if (/(quand|dans combien|date|c est quoi|tu sais|combien de).*(mon anniversaire|mon anniv)|(mon anniversaire|mon anniv)( c)? est quand/.test(p.simple)) {
    return f.anniversaire ? memoire('annivConnu', { date: jourMois(f.anniversaire.v), dans: maintenant ? dansJours(joursAvant(f.anniversaire.v, maintenant, etat.decalage)) : '' }) : inconnu('la date de ton anniversaire');
  }
  if (/(j habite ou|ou j habite|ou est ce que j habite|je vis ou|ou je vis)/.test(p.simple)) return f.ville ? memoire('villeConnue', { ville: f.ville.v }) : inconnu('où tu habites');
  r = p.lire(new RegExp(`(?:mon|ma) (${PREF}) preferee?$`));
  if (r) return f[`prefere:${r[1]}`] ? memoire('prefereConnu', { quoi: prefere(r[1]), valeur: f[`prefere:${r[1]}`].v }) : inconnu(prefere(r[1]));
  if (/(je veux (faire|etre|devenir) quoi|mon (futur )?metier|quel metier je veux|ce que je veux faire) ?(plus tard)?$/.test(p.simple) && (ctxQuestion || /quoi|quel/.test(p.simple))) return f.metier ? memoire('metierConnu', { metier: f.metier.v }) : inconnu('ce que tu veux faire plus tard');
  if (/(je suis en quelle classe|en quelle classe je suis)/.test(p.simple)) return f.classe ? memoire('classeConnue', { classe: f.classe.v }) : inconnu('ta classe');
  if (/(tu sais quoi (sur|de) moi|(que|ce que|qu est ce que) tu (sais|connais|as retenu|retiens) (sur|de) moi|que sais tu (sur|de) moi|tu as retenu quoi|tu retiens quoi)/.test(p.simple) && etat) {
    const l = bilanFaits(etat);
    if (l.length) return memoire(l.length > 2 ? 'bilan' : 'bilanCourt', { n: l.length, faits: l.slice(0, 3).map((x) => `${x.titre.charAt(0).toLowerCase()}${x.titre.slice(1)} (${x.valeur})`).join(', ') });
  }
  return null;
}

/** « Oublie mon âge. » Ce qui n'était pas retenu ne s'oublie pas. */
function oubliDans(p, { etat, fil }) {
  if (fil?.attend === 'oubli' && /^(oui|oui .*|vas y|ok|d accord)$/.test(p.simple)) return { type: 'oubli', tout: true, clef: 'oubliTout', valeurs: {} };
  if (!/^(stp |s il te plait )?(oublie|efface|supprime|retire|tu peux oublier|tu peux effacer|j aimerais que tu oublies)( |$)/.test(p.simple)) return null;
  if (/(tout ce que|tout sur moi|tout .*moi|tout$)/.test(p.simple)) return { type: 'oubli', attend: 'oubli', clef: 'oubliSur', valeurs: {} };
  const f = etat?.retenu.faits ?? {};
  const r = p.lire(new RegExp(`(?:mon|ma) (${QUI})(?: |$)`));
  const q = p.lire(new RegExp(`(?:mon|ma) (${PREF}) preferee?`));
  const k = q ? [`prefere:${q[1]}`]
    : /mon age/.test(p.simple) ? ['age'] : /mon anniv/.test(p.simple) ? ['anniversaire'] : /(ma ville|ou j habite|mon adresse)/.test(p.simple) ? ['ville'] : /ma classe/.test(p.simple) ? ['classe'] : /(mon metier|ce que je veux faire)/.test(p.simple) ? ['metier']
      : r ? [`nom:${r[1]}`, `a:${r[1]}`] : null;
  if (/mon prenom/.test(p.simple) && etat?.retenu.prenom) return { type: 'oubli', prenom: true, clef: 'oublie', valeurs: { quoi: 'ton prénom' } };
  const connus = k?.filter((x) => f[x]);
  if (!k) return null;
  return connus.length ? { type: 'oubli', cles: connus, clef: 'oublie', valeurs: { quoi: direFait(connus[0], f[connus[0]].v).titre.toLowerCase() } } : { type: 'oubli', clef: 'rienAOublier', valeurs: {} };
}

/* ---------------------------------- Talents --------------------------------- */

const talent = (clef, valeurs = {}) => ({ type: 'talent', clef, valeurs });
const nombre = (n) => String(Math.round(n * 10000) / 10000).replace('.', ',');

/** Calcule « 12 x 7 - 3 », sans jamais exécuter du texte. Renvoie { resultat, calcul } ou null. */
export function calculer(texte) {
  const t = texte.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/,(?=\d)/g, '.')
    .replace(/divise(e|s|es)? par/g, '/').replace(/multiplie(e|s|es)? par|fois|×|(?<=\d\s*)x(?=\s*\d)/g, '*').replace(/\bplus\b/g, '+').replace(/\bmoins\b/g, '-').replace(/÷|(?<=\d\s*):(?=\s*\d)|(?<=\d\s*)sur(?=\s*\d)/g, '/');
  const r = /\d+(?:\.\d+)?(?:\s*[-+*/]\s*\d+(?:\.\d+)?)+/.exec(t);
  if (!r) return null;
  const jetons = r[0].match(/\d+(?:\.\d+)?|[-+*/]/g);
  if (jetons.length > 15) return null;
  const pile = [Number(jetons[0])];
  for (let i = 1; i < jetons.length; i += 2) {
    const b = Number(jetons[i + 1]);
    if (jetons[i] === '*') pile.push(pile.pop() * b);
    else if (jetons[i] === '/') pile.push(pile.pop() / b);
    else pile.push(jetons[i] === '-' ? -b : b);
  }
  const resultat = pile.reduce((a, b) => a + b, 0);
  const reste = t.replace(r[0], '').replace(/[=?!.\s]/g, '');
  return { resultat, calcul: jetons.map((j) => (j === '*' ? '×' : j.replace('.', ','))).join(' '), nu: !reste };
}

// Une décision qui pèse n'est pas un jeu : elle ne tranche pas à la place de quelqu'un.
const PESE = /(quitt|romp|rupture|largu|fugu|avort|medic|arret|abandon|avou|mourir|vivre|parents?|divorc|demission|dire a|tromp|depart|porter plainte|drogue|alcool|fumer|boire)/;
const option = (t) => t.replace(/^(?:a|de|d|du|des)\s+(?=\S+\s)/, '').trim();

function choixDans(p, hasard) {
  const r = p.lire(/(?:choisis|choisi|decide|tranche|hesite|hesites|choisir|prefere|preferes)(?: .*?)? entre (.+?) (?:et|ou) (.+)$/)
    ?? p.lire(/^(?:.* )?(?:choisis|choisi|tranche|decide)(?: pour moi)? (.+?) ou (.+)$/)
    ?? p.lire(/^(?:je|on) (?:prends?|mets?|fais|fait|manges?|regardes?|choisis|choisit|joues?|achetes?|lis|lit|bois|boit|vais|va)(?: a| au)?(?: quoi)? (.+?) ou (.+)$/)
    ?? p.lire(/vaut mieux (.+?) ou (.+)$/);
  const pref = r ? null : p.lire(/^(?:et )?tu (?:preferes|aimes mieux|choisis|prends) (.+?) ou (.+)$/);
  const m = r ?? pref;
  if (!m) return null;
  const [a, b] = [option(m.o(1)), option(m.o(2))].map((x) => x.replace(/^(?:plutôt|plutot)\s+/i, ''));
  if (!a || !b || [a, b].some((x) => x.split(' ').length > 6 || x.length > 30) || /^(quoi|pas|non|rien)$/.test(lettres(b))) return null;
  if (PESE.test(lettres(`${a} ${b}`))) return talent('choixLourd');
  // Ses préférences à elle ne changent pas d'un jour à l'autre ; ses conseils, si.
  const [x, y] = [a, b].sort((u, v) => (lettres(u) < lettres(v) ? -1 : 1));
  const tire = pref ? melanger(empreinte(lettres(`${x}|${y}`))) : hasard;
  const pris = tire < 0.5 ? x : y;
  return talent(pref ? 'prefere' : 'choix', { choix: pris, autre: pris === x ? y : x });
}

function talentDans(texte, p, ctx) {
  const { maintenant = 0, etat, capitales = {} } = ctx;
  const t = p.simple;
  const hasard = melanger(empreinte(texte) + Math.floor(maintenant / 1000));
  const c = calculer(texte);
  if (c && (c.nu || /^(ca fait )?(combien|calcule|c est quoi|ca fait|tu peux calculer|resultat|dis moi|et|quanto)/.test(t) || /combien/.test(t))) {
    return Number.isFinite(c.resultat) ? talent('calcul', { calcul: c.calcul, resultat: nombre(c.resultat) }) : talent('calculZero');
  }
  let r = p.lire(/racine (?:carree )?de (\d+)/);
  if (r) return talent('calcul', { calcul: `√${r[1]}`, resultat: nombre(Math.sqrt(Number(r[1]))) });
  r = /(\d+(?:[.,]\d+)?)\s*(?:%|pour ?cents?)\s*de\s*(\d+(?:[.,]\d+)?)/i.exec(texte);
  if (r) return talent('calcul', { calcul: `${r[1]} % de ${r[2]}`, resultat: nombre((Number(r[1].replace(',', '.')) * Number(r[2].replace(',', '.'))) / 100) });
  r = p.lire(/(moitie|double|triple|tiers) de (\d+)$/);
  if (r) return talent('calcul', { calcul: `${r[1].replace('moitie', 'moitié')} de ${r[2]}`, resultat: nombre(Number(r[2]) * { moitie: 0.5, double: 2, triple: 3, tiers: 1 / 3 }[r[1]]) });

  if (/(pile ou face|lance une piece|tire a pile)/.test(t)) return talent('piece', { face: hasard < 0.5 ? 'Pile' : 'Face' });
  if (/(lance|jette|tire) (un |le |les |deux |ton |tes )?des?( .*)?$/.test(t) && !/(lance|jette|tire) (un |le )?(defi|ballon|jeu)/.test(t) && !/ de (\D)/.test(`${t} `.replace(/ de a| de (stp|s il)/, ''))) return talent('de', { n: 1 + Math.floor(hasard * 6) });
  r = p.lire(/(?:nombre|chiffre|numero)(?: au hasard)? entre (\d{1,6}) et (\d{1,6})/) ?? p.lire(/entre (\d{1,6}) et (\d{1,6})$/);
  if (r) {
    const [a, b] = [Number(r[1]), Number(r[2])].sort((x, y) => x - y);
    return talent('nombre', { n: a + Math.floor(hasard * (b - a + 1)) });
  }
  if (/(donne|dis|choisis|trouve|pense a).*(un nombre|un chiffre|un numero)/.test(t)) return talent('nombre', { n: 1 + Math.floor(hasard * 99) });

  if (/(je|on) (mange|mangerait|cuisine|prepare|fait|fais) quoi( a manger)? (ce soir|ce midi|a midi|a manger|au gouter|pour le diner|au diner)|(je|on) mange quoi|une idee (de repas|pour manger)/.test(t)) return talent('repas');
  const choix = choixDans(p, hasard);
  if (choix) return choix;

  if (maintenant && /(quel jour (on est|sommes|est ce)|(on est|c est) quel jour|on est le combien|quelle date|c est quoi la date|date d aujourd hui)/.test(t)) {
    const d = dateLocale(maintenant, etat?.decalage);
    return talent('date', { date: `${d.semaine} ${d.jour === 1 ? '1er' : d.jour} ${MOIS_ECRITS[d.mois - 1]}` });
  }
  if (maintenant && /(combien de (jours|temps|dodos|semaines)|dans combien|c est quand)/.test(t)) {
    const fete = Object.keys(FETES).find((k) => new RegExp(`(^| )${k}( |$)`).test(t));
    const le = p.lire(/le (premier|1er|\d{1,2}) (\p{L}+)$/u);
    const cle = fete ? FETES[fete][0] : le && cleDate(le[1], le[2]);
    if (cle) {
      const n = joursAvant(cle, maintenant, etat?.decalage);
      return talent(n ? 'compteJours' : 'cEstAujourdhui', { n, fete: fete ? FETES[fete][1] : `le ${jourMois(cle)}`, jours: n > 1 ? 'jours' : 'jour' });
    }
  }
  r = p.lire(/capitale (?:de l |de la |du |des |de |d )(.+)$/);
  if (r) {
    const pays = capitales[r[1]];
    return pays ? talent('capitale', { pays: pays[0], ville: pays[1] }) : talent('capitaleInconnue', { pays: capitale(r.o(1)) });
  }
  r = p.lire(/^(?:ecris|dis|epelle|mets|c est quoi|ecris moi|dis moi) (?:le mot |mon prenom )?(.+) a l envers$/);
  if (r) return talent('envers', { mot: r.o(1), envers: [...r.o(1)].reverse().join('') });
  if (/(ecris|fais|invente|dis|recite|raconte).*(poeme|poesie|haiku)|^(un )?(poeme|haiku)$/.test(t)) return talent('poeme');
  r = p.lire(/^(?:tu peux )?(?:compte|compter|comptes) (?:jusqu a|jusque) (\d+)$/);
  if (r) return talent(Number(r[1]) > 20 ? 'compterLoin' : 'compter', { n: r[1] });
  return null;
}

/* ---------------------------- Les notes, et ce qui est fini ---------------------------- */

const PAS_NOTE = /^\s*(ans?|euros?|€|h\b|heures?|min|fois|messages?|jours?|mois|semaines?|personnes?|cm|kg|km|likes?|abonn|vues|enfants?|chats?|chiens?)/i;

function noteDans(texte, p) {
  const seule = /^\s*(\d{1,2}(?:[.,]\d+)?)\s*(?:\/|sur)\s*(10|20|100)\s*!*\s*$/.exec(texte);
  const r = seule ? [...seule, ''] : /(?:^|\s)j['’\s]?\s?ai\s+(?:un\s+|une\s+)?(\d{1,2}(?:[.,]\d+)?)()\s*((?:en|au|aux)\s+[a-zà-ü].*)$/i.exec(texte)
    ?? /(?:^|\s)j['’\s]?\s?ai\s+(?:enfin\s+|juste\s+|seulement\s+)?(?:eu|re[cç]u|pris|chop[eé]|tap[eé])\s+(?:un\s+|une\s+)?(\d{1,3}(?:[.,]\d+)?)\s*(?:(?:\/|sur)\s*(\d{1,3}))?(.*)$/i.exec(texte);
  if (!r || PAS_NOTE.test(r[3]) || (!r[2] && r[3].trim() && !/^\s*(de moyenne|en|au|aux|à|a|dans|!|\.|,|et|donc|mdr)/i.test(r[3]))) return null;
  const sur = Number(r[2] || 20);
  const n = Number(r[1].replace(',', '.'));
  if (!sur || n > sur) return null;
  const k = n / sur;
  const m = p.lire(/(?:^| )(?:en|au|aux|a la|a l) ([a-z].*)$/);
  const quoi = m ? court(m.o(1), 3) : '';
  return {
    type: 'note', part: k, matiere: quoi ? lettres(quoi) : '',
    clef: k >= 0.95 ? 'noteParfaite' : k >= 0.7 ? 'noteHaute' : k >= 0.5 ? 'noteMoyenne' : 'noteBasse',
    valeurs: { note: r[2] && sur !== 20 ? `${r[1]} sur ${r[2]}` : r[1], ou: quoi ? ` en ${quoi}`.replace(/ en (bac|brevet|controle|contrôle|permis|code)/, ' au $1') : '' },
  };
}

const TIEN = { mes: 'tes', mon: 'ton', ma: 'ta' };
function finiDans(p) {
  const r = p.lire(/^(?:ca y est |enfin |bon |voila )?j ai (?:enfin |tout |presque )?(?:fini|termine) (mes|mon|ma|le|la|les|l|de|d) ?(.+)$/);
  if (!r || /(vie|jours|avec|chemin|amitie|couple|relation|histoire d amour)/.test(r[2])) return null;
  const quoi = court(r.o(2), 4);
  return { type: 'note', clef: 'fini', valeurs: { quoi: `${TIEN[r[1]] ?? (r[1] === 'd' ? "d'" : r[1] === 'l' ? "l'" : r[1])} ${quoi}`.replace(/(['’]) (?:[ld]['’])?/, '$1') } };
}

/* ---------------------------------- Le fil --------------------------------- */

const ENCORE = /^(et |mais |ah |oh |oui |ok )?(pourquoi( ca| donc| tu dis ca)?|comment ca|c est a dire|cad|genre|continue|vas y|developpe|explique( moi)?( stp)?|dis m en plus|raconte( moi)?|et alors|et apres|et|la suite|encore|je comprends pas|j ai pas compris|quel rapport|hein|quoi)$/;
const REDIS = /^(tu (as|avais) dit quoi|tu dis quoi|(qu est ce que|c est quoi ce que|quoi) tu (as|viens de) (dit|dire)|tu peux (me )?(repeter|redire)|repete( stp)?|redis( moi| le)?( stp)?|j ai pas (vu|lu|entendu))( la| deja| avant)?$/;
const SURE = /^(tu es|t es|vraiment|tu en es|es tu) ?(sur|sure|certaine|serieuse)?( de toi| de ca)?$/;
const DEJA = /(tu (l )?as deja dit|tu te repetes|tu radotes|deja dit|encore cette phrase|toujours (la )?meme (chose|phrase|reponse)|tu dis toujours)/;

function filDans(p, { fil, attendue }) {
  if (!fil) return null;
  if (DEJA.test(p.simple)) return { type: 'suite', clef: fil.liste ? 'dejaDit' : 'dejaDitSeul', valeurs: {}, refaire: Boolean(fil.liste) };
  // « T'as dit quoi ? » : sa dernière phrase, mot pour mot.
  if (fil.dit && REDIS.test(p.simple)) return { type: 'suite', clef: fil.dit.length <= 100 ? 'redit' : 'reditSeul', valeurs: { phrase: fil.dit.replaceAll('« ', '“').replaceAll(' »', '”') } };
  if (ENCORE.test(p.simple) && fil.liste) return { type: 'suite', clef: 'lien', valeurs: {}, refaire: true };
  if (SURE.test(p.simple) && p.simple !== 'tu es') return { type: 'recu', clef: 'sure', valeurs: {} };
  if (!attendue) return null;
  if (/^(ah |ben |bah |bon )?(oui|ouais|oui oui|carrement|grave|bien sur|evidemment|un peu|je crois|toujours|souvent|exactement|c est ca)$/.test(p.simple)) return { type: 'recu', clef: 'ouiRecu', valeurs: {} };
  if (/^(ah |ben |bah |bon )?(non|nan|pas du tout|jamais|pas vraiment|non merci|pas trop|aucun|aucune|rien)$/.test(p.simple)) return { type: 'recu', clef: 'nonRecu', valeurs: {} };
  if (/^(ben |bah )?(je sais pas( trop)?|je ne sais pas|aucune idee|bof|peut etre|ca depend|les deux)$/.test(p.simple)) return { type: 'recu', clef: 'saisPasRecu', valeurs: {} };
  return null;
}

/* --------------------------------- Ensemble -------------------------------- */

/**
 * Tout ce qui se traite avant les thèmes, ou null. « ctx » :
 *   etat, maintenant : la partie et l'heure (sans elles, elle ne sait ni dater ni se souvenir)
 *   fil              : { liste, qui, attend } ce dont on vient de parler ; attendue : elle vient de poser une question
 */
export function reflechir(texte, mots, ctx = {}) {
  const p = phrase(mots);
  return filDans(p, ctx)
    ?? oubliDans(p, ctx)
    ?? rappelDans(p, ctx)
    ?? noteDans(texte, p)
    ?? talentDans(texte, p, ctx)
    ?? (ctx.etat ? savoir(p.simple, ctx) : null)
    ?? (ctx.question ? null : faitDans(p, ctx) ?? finiDans(p));
}

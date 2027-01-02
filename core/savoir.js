// Ce qu'elle sait de la vraie partie, pour répondre juste quand on lui demande : son humeur, sa charge,
// hier, un record, un rêve. Et les pensées qui lui viennent en repensant à toi.
import { dominante } from './emotions.js';
import { jourDepuisArrivee } from './simulation.js';
import { tempsDuJour, lubieDuJour } from './lubies.js';
import { faitsDuJour, pageDuJour } from './journal.js';
import { bouton } from './plante.js';
import { numeroJour, dateLocale } from './temps.js';
import { empreinte, melanger } from './hasard.js';
import { direFait, joursAvant, aToi, PREF } from './reflexion.js';

const dit = (clef, valeurs = {}) => ({ type: 'savoir', clef, valeurs });
const simple = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const pluriel = (n, un, plusieurs) => `${n} ${n > 1 ? plusieurs : un}`;

/** Ses préférences à elle : toujours les mêmes, dites autrement. Le reste a une réponse commune. */
export const TIENS = ['couleur', 'film', 'serie', 'jeu', 'livre', 'matiere', 'plat', 'chanson', 'animal', 'saison', 'jour', 'mot', 'chiffre', 'moment', 'odeur', 'pays', 'dessert', 'sport'];
const COMME = { 'jeu video': 'jeu', musique: 'chanson', nombre: 'chiffre', manga: 'livre', anime: 'serie', gateau: 'dessert', glace: 'dessert', pizza: 'plat', ville: 'pays', fleur: 'odeur' };

/** Le jeu dont on parle, ou à défaut celui auquel on joue le plus. */
function jeuDe(t, e, jeux) {
  const nomme = jeux.find((j) => new RegExp(`(^| )${simple(j.nom)}( |$)`).test(t));
  if (nomme) return nomme;
  const favori = Object.entries(e.jeux).sort((a, b) => b[1].parties - a[1].parties)[0]?.[0];
  return jeux.find((j) => j.id === favori) ?? null;
}

/** Une journée racontée en deux phrases, comme dans son journal. */
function journee(page, { journal, jeux }, e) {
  if (!page || !journal) return null;
  const l = pageDuJour(page, journal, e.graine, Object.fromEntries(jeux.map((j) => [j.id, j.nom]))).slice(1, -1).map((x) => x.replace(/^\[[a-z]+\]\s*/, ''));
  let texte = l[0] ?? '';
  if (l[1] && texte.length + l[1].length < 110) texte += ` ${l[1]}`;
  return texte;
}

/** Répond à une question sur elle ou sur vous deux, ou null si ce n'en est pas une. */
export function savoir(t, { etat: e, maintenant, monde = {}, question }) {
  const { jeux = [], formes = [], temps = [], chantiers = [], reves = [], lubies = [] } = monde;
  const demande = question || /^(dis moi|raconte)/.test(t) || /(^| )(quoi|combien|quand|quelle?)( |$)/.test(t);
  if (!demande) return null;

  const tien = new RegExp(`(?:^| )(?:ton|ta|tes) (${PREF})s? preferee?s?(?: |$)`).exec(t);
  if (tien) {
    const quoi = COMME[tien[1]] ?? tien[1];
    return dit(`tien-${TIENS.includes(quoi) ? quoi : 'autre'}`);
  }
  if (/((de |d )?quelle humeur|ton humeur|tu te sens (comment|bien)|comment tu te sens|tu ressens quoi|qu est ce que tu ressens|tu es (triste|heureuse|contente|en colere|de bonne humeur|joyeuse|calme|melancolique|bien))/.test(t) && !/si je|quand je/.test(t)) {
    const d = dominante(e);
    return dit(`humeur-${d.cle}`, { humeur: d.mot });
  }
  if (/(tu es|t es|es tu) (fatiguee?|crevee?|epuisee?|creve|ko|en forme|pleine|chargee|rechargee)|tu as (sommeil|de l energie|assez d energie)|(ton|d) energie (est|il te reste)|combien d energie|ta batterie/.test(t)) {
    const n = Math.round(e.jauges.energie);
    return dit(n >= 75 ? 'energieHaute' : n >= 35 ? 'energieMoyenne' : 'energieBasse', { n });
  }
  if (/(tu penses|tu pensais|tu reflechis) a quoi|a quoi tu penses|c est quoi ton (obsession|idee fixe)/.test(t)) {
    const l = lubieDuJour(e, lubies);
    return l ? dit('penses', { lubie: l.nom.replace(/^./, (c) => c.toLowerCase()) }) : null;
  }
  if (/(quel temps|il pleut|il neige|il fait beau|la meteo).*(chez toi|la bas|ta maison|dedans|ton ecran|de ton cote)|^il fait quel temps (chez toi|la bas)|^quel temps il fait( chez toi)?$/.test(t)) {
    const x = tempsDuJour(e, temps);
    return x ? dit('temps', { temps: x.nom.replace(/^./, (c) => c.toLowerCase()) }) : dit('tempsCalme');
  }
  if (/(on a|tu as|on avait|nous avons) (fait|joue|vecu).*(quoi )?.*hier|hier (on a|tu as|c etait) (fait|joue|comment)|(c etait|raconte) (bien |comment )?(hier|ta journee d hier)|raconte hier/.test(t)) {
    const page = e.journal.find((p) => p.j === numeroJour(maintenant, e.decalage) - 1);
    const texte = journee(page, monde, e);
    return texte ? dit('hier', { texte }) : dit('hierRien');
  }
  if (/(on a|tu as|nous avons) fait quoi aujourd|qu est ce qu on a fait aujourd|(raconte|comment) (moi )?(s est passee? )?(ta|notre) journee|c etait comment ta journee|tu as passe une bonne journee/.test(t)) {
    const texte = journee(faitsDuJour(e.jour), monde, e);
    return texte ? dit('aujourdhui', { texte }) : dit('aujourdhuiRien');
  }
  if (/(mon|le|notre|quel est mon|tu te souviens de mon) (meilleur score|record|meilleur)|mon score/.test(t)) {
    const j = jeuDe(t, e, jeux);
    const record = j && e.jeux[j.id]?.record;
    return record ? dit('record', { record: String(record).replace(/\B(?=(\d{3})+(?!\d))/g, ' '), jeu: j.nom }) : dit('recordRien', { jeu: j?.nom ?? '' });
  }
  if (/(je joue (a quoi )?le plus|mon jeu prefere|a quoi je joue le plus)/.test(t)) {
    const j = jeuDe('', e, jeux);
    return j ? dit('jeuFavori', { jeu: j.nom, parties: pluriel(e.jeux[j.id].parties, 'partie', 'parties') }) : dit('recordRien');
  }
  if (/(on se connait depuis|depuis (combien de temps|quand) (on|qu on|tu es|je|tu me)|ca fait combien de (temps|jours) (qu on|que tu|que je|que l on)|on est a combien de jours|tu es la depuis)/.test(t)) {
    const n = jourDepuisArrivee(e, maintenant);
    return dit(n > 1 ? 'depuis' : 'depuisAujourdhui', { n });
  }
  if (/(c est quoi|quelle est|comment s appelle|tu as quelle|tu es quelle) (ta |cette )?forme/.test(t)) {
    const f = formes.find((x) => x.id === e.formes.actuelle);
    return f ? dit('forme', { forme: f.nom, n: Object.keys(e.formes.vues).length }) : null;
  }
  if (/(on construit quoi|(le|ton|notre) chantier|ca avance.*chantier|on en est ou.*(chantier|construction))/.test(t)) {
    const c = chantiers.find((x) => x.id === e.chantier.actuel);
    if (!c) return dit('chantierRien');
    return dit(e.chantier.etape >= c.etapes.length ? 'chantierFini' : 'chantier', { chantier: c.nom.replace(/^./, (x) => x.toLowerCase()), etape: e.chantier.etape, sur: c.etapes.length });
  }
  if (/(ta|notre|la) plante (va|pousse|est|se porte|grandit)|comment (va|se porte) (ta|notre|la) plante|des nouvelles de (ta|la) plante/.test(t)) {
    const b = bouton(e);
    return dit(b > 0.66 ? 'plantePresque' : b > 0.25 ? 'planteMilieu' : 'planteDebut', { fleurs: e.plante.fleurs.length ? pluriel(e.plante.fleurs.length, 'fleur', 'fleurs') : 'Aucune fleur' });
  }
  if (/(j ai|on a|il me reste) combien d (eclats?|argent)|combien d eclats/.test(t)) return dit('eclats', { n: Math.floor(e.eclats) });
  if (/(tu as|as tu) reve de quoi|(c etait quoi|raconte( moi)?) ton (dernier )?reve|de quoi tu as reve/.test(t)) {
    const dernier = e.carnet.reves.at(-1);
    const r = reves.find((x) => x.id === dernier?.id);
    return r ? dit('reve', { texte: r.resume }) : dit('reveRien');
  }
  return null;
}

/**
 * Une pensée sur la personne, à partir de ce qu'elle a retenu et des heures où elle la voit : { clef, valeurs }, ou null.
 * Chacune porte une clé « id » : on ne repense pas deux fois à la même chose dans la semaine.
 */
export function penseePersonnelle(e, maintenant, hasard = 0) {
  const possibles = [];
  const f = e.retenu.faits;
  const jour = e.jour.numero;
  for (const [k, x] of Object.entries(f)) {
    if (jour - x.j < 1) continue;
    const [sorte, quoi] = k.split(':');
    if (sorte === 'nom') possibles.push([k, 'penseNom', { nom: x.v, qui: aToi(quoi) }]);
    else if (sorte === 'prefere') possibles.push([k, 'pensePrefere', { quoi: direFait(k, x.v).titre.toLowerCase(), valeur: x.v }]);
    else if (sorte === 'fait') possibles.push([k, 'penseActivite', { quoi: x.v }]);
    else if (k === 'metier') possibles.push([k, 'penseMetier', { metier: x.v }]);
    else if (k === 'ville') possibles.push([k, 'penseVille', { ville: x.v }]);
    else if (k === 'anniversaire') {
      const n = joursAvant(x.v, maintenant, e.decalage);
      if (n > 0 && n <= 30) possibles.push([k, 'penseAnniv', { dans: n === 1 ? 'demain' : `dans ${n} jours`, n }]);
    }
  }
  // Ses habitudes : le moment de la journée où elle la voit le plus.
  const h = Object.entries(e.habitudes.moments).sort((a, b) => b[1] - a[1]);
  const total = h.reduce((s, [, n]) => s + n, 0);
  if (total >= 8 && h[0][1] / total > 0.45) possibles.push(['moment', `pense-${h[0][0]}`, {}]);
  const semaine = dateLocale(maintenant, e.decalage).semaine;
  if ((e.habitudes.semaine[semaine] || 0) >= 3) possibles.push([`jour-${semaine}`, 'penseJour', { jour: semaine }]);
  const libres = possibles.filter(([id]) => !(jour - (e.habitudes.pensees[id] ?? -99) < 6));
  if (!libres.length) return null;
  const [id, clef, valeurs] = libres[Math.floor(melanger(empreinte(`${jour}`) + hasard * 1e6) * libres.length) % libres.length];
  return { id, clef, valeurs };
}

/** Note l'heure d'une visite : c'est comme ça qu'elle apprend tes habitudes. Modifie e. */
export function noterVisite(e, maintenant, moment) {
  const h = e.habitudes;
  h.moments[moment] = (h.moments[moment] || 0) + 1;
  // Les vieilles habitudes s'effacent doucement : elle suit ce qui change.
  if (Object.values(h.moments).reduce((a, b) => a + b, 0) > 40) for (const k of Object.keys(h.moments)) h.moments[k] = Math.round(h.moments[k] * 0.7);
  const { semaine } = dateLocale(maintenant, e.decalage);
  if (h.jour !== e.jour.numero) {
    h.jour = e.jour.numero;
    h.semaine[semaine] = Math.min(9, (h.semaine[semaine] || 0) + 1);
  }
}

// Causer : de la conversation pour le plaisir, sans limite par jour et sans effet sur l'histoire.
// Chaque échange est une petite discussion fabriquée ici, jouée sans être enregistrée.
import { copier } from './etat.js';
import { vivre } from './moments.js';
import { empreinte, melanger } from './hasard.js';

export const CATEGORIES = [
  { cle: 'recits', nom: 'Raconte', teinte: '#5be3ff' },
  { cle: 'questions', nom: 'Interroge-moi', teinte: '#c9a6ff' },
  { cle: 'preferes', nom: 'Tu préfères', teinte: '#ff7ac6' },
  { cle: 'devinettes', nom: 'Devinette', teinte: '#5cffc9' },
  { cle: 'blagues', nom: 'Une blague', teinte: '#ffb36b' },
  { cle: 'vraifaux', nom: 'Vrai ou faux', teinte: '#8ee6a0' },
  { cle: 'aventures', nom: 'Aventure', teinte: '#ff9d9d' },
  { cle: 'mots', nom: 'Définition', teinte: '#d8c7ff' },
  { cle: 'demandes', nom: 'J’ai une question', teinte: '#a98bff' },
  { cle: 'inventions', nom: 'Invente', teinte: '#ffd98a' },
  { cle: 'chifoumi', nom: 'Pierre, feuille…', teinte: '#7f9cc4' },
];

/**
 * Tire « combien » éléments d'une liste, sans revoir un élément tant que tous les autres
 * ne sont pas passés. Modifie e.
 */
function piocherNeufs(e, categorie, liste, combien) {
  const c = e.causerie;
  let vus = (c.vus[categorie] ?? []).filter((id) => liste.some((x) => x.id === id));
  const pris = [];
  for (let i = 0; i < Math.min(combien, liste.length); i++) {
    let reste = liste.filter((x) => !vus.includes(x.id) && !pris.includes(x));
    if (!reste.length) {
      // Tout a été vu : on recommence, sans redire le dernier tout de suite.
      const dernier = vus[vus.length - 1];
      vus = pris.map((x) => x.id);
      reste = liste.filter((x) => !pris.includes(x) && (x.id !== dernier || liste.length === 1));
      if (!reste.length) break;
    }
    const k = melanger(empreinte(categorie) + e.graine + c.total * 7919 + i * 977);
    pris.push(reste[Math.min(reste.length - 1, Math.floor(k * reste.length))]);
  }
  c.vus[categorie] = [...vus, ...pris.map((x) => x.id)];
  return pris;
}

/**
 * Renvoie { etat, discussion } pour une catégorie. « textes » : le contenu de data/causerie/.
 */
export function composer(etat, categorie, textes) {
  const e = copier(etat);
  const liste = textes[categorie];
  const n = e.causerie.total;
  const de = (quoi, l) => {
    const k = melanger(empreinte(quoi) + e.graine + n * 104729);
    return l[Math.min(l.length - 1, Math.floor(k * l.length))];
  };
  let debut;
  if (categorie === 'demandes') {
    const trois = piocherNeufs(e, categorie, liste, 3);
    debut = ['[curiosite] Vas-y, demande.', { choix: Object.fromEntries(trois.map((d) => [d.question, [de(d.id, d.reponses)]])) }];
  } else if (categorie === 'inventions') {
    const [sorte] = piocherNeufs(e, categorie, liste, 1);
    debut = sorte.morceaux.map((l, i) => `${i ? '' : `[${sorte.emotion}] `}${de(`${sorte.id}-${i}`, l)}`);
  } else if (categorie === 'chifoumi') {
    const coups = ['Pierre', 'Feuille', 'Ciseaux'];
    const elle = Math.floor(melanger(e.graine + n * 15485863) * 3);
    const issue = (toi) => ['egal', 'gagne', 'perdu'][(toi - elle + 3) % 3];
    debut = ['[concentration] Trois, deux, un.', {
      choix: Object.fromEntries(coups.map((nom, toi) => [nom, [
        `[surprise] Moi : ${coups[elle].toLowerCase()}.`,
        de(`chifoumi-${toi}`, liste.find((x) => x.id === issue(toi)).lignes),
      ]])),
    }];
  } else {
    [{ debut }] = piocherNeufs(e, categorie, liste, 1);
  }
  e.causerie.total += 1;
  e.jour.causeries += 1;
  // Ça l'amuse. Ni lien, ni caractère, ni drapeau : rien qui pèse sur l'histoire.
  vivre(e, 'causerie');
  return { etat: e, discussion: { id: `causerie:${categorie}`, debut } };
}

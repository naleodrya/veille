// Les menus de l'écran principal : « Prendre soin » et « Son monde ». Chaque ligne dit à quoi elle sert et où ça en est.
import * as V from '../core/index.js';
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { son } from './son.js';
import { el } from './ecran.js';
import { h, typo, nombre, dureeTexte } from './outils.js';
import { ICONES } from './icones.js';
import { ajouterAppel, ajouterSuivi, pastille } from './refuge.js';
import { ouvrirFeuille } from './feuilles.js';
import { modeRecharge, modeReparation, modeVeille } from './soins.js';
import { modeRespirer } from './respirer.js';
import { ouvrirChambre } from './chambre.js';
import { ouvrirPlante } from './plante.js';
import { ouvrirSorties } from './sorties.js';
import { ouvrirBoutique } from './boutique.js';
import { ouvrirStudio } from './studio.js';

/** Une liste de lieux ou de gestes : { icone, nom, detail, besoin, voyant, action }. */
function ouvrirMenu(titre, lignes) {
  const { contenu, fermer } = ouvrirFeuille(titre, { classe: '.menu' });
  contenu.append(...lignes.map((l, i) => h(`button.choix-menu${l.besoin ? '.besoin' : ''}`, {
    style: `animation-delay:${i * 45}ms`,
    onclick: () => {
      son.valider();
      fermer();
      l.action();
    },
  }, h('span.rond', { html: ICONES[l.icone] }),
  h('span.mots', {}, h('strong', {}, l.nom), h('small', {}, typo(l.detail))),
  l.voyant ? h('i.voyant') : null)));
}

const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;

export function ouvrirSoins() {
  const e = partie.etat;
  const besoin = V.besoin(e);
  const n = e.fragments.length;
  ouvrirMenu('Prendre soin d’elle', [
    { icone: 'recharger', nom: 'Recharger', besoin: besoin === 'recharger', action: modeRecharge,
      detail: V.estPleine(e) ? 'Son énergie est pleine.' : `Énergie à ${Math.round(e.jauges.energie)} %. Garde le doigt posé sur elle.` },
    { icone: 'reparer', nom: 'Réparer', besoin: besoin === 'reparer', action: modeReparation,
      detail: n ? `${pluriel(n, 'fragment')} à remettre en ordre, en reliant des points.` : 'Rien d’abîmé pour l’instant.' },
    { icone: 'respirer', nom: 'Respirer ensemble', besoin: besoin === 'veille', action: modeRespirer,
      detail: 'Une minute, au même rythme. Ça l’apaise aussi.' },
    { icone: 'veille', nom: 'La mettre en veille', action: modeVeille,
      detail: 'Elle dort, récupère, et rêve parfois. Tu peux fermer l’app.' },
  ]);
}

/* ------------------------------- Son monde ------------------------------- */

const carteLa = () => V.carteArrivee(partie.etat, partie.maintenant);

function detailSortie(e, t) {
  if (carteLa()) return 'Une carte postale est arrivée.';
  if (e.sorties.enCours) return `Elle est en route. Carte dans ${dureeTexte(V.resteSortie(e, t) / V.HEURE)}.`;
  const reste = V.sortiesRestantes(e, t);
  return reste ? 'Envoie-la voir un coin du téléphone.' : 'Assez voyagé pour aujourd’hui.';
}

export function ouvrirMonde() {
  const e = partie.etat;
  const neuves = V.fleursNeuves(e);
  const meubles = Object.keys(e.chambre.poses).length;
  ouvrirMenu('Son monde', [
    { icone: 'chambre', nom: 'Sa chambre', action: ouvrirChambre,
      detail: meubles ? `${pluriel(meubles, 'chose')} chez elle. Va la voir.` : 'Presque vide. À meubler ensemble.' },
    { icone: 'plante', nom: 'Sa plante', voyant: neuves > 0, action: () => ouvrirPlante(),
      detail: neuves ? 'Une fleur s’est ouverte.' : 'Elle pousse avec ce que vous vivez.' },
    { icone: 'monde', nom: 'Sorties', voyant: Boolean(carteLa()), action: () => ouvrirSorties(), detail: detailSortie(e, partie.maintenant) },
    { icone: 'eclat', nom: 'Boutique', action: () => ouvrirBoutique(),
      detail: `${nombre(e.eclats)} éclats. Couleurs, regards, décors, douceurs.` },
    { icone: 'photo', nom: 'Photo', action: ouvrirStudio, detail: 'Un portrait d’elle, à garder ou à envoyer.' },
  ]);
}

ajouterSuivi(() => {
  if (!partie.etat?.arriveeFinie) return;
  pastille(el.menu.monde.firstChild, carteLa() || V.fleursNeuves(partie.etat) ? '' : null, 'point');
});

/* --------------------- Ce qui l'attend, au pied de la lumière -------------------- */
// Ces invitations passent après la métamorphose, les souvenirs et les trouvailles.

ajouterAppel(() => (carteLa()
  ? { cle: 'carte', texte: 'Une carte postale', icone: ICONES.monde, teinte: '#8fd0ff', action: () => ouvrirSorties() }
  : null));

ajouterAppel(() => {
  const neuves = V.fleursNeuves(partie.etat);
  if (!neuves) return null;
  const { sorte } = partie.etat.plante.fleurs.at(-1);
  return { cle: `fleur-${partie.etat.plante.fleurs.length}`, texte: 'Sa plante a fleuri', icone: ICONES.plante, action: () => ouvrirPlante(),
    teinte: donnees.loisirs.fleurs.find((f) => f.sorte === sorte)?.couleur ?? '#6fe3a0' };
});

/** Quand son corps réclame, le bon geste est à portée, sans passer par le menu. */
const BESOINS = {
  recharger: { texte: 'Elle manque d’énergie', icone: 'recharger', teinte: '#5be3ff', action: modeRecharge },
  reparer: { texte: 'Quelque chose est abîmé', icone: 'reparer', teinte: '#ff7ab0', action: modeReparation },
  veille: { texte: 'Respirer avec elle', icone: 'respirer', teinte: '#c06bff', action: modeRespirer },
};
ajouterAppel(() => {
  const b = BESOINS[V.besoin(partie.etat)];
  return b ? { ...b, cle: `besoin-${b.icone}`, icone: ICONES[b.icone] } : null;
});

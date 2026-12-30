// Les menus de l'écran principal : « Prendre soin » et « Son monde ». Chaque tuile dit où ça en est.
import * as V from '../core/index.js';
import { app } from './app.js';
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
import { ouvrirChantier, choisirChantier, detailChantier } from './chantiers.js';
import { ouvrirBazar, tailleBazar } from './bazar.js';
import { ouvrirFormes, portrait, formesVues, mueEnVue } from './formes.js';

/** Des tuiles : { icone ou image, nom, detail, besoin, voyant, action }. Le détail tient en trois ou quatre mots. */
function ouvrirMenu(titre, tuiles) {
  const { contenu, fermer } = ouvrirFeuille(titre, { classe: '.menu' });
  contenu.append(h('div.tuiles', {}, tuiles.map((l, i) => h(`button.choix-menu${l.besoin ? '.besoin' : ''}`, {
    style: `animation-delay:${i * 40}ms`,
    onclick: () => {
      son.valider();
      fermer();
      l.action();
    },
  }, l.image ? h('span.rond.image', {}, l.image) : h('span.rond', { html: ICONES[l.icone] }),
  h('strong', {}, l.nom), h('small', {}, typo(l.detail)),
  l.voyant ? h('i.voyant') : null))));
}

const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;

export function ouvrirSoins() {
  const e = partie.etat;
  const besoin = V.besoin(e);
  const n = e.fragments.length;
  ouvrirMenu('Prendre soin d’elle', [
    { icone: 'recharger', nom: 'Recharger', besoin: besoin === 'recharger', action: modeRecharge,
      detail: V.estPleine(e) ? 'Énergie pleine' : `Énergie à ${Math.round(e.jauges.energie)} %` },
    { icone: 'reparer', nom: 'Réparer', besoin: besoin === 'reparer', action: modeReparation,
      detail: n ? pluriel(n, 'fragment') : 'Rien d’abîmé' },
    { icone: 'respirer', nom: 'Respirer', besoin: besoin === 'veille', action: modeRespirer, detail: 'Une minute, à deux' },
    { icone: 'veille', nom: 'Mettre en veille', action: modeVeille, detail: 'Elle dort et récupère' },
  ]);
}

/* ------------------------------- Son monde ------------------------------- */

const carteLa = () => V.carteArrivee(partie.etat, partie.maintenant);

function detailSortie(e, t) {
  if (carteLa()) return 'Une carte est arrivée';
  if (e.sorties.enCours) return `Carte dans ${dureeTexte(V.resteSortie(e, t) / V.HEURE)}`;
  return V.sortiesRestantes(e, t) ? 'Où va-t-elle ?' : 'Assez voyagé';
}

export function ouvrirMonde() {
  const e = partie.etat;
  const neuves = V.fleursNeuves(e);
  const fleurs = e.plante.fleurs.length;
  const meubles = Object.keys(e.chambre.poses).length;
  const prete = Boolean(mueEnVue());
  ouvrirMenu('Son monde', [
    { image: portrait(e.formes.actuelle, { taille: 44 }), nom: 'Ses formes', voyant: prete, action: ouvrirFormes,
      detail: prete ? 'Prête à changer' : `${formesVues()} sur ${donnees.formes.length}` },
    { icone: 'chambre', nom: 'Sa chambre', action: ouvrirChambre, detail: meubles ? `${pluriel(meubles, 'chose')} chez elle` : 'À meubler ensemble' },
    { icone: 'plante', nom: 'Sa plante', voyant: neuves > 0, action: () => ouvrirPlante(),
      detail: neuves ? 'Une fleur s’est ouverte' : fleurs ? pluriel(fleurs, 'fleur') : 'Elle pousse avec vous' },
    { icone: 'monde', nom: 'Sorties', voyant: Boolean(carteLa()), action: () => ouvrirSorties(), detail: detailSortie(e, partie.maintenant) },
    { icone: 'eclat', nom: 'Boutique', action: () => ouvrirBoutique(), detail: `${nombre(e.eclats)} éclats` },
    { icone: 'chantier', nom: 'Chantier', voyant: V.chantierNeuf(e), action: ouvrirChantier, detail: detailChantier(e) },
    { icone: 'bazar', nom: 'Bazar', action: ouvrirBazar, detail: tailleBazar(e) ? pluriel(tailleBazar(e), 'chose') : 'Encore vide' },
    { icone: 'photo', nom: 'Photo', action: ouvrirStudio, detail: 'Un portrait d’elle' },
  ]);
}

ajouterSuivi(() => {
  if (!partie.etat?.arriveeFinie) return;
  pastille(el.menu.monde.firstChild, carteLa() || V.fleursNeuves(partie.etat) || V.chantierNeuf(partie.etat) || mueEnVue() ? '' : null, 'point');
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

// Leur chantier : une étape posée qu'on n'a pas vue, ou une idée à choisir.
ajouterAppel(() => {
  const e = partie.etat;
  if (!V.chantierNeuf(e)) return null;
  const fini = V.chantierFini(e);
  return { cle: `chantier-${e.chantier.actuel}-${e.chantier.etape}`, texte: fini ? 'Votre chantier est fini' : 'Votre chantier avance', icone: ICONES.chantier, teinte: '#ffc36b', action: ouvrirChantier };
});
ajouterAppel(() => {
  const e = partie.etat;
  // La première idée vient au deuxième jour ; ensuite, quand quelque chose est fini depuis la veille.
  if (['fond', 'lourd'].includes(app.toi.arrive) || e.jour.numero <= e.jours.premier) return null;
  if (e.chantier.actuel && !(V.chantierFini(e) && e.chantier.jour < e.jour.numero)) return null;
  return { cle: `chantier-idee-${Object.keys(e.chantier.finis).length}`, texte: 'Elle a une idée', icone: ICONES.chantier, teinte: '#ffc36b',
    dit: V.lireLigne('[malice] J’ai eu une idée. Elle est trop grande pour moi toute seule.'), action: choisirChantier };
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

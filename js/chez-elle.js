// « Son monde » : un panneau à trois pages (sorties, jardin, chambre), sa puce sur l'écran principal,
// et une invitation quand une carte arrive. Une fleur ouverte allume seulement le voyant de la puce.
import * as V from '../core/index.js';
import { app } from './app.js';
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { son } from './son.js';
import { el } from './ecran.js';
import { h, typo } from './outils.js';
import { ICONES } from './icones.js';
import { ajouterAppel, ajouterSuivi, rafraichir } from './refuge.js';
import { ouvrirFeuille } from './feuilles.js';
import { montrerCompteurs } from './progres.js';
import { pageSorties } from './sorties.js';
import { pageJardin } from './jardin.js';
import { ouvrirChambre } from './chambre.js';

// La chambre n'est pas une page : c'est un lieu, en plein écran.
const PAGES = [['sorties', 'Sorties', pageSorties], ['jardin', 'Jardin', pageJardin], ['chambre', 'Chambre', null]];

const carteLa = () => V.carteArrivee(partie.etat, partie.maintenant);
const fleurLa = () => V.fleurPrete(partie.etat, partie.maintenant, donnees.loisirs.graines);

export function ouvrirMonde(depart = carteLa() ? 'sorties' : fleurLa() ? 'jardin' : 'sorties') {
  const barre = h('div.onglets', { role: 'tablist' }, PAGES.map(([cle, nom]) =>
    h('button.onglet', { role: 'tab', 'data-cle': cle, onclick: () => { son.touche(); montrer(cle); } }, nom)));
  const feuille = ouvrirFeuille('Son monde', { grande: true, classe: '.monde', avant: [barre] });
  const { contenu } = feuille;
  let rythme = null;

  // Ce qu'elle dit dans le panneau : sa voix habituelle est cachée derrière.
  const bulle = h('p.elle-dit', { 'aria-live': 'polite' });
  const dit = (ligne) => {
    if (!ligne) {
      bulle.textContent = '';
      return;
    }
    bulle.textContent = typo(V.lireLigne(ligne.replaceAll('{nom}', partie.etat.nom)).texte);
    bulle.classList.remove('neuve');
    void bulle.offsetWidth;
    bulle.classList.add('neuve');
  };

  function montrer(cle) {
    if (cle === 'chambre') {
      feuille.fermer();
      ouvrirChambre();
      return;
    }
    for (const o of barre.children) o.setAttribute('aria-selected', o.dataset.cle === cle);
    const [, , rendre] = PAGES.find((p) => p[0] === cle);
    const corps = h('div');
    bulle.textContent = '';
    contenu.scrollTop = 0;
    contenu.replaceChildren(bulle, corps);
    rythme = rendre(corps, { dit, apres });
  }

  /** Après un changement : les compteurs, le refuge et la puce suivent. */
  function apres() {
    montrerCompteurs();
    rafraichir();
    majPuce();
  }

  montrer(depart);
  // Les comptes à rebours avancent tant que le panneau est ouvert.
  const minuterie = setInterval(() => {
    if (!contenu.isConnected || app.feuille !== feuille) clearInterval(minuterie);
    else if (!document.hidden) rythme?.();
  }, 1000);
}

export const prix = (n) => h('span.prix', {}, h('span', { html: ICONES.eclat }), String(n));

export const choisir = (liste) => liste[Math.floor(Math.random() * liste.length)];

/* ---------------------------- Puce et invitations ----------------------------- */

let puce = null;
let pastille = null;

function majPuce() {
  if (!partie.etat?.arriveeFinie) return;
  if (!puce) {
    pastille = h('i.voyant');
    puce = h('button.puce-tete.puce-monde', {
      'aria-label': 'Son monde',
      onclick: () => {
        if (app.mode !== 'libre' || app.feuille) return;
        ouvrirMonde();
      },
    }, h('span.icone', { html: ICONES.monde }), h('span', {}, 'Son monde'), pastille);
    el.sousTete.append(puce);
  }
  pastille.hidden = !carteLa() && !fleurLa();
}

ajouterSuivi(majPuce);

// Cette invitation passe après les autres : elle attend sans rien presser.
ajouterAppel(() => (carteLa()
  ? { cle: 'carte', texte: 'Une carte postale', icone: ICONES.monde, teinte: '#8fd0ff', action: () => ouvrirMonde('sorties') }
  : null));

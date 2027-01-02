// La régie : beaucoup de choses veulent se dire au refuge, une seule se dit à la fois.
//
// Trois rangs, du plus fort au plus discret :
//   parole.dire   une discussion, une scène : elle a l'écran pour elle, rien d'autre ne parle pendant ce temps ;
//   dire          une réponse à un geste : elle laisse d'abord lire la phrase affichée (« patience » : combien de temps au plus) ;
//   confier       ce qui vient d'elle-même : il faut en plus un vrai silence, sinon elle se tait.
// Messages et bandeaux comptent aussi : tant qu'ils sont là, rien ne vient s'ajouter.
// Ce module ne dépend de rien, pour que tout le monde puisse s'en servir.

let visible = 0;  // jusqu'à quand sa phrase reste à l'écran ; Infinity tant qu'on ne l'efface pas
let lecture = 0;  // jusqu'à quand il faut la laisser pour qu'on ait le temps de la lire
let autres = 0;   // jusqu'à quand un message ou un bandeau est à l'écran
let accueil = false;

const maintenant = () => performance.now();

/** Une phrase s'affiche. « lire » : en ms, le temps qu'il faut pour la lire, écriture comprise. */
export function afficher(lire = 0) {
  visible = Infinity;
  lecture = maintenant() + lire;
}

/** La phrase s'en va. */
export function effacer() {
  if (visible > maintenant()) visible = maintenant();
  lecture = 0;
}

/** Un message ou un bandeau prend l'écran pour un moment. */
export function occuper(ms) {
  autres = Math.max(autres, maintenant() + ms);
}

/** Pendant qu'elle accueille, tout le reste attend son tour. */
export function accueillir(oui) {
  accueil = oui;
}
export const enAccueil = () => accueil;

/** Combien de ms il faut encore laisser la phrase affichée. */
export const resteALire = () => Math.max(0, lecture - maintenant());

/** Depuis combien de ms plus aucun texte n'est à l'écran ; 0 s'il y en a un. */
export const silence = () => (accueil ? 0 : Math.max(0, maintenant() - Math.max(visible, autres)));

/** Le silence dure-t-il depuis assez longtemps pour dire autre chose ? */
export const auCalme = (ms) => silence() >= ms;

/** Ce qu'il faut de silence, en ms, selon ce qui veut se montrer. */
export const SILENCES = {
  bandeau: 700,    // un succès, un objectif
  geste: 7000,     // un commentaire sur ce qu'elle vient de faire
  annonce: 6000,   // le temps qu'il fait, une invitation
  pensee: 9000,    // elle pense tout haut
  aide: 14000,     // un mode d'emploi
};

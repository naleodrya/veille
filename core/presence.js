// Comment le joueur dit qu'il arrive. Ce petit carnet reste sur l'appareil, à part de la partie :
// il n'est ni exporté, ni copié, ni lu par autre chose que le ton qu'elle prend.

export const ARRIVEES = ['leger', 'entre', 'lourd', 'fond'];
const GARDES = 7;

const propre = (memo) => (Array.isArray(memo?.arrivees) ? memo.arrivees : [])
  .filter((a) => Number.isInteger(a?.j) && ARRIVEES.includes(a.etat));

/** La réponse du jour, ou null si la question n'a pas encore été posée. */
export const arriveeDuJour = (memo, jour) => propre(memo).findLast((a) => a.j === jour)?.etat ?? null;

/** Range la réponse du jour ; changer d'avis remplace la précédente. */
export function noterArrivee(memo, jour, etat) {
  if (!ARRIVEES.includes(etat)) return memo;
  const autres = propre(memo).filter((a) => a.j !== jour);
  return { ...memo, arrivees: [...autres, { j: jour, etat }].slice(-GARDES) };
}

/** Plusieurs jours lourds de suite, ou presque : elle le remarque, sans en faire une affaire. */
export function joursLourds(memo, jour) {
  return propre(memo).filter((a) => a.j > jour - 5 && a.j <= jour && ['lourd', 'fond'].includes(a.etat)).length;
}

/** Un numéro qu'on peut vraiment appeler, sans espaces ; null sinon. */
export function numeroPropre(saisie) {
  const n = String(saisie ?? '').replace(/^(\s*\+.*)\(0\)/, '$1').replace(/[\s.\-()/]/g, '');
  return /^\+?\d{2,15}$/.test(n) ? n : null;
}

// Les niveaux : l'expérience s'accumule, ne se perd jamais.
import { REGLAGES } from './reglages.js';

/** Expérience totale nécessaire pour atteindre un niveau. */
export function xpPourNiveau(n) {
  const { premier, pas } = REGLAGES.niveaux;
  const k = Math.max(0, n - 1);
  return k * premier + (pas * k * (k - 1)) / 2;
}

/** { niveau, dans, pour, part } : dans = xp gagnée depuis ce niveau, pour = xp à gagner jusqu'au suivant. */
export function niveau(e) {
  let n = 1;
  while (e.xp >= xpPourNiveau(n + 1)) n += 1;
  const debut = xpPourNiveau(n);
  const pour = xpPourNiveau(n + 1) - debut;
  return { niveau: n, dans: e.xp - debut, pour, part: (e.xp - debut) / pour };
}

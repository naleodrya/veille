// Le mode d'emploi : tout ce qu'on peut faire, au même endroit.
import { donnees } from './donnees.js';
import { ouvrirFeuille } from './feuilles.js';
import { h, typo } from './outils.js';

export function ouvrirModeEmploi() {
  const { contenu } = ouvrirFeuille('Mode d’emploi', { grande: true });
  // Un titre par sujet, et on n'ouvre que celui qu'on cherche. Chaque mini-jeu explique ses règles lui-même.
  contenu.append(...donnees.aide.map((s, i) => h('details.pli', { open: i === 0 },
    h('summary', {}, h('strong', {}, typo(s.titre))),
    h('ul.emploi', {}, s.lignes.map((l) => h('li', {}, typo(l)))))));
}

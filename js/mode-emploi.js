// Le mode d'emploi : tout ce qu'on peut faire, au même endroit.
import { donnees } from './donnees.js';
import { ouvrirFeuille } from './feuilles.js';
import { h, typo } from './outils.js';

export function ouvrirModeEmploi() {
  const { contenu } = ouvrirFeuille('Mode d’emploi', { grande: true });
  const section = (titre, lignes) => [h('div.groupe.surtitre', {}, titre), h('ul.emploi', {}, lignes.map((l) => h('li', {}, typo(l))))];
  contenu.append(
    ...donnees.aide.flatMap((s) => section(s.titre, s.lignes)),
    h('div.groupe.surtitre', {}, 'Les mini-jeux'),
    ...donnees.jeux.map((j) => h('div.note', {}, h('dl', {}, h('dt', {}, j.nom)), h('ul.emploi', {}, j.notice.map((r) => h('li', {}, typo(r)))))),
  );
}

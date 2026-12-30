// « Ce qu'elle ressent » : ses six émotions en mots, ce qui les fait bouger, et l'état de son corps.
import * as V from '../core/index.js';
import { partie } from './partie.js';
import { replique } from './app.js';
import { JAUGES_ANNEAU, EMOTIONS_VUES, TEINTES_HUMEUR } from './ecran.js';
import { h, typo } from './outils.js';
import { ouvrirFeuille } from './feuilles.js';
import { ouvrirFormes, portrait, formeActuelle, formesVues, mueEnVue } from './formes.js';
import { donnees } from './donnees.js';
import { tempsLa } from './temps.js';

const majuscule = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export function ouvrirRessenti() {
  const e = partie.etat;
  const forte = V.dominante(e).cle;
  const dit = replique(`ressenti.${forte}`);
  const forme = formeActuelle();
  const temps = tempsLa();
  const { contenu } = ouvrirFeuille(e.nom, { grande: true });
  contenu.append(
    h('div.ressenti-tete', { style: `--teinte:${TEINTES_HUMEUR[V.humeur(e)]}` },
      h('strong', {}, typo(majuscule(V.motHumeur(e)))),
      dit ? h('p', {}, typo(dit.texte)) : null,
      temps ? h('small.temps-du-jour', {}, typo(`Aujourd’hui, chez elle : ${temps.nom.charAt(0).toLowerCase()}${temps.nom.slice(1)}.`)) : null),
    h('button.sa-forme.verre', { onclick: ouvrirFormes },
      portrait(forme.id, { taille: 64 }),
      h('span', {}, h('strong', {}, forme.nom), h('small', {}, typo(mueEnVue() ? 'Elle est prête à changer.' : `Sa forme. ${formesVues()} sur ${donnees.formes.length} découvertes.`)))),
    h('div.groupe.surtitre', {}, 'Ce qu’elle ressent'),
    ...V.EMOTIONS.map((cle) => {
      const { nom, teinte, aide } = EMOTIONS_VUES[cle];
      const d = V.degre(e, cle);
      // Touchée, elle dit ce qui la fait bouger. La plus forte est déjà ouverte.
      return h(`details.pli.emotion${d ? '' : '.basse'}`, { style: `--teinte:${teinte}`, open: cle === forte },
        h('summary', { 'aria-label': `${nom} : ${['à peine', 'un peu', 'nettement', 'très fort'][d]}` },
          h('strong', {}, nom),
          h('span.degres', { 'aria-hidden': 'true' }, [1, 2, 3].map((k) => h(`i${k <= d ? '.plein' : ''}`)))),
        h('small', {}, typo(aide)));
    }),
    h('div.groupe.surtitre', {}, 'Son corps, et vous'),
    ...JAUGES_ANNEAU.map((j) => h('details.pli.jauge-pli', { style: `--teinte:${j.teinte}` },
      h('summary', {},
        h('strong', {}, j.cle === 'lien' ? typo(`Lien : ${V.palierLien(e.jauges.lien).nom.toLowerCase()}`) : j.nom),
        h('span.valeur', {}, typo(`${Math.round(e.jauges[j.cle])} %`)),
        h('div.barre', {}, h('i', { style: `width:${e.jauges[j.cle]}%` }))),
      h('small', {}, typo(j.aide)))),
  );
}

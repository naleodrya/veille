// La page « Succès » du carnet : par groupes, qu'on ouvre d'une touche, puis quelques nombres.
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { h, typo, dateTexte } from './outils.js';
import { ICONES } from './icones.js';
import { ajouterPage } from './feuilles.js';

const GROUPES = { soins: 'Soins', lien: 'Entre vous', jeux: 'Mini-jeux', chambre: 'Sa chambre', formes: 'Métamorphoses', temps: 'Au fil des jours', histoire: 'Mémoire', secrets: 'Secrets' };

function ligne(s, le) {
  const cache = s.secret && !le;
  return h(`div.succes${le ? '.eu' : ''}`, {},
    h('span.etat', { html: cache ? ICONES.cadenas : ICONES.etoile }),
    h('div', {}, h('strong', {}, cache ? '? ? ?' : typo(s.nom)), h('small', {}, cache ? 'Un secret.' : typo(s.texte)), le ? h('time', {}, dateTexte(le)) : null),
    le || !s.eclats ? null : h('span.plus', {}, h('span', { html: ICONES.eclat }), `+${s.eclats}`));
}

ajouterPage({
  cle: 'succes',
  nom: 'Succès',
  rendre(contenu) {
    const e = partie.etat;
    const eus = donnees.succes.filter((s) => e.succes[s.id]);
    const dernier = [...eus].sort((a, b) => e.succes[b.id] - e.succes[a.id])[0];
    contenu.replaceChildren(
      h('p.surtitre', {}, `${eus.length} sur ${donnees.succes.length}`),
      ...(dernier ? [ligne(dernier, e.succes[dernier.id])] : []),
      ...Object.entries(GROUPES).map(([groupe, titre]) => {
        const liste = donnees.succes.filter((s) => s.groupe === groupe);
        // Les succès déjà obtenus d'abord, puis les autres dans l'ordre du fichier.
        liste.sort((a, b) => Boolean(e.succes[b.id]) - Boolean(e.succes[a.id]));
        return h('details.pli', {},
          h('summary', {}, h('strong', {}, titre), h('span.valeur', {}, `${liste.filter((s) => e.succes[s.id]).length} / ${liste.length}`)),
          liste.map((s) => ligne(s, e.succes[s.id])));
      }),
      h('div.groupe.surtitre', {}, 'Depuis le début'),
      ...[
        ['Jours de visite', e.jours.visites],
        ['Discussions', e.soins.discussion],
        ['Recharges, dont parfaites', `${e.soins.recharge}, ${e.soins.parfait}`],
        ['Fragments réparés', e.soins.reparation],
        ['Mises en veille', e.soins.veille],
        ['Respirations ensemble', e.soins.respirer],
      ].map(([quoi, v]) => h('div.ligne', { style: 'min-height:44px' }, h('span', {}, quoi), h('span.valeur', {}, String(v)))));
  },
});

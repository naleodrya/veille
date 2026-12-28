// L'onglet « Chemin » du carnet : les objectifs du jour, ses formes, les succès.
import * as V from '../core/index.js';
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { son } from './son.js';
import { h, typo, dateTexte } from './outils.js';
import { ICONES } from './icones.js';
import { ajouterPage } from './feuilles.js';
import { app, dire } from './app.js';
import { habiller } from './tenue.js';
import { dessinerForme } from './rendu/apercu.js';

const plus = (n) => h('span.plus', {}, h('span', { html: ICONES.eclat }), `+${n}`);

for (const [cle, nom, page] of [['jour', 'Aujourd’hui', pageDuJour], ['formes', 'Ses formes', pageDesFormes], ['succes', 'Succès', pageDesSucces]]) {
  ajouterPage({ cle, nom, rendre: (contenu) => contenu.replaceChildren(...page()) });
}

function pageDuJour() {
  const e = partie.etat;
  const objectifs = V.objectifsDuJour(e, donnees.objectifs);
  const faits = objectifs.filter((o) => o.fait).length;

  return [
    h('div.groupe.surtitre', {}, typo(`Objectifs du jour : ${faits} sur ${objectifs.length}`)),
    ...objectifs.map((o, i) => h(`div.objectif${o.fait ? '.fait' : ''}`, { style: `animation-delay:${i * 60}ms` },
      h('span.etat', { html: o.fait ? ICONES.coche : '' }),
      h('div', {},
        h('strong', {}, typo(o.texte)),
        o.cible > 1 || !o.fait ? h('div.barre', { style: '--teinte:var(--cyan)' }, h('i', { style: `width:${(o.compte / o.cible) * 100}%` })) : null),
      h('span.compte-obj', {}, o.fait ? null : `${o.compte}/${o.cible}`, plus(o.eclats ?? V.REGLAGES.objectifs.eclats)))),
    h(`div.objectif.bonus${e.jour.objectifsFinis ? '.fait' : ''}`, {},
      h('span.etat', { html: e.jour.objectifsFinis ? ICONES.coche : ICONES.jour }),
      h('div', {}, h('strong', {}, 'Les trois dans la journée')),
      plus(V.REGLAGES.objectifs.bonus)),
    h('p.pied-note', {}, typo('Ils changent chaque jour, à 4 h du matin. Rien n’est perdu si tu n’en fais aucun.')),
    h('div.groupe.surtitre', {}, 'Depuis le début'),
    ...[
      ['Jours de visite', e.jours.visites],
      ['Discussions', e.soins.discussion],
      ['Recharges, dont parfaites', `${e.soins.recharge}, ${e.soins.parfait}`],
      ['Fragments réparés', e.soins.reparation],
      ['Mises en veille', e.soins.veille],
      ['Respirations ensemble', e.soins.respirer],
    ].map(([quoi, v]) => h('div.ligne', { style: 'min-height:44px' }, h('span', {}, quoi), h('span.valeur', {}, String(v)))),
  ];
}

/* ------------------------------ Ses formes ------------------------------ */

function pageDesFormes() {
  const e = partie.etat;
  const { formes } = donnees;
  const t = partie.maintenant;
  const prete = V.mueEnVue(e, t, formes);
  const prochaine = V.prochaineMue(e, formes);
  const proche = V.tendance(e, formes);
  const jours = V.jourDepuisArrivee(e, t);
  const lien = Math.floor(e.jauges.lien);

  let tete;
  if (prete) tete = [h('p', {}, typo('Elle est prête à changer. Touche la lumière, à ses pieds.'))];
  else if (!prochaine) tete = [h('p', {}, typo('Elle a pris toutes les formes qu’on lui connaissait. Reste les autres.'))];
  else {
    const mesure = (nom, a, b, suffixe = '') => h('div.mesure', {}, h('span', {}, nom),
      h('div.barre', { style: '--teinte:var(--cyan)' }, h('i', { style: `width:${Math.min(100, (a / b) * 100)}%` })),
      h('span', {}, h('b', {}, String(Math.min(a, b))), typo(` / ${b}${suffixe}`)));
    tete = [
      h('p', {}, typo('Elle change en vivant avec toi, selon ce que vous faites le plus. Prochaine métamorphose :')),
      mesure('Jours', jours, prochaine.jour), mesure('Lien', lien, prochaine.lien, ' %'),
    ];
  }

  const cartes = formes.map((f, i) => {
    const connue = Boolean(e.formes.vues[f.id]);
    const actuelle = e.formes.actuelle === f.id;
    const toile = document.createElement('canvas');
    const secrete = f.secret && !connue;
    if (!secrete) dessinerForme(toile, f.id, { taille: 108, ombre: !connue });
    return h(`${connue ? 'button' : 'div'}.forme${connue ? '' : '.inconnue'}${actuelle ? '.actuelle' : ''}`, {
      style: `animation-delay:${Math.min(i, 7) * 45}ms`,
      onclick: connue && !actuelle ? () => reprendre(f) : null,
    },
      h('div.portrait', {}, secrete ? h('span', {}, '?') : toile),
      h('strong', {}, connue ? f.nom : '? ? ?'),
      h('small', {}, typo(connue ? f.texte : f.indice)),
      actuelle ? h('em', {}, 'Sa forme actuelle') : connue ? h('em', {}, 'Reprendre') : f === proche && jours > 1 ? h('em', {}, 'Elle s’en approche') : null);
  });
  const vues = formes.filter((f) => e.formes.vues[f.id]).length;
  return [h('div.prochaine', {}, tete), h('div.groupe.surtitre', { style: 'margin:4px 0 12px' }, typo(`${vues} sur ${formes.length}`)), h('div.formes', {}, cartes)];
}

/** Elle reprend une forme déjà vécue : le panneau se ferme pour la voir faire. */
function reprendre(f) {
  son.valider();
  partie.agir((e) => V.reprendreForme(e, f.id));
  app.feuille?.fermer();
  setTimeout(() => {
    habiller();
    app.scene.geste('ondes');
    app.scene.gerbe(app.scene.place.cx, app.scene.place.cy, 50, [0.6, 0.9, 1], 0.9);
    if (app.mode === 'libre') dire('mue.reprise');
  }, 320);
}

const GROUPES = { soins: 'Soins', lien: 'Entre vous', jeux: 'Mini-jeux', chambre: 'Sa chambre', formes: 'Métamorphoses', temps: 'Au fil des jours', histoire: 'Mémoire', secrets: 'Secrets' };

function pageDesSucces() {
  const e = partie.etat;
  const total = donnees.succes.length;
  const eus = donnees.succes.filter((s) => e.succes[s.id]).length;
  const sortie = [h('p', { style: 'color:var(--doux);margin-bottom:6px' }, typo(`${eus} sur ${total}`))];
  for (const [groupe, titre] of Object.entries(GROUPES)) {
    const liste = donnees.succes.filter((s) => s.groupe === groupe);
    if (!liste.length) continue;
    sortie.push(h('div.groupe.surtitre', {}, titre));
    // Les succès déjà obtenus d'abord, puis les autres dans l'ordre du fichier.
    liste.sort((a, b) => Boolean(e.succes[b.id]) - Boolean(e.succes[a.id]));
    for (const s of liste) {
      const le = e.succes[s.id];
      const cache = s.secret && !le;
      sortie.push(h(`div.succes${le ? '.eu' : ''}`, {},
        h('span.etat', { html: le ? ICONES.etoile : cache ? ICONES.cadenas : ICONES.etoile }),
        h('div', {}, h('strong', {}, cache ? '? ? ?' : typo(s.nom)), h('small', {}, cache ? 'Un secret.' : typo(s.texte)), le ? h('time', {}, dateTexte(le)) : null),
        le || !s.eclats ? null : plus(s.eclats)));
    }
  }
  return sortie;
}

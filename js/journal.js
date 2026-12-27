// Le panneau « Aujourd'hui » : niveau, objectifs du jour, succès.
import * as V from '../core/index.js';
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { son } from './son.js';
import { h, typo, dateTexte, nombre } from './outils.js';
import { ICONES } from './icones.js';
import { ouvrirFeuille } from './feuilles.js';
import { deblocages } from './progres.js';

const plus = (n) => h('span.plus', {}, h('span', { html: ICONES.eclat }), `+${n}`);

export function ouvrirJournal(depart = 'jour') {
  const onglets = [['jour', 'Aujourd’hui'], ['succes', 'Succès']];
  const barre = h('div.onglets', { role: 'tablist' }, onglets.map(([cle, nom]) =>
    h('button.onglet', { role: 'tab', 'data-cle': cle, onclick: () => { son.touche(); montrer(cle); } }, nom)));
  const { contenu } = ouvrirFeuille('Progression', { grande: true, avant: [barre] });

  function montrer(cle) {
    for (const o of barre.children) o.setAttribute('aria-selected', o.dataset.cle === cle);
    contenu.scrollTop = 0;
    contenu.replaceChildren(...(cle === 'jour' ? pageDuJour() : pageDesSucces()));
  }
  montrer(depart);
}

function pageDuJour() {
  const e = partie.etat;
  const n = V.niveau(e);
  const objectifs = V.objectifsDuJour(e, donnees.objectifs);
  const faits = objectifs.filter((o) => o.fait).length;
  const { bonus } = V.REGLAGES.objectifs;

  // Le prochain niveau qui ouvre quelque chose.
  let prochain = null;
  for (let k = n.niveau + 1; k <= 14 && !prochain; k++) {
    const neufs = deblocages(k - 1, k);
    if (neufs.length) prochain = { k, neufs };
  }

  return [
    h('div.niveau', {},
      h('div.disque', { style: `--part:${Math.round(n.part * 360)}deg` }, h('small', {}, 'Niveau'), h('b', {}, String(n.niveau))),
      h('div', {},
        h('p', {}, typo(`Encore ${nombre(n.pour - n.dans)} points d'expérience avant le niveau ${n.niveau + 1}.`)),
        prochain ? h('small', {}, typo(`Au niveau ${prochain.k} : ${prochain.neufs.map((x) => x.nom).slice(0, 3).join(', ')}${prochain.neufs.length > 3 ? '…' : '.'}`)) : null)),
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
      plus(bonus.eclats)),
    h('p.pied-note', {}, typo('Ils changent chaque jour, à 4 h du matin. Rien n’est perdu si tu n’en fais aucun.')),
  ];
}

const GROUPES = { soins: 'Soins', lien: 'Entre vous', jeux: 'Mini-jeux', chambre: 'Sa chambre', temps: 'Au fil des jours', histoire: 'Mémoire', secrets: 'Secrets' };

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

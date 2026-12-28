// Annonce ce qui vient d'être accompli : objectifs du jour, succès.
import * as V from '../core/index.js';
import { app, replique } from './app.js';
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { son } from './son.js';
import { parole } from './parole.js';
import { el } from './ecran.js';
import { h, typo, attendre, sortir } from './outils.js';
import { ICONES } from './icones.js';

const file = [];
let occupe = false;

/** À appeler après une action et à chaque battement : récompense, puis annonce quand l'écran est libre. */
export function verifierProgres() {
  if (!partie.etat?.arriveeFinie) return;
  const { etat, evenements } = V.verifierProgres(partie.etat, partie.maintenant, donnees);
  if (etat !== partie.etat) {
    partie.etat = etat;
    partie.garder();
  }
  // Plusieurs succès d'un coup : une seule annonce, pas un défilé.
  const succes = evenements.filter((ev) => ev.type === 'succes');
  if (succes.length > 2) {
    file.push({ type: 'plusieurs', succes, eclats: succes.reduce((s, ev) => s + ev.eclats, 0) });
    file.push(...evenements.filter((ev) => ev.type !== 'succes'));
  } else file.push(...evenements);
  defiler();
}

const libre = () => (app.mode === 'libre' || app.mode === 'resultat') && !app.feuille && !document.hidden;

async function defiler() {
  if (occupe) return;
  occupe = true;
  while (file.length && libre()) await montrerBandeau(file.shift());
  occupe = false;
}

const TITRES = {
  objectif: (ev) => ['coche', 'Objectif atteint', ev.objectif.texte],
  journee: () => ['jour', 'Journée complète', 'Les trois objectifs sont faits'],
  succes: (ev) => ['etoile', 'Succès', ev.succes.nom],
  plusieurs: (ev) => ['etoile', 'Succès', `${ev.succes.length} d’un seul coup`],
};

async function montrerBandeau(ev) {
  const [icone, titre, texte] = TITRES[ev.type](ev);
  let passer;
  const touche = new Promise((r) => { passer = r; });
  const b = h(`button.gagne-bandeau${ev.type === 'succes' || ev.type === 'plusieurs' ? '.dore' : ''}`, { onclick: () => passer() },
    h('span.icone', { html: ICONES[icone] }),
    h('span.mots', {}, h('small', {}, titre), h('strong', {}, typo(texte))),
    ev.eclats ? h('span.plus', {}, h('span', { html: ICONES.eclat }), `+${ev.eclats}`) : null);
  el.app.append(b);
  son.piece();
  if (ev.type !== 'objectif') son.etoile(2);
  if (ev.type === 'journee' && app.mode === 'libre') direDoucement('progres.journee');
  await Promise.race([touche, attendre(2700)]);
  await sortir(b, 'sort', 240);
}

/** Elle commente, seulement si elle n'est pas déjà en train de parler. */
function direDoucement(chemin) {
  if (el.texte.querySelector('p')) return;
  const r = replique(chemin);
  if (r) parole.dire(r.texte, { emotion: r.emotion, attendre: 1700 + r.texte.length * 42 });
}

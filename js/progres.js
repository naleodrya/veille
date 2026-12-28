// Annonce ce qui vient d'être accompli : objectifs du jour, succès, niveaux.
import * as V from '../core/index.js';
import { app, replique } from './app.js';
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { son } from './son.js';
import { parole } from './parole.js';
import { el } from './ecran.js';
import { h, typo, attendre, sortir, nombre } from './outils.js';
import { ICONES } from './icones.js';

const file = [];
let occupe = false;
let eclatsVus = null;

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
  montrerCompteurs();
  defiler();
}

/** Les trois points des objectifs et le nombre d'éclats, sous l'en-tête. */
export function montrerCompteurs() {
  const e = partie.etat;
  const faits = e.jour.objectifs.filter((o) => o.fait).length;
  const total = Math.max(3, e.jour.objectifs.length);
  if (el.points.dataset.vu !== `${faits}/${total}`) {
    el.points.dataset.vu = `${faits}/${total}`;
    el.points.replaceChildren(...Array.from({ length: total }, (_, i) => h(`i${i < faits ? '.fait' : ''}`)));
    el.jour.setAttribute('aria-label', `Aujourd’hui : ${faits} objectifs sur ${total}`);
  }
  if (eclatsVus !== e.eclats) {
    el.nbEclats.textContent = nombre(e.eclats);
    el.eclats.setAttribute('aria-label', `Boutique, ${e.eclats} éclats`);
    if (eclatsVus !== null && e.eclats > eclatsVus) {
      el.eclats.classList.remove('gagne');
      void el.eclats.offsetWidth;
      el.eclats.classList.add('gagne');
    }
    eclatsVus = e.eclats;
  }
}

const libre = () => (app.mode === 'libre' || app.mode === 'resultat') && !app.feuille && !document.hidden;

async function defiler() {
  if (occupe) return;
  occupe = true;
  while (libre()) {
    // La carte de niveau est grande : elle attend le retour au refuge pour ne pas cacher un résultat.
    const i = file.findIndex((ev) => ev.type !== 'niveau' || app.mode === 'libre');
    if (i < 0) break;
    const [ev] = file.splice(i, 1);
    await (ev.type === 'niveau' ? montrerNiveau(ev) : montrerBandeau(ev));
  }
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

/** Ce que ces niveaux ouvrent : jeux et objets de la boutique. */
export function deblocages(apres, jusqua) {
  const dans = (o) => (o.niveau ?? 1) > apres && (o.niveau ?? 1) <= jusqua;
  const b = donnees.boutique;
  return [
    ...donnees.jeux.filter(dans).map((j) => ({ nom: j.nom, genre: 'jeu', icone: ICONES[`jeu_${j.id}`] })),
    ...['teintes', 'regards', 'orbites', 'decors', 'douceurs'].flatMap((r) => b[r].filter((o) => dans(o) && !o.secret).map((o) => ({ nom: o.nom, genre: r }))),
  ];
}

async function montrerNiveau(ev) {
  const neufs = deblocages(ev.avant, ev.niveau);
  let passer;
  const touche = new Promise((r) => { passer = r; });
  const carte = h('button.montee', { onclick: () => passer(), 'aria-label': `Niveau ${ev.niveau}` },
    h('span.surtitre', {}, 'Niveau'),
    h('span.chiffre', {}, String(ev.niveau)),
    h('span.plus', {}, h('span', { html: ICONES.eclat }), `+${ev.eclats}`),
    neufs.length ? h('span.neufs', {}, h('small', {}, neufs.length > 1 ? 'Débloqués' : 'Débloqué'),
      ...neufs.slice(0, 5).map((n) => h(`span.neuf${n.genre === 'jeu' ? '.jeu-neuf' : ''}`, {}, n.icone ? h('i', { html: n.icone }) : null, n.nom)),
      neufs.length > 5 ? h('span.neuf', {}, `et ${neufs.length - 5} autres`) : null) : null);
  el.app.append(carte);
  son.niveau();
  const { scene } = app;
  scene.gerbe(scene.place.cx, scene.place.cy, 60, [0.7, 0.95, 1], 1.1);
  scene.geste('ondes');
  scene.sursaut(0.6);
  scene.ressentir('fierte', 2.4);
  // Si un jeu, la boutique ou une feuille s'ouvre entre-temps, la carte s'efface et reviendra au refuge.
  let interrompue = false;
  const guet = setInterval(() => {
    if (app.mode === 'libre' && !app.feuille) return;
    interrompue = true;
    passer();
  }, 150);
  await Promise.race([touche, attendre(neufs.length ? 4600 : 3000)]);
  clearInterval(guet);
  await sortir(carte, 'sort', 300);
  if (interrompue) file.unshift(ev);
  if (app.mode === 'libre') direDoucement('progres.niveau');
}

/** Elle commente, seulement si elle n'est pas déjà en train de parler. */
function direDoucement(chemin) {
  if (el.texte.querySelector('p')) return;
  const r = replique(chemin);
  if (r) parole.dire(r.texte, { emotion: r.emotion, attendre: 1700 + r.texte.length * 42 });
}

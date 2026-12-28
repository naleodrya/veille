// Ce qu'elle ressent : six émotions qui montent avec ce qu'on vit ensemble, puis reviennent doucement à leur repos.
// Aucune n'est une punition. La mélancolie ne vient jamais d'une absence, et elle n'est pas une panne à réparer.
import { REGLAGES, EMOTIONS } from './reglages.js';

const borner = (v, a, b) => Math.min(b, Math.max(a, v));

/** Fait bouger une émotion. Modifie e. */
export function ressentir(e, emotion, delta) {
  if (!EMOTIONS.includes(emotion)) return;
  const v = e.emotions[emotion];
  // Plus une émotion est déjà forte, moins elle monte : aucune ne reste plafonnée à 100.
  const place = delta > 0 ? Math.min(1, (100 - v) / 60) : 1;
  e.emotions[emotion] = borner(v + delta * place, REGLAGES.emotions.plancher, 100);
}

/** Ce qu'un moment vécu lui fait : voir REGLAGES.emotions.par. Modifie e. */
export function emouvoir(e, moment, fois = 1) {
  for (const [emotion, delta] of Object.entries(REGLAGES.emotions.par[moment] ?? {})) ressentir(e, emotion, delta * fois);
}

/** Vers quoi son calme tend quand on la laisse : une bonne charge et un corps réparé apaisent. */
export function calmeAuRepos(jauges) {
  const c = REGLAGES.emotions.calme;
  return borner(c.base + c.parEnergie * jauges.energie + c.parIntegrite * jauges.integrite, REGLAGES.emotions.plancher, 100);
}

const MOTS = {
  joie: ['de bonne humeur', 'joyeuse', 'rayonnante'],
  calme: ['tranquille', 'sereine', 'en paix'],
  curiosite: ['intriguée', 'curieuse', 'dévorée de curiosité'],
  tendresse: ['attendrie', 'tendre', 'pleine de tendresse'],
  malice: ['taquine', 'malicieuse', 'intenable'],
  melancolie: ['songeuse', 'mélancolique', 'le cœur gros'],
};

/** À quel point une émotion dépasse son repos, de 0 à 1. */
export function elan(e, emotion) {
  const r = REGLAGES.emotions;
  const v = e.emotions[emotion];
  // Le calme est son état ordinaire : il ne passe devant que si rien d'autre ne dépasse.
  if (emotion === 'calme') return borner(((v - r.calme.sensible) / (100 - r.calme.sensible)) * r.calme.part, 0, 1);
  const repos = r.repos[emotion];
  return borner((v - repos) / (100 - repos), 0, 1);
}

/** Trois degrés, pour les mots et les barres : 0 (presque rien) à 3. */
export function degre(e, emotion) {
  if (emotion === 'calme') {
    const v = e.emotions.calme;
    return v < 45 ? 0 : v < 72 ? 1 : v < 92 ? 2 : 3;
  }
  const k = elan(e, emotion);
  return k < REGLAGES.emotions.seuil ? 0 : k < 0.34 ? 1 : k < 0.62 ? 2 : 3;
}

/** Ce qui domine : { cle, degre, mot }. Quand rien ne dépasse, elle est calme. */
export function dominante(e) {
  let cle = 'calme';
  let mieux = Math.max(REGLAGES.emotions.seuil, elan(e, 'calme'));
  for (const x of EMOTIONS) {
    const k = x === 'calme' ? 0 : elan(e, x);
    if (k > mieux) [cle, mieux] = [x, k];
  }
  const d = Math.max(1, degre(e, cle));
  return { cle, degre: d, mot: MOTS[cle][d - 1] };
}

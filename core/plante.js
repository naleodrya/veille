// Sa plante : une seule, dans sa chambre. Ni arrosage, ni minuterie : elle boit ce qu'on vit ensemble.
// Chaque fleur garde la trace des jours qui l'ont faite. Rien ne fane, et une absence ne lui fait rien.
import { REGLAGES } from './reglages.js';

/** Ce qu'il faut de sève pour la prochaine fleur : les premières viennent vite. */
export const seveDemandee = (e) => {
  const { fleurs } = REGLAGES.plante;
  return fleurs[Math.min(e.plante.fleurs.length, fleurs.length - 1)];
};

/** Où en est le bouton, de 0 à 1. */
export const bouton = (e) => Math.min(1, e.plante.seve / seveDemandee(e));

/** La sorte de moments qui a le plus compté, au regard de ce qui est habituel. */
function sorteDe(e) {
  const { sortes } = REGLAGES.plante;
  const derniere = e.plante.fleurs.at(-1)?.sorte;
  // Deux fleurs pareilles de suite, seulement si c'est vraiment ce qu'on a fait.
  const note = (s) => ((e.plante.sortes[s] || 0) / sortes[s]) * (s === derniere ? 0.55 : 1);
  return Object.keys(sortes).reduce((a, b) => (note(b) > note(a) ? b : a));
}

/**
 * Un moment vécu la nourrit, dans la limite de la journée. Modifie e.
 * « emotion » : ce qu'elle ressentait, gardé avec la fleur.
 */
export function nourrir(e, moment, emotion) {
  const r = REGLAGES.plante;
  const don = r.par[moment];
  if (!don || !e.arriveeFinie) return null;
  const p = e.plante;
  const jour = e.jour.numero;
  if (p.jour !== jour) Object.assign(p, { jour, recu: 0 });
  const [sorte, points] = don;
  const gain = Math.min(points, r.parJour - p.recu);
  if (gain <= 0) return null;
  if (!p.depuis) p.depuis = jour;
  p.recu += gain;
  p.seve += gain;
  p.sortes[sorte] = (p.sortes[sorte] || 0) + gain;
  if (p.seve < seveDemandee(e)) return null;
  p.seve -= seveDemandee(e);
  const fleur = { sorte: sorteDe(e), de: p.depuis, a: jour, emotion };
  p.fleurs.push(fleur);
  p.sortes = {};
  p.depuis = 0;
  return fleur;
}

/** Des fleurs ouvertes que personne n'a encore regardées. */
export const fleursNeuves = (e) => Math.max(0, e.plante.fleurs.length - e.plante.vues);

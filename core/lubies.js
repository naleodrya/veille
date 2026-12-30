// Ce qui change d'un jour à l'autre : sa lubie du jour, et les surprises rares.
import { empreinte, melanger } from './hasard.js';

/**
 * Une chose de la liste par jour, la même toute la journée ; toutes passent avant que l'une revienne.
 * La clé vient de la date de naissance de la partie : la graine, elle, avance avec le temps.
 */
export function tourDuJour(e, liste, sel = 0) {
  if (!liste?.length) return null;
  const n = Math.max(0, e.jour.numero - e.jours.premier);
  const cle = (e.creeLe % 1000003) + sel;
  const ordonner = (tour) => {
    const note = (x) => melanger(empreinte(x.id) + cle + tour * 7919);
    return [...liste].sort((a, b) => note(a) - note(b));
  };
  const tour = Math.floor(n / liste.length);
  const ordre = ordonner(tour);
  // Au changement de tour, jamais deux jours de suite la même.
  if (tour && liste.length > 2 && ordonner(tour - 1).at(-1).id === ordre[0].id) ordre.push(ordre.shift());
  return ordre[n % liste.length];
}

export const lubieDuJour = (e, lubies) => tourDuJour(e, lubies);

/** Le temps qu'il fait chez elle. Le premier jour, il fait simplement nuit. */
export const tempsDuJour = (e, temps) => (e.jour.numero > e.jours.premier ? tourDuJour(e, temps, 5381) : null);

/** Une surprise pour aujourd'hui, ou null : un jour par semaine, jamais les premiers. Celles qu'on n'a pas vues d'abord. */
export function surpriseDuJour(e, surprises) {
  const n = e.jour.numero - e.jours.premier;
  if (n < 2 || e.rares.jour === e.jour.numero || !surprises?.length) return null;
  const semaine = Math.floor(n / 7);
  // Un jour choisi dans la semaine ; si on l'a manqué, elle attend la prochaine visite.
  const jour = semaine * 7 + Math.max(semaine ? 0 : 2, Math.floor(melanger(e.graine + semaine * 104729) * 7));
  const dernier = e.rares.jour ? Math.floor((e.rares.jour - e.jours.premier) / 7) : -1;
  if (n < jour || dernier === semaine) return null;
  const moins = Math.min(...surprises.map((s) => e.rares.vus[s.id] || 0));
  const reste = surprises.filter((s) => (e.rares.vus[s.id] || 0) === moins);
  return reste[Math.floor(melanger(e.graine + semaine * 31) * reste.length)];
}

/** Modifie e. */
export function noterSurprise(e, id) {
  e.rares.jour = e.jour.numero;
  e.rares.vus[id] = (e.rares.vus[id] || 0) + 1;
}

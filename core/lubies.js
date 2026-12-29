// Ce qui change d'un jour à l'autre : sa lubie du jour, et les surprises rares.
import { empreinte, melanger } from './hasard.js';

/** La même toute la journée ; toutes passent avant que l'une revienne. */
export function lubieDuJour(e, lubies) {
  if (!lubies?.length) return null;
  const n = Math.max(0, e.jour.numero - e.jours.premier);
  const tour = Math.floor(n / lubies.length);
  const ordre = [...lubies].sort((a, b) => melanger(empreinte(a.id) + e.graine + tour * 7919) - melanger(empreinte(b.id) + e.graine + tour * 7919));
  return ordre[n % lubies.length];
}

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

// Le temps, sans jamais lire l'horloge : on reçoit toujours l'heure en paramètre.
// « decalage » est l'écart avec l'heure universelle, en minutes (+60 pour Paris l'hiver).
import { REGLAGES } from './reglages.js';

export const MINUTE = 60000;
export const HEURE = 60 * MINUTE;
export const JOUR = 24 * HEURE;

const JOURS_SEMAINE = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

const local = (ms, decalage) => ms + (decalage || 0) * MINUTE;

/** Numéro du jour de jeu. Augmente de 1 chaque nuit à 4 h, heure locale. */
export function numeroJour(ms, decalage) {
  return Math.floor((local(ms, decalage) - REGLAGES.heureNouveauJour * HEURE) / JOUR);
}

/** Heure locale décimale, de 0 à 24. */
export function heureLocale(ms, decalage) {
  const reste = local(ms, decalage) % JOUR;
  return (reste < 0 ? reste + JOUR : reste) / HEURE;
}

export function momentDe(ms, decalage) {
  const h = heureLocale(ms, decalage);
  if (h < 5 || h >= 23) return 'nuit';
  if (h < 11) return 'matin';
  if (h < 14) return 'midi';
  if (h < 18) return 'apresmidi';
  return 'soir';
}

/** Date du calendrier : { annee, mois, jour, cle: "12-31", semaine: "jeudi" } */
export function dateLocale(ms, decalage) {
  const d = new Date(local(ms, decalage));
  const mois = d.getUTCMonth() + 1;
  const jour = d.getUTCDate();
  return {
    annee: d.getUTCFullYear(),
    mois,
    jour,
    cle: `${String(mois).padStart(2, '0')}-${String(jour).padStart(2, '0')}`,
    semaine: JOURS_SEMAINE[d.getUTCDay()],
  };
}

// Son journal. On ne garde que les faits de chaque journée ; les phrases sont choisies à la lecture.
import { empreinte, melanger } from './hasard.js';

export const PAGES_MAX = 90;

/** Ce qu'il y a à raconter d'une journée, ou null s'il ne s'est rien passé. */
export function faitsDuJour(jour) {
  const jeux = Object.entries(jour.jeux);
  const soins = jour.soins;
  const faits = {
    discussions: soins.discussion || 0,
    causeries: jour.causeries || 0,
    jeux: jeux.reduce((s, [, x]) => s + x.parties, 0),
    etoiles: jeux.filter(([, x]) => x.etoiles >= 3).length,
    douceurs: jour.douceurs || 0,
    recharge: soins.recharge || 0,
    reparation: soins.reparation || 0,
    veille: soins.veille || 0,
    caresse: soins.caresse || 0,
    tard: jour.tard ? 1 : 0,
    ...jour.moments,
  };
  const utiles = Object.fromEntries(Object.entries(faits).filter(([, n]) => n > 0));
  if (!jour.numero || !Object.keys(utiles).length) return null;
  const favori = jeux.sort((a, b) => b[1].parties - a[1].parties)[0]?.[0];
  return { j: jour.numero, ...(favori ? { jeu: favori } : {}), faits: utiles };
}

/** Les phrases d'une page. « nomsJeux » : { derive: 'Dérive', … } */
export function pageDuJour(page, textes, graine, nomsJeux = {}) {
  const tirage = (quoi) => melanger(empreinte(quoi) + graine + page.j * 7919);
  const choisir = (liste, quoi) => liste[Math.floor(tirage(quoi) * liste.length) % liste.length];
  const sujets = Object.keys(page.faits)
    .filter((cle) => textes.sujets[cle])
    .sort((a, b) => tirage(`ordre-${b}`) - tirage(`ordre-${a}`))
    .slice(0, 4);
  const phrases = sujets.map((cle) => {
    const n = page.faits[cle];
    const formes = textes.sujets[cle];
    return choisir(n > 1 && formes.plusieurs ? formes.plusieurs : formes.un, cle)
      .replaceAll('{n}', String(n))
      .replaceAll('{jeu}', nomsJeux[page.jeu] ?? 'un jeu');
  });
  return [choisir(textes.ouverture, 'ouverture'), ...(phrases.length ? phrases : [choisir(textes.calme, 'calme')]), choisir(textes.fin, 'fin')];
}

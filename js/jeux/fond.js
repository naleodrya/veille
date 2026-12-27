// Un peu de vie derrière les mini-jeux : des poussières qui montent, et un halo quand on enchaîne.
// Tout est calculé à partir du temps : aucun tirage au sort, les parties n'en sont pas changées.
import { NEON } from '../rendu/scene.js';

export function poussieres(scene, zone, t, couleur, { nombre = 26, vitesse = 14, elan = 0 } = {}) {
  for (let i = 0; i < nombre; i++) {
    const a = (i * 0.61803) % 1;
    const b = (i * 0.75488 + 0.13) % 1;
    const profond = 0.35 + 0.65 * ((i * 0.2717) % 1);
    const x = zone.x + a * zone.l + Math.sin(t * 0.4 + i) * 9;
    const y = zone.y + zone.h - ((b * zone.h + t * vitesse * profond + elan * profond) % zone.h);
    const q = 1 + profond * 1.8;
    scene.neon(NEON.disque, x, y, q, q, couleur, 0.16 + profond * 0.2 + Math.sin(t * 1.7 + i * 2) * 0.07);
  }
}

/** Plus on enchaîne (niveau de 1 à 5), plus les bords s'allument. */
export function elanVisible(scene, zone, niveau, t, couleur) {
  if (niveau <= 1) return;
  const i = (niveau - 1) * 0.07 * (1 + Math.sin(t * 5) * 0.15);
  const r = zone.l * 0.55;
  for (const x of [zone.x, zone.x + zone.l]) scene.neon(NEON.halo, x, zone.y + zone.h * 0.55, r, zone.h * 0.45, couleur, i);
}

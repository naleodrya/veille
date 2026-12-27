// Un petit portrait de chaque forme, dessiné avec les mêmes points que la vraie.
import { forme, allureDe, GROUPES } from './formes.js';

/**
 * Dessine une forme dans un canevas 2D.
 *   couleur : [r, v, b] de 0 à 255
 *   ombre   : silhouette sans regard, pour une forme pas encore découverte
 */
export function dessinerForme(canevas, nom, { taille = 104, couleur = [120, 208, 255], ombre = false } = {}) {
  const dpr = Math.min(3, globalThis.devicePixelRatio || 1);
  canevas.width = canevas.height = Math.round(taille * dpr);
  canevas.style.width = canevas.style.height = `${taille}px`;
  const c = canevas.getContext('2d');
  const points = forme(nom);
  const { bascule, incline } = allureDe(nom);
  const echelle = (taille * dpr) / 3.5;
  const milieu = (taille * dpr) / 2;
  const total = GROUPES.coque + GROUPES.noyau + GROUPES.anneau;
  // Même inclinaison que la vraie : la coque bascule vers nous, l'anneau garde son axe penché.
  const tourner = ([cx, sx, cz, sz], x0, y0, z0) => {
    const [x, y1] = [x0 * cz - y0 * sz, x0 * sz + y0 * cz];
    return [x, y1 * cx - z0 * sx, y1 * sx + z0 * cx];
  };
  const axe = (ax, az) => [Math.cos(ax), Math.sin(ax), Math.cos(az), Math.sin(az)];
  const corps = axe(bascule, 0);
  const anneau = axe(0.36 * incline + bascule * (1 - incline), -0.3 * incline);
  const point = (i) => tourner(i >= GROUPES.coque + GROUPES.noyau ? anneau : corps, points[i * 3], points[i * 3 + 1], points[i * 3 + 2]);
  // Certaines formes pendent ou dépassent : on recentre sur leur milieu réel.
  let [bas, haut] = [9, -9];
  for (let i = 0; i < total; i += 7) {
    const [, y] = point(i);
    bas = Math.min(bas, y);
    haut = Math.max(haut, y);
  }
  const decalage = Math.max(-0.5, Math.min(0.5, (bas + haut) / 2));
  const zoom = Math.min(1.25, 3.1 / Math.max(2.2, haut - bas));
  c.globalCompositeOperation = 'lighter';
  const [r, v, b] = couleur;
  const cote = Math.max(1, dpr * 0.62);
  for (let i = 0; i < total; i++) {
    // Une partie des points suffit, prise sans régularité : certains motifs alternent un point sur deux.
    if ((Math.imul(i + 1, 0x9e3779b1) >>> 0) / 4294967296 > (ombre ? 0.34 : 0.55)) continue;
    const [x, y, z] = point(i);
    const noyau = i >= GROUPES.coque && i < GROUPES.coque + GROUPES.noyau;
    const devant = 0.5 + 0.5 * Math.max(-1, Math.min(1, z));
    const a = (ombre ? 0.13 : noyau ? 0.10 : 0.16 + 0.42 * devant);
    c.fillStyle = `rgba(${r},${v},${b},${a.toFixed(3)})`;
    c.fillRect(milieu + x * echelle * zoom, milieu - (y - decalage) * echelle * zoom, cote, cote);
  }
  if (ombre) return;
  c.globalCompositeOperation = 'source-over';
  c.shadowColor = 'rgba(90, 190, 255, .95)';
  c.shadowBlur = 7 * dpr;
  c.fillStyle = '#f2fcff';
  for (const cote2 of [-1, 1]) {
    const [l, h] = [0.25 * echelle * zoom, 0.44 * echelle * zoom];
    c.beginPath();
    c.roundRect(milieu + cote2 * 0.33 * echelle * zoom - l / 2, milieu + decalage * echelle * zoom - h / 2, l, h, l * 0.42);
    c.fill();
  }
}

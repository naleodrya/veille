// Dessine toutes les icônes et les images de démarrage à partir de icone.svg.
//   node outils/icones/generer.mjs     (demande Playwright et Chromium, qui ne sont pas des dépendances du projet)
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const ici = (f) => fileURLToPath(new URL(f, import.meta.url));
const svg = readFileSync(ici('icone.svg'), 'utf8');
const police = readFileSync(ici('../../polices/jura.woff2')).toString('base64');
// Pour l'icône découpée par Android : le sujet, plus petit, au milieu du même ciel.
const masque = svg.replace('<g id="sujet">', '<g id="sujet" transform="translate(133 133) scale(.74)">');
// Et pour l'écran titre : le sujet seul, sans son ciel.
const defs = svg.slice(svg.indexOf('<defs>'), svg.indexOf('</defs>') + 7).replace(/<radialGradient id="fond"[\s\S]*?<\/radialGradient>/, '');
const sujet = svg.slice(svg.indexOf('<g id="sujet">'), svg.lastIndexOf('</g>') + 4);
writeFileSync(ici('../../icones/logo.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -60 1100 1100">${defs}${sujet}</svg>\n`.replace(/>\s+</g, '><'));
const DEMARRAGES = [[1206, 2622], [1320, 2868], [1260, 2736], [1179, 2556], [1290, 2796], [1170, 2532], [1284, 2778], [1125, 2436], [1242, 2688]];

const nav = await chromium.launch();
const page = await nav.newPage();
const tirer = async (nom, l, h, corps) => {
  await page.setViewportSize({ width: l, height: h });
  await page.setContent(`<style>@font-face{font-family:Jura;src:url(data:font/woff2;base64,${police})}*{margin:0}body{background:#03050b;overflow:hidden}svg{display:block;width:100%;height:100%}</style>${corps}`);
  await page.evaluate(() => document.fonts.ready);
  writeFileSync(ici(`../../icones/${nom}.png`), await page.screenshot());
};
for (const [nom, cote] of [['apple-180', 180], ['icone-192', 192], ['icone-512', 512]]) await tirer(nom, cote, cote, svg);
await tirer('masque-512', 512, 512, masque);
for (const [l, h] of DEMARRAGES) {
  const u = l / 402;
  await tirer(`demarrage-${l}x${h}`, l, h, `<div style="position:absolute;inset:0;display:grid;place-items:center"><i style="width:${8 * u}px;height:${8 * u}px;border-radius:50%;background:#8ef0ff;box-shadow:0 0 ${24 * u}px ${6 * u}px #4f6bff"></i></div>`);
}
await nav.close();
console.log('Icônes refaites.');

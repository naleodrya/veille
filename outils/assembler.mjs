// Prépare le dossier site/ : seulement ce que le téléphone doit recevoir, avec un sw.js qui connaît chaque fichier.
//   node outils/assembler.mjs
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = fileURLToPath(new URL('..', import.meta.url));
const SITE = join(RACINE, 'site');
const CONTENU = ['index.html', 'manifest.webmanifest', 'css', 'js', 'core', 'data', 'polices', 'icones'];
// Utiles à l'installation seulement : l'iPhone les garde lui-même.
const SANS_CACHE = /^icones\/(demarrage-|icone-512|masque-512)/;

rmSync(SITE, { recursive: true, force: true });
mkdirSync(SITE);
for (const nom of CONTENU) cpSync(join(RACINE, nom), join(SITE, nom), { recursive: true, filter: (f) => !/\.(md|DS_Store)$/i.test(f) });

const lister = (dossier) => readdirSync(dossier).flatMap((nom) => {
  const chemin = join(dossier, nom);
  return statSync(chemin).isDirectory() ? lister(chemin) : [chemin];
});

const fichiers = {};
let poids = 0;
for (const chemin of lister(SITE).sort()) {
  const nom = relative(SITE, chemin).split(sep).join('/');
  if (SANS_CACHE.test(nom)) continue;
  const contenu = readFileSync(chemin);
  poids += contenu.length;
  fichiers[nom] = `sha256-${createHash('sha256').update(contenu).digest('base64')}`;
}
const version = createHash('sha256').update(JSON.stringify(fichiers)).digest('hex').slice(0, 10);

let sw = readFileSync(join(RACINE, 'sw.js'), 'utf8');
for (const [avant, apres] of [
  ["const VERSION = 'essai';", `const VERSION = '${version}';`],
  ['const FICHIERS = {};', `const FICHIERS = ${JSON.stringify(fichiers, null, 2)};`],
]) {
  if (!sw.includes(avant)) throw new Error(`sw.js a changé : « ${avant} » introuvable`);
  sw = sw.replace(avant, () => apres);
}
writeFileSync(join(SITE, 'sw.js'), sw);
console.log(`site/ prêt : version ${version}, ${Object.keys(fichiers).length} fichiers hors ligne, ${Math.round(poids / 1024)} Ko.`);

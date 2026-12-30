// Petit serveur local pour essayer l'app sur l'ordinateur : npm run essai
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

// DOSSIER=site sert la version publiée (après node outils/assembler.mjs), avec le hors-ligne.
const racine = fileURLToPath(new URL(`../${process.env.DOSSIER ? `${process.env.DOSSIER}/` : ''}`, import.meta.url));
const port = Number(process.env.PORT || process.argv[2] || 5173);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json; charset=utf-8', '.woff2': 'font/woff2', '.md': 'text/markdown; charset=utf-8',
};

createServer(async (requete, reponse) => {
  try {
    const chemin = decodeURIComponent(new URL(requete.url, 'http://x').pathname);
    let fichier = normalize(join(racine, chemin));
    if (!fichier.startsWith(normalize(racine)) || fichier.includes(`${sep}.git${sep}`)) throw new Error('hors du dossier');
    if ((await stat(fichier)).isDirectory()) fichier = join(fichier, 'index.html');
    const contenu = await readFile(fichier);
    reponse.writeHead(200, { 'content-type': TYPES[extname(fichier)] || 'application/octet-stream', 'cache-control': 'no-store' });
    reponse.end(contenu);
  } catch {
    reponse.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    reponse.end('Introuvable');
  }
}).listen(port, () => {
  console.log(`Filante est là : http://localhost:${port}`);
  console.log('Pour arrêter : Ctrl + C');
});

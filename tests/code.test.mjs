// Tout le code se lit, et chaque import trouve ce qu'il cherche. Évite de publier un écran noir.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = fileURLToPath(new URL('..', import.meta.url));
const lister = (d) => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? lister(join(d, n)) : [join(d, n)]));
const fichiers = [...['js', 'core', 'outils', 'tests'].flatMap((d) => lister(join(RACINE, d))).filter((f) => /\.m?js$/.test(f)), join(RACINE, 'sw.js')];
const court = (f) => relative(RACINE, f);

test('chaque fichier de code est bien écrit', async () => {
  const fautes = await Promise.all(fichiers.map((f) => new Promise((ok) => {
    execFile(process.execPath, ['--check', f], (erreur, _, sortie) => ok(erreur ? `${court(f)}\n${sortie.split('\n').slice(0, 5).join('\n')}` : null));
  })));
  assert.deepEqual(fautes.filter(Boolean), []);
});

const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
function exportes(fichier, vus = new Set()) {
  if (vus.has(fichier)) return new Set();
  vus.add(fichier);
  const code = sansCommentaires(readFileSync(fichier, 'utf8'));
  const noms = new Set();
  for (const m of code.matchAll(/export\s+(?:async\s+)?(?:function\*?|const|let|class)\s+([\w$]+)/g)) noms.add(m[1]);
  if (/export\s+default/.test(code)) noms.add('default');
  for (const m of code.matchAll(/export\s*\{([^}]*)\}/g)) for (const x of m[1].split(',')) if (x.trim()) noms.add(x.trim().split(/\s+as\s+/).pop());
  for (const m of code.matchAll(/export\s*\*\s*from\s*'([^']+)'/g)) for (const n of exportes(join(dirname(fichier), m[1]), vus)) noms.add(n);
  return noms;
}

test('chaque import existe', () => {
  const manque = [];
  for (const f of fichiers.filter((x) => !x.endsWith('sw.js'))) {
    const code = sansCommentaires(readFileSync(f, 'utf8'));
    for (const m of code.matchAll(/(?:import|export)\s+([^'"();]*?)\s*from\s*'(\.[^']+)'/g)) {
      const cible = join(dirname(f), m[2]);
      if (!existsSync(cible)) {
        manque.push(`${court(f)} : ${m[2]} n'existe pas`);
        continue;
      }
      const noms = exportes(cible);
      const accolades = /\{([^}]*)\}/.exec(m[1]);
      for (const x of accolades?.[1].split(',') ?? []) {
        const nom = x.trim().split(/\s+as\s+/)[0];
        if (nom && !noms.has(nom)) manque.push(`${court(f)} : « ${nom} » n'est pas dans ${m[2]}`);
      }
      if (/^\w+/.test(m[1]) && !noms.has('default')) manque.push(`${court(f)} : ${m[2]} n'a pas d'export par défaut`);
    }
    for (const m of code.matchAll(/import\('(\.[^']+)'\)/g)) if (!existsSync(join(dirname(f), m[1]))) manque.push(`${court(f)} : ${m[1]} n'existe pas`);
  }
  assert.deepEqual(manque, []);
});

test('la page trouve ses fichiers', () => {
  const page = readFileSync(join(RACINE, 'index.html'), 'utf8');
  const manifeste = JSON.parse(readFileSync(join(RACINE, 'manifest.webmanifest'), 'utf8'));
  const chemins = [...page.matchAll(/(?:href|src)="([^"#]+)"/g)].map((m) => m[1]).concat(manifeste.icons.map((i) => i.src));
  assert.deepEqual(chemins.filter((c) => !existsSync(join(RACINE, c))), []);
});

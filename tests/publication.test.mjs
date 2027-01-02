// Ce qui est publié n'est pas tout à fait ce qui est écrit : les textes y sont réunis en un seul fichier. Rien ne doit s'y perdre.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = fileURLToPath(new URL('..', import.meta.url));

test('la version publiée lit les mêmes textes, en un seul fichier, et connaît chacun des siens', async (t) => {
  const site = mkdtempSync(join(tmpdir(), 'filante-'));
  const vrai = globalThis.fetch;
  t.after(() => { rmSync(site, { recursive: true, force: true }); globalThis.fetch = vrai; });
  execFileSync(process.execPath, [join(RACINE, 'outils/assembler.mjs')], { env: { ...process.env, SITE: site } });

  const lire = async (racine) => {
    const lus = [];
    globalThis.fetch = async (chemin) => {
      lus.push(chemin);
      const f = join(racine, chemin);
      return { ok: existsSync(f), text: async () => readFileSync(f, 'utf8') };
    };
    const { chargerDonnees } = await import(pathToFileURL(join(racine, 'js/donnees.js')));
    return { lus, donnees: await chargerDonnees() };
  };
  const ecrit = await lire(RACINE);
  const publie = await lire(site);
  assert.deepEqual(publie.lus, ['data/tout.json']);
  assert.ok(ecrit.lus.length > 50);
  for (const cle of Object.keys(ecrit.donnees).filter((c) => c !== 'ecoute')) assert.deepEqual(publie.donnees[cle], ecrit.donnees[cle], cle);
  assert.equal(publie.donnees.ecoute.themes?.length, ecrit.donnees.ecoute.themes?.length);

  // Le hors-ligne : chaque fichier annoncé existe, avec la bonne empreinte.
  const sw = readFileSync(join(site, 'sw.js'), 'utf8');
  const fichiers = JSON.parse(sw.match(/const FICHIERS = (\{[\s\S]*?\});/)[1]);
  assert.ok('data/tout.json' in fichiers && 'index.html' in fichiers && 'js/principal.js' in fichiers);
  for (const [nom, empreinte] of Object.entries(fichiers)) assert.equal(`sha256-${createHash('sha256').update(readFileSync(join(site, nom))).digest('base64')}`, empreinte, nom);
});

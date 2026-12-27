import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import * as V from '../core/index.js';

const formes = JSON.parse(readFileSync(new URL('../data/formes.json', import.meta.url)));

test('le code du widget dit sa forme, son jour d’arrivée et son nom', () => {
  const e = V.creerEtat({ maintenant: Date.UTC(2026, 11, 27, 12), decalage: 60, graine: 1 });
  e.nom = 'L’Écho-9 bis';
  e.formes.actuelle = formes[4].id;
  const [, rang, jour, nom] = V.codeWidget(e, formes).match(/^veille-(\d+)-(\d+)-(.+)$/);
  assert.deepEqual([+rang, +jour, nom], [4, e.jours.premier, e.nom]);
});

test('chaque forme a ses deux portraits, et le sommeil le sien', () => {
  const la = (n) => existsSync(new URL(`../widget/images/${n}.png`, import.meta.url));
  formes.forEach((f, i) => assert.ok(la(`${i}-a`) && la(`${i}-b`), f.nom));
  assert.ok(la('nuit'));
});

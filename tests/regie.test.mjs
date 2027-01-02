// La régie : une seule chose se dit à la fois, et il y a toujours un silence entre deux.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as regie from '../js/regie.js';

const attendre = (ms) => new Promise((r) => { setTimeout(r, ms); });

test('le silence commence quand la phrase s’efface', async () => {
  regie.afficher(80);
  assert.equal(regie.silence(), 0);
  assert.ok(regie.resteALire() > 0);
  await attendre(100);
  assert.equal(regie.resteALire(), 0, 'elle a été lue');
  assert.equal(regie.silence(), 0, 'mais elle est encore à l’écran');
  regie.effacer();
  await attendre(40);
  assert.ok(regie.silence() >= 30);
  assert.ok(!regie.auCalme(5000));
});

test('effacer deux fois ne raccourcit pas le silence', async () => {
  regie.afficher(0);
  regie.effacer();
  await attendre(60);
  regie.effacer();
  assert.ok(regie.silence() >= 50);
});

test('un message à l’écran compte comme du bruit', async () => {
  regie.effacer();
  regie.occuper(60);
  assert.equal(regie.silence(), 0);
  await attendre(90);
  assert.ok(regie.auCalme(10));
});

test('pendant l’accueil, rien d’autre ne parle', () => {
  regie.accueillir(true);
  assert.equal(regie.silence(), 0);
  regie.accueillir(false);
  assert.ok(regie.silence() > 0);
});

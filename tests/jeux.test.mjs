// Des joueurs automatiques font de vraies parties : rien ne plante, tout se termine, le score reste sain.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JEUX, jouerPartie } from '../outils/robots.mjs';

for (const nom of Object.keys(JEUX)) {
  test(`${nom} : des parties entières, adroites ou non`, () => {
    for (const [graine, adresse] of [[1, 0.1], [2, 0.6], [3, 0.95]]) {
      const p = jouerPartie(nom, { graine, adresse, limite: 700 });
      assert.ok(p.fini, `la partie ${graine} ne se termine pas`);
      assert.ok(Number.isInteger(p.score) && p.score >= 0, `score étrange : ${p.score}`);
      assert.ok(p.duree > 5, 'la partie est finie avant d’avoir commencé');
    }
  });

  test(`${nom} : petit et grand écran`, () => {
    for (const zone of [{ x: 0, y: 84, l: 320, h: 470 }, { x: 0, y: 126, l: 440, h: 790 }]) {
      const p = jouerPartie(nom, { graine: 5, adresse: 0.7, zone, limite: 500 });
      assert.ok(p.score > 0, `aucun point sur ${zone.l} × ${zone.h}`);
    }
  });
}

test('sans toucher l’écran, une partie se termine ou attend sans rien casser', () => {
  for (const nom of Object.keys(JEUX)) {
    const p = jouerPartie(nom, { graine: 9, robot: null, limite: 90 });
    assert.ok(Number.isFinite(p.score), nom);
  }
});

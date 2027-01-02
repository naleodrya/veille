// Les jeux de réflexion : toujours une solution, jamais besoin de deviner, et une adversaire à la bonne hauteur.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as V from '../core/index.js';
import { IMAGES, seDeduit, suites } from '../js/jeux/mosaique.js';
import { dessinerGrille } from '../js/jeux/liaisons.js';

const graine = (n) => { let g = n * 7919 + 13; return () => V.melanger((g = (g + 0x6d2b79f5) | 0)); };

test('mosaïque : chaque image est carrée, unique, et se trouve sans deviner, dans les deux sens', () => {
  assert.equal(new Set(IMAGES.map((m) => m.nom)).size, IMAGES.length);
  for (const m of IMAGES) {
    assert.ok(m.lignes.every((l) => l.length === m.lignes.length), m.nom);
    assert.ok(seDeduit(m.lignes), m.nom);
    assert.ok(seDeduit(m.lignes.map((l) => [...l].reverse())), `${m.nom}, à l'envers`);
  }
  for (const n of [5, 6, 7, 8]) assert.ok(IMAGES.filter((m) => m.lignes.length === n).length >= 9, `assez d'images de ${n}`);
  assert.deepEqual(suites([true, true, false, true]), [2, 1]);
  assert.deepEqual(suites([false, false]), []);
  // Deux cases en diagonale : deux solutions possibles, donc refusée.
  assert.equal(seDeduit([[true, false], [false, true]]), false);
});

test('liaisons : les fils de la solution couvrent toute la grille, sans se croiser ni sauter', () => {
  for (const [n, paires] of [[4, 3], [5, 4], [6, 5], [7, 6], [7, 7]]) {
    for (let g = 1; g <= 25; g++) {
      const fils = dessinerGrille(n, paires, graine(g));
      assert.equal(fils.length, paires);
      const cases = fils.flat();
      assert.equal(cases.length, n * n);
      assert.equal(new Set(cases).size, n * n);
      for (const f of fils) {
        assert.ok(f.length >= 2);
        for (let i = 1; i < f.length; i++) assert.equal(Math.abs(f[i] % n - f[i - 1] % n) + Math.abs(Math.floor(f[i] / n) - Math.floor(f[i - 1] / n)), 1);
      }
    }
  }
});

/** Joue une manche entière : deux joueurs, l'un vu par elle, l'autre par son miroir. */
function manche(forceToi, forceElle, hasard, commence) {
  const cases = Array(V.COLONNES * V.RANGS).fill(null);
  const miroir = () => cases.map((c) => (c === 'toi' ? 'elle' : c === 'elle' ? 'toi' : null));
  for (let qui = commence, n = 0; n <= 42; qui = qui === 'toi' ? 'elle' : 'toi', n++) {
    const force = qui === 'elle' ? forceElle : forceToi;
    let x;
    if (force === null) do x = Math.floor(hasard() * V.COLONNES); while (V.chute(cases, x) < 0);
    else x = V.coupQuatre(qui === 'elle' ? cases : miroir(), hasard, force);
    const i = V.chute(cases, x);
    assert.ok(i >= 0, 'une colonne pleine');
    cases[i] = qui;
    const fin = V.issueQuatre(cases, i);
    assert.deepEqual(fin?.qui, V.issueQuatre(cases)?.qui);
    if (fin) return fin.qui;
  }
  throw new Error('la partie ne finit pas');
}

test('quatre d’affilée : elle prend la victoire, et pare la tienne quand elle réfléchit', () => {
  const grille = (t) => [...t.replaceAll(' ', '')].map((c) => ({ T: 'toi', E: 'elle' })[c] ?? null);
  const elleGagne = grille('....... ....... ....... ....... TT..T.. EEE.T..');
  const tuGagnes = grille('....... ....... ....... ....... E...... TTT.E..');
  for (let g = 1; g < 12; g++) {
    assert.equal(V.coupQuatre(elleGagne, graine(g), 0.2), 3);
    assert.equal(V.coupQuatre(tuGagnes, graine(g), 0.6), 3);
  }
  assert.equal(V.issueQuatre(Array(42).fill(null)), null);
  assert.equal(V.chute(grille('T...... T...... T...... T...... T...... T......'), 0), -1);
});

test('quatre d’affilée : plus forte que le hasard, et plus elle voit loin, mieux elle joue', () => {
  const h = graine(3);
  const compte = (a, b, n) => Array.from({ length: n }, (_, k) => manche(a, b, h, k % 2 ? 'toi' : 'elle')).filter((q) => q === 'elle').length;
  assert.ok(compte(null, 0.4, 20) >= 17, 'contre le hasard');
  assert.ok(compte(0.2, 0.8, 12) >= 8, 'contre elle-même, distraite');
});

test('le code : les indices sont justes', () => {
  assert.deepEqual(V.indicesCode([0, 1, 2, 3], [0, 1, 2, 3]), { place: 4, ailleurs: 0 });
  assert.deepEqual(V.indicesCode([0, 1, 2, 3], [3, 2, 1, 0]), { place: 0, ailleurs: 4 });
  assert.deepEqual(V.indicesCode([0, 0, 1, 1], [0, 1, 0, 2]), { place: 1, ailleurs: 2 });
  assert.deepEqual(V.indicesCode([0, 0, 0, 0], [1, 2, 3, 4]), { place: 0, ailleurs: 0 });
  assert.equal(V.codesPossibles([]).length, V.LUMIERES ** V.PLACES);
});

test('le code : elle le trouve avec les seuls indices, mieux quand elle se concentre, et sans se répéter', () => {
  const chercher = (force, g) => {
    const h = graine(g);
    const secret = Array.from({ length: V.PLACES }, () => Math.floor(h() * V.LUMIERES));
    const essais = [];
    while (essais.at(-1)?.place !== V.PLACES && essais.length < 20) {
      const essai = V.chercherCode(essais, h, force);
      assert.ok(!essais.some((e) => String(e.essai) === String(essai)), 'deux fois le même essai');
      essais.push({ essai, ...V.indicesCode(secret, essai) });
    }
    return essais.length;
  };
  const moyenne = (force) => { let s = 0; for (let g = 1; g <= 60; g++) s += chercher(force, g); return s / 60; };
  const [douce, forte] = [moyenne(0.2), moyenne(1)];
  assert.ok(forte < 5, `concentrée : ${forte}`);
  assert.ok(douce > forte + 0.3 && douce < 8, `distraite : ${douce}, concentrée : ${forte}`);
});

test('quatre d’affilée : elle s’adapte, et reste battable', () => {
  const f = V.forceDuel;
  assert.ok(f() < 0.5);
  assert.ok(f({ toi: 3, elle: 0 }) > f());
  assert.ok(f({ toi: 0, elle: 3 }) < f());
  assert.equal(f({ toi: 99, elle: 0 }), 1);
  assert.equal(f({ toi: 0, elle: 99 }), 0.2);
  // Un coup, même au plus fort, ne fait pas attendre.
  const cases = Array(42).fill(null);
  const t = performance.now();
  for (let i = 0; i < 4; i++) V.coupQuatre(cases, Math.random, 1);
  assert.ok((performance.now() - t) / 4 < 250, 'trop lente');
});

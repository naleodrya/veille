// Saisons, journal, visiteur.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as V from '../core/index.js';

const lire = (f) => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url), 'utf8'));
const debut = Date.UTC(2027, 0, 12, 10);
const neuve = () => Object.assign(V.creerEtat({ maintenant: debut, graine: 4 }), { arriveeFinie: true });

test('saisons et fêtes suivent le calendrier', () => {
  const s = (mois, jour) => V.saisonDe({ mois, jour });
  assert.deepEqual([s(1, 5), s(3, 20), s(7, 1), s(10, 3), s(12, 21)], ['hiver', 'printemps', 'ete', 'automne', 'hiver']);
  assert.equal(V.feteDe({ cle: '12-31' }, 3), 'lumieres');
  assert.equal(V.feteDe({ cle: '06-12' }, 30), 'anniversaire');
  assert.equal(V.feteDe({ cle: '06-12' }, 31), null);
});

test('journal : une page par journée vécue, aucune pour une absence', () => {
  const e = neuve();
  V.verifierJour(e, debut);
  e.jour.causeries = 2;
  V.noterMoment(e, 'calin');
  V.verifierJour(e, debut + 5 * V.JOUR);
  assert.equal(e.journal.length, 1);
  assert.deepEqual(e.journal[0].faits, { causeries: 2, calin: 1 });
  V.verifierJour(e, debut + 9 * V.JOUR);
  assert.equal(e.journal.length, 1);
});

test('journal : les phrases sont stables et complètes', () => {
  const textes = lire('journal.json');
  const page = { j: 20000, jeu: 'tour', faits: Object.fromEntries(Object.keys(textes.sujets).map((c, i) => [c, 1 + (i % 3)])) };
  const lignes = V.pageDuJour(page, textes, 5, { tour: 'Tour' });
  assert.deepEqual(V.pageDuJour(page, textes, 5, { tour: 'Tour' }), lignes);
  assert.equal(lignes.length, 6);
  for (let j = 0; j < 300; j++) assert.ok(V.pageDuJour({ ...page, j }, textes, j, { tour: 'Tour' }).every((l) => l && !l.includes('{')));
});

test('visiteur : des éclats trois fois par jour, pas plus', () => {
  let e = neuve();
  const gains = [];
  for (let i = 0; i < 5; i++) {
    const r = V.attraperVisiteur(e, debut);
    e = r.etat;
    gains.push(r.eclats);
  }
  assert.deepEqual(gains, [2, 2, 2, 0, 0]);
  assert.equal(V.attraperVisiteur(e, debut + V.JOUR).eclats, 2);
});

test('une partie de la 0.7 reçoit journal et visiteur', () => {
  const vieille = neuve();
  for (const c of ['journal', 'visiteurs', 'emotions', 'plante']) delete vieille[c];
  delete vieille.jour.moments;
  const e = V.mettreANiveau(vieille);
  assert.deepEqual([e.journal, e.jour.moments, e.plante.fleurs], [[], {}, []]);
  assert.ok(e.emotions.calme > 0);
});

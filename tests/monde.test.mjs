// Journal, défi fixé, visiteur, étagère et mélodie.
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

test('défi : fixé pour la journée, même quand un jeu se débloque', () => {
  const jeux = lire('jeux.json');
  for (let i = 0; i < 30; i++) {
    const t = debut + i * V.JOUR;
    const e = V.fixerDefi(neuve(), t, jeux);
    const avant = V.defiDuJour(e, t, jeux);
    const riche = { ...e, xp: 100000 };
    assert.deepEqual(V.defiDuJour(riche, t, jeux), avant);
  }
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

test('étagère : seulement ce qu’on a trouvé, quatre places', () => {
  const e = neuve();
  for (const id of ['a', 'b', 'c', 'd', 'e']) e.trouvailles.objets[id] = { n: 1, le: debut };
  assert.equal(V.exposer(e, 'inconnu').expose, null);
  let s = e;
  for (const id of ['a', 'b', 'c', 'd']) s = V.exposer(s, id).etat;
  assert.equal(V.exposer(s, 'e').expose, null);
  assert.equal(V.exposer(s, 'a').expose, false);
});

test('mélodie : notes valides, longueur et attentes bornées', () => {
  const e = V.garderMelodie(neuve(), [[0, 10], [9, 300], [6, 5000], ...Array(30).fill([1, 300])]);
  assert.equal(e.melodie.length, 16);
  assert.deepEqual(e.melodie.slice(0, 2), [[0, 120], [6, 900]]);
});

test('une partie de la 0.7 reçoit journal, étagère et mélodie', () => {
  const vieille = neuve();
  for (const c of ['journal', 'etagere', 'melodie', 'visiteurs']) delete vieille[c];
  delete vieille.jour.moments;
  delete vieille.defi.choix;
  vieille.defi.total = 3;
  const e = V.mettreANiveau(vieille);
  assert.deepEqual([e.journal, e.etagere, e.melodie, e.jour.moments, e.defi.total], [[], [], [], {}, 3]);
  assert.equal(e.defi.choix.jour, 0);
});

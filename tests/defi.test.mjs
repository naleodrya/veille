// Le défi du jour, et ce que la 0.7 ajoute à la sauvegarde.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerEtat, defiDuJour, terminerDefi, mettreANiveau, JOUR, REGLAGES } from '../core/index.js';

const jeux = JSON.parse(readFileSync(new URL('../data/jeux.json', import.meta.url), 'utf8'));
const debut = Date.UTC(2027, 0, 12, 10);
const neuve = () => Object.assign(creerEtat({ maintenant: debut, graine: 4 }), { arriveeFinie: true });

test('défi : le même toute la journée, parmi les jeux ouverts', () => {
  const e = neuve();
  const vus = new Set();
  for (let i = 0; i < 40; i++) {
    const d = defiDuJour(e, debut + i * JOUR, jeux);
    assert.ok((d.jeu.niveau ?? 1) === 1, d.jeu.id);
    assert.deepEqual(defiDuJour(e, debut + i * JOUR + 1000, jeux), d);
    vus.add(d.jeu.id);
  }
  assert.ok(vus.size > 3, 'les jeux varient');
});

test('défi : un seul bonus par jour, sans toucher aux records', () => {
  const e = neuve();
  const d = defiDuJour(e, debut, jeux);
  const rate = terminerDefi(e, debut, d, d.cible - 1);
  assert.equal(rate.gagne, false);
  const un = terminerDefi(rate.etat, debut, d, d.cible);
  assert.equal(un.eclats, REGLAGES.defi.eclats);
  const deux = terminerDefi(un.etat, debut, d, d.cible * 2);
  assert.equal(deux.eclats, 0);
  assert.equal(deux.etat.defi.total, 1);
  assert.deepEqual(deux.etat.jeux, {});
});

test('une partie de la 0.6 reçoit défi, photos et indications sans rien perdre', () => {
  const vieille = neuve();
  delete vieille.defi;
  delete vieille.photos;
  delete vieille.aides;
  delete vieille.jour.causeries;
  vieille.eclats = 12;
  const e = mettreANiveau(vieille);
  assert.deepEqual([e.defi, e.photos, e.aides, e.jour.causeries, e.eclats], [{ jour: 0, reussi: false, total: 0, choix: { jour: 0, jeu: '', regle: '' } }, 0, [], 0, 12]);
});

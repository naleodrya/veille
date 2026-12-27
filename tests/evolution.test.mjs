import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as V from '../core/index.js';

const formes = JSON.parse(readFileSync(new URL('../data/formes.json', import.meta.url), 'utf8'));
const debut = Date.UTC(2027, 0, 4, 9);
const naitre = (plus = {}) => {
  const e = V.creerEtat({ maintenant: debut, decalage: 0, graine: 5 });
  e.arriveeFinie = true;
  e.nom = 'Essai';
  return Object.assign(e, plus);
};
const auJour = (j, heure = 9) => debut + (j - 1) * V.JOUR + (heure - 9) * V.HEURE;
const vivre = (e, penchants = {}, lien = 100) => {
  const n = V.copier(e);
  n.jauges.lien = lien;
  for (const [p, x] of Object.entries(penchants)) n.penchants[p] += x;
  return n;
};

test('une ancienne sauvegarde reçoit sa première forme', () => {
  const ancienne = naitre();
  delete ancienne.formes;
  delete ancienne.totaux.soirees;
  delete ancienne.jour.tard;
  const { etat } = V.decoder(V.encoder(ancienne, { le: debut }));
  assert.equal(etat.formes.actuelle, 'etincelle');
  assert.ok(etat.formes.vues.etincelle);
  assert.equal(etat.totaux.soirees, 0);
});

test('pas de métamorphose trop tôt, ni sans lien', () => {
  const e = vivre(naitre(), { malice: 5 }, 9);
  assert.equal(V.mueEnVue(e, auJour(4), formes), null, 'le lien manque');
  assert.equal(V.mueEnVue(vivre(e), auJour(3), formes), null, 'le temps manque');
  assert.ok(V.mueEnVue(vivre(e), auJour(4), formes));
});

test('la première forme suit le penchant dominant', () => {
  for (const [penchant, attendue] of [['tendresse', 'corolle'], ['malice', 'chardon'], ['eveil', 'lanterne'], ['calme', 'meduse']]) {
    const e = vivre(naitre(), { tendresse: 2, malice: 2, eveil: 2, calme: 2, [penchant]: 6 });
    assert.equal(V.mueEnVue(e, auJour(5), formes).id, attendue);
  }
});

test('ensuite, elle suit aussi ce que vous faites le plus', () => {
  let e = vivre(naitre(), { malice: 6 });
  e = V.evoluer(e, auJour(4), 'chardon');
  assert.equal(V.mueEnVue(e, auJour(5), formes), null, 'elle se repose');
  const actif = (cle, n) => {
    const x = vivre(e, { tendresse: 3, malice: 3, eveil: 3, calme: 3 });
    x.soins.discussion += 10;
    x.soins.recharge += 10;
    x.jeux.derive = { parties: 8, record: 0, etoiles: 0 };
    if (cle === 'jeux') x.jeux.derive.parties += n;
    else x.soins[cle] += n;
    return V.mueEnVue(x, auJour(12), formes).id;
  };
  assert.equal(actif('jeux', 40), 'filante');
  assert.equal(actif('discussion', 60), 'constellation');
  assert.equal(actif('recharge', 60), 'nebuleuse');
});

test('ce qui compte, c’est ce qui a été fait depuis la dernière métamorphose', () => {
  let e = vivre(naitre(), { malice: 40 });
  e = V.evoluer(e, auJour(4), 'chardon');
  e = vivre(e, { calme: 3 });
  assert.equal(V.affinites(e, formes).chardon, 0);
  assert.equal(V.tendance(e, formes).id, 'meduse');
});

test('évoluer récompense une fois, puis on peut revenir à une ancienne forme', () => {
  const avant = naitre();
  const e = V.evoluer(avant, auJour(4), 'corolle');
  assert.equal(e.formes.actuelle, 'corolle');
  assert.equal(e.eclats - avant.eclats, V.REGLAGES.gains.evolution.eclats);
  assert.equal(avant.formes.actuelle, 'etincelle', 'l’ancien état reste intact');
  assert.equal(V.reprendreForme(e, 'etincelle').formes.actuelle, 'etincelle');
  assert.equal(V.reprendreForme(e, 'tapir').formes.actuelle, 'corolle', 'une forme inconnue ne se prend pas');
});

test('une soirée compte une fois par jour, même sans fermer l’app', () => {
  let e = naitre();
  e = V.visiter(e, auJour(1, 21), 0).etat;
  assert.equal(e.totaux.soirees, 0);
  e = V.visiter(e, auJour(1, 22.5), 0).etat;
  e = V.visiter(e, auJour(1, 23.5), 0).etat;
  e = V.presence(e, auJour(2, 1));
  assert.equal(e.totaux.soirees, 1);
  e = V.visiter(e, auJour(2, 20), 0).etat;
  e = V.presence(e, auJour(2, 22.2));
  assert.equal(e.totaux.soirees, 2, 'rester jusqu’au soir compte aussi');
});

test('les formes secrètes arrivent quand leur condition est remplie, et ne prennent la place d’aucune autre', () => {
  let e = V.evoluer(vivre(naitre()), auJour(4), 'meduse');
  assert.notEqual(V.mueEnVue(e, auJour(5), formes)?.id, 'eclipse');
  e.totaux.soirees = 5;
  assert.equal(V.mueEnVue(e, auJour(5), formes).id, 'eclipse');
  const apres = V.evoluer(e, auJour(5), 'eclipse');
  assert.deepEqual(V.prochaineMue(apres, formes), V.REGLAGES.evolution.etapes[1]);
  apres.tenue.orbites = 'tapir';
  assert.equal(V.mueEnVue(apres, auJour(9), formes).id, 'tapir');
});

test('toutes les formes se découvrent en moins de cinquante jours', () => {
  let e = vivre(naitre(), {}, 0);
  let dernier = 0;
  for (let j = 1; j <= 60; j++) {
    e = vivre(e, { tendresse: 1, eveil: j % 2, calme: j % 3 }, Math.min(100, j * 3));
    e.soins.discussion += 4;
    const f = V.mueEnVue(e, auJour(j), formes);
    if (!f) continue;
    e = V.evoluer(e, auJour(j), f.id);
    dernier = j;
  }
  assert.equal(Object.keys(e.formes.vues).length, 8);
  assert.ok(dernier <= 50, `dernière au jour ${dernier}`);
  assert.equal(V.prochaineMue(e, formes), null);
});

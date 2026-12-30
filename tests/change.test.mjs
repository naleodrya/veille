// Ce qui empêche deux journées de se ressembler : temps, imprévus, chantiers, façons de faire, jeux autrement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as V from '../core/index.js';
import { REGLAGES } from '../core/reglages.js';
import { VARIANTES, variantesPour } from '../core/variantes.js';
import { JEUX, jouerPartie } from '../outils/robots.mjs';

const lire = (f) => JSON.parse(readFileSync(new URL(`../data/${f}.json`, import.meta.url), 'utf8'));
const [temps, imprevus, chantiers, jeux] = ['temps', 'imprevus', 'chantiers', 'jeux'].map(lire);
const T0 = Date.UTC(2026, 5, 1, 10);
const neuve = (plus = 0) => {
  const e = V.creerEtat({ maintenant: T0 + plus, decalage: 0, graine: 7 });
  Object.assign(e, { arriveeFinie: true, nom: 'Essai' });
  e.jour.numero += 1;
  return e;
};

test('le temps : un par jour, tous différents avant qu’un seul revienne, et le même toute la journée', () => {
  const e = neuve();
  const suite = Array.from({ length: temps.length * 3 }, () => { const id = V.tempsDuJour(e, temps).id; assert.equal(V.tempsDuJour(e, temps).id, id); e.jour.numero += 1; return id; });
  for (let i = 1; i < suite.length; i++) assert.notEqual(suite[i], suite[i - 1]);
  assert.equal(new Set(suite).size, temps.length);
  const premier = V.creerEtat({ maintenant: T0, decalage: 0, graine: 7 });
  assert.equal(V.tempsDuJour(premier, temps), null, 'le premier jour reste simple');
});

test('les imprévus : jamais deux fois le même tant qu’il en reste, et ils laissent respirer', () => {
  let e = neuve();
  const t = T0 + 24 * 3600000;
  const vus = [];
  for (let i = 0; i < imprevus.length; i++) {
    const x = V.choisirImprevu(e, t, imprevus);
    vus.push(x.id);
    ({ etat: e } = V.terminerImprevu(e, t, x.id, 2));
  }
  assert.equal(new Set(vus).size, imprevus.length);
  assert.equal(V.imprevuEnVue(e, t, imprevus), null, 'pas tout de suite après');
  const avant = e.eclats;
  const r = V.terminerImprevu(e, t, 'cache', 3);
  assert.equal(r.eclats, 0, 'on peut continuer à jouer, sans que ça devienne une mine');
  assert.equal(r.etat.eclats, avant);
  assert.equal(V.imprevuEnVue(V.creerEtat({ maintenant: T0, decalage: 0, graine: 1 }), T0, imprevus), null, 'jamais pendant l’arrivée');
  // Une journée difficile : seulement les plus doux.
  for (let i = 0; i < 8; i++) assert.ok(V.choisirImprevu(neuve(i * 1000), t, imprevus, { doux: true }).doux);
});

test('le bazar ne fait pas grossir la sauvegarde', () => {
  const e = neuve();
  for (let i = 0; i < 60; i++) {
    V.noterPhrase(e, `Phrase ${i}`, T0);
    V.noterDessin(e, `Dessin ${i}`, Array.from({ length: 80 }, () => Array.from({ length: 300 }, (_, k) => [k / 3, 50.123])), T0);
  }
  assert.ok(e.bazar.phrases.length <= V.PHRASES_MAX && e.bazar.dessins.length <= V.DESSINS_MAX);
  assert.ok(JSON.stringify(e.bazar).length < 200000);
});

test('un chantier avance en vivant, deux étapes par jour au plus, et ne recule jamais', () => {
  let e = neuve();
  const idees = V.propositionsChantier(e, chantiers);
  assert.equal(idees.length, 3);
  e = V.commencerChantier(e, idees[0].id);
  for (let i = 0; i < 60; i++) V.vivre(e, 'jeu');
  assert.equal(e.chantier.etape, REGLAGES.chantier.parJour);
  assert.ok(V.chantierNeuf(e));
  e.jour.numero += 30;
  assert.equal(e.chantier.etape, REGLAGES.chantier.parJour, 'une absence ne casse rien');
  for (let j = 0; j < 6; j++) { e.jour.numero += 1; for (let i = 0; i < 20; i++) V.vivre(e, 'discussion'); }
  assert.ok(V.chantierFini(e));
  assert.ok(e.chantier.finis[idees[0].id]);
  assert.ok(!V.propositionsChantier(e, chantiers).some((c) => c.id === idees[0].id), 'pas deux fois le même');
});

test('les soins ne se refont pas pareil', () => {
  const e = neuve();
  const toutes = ['a', 'b', 'c', 'd', 'e'];
  const suite = Array.from({ length: 40 }, (_, i) => V.autreManiere(e, 'recharge', toutes, (i * 0.37) % 1));
  assert.equal(suite[0], 'a', 'la première fois, la plus simple');
  for (let i = 1; i < suite.length; i++) assert.ok(!suite.slice(Math.max(0, i - 3), i).includes(suite[i]));
  assert.equal(new Set(suite).size, 5);
});

test('les défis du jour : trois jeux et trois façons différentes, qui ne bougent pas quand on joue', () => {
  let e = neuve();
  const vus = new Set();
  for (let j = 0; j < 20; j++) {
    const defis = V.defisDuJour(e, jeux);
    assert.equal(defis.length, 3);
    assert.equal(new Set(defis.map((d) => d.jeu)).size, 3);
    assert.equal(new Set(defis.map((d) => d.variante)).size, 3);
    const d = defis[0];
    const r = V.terminerVariante(e, T0 + 24 * 3600000, jeux.find((x) => x.id === d.jeu), d.variante, 5000);
    assert.deepEqual(V.defisDuJour({ ...r.etat, jour: { ...r.etat.jour, numero: e.jour.numero } }, jeux), defis);
    assert.equal(r.etat.jeux[d.jeu].record, 0, 'un défi ne touche pas au record');
    defis.forEach((x) => vus.add(`${x.jeu}:${x.variante}`));
    e = { ...r.etat, jour: { ...r.etat.jour, numero: e.jour.numero + 1 } };
  }
  assert.ok(vus.size > 40, `seulement ${vus.size} défis différents en vingt jours`);
});

for (const v of VARIANTES) {
  test(`jouer autrement : ${v.id}`, () => {
    for (const nom of Object.keys(JEUX)) {
      if (!variantesPour(nom).some((x) => x.id === v.id)) continue;
      const p = jouerPartie(nom, { graine: 3, adresse: 0.6, variante: v.id, limite: 60 });
      assert.ok(Number.isInteger(p.score) && p.score > 0, `${nom} : score ${p.score}`);
    }
  });
}

test('une partie d’avant garde tout, et reçoit de quoi changer', () => {
  const vieille = JSON.parse(JSON.stringify(neuve()));
  for (const cle of ['temps', 'imprevus', 'bazar', 'manieres', 'variantes', 'chantier']) delete vieille[cle];
  vieille.version = 4;
  vieille.eclats = 321;
  const e = V.mettreANiveau(vieille);
  assert.equal(e.version, V.VERSION);
  assert.equal(e.eclats, 321);
  assert.equal(e.nouveautes.version, 5);
  assert.deepEqual(e.chantier.finis, {});
  assert.deepEqual(e.manieres, { recharge: [], reparation: [] });
});

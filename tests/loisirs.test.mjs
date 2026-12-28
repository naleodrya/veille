// Sorties, jardin et chambre.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as V from '../core/index.js';

const C = JSON.parse(readFileSync(new URL('../data/loisirs.json', import.meta.url), 'utf8'));
const debut = Date.UTC(2027, 0, 12, 10);
const neuve = (eclats = 0) => Object.assign(V.creerEtat({ maintenant: debut, graine: 4 }), { arriveeFinie: true, eclats });
const lieu = C.lieux[0];
const [mousse, payante] = [C.graines[0], C.graines.at(-1)];
const meuble = C.meubles.find((m) => m.prix > 0);

test('une ancienne sauvegarde reçoit son monde vide, sans rien perdre', () => {
  const vieille = neuve(12);
  delete vieille.sorties;
  delete vieille.jardin;
  delete vieille.chambre;
  const e = V.mettreANiveau(vieille);
  assert.equal(e.eclats, 12);
  assert.equal(e.sorties.enCours, null);
  assert.equal(e.jardin.pots.length, 4);
  assert.deepEqual(e.chambre, { achetes: {}, poses: {}, coins: {} });
});

test('son monde survit à la sauvegarde', () => {
  let e = V.envoyer(neuve(500), debut, lieu).etat;
  e = V.planter(e, debut, 2, mousse).etat;
  e = V.acheterMeuble(e, meuble).etat;
  e = V.poserMeuble(e, meuble, 0.3, 0.8).etat;
  const relu = V.depuisCode(V.versCode(e)).etat;
  assert.deepEqual([relu.sorties, relu.jardin, relu.chambre], [e.sorties, e.jardin, e.chambre]);
});

test('sortie : la carte arrive après le trajet, une seule à la fois', () => {
  const parti = V.envoyer(neuve(), debut, lieu).etat;
  assert.equal(V.envoyer(parti, debut, lieu).raison, 'deja');
  assert.equal(V.ouvrirCarte(parti, debut + 1000, C).carte, null);
  const r = V.ouvrirCarte(parti, debut + lieu.heures * V.HEURE, C);
  assert.ok(r.carte && r.nouvelle && r.eclats > 0);
  assert.equal(r.etat.eclats, r.eclats);
  assert.equal(r.etat.sorties.enCours, null);
  assert.equal(V.ouvrirCarte(r.etat, debut + V.JOUR, C).carte, null);
});

test('sorties : pas de doublon avant la fin de la série, et un nombre limité par jour', () => {
  let e = neuve();
  let t = debut;
  const vues = new Set();
  for (let i = 0; i < V.REGLAGES.sorties.parJour; i++) {
    e = V.envoyer(e, t, lieu).etat;
    t += lieu.heures * V.HEURE;
    const r = V.ouvrirCarte(e, t, C);
    vues.add(r.carte.id);
    e = r.etat;
  }
  assert.equal(vues.size, V.REGLAGES.sorties.parJour);
  assert.equal(V.envoyer(e, t, lieu).raison, 'assez');
  assert.ok(V.envoyer(e, t + V.JOUR, lieu).ok);
});

test('sorties : les lieux lointains s’ouvrent avec les sorties', () => {
  const loin = C.lieux.find((l) => l.apres > 0);
  assert.equal(V.envoyer(neuve(), debut, loin).raison, 'ferme');
  const e = neuve();
  e.sorties.total = loin.apres;
  assert.ok(V.envoyer(e, debut, loin).ok);
});

test('jardin : pousse avec le temps, arrosage une fois par jour, rien ne fane', () => {
  let e = V.planter(neuve(), debut, 0, mousse).etat;
  assert.equal(V.planter(e, debut, 0, mousse).ok, false);
  assert.equal(V.cueillir(e, debut, 0, mousse).ok, false);
  e = V.arroser(e, debut, 0, mousse).etat;
  assert.equal(V.pousse(e.jardin.pots[0], mousse, debut), V.REGLAGES.jardin.arrosage);
  assert.equal(V.arroser(e, debut, 0, mousse).raison, 'deja');
  const tard = debut + 60 * V.JOUR;
  assert.equal(V.pousse(e.jardin.pots[0], mousse, tard), 1);
  const r = V.cueillir(e, tard, 0, mousse);
  assert.equal(r.eclats, mousse.recolte);
  assert.equal(r.etat.jardin.pots[0], null);
  assert.equal(r.etat.jardin.herbier.mousse, 1);
});

test('jardin : une graine se paie, sauf si elle en a une en réserve', () => {
  assert.equal(V.planter(neuve(), debut, 0, payante).raison, 'eclats');
  const e = neuve();
  e.jardin.reserve[payante.id] = 1;
  const r = V.planter(e, debut, 1, payante);
  assert.ok(r.ok);
  assert.equal(r.etat.jardin.reserve[payante.id], 0);
  assert.equal(r.etat.eclats, 0);
  assert.equal(V.planter(neuve(500), debut, 7, mousse).ok, false);
});

test('une horloge reculée ne bloque ni la sortie ni la plante', () => {
  let e = V.envoyer(neuve(), debut + V.JOUR, lieu).etat;
  e = V.planter(e, debut + V.JOUR, 0, mousse).etat;
  e.dernierCalcul = debut + V.JOUR;
  const recule = V.avancer(e, debut);
  assert.equal(V.resteSortie(recule, debut), lieu.heures * V.HEURE);
  assert.equal(recule.jardin.pots[0].le, debut);
});

test('chambre : acheter, poser dans sa zone, ranger', () => {
  assert.equal(V.poserMeuble(neuve(), meuble, 0.5, 0.5).ok, false);
  assert.equal(V.acheterMeuble(neuve(), meuble).raison, 'eclats');
  let e = V.acheterMeuble(neuve(500), meuble).etat;
  assert.equal(e.eclats, 500 - meuble.prix);
  assert.equal(V.acheterMeuble(e, meuble).ok, false);
  e = V.poserMeuble(e, meuble, -4, NaN).etat;
  const p = e.chambre.poses[meuble.id];
  const z = V.ZONES[meuble.zone];
  assert.ok(p.x === z.x[0] && p.y >= z.y[0] && p.y <= z.y[1]);
  e = V.rangerMeuble(e, meuble.id).etat;
  assert.deepEqual(e.chambre.poses, {});
  assert.ok(e.chambre.achetes[meuble.id]);
});

test('chambre : deux meubles rapprochés forment un coin, une seule fois', () => {
  const [a, b] = C.coins[0].paire.map((id) => C.meubles.find((m) => m.id === id));
  let e = V.acheterMeuble(V.acheterMeuble(neuve(1000), a).etat, b).etat;
  e = V.poserMeuble(e, a, 0.2, 0.75).etat;
  e = V.poserMeuble(e, b, 0.8, 0.75).etat;
  assert.equal(V.decouvrirCoins(e, debut, C.coins).nouveaux.length, 0);
  e = V.poserMeuble(e, b, 0.34, 0.8).etat;
  const r = V.decouvrirCoins(e, debut, C.coins);
  assert.deepEqual(r.nouveaux.map((c) => c.id), [C.coins[0].id]);
  assert.equal(r.etat.eclats, e.eclats + V.REGLAGES.chambre.eclats);
  assert.equal(V.decouvrirCoins(r.etat, debut, C.coins).nouveaux.length, 0);
  assert.ok(V.depuisCode(V.versCode(r.etat)).etat.chambre.coins[C.coins[0].id]);
});

test('chambre : un coin peut relier le mur et le sol', () => {
  const coin = C.coins.find((c) => c.paire.some((id) => C.meubles.find((m) => m.id === id).zone === 'mur'));
  let e = neuve(5000);
  for (const id of coin.paire) {
    const m = C.meubles.find((x) => x.id === id);
    e = V.acheterMeuble(e, m).etat;
    e = V.poserMeuble(e, m, 0.5, m.zone === 'mur' ? 0.2 : 0.85).etat;
  }
  assert.ok(V.decouvrirCoins(e, debut, C.coins).nouveaux.some((c) => c.id === coin.id));
});

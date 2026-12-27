import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as V from '../core/index.js';

const lire = (f) => JSON.parse(readFileSync(new URL(`../data/${f}.json`, import.meta.url), 'utf8'));
const jeux = lire('jeux');
const objectifs = lire('objectifs');
const succes = lire('succes');
const boutique = lire('boutique');
const T0 = Date.UTC(2026, 11, 27, 9, 0);
const nouvelle = (plus = {}) => {
  const e = V.creerEtat({ maintenant: T0, decalage: 60, graine: 42 });
  e.nom = 'Iota';
  e.arriveeFinie = true;
  return Object.assign(e, plus);
};

test('niveaux : la courbe monte et la barre reste entre 0 et 1', () => {
  assert.equal(V.niveau({ xp: 0 }).niveau, 1);
  for (let n = 1; n < 60; n++) {
    assert.ok(V.xpPourNiveau(n + 1) > V.xpPourNiveau(n));
    assert.equal(V.niveau({ xp: V.xpPourNiveau(n) }).niveau, n);
    const juste = V.niveau({ xp: V.xpPourNiveau(n + 1) - 1 });
    assert.equal(juste.niveau, n);
    assert.ok(juste.part >= 0 && juste.part < 1);
  }
});

test('objectifs : trois par jour, de familles différentes, stables dans la journée', () => {
  const a = V.verifierProgres(nouvelle(), T0, { objectifs, succes });
  assert.equal(a.etat.jour.objectifs.length, 3);
  const familles = a.etat.jour.objectifs.map((o) => objectifs.find((x) => x.id === o.id).famille);
  assert.equal(new Set(familles).size, 3);
  const b = V.verifierProgres(a.etat, T0 + 5 * V.HEURE, { objectifs, succes });
  assert.deepEqual(b.etat.jour.objectifs.map((o) => o.id), a.etat.jour.objectifs.map((o) => o.id));
  const demain = V.presence(a.etat, T0 + 24 * V.HEURE);
  assert.equal(demain.jour.objectifs.length, 0);
});

test('objectifs : chaque compteur existe et chaque objectif peut être atteint', () => {
  for (const o of objectifs) {
    const e = nouvelle();
    const [genre, quoi] = o.compte.split(':');
    if (['jeux', 'differents', 'etoiles', 'jeu', 'score'].includes(genre)) {
      const noms = quoi ? [quoi] : jeux.map((j) => j.id);
      for (const n of noms) e.jour.jeux[n] = { parties: o.cible, meilleur: 9999, etoiles: 3 };
    } else if (['discussions', 'douceurs', 'causeries'].includes(genre)) e.jour[genre] = o.cible;
    else {
      assert.ok(genre in e.soins, `compteur inconnu : ${o.compte}`);
      e.jour.soins[genre] = o.cible;
    }
    assert.ok(V.compteDuJour(e, o.compte) >= o.cible, o.id);
  }
});

test('objectifs : la récompense ne tombe qu’une fois, puis le bonus des trois', () => {
  let e = V.verifierProgres(nouvelle({ succes: Object.fromEntries(succes.map((s) => [s.id, 1])) }), T0, { objectifs, succes }).etat;
  for (const o of e.jour.objectifs) {
    const def = objectifs.find((x) => x.id === o.id);
    const [genre, quoi] = def.compte.split(':');
    if (['jeux', 'differents', 'etoiles', 'jeu'].includes(genre)) for (const n of quoi ? [quoi] : ['derive', 'echo', 'circuit']) e.jour.jeux[n] = { parties: 9, meilleur: 1, etoiles: 3 };
    else if (genre === 'discussions' || genre === 'douceurs') e.jour[genre] = 9;
    else e.jour.soins[genre] = 99;
  }
  const avant = e.eclats;
  const r = V.verifierProgres(e, T0, { objectifs, succes });
  assert.equal(r.evenements.filter((x) => x.type === 'objectif').length, 3);
  assert.equal(r.evenements.filter((x) => x.type === 'journee').length, 1);
  assert.ok(r.etat.eclats > avant);
  const encore = V.verifierProgres(r.etat, T0 + 60000, { objectifs, succes });
  assert.equal(encore.evenements.length, 0);
  assert.equal(encore.etat.eclats, r.etat.eclats);
});

test('succès : une sortie d’hibernation est reconnue', () => {
  let e = nouvelle();
  e = V.avancer(e, T0 + 5 * V.JOUR);
  assert.ok(e.hibernation.actif);
  e = V.sortirHibernation(e, T0 + 5 * V.JOUR).etat;
  const r = V.verifierProgres(e, T0 + 5 * V.JOUR, { objectifs, succes });
  assert.ok(r.etat.succes.retour);
});

test('jeux : étoiles, record, plafond du jour et jauges', () => {
  const jeu = jeux[0];
  let e = nouvelle();
  Object.assign(e.jauges, { energie: 80, curiosite: 40 });
  let r = V.terminerJeu(e, T0, jeu, jeu.paliers[1]);
  assert.equal(r.etoiles, 2);
  assert.equal(r.nouvelles, 2);
  assert.ok(r.premiere && !r.record);
  assert.equal(r.etat.jeux[jeu.id].record, jeu.paliers[1]);
  assert.ok(r.etat.jauges.curiosite > 40 && r.etat.jauges.energie < 80);
  r = V.terminerJeu(r.etat, T0, jeu, jeu.paliers[1] + 1);
  assert.ok(r.record);
  assert.equal(r.nouvelles, 0);
  for (let i = 0; i < 30; i++) r = V.terminerJeu(r.etat, T0, jeu, 0);
  assert.ok(r.plein);
  assert.equal(r.eclats, 1);
  assert.equal(r.etat.jeux[jeu.id].record, jeu.paliers[1] + 1);
});

test('boutique : on n’achète que ce qu’on peut, une seule fois', () => {
  const objet = boutique.teintes.find((o) => o.prix > 0);
  let e = nouvelle({ eclats: 0, xp: 99999 });
  assert.equal(V.acheter(e, 'teintes', objet).raison, 'eclats');
  e.eclats = objet.prix;
  const r = V.acheter(e, 'teintes', objet);
  assert.ok(r.ok);
  assert.equal(r.etat.eclats, 0);
  assert.equal(r.etat.tenue.teintes, objet.id);
  assert.equal(V.acheter({ ...r.etat, eclats: 999 }, 'teintes', objet).raison, 'deja');
  assert.ok(V.porter(r.etat, 'teintes', boutique.teintes.find((o) => o.prix === 0)).ok);
  assert.equal(V.porter(nouvelle(), 'teintes', objet).ok, false);
  const cher = boutique.decors.find((o) => (o.niveau ?? 1) > 1);
  assert.equal(V.acheter(nouvelle({ eclats: 9999 }), 'decors', cher).raison, 'niveau');
});

test('douceurs : ses goûts sont stables, variés, et elle finit par être rassasiée', () => {
  const { douceurs } = boutique;
  let e = nouvelle({ eclats: 9999, xp: 99999 });
  const avis = douceurs.map((d) => V.gout(e, douceurs, d.id));
  assert.deepEqual(avis, douceurs.map((d) => V.gout(e, douceurs, d.id)));
  assert.equal(new Set(avis).size, 3);
  for (let i = 0; i < V.REGLAGES.douceurs.parJour; i++) {
    e = V.acheter(e, 'douceurs', douceurs[i]).etat;
    const r = V.offrir(e, T0, douceurs, douceurs[i].id);
    assert.ok(r.ok);
    e = r.etat;
    assert.equal(e.gouts[douceurs[i].id], r.avis);
  }
  e = V.acheter(e, 'douceurs', douceurs[0]).etat;
  assert.equal(V.offrir(e, T0, douceurs, douceurs[0].id).raison, 'assez');
});

test('une sauvegarde de la première version reste lisible et complète', () => {
  const e = nouvelle();
  e.eclats = 77;
  e.xp = 140;
  e.jauges.lien = 23;
  // Ce que la version 0.1 ne connaissait pas.
  for (const cle of ['niveauVu', 'totaux', 'jeux', 'succes', 'possede', 'tenue', 'gouts']) delete e[cle];
  for (const cle of ['jeux', 'eclatsJeux', 'douceurs', 'objectifs', 'objectifsFinis']) delete e.jour[cle];
  const neuf = V.mettreANiveau(JSON.parse(JSON.stringify(e)));
  assert.equal(neuf.eclats, 77);
  assert.equal(neuf.jauges.lien, 23);
  const r = V.verifierProgres(neuf, T0, { objectifs, succes });
  assert.equal(r.etat.jour.objectifs.length, 3);
  assert.ok(r.evenements.some((x) => x.type === 'niveau'));
  assert.ok(V.terminerJeu(r.etat, T0, jeux[0], 10).etat.jeux[jeux[0].id]);
});

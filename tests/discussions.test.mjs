import test from 'node:test';
import assert from 'node:assert/strict';
import * as V from '../core/index.js';

const T0 = Date.UTC(2026, 11, 27, 9, 0); // dimanche, 10 h à Paris
const partie = () => {
  const e = V.creerEtat({ maintenant: T0, decalage: 60, graine: 3 });
  e.nom = 'Iota';
  e.arriveeFinie = true;
  return e;
};
const lire = (d, reponses = [], e = partie()) => {
  const l = V.creerLecteur(d, e, T0);
  const vu = [];
  for (let p = l.suivant(); p.type !== 'fin'; p = l.suivant()) {
    vu.push(p.type === 'dit' ? p.texte : p.type);
    if (p.type === 'choix') l.repondre(reponses.shift() ?? 0);
  }
  return { vu, bilan: l.bilan };
};

test('une ligne peut porter une émotion', () => {
  assert.deepEqual(V.lireLigne('[joie] Tu es là.'), { emotion: 'joie', texte: 'Tu es là.' });
  assert.deepEqual(V.lireLigne('Tu es là.'), { emotion: null, texte: 'Tu es là.' });
});

test('un choix joue sa branche puis revient au tronc commun', () => {
  const d = {
    id: 'a',
    debut: ['un', { choix: { Oui: ['deux'], Non: 'refus' } }, 'trois'],
    suites: { refus: ['deux bis', { vers: 'fuite' }], fuite: ['quatre'] },
  };
  assert.deepEqual(lire(d, [0]).vu, ['un', 'choix', 'deux', 'trois']);
  assert.deepEqual(lire(d, [1]).vu, ['un', 'choix', 'deux bis', 'quatre']);
});

test('un drapeau posé pendant la discussion est visible juste après', () => {
  const d = {
    id: 'b',
    debut: [
      { choix: { Pluie: [{ drapeau: { temps: 'pluie' } }], Soleil: [{ drapeau: { temps: 'soleil' } }] } },
      { si: { drapeau: { temps: 'pluie' } }, alors: ['Moi aussi.'], sinon: ['Dommage.'] },
    ],
  };
  assert.deepEqual(lire(d, [0]).vu, ['choix', 'Moi aussi.']);
  assert.deepEqual(lire(d, [1]).vu, ['choix', 'Dommage.']);
});

test('une branche inconnue est signalée', () => {
  assert.throws(() => lire({ id: 'c', debut: [{ vers: 'nulle-part' }] }), /nulle-part/);
});

test('terminer enregistre carnet, drapeaux et curiosité, sans doublon', () => {
  const d = {
    id: 'd',
    debut: [{ note: 'Aime la pluie.' }, { mot: 'dimanche', sens: 'Jour de charge.' }, { drapeau: { x: 1 } }, { penchant: 'malice' }],
  };
  let e = partie();
  e.emotions.curiosite = 40;
  const { bilan } = lire(d, [], e);
  e = V.terminerDiscussion(e, T0, d, bilan);
  e = V.terminerDiscussion(e, T0, d, bilan);
  assert.equal(e.carnet.notes.length, 1);
  assert.equal(e.carnet.mots.length, 1);
  assert.equal(e.drapeaux.x, 1);
  assert.equal(e.penchants.malice, 2);
  assert.ok(e.emotions.curiosite > 50);
  assert.equal(e.discussions.d.fois, 2);
});

test('chaque condition fonctionne', () => {
  const e = partie();
  const c = V.contexte(e, T0);
  const oui = (q) => assert.equal(V.verifie(q, c), true, JSON.stringify(q));
  const non = (q) => assert.equal(V.verifie(q, c), false, JSON.stringify(q));
  oui({}); oui(undefined);
  oui({ lienMin: 3, jourMin: 1, moment: ['matin', 'soir'], semaine: 'weekend' });
  oui({ semaine: 'dimanche', dates: '12-27' }); oui({ dates: '12-20/01-02' }); oui({ heures: [9, 11] });
  non({ dates: '12-28/01-02' }); non({ heures: [22, 5] }); non({ lienMin: 50 }); non({ moment: 'nuit' });
  non({ vu: 'x' }); oui({ pasVu: 'x' }); non({ drapeau: { x: true } }); oui({ pasDrapeau: 'x' });
  non({ soinMin: { recharge: 1 } }); oui({ jaugeMax: { energie: 50 } }); non({ jaugeMin: { energie: 90 } });
  non({ conditionInventee: 1 });
});

test('l’attente compte les jours depuis la discussion précédente', () => {
  let e = partie();
  e = V.terminerDiscussion(e, T0, { id: 'x', debut: [] }, V.creerLecteur({ id: 'x', debut: [] }, e, T0).bilan);
  const quand = { vu: 'x', attente: 2 };
  assert.equal(V.verifie(quand, V.contexte(e, T0 + V.JOUR)), false);
  assert.equal(V.verifie(quand, V.contexte(e, T0 + 2 * V.JOUR)), true);
});

test('trois propositions, stables, de thèmes différents, avec un quota par jour', () => {
  const toutes = Array.from({ length: 20 }, (_, i) => ({ id: `d${i}`, theme: `t${i % 5}`, debut: ['…'] }));
  toutes.push({ id: 'petite', theme: 'p', repetable: true, debut: ['…'] });
  let e = partie();
  let r = V.proposer(e, T0, toutes);
  assert.equal(r.propositions.length, 3);
  assert.equal(new Set(r.propositions.map((d) => d.theme)).size, 3);
  assert.deepEqual(V.proposer(r.etat, T0, toutes).propositions, r.propositions);
  e = r.etat;
  for (let i = 0; i < V.REGLAGES.discussions.parJour; i++) {
    r = V.proposer(e, T0, toutes);
    const d = r.propositions[0];
    assert.ok(!d.repetable);
    e = V.terminerDiscussion(r.etat, T0, d, V.creerLecteur(d, e, T0).bilan);
  }
  r = V.proposer(e, T0, toutes);
  assert.deepEqual(r.propositions.map((d) => d.id), ['petite']);
  const demain = V.visiter(r.etat, T0 + V.JOUR).etat;
  assert.equal(V.proposer(demain, T0 + V.JOUR, toutes).propositions.length, 3);
});

test('un événement passe devant, même quand la liste est pleine', () => {
  const toutes = Array.from({ length: 6 }, (_, i) => ({ id: `d${i}`, theme: `t${i}`, debut: ['…'] }));
  const r = V.proposer(partie(), T0, toutes);
  toutes.push({ id: 'fete', theme: 'z', priorite: 3, debut: ['…'] });
  const s = V.proposer(r.etat, T0, toutes);
  assert.equal(s.propositions[0].id, 'fete');
  assert.equal(s.propositions.length, 3);
});

test('les répliques évitent de se répéter et respectent leurs conditions', () => {
  const c = V.contexte(partie(), T0);
  const liste = ['a', '[joie] b', { texte: 'nuit', quand: { moment: 'nuit' } }];
  for (let h = 0; h < 1; h += 0.05) assert.notEqual(V.piocherReplique(liste, c, h).texte, 'nuit');
  assert.deepEqual(V.piocherReplique(liste, c, 0, ['a']), { emotion: 'joie', texte: 'b' });
  assert.equal(V.piocherReplique(['a'], c, 0, ['a']).texte, 'a', 'mieux vaut se répéter que se taire');
  assert.equal(V.piocherReplique([], c, 0.5), null);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import * as V from '../core/index.js';

const T0 = Date.UTC(2026, 11, 27, 9, 0); // 10 h à Paris
const H = V.HEURE;
const nouvelle = (plus = {}) => {
  const e = V.creerEtat({ maintenant: T0, decalage: 60, graine: 42 });
  e.nom = 'Iota';
  e.arriveeFinie = true;
  return Object.assign(e, plus);
};
const enForme = () => {
  const e = nouvelle({ fragments: [] });
  Object.assign(e.jauges, { energie: 100, integrite: 100, stabilite: 90, curiosite: 90 });
  return e;
};

test('le temps donne le même résultat en une fois ou minute par minute', () => {
  let a = enForme();
  for (let m = 1; m <= 24 * 60; m++) a = V.avancer(a, T0 + m * V.MINUTE);
  const b = V.avancer(enForme(), T0 + 24 * H);
  assert.deepEqual(a, b);
});

test('des appels à des instants irréguliers ne changent rien', () => {
  let a = enForme();
  for (const t of [7, 33.5, 61.2, 400.9, 911, 1440]) a = V.avancer(a, T0 + t * V.MINUTE);
  assert.deepEqual(a, V.avancer(enForme(), T0 + 24 * H));
});

test('avancer ne modifie pas l’état reçu', () => {
  const e = enForme();
  const copie = JSON.stringify(e);
  V.avancer(e, T0 + 10 * H);
  assert.equal(JSON.stringify(e), copie);
});

test('après une journée elle a besoin de toi, sans être en détresse', () => {
  const e = V.avancer(enForme(), T0 + 24 * H);
  assert.ok(e.jauges.energie > 38 && e.jauges.energie < 58, `énergie ${e.jauges.energie}`);
  assert.ok(e.jauges.integrite >= 45, `intégrité ${e.jauges.integrite}`);
  assert.ok(e.fragments.length >= 1);
});

test('les jauges restent entre leur plancher et 100', () => {
  for (let g = 0; g < 40; g++) {
    const e = V.avancer({ ...enForme(), graine: g }, T0 + 71 * H);
    for (const j of V.JAUGES) {
      assert.ok(e.jauges[j] >= V.REGLAGES.plancher[j] && e.jauges[j] <= 100, `${j} = ${e.jauges[j]}`);
    }
    assert.ok(e.fragments.length <= V.REGLAGES.fragments.maximum);
  }
});

test('elle hiberne après 72 h et plus rien ne bouge ensuite', () => {
  const juste = V.avancer(enForme(), T0 + 71.9 * H);
  assert.equal(juste.hibernation.actif, false);
  const trois = V.avancer(enForme(), T0 + 73 * H);
  assert.equal(trois.hibernation.actif, true);
  const an = V.avancer(enForme(), T0 + 365 * 24 * H);
  assert.deepEqual(an.jauges, trois.jauges);
  assert.deepEqual(an.fragments, trois.fragments);
  assert.equal(an.jauges.lien, enForme().jauges.lien, 'le lien ne baisse pas');
});

test('au réveil d’hibernation, les jauges repartent d’un minimum confortable', () => {
  const { etat, retour } = V.visiter(enForme(), T0 + 200 * H);
  assert.equal(retour.type, 'hibernation');
  const { etat: r, jours } = V.sortirHibernation(etat, T0 + 200 * H);
  assert.equal(r.hibernation.actif, false);
  assert.ok(jours > 5 && jours < 6);
  for (const j of ['energie', 'stabilite', 'curiosite']) assert.ok(r.jauges[j] >= 34);
  assert.ok(r.fragments.length <= 4);
});

test('une horloge reculée ne casse rien', () => {
  const plusTard = V.presence(enForme(), T0 + 50 * H);
  const e = V.avancer(plusTard, T0 + 1 * H);
  assert.deepEqual(e.jauges, plusTard.jauges);
  assert.equal(e.dernierCalcul, T0 + 1 * H);
  const suite = V.avancer(e, T0 + 5 * H);
  assert.equal(suite.hibernation.actif, false);
  assert.ok(suite.jauges.energie < e.jauges.energie);
});

test('la veille recharge et apaise, puis elle se réveille seule', () => {
  let e = nouvelle({ fragments: [] });
  Object.assign(e.jauges, { energie: 30, stabilite: 30 });
  e = V.endormir(e, T0);
  assert.equal(V.humeur(e), 'endormie');
  const milieu = V.avancer(e, T0 + 4 * H);
  assert.ok(milieu.sommeil.actif && milieu.jauges.energie > 60 && milieu.jauges.stabilite > 55);
  const matin = V.avancer(e, T0 + 10 * H);
  assert.equal(matin.sommeil.actif, false);
  assert.equal(matin.reveEnAttente, 'sommeil');
});

test('réveillée trop tôt, elle râle un peu mais rien de grave', () => {
  const e = V.endormir(nouvelle(), T0);
  const r = V.reveiller(e, T0 + 5 * V.MINUTE);
  assert.equal(r.tropTot, true);
  assert.equal(r.etat.reveEnAttente, null);
});

test('recharger : la zone parfaite donne plus, trop longtemps déborde', () => {
  const e = nouvelle();
  const court = V.recharger(e, T0, 0.4);
  const parfait = V.recharger(e, T0, 0.92);
  const trop = V.recharger(e, T0, 1.3);
  assert.ok(parfait.parfait && !parfait.deborde && parfait.gain > 30);
  assert.ok(court.gain < parfait.gain);
  assert.ok(trop.deborde && !trop.parfait && trop.gain > 0);
});

test('réparer rend exactement l’intégrité perdue', () => {
  let e = nouvelle();
  const poids = e.fragments[0].poids;
  const avant = e.jauges.integrite;
  const r = V.reparer(e, T0, e.fragments[0].id);
  assert.equal(r.fait, true);
  assert.equal(r.etat.jauges.integrite, avant + poids);
  e = r.etat;
  for (const f of [...e.fragments]) e = V.reparer(e, T0, f.id).etat;
  assert.equal(e.jauges.integrite, 100);
  assert.equal(V.reparer(e, T0, 999).fait, false);
});

test('le lien monte d’environ 3 points par jour bien rempli, pas plus', () => {
  let e = nouvelle();
  for (let i = 0; i < 3; i++) e = V.recharger(e, T0, 0.9).etat;
  for (let i = 0; i < 60; i++) e = V.caresser(e, T0);
  const d = { id: 'x', debut: [] };
  for (let i = 0; i < 5; i++) {
    e = V.terminerDiscussion(e, T0, { ...d, id: `x${i}` }, V.creerLecteur(d, e, T0).bilan);
  }
  e = V.endormir(e, T0);
  const gain = e.jauges.lien - nouvelle().jauges.lien;
  assert.ok(gain > 2.2 && gain < 4, `gain ${gain}`);
  for (let i = 0; i < 500; i++) e = V.caresser(e, T0);
  assert.ok(e.jauges.lien - nouvelle().jauges.lien < 5.6, 'impossible de tout monter en un jour');
});

test('le jour de jeu change à 4 h, heure locale', () => {
  const avant = Date.UTC(2026, 11, 28, 2, 59); // 3 h 59 à Paris
  assert.equal(V.numeroJour(avant, 60) + 1, V.numeroJour(avant + 2 * V.MINUTE, 60));
  assert.equal(V.momentDe(T0, 60), 'matin');
  assert.equal(V.dateLocale(Date.UTC(2026, 11, 31, 23, 30), 60).cle, '01-01');
});

test('une visite décrit correctement le retour', () => {
  const e = enForme();
  assert.equal(V.visiter(e, T0 + 5 * V.MINUTE).retour.type, 'clin');
  assert.equal(V.visiter(e, T0 + 3 * H).retour.type, 'court');
  const lendemain = V.visiter(e, T0 + 23 * H);
  assert.equal(lendemain.retour.type, 'jour');
  assert.equal(lendemain.retour.nouveauJour, true);
  assert.equal(lendemain.etat.jours.visites, 2);
  assert.equal(V.visiter(e, T0 + 50 * H).retour.type, 'long');
});

test('l’aperçu pour un widget se calcule à n’importe quelle heure', () => {
  const a = V.apercu(enForme(), T0 + 30 * H);
  assert.equal(a.nom, 'Iota');
  assert.ok(Number.isInteger(a.jauges.energie));
  assert.ok(a.besoin);
});

test('un jour neuf compte et rapporte, même app restée ouverte', () => {
  const debut = V.visiter(enForme(), T0, 60).etat;
  let e = V.presence(debut, T0 + 17 * H); // 3 h du matin
  assert.equal(e.jours.visites, debut.jours.visites);
  const avant = { eclats: e.eclats, visites: e.jours.visites, lien: e.jauges.lien };
  e = V.presence(e, T0 + 19 * H); // 5 h : un nouveau jour
  assert.equal(e.jours.visites, avant.visites + 1);
  assert.ok(e.eclats > avant.eclats);
  assert.ok(e.jauges.lien > avant.lien);
  const encore = V.visiter(e, T0 + 20 * H, 60).etat;
  assert.equal(encore.eclats, e.eclats);
});

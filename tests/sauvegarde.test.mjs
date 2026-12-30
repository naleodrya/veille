import test from 'node:test';
import assert from 'node:assert/strict';
import * as V from '../core/index.js';

const T0 = Date.UTC(2026, 11, 27, 9, 0);
const partie = () => {
  const e = V.creerEtat({ maintenant: T0, decalage: 60, graine: 7 });
  e.nom = 'Séléné « 3 » 🜂';
  e.drapeaux.moment = 'soir';
  e.carnet.notes.push({ texte: 'Préfère la pluie. À vérifier les jours de pluie.', le: T0 });
  return e;
};

test('écrire puis relire redonne la même partie', () => {
  const e = partie();
  const { etat, numero } = V.decoder(V.encoder(e, { numero: 12, le: T0 }));
  assert.deepEqual(etat, e);
  assert.equal(numero, 12);
});

test('le code à copier résiste aux espaces et retours à la ligne', () => {
  const e = partie();
  const code = V.versCode(e);
  assert.match(code, /^VEILLE1\.[\w-]+$/);
  const coupe = ` ${code.slice(0, 40)}\n${code.slice(40, 90)}  ${code.slice(90)} \n`;
  assert.deepEqual(V.depuisCode(coupe).etat, e);
  assert.deepEqual(V.depuisCode(V.encoder(e)).etat, e);
});

test('une sauvegarde abîmée est refusée avec un message clair', () => {
  const texte = V.encoder(partie());
  assert.throws(() => V.decoder(texte.replace('soir', 'noir')), /abîmée/);
  assert.throws(() => V.decoder('{"a":1}'), /Filante/);
  assert.throws(() => V.decoder('bonjour'), /lisible/);
  assert.throws(() => V.depuisCode('n’importe quoi'), /VEILLE1/);
  assert.throws(() => V.depuisCode(V.versCode(partie()).slice(0, -30)));
});

test('une sauvegarde plus récente que l’app est refusée, pas écrasée', () => {
  const e = partie();
  e.version = V.VERSION + 1;
  assert.throws(() => V.mettreANiveau(e), /plus récente/);
});

test('les champs absents d’une vieille sauvegarde sont complétés', () => {
  const e = partie();
  delete e.carnet.bribes;
  delete e.penchants;
  delete e.jauges.lien;
  delete e.emotions.malice;
  e.emotions.joie = 'beaucoup';
  e.jauges.energie = null;
  const r = V.mettreANiveau(e);
  assert.deepEqual(r.carnet.bribes, []);
  assert.equal(r.penchants.malice, 0);
  assert.ok(r.jauges.lien > 0 && r.jauges.energie > 0 && r.emotions.malice > 0 && r.emotions.joie > 0);
  assert.equal(r.nom, e.nom);
});

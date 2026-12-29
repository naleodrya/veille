import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as V from '../core/index.js';

const lire = (f) => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url), 'utf8'));
const chapitres = ['chapitre-1', 'chapitre-2', 'chapitre-3', 'chapitre-4', 'chapitre-5', 'secrets'].map((c) => lire(`histoire/${c}.json`));
const souvenirs = chapitres.flatMap((c) => c.souvenirs.map((s) => ({ ...s, secret: Boolean(c.secret) })));
const discussions = lire('discussions/index.json').fichiers.flatMap((f) => lire(`discussions/${f}`));
const jeux = lire('jeux.json');
const debut = Date.UTC(2027, 0, 4, 20);
const auJour = (j, heure = 20) => debut + (j - 1) * V.JOUR + (heure - 20) * V.HEURE;
const naitre = (lien = 100) => {
  const e = V.creerEtat({ maintenant: debut, decalage: 0, graine: 5 });
  e.arriveeFinie = true;
  e.nom = 'Essai';
  e.jauges.lien = lien;
  return e;
};
const justes = (s, e) => (s.trous ?? []).map((t) => V.motJuste(t, e.drapeaux) ?? t.mots[0]);
const faux = (s, e) => (s.trous ?? []).map((t) => t.mots.find((m) => V.motFaux(t, m, e.drapeaux)) ?? t.mots[0]);
const vivre = (e, t, s, choisir = justes) => V.restaurer(e, t, s, choisir(s, e));

test('une ancienne sauvegarde reçoit une histoire vide', () => {
  const ancienne = naitre();
  delete ancienne.histoire;
  const { etat } = V.decoder(V.encoder(ancienne, { le: debut }));
  assert.deepEqual(etat.histoire.souvenirs, {});
  assert.equal(etat.histoire.fin, null);
  assert.equal(etat.histoire.depart, 0);
  assert.ok(V.souvenirEnVue(etat, debut, souvenirs), 'le premier souvenir peut remonter');
});

test('les souvenirs viennent dans l’ordre, un par jour', () => {
  let e = naitre();
  const premier = V.souvenirEnVue(e, auJour(1), souvenirs);
  assert.equal(premier.id, souvenirs[0].id);
  e = vivre(e, auJour(1), premier);
  assert.equal(V.souvenirEnVue(e, auJour(1, 23), souvenirs), null, 'un seul le même jour');
  assert.equal(V.souvenirEnVue(e, auJour(2), souvenirs).id, souvenirs[1].id);
});

test('après une absence, on en rattrape deux par jour, pas plus', () => {
  let e = naitre();
  for (let i = 0; i < 2; i++) e = vivre(e, auJour(20), V.souvenirEnVue(e, auJour(20), souvenirs));
  assert.equal(V.souvenirEnVue(e, auJour(20, 22), souvenirs), null);
  assert.ok(V.souvenirEnVue(e, auJour(21), souvenirs));
});

test('sans assez de lien, le souvenir attend', () => {
  assert.equal(V.souvenirEnVue(naitre(souvenirs[0].lien - 1), auJour(3), souvenirs), null);
  assert.ok(V.souvenirEnVue(naitre(souvenirs[0].lien), auJour(3), souvenirs));
});

test('le carnet dit ce qu’attend le prochain souvenir, et ne se trompe pas', () => {
  const attend = (e, t) => V.attenteSouvenir(e, t, souvenirs)?.attend;
  let e = naitre();
  assert.equal(attend(e, auJour(1)), 'rien');
  assert.equal(attend({ ...e, sommeil: { actif: true, depuis: auJour(1) } }, auJour(1)), 'rien', 'pendant la veille aussi');
  assert.equal(attend(V.reporter(e, auJour(1), souvenirs[0].id), auJour(1)), 'demain');
  assert.deepEqual(V.attenteSouvenir(naitre(souvenirs[0].lien - 1), auJour(3), souvenirs), { attend: 'lien', lien: souvenirs[0].lien });
  // Jour après jour, heure après heure : « il est là » veut toujours dire qu'il est là, et « demain » qu'il vient demain.
  for (let j = 1; j <= 60; j++) {
    for (const heure of [9, 20]) {
      const t = auJour(j, heure);
      const a = V.attenteSouvenir(e, t, souvenirs);
      const s = V.souvenirEnVue(e, t, souvenirs);
      if (s) {
        assert.equal(a.attend, 'rien');
        e = vivre(e, t, s);
      } else if (a?.attend === 'demain') assert.ok(V.souvenirEnVue(e, auJour(j + 1, 20), souvenirs), `jour ${j}, ${heure} h`);
      else if (a?.attend === 'jours') assert.ok(!V.souvenirEnVue(e, auJour(j + a.jours - 1, 20), souvenirs) && V.souvenirEnVue(e, auJour(j + a.jours, 20), souvenirs), `jour ${j} : dans ${a.jours}`);
      else if (a?.attend === 'soir') assert.ok(V.souvenirEnVue(e, auJour(j, 20), souvenirs), `jour ${j} : le soir`);
    }
  }
  assert.equal(V.attenteSouvenir(e, auJour(61), souvenirs), null, 'tous sont revenus');
});

test('« pas maintenant » le remet au lendemain', () => {
  const e = V.reporter(naitre(), auJour(1), souvenirs[0].id);
  assert.equal(V.souvenirEnVue(e, auJour(1), souvenirs), null);
  assert.equal(V.souvenirEnVue(e, auJour(2), souvenirs).id, souvenirs[0].id);
});

test('rien ne remonte pendant qu’elle dort ou qu’elle hiberne', () => {
  const dort = naitre();
  dort.sommeil.actif = true;
  assert.equal(V.souvenirEnVue(dort, auJour(3), souvenirs), null);
  const gelee = naitre();
  gelee.hibernation.actif = true;
  assert.equal(V.souvenirEnVue(gelee, auJour(3), souvenirs), null);
});

test('un mot faux compte, puis se corrige', () => {
  const s = souvenirs.find((x) => (x.trous ?? []).filter((t) => !t.libre).length === 2);
  let e = vivre(naitre(), auJour(9), s, faux);
  assert.equal(V.totalFaux(e), 2);
  const eclats = e.eclats;
  e = vivre(e, auJour(10), s);
  assert.equal(V.totalFaux(e), 0);
  assert.equal(e.histoire.corrections, 1);
  assert.equal(e.eclats, eclats, 'corriger ne rapporte pas une deuxième fois');
  assert.equal(e.histoire.souvenirs[s.id].le, auJour(9), 'la date reste celle du jour où il est remonté');
});

test('un mot juste peut dépendre de ce que le joueur a vécu', () => {
  const s = souvenirs.find((x) => x.trous?.some((t) => typeof t.vrai === 'object'));
  const trou = s.trous.find((t) => typeof t.vrai === 'object');
  const { drapeau, ...cas } = trou.vrai;
  for (const [valeur, i] of Object.entries(cas)) assert.equal(V.motJuste(trou, { [drapeau]: valeur }), trou.mots[i]);
  assert.ok(trou.mots.includes(V.motJuste(trou, {})), 'une vieille partie sans cette réponse marche aussi');
});

test('chaque souvenir secret a son moment, et ne prend pas la place d’un autre', () => {
  const secret = souvenirs.find((s) => s.secret && s.si.heures);
  let e = naitre();
  for (const s of souvenirs.filter((x) => !x.secret).slice(0, 7)) e = vivre(e, auJour(9), s);
  const aube = auJour(12, (secret.si.heures[0] + secret.si.heures[1]) / 2);
  assert.equal(V.souvenirEnVue(e, aube, souvenirs).id, secret.id);
  assert.notEqual(V.souvenirEnVue(e, auJour(12, 15), souvenirs)?.id, secret.id);
  e = vivre(e, aube, secret);
  assert.ok(V.souvenirEnVue(e, auJour(12, 15), souvenirs), 'celui du jour vient quand même');
});

test('le dernier préfère le soir, mais n’attend pas éternellement', () => {
  let e = naitre();
  const suite = souvenirs.filter((s) => !s.secret);
  const dernier = suite.at(-1);
  for (const s of suite.slice(0, -1)) e = vivre(e, auJour(s.jour), s);
  assert.equal(V.souvenirEnVue(e, auJour(dernier.jour, 11), souvenirs), null);
  assert.equal(V.souvenirEnVue(e, auJour(dernier.jour, 21), souvenirs).id, dernier.id);
  assert.equal(V.souvenirEnVue(e, auJour(dernier.jour + 3, 11), souvenirs).id, dernier.id);
});

test('une fin offre un cadeau, et on peut en vivre une autre', () => {
  let e = V.finir(naitre(), auJour(41), 'ligne');
  const eclats = e.eclats;
  assert.equal(e.histoire.fin, 'ligne');
  assert.equal(e.possede[V.REGLAGES.histoire.cadeau], 1);
  e = V.finir(e, auJour(42), 'ligne');
  assert.equal(e.eclats, eclats, 'la même fin ne rapporte qu’une fois');
  e = V.finir(e, auJour(43), 'bonne-nuit');
  assert.ok(e.eclats > eclats);
  assert.equal(Object.keys(e.histoire.fins).length, 2);
});

test('sortie, elle revient toujours, même après des semaines', () => {
  let e = V.partir(naitre(), auJour(41));
  assert.equal(V.devraitRevenir(e, auJour(41) + V.MINUTE), false);
  assert.equal(V.devraitRevenir(e, auJour(41) + 11 * V.MINUTE), true);
  e = V.avancer(e, auJour(70));
  assert.equal(V.devraitRevenir(e, auJour(70)), true);
  e = V.revenir(e);
  assert.equal(e.hibernation.actif, false);
  assert.equal(e.histoire.depart, 0);
  assert.ok(e.jauges.energie >= 60);
});

/** Une personne qui passe une fois par jour, une dizaine de minutes : l'histoire avance-t-elle au bon rythme ? */
function jouerLHistoire({ parties = 2, causeries = 2, saute = () => false }) {
  let e = naitre(4);
  const dates = {};
  for (let j = 1; j <= 90; j++) {
    if (saute(j)) continue;
    const t = auJour(j, 20 + (j % 3));
    e = V.visiter(e, t).etat;
    e.hibernation.actif = false;
    e.sommeil.actif = false;
    e = V.recharger(e, t, 0.9).etat;
    for (const f of e.fragments.slice(0, 1)) e = V.reparer(e, t, f.id ?? f).etat ?? e;
    for (let k = 0; k < causeries; k++) {
      const r = V.proposer(e, t, discussions);
      e = r.etat;
      const d = r.propositions[k % Math.max(1, r.propositions.length)];
      if (!d) break;
      const lecteur = V.creerLecteur(d, e, t);
      for (let pas = lecteur.suivant(); pas.type !== 'fin'; pas = lecteur.suivant()) if (pas.type === 'choix') lecteur.repondre(0);
      e = V.terminerDiscussion(e, t, d, lecteur.bilan);
    }
    for (let k = 0; k < parties; k++) e = V.terminerJeu(e, t, jeux[k % jeux.length], jeux[k % jeux.length].paliers[0]).etat;
    for (let s; (s = V.souvenirEnVue(e, t, souvenirs.filter((x) => !x.secret)));) {
      e = vivre(e, t, s);
      dates[s.id] = j;
    }
    if (Object.keys(dates).length === 30) break;
  }
  return { dates, lien: Math.round(e.jauges.lien) };
}

test('en venant chaque jour, l’histoire tient en six ou sept semaines', () => {
  const { dates } = jouerLHistoire({});
  const jours = Object.values(dates);
  assert.equal(jours.length, 30, `souvenirs vus : ${JSON.stringify(dates)}`);
  assert.ok(Math.max(...jours) <= 48, `fini au jour ${Math.max(...jours)} : ${JSON.stringify(dates)}`);
});

test('en venant un jour sur deux, on arrive quand même au bout', () => {
  const { dates } = jouerLHistoire({ saute: (j) => j % 2 === 0 });
  assert.equal(Object.keys(dates).length, 30, `souvenirs vus : ${JSON.stringify(dates)}`);
});

if (process.env.MESURER) {
  for (const [nom, o] of Object.entries({ 'tous les jours, 2 discussions, 2 parties': {}, 'pressé : 1 discussion, 0 partie': { parties: 0, causeries: 1 }, 'un jour sur deux': { saute: (j) => j % 2 === 0 }, 'semaine sans week-end': { saute: (j) => j % 7 > 4 } })) {
    const { dates, lien } = jouerLHistoire(o);
    console.log(`${nom} : ${Object.entries(dates).map(([id, j]) => `${id} ${j}`).join(', ')} (lien ${lien})`);
  }
}

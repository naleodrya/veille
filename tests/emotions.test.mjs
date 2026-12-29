// Ce qu'elle ressent, sa plante, le petit carnet d'arrivée, et le passage à la version 2.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as V from '../core/index.js';

const debut = Date.UTC(2027, 0, 12, 10);
const neuve = () => {
  const e = Object.assign(V.creerEtat({ maintenant: debut, graine: 4 }), { arriveeFinie: true, fragments: [] });
  Object.assign(e.jauges, { energie: 90, integrite: 100 });
  return e;
};
/** La même, un jour plus tard : tout est revenu au repos. */
const reposee = () => {
  const e = V.copier(V.visiter(neuve(), debut + V.JOUR).etat);
  e.jauges.energie = 90;
  e.fragments = [];
  e.jauges.integrite = 100;
  return e;
};

test('émotions : chaque réglage vise des émotions et des moments qui existent', () => {
  const r = V.REGLAGES.emotions;
  assert.deepEqual(Object.keys(r.depart).sort(), [...V.EMOTIONS].sort());
  assert.deepEqual(Object.keys(r.constante).sort(), [...V.EMOTIONS].sort());
  for (const [moment, effets] of Object.entries(r.par)) for (const m of Object.keys(effets)) assert.ok(V.EMOTIONS.includes(m), `${moment} : ${m}`);
  for (const [moment, [sorte]] of Object.entries(V.REGLAGES.plante.par)) {
    assert.ok(moment === 'visite' || r.par[moment], moment);
    assert.ok(sorte in V.REGLAGES.plante.sortes, sorte);
  }
});

test('émotions : les gestes changent ce qui domine', () => {
  const apres = (...moments) => {
    const e = reposee();
    for (const m of moments) V.vivre(e, m);
    return V.humeur(e);
  };
  assert.equal(apres(), 'sereine');
  assert.equal(apres('calin', 'calin'), 'tendre');
  assert.equal(apres('chatouille', 'tournis'), 'malicieuse');
  assert.equal(apres('jeu', 'etoile', 'etoile', 'etoile'), 'joyeuse');
  assert.equal(apres('souvenir'), 'melancolique');
  assert.equal(apres('discussion', 'discussion', 'discussion'), 'curieuse');
});

test('émotions : bornées, jamais bloquées à 100, et elles reviennent au repos', () => {
  const e = reposee();
  for (let i = 0; i < 200; i++) for (const m of Object.keys(V.REGLAGES.emotions.par)) V.vivre(e, m);
  for (const m of V.EMOTIONS) assert.ok(e.emotions[m] >= V.REGLAGES.emotions.plancher && e.emotions[m] <= 100, `${m} ${e.emotions[m]}`);
  const plusTard = V.avancer(e, e.dernierCalcul + 70 * V.HEURE);
  for (const [m, repos] of Object.entries(V.REGLAGES.emotions.repos)) assert.ok(Math.abs(plusTard.emotions[m] - repos) < 12, `${m} ${plusTard.emotions[m]}`);
});

test('une absence ne la rend jamais triste', () => {
  const e = reposee();
  for (const h of [3, 24, 70, 200]) {
    const t = e.dernierCalcul + h * V.HEURE;
    assert.ok(V.avancer(e, t).emotions.melancolie <= e.emotions.melancolie + 0.01, `${h} h`);
  }
});

test('le corps passe devant : épuisée, elle ne se dit pas joyeuse', () => {
  const e = reposee();
  for (let i = 0; i < 8; i++) V.vivre(e, 'jeu');
  e.jauges.energie = 10;
  assert.equal(V.humeur(e), 'epuisee');
  assert.equal(V.motHumeur(e), V.NOMS_HUMEUR.epuisee);
});

test('respirer : l’apaise à partir de trois souffles, avec une limite par jour', () => {
  const e = reposee();
  e.emotions.calme = 30;
  assert.equal(V.respirer(e, e.dernierCalcul, 1).emotions.calme, 30);
  const r = V.respirer(e, e.dernierCalcul, 5);
  assert.ok(r.emotions.calme > 40 && r.jauges.lien > e.jauges.lien);
  let s = r;
  for (let i = 0; i < 9; i++) s = V.respirer(s, s.dernierCalcul, 5);
  const fin = V.respirer(s, s.dernierCalcul, 5);
  assert.equal(fin.jauges.lien, s.jauges.lien);
  assert.equal(fin.soins.respirer, 11);
});

test('plante : elle fleurit avec ce qu’on vit, dans la limite de la journée', () => {
  let e = reposee();
  for (let i = 0; i < 100; i++) V.vivre(e, 'causerie');
  assert.ok(e.plante.recu <= V.REGLAGES.plante.parJour);
  assert.equal(e.plante.fleurs.length, 1);
  assert.equal(e.plante.fleurs[0].sorte, 'causer');
  assert.equal(V.fleursNeuves(e), 1);
  assert.ok(V.bouton(e) >= 0 && V.bouton(e) < 1);
  // Une longue absence ne lui prend rien.
  const avant = JSON.stringify(e.plante);
  e = V.avancer(e, e.dernierCalcul + 60 * V.JOUR);
  assert.equal(JSON.stringify(e.plante), avant);
});

test('plante : deux semaines variées donnent des fleurs variées', () => {
  let e = neuve();
  const journees = [['discussion', 'discussion'], ['jeu', 'jeu', 'jeu'], ['causerie', 'causerie', 'causerie'], ['respirer', 'veille'], ['carte', 'trouvaille'], ['recharge', 'reparation', 'reparation', 'douceur'], ['souvenir']];
  for (let j = 0; j < 28; j++) {
    e = V.visiter(e, debut + j * V.JOUR).etat;
    e = V.copier(e);
    for (const m of journees[Math.floor(j / 3) % journees.length]) V.vivre(e, m);
  }
  const sortes = new Set(e.plante.fleurs.map((f) => f.sorte));
  assert.ok(sortes.size >= 5, [...sortes].join());
  for (const f of e.plante.fleurs) assert.ok(f.de <= f.a && V.EMOTIONS.includes(f.emotion));
});

test('version 2 : une vraie partie de la 0.11 garde tout, et récupère ses graines en éclats', () => {
  const texte = readFileSync(new URL('partie-v1.json', import.meta.url), 'utf8');
  const { etat: e } = V.decoder(texte);
  assert.equal(e.version, V.VERSION);
  assert.equal(e.nom, 'Iota');
  // 200 éclats ; en pot : lanterne 50 et mousse 3 ; en réserve : deux étoiles à 60 et un trèfle à 5.
  assert.equal(e.eclats, 200 + 50 + 3 + 120 + 5);
  assert.deepEqual(e.nouveautes, { version: 2, rendus: 178 });
  assert.deepEqual(e.plante.herbier, { mousse: 3, cloche: 1 });
  assert.equal(e.emotions.calme, 61);
  assert.equal(e.emotions.curiosite, 47);
  assert.equal(e.jauges.lien, 33);
  assert.deepEqual(Object.keys(e.jauges).sort(), [...V.JAUGES].sort());
  assert.ok(e.trouvailles.objets.bouton && e.succes['defi-1'], 'rien de gagné ne se perd');
  for (const cle of ['xp', 'niveauVu', 'defi', 'etagere', 'melodie', 'jardin']) assert.ok(!(cle in e), cle);
  // Une seconde lecture ne rend pas deux fois.
  assert.deepEqual(V.depuisCode(V.versCode(e)).etat, e);
});

test('version 3 : la partie ne change pas, mais on lui dit une fois ce qui a bougé', () => {
  const e = reposee();
  e.arriveeFinie = true;
  e.formes = { actuelle: 'corolle', vues: { etincelle: 1, corolle: 2 }, le: 4, repere: null };
  const neuf = V.mettreANiveau({ ...V.copier(e), version: 2 });
  assert.deepEqual(neuf, { ...e, nouveautes: { version: 3 } });
  assert.deepEqual(V.mettreANiveau({ ...neuf, nouveautes: null }).nouveautes, null, 'une seule fois');
  assert.equal(V.mettreANiveau({ ...V.copier(e), arriveeFinie: false, version: 2 }).nouveautes, null, 'rien à dire à qui commence');
  const presence = JSON.parse(readFileSync(new URL('../data/presence.json', import.meta.url), 'utf8'));
  assert.ok(presence.nouveautes.versions.some((v) => v.version === V.VERSION));
});

test('version 2 : une partie très ancienne ou abîmée passe aussi', () => {
  for (const vieille of [{ version: 1 }, { version: 1, nom: 'Iota', jauges: { stabilite: null } }, { version: 1, jardin: { pots: [null, { graine: 'inconnue' }], reserve: null } }]) {
    const e = V.mettreANiveau(vieille);
    assert.ok(Number.isFinite(e.eclats) && V.EMOTIONS.every((m) => Number.isFinite(e.emotions[m])));
    assert.ok(V.motHumeur(e));
  }
});

test('arrivée : une réponse par jour, une semaine gardée, et elle remarque les jours lourds', () => {
  let m = {};
  assert.equal(V.arriveeDuJour(m, 10), null);
  for (let j = 1; j <= 12; j++) m = V.noterArrivee(m, j, j > 9 ? 'lourd' : 'leger');
  assert.equal(m.arrivees.length, 7);
  m = V.noterArrivee(m, 12, 'fond');
  assert.equal(V.arriveeDuJour(m, 12), 'fond');
  assert.equal(V.joursLourds(m, 12), 3);
  assert.equal(V.joursLourds(m, 40), 0);
  assert.equal(V.noterArrivee(m, 13, 'nimporte'), m);
  assert.equal(V.arriveeDuJour({ arrivees: 'abîmé' }, 3), null);
});

test('arrivée : un numéro de téléphone est vérifié', () => {
  assert.equal(V.numeroPropre('06 12 34 56 78'), '0612345678');
  assert.equal(V.numeroPropre('+33 (0)6.12.34.56.78'), '+33612345678');
  assert.equal(V.numeroPropre('maman'), null);
  assert.equal(V.numeroPropre(''), null);
});

test('ce qu’elle dit peut dépendre de ce qu’elle ressent et de la façon d’arriver', () => {
  const e = reposee();
  for (let i = 0; i < 3; i++) V.vivre(e, 'calin');
  const c = (arrive) => V.contexte(e, e.dernierCalcul, { arrive });
  assert.ok(V.verifie({ emotion: 'tendresse' }, c()));
  assert.ok(V.verifie({ emotionMin: { tendresse: 40 }, emotionMax: { malice: 40 } }, c()));
  assert.ok(V.verifie({ arrive: ['lourd', 'fond'] }, c('lourd')));
  assert.ok(!V.verifie({ arrive: ['lourd', 'fond'] }, c()));
  const semaine = (lourds) => V.contexte(e, e.dernierCalcul, { arrive: 'lourd', lourds });
  assert.ok(V.verifie({ lourdsMin: 3 }, semaine(3)));
  assert.ok(!V.verifie({ lourdsMin: 3 }, semaine(2)));
  assert.ok(!V.verifie({ lourdsMin: 1 }, c('lourd')), 'sans réponse connue, on ne suppose rien');
});

test('plante : elle se déplace dans la chambre, sans jamais sortir du sol ni se perdre', () => {
  const e = reposee();
  const { etat: pose, ok } = V.placerPlante(e, 0.4, 0.8);
  assert.ok(ok);
  assert.deepEqual(pose.plante.place, { x: 0.4, y: 0.8 });
  assert.notDeepEqual(e.plante.place, pose.plante.place, 'l’état d’avant n’est pas modifié');
  const loin = V.placerPlante(e, 9, -9).etat.plante.place;
  assert.ok(loin.x < 1 && loin.x > 0 && loin.y < 1 && loin.y > 0.5);
  assert.deepEqual(V.depuisCode(V.versCode(pose)).etat.plante.place, { x: 0.4, y: 0.8 });
  // Une partie d'avant, sans place connue : la plante est quand même quelque part.
  const ancienne = V.copier(e);
  delete ancienne.plante.place;
  assert.deepEqual(V.mettreANiveau(ancienne).plante.place, { x: 0.84, y: 0.7 });
});

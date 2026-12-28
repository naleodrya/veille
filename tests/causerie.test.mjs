// Causer et trouvailles : rien ne se répète trop vite, et rien ne pèse sur l'histoire.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CATEGORIES, composer, creerEtat, creerLecteur, mettreANiveau, ramasser, trouvailleEnVue, HEURE, JOUR } from '../core/index.js';

const lire = (chemin) => JSON.parse(readFileSync(new URL(`../data/${chemin}`, import.meta.url), 'utf8'));
const textes = Object.fromEntries(CATEGORIES.map((c) => [c.cle, lire(`causerie/${c.cle}.json`)]));
const catalogue = lire('trouvailles.json');
const debut = Date.UTC(2027, 0, 12, 10);
const neuve = () => Object.assign(creerEtat({ maintenant: debut, graine: 4 }), { arriveeFinie: true });

test('causer : tout passe avant que quelque chose revienne', () => {
  for (const cle of ['recits', 'questions', 'preferes', 'devinettes', 'blagues', 'vraifaux', 'aventures', 'mots']) {
    let e = neuve();
    const vus = [];
    for (let i = 0; i < textes[cle].length * 2; i++) {
      const r = composer(e, cle, textes);
      e = r.etat;
      vus.push(JSON.stringify(r.discussion.debut));
    }
    assert.equal(new Set(vus.slice(0, textes[cle].length)).size, textes[cle].length, cle);
    for (let i = 1; i < vus.length; i++) assert.notEqual(vus[i], vus[i - 1], `${cle} : deux fois de suite`);
  }
});

test('causer : chaque échange se lit, et ne touche ni au lien ni à l’histoire', () => {
  let e = neuve();
  const avant = JSON.stringify([e.jauges.lien, e.drapeaux, e.histoire, e.discussions, e.penchants, e.soins, e.eclats]);
  for (const { cle } of CATEGORIES) {
    for (let i = 0; i < 20; i++) {
      const r = composer(e, cle, textes);
      e = r.etat;
      const lecteur = creerLecteur(r.discussion, e, debut);
      let pas = lecteur.suivant();
      for (let n = 0; pas.type !== 'fin' && n < 30; n++) {
        if (pas.type === 'choix') lecteur.repondre(i % pas.options.length);
        pas = lecteur.suivant();
      }
      assert.equal(pas.type, 'fin', cle);
    }
  }
  assert.equal(JSON.stringify([e.jauges.lien, e.drapeaux, e.histoire, e.discussions, e.penchants, e.soins, e.eclats]), avant);
});

test('une ancienne partie reçoit la causerie et les trouvailles sans rien perdre', () => {
  const vieille = neuve();
  delete vieille.causerie;
  delete vieille.trouvailles;
  vieille.eclats = 77;
  const e = mettreANiveau(vieille);
  assert.deepEqual(e.causerie, { vus: {}, total: 0 });
  assert.deepEqual(e.trouvailles, { objets: {}, prochaine: 0, jour: 0, nombre: 0 });
  assert.equal(e.eclats, 77);
});

test('trouvailles : trois par jour au plus, espacées, et elles attendent', () => {
  let e = neuve();
  let t = debut;
  let n = 0;
  for (let i = 0; i < 32; i++) {
    const r = ramasser(e, t, catalogue);
    if (r.objet) {
      n += 1;
      assert.ok(!trouvailleEnVue(r.etat, t + HEURE), 'la suivante arrive trop tôt');
    }
    e = r.etat;
    t += HEURE / 2;
  }
  assert.equal(n, 3);
  assert.ok(trouvailleEnVue(e, t + 30 * JOUR), 'une absence ne fait rien perdre');
});

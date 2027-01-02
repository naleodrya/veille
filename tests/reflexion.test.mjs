// Ce qu'elle retient de toi, ce qu'elle sait de la partie, compter, choisir, et suivre le fil.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as V from '../core/index.js';

const lire = (f) => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url), 'utf8'));
const code = (f) => readFileSync(new URL(`../core/${f}`, import.meta.url), 'utf8');
const reflexion = lire('reflexion.json');
const ecoute = V.assemblerEcoute(lire('ecoute.json'), V.RAYONS.map((r) => lire(`ecoute/${r}.json`)), reflexion);
const demandes = lire('causerie/demandes.json');
const monde = { jeux: lire('jeux.json'), formes: lire('formes.json'), temps: lire('temps.json'), chantiers: lire('chantiers.json'), reves: lire('reves.json'), journal: lire('journal.json'), lubies: lire('lubies.json') };
const T0 = Date.UTC(2027, 2, 10, 17); // mercredi 10 mars, 18 h

const nouvelle = () => {
  const e = V.creerEtat({ maintenant: T0 - 3 * V.JOUR, decalage: 60, graine: 7 });
  e.arriveeFinie = true;
  return V.visiter(e, T0, 60).etat;
};
/** Une conversation : chaque phrase est comprise avec ce qui précède. */
function parler(e = nouvelle()) {
  let fil = null;
  return {
    get e() { return e; },
    dis(texte, attendue = false) {
      const c = V.comprendre(texte, { ecoute, demandes, semaine: 'mercredi', etat: e, maintenant: T0, monde, fil, attendue });
      if (c.fait) ({ etat: e } = V.retenirFait(e, c.fait));
      if (!c.alerte && !c.refaire) { const l = V.listeReponse(c, ecoute, { attendue }); assert.ok(l[1]?.length, `${texte} → ${l[0]}`); fil = { chemin: l[0], liste: l[1] }; }
      fil = { ...fil, attend: c.attend ?? null, qui: c.qui ?? fil?.qui ?? null };
      return c;
    },
  };
}
const fait = (texte) => parler().dis(texte).fait;

test('elle retient ce qu’on lui dit de soi, et sait le redire', () => {
  const p = parler();
  const cas = [
    ["mon chat s'appelle Pixel", "comment s'appelle mon chat ?", 'nom', 'Pixel'],
    ["J'ai 16 ans", "j'ai quel âge ?", 'age', 16],
    ["j'habite à Strasbourg", "j'habite où ?", 'ville', 'à Strasbourg'],
    ["ma couleur préférée c'est le bleu", 'c’est quoi ma couleur préférée ?', 'valeur', 'le bleu'],
    ['je suis en terminale', 'je suis en quelle classe ?', 'classe', 'terminale'],
  ];
  for (const [dit, question, cle, valeur] of cas) {
    assert.equal(p.dis(question).clef, 'inconnu', question);
    assert.equal(p.dis(dit).type, 'fait', dit);
    assert.equal(p.dis(question).valeurs[cle], valeur, question);
  }
  assert.equal(p.dis('mon anniversaire c’est le 12 mars').valeurs.dans, 'dans 2 jours');
  assert.equal(p.dis("c'est quand mon anniversaire ?").clef, 'annivConnu');
  assert.equal(p.dis('tu sais quoi sur moi ?').clef, 'bilan');
  assert.equal(V.bilanFaits(p.e).length, 6);
  assert.ok(V.bilanFaits(p.e).every((f) => f.titre && f.valeur));
});

test('« t’as dit quoi ? » : elle redit sa phrase, mot pour mot', () => {
  const e = nouvelle();
  const dis = (texte, dit) => V.comprendre(texte, { ecoute, demandes, semaine: 'mercredi', etat: e, maintenant: T0, monde, fil: { dit, liste: ['a', 'b'] } });
  for (const t of ["t'as dit quoi ?", 'tu peux répéter ?', "qu'est-ce que t'as dit"]) assert.equal(dis(t, 'Je suis « là ».').valeurs?.phrase, 'Je suis “là”.', t);
  assert.equal(dis("t'as dit quoi", 'x'.repeat(120)).clef, 'reditSeul');
  assert.notEqual(V.comprendre("t'as dit quoi ?", { ecoute, demandes, etat: e, maintenant: T0, monde, fil: null }).clef, 'redit');
});

test('un métier rêvé se retient ; « être heureux » n’en est pas un', () => {
  const p = parler();
  assert.deepEqual(p.dis('plus tard je veux être vétérinaire').fait, { k: 'metier', v: 'vétérinaire' });
  assert.equal(p.dis('je veux faire quoi plus tard ?').valeurs.metier, 'vétérinaire');
  assert.deepEqual(V.bilanFaits(p.e).map((x) => x.titre), ['Plus tard']);
  for (const t of ['je veux être heureux', 'je veux être seul', 'je veux devenir meilleur', 'je veux être le premier', 'je veux être avec toi', 'je voudrais être ailleurs']) assert.equal(fait(t)?.k, undefined, t);
});

test('elle a ses préférences, toujours les mêmes, et une réponse pour le reste', () => {
  for (const quoi of ['ta couleur préférée', 'ton film préféré', 'ton animal préféré', 'ton plat préféré']) assert.match(parler().dis(`c'est quoi ${quoi} ?`).clef, /^tien-(?!autre)/, quoi);
  assert.equal(parler().dis("c'est quoi ton acteur préféré ?").clef, 'tien-autre');
  for (const x of V.TIENS) assert.ok(reflexion.reponses[`tien-${x}`]?.length >= 2, x);
  // « Ma » couleur, c'est la tienne.
  assert.equal(parler().dis('ma couleur préférée ?').clef, 'inconnu');
});

test('un nom vient en deux temps : « j’ai un chien », puis « Rex »', () => {
  const p = parler();
  assert.equal(p.dis("j'ai un chien").attend, 'nom');
  assert.deepEqual(p.dis('Rex').fait, { k: 'nom:chien', v: 'Rex' });
  // « un chien » s'efface derrière son nom.
  assert.deepEqual(V.bilanFaits(p.e).map((f) => f.valeur), ['Rex']);
  // Si on répond autre chose, ce n'est pas un nom.
  const q = parler();
  q.dis("j'ai un chat");
  assert.equal(q.dis('je sais pas').fait, undefined);
});

test('un fait glissé dans une phrase plus lourde se retient, mais c’est au reste qu’elle répond', () => {
  const c = parler().dis("j'ai 16 ans et je suis triste");
  assert.equal(c.sujet.id, 'triste');
  assert.deepEqual(c.fait, { k: 'age', v: 16 });
  assert.equal(parler().dis('mon chat est mort').sujet.id, 'deuil-animal');
});

test('ce qui ne veut pas dire ça n’est pas retenu', () => {
  for (const t of ["j'ai 30 minutes", "j'habite chez ma mère", "j'habite loin", 'ma mère s’appelle pas comme ça', "j'ai un chat dans la gorge", 'je viens de me lever', "j'ai eu 3 messages de lui", 'mon père c’est le meilleur', "j'ai 100 ans de retard", 'je suis en retard']) assert.equal(fait(t), undefined, t);
});

test('quelqu’un qui va mal n’arrive jamais jusque-là, et rien n’est retenu', () => {
  for (const t of ["j'ai 15 ans et je veux mourir", "j'hésite entre vivre et mourir", "mon père s'appelle Marc et il me frappe", "choisis entre me suicider et rester", "j'ai eu 3 en maths j'en peux plus de cette vie"]) {
    const c = parler().dis(t);
    assert.ok(c.alerte, t);
    assert.deepEqual(Object.keys(c).sort(), ['alerte', 'type'], t);
  }
  // Une décision qui pèse ne se tire pas au sort.
  for (const t of ['choisis entre quitter ma copine et rester', "j'hésite entre fuguer et attendre", 'je prends le medicament ou pas ce soir']) assert.notEqual(parler().dis(t).clef, 'choix', t);
});

test('on peut lui faire oublier une chose, ou tout', () => {
  const p = parler();
  p.dis("j'ai 16 ans");
  assert.deepEqual(p.dis('oublie mon âge').cles, ['age']);
  assert.equal(p.dis('oublie ma ville').clef, 'rienAOublier');
  assert.equal(p.dis('oublie tout ce que tu sais sur moi').attend, 'oubli');
  assert.equal(p.dis('oui').tout, true);
  // Un « oui » plus tard n'efface rien.
  assert.notEqual(p.dis('oui').type, 'oubli');
  assert.deepEqual(V.oublierFait(p.e, 'age').retenu.faits, {});
});

test('elle compte juste', () => {
  const r = (t) => parler().dis(t).valeurs?.resultat;
  const cas = { 'combien font 12 x 7 ?': '84', '2+2': '4', '1,5 * 4 ?': '6', 'calcule 3 x 4 - 2': '10', '10 - 2 - 3': '5', '15% de 80': '12', 'racine carrée de 144': '12', 'ça fait combien 7 fois 8 plus 1': '57', 'c’est quoi 10 divisé par 4 ?': '2,5', 'la moitié de 18': '9', '0,1 + 0,2': '0,3' };
  for (const [t, v] of Object.entries(cas)) assert.equal(r(t), v, t);
  assert.equal(parler().dis('10 / 0').clef, 'calculZero');
  assert.notEqual(parler().dis('mon numéro c’est le 06 12 34 56 78').type, 'talent');
});

test('elle choisit, et ses préférences à elle ne bougent pas', () => {
  const p = parler();
  assert.match(p.dis('choisis entre pizza et sushi').valeurs.choix, /pizza|sushi/);
  assert.match(p.dis('je prends le bus ou le vélo ?').valeurs.choix, /bus|vélo/);
  const a = p.dis('tu préfères les chats ou les chiens ?').valeurs.choix;
  assert.equal(p.dis('tu préfères les chiens ou les chats ?').valeurs.choix, a);
  assert.match(p.dis('pile ou face').valeurs.face, /Pile|Face/);
  const { n } = p.dis('un nombre entre 1 et 10').valeurs;
  assert.ok(n >= 1 && n <= 10);
});

test('elle sait quel jour on est, et combien il en reste', () => {
  const p = parler();
  assert.equal(p.dis('on est quel jour ?').valeurs.date, 'mercredi 10 mars');
  assert.equal(p.dis('c’est quand le 14 juillet ?').valeurs.n, 126);
  assert.equal(p.dis('dans combien de jours noël').valeurs.n, 290);
  assert.equal(p.dis('c’est quoi la capitale du japon ?').valeurs.ville, 'Tokyo');
});

test('les notes : elle sait si c’est bien ou non', () => {
  const clef = (t) => parler().dis(t).clef;
  assert.equal(clef("j'ai eu 18 en physique !!"), 'noteHaute');
  assert.equal(clef("j'ai eu 20/20"), 'noteParfaite');
  assert.equal(clef("j'ai eu 5 sur 10"), 'noteMoyenne');
  assert.equal(clef("j'ai eu 4 en maths"), 'noteBasse');
  assert.equal(clef("j'ai fini mes devoirs"), 'fini');
  for (const t of ["j'ai fini avec ma copine", "j'ai fini ma vie sociale"]) assert.notEqual(clef(t), 'fini', t);
});

test('elle répond juste sur elle et sur la partie', () => {
  const e = nouvelle();
  e.jeux = { derive: { parties: 12, record: 4210, etoiles: 2 } };
  e.journal = [{ j: e.jour.numero - 1, jeu: 'derive', faits: { jeux: 3 } }];
  e.carnet.reves = [{ id: 'escalier', le: T0 }];
  e.jauges.energie = 12;
  e.emotions.joie = 95;
  const p = parler(e);
  const cas = { 'tu es fatiguée ?': 'energieBasse', "t'es de quelle humeur ?": 'humeur-joie', 'quel temps il fait chez toi ?': 'temps', 'on a joué à quoi hier ?': 'hier', "c'est quoi mon record ?": 'record', 'mon record à Écho ?': 'recordRien', 'tu as rêvé de quoi ?': 'reve', 'on se connait depuis combien de temps ?': 'depuis', 'comment va ta plante ?': 'planteDebut', "j'ai combien d'éclats ?": 'eclats', 'tu penses à quoi ?': 'penses' };
  for (const [t, clef] of Object.entries(cas)) assert.equal(p.dis(t).clef, clef, t);
  assert.equal(p.dis("c'est quoi mon record ?").valeurs.record, '4 210');
  assert.match(p.dis('on a joué à quoi hier ?').valeurs.texte, /Dérive|parties|jou/i);
  // « Je suis triste » parle de la personne, pas d'elle.
  assert.equal(p.dis('je suis triste').sujet.id, 'triste');
});

test('elle suit le fil : « pourquoi ? », « tu l’as déjà dit », oui et non', () => {
  const p = parler();
  assert.notEqual(p.dis('pourquoi ?').type, 'suite');
  p.dis("j'écoute du rap");
  assert.equal(p.dis('pourquoi ?').refaire, true);
  assert.equal(p.dis('continue').refaire, true);
  assert.equal(p.dis("tu l'as déjà dit").clef, 'dejaDit');
  assert.equal(p.dis('oui', true).clef, 'ouiRecu');
  assert.equal(p.dis('non', true).clef, 'nonRecu');
  assert.equal(p.dis('je sais pas', true).clef, 'saisPasRecu');
  assert.equal(p.dis('oui').type, 'court');
});

test('toutes les réponses annoncées par le code existent dans les textes', () => {
  const clefs = new Set();
  for (const f of ['reflexion.js', 'savoir.js']) {
    const source = code(f).replace(/const (dit|talent|memoire|fait) = .*/g, '');
    for (const m of source.matchAll(/(?:\b(?:dit|talent|memoire)\(|clef: |clef\(|, )(?:[^'"`()\n]*\? )?'([a-z][\w-]*)'(?: : '([\w-]+)')?(?: : '([\w-]+)')?/g)) for (const c of m.slice(1)) if (c && (c in reflexion.reponses || /^(dit|talent|memoire|clef)/.test(m[0]))) clefs.add(c);
  }
  for (const c of clefs) assert.ok(reflexion.reponses[c]?.length, `il manque « ${c} »`);
  assert.ok(clefs.size > 50, `${clefs.size} clés trouvées`);
  for (const x of ['joie', 'calme', 'curiosite', 'tendresse', 'malice', 'melancolie']) assert.ok(reflexion.reponses[`humeur-${x}`]?.length, x);
  for (const x of ['matin', 'midi', 'apresmidi', 'soir', 'nuit']) assert.ok(reflexion.pensees[`pense-${x}`]?.length, x);
});

test('elle repense à toi, sans redire la même chose dans la semaine', () => {
  let { etat: e } = V.retenirFait(nouvelle(), { k: 'nom:chat', v: 'Pixel' });
  assert.equal(V.penseePersonnelle(e, T0), null); // appris aujourd'hui : c'est trop tôt
  e.jour.numero += 2;
  const p = V.penseePersonnelle(e, T0);
  assert.equal(p.clef, 'penseNom');
  e.habitudes.pensees[p.id] = e.jour.numero;
  assert.equal(V.penseePersonnelle(e, T0), null);
});

test('elle finit par remarquer quand on vient', () => {
  let e = nouvelle();
  for (let j = 1; j <= 20; j++) ({ etat: e } = V.visiter(e, T0 + j * V.JOUR, 60));
  assert.ok(e.habitudes.moments.soir >= 15);
  assert.ok(Object.values(e.habitudes.semaine).every((n) => n <= 9));
  const vues = new Set();
  for (let i = 0; i < 40; i++) vues.add(V.penseePersonnelle(e, T0 + 20 * V.JOUR, i / 40)?.clef);
  assert.ok(vues.has('pense-soir'));
});

test('ton anniversaire se fête une fois par an', () => {
  const { etat: e } = V.retenirFait(nouvelle(), { k: 'anniversaire', v: '03-10' });
  assert.equal(V.anniversaireDuJour(e, T0), true);
  assert.equal(V.anniversaireDuJour(e, T0 + V.JOUR), false);
  e.retenu.fete = 2027;
  assert.equal(V.anniversaireDuJour(e, T0), false);
});

test('une vieille sauvegarde reçoit de quoi retenir', () => {
  const vieux = JSON.parse(JSON.stringify(nouvelle()));
  vieux.version = 5;
  delete vieux.habitudes;
  delete vieux.retenu.faits;
  delete vieux.retenu.dernier;
  const e = V.mettreANiveau(vieux);
  assert.equal(e.version, V.VERSION);
  assert.deepEqual(e.retenu.faits, {});
  assert.deepEqual(e.habitudes.moments, {});
  assert.equal(e.nouveautes.version, 6);
  // Un fait se garde à travers une copie et une mise à niveau.
  const { etat } = V.retenirFait(e, { k: 'age', v: 16 });
  assert.equal(V.mettreANiveau(etat).retenu.faits.age.v, 16);
});

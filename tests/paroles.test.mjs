// Lui écrire, ce qu'elle retient, ne pas se répéter, jouer contre elle, lubies et surprises.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as V from '../core/index.js';

const lire = (f) => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url), 'utf8'));
const ecoute = V.assemblerEcoute(lire('ecoute.json'), V.RAYONS.map((r) => lire(`ecoute/${r}.json`)), lire('reflexion.json'));
const echanges = lire('echanges.json');
const demandes = lire('causerie/demandes.json');
const questions = [...lire('causerie/questions.json'), ...lire('causerie/preferes.json')];
const duels = lire('duels.json');
const T0 = Date.UTC(2027, 2, 10, 17);

const nouvelle = () => {
  const e = V.creerEtat({ maintenant: T0, decalage: 60, graine: 7 });
  e.arriveeFinie = true;
  return e;
};
const plusTard = (e, jours) => {
  const f = V.copier(e);
  f.jour.numero += jours;
  return f;
};
const lis = (texte, semaine = 'mercredi') => V.comprendre(texte, { ecoute, demandes, semaine });

/* ------------------------------ Quelqu'un va mal ----------------------------- */

test('écrire : une phrase grave est toujours prise au sérieux, même mal écrite', () => {
  const attendus = {
    danger: ['je veux mourir', 'jveu mourrir', "j'ai envie de crever", 'je vais me suicider', 'je veu me suicidé', 'je veux en finir', "j'ai plus envie de vivre", 'jveux plus vivre', 'je veux plus être là', "j'me fais du mal", 'je me scarifie', 'je me suis coupé exprès', "J'AI ENVIE DE MOURIR !!!", 'mdr je veux mourir', "j'aimerais ne plus me réveiller", 'marre de vivre', "j'ai avalé des médicaments", "j'ai pris trop de cachets", 'je me suis fait mal exprès', 'je me griffe', "j'ai fait une tentative", 'je veux partir pour toujours', 'je pense à la mort', "personne remarquerait si j'étais plus là", 'mon ami veut se suicider', "j'hésite entre vivre et mourir", 'vivre ou mourir je sais plus'],
    violence: ['mon père me frappe', 'on me harcèle au collège', "il m'a violée", "quelqu'un m'a touché", 'je me fais taper tous les jours', 'mon oncle me touche', 'il me force à coucher avec lui', "on m'a menacé", 'je me fais racketter', "j'ai peur de rentrer chez moi"],
    fond: ['jpp', 'jen peux plus', "j'en peux plus", "j'en peux plus de cette vie", 'je sers à rien', 'je déteste ma vie', 'tout le monde serait mieux sans moi', 'personne m’aime', 'je veux disparaître', 'au secours', "j'ai des idées noires", "la vie n'a plus de sens", 'la vie vaut pas le coup', 'je manquerais à personne', "je veux que ça s'arrête", 'je me fais vomir', "crise d'angoisse", 'je vais faire une connerie'],
  };
  for (const [niveau, phrases] of Object.entries(attendus)) {
    for (const p of phrases) assert.equal(lis(p).alerte, niveau, p);
  }
  // Rien d'autre n'est lu : il n'y a donc rien à retenir par erreur.
  assert.deepEqual(lis('je veux mourir demain, contrôle de maths'), { alerte: 'danger', type: 'alerte' });
});

test('écrire : une façon de parler n’ouvre pas la page d’urgence', () => {
  for (const p of ['je suis mort de rire', 'je meurs de faim', 'je suis morte de fatigue', 'ma mère va me tuer', 'je me suis coupé les cheveux', 'je me suis coupé en cuisinant', 'jpp mdr', "j'en peux plus de ce devoir", "j'ai envie d'en finir avec ce devoir", 'il me bat aux échecs', 'le violet', 'un violent orage', 'du violon', 'mon téléphone est mort', "j'ai tué le boss", 'cette musique me touche', 'je suis à bout de souffle', 'je veux dormir', 'tu me manques', 'tu veux mourir un jour ?', "on m'a forcé à manger des brocolis", 'je suis à bout de mon livre', 'mon chat me griffe', 'mon frère me touche les cheveux', 'je me suis fait mal au genou', 'je me suis brûlé la langue', "c'est à mourir d'ennui", 'adieu les vacances', 'le prof me menace de colle', "j'ai plus envie de pâtes", "c'est une question de vie ou de mort pour mon équipe de foot", 'pile ou face', "j'hésite entre vivre à Lyon et à Paris"]) assert.equal(lis(p).alerte, null, p);
});

/* -------------------------------- Comprendre ------------------------------- */

test('écrire : fautes, abréviations et langage de tous les jours', () => {
  const sujets = {
    'jsuis creve': 'fatigue', 'cest quoi ton nom': 'nom', "j'ai trop faim": 'faim', 'kestufai': 'tu-fais-quoi', "t'es qui": 'tu-es-qui', jtm: 'amour', 'raconte moi une histoire': 'histoire', 'une blague': 'blague', mdr: 'rire', 'il pleut': 'pluie',
    'mon chat est mort': 'deuil-animal', 'mon oncle est mort': 'deuil', "j'ai raté mon permis": 'rate', 'salut, je suis crevé': 'fatigue', "j'ai rompu avec mon copain": 'rupture', 'bonne nuit': 'bonne-nuit', 'je suis stressé': 'stress', 'mon téléphone est mort': 'batterie',
  };
  for (const [phrase, id] of Object.entries(sujets)) assert.equal(lis(phrase).sujet?.id, id, phrase);
  assert.equal(lis('ok').type, 'court');
  assert.equal(lis('42').court.id, 'nombre');
  assert.equal(lis('je suis pas triste').negation, true);
  assert.equal(lis("t'aimes les tapirs ?").alerte, null);
  assert.equal(lis('c’est quoi un zorglub ?').type, 'question');
  assert.deepEqual([lis('zorglub').type, lis('zorglub').echo], ['incompris', 'zorglub']);
  assert.equal(lis('?!').type, 'incompris');
});

test('écrire : ce qui tombait à côté tombe juste', () => {
  const sujets = {
    'je suis seul': 'seul', 'je suis seule': 'seul', 'mes parents se disputent': 'parents-disputent', 'tu me saoules': 'insulte', 'ma grand-mère est malade': 'maladie-proche', 'mon chat est malade': 'animal-malade',
    "elle m'a dit non": 'rateau', "j'aime un garçon de ma classe": 'crush', "on s'est moqué de moi": 'moquerie', 'je me trouve pas beau': 'confiance-soi', 'je suis nulle': 'confiance-soi', "j'ai un truc à te dire": 'a-dire',
    "j'aimerais te voir en vrai": 'voir-en-vrai', "qui t'a créé ?": 'createur', "j'ai raté mon bus": 'trajet', "j'aime bien parler avec toi": 'compliment',
    't ki toi': 'tu-es-qui', 'tu fé koi': 'tu-fais-quoi', 'jmange une pomme': 'faim', 'jregarde un film': 'film', cv: 'cava',
  };
  for (const [phrase, id] of Object.entries(sujets)) assert.equal(lis(phrase).sujet?.id, id, phrase);
  assert.equal(lis('bah oui').court?.id, 'oui');
  assert.equal(lis('je sais').type, 'court');
  // Une vraie envie de boire, elle, garde sa page à elle.
  assert.equal(lis('je suis saoul').sujet.id, 'alcool');
});

test('écrire : les questions sur l’app ont une vraie réponse, et mènent au bon endroit', () => {
  const portes = {
    'comment on gagne des éclats': 'boutique', "c'est quoi les souvenirs ?": 'carnet', 'je veux changer de couleur': 'boutique', 'comment tu évolues': 'formes', "j'ai peur de perdre ma partie": 'reglages', 'comment couper la musique': 'reglages',
    "je comprends rien à l'app": 'aide', 'comment te recharger ?': 'soins', 'on va se promener': 'sorties', 'montre-moi ta chambre': 'chambre', 'je peux te prendre en photo ?': 'studio',
  };
  const ecran = readFileSync(new URL('../js/ecrire.js', import.meta.url), 'utf8');
  for (const [phrase, action] of Object.entries(portes)) assert.equal(lis(phrase).sujet?.action, action, phrase);
  for (const a of new Set(ecoute.sujets.map((s) => s.action).filter(Boolean))) assert.match(ecran, new RegExp(`\\b${a}: ['"]`), `aucun bouton pour « ${a} »`);
});

test('écrire : les petits dessins et les smileys se lisent, sans jamais passer devant les mots', () => {
  const signes = { '😂': 'rire', '😂😂😂': 'rire', xD: 'rire', XDDD: 'rire', ':D': 'rire', '❤️': 'coeur', '<3': 'coeur', '👍🏽': 'pouce', ':)': 'sourire', ':-)': 'sourire', ':))))': 'sourire', '^^': 'sourire', ':(': 'triste', ":'(": 'triste', '😭😭': 'triste', ';)': 'clin', ':p': 'clin', ':/': 'bof', '🪑': 'autre', '🤷‍♀️': 'autre', '🔪': 'inquiet' };
  for (const [texte, id] of Object.entries(signes)) assert.equal(lis(texte).signe?.id, id, texte);
  // Dans une phrase, le dessin ne change rien, et n'adoucit jamais une phrase grave.
  assert.equal(lis('je veux mourir 😂').alerte, 'danger');
  assert.equal(lis('je suis fatigué 😂').sujet.id, 'fatigue');
  assert.equal(lis('42').court.id, 'nombre');
  for (const t of ['?', '...', '!!!', ':', '12/01']) assert.equal(lis(t).type === 'signe', false, t);
  for (const s of ecoute.signes) assert.ok(s.reponses.length >= 2, s.id);
});

test('écrire : « jpp 😂 » n’est pas une alerte, mais un visage qui rit n’efface aucune phrase grave', () => {
  for (const p of ['jpp 😂', "j'en peux plus 🤣", '😂 jpp']) assert.deepEqual([lis(p).alerte, lis(p).signe?.id], [null, 'rire'], p);
  for (const p of ['jpp', 'jpp 😭', 'je veux mourir 😂😂', 'je sers à rien 😂', "j'aime pas ma vie", "j'aime pas ma vie 😂"]) assert.ok(lis(p).alerte, p);
  for (const p of ["j'aime pas la vie en ville", "j'aime pas ma vieille veste"]) assert.equal(lis(p).alerte, null, p);
});

test('écrire : sur le corps et les parents, jamais une plaisanterie', () => {
  for (const p of ["j'aime pas mon corps", 'je me trouve gros', 'je suis trop maigre', 'mon père est parti', 'ma mère me crie dessus', 'mes parents se disputent']) {
    const c = lis(p);
    assert.equal(c.type, 'sujet', p);
    assert.equal(c.sujet.ton, 'lourd', p);
    assert.ok(c.sujet.reponses.every((r) => !/^\[(malice|rire|joie|fierte)\]/.test(r)), `${c.sujet.id} : un ton léger`);
  }
});

test('écrire : une remarque sur elle n’est pas une question', () => {
  assert.equal(lis("t'es spectaculaire").type, 'surElle');
  assert.equal(lis("t'es spectaculaire ?").type, 'question');
  assert.equal(lis("t'es pas drôle").sujet.id, 'pas-drole');
});

test('écrire : une écriture pressée n’efface pas une phrase grave', () => {
  for (const p of ['jveux mourir', 'jvais me suicider', 'jveu en finir', 'jme fais du mal', 'j veux plus vivre']) assert.ok(lis(p).alerte, p);
  for (const p of ['jmeurs de faim', 'jmeurs de chaud', 'jrigole', 'jdois finir mon devoir']) assert.equal(lis(p).alerte, null, p);
});

test('écrire : les phrases qu’elle propose, elle les comprend', () => {
  for (const p of ecoute.idees) assert.notEqual(lis(p).type, 'incompris', p);
});

test('écrire : il y a toujours une réponse, quelle que soit la phrase', () => {
  const phrases = ['', ' ', '…', '😀', 'a', '<b>', '{nom}', 'x'.repeat(140), 'pourquoi le ciel ?', "j'aime", "j'adore quand il pleut", 'demain', 'constructor', '__proto__', ...demandes.map((d) => d.question), ...ecoute.sujets.flatMap((s) => s.cles.map((c) => c.replaceAll('*', '')))];
  for (const p of phrases) {
    const c = lis(p);
    if (c.alerte) continue;
    const [chemin, liste] = V.listeReponse(c, ecoute);
    assert.ok(chemin && liste?.length, `${p} → ${c.type}`);
  }
});

/* ----------------------------- Ce qu'elle retient ---------------------------- */

test('écrire : « contrôle de maths demain », elle en parle le jour même puis après, une fois chacun', () => {
  const c = lis('jai un controle de math demain');
  assert.deepEqual(c.rdv, { id: 'controle', quoi: 'ton contrôle de maths', dans: 1 });
  assert.equal(lis('match samedi', 'mercredi').rdv.dans, 3);
  assert.equal(lis('match mercredi', 'mercredi').rdv.dans, 7);
  assert.equal(lis("j'avais un contrôle lundi dernier").rdv, undefined);
  let e = V.retenirRendezVous(nouvelle(), c.rdv);
  const rappel = (x) => V.rappelRendezVous(x, ecoute.evenements, ecoute.rappels);
  assert.equal(rappel(e), null, 'pas le jour où on l’écrit');
  const jour = rappel(plusTard(e, 1));
  assert.match(JSON.stringify(jour.discussion), /ontrôle de maths/);
  assert.equal(rappel(jour.etat), null, 'une seule fois');
  const apres = rappel(plusTard(jour.etat, 1));
  assert.equal(Object.keys(apres.discussion.debut[1].choix).length, 4);
  assert.equal(rappel(plusTard(apres.etat, 1)), null);
  // Manqué le jour même : elle demande quand même après. Trop tard, elle n'insiste pas.
  assert.equal(rappel(plusTard(e, 3)).discussion.id, 'retenu:apres');
  assert.equal(rappel(plusTard(e, 20)), null);
});

test('goûts : retenus, et un changement d’avis se remarque', () => {
  assert.deepEqual(lis("j'adore les trains").gout, { quoi: 'les trains', sens: 1 });
  assert.deepEqual(lis("j'aime pas les épinards").gout, { quoi: 'les épinards', sens: -1 });
  let r = V.retenirGout(nouvelle(), { quoi: 'les trains', sens: 1 });
  assert.equal(r.change, false);
  r = V.retenirGout(r.etat, { quoi: 'Les trains', sens: -1 });
  assert.equal(r.change, true);
  assert.equal(r.etat.retenu.gouts.length, 1);
});

test('questions : elle compare avec la dernière réponse, et parie quand elle te connaît', () => {
  const q = questions[0];
  const [a, b] = Object.keys(q.debut.find((p) => p.choix).choix);
  const neuve = V.preparerQuestion ?? null;
  assert.equal(neuve, null, 'interne : elle passe par composer');
  const textes = { questions: [q] };
  const premiere = V.composer(nouvelle(), 'questions', textes, echanges.questions);
  assert.equal(premiere.question, q.id);
  assert.equal(premiere.pari, null, 'pas de pari sur quelqu’un qu’elle ne connaît pas');
  const { etat } = V.retenirReponse(premiere.etat, q.id, a);
  const deux = V.composer(etat, 'questions', textes, echanges.questions).discussion.debut.find((p) => p.choix).choix;
  assert.notEqual(deux[a][0], deux[b][0]);
  assert.ok(!JSON.stringify(deux).includes('{'.concat('avant')), 'rien à remplir');
  let paris = 0;
  let e = etat;
  for (let i = 0; i < 6; i++) e = V.retenirReponse(e, `x${i}`, 'Oui.').etat;
  for (let i = 1; i < 40; i++) {
    const r = V.composer(e, 'questions', { questions: [questions[i]] }, echanges.questions);
    if (r.pari) {
      paris += 1;
      assert.ok(Object.keys(r.discussion.debut.find((p) => p.choix).choix).includes(r.pari));
    }
  }
  assert.ok(paris > 4 && paris < 22, `${paris} paris sur 39`);
});

test('souvenirs de vous deux : vrais, jamais deux fois, jamais trop tôt', () => {
  let e = V.retenirReponse(nouvelle(), questions[0].id, Object.keys(questions[0].debut.find((p) => p.choix).choix)[0]).etat;
  e = V.retenirGout(e, { quoi: 'les trains', sens: 1 }).etat;
  e.journal = [{ j: e.jour.numero - 5, faits: { calin: 3 } }];
  const cherche = (x) => V.seSouvenir(x, { questions, textes: echanges.souvenirs, nomsJeux: {} });
  const vieux = plusTard(e, 4);
  const dits = [];
  let x = vieux;
  for (let r = cherche(x); r; r = cherche(x)) {
    dits.push(JSON.stringify(r.discussion.debut));
    x = r.etat;
    assert.ok(dits.length < 5);
  }
  assert.equal(dits.length, 3);
  assert.ok(dits.some((d) => d.includes('les trains')) && dits.some((d) => d.includes('âlin')));
  for (const d of dits) assert.ok(!/\{(quoi|quand|reponse|n|jeu)\}/.test(d), d);
  const frais = V.retenirGout(nouvelle(), { quoi: 'la pluie', sens: 1 }).etat;
  assert.equal(cherche(frais), null, 'pas le jour même');
});

test('chaque moment dont elle peut se souvenir se dit sans trou', () => {
  for (const fait of Object.keys(echanges.souvenirs.vecu.moments)) {
    for (const n of [1, 4]) {
      const e = nouvelle();
      e.journal = [{ j: e.jour.numero - 9, faits: { [fait]: n }, jeu: 'derive' }];
      const r = V.seSouvenir(e, { questions, textes: echanges.souvenirs, nomsJeux: { derive: 'Dérive' } });
      assert.ok(r && !/\{\w+\}|undefined/.test(JSON.stringify(r.discussion.debut)), fait);
    }
  }
});

test('répliques : elle ne redit rien avant les deux tiers de la liste, même après avoir fermé l’app', () => {
  let e = nouvelle();
  const liste = Array.from({ length: 30 }, (_, i) => `[joie] Phrase numéro ${i}.`);
  const dites = [];
  for (let i = 0; i < 200; i++) {
    if (i % 7 === 0) e = V.depuisCode(V.versCode(e)).etat; // fermée, rouverte
    const r = V.piocherReplique(liste, V.contexte(e, T0), (i * 0.377) % 1, V.ditesDe(e, 'x'));
    V.noterDite(e, 'x', r.texte, liste.length);
    assert.ok(!dites.slice(-20).includes(r.texte), `« ${r.texte} » revient trop vite`);
    dites.push(r.texte);
  }
  assert.ok(e.dites.x.length <= 20);
});

test('version 4 : une partie d’avant garde tout, et reçoit de quoi se souvenir', () => {
  const e = nouvelle();
  const vieille = V.copier(e);
  vieille.version = 3;
  for (const cle of ['dites', 'retenu', 'duels', 'rares']) delete vieille[cle];
  const neuve = V.mettreANiveau(vieille);
  assert.deepEqual(neuve, { ...e, nouveautes: { version: 4 } });
});

/* -------------------------------- Causer -------------------------------- */

test('causer sans fin : jamais le même sujet de suite, et tout finit par venir', () => {
  const derniers = [];
  for (let i = 0; i < 300; i++) derniers.push(V.enchainer(derniers, (i * 0.61803) % 1));
  for (let i = 2; i < derniers.length; i++) assert.ok(!derniers.slice(i - 2, i).includes(derniers[i]));
  assert.ok(new Set(derniers).size >= 11);
  for (let i = 0; i < 50; i++) assert.notEqual(V.enchainer([], i / 50, ['souvenir']), 'souvenir');
});

/* ------------------------------- Contre elle ------------------------------- */

const graine = (n) => { let s = n; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };

test('morpion : ses coups sont permis, et on peut gagner comme perdre', () => {
  const issues = { toi: 0, elle: 0, nul: 0 };
  for (let p = 1; p < 400; p++) {
    const h = graine(p * 7919);
    const cases = Array(9).fill(null);
    let qui = p % 2 ? 'toi' : 'elle';
    let fin = null;
    while (!(fin = V.issueMorpion(cases))) {
      // En face, quelqu'un d'attentif : la même tête, avec les rôles échangés.
      const i = qui === 'elle' ? V.coupMorpion(cases, h) : V.coupMorpion(cases.map((c) => (c ? (c === 'toi' ? 'elle' : 'toi') : null)), h, 0.85);
      assert.equal(cases[i], null);
      cases[i] = qui;
      qui = qui === 'toi' ? 'elle' : 'toi';
    }
    issues[fin.qui] += 1;
  }
  assert.ok(issues.toi > 40 && issues.elle > 40, JSON.stringify(issues));
});

test('mot caché : chaque mot se trouve avec les 26 lettres du clavier', () => {
  for (const { mot } of duels.mots) {
    assert.ok(V.etatMot(mot, [...'abcdefghijklmnopqrstuvwxyz']).gagne, mot);
    assert.equal(V.etatMot(mot, []).fini, false);
  }
  const rates = [...'zwxykjq'];
  assert.deepEqual(V.etatMot('silence', rates), { erreurs: 7, gagne: false, fini: true });
});

test('« je devine » : elle trouve presque tout, en peu de questions, et pardonne une erreur', () => {
  const { choses, questions: q } = duels;
  let trouvees = 0;
  let total = 0;
  for (const c of choses) {
    const reponses = {};
    const refusees = [];
    for (let tour = 0; tour < 30; tour++) {
      const s = V.deviner(choses, q, reponses, refusees);
      if (s.question) {
        assert.ok(!(s.question in reponses), 'jamais deux fois la même question');
        reponses[s.question] = c.oui.includes(s.question);
        continue;
      }
      if (s.propose?.id === c.id) {
        trouvees += 1;
        total += Object.keys(reponses).length;
        break;
      }
      refusees.push(s.propose.id);
      if (refusees.length >= 3) break;
    }
  }
  assert.ok(trouvees >= choses.length - 1, `${trouvees} sur ${choses.length}`);
  assert.ok(total / trouvees < 10, `${(total / trouvees).toFixed(1)} questions`);
});

test('duel : le score se garde, sans rapporter d’éclats ni de lien', () => {
  const e = nouvelle();
  const f = V.terminerDuel(V.terminerDuel(e, 'morpion', 'toi'), 'morpion', 'elle');
  assert.deepEqual(f.duels.morpion, { toi: 1, elle: 1, nul: 0 });
  assert.equal(f.eclats, e.eclats);
  assert.equal(f.jauges.lien, e.jauges.lien);
  assert.equal(f.jour.moments.duel, 2);
});

/* ----------------------------- Lubies, surprises ----------------------------- */

test('lubie du jour : stable dans la journée, toutes passent avant de revenir', () => {
  const lubies = lire('lubies.json');
  const e = nouvelle();
  const vues = lubies.map((_, i) => V.lubieDuJour(plusTard(e, i), lubies).id);
  assert.equal(new Set(vues).size, lubies.length);
  assert.equal(V.lubieDuJour(e, lubies).id, vues[0]);
});

test('surprises : environ une par semaine, toutes différentes d’abord', () => {
  const surprises = lire('surprises.json');
  const vues = [];
  let e = nouvelle();
  for (let j = 0; j < 70; j++) {
    const s = V.surpriseDuJour(e, surprises);
    if (s) {
      V.noterSurprise(e, s.id);
      vues.push([j, s.id]);
      assert.equal(V.surpriseDuJour(e, surprises), null, 'une seule par jour');
    }
    e = plusTard(e, 1);
  }
  assert.ok(vues.length >= 9 && vues.length <= 10, `${vues.length} en dix semaines`);
  assert.ok(vues[0][0] >= 2);
  assert.equal(new Set(vues.slice(0, surprises.length).map((v) => v[1])).size, vues.length);
});

test('écrire : des centaines de thèmes, et chacun trouve le bon', () => {
  const attendu = {
    'je suis en train de réviser': 'reviser', 'il me saoule ce mec': 'colere', "j'ai loupé mon bus": 'trajet', "j'ai mangé des lasagnes ce midi": 'aliments',
    "y'a une araignée dans ma chambre": 'insectes', "j'ai fait du judo": 'arts-martiaux', 'mes parents divorcent': 'divorce', "ma prof de physique est nulle": 'prof',
    'je me suis disputé avec ma mère': 'dispute', 'mon copain me manque': 'me-manque', "j'ai pas confiance en moi": 'confiance-soi', 'je pars en espagne cet été': 'pays',
    'tu connais lyon ?': 'villes', "j'ai perdu mes clés": 'cles', 'mon ordi est mort': 'ordinateur', 'je joue du violon': 'instrument', 'je bois pour oublier': 'alcool',
    "mes parents me comprennent pas": 'pense-a-toi-moi', "c'est trop bien": 'cest-bien', "c'est nul": 'cest-nul', "mon chien est mort": 'deuil-animal', 'je suis gay': 'identite',
    'rassure moi': 'reconforte', "t'es un garçon ou une fille": 'genre-elle', 'me revoilà': 'me-revoila', 'je sais pas quoi dire': 'sais-pas-dire', 'joyeux noël': 'noel',
    "j'ai vu un accident": 'accident', 'il fait nuit': 'nuit', "j'ai trop mangé": 'trop-mange', "t'inquiète": 'pas-grave', "j'ai peur du dentiste": 'medecin',
  };
  for (const [phrase, sujet] of Object.entries(attendu)) assert.equal(lis(phrase).sujet?.id, sujet, phrase);
  assert.equal(lis("j'arrive pas à me concentrer").negation, false);
  assert.equal(lis('je suis pas jaloux').negation, true);
  assert.ok(ecoute.sujets.length > 300);
});

test('écrire : chaque mot connu mène à son thème, jamais à une alerte', () => {
  for (const s of ecoute.sujets) {
    for (const cle of s.cles) {
      const c = lis(cle.replace(/[*~]/g, ''));
      assert.ok(!c.alerte, `« ${cle} » (${s.id}) déclenche une alerte`);
      if (!cle.startsWith('~') && c.type === 'sujet') assert.equal(c.sujet.id, s.id, `« ${cle} »`);
    }
  }
});

test('écrire : un mot inconnu, juste après une question, est une réponse', () => {
  const c = lis('schmilblick');
  assert.equal(c.type, 'incompris');
  assert.equal(V.listeReponse(c, ecoute)[0], 'ecoute.incompris');
  assert.equal(V.listeReponse(c, ecoute, { attendue: true })[0], 'ecoute.recu');
});

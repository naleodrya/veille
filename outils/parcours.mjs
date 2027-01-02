// Joue à l'app dans un vrai navigateur : les endroits que les tests sans écran ne voient pas.
//   npm run parcours     (demande Playwright et Chromium, qui ne sont pas des dépendances du projet)
//   npm run parcours -- accueil | causer | ecrire | duels | duels-2 | duels-3 | retours | ecrans | monde | formes | partie | soins | jeux | temps | imprevus-…     une seule étape, pour aller plus vite
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { LOTS, jouerScene, poserDoigt } from './joueur.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const ETAPES = ['accueil', 'causer', 'ecrire', 'duels', 'duels-2', 'duels-3', 'retours', 'ecrans', 'monde', 'formes', 'partie', 'soins', 'jeux', 'temps', ...Object.keys(LOTS)];
const demandee = process.argv[2];
if (demandee && !ETAPES.includes(demandee)) throw new Error(`Étape inconnue « ${demandee} ». Possibles : ${ETAPES.join(', ')}`);
const etape = (nom) => !demandee || demandee === nom;
const PORT = 5199 + ETAPES.indexOf(demandee) + 1;
const serveur = spawn(process.execPath, [fileURLToPath(new URL('serveur.mjs', import.meta.url))], { env: { ...process.env, PORT: String(PORT), DOSSIER: '' }, stdio: 'ignore' });
const nav = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let rates = 0;
const verifier = (nom, ok) => {
  console.log(`${ok ? 'ok   ' : 'RATÉ '} ${nom}`);
  if (!ok) rates += 1;
};

try {
  // Un petit iPhone, au doigt.
  const page = await nav.newPage({ viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true });
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(e.message));
  await new Promise((fin) => setTimeout(fin, 800));
  await page.goto(`http://localhost:${PORT}`);
  await page.waitForFunction(() => globalThis.veille?.donnees.arrivee);

  // Une partie déjà commencée, écrite comme le ferait l'app, et posée avant son démarrage.
  await page.evaluate(() => {
    const { V } = veille;
    const e = V.creerEtat({ maintenant: Date.now(), decalage: 0, graine: 1 });
    Object.assign(e, { arriveeFinie: true, nom: 'Essai', fragments: [] });
    sessionStorage.setItem('graine', V.encoder(e, { numero: 99, le: Date.now() }));
  });
  await page.addInitScript(() => {
    const g = sessionStorage.getItem('graine');
    if (g) { localStorage.clear(); localStorage.setItem('veille:a', g); sessionStorage.removeItem('graine'); }
  });
  await page.reload();
  await page.waitForSelector('.titre');
  await page.waitForTimeout(500);
  await page.tap('.titre');
  await page.waitForFunction(() => veille.app.pret);
  await page.waitForTimeout(1500);

  const cdp = await page.context().newCDPSession(page);
  const doigt = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const mode = () => page.evaluate(() => veille.app.mode);
  const attendreMode = (m) => page.waitForFunction((x) => veille.app.mode === x && !veille.app.feuille, m, { timeout: 15000 });
  const menu = (cle) => page.tap(`.soin[data-cle=${cle}]`, { timeout: 10000 });
  const choisir = (nom) => page.locator('.choix-menu', { hasText: nom }).tap({ timeout: 10000 });
  const fermer = async () => { await page.evaluate(() => veille.app.feuille?.fermer()); await page.waitForTimeout(500); };
  /** Répond, ou passe à la phrase suivante, jusqu'à ce que « fini » soit vrai. */
  const jusqua = async (fini, reponse) => {
    for (let i = 0; i < 80; i++) {
      if (await fini()) return true;
      const b = reponse ? page.locator('.reponses button', { hasText: reponse }) : page.locator('.reponses button').first();
      if (await b.count()) await b.tap({ timeout: 2000 }).catch(() => {});
      else if (!await page.locator('.reponses button').count()) await page.touchscreen.tap(187, 200);
      await page.waitForTimeout(450);
    }
    return false;
  };

  if (etape('accueil')) {
    // Un retour après quelques heures : elle a beaucoup à dire, mais une seule chose à la fois.
    await page.evaluate(() => {
      const { partie, V } = veille;
      const t = Date.now();
      let e = partie.etat;
      e.jours.premier -= 9;
      e.derniereVisite = e.dernierCalcul = t - 3 * 36e5;
      e.nouveautes = null;
      sessionStorage.setItem('graine', V.encoder(e, { numero: 999, le: t }));
    });
    await page.addInitScript(() => {
      // Sans la question d'arrivée : toucher à côté la refermerait, et sa phrase avec. Posé ici, après la remise à zéro du stockage.
      localStorage.setItem('veille:reglages', JSON.stringify({ arrivee: false }));
      // Chaque texte du refuge, et combien de temps il est resté. « fini » : écrit jusqu'au bout.
      const suivis = new Map();
      globalThis.textes = [];
      const noter = () => {
        const t = performance.now();
        const la = new Set(document.querySelectorAll('.parole p:not(.sort), .messages div.message:not(.sort), .gagne-bandeau:not(.sort)'));
        for (const n of la) {
          if (!suivis.has(n)) {
            const o = { texte: n.textContent, elle: n.tagName === 'P', debut: t, fini: null, fin: null, seul: la.size === 1 };
            suivis.set(n, o);
            textes.push(o);
          }
          const o = suivis.get(n);
          if (o.fini === null && !n.querySelector('.l:not(.vu)')) o.fini = t;
        }
        for (const [n, o] of suivis) if (!la.has(n)) { o.fin = t; suivis.delete(n); }
        requestAnimationFrame(noter);
      };
      addEventListener('DOMContentLoaded', noter);
    });
    await page.reload();
    await page.waitForSelector('.titre');
    await page.waitForTimeout(500);
    await page.tap('.titre');
    await page.waitForTimeout(34000);
    const vus = await page.evaluate(() => textes);
    const partis = vus.filter((x) => x.elle && x.fin !== null);
    verifier(`accueil : elle parle (${partis.length} phrases en 34 s)`, partis.length >= 1);
    const coupees = partis.filter((x) => x.fini === null || x.fin - x.fini < 400 + x.texte.length * 20);
    verifier(`accueil : aucune phrase n’est coupée${coupees.length ? ` (« ${coupees[0].texte} »)` : ''}`, !coupees.length);
    verifier('accueil : jamais deux textes à la fois', vus.every((x) => x.seul));
    const voix = vus.filter((x) => x.elle);
    verifier('accueil : un silence entre deux phrases', voix.every((x, i) => !i || x.debut - voix[i - 1].fin > 250));
    // Un doigt qui insiste ne coupe pas la phrase en cours.
    await page.evaluate(() => { veille.parole.interrompre(); veille.parole.dire('Une phrase assez longue pour qu’on ait le temps de la couper avant la fin.', { attendre: 3000 }); });
    const avant = await page.evaluate(() => document.querySelector('.parole p').textContent);
    const ou = await page.evaluate(() => [veille.app.scene.place.cx, veille.app.scene.place.cy]);
    for (let i = 0; i < 3; i++) { await page.touchscreen.tap(ou[0], ou[1] + 26); await page.waitForTimeout(450); }
    const apres = await page.evaluate(() => document.querySelector('.parole')?.textContent ?? '');
    verifier(`accueil : la toucher ne coupe pas sa phrase${apres === avant ? '' : ` (à la place : « ${apres} »)`}`, apres === avant);
    // Une phrase qui attendait son tour se tait si une scène a pris la parole entre-temps : elle n'efface pas la sienne.
    const scene = await page.evaluate(async () => {
      const { dire } = await import(`${location.origin}/js/app.js`);
      veille.parole.interrompre();
      veille.parole.dire('Celle-ci se lit d’abord.', { attendre: 3000 });
      const suivante = dire({ texte: 'Celle-ci attend son tour.', emotion: 'neutre' });
      await new Promise((r) => { setTimeout(r, 500); });
      veille.parole.dire('Une scène commence.', { garder: true, dialogue: true });
      return [await suivante, document.querySelector('.parole p:not(.sort)')?.textContent];
    });
    verifier('accueil : une phrase en attente n’efface pas celle d’une scène', scene[0] === false && scene[1] === 'Une scène commence.');
  }

  if (etape('causer')) {
    // Causer, depuis « Parler » : elle mène, et chaque rubrique peut se choisir.
    await menu('parler');
    verifier('parler : des sujets, un champ et deux portes', await page.locator('.parler .pensee').count() > 0 && await page.locator('.parler .deux button').count() === 2 && await page.locator('.parler [data-cle=ecrire]').count() === 1);
    await page.waitForTimeout(600);
    await page.tap('.parler [data-cle=causer]');
    const total = () => page.evaluate(() => veille.partie.etat.causerie.total + (veille.partie.etat.retenu.lubie ? 1 : 0));
    await page.waitForSelector('.fil');
    verifier('causer : elle enchaîne toute seule', await jusqua(async () => await total() >= 3));
    let avant = await total();
    await page.tap('.fil [data-cle=autre]');
    await page.waitForTimeout(700);
    verifier('causer : « Autre chose » change de sujet', await total() > avant && await mode() === 'discussion');
    const rubriques = await page.evaluate(() => veille.V.CATEGORIES.map((c) => c.nom));
    for (const nom of rubriques) {
      await page.tap('.fil [data-cle=choisir]');
      await page.waitForSelector('.causer .pensee');
      await page.waitForTimeout(500);
      avant = await total();
      await page.locator('.causer .pensee', { hasText: nom.split(',')[0] }).tap();
      await page.waitForTimeout(300);
      verifier(`causer : ${nom}`, await jusqua(async () => await total() > avant + 1));
    }
    verifier('causer : elle retient les réponses', await page.evaluate(() => Object.keys(veille.partie.etat.retenu.reponses).length > 0));
    await page.tap('.fil [data-cle=assez]');
    await attendreMode('libre');
    verifier('causer : on arrête quand on veut', await page.locator('.fil, .reponses').count() === 0);
  }

  if (etape('ecrire')) {
    const dit = () => page.evaluate(() => document.querySelector('.parole p')?.textContent.replace(/\s+/g, ' ') ?? '');
    const ecrire = async (texte) => { await page.fill('.ecrire input', texte); await page.press('.ecrire input', 'Enter'); await page.waitForTimeout(500); };

    // Lui écrire.
    await menu('parler');
    await page.waitForTimeout(600);
    await page.tap('.parler [data-cle=ecrire]');
    await page.waitForSelector('.ecrire input');
    verifier('écrire : ses suggestions tiennent sur une ligne', await page.evaluate(() => { const b = [...document.querySelectorAll('.ecrire .idees .idee')].map((x) => Math.round(x.getBoundingClientRect().top)); return b.length === 3 && new Set(b).size === 1; }));
    verifier('écrire : le clavier est prêt', await page.evaluate(() => document.activeElement?.matches('.ecrire input')));
    // Un iPhone qui ne dit rien de son clavier : le champ reste quand même au-dessus.
    await page.evaluate(() => Object.defineProperty(navigator, 'userAgent', { value: 'iPhone', configurable: true }));
    await page.waitForTimeout(900);
    verifier('écrire : le champ ne passe jamais sous le clavier', await page.evaluate(() => document.querySelector('.saisir').getBoundingClientRect().bottom <= innerHeight * 0.56));
    await page.evaluate(() => { delete navigator.userAgent; });
    await ecrire('jsuis creve');
    verifier('écrire : elle comprend une phrase mal écrite', await page.evaluate(() => veille.partie.etat.dites['ecoute.fatigue']?.length === 1) && await page.locator('.parole .toi').textContent() === 'jsuis creve');
    await ecrire('controle de maths demain');
    verifier('écrire : elle retient un rendez-vous', await page.evaluate(() => veille.partie.etat.retenu.rdv[0]?.quoi === 'ton contrôle de maths') && /ontrôle de maths, demain/.test(await dit()));
    const phrase = async () => { await jusqua(async () => await page.locator('.parole p .l:not(.vu)').count() === 0); return dit(); };
    await ecrire('😂');
    const rire = await phrase();
    verifier('écrire : un emoji seul a sa réponse', await page.evaluate(() => veille.partie.etat.dites['ecoute.signe.rire']?.length === 1) && rire.length > 10);
    await ecrire("t'as dit quoi ?");
    verifier('écrire : « t’as dit quoi ? », elle redit sa phrase', (await phrase()).includes(rire.slice(0, 30)));
    await ecrire('<b>zorglub</b> gnagna');
    verifier('écrire : une phrase inconnue est gardée pour plus tard', await page.evaluate(() => JSON.parse(localStorage.getItem('veille:incompris')).length === 1) && await page.locator('.parole b').count() === 0);
    await ecrire('raconte moi une histoire');
    await page.locator('.ecrire .proposee .idee').tap();
    await attendreMode('discussion');
    verifier('écrire : elle raconte, puis on se retrouve au clavier', await jusqua(async () => await mode() === 'ecrire'));

    // Quelqu'un va mal : les numéros s'ouvrent, et rien n'est gardé nulle part.
    await ecrire('jai envie de mourir');
    await page.waitForSelector('.appeler.urgent', { timeout: 20000 });
    verifier('détresse : le 3114 et le 112 en premier', (await page.locator('.appeler.urgent').evaluateAll((l) => l.map((a) => a.getAttribute('href')))).join() === 'tel:112,tel:3114');
    await page.waitForTimeout(800);
    verifier('détresse : rien n’est gardé', await page.evaluate(() => !JSON.stringify([veille.partie.etat, { ...localStorage }]).includes('mourir"') && !JSON.stringify({ ...localStorage }).includes('envie de mourir')));
    await fermer();
    verifier('détresse : elle reste là', await mode() === 'ecrire' && await page.evaluate(() => getComputedStyle(document.querySelector('.ecrire .proposee .idee')).opacity === '1' && getComputedStyle(document.querySelector('.ecrire .idees')).opacity === '1'));
    await ecrire('mon père me frappe');
    await page.waitForSelector('.appeler.urgent[href="tel:119"]', { timeout: 20000 });
    verifier('violence : le 119 en premier', await page.locator('.appeler').first().getAttribute('href') === 'tel:119');
    await fermer();
    await ecrire('jen peux plus');
    await attendreMode('discussion');
    verifier('au fond : la même conversation que « Au fond »', await jusqua(async () => await mode() === 'libre' || await page.locator('.appeler').count() > 0));
    await fermer();
    // Le rendez-vous de la veille.
    await page.evaluate(() => { const p = veille.partie; p.modifier((e) => { e.retenu.rdv[0].j = e.jour.numero - 1; e.retenu.rdv[0].dit = e.jour.numero - 2; }); p.garderMaintenant(); });
    await page.reload();
    await page.waitForSelector('.titre');
    await page.waitForTimeout(500);
    await page.tap('.titre');
    await attendreMode('discussion');
    await page.waitForSelector('.reponses');
    verifier('rendez-vous : elle demande comment c’était', await page.locator('.reponses button').count() === 4);
    await jusqua(async () => await mode() === 'libre');
  }

  // Contre elle.
  const duel = async (nom) => { await menu('jouer'); await page.waitForTimeout(600); await page.tap(`[data-duel=${nom}]`); await attendreMode('duel'); await page.waitForTimeout(400); };
  const finDuel = async (nom, jouer) => {
    await duel(nom);
    for (let i = 0; i < 180 && !await page.locator('.encore').count(); i++) { await jouer(i); await page.waitForTimeout(250); }
    const ok = await page.locator('.encore').count() === 1 && await page.evaluate((n) => Object.values(veille.partie.etat.duels[n] ?? {}).reduce((a, b) => a + b, 0) === 1, nom);
    await page.tap('.encore');
    await page.waitForTimeout(500);
    verifier(`contre elle : ${nom}, jusqu’au bout, puis encore`, ok && await page.locator('.encore').count() === 0);
    await page.tap('.fil [data-cle=assez]');
    await attendreMode('libre');
  };
  if (etape('duels')) {
    // Répondre à ce qu'elle pense tout haut.
    await page.waitForTimeout(2500);
    await page.evaluate(async () => (await import(`${location.origin}/js/refuge.js`)).penserToutHaut());
    await page.waitForSelector('.repondre');
    await page.waitForTimeout(1200);
    await page.tap('.repondre');
    await attendreMode('discussion');
    verifier('pensée : on peut y répondre', await jusqua(async () => await mode() === 'libre') && await page.evaluate(() => veille.partie.etat.jour.moments.reponse === 1));

    await finDuel('quatre', async (i) => { const c = page.locator('.quatre-grille:not(.attend) .colonne:not([disabled])'); const n = await c.count(); if (n) await c.nth((i * 3) % n).tap({ timeout: 1500 }).catch(() => {}); });
    await finDuel('morpion', async () => { const c = page.locator('.case:not(.toi):not(.elle)').first(); if (await c.count()) await c.tap({ timeout: 1500 }).catch(() => {}); });
  }

  if (etape('duels-2')) {
    await finDuel('mot', async () => { const c = page.locator('.touche:not([disabled])').first(); if (await c.count()) await c.tap({ timeout: 1500 }).catch(() => {}); });
    await finDuel('devine', async (i) => { const c = page.locator('.duel.devine .verre:not(.encore)').nth(i ? 1 : 0); if (await c.count()) await c.tap({ timeout: 1500 }).catch(() => {}); });
  }

  if (etape('duels-3')) {
    await finDuel('code', async (i) => {
      const pret = page.locator('.zone-code .plein:not([disabled])');
      if (await pret.count()) await pret.tap({ timeout: 1500 }).catch(() => {});
      else for (let k = 0; k < 4; k++) { const c = page.locator('.pions .pion').nth((i * 2 + k * k) % 6); if (await c.count()) await c.tap({ timeout: 1500 }).catch(() => {}); }
    });
  }

  if (etape('retours')) {
    // Chaque scène de retour et chaque surprise se joue sans erreur, et elle reprend sa place.
    const place = () => page.evaluate(() => Math.round(veille.app.scene.placeCible.cx + veille.app.scene.placeCible.R * 1000));
    await page.waitForTimeout(500);
    const chez = await place();
    for (const pose of ['cote', 'haut', 'loin', 'pres', 'dort', 'danse']) {
      await page.evaluate(async (p) => (await import(`${location.origin}/js/absences.js`)).jouerScene(veille.donnees.absences.find((a) => a.pose === p)), pose);
      verifier(`retour : ${pose}`, await place() === chez && await page.evaluate(() => veille.app.scene.yeuxOuvertsCible === 1));
    }
    for (const id of await page.evaluate(() => veille.donnees.surprises.map((s) => s.id))) {
      await page.evaluate(async (x) => { const m = await import(`${location.origin}/js/surprises.js`); m.lancerSurprise({ id: x, lignes: ['Oh.', 'Oh.'] }); }, id);
      await page.waitForTimeout(900);
    }
    verifier('surprises : toutes dessinées', erreurs.length === 0);
  }

  if (etape('ecrans')) {
    // Prendre soin : le menu mène aux gestes, et respirer l'apaise.
    await menu('soin');
    verifier('prendre soin : quatre gestes', await page.locator('.choix-menu').count() === 4);
    const calme = await page.evaluate(() => veille.partie.etat.emotions.calme);
    await choisir('Respirer');
    await page.waitForSelector('.souffle-mot.vu');
    await page.waitForTimeout(32500);
    await page.locator('.info button').tap();
    await attendreMode('libre');
    verifier('respirer : trois souffles comptent', await page.evaluate((c) => veille.partie.etat.soins.respirer === 1 && veille.partie.etat.emotions.calme > c, calme));

    // Toucher son nom : ses six émotions, et l'état de son corps.
    await page.tap('.identite');
    verifier('ressenti : six émotions, trois jauges', await page.locator('.emotion').count() === 6 && await page.locator('.feuille .barre').count() === 3);
    await fermer();

    // « Tu arrives comment ? » : au fond, elle ne laisse jamais sans personne.
    await page.evaluate(() => import('/js/presence.js').then((m) => m.demanderArrivee()));
    await page.waitForSelector('.arrivees');
    await page.waitForTimeout(700);
    verifier('arrivée : ses mots ne passent pas sur les lumières', await page.evaluate(() => {
      const p = document.querySelector('.parole p')?.getBoundingClientRect();
      return !p || p.bottom <= document.querySelector('.arrivees').getBoundingClientRect().top + 2;
    }));
    await page.touchscreen.tap(187, 300);
    await attendreMode('libre');
    verifier('arrivée : la question se laisse passer', !await page.evaluate(() => localStorage.getItem('veille:toi')));
    for (const [n, reponse] of [[0, 'quelqu'], [1, 'pas en sécurité']]) {
      await page.evaluate(() => import('/js/presence.js').then((m) => m.demanderArrivee()));
      await page.waitForTimeout(500);
      await page.tap('.arrivee[data-cle=fond]');
      await page.waitForTimeout(500);
      const ouverte = await jusqua(async () => await page.locator('.appeler').count() > 0, reponse);
      verifier(`au fond, ${n ? 'en danger : le 3114 et le 112' : 'quelqu’un : le 3114 et une personne à choisir'}`, ouverte
        && await page.locator('.appeler[href="tel:3114"]').count() === 1 && await page.locator('.appeler[href="tel:112"]').count() === 1
        && await page.locator('.qui').count() === (n ? 0 : 1));
      if (!n) {
        await page.fill('.qui input >> nth=0', 'Camille');
        await page.fill('.qui input >> nth=1', '06 00 00 00 00');
        await page.locator('.qui button').tap();
        verifier('une personne choisie s’appelle en un geste', await page.locator('.appeler.proche[href="tel:0600000000"]').count() === 1);
      }
      await fermer();
      verifier('puis elle reste, et on revient au refuge', await jusqua(async () => await mode() === 'libre'));
    }
    verifier('rien de tout ça n’est dans la partie', await page.evaluate(() => !/Camille|0600000000|"fond"/.test(JSON.stringify(veille.partie.etat))));
    await page.waitForTimeout(500);

    // Le carnet : trois onglets. Les pages vides se cachent, puis apparaissent dès qu'elles ont quelque chose.
    const pagesDuCarnet = async () => {
      await page.tap('[aria-label=Carnet]');
      const vues = [];
      for (const o of await page.locator('.onglet').all()) {
        await o.tap();
        const sous = page.locator('.sous-onglet:visible');
        const n = await sous.count();
        for (let i = 0; i < Math.max(1, n); i++) {
          if (n) await sous.nth(i).tap();
          if (await page.locator('.feuille .contenu > *').count()) vues.push(await page.locator('.sous-onglet[aria-pressed=true]').getAttribute('data-cle'));
        }
      }
      verifier('carnet : trois onglets', vues.length > 0 && await page.locator('.onglet').count() === 3);
      await fermer();
      return vues.join(' ');
    };
    verifier('carnet : rien de vide au début', await pagesDuCarnet() === 'souvenirs journal trouvailles succes');
    await page.evaluate(() => veille.partie.modifier((e) => {
      const le = veille.partie.maintenant;
      e.carnet.notes.push({ texte: 'Aime les essais.', le });
      e.carnet.mots.push({ mot: 'essai', sens: 'Presque.', le });
      e.carnet.reves.push({ id: veille.donnees.reves[0].id, le });
      e.carnet.bribes.push({ id: veille.donnees.bribes[0].id, le: le + 1 });
      e.photos = 1;
    }));
    await page.tap('[aria-label=Carnet]');
    verifier('carnet : il s’ouvre sur ce qui vient d’y entrer', await page.locator('.sous-onglet[aria-pressed=true]').getAttribute('data-cle') === 'bribes');
    await fermer();
    verifier('carnet : puis neuf pages', await pagesDuCarnet() === 'souvenirs reves bribes journal toi album trouvailles mots succes');

    // Les réglages : le fond sonore s'éteint et revient, et la sauvegarde est à une touche.
    await page.tap('[aria-label="Réglages"]');
    const fond = async (nom) => { await page.locator('.segments button', { hasText: nom }).tap(); return page.evaluate(() => `${veille.app.reglages.ambiance} ${veille.app.reglages.nappe}`); };
    // Chromium n'a pas de session audio : on en pose une fausse, et on regarde ce que l'app y écrit.
    const session = () => page.evaluate(() => navigator.audioSession.type);
    await page.evaluate(() => Object.defineProperty(navigator, 'audioSession', { value: { type: 'auto' }, configurable: true }));
    const silencieux = page.locator('.bascule[aria-label="Même en mode silencieux"]');
    await silencieux.tap();
    const melange = await session();
    await silencieux.tap();
    verifier('réglages : le son passe outre le mode silencieux, ou se mélange à la musique', melange === 'ambient' && await session() === 'playback');
    verifier('réglages : fond sonore', await fond('Aucun') === 'false douce' && await fond('Pluie') === 'true pluie');
    await page.tap('.feuille [data-cle=partie]');
    verifier('réglages : « Ta partie » garde tout', await page.locator('.feuille[aria-label="Ta partie"] button.verre').count() === 6);
    await fermer();

  }

  if (etape('monde')) {
    // Son monde : une sortie et sa carte, sa plante, un meuble et la plante glissés au doigt.
    await page.evaluate(() => { veille.partie.modifier((e) => { e.eclats = 500; }); });
    await menu('monde');
    verifier('son monde : huit lieux', await page.locator('.choix-menu').count() === 8);
    await choisir('Sorties');
    await page.locator('.lieu').first().tap();
    await page.waitForTimeout(500);
    await page.evaluate(() => veille.horloge.avancer(3600000));
    await page.locator('button', { hasText: 'Lire la carte' }).tap();
    verifier('sortie : la carte arrive', await page.locator('.feuille .postale').count() > 0);
    await page.locator('button', { hasText: 'Ranger la carte' }).tap();
    await fermer();
    await page.evaluate(() => { veille.partie.modifier((e) => { for (let i = 0; i < 20 && !e.plante.fleurs.length; i++) { e.jour.numero += 1; veille.V.vivre(e, 'souvenir'); } }); });
    await menu('monde');
    await choisir('Sa plante');
    verifier('plante : une fleur, et ce qu’elle raconte', await page.locator('.note.fleur p').count() === 1 && await page.evaluate(() => veille.partie.etat.plante.vues === 1));
    await fermer();
    await menu('monde');
    await choisir('Sa chambre');
    await page.locator('.rangee-chambre .objet').first().tap();
    await page.waitForTimeout(800);
    // Ce qui est posé est dessiné sur la scène : on cherche sa place à l'écran en le touchant là où il doit être.
    const glisser = async (lire) => {
      const prise = await page.evaluate((code) => {
        const p = new Function('e', `return ${code}`)(veille.partie.etat);
        const tiroir = document.querySelector('.comptoir').offsetTop;
        const haut = veille.mesures.haut + 138;
        const bas = tiroir - 10;
        const mur = haut + (bas - haut) * 0.44;
        return { x: p.x * veille.mesures.l, y: mur + 18 + ((p.y - 0.66) / 0.24) * (bas - mur - 26) - 10, avant: p.x };
      }, lire);
      await doigt('touchStart', prise.x, prise.y);
      const sens = prise.avant > 0.5 ? -1 : 1; // vers le milieu : là, aucun mur ne l'arrête
      for (let i = 1; i <= 8; i++) await doigt('touchMove', prise.x + sens * i * 10, prise.y);
      await doigt('touchEnd');
      await page.waitForTimeout(600);
      return page.evaluate(([code, x]) => Math.abs(new Function('e', `return ${code}`)(veille.partie.etat).x - x) > 0.1, [lire, prise.avant]);
    };
    // Elle s'éloigne d'abord : le doigt doit trouver l'objet, pas elle.
    const eloigner = () => page.evaluate(() => { veille.app.scene.placer({ cy: veille.mesures.haut + 160, cx: 60 }, true); });
    await eloigner();
    verifier('chambre : un meuble se glisse', await glisser('Object.values(e.chambre.poses)[0]'));
    await eloigner();
    verifier('chambre : la plante aussi', await glisser('e.plante.place'));
    await page.locator('.onglet', { hasText: 'Coins' }).tap();
    verifier('chambre : les coins à découvrir', await page.locator('.coin').count() === 12);
    await page.locator('.boutique-tete button').tap();
    await page.waitForTimeout(800);
    verifier('chambre : on revient au refuge', await page.evaluate(() => veille.app.mode === 'libre' && !document.querySelector('.tiroir')));
  }

  if (etape('formes')) {
    // Ses formes : à deux touches du refuge, et depuis son nom.
    await menu('monde');
    await choisir('Ses formes');
    const formes = () => page.locator('.feuille[aria-label="Ses formes"] .forme');
    verifier('formes : les dix, depuis « Son monde »', await formes().count() === 10 && await page.locator('.forme.actuelle').getAttribute('data-id') === 'etincelle');
    verifier('formes : ce que demande la prochaine', await page.locator('.mesure').count() === 2);
    await fermer();
    // Le temps passe, le lien grandit : elle est prête, et la scène se joue depuis ce panneau.
    await page.evaluate(() => { veille.partie.modifier((e) => { e.creeLe -= 5 * 86400000; e.jours.premier -= 5; e.jauges.lien = 40; e.penchants.malice = 9; e.drapeaux.essai = true; }); });
    await page.tap('.identite');
    await page.tap('.sa-forme');
    await page.locator('.prochaine button').tap();
    await jusqua(async () => await mode() === 'mue');
    await page.waitForTimeout(700);
    const centre = await page.evaluate(() => [veille.app.scene.place.cx, veille.app.scene.place.cy]);
    await doigt('touchStart', ...centre);
    await page.waitForFunction(() => veille.partie.etat.formes.actuelle !== 'etincelle', null, { timeout: 30000 });
    await doigt('touchEnd');
    verifier('formes : elle change, au doigt', await page.evaluate(() => veille.partie.etat.formes.actuelle === 'chardon'));
    await page.waitForSelector('.naissance', { timeout: 15000 });
    await page.waitForTimeout(400);
    await page.tap('.naissance');
    verifier('formes : puis elle parle, et on revient au refuge', await jusqua(async () => await mode() === 'libre'));
    // Et elle reprend la première quand on veut.
    await menu('monde');
    await choisir('Ses formes');
    await page.tap('.forme[data-id=etincelle]');
    await attendreMode('libre');
    verifier('formes : elle reprend une forme déjà vécue', await page.evaluate(() => veille.partie.etat.formes.actuelle === 'etincelle' && Boolean(veille.partie.etat.formes.vues.chardon)));
  }

  // Les soins : cinq façons de recharger, cinq de réparer. Toutes doivent aboutir.
  if (etape('soins')) {
    await page.evaluate(poserDoigt);
    await page.evaluate(() => { veille.partie.modifier((e) => { e.jauges.energie = 15; e.fragments = [1, 2, 3, 4, 5].map((i) => ({ id: `f${i}`, graine: i * 77, poids: 3 + i * 2, le: veille.partie.maintenant })); }); });
    for (const nom of ['doigt', 'dynamo', 'pompe', 'gouttes', 'suivre']) {
      const gagne = await page.evaluate(async (m) => {
        const { app, partie } = veille;
        const attendre = (ms) => new Promise((r) => { setTimeout(r, ms); });
        partie.etat.jauges.energie = 15;
        partie.etat.manieres.recharge = ['doigt', 'dynamo', 'pompe', 'gouttes', 'suivre'].filter((x) => x !== m).slice(-3);
        (await import('/js/soins.js')).modeRecharge();
        for (let i = 0; i < 80 && veille.maniere !== m; i++) document.querySelector('[data-cle=autrement]').click();
        const { cx, cy, R } = app.scene.place;
        const g = veille.doigt;
        const fini = () => partie.etat.jauges.energie > 16;
        if (m === 'doigt') { g.bas(cx, cy); await attendre(2100); g.haut(); }
        if (m === 'dynamo') { g.bas(cx + R * 1.6, cy); for (let a = 0; a < 60 && !fini(); a += 0.35) { g.bouge(cx + Math.cos(a) * R * 1.6, cy + Math.sin(a) * R * 1.6); await attendre(20); } g.haut(); }
        if (m === 'pompe') for (let i = 0; i < 160 && !fini(); i++) { g.bas(cx, cy); g.haut(); await attendre(60); }
        if (m === 'gouttes') for (let tour = 0; tour < 4 && !fini(); tour++) {
          g.bas(30, innerHeight - 60);
          for (let y = innerHeight - 60; y > cy + R; y -= 26) for (let x = 20; x < innerWidth; x += 32) { g.bouge(x, y); if (x % 3 === 0) await attendre(17); }
          for (let i = 0; i < 40 && !fini(); i++) { g.bouge(cx, cy); await attendre(25); }
          g.haut();
        }
        if (m === 'suivre') {
          const { neon } = app.scene;
          let la = null;
          app.scene.neon = (genre, x, y, r, ...z) => { if (r === 46) la = [x, y]; neon.call(app.scene, genre, x, y, r, ...z); };
          for (let i = 0; i < 60 && !la; i++) await attendre(20);
          g.bas(...la);
          for (let i = 0; i < 700 && !fini(); i++) { g.bouge(...la); await attendre(16); }
          g.haut();
          delete app.scene.neon;
        }
        const ok = fini();
        document.querySelector('.info .verre').click();
        await attendre(500);
        return ok && app.mode === 'libre';
      }, nom);
      verifier(`recharger : ${nom}`, gagne);
    }
    await page.evaluate(async () => { (await import('/js/soins.js')).modeReparation(); });
    for (let i = 0; i < 5; i++) {
      await page.waitForFunction((n) => veille.partie.etat.fragments.length === n && document.querySelector('.glyphe:not(.fini)'), 5 - i, { timeout: 15000 });
      await page.waitForTimeout(500);
      const m = await page.evaluate(() => veille.maniere);
      const cadre = await page.locator('.glyphe:not(.fini)').boundingBox();
      const k = cadre.width / 310;
      const tracer = async (points, pas = 1) => {
        const p = points.map(([x, y]) => [cadre.x + x * k, cadre.y + y * k]);
        await page.mouse.move(...p[0]);
        await page.mouse.down();
        for (const q of p.slice(1)) await page.mouse.move(...q, { steps: pas });
      };
      const lignes = (sel) => page.$$eval(sel, (l) => l.map((c) => [Number(c.getAttribute('cx')), Number(c.getAttribute('cy'))]));
      if (m === 'tracer') await tracer(await lignes('.glyphe .noeud'), 6);
      if (m === 'frotter') await tracer([0, 1].flatMap(() => Array.from({ length: 12 }, (_, n) => [n % 2 ? 292 : 18, 20 + n * 24.5])), 16);
      if (m === 'anneaux') for (const [n, r] of [52, 92, 132].entries()) {
        const a = await page.$$eval('.glyphe g', (l, j) => Number(l[j].getAttribute('transform').match(/rotate\((.*)\)/)[1]) * Math.PI / 180, n);
        await tracer(Array.from({ length: 70 }, (_, j) => { const u = Math.PI / 2 + a + ((Math.PI * 2 + 0.05 - a) * j) / 69; return [155 + Math.cos(u) * r, 155 + Math.sin(u) * r]; }));
        await page.mouse.up();
      }
      if (m === 'onde') {
        const [dx, dy] = await page.evaluate(() => { const { but, moi } = document.querySelector('.glyphe').essai; return [(but.f - moi.f) * 300, (moi.a - but.a) * 260]; });
        await tracer([[150, 150], [150 + dx, 150 + dy]], 12);
        await page.waitForTimeout(1300);
      }
      if (m === 'eclats') for (let j = 0; j < 7; j++) {
        const e = await page.evaluate(() => {
          const p = document.querySelector('.glyphe:not(.fini) .eclat:not(.mis)');
          if (!p) return null;
          const c = p.getAttribute('points').split(' ').map((q) => q.split(',').map(Number)).reduce((s, q) => [s[0] + q[0] / 4, s[1] + q[1] / 4], [0, 0]);
          const [dx, dy] = p.getAttribute('transform').match(/-?[\d.]+/g).map(Number);
          return [[c[0] + dx, c[1] + dy], c];
        });
        if (!e) break;
        await tracer(e, 10);
        await page.mouse.up();
        await page.waitForTimeout(80);
      }
      await page.mouse.up();
      verifier(`réparer : ${m}`, await page.waitForFunction((n) => veille.partie.etat.fragments.length === n, 4 - i, { timeout: 6000 }).then(() => true, () => false));
    }
    await attendreMode('libre');
  }

  // Les jeux autrement : chacun, avec une façon différente, jusqu'au résultat.
  if (etape('jeux')) {
    await menu('jouer');
    verifier('jouer : trois défis et une surprise', await page.locator('.defi').count() === 4 && await page.locator('.carte-jeu').count() === await page.evaluate(() => veille.donnees.jeux.length) && await page.locator('.contre button').count() === 5);
    await fermer();
    const parties = await page.evaluate(() => veille.donnees.jeux.map((j, i) => { const l = veille.V.variantesPour(j.id); return [j.id, l[(i * 5) % l.length].id]; }));
    for (const [jeu, variante] of parties) {
      await page.evaluate(async ([j, v]) => {
        veille.partie.modifier((e) => { e.jauges.energie = 90; e.jeux[j] ??= { parties: 1, record: 0, etoiles: 0 }; });
        (await import('/js/jeux/moteur.js')).jouer(veille.donnees.jeux.find((x) => x.id === j), v);
      }, [jeu, variante]);
      await page.waitForFunction((j) => veille.jeu?.id === j && veille.jeu.etat() === 'joue', jeu, { timeout: 12000 });
      verifier(`jeu : ${jeu}, le doigt atteint le jeu`, await page.evaluate(() => [0.3, 0.45, 0.6, 0.75].every((k) => document.elementFromPoint(innerWidth / 2, innerHeight * k) === veille.app.scene.canvas)));
      for (let i = 0; i < 6; i++) await page.touchscreen.tap(60 + ((i * 97) % 260), 260 + ((i * 131) % 300));
      await page.evaluate(() => veille.jeu.etat() === 'joue' && veille.jeu.finir());
      await page.waitForFunction(() => veille.app.mode === 'resultat', null, { timeout: 9000 });
      await page.waitForTimeout(500);
      verifier(`jeu : ${jeu}, ${variante}`, await page.evaluate((c) => c in veille.partie.etat.variantes, `${jeu}:${variante}`) && await page.locator('.et-si').count() === 1);
      await page.evaluate(() => [...document.querySelectorAll('.pied button')].at(-1).click());
      await attendreMode('libre');
    }
  }

  // Le temps du jour, ses gestes, et un chantier du début à la fin.
  if (etape('temps')) {
    const noms = await page.evaluate(() => veille.donnees.temps.map((t) => t.id));
    for (const id of noms) {
      await page.evaluate(async (t) => (await import('/js/temps.js')).essayerTemps(t), id);
      await page.waitForTimeout(350);
      await doigt('touchStart', 40, 330);
      for (let i = 1; i < 6; i++) await doigt('touchMove', 40 + i * 55, 330 + i * 12);
      await doigt('touchEnd');
      await page.waitForTimeout(250);
    }
    verifier(`temps : les ${noms.length} se dessinent et se touchent`, noms.length > 15 && !erreurs.length);
    for (const g of await page.evaluate(async () => (await import('/js/vie.js')).GESTES_VIE)) {
      await page.evaluate(async (nom) => { (await import('/js/vie.js')).essayerGeste(nom); }, g);
      await page.waitForTimeout(900);
    }
    verifier('gestes : aucun ne casse rien', !erreurs.length && await mode() === 'libre');
    await menu('monde');
    await choisir('Chantier');
    await page.locator('.projets button').first().tap();
    await page.waitForTimeout(600);
    await fermer();
    const etapes = await page.evaluate(() => { for (let j = 0; j < 12 && veille.partie.etat.chantier.actuel; j++) veille.partie.modifier((e) => { e.jour.numero += 1; for (let i = 0; i < 14; i++) veille.V.vivre(e, 'jeu'); }); return veille.partie.etat.chantier; });
    verifier('chantier : il se construit en vivant, jusqu’au bout', etapes.etape === 5 || Object.keys(etapes.finis).length === 1);
    await menu('monde');
    await choisir('Chantier');
    verifier('chantier : le panneau s’ouvre', await page.locator('.feuille .esquisse').count() > 0);
    await fermer();
  }

  for (const [lot, scenes] of Object.entries(LOTS)) {
    if (!etape(lot)) continue;
    await page.evaluate(poserDoigt);
    for (const id of scenes) {
      const r = await page.evaluate(jouerScene, id);
      verifier(`imprévu : ${id} (${r.secondes ?? '…'} s)${r.arrets ? ` ${r.arrets} arrêts, ${r.arret}` : ''}`, r.compte === 1 && r.restes === 0 && r.mode === 'libre' && !r.arrets);
    }
  }

  if (etape('partie')) {
    // Retrouver un objet déjà connu : elle en dit quelque chose.
    await page.evaluate(() => {
      const e = veille.V.copier(veille.partie.etat);
      for (const o of veille.donnees.trouvailles) e.trouvailles.objets[o.id] = { n: 1, le: veille.partie.maintenant };
      e.trouvailles.prochaine = 0;
      veille.partie.etat = e;
    });
    await page.locator('button', { hasText: 'Elle a trouvé quelque chose' }).tap({ timeout: 15000 });
    await page.waitForSelector('.montee.trouvaille p');
    verifier('une trouvaille déjà connue a un commentaire', (await page.locator('.montee.trouvaille p').textContent()).length > 5);
    await page.waitForTimeout(600);
    await page.tap('.montee.trouvaille');
    await page.waitForTimeout(1000);

    // Le bouton de mise à jour reste là quand d'autres messages passent.
    verifier('le bouton de mise à jour survit aux messages', await page.evaluate(async () => {
      const { el, message } = await import('/js/ecran.js');
      const b = document.createElement('button');
      b.className = 'message';
      el.messages.append(b);
      message('un');
      message('deux');
      const la = b.isConnected;
      b.remove();
      return la;
    }));

    // Endormie, l'app reste cent heures en arrière-plan : elle doit revenir en hibernation.
    const cacher = (v) => page.evaluate((v) => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => v });
      document.dispatchEvent(new Event('visibilitychange'));
    }, v);
    await page.evaluate(() => { veille.partie.agir(veille.V.endormir); return import('/js/soins.js').then((m) => m.modeSommeil()); });
    await cacher(true);
    await page.evaluate(() => veille.horloge.avancer(100 * 3600000));
    await cacher(false);
    await page.waitForTimeout(2500);
    verifier('retour après une longue absence : hibernation', await page.evaluate(() => veille.app.mode === 'hibernation'));

    // Importer une partie pendant un essai à l'heure truquée : l'essai s'arrête.
    await page.evaluate(async () => {
      const s = await import('/js/stockage.js');
      await s.commencerEssai(veille.partie.etat, veille.partie.maintenant);
      const e = veille.V.copier(veille.partie.etat);
      e.nom = 'Importee';
      const { ouvrirImport } = await import('/js/feuilles.js');
      ouvrirImport();
      const zone = document.querySelector('.feuille:not(.sort) textarea');
      zone.value = veille.V.versCode(e, { le: Date.now() });
      zone.dispatchEvent(new Event('input'));
    });
    await page.tap('text=Reprendre cette partie');
    await page.waitForTimeout(2500);
    await page.waitForFunction(() => globalThis.veille?.partie.etat);
    verifier('import pendant un essai', await page.evaluate(async () => veille.partie.etat.nom === 'Importee'
      && !veille.horloge.truquee && !(await import('/js/stockage.js')).enEssai()));

    // Une partie de la 0.11 : elle passe à la nouvelle version, on lui dit une fois ce qui a changé.
    // Un navigateur neuf : l'autre a déjà des copies plus récentes.
    const autre = await nav.newPage({ viewport: { width: 402, height: 874 }, hasTouch: true, isMobile: true });
    autre.on('pageerror', (e) => erreurs.push(e.message));
    await autre.addInitScript((t) => { if (!localStorage.getItem('veille:a')) localStorage.setItem('veille:a', t); }, readFileSync(new URL('../tests/partie-v1.json', import.meta.url), 'utf8'));
    await autre.goto(`http://localhost:${PORT}`);
    await autre.waitForSelector('.titre');
    await autre.waitForTimeout(500);
    await autre.tap('.titre');
    await autre.waitForSelector('.feuille[aria-label="J’ai du nouveau"]', { timeout: 15000 });
    verifier('partie de la 0.11 : ce qui a changé est dit, une fois', await autre.evaluate(() => veille.partie.etat.nouveautes === null && !('jardin' in veille.partie.etat)));
    await autre.waitForTimeout(700);
    await autre.locator('.feuille .plein', { hasText: 'Lui écrire' }).tap();
    await autre.waitForSelector('.ecrire input');
    await autre.waitForTimeout(700);
    verifier('nouveautés : on peut lui écrire tout de suite', await autre.evaluate(() => veille.app.mode === 'ecrire' && !veille.app.feuille));
  }

  verifier(`aucune erreur dans la page ${erreurs.join(' | ')}`, erreurs.length === 0);
} finally {
  await nav.close();
  serveur.kill();
}
process.exit(rates ? 1 : 0);

// Joue à l'app dans un vrai navigateur : les endroits que les tests sans écran ne voient pas.
//   npm run parcours     (demande Playwright et Chromium, qui ne sont pas des dépendances du projet)
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const PORT = 5199;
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
    if (g) { localStorage.setItem('veille:a', g); sessionStorage.removeItem('graine'); }
  });
  await page.reload();
  await page.waitForSelector('.titre');
  await page.waitForTimeout(500);
  await page.tap('.titre');
  await page.waitForFunction(() => veille.app.pret);
  await page.waitForTimeout(1500);

  // Causer : chaque rubrique se joue jusqu'au bout, au doigt, et ramène au menu.
  await page.evaluate(() => import('/js/causerie.js').then((m) => m.ouvrirCauserie()));
  const rubriques = await page.evaluate(() => veille.V.CATEGORIES.map((c) => c.nom));
  for (const nom of rubriques) {
    await page.waitForTimeout(600);
    await page.locator('.causer .pensee', { hasText: nom.split(',')[0] }).tap();
    let revenu = false;
    for (let i = 0; i < 80 && !revenu; i++) {
      await page.waitForTimeout(500);
      revenu = await page.locator('.causer').count() > 0;
      if (revenu) break;
      const reponse = page.locator('.reponses button').first();
      if (await reponse.count()) await reponse.tap({ timeout: 2000 }).catch(() => {});
      else await page.touchscreen.tap(187, 200);
    }
    verifier(`causer : ${nom}`, revenu);
  }
  await page.locator('.causer .discret').tap();
  await page.waitForTimeout(800);

  // Retrouver un objet, l'exposer sur l'étagère, le toucher : chaque fois elle en dit quelque chose.
  await page.evaluate(() => {
    const e = veille.V.copier(veille.partie.etat);
    for (const o of veille.donnees.trouvailles) e.trouvailles.objets[o.id] = { n: 1, le: veille.partie.maintenant };
    e.trouvailles.prochaine = 0;
    veille.partie.etat = e;
  });
  await page.locator('button', { hasText: 'Elle a trouvé quelque chose' }).tap({ timeout: 15000 });
  await page.waitForSelector('.montee.trouvaille p');
  verifier('une trouvaille déjà connue a un commentaire', (await page.locator('.montee.trouvaille p').textContent()).length > 5);
  await page.tap('.montee.trouvaille');
  await page.waitForTimeout(1000);
  await page.evaluate(() => import('/js/etagere.js').then((m) => m.basculerExposition(veille.donnees.trouvailles[0].id)));
  await page.waitForTimeout(800);
  await page.locator('button.expose').first().tap({ force: true });
  await page.waitForTimeout(800);
  verifier('un objet exposé la fait parler', await page.evaluate(() => document.querySelector('.parole')?.textContent.length > 5));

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

  verifier(`aucune erreur dans la page ${erreurs.join(' | ')}`, erreurs.length === 0);
} finally {
  await nav.close();
  serveur.kill();
}
process.exit(rates ? 1 : 0);

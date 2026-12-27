// La métamorphose : elle se replie en graine sous le doigt, puis éclot dans une autre forme.
import * as V from '../core/index.js';
import { app, replique } from './app.js';
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { son } from './son.js';
import { parole } from './parole.js';
import { el, montrer, disposer, consigne } from './ecran.js';
import { h, typo, attendre, sortir } from './outils.js';
import { ICONES } from './icones.js';
import { garderLeDoigt } from './contact.js';
import { jouerDiscussion } from './discussion.js';
import { entrerRefuge, ajouterAppel } from './refuge.js';

const BLANC = [0.9, 0.98, 1];
const CYAN = [0.5, 0.88, 1];

ajouterAppel(() => {
  const forme = V.mueEnVue(partie.etat, partie.maintenant, donnees.formes);
  return forme && {
    cle: `mue-${forme.id}`,
    texte: 'Elle est prête à changer',
    icone: ICONES.mue,
    teinte: '#9fe9ff',
    dit: 'mue.appel',
    action: () => jouerMue(forme),
  };
});

/** Joue toute la scène. La forme n'est acquise qu'à l'éclosion : quitter avant ne fait rien perdre. */
export async function jouerMue(forme) {
  const { scene } = app;
  const avant = replique('mue.avant');
  await jouerDiscussion({ id: 'mue', debut: [avant.emotion ? `[${avant.emotion}] ${avant.texte}` : avant.texte] }, { enregistrer: false, vue: 'arrivee' });

  app.mode = 'mue';
  montrer({});
  parole.effacer();
  const v = disposer(scene, 'arrivee');
  scene.fixer(0, 0);
  scene.ressentir('tendresse', Infinity);
  consigne('Pose ton doigt sur elle, et garde-le.', `top:${v.cy + v.R * 1.9 + 40}px`);

  let prochainBattement = 0;
  let pliee = false;
  await garderLeDoigt({
    duree: 4.4,
    couleur: BLANC,
    chaque: (force) => {
      scene.lumiereCible = 1 + force * 0.45;
      scene.yeuxOuvertsCible = force > 0.12 ? 0 : 1;
      if (force > 0.05) consigne(null);
      // Elle se replie ; si le doigt part trop longtemps, elle se redéplie sans se plaindre.
      if (force > 0.26 && !pliee) {
        pliee = true;
        scene.imposerForme('graine');
        son.glitch();
      } else if (force < 0.08 && pliee) {
        pliee = false;
        scene.imposerForme(null);
      }
      const t = performance.now();
      if (force > 0.1 && t > prochainBattement) {
        prochainBattement = t + 1050 - force * 760;
        son.battement(force);
        scene.onde();
        scene.sursaut(0.12 + force * 0.2);
      }
    },
  });

  // L'éclosion.
  const { cx, cy } = scene.place;
  const eclair = h('div.eclair', { style: `--x:${cx}px;--y:${cy}px` });
  el.app.append(eclair);
  attendre(1300).then(() => eclair.remove());
  son.eclosion();
  partie.agir((e, t) => V.evoluer(e, t, forme.id));
  partie.garderMaintenant();
  scene.imposerForme(null);
  scene.incarner(forme.id);
  scene.lumiereCible = 1.35;
  scene.gerbe(cx, cy, 130, BLANC, 1.5);
  scene.geste('ondes');
  scene.sursaut(1);
  await attendre(420);
  scene.gerbe(cx, cy, 70, CYAN, 0.9);
  await attendre(1150);
  scene.lumiereCible = 1;
  scene.ressentir('surprise', Infinity);
  scene.yeuxOuvertsCible = 1;
  son.petitCri('surprise');
  await attendre(700);
  scene.fixer(-0.7, -0.5);
  await attendre(620);
  scene.fixer(0.7, -0.4);
  await attendre(620);
  scene.fixer(0, 0);
  scene.ressentir('emerveillement', Infinity);

  await montrerCarte(forme);
  await jouerDiscussion({ id: `naissance-${forme.id}`, debut: forme.naissance }, { enregistrer: false, vue: 'arrivee' });
  entrerRefuge();
}

async function montrerCarte(forme) {
  let passer;
  const touche = new Promise((r) => { passer = r; });
  const carte = h('button.montee.naissance', { onclick: () => passer(), 'aria-label': `Nouvelle forme : ${forme.nom}` },
    h('span.surtitre', {}, 'Nouvelle forme'),
    h('span.nom-forme', {}, forme.nom),
    h('span.origine', {}, typo(forme.origine)),
    h('span.plus', {}, h('span', { html: ICONES.eclat }), `+${V.REGLAGES.gains.evolution.eclats}`));
  el.app.append(carte);
  son.niveau();
  await Promise.race([touche, attendre(4600)]);
  await sortir(carte, 'sort', 300);
}

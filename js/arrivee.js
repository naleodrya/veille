// Le premier lancement : le titre, l'arrivée, le premier contact, le nom.
import { app, distance } from './app.js';
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { son } from './son.js';
import { el, montrer, disposer, consigne, mesures, estIPhone } from './ecran.js';
import { h, typo, attendre, sortir } from './outils.js';
import { ICONES } from './icones.js';
import { jouerDiscussion } from './discussion.js';
import { entrerRefuge, rafraichir } from './refuge.js';
import { nettoyerNom, ouvrirImport } from './feuilles.js';

const CYAN = [0.5, 0.88, 1];

/** L'écran titre. Le premier toucher sert aussi à autoriser le son. */
export function ecranTitre({ premiere }) {
  return new Promise((resoudre) => {
    const invite = h('div.invite', {}, 'Touche l’écran');
    const titre = h('div.titre', {}, h('h1', {}, 'VEILLE'), invite);
    const aInstaller = premiere && !mesures.installee && estIPhone();
    if (aInstaller) {
      invite.remove();
      titre.append(h('div.installe', {},
        h('h3', {}, 'Avant de commencer, installe l’app'),
        h('ol', {},
          h('li', { html: `Touche Partager ${ICONES.partager}` }),
          h('li', { html: typo(`Choisis « Sur l'écran d'accueil » ${ICONES.ajouter}`) }),
          h('li', {}, 'Ouvre Veille depuis sa nouvelle icône')),
        h('p', {}, 'L’app installée et Safari ne partagent pas la même partie : autant naître au bon endroit.'),
        h('button.verre.discret', { style: 'width:100%', onclick: (ev) => { ev.stopPropagation(); partir(); } }, 'Continuer quand même ici')));
    } else if (premiere) {
      titre.append(h('button.verre.discret', {
        style: `position:absolute;bottom:calc(var(--bas) + 16px)`,
        onclick: (ev) => { ev.stopPropagation(); son.reveiller(); ouvrirImport(); },
      }, 'J’ai déjà une partie'));
    }
    el.app.append(titre);
    let parti = false;
    async function partir() {
      if (parti) return;
      parti = true;
      son.reveiller();
      son.arrivee();
      sortir(titre, 'sort', 1100);
      await attendre(premiere ? 900 : 350);
      resoudre();
    }
    if (!aInstaller) titre.addEventListener('click', partir);
  });
}

export async function jouerArrivee() {
  const { scene } = app;
  const { arrivee } = donnees;
  app.mode = 'arrivee';
  montrer({});
  const v = disposer(scene, 'arrivee', true);
  Object.assign(scene, { anneauCible: 0, anneau: 0, yeuxOuverts: 0, yeuxOuvertsCible: 0, lumiere: 0, lumiereCible: 0 });
  scene.humeur('sereine');
  scene.imposerForme('graine');
  scene.morph = 1;
  scene.fixer(0, 0);

  // Le journal du téléphone : quelque chose essaie d'entrer.
  const journal = h('div.journal');
  el.app.append(journal);
  const heure = new Date(partie.maintenant).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  for (const ligne of arrivee.journal) {
    if (ligne.lumiere !== undefined) {
      scene.lumiereCible = ligne.lumiere;
      continue;
    }
    if (ligne.choc) {
      const cote = ligne.choc;
      scene.placer({ cx: v.cx + cote[0] * v.l * 0.40, cy: v.cy + cote[1] * v.h * 0.26 });
      await attendre(430);
      son.poc();
      scene.gerbe(scene.place.cx, scene.place.cy, 14, CYAN, 0.7);
      await attendre(260);
      continue;
    }
    son.touche();
    journal.append(h('div', {}, typo(ligne.texte.replace('{heure}', heure))));
    while (journal.children.length > 4) journal.firstChild.remove();
    await attendre(ligne.duree ?? 1300);
  }
  scene.placer({ cx: v.cx, cy: v.cy });
  await attendre(900);
  sortir(journal, 'sort', 600);

  await premierContact(v);
  await jouerDiscussion(arrivee.rencontre, { enregistrer: false, vue: 'arrivee', demande: demanderNom });

  partie.modifier((e) => {
    e.arriveeFinie = true;
    e.derniereVisite = partie.maintenant;
    e.dernierCalcul = partie.maintenant;
  });
  partie.garderMaintenant();
  rafraichir();
  entrerRefuge();
}

/** Poser le doigt sur la lumière : elle prend forme et ouvre les yeux. */
function premierContact(v) {
  const { scene } = app;
  consigne('Pose ton doigt sur la lumière, et garde-le.', `top:${v.cy + 130}px`);
  let force = 0;
  let doigt = null;
  let palier = 0;
  return new Promise((resoudre) => {
    app.gestes = {
      bas(x, y) {
        if (distance(x, y) > 1.8) return;
        doigt = { x, y, prochain: 0 };
      },
      bouge(x, y) { if (doigt) Object.assign(doigt, { x, y }); },
      haut() {
        doigt = null;
        son.finCharge();
      },
    };
    app.surImage = (dt) => {
      force = Math.max(0, force + (doigt ? dt / 3.4 : -dt / 5));
      scene.lumiereCible = 0.32 + force * 0.9;
      if (doigt) {
        son.charge(force * 0.95);
        const t = performance.now();
        if (t > doigt.prochain) {
          doigt.prochain = t + 55;
          scene.flux(doigt.x, doigt.y, 2, CYAN);
          scene.converger(1 + Math.round(force * 5), CYAN);
        }
      }
      if (force > 0.35 && palier === 0) {
        palier = 1;
        consigne(null);
        scene.onde();
        son.noeud(1);
      }
      if (force > 0.62 && palier === 1) {
        palier = 2;
        scene.imposerForme('etincelle');
        scene.onde();
        son.noeud(4);
      }
      if (force >= 1) terminer();
    };
    async function terminer() {
      app.surImage = null;
      app.gestes = null;
      consigne(null);
      scene.imposerForme(null);
      son.finCharge('parfait');
      scene.lumiereCible = 1;
      scene.geste('ondes');
      scene.gerbe(scene.place.cx, scene.place.cy, 70, CYAN, 1);
      await attendre(1300);
      // Premier regard.
      scene.ressentir('peur', Infinity);
      scene.yeuxOuvertsCible = 0.25;
      await attendre(650);
      scene.yeuxOuvertsCible = 0;
      await attendre(420);
      scene.yeuxOuvertsCible = 1;
      son.petitCri('curiosite');
      await attendre(550);
      scene.fixer(-0.75, 0.1);
      await attendre(700);
      scene.fixer(0.75, 0.2);
      await attendre(700);
      scene.fixer(0, 0);
      scene.cligner(2);
      await attendre(700);
      resoudre();
    }
  });
}

function demanderNom() {
  return new Promise((resoudre) => {
    app.scene.fixer(0, -0.25);
    const champ = h('input', { type: 'text', maxlength: 14, placeholder: 'Son nom', autocomplete: 'off', autocorrect: 'off', autocapitalize: 'words', spellcheck: 'false', enterkeyhint: 'done', 'aria-label': 'Son nom' });
    const donner = h('button.verre.plein', { type: 'submit', disabled: true }, 'Lui donner ce nom');
    const idees = h('div.idees', {}, donnees.arrivee.idees.map((n) => h('button.idee', {
      type: 'button', onclick: () => { champ.value = n; son.touche(); app.scene.parler(1); verifier(); },
    }, n)));
    const formulaire = h('form.nommer', {
      onsubmit: (ev) => {
        ev.preventDefault();
        const nom = nettoyerNom(champ.value);
        if (!nom) return;
        champ.blur();
        partie.modifier((e) => { e.nom = nom; });
        son.valider();
        app.scene.sursaut(0.8);
        app.scene.fixer(0, 0);
        app.surClavier = null;
        disposer(app.scene, 'arrivee');
        formulaire.remove();
        resoudre();
      },
    }, idees, champ, donner);
    const verifier = () => { donner.disabled = !nettoyerNom(champ.value); };
    champ.addEventListener('input', () => {
      app.scene.parler(0.9);
      son.blip('curiosite');
      verifier();
    });
    app.surClavier = (ouvert) => {
      formulaire.classList.toggle('saisie', ouvert);
      disposer(app.scene, ouvert ? 'saisie' : 'arrivee');
    };
    el.app.append(formulaire);
  });
}

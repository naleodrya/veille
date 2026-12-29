// Un souvenir remonte. Elle ferme les yeux et devient la chose dont elle se souvient ;
// son texte arrive brouillé : on le frotte du doigt, puis on lui rend les mots qui manquent.
import * as V from '../core/index.js';
import { app, dire } from './app.js';
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { son } from './son.js';
import { parole } from './parole.js';
import { el, montrer, disposer } from './ecran.js';
import { h, typo, attendre, sortir, dateTexte } from './outils.js';
import { ICONES } from './icones.js';
import { devenir } from './tenue.js';
import { jouerDiscussion } from './discussion.js';
import { entrerRefuge, ajouterAppel } from './refuge.js';
import { ajouterPage } from './feuilles.js';
import { verifierProgres } from './progres.js';
import { jouerFin } from './fins.js';
import { montrerCarte } from './cartes.js';

const SIGNES = '░▒▓/\\|—<>#·:=+*';
const signe = () => SIGNES[Math.floor(Math.random() * SIGNES.length)];
const ROSE = '#ff5fae';
const CYAN = [0.55, 0.9, 1];

ajouterAppel(() => {
  // Une fin commencée, puis interrompue : on la reprend là où elle commence.
  const { fin } = partie.etat.drapeaux;
  if (fin && !partie.etat.histoire.fin) return { cle: 'fin', texte: 'Finir cette nuit', icone: ICONES.souvenir, teinte: '#ffc98a', action: () => jouerFin(fin) };
  const s = V.souvenirEnVue(partie.etat, partie.maintenant, donnees.souvenirs);
  return s && {
    cle: `souvenir-${s.id}`,
    texte: 'Un souvenir remonte',
    icone: ICONES.souvenir,
    teinte: ROSE,
    dit: s.secret ? 'souvenir.secret' : 'souvenir.appel',
    action: () => vivreSouvenir(s),
  };
});

const remplir = (texte) => V.remplir(texte, partie.etat, partie.maintenant, { absence: partie.retour?.heures });
const bribeTrouvee = (id) => partie.etat.carnet.bribes.some((b) => b.id === id);
const texteBribe = (id) => donnees.bribes.find((b) => b.id === id)?.texte ?? '';

/** Les mots proposés, dans un ordre mélangé mais toujours le même. */
function ordreMots(souvenir, i) {
  const rang = (mot) => V.melanger(V.empreinte(`${souvenir.id}/${i}/${mot}`));
  return [...souvenir.trous[i].mots].sort((a, b) => rang(a) - rang(b));
}

/* ------------------------------ La scène ------------------------------ */

/** Joue un souvenir du début à la fin. Rien n'est gardé avant la fin : quitter en route ne perd rien. */
export async function vivreSouvenir(souvenir) {
  const { scene } = app;
  const { chapitre } = souvenir;
  const premier = !chapitre.secret && chapitre.souvenirs[0] === souvenir && !partie.etat.histoire.souvenirs[souvenir.id];
  if (premier) await carteChapitre(chapitre);

  const discussion = (debut) => ({ id: `souvenir-${souvenir.id}`, debut, suites: souvenir.suites });
  const avant = await jouerDiscussion(discussion(souvenir.avant), { enregistrer: false });
  if (avant.reporte) {
    remettreADemain(souvenir);
    return;
  }
  const mots = await reconstituer(souvenir);
  // Elle réagit aux mots choisis, qui ne sont pas encore dans la partie.
  const provisoire = V.restaurer(partie.etat, partie.maintenant, souvenir, mots, avant);
  const apres = await jouerDiscussion(discussion(souvenir.apres), { enregistrer: false, etat: provisoire });
  if (apres.reporte) {
    remettreADemain(souvenir);
    return;
  }
  partie.agir((e, t) => V.restaurer(e, t, souvenir, mots, avant, apres));
  partie.garderMaintenant();
  devenir(null);
  if (apres.drapeaux.fin) {
    await jouerFin(apres.drapeaux.fin);
    return;
  }
  entrerRefuge();
  const reste = chapitre.souvenirs.filter((s) => !partie.etat.histoire.souvenirs[s.id]).length;
  son.carnet();
  scene.gerbe(scene.place.cx, scene.place.cy, 26, CYAN, 0.7);
  if (!reste && !chapitre.secret) await carteFinChapitre(chapitre);
  verifierProgres();
}

function remettreADemain(souvenir) {
  partie.agir((e, t) => V.reporter(e, t, souvenir.id));
  devenir(null);
  entrerRefuge();
}

async function carteChapitre(chapitre) {
  app.mode = 'souvenir';
  app.gestes = null;
  montrer({});
  parole.effacer();
  app.scene.sombreCible = 0.72;
  son.chapitre();
  await montrerCarte(h('button.chapitre', {},
    h('span.surtitre', {}, `Chapitre ${donnees.histoire.indexOf(chapitre) + 1}`),
    h('span.nom-chapitre', {}, typo(chapitre.titre)),
    h('span.trait')), 4200);
  app.scene.sombreCible = 0;
}

async function carteFinChapitre(chapitre) {
  son.niveau();
  await montrerCarte(h('button.montee.naissance', {},
    h('span.surtitre', {}, 'Chapitre remis en ordre'),
    h('span.nom-chapitre', {}, typo(chapitre.titre)),
    h('span.origine', {}, typo(chapitre.fin))), 5200);
}

/** L'objet, le texte brouillé, les trous. Renvoie les mots choisis. */
async function reconstituer(souvenir) {
  const { scene } = app;
  app.mode = 'souvenir';
  app.gestes = null;
  montrer({});
  parole.effacer();
  disposer(scene, 'souvenir');
  scene.anneauCible = 0;
  scene.fixer(0, 0);
  scene.brouillage = 1;
  son.glitch();
  devenir(souvenir.image);

  const { texte, lettres, trous } = composer(souvenir);
  const aide = h('div.memoire-aide');
  const panneau = h('div.memoire', {}, h('div.surtitre', {}, typo(souvenir.titre)), texte, aide);
  el.app.append(panneau);
  await attendre(app.reglages.calme ? 200 : 900);

  if (!Object.keys(partie.etat.histoire.souvenirs).length) aide.append(h('p.indice', {}, 'Frotte le texte du bout du doigt.'));
  await frotter(panneau, lettres, () => aide.replaceChildren());
  son.friture(0);
  scene.brouillage = trous.length ? 0.22 : 0;
  scene.onde();

  const mots = await rendreMots(souvenir, trous, aide);
  app.surImage = null;
  scene.brouillage = 0;
  // Les cases s'effacent et le texte se referme : on le fait pendant qu'il est invisible.
  texte.classList.add('passe');
  await attendre(240);
  texte.classList.replace('passe', 'entier');
  son.souvenirRemis();
  scene.geste('ondes');
  scene.gerbe(scene.place.cx, scene.place.cy, 60, [1, 0.78, 0.5], 0.9);
  aide.replaceChildren(h('div.suite.vue', { html: ICONES.suite }));
  await attendre(700);
  await new Promise((r) => { panneau.addEventListener('pointerdown', r, { once: true }); });
  son.touche();
  devenir(null);
  sortir(panneau, 'sort', 420);
  return mots;
}

/** Fabrique le paragraphe : une balise par lettre à frotter, un bouton par trou. */
export function composer(souvenir) {
  const lettres = [];
  const trous = [];
  const texte = h('p.memoire-texte', { 'aria-label': 'Souvenir brouillé' });
  for (const mot of typo(remplir(souvenir.texte)).split(/( )/)) {
    if (mot === ' ') {
      texte.append(' ');
      continue;
    }
    const bloc = h('span.mot');
    for (const bout of mot.split(/(\{\d\})/)) {
      const m = /^\{(\d)\}$/.exec(bout);
      if (m) {
        const i = Number(m[1]);
        // Toutes les réponses sont là, invisibles : le trou a tout de suite la bonne largeur.
        const trou = h('button.trou', { type: 'button', 'aria-label': 'Mot manquant' }, souvenir.trous[i].mots.map((x) => h('span', {}, typo(x))));
        trous[i] = trou;
        bloc.append(trou);
      } else {
        for (const c of bout) {
          const e = h('i', { 'data-g': signe() }, c);
          lettres.push({ el: e, c, x: 0, y: 0, net: 0, vu: false });
          bloc.append(e);
        }
      }
    }
    texte.append(bloc);
  }
  return { texte, lettres, trous };
}

/** On frotte : chaque passage du doigt nettoie les lettres proches. Sans y toucher, ça revient tout seul, lentement. */
function frotter(panneau, lettres, commencer) {
  const { scene } = app;
  const total = lettres.length;
  let nettes = 0;
  let precedent = null;
  let commence = false;
  let fini = false;
  let force = 0;
  let dernier = performance.now() + 3000;
  let prochainSigne = 0;
  let prochainSon = 0;
  let seule = 0;

  const mesurer = () => {
    for (const l of lettres) {
      const r = l.el.getBoundingClientRect();
      l.x = r.left + r.width / 2;
      l.y = r.top + r.height / 2;
    }
  };
  mesurer();
  const observateur = new ResizeObserver(mesurer);
  observateur.observe(panneau);

  const reveler = (l) => {
    if (l.vu) return;
    l.vu = true;
    l.el.className = 'net';
    nettes += 1;
    const t = performance.now();
    if (t > prochainSon) {
      prochainSon = t + 42;
      son.lettre(nettes);
    }
    if (nettes % 7 === 0) scene.gerbe(l.x, l.y, 2, CYAN, 0.28);
  };
  const passer = (x, y) => {
    for (const l of lettres) {
      if (l.vu) continue;
      const d = ((x - l.x) / 42) ** 2 + ((y - l.y) / 27) ** 2;
      if (d > 1) continue;
      l.net += 0.14 + 0.18 * (1 - d);
      if (l.net >= 1) reveler(l);
      else if (l.net > 0.45 && l.el.className !== 'presque') {
        l.el.className = 'presque';
        l.el.dataset.g = l.c;
      }
    }
  };
  const toucher = (ev) => {
    dernier = performance.now();
    if (!commence) {
      commence = true;
      commencer();
    }
    const points = ev.type === 'pointermove' ? ev.getCoalescedEvents?.() ?? [ev] : [ev];
    for (const p of points.length ? points : [ev]) {
      const x = p.clientX;
      const y = p.clientY;
      if (precedent) {
        const long = Math.hypot(x - precedent.x, y - precedent.y);
        const pas = Math.ceil(long / 11);
        for (let i = 1; i <= pas; i++) passer(precedent.x + ((x - precedent.x) * i) / pas, precedent.y + ((y - precedent.y) * i) / pas);
        force = Math.min(1, force + long / 90);
      } else passer(x, y);
      precedent = { x, y };
    }
  };

  return new Promise((resoudre) => {
    const bas = (ev) => {
      son.reveiller();
      panneau.setPointerCapture?.(ev.pointerId);
      precedent = null;
      toucher(ev);
    };
    const bouge = (ev) => { if (precedent) toucher(ev); };
    const haut = () => { precedent = null; };
    panneau.addEventListener('pointerdown', bas);
    panneau.addEventListener('pointermove', bouge);
    panneau.addEventListener('pointerup', haut);
    panneau.addEventListener('pointercancel', haut);

    app.surImage = (dt) => {
      const t = performance.now();
      const part = nettes / total;
      force = Math.max(0, force - dt * 2.4);
      son.friture((1 - part) * (0.18 + force * 0.82) + 0.001);
      scene.brouillage = 0.24 + 0.76 * (1 - part);
      if (t > prochainSigne && !app.reglages.calme) {
        prochainSigne = t + 85;
        for (let i = 0; i < 16; i++) {
          const l = lettres[Math.floor(Math.random() * total)];
          if (l.net < 0.45) l.el.dataset.g = signe();
        }
      }
      // Personne ne frotte depuis un moment : le souvenir revient seul, sans se presser.
      if (!fini && t - dernier > 3600) {
        seule += dt * 16;
        for (const l of lettres) {
          if (seule < 1) break;
          if (l.vu) continue;
          seule -= 1;
          reveler(l);
        }
      }
      if (!fini && part > 0.84) {
        fini = true;
        panneau.classList.add('nette');
      }
      if (fini) {
        let n = Math.ceil(total * dt * 0.7);
        for (const l of lettres) {
          if (!n) break;
          if (l.vu) continue;
          n -= 1;
          reveler(l);
        }
        if (nettes >= total) {
          app.surImage = null;
          observateur.disconnect();
          panneau.removeEventListener('pointerdown', bas);
          panneau.removeEventListener('pointermove', bouge);
          panneau.removeEventListener('pointerup', haut);
          panneau.removeEventListener('pointercancel', haut);
          resoudre();
        }
      }
    };
  });
}

/** Les trous, l'un après l'autre. Un mot choisi peut encore changer tant qu'on n'a pas validé. */
export function rendreMots(souvenir, trous, aide, depart = []) {
  const mots = [...depart];
  if (!trous.length) return Promise.resolve([]);
  return new Promise((resoudre) => {
    const activer = (i) => {
      trous.forEach((t, k) => t.classList.toggle('actif', k === i));
      if (i < 0) {
        aide.replaceChildren(h('p.indice', {}, 'Touche un mot pour le changer.'), h('button.verre.plein', {
          onclick: () => {
            trous.forEach((t) => { t.disabled = true; });
            resoudre(mots);
          },
        }, 'Garder ces mots'));
        return;
      }
      const { bribe } = souvenir.trous[i];
      aide.replaceChildren(
        ...(bribe ? [bribeTrouvee(bribe)
          ? h('p.indice', {}, h('b', {}, 'Bribe '), typo(texteBribe(bribe)))
          : h('p.indice.absente', {}, typo('Une bribe aiderait. Il en remonte en réparant des fragments.'))] : []),
        h('div.mots', {}, ordreMots(souvenir, i).map((mot) => h(`button.verre${mots[i] === mot ? '.choisie' : ''}`, { onclick: () => choisir(i, mot) }, typo(mot)))));
    };
    const choisir = (i, mot) => {
      mots[i] = mot;
      remplirTrou(trous[i], souvenir.trous[i].mots.indexOf(mot));
      son.motRendu(i);
      app.scene.onde();
      app.scene.brouillage = Math.max(0, app.scene.brouillage - 0.07);
      const reste = trous.findIndex((_, k) => mots[k] === undefined);
      activer(reste);
    };
    trous.forEach((t, i) => t.addEventListener('click', () => {
      if (t.disabled) return;
      son.touche();
      activer(i);
    }));
    trous.forEach((t, i) => { if (mots[i] !== undefined) remplirTrou(t, souvenir.trous[i].mots.indexOf(mots[i])); });
    activer(trous.findIndex((_, k) => mots[k] === undefined));
  });
}

function remplirTrou(trou, n) {
  [...trou.children].forEach((s, k) => s.classList.toggle('choisi', k === n));
  trou.classList.add('rempli');
}

/* ------------------------------ Le carnet ------------------------------ */

/** Quand viendra le prochain. Jamais ce qu'il est. */
const ATTENTES = {
  rien: () => 'Quelque chose remonte. Regarde au pied de sa lumière.',
  lien: ({ lien }) => `Le prochain attend que vous vous connaissiez mieux : lien à ${Math.floor(partie.etat.jauges.lien)} % sur ${lien}.`,
  jours: ({ jours }) => `Le prochain remontera dans ${jours} jours.`,
  soir: () => 'Le prochain préfère le soir.',
  demain: () => 'Le prochain remontera demain.',
};
function prochainSouvenir() {
  const a = V.attenteSouvenir(partie.etat, partie.maintenant, donnees.souvenirs);
  return a && h('p.prochain-souvenir', {}, typo(ATTENTES[a.attend](a)));
}

/** Une bribe retrouvée contredit un mot : la première, ou null. */
function bribeQuiCloche(souvenir) {
  const garde = partie.etat.histoire.souvenirs[souvenir.id];
  const i = (souvenir.trous ?? []).findIndex((t, k) => t.bribe && bribeTrouvee(t.bribe) && V.motFaux(t, garde.mots[k], partie.etat.drapeaux));
  return i < 0 ? null : souvenir.trous[i].bribe;
}

ajouterPage({
  cle: 'souvenirs',
  nom: 'Souvenirs',
  rendre(contenu, revenir) {
    const faits = partie.etat.histoire.souvenirs;
    const commences = donnees.histoire.filter((c) => c.souvenirs.some((s) => faits[s.id]));
    contenu.scrollTop = 0;
    if (!commences.length) {
      contenu.replaceChildren(h('div.vide', {}, typo('Rien encore. Les siens remontent un par un, dans l’ordre.')), prochainSouvenir() ?? '');
      return;
    }
    const lignes = commences.reverse().flatMap((c) => {
      const n = c.souvenirs.filter((s) => faits[s.id]).length;
      return [
        h('div.groupe.surtitre.titre-chapitre', {}, h('span', {}, typo(c.titre)), c.secret ? null : h('span', {}, `${n} / ${c.souvenirs.length}`)),
        ...c.souvenirs.filter((s) => faits[s.id] || !c.secret).map((s) => (faits[s.id]
          ? h(`button.ligne.souvenir${bribeQuiCloche(s) ? '.cloche' : ''}`, { onclick: () => { son.touche(); relire(contenu, s, () => this.rendre(contenu, revenir)); } },
            h('strong', {}, typo(s.titre)), h('time', {}, dateTexte(faits[s.id].le)))
          : h('div.ligne.souvenir.perdu', {}, h('span', {}, '· · ·')))),
      ];
    });
    contenu.replaceChildren(prochainSouvenir() ?? '', ...lignes);
    const derniere = donnees.souvenirs.find((s) => s.derniere);
    // Une scène ne démarre que depuis le refuge : le carnet s'ouvre aussi pendant la veille.
    if (faits[derniere?.id] && app.mode === 'libre') {
      contenu.append(h('div.pile', {}, h('button.verre', {
        onclick: () => {
          app.feuille?.fermer();
          vivreSouvenir(derniere);
        },
      }, 'Revivre la dernière nuit')));
    }
  },
});

/** Relire un souvenir, et changer un mot si on a changé d'avis. */
function relire(contenu, souvenir, revenir) {
  const garde = partie.etat.histoire.souvenirs[souvenir.id];
  const { texte, lettres, trous } = composer(souvenir);
  for (const l of lettres) l.el.className = 'net';
  texte.classList.add('relu');
  texte.setAttribute('aria-label', 'Souvenir');
  const aide = h('div.memoire-aide');
  const cloche = bribeQuiCloche(souvenir);
  trous.forEach((t, i) => {
    remplirTrou(t, souvenir.trous[i].mots.indexOf(garde.mots[i]));
    t.disabled = true;
    if (V.motFaux(souvenir.trous[i], garde.mots[i], partie.etat.drapeaux)) t.classList.add('tremble');
  });
  const changer = h('button.verre', {
    onclick: async () => {
      trous.forEach((t) => { t.disabled = false; t.classList.remove('tremble'); });
      const mots = await rendreMots(souvenir, trous, aide, garde.mots);
      terminer(mots);
    },
  }, 'Changer un mot');
  aide.append(
    ...(cloche ? [h('p.indice', {}, h('b', {}, 'Bribe '), typo(texteBribe(cloche))), h('p.indice.absente', {}, typo('Elle ne va pas tout à fait avec ce souvenir.'))] : []),
    ...(trous.length && !souvenir.derniere ? [changer] : []));

  function terminer(mots) {
    const avant = garde.faux;
    const change = mots.some((m, i) => m !== garde.mots[i]);
    if (!change) {
      revenir();
      return;
    }
    partie.agir((e, t) => V.restaurer(e, t, souvenir, mots));
    partie.garderMaintenant();
    const apres = partie.etat.histoire.souvenirs[souvenir.id].faux;
    son.souvenirRemis();
    app.feuille?.fermer();
    attendre(420).then(() => {
      if (app.mode === 'libre') dire(apres < avant ? 'souvenir.corrige' : 'souvenir.change', { attendre: 4200 });
    });
    verifierProgres();
  }

  contenu.scrollTop = 0;
  contenu.replaceChildren(
    h('button.retour', { onclick: () => { son.fermer(); revenir(); } }, h('span', { html: ICONES.suite }), 'Tous les souvenirs'),
    h('h3.nom-souvenir', {}, typo(souvenir.titre)),
    texte, aide);
}

// Le mode développeur, caché : sept touches sur le numéro de version, dans les réglages.
import * as V from '../core/index.js';
import horloge from './horloge.js';
import { app } from './app.js';
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { el, message, mesures, JAUGES_ANNEAU, EMOTIONS_VUES } from './ecran.js';
import { h, typo } from './outils.js';
import { ouvrirFeuille } from './feuilles.js';
import { commencerEssai, enEssai, finirEssai, lireDeCote } from './stockage.js';
import { reprendreCopie, decrire } from './copies.js';
import { EXPRESSIONS, HUMEURS } from './rendu/expressions.js';
import { jouerDiscussion } from './discussion.js';
import { habiller } from './tenue.js';
import { entrerRefuge, rafraichir } from './refuge.js';
import { jouer } from './jeux/moteur.js';
import { verifierProgres } from './progres.js';
import { jouerMue } from './mue.js';
import { vivreSouvenir } from './souvenirs.js';
import { jouerFin } from './fins.js';
import { essayerTemps } from './temps.js';
import { jouerImprevu } from './imprevus.js';
import { GESTES_VIE, essayerGeste } from './vie.js';

let temoin = null;
let tempsRang = -1;
let imprevuRang = -1;
let gesteRang = -1;

/** Rappelle à l'écran que ce n'est pas la vraie partie, ou pas l'heure réelle. */
export function montrerTemoin() {
  if (!horloge.truquee && !enEssai()) {
    temoin?.remove();
    temoin = null;
    return;
  }
  if (!temoin) {
    temoin = h('div.drapeau-temps');
    el.app.prepend(temoin); // sous les panneaux
  }
  if (!horloge.truquee) {
    temoin.textContent = 'Partie d’essai';
    return;
  }
  const d = new Date(partie.maintenant);
  temoin.textContent = `Temps modifié : ${d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })} ${d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}${horloge.vitesse > 1 ? `, x${horloge.vitesse}` : ''}`;
}

export function ouvrirAtelier() {
  const { contenu } = ouvrirFeuille('Atelier', { grande: true, classe: '.atelier' });

  // Avant le premier changement, la vraie partie est mise à l'abri ; elle y reste jusqu'à ce qu'on la reprenne.
  const essayer = (action) => async (...a) => {
    if (!await commencerEssai(partie.etat, partie.maintenant)) {
      message('Impossible de mettre ta partie à l’abri. Exporte-la d’abord.');
      return;
    }
    await action(...a);
    majAbri();
    montrerTemoin();
  };
  const puce = (texte, action, active) => {
    const b = h(`button.puce${active ? '.active' : ''}`, { onclick: () => essayer(action)(b) }, texte);
    return b;
  };
  const apercu = (texte, action) => h('button.puce', { onclick: action }, texte); // ne change rien à la partie

  const abri = h('div.abri');
  const majAbri = async () => {
    const essai = enEssai();
    if (abri.dataset.essai === String(essai)) return;
    abri.dataset.essai = String(essai);
    if (!essai) {
      abri.replaceChildren(h('p', {}, typo('Rien n’est changé pour l’instant. Au premier essai, ta vraie partie est mise à l’abri, et tu la reprends ici.')));
      return;
    }
    const copie = await lireDeCote('avant-essai');
    abri.replaceChildren(
      h('strong', {}, 'Partie d’essai'),
      h('p', {}, typo(copie ? `Ta vraie partie est à l’abri : ${decrire(copie)}.` : 'La copie de ta vraie partie est introuvable. Regarde dans Réglages, Ta partie, Copies de secours.')),
      ...(copie ? [h('button.verre.plein', { onclick: () => reprendreCopie(copie) }, 'Rendre ma vraie partie')] : []),
      h('button.verre.discret', {
        onclick: () => {
          horloge.revenirAuReel();
          finirEssai();
          partie.etat = V.avancer(partie.etat, partie.maintenant);
          partie.garder();
          rafraichir();
          maj();
          majAbri();
          message('C’est ta partie, maintenant.');
        },
      }, 'Garder celle-ci à la place'));
  };

  const etatTexte = h('pre');
  const maj = () => {
    const e = partie.etat;
    etatTexte.textContent = [
      `heure du jeu   ${new Date(partie.maintenant).toLocaleString('fr-FR')}`,
      `humeur         ${V.humeur(e)}   besoin ${V.besoin(e) ?? 'aucun'}`,
      `jour           ${V.jourDepuisArrivee(e, partie.maintenant)}   visites ${e.jours.visites}   lien du jour ${e.jour.lien.toFixed(2)}`,
      `discussions    ${Object.keys(e.discussions).length} vues sur ${donnees.discussions.length}   aujourd'hui ${e.jour.discussions}`,
      `souvenirs      ${Object.keys(e.histoire.souvenirs).length} sur ${donnees.souvenirs.length}   mots de travers ${V.totalFaux(e)}   fin ${e.histoire.fin ?? 'aucune'}`,
      `plante         ${e.plante.fleurs.length} fleurs   bouton ${Math.round(V.bouton(e) * 100)} %   éclats ${e.eclats}`,
      `penchants      ${Object.entries(e.penchants).map(([k, v]) => `${k} ${v}`).join(', ')}`,
      `images/s       ${Math.round(app.scene.mesures.ips)}   finesse ${app.scene.qualite.toFixed(2)}`,
    ].join('\n');
    for (const [cle, champ] of Object.entries(curseurs)) {
      const v = Math.round(e.jauges[cle] ?? e.emotions[cle]);
      if (document.activeElement !== champ.input) champ.input.value = v;
      champ.sortie.textContent = v;
    }
    montrerTemoin();
  };

  const passer = (heures) => {
    horloge.avancer(heures * V.HEURE);
    partie.etat = V.avancer(partie.etat, partie.maintenant);
    partie.garder();
    rafraichir();
    maj();
  };
  const absent = (heures) => {
    horloge.avancer(heures * V.HEURE);
    partie.garderMaintenant();
    setTimeout(() => location.reload(), 200);
  };

  const curseurs = {};
  const jauges = ['energie', 'lien', ...V.EMOTIONS].map((cle) => {
    const { nom } = EMOTIONS_VUES[cle] ?? JAUGES_ANNEAU.find((j) => j.cle === cle);
    const input = h('input', { type: 'range', min: 0, max: 100, 'aria-label': nom });
    const sortie = h('span');
    input.addEventListener('input', essayer(() => {
      partie.modifier((e) => { (EMOTIONS_VUES[cle] ? e.emotions : e.jauges)[cle] = Number(input.value); });
      rafraichir();
      maj();
    }));
    curseurs[cle] = { input, sortie };
    return h('label', {}, nom, input, sortie);
  });

  const recherche = h('input', { type: 'search', placeholder: 'Chercher une discussion', style: 'margin:8px 0' });
  const liste = h('div.rangee');
  const filtrer = () => {
    const q = recherche.value.toLowerCase();
    liste.replaceChildren(...donnees.discussions
      .filter((d) => !q || d.id.includes(q) || d.pensee.toLowerCase().includes(q) || d.theme === q)
      .slice(0, q ? 60 : 18)
      .map((d) => puce(`${partie.etat.discussions[d.id] ? '✓ ' : ''}${d.id}`, async () => {
        app.feuille.fermer();
        await jouerDiscussion(d);
        entrerRefuge();
      })));
  };
  recherche.addEventListener('input', filtrer);

  contenu.append(
    abri,
    h('div.surtitre', {}, 'Ce qui change'),
    h('div.rangee', {},
      apercu('Temps suivant', () => { tempsRang = (tempsRang + 1) % donnees.temps.length; essayerTemps(donnees.temps[tempsRang].id); message(donnees.temps[tempsRang].nom); }),
      apercu('Geste suivant', () => { gesteRang = (gesteRang + 1) % GESTES_VIE.length; app.feuille.fermer(); essayerGeste(GESTES_VIE[gesteRang]); }),
      puce('Imprévu suivant', () => { imprevuRang = (imprevuRang + 1) % donnees.imprevus.length; app.feuille.fermer(); jouerImprevu(donnees.imprevus[imprevuRang]); }),
      puce('Étape de chantier', () => { partie.modifier((e) => { e.chantier.points = 99; e.chantier.jour = 0; V.vivre(e, 'jeu'); }); maj(); })),
    h('div.surtitre', {}, 'Vitesse du temps'),
    h('div.rangee', {}, [[1, 'x1'], [60, 'x60'], [600, 'x600'], [3600, 'x3600']].map(([v, t]) => puce(t, (choisie) => {
      horloge.accelerer(v);
      for (const b of choisie.parentNode.children) b.classList.toggle('active', b === choisie);
      maj();
    }, horloge.vitesse === v))),
    h('div.surtitre', {}, 'Avancer, en restant là'),
    h('div.rangee', {}, puce('+1 h', () => passer(1)), puce('+6 h', () => passer(6)), puce('+1 jour', () => passer(24)),
      puce('Heure réelle', () => { horloge.revenirAuReel(); passer(0); })),
    h('div.surtitre', {}, 'Partir, puis revenir'),
    h('div.rangee', {}, puce('2 h', () => absent(2)), puce('1 jour', () => absent(24)), puce('2 jours', () => absent(48)), puce('5 jours (hiberne)', () => absent(120))),
    h('div.surtitre', {}, 'Jauges et émotions'), ...jauges,
    h('div.rangee', {},
      puce('+1 fragment', () => { partie.modifier((e) => V.ajouterFragment(e)); rafraichir(); maj(); }),
      puce('Remettre le jour à zéro', () => {
        partie.modifier((e) => { e.jour = V.journeeVide(e.jour.numero); });
        verifierProgres();
        rafraichir();
        maj();
      }),
      puce('Oublier les discussions', () => { partie.modifier((e) => { e.discussions = {}; e.jour.propositions = []; e.jour.discussions = 0; }); rafraichir(); maj(); }),
      puce('Rejouer l’arrivée', () => { partie.modifier((e) => { e.arriveeFinie = false; }); partie.garderMaintenant(); setTimeout(() => location.reload(), 200); })),
    h('div.surtitre', {}, 'Récompenses'),
    h('div.rangee', {},
      puce('+500 éclats', () => { partie.modifier((e) => { e.eclats += 500; }); maj(); }),
      puce('+1 fleur', () => {
        partie.modifier((e) => {
          const s = Object.keys(V.REGLAGES.plante.sortes);
          e.plante.fleurs.push({ sorte: s[Math.floor(Math.random() * s.length)], de: e.jour.numero, a: e.jour.numero, emotion: V.dominante(e).cle });
        });
        rafraichir();
        maj();
      }),
      puce('Oublier les achats', () => {
        partie.modifier((e) => { e.possede = {}; e.gouts = {}; e.tenue = V.creerEtat({ maintenant: 0 }).tenue; });
        habiller();
        maj();
      })),
    h('div.surtitre', {}, 'Évolutions'),
    h('div.rangee', {},
      ...donnees.formes.map((f) => puce(`${partie.etat.formes.vues[f.id] ? '✓ ' : ''}${f.nom}`, () => {
        app.feuille.fermer();
        jouerMue(f);
      })),
      puce('Oublier les formes', () => { partie.modifier((e) => { e.formes = V.creerEtat({ maintenant: e.creeLe }).formes; e.formes.vues.etincelle = e.creeLe; }); habiller(); maj(); })),
    h('div.surtitre', {}, 'Souvenirs (ça dévoile l’histoire)'),
    h('div.rangee', {},
      ...donnees.souvenirs.map((s) => puce(`${partie.etat.histoire.souvenirs[s.id] ? '✓ ' : ''}${s.id}`, () => {
        app.feuille.fermer();
        vivreSouvenir(s);
      })),
      puce('Remplir jusqu’à la dernière nuit', () => {
        for (const s of donnees.souvenirs) {
          if (!s.secret && !s.derniere && !partie.etat.histoire.souvenirs[s.id]) partie.agir((e, t) => V.restaurer(e, t, s, (s.trous ?? []).map((x) => V.motJuste(x, e.drapeaux) ?? x.mots[0])));
        }
        rafraichir();
        maj();
      }),
      puce('Oublier l’histoire', () => {
        partie.modifier((e) => {
          e.histoire = V.creerEtat({ maintenant: e.creeLe }).histoire;
          delete e.drapeaux.fin;
        });
        rafraichir();
        maj();
      })),
    h('div.rangee', {}, donnees.fins.map((f) => puce(`Fin : ${f.id}`, () => { app.feuille.fermer(); jouerFin(f.id); }))),
    h('div.surtitre', {}, 'Mini-jeux'),
    h('div.rangee', {}, donnees.jeux.map((j) => puce(j.nom, () => { app.feuille.fermer(); jouer(j); }))),
    h('div.surtitre', {}, 'Expressions'),
    h('div.rangee', {}, Object.keys(EXPRESSIONS).map((n) => apercu(n, () => app.scene.ressentir(n, 6)))),
    h('div.surtitre', {}, 'Humeurs (aperçu)'),
    h('div.rangee', {}, Object.keys(HUMEURS).map((n) => apercu(n, () => app.scene.humeur(n)))),
    h('div.surtitre', {}, 'Discussions'), recherche, liste,
    h('div.surtitre', {}, 'État'), etatTexte,
    h('div.surtitre', { style: 'margin-top:14px' }, 'Diagnostic de l’écran'), h('pre', {}, diagnostic()),
  );
  filtrer();
  maj();
  majAbri();
  const minuterie = setInterval(() => (contenu.isConnected ? maj() : clearInterval(minuterie)), 500);
}

/** De quoi comprendre un problème d'affichage à distance, avec une simple capture. */
function diagnostic() {
  const vv = globalThis.visualViewport;
  return typo([
    `écran ${screen.width}x${screen.height}  densité ${devicePixelRatio}`,
    `fenêtre ${innerWidth}x${innerHeight}  visible ${vv ? `${Math.round(vv.width)}x${Math.round(vv.height)} décalage ${Math.round(vv.offsetTop)}` : '?'}`,
    `marges iOS haut ${mesures.envHaut} bas ${mesures.envBas}  utilisées ${mesures.haut} et ${mesures.bas}`,
    `clavier ${mesures.clavier} (au dernier passage)`,
    `racine ${Math.round(document.documentElement.getBoundingClientRect().height)}  installée ${mesures.installee ? 'oui' : 'non'}`,
    `lumière étendue ${app.scene.format.riche ? 'oui' : 'non'}`,
    navigator.userAgent,
  ].join('\n'));
}

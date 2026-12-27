// Le mode développeur, caché : sept touches sur le numéro de version, dans les réglages.
import * as V from '../core/index.js';
import horloge from './horloge.js';
import { app } from './app.js';
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { el, message, mesures } from './ecran.js';
import { h, typo } from './outils.js';
import { ouvrirFeuille } from './feuilles.js';
import { mettreDeCote, reprendreDeCote } from './stockage.js';
import { EXPRESSIONS, HUMEURS } from './rendu/expressions.js';
import { jouerDiscussion } from './discussion.js';
import { habiller } from './tenue.js';
import { entrerRefuge, rafraichir } from './refuge.js';
import { jouer } from './jeux/moteur.js';
import { verifierProgres } from './progres.js';
import { jouerMue } from './mue.js';
import { vivreSouvenir } from './souvenirs.js';
import { jouerFin } from './fins.js';

let temoin = null;

/** Rappelle à l'écran que l'heure du jeu n'est pas l'heure réelle. */
export function montrerTemoin() {
  if (!horloge.truquee) {
    temoin?.remove();
    temoin = null;
    return;
  }
  if (!temoin) {
    temoin = h('div.drapeau-temps');
    el.app.append(temoin);
  }
  const d = new Date(partie.maintenant);
  temoin.textContent = `Temps modifié : ${d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })} ${d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}${horloge.vitesse > 1 ? `, x${horloge.vitesse}` : ''}`;
}

export async function ouvrirAtelier() {
  // La vraie partie est mise à l'abri la première fois qu'on touche au temps.
  if (!horloge.truquee) await mettreDeCote(partie.etat, partie.maintenant, 'avant-atelier');
  const { contenu } = ouvrirFeuille('Atelier', { grande: true, classe: '.atelier' });
  const puce = (texte, action, active) => h(`button.puce${active ? '.active' : ''}`, { onclick: action }, texte);

  const etatTexte = h('pre');
  const maj = () => {
    const e = partie.etat;
    etatTexte.textContent = [
      `heure du jeu   ${new Date(partie.maintenant).toLocaleString('fr-FR')}`,
      `humeur         ${V.humeur(e)}   besoin ${V.besoin(e) ?? 'aucun'}`,
      `jour           ${V.jourDepuisArrivee(e, partie.maintenant)}   visites ${e.jours.visites}   lien du jour ${e.jour.lien.toFixed(2)}`,
      `discussions    ${Object.keys(e.discussions).length} vues sur ${donnees.discussions.length}   aujourd'hui ${e.jour.discussions}`,
      `souvenirs      ${Object.keys(e.histoire.souvenirs).length} sur ${donnees.souvenirs.length}   mots de travers ${V.totalFaux(e)}   fin ${e.histoire.fin ?? 'aucune'}`,
      `niveau ${V.niveau(e).niveau}   éclats ${e.eclats}   xp ${e.xp}   penchants ${Object.entries(e.penchants).map(([k, v]) => `${k} ${v}`).join(', ')}`,
      `images/s       ${Math.round(app.scene.mesures.ips)}   finesse ${app.scene.qualite.toFixed(2)}`,
    ].join('\n');
    for (const [cle, champ] of Object.entries(curseurs)) {
      const v = Math.round(e.jauges[cle]);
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
  const jauges = ['energie', 'stabilite', 'curiosite', 'lien'].map((cle) => {
    const input = h('input', { type: 'range', min: 0, max: 100, 'aria-label': cle });
    const sortie = h('span');
    input.addEventListener('input', () => {
      partie.modifier((e) => { e.jauges[cle] = Number(input.value); });
      rafraichir();
      maj();
    });
    curseurs[cle] = { input, sortie };
    return h('label', {}, cle, input, sortie);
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
    h('div.surtitre', {}, 'Vitesse du temps'),
    h('div.rangee', {}, [[1, 'x1'], [60, 'x60'], [600, 'x600'], [3600, 'x3600']].map(([v, t]) => puce(t, (ev) => {
      horloge.accelerer(v);
      for (const b of ev.currentTarget.parentNode.children) b.classList.toggle('active', b === ev.currentTarget);
      maj();
    }, horloge.vitesse === v))),
    h('div.surtitre', {}, 'Avancer, en restant là'),
    h('div.rangee', {}, puce('+1 h', () => passer(1)), puce('+6 h', () => passer(6)), puce('+1 jour', () => passer(24))),
    h('div.surtitre', {}, 'Partir, puis revenir'),
    h('div.rangee', {}, puce('2 h', () => absent(2)), puce('1 jour', () => absent(24)), puce('2 jours', () => absent(48)), puce('5 jours (hiberne)', () => absent(120))),
    h('div.surtitre', {}, 'Retour à la normale'),
    h('div.rangee', {},
      puce('Heure réelle', () => {
        horloge.revenirAuReel();
        partie.etat = V.avancer(partie.etat, partie.maintenant);
        partie.garder();
        rafraichir();
        maj();
      }),
      puce('Rendre ma vraie partie', async () => {
        const ancienne = await reprendreDeCote('avant-atelier');
        if (!ancienne) {
          message('Aucune copie mise de côté.');
          return;
        }
        horloge.revenirAuReel();
        partie.etat = ancienne;
        partie.quitter();
        setTimeout(() => location.reload(), 250);
      })),
    h('div.surtitre', {}, 'Jauges'), ...jauges,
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
      puce('+1 niveau', () => {
        partie.modifier((e) => { const n = V.niveau(e); e.xp += n.pour - n.dans; });
        verifierProgres();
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
    h('div.surtitre', {}, 'Émotions'),
    h('div.rangee', {}, Object.keys(EXPRESSIONS).map((n) => puce(n, () => app.scene.ressentir(n, 6)))),
    h('div.surtitre', {}, 'Humeurs (aperçu)'),
    h('div.rangee', {}, Object.keys(HUMEURS).map((n) => puce(n, () => app.scene.humeur(n)))),
    h('div.surtitre', {}, 'Discussions'), recherche, liste,
    h('div.surtitre', {}, 'État'), etatTexte,
    h('div.surtitre', { style: 'margin-top:14px' }, 'Diagnostic de l’écran'), h('pre', {}, diagnostic()),
  );
  filtrer();
  maj();
  const minuterie = setInterval(() => (contenu.isConnected ? maj() : clearInterval(minuterie)), 500);
}

/** De quoi comprendre un problème d'affichage à distance, avec une simple capture. */
function diagnostic() {
  const vv = globalThis.visualViewport;
  return typo([
    `écran ${screen.width}x${screen.height}  densité ${devicePixelRatio}`,
    `fenêtre ${innerWidth}x${innerHeight}  visible ${vv ? `${Math.round(vv.width)}x${Math.round(vv.height)} décalage ${Math.round(vv.offsetTop)}` : '?'}`,
    `marges iOS haut ${mesures.envHaut} bas ${mesures.envBas}  utilisées ${mesures.haut} et ${mesures.bas}`,
    `racine ${Math.round(document.documentElement.getBoundingClientRect().height)}  installée ${mesures.installee ? 'oui' : 'non'}`,
    `lumière étendue ${app.scene.format.riche ? 'oui' : 'non'}`,
    navigator.userAgent,
  ].join('\n'));
}

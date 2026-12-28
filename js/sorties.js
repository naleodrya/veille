// Ses sorties : elle part en pensée voir un coin du téléphone, et une carte postale revient.
// Elle reste là pendant ce temps : on peut toujours s'occuper d'elle.
import * as V from '../core/index.js';
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { son } from './son.js';
import { h, typo, dureeTexte, dateTexte } from './outils.js';
import { carte as dessin } from './dessins.js';
import { ICONES } from './icones.js';
import { ouvrirFeuille } from './feuilles.js';
import { rafraichir } from './refuge.js';
import { app } from './app.js';

const prix = (n) => h('span.prix', {}, h('span', { html: ICONES.eclat }), String(n));

const numero = (id) => Number(id.split('-').pop()) - 1;

function postale(lieu, carte, texte = true) {
  return h('figure.postale', {},
    h('div.image', { html: dessin(lieu.id, numero(carte.id)) }),
    h('figcaption', {}, h('small', {}, typo(lieu.nom)), texte ? h('p', {}, typo(V.lireLigne(carte.texte).texte)) : null));
}

/** Le panneau : ce qu'elle en dit, puis les lieux ou le compte à rebours, et les cartes reçues. */
export function ouvrirSorties() {
  const feuille = ouvrirFeuille('Sorties', { grande: true, classe: '.monde' });
  const { contenu } = feuille;
  // Sa voix habituelle est cachée derrière le panneau.
  const bulle = h('p.elle-dit', { 'aria-live': 'polite' });
  const corps = h('div');
  const dit = (ligne) => {
    bulle.textContent = ligne ? typo(V.lireLigne(ligne.replaceAll('{nom}', partie.etat.nom)).texte) : '';
    bulle.classList.remove('neuve');
    void bulle.offsetWidth;
    bulle.classList.add('neuve');
  };
  contenu.append(bulle, corps);
  const rythme = pageSorties(corps, { dit, apres: rafraichir });
  // Le compte à rebours avance tant que le panneau est ouvert.
  const minuterie = setInterval(() => {
    if (!contenu.isConnected || app.feuille !== feuille) clearInterval(minuterie);
    else if (!document.hidden) rythme();
  }, 1000);
}

function pageSorties(racine, { dit, apres }) {
  const { lieux } = donnees.loisirs;
  let vu = '';
  let compte = null;

  function dessiner() {
    const e = partie.etat;
    const t = partie.maintenant;
    const s = e.sorties;
    const arrivee = V.carteArrivee(e, t);
    vu = `${s.enCours?.lieu}|${arrivee}|${V.sortiesRestantes(e, t)}`;
    compte = null;
    const blocs = [];

    if (arrivee) {
      blocs.push(h('button.verre.plein.large', { onclick: ouvrir }, 'Lire la carte'));
    } else if (s.enCours) {
      const lieu = lieux.find((l) => l.id === s.enCours.lieu);
      compte = h('b');
      blocs.push(h('div.en-route', {}, h('p', {}, typo(`Destination : ${(lieu?.nom ?? 'quelque part').toLowerCase()}. Elle reste là aussi.`)), compte));
      majCompte();
    } else {
      const restantes = V.sortiesRestantes(e, t);
      blocs.push(h('p.surtitre', {}, restantes ? typo(`Où va-t-elle ? Encore ${restantes} aujourd'hui.`) : typo('Assez voyagé pour aujourd’hui.')));
      blocs.push(...lieux.map((lieu) => {
        const ouvert = V.lieuOuvert(e, lieu);
        const manque = lieu.apres - s.total;
        const vues = lieu.cartes.filter((c) => s.cartes[c.id]).length;
        return h('button.lieu', {
          disabled: !ouvert || !restantes,
          onclick: () => {
            if (!partie.agir((etat, m) => V.envoyer(etat, m, lieu)).ok) return son.refuser();
            son.valider();
            dessiner();
            apres();
            dit(lieu.depart);
          },
        }, h('span.vignette-lieu', { html: dessin(lieu.id, 0) }),
        h('span', {}, h('strong', {}, typo(lieu.nom)), h('small', {}, typo(ouvert
          ? `${dureeTexte(lieu.heures)} · ${vues} carte${vues > 1 ? 's' : ''} sur ${lieu.cartes.length}`
          : `Encore ${manque} sortie${manque > 1 ? 's' : ''} pour y aller`))));
      }));
    }

    const recues = lieux.flatMap((l) => l.cartes.map((c) => [l, c])).filter(([, c]) => s.cartes[c.id]).sort((a, b) => s.cartes[b[1].id] - s.cartes[a[1].id]);
    const total = lieux.reduce((n, l) => n + l.cartes.length, 0);
    blocs.push(h('p.surtitre.groupe', {}, `Cartes reçues : ${recues.length} sur ${total}`));
    blocs.push(...(recues.length
      ? recues.map(([l, c]) => {
        const p = postale(l, c);
        p.querySelector('figcaption').append(h('time', {}, dateTexte(s.cartes[c.id])));
        return p;
      })
      : [h('div.vide', {}, typo('Aucune carte encore.'))]));
    racine.replaceChildren(...blocs);
  }

  function majCompte() {
    const reste = V.resteSortie(partie.etat, partie.maintenant) / 3600000;
    if (compte) compte.textContent = reste < 1 / 60 ? 'Elle arrive' : `Carte dans ${dureeTexte(reste)}`;
  }

  function ouvrir() {
    const r = partie.agir((etat, m) => V.ouvrirCarte(etat, m, donnees.loisirs));
    if (!r.carte) return dessiner();
    son.carnet();
    apres();
    dit('');
    racine.replaceChildren(
      h('p.surtitre', {}, r.nouvelle ? 'Nouvelle carte' : 'Une carte déjà connue'),
      postale(r.lieu, r.carte),
      h('p.gain', {}, prix(`+${r.eclats}`)),
      h('button.verre.large', { onclick: () => { son.touche(); dessiner(); dit(''); } }, 'Ranger la carte'));
    racine.parentElement.scrollTop = 0;
    vu = 'carte';
  }

  dessiner();
  return () => {
    // Tant que la carte est sous les yeux, on ne la retire pas.
    if (vu === 'carte') return;
    const e = partie.etat;
    const t = partie.maintenant;
    if (vu !== `${e.sorties.enCours?.lieu}|${V.carteArrivee(e, t)}|${V.sortiesRestantes(e, t)}`) {
      dessiner();
      apres();
    } else majCompte();
  };
}

// Les trouvailles : l'invitation au refuge, la carte de l'objet et la page du carnet.
import * as V from '../core/index.js';
import { app } from './app.js';
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { son } from './son.js';
import { el } from './ecran.js';
import { h, typo, attendre, sortir, dateTexte } from './outils.js';
import { ICONES } from './icones.js';
import { ajouterAppel, rafraichir } from './refuge.js';
import { ajouterPage } from './feuilles.js';
import { montrerCompteurs } from './progres.js';
import { dessin, basculerExposition, remplirEtagere } from './etagere.js';

// Retrouvé une deuxième fois, un objet ne lui inspire pas forcément la même chose.
const encore = (o) => V.lireLigne(o.encore?.[Math.floor(Math.random() * o.encore.length)] ?? o.texte).texte;

ajouterAppel(() => (V.trouvailleEnVue(partie.etat, partie.maintenant)
  ? { cle: 'trouvaille', texte: 'Elle a trouvé quelque chose', icone: ICONES.eclat, teinte: '#ffd98a', action: montrerTrouvaille }
  : null));

async function montrerTrouvaille() {
  const r = V.ramasser(partie.etat, partie.maintenant, donnees.trouvailles);
  if (!r.objet) return;
  partie.etat = r.etat;
  partie.garder();
  remplirEtagere();
  montrerCompteurs();
  let passer;
  const touche = new Promise((ok) => { passer = ok; });
  const carte = h('button.montee.trouvaille', { onclick: () => passer() },
    h('span.surtitre', {}, r.nouveau ? 'Nouvelle trouvaille' : 'Encore une'),
    h('span.nom-trouve', {}, typo(r.objet.nom)),
    h('p', {}, typo(r.nouveau ? r.objet.texte : encore(r.objet))),
    h('span.plus', {}, h('span', { html: ICONES.eclat }), `+${r.eclats}`));
  el.app.append(carte);
  son.carnet();
  const { scene } = app;
  scene.gerbe(scene.place.cx, scene.place.cy, 40, [1, 0.85, 0.5], 0.9);
  scene.ressentir(r.nouveau ? 'emerveillement' : 'malice', 2);
  // Un instant sans réagir : le doigt qui a touché l'invitation ne referme pas la carte.
  await attendre(400);
  // La carte ne reste pas en travers si on part jouer ou ouvrir une feuille : l'objet est déjà au carnet.
  const guet = setInterval(() => { if (app.mode !== 'libre' || app.feuille) passer(); }, 150);
  await Promise.race([touche, attendre(9000)]);
  clearInterval(guet);
  await sortir(carte, 'sort', 300);
  rafraichir();
}

ajouterPage({
  cle: 'trouvailles',
  nom: 'Trouvés',
  rendre(contenu, revenir) {
    const objets = partie.etat.trouvailles.objets;
    const vus = donnees.trouvailles.filter((o) => objets[o.id]).sort((a, b) => objets[b.id].le - objets[a.id].le);
    const exposes = partie.etat.etagere;
    contenu.replaceChildren(...(vus.length
      ? [h('p.surtitre', {}, `${vus.length} sur ${donnees.trouvailles.length} · ${exposes.length} sur 4 exposés`), ...vus.map((o) => h('div.note.trouve', {},
        h('span.dessin', { html: dessin(o.id) }),
        h('dl', {}, h('dt', {}, typo(o.nom)), h('p', {}, typo(o.texte))),
        h('time', {}, `${dateTexte(objets[o.id].le)}${objets[o.id].n > 1 ? `, ×${objets[o.id].n}` : ''}`),
        h('button.puce-photo', {
          'aria-pressed': String(exposes.includes(o.id)),
          onclick: () => {
            const place = contenu.scrollTop;
            basculerExposition(o.id);
            revenir();
            contenu.scrollTop = place;
          },
        }, exposes.includes(o.id) ? 'Ranger' : 'Exposer')))]
      : [h('div.vide', {}, typo('Rien encore. Quand elle trouve quelque chose, une invitation s’allume près d’elle.'))]));
  },
});

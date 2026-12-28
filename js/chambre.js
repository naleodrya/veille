// Sa chambre : on y place des meubles au doigt. En toucher un, et elle vient voir.
import * as V from '../core/index.js';
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { son } from './son.js';
import { message } from './ecran.js';
import { h, typo, borner } from './outils.js';
import { meuble as dessin, largeurMeuble } from './dessins.js';
import { prix, choisir } from './chez-elle.js';

// Devant ou derrière : le mur au fond, le tapis au sol, puis ce qui est le plus bas passe devant.
const profondeur = (m, y) => (m.zone === 'mur' ? 1 : m.id === 'tapis' ? 2 : Math.round(y * 100));

export function pageChambre(racine, { dit, apres }) {
  const { meubles, chambre: mots } = donnees.loisirs;
  let choisi = null;
  const elle = h('span.petite-elle', {}, h('i'), h('i'));
  const piece = h('div.piece', {}, h('span.plancher'), elle);
  const barre = h('div.outil-meuble');
  const liste = h('div.meubles');
  const compte = h('p.surtitre.groupe');
  elle.style.cssText = 'left:50%;top:64%';

  const trouver = (id) => meubles.find((m) => m.id === id);

  function venir(m, x, y) {
    elle.style.left = `${borner(x + (x > 0.5 ? -0.17 : 0.17), 0.1, 0.9) * 100}%`;
    elle.style.top = `${(m.zone === 'mur' ? 0.62 : y - 0.04) * 100}%`;
    elle.style.zIndex = String(m.zone === 'mur' ? 60 : Math.round(y * 100) + 1);
  }

  function parler(m) {
    const { x, y } = partie.etat.chambre.poses[m.id];
    venir(m, x, y);
    dit(choisir([m.texte, ...m.encore]));
  }

  function poser(m, x, y) {
    partie.agir((e) => V.poserMeuble(e, m, x, y));
    choisi = m.id;
    dessiner();
    apres();
  }

  function element(m, { x, y }) {
    const b = h(`button.meuble${choisi === m.id ? '.choisi' : ''}`, {
      'aria-label': m.nom, 'data-id': m.id, html: dessin(m.id),
      style: `left:${x * 100}%;top:${y * 100}%;width:${largeurMeuble(m.id)}%;z-index:${profondeur(m, y)}`,
    });
    // Glisser le déplace ; le toucher sans bouger la fait venir.
    let debut = null;
    const ou = (ev) => {
      const r = piece.getBoundingClientRect();
      const z = V.ZONES[m.zone];
      return [borner(debut.x + (ev.clientX - debut.px) / r.width, ...z.x), borner(debut.y + (ev.clientY - debut.py) / r.height, ...z.y)];
    };
    b.addEventListener('pointerdown', (ev) => {
      if (debut) return;
      const p = partie.etat.chambre.poses[m.id];
      debut = { id: ev.pointerId, px: ev.clientX, py: ev.clientY, x: p.x, y: p.y, bouge: false };
      try { b.setPointerCapture(ev.pointerId); } catch { /* sans importance */ }
    });
    b.addEventListener('pointermove', (ev) => {
      if (ev.pointerId !== debut?.id) return;
      if (!debut.bouge && Math.hypot(ev.clientX - debut.px, ev.clientY - debut.py) < 8) return;
      debut.bouge = true;
      const [nx, ny] = ou(ev);
      b.style.left = `${nx * 100}%`;
      b.style.top = `${ny * 100}%`;
      b.style.zIndex = String(profondeur(m, ny));
    });
    const fin = (ev) => {
      if (ev.pointerId !== debut?.id) return;
      const d = debut;
      if (d.bouge && ev.type === 'pointerup') {
        const [nx, ny] = ou(ev);
        debut = null;
        son.poc();
        poser(m, nx, ny);
        parler(m);
        return;
      }
      debut = null;
      if (ev.type !== 'pointerup') return dessiner();
      son.poc();
      choisi = m.id;
      dessiner();
      parler(m);
    };
    b.addEventListener('pointerup', fin);
    b.addEventListener('pointercancel', fin);
    return b;
  }

  function toucherListe(m) {
    const e = partie.etat;
    if (!V.meubleAElle(e, m)) {
      const r = partie.agir((etat) => V.acheterMeuble(etat, m));
      if (!r.ok) {
        son.refuser();
        message(`Il manque **${r.manque} éclats**.`, 2000);
        return;
      }
      son.bonus();
    } else son.touche();
    if (!partie.etat.chambre.poses[m.id]) {
      // Une place libre, de gauche à droite, pour ne pas tout empiler.
      const z = V.ZONES[m.zone];
      const pris = Object.entries(partie.etat.chambre.poses).filter(([id]) => trouver(id)?.zone === m.zone).map(([, p]) => p);
      const places = [0.5, 0.22, 0.78, 0.36, 0.64, 0.12, 0.88];
      const x = places.find((v) => pris.every((p) => Math.abs(p.x - v) > 0.11)) ?? places[pris.length % places.length];
      poser(m, x, (z.y[0] + z.y[1]) / 2);
    } else {
      choisi = m.id;
      dessiner();
    }
    parler(m);
    racine.parentElement.scrollTo({ top: 0 });
  }

  function dessiner() {
    const e = partie.etat;
    const poses = Object.entries(e.chambre.poses).map(([id, p]) => [trouver(id), p]).filter(([m]) => m);
    for (const vieux of piece.querySelectorAll('.meuble')) vieux.remove();
    piece.append(...poses.map(([m, p]) => element(m, p)));
    const m = e.chambre.poses[choisi] && trouver(choisi);
    barre.replaceChildren(...(m
      ? [h('span', {}, m.nom), h('button.puce-photo', {
        onclick: () => {
          partie.agir((etat) => V.rangerMeuble(etat, m.id));
          choisi = null;
          son.touche();
          dessiner();
          apres();
        },
      }, 'Ranger')]
      : [h('span.doux', {}, typo('Glisse un meuble pour le déplacer.'))]));
    compte.textContent = `Meubles : ${meubles.filter((x) => V.meubleAElle(e, x)).length} sur ${meubles.length}`;
    liste.replaceChildren(...meubles.map((x) => {
      const aElle = V.meubleAElle(e, x);
      return h(`button.objet${e.chambre.poses[x.id] ? '.choisi' : ''}`, { onclick: () => toucherListe(x), 'aria-label': x.nom },
        h('span.vignette', { html: dessin(x.id) }), h('span.nom-objet', {}, x.nom),
        aElle ? h('span.prix.acquis', {}, e.chambre.poses[x.id] ? 'Posé' : 'À elle') : prix(x.prix));
    }));
  }

  dessiner();
  racine.replaceChildren(piece, barre, compte, liste);
  if (!Object.keys(partie.etat.chambre.poses).length) dit(choisir(mots.vide));
  return null;
}

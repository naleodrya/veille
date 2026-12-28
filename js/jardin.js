// Le jardin : quatre pots. Ce qui pousse ne fane jamais ; arroser une fois par jour fait gagner du temps.
import * as V from '../core/index.js';
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { son } from './son.js';
import { message } from './ecran.js';
import { h, typo, dureeTexte } from './outils.js';
import { pot as dessin } from './dessins.js';
import { prix, choisir } from './chez-elle.js';

export function pageJardin(racine, { dit, apres }) {
  const { graines, jardin: mots } = donnees.loisirs;
  const trouver = (id) => graines.find((g) => g.id === id);
  let choix = null; // numéro du pot qu'on est en train de semer
  let vu = '';

  const signature = () => partie.etat.jardin.pots.map((p) => (p ? `${p.graine}:${V.stade(V.pousse(p, trouver(p.graine), partie.maintenant))}:${V.aSoif(partie.etat, p, partie.maintenant)}:${etiquette(p)}` : '-')).join('|');

  const etiquette = (p) => {
    const g = trouver(p.graine);
    if (!g) return '';
    return V.pousse(p, g, partie.maintenant) >= 1 ? 'Prête à cueillir' : `Fleur dans ${dureeTexte(Math.max(1 / 60, V.resteFleur(p, g, partie.maintenant) / 3600000))}`;
  };

  function toucher(i) {
    const p = partie.etat.jardin.pots[i];
    if (!p) {
      choix = i;
      son.touche();
      dessiner();
      racine.parentElement.scrollTo({ top: 0 });
      return;
    }
    const g = trouver(p.graine);
    choix = null;
    if (!g) return;
    if (V.pousse(p, g, partie.maintenant) >= 1) {
      const r = partie.agir((e, t) => V.cueillir(e, t, i, g));
      if (!r.ok) return;
      son.bonus();
      message(`**+${r.eclats} éclats**`, 1800);
      dessiner();
      dit(r.nouvelle ? g.texte : choisir(mots.cueillir));
    } else {
      const r = partie.agir((e, t) => V.arroser(e, t, i, g));
      if (r.ok) son.valider(); else son.refuser();
      dessiner();
      dit(choisir(r.ok ? mots.arroser : mots.deja));
    }
    apres();
  }

  function semer(g) {
    const r = partie.agir((e, t) => V.planter(e, t, choix, g));
    if (!r.ok) {
      son.refuser();
      if (r.raison === 'eclats') message(`Il manque **${r.manque} éclats**.`, 2000);
      return;
    }
    choix = null;
    son.valider();
    dessiner();
    apres();
    dit(choisir(mots.planter));
  }

  function dessiner() {
    const e = partie.etat;
    vu = signature();
    // Choisir une graine prend toute la page : la liste est longue.
    if (choix !== null) {
      racine.replaceChildren(
        h('p.surtitre', {}, `Quelle graine pour le pot ${choix + 1} ?`),
        h('div.graines', {}, graines.map((g) => {
          const reserve = e.jardin.reserve[g.id] || 0;
          return h('button.graine', { onclick: () => semer(g) },
            h('i', { style: `--teinte:${g.couleur}` }),
            h('span', {}, h('strong', {}, typo(g.nom)), h('small', {}, typo(`${dureeTexte(g.heures)} · rapporte ${g.recolte}`))),
            reserve ? h('span.prix', {}, `×${reserve}`) : g.prix ? prix(g.prix) : h('span.prix', {}, 'Offerte'));
        })),
        h('button.verre.discret.large', { onclick: () => { choix = null; son.touche(); dessiner(); } }, 'Plus tard'));
      return;
    }
    const pots = Array.from({ length: e.jardin.pots.length }, (_, i) => {
      const p = e.jardin.pots[i];
      const g = p && trouver(p.graine);
      const stade = g ? V.stade(V.pousse(p, g, partie.maintenant)) : -1;
      const soif = g && stade < 3 && V.aSoif(e, p, partie.maintenant);
      return h(`button.pot${stade === 3 ? '.mur' : ''}`, { onclick: () => toucher(i) },
        h('span.plante', { html: dessin(g?.couleur, stade) }),
        h('strong', {}, g ? typo(g.nom) : 'Pot vide'),
        h('small', {}, typo(g ? etiquette(p) : 'Toucher pour semer')),
        soif ? h('em', {}, 'Arroser') : null);
    });
    const blocs = [h('div.pots', {}, pots)];
    const herbier = graines.filter((g) => e.jardin.herbier[g.id]);
    blocs.push(h('p.surtitre.groupe', {}, `Herbier : ${herbier.length} sur ${graines.length}`));
    blocs.push(...(herbier.length
      ? herbier.map((g) => h('div.note.fleur', {}, h('span.dessin', { html: dessin(g.couleur, 3) }),
        h('dl', {}, h('dt', {}, typo(g.nom)), h('p', {}, typo(V.lireLigne(g.texte).texte))),
        h('time', {}, `×${e.jardin.herbier[g.id]}`)))
      : [h('div.vide', {}, typo('Les fleurs cueillies viendront ici.'))]));
    racine.replaceChildren(...blocs);
  }

  dessiner();
  if (partie.etat.jardin.pots.every((p) => !p)) dit(choisir(mots.vide));
  return () => { if (signature() !== vu) { dessiner(); apres(); } };
}

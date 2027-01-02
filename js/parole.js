// Sa voix à l'écran : le texte apparaît lettre par lettre, avec un son et un frémissement.
import { h, typo } from './outils.js';
import { son } from './son.js';
import { remplir } from '../core/index.js';
import { partie } from './partie.js';
import { el, mesures } from './ecran.js';
import { ICONES } from './icones.js';
import * as regie from './regie.js';

const PAR_LETTRE = 27;
const PAUSES = { ',': 130, ';': 170, ':': 170, '.': 250, '?': 250, '!': 230, '…': 380 };
/** Le temps qu'une phrase met à s'écrire, puis celui qu'il faut au moins pour la lire. */
const dureeEcriture = (texte) => 60 + [...texte].reduce((s, c, i, t) => s + PAR_LETTRE + (i === t.length - 1 ? 0 : PAUSES[c] ?? 0), 0);
const dureeLecture = (texte) => 500 + texte.length * 20;

/** Sur un petit écran ou en gros caractères, ses mots remontent au lieu de passer sous les boutons. */
export function ajusterParole() {
  const dessous = [el.soins, ...el.app.querySelectorAll('.reponses, .arrivees, .info, .comptoir, .nommer, .resultat, .ecrire, .duel')].filter((x) => !x.classList.contains('retrait') && !x.classList.contains('sort'));
  const limite = Math.min(mesures.h - mesures.bas - 6, ...dessous.map((x) => x.offsetTop - 8));
  const trop = (mesures.parole ?? 0) + el.texte.offsetHeight - limite;
  el.texte.style.transform = trop > 0 ? `translateY(${-Math.round(trop)}px)` : '';
}

class Parole {
  jeton = 0;
  /** Change à chaque nouvelle phrase, et quand on l'interrompt : qui attendait son tour sait que le moment est passé. */
  prise = 0;
  scene = null;
  #presser = null;
  #passer = null;

  /**
   * Fait dire une phrase.
   *   emotion  : expression du visage et ton de la voix
   *   attendre : true = jusqu'à ce que le joueur touche l'écran ; nombre = durée en ms ; false = rend la main tout de suite
   *   repondre : ce qui se passe si on touche la phrase pour y répondre
   *   etat     : pour {nom}, {jour}… quand la partie n'est pas encore à jour
   * Renvoie false si une autre phrase a pris la place.
   */
  async dire(texte, { emotion = null, attendre = false, dialogue = false, garder = false, repondre = null, etat = partie.etat } = {}) {
    const jeton = ++this.jeton;
    this.prise += 1;
    this.#passer?.(false);
    const propre = typo(remplir(texte, etat, partie.maintenant, { absence: partie.retour?.heures }));
    // Dans une discussion, c'est le joueur qui donne le rythme.
    regie.afficher(dialogue || attendre === true ? 0 : dureeEcriture(propre) + dureeLecture(propre));
    if (emotion) this.scene.ressentir(emotion, dialogue || attendre === true ? Infinity : 4 + propre.length * 0.05);

    const p = h('p', { 'aria-hidden': 'true' });
    const lettres = [];
    for (const mot of propre.split(/( )/)) {
      if (mot === ' ') {
        p.append(' ');
        continue;
      }
      const bloc = h('span', { style: 'white-space:nowrap' });
      for (const c of mot) {
        const s = h('span.l', {}, c);
        lettres.push(s);
        bloc.append(s);
      }
      p.append(bloc);
    }
    el.parole.classList.toggle('dialogue', dialogue);
    const suite = attendre === true ? h('div.suite', { html: ICONES.suite }) : null;
    const reponse = repondre ? h('button.repondre', { onclick: () => { if (this.jeton === jeton) repondre(); } }, 'Répondre') : null;
    if (repondre) {
      p.classList.add('touchable');
      p.addEventListener('click', () => reponse.click());
    }
    el.texte.replaceChildren(...(this.dejaDit ? [this.dejaDit] : []), p, ...(suite ? [suite] : []), ...(reponse ? [reponse] : []));
    this.dejaDit = null;
    el.annonce.textContent = propre;
    ajusterParole();

    const complet = await this.#deployer(lettres, emotion, jeton);
    if (!complet) return false;
    suite?.classList.add('vue');

    if (attendre === true) {
      const ok = await new Promise((r) => { this.#passer = r; });
      this.#passer = null;
      return ok;
    }
    if (typeof attendre === 'number') {
      await new Promise((r) => setTimeout(r, attendre));
      if (this.jeton !== jeton) return false;
      if (!garder) this.effacer(jeton);
    }
    return true;
  }

  #deployer(lettres, emotion, jeton) {
    return new Promise((fini) => {
      let i = 0;
      let prochaine = performance.now() + 60;
      let vite = false;
      this.#presser = () => { vite = true; };
      const image = (t) => {
        if (this.jeton !== jeton) return fini(false);
        if (vite) while (i < lettres.length) lettres[i++].classList.add('vu');
        while (i < lettres.length && t >= prochaine) {
          const c = lettres[i].textContent;
          lettres[i].classList.add('vu');
          if (i % 2 === 0 && /[\p{L}\d]/u.test(c)) {
            son.blip(emotion ?? 'neutre');
            this.scene.parler(0.8);
          }
          const fin = i === lettres.length - 1;
          prochaine += PAR_LETTRE + (fin ? 0 : PAUSES[c] ?? 0);
          i += 1;
        }
        if (i >= lettres.length) {
          this.#presser = null;
          return fini(true);
        }
        requestAnimationFrame(image);
        return undefined;
      };
      requestAnimationFrame(image);
    });
  }

  /** Le joueur touche l'écran : termine la phrase, ou passe à la suivante. */
  toucher() {
    if (this.#presser) this.#presser();
    else if (this.#passer) {
      son.touche();
      this.#passer(true);
    }
  }

  /** Affiche brièvement ce que le joueur vient de répondre, au-dessus de la phrase suivante. */
  rappeler(texte) {
    this.dejaDit = h('div.toi', {}, typo(texte));
  }

  effacer(jeton = this.jeton) {
    if (this.jeton !== jeton) return;
    const p = el.texte.querySelector('p');
    this.jeton += 1;
    regie.effacer();
    if (!p) {
      el.texte.replaceChildren();
      return;
    }
    p.classList.add('sort');
    el.texte.querySelector('.repondre')?.remove();
    setTimeout(() => { if (p.isConnected) el.texte.replaceChildren(); }, 260);
  }

  /** Montre une petite carte à la place de sa phrase, pour un moment. */
  montrer(carte, duree) {
    this.interrompre();
    el.texte.replaceChildren(carte);
    regie.afficher(duree);
    ajusterParole();
    setTimeout(() => { if (carte.isConnected) this.effacer(); }, duree);
  }

  interrompre() {
    this.jeton += 1;
    this.prise += 1;
    regie.effacer();
    this.#passer?.(false);
    this.#passer = null;
    this.#presser = null;
    this.dejaDit = null;
    el.texte.replaceChildren();
  }
}

export const parole = new Parole();

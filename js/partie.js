// La partie en cours : l'état de la simulation, l'heure, la sauvegarde automatique.
// L'interface passe toujours par ici pour changer quelque chose.
import * as V from '../core/index.js';
import horloge from './horloge.js';
import { sauver, copierMaintenant } from './stockage.js';

const abonnes = new Set();
let minuterie = 0;

export const partie = {
  etat: null,
  retour: null,
  sauvegardeRefusee: false,

  get maintenant() {
    return horloge.maintenant();
  },

  demarrer(etat) {
    this.etat = etat ?? V.creerEtat({ maintenant: this.maintenant, decalage: horloge.fuseau() });
  },

  /** Le joueur arrive ou revient devant l'écran. */
  visiter() {
    const { etat, retour } = V.visiter(this.etat, this.maintenant, horloge.fuseau());
    this.etat = etat;
    this.retour = retour;
    this.garder();
    return retour;
  },

  /** Battement régulier pendant que l'app est visible. */
  battre() {
    if (!this.etat.arriveeFinie) return;
    this.etat = V.presence(this.etat, this.maintenant);
    this.prevenir();
  },

  /** Applique une action de la simulation : agir((etat, maintenant) => résultat). */
  agir(action) {
    const r = action(this.etat, this.maintenant);
    this.etat = r.etat ?? r;
    this.prevenir();
    this.garder();
    return r;
  },

  /** Modification directe et simple, sur une copie. */
  modifier(f) {
    const e = V.copier(this.etat);
    f(e);
    this.etat = e;
    this.prevenir();
    this.garder();
  },

  /** Sauvegarde groupée : au plus une écriture par demi-seconde. */
  garder() {
    if (minuterie) return;
    minuterie = setTimeout(() => this.garderMaintenant(), 500);
  },

  garderMaintenant() {
    clearTimeout(minuterie);
    minuterie = 0;
    if (!this.etat) return;
    this.sauvegardeRefusee = !sauver(this.etat, this.maintenant);
  },

  quitter() {
    this.garderMaintenant();
    copierMaintenant();
  },

  ecouter(f) {
    abonnes.add(f);
    return () => abonnes.delete(f);
  },

  prevenir() {
    for (const f of abonnes) f(this.etat);
  },
};

// L'heure du jeu. Normalement l'heure réelle ; le mode développeur peut l'avancer ou l'accélérer.
const CLE = 'veille:horloge';

class Horloge {
  vitesse = 1;
  decalage = 0;
  ancre = Date.now();

  constructor() {
    // Seul le décalage survit à une fermeture ; la vitesse revient toujours à 1.
    try {
      this.decalage = Number(localStorage.getItem(CLE)) || 0;
    } catch {
      this.decalage = 0;
    }
  }

  maintenant() {
    const reel = Date.now();
    return Math.round(reel + this.decalage + (reel - this.ancre) * (this.vitesse - 1));
  }

  /** Écart avec l'heure universelle, en minutes, à l'heure du jeu. */
  fuseau() {
    return -new Date(this.maintenant()).getTimezoneOffset();
  }

  avancer(ms) {
    this.decalage += ms;
    this.#garder();
  }

  accelerer(vitesse) {
    this.decalage = this.maintenant() - Date.now();
    this.ancre = Date.now();
    this.vitesse = vitesse;
    this.#garder();
  }

  revenirAuReel() {
    this.decalage = 0;
    this.vitesse = 1;
    this.ancre = Date.now();
    this.#garder();
  }

  get truquee() {
    return this.vitesse !== 1 || Math.abs(this.decalage) > 1000;
  }

  #garder() {
    try {
      const d = this.maintenant() - Date.now();
      if (Math.abs(d) < 1000) localStorage.removeItem(CLE);
      else localStorage.setItem(CLE, String(d));
    } catch {
      // Stockage indisponible : l'heure truquée ne survivra pas à la fermeture, sans gravité.
    }
  }
}

export default new Horloge();

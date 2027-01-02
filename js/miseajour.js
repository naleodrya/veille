// Met l'app en cache pour le hors-ligne, et propose les nouvelles versions sans interrompre le jeu.
import { app } from './app.js';
import { partie } from './partie.js';
import { el } from './ecran.js';
import { h, sortir } from './outils.js';
import { son } from './son.js';
import { auCalme } from './regie.js';

export async function surveillerMisesAJour() {
  if (!('serviceWorker' in navigator)) return;
  let enregistrement;
  try {
    enregistrement = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
  } catch (erreur) {
    console.warn('Hors-ligne indisponible :', erreur.message);
    return;
  }
  let recharge = false;
  let controlee = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // À la toute première ouverture, la mise en cache prend la main une fois : ce n'est pas une nouvelle version.
    if (!controlee) {
      controlee = true;
      return;
    }
    if (recharge) return;
    recharge = true;
    partie.quitter();
    setTimeout(() => location.reload(), 150);
  });
  const surveiller = (nouveau) => {
    if (!nouveau) return;
    const pret = () => {
      if (nouveau.state === 'installed' && navigator.serviceWorker.controller) proposer(nouveau);
    };
    pret();
    nouveau.addEventListener('statechange', pret);
  };
  surveiller(enregistrement.waiting);
  surveiller(enregistrement.installing);
  enregistrement.addEventListener('updatefound', () => surveiller(enregistrement.installing));
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) enregistrement.update().catch(() => {});
  });
}

let bandeau = null;
function proposer(nouveau, essai = 0) {
  if (bandeau?.isConnected) return;
  // Jamais au milieu d'une partie ou d'une conversation, ni par-dessus une phrase (sauf si elle parle depuis trop longtemps).
  const occupee = ['jeu', 'imprevu', 'duel', 'discussion', 'arrivee', 'mue', 'souvenir'].includes(app.mode);
  if (occupee || (!auCalme(700) && essai < 12)) {
    setTimeout(() => proposer(nouveau, essai + (occupee ? 0 : 1)), 3000);
    return;
  }
  bandeau = h('button.message', {
    onclick: () => {
      son.valider();
      sortir(bandeau);
      app.feuille?.fermer();
      nouveau.postMessage('activer');
    },
  }, 'Nouvelle version prête. Touche ici pour l’installer.');
  el.messages.append(bandeau);
}

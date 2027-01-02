// Les panneaux de verre : le carnet, son état détaillé, les réglages.
import * as V from '../core/index.js';
import { app } from './app.js';
import horloge from './horloge.js';
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { son } from './son.js';
import { parole } from './parole.js';
import { el, message, mesures, estIPhone } from './ecran.js';
import { h, typo, sortir, dateTexte, dureeTexte } from './outils.js';
import { ICONES } from './icones.js';
import { proteger, toutEffacer, mettreDeCote, finirEssai } from './stockage.js';
import { VERSION_APP } from './version.js';
import { rafraichir } from './refuge.js';

/** Ouvre un panneau. Renvoie { contenu, fermer }. */
export function ouvrirFeuille(titre, { grande = false, classe = '', avant = [], fermeture = null } = {}) {
  app.feuille?.fermer();
  son.ouvrir();
  parole.effacer();
  el.messages.querySelectorAll('div.message').forEach((m) => m.remove());
  // Une annonce encore à l'écran s'efface : elle cacherait le panneau.
  el.app.querySelectorAll('.montee, .gagne-bandeau').forEach((b) => b.click());
  const voile = h('div.voile', { onclick: () => fermer() });
  const contenu = h('div.contenu');
  const poignee = h('div.poignee');
  const feuille = h(`section.feuille${grande ? '.grande' : ''}${classe}`, { role: 'dialog', 'aria-label': titre },
    poignee,
    h('header', {}, h('h2', {}, titre), h('button.outil', { 'aria-label': 'Fermer', html: ICONES.fermer, onclick: () => fermer() })),
    avant, contenu);
  el.app.append(voile, feuille);

  let y0 = null;
  poignee.addEventListener('pointerdown', (ev) => {
    y0 = ev.clientY;
    poignee.setPointerCapture(ev.pointerId);
    feuille.style.animation = 'none';
  });
  poignee.addEventListener('pointermove', (ev) => {
    if (y0 != null) feuille.style.transform = `translateY(${Math.max(0, ev.clientY - y0)}px)`;
  });
  const lacher = (ev) => {
    if (y0 == null) return;
    const dy = ev.clientY - y0;
    y0 = null;
    if (dy > 90) fermer();
    else {
      feuille.style.transition = 'transform .3s';
      feuille.style.transform = '';
    }
  };
  poignee.addEventListener('pointerup', lacher);
  poignee.addEventListener('pointercancel', lacher);

  let ferme = false;
  function fermer() {
    if (ferme) return;
    ferme = true;
    son.fermer();
    app.feuille = null;
    document.activeElement?.blur?.();
    sortir(voile);
    feuille.style.transform = '';
    feuille.style.transition = '';
    feuille.style.animation = 'none';
    sortir(feuille, 'sort', 300);
    fermeture?.();
  }
  app.feuille = { fermer, contenu };
  return app.feuille;
}

/* ================================= Carnet ================================= */

const VIDES = {
  toi: "Rien encore. Discute avec elle : elle note ce qu'elle apprend sur toi, à sa façon.",
  mots: 'Aucun mot. Elle collectionne ceux qui lui échappent, avec sa propre définition.',
  reves: "Pas de rêve pour l'instant. Mets-la en veille assez longtemps, elle te racontera.",
  bribes: 'Rien. Chaque fragment réparé peut laisser remonter une phrase dont elle ne sait rien.',
};

/** Trois onglets, et ce que chacun range. Une page est ici, ou ajoutée par un autre fichier. */
const ONGLETS = [
  ['souvenirs', 'Souvenirs', ['souvenirs', 'reves', 'bribes']],
  ['journal', 'Journal', ['journal', 'toi', 'album']],
  ['tresors', 'Trésors', ['trouvailles', 'mots', 'succes']],
];
/** Ces pages n'apparaissent qu'une fois qu'elles ont quelque chose à montrer. */
const REMPLIE = {
  reves: (e) => e.carnet.reves.length, bribes: (e) => e.carnet.bribes.length, toi: (e) => e.carnet.notes.length + V.bilanFaits(e).length,
  mots: (e) => e.carnet.mots.length, album: (e) => e.photos,
};
const pages = {};
/** { cle, nom, rendre(contenu, revenir) } */
export const ajouterPage = (page) => { pages[page.cle] = page; };

/** Une page faite de notes datées du carnet. */
const pageDeNotes = (cle, nom, lire) => ajouterPage({
  cle, nom,
  rendre(contenu) {
    const notes = lire(partie.etat.carnet);
    contenu.replaceChildren(...(notes.length
      ? notes.map(([corps, le], i) => h('div.note', { style: `animation-delay:${Math.min(i, 8) * 40}ms` }, corps, le ? h('time', {}, dateTexte(le)) : null))
      : [h('div.vide', {}, typo(VIDES[cle]))]));
  },
});
const parDate = (liste) => [...liste].sort((a, b) => b.le - a.le);
const trouver = (liste, id) => liste.find((x) => x.id === id);
// Ce que tu lui as écrit de toi, en clair, et de quoi l'effacer ; puis ce qu'elle a noté, à sa façon.
ajouterPage({
  cle: 'toi', nom: 'Toi',
  rendre(contenu, revenir) {
    const faits = V.bilanFaits(partie.etat);
    const notes = parDate(partie.etat.carnet.notes);
    contenu.replaceChildren(
      ...(faits.length ? [h('div.surtitre.gauche', {}, 'Ce que tu lui as dit'),
        h('div.faits', {}, ...faits.map((f) => h('div.fait-dit', {},
          h('span', {}, h('small', {}, typo(f.titre)), h('strong', {}, typo(f.valeur))),
          h('button', { type: 'button', 'aria-label': `Oublier : ${f.titre}`, onclick: () => { son.touche(); partie.agir((e) => ({ etat: V.oublierFait(e, f.k) })); revenir(); } }, '×'))))] : []),
      ...(faits.length && notes.length ? [h('div.surtitre.gauche', {}, 'Ce qu’elle en pense')] : []),
      ...notes.map((n, i) => h('div.note', { style: `animation-delay:${Math.min(i, 8) * 40}ms` }, h('p', {}, typo(n.texte)), n.le ? h('time', {}, dateTexte(n.le)) : null)),
      ...(faits.length || notes.length ? [] : [h('div.vide', {}, typo(VIDES.toi))]));
  },
});
pageDeNotes('mots', 'Ses mots', (c) => [...c.mots].sort((a, b) => a.mot.localeCompare(b.mot, 'fr'))
  .map((m) => [h('dl', {}, h('dt', {}, typo(m.mot)), h('p', {}, typo(m.sens)))]));
pageDeNotes('reves', 'Rêves', (c) => parDate(c.reves).map((r) => [h('p', {}, typo(trouver(donnees.reves, r.id)?.resume ?? 'Un rêve effacé.')), r.le]));
pageDeNotes('bribes', 'Bribes', (c) => parDate(c.bribes).map((b) => [h('p', { style: 'font-family:Jura' }, typo(trouver(donnees.bribes, b.id)?.texte ?? '…')), b.le]));

/** La page où le carnet s'ouvre : ce qui vient d'y entrer, sinon ses souvenirs, sinon son journal. */
function pageDAccueil(e) {
  if (carnetNonLu(e)) {
    const { notes, mots, reves, bribes } = e.carnet;
    const [cle, le] = Object.entries({ toi: notes, mots, reves, bribes })
      .map(([c, liste]) => [c, Math.max(0, ...liste.map((x) => x.le || 0))]).sort((a, b) => b[1] - a[1])[0];
    if (le) return cle;
  }
  return Object.keys(e.histoire.souvenirs).length ? 'souvenirs' : 'journal';
}

/** « depart » : la clé d'une page. */
export function ouvrirCarnet(depart = pageDAccueil(partie.etat)) {
  partie.modifier((e) => { e.carnet.vu = tailleCarnet(e); });
  const barre = h('div.onglets.egaux', { role: 'tablist' }, ONGLETS.map(([cle, nom, contenues]) =>
    h('button.onglet', { role: 'tab', 'data-cle': cle, onclick: () => { son.touche(); montrer(contenues[0]); } }, nom)));
  const sous = h('div.sous-onglets', { role: 'group' });
  const { contenu } = ouvrirFeuille('Carnet', { grande: true, avant: [barre, sous] });

  function montrer(cle) {
    const [groupe, , contenues] = ONGLETS.find((o) => o[2].includes(cle));
    for (const o of barre.children) o.setAttribute('aria-selected', o.dataset.cle === groupe);
    const visibles = contenues.filter((c) => c === cle || !REMPLIE[c] || REMPLIE[c](partie.etat));
    sous.hidden = visibles.length < 2;
    sous.replaceChildren(...visibles.map((c) => h('button.sous-onglet', {
      'data-cle': c, 'aria-pressed': String(c === cle), onclick: () => { son.touche(); montrer(c); },
    }, pages[c].nom)));
    contenu.scrollTop = 0;
    pages[cle].rendre(contenu, () => montrer(cle));
  }
  montrer(depart);
}

const tailleCarnet = (e) => e.carnet.notes.length + e.carnet.mots.length + e.carnet.reves.length + e.carnet.bribes.length;
export const carnetNonLu = (e) => tailleCarnet(e) > (e.carnet.vu ?? 0);

/* ================================ Réglages ================================= */

export function garderReglages() {
  try {
    localStorage.setItem('veille:reglages', JSON.stringify(app.reglages));
  } catch { /* les réglages reviendront par défaut */ }
}

export function appliquerReglages() {
  document.documentElement.classList.toggle('calme', app.reglages.calme);
  document.documentElement.classList.toggle('texte-grand', app.reglages.texte === 'grand');
  document.documentElement.classList.toggle('texte-tres-grand', app.reglages.texte === 'tres');
  if (app.scene) app.scene.mouvementReduit = app.reglages.calme;
  son.regler({ actif: app.reglages.son, ambiance: app.reglages.ambiance, volume: app.reglages.volume, nappe: app.reglages.nappe, silencieux: app.reglages.silencieux });
}

function bascule(cle, nom, aide) {
  const b = h('button.bascule', {
    role: 'switch', 'aria-checked': String(app.reglages[cle]), 'aria-label': nom,
    onclick: () => {
      app.reglages[cle] = !app.reglages[cle];
      b.setAttribute('aria-checked', String(app.reglages[cle]));
      garderReglages();
      appliquerReglages();
      son.touche();
    },
  });
  return h('div.ligne', {}, h('div', {}, h('strong', {}, nom), h('small', {}, typo(aide))), b);
}

/** Un choix parmi quelques mots. */
function segments(nom, options, lire, choisir) {
  const rangee = h('div.segments', { role: 'group', 'aria-label': nom }, options.map(([valeur, texte]) => h('button.puce-photo', {
    'aria-pressed': String(lire() === valeur),
    onclick: (ev) => {
      choisir(valeur);
      for (const b of rangee.children) b.setAttribute('aria-pressed', String(b === ev.currentTarget));
      garderReglages();
      appliquerReglages();
      son.touche();
    },
  }, texte)));
  return h('div.reglage', {}, h('strong', {}, nom), rangee);
}

function volume() {
  const curseur = h('input', { type: 'range', min: 0, max: 1, step: 0.05, 'aria-label': 'Volume' });
  curseur.value = app.reglages.volume;
  curseur.addEventListener('input', () => {
    app.reglages.volume = Number(curseur.value);
    appliquerReglages();
  });
  curseur.addEventListener('change', () => { garderReglages(); son.valider(); });
  return h('label.reglage', {}, h('strong', {}, 'Volume'), curseur);
}

/** Rempli par ecrire.js : les phrases qu'elle n'a pas comprises, s'il y en a. */
let ligneRatees = () => null;
export const surRatees = (f) => { ligneRatees = f; };

export function ouvrirReglages() {
  const { contenu } = ouvrirFeuille('Réglages', { grande: true });
  const r = app.reglages;

  const champNom = h('input', { type: 'text', maxlength: 14, value: partie.etat.nom, autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', 'aria-label': 'Son nom' });
  champNom.addEventListener('change', () => {
    const nom = nettoyerNom(champNom.value);
    if (!nom) {
      champNom.value = partie.etat.nom;
      return;
    }
    partie.modifier((e) => { e.nom = nom; });
    rafraichir();
    message(`Elle s'appelle **${nom}**.`);
  });

  let touches = 0;
  const version = h('button', {
    style: 'width:100%;padding:22px 0 8px;color:var(--efface);font:500 13px Jura', onclick: () => {
      touches += 1;
      if (touches >= 7) {
        touches = 0;
        import('./atelier.js').then((m) => m.ouvrirAtelier());
      } else if (touches >= 4) message(`Encore ${7 - touches}…`, 700);
    },
  }, `Filante ${VERSION_APP}`);

  contenu.append(
    h('div.deux', {},
      h('button.verre', { onclick: () => import('./mode-emploi.js').then((m) => m.ouvrirModeEmploi()) }, 'Mode d’emploi'),
      h('button.verre', { 'data-cle': 'partie', onclick: ouvrirPartie }, 'Ta partie')),
    h('div.groupe.surtitre', {}, 'Son'),
    bascule('son', 'Sons', 'Sa voix, les soins, les boutons.'),
    bascule('silencieux', 'Même en mode silencieux', 'Coupe-le pour écouter ta musique en même temps.'),
    segments('Fond sonore', [['aucun', 'Aucun'], ['douce', 'Nappe'], ['pluie', 'Pluie'], ['grillons', 'Grillons']],
      () => (r.ambiance ? r.nappe : 'aucun'),
      (v) => { r.ambiance = v !== 'aucun'; if (r.ambiance) r.nappe = v; }),
    volume(),
    h('div.groupe.surtitre', {}, 'Affichage'),
    segments('Taille du texte', [['normal', 'Normale'], ['grand', 'Grande'], ['tres', 'Très grande']], () => r.texte, (v) => { r.texte = v; }),
    bascule('calme', 'Mouvements réduits', 'Moins de tremblements et de transitions.'),
    h('div.groupe.surtitre', {}, 'Toi'),
    bascule('arrivee', 'Demander comment tu arrives', 'Une question par jour, un seul geste. Tes réponses restent sur ce téléphone, hors de la partie exportée.'),
    h('div.pile', {},
      h('button.verre', { onclick: () => import('./presence.js').then((m) => m.ouvrirQuelquun()) }, 'Quelqu’un à appeler'),
      ligneRatees(),
      h('button.verre.discret', { onclick: () => import('./presence.js').then((m) => m.oublierArrivees()) }, 'Oublier mes réponses')),
    h('div.groupe.surtitre', {}, 'Son nom'),
    h('div.pile', {}, champNom),
    version,
  );
}

/** Tout ce qui touche à la sauvegarde : on y vient rarement, et jamais par hasard. */
function ouvrirPartie() {
  const { contenu } = ouvrirFeuille('Ta partie', { grande: true });
  const protege = h('small', {}, '…');
  proteger().then((ok) => {
    protege.textContent = typo(ok
      ? 'Safari garde ta partie même s’il manque de place.'
      : mesures.installee ? 'Gardée sur ton iPhone. Exporte-la de temps en temps, par prudence.' : 'Installe l’app sur l’écran d’accueil pour mieux la protéger.');
  });
  contenu.append(
    h('div.ligne', {}, h('div', {}, h('strong', {}, 'Sauvegarde automatique'), protege)),
    h('div.pile', {},
      h('button.verre', { onclick: exporterFichier }, 'Exporter la partie'),
      h('button.verre', { onclick: copierCode }, 'Copier le code de la partie'),
      h('button.verre', { onclick: ouvrirImport }, 'Importer une partie'),
      h('button.verre', { onclick: () => import('./copies.js').then((m) => m.ouvrirCopies()) }, 'Copies de secours')),
    h('div.groupe.surtitre', {}, 'Widget'),
    h('p', { style: 'color:var(--texte);font-size:16px;margin-bottom:12px' }, 'Le widget ne lit pas ta partie. Recopie ce code quand elle change de forme.'),
    h('div.pile', {}, h('button.verre', { onclick: copierCodeWidget }, 'Copier le code du widget')),
    ...(!mesures.installee ? [h('div.groupe.surtitre', {}, 'Installer'), h('p', { style: 'color:var(--texte);font-size:16px' }, typo(estIPhone()
      ? 'Dans Safari : touche Partager, puis « Sur l’écran d’accueil ». Exporte ta partie avant : l’app installée démarre avec une mémoire vide.'
      : 'Sur iPhone, ouvre cette adresse dans Safari, puis Partager et « Sur l’écran d’accueil ».'))] : []),
    ...(mesures.installee && estIPhone() ? [h('details.pli', {},
      h('summary', {}, h('strong', {}, 'L’ancienne icône est restée ?')),
      h('p', { style: 'color:var(--texte);font-size:16px;margin:8px 0 14px' }, typo('iOS garde l’icône et le nom du jour de l’installation. Pour les changer sans rien perdre : exporte ta partie ici, ajoute l’app une deuxième fois depuis Safari, importe ta partie dedans, vérifie que tout y est. Et seulement après, supprime l’ancienne. Les photos de l’album ne suivent pas.')))] : []),
    h('div.groupe.surtitre', {}, 'Zone sensible'),
    h('div.pile', {}, h('button.verre.danger', { onclick: confirmerEffacement }, 'Effacer la partie')),
  );
}

export function nettoyerNom(texte) {
  return texte.replace(/[<>{}[\]"\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14);
}

const nomFichier = () => {
  const d = new Date(partie.maintenant);
  const base = partie.etat.nom.normalize('NFD').replace(/[^\w-]+/g, '').toLowerCase() || 'partie';
  return `filante-${base}-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;
};

async function exporterFichier() {
  const texte = V.encoder(partie.etat, { le: partie.maintenant });
  const fichier = new File([texte], nomFichier(), { type: 'application/json' });
  if (navigator.canShare?.({ files: [fichier] }) && estIPhone()) {
    try {
      await navigator.share({ files: [fichier], title: 'Ma partie de Filante' });
      message('Partie exportée.');
      return;
    } catch (erreur) {
      if (erreur.name === 'AbortError') return;
    }
  }
  const lien = h('a', { href: URL.createObjectURL(fichier), download: fichier.name });
  document.body.append(lien);
  lien.click();
  lien.remove();
  setTimeout(() => URL.revokeObjectURL(lien.href), 5000);
  message('Partie exportée.');
}

const copierCode = () => copier(V.versCode(partie.etat, { le: partie.maintenant }), 'Code de la partie', 'Code copié. Colle-le dans une note pour le garder.');

const copierCodeWidget = () => copier(V.codeWidget(partie.etat, donnees.formes), 'Code du widget', 'Code copié. Colle-le dans les réglages du widget.');

async function copier(code, titre, fait) {
  try {
    await navigator.clipboard.writeText(code);
    son.valider();
    message(fait);
  } catch {
    const { contenu } = ouvrirFeuille(titre);
    const zone = h('textarea', { readonly: true, style: 'min-height:200px' });
    zone.value = code;
    contenu.append(h('p', { style: 'margin-bottom:12px' }, 'Sélectionne tout, puis copie.'), zone);
    zone.focus();
    zone.select();
  }
}

export function ouvrirImport() {
  const { contenu } = ouvrirFeuille('Importer');
  const zone = h('textarea', { placeholder: 'Colle ici un code VEILLE1…', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false' });
  const choix = h('input', { type: 'file', accept: '.json,application/json,text/plain', style: 'display:none' });
  const resultat = h('div.pile');
  choix.addEventListener('change', async () => {
    const f = choix.files?.[0];
    if (f) examiner(await f.text());
  });
  zone.addEventListener('input', () => { if (zone.value.trim().length > 30) examiner(zone.value); });

  function examiner(texte) {
    try {
      const { etat, le } = V.depuisCode(texte);
      zone.blur(); // range le clavier : le bouton est dessous
      son.valider();
      resultat.replaceChildren(
        h('p', { style: 'font-size:18px;color:var(--vif);text-align:center;margin-top:6px' },
          typo(`${etat.nom || 'Sans nom'}, jour ${V.jourDepuisArrivee(etat, Math.max(le, etat.derniereVisite))}, lien ${Math.round(etat.jauges.lien)} %`)),
        ...(partie.etat?.arriveeFinie ? [h('p', { style: 'font-size:15px;color:var(--doux);text-align:center' }, typo(`Elle remplacera ${partie.etat.nom}. Ta partie actuelle restera dans tes copies de secours.`))] : []),
        h('button.verre.plein', { onclick: () => remplacer(etat) }, 'Reprendre cette partie'));
    } catch (erreur) {
      son.refuser();
      resultat.replaceChildren(h('p', { style: 'color:#ffb0d4;text-align:center' }, typo(erreur.message)));
    }
  }
  async function remplacer(etat) {
    if (partie.etat?.arriveeFinie && !await mettreDeCote(partie.etat, partie.maintenant, 'avant-import')) {
      message('Impossible de garder ta partie actuelle. Exporte-la d’abord.');
      return;
    }
    // Une partie importée est une vraie partie, à l'heure réelle.
    horloge.revenirAuReel();
    finirEssai();
    partie.etat = etat;
    partie.quitter();
    setTimeout(() => location.reload(), 250);
  }
  contenu.append(h('div.pile', {}, h('button.verre', { onclick: () => choix.click() }, 'Choisir un fichier'), choix, zone), resultat);
}

function confirmerEffacement() {
  const { contenu } = ouvrirFeuille('Effacer la partie');
  contenu.append(
    h('p', { style: 'font-size:17.5px' }, typo(`${partie.etat.nom}, ses souvenirs, son carnet et ses photos disparaîtront de cet appareil. Tes réponses et la personne que tu as choisie aussi. Si tu veux pouvoir revenir en arrière, exporte d'abord.`)),
    h('div.pile', { style: 'margin-top:18px' },
      h('button.verre', { onclick: exporterFichier }, 'Exporter d’abord'),
      h('button.verre.danger', {
        onclick: async () => {
          partie.etat = null;
          horloge.revenirAuReel();
          await import('./album.js').then((m) => m.effacerAlbum());
          await toutEffacer();
          location.reload();
        },
      }, 'Effacer pour de bon'),
      h('button.verre.discret', { onclick: () => app.feuille?.fermer() }, 'Annuler')));
}

export { dureeTexte };

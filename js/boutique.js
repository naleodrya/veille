// La boutique : elle essaie tout en direct, au-dessus du comptoir.
import * as V from '../core/index.js';
import { app, dire, replique } from './app.js';
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { son } from './son.js';
import { parole } from './parole.js';
import { el, montrer, disposer } from './ecran.js';
import { h, typo, nombre, attendre } from './outils.js';
import { ICONES, OBJETS } from './icones.js';
import { habiller } from './tenue.js';
import { entrerRefuge } from './refuge.js';
import { verifierProgres } from './progres.js';

const RAYONS = [['douceurs', 'Douceurs'], ['teintes', 'Teintes'], ['regards', 'Regards'], ['orbites', 'Autour'], ['decors', 'Décors']];
const AVIS = { adore: 'Elle adore', aime: 'Elle aime bien', bof: 'Pas son genre' };

/** La vignette d'un objet : un dessin, une pastille de couleurs ou un petit paysage. */
export function vignette(rayon, o) {
  if (rayon === 'teintes') return h('span.vignette.teinte', { style: `--a:${o.couleurs[0]};--b:${o.couleurs[1]};--c:${o.couleurs[2]}` });
  if (rayon === 'decors') return h(`span.vignette.decor.decor-${o.id}`);
  return h('span.vignette', { html: OBJETS[rayon === 'regards' ? `regard_${o.id}` : o.id] ?? ICONES.eclat });
}

export function ouvrirBoutique(depart = 'douceurs') {
  const { scene } = app;
  app.mode = 'boutique';
  son.ouvrir();
  parole.effacer();
  montrer({});
  scene.anneauCible = 0;
  scene.lacher();
  const place = disposer(scene, 'boutique');
  scene.fixer(0, -0.25);
  app.gestes = {
    bas: (x, y) => { scene.regarder(x, y); scene.toucher(x, y, 0.7); },
    bouge: (x, y) => { scene.regarder(x, y); scene.toucher(x, y, 0.7); },
    haut: (x, y) => { scene.lacher(); scene.fixer(0, -0.25); scene.onde(x, y); son.poc(); },
  };

  let rayon = depart;
  let choisi = null;
  let occupe = false;

  const compte = h('b');
  const bourse = h('span.bourse', {}, h('span', { html: ICONES.eclat }), compte);
  const tete = h('div.boutique-tete', {}, h('h2', {}, 'Boutique'),
    h('div.outils', {}, bourse, h('button.outil', { 'aria-label': 'Fermer', html: ICONES.fermer, onclick: () => fermer() })));
  const onglets = h('div.onglets', { role: 'tablist' }, RAYONS.map(([cle, nom]) =>
    h('button.onglet', { role: 'tab', 'data-cle': cle, onclick: () => { son.touche(); montrerRayon(cle); } }, nom)));
  const grille = h('div.contenu.grille');
  const fiche = h('div.fiche');
  const comptoir = h('section.comptoir', { style: `top:${place.comptoir}px` }, onglets, grille, fiche);
  el.app.append(tete, comptoir);

  const objets = () => donnees.boutique[rayon].filter((o) => V.objetVisible(partie.etat, o));
  const estPorte = (o) => partie.etat.tenue[rayon] === o.id;
  const aElle = (o) => o.prix === 0 || partie.etat.possede[o.id] > 0;
  const assezGrande = (o) => V.niveau(partie.etat).niveau >= (o.niveau ?? 1);

  function montrerRayon(cle) {
    rayon = cle;
    for (const o of onglets.children) o.setAttribute('aria-selected', o.dataset.cle === cle);
    // Seule la rangée d'onglets défile : scrollIntoView faisait aussi glisser toute l'interface vers le haut.
    const o = onglets.querySelector('[aria-selected=true]');
    if (o) onglets.scrollTo({ left: o.offsetLeft - (onglets.clientWidth - o.offsetWidth) / 2, behavior: app.reglages.calme ? 'auto' : 'smooth' });
    habiller();
    choisi = cle === 'douceurs' ? null : objets().find(estPorte) ?? null;
    grille.scrollTop = 0;
    dessiner(true);
  }

  function dessiner(entree = false) {
    const e = partie.etat;
    compte.textContent = nombre(e.eclats);
    grille.classList.toggle('entree', entree);
    grille.replaceChildren(...objets().map((o, i) => {
      const ouvert = assezGrande(o);
      let etiquette;
      if (rayon === 'douceurs') etiquette = e.possede[o.id] ? h('span.prix.offert', {}, `×${e.possede[o.id]}`) : prix(o);
      else if (estPorte(o)) etiquette = h('span.prix.porte', {}, 'Porté');
      else if (aElle(o)) etiquette = h('span.prix.acquis', {}, 'À elle');
      else etiquette = prix(o);
      if (!ouvert && !aElle(o)) etiquette = h('span.prix.ferme', {}, typo(`Niveau ${o.niveau}`));
      const avis = rayon === 'douceurs' && e.gouts[o.id];
      return h(`button.objet${choisi?.id === o.id ? '.choisi' : ''}${ouvert || aElle(o) ? '' : '.ferme'}`, {
        style: entree ? `animation-delay:${Math.min(i, 9) * 30}ms` : '', onclick: () => choisir(o), 'aria-label': o.nom,
      }, vignette(rayon, o), h('span.nom-objet', {}, typo(o.nom)), etiquette, avis ? h(`i.avis.${avis}`) : null);
    }));
    dessinerFiche();
  }

  const prix = (o) => h('span.prix', {}, h('span', { html: ICONES.eclat }), nombre(o.prix));

  function dessinerFiche() {
    if (!choisi) {
      fiche.replaceChildren(h('p.invite-fiche', {}, typo(rayon === 'douceurs' ? 'Choisis quelque chose à lui faire goûter.' : 'Touche un objet : elle l’essaie tout de suite.')));
      return;
    }
    const e = partie.etat;
    const o = choisi;
    let bouton;
    if (!assezGrande(o) && !aElle(o)) bouton = h('button.verre', { disabled: true }, typo(`Au niveau ${o.niveau}`));
    else if (rayon === 'douceurs') bouton = h('button.verre.plein', { onclick: () => offrir(o) }, 'Offrir', e.possede[o.id] ? ` ×${e.possede[o.id]}` : prix(o));
    else if (estPorte(o)) {
      const gratuit = donnees.boutique[rayon].find((x) => x.prix === 0);
      bouton = o.prix === 0 ? h('button.verre', { disabled: true }, 'Déjà porté') : h('button.verre', { onclick: () => porter(gratuit) }, 'Retirer');
    } else if (aElle(o)) bouton = h('button.verre.plein', { onclick: () => porter(o) }, rayon === 'decors' ? 'Installer' : 'Mettre');
    else bouton = h('button.verre.plein', { onclick: () => acheter(o) }, 'Acheter', prix(o));
    const avis = rayon === 'douceurs' ? h(`small.gout${e.gouts[o.id] ? `.${e.gouts[o.id]}` : ''}`, {}, e.gouts[o.id] ? AVIS[e.gouts[o.id]] : 'Jamais goûté') : null;
    fiche.replaceChildren(h('div.mots', {}, h('strong', {}, typo(o.nom), avis), h('p', {}, typo(o.texte))), bouton);
  }

  function choisir(o) {
    if (occupe) return;
    choisi = o;
    son.touche();
    if (rayon !== 'douceurs') {
      habiller({ ...partie.etat.tenue, [rayon]: o.id });
      scene.ressentir('curiosite', 1.6);
    } else scene.fixer(0, -0.6);
    dessiner();
  }

  /** Un refus se dit, avec sa raison. */
  function refuser(raison) {
    son.refuser();
    dire({ eclats: 'boutique.pauvre', niveau: 'boutique.niveau', assez: 'boutique.assez' }[raison] ?? 'boutique.pauvre');
  }

  function acheter(o) {
    const r = partie.agir((e) => V.acheter(e, rayon, o));
    if (!r.ok) {
      refuser(r.raison);
      return;
    }
    fete(o);
  }
  function porter(o) {
    const r = partie.agir((e) => V.porter(e, rayon, o));
    if (!r.ok) return;
    if (o.prix) fete(o, false);
    else {
      son.fermer();
      choisi = o;
      habiller();
      dessiner();
    }
  }
  function fete(o, achat = true) {
    choisi = o;
    habiller();
    if (achat) son.piece();
    son.valider();
    scene.onde();
    scene.sursaut(0.5);
    if (achat) scene.gerbe(scene.place.cx, scene.place.cy, 36, [0.7, 0.95, 1], 0.9);
    dire(`boutique.${rayon}`);
    dessiner();
  }

  async function offrir(o) {
    if (occupe) return;
    if (partie.etat.jour.douceurs >= V.REGLAGES.douceurs.parJour) {
      refuser('assez');
      return;
    }
    if (!partie.etat.possede[o.id]) {
      const achat = V.acheter(partie.etat, 'douceurs', o);
      if (!achat.ok) {
        refuser(achat.raison);
        return;
      }
      partie.agir(() => achat);
    }
    occupe = true;
    parole.effacer();
    dessiner();
    scene.fixer(0, -0.5);
    scene.ressentir('curiosite', Infinity);
    son.valider();
    // L'objet s'envole du comptoir jusqu'à elle.
    const { cx, cy } = scene.place;
    const depart = fiche.getBoundingClientRect();
    const vol = h('span.vol', { html: OBJETS[o.id] ?? ICONES.eclat, style: `left:${cx}px;top:${depart.top}px` });
    el.app.append(vol);
    const trajet = vol.animate([
      { transform: 'translate(-50%, 0) scale(1)', opacity: 0 },
      { transform: 'translate(-50%, -30px) scale(1.5)', opacity: 1, offset: 0.3 },
      { transform: `translate(-50%, ${cy - depart.top}px) scale(.25)`, opacity: 0.9 },
    ], { duration: app.reglages.calme ? 300 : 780, easing: 'cubic-bezier(.5,0,.6,1)' });
    await trajet.finished.catch(() => {});
    vol.remove();
    const r = partie.agir((e, t) => V.offrir(e, t, donnees.boutique.douceurs, o.id));
    occupe = false;
    if (app.mode !== 'boutique') return;
    scene.fixer(0, -0.1);
    const teinte = { adore: [1, 0.6, 0.85], aime: [0.5, 0.9, 1], bof: [0.45, 0.55, 0.8] }[r.avis];
    scene.gerbe(cx, cy, r.avis === 'adore' ? 60 : 24, teinte, r.avis === 'adore' ? 1.1 : 0.7);
    scene.sursaut(r.avis === 'adore' ? 0.9 : 0.4);
    if (r.avis === 'adore') scene.geste('ondes');
    son.petitCri(r.avis === 'adore' ? 'joie' : r.avis === 'bof' ? 'doute' : 'curiosite');
    dessiner();
    // La réaction d'origine, ou une de ses variantes : elle ne redit pas toujours la même chose.
    const choix = [o.reactions[r.avis], ...(o.encore?.[r.avis] ?? []).map((x) => [x])];
    const phrases = choix[Math.floor(Math.random() * choix.length)].map((x) => V.lireLigne(x));
    for (const p of phrases) {
      const ok = await parole.dire(p.texte, { emotion: p.emotion, attendre: 1500 + p.texte.length * 42 });
      if (!ok) break;
    }
  }

  function fermer() {
    if (app.mode !== 'boutique') return;
    son.fermer();
    parole.interrompre();
    tete.remove();
    comptoir.remove();
    scene.ressentir(null);
    habiller();
    entrerRefuge();
    verifierProgres();
  }
  app.fermerBoutique = fermer;

  montrerRayon(depart);
  attendre(500).then(() => {
    const r = app.mode === 'boutique' && !el.texte.querySelector('p') && replique('boutique.accueil');
    if (r) parole.dire(r.texte, { emotion: r.emotion, attendre: 2600 });
  });
}

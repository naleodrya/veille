// L'écran principal : elle, son anneau, les soins, et le contact direct avec le doigt.
import * as V from '../core/index.js';
import { app, dire, piocher, distance, contexteDuJour } from './app.js';
import { partie } from './partie.js';
import { donnees } from './donnees.js';
import { son } from './son.js';
import { parole } from './parole.js';
import { el, montrer, disposer, consigne, JAUGES_ANNEAU, TEINTES_HUMEUR, EMOTIONS_VUES, mesures } from './ecran.js';
import { h, typo, sortir, borner } from './outils.js';
import { occupee } from './vie.js';
import { auCalme, enAccueil, SILENCES } from './regie.js';
import { toucherVisiteur } from './monde.js';
import { toucherTemps, tempsLa } from './temps.js';
import { toucherChantier, dansChantier } from './chantiers.js';

let prochainePensee = Infinity;

/**
 * Ce qui l'attend : une métamorphose, un souvenir… Chaque source renvoie null ou
 * { cle, texte, icone, teinte, dit, action }. La première qui répond s'affiche au pied de la lumière.
 */
const sources = [];
export const ajouterAppel = (source) => { sources.push(source); };
/** Appelé à chaque mise à jour de l'écran principal. */
const suivis = [];
export const ajouterSuivi = (suivi) => { suivis.push(suivi); };
let appel = null;
let contact = null;
let coups = [];
let calin = 0;
let dernierCoup = 0;

export function entrerRefuge() {
  app.mode = 'libre';
  app.gestes = gestes;
  app.surImage = null;
  contact = null;
  clearTimeout(calin);
  consigne(null);
  montrer({ entete: true, jauges: true, soins: true });
  disposer(app.scene, 'refuge');
  Object.assign(app.scene, { anneauCible: 1, modeChargeCible: 0, sombreCible: 0, lourdeurCible: 0, lumiereCible: 1, yeuxOuvertsCible: 1 });
  app.scene.regarder(null);
  app.scene.lacher();
  programmerPensee();
  rafraichir();
}

/** Pour son journal. */
const noter = (cle) => partie.modifier((e) => V.noterMoment(e, cle));

const programmerPensee = (min = 22, max = 48) => {
  prochainePensee = performance.now() + (min + Math.random() * (max - min)) * 1000;
};

/** Met l'écran en accord avec l'état. */
export function rafraichir() {
  const e = partie.etat;
  if (!e?.arriveeFinie) return;
  const hum = V.humeur(e);
  const { scene } = app;
  scene.humeur(hum);
  for (const suivi of suivis) suivi();
  scene.jauges(
    JAUGES_ANNEAU.map((j) => e.jauges[j.cle] / 100),
    JAUGES_ANNEAU.map((j) => (e.jauges[j.cle] < j.seuil && !e.sommeil.actif ? 1 : 0)),
  );
  const nom = e.nom || 'Sans nom';
  if (el.nom.textContent !== nom) el.nom.textContent = nom;
  const texteHumeur = V.motHumeur(e);
  if (el.humeur.textContent !== texteHumeur) el.humeur.textContent = texteHumeur;
  el.humeur.style.setProperty('--teinte', TEINTES_HUMEUR[hum]);
  montrerHausse(e);
  for (const j of JAUGES_ANNEAU) {
    const v = Math.round(e.jauges[j.cle]);
    const b = el.jauge[j.cle];
    b.classList.toggle('basse', v < j.seuil && !e.sommeil.actif);
    b.setAttribute('aria-label', `${j.nom} : ${v} %`);
  }
  if (app.mode !== 'libre') {
    retirerAppel();
    return;
  }

  el.menu.soin.classList.toggle('besoin', Boolean(V.besoin(e)));
  pastille(el.menu.soin.firstChild, e.fragments.length ? '' : null, 'point.corrompue');
  const { etat, propositions } = V.proposer(e, partie.maintenant, donnees.discussions, contexteDuJour());
  partie.etat = etat;
  // Un point suffit : il y a du nouveau. Le nombre se voit en ouvrant.
  pastille(el.menu.parler.firstChild, propositions.some((d) => !d.repetable) ? '' : null, 'point');
  montrerAppel();
}

let emotionsVues = null;
let effacerHausse = 0;

/** Un geste vient de faire monter une émotion : on dit laquelle, un instant. */
function montrerHausse(e) {
  const avant = emotionsVues;
  // Hors du refuge, le compte s'accumule : la partie ou la discussion se dit au retour.
  if (app.mode !== 'libre' && avant) return;
  emotionsVues = { ...e.emotions };
  // Dire que ça ne va pas n'est pas un geste qui rapporte : là, on ne compte rien à l'écran.
  if (!avant || ['fond', 'lourd'].includes(app.toi.arrive)) return;
  const [cle, delta] = Object.entries(e.emotions).map(([k, v]) => [k, v - avant[k]]).sort((a, b) => b[1] - a[1])[0];
  if (delta < 2.5) return;
  const { nom, teinte } = EMOTIONS_VUES[cle];
  el.hausse.textContent = `+ ${nom.toLowerCase()}`;
  el.hausse.style.setProperty('--teinte', teinte);
  el.hausse.classList.remove('vue');
  void el.hausse.offsetWidth;
  el.hausse.classList.add('vue');
  clearTimeout(effacerHausse);
  effacerHausse = setTimeout(() => el.hausse.classList.remove('vue'), 3600);
}

/** L'invitation lumineuse au pied de la lumière. Elle disparaît dès qu'on quitte le refuge. */
/**
 * La première de la liste d'abord. Mais une invitation qu'on laisse de côté finit par céder sa place :
 * sinon, celles qui viennent après ne se verraient jamais.
 */
const passages = new Map();
function choisirAppel(tous) {
  const fois = (a) => passages.get(a.cle) ?? 0;
  if (appel && performance.now() - appel.le > 60000 && tous.length > 1) {
    passages.set(appel.cle, Math.min(...tous.filter((a) => a.cle !== appel.cle).map(fois)) + 1);
    appel.le = performance.now();
  }
  const moins = Math.min(...tous.map(fois));
  return tous.find((a) => fois(a) === moins) ?? null;
}

function montrerAppel() {
  // Elle dit d'abord bonjour ; l'invitation vient après.
  if (enAccueil()) return;
  const a = choisirAppel(sources.map((s) => s()).filter(Boolean));
  if (a?.cle === appel?.cle && (!a || appel.bouton.isConnected)) return;
  retirerAppel();
  if (!a) return;
  const bouton = h('button.appel', {
    style: `--teinte:${a.teinte}`,
    onclick: () => {
      if (app.mode !== 'libre' || app.feuille) return;
      son.valider();
      retirerAppel();
      a.action();
    },
  }, h('span', { html: a.icone }), typo(a.texte));
  el.app.insertBefore(bouton, el.parole);
  appel = { cle: a.cle, bouton, le: performance.now(), dit: a.dit };
}

/** Elle dit un mot de ce qui l'attend, quand l'écran est tranquille, et une seule fois dans la journée. */
function annoncerAppel() {
  if (!appel?.dit || performance.now() - appel.le < 2500 || !auCalme(SILENCES.annonce)) return false;
  const { cle, dit } = appel;
  appel.dit = null;
  if (partie.etat.jour.annonces.includes(cle)) return false;
  partie.modifier((e) => { e.jour.annonces.push(cle); });
  programmerPensee();
  dire(dit);
  return true;
}

export function retirerAppel() {
  if (!appel) return;
  sortir(appel.bouton, 'sort', 240);
  appel = null;
}

export function pastille(parent, texte, classe = '') {
  let p = parent.querySelector('.pastille');
  if (texte == null) {
    p?.remove();
    return;
  }
  if (!p) {
    p = h(`span.pastille${classe ? `.${classe}` : ''}`);
    parent.append(p);
  }
  if (p.textContent !== String(texte)) p.textContent = texte;
}

/** Une pensée de temps en temps, quand rien d'autre ne se passe. */
export function battementRefuge() {
  if (app.mode !== 'libre' || app.feuille || contact || annoncerAppel()) return;
  if (performance.now() < prochainePensee || !auCalme(SILENCES.pensee)) return;
  programmerPensee();
  penserToutHaut();
}

/** Rempli par principal.js : ce qui se passe quand on touche une pensée, et ce dont elle se souvient de vous deux. */
let repondre = null;
let souvenir = null;
export const surPensee = (r, s) => { repondre = r; souvenir = s; };

/** Une pensée sur la personne : ce qu'elle a retenu, ou les heures où elle la voit. */
function penserAToi() {
  const p = V.penseePersonnelle(partie.etat, partie.maintenant, Math.random());
  const r = p && piocher(`reflexion.${p.clef}`, donnees.reflexion.pensees[p.clef]);
  if (!r) return null;
  partie.modifier((e) => { e.habitudes.pensees[p.id] = e.jour.numero; });
  return { ...r, texte: V.completer(r.texte, p.valeurs) };
}

/** Exporté pour le parcours automatique. */
export function penserToutHaut() {
  const d = Math.random();
  const grave = app.toi.arrive === 'fond';
  // Une fois sur six, elle se rappelle quelque chose de vous deux ; il ne compte comme dit que si on répond.
  const rappel = d < 0.16 && !grave ? souvenir?.() : null;
  let r = null;
  let suite = null;
  if (rappel) {
    r = V.lireLigne(rappel.discussion.debut[0]);
    suite = () => {
      partie.etat = rappel.etat;
      partie.garder();
      repondre(r, rappel.discussion);
    };
  } else {
    const forme = donnees.formes.find((f) => f.id === partie.etat.formes.actuelle);
    const lubie = V.lubieDuJour(partie.etat, donnees.lubies);
    const temps = tempsLa();
    const phrases = partie.etat.bazar.phrases;
    const { chantier } = partie.etat;
    const construit = V.chantierFini(partie.etat) && donnees.chantiers.find((c) => c.id === chantier.actuel);
    const toi = d > 0.9 && !grave ? penserAToi() : null;
    if (toi) r = toi;
    else if (d < 0.32 && forme?.pensees?.length) r = piocher(`forme.${forme.id}`, forme.pensees);
    else if (d < 0.5 && lubie && !grave) r = piocher(`lubie.${lubie.id}`, lubie.pensees);
    else if (d < 0.7 && temps) r = piocher(`temps.${temps.id}`, temps.pensees);
    else if (d < 0.73 && construit) r = piocher(`chantier.${construit.id}`, construit.pensees);
    // Une phrase que vous avez écrite à deux lui revient, telle quelle.
    else if (d < 0.78 && phrases.length && !grave) r = V.lireLigne(`[rire] ${phrases[Math.floor(Math.random() * phrases.length)].texte}`);
    r ??= piocher('pensees', donnees.repliques.pensees);
    suite = () => repondre(r);
  }
  if (r) dire(r, { attendre: 3600 + r.texte.length * 45, repondre: suite });
}

/* ------------------------------ Le doigt ------------------------------ */

const gestes = {
  bas(x, y) {
    const d = distance(x, y);
    app.scene.regarder(x, y);
    occupee();
    if (toucherVisiteur(x, y)) return;
    contact = { angle: null, tour: 0, x, y, x0: x, y0: y, debut: performance.now(), parcours: 0, reste: 0, sur: d < 1.3, caresse: false };
    contact.chantier = !contact.sur && dansChantier(x, y);
    if (contact.sur) app.scene.toucher(x, y, 0.75);
    else if (!toucherTemps(x, y)) app.scene.gerbe(x, y, 5, [0.5, 0.8, 1], 0.35);
    // Un doigt qui reste posé sur elle, sans bouger : un câlin.
    clearTimeout(calin);
    const c = contact;
    if (c.sur) calin = setTimeout(() => {
      if (contact !== c || c.caresse || !c.sur || app.mode !== 'libre' || app.feuille) return;
      c.caresse = true;
      c.pret = true; // à partir d'ici, bouger le doigt la porte
      programmerPensee();
      partie.agir(V.caresser);
      noter('calin');
      app.scene.ressentir('tendresse', Infinity);
      app.scene.geste('pulser');
      app.scene.gerbe(c.x, c.y, 14, [1, 0.55, 0.82], 0.5);
      dire('toucher.calin', { emotion: 'tendresse', patience: 1500 });
    }, 1100);
  },

  bouge(x, y) {
    if (!contact) return;
    const pas = Math.hypot(x - contact.x, y - contact.y);
    contact.x = x;
    contact.y = y;
    app.scene.regarder(x, y);
    if (contact.pret && !contact.chez && Math.hypot(x - contact.x0, y - contact.y0) > 16) prendre(contact);
    if (contact.chez) {
      porter(x, y);
      return;
    }
    if (tourner(contact, x, y)) return;
    if (distance(x, y) > 1.6) {
      app.scene.lacher();
      if (contact.caresse) son.caresse(0);
      contact.sur = false;
      return;
    }
    contact.sur = true;
    app.scene.toucher(x, y, 0.9);
    contact.parcours += pas;
    contact.reste += pas;
    if (contact.parcours > 26) clearTimeout(calin);
    if (!contact.caresse && contact.parcours > 26) {
      contact.caresse = true;
      programmerPensee();
      app.scene.ressentir('tendresse', Infinity);
    }
    if (contact.caresse) son.caresse(Math.min(1, 0.2 + pas / 22));
    if (contact.reste > 85) {
      contact.reste = 0;
      contact.nombre = (contact.nombre || 0) + 1;
      partie.agir(V.caresser);
      app.scene.gerbe(x, y, 3, [1, 0.55, 0.82], 0.3);
      if (contact.nombre === 7) dire('toucher.caresse', { emotion: 'tendresse', patience: 0 });
    }
  },

  haut(x, y) {
    if (!contact) return;
    const c = contact;
    contact = null;
    clearTimeout(calin);
    son.caresse(0);
    app.scene.lacher();
    app.scene.regarder(null);
    if (c.chez) {
      poser(c);
      return;
    }
    if (c.caresse) {
      app.scene.ressentir('tendresse', 1.6);
      return;
    }
    if (c.chantier && Math.hypot(x - c.x0, y - c.y0) < 14) toucherChantier(x, y);
    else if (c.sur && performance.now() - c.debut < 420) tapoter(x, y);
  },
};

/** Elle quitte sa place et suit le doigt ; l'anneau s'efface le temps du voyage. */
function prendre(c) {
  c.chez = true;
  app.scene.lacher();
  app.scene.anneauCible = 0;
  el.jauges.classList.add('retrait');
  retirerAppel();
  app.scene.ressentir('surprise', 0.7);
  son.petitCri('surprise');
  noter('porte');
  dire('toucher.porte', { emotion: 'surprise', patience: 0 });
}

function porter(x, y) {
  const { R } = app.scene.place;
  app.scene.placer({ cx: borner(x, R, mesures.l - R), cy: borner(y - R * 0.6, mesures.haut + R * 1.4, mesures.h - mesures.bas - R * 2.4) });
}

function poser(c) {
  // Si un autre écran s'est ouvert entre-temps, sa place est déjà la bonne.
  if (app.mode !== 'libre') return;
  disposer(app.scene, 'refuge');
  app.scene.anneauCible = 1;
  el.jauges.classList.remove('retrait');
  app.scene.ressentir('joie', 1.6);
  app.scene.sursaut(0.7);
  dire('toucher.lache', { emotion: 'joie', patience: 900 });
}

/** Deux tours complets du doigt autour d'elle : elle a le tournis. */
function tourner(c, x, y) {
  const d = distance(x, y);
  if (d < 1.15 || d > 3.4) {
    c.angle = null;
    return false;
  }
  const a = Math.atan2(y - app.scene.place.cy, x - app.scene.place.cx);
  if (c.angle !== null) c.tour += Math.atan2(Math.sin(a - c.angle), Math.cos(a - c.angle));
  c.angle = a;
  if (Math.abs(c.tour) > 0.9) clearTimeout(calin);
  if (c.tournis || Math.abs(c.tour) < Math.PI * 3.6) return false;
  c.tournis = true;
  c.caresse = true;
  programmerPensee();
  app.scene.lacher();
  app.scene.geste('tourner');
  app.scene.geste('trembler');
  app.scene.ressentir('surprise', 1.2);
  son.petitCri('surprise');
  noter('tournis');
  dire('toucher.tournis', { emotion: 'rire', patience: 1500 });
  return true;
}

function tapoter(x, y) {
  const { scene } = app;
  const maintenant = performance.now();
  coups = [...coups.filter((t) => maintenant - t < 3200), maintenant];
  scene.onde(x, y);
  programmerPensee();

  if (coups.length >= 7) {
    coups = [];
    partie.agir(V.agacer);
    scene.geste('trembler');
    son.petitCri('boude');
    dire('toucher.trop', { emotion: 'boude', patience: 2000 });
    return;
  }
  const double = maintenant - dernierCoup < 330;
  dernierCoup = double ? 0 : maintenant;
  if (double) {
    scene.geste('clignerfort');
    scene.geste('trembler');
    scene.sursaut(0.7);
    scene.ressentir('rire', 1.8);
    son.petitCri('joie');
    noter('chatouille');
    dire('toucher.chatouille', { emotion: 'rire', patience: 900 });
    return;
  }
  if (scene.oeilTouche(x, y) >= 0) {
    scene.cligner(2);
    scene.sursaut(0.5);
    son.petitCri('surprise');
    if (coups.length === 1 || Math.random() < 0.3) dire('toucher.oeil', { patience: 0 });
    else scene.ressentir('doute', 1.2);
    return;
  }
  scene.sursaut(0.28);
  son.poc();
  if (Math.random() < 0.34) dire('toucher.simple', { patience: 0 });
  else scene.ressentir(['joie', 'curiosite', 'surprise'][Math.floor(Math.random() * 3)], 1.3);
}

/** Toucher une icône de l'anneau explique la jauge. */
export function expliquerJauge(cle) {
  if (app.mode !== 'libre') return;
  const j = JAUGES_ANNEAU.find((x) => x.cle === cle);
  const v = Math.round(partie.etat.jauges[cle]);
  son.touche();
  programmerPensee();
  const carte = h('p', { style: 'animation:monte .4s' },
    h('span', { style: `color:${j.teinte};font-family:Jura;font-size:18px` }, typo(`${j.nom} ${v} %`)),
    h('br'),
    h('span', { style: 'font-size:16.5px;color:var(--texte)' }, typo(j.aide)));
  parole.montrer(carte, 5200);
}

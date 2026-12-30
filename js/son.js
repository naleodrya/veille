// Tous les sons sont fabriqués ici, à la volée. Aucun fichier audio.
// Une seule gamme (ré mineur) pour que tout s'accorde.

const RE = 146.83;
const GAMME = [0, 3, 5, 7, 10];
const demiTons = (n) => RE * 2 ** (n / 12);
/** Note n de la gamme pentatonique, en montant d'octave en octave. */
const degre = (n) => demiTons(GAMME[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5));

// Hauteur et durée de sa voix selon l'émotion.
const VOIX = {
  joie: [14, 0.8], rire: [15, 0.7], malice: [12, 0.8], surprise: [16, 0.7], emerveillement: [14, 1.2],
  curiosite: [13, 0.9], tendresse: [10, 1.4], gene: [11, 0.9], doute: [10, 1], ecoute: [10, 1.1],
  tristesse: [7, 1.7], fatigue: [6, 1.8], peur: [15, 0.6], boude: [6, 0.9], serieuse: [8, 1.1],
  fierte: [11, 1.1], concentration: [9, 0.9], endormie: [5, 2.2],
};

let ctx = null;
let sortie;
let espace;
let bruitBlanc;
let ambianceNoeuds = null;
let minuterieCloches = 0;
let toneCharge = null;
let toneCaresse = null;
let toneFriture = null;
let dernierBlip = 0;

// Le fond sonore change d'un jour à l'autre : trois accords qui se relaient, et un petit air de quatre à six notes.
// Tous viennent de la même gamme : rien ne sonne faux avec le reste.
const ACCORDS = [[-12, -5, 2, 3], [-9, -2, 3, 7], [-7, 0, 5, 10], [-5, -2, 5, 10], [-14, -7, 0, 3], [-12, 0, 7, 10]];
let suiteAccords = [0, 1, 4];
let air = [10, 12, 14, 13];
let minuterieAccord = 0;

export const son = {
  actif: true,
  ambiance: true,
  volume: 1,
  nappe: 'douce',
  /** S'entendre aussi quand l'iPhone est en mode silencieux. */
  silencieux: true,

  /** À appeler depuis un vrai toucher : iOS refuse le son sinon. */
  reveiller() {
    if (!this.actif) return;
    try {
      if (!ctx) construire();
      if (ctx.state !== 'running') ctx.resume?.();
    } catch {
      this.actif = false;
    }
  },

  regler({ actif, ambiance, volume, nappe, silencieux }) {
    if (volume !== undefined) this.volume = volume;
    if (nappe !== undefined && nappe !== this.nappe) {
      this.nappe = nappe;
      if (ctx) this.taire();
    }
    if (actif !== undefined) this.actif = actif;
    if (ambiance !== undefined) this.ambiance = ambiance;
    if (silencieux !== undefined) this.silencieux = silencieux;
    choisirSession();
    if (!this.actif) {
      this.taire();
      if (ctx) sortie.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
      return;
    }
    this.reveiller();
    if (ctx) sortie.gain.setTargetAtTime(0.9 * this.volume, ctx.currentTime, 0.05);
    if (this.ambiance) this.lancerAmbiance();
    else this.taire();
  },

  suspendre() {
    clearTimeout(minuterieCloches);
    this.finCharge();
    this.caresse(0);
    this.friture(0);
    ctx?.suspend?.();
  },

  reprendre() {
    if (this.actif && ctx) {
      ctx.resume?.();
      if (ambianceNoeuds?.cloches) cloches();
    }
  },

  /* ---------------- Interface ---------------- */
  touche() { note(degre(15), 0.09, 0.05, 'sine', 0.25); },
  ouvrir() { [10, 12, 14].forEach((n, i) => note(degre(n), 0.22, 0.045, 'sine', 0.5, i * 0.045)); },
  fermer() { [14, 12, 10].forEach((n, i) => note(degre(n), 0.2, 0.04, 'sine', 0.5, i * 0.04)); },
  valider() { [10, 13, 15].forEach((n, i) => note(degre(n), 0.4, 0.06, 'triangle', 0.6, i * 0.07)); },
  refuser() { note(degre(4), 0.2, 0.07, 'triangle', 0.2); note(degre(3), 0.26, 0.07, 'triangle', 0.2, 0.09); },
  carnet() { [12, 15, 17, 20].forEach((n, i) => note(degre(n), 0.6, 0.035, 'sine', 0.9, i * 0.06)); },

  /* ---------------- Sa voix ---------------- */
  blip(emotion) {
    if (!pret() || ctx.currentTime - dernierBlip < 0.045) return;
    dernierBlip = ctx.currentTime;
    const [base, duree] = VOIX[emotion] ?? [11, 1];
    const f = degre(base + Math.floor(Math.random() * 5) - 2);
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const filtre = ctx.createBiquadFilter();
    const g = ctx.createGain();
    o.type = 'triangle';
    o2.type = 'sine';
    o.frequency.setValueAtTime(f * (1.05 + Math.random() * 0.05), t);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.05);
    o2.frequency.value = f * 2.01;
    filtre.type = 'bandpass';
    filtre.frequency.value = 700 + Math.random() * 1500;
    filtre.Q.value = 1.6;
    enveloppe(g, t, 0.075, 0.006, 0.085 * duree);
    o.connect(filtre);
    o2.connect(filtre);
    filtre.connect(g);
    vers(g, 0.32);
    for (const x of [o, o2]) {
      x.start(t);
      x.stop(t + 0.3 * duree + 0.05);
    }
  },

  petitCri(emotion = 'surprise') {
    if (!pret()) return;
    const [base] = VOIX[emotion] ?? [13];
    glisse(degre(base), degre(base + 3), 0.16, 0.07);
  },

  /* ---------------- Soins ---------------- */
  /** v de 0 à 1,3 : la tension monte avec la charge. */
  charge(v) {
    if (!pret()) return;
    const t = ctx.currentTime;
    if (!toneCharge) {
      const o = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const filtre = ctx.createBiquadFilter();
      const g = ctx.createGain();
      o.type = 'sawtooth';
      o2.type = 'triangle';
      filtre.type = 'lowpass';
      filtre.Q.value = 3;
      g.gain.value = 0;
      o.connect(filtre);
      o2.connect(filtre);
      filtre.connect(g);
      vers(g, 0.5);
      o.start();
      o2.start();
      toneCharge = { o, o2, filtre, g };
    }
    const f = degre(0) * 2 ** (Math.min(v, 1.3) * 2);
    toneCharge.o.frequency.setTargetAtTime(f, t, 0.04);
    toneCharge.o2.frequency.setTargetAtTime(f * 1.5, t, 0.04);
    toneCharge.filtre.frequency.setTargetAtTime(260 + v * 1900, t, 0.05);
    toneCharge.g.gain.setTargetAtTime(0.05 + (v > 1 ? 0.03 * Math.sin(t * 60) : 0), t, 0.05);
  },
  finCharge(resultat) {
    if (toneCharge) {
      const { o, o2, g } = toneCharge;
      const t = ctx.currentTime;
      g.gain.setTargetAtTime(0, t, 0.04);
      o.stop(t + 0.3);
      o2.stop(t + 0.3);
      toneCharge = null;
    }
    if (resultat === 'parfait') [10, 12, 14, 17, 20].forEach((n, i) => note(degre(n), 0.7, 0.055, 'sine', 0.9, i * 0.055));
    if (resultat === 'bien') [8, 10, 13].forEach((n, i) => note(degre(n), 0.4, 0.055, 'triangle', 0.6, i * 0.06));
    if (resultat === 'deborde') {
      glisse(degre(16), degre(7), 0.28, 0.08);
      setTimeout(() => pret() && glisse(degre(11), degre(16), 0.09, 0.07), 330);
    }
  },
  noeud(i) { note(degre(8 + i), 0.5, 0.07, 'triangle', 0.7); note(degre(13 + i), 0.3, 0.025, 'sine', 0.8); },
  repare() { [8, 10, 12, 15, 18].forEach((n, i) => note(degre(n), 0.8, 0.05, 'triangle', 0.9, i * 0.05)); },
  glitch() {
    if (!pret()) return;
    for (let i = 0; i < 5; i++) {
      note(120 + Math.random() * 900, 0.035, 0.045, 'square', 0.1, i * 0.034 + Math.random() * 0.02);
    }
    souffle(0.12, 0.05, 2600);
  },
  endormir() { [15, 13, 12, 10, 8, 5].forEach((n, i) => note(degre(n), 1.1, 0.05, 'sine', 1, i * 0.17)); },
  eveil() { [5, 8, 10, 13, 15].forEach((n, i) => note(degre(n), 0.8, 0.05, 'sine', 1, i * 0.09)); },
  craquer() { souffle(0.25, 0.07, 5200); [18, 21, 17].forEach((n, i) => note(degre(n), 0.5, 0.045, 'sine', 1, i * 0.05)); },
  poc() { glisse(degre(11 + Math.floor(Math.random() * 3)), degre(8), 0.09, 0.08); },

  /** Ronronnement quand on la caresse. force 0 = arrêt. */
  caresse(force) {
    if (!force) {
      if (toneCaresse) {
        toneCaresse.g.gain.setTargetAtTime(0, ctx.currentTime, 0.18);
        const vieux = toneCaresse;
        toneCaresse = null;
        setTimeout(() => {
          vieux.o.stop();
          vieux.lfo.stop();
        }, 1200);
      }
      return;
    }
    if (!pret()) return;
    if (!toneCaresse) {
      const o = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const prof = ctx.createGain();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.value = degre(0);
      lfo.frequency.value = 21;
      prof.gain.value = 0.03;
      g.gain.value = 0;
      lfo.connect(prof);
      prof.connect(g.gain);
      o.connect(g);
      vers(g, 0.35);
      o.start();
      lfo.start();
      toneCaresse = { o, lfo, g };
    }
    toneCaresse.o.frequency.setTargetAtTime(degre(0) * (1 + force * 0.5), ctx.currentTime, 0.1);
    toneCaresse.g.gain.setTargetAtTime(0.05, ctx.currentTime, 0.12);
  },

  /* ---------------- Mini-jeux et récompenses ---------------- */
  /** Une lumière attrapée : la note monte avec la série, puis redescend d'une octave. */
  etincelle(n) { note(degre(10 + (n % 10)), 0.28, 0.05, 'sine', 0.45); note(degre(15 + (n % 10)), 0.14, 0.018, 'triangle', 0.4); },
  echo(i) { note(degre(8 + i * 2), 0.62, 0.085, 'triangle', 0.7); note(degre(13 + i * 2), 0.4, 0.026, 'sine', 0.9); },
  bonus() { [12, 15, 19].forEach((n, i) => note(degre(n), 0.42, 0.055, 'triangle', 0.7, i * 0.05)); },
  frole() { note(degre(19), 0.07, 0.03, 'sine', 0.3); },
  saut(haut) { if (pret()) glisse(degre(haut ? 9 : 12), degre(haut ? 12 : 9), 0.08, 0.055); },
  vague() { [10, 13, 15, 18].forEach((n, i) => note(degre(n), 0.5, 0.045, 'sine', 0.9, i * 0.055)); },
  cran(n) { note(degre(6 + Math.min(n, 14)), 0.12, 0.06, 'triangle', 0.25); },
  tampon() { souffle(0.06, 0.16, 420); note(degre(0), 0.12, 0.13, 'triangle', 0.15); },
  briser() { souffle(0.16, 0.05, 4600); note(degre(17), 0.3, 0.04, 'sine', 0.8); },
  rebond() { note(degre(5), 0.09, 0.05, 'triangle', 0.3); },
  lancer(force = 1) { if (pret()) glisse(degre(5), degre(5) * (1.6 + force), 0.16, 0.07); },
  decompte(n) { note(degre([10, 13, 17][n] ?? 10), n === 2 ? 0.4 : 0.12, 0.055, 'triangle', 0.4); },
  finPartie() { [13, 10, 8, 5].forEach((n, i) => note(degre(n), 0.5, 0.05, 'triangle', 0.8, i * 0.1)); },
  etoile(i) { note(degre(12 + i * 2), 0.6, 0.06, 'triangle', 0.8); note(degre(17 + i * 2), 0.4, 0.025, 'sine', 0.9, 0.03); },
  piece() { [17, 20].forEach((n, i) => note(degre(n), 0.32, 0.045, 'sine', 0.6, i * 0.07)); },
  niveau() { [5, 8, 10, 13, 15, 18, 20].forEach((n, i) => note(degre(n), 0.9, 0.05, i % 2 ? 'sine' : 'triangle', 1, i * 0.07)); },

  /** Un battement sourd, de plus en plus haut quand la métamorphose approche. */
  battement(force) { note(degre(Math.round(force * 5)) / 2, 0.34, 0.16, 'sine', 0.35); note(degre(Math.round(force * 5)) / 2, 0.22, 0.1, 'sine', 0.3, 0.14); },
  eclosion() {
    souffle(1.5, 0.09, 2400);
    [0, 5, 7, 10, 12, 15, 17, 20, 22].forEach((n, i) => note(degre(n), 2.4, 0.045, i % 2 ? 'sine' : 'triangle', 1.3, i * 0.055));
  },

  /** Trois notes. Elle les connaît sans savoir d'où. */
  troisNotes() { [[17, 0], [20, 0.42], [15, 0.84]].forEach(([d, q]) => note(demiTons(d + 7), 1.3, 0.07, 'sine', 1.1, q)); },

  /** Et la quatrième, qui répond. */
  quatreNotes() { this.troisNotes(); note(demiTons(24), 2.6, 0.075, 'sine', 1.2, 1.34); note(demiTons(12), 2.4, 0.03, 'triangle', 1.2, 1.34); },
  laQuatrieme() { note(demiTons(24), 2.6, 0.075, 'sine', 1.2); note(demiTons(12), 2.4, 0.03, 'triangle', 1.2); },
  siffler(i) { note(demiTons([24, 27, 22][i]) * (1 + (Math.random() - 0.5) * 0.008), 1.1, 0.07, 'sine', 1.1); },

  /* ---------------- Souvenirs ---------------- */
  /** Le grésillement d'un souvenir abîmé. force 0 = arrêt. */
  friture(force) {
    if (!force) {
      if (!toneFriture) return;
      const { s, g } = toneFriture;
      toneFriture = null;
      g.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
      setTimeout(() => s.stop(), 900);
      return;
    }
    if (!pret()) return;
    if (!toneFriture) {
      const s = ctx.createBufferSource();
      const f = ctx.createBiquadFilter();
      const g = ctx.createGain();
      s.buffer = bruitBlanc;
      s.loop = true;
      f.type = 'bandpass';
      f.frequency.value = 2600;
      f.Q.value = 0.9;
      g.gain.value = 0;
      s.connect(f);
      f.connect(g);
      vers(g, 0.25);
      s.start();
      toneFriture = { s, f, g };
    }
    // Des paquets irréguliers, comme une radio mal réglée.
    const t = ctx.currentTime;
    toneFriture.f.frequency.setTargetAtTime(1500 + Math.random() * 3200, t, 0.03);
    toneFriture.g.gain.setTargetAtTime(force * (0.006 + 0.045 * Math.random() ** 3), t, 0.018);
  },
  lettre(i) { note(degre(13 + (i * 3) % 7), 0.09, 0.014, 'sine', 0.6); },
  motRendu(i) { note(degre(10 + i * 2), 0.8, 0.06, 'triangle', 0.9); note(degre(15 + i * 2), 0.6, 0.028, 'sine', 1, 0.06); },
  souvenirRemis() {
    souffle(1.6, 0.04, 1300);
    [5, 8, 10, 13, 15, 18].forEach((n, i) => note(degre(n), 2, 0.042, i % 2 ? 'sine' : 'triangle', 1.2, i * 0.11));
  },
  chapitre() {
    souffle(2.2, 0.045, 700);
    [[-12, 0], [0, 0.1], [7, 0.5], [12, 0.9]].forEach(([d, q]) => note(demiTons(d + 12), 3.4, 0.05, 'triangle', 1.3, q));
  },
  /** Une vieille sonnerie, très loin. */
  sonnerie() {
    if (!pret()) return;
    for (let i = 0; i < 14; i++) note(i % 2 ? 1174 : 987, 0.07, 0.03, 'triangle', 1, i * 0.055);
  },
  raccrocher() { note(degre(3), 0.12, 0.12, 'triangle', 0.3); souffle(0.05, 0.12, 900); },

  arrivee() {
    if (!pret()) return;
    souffle(1.6, 0.05, 900);
    [0, 5, 7].forEach((n, i) => note(degre(n), 2.6, 0.05, 'sine', 1.2, i * 0.3));
  },

  /** Une lame de la boîte à musique, de 0 (grave) à 6. */
  lame(n, force = 1) {
    note(degre(10 + n), 0.9, 0.075 * force, 'sine', 0.8);
    note(degre(15 + n), 0.4, 0.02 * force, 'triangle', 0.7);
  },

  /** Choisit la musique du jour. n : le numéro du jour. */
  jour(n) {
    let g = n * 7919 + 17;
    const tirer = (m) => { g = (g * 1103515245 + 12345) % 2147483648; return Math.floor((g / 2147483648) * m); };
    const depart = tirer(ACCORDS.length);
    suiteAccords = [depart, (depart + 1 + tirer(2)) % ACCORDS.length, (depart + 3 + tirer(2)) % ACCORDS.length];
    let k = 10 + tirer(5);
    air = Array.from({ length: 4 + tirer(3) }, () => { const ici = k; k = Math.max(8, Math.min(19, k + [-2, -1, 1, 1, 2, 3][tirer(6)])); return ici; });
  },
  /* ---------------- Ambiance ---------------- */
  lancerAmbiance() {
    if (!pret() || ambianceNoeuds) return;
    if (this.nappe === 'pluie' || this.nappe === 'grillons') {
      ambianceNoeuds = this.nappe === 'pluie' ? averse() : grillons();
      return;
    }
    const g = ctx.createGain();
    g.gain.value = 0;
    g.gain.setTargetAtTime(0.05, ctx.currentTime, 3);
    const filtre = ctx.createBiquadFilter();
    filtre.type = 'lowpass';
    filtre.frequency.value = 420;
    const oscs = [0.5, 0.36, 0.2, 0.12].map((vol, i) => {
      const n = ACCORDS[suiteAccords[0]][i];
      const o = ctx.createOscillator();
      const v = ctx.createGain();
      const lfo = ctx.createOscillator();
      const p = ctx.createGain();
      o.type = 'triangle';
      o.frequency.value = demiTons(n);
      o.detune.value = i * 4 - 6;
      v.gain.value = vol;
      lfo.frequency.value = 0.04 + i * 0.023;
      p.gain.value = vol * 0.55;
      lfo.connect(p);
      p.connect(v.gain);
      o.connect(v);
      v.connect(filtre);
      o.start();
      lfo.start();
      return [o, lfo];
    });
    filtre.connect(g);
    g.connect(sortie);
    g.connect(espace);
    ambianceNoeuds = { g, oscs: oscs.flat(), voix: oscs.map(([o]) => o), cloches: true };
    cloches();
    changerAccord(0);
  },
  taire() {
    clearTimeout(minuterieCloches);
    clearTimeout(minuterieAccord);
    if (!ambianceNoeuds) return;
    const { g, oscs } = ambianceNoeuds;
    ambianceNoeuds = null;
    g.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
    setTimeout(() => oscs.forEach((o) => o.stop()), 2500);
  },
};

/* ------------------------------------------------------------------ */

const pret = () => son.actif && ctx && ctx.state === 'running';

/** Une source qui tourne en boucle, filtrée, qui arrive doucement. */
function fond(volume, sources) {
  const g = ctx.createGain();
  g.gain.value = 0;
  g.gain.setTargetAtTime(volume, ctx.currentTime, 2);
  g.connect(sortie);
  return { g, oscs: sources(g) };
}

/** La pluie : du bruit adouci, qui enfle et retombe lentement. */
const averse = () => fond(0.05, (g) => {
  // Deux secondes de bruit : une seule, et la boucle s'entendrait.
  const tampon = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = tampon.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource();
  s.buffer = tampon;
  s.loop = true;
  const grave = ctx.createBiquadFilter();
  grave.type = 'lowpass';
  grave.frequency.value = 1500;
  const aigu = ctx.createBiquadFilter();
  aigu.type = 'highpass';
  aigu.frequency.value = 260;
  const vague = ctx.createOscillator();
  const prof = ctx.createGain();
  vague.frequency.value = 0.07;
  prof.gain.value = 420;
  vague.connect(prof);
  prof.connect(grave.frequency);
  s.connect(grave);
  grave.connect(aigu);
  aigu.connect(g);
  s.start();
  vague.start();
  return [s, vague];
});

/** Les grillons : deux voix aiguës qui battent chacune à leur rythme, sur une nuit grave. */
const grillons = () => fond(0.05, (g) => [[4100, 17, 0.62, 0.09], [4480, 21, 0.47, 0.06]].flatMap(([f, battement, phrase, volume]) => {
  const o = ctx.createOscillator();
  o.frequency.value = f;
  const trille = ctx.createGain();
  const souffle = ctx.createGain();
  trille.gain.value = volume / 2;
  souffle.gain.value = 0.5;
  const b = ctx.createOscillator();
  const pb = ctx.createGain();
  b.type = 'square';
  b.frequency.value = battement;
  pb.gain.value = volume / 2;
  b.connect(pb);
  pb.connect(trille.gain);
  const p = ctx.createOscillator();
  const pp = ctx.createGain();
  p.type = 'square';
  p.frequency.value = phrase;
  pp.gain.value = 0.5;
  p.connect(pp);
  pp.connect(souffle.gain);
  o.connect(trille);
  trille.connect(souffle);
  souffle.connect(g);
  o.start();
  b.start();
  p.start();
  return [o, b, p];
}));

/**
 * « playback » : s'entend même en mode silencieux, mais coupe la musique d'une autre app.
 * « ambient » : se mélange à la musique, et se tait en mode silencieux.
 */
function choisirSession() {
  try {
    const type = son.actif && son.silencieux ? 'playback' : 'ambient';
    if (navigator.audioSession && navigator.audioSession.type !== type) navigator.audioSession.type = type;
  } catch { /* réglage facultatif */ }
}

function construire() {
  const Contexte = globalThis.AudioContext || globalThis.webkitAudioContext;
  choisirSession();
  ctx = new Contexte({ latencyHint: 'interactive' });
  const limite = ctx.createDynamicsCompressor();
  limite.threshold.value = -14;
  limite.ratio.value = 5;
  sortie = ctx.createGain();
  sortie.gain.value = 0.9 * son.volume;
  sortie.connect(limite);
  limite.connect(ctx.destination);

  // Espace : une réverbération calculée, longue et douce.
  const duree = 2.4;
  const n = Math.floor(ctx.sampleRate * duree);
  const reponse = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = reponse.getChannelData(c);
    let lisse = 0;
    for (let i = 0; i < n; i++) {
      const k = i / n;
      lisse += (Math.random() * 2 - 1 - lisse) * (0.65 - 0.5 * k);
      d[i] = lisse * (1 - k) ** 2.6;
    }
  }
  const conv = ctx.createConvolver();
  conv.buffer = reponse;
  espace = ctx.createGain();
  espace.gain.value = 0.55;
  espace.connect(conv);
  conv.connect(sortie);

  bruitBlanc = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const b = bruitBlanc.getChannelData(0);
  for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1;

  // Un appel téléphonique ou Siri peut interrompre le son : on reprend dès que possible.
  ctx.onstatechange = () => {
    if (ctx.state === 'interrupted') ctx.resume?.().catch?.(() => {});
    if (ctx.state === 'running' && son.actif && son.ambiance) son.lancerAmbiance();
  };
  if (ctx.state === 'running' && son.ambiance) son.lancerAmbiance();
}

function vers(noeud, reverb) {
  noeud.connect(sortie);
  if (reverb) {
    const e = ctx.createGain();
    e.gain.value = reverb;
    noeud.connect(e);
    e.connect(espace);
  }
}

function enveloppe(g, t, volume, attaque, chute) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(volume, t + attaque);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attaque + chute);
}

function note(f, duree, volume, forme = 'sine', reverb = 0.5, retard = 0) {
  if (!pret()) return;
  const t = ctx.currentTime + retard;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = forme;
  o.frequency.value = f;
  enveloppe(g, t, volume, 0.008, duree);
  o.connect(g);
  vers(g, reverb);
  o.start(t);
  o.stop(t + duree + 0.05);
}

function glisse(f1, f2, duree, volume) {
  if (!pret()) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'triangle';
  o.frequency.setValueAtTime(f1, t);
  o.frequency.exponentialRampToValueAtTime(f2, t + duree);
  enveloppe(g, t, volume, 0.008, duree * 1.5);
  o.connect(g);
  vers(g, 0.4);
  o.start(t);
  o.stop(t + duree * 1.6 + 0.05);
}

function souffle(duree, volume, frequence) {
  if (!pret()) return;
  const t = ctx.currentTime;
  const s = ctx.createBufferSource();
  const f = ctx.createBiquadFilter();
  const g = ctx.createGain();
  s.buffer = bruitBlanc;
  s.loop = true;
  f.type = 'bandpass';
  f.frequency.value = frequence;
  f.Q.value = 0.8;
  enveloppe(g, t, volume, duree * 0.2, duree);
  s.connect(f);
  f.connect(g);
  vers(g, 0.6);
  s.start(t);
  s.stop(t + duree * 1.3);
}

/** L'accord suivant de la journée, en glissant très lentement. */
function changerAccord(i) {
  clearTimeout(minuterieAccord);
  minuterieAccord = setTimeout(() => {
    if (!ambianceNoeuds?.voix) return;
    const rang = (i + 1) % suiteAccords.length;
    if (pret()) ambianceNoeuds.voix.forEach((o, k) => o.frequency.setTargetAtTime(demiTons(ACCORDS[suiteAccords[rang]][k]), ctx.currentTime + k * 0.7, 2.2));
    changerAccord(rang);
  }, 26000 + Math.random() * 12000);
}

function cloches() {
  clearTimeout(minuterieCloches);
  minuterieCloches = setTimeout(() => {
    if (ambianceNoeuds && pret()) {
      // De temps en temps, l'air du jour ; sinon, une cloche au hasard.
      if (Math.random() < 0.3) {
        air.forEach((n, i) => note(degre(n), 2.2, 0.011, 'sine', 1.6, i * 0.62));
        cloches();
        return;
      }
      note(degre(10 + Math.floor(Math.random() * 11)), 2.6, 0.012, 'sine', 1.6);
      if (Math.random() < 0.4) note(degre(10 + Math.floor(Math.random() * 8)), 2.6, 0.009, 'sine', 1.6, 0.5);
    }
    if (ambianceNoeuds) cloches();
  }, 5000 + Math.random() * 9000);
}

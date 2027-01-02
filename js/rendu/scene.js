// La scène : la pièce, la créature, ses yeux, l'anneau vital, les étincelles.
// Ne connaît ni la simulation ni l'interface : on lui dit quoi montrer.
import { programme, programmes, formatLumiere, toile, liberer } from './gl.js';
import * as N from './nuanceurs.js';
import { forme, attributs, allureDe, TOTAL } from './formes.js';
import { EXPRESSIONS, HUMEURS, PALETTES, decliner } from './expressions.js';
import { DECORS } from './decors.js';
import { dessinerCompagnon } from './compagnons.js';

const MAX_ETINCELLES = 720;
const POUSSIERES = 64;
const MAX_NEONS = 700;
/** Genres de néons : voir NEON_F. */
export const NEON = { disque: 0, boite: 1, hexagone: 2, triangle: 3, eclat: 4, arc: 5, halo: 6 };
const CLES_OEIL = ['l', 'h', 'e', 'y', 'ph', 'ah', 'ch', 'pb', 'cb', 'rot', 'pli'];
const CLES_VISAGE = ['iris', 'rouge'];
const PENCHES = {
  curiosite: 0.16, doute: -0.12, tendresse: 0.09, malice: 0.08, tristesse: -0.06, ecoute: 0.05, emerveillement: 0.04,
};

export const FOND = [0.0098, 0.0196, 0.0431];

const approche = (v, cible, vitesse, dt) => cible + (v - cible) * Math.exp(-vitesse * dt);
const borne = (v, a, b) => Math.min(b, Math.max(a, v));
const hasard = (a = 1, b = 0) => b + Math.random() * (a - b);

export class Scene {
  constructor(canvas, { qualite = 1, adaptative = true, mouvementReduit = false } = {}) {
    this.canvas = canvas;
    this.qualite = qualite;
    this.adaptative = adaptative;
    this.mouvementReduit = mouvementReduit;
    this.t = 0;
    this.w = 1;
    this.h = 1;
    this.dpr = 1;
    this.haut = 0;

    // Place de la créature à l'écran : valeur actuelle et cible.
    this.place = { cx: 0, cy: 0, R: 80, sol: 0, solForce: 1 };
    this.placeCible = { ...this.place };

    this.nomHumeur = 'sereine';
    this.corps = { ...HUMEURS.sereine };
    this.corpsVu = { ...HUMEURS.sereine };
    this.couleurs = structuredClone(PALETTES.bleu);
    this.emotion = null;
    this.finEmotion = 0;

    // Ce qui se choisit en boutique.
    this.palettes = PALETTES;
    this.styleYeux = 0;
    this.compagnon = 'aucune';
    this.nomDecor = 'refuge';
    this.decorSuivant = null;
    this.decorVu = 1;
    this.decorForce = 1;
    this.decorForceVue = 1;

    this.oeil = [0, 1].map(() => Object.fromEntries(CLES_OEIL.map((k) => [k, { v: EXPRESSIONS.neutre[k], w: 0 }])));
    this.visage = Object.fromEntries(CLES_VISAGE.map((k) => [k, { v: EXPRESSIONS.neutre[k], w: 0 }]));
    this.regard = { x: 0, y: 0, vx: 0, vy: 0 };
    this.regardCible = { x: 0, y: 0 };
    this.regardImpose = null;
    this.prochaineSaccade = 1;
    this.penche = 0;
    this.pencheGeste = 0;
    this.clignement = 1;
    this.phaseClin = -1;
    this.prochainClin = 2;
    this.yeuxOuverts = 1;
    this.yeuxOuvertsCible = 1;
    this.lourdeur = 0;
    this.lourdeurCible = 0;

    this.angles = [0, 0, 0, 0];
    this.phaseSouffle = 0;
    this.tourbillon = 0;
    this.doigt = { x: 0, y: 0, z: 0, cible: 0 };
    this.ondes = [];
    this.voix = 0;
    this.dispersion = 0;
    this.dispersionCible = 0;
    this.lumiere = 1;
    this.lumiereCible = 1;
    this.saut = { v: 0, w: 0 };
    this.gonfle = { v: 1, w: 0, cible: 1 };
    this.sombre = 0;
    this.sombreCible = 0;
    this.glitchBref = 0;
    // Un souvenir encore brouillé, de 0 à 1.
    this.brouillage = 0;

    this.anneau = 0;
    this.anneauCible = 0;
    this.valeurs = [0.5, 0.5, 0.5];
    this.valeursCible = [...this.valeurs];
    this.appels = [0, 0, 0];
    this.appelsCible = [0, 0, 0];
    this.couleursJauges = new Float32Array(9);
    this.charge = 0;
    this.modeCharge = 0;
    this.modeChargeCible = 0;

    this.etincelles = [];
    this.poussieres = [];
    this.donneesEtincelles = new Float32Array(MAX_ETINCELLES * 8);

    // Deux couches de néons, vidées à chaque image : derrière et devant elle.
    this.neons = [0, 1].map(() => ({ donnees: new Float32Array(MAX_NEONS * 12), n: 0 }));

    this.formeA = 'etincelle';
    this.formeB = 'etincelle';
    this.morph = 1;
    this.formeForcee = null;
    this.fileForme = null;
    // Sa forme à elle, gagnée en évoluant. Le sommeil et l'hibernation passent devant.
    this.base = 'etincelle';
    this.allure = structuredClone(allureDe('etincelle'));
    this.roulis = 0;

    this.mesures = { somme: 0, n: 0, ips: 60, essaye: false, moyennePrecedente: 0 };

    this.#demarrer();
    canvas.addEventListener('webglcontextlost', (ev) => {
      ev.preventDefault();
      this.pret = false;
    });
    canvas.addEventListener('webglcontextrestored', () => {
      this.#demarrer();
      this.redimensionner(this.w, this.h, this.dpr, this.haut);
    });
  }

  /* ---------------------------- Préparation ---------------------------- */

  #demarrer() {
    const gl = this.canvas.getContext('webgl2', {
      alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance',
    });
    if (!gl) throw new Error('WebGL2 indisponible');
    this.gl = gl;
    this.format = formatLumiere(gl);
    const decor = this.nomDecor;
    const { fond, ...prog } = programmes(gl, {
      fond: this.#sourcesFond(decor),
      corps: [N.CORPS_V, N.POINT_F],
      etincelles: [N.ETINCELLE_V, N.POINT_F],
      meuble: [N.MEUBLE_V, N.POINT_F],
      neon: [N.NEON_V, N.NEON_F],
      yeux: [N.CARRE, N.YEUX_F],
      anneau: [N.CARRE, N.ANNEAU_F],
      reduire: [N.PLEIN, N.REDUIRE_F],
      agrandir: [N.PLEIN, N.AGRANDIR_F],
      final: [N.PLEIN, N.FINAL_F],
    });
    this.prog = prog;
    this.fonds = new Map([[decor, fond]]);
    this.vide = gl.createVertexArray();

    this.vaoCorps = gl.createVertexArray();
    gl.bindVertexArray(this.vaoCorps);
    this.tampons = [0, 1].map((i) => {
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, forme(i ? this.formeB : this.formeA), gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 0, 0);
      return b;
    });
    const g = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, g);
    gl.bufferData(gl.ARRAY_BUFFER, attributs(), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0);

    this.vaoEtincelles = gl.createVertexArray();
    gl.bindVertexArray(this.vaoEtincelles);
    this.tamponEtincelles = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.tamponEtincelles);
    gl.bufferData(gl.ARRAY_BUFFER, this.donneesEtincelles.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);

    this.vaoNeons = gl.createVertexArray();
    gl.bindVertexArray(this.vaoNeons);
    this.tamponNeons = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.tamponNeons);
    gl.bufferData(gl.ARRAY_BUFFER, this.neons[0].donnees.byteLength, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 3; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i * 16);
      gl.vertexAttribDivisor(i, 1);
    }
    gl.bindVertexArray(null);
    // Les tampons des meubles se recréent à la demande (contexte graphique retrouvé compris).
    this.tamponsChoses = new Map();
    this.cibles = null;
    this.pret = true;
  }

  /** Le programme d'un décor, préparé la première fois qu'on en a besoin. */
  #fond(nom) {
    if (!this.fonds.has(nom)) this.fonds.set(nom, programme(this.gl, ...this.#sourcesFond(nom)));
    return this.fonds.get(nom);
  }

  #sourcesFond = (nom) => [N.PLEIN, N.fondPour(DECORS[nom] ?? DECORS.refuge)];

  /** l, h en points CSS ; haut : bande unie en haut de l'écran (barre d'état). */
  redimensionner(l, h, dpr, haut = 0) {
    this.w = l;
    this.h = h;
    this.dpr = dpr;
    this.haut = haut;
    const { gl } = this;
    const e = Math.min(dpr, 2) * this.qualite;
    const pl = Math.max(2, Math.round(l * e));
    const ph = Math.max(2, Math.round(h * e));
    this.echelle = pl / l;
    if (this.canvas.width !== pl || this.canvas.height !== ph) {
      this.canvas.width = pl;
      this.canvas.height = ph;
    }
    if (this.cibles) for (const t of this.cibles) liberer(gl, t);
    this.cibles = [toile(gl, pl, ph, this.format)];
    let a = pl;
    let b = ph;
    for (let i = 0; i < 5; i++) {
      a = Math.max(2, a >> 1);
      b = Math.max(2, b >> 1);
      this.cibles.push(toile(gl, a, b, this.format));
    }
    if (!this.poussieres.length) {
      for (let i = 0; i < POUSSIERES; i++) {
        this.poussieres.push({ x: Math.random(), y: Math.random(), z: Math.random(), p: Math.random() * 7 });
      }
    }
  }

  /* ------------------------------ Consignes ----------------------------- */

  /** Où se tient la créature : { cx, cy, R, sol }. net = sans animation. */
  placer(cible, net = false) {
    Object.assign(this.placeCible, cible);
    if (net) Object.assign(this.place, this.placeCible);
  }

  /** Couleurs de la boutique : trois couleurs « #rrggbb », ou null pour celles d'origine. */
  teinter(couleurs) {
    const lire = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
    this.palettes = couleurs ? decliner(couleurs.map(lire)) : PALETTES;
  }

  /** Change la pièce en douceur : l'ancienne s'éteint, la nouvelle s'allume. */
  decorer(nom, net = false) {
    const voulu = DECORS[nom] ? nom : 'refuge';
    if (net) {
      this.nomDecor = voulu;
      this.decorSuivant = null;
      this.decorVu = 1;
    } else if (voulu !== (this.decorSuivant ?? this.nomDecor)) this.decorSuivant = voulu;
  }

  humeur(nom) {
    if (!HUMEURS[nom] || nom === this.nomHumeur) return;
    this.nomHumeur = nom;
    this.corps = { ...HUMEURS[nom] };
    this.#choisirForme();
  }

  /** Émotion passagère. duree en secondes ; Infinity pour la garder. */
  ressentir(nom, duree = 2.6) {
    this.emotion = EXPRESSIONS[nom] ? nom : null;
    this.finEmotion = this.t + duree;
    if (nom === 'surprise') this.sursaut(0.7);
  }

  /** Change sa forme de tous les jours. net = sans transition. */
  incarner(nom, net = false) {
    if (nom !== this.base) {
      this.base = nom;
      this.#choisirForme();
    }
    if (net) {
      this.morph = 1;
      this.allure = structuredClone(allureDe(this.formeB));
    }
  }

  imposerForme(nom) {
    this.formeForcee = nom;
    this.#choisirForme();
  }

  #choisirForme() {
    const voulue = this.formeForcee ?? (this.corps.forme === 'etincelle' ? this.base : this.corps.forme);
    if (this.morph < 1) {
      this.fileForme = voulue;
      return;
    }
    if (voulue === this.formeB) return;
    const { gl } = this;
    this.formeA = this.formeB;
    this.formeB = voulue;
    this.morph = 0;
    for (const [i, nom] of [this.formeA, this.formeB].entries()) {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.tampons[i]);
      gl.bufferData(gl.ARRAY_BUFFER, forme(nom), gl.DYNAMIC_DRAW);
    }
  }

  /** Fait regarder un point de l'écran, ou null pour la laisser libre. */
  regarder(x, y) {
    if (x == null) {
      this.regardImpose = null;
      return;
    }
    const { cx, cy, R } = this.place;
    this.regardImpose = { x: borne((x - cx) / (R * 2.1), -1, 1), y: borne((cy - y) / (R * 2.4), -1, 1) };
  }

  /** Regard direct en valeurs -1..1. */
  fixer(x, y) {
    this.regardImpose = x == null ? null : { x, y };
  }

  toucher(x, y, force) {
    const { cx, cy, R } = this.place;
    this.doigt.x = (x - cx) / R;
    this.doigt.y = (cy - y) / R;
    this.doigt.cible = force;
  }

  lacher() {
    this.doigt.cible = 0;
  }

  onde(x, y) {
    const { cx, cy, R } = this.place;
    const a = x == null ? 0 : borne((x - cx) / R, -1, 1);
    const b = y == null ? 0 : borne((cy - y) / R, -1, 1);
    const z = Math.sqrt(Math.max(0.05, 1 - a * a - b * b));
    const n = Math.hypot(a, b, z);
    this.ondes.push({ d: [a / n, b / n, z / n], age: 0 });
    if (this.ondes.length > 3) this.ondes.shift();
  }

  sursaut(force = 1) {
    this.saut.w += 5.2 * force;
    this.gonfle.w += 1.6 * force;
  }

  cligner(fois = 1) {
    this.phaseClin = 0;
    this.clinsRestants = fois - 1;
  }

  /** Numéro de l'œil touché (0 ou 1), ou -1. */
  oeilTouche(x, y) {
    const { cx, cy, R } = this.place;
    for (let i = 0; i < 2; i++) {
      const ex = this.oeil[i].e.v * (i ? 1 : -1) + this.regard.x * 0.3;
      const ey = this.oeil[i].y.v + this.regard.y * 0.24;
      if (Math.hypot((x - cx) / R - ex, (cy - y) / R - ey) < 0.27) return i;
    }
    return -1;
  }

  parler(force = 1) {
    this.voix = Math.min(1.2, this.voix + 0.55 * force);
  }

  /** Petites démonstrations déclenchées par les discussions. */
  geste(nom) {
    const c = this.place;
    const gestes = {
      cligner: () => this.cligner(1),
      clignerfort: () => this.cligner(3),
      clindoeil: () => { this.clin = 0; },
      tourner: () => { this.tourbillon = 9; },
      sursaut: () => this.sursaut(1),
      gonfler: () => { this.gonfle.w += 4; },
      retrecir: () => { this.gonfle.w -= 4.5; },
      trembler: () => { this.tremblement = 1; },
      pulser: () => this.onde(),
      ondes: () => { this.onde(); setTimeout(() => this.onde(), 420); setTimeout(() => this.onde(), 840); },
      eteindre: () => { this.lumiereCible = 0.05; this.yeuxOuvertsCible = 0; },
      rallumer: () => { this.lumiereCible = 1; this.yeuxOuvertsCible = 1; this.onde(); },
      bug: () => { this.glitchBref = 1; },
      pluie: () => { this.averse = 5; },
      eclats: () => this.gerbe(c.cx, c.cy, 60, [0.6, 0.9, 1], 1),
      pencher: () => { this.pencheGeste = 0.42; },
      disperser: () => { this.dispersion = 0.55; },
    };
    gestes[nom]?.();
  }

  jauges(valeurs, appels, couleurs) {
    this.valeursCible = valeurs;
    this.appelsCible = appels;
    if (couleurs) this.couleursJauges.set(couleurs.flat());
  }

  /** Saute les transitions : utile au retour dans l'app et pour les tests. */
  figer() {
    this.corpsVu = { ...this.corps };
    this.couleurs = structuredClone(this.palettes[this.corps.couleurs]);
    this.morph = 1;
    if (this.fileForme) {
      this.fileForme = null;
      this.#choisirForme();
      this.morph = 1;
    }
    Object.assign(this.place, this.placeCible);
    this.allure = structuredClone(allureDe(this.formeB));
    const x = EXPRESSIONS[this.emotion ?? this.corps.yeux];
    this.oeil.forEach((o, i) => {
      for (const k of CLES_OEIL) o[k] = { v: i === 1 && x.d[k] !== undefined ? x.d[k] : x[k], w: 0 };
    });
    for (const k of CLES_VISAGE) this.visage[k] = { v: x[k], w: 0 };
    this.valeurs = [...this.valeursCible];
    this.lumiere = this.lumiereCible;
    this.dispersion = this.dispersionCible;
    this.yeuxOuverts = this.yeuxOuvertsCible;
    this.sombre = this.sombreCible;
    this.penche = PENCHES[this.emotion] ?? 0;
  }

  /* -------------------------------- Néons ------------------------------- */

  /**
   * Dessine une forme lumineuse pour cette image seulement.
   *   genre : NEON.disque, .boite… ; l, h : demi-dimensions ; c : [r, v, b] ; i : intensité
   *   e : épaisseur du trait (0 = plein) ; rot : radians ; p : rayon des coins (boîte) ou demi-ouverture (arc)
   */
  neon(genre, x, y, l, h, c, i = 1, { e = 0, rot = 0, p = 0, devant = false } = {}) {
    const couche = this.neons[devant ? 1 : 0];
    if (couche.n >= MAX_NEONS || i <= 0.003) return;
    const d = couche.donnees;
    const o = couche.n * 12;
    d[o] = x; d[o + 1] = y; d[o + 2] = l; d[o + 3] = h;
    d[o + 4] = genre; d[o + 5] = rot; d[o + 6] = e; d[o + 7] = p;
    d[o + 8] = c[0]; d[o + 9] = c[1]; d[o + 10] = c[2]; d[o + 11] = i;
    couche.n += 1;
  }

  /** Une chose en points, pour cette image et les suivantes : { cle, points (x, y, z, chaud), x, y, s, teinte, chaud, lum, nait, rot }. */
  poserChoses(liste) {
    this.choses = liste;
  }

  #dessinerChoses() {
    if (!this.choses?.length) return;
    const { gl } = this;
    const { p: pr, u } = this.prog.meuble;
    gl.useProgram(pr);
    gl.uniform2f(u.uTaille, this.w, this.h);
    gl.uniform1f(u.uDpr, this.echelle);
    gl.uniform1f(u.uT, this.t);
    for (const c of this.choses) {
      let t = this.tamponsChoses.get(c.cle);
      if (!t) {
        const vao = gl.createVertexArray();
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, c.points, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
        t = { vao, n: c.points.length / 4 };
        this.tamponsChoses.set(c.cle, t);
      }
      gl.uniform2f(u.uCentre, c.x, c.y);
      gl.uniform1f(u.uS, c.s);
      gl.uniform1f(u.uLum, c.lum);
      gl.uniform1f(u.uNait, c.nait);
      gl.uniform3fv(u.uTeinte, c.teinte);
      gl.uniform3fv(u.uChaud, c.chaud);
      gl.uniformMatrix3fv(u.uRot, false, rotation(...c.rot));
      gl.bindVertexArray(t.vao);
      gl.drawArrays(gl.POINTS, 0, t.n);
    }
    gl.bindVertexArray(this.vide);
  }

  /** Un segment lumineux entre deux points. */
  trait(x1, y1, x2, y2, epaisseur, c, i = 1, devant = false) {
    const l = Math.hypot(x2 - x1, y2 - y1);
    this.neon(NEON.boite, (x1 + x2) / 2, (y1 + y2) / 2, l / 2 + epaisseur / 2, epaisseur / 2, c, i,
      { rot: Math.atan2(y2 - y1, x2 - x1), p: epaisseur / 2, devant });
  }

  #dessinerNeons(couche) {
    if (!couche.n) return;
    const { gl, prog } = this;
    gl.useProgram(prog.neon.p);
    gl.uniform2f(prog.neon.u.uTaille, this.w, this.h);
    gl.uniform1f(prog.neon.u.uDpr, this.echelle);
    gl.bindVertexArray(this.vaoNeons);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.tamponNeons);
    // Nouveau tampon à chaque envoi : la carte graphique n'attend pas l'ancien.
    gl.bufferData(gl.ARRAY_BUFFER, couche.donnees.byteLength, gl.DYNAMIC_DRAW);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, couche.donnees.subarray(0, couche.n * 12));
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, couche.n);
    gl.bindVertexArray(this.vide);
    couche.n = 0;
  }

  /* ------------------------------ Étincelles ---------------------------- */

  #ajouter(e) {
    if (this.etincelles.length < MAX_ETINCELLES - POUSSIERES) this.etincelles.push({ age: 0, ...e });
  }

  gerbe(x, y, n, couleur, force = 1) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = (30 + Math.random() * 190) * force;
      this.#ajouter({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, duree: hasard(1.1, 0.35), taille: hasard(5, 2),
        c: couleur, frein: 3.2, g: 18,
      });
    }
  }

  /** Lumière qui part du doigt et rejoint la créature. */
  flux(x, y, n, couleur) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * 16;
      this.#ajouter({
        x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: Math.cos(a) * 90, vy: Math.sin(a) * 90,
        duree: 1.3, taille: hasard(5.5, 2.2), c: couleur, frein: 1.6, attire: hasard(1500, 850), sens: i % 2 ? 1 : -1,
      });
    }
  }

  /** Lumière qui converge de partout : arrivée, assemblage. */
  converger(n, couleur, rayon = 3) {
    const { cx, cy, R } = this.place;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = R * hasard(rayon, 1.4);
      this.#ajouter({
        x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, vx: 0, vy: 0, duree: 1.8, taille: hasard(4.5, 1.6),
        c: couleur, frein: 1.2, attire: hasard(620, 320), sens: 1,
      });
    }
  }

  /* -------------------------------- Vie --------------------------------- */

  #ressort(s, cible, raideur, amorti, dt) {
    s.w += (raideur * (cible - s.v) - amorti * s.w) * dt;
    s.v += s.w * dt;
  }

  #animer(dt) {
    const c = this.corps;
    const v = this.corpsVu;
    this.t += dt;
    const { t } = this;

    for (const cle of ['echelle', 'souffle', 'rythme', 'vif', 'lum', 'pique', 'affaisse', 'glitch', 'petale', 'tremble', 'ambiance']) {
      v[cle] = approche(v[cle], c[cle], 1.8, dt);
    }
    const pal = this.palettes[c.couleurs];
    for (const k of ['c1', 'c2', 'c3']) {
      for (let i = 0; i < 3; i++) this.couleurs[k][i] = approche(this.couleurs[k][i], pal[k][i], 1.5, dt);
    }
    for (const k of ['cx', 'cy', 'R', 'sol', 'solForce']) this.place[k] = approche(this.place[k], this.placeCible[k], 4.2, dt);

    if (this.morph < 1) {
      this.morph = Math.min(1, this.morph + dt / 1.9);
      if (this.morph === 1 && this.fileForme) {
        this.fileForme = null;
        this.#choisirForme();
      }
    }

    this.phaseSouffle += dt * v.rythme * 1.25;
    this.tourbillon = approche(this.tourbillon, 0, 1.6, dt);
    this.#animerAllure(dt, v.vif);

    this.dispersion = approche(this.dispersion, this.dispersionCible, 1.5, dt);
    this.lumiere = approche(this.lumiere, this.lumiereCible, 3.5, dt);
    this.sombre = approche(this.sombre, this.sombreCible, 5, dt);
    this.voix = approche(this.voix, 0, 9, dt);
    this.anneau = approche(this.anneau, this.anneauCible, 4, dt);
    this.decorVu = approche(this.decorVu, this.decorSuivant ? 0 : 1, this.decorSuivant ? 9 : 3, dt);
    if (this.decorSuivant && this.decorVu < 0.03) {
      this.nomDecor = this.decorSuivant;
      this.decorSuivant = null;
    }
    this.decorForceVue = approche(this.decorForceVue, this.decorForce, 4, dt);
    this.modeCharge = approche(this.modeCharge, this.modeChargeCible, 7, dt);
    this.glitchBref = approche(this.glitchBref, 0, 2.4, dt);
    this.tremblement = approche(this.tremblement ?? 0, 0, 2, dt);
    this.pencheGeste = approche(this.pencheGeste, 0, 1.4, dt);
    for (let i = 0; i < 3; i++) {
      this.valeurs[i] = approche(this.valeurs[i], this.valeursCible[i], 3, dt);
      this.appels[i] = approche(this.appels[i], this.appelsCible[i], 3, dt);
    }
    this.#ressort(this.saut, 0, 90, 9, dt);
    this.#ressort(this.gonfle, this.gonfle.cible, 110, 11, dt);
    this.doigt.z = approche(this.doigt.z, this.doigt.cible, this.doigt.cible ? 9 : 5, dt);
    for (const o of this.ondes) o.age += dt;
    this.ondes = this.ondes.filter((o) => o.age < 3);

    this.#animerYeux(dt);
    this.#animerEtincelles(dt);
  }

  /** Rotation, balancement et ondulation propres à la forme en cours. */
  #animerAllure(dt, vif) {
    const but = allureDe(this.formeB);
    const a = this.allure;
    for (const cle of ['balance', 'bascule', 'incline', 'roule', 'petale', 'net', 'chaud']) a[cle] = approche(a[cle], but[cle], 2.2, dt);
    // La direction du flux ne tourne pas : elle s'efface avant de changer.
    if (but.flux.some((x, i) => i < 3 && Math.abs(x - a.flux[i]) > 0.01)) {
      a.flux[3] = approche(a.flux[3], 0, 5, dt);
      if (a.flux[3] < 0.004) a.flux = [...but.flux.slice(0, 3), 0];
    } else a.flux[3] = approche(a.flux[3], but.flux[3], 1.6, dt);
    this.roulis = a.roule > 0.001 ? this.roulis + dt * a.roule * vif : approche(this.roulis, 0, 2, dt);

    const vitesses = [0.17, -0.55, 0.34, 0.05];
    const elans = [1, 0, 0.5, 0];
    for (let i = 0; i < 4; i++) {
      a.tourne[i] = approche(a.tourne[i], but.tourne[i], 2.2, dt);
      const pousse = this.tourbillon * elans[i];
      this.angles[i] += dt * (vitesses[i] * vif * a.tourne[i] + pousse);
      // Une forme qui se montre de face revient toujours de face.
      if (but.tourne[i] === 0 && pousse < 0.4) {
        const face = Math.round(this.angles[i] / (Math.PI * 2)) * Math.PI * 2;
        const cible = face + (i === 0 || i === 2 ? Math.sin(this.t * 0.55) * a.balance : 0);
        this.angles[i] = approche(this.angles[i], cible, 2.4, dt);
      }
    }
  }

  #animerYeux(dt) {
    if (this.emotion && this.t > this.finEmotion) this.emotion = null;
    const nom = this.emotion ?? this.corps.yeux;
    const x = EXPRESSIONS[nom] ?? EXPRESSIONS.neutre;
    const dort = this.nomHumeur === 'endormie' || this.nomHumeur === 'hibernation';

    for (let i = 0; i < 2; i++) {
      for (const k of CLES_OEIL) {
        const cible = i === 1 && x.d[k] !== undefined ? x.d[k] : x[k];
        this.#ressort(this.oeil[i][k], cible, 190, 21, dt);
      }
    }
    for (const k of CLES_VISAGE) this.#ressort(this.visage[k], x[k], 60, 15, dt);
    this.yeuxOuverts = approche(this.yeuxOuverts, this.yeuxOuvertsCible, 7, dt);
    this.lourdeur = approche(this.lourdeur, this.lourdeurCible, 8, dt);

    // Clignements
    if (this.phaseClin >= 0) {
      this.phaseClin += dt / 0.17;
      if (this.phaseClin >= 1) {
        this.phaseClin = this.clinsRestants > 0 ? 0 : -1;
        if (this.clinsRestants > 0) this.clinsRestants -= 1;
      }
    } else if (!dort && this.t > this.prochainClin) {
      this.cligner(Math.random() < 0.16 ? 2 : 1);
      this.prochainClin = this.t + hasard(6.5, 2.2) * this.corps.clignement;
    }
    this.clignement = this.phaseClin >= 0 ? 1 - Math.sin(Math.min(1, this.phaseClin) * Math.PI) * 0.96 : 1;
    if (this.clin !== undefined && this.clin >= 0) {
      this.clin += dt / 0.5;
      if (this.clin >= 1) this.clin = -1;
    }

    // Regard : imposé, ou petites saccades naturelles
    if (this.regardImpose) {
      this.regardCible = this.regardImpose;
    } else if (this.t > this.prochaineSaccade) {
      const loin = Math.random() < 0.3;
      this.regardCible = dort
        ? { x: 0, y: -0.12 }
        : { x: hasard(1, -1) * (loin ? 0.75 : 0.22), y: hasard(1, -0.8) * (loin ? 0.5 : 0.16) };
      this.prochaineSaccade = this.t + hasard(loin ? 1.8 : 4, 0.9) / Math.max(0.5, this.corps.vif);
    }
    const g = this.regard;
    g.vx += (120 * (this.regardCible.x - g.x) - 19 * g.vx) * dt;
    g.vy += (120 * (this.regardCible.y - g.y) - 19 * g.vy) * dt;
    g.x += g.vx * dt;
    g.y += g.vy * dt;
    this.penche = approche(this.penche, (PENCHES[nom] ?? 0) + this.pencheGeste, 5, dt);
  }

  #animerEtincelles(dt) {
    const { cx, cy, R } = this.place;
    if (this.averse > 0) {
      this.averse -= dt;
      for (let i = 0; i < 3; i++) {
        this.#ajouter({
          x: cx + hasard(1, -1) * R * 2.1, y: cy - R * hasard(2.4, 1.9), vx: 0, vy: 330, duree: 1.05,
          taille: hasard(3.2, 1.8), c: [0.45, 0.8, 1], frein: 0, g: 160,
        });
      }
    }
    for (const e of this.etincelles) {
      e.age += dt;
      if (e.attire) {
        const dx = cx - e.x;
        const dy = cy - e.y;
        const d = Math.hypot(dx, dy) + 1;
        e.vx += ((dx / d) * e.attire + (-dy / d) * e.attire * 0.45 * e.sens) * dt;
        e.vy += ((dy / d) * e.attire + (dx / d) * e.attire * 0.45 * e.sens) * dt;
        if (d < R * 0.45) e.age = Math.max(e.age, e.duree - 0.12);
      }
      const f = Math.exp(-e.frein * dt);
      e.vx *= f;
      e.vy = e.vy * f + (e.g ?? 0) * dt;
      e.x += e.vx * dt;
      e.y += e.vy * dt;
    }
    this.etincelles = this.etincelles.filter((e) => e.age < e.duree);
  }

  /* ------------------------------- Dessin ------------------------------- */

  dessiner(dt) {
    if (!this.pret || !this.cibles) {
      for (const c of this.neons) c.n = 0;
      return;
    }
    const pas = Math.min(dt, 0.05);
    this.#animer(pas);
    if (this.adaptative) this.#surveiller(dt);
    const { gl, prog, cibles } = this;
    const v = this.corpsVu;
    const p = this.place;
    const taille = [this.w, this.h];
    // Pendant un souvenir, elle n'est plus qu'un objet : ses humeurs ne le déforment pas.
    const vivant = 1 - this.allure.net;
    const glitch = (this.mouvementReduit ? 0.25 : 1) * borne(v.glitch * vivant + this.glitchBref + this.brouillage, 0, 1.2);
    const flotte = Math.sin(this.t * 0.95 * Math.max(0.3, v.rythme)) * p.R * 0.035;
    const centre = [p.cx, p.cy + flotte - this.saut.v * p.R * 0.4];
    const souffle = 1 + Math.sin(this.phaseSouffle) * v.souffle;
    const lum = v.lum * this.lumiere;

    gl.bindFramebuffer(gl.FRAMEBUFFER, cibles[0].tampon);
    gl.viewport(0, 0, cibles[0].l, cibles[0].h);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(this.vide);

    // 1. La pièce
    let { p: pr, u } = this.#fond(this.nomDecor);
    gl.useProgram(pr);
    gl.uniform1f(u.uDecor, this.decorVu * this.decorForceVue);
    gl.uniform2fv(u.uTaille, taille);
    gl.uniform2fv(u.uCentre, centre);
    gl.uniform1f(u.uR, p.R);
    gl.uniform1f(u.uT, this.t);
    gl.uniform1f(u.uSol, p.sol);
    gl.uniform1f(u.uSolForce, p.solForce);
    gl.uniform1f(u.uAmb, v.ambiance * (0.35 + 0.65 * this.lumiere));
    gl.uniform1f(u.uLum, lum * (1 - this.dispersion));
    gl.uniform1f(u.uHaut, this.haut);
    gl.uniform3fv(u.uFond, FOND);
    this.#poserCouleurs(u);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);

    // 2. L'anneau vital
    if (this.anneau > 0.004 || this.modeCharge > 0.004) {
      ({ p: pr, u } = prog.anneau);
      gl.useProgram(pr);
      gl.uniform2fv(u.uTaille, taille);
      gl.uniform2f(u.uCentre, p.cx, p.cy);
      gl.uniform1f(u.uR, p.R);
      gl.uniform1f(u.uEtendue, 2.35);
      gl.uniform1f(u.uT, this.t);
      gl.uniform1f(u.uVisible, this.anneau);
      gl.uniform1f(u.uCharge, this.charge);
      gl.uniform1f(u.uModeCharge, this.modeCharge);
      gl.uniform1fv(u.uValeurs, this.valeurs);
      gl.uniform1fv(u.uAppels, this.appels);
      gl.uniform3fv(u.uCouleurs, this.couleursJauges);
      gl.uniform3f(u.uOeil, 0.86, 0.97, 1);
      gl.uniform3fv(u.uC1, this.couleurs.c1);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    if (this.compagnonVisible !== false && p.R > 44 && this.dispersion < 0.2 && lum > 0.2) {
      dessinerCompagnon(this, this.compagnon, { x: centre[0], y: centre[1], R: p.R, t: this.t, c: [this.couleurs.c1, this.couleurs.c2] });
    }
    this.#dessinerNeons(this.neons[0]);
    this.#dessinerChoses();

    // 3. Le corps
    const g = this.regard;
    ({ p: pr, u } = prog.corps);
    gl.useProgram(pr);
    gl.uniform2fv(u.uTaille, taille);
    gl.uniform2fv(u.uCentre, centre);
    gl.uniform1f(u.uR, p.R);
    gl.uniform1f(u.uDpr, this.echelle);
    gl.uniform1f(u.uT, this.t);
    gl.uniform1f(u.uMorph, this.morph);
    gl.uniform1f(u.uEchelle, v.echelle * souffle * borne(this.gonfle.v, 0.4, 1.7));
    gl.uniform1f(u.uPique, v.pique * vivant);
    gl.uniform1f(u.uAffaisse, v.affaisse * vivant);
    gl.uniform1f(u.uNet, this.allure.net);
    gl.uniform1f(u.uChaud, this.allure.chaud);
    gl.uniform1f(u.uGlitch, glitch);
    gl.uniform1f(u.uLum, lum);
    gl.uniform1f(u.uDisp, this.dispersion);
    gl.uniform1f(u.uPetale, v.petale * this.allure.petale);
    gl.uniform1f(u.uBascule, this.allure.bascule);
    gl.uniform1f(u.uRoule, this.roulis);
    gl.uniform4fv(u.uFlux, this.allure.flux);
    gl.uniform1f(u.uTremble, this.mouvementReduit ? 0 : v.tremble * vivant + this.tremblement);
    gl.uniform1f(u.uVoix, this.voix);
    // Toute petite, elle garde moins de points : sinon la lumière sature.
    gl.uniform1f(u.uDessin, borne((p.R / 50) ** 1.5, 0.12, 1));
    gl.uniform4fv(u.uAngles, this.angles);
    const rot = rotation(-g.y * 0.32, g.x * 0.48, this.penche);
    gl.uniformMatrix3fv(u.uRot, false, rot);
    const pente = this.allure.incline;
    gl.uniformMatrix3fv(u.uIncline, false, rotation(
      (0.36 + Math.sin(this.t * 0.21) * 0.08) * pente + this.allure.bascule * (1 - pente), 0, (-0.30 + Math.sin(this.t * 0.16) * 0.1) * pente));
    gl.uniform4f(u.uDoigt, this.doigt.x, this.doigt.y, this.doigt.z, 2.6);
    const ondes = new Float32Array(12).fill(-1);
    this.ondes.forEach((o, i) => ondes.set([...o.d, o.age], i * 4));
    gl.uniform4fv(u.uOndes, ondes);
    const vy = (this.oeil[0].y.v + this.oeil[1].y.v) / 2 + g.y * 0.24;
    gl.uniform4f(u.uVisage, g.x * 0.3, vy, 0.62 * vivant + 0.001, 0.44 * vivant + 0.001);
    gl.uniform3f(u.uCg, 1.0, 0.16, 0.56);
    this.#poserCouleurs(u);
    gl.bindVertexArray(this.vaoCorps);
    gl.drawArrays(gl.POINTS, 0, TOTAL);
    gl.bindVertexArray(this.vide);

    // 4. Les yeux
    const vis = this.yeuxOuverts * (1 - borne(this.dispersion * 2, 0, 1));
    if (vis > 0.01) {
      ({ p: pr, u } = prog.yeux);
      gl.useProgram(pr);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform2fv(u.uTaille, taille);
      gl.uniform2fv(u.uCentre, centre);
      gl.uniform1f(u.uR, p.R);
      gl.uniform1f(u.uEtendue, 1.35);
      gl.uniform1f(u.uT, this.t);
      gl.uniform1f(u.uLum, vis * (0.42 + 0.58 * borne(lum, 0, 1.2)) * (1 + this.voix * 0.18));
      gl.uniform1f(u.uGlitch, glitch);
      gl.uniform1f(u.uRougeur, borne(this.visage.rouge.v, 0, 1) * vis);
      gl.uniform1f(u.uIris, borne(this.visage.iris.v, 0, 1));
      gl.uniform1i(u.uStyle, this.styleYeux);
      gl.uniform3f(u.uOeil, 0.80, 0.96, 1);
      gl.uniform3f(u.uRose, 1, 0.36, 0.66);
      gl.uniform3f(u.uCg, 1, 0.16, 0.56);
      gl.uniform3fv(u.uC1, this.couleurs.c1);
      this.#poserYeux(u);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.blendFunc(gl.ONE, gl.ONE);
    }

    this.#dessinerNeons(this.neons[1]);

    // 5. Étincelles et poussières
    const n = this.#remplirEtincelles(lum);
    ({ p: pr, u } = prog.etincelles);
    gl.useProgram(pr);
    gl.uniform2fv(u.uTaille, taille);
    gl.uniform1f(u.uDpr, this.echelle);
    gl.bindVertexArray(this.vaoEtincelles);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.tamponEtincelles);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.donneesEtincelles.subarray(0, n * 8));
    gl.drawArrays(gl.POINTS, 0, n);

    this.#finir(glitch);
  }

  #poserCouleurs(u) {
    gl3(this.gl, u.uC1, this.couleurs.c1);
    gl3(this.gl, u.uC2, this.couleurs.c2);
    gl3(this.gl, u.uC3, this.couleurs.c3);
  }

  #poserYeux(u) {
    const { gl, regard: g } = this;
    const a = new Float32Array(8);
    const b = new Float32Array(8);
    const d = new Float32Array(8);
    const co = Math.cos(this.penche);
    const si = Math.sin(this.penche);
    for (let i = 0; i < 2; i++) {
      const o = this.oeil[i];
      const cote = i ? 1 : -1;
      // L'œil qui s'éloigne rapetisse : le visage tourne vraiment.
      const loin = g.x * cote;
      const etroit = 1 - 0.30 * Math.max(0, loin) + 0.06 * Math.max(0, -loin);
      let ferme = this.clignement;
      if (i === 1 && this.clin >= 0) ferme = Math.min(ferme, 1 - Math.sin(this.clin * Math.PI) * 0.95);
      const ouvre = 0.05 + 0.95 * this.yeuxOuverts;
      const ex = o.e.v * cote * (1 - 0.10 * Math.abs(g.x)) + g.x * 0.30;
      const ey = o.y.v + g.y * 0.24;
      a.set([
        ex * co - ey * si,
        ex * si + ey * co,
        Math.max(0.01, o.l.v * etroit * (1 + (1 - ferme) * 0.16)),
        Math.max(0.006, o.h.v * ferme * ouvre),
      ], i * 4);
      b.set([Math.max(o.ph.v, this.lourdeur * 0.93), o.ah.v * (1 - this.lourdeur), o.ch.v, o.pb.v], i * 4);
      d.set([o.cb.v, o.rot.v * -cote + this.penche, o.pli.v, borne(g.x, -1, 1)], i * 4);
    }
    gl.uniform4fv(u.uA, a);
    gl.uniform4fv(u.uB, b);
    gl.uniform4fv(u.uD, d);
  }

  #remplirEtincelles(lum) {
    const d = this.donneesEtincelles;
    let n = 0;
    const amb = this.corpsVu.ambiance;
    for (const m of this.poussieres) {
      m.y -= 0.00022 * (0.4 + m.z);
      if (m.y < 0) m.y += 1;
      const x = ((m.x + Math.sin(this.t * 0.07 + m.p) * 0.03 - this.regard.x * 0.012 * m.z) % 1) * this.w;
      const y = this.haut + m.y * (this.h - this.haut);
      const i = (0.05 + 0.14 * m.z) * (0.6 + 0.4 * Math.sin(this.t * 0.8 + m.p * 3)) * amb * Math.min(1, m.y * 6);
      d.set([x, y, 1.6 + m.z * 2.6, 0, this.couleurs.c1[0], this.couleurs.c1[1], this.couleurs.c1[2], i * (0.5 + 0.5 * lum)], n * 8);
      n += 1;
    }
    for (const e of this.etincelles) {
      const vie = 1 - e.age / e.duree;
      const i = Math.min(1, vie * 2.2) * Math.min(1, e.age * 14);
      d.set([e.x, e.y, e.taille * (0.5 + 0.5 * vie), 0, e.c[0], e.c[1], e.c[2], i * 1.1], n * 8);
      n += 1;
    }
    return n;
  }

  #finir(glitch) {
    const { gl, prog, cibles } = this;
    gl.disable(gl.BLEND);
    gl.bindVertexArray(this.vide);
    gl.activeTexture(gl.TEXTURE0);

    let { p, u } = prog.reduire;
    gl.useProgram(p);
    gl.uniform2f(u.uTaille, this.w, this.h);
    for (let i = 1; i < cibles.length; i++) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, cibles[i].tampon);
      gl.viewport(0, 0, cibles[i].l, cibles[i].h);
      gl.bindTexture(gl.TEXTURE_2D, cibles[i - 1].texture);
      gl.uniform2f(u.uPas, 0.5 / cibles[i].l, 0.5 / cibles[i].h);
      gl.uniform1f(u.uSeuil, i === 1 ? 0.17 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    ({ p, u } = prog.agrandir);
    gl.useProgram(p);
    gl.uniform2f(u.uTaille, this.w, this.h);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = cibles.length - 1; i > 1; i--) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, cibles[i - 1].tampon);
      gl.viewport(0, 0, cibles[i - 1].l, cibles[i - 1].h);
      gl.bindTexture(gl.TEXTURE_2D, cibles[i].texture);
      gl.uniform2f(u.uPas, 0.5 / cibles[i].l, 0.5 / cibles[i].h);
      gl.uniform1f(u.uForce, 0.82);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.disable(gl.BLEND);

    ({ p, u } = prog.final);
    gl.useProgram(p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, cibles[1].texture);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, cibles[4].texture);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, cibles[0].texture);
    gl.uniform1i(u.uImage, 0);
    gl.uniform1i(u.uHalo, 1);
    gl.uniform1i(u.uFlou, 2);
    gl.uniform2f(u.uTaille, this.w, this.h);
    gl.uniform1f(u.uT, this.t);
    gl.uniform1f(u.uForceHalo, 0.45);
    gl.uniform1f(u.uGlitch, glitch * 0.8);
    gl.uniform1f(u.uSol, this.place.sol);
    gl.uniform1f(u.uSolForce, this.place.solForce);
    gl.uniform1f(u.uSombre, this.sombre);
    gl.uniform1f(u.uHaut, this.haut);
    gl.uniform3fv(u.uFond, FOND);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /* ------------------------------ Fluidité ------------------------------ */

  /** Baisse la finesse si l'appareil peine, sauf si c'est le mode économie d'énergie qui limite. */
  #surveiller(dt) {
    const m = this.mesures;
    if (dt > 0.2) return;
    m.somme += dt;
    m.n += 1;
    if (m.n < 100) return;
    const moyenne = m.somme / m.n;
    m.ips = 1 / moyenne;
    m.somme = 0;
    m.n = 0;
    if (m.fini) return;
    if (m.essaye) {
      // La baisse n'a rien changé : ce n'est pas la puissance qui manque.
      if (moyenne > m.moyennePrecedente * 0.88) {
        this.qualite = m.qualiteAvant;
        m.fini = true;
        this.redimensionner(this.w, this.h, this.dpr, this.haut);
        return;
      }
      m.essaye = false;
    }
    if (moyenne > 0.0235 && this.qualite > 0.55) {
      m.moyennePrecedente = moyenne;
      m.qualiteAvant = this.qualite;
      m.essaye = true;
      this.qualite = Math.max(0.55, this.qualite - 0.2);
      this.redimensionner(this.w, this.h, this.dpr, this.haut);
    }
  }
}

function gl3(gl, u, c) {
  if (u) gl.uniform3f(u, c[0], c[1], c[2]);
}

/** Matrice 3x3 (colonnes) : tangage, puis lacet, puis roulis. */
function rotation(x, y, z) {
  const [cx, sx, cy, sy, cz, sz] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)];
  // R = Rz * Rx * Ry
  const ry = [cy, 0, sy, 0, 1, 0, -sy, 0, cy];
  const rx = [1, 0, 0, 0, cx, -sx, 0, sx, cx];
  const rz = [cz, -sz, 0, sz, cz, 0, 0, 0, 1];
  const mul = (a, b) => {
    const r = [];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r.push(a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]);
    return r;
  };
  const m = mul(rz, mul(rx, ry));
  return new Float32Array([m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]]);
}

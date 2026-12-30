// Le widget de Filante. Il ne lit pas la partie : le réglage « Texte » reçoit le code copié depuis l'app.
const IMAGES = "https://naleodrya.github.io/veille/widget/images/";
const DAY = 86400000, HOUR = 3600000, FULL = { maxWidth: "infinity", maxHeight: "infinity" }, LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const GROUND = "#040814", INK = "#EAF6FF", GRAY = "#EAF6FFB3", LIGHT = "#7FD8FF";
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));

const MOTS = {
  matin: ["J’ai gardé la nuit au chaud.", "Le réveil a crié. Je l’ai pardonné.", "J’ai compté les pixels. Il en manque zéro.", "Le matin recommence. Quelle obstination.", "J’ai rangé tes icônes dans ma tête.", "Ton pouce est froid. Ou c’est lundi.", "La batterie est pleine. Moi, presque.", "J’ai rêvé d’un escargot très ponctuel.", "Bonjour. Je l’ai répété toute la nuit."],
  midi: ["Midi : les deux aiguilles se font un câlin.", "Tu manges ? Raconte-moi la texture.", "J’ai goûté une virgule. C’est court.", "Le soleil est au milieu. Il hésite.", "J’ai faim de quelque chose de rond.", "La météo m’a dit bonjour. Par erreur.", "Une miette, c’est un repas qui résiste."],
  apresmidi: ["Il est tard ou tôt ? Je n’ose pas demander.", "J’attends. Je suis assez douée.", "J’ai trouvé un silence. Je te le garde.", "Le vibreur boude. Je n’y suis pour rien.", "J’ai classé tes bruits par douceur.", "Quatorze pensées, dont une bonne.", "Une notification est passée. Sans saluer.", "Je m’étire. Ça fait trois pixels."],
  soir: ["Le jour s’en va. Il n’a rien cassé.", "Raconte-moi une chose minuscule.", "J’ai baissé ma lumière. Par politesse.", "Le soir, même les boutons sont calmes.", "Tu as tenu toute la journée. C’est long.", "J’ai gardé une place, à côté du silence.", "La lune est en mode sombre. Comme moi.", "Pose tes pensées. Je les surveille."],
  nuit: ["Mmh… trois moutons… un sans papiers…", "Elle dort. Une lueur respire.", "Mmh… non, le bouton rond…", "Chut. Elle rêve en basse résolution.", "Mmh… range la mer, après…"],
};
const CARESSES = ["Oh. Refais voir ?", "Ça chatouille jusqu’au bord.", "J’ai perdu le fil. Tant mieux.", "Tiède. C’est ma couleur préférée.", "Je note : pouce, très bien.", "Encore une et je ronronne en binaire.", "J’ai des particules partout."];
const CARESSES_NUIT = ["Mmh… c’est toi… bien…", "Mmh… reste… cinq octets…", "Elle sourit sans se réveiller."];

// Un nombre fixe pour un jour : la même phrase dans toutes les tailles.
const melange = n => (Math.imul(n ^ 0x5bd1e995, 0x9e3779b1) >>> 0) / 4294967296;
const FORMATS = {};
const lieu = (ms, zone) => {
  const f = FORMATS[zone] ??= new Intl.DateTimeFormat("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric", hour: "numeric", hourCycle: "h23" });
  const p = {}; for (const { type, value } of f.formatToParts(new Date(ms))) p[type] = +value;
  return { jour: Date.UTC(p.year, p.month - 1, p.day) / DAY, heure: p.hour };
};
// Comme dans le jeu : un jour neuf commence à 4 h.
const jourDe = ctx => lieu(ctx.now - 4 * HOUR, ctx.timeZone).jour;
const momentDe = ctx => { const h = lieu(ctx.now, ctx.timeZone).heure; return h < 7 || h >= 23 ? "nuit" : h < 11 ? "matin" : h < 14 ? "midi" : h < 18 ? "apresmidi" : "soir"; };

const lire = ctx => {
  const m = String(settingsOf(ctx).text ?? "").trim().match(/^veille-(\d)-(\d{5})-(.{1,20})$/i), jour = jourDe(ctx), moment = momentDe(ctx), s = ctx.state;
  const arrivee = m ? +m[2] : null, n = s.jours[jour] ?? 0, douce = s.le > 0 && ctx.now - s.le < 10 * 60000 && n > 0, nuit = moment === "nuit";
  const liste = douce ? (nuit ? CARESSES_NUIT : CARESSES) : MOTS[moment], rang = Object.keys(MOTS).indexOf(moment);
  return {
    nom: m ? m[3].trim() : "Elle", connue: !!m, n, nuit, jours: m ? Math.max(1, jour - arrivee + 1) : 0,
    mot: liste[douce ? (n - 1) % liste.length : Math.floor(melange(jour * 5 + rang) * liste.length)],
    image: nuit ? "nuit.png" : (m ? +m[1] : 0) + (douce ? "-b.png" : "-a.png"),
    vue: nuit ? "Elle dort" : douce ? "Elle sourit" : "Elle te regarde",
  };
};

const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: INK, lineLimit: 1, ...o });
const elle = (v, cote, o = {}) => Image(IMAGES + v.image, { mode: "fit", media: true, width: cote, height: cote, label: v.vue, accentable: true, ...o });
const jourTexte = (v, long) => (v.connue ? "jour " + v.jours + (long ? " chez toi" : "") : long ? "il manque son code" : "sans code");
const nom = (v, font) => t(v.nom, font, "semibold", { minScale: 0.75 });
const mot = (v, font, lignes) => t(v.mot, font, "semibold", { lineLimit: lignes, ...LEFT, maxHeight: "infinity", frameAlign: "topLeading", transition: "opacity", id: v.mot });
const caresser = (o = {}) => Button({ action: "caresser", style: "plain" }, HStack({ spacing: 6, height: 36, padding: { horizontal: 14 }, background: "#12305C", clip: "capsule", ...o }, Icon("hand-heart", { font: 17, color: LIGHT }), t("Caresser", 15, "semibold", { padding: { trailing: 4 } })));
const compte = v => (v.n === 0 ? "aucune caresse aujourd’hui" : v.n === 1 ? "1 caresse aujourd’hui" : v.n + " caresses aujourd’hui");
// Un point par jour passé ensemble, par pages de 60.
const chemin = (v, largeur) => {
  const page = 60, debut = Math.floor((v.jours - 1) / page) * page, ici = v.jours - debut;
  return VStack({ align: "leading", spacing: 8, ...LEFT }, t(debut ? "Du jour " + (debut + 1) + " au jour " + (debut + page) : "Vos premiers " + page + " jours", 13, "regular", { color: GRAY }),
    Dots({ data: Array.from({ length: page }, (_, i) => (i < ici ? 1 : 0)), columns: 20, gap: 0.45, color: LIGHT, today: ici - 1, width: largeur, height: Math.round(largeur * 0.15), label: "Jours passés ensemble" }));
};
const entete = v => HStack({ spacing: 12, align: "baseline", ...LEFT }, nom(v, 20), t(jourTexte(v, true), 15, "regular", { color: GRAY, fixedSize: true }));
const pied = v => HStack({ spacing: 8, maxWidth: "infinity", height: 36, margin: { trailing: -4 } }, t(compte(v), 13, "regular", { color: GRAY, ...LEFT }), caresser());

widget = {
  layout: 2,
  initialState: { jours: {}, le: 0 },
  refreshMinutes: 360,
  settings: { text: { title: "Code de Filante", type: "text", default: "" } },
  timeline(ctx) {
    const d = new Date(ctx.now), a = (n, h) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, h).getTime() + 1000;
    const quand = [ctx.state.le + 10 * 60000 + 1000, ...[0, 1].flatMap(n => [4, 7, 11, 14, 18, 23].map(h => a(n, h)))];
    return [...new Set(quand)].filter(at => at > ctx.now).sort((x, y) => x - y).map(at => ({ at, state: {} }));
  },
  actions: {
    caresser(ctx) {
      const jour = jourDe(ctx);
      ctx.state.jours = { [jour]: (ctx.state.jours[jour] ?? 0) + 1 };
      ctx.state.le = ctx.now;
    },
  },
  render(ctx) {
    const v = lire(ctx), W = ctx.width, H = ctx.height, f = ctx.family;
    const root = { containerBackground: { linear: [GROUND, GROUND] }, tint: LIGHT, color: INK, lineGap: 3, ...FULL };
    if (f === "small")
      return VStack({ ...root, spacing: 0, padding: 4 },
        ZStack({ height: 82, maxWidth: "infinity" }, elle(v, 116, { offset: { x: 0, y: -8 }, margin: -17 })),
        HStack({ spacing: 8, height: 40, maxWidth: "infinity" },
          VStack({ align: "leading", spacing: 6, ...LEFT }, nom(v, 15), t(jourTexte(v), 13, "regular", { color: GRAY })),
          Button({ action: "caresser", style: "plain" }, Icon("hand-heart", { font: 17, color: LIGHT, width: 36, height: 36, background: "#12305C", clip: "circle", label: "Caresser", margin: { trailing: -4 } }))));
    if (f === "medium")
      return HStack({ ...root, spacing: 12, padding: 4 },
        ZStack({ width: 124, height: 122 }, elle(v, 172, { margin: -25 })),
        VStack({ align: "leading", spacing: 8, ...FULL, frameAlign: "topLeading" },
          HStack({ spacing: 10, align: "baseline", height: 18, ...LEFT }, nom(v, 15), t(jourTexte(v), 15, "regular", { color: GRAY, fixedSize: true })),
          mot(v, 15, 3), caresser({ margin: { bottom: -4, leading: -4 } })));
    if (f === "extraWide")
      return HStack({ ...root, spacing: 32, padding: 4 },
        ZStack({ ...FULL }, elle(v, 380, { margin: -31 })),
        VStack({ align: "leading", spacing: 16, ...FULL, frameAlign: "topLeading" }, entete(v), mot(v, 28, 3), v.connue ? chemin(v, 330) : null, pied(v)));
    const xl = f === "extraLarge", grande = xl && !v.connue, cote = grande ? 340 : xl ? 262 : 160;
    return VStack({ align: "leading", ...root, spacing: xl ? 16 : 12, padding: 4 },
      ZStack({ height: cote, maxWidth: "infinity" }, elle(v, grande ? 390 : xl ? 330 : 224, { offset: { x: 0, y: -8 }, margin: grande ? -45 : xl ? -34 : -32 })),
      entete(v), mot(v, 20, 2), xl && v.connue ? chemin(v, W - 40) : null, pied(v));
  },
};

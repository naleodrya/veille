// Joue aux imprévus à la place d'un doigt, pour le parcours automatique. Tout se passe dans la page.
export const LOTS = {
  'imprevus-1': ['cache', 'hoquet', 'soleil'],
  'imprevus-2': ['panne', 'fuites', 'mimes', 'lancer'],
  'imprevus-3': ['noeud', 'equilibre', 'gobelets'],
  'imprevus-4': ['chrono', 'peche', 'course', 'jongle'],
  'imprevus-5': ['rythme', 'bouton', 'colis', 'devine'],
  'imprevus-6': ['dessin', 'buee', 'phrase', 'courrier', 'curseur'],
};

/** Exécutée dans la page : joue une scène jusqu'au bout. Renvoie ce qui en reste, ou « trop long ». */
export async function jouerScene(id) {
  const { app, partie, donnees } = veille;
  const { jouerImprevu } = await import('/js/imprevus.js');
  const attendre = (ms) => new Promise((r) => { setTimeout(r, ms); });
  const avant = partie.etat.imprevus.vus[id] || 0;
  jouerImprevu(donnees.imprevus.find((x) => x.id === id));
  const debut = performance.now();
  const g = () => app.gestes ?? { bas() {}, bouge() {}, haut() {} };
  const toucher = async (x, y) => { g().bas(x, y); await attendre(25); g().haut(x, y); };
  const glisser = async (points, ms = 20) => {
    g().bas(...points[0]);
    for (const p of points.slice(1)) { await attendre(ms); g().bouge(...p); }
    await attendre(ms);
    g().haut(...points.at(-1));
  };
  let derniere = null;
  const zone = () => (derniere = veille.imprevu?.zone ?? derniere);
  const au = (a, b) => { const z = zone(); return [z.x + z.l * a, z.y + z.h * b]; };
  let n = 0;
  const alea = () => { n += 1; return au((n * 0.618) % 1, (n * 0.7549) % 1); };
  const elle = () => [app.scene.place.cx, app.scene.place.cy];
  const balayer = async () => { for (let k = 0; k < 7; k++) await glisser(Array.from({ length: 16 }, (_, i) => au(k % 2 ? 1 - i / 15 : i / 15, (k + 0.5) / 7)), 12); };
  const GESTES = {
    cache: async () => { const z = zone(); await toucher(z.x + z.l * ((n * 0.618) % 1), veille.mesures.haut + 110 + ((n += 1) * 0.7549 % 1) * (z.y + z.h - veille.mesures.haut - 90)); },
    hoquet: async () => { await toucher(...elle()); await attendre(160); },
    soleil: async () => { if (app.scene.yeuxOuvertsCible === 0) { g().bas(...au(0.5, 0.5)); await attendre(260); g().haut(...au(0.5, 0.5)); } },
    panne: async () => { const z = zone(); for (let k = 0; k < 9; k++) await glisser(Array.from({ length: 22 }, (_, i) => [z.x + 20 + ((z.l - 40) * (k % 2 ? 21 - i : i)) / 21, app.scene.place.cy + app.scene.place.R * 1.7 + 26 + k * (z.y + z.h - app.scene.place.cy - app.scene.place.R) / 8.6]), 10); },
    fuites: () => toucher(...alea()),
    lancer: async () => { const [x, y] = elle(); await glisser([[x, y], [x, y - 30], [x, y - 70], [x, y - 120]], 16); await attendre(400); },
    // La solution : remettre chaque point à sa place sur le tour.
    noeud: async () => {
      const { points } = veille.imprevu?.voir() ?? {};
      if (!points) return;
      for (let i = 0; i < points.length && veille.imprevu; i++) {
        const a = (i / points.length) * Math.PI * 2;
        const p = points[i];
        await glisser([[p.x, p.y], au(0.5 + Math.cos(a) * 0.44, 0.5 + Math.sin(a) * 0.46)], 30);
      }
    },
    equilibre: async () => { const v = veille.imprevu?.voir(); if (v && 'pos' in v) g().bouge(au(0.5 - v.pos * 1.4 - v.vit * 1.1, 0)[0], 0); },
    gobelets: async () => { await toucher(...au(0.5, 0.5)); await attendre(300); },
    chrono: async () => { await toucher(...au(0.5, 0.5)); await attendre(900); },
    peche: async () => { await toucher(...au(0.5, 0.6)); await attendre(500); },
    course: () => toucher(...au(0.5, 0.5)),
    jongle: async () => { const [x, y] = elle(); if (n < 14 && y > zone().y + zone().h * 0.5) { n += 1; await toucher(x, y + 6); } },
    rythme: () => toucher(...au(((n += 1) * 0.31) % 1, 0.1 + ((n * 0.23) % 0.5))),
    bouton: async () => { await toucher(...au(0.5, 0.5)); await attendre(120); },
    colis: async () => { for (const [a, b] of [[1, 0.5], [0, 0.5], [0.5, 1], [0.5, 0]]) await glisser([au(0.5, 0.5), au(a, b)], 30); },
    dessin: async () => glisser(Array.from({ length: 14 }, () => alea()), 14),
    buee: balayer,
    // Toujours pousser depuis le côté opposé au passage suivant.
    curseur: async () => {
      const v = veille.imprevu?.voir();
      if (!v?.c) return;
      const { c, sortie, murs } = v;
      const mur = murs.filter((w) => w.y < c.y - 1).sort((a, b) => b.y - a.y)[0];
      const but = mur ? (Math.abs(c.x - mur.trou) < 22 ? [mur.trou, mur.y - 40] : [mur.trou, Math.max(c.y, mur.y + 26)]) : [sortie.x, sortie.y];
      const [dx, dy] = [but[0] - c.x, but[1] - c.y];
      const d = Math.hypot(dx, dy) || 1;
      g()[app.doigtEssai ? 'bouge' : 'bas'](c.x - (dx / d) * 74, c.y - (dy / d) * 74);
      app.doigtEssai = true;
    },
  };
  let boutons = 0;
  while (app.mode === 'imprevu') {
    if (performance.now() - debut > 70000) { document.querySelector('.imprevu-bas button')?.click(); return 'trop long'; };
    const b = [...document.querySelectorAll('.imprevu .reponses:not(.sort) button')];
    boutons += b.length ? 1 : 0;
    // Les scènes libres (dessin, rythme) se finissent au bouton : on joue un peu avant.
    const libre = ['dessin', 'rythme'].includes(id);
    if (b.length && (!libre || boutons > 8)) b[libre ? b.length - 1 : boutons % b.length].click();
    else if (zone()) await GESTES[id]?.();
    await attendre(id === 'equilibre' || id === 'curseur' ? 16 : 60);
  }
  delete app.doigtEssai;
  await attendre(300);
  // Une phrase, un dessin ou un record peuvent rester : ils sont vérifiés à part.
  return { compte: (partie.etat.imprevus.vus[id] || 0) - avant, secondes: Math.round((performance.now() - debut) / 1000), mode: app.mode, restes: document.querySelectorAll('.imprevu, .imprevu-bas').length };
}

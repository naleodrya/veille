// Les dessins de son monde : meubles, plantes et cartes postales. Des formes simples, en SVG.
const svg = (boite, corps, classe = '') => `<svg viewBox="${boite}" class="${classe}" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">${corps}</svg>`;

/** Chaque meuble : [largeur dans la pièce, en %, dessin sur 60 x 60]. */
export const MEUBLES = {
  coussin: [18, '<path d="M10 34q20-9 40 0q6 10 0 16q-20 6-40 0q-6-6 0-16z" fill="#6a4fc0" stroke="#c3b0ff" stroke-width="2"/><circle cx="30" cy="42" r="2" fill="#e6dcff"/>'],
  affiche: [18, '<rect x="12" y="6" width="36" height="48" rx="2" fill="#101c40" stroke="#8fb8ff" stroke-width="2"/><circle cx="30" cy="24" r="8" fill="#ffd98a"/><path d="M16 46l10-10 7 7 6-5 8 8" stroke="#5be3ff" stroke-width="2"/>'],
  tapis: [38, '<ellipse cx="30" cy="44" rx="28" ry="11" fill="#2a4f9c" stroke="#8fc6ff" stroke-width="1.5"/><ellipse cx="30" cy="44" rx="17" ry="6.5" stroke="#cfe6ff" stroke-width="1.5"/>'],
  plante: [17, '<path d="M30 38V20M30 30q-14-2-14-14q14 0 14 12M30 26q14-2 14-14q-14 0-14 12" stroke="#6fe3a0" stroke-width="2.5"/><path d="M20 38h20l-3 18H23z" fill="#8a4b3a" stroke="#ffb996" stroke-width="2"/>'],
  horloge: [15, '<circle cx="30" cy="30" r="22" fill="#0d1838" stroke="#cfe4ff" stroke-width="3"/><path d="M30 16v14l10 6" stroke="#5be3ff" stroke-width="3"/>'],
  lampe: [16, '<path d="M18 22l6-16h12l6 16z" fill="#ffd98a" stroke="#fff1c8" stroke-width="2"/><path d="M30 22v32M19 55h22" stroke="#cfe4ff" stroke-width="3"/><ellipse cx="30" cy="30" rx="18" ry="7" fill="#ffd98a" opacity=".18"/>'],
  etagere: [23, '<rect x="8" y="6" width="44" height="50" rx="2" fill="#131f44" stroke="#8fb8ff" stroke-width="2"/><path d="M8 23h44M8 40h44" stroke="#8fb8ff" stroke-width="2"/><path d="M14 12v11M20 10v13M27 14l4 9M38 29v11M44 27v13M15 45v11M21 47v9M27 46v10" stroke="#ffb996" stroke-width="3"/>'],
  miroir: [15, '<ellipse cx="30" cy="30" rx="17" ry="25" fill="#24427e" stroke="#e6dcff" stroke-width="3"/><path d="M22 18l8-7M22 30l16-15" stroke="#cfe6ff" stroke-width="2" opacity=".7"/>'],
  coffre: [21, '<path d="M8 30q0-14 22-14t22 14v22H8z" fill="#5a3b2e" stroke="#ffcf96" stroke-width="2"/><path d="M8 32h44" stroke="#ffcf96" stroke-width="2"/><rect x="26" y="28" width="8" height="10" rx="1.5" fill="#ffd98a"/>'],
  bureau: [27, '<path d="M5 28h50M10 28v26M50 28v26" stroke="#cfa27a" stroke-width="3.5"/><rect x="32" y="30" width="16" height="11" rx="1.5" fill="#5a3b2e" stroke="#cfa27a" stroke-width="2"/><rect x="14" y="19" width="14" height="9" rx="1" fill="#e8f2ff"/><path d="M38 28v-9l6-5" stroke="#ffd98a" stroke-width="2.5"/>'],
  guirlande: [44, '<path d="M2 18q14 18 28 4q14 14 28-4" stroke="#8fb8ff" stroke-width="1.5"/><circle cx="10" cy="27" r="3.5" fill="#ff7ac6"/><circle cx="20" cy="29" r="3.5" fill="#ffd98a"/><circle cx="31" cy="24" r="3.5" fill="#5be3ff"/><circle cx="41" cy="29" r="3.5" fill="#6fe3a0"/><circle cx="51" cy="26" r="3.5" fill="#a98bff"/>'],
  fauteuil: [25, '<path d="M14 36V18q0-10 16-10t16 10v18" fill="#8a2f62" stroke="#ff9ed0" stroke-width="2"/><path d="M8 32q8 0 8 8h28q0-8 8-8v18H8z" fill="#a53a76" stroke="#ff9ed0" stroke-width="2"/><path d="M12 50v6M48 50v6" stroke="#ff9ed0" stroke-width="3"/>'],
  fenetre: [27, '<rect x="7" y="6" width="46" height="48" rx="3" fill="#07102a" stroke="#cfe4ff" stroke-width="3"/><path d="M30 6v48M7 30h46" stroke="#cfe4ff" stroke-width="2"/><path d="M42 12a7 7 0 1 0 6 10a6 6 0 0 1-6-10z" fill="#ffe9b0"/><circle cx="18" cy="18" r="1.3" fill="#fff"/><circle cx="20" cy="42" r="1.3" fill="#fff"/><circle cx="42" cy="44" r="1" fill="#fff"/>'],
  aquarium: [24, '<rect x="7" y="14" width="46" height="34" rx="6" fill="#0c5870" stroke="#9ff0ff" stroke-width="2"/><path d="M22 30q8-9 17 0q-9 9-17 0l-7-6v12z" fill="#ffb36b"/><circle cx="34" cy="29" r="1.4" fill="#1a0c04"/><circle cx="44" cy="22" r="2" stroke="#cfffff" stroke-width="1.2"/><path d="M12 48v8M48 48v8" stroke="#9ff0ff" stroke-width="3"/>'],
  piano: [29, '<rect x="7" y="10" width="46" height="34" rx="3" fill="#0f1430" stroke="#cfe4ff" stroke-width="2"/><rect x="5" y="36" width="50" height="9" fill="#eef6ff"/><path d="M12 36v5M19 36v5M31 36v5M38 36v5M45 36v5" stroke="#0f1430" stroke-width="3.5"/><path d="M10 45v11M50 45v11" stroke="#cfe4ff" stroke-width="3"/>'],
  telescope: [21, '<path d="M10 26l34-18 6 11-34 18z" fill="#24427e" stroke="#9fc4ff" stroke-width="2"/><path d="M28 30l-10 26M28 30l12 26M28 30v26" stroke="#cfe4ff" stroke-width="2.5"/><circle cx="52" cy="6" r="2" fill="#ffd98a"/>'],
};

export const meuble = (id) => svg('0 0 60 60', MEUBLES[id]?.[1] ?? '');
export const largeurMeuble = (id) => MEUBLES[id]?.[0] ?? 18;

// Une tête de fleur par sorte de moment, autour de (0, 0), rayon 10.
const rond = (n, f) => Array.from({ length: n }, (_, i) => f((i / n) * 360, i)).join('');
const TETES = {
  visite: (c) => `<g fill="${c}">${[[-6, 2, 4], [0, -1, 5], [6, 2, 4], [-3, 6, 3.5], [4, 6, 3.5], [-4, -5, 3], [4, -6, 3]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" opacity="${0.6 + r / 14}"/>`).join('')}</g>`,
  jouer: (c) => `<g fill="${c}"><circle cx="-5.500" cy="-1" r="6"/><circle cx="5.500" cy="-1" r="6"/></g><path d="M-5.500-1h.1M5.500-1h.1" stroke="#0b1a3a" stroke-width="2.500"/>`,
  parler: (c) => `<path d="M-8 7q3-4 3-8a5 6 0 0 1 10 0q0 4 3 8z" fill="${c}"/><path d="M0 7v4" stroke="#fff" stroke-width="2"/>`,
  causer: (c) => `<g stroke="${c}" stroke-width="1.300">${rond(12, (a) => `<path d="M0-2v-7" transform="rotate(${a})"/>`)}</g><g fill="${c}">${rond(12, (a) => `<circle cy="-10" r="1.500" transform="rotate(${a})"/>`)}<circle r="2.500"/></g>`,
  soigner: (c) => `<path d="M0 10q-8-4-7-11t8-7 5 8-5 2" stroke="${c}" stroke-width="2.400"/><path d="M-5 6l-5 1M-7 1l-4-1M-5-5l-3-3M0-8l1-4" stroke="${c}" stroke-width="1.800"/>`,
  souvenir: (c) => `<path d="M0-10 2.700-3.500 9.500-3 4.300 1.400 6 8.100 0 4.400-6 8.100-4.300 1.400-9.500-3-2.700-3.500z" fill="${c}"/>`,
  calme: (c) => `<path d="M4-9A9.500 9.500 0 1 0 9 4 7.600 7.600 0 0 1 4-9z" fill="${c}"/>`,
  explorer: (c) => `<ellipse rx="7" ry="8.500" fill="${c}" opacity=".85"/><path d="M-3.500-7q-2.500 7 0 14M3.500-7q2.500 7 0 14M-4-9h8M-3 9.500h6" stroke="#fff1d8" stroke-width="1.300"/>`,
};
const tete = (sorte, couleur, x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})">${(TETES[sorte] ?? TETES.visite)(couleur)}</g>`;

/** Une fleur seule, avec sa tige. */
export const fleur = (sorte, couleur) => svg('0 0 40 46', `<path d="M20 45V24M20 38q-7-1-8-6q7 0 8 5" stroke="#6fe3a0" stroke-width="2"/>${tete(sorte, couleur, 20, 14, 1.050)}`);

const POT = '<path d="M72 172h56l-8 38H80z" fill="#7a3f36" stroke="#ffb996" stroke-width="2.500"/><path d="M68 172h64" stroke="#ffb996" stroke-width="4.500"/>';
// Où s'ouvrent les neuf dernières fleurs : [x, y, hauteur du départ sur la tige].
const BRANCHES = [[66, 138, 156], [136, 130, 150], [58, 106, 130], [144, 98, 124], [72, 74, 100], [130, 66, 94], [52, 50, 84], [148, 44, 78], [100, 26, 60]];

/** Sa plante entière : « fleurs » est une liste de [sorte, couleur], « bouton » va de 0 à 1. */
export function plante(fleurs, bouton) {
  const vues = fleurs.slice(-BRANCHES.length);
  const n = vues.length;
  const cime = 150 - Math.min(n, 8) * 12 - bouton * 10;
  const tiges = vues.map((_, i) => { const [x, y, d] = BRANCHES[i]; return `<path d="M100 ${d}Q${(100 + x) / 2} ${d - 2} ${x} ${y + 8}"/>`; }).join('');
  const feuilles = [164, 142, 116, 90].slice(0, 1 + Math.ceil(n / 2.500)).map((y, i) => `<path d="M100 ${y}q${i % 2 ? 24 : -24}-2 ${i % 2 ? 26 : -26}-18q${i % 2 ? -22 : 22} 0 ${i % 2 ? -26 : 26} 16z"/>`).join('');
  const t = 2 + bouton * 5.500;
  // Le cadre suit sa taille : une jeune pousse n'est pas perdue sous un grand vide.
  const haut = Math.max(0, Math.min(84, cime - 24, ...vues.map((_, i) => BRANCHES[i][1] - 18)));
  return svg(`0 ${haut} 200 ${216 - haut}`, `<g stroke="#6fe3a0" stroke-width="2.600"><path d="M100 172Q${n % 2 ? 96 : 104} ${(172 + cime) / 2} 100 ${cime}"/>${tiges}</g><g fill="#6fe3a0" opacity=".85">${feuilles}</g>`
    + `<ellipse class="bouton-fleur" cx="100" cy="${cime - t}" rx="${t * 0.800}" ry="${t * 1.300}" fill="#c9ffe0"/>${vues.map(([s, c], i) => tete(s, c, BRANCHES[i][0], BRANCHES[i][1], 1.150)).join('')}${POT}`);
}

// Une carte postale par lieu : un ciel, un motif, et elle, petite, quelque part dedans.
const SCENES = {
  corbeille: ['#1b2448', '#0a0f22', '<path d="M62 34h36l-4 44H66zM58 34h44M72 34v-6h16v6M74 42v28M86 42v28" stroke="#9fc4ff" stroke-width="2.5"/><path d="M26 70l12-6 6 10-12 6zM112 72l14-3 3 12-14 3z" fill="#5b74b8"/>'],
  calculatrice: ['#13335a', '#071426', '<rect x="54" y="16" width="52" height="68" rx="6" stroke="#9fd8ff" stroke-width="2.5"/><rect x="62" y="24" width="36" height="14" rx="2" fill="#6fe3a0" opacity=".75"/><g fill="#9fd8ff">' + [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => `<circle cx="${66 + j * 14}" cy="${50 + i * 12}" r="3.5"/>`)).join('') + '</g>'],
  correcteur: ['#3a1d4e', '#120a24', '<path d="M30 40h60M30 54h82M30 68h46" stroke="#e8defa" stroke-width="3"/><path d="M30 47q4-4 8 0t8 0t8 0t8 0t8 0" stroke="#ff5a7a" stroke-width="2"/><path d="M98 22l22 22-6 6-22-22z" fill="#ffd98a"/>'],
  meteo: ['#2b66a8', '#0f2a52', '<circle cx="114" cy="28" r="13" fill="#ffd66b"/><path d="M38 62a13 13 0 0 1 3-26a17 17 0 0 1 32 3a11.5 11.5 0 0 1 1 23z" fill="#e8f4ff"/><path d="M42 70l-4 10M56 70l-4 10M70 70l-4 10" stroke="#8fd0ff" stroke-width="2.5"/>'],
  vibreur: ['#4a1f52', '#160a22', '<rect x="62" y="30" width="36" height="42" rx="8" fill="#7a4fd0"/><circle cx="73" cy="46" r="3" fill="#fff"/><circle cx="87" cy="46" r="3" fill="#fff"/><path d="M73 59q7 5 14 0M50 34q-8 17 0 34M40 28q-12 23 0 46M110 34q8 17 0 34M120 28q12 23 0 46" stroke="#e0c8ff" stroke-width="2.5"/>'],
  fond: ['#2a4fd0', '#c25aa8', '<path d="M0 74q40-22 80-4t80-10v40H0z" fill="#10143a" opacity=".55"/><rect x="28" y="30" width="20" height="20" rx="5" fill="#fff" opacity=".8"/><rect x="66" y="18" width="20" height="20" rx="5" fill="#ffd98a" opacity=".85"/><rect x="108" y="32" width="20" height="20" rx="5" fill="#8ff0d0" opacity=".85"/>'],
  batterie: ['#0f4a3a', '#04160f', '<rect x="34" y="28" width="84" height="44" rx="8" stroke="#9fffd0" stroke-width="3"/><rect x="120" y="42" width="7" height="16" rx="2" fill="#9fffd0"/><g fill="#5cffb0"><rect x="41" y="35" width="16" height="30" rx="2"/><rect x="61" y="35" width="16" height="30" rx="2"/><rect x="81" y="35" width="16" height="30" rx="2" opacity=".35"/></g>'],
  reseau: ['#0d1b4a', '#02040e', '<g fill="#9fc4ff"><circle cx="20" cy="20" r="1.2"/><circle cx="54" cy="12" r="1"/><circle cx="132" cy="24" r="1.4"/><circle cx="96" cy="16" r=".8"/></g><rect x="52" y="64" width="9" height="14" rx="1.5" fill="#9fffd0"/><g stroke="#4a5f9c" stroke-width="1.5"><rect x="66" y="54" width="9" height="24" rx="1.5"/><rect x="80" y="44" width="9" height="34" rx="1.5"/><rect x="94" y="34" width="9" height="44" rx="1.5"/></g>'],
};

/** « numero » change la place où elle se tient sur la carte. */
export function carte(lieu, numero = 0) {
  const [haut, bas, motif] = SCENES[lieu] ?? SCENES.fond;
  const [x, y] = [[24, 80], [136, 78], [80, 86], [28, 30], [134, 56], [52, 84]][numero % 6];
  const id = `ciel-${lieu}`;
  return svg('0 0 160 100', `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${haut}"/><stop offset="1" stop-color="${bas}"/></linearGradient></defs><rect width="160" height="100" fill="url(#${id})"/>${motif}<circle cx="${x}" cy="${y}" r="9" fill="#5be3ff" opacity=".25"/><circle cx="${x}" cy="${y}" r="5.5" fill="#dff8ff"/><circle cx="${x - 2}" cy="${y - .5}" r="1" fill="#10224a"/><circle cx="${x + 2}" cy="${y - .5}" r="1" fill="#10224a"/>`);
}

/* ------------------------------ Trouvailles ------------------------------ */
// Un dessin au trait par objet, sur une grille de 24.
const TRAITS_OBJETS = {
  bouton: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16M9.5 10h.1M14.5 10h.1M9.500 14h.1M14.500 14h.1',
  trombone: 'M8 7v9a4 4 0 0 0 8 0V6a3 3 0 0 0-6 0v9a1.500 1.500 0 0 0 3 0V8',
  miette: 'M7 13l3-5l5 2l2 5l-6 2zM18 7h.1M6 7h.1',
  ticket: 'M7 3h10v18l-2-1.500L13 21l-2-1.500L9 21l-2-1.500zM10 8h4M10 12h4',
  piece: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16M14 9.500a3 3 0 1 0 0 5M8.500 12h4',
  bouchon: 'M8 6h8l1 12H7zM10 9v6M14 9v6',
  plume: 'M5 20c2-8 7-15 14-16c0 7-5 13-12 13M5 20l8-9',
  gomme: 'M4 14l8-8l7 7l-6 6H9zM8.500 9.500l7 7',
  elastique: 'M6 9c4-6 14-2 12 4s-12 9-13 3s5-1 1-7',
  pince: 'M9 3l3 9l3-9M12 12v9M9 14h6',
  grain: 'M12 5c6 2 6 12 0 14c-6-2-6-12 0-14M12 8v8',
  point: 'M12 10a2 2 0 1 0 0 4a2 2 0 1 0 0-4',
  bille: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16M8 10c2-4 8-2 6 2s-4 3-6 6',
  ficelle: 'M4 17c5 3 9-2 6-6s1-8 5-5s-1 9 5 10',
  confetti: 'M6 6l3 2M16 4l-1 4M18 13l-4 1M7 15l2-3M11 19l3-1M5 11h.1',
  capsule: 'M12 5l2 2l3-1v3l2 3l-2 3v3l-3-1l-2 2l-2-2l-3 1v-3l-2-3l2-3V6l3 1z',
  timbre: 'M5 5h14v14H5zM8 15l3-4l2 2l3-4M5 9h-1M5 13h-1M19 9h1M19 13h1',
  pepin: 'M12 4c4 4 5 9 3 13s-6 3-7 0s0-9 4-13',
  vis: 'M7 5h10v3H7zM10 8v10l2 3l2-3V8M10 12l4-1M10 16l4-1',
  craie: 'M5 17L16 6l3 3L8 20zM14 8l3 3',
  clef: 'M8 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8M12 12h9M18 12v4M21 12v3',
  de: 'M5 5h14v14H5zM9 9h.1M15 15h.1M12 12h.1',
  boussole: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M15 9l-2 4l-4 2l2-4z',
  coquillage: 'M12 20L4 10c2-8 14-8 16 0zM12 20V5M12 20L8 6M12 20l4-14',
  loupe: 'M10 4a6 6 0 1 0 0 12a6 6 0 1 0 0-12M14.500 14.500L20 20',
  marron: 'M12 5c8 2 9 14 0 14S4 7 12 5M8 16c2-2 6-2 8 0',
  grelot: 'M12 7a7 7 0 1 0 0 14a7 7 0 1 0 0-14M5 14h14M12 7V4M12 17v4',
  jeton: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8',
  marque: 'M8 3h8v18l-4-4l-4 4z',
  sablier: 'M6 3h12M6 21h12M7 3c0 6 10 8 10 18M17 3c0 6-10 8-10 18',
  lanterne: 'M9 6h6l2 3v7l-2 3H9l-2-3V9zM12 3v3M12 10v5',
  origami: 'M3 15l9-9l2 7l7-6l-5 12H9zM12 6l-3 13',
  lune: 'M15 4a8 8 0 1 0 5 12a7 7 0 0 1-5-12',
  etoile: 'M12 3l2.500 6.500L21 12l-6.500 2.500L12 21l-2.500-6.500L3 12l6.500-2.500z',
  aurore: 'M4 17c3-12 5 4 8-6s5 2 8-6M4 21c4-8 7 2 16-9',
  silence: 'M5 12h4M15 12h4M12 12h.1',
  arcenciel: 'M3 18a9 9 0 0 1 18 0M6.500 18a5.500 5.500 0 0 1 11 0M10 18a2 2 0 0 1 4 0',
  meteorite: 'M9 11a5 5 0 1 0 4 9a5 5 0 0 0-4-9M13 10l6-6M15 14l5-4M10 8l3-4',
};

export const trouvaille = (id) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${TRAITS_OBJETS[id] ?? TRAITS_OBJETS.etoile}"/></svg>`;

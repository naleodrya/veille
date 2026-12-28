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

/** Un pot et ce qui y pousse : stade 0 (graine) à 3 (fleur). Sans couleur : le pot est vide. */
export function pot(couleur, stade = -1) {
  const tige = [
    '',
    '<path d="M30 46v-7M30 41q-7-1-8-7q7 0 8 6M30 41q7-1 8-7q-7 0-8 6" stroke="#6fe3a0" stroke-width="2.2"/>',
    `<path d="M30 46V26M30 40q-10-1-11-9q10 0 11 8M30 35q10-1 11-9q-10 0-11 8" stroke="#6fe3a0" stroke-width="2.2"/><ellipse cx="30" cy="22" rx="5" ry="7" fill="${couleur}" opacity=".75"/>`,
    `<path d="M30 46V24M30 40q-10-1-11-9q10 0 11 8M30 36q10-1 11-9q-10 0-11 8" stroke="#6fe3a0" stroke-width="2.2"/><g fill="${couleur}">${[0, 60, 120, 180, 240, 300].map((a) => `<ellipse cx="30" cy="10" rx="4.5" ry="7" transform="rotate(${a} 30 18)"/>`).join('')}</g><circle cx="30" cy="18" r="4" fill="#fff6d0"/>`,
  ][stade] ?? '';
  const graine = stade === 0 ? `<ellipse cx="30" cy="44" rx="3.5" ry="2.5" fill="${couleur}"/>` : '';
  return svg('0 0 60 66', `${tige}${graine}<path d="M13 46h34l-5 17H18z" fill="#7a3f36" stroke="#ffb996" stroke-width="2"/><path d="M11 46h38" stroke="#ffb996" stroke-width="3.5"/>`, couleur ? '' : 'pot-vide');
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

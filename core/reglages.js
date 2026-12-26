// Tous les nombres de l'équilibrage sont ici.
// Jauges : de 0 à 100. Durées : en heures, sauf mention contraire.

export const JAUGES = ['energie', 'integrite', 'stabilite', 'curiosite', 'lien'];

export const PENCHANTS = ['tendresse', 'malice', 'eveil', 'calme'];

export const REGLAGES = {
  // La simulation avance par pas fixes : même résultat qu'on la calcule
  // en une fois au retour, ou minute par minute.
  pasMinutes: 1,

  depart: { energie: 30, stabilite: 40, curiosite: 74, lien: 3 },
  plancher: { energie: 6, integrite: 12, stabilite: 10, curiosite: 8, lien: 0 },

  // Vitesse à laquelle une jauge retombe vers son plancher (constante de temps).
  // 28 h : une énergie pleine est à la moitié environ après une journée.
  chute: { energie: 28, curiosite: 38 },

  // La stabilité tend vers un équilibre qui dépend du reste.
  stabilite: { base: 22, parEnergie: 0.38, parIntegrite: 0.4, constante: 14 },

  sommeil: {
    dureeMax: 9,
    energie: 6,          // constante de temps vers 100
    stabilite: 7,
    ralentiCuriosite: 2.6,
    ralentiFragments: 0.3,
    minimumReve: 2.5,    // sommeil assez long pour rêver
    reveilTropTot: 0.4,
  },

  fragments: {
    parHeure: 0.16,
    maximum: 6,
    poidsMin: 6,
    poidsMax: 11,
    auDepart: [13, 11, 9, 8],
  },

  // Sans visite pendant ce temps, elle hiberne : tout se fige, rien ne se perd.
  hibernation: { apres: 72, jaugesAuReveil: 34 },

  recharge: {
    gainMin: 4,
    gainMax: 26,
    bonusParfait: 10,
    zoneParfaite: [0.84, 1.0],
    debordement: 1.14,
    pleine: 97,
  },

  // Le lien ne baisse jamais. Il monte vite en début de journée, puis doucement.
  lien: {
    plafondJour: 3.5,
    minimum: 0.06,
    recharge: 0.45,
    rechargeParfaite: 0.3,
    reparation: 0.4,
    caresse: 0.05,
    veille: 0.6,
    discussion: 0.9,
    visite: 0.5,
  },

  caresse: { stabilite: 0.7, curiosite: 0.15 },
  agacement: { stabilite: -1.5 },

  discussions: { parJour: 6, enMemeTemps: 3 },

  // Monnaie et expérience : comptées dès maintenant, utilisées par la boutique.
  gains: {
    recharge: { eclats: 2, xp: 3 },
    parfait: { eclats: 2, xp: 2 },
    reparation: { eclats: 3, xp: 4 },
    discussion: { eclats: 4, xp: 8 },
    veille: { eclats: 2, xp: 4 },
    visite: { eclats: 5, xp: 6 },
  },

  // Le « jour » du jeu change à 4 h du matin, pour les couche-tard.
  heureNouveauJour: 4,
};

export const PALIERS_LIEN = [
  { min: 0, nom: 'Distance' },
  { min: 12, nom: 'Approche' },
  { min: 30, nom: 'Confiance' },
  { min: 55, nom: 'Complicité' },
  { min: 80, nom: 'Attache' },
];

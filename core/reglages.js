// Tous les nombres de l'équilibrage sont ici.
// Jauges : de 0 à 100. Durées : en heures, sauf mention contraire.

export const JAUGES = ['energie', 'integrite', 'stabilite', 'curiosite', 'lien'];

export const PENCHANTS = ['tendresse', 'malice', 'eveil', 'calme'];

// Moments notés une fois pour toutes dans etat.jalons.
export const JALONS = ['arrivee', 'hibernation'];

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
    souvenir: 1,
  },

  caresse: { stabilite: 0.7, curiosite: 0.15 },
  agacement: { stabilite: -1.5 },

  discussions: { parJour: 4, enMemeTemps: 3 },

  // Monnaie (éclats) et expérience (xp) gagnées par les soins.
  gains: {
    recharge: { eclats: 2, xp: 3 },
    parfait: { eclats: 2, xp: 2 },
    reparation: { eclats: 3, xp: 4 },
    discussion: { eclats: 4, xp: 8 },
    veille: { eclats: 2, xp: 4 },
    visite: { eclats: 5, xp: 6 },
    evolution: { eclats: 30, xp: 30 },
    souvenir: { eclats: 12, xp: 14 },
    fin: { eclats: 100, xp: 60 },
  },

  // Mini-jeux. Les listes vont de 0 à 3 étoiles.
  jeux: {
    energieMin: 8,
    energie: -3,
    curiosite: 6,
    lien: 0.25,
    eclats: [2, 4, 6, 9],
    xp: [4, 6, 8, 11],
    bonusRecord: 3,
    bonusEtoile: 5,      // la première fois qu'une étoile est gagnée
    plafondEclats: 60,   // par jour ; au-delà, un seul éclat par partie
    penchantChaque: 3,   // une partie sur trois oriente son caractère
  },

  // Trouvailles : heures entre deux, maximum par jour ; poids et éclats selon la rareté (1 à 3).
  trouvailles: { attente: 4, parJour: 3, poids: [6, 3, 1], eclats: [3, 6, 15] },

  defi: { eclats: 20, xp: 12 },
  visiteur: { eclats: 2, parJour: 3 },
  etagere: { places: 4 },
  // Sorties : départs par jour ; éclats au retour, plus un peu par heure de route.
  sorties: { parJour: 4, eclats: 2, parHeure: 2 },
  // Jardin : un arrosage par jour et par pot avance la pousse de cette part.
  jardin: { pots: 4, arrosage: 0.2 },
  // Chambre : deux meubles « ensemble » s'ils sont assez près ; récompense d'un coin découvert.
  chambre: { pres: { x: 0.27, y: 0.17 }, eclats: 15 },
  melodie: { lames: 7, longueur: 16 },

  // Passer du niveau n au suivant demande premier + pas x (n - 1).
  niveaux: { premier: 40, pas: 22, eclats: 12 },

  objectifs: { parJour: 3, eclats: 10, xp: 10, bonus: { eclats: 15, xp: 15 } },

  douceurs: { parJour: 5, adore: 1.5, bof: 0.5, lien: 0.35 },

  // Métamorphoses : jour et lien demandés pour chacune, puis une tous les « ensuite » jours.
  evolution: {
    etapes: [{ jour: 4, lien: 10 }, { jour: 10, lien: 26 }, { jour: 17, lien: 42 }, { jour: 25, lien: 58 }, { jour: 33, lien: 70 }],
    ensuite: 7,
    repos: 2,            // jours au moins entre deux métamorphoses
    // Ce qu'on fait d'habitude en une journée : sert à savoir ce que tu fais le plus.
    rythme: { jeux: 3, discussions: 3.6, soins: 5 },
  },

  // Souvenirs : un par jour ; deux quand au moins « retard » attendent. Le cadeau vient avec la première fin.
  // voyage : au bout de combien de minutes elle revient seule ; soir : les heures de ceux qui préfèrent la nuit.
  histoire: { parJour: 1, retard: 3, parJourEnRetard: 2, cadeau: 'piece-de-nuit', voyage: 10, soir: [18, 5] },

  // Après cette heure-là, une visite compte comme une soirée passée ensemble.
  heureTardive: 22,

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

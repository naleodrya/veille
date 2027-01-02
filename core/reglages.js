// Tous les nombres de l'équilibrage sont ici.
// Jauges et émotions : de 0 à 100. Durées : en heures, sauf mention contraire.

export const JAUGES = ['energie', 'integrite', 'lien'];

export const EMOTIONS = ['joie', 'calme', 'curiosite', 'tendresse', 'malice', 'melancolie'];

export const PENCHANTS = ['tendresse', 'malice', 'eveil', 'calme'];

// Moments notés une fois pour toutes dans etat.jalons.
export const JALONS = ['arrivee', 'hibernation'];

export const REGLAGES = {
  // La simulation avance par pas fixes : même résultat qu'on la calcule
  // en une fois au retour, ou minute par minute.
  pasMinutes: 1,

  depart: { energie: 30, lien: 3 },
  plancher: { energie: 6, integrite: 12, lien: 0 },

  // Vitesse à laquelle l'énergie retombe vers son plancher (constante de temps).
  // 28 h : une énergie pleine est à la moitié environ après une journée.
  chute: { energie: 28 },

  emotions: {
    depart: { joie: 24, calme: 40, curiosite: 62, tendresse: 14, malice: 20, melancolie: 14 },
    // Là où chacune revient quand il ne se passe rien. Le calme, lui, dépend de son corps.
    repos: { joie: 24, curiosite: 40, tendresse: 20, malice: 20, melancolie: 12 },
    constante: { joie: 16, calme: 14, curiosite: 20, tendresse: 26, malice: 14, melancolie: 20 },
    calme: { base: 22, parEnergie: 0.38, parIntegrite: 0.4, sensible: 72, part: 0.3 },
    plancher: 8,
    seuil: 0.12,       // en dessous, une émotion ne se voit pas
    agitee: 32,        // calme trop bas : elle est agitée
    // Ce que chaque moment lui fait.
    par: {
      recharge: { joie: 5 },
      parfait: { joie: 7, calme: 2 },
      deborde: { malice: 9, calme: -2 },
      reparation: { calme: 1.5, tendresse: 5 },
      caresse: { tendresse: 2, calme: 0.7, melancolie: -0.4 },
      agacement: { malice: 3, calme: -1.5 },
      veille: { calme: 6, melancolie: -3 },
      tropTot: { calme: -3 },
      reve: { curiosite: 5, melancolie: 7 },
      discussion: { curiosite: 8, calme: 2, tendresse: 7 },
      petite: { curiosite: 4, calme: 2, tendresse: 4 },
      causerie: { malice: 8, joie: 3 },
      ecrire: { curiosite: 5, tendresse: 4 },
      reponse: { tendresse: 4, malice: 4 },
      duel: { malice: 9, joie: 6 },
      surprise: { curiosite: 10, joie: 8 },
      temps: { curiosite: 6, calme: 4 },
      imprevu: { malice: 7, joie: 7, curiosite: 5 },
      chantier: { joie: 6, tendresse: 3 },
      jeu: { joie: 7, malice: 4, curiosite: 2 },
      etoile: { joie: 5 },
      douceur: { joie: 7 },
      calin: { tendresse: 20, calme: 3, melancolie: -6 },
      porte: { curiosite: 6, joie: 6 },
      chatouille: { malice: 14, joie: 8 },
      tournis: { malice: 16, joie: 5, calme: -2 },
      respirer: { calme: 18, tendresse: 3, melancolie: -4 },
      confidence: { tendresse: 22, melancolie: 8 },
      legerete: { joie: 18 },
      visiteur: { joie: 6, curiosite: 6 },
      photo: { joie: 7, malice: 5 },
      sortie: { curiosite: 9, joie: 4 },
      carte: { joie: 8, curiosite: 8 },
      trouvaille: { curiosite: 8, malice: 5 },
      meuble: { joie: 3 },
      coin: { joie: 9, malice: 7 },
      soiree: { melancolie: 12, tendresse: 5 },
      souvenir: { curiosite: 8, melancolie: 34, tendresse: 10 },
    },
  },

  // Sa plante. Elle ne rapporte rien : elle se souvient. « par » : la sorte de moment, et la sève qu'il donne. « fleurs » : la sève de chaque fleur.
  // « sortes » : ce qu'on vit d'habitude pendant une fleur, pour reconnaître ce qui sortait de l'ordinaire.
  plante: {
    parJour: 10,
    fleurs: [6, 12, 18, 22],
    sortes: { visite: 3, parler: 7, causer: 3, soigner: 6, jouer: 5, calme: 4, explorer: 4, souvenir: 5 },
    par: {
      visite: ['visite', 1], calin: ['visite', 1],
      discussion: ['parler', 3], petite: ['parler', 1], confidence: ['parler', 2], legerete: ['parler', 1],
      causerie: ['causer', 1], ecrire: ['causer', 1], reponse: ['causer', 1],
      recharge: ['soigner', 1], reparation: ['soigner', 1], douceur: ['soigner', 1],
      jeu: ['jouer', 2], duel: ['jouer', 1], imprevu: ['jouer', 1],
      veille: ['calme', 2], respirer: ['calme', 3], soiree: ['calme', 2],
      carte: ['explorer', 2], trouvaille: ['explorer', 2], visiteur: ['explorer', 1], coin: ['explorer', 1], surprise: ['explorer', 1], chantier: ['explorer', 1], temps: ['explorer', 1],
      souvenir: ['souvenir', 5],
    },
  },

  sommeil: {
    dureeMax: 9,
    energie: 6,          // constante de temps vers 100
    calme: 7,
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
    respirer: 0.5,
  },

  // Respirer ensemble : en secondes ; « cycles » : à partir de combien ça compte.
  respirer: { inspire: 4, expire: 6, cycles: 3, parJour: 3 },

  discussions: { parJour: 4, enMemeTemps: 3 },

  // Monnaie (éclats) gagnée par les soins.
  gains: {
    recharge: 2,
    parfait: 2,
    reparation: 3,
    discussion: 4,
    veille: 2,
    visite: 5,
    evolution: 30,
    souvenir: 12,
    fin: 100,
    anniversaire: 60,
  },

  // Mini-jeux. Les listes vont de 0 à 3 étoiles.
  jeux: {
    energieMin: 8,
    energie: -3,
    lien: 0.25,
    eclats: [2, 4, 6, 9],
    bonusRecord: 3,
    bonusEtoile: 5,      // la première fois qu'une étoile est gagnée
    plafondEclats: 60,   // par jour ; au-delà, un seul éclat par partie
    penchantChaque: 3,   // une partie sur trois oriente son caractère
  },

  // Trouvailles : heures entre deux, maximum par jour ; poids et éclats selon la rareté (1 à 3).
  trouvailles: { attente: 4, parJour: 3, poids: [6, 3, 1], eclats: [3, 6, 15] },

  visiteur: { eclats: 2, parJour: 3 },
  // Sorties : départs par jour ; éclats au retour, plus un peu par heure de route.
  sorties: { parJour: 4, eclats: 2, parHeure: 2 },
  // Chambre : deux meubles « ensemble » s'ils sont assez près ; récompense d'un coin découvert.
  chambre: { pres: { x: 0.27, y: 0.17 }, eclats: 15 },

  // Imprévus : combien peuvent venir d'eux-mêmes dans la journée, et l'attente entre deux, en heures. Éclats selon la réussite (0 à 3).
  imprevus: { parJour: 5, attente: 0.6, eclats: [4, 6, 8, 12], payes: 8 },
  // Chantiers : points par étape, étapes par jour au plus, et ce que rapporte chaque moment.
  chantier: {
    points: 5, parJour: 2, etapes: 5, eclats: 40,
    par: { visite: 1, discussion: 2, petite: 1, confidence: 1, causerie: 1, ecrire: 1, reponse: 1, recharge: 1, reparation: 1, respirer: 1, jeu: 2, duel: 1, imprevu: 2, temps: 1, carte: 1, trouvaille: 1, visiteur: 1, douceur: 1, veille: 1, souvenir: 2 },
  },
  // Une partie avec une variante du jour : éclats en plus la première fois, puis à chaque nouvelle étoile.
  variantes: { parJour: 3, decouverte: 6, etoile: 3 },

  objectifs: { parJour: 3, eclats: 10, bonus: 15 },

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

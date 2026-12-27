// Charge les fichiers de textes. Un fichier mal écrit donne un message clair, pas un écran noir.

async function lire(chemin) {
  let reponse;
  try {
    reponse = await fetch(chemin);
  } catch {
    throw new Error(`Impossible de lire ${chemin}. Vérifie ta connexion pour la première ouverture.`);
  }
  if (!reponse.ok) throw new Error(`Le fichier ${chemin} est introuvable.`);
  const texte = await reponse.text();
  try {
    return JSON.parse(texte);
  } catch (erreur) {
    throw new Error(`Le fichier ${chemin} contient une erreur : ${erreur.message}`);
  }
}

export const donnees = {
  discussions: [],
  repliques: {},
  reves: [],
  bribes: [],
  arrivee: null,
  jeux: [],
  objectifs: [],
  succes: [],
  boutique: null,
  formes: [],
};

/** Chaque fichier de textes, et sa place dans « donnees ». */
const FICHIERS = {
  repliques: 'data/repliques.json',
  reves: 'data/reves.json',
  bribes: 'data/histoire/bribes.json',
  arrivee: 'data/arrivee.json',
  jeux: 'data/jeux.json',
  objectifs: 'data/objectifs.json',
  succes: 'data/succes.json',
  boutique: 'data/boutique.json',
  formes: 'data/formes.json',
};

export async function chargerDonnees() {
  const noms = Object.keys(FICHIERS);
  const discussions = lire('data/discussions/index.json')
    .then((index) => Promise.all(index.fichiers.map((f) => lire(`data/discussions/${f}`))));
  const [paquets, ...contenus] = await Promise.all([discussions, ...noms.map((n) => lire(FICHIERS[n]))]);
  donnees.discussions = paquets.flat();
  noms.forEach((n, i) => { donnees[n] = contenus[i]; });
  return donnees;
}

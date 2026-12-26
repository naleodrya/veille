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
};

export async function chargerDonnees() {
  const [index, repliques, reves, bribes, arrivee] = await Promise.all([
    lire('data/discussions/index.json'),
    lire('data/repliques.json'),
    lire('data/reves.json'),
    lire('data/histoire/bribes.json'),
    lire('data/arrivee.json'),
  ]);
  const paquets = await Promise.all(index.fichiers.map((f) => lire(`data/discussions/${f}`)));
  Object.assign(donnees, { discussions: paquets.flat(), repliques, reves, bribes, arrivee });
  return donnees;
}

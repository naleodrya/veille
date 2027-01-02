// Charge les fichiers de textes. Un fichier mal écrit donne un message clair, pas un écran noir.
import * as V from '../core/index.js';

// À la publication, outils/assembler.mjs met ici le nom du fichier qui réunit tous les textes : un seul à ouvrir au lieu de soixante-dix.
const ENSEMBLE = null;
let ensemble = null;

async function lire(chemin) {
  if (ensemble) {
    // « data/discussions/../histoire/x.json » est rangé à « data/histoire/x.json ».
    const range = new URL(chemin, 'http://x/').pathname.slice(1);
    if (!(range in ensemble)) throw new Error(`Le fichier ${range} est introuvable.`);
    return ensemble[range];
  }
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
  variantes: [],
  objectifs: [],
  succes: [],
  boutique: null,
  formes: [],
  histoire: [],   // les chapitres, dans l'ordre
  souvenirs: [],  // tous, avec leur chapitre ; les secrets à la fin
  fins: [],
  causerie: {},    // par catégorie
  trouvailles: [],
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
  fins: 'data/histoire/fins.json',
  trouvailles: 'data/trouvailles.json',
  aide: 'data/aide.json',
  journal: 'data/journal.json',
  loisirs: 'data/loisirs.json',
  presence: 'data/presence.json',
  ecoute: 'data/ecoute.json',
  reflexion: 'data/reflexion.json',
  echanges: 'data/echanges.json',
  lubies: 'data/lubies.json',
  absences: 'data/absences.json',
  surprises: 'data/surprises.json',
  duels: 'data/duels.json',
  temps: 'data/temps.json',
  imprevus: 'data/imprevus.json',
  esquisses: 'data/esquisses.json',
  chantiers: 'data/chantiers.json',
  variantes: 'data/variantes.json',
};
const CHAPITRES = ['chapitre-1', 'chapitre-2', 'chapitre-3', 'chapitre-4', 'chapitre-5', 'secrets'];

export async function chargerDonnees() {
  if (ENSEMBLE) ensemble = await lire(ENSEMBLE);
  const noms = Object.keys(FICHIERS);
  const discussions = lire('data/discussions/index.json')
    .then((index) => Promise.all(index.fichiers.map((f) => lire(`data/discussions/${f}`))));
  const chapitres = Promise.all(CHAPITRES.map((c) => lire(`data/histoire/${c}.json`)));
  const causerie = Promise.all(V.CATEGORIES.map(async ({ cle }) => [cle, await lire(`data/causerie/${cle}.json`)]));
  const rayons = Promise.all(V.RAYONS.map((r) => lire(`data/ecoute/${r}.json`)));
  const [paquets, histoire, paires, themes, ...contenus] = await Promise.all([discussions, chapitres, causerie, rayons, ...noms.map((n) => lire(FICHIERS[n]))]);
  donnees.causerie = Object.fromEntries(paires);
  donnees.discussions = paquets.flat();
  donnees.histoire = histoire;
  donnees.souvenirs = histoire.flatMap((chapitre) => chapitre.souvenirs.map((s) => Object.assign(s, { chapitre, secret: Boolean(chapitre.secret) })));
  noms.forEach((n, i) => { donnees[n] = contenus[i]; });
  donnees.ecoute = V.assemblerEcoute(donnees.ecoute, themes, donnees.reflexion);
  ensemble = null;
  return donnees;
}

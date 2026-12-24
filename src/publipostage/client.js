// Produit un PDF avec le moteur de Publipostage+, chargé au premier usage dans un cadre caché.
import moteur from './moteur.json';

const URL_MOTEUR = `https://envt-chuvac.github.io/astreintes/${moteur.fichier}`;
let chargement = null;

async function telechargerMoteur() {
  let reponse;
  try {
    reponse = await fetch(URL_MOTEUR);
  } catch {
    throw new Error('moteur PDF inaccessible (réseau)');
  }
  if (!reponse.ok) throw new Error(reponse.status === 404 ? 'moteur PDF non trouvé' : `moteur PDF inaccessible (erreur ${reponse.status})`);
  const octets = await reponse.arrayBuffer();
  const condense = new Uint8Array(await crypto.subtle.digest('SHA-384', octets));
  if (`sha384-${btoa(String.fromCharCode(...condense))}` !== moteur.integrity) {
    throw new Error("moteur PDF corrompu ou différent de l'empreinte attendue");
  }
  return new TextDecoder().decode(octets);
}

// Le moteur ne reçoit que la lecture : aucune écriture dans Grist, aucun abonnement au widget hôte.
function gristEnLecture(docApi) {
  const lecture = {
    fetchTable: (table) => docApi.fetchTable(table),
    listTables: () => docApi.listTables(),
    getDocName: () => docApi.getDocName(),
    getAccessToken: () => docApi.getAccessToken({ readOnly: true }),
    applyUserActions: async () => { throw new Error('écriture refusée au moteur PDF'); },
  };
  const rien = () => {};
  return {
    docApi: lecture,
    ready: rien, onRecord: rien, onRecords: rien, onOptions: rien, on: rien,
    getOptions: async () => null, setOption: async () => {}, setOptions: async () => {},
    getOption: async () => null,
    getTable: async () => ({ getTableId: async () => null }),
    getSelectedTableIdSync: () => null,
  };
}

async function installerMoteur() {
  const code = await telechargerMoteur();
  const cadre = document.createElement('iframe');
  cadre.title = 'Moteur PDF';
  cadre.setAttribute('aria-hidden', 'true');
  cadre.tabIndex = -1;
  // Hors écran mais mis en page : le moteur mesure les textes, jamais display:none.
  cadre.style.cssText = 'position:absolute;left:-12000px;top:0;width:1600px;height:1200px;border:0;visibility:hidden';
  try {
    await new Promise((resolve) => {
      cadre.onload = resolve;
      cadre.srcdoc = '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"></head><body></body></html>';
      document.body.appendChild(cadre);
    });
    const fenetre = cadre.contentWindow;
    fenetre.grist = gristEnLecture(window.grist.docApi);
    let erreur = null;
    fenetre.addEventListener('error', (e) => { erreur = erreur || e.message; });
    const script = cadre.contentDocument.createElement('script');
    script.textContent = code;
    cadre.contentDocument.head.appendChild(script);
    if (typeof fenetre.genererPdf !== 'function') throw new Error(`moteur PDF non démarré : ${erreur || 'cause inconnue'}`);
    return fenetre.genererPdf;
  } catch (e) {
    cadre.remove();
    throw e;
  }
}

function chargerMoteur() {
  if (!chargement) {
    chargement = installerMoteur();
    chargement.catch(() => { chargement = null; });   // un nouvel essai reste possible
  }
  return chargement;
}

// Renvoie le nom du fichier téléchargé, ou null si le modèle n'existe pas.
export async function telechargerPdf(gristAPI, nomModele, tableId, ligne, { nom } = {}) {
  const modele = (await gristAPI.getData('Publipostage_Modeles')).find((m) => m.Nom === nomModele && m.Contenu);
  if (!modele) return null;
  const genererPdf = await chargerMoteur();
  const { blob, filename } = await genererPdf(modele, tableId, ligne);
  const fichier = `${(nom || filename || 'document').replace(/[\\/:*?"<>|]+/g, '_').replace(/\.pdf$/i, '')}.pdf`;
  const url = URL.createObjectURL(blob);
  const lien = document.createElement('a');
  lien.href = url;
  lien.download = fichier;
  document.body.appendChild(lien);
  lien.click();
  lien.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return fichier;
}

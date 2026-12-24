// Exécuté dans le cadre caché, après les scripts de Publipostage+ (licence GPL v3, comme eux).
// Expose genererPdf au widget hôte, sans l'éditeur ni aucune écriture dans Grist.
(function () {
  I18n.setLang('fr');

  // Les polices sont dans ce fichier ; pdfmake reste chargé depuis cdnjs, avec l'empreinte écrite dans Publipostage+.
  const chargerDuReseau = ExportCommon.loadScriptOnce;
  ExportCommon.loadScriptOnce = async (lib) => {
    const police = __ppPolices[String(lib.src).split('?')[0]];
    if (police) { police(); return; }
    await chargerDuReseau(lib);
  };

  // Sans interface, personne ne peut accepter le téléchargement d'une image d'un autre site : on refuse avec un message clair.
  ExternalImages.confirmExport = async (html, enTetePied) => {
    const zones = enTetePied ? ['header', 'footer'].flatMap((z) => Object.values(enTetePied[z] || {})) : [];
    for (const fragment of [html, ...zones]) {
      const images = new DOMParser().parseFromString(String(fragment || ''), 'text/html').querySelectorAll('img');
      for (const image of images) {
        const site = image.dataset.source === 'attachment' ? '' : ExternalImages.siteOf(image.getAttribute('src'));
        if (site) throw new Error(`le modèle contient une image hébergée sur ${site} ; insérez-la dans le modèle`);
      }
    }
  };

  const lireJson = (valeur) => {
    if (!valeur || typeof valeur !== 'string') return valeur || null;
    try { return JSON.parse(valeur); } catch { return null; }
  };

  // modele : ligne de Publipostage_Modeles ; ligne : ligne de la table tableId. Renvoie { blob, filename }.
  window.genererPdf = async (modele, tableId, ligne) => {
    const type = modele.TypeModele || 'document';
    if (type !== 'document') throw new Error(`type de modèle non pris en charge : ${type}`);
    await GristAPI.init();               // relit le schéma et les règles de liaison : le modèle a pu changer
    PageLayout.setMarginsMm(lireJson(modele.Margins));
    await ExportEngines.ensure('pdf');
    // Ligne relue par Publipostage+, pour qu'il sache résoudre références et dates ; les valeurs reçues priment (date d'édition).
    const lue = await GristAPI.fetchRowById(tableId, ligne.id);
    if (!lue) throw new Error(`ligne ${ligne.id} introuvable dans ${tableId}`);
    Object.assign(lue, ligne);
    const { blob, filename } = await PdfExport.getNativePdfBlobForRecord(
      modele.Contenu, tableId, lue, modele.NomFichierPDF || modele.Nom,
      lireJson(modele.HeaderFooter), PageLayout.getMarginsPt(), false);
    return { blob, filename };
  };
})();

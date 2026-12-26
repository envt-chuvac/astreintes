import { useState, useEffect } from 'react';
import { utilisateurCourant } from '../commun/utilisateur.js';
import { telechargerPdf } from '../publipostage/client.js';

export const EditionPaiement = ({ gristAPI }) => {
  const [etats, setEtats] = useState([]);
  const [utilisateurs, setUtilisateurs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedEtat, setSelectedEtat] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [currentDate, setCurrentDate] = useState(new Date());
  const itemsPerPage = 10;

  useEffect(() => { loadData(); initializeDefaultDate(); }, []);

  useEffect(() => {
    setCurrentPage(1);
    setSelectedEtat(null);
  }, [selectedMonth, selectedYear]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [etatsData, utilisateursData] = await Promise.all([
        gristAPI.getData('Astreintes_Etats'),
        gristAPI.getData('Utilisateurs')
      ]);
      setEtats(Array.isArray(etatsData) ? etatsData : []);
      const util = utilisateurCourant(utilisateursData);
      setUtilisateurs(util);
    } catch (error) {
      console.error('Erreur chargement données:', error);
      setEtats([]); setUtilisateurs([]);
    } finally { setLoading(false); }
  };

  const initializeDefaultDate = () => {
    const today = new Date();
    const currentMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    setCurrentDate(currentMonth);
    setSelectedYear(currentMonth.getFullYear().toString());
    setSelectedMonth(String(currentMonth.getMonth() + 1).padStart(2, '0'));
  };

  const navigatePrevious = () => {
    const d = new Date(currentDate); d.setMonth(d.getMonth() - 1); setCurrentDate(d);
    setSelectedYear(d.getFullYear().toString());
    setSelectedMonth(String(d.getMonth() + 1).padStart(2, '0'));
  };
  const navigateNext = () => {
    const d = new Date(currentDate); d.setMonth(d.getMonth() + 1); setCurrentDate(d);
    setSelectedYear(d.getFullYear().toString());
    setSelectedMonth(String(d.getMonth() + 1).padStart(2, '0'));
  };
  const goToToday = () => {
    const today = new Date();
    const d = new Date(today.getFullYear(), today.getMonth(), 1);
    setCurrentDate(d);
    setSelectedYear(d.getFullYear().toString());
    setSelectedMonth(String(d.getMonth() + 1).padStart(2, '0'));
  };

  const getMonthName = (monthNumber) => {
    const months = ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
    return months[parseInt(monthNumber) - 1] || '';
  };

  const getFilteredEtats = () => {
    if (!selectedMonth || !selectedYear) return etats;
    const periodFilter = `${selectedYear}-${selectedMonth}`;
    return etats.filter(etat => etat.Periode === periodFilter);
  };

  const isGestionnaire = () => utilisateurs.length > 0 && utilisateurs[0].Gestionnaire === true;

  const formatDate = (timestamp) => {
    if (!timestamp) return '';
    return new Date(timestamp * 1000).toLocaleDateString('fr-FR');
  };

  // Modèle Publipostage+ (Publipostage_Modeles.Nom) du PDF, produit par src/publipostage
  const MODELE_ETAT = 'État de paiement des astreintes';

  // Nom du fichier toujours recalculé localement — ne jamais utiliser etat.Nom_Fichier
  // car il contient la valeur Grist d'avant la mise à jour (avec '?' si première édition)
  const getNomFichier = (etat) => {
    const dateEditionStr = etat.Date_Edition
      ? new Date(etat.Date_Edition * 1000).toISOString().slice(0, 10).replace(/-/g, '')
      : '?';
    return `Astreintes_${etat.Periode || '?'}_${etat.Support || '?'}_v${dateEditionStr}`;
  };

  // Télécharge l'état au format PDF. La date d'édition (Date_Edition) n'est fixée qu'à la première édition : les éditions
  // suivantes réutilisent la date enregistrée (même date dans le document, même nom de fichier) et ne modifient pas la table.
  // À la première édition, la date est passée localement au modèle puis enregistrée une fois le PDF produit : un échec ne
  // marque pas l'état comme édité.
  const handleTelechargerPdf = async () => {
    if (!selectedEtat) { alert('Veuillez sélectionner un état de paiement'); return; }
    setProcessing(true);
    try {
      const premiereEdition = !selectedEtat.Date_Edition;
      const dateEdition = premiereEdition ? Math.floor(Date.now() / 1000) : selectedEtat.Date_Edition;
      const etat = { ...selectedEtat, Date_Edition: dateEdition };
      const fichier = await telechargerPdf(gristAPI, MODELE_ETAT, 'Astreintes_Etats', etat, { nom: getNomFichier(etat) });
      if (!fichier) {
        alert(`Modèle « ${MODELE_ETAT} » introuvable dans la table Publipostage_Modeles.`);
        return;
      }
      if (premiereEdition) {
        await gristAPI.updateRecord('Astreintes_Etats', selectedEtat.id, { Date_Edition: dateEdition });
        await loadData();
      }
      setSelectedEtat(null);
    } catch (error) {
      console.error('Erreur génération PDF:', error);
      alert('Erreur lors de la génération du PDF : ' + error.message);
    } finally { setProcessing(false); }
  };

  const filteredEtats = getFilteredEtats();
  const totalPages = Math.ceil(filteredEtats.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentEtats = filteredEtats.slice(startIndex, startIndex + itemsPerPage);

  const handlePageChange = (page) => { setCurrentPage(page); setSelectedEtat(null); };
  const handleSelectEtat = (etat) => { setSelectedEtat(selectedEtat?.id === etat.id ? null : etat); };

  if (loading) return (
    <div style={{ textAlign: 'center', padding: '50px' }}>
      <div style={{ fontSize: '48px', marginBottom: '20px' }}>📄</div>
      <div>Chargement de l'édition des paiements...</div>
    </div>
  );

  return (
    <div style={{ padding: '2px', maxWidth: '1400px', margin: '0 auto' }}>
      <div style={{ background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)', color: 'white', padding: '2px', borderRadius: '12px', textAlign: 'center', marginBottom: '10px' }}>
        <h1 style={{ fontSize: '1.5rem', marginBottom: '1px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '2px' }}>📄 Edition du paiement</h1>
        <p style={{ fontSize: '1rem', opacity: '0.9', margin: '0' }}>Générer les états de paiement des astreintes</p>
      </div>

      {!isGestionnaire() && (
        <div style={{ background: '#fef3c7', border: '1px solid #f59e0b', borderRadius: '8px', padding: '20px', textAlign: 'center', marginBottom: '20px' }}>
          <div style={{ fontSize: '48px', marginBottom: '15px' }}>🔒</div>
          <div style={{ color: '#92400e', fontSize: '16px', fontWeight: '600' }}>Seuls les gestionnaires peuvent éditer les états de paiement</div>
        </div>
      )}

      {isGestionnaire() && (
        <>
          {/* Navigation mois */}
          <div style={{ display: 'grid', gridTemplateColumns: 'auto 20px 2fr', background: 'white', padding: '10px', borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', marginBottom: '20px' }}>
            <div><h2 style={{ margin: '0 0 15px 0', color: '#1f2937', fontSize: '18px' }}>📅 Sélection du mois</h2></div>
            <div></div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '15px' }}>
              <button onClick={navigatePrevious} style={{ background: '#6b7280', color: 'white', border: 'none', padding: '8px 12px', borderRadius: '6px', cursor: 'pointer' }}>←</button>
              <button onClick={goToToday} style={{ background: '#10b981', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer' }}>Aujourd'hui</button>
              <button onClick={navigateNext} style={{ background: '#6b7280', color: 'white', border: 'none', padding: '8px 12px', borderRadius: '6px', cursor: 'pointer' }}>→</button>
              <h3 style={{ margin: '0 0 0 15px', color: '#1f2937', textTransform: 'capitalize', fontSize: '18px' }}>{getMonthName(selectedMonth)} {selectedYear}</h3>
            </div>
          </div>

          {/* Tableau des états */}
          <div style={{ background: 'white', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', overflow: 'hidden', marginBottom: '10px' }}>
            <div style={{ background: '#f8fafc', padding: '10px', borderBottom: '1px solid #e2e8f0' }}>
              <h2 style={{ margin: '0', color: '#1f2937', fontSize: '20px' }}>📄 États de paiement des astreintes</h2>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
                <thead>
                  <tr style={{ background: '#f1f5f9' }}>
                    <th style={{ padding: '15px 20px', textAlign: 'left', fontWeight: '600', color: '#475569', borderBottom: '2px solid #e2e8f0', width: '50px' }}>Sél.</th>
                    <th style={{ padding: '15px 20px', textAlign: 'left', fontWeight: '600', color: '#475569', borderBottom: '2px solid #e2e8f0' }}>Nom</th>
                    <th style={{ padding: '15px 20px', textAlign: 'left', fontWeight: '600', color: '#475569', borderBottom: '2px solid #e2e8f0' }}>Date création</th>
                    <th style={{ padding: '15px 20px', textAlign: 'left', fontWeight: '600', color: '#475569', borderBottom: '2px solid #e2e8f0' }}>Support</th>
                    <th style={{ padding: '15px 20px', textAlign: 'left', fontWeight: '600', color: '#475569', borderBottom: '2px solid #e2e8f0' }}>Gestionnaire</th>
                    <th style={{ padding: '15px 20px', textAlign: 'left', fontWeight: '600', color: '#475569', borderBottom: '2px solid #e2e8f0' }}>Date édition</th>
                    <th style={{ padding: '15px 20px', textAlign: 'center', fontWeight: '600', color: '#475569', borderBottom: '2px solid #e2e8f0' }}>Nb astreintes</th>
                    <th style={{ padding: '15px 20px', textAlign: 'left', fontWeight: '600', color: '#475569', borderBottom: '2px solid #e2e8f0' }}>Commentaire</th>
                  </tr>
                </thead>
                <tbody>
                  {currentEtats.map((etat, index) => (
                    <tr key={etat.id} onClick={() => handleSelectEtat(etat)} style={{ background: selectedEtat?.id === etat.id ? '#f0f9ff' : (index % 2 === 0 ? 'white' : '#f8fafc'), borderBottom: '1px solid #e2e8f0', cursor: 'pointer' }}>
                      <td style={{ padding: '15px 20px' }}>
                        <input type="radio" checked={selectedEtat?.id === etat.id} onChange={() => handleSelectEtat(etat)} style={{ width: '16px', height: '16px', cursor: 'pointer' }} />
                      </td>
                      <td style={{ padding: '15px 20px', fontWeight: selectedEtat?.id === etat.id ? '600' : 'normal' }}>{etat.Nom}</td>
                      <td style={{ padding: '15px 20px', color: '#64748b' }}>{formatDate(etat.Date_EtatPaiement)}</td>
                      <td style={{ padding: '15px 20px', color: '#64748b' }}>{etat.Support}</td>
                      <td style={{ padding: '15px 20px', color: '#374151' }}>{etat.Gestionnaire}</td>
                      <td style={{ padding: '15px 20px', color: '#64748b' }}>
                        {etat.Date_Edition ? (
                          <span style={{ background: '#d1fae5', color: '#059669', padding: '4px 8px', borderRadius: '4px', fontSize: '12px', fontWeight: '500' }}>{formatDate(etat.Date_Edition)}</span>
                        ) : (
                          <span style={{ color: '#9ca3af', fontStyle: 'italic' }}>Non édité</span>
                        )}
                      </td>
                      <td style={{ padding: '15px 20px', textAlign: 'center', fontWeight: '500' }}>{etat.Nbr_Astreintes || 0}</td>
                      <td style={{ padding: '15px 20px', color: '#374151' }}>{etat.Commentaire}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {totalPages > 1 && (
              <div style={{ padding: '20px', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px' }}>
                <button onClick={() => handlePageChange(Math.max(1, currentPage - 1))} disabled={currentPage === 1} style={{ padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px', background: currentPage === 1 ? '#f9fafb' : 'white', color: currentPage === 1 ? '#9ca3af' : '#374151', cursor: currentPage === 1 ? 'not-allowed' : 'pointer' }}>← Précédent</button>
                <span style={{ color: '#374151' }}>Page {currentPage} sur {totalPages}</span>
                <button onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))} disabled={currentPage === totalPages} style={{ padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px', background: currentPage === totalPages ? '#f9fafb' : 'white', color: currentPage === totalPages ? '#9ca3af' : '#374151', cursor: currentPage === totalPages ? 'not-allowed' : 'pointer' }}>Suivant →</button>
              </div>
            )}
          </div>

          {/* Bouton édition */}
          <div style={{ background: 'white', padding: '10px', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', textAlign: 'center', marginBottom: '20px' }}>
            <button onClick={handleTelechargerPdf} disabled={!selectedEtat || processing} style={{ background: (!selectedEtat || processing) ? '#d1d5db' : 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)', color: (!selectedEtat || processing) ? '#9ca3af' : 'white', border: 'none', padding: '10px 24px', borderRadius: '8px', fontSize: '16px', fontWeight: '600', cursor: (!selectedEtat || processing) ? 'not-allowed' : 'pointer', display: 'inline-flex', alignItems: 'center', gap: '8px', minWidth: '280px', justifyContent: 'center' }}>
              {processing ? <><span>⏳</span><span>Génération du PDF...</span></> : <><span>📥</span><span>Télécharger le fichier PDF</span></>}
            </button>
            {!selectedEtat && <div style={{ marginTop: '6px', color: '#6b7280', fontSize: '14px', fontStyle: 'italic' }}>Sélectionnez un état de paiement pour télécharger son PDF</div>}
            {selectedEtat && <div style={{ marginTop: '6px', background: '#f0f9ff', borderRadius: '6px', padding: '6px', fontSize: '13px', color: '#0369a1' }}>📌 {selectedEtat.Date_Edition ? `Déjà édité le ${formatDate(selectedEtat.Date_Edition)} : le PDF reprend cette date, qui n'est pas modifiée.` : "Première édition : la date d'édition sera enregistrée une fois le PDF produit."}</div>}
          </div>
        </>
      )}

      {/* Statistiques */}
      <div style={{ marginTop: '20px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px' }}>
        {[
          { value: filteredEtats.length, label: 'Total états', color: '#8b5cf6' },
          { value: filteredEtats.filter(e => e.Date_Edition).length, label: 'États édités', color: '#10b981' },
          { value: filteredEtats.filter(e => !e.Date_Edition).length, label: 'États non édités', color: '#f59e0b' }
        ].map(s => (
          <div key={s.label} style={{ background: 'white', padding: '16px', borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', textAlign: 'center' }}>
            <div style={{ fontSize: '24px', color: s.color, fontWeight: 'bold', marginBottom: '4px' }}>{s.value}</div>
            <div style={{ color: '#6b7280', fontSize: '13px' }}>{s.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

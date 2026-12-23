import { Component } from 'react';
import { createRoot } from 'react-dom/client';

// Affiche l'erreur dans l'onglet au lieu d'une page blanche.
class Garde extends Component {
  state = { erreur: null };
  static getDerivedStateFromError(erreur) { return { erreur }; }
  componentDidCatch(erreur) { console.error('Erreur du composant :', erreur); }
  render() {
    if (!this.state.erreur) return this.props.children;
    return (
      <div className="error-container">
        <h3>🚨 Erreur d'affichage</h3>
        <p>{this.state.erreur.message}</p>
      </div>
    );
  }
}

// Contrat avec le chargeur Grist : mount(conteneur, { gristAPI }) renvoie la fonction de démontage.
export const creerMount = (Composant) => (conteneur, { gristAPI }) => {
  const racine = createRoot(conteneur);
  racine.render(<Garde><Composant gristAPI={gristAPI} /></Garde>);
  return () => racine.unmount();
};

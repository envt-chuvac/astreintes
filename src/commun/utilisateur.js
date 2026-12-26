// Lignes de la table Utilisateurs -> tableau d'au plus une ligne : les droits d'affichage de la personne connectée.
// Les règles d'accès ne laissent voir que sa propre ligne à un utilisateur ordinaire. Voir les lignes de
// plusieurs personnes signifie donc : propriétaire ou gestionnaire, qui ont tous les droits sur les astreintes.
// Ceci ne règle que l'affichage : les données restent protégées par les règles d'accès Grist.
export const utilisateurCourant = (lignes) => {
  if (!Array.isArray(lignes) || lignes.length === 0) return [];
  const emails = new Set(lignes.map((l) => String(l.Email ?? '').trim().toLowerCase()));
  if (lignes.length === 1 || emails.size === 1) return [lignes[0]];
  return [{ Responsable: true, Gestionnaire: true, ServiceClinique: '' }];
};

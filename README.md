# Astreintes - modules des widgets Grist

Composants React du document Grist « Astreintes & Interventions » (ENVT - CHUVAC), compilés et publiés sur
GitHub Pages. Le dépôt est public : n'y déposer ni donnée, ni nom de personne, ni clé d'API.

| Dossier | Rôle |
|---|---|
| `src/planning/` | Composant « Planning des astreintes » |
| `src/suivi/` | Composant « Suivi des astreintes » |
| `src/consultation/` | Composant « Consultation des astreintes » |
| `src/commun/` | Montage React commun à tous les modules |
| `grist/` | Code HTML du chargeur, à coller dans le Custom widget builder |
| `site/vX.Y.Z/` | Versions publiées, jamais modifiées |
| `tests/` | Tests avec une fausse API Grist |

## Contrat d'un module

`mount(conteneur, { gristAPI })` affiche le composant et renvoie sa fonction de démontage.
Les données passent par la session Grist de l'utilisateur : les règles d'accès du document s'appliquent.

## Fonctionnement dans Grist

La table `Templates` définit les onglets. Si `component_url` est renseignée, le chargeur importe le module ;
s'il est indisponible, ou si la colonne est vide, il exécute `component_code`.
Seules les URL commençant par `https://envt-chuvac.github.io/astreintes/` sont acceptées.

| Environnement | URL (`planning.js`, `suivi.js` ou `consultation.js`) |
|---|---|
| Test (dernier état de `main`) | `https://envt-chuvac.github.io/astreintes/dev/planning.js` |
| Version figée | `https://envt-chuvac.github.io/astreintes/v1.1.1/planning.js` |

`v1.0.0` ne contient que `consultation.js`.

## Publier une version

1. Modifier `src/`, pousser sur `main`, tester avec l'URL `dev`.
2. Augmenter `version` dans `package.json`, lancer `npm run release`, commiter `site/vX.Y.Z/`.
3. Mettre la nouvelle URL dans `Templates.component_url`. Retour arrière : remettre l'ancienne.

## Première mise en place

*Settings → Pages → Build and deployment → Source* : **GitHub Actions**.

# Astreintes - modules des widgets Grist

Composants React du document Grist « Astreintes & Interventions » (ENVT - CHUVAC), compilés et publiés sur
GitHub Pages. Le dépôt est public : n'y déposer ni donnée, ni nom de personne, ni clé d'API.

| Dossier | Rôle |
|---|---|
| `src/planning/` | Composant « Planning des astreintes » |
| `src/suivi/` | Composant « Suivi des astreintes » |
| `src/consultation/` | Composant « Consultation des astreintes » |
| `src/paiement/` | Composant « Paiement des astreintes » |
| `src/edition/` | Composant « Édition des paiements » |
| `src/publipostage/` | Appel du moteur PDF de Publipostage+ |
| `src/commun/` | Montage React commun à tous les modules |
| `grist/` | Code HTML des deux chargeurs, à coller dans le Custom widget builder |
| `site/publipostage/` | Moteur PDF construit depuis le fork, versions figées (GPL v3) |
| `site/vX.Y.Z/` | Versions publiées, jamais modifiées |
| `tests/` | Tests avec une fausse API Grist |

## Contrat d'un module

`mount(conteneur, { gristAPI })` affiche le composant et renvoie sa fonction de démontage.
Les données passent par la session Grist de l'utilisateur : les règles d'accès du document s'appliquent.

## Fonctionnement dans Grist

La table `Templates` (`Templates_2` pour le widget « Paiement des astreintes ») définit les onglets. Si `component_url` est renseignée, le chargeur importe le module ;
si la colonne est vide, il exécute `component_code`. Si le module est indisponible ou refusé, il exécute aussi
`component_code`, en affichant un bandeau « version de secours »
avec la cause : fichier non trouvé, inaccessible, corrompu, empreinte absente ou adresse non autorisée.
Seules les URL commençant par `https://envt-chuvac.github.io/astreintes/` sont acceptées.

| Environnement | URL (`planning`, `suivi`, `consultation`, `paiement` ou `edition`) |
|---|---|
| Test (dernier état de `main`) | `https://envt-chuvac.github.io/astreintes/dev/planning.js` |
| Version figée | `https://envt-chuvac.github.io/astreintes/v1.2.0/planning.js` |

`v1.0.0` ne contient que `consultation.js`.

## Contrôle d'intégrité

`Templates.component_integrity` contient l'empreinte SHA-384 du fichier attendu. Le chargeur refuse un module dont
l'empreinte diffère, est absente ou mal écrite. Seules les URL `/dev/` en sont dispensées. L'empreinte de référence
reste dans Grist : ne pas la lire depuis ce dépôt au moment de l'exécution. Pour contrôler un fichier en ligne :

```bash
curl -s https://envt-chuvac.github.io/astreintes/v1.1.1/suivi.js | openssl dgst -sha384 -binary | openssl base64 -A
```

## Moteur PDF (Publipostage+)

`edition.js` produit les PDF avec le code de Publipostage+, exécuté sans l'éditeur dans un cadre caché, en lecture seule.
Le moteur est construit depuis `envt-chuvac/Publipostage-Plus` à un commit précis, noté dans `src/publipostage/moteur.json`
avec son empreinte ; `edition.js` refuse tout autre fichier. Seuls les modèles de type « document » sont pris en charge.

Après une synchronisation du fork, l'éditeur de modèles change aussitôt, pas le moteur. Pour les réaligner :

```bash
npm run publipostage -- <commit du fork>
```

puis comparer un PDF avant et après, et publier une nouvelle version. Ne pas supprimer les anciens dossiers de
`site/publipostage/` : les versions déjà publiées d'`edition.js` les utilisent.

Le dossier `site/publipostage/` est sous licence GNU GPL v3 (Copyright (C) 2026 Grist Factory), avec `LICENSE` et `NOTICE`.

## Chargeurs

Ne modifier que `grist/chargeur-gestion-astreintes.html`, puis lancer `npm run chargeurs` : le chargeur du paiement en est déduit.

## Table unique « Composants » (chargeurs v4, en préparation)

Les chargeurs de `grist/composants/` remplacent `Templates` et `Templates_2` par trois éléments dans Grist :

| Élément | Rôle |
|---|---|
| `Composants` | Un composant par ligne : `Widget_parent`, `Fichier`, `Acces`, `Version_forcee` ; adresse et empreinte en formules |
| `Composants_Versions` | Une version par ligne : coller dans `Empreintes` le bloc affiché par `npm run release` |
| `Parametres.Version_active` | La version utilisée par tous les composants |

Pour réafficher le bloc d'une version publiée : `npm run empreintes -- 1.2.0`. Ces chargeurs n'exécutent plus de code
stocké dans Grist : le retour arrière consiste à choisir une version précédente. Ne modifier que
`grist/composants/modele.html`, puis lancer `npm run chargeurs`.

## Publier une version

1. Modifier `src/`, pousser sur `main`, tester avec l'URL `dev`.
2. Augmenter `version` dans `package.json`, lancer `npm run release`, commiter `site/vX.Y.Z/`.
   La commande affiche l'empreinte de chaque module.
3. Mettre à jour ensemble `Templates.component_url` et `Templates.component_integrity`.
   Retour arrière : remettre les deux anciennes valeurs.

## Première mise en place

*Settings → Pages → Build and deployment → Source* : **GitHub Actions**.

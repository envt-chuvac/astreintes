// Déduit le chargeur du widget « Paiement des astreintes » de celui de « Gestion des astreintes » : un seul code à maintenir.
import { readFileSync, writeFileSync } from 'node:fs';

let html = readFileSync('grist/chargeur-gestion-astreintes.html', 'utf8');
const remplacer = (avant, apres, nombre) => {
  const trouves = html.split(avant).length - 1;
  if (trouves !== nombre) throw new Error(`« ${avant} » : ${trouves} occurrence(s), ${nombre} attendue(s)`);
  html = html.replaceAll(avant, apres);
};
remplacer('            Gestion des astreintes\n', '            Paiement des astreintes\n', 1);
remplacer("getData('Templates')", "getData('Templates_2')", 2);
remplacer("presets: ['react'],\n                        plugins: ['proposal-class-properties']", "presets: [['react', { runtime: 'classic' }]]", 2);
remplacer('Templates.component_', 'Templates_2.component_', 2);
writeFileSync('grist/chargeur-paiement-astreintes.html', html);
console.log('grist/chargeur-paiement-astreintes.html généré');

// Chargeurs v4 (table unique Composants) : un seul modèle, un nom de widget différent.
const modele = readFileSync('grist/composants/modele.html', 'utf8');
for (const [fichier, widget, titre] of [
  ['chargeur-gestion-astreintes', 'Gestion astreintes', 'Gestion des astreintes'],
  ['chargeur-paiement-astreintes', 'Paiement astreintes', 'Paiement des astreintes'],
]) {
  writeFileSync(`grist/composants/${fichier}-v4.html`, modele.replaceAll('__WIDGET__', widget).replaceAll('__TITRE__', titre));
  console.log(`grist/composants/${fichier}-v4.html généré`);
}

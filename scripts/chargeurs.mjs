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

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<div id="c"></div>');
globalThis.window = dom.window;
globalThis.document = dom.window.document;

const { mount, version } = await import('../site/dev/consultation.js');
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

const maintenant = new Date();
const midiUTC = Date.UTC(maintenant.getFullYear(), maintenant.getMonth(), 15, 12) / 1000;
const tables = {
  Astreintes: [{ id: 1, Date: midiUTC, Type: '🌙 Nuit', TypeAstreinte: 1, Rem_Clinicien: 1, ServiceClinique: 'Service A' }],
  TypesAstreintes: [{ id: 1, TypeAstreinte: 'Chirurgie' }],
  Personnels: [{ id: 1, Clinicien: 'Clinicien Test' }],
  Utilisateurs: [],
  ServicesCliniques: [],
};

test('monte le composant, lit uniquement les tables attendues, puis se démonte', async () => {
  const lues = [];
  const conteneur = document.getElementById('c');
  const demonter = mount(conteneur, { gristAPI: { getData: async (t) => { lues.push(t); return tables[t]; } } });
  await attendre(100);
  assert.match(version, /^\d+\.\d+\.\d+/);
  assert.deepEqual(lues.sort(), Object.keys(tables).sort());
  assert.match(conteneur.textContent, /Consultation des astreintes/);
  assert.match(conteneur.textContent, /🌙 Chirurgie/);
  demonter();
  await attendre(20);
  assert.equal(conteneur.innerHTML, '');
});

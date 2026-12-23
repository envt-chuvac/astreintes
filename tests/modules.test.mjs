import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<div id="c"></div>');
globalThis.window = dom.window;
globalThis.document = dom.window.document;

const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const maintenant = new Date();
const le15 = Date.UTC(maintenant.getFullYear(), maintenant.getMonth(), 15, 12) / 1000;

const tables = {
  Astreintes: [{ id: 1, Date: le15, Type: '🌙 Nuit', TypeAstreinte: 1, Clinicien: 1, Rem_Clinicien: 1, ServiceClinique: 'Service A' }],
  TypesAstreintes: [{ id: 1, TypeAstreinte: 'Chirurgie', ServiceClinique: 1, Cliniciens: ['L', 1] }],
  Personnels: [{ id: 1, Clinicien: 'Clinicien Test', ServiceClinique: 1 }],
  Utilisateurs: [{ id: 1, Responsable: true, ServiceClinique: ['L', 'Service A'] }],
  ServicesCliniques: [{ id: 1, NomService: 'Service A', Samedi: 'Fermé' }],
  JoursSemaine: [],
  JoursFeries: [],
};
const communes = ['Astreintes', 'Personnels', 'ServicesCliniques', 'TypesAstreintes', 'Utilisateurs'];

const cas = [
  ['consultation', /Consultation des astreintes/, communes],
  ['suivi', /Suivi des astreintes/, communes],
  ['planning', /Planning des astreintes/, [...communes, 'JoursFeries', 'JoursSemaine']],
];

for (const [nom, titre, attendues] of cas) {
  test(`${nom} : s'affiche, lit les tables attendues, n'écrit rien, se démonte`, async () => {
    const { mount, version } = await import(`../site/dev/${nom}.js`);
    const lues = [];
    const interdit = async () => { throw new Error('écriture inattendue au chargement'); };
    const conteneur = document.getElementById('c');
    const demonter = mount(conteneur, {
      gristAPI: {
        getData: async (t) => { lues.push(t); return tables[t]; },
        addRecord: interdit, updateRecord: interdit, deleteRecord: interdit,
      },
    });
    await attendre(100);
    assert.match(version, /^\d+\.\d+\.\d+/);
    assert.deepEqual(lues.sort(), [...attendues].sort());
    assert.match(conteneur.textContent, titre);
    assert.match(conteneur.textContent, /🌙 Chirurgie/);
    demonter();
    await attendre(20);
    assert.equal(conteneur.innerHTML, '');
  });
}

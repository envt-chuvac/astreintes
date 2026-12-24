import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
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
  Utilisateurs: [{ id: 1, Responsable: true, Gestionnaire: true, ServiceClinique: ['L', 'Service A'] }],
  ServicesCliniques: [{ id: 1, NomService: 'Service A', Samedi: 'Fermé' }],
  JoursSemaine: [],
  JoursFeries: [],
  Gestionnaires: [],
  Astreintes_Etats: [],
};
const communes = ['Astreintes', 'Personnels', 'ServicesCliniques', 'TypesAstreintes', 'Utilisateurs'];

const cas = [
  ['paiement', /paiement/i, ['Astreintes', 'Gestionnaires', 'Utilisateurs'], /Aujourd'hui/],
  ['edition', /paiement/i, ['Astreintes_Etats', 'Utilisateurs'], /Aujourd'hui/],
  ['consultation', /Consultation des astreintes/, communes],
  ['suivi', /Suivi des astreintes/, communes],
  ['planning', /Planning des astreintes/, [...communes, 'JoursFeries', 'JoursSemaine']],
];

for (const [nom, titre, attendues, contenu = /🌙 Chirurgie/] of cas) {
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
    assert.match(conteneur.textContent, contenu);
    demonter();
    await attendre(20);
    assert.equal(conteneur.innerHTML, '');
  });
}

test('suivi : la confirmation affiche le service en gras, sans balise en clair', async () => {
  const { mount } = await import('../site/dev/suivi.js');
  const moisPasse = Date.UTC(maintenant.getFullYear(), maintenant.getMonth() - 1, 15, 12) / 1000;
  const donnees = { ...tables, Astreintes: [{ ...tables.Astreintes[0], Date: moisPasse }] };
  const conteneur = document.getElementById('c');
  const demonter = mount(conteneur, { gristAPI: { getData: async (t) => donnees[t] } });
  const cliquer = async (texte) => {
    [...conteneur.querySelectorAll('button')].find((b) => b.textContent.includes(texte)).click();
    await attendre(50);
  };
  await attendre(100);
  await cliquer('←');
  await cliquer('Valider le mois');
  assert.match(conteneur.textContent, /validation des astreintes de Service A du mois de /);
  assert.doesNotMatch(conteneur.textContent, /<strong>/);
  assert.ok([...conteneur.querySelectorAll('strong')].some((e) => e.textContent === 'Service A'));
  demonter();
});

test('moteur PDF : le fichier publié correspond à l\'empreinte inscrite dans le module', () => {
  const { fichier, integrity, commit } = JSON.parse(readFileSync('src/publipostage/moteur.json', 'utf8'));
  const code = readFileSync(`site/${fichier}`);
  assert.equal(`sha384-${createHash('sha384').update(code).digest('base64')}`, integrity);
  assert.ok(code.includes(commit));
});

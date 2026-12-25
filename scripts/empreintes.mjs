// node scripts/empreintes.mjs 1.2.0  -> bloc à coller dans Versions_composants.Empreintes
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function afficherEmpreintes(version) {
  const dossier = `site/v${version}`;
  const bloc = { version };
  for (const fichier of readdirSync(dossier).filter((f) => f.endsWith('.js')).sort()) {
    bloc[fichier.replace(/\.js$/, '')] = `sha384-${createHash('sha384').update(readFileSync(`${dossier}/${fichier}`)).digest('base64')}`;
  }
  console.log('À coller dans une nouvelle ligne de Versions_composants, colonne Empreintes :\n');
  console.log(JSON.stringify(bloc, null, 1));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) afficherEmpreintes(process.argv[2]);

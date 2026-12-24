// node scripts/build.mjs dev      -> site/dev/        (reconstruit à chaque publication)
// node scripts/build.mjs release  -> site/vX.Y.Z/     (figé, à commiter)
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const mode = process.argv[2] ?? 'dev';
const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
const dossier = mode === 'release' ? `site/v${version}` : 'site/dev';

if (mode === 'release' && existsSync(dossier)) {
  console.error(`${dossier} existe déjà : augmentez "version" dans package.json.`);
  process.exit(1);
}

await build({
  entryPoints: {
    planning: 'src/planning/index.jsx',
    suivi: 'src/suivi/index.jsx',
    consultation: 'src/consultation/index.jsx',
    paiement: 'src/paiement/index.jsx',
    edition: 'src/edition/index.jsx',
  },
  outdir: dossier,
  bundle: true,
  format: 'esm',
  minify: true,
  jsx: 'automatic',
  target: 'es2020',
  charset: 'utf8',
  legalComments: 'none',
  define: {
    'process.env.NODE_ENV': '"production"',
    __VERSION__: JSON.stringify(mode === 'release' ? version : `${version}-dev`),
  },
});
console.log(`Modules générés dans ${dossier}/`);

if (mode === 'release') {
  console.log('\nÀ reporter dans component_integrity (Templates, ou Templates_2 pour paiement et edition) :');
  for (const fichier of readdirSync(dossier)) {
    const empreinte = createHash('sha384').update(readFileSync(`${dossier}/${fichier}`)).digest('base64');
    console.log(`${fichier}  sha384-${empreinte}`);
  }
}

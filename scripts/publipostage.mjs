// node scripts/publipostage.mjs <commit> [révision]
// Construit le moteur PDF depuis le fork envt-chuvac/Publipostage-Plus, à un commit précis (licence GPL v3).
// Résultat : site/publipostage/v<version>-r<révision>/, figé et à commiter, et src/publipostage/moteur.json.
import { transform } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const DEPOT = 'https://github.com/envt-chuvac/Publipostage-Plus';
const [commit, revision = '1'] = process.argv.slice(2);
if (!/^[0-9a-f]{40}$/.test(commit ?? '')) {
  console.error('Usage : node scripts/publipostage.mjs <commit complet, 40 caractères> [révision]');
  process.exit(1);
}

const source = mkdtempSync(join(tmpdir(), 'publipostage-'));
const git = (...args) => execFileSync('git', ['-C', source, ...args], { stdio: ['ignore', 'pipe', 'inherit'] });
git('init', '-q');
git('fetch', '-q', '--depth', '1', DEPOT, commit);
git('checkout', '-q', 'FETCH_HEAD');
const lire = (fichier) => readFileSync(join(source, fichier), 'utf8');

const version = /PP_VERSION = '([^']+)'/.exec(lire('js/version.js'))[1];
const chemin = `publipostage/v${version}-r${revision}`;
const dossier = `site/${chemin}`;
if (existsSync(dossier)) {
  console.error(`${dossier} existe déjà : passez une révision supérieure.`);
  process.exit(1);
}

const page = lire('index.html');
const minifier = async (code, loader) => (await transform(code, { loader, minify: true, charset: 'utf8', target: 'es2020', legalComments: 'none' })).code.trim();

// Les scripts de la page, dans leur ordre, sans le démarrage de l'éditeur (main.js) ni les autres exports que le PDF.
const scripts = [...page.matchAll(/<script\b([^>]*)\bsrc="(js\/[^"?]+)[^"]*"/g)]
  .filter(([, attributs, fichier]) => fichier !== 'js/main.js' && (!attributs.includes('data-engine') || attributs.includes('data-engine="pdf"')))
  .map(([, , fichier]) => fichier);
const polices = [...lire('js/pdf-export.js').matchAll(/src: '(js\/pdf-fonts[^'?]*)/g)].map((m) => m[1]);
const styles = [...page.matchAll(/<link rel="stylesheet" href="(css\/[^"?]+)/g)].map((m) => m[1]);
if (!scripts.includes('js/pdf-export.js') || !scripts.includes('js/reader-mode.js') || polices.length === 0 || styles.length === 0) {
  throw new Error("La structure d'index.html a changé : adapter scripts/publipostage.mjs");
}

const css = (await Promise.all(styles.map((f) => minifier(lire(f), 'css')))).join('\n');
const corps = /<body[^>]*>([\s\S]*)<\/body>/.exec(page)[1]
  .replace(/<script\b[\s\S]*?<\/script>/g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/<img\b[^>]*>/g, '').replace(/>\s+</g, '> <').trim();

const morceaux = [
  `/* Moteur PDF de Publipostage+ ${version} (Copyright (C) 2026 Grist Factory), licence GNU GPL v3.`
    + `\n   Source : ${DEPOT}/tree/${commit} ; assemblage : https://github.com/envt-chuvac/astreintes (scripts/publipostage.mjs). */`,
  `document.head.appendChild(document.createElement('style')).textContent = ${JSON.stringify(css)};`,
  `document.body.innerHTML = ${JSON.stringify(corps)};`,
  ...await Promise.all(scripts.map((f) => minifier(lire(f), 'js'))),
  'const __ppPolices = {',
  ...(await Promise.all(polices.map(async (f) => `${JSON.stringify(f)}: function () { ${await minifier(lire(f), 'js')} },`))),
  '};',
  // Le moteur PDF est déjà là : rien à charger à la demande.
  'ExportEngines.ensure = async () => {};',
  await minifier(readFileSync('src/publipostage/adaptateur.js', 'utf8'), 'js'),
];
const code = morceaux.join('\n');

mkdirSync(dossier, { recursive: true });
writeFileSync(`${dossier}/moteur.js`, code);
copyFileSync(join(source, 'LICENSE'), `${dossier}/LICENSE`);
copyFileSync(join(source, 'NOTICE'), `${dossier}/NOTICE`);
const integrity = `sha384-${createHash('sha384').update(code).digest('base64')}`;
writeFileSync('src/publipostage/moteur.json', `${JSON.stringify({ version, commit, fichier: `${chemin}/moteur.js`, integrity }, null, 2)}\n`);
rmSync(source, { recursive: true, force: true });
console.log(`${dossier}/moteur.js : ${(Buffer.byteLength(code) / 1e6).toFixed(1)} Mo, ${scripts.length} scripts, ${integrity}`);

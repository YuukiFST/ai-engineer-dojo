// Keeps the file list and the version in sw.js equal to what is on disk. The version is a hash
// of the files, so any edit gives installed apps a new version to download.
// Run: npm run offline (rewrites sw.js); npm run check (fails when it is stale)
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const ROOT = new URL('../', import.meta.url);
const SW = new URL('sw.js', ROOT);
const APP_DIRS = ['css', 'fonts', 'js', 'js/questions', 'js/study', 'js/views', 'js/views/labs'];
const SINGLE_FILES = ['manifest.webmanifest', 'icons/favicon-48.png', 'icons/icon-192.png', 'icons/mascot.webp'];
// The state catalog is a development page; the license is not loaded.
const NOT_LOADED = new Set(['css/catalog.css', 'fonts/OFL.txt', 'js/catalog.js']);
const BINARY = /\.(png|webp|woff2)$/;

const inDirs = APP_DIRS.flatMap((dir) => readdirSync(new URL(dir, ROOT), { withFileTypes: true })
  .filter((item) => item.isFile())
  .map((item) => `${dir}/${item.name}`));
const files = ['./', ...[...inDirs, ...SINGLE_FILES].filter((path) => !NOT_LOADED.has(path)).sort()];

// Line endings differ between a Windows checkout and CI; the version must not.
function contentOf(path) {
  const url = new URL(path === './' ? 'index.html' : path, ROOT);
  return BINARY.test(path) ? readFileSync(url) : readFileSync(url, 'utf8').replaceAll('\r\n', '\n');
}

const hash = createHash('sha256');
for (const path of files) hash.update(path).update(contentOf(path));
const version = hash.digest('hex').slice(0, 12);

const current = readFileSync(SW, 'utf8').replaceAll('\r\n', '\n');
const updated = current
  .replace(/const VERSION = '[^']*';/, `const VERSION = '${version}';`)
  .replace(/const APP_FILES = \[[^\]]*\];/, `const APP_FILES = [\n${files.map((path) => `  '${path}',\n`).join('')}];`);

if (process.argv.includes('--write')) {
  writeFileSync(SW, updated);
  console.log(`sw.js: versão ${version}, ${files.length} arquivos offline`);
} else if (updated !== current) {
  console.error('sw.js está desatualizado: rode "npm run offline" e inclua o sw.js no commit');
  process.exit(1);
} else {
  console.log(`OK: ${files.length} arquivos disponíveis offline, versão ${version}`);
}

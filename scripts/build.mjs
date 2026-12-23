// Checks the game against the portal rules, then packs dist/batik-fold.zip for upload.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const PARTS = ['index.html', 'playgama-bridge-config.json', 'css', 'src', 'audio', 'fonts', 'vendor'];
const OUT = 'dist/batik-fold.zip';
const MB = 1024 * 1024;

const walk = (path) => (statSync(path).isDirectory()
  ? readdirSync(path).filter((name) => !name.startsWith('.')).flatMap((name) => walk(join(path, name)))
  : [path]);
const files = PARTS.flatMap(walk);
const problems = [];

for (const file of files) {
  if (!/^[A-Za-z0-9_./-]+$/.test(file)) problems.push(`${file}: use Latin letters only`);
  if (statSync(file).size > 5 * MB) problems.push(`${file}: too large`);
  if (file.startsWith('vendor/') || !/\.(js|css|html)$/.test(file)) continue;
  const text = readFileSync(file, 'utf8');
  if (/(https?:)?\/\/[a-z0-9-]+\.[a-z]/i.test(text.replaceAll('http://www.w3.org/2000/svg', ''))) problems.push(`${file}: refers to another website`);
  if (/localStorage|sessionStorage|indexedDB|document\.cookie/.test(text)) problems.push(`${file}: saves outside the SDK`);
  if (/visibilitychange|console\.|debugger/.test(text)) problems.push(`${file}: leftover or forbidden API`);
}
JSON.parse(readFileSync('playgama-bridge-config.json', 'utf8'));
const total = files.reduce((sum, file) => sum + statSync(file).size, 0);
if (total > 30 * MB) problems.push('more than 30 MB in total');
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}

mkdirSync('dist', { recursive: true });
rmSync(OUT, { force: true });
execFileSync('zip', ['-q', '-X', '-9', OUT, ...files]);
console.log(`${OUT}: ${files.length} files, ${(total / MB).toFixed(2)} MB, zipped ${(statSync(OUT).size / MB).toFixed(2)} MB`);

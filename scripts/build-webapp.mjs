import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = path.join(root, 'webapp');
const distDir = path.join(root, 'dist');

fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distDir, { recursive: true });

for (const name of ['index.html', 'styles.css', 'app.js']) {
  const src = path.join(srcDir, name);
  const dst = path.join(distDir, name);
  fs.copyFileSync(src, dst);
}

console.log(`Built Mini App static bundle in ${distDir}`);

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = path.join(root, 'webapp');
const distDir = path.join(root, 'dist');

fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distDir, { recursive: true });

for (const name of fs.readdirSync(srcDir)) {
  const src = path.join(srcDir, name);
  const dst = path.join(distDir, name);
  if (fs.statSync(src).isFile()) {
    fs.copyFileSync(src, dst);
  }
}

// Disable Jekyll processing for GitHub Pages and static servers
fs.writeFileSync(path.join(distDir, '.nojekyll'), '', 'utf8');
fs.writeFileSync(path.join(root, '.nojekyll'), '', 'utf8');

// Emit root index.html for GitHub Pages (main / root), loading assets from ./dist/
const rawIndex = fs.readFileSync(path.join(srcDir, 'index.html'), 'utf8');
const ghPagesIndex = rawIndex
  .replace(/href="\.\/(styles\.css|icon\.svg|bot-avatar\.jpg|manifest\.webmanifest)"/g, 'href="./dist/$1"')
  .replace(/content="\.\/(bot-avatar\.jpg)"/g, 'content="./dist/$1"')
  .replace(/src="\.\/(app\.js|icon\.svg|bot-avatar\.jpg)"/g, 'src="./dist/$1"');
fs.writeFileSync(path.join(root, 'index.html'), ghPagesIndex, 'utf8');

const avatarPath = path.join(srcDir, 'bot-avatar.jpg');
if (fs.existsSync(avatarPath)) {
  const b64 = fs.readFileSync(avatarPath).toString('base64');
  const mod = [
    '// Auto-generated from webapp/bot-avatar.jpg by scripts/build-webapp.mjs',
    `const AVATAR_BASE64 = '${b64}';`,
    '',
    'const B64_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";',
    '',
    'export function getAvatarBytes() {',
    '  const clean = AVATAR_BASE64.replace(/=+$/, "");',
    '  const len = Math.floor((clean.length * 3) / 4);',
    '  const out = new Uint8Array(len);',
    '  let p = 0;',
    '  for (let i = 0; i < clean.length; i += 4) {',
    '    const c0 = B64_CHARS.indexOf(clean[i]);',
    '    const c1 = B64_CHARS.indexOf(clean[i + 1]);',
    '    const c2 = i + 2 < clean.length ? B64_CHARS.indexOf(clean[i + 2]) : 0;',
    '    const c3 = i + 3 < clean.length ? B64_CHARS.indexOf(clean[i + 3]) : 0;',
    '    const n = (c0 << 18) | (c1 << 12) | (c2 << 6) | c3;',
    '    if (p < len) out[p++] = (n >> 16) & 0xff;',
    '    if (p < len) out[p++] = (n >> 8) & 0xff;',
    '    if (p < len) out[p++] = n & 0xff;',
    '  }',
    '  return out;',
    '}',
    '',
  ].join('\n');
  fs.writeFileSync(path.join(root, 'tgcloud', 'lib', 'avatarData.js'), mod, 'utf8');
}

console.log(`Built Mini App static bundle in ${distDir}`);

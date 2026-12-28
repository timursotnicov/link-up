#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
# Публикуем только локальные ресурсы игры из index.html.
OUT="${1:-dist}"
export OUT
node <<'JS'
const fs = require('node:fs');
const path = require('node:path');
const out = process.env.OUT || 'dist';
if (!out || out === '.' || out === '/') throw Error('Bad output dir: ' + out);
const html = fs.readFileSync('index.html', 'utf8');
const files = new Set(['index.html', '_headers']);
for (const [, p] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
  if (/^https:\/\//.test(p)) continue;
  if (!/^(?:(?:clients|en)\/)?[\w-]+\.(?:css|js)$/.test(p)) throw Error(p);
  const st = fs.statSync(p);
  if (st.size >= 25 * 1024 * 1024) throw Error('Too large for Cloudflare Pages: ' + p);
  files.add(p);
}
if (!files.has('app.js')) throw Error('Missing app.js');
fs.rmSync(out, { recursive: true, force: true });
for (const p of files) {
  const dst = path.join(out, p);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(p, dst);
}
console.log(files.size + ' files in ' + out);
JS

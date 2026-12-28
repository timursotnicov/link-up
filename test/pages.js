/* Проверка сборки для Cloudflare Pages: только ресурсы игры, без служебных файлов.
   node test/pages.js */
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const root = path.join(__dirname, '..');
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'linkup-pages-'));
const LIMIT = 25 * 1024 * 1024;

try {
  execFileSync('sh', ['build/pages.sh', tmpDir], { cwd: root, encoding: 'utf8' });

  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const expected = new Set(['index.html', '_headers', 'app.js']);
  for (const [, p] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    if (/^https:\/\//.test(p)) continue;
    expected.add(p);
  }

  for (const p of expected) {
    const fp = path.join(tmpDir, p);
    assert.ok(fs.existsSync(fp), `missing in output: ${p}`);
    assert.ok(fs.statSync(fp).size < LIMIT, `exceeds 25 MiB: ${p}`);
  }

  const forbidden = ['AGENTS.md', 'SPEC.md', 'package.json', 'check.js', 'test', 'notes', '.git'];
  for (const f of forbidden) {
    assert.ok(!fs.existsSync(path.join(tmpDir, f)), `should not be published: ${f}`);
  }

  const headers = fs.readFileSync(path.join(tmpDir, '_headers'), 'utf8');
  for (const line of [
    'X-Content-Type-Options: nosniff',
    'Referrer-Policy: strict-origin-when-cross-origin',
    'Cache-Control: public, max-age=0, must-revalidate',
  ]) {
    assert.ok(headers.includes(line), `missing header: ${line}`);
  }

  console.log(`OK pages (${expected.size} files)`);
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}

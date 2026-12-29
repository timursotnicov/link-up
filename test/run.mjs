/* Все проверки одной командой, сервер поднимается сам.
   npm test            быстрые, без браузера
   npm run test:ui     браузерные; часть: npm run test:ui -- lessons touch
   npm run test:all    всё. JOBS=4 сколько сразу */
import { spawn } from 'child_process'; import fs from 'fs'; import os from 'os'; import path from 'path'; import { createRequire } from 'module'; import { fileURLToPath } from 'url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), [mode = 'fast', ...only] = process.argv.slice(2); process.chdir(root);
const N = ['check-resume', 'check-cards', 'check-lessons', 'check-project', 'extract check', ...['ios', 'os', 'l2', 'l3', 's2', 'cap', 'help', 'ssh', 'today', 'themes', 'calc-math', 'pages'].map(t => 'test/' + t)];
const U = ['scroll', 'cloud', 'progress', 'soft', 'live', 'grow', 'phantom', 'addr', 'touch', 'en', 'lessons', 'lessons2', 'project', 'stage0', 'plan', 'media', 'note', 'sync', 'desktop', 'desk2', 'cap', 'calc', 'addr6', 'today', 'wlc', 'ssh', 'themes', 'export'];
const jobs = [], add = (name, file, args = [], env = {}) => jobs.push({ name, file, args, env });
if (mode !== 'ui') add('test/cloud-api', 'test/cloud-api.mjs');
if (mode !== 'ui') for (const c of N) { const [f, ...a] = c.split(' '); add(c, f + '.js', a); }
if (mode !== 'ui') for (const f of fs.readdirSync('clients').filter(f => f.endsWith('.js'))) {
  const id = path.basename(f, '.js');
  add('check/' + id, 'check.js', [id]);
}
if (only.includes('webkit')) add('ui/webkit', 'test/webkit.mjs');
if (mode !== 'fast') {
  for (const t of U) add('ui/' + t, `test/${t}.mjs`);
  for (const t of ['scroll', 'cloud', 'progress', 'project', 'stage0', 'plan', 'media', 'note', 'desktop', 'cap', 'themes', 'lessons']) add(`ui/${t}-en`, `test/${t}.mjs`, [], { GLANG: 'en' });
  for (const job of jobs.filter(j => j.file === 'test/lessons.mjs')) {
    add(job.name + '-show', job.file, [], { ...job.env, HOW: 'show' });
    job.env.HOW = 'type';
  }
  for (const c of ['coffee', 'campus', 'clinic', 'college', 'logist', 'pharma', 'dc']) { add('ui/story-' + c, 'test/play.mjs', ['story', c]); add('ui/view-' + c, 'test/play.mjs', ['view', c]); add(`ui/story-${c}-en`, 'test/play.mjs', ['story', c], { GLANG: 'en' }); }
  for (const c of ['resume', 'con', 'cards read', 'cards sit', 'cards pairs', 'cards cap', 'cards line']) add('ui/' + c.replace(' ', '-'), 'test/play.mjs', c.split(' '));
}
const list = only.length ? jobs.filter(j => only.some(o => j.name.replace('ui/', '').startsWith(o))) : jobs, out = path.join(os.tmpdir(), 'linkup-test'); fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
if (!list.length) { console.log('Нет таких проверок: ' + only.join(' ')); process.exit(1); }
let srv, URL0 = process.env.URL0;
if (mode !== 'fast' && !URL0) { srv = createRequire(import.meta.url)('http-server').createServer({ root, cache: -1 }); await new Promise(r => srv.listen(0, '127.0.0.1', r)); URL0 = `http://127.0.0.1:${srv.server.address().port}/`; }
const run = j => new Promise(done => {
  const dir = path.join(out, j.name.replace(/[/ ]/g, '_')), log = dir + '.log', fd = fs.openSync(log, 'w'); fs.mkdirSync(dir, { recursive: true });
  const p = spawn(process.execPath, [j.file, ...j.args], { env: { ...process.env, ...(URL0 && { URL0 }), OUT: dir, ...j.env }, stdio: ['ignore', fd, fd] }), t = setTimeout(() => { j.slow = 1; p.kill('SIGKILL'); }, 3e5);
  p.on('close', rc => { clearTimeout(t); fs.closeSync(fd); j.bad = rc !== 0; const L = fs.readFileSync(log, 'utf8').trim().split('\n'); console.log(j.bad ? 'FAIL' : 'ok  ', j.name, j.bad ? (j.slow ? 'дольше 5 минут ' : '') + '\n     ' + L.filter(x => /ОШИБКА|FAIL|Error/.test(x)).concat(L.slice(-2)).slice(0, 4).map(x => x.slice(0, 220)).join('\n     ') + '\n     лог: ' + log : ''); done(); });
});
const q = [...list]; await Promise.all(Array.from({ length: +process.env.JOBS || Math.min(4, os.cpus().length) }, async () => { while (q.length) await run(q.shift()); }));
srv?.close(); const bad = list.filter(j => j.bad); console.log(bad.length ? `Упало ${bad.length} из ${list.length}: ${bad.map(j => j.name).join(', ')}` : `Все ${list.length} прошли`); process.exit(bad.length ? 1 : 0);

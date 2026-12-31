/* node check-lessons.js: у каждого текста есть перевод, шаги уроков проходятся своими командами, команды планов и разборов консоль понимает */
require('./engine.js'); require('./cli.js'); require('./clients/coffee.js'); require('./lessons.js'); require('./automation.js');
const S = NetSim, cl = CLIENTS[0]; let bad = 0; const B = (...a) => { bad++; console.log(...a); };
const walk = (o, p) => { if (typeof o === 'string') { if (/[а-яё]/i.test(o) && !/\|0$/.test(p)) B(p, 'кириллица'); if (/—|–/.test(o)) B(p, 'тире', o.slice(0, 50)); return; } if (Array.isArray(o) && /[а-яё]/i.test(o[0]) && typeof o[0] === 'string' && (typeof o[1] !== 'string' || !o[1])) B(p, 'нет перевода'); if (o && typeof o === 'object') for (const k in o) walk(o[k], p + '|' + (o[k]?.id || k)); };
walk(LESSONS, 'уроки'); walk(GUIDE, 'разборы');
const run = (n, d, c, w) => { const s = (n.cli ||= {})[d] ||= new S.Cli(n, d); if (!s.pc && /^(show|ping|conf|tracert)/.test(c)) s.run('end'); let o = ''; for (const l of c.split('\n')) { o = s.run(l) || ''; if (/(^|\n)%(?!Portfast| Network not in table|Warning|[A-Zv\d_]+-\d-)|Invalid input|not recognized/.test(o)) B(w, d, l, o); } return o; };
for (const L of LESSONS) {
  const cl = L.lab ? LABS.find(c => c.id === L.lab) : CLIENTS[0], tt = s => n.test(typeof s.test === 'function' ? { f: s.test } : { c: s.test }), n = S.make(cl, L.k); S.fault(n, L.apply); S.mark(n);
  L.steps.forEach((s, i) => { const w = L.id + ' ' + (i + 1); if (s.test && tt(s)) B(w, 'пройден заранее'); if (s.pc) { Object.assign(n.d[s.dev].pc, s.pc); n.touch(); n.S; } const o = s.c ? run(n, s.dev, s.c, w) : ''; if (s.out && !new RegExp(s.out, 'i').test(o)) B(w, 'вывод не подошёл:', o); if (s.test && !tt(s)) B(w, 'не сработало'); if (s.saved && !n.d[s.saved].saved) B(w, 'не сохранено'); if (!s.q && !s.ok) B(w, 'нет объяснения'); });
  for (const t of S.checks(cl, L.k)) if (!n.test(t)) B(L.id, 'сеть после урока сломана:', t.n);
}
/* Рабочая сеть ещё не означает, что выполнено условие практикума. */
for (const [id, find, wrong] of [
  ['ansible', 'description TO-R2', 'description TO-R1'],
  ['netconf', 'description OFFICE-B', 'description OFFICE-A'],
  ['restconf', 'description OFFICE-A', 'description OFFICE-B'],
  ['sshLocal', 'Lab-Admin-57', 'Wrong-Admin-57'],
  ['aaaRadius', 'acct-port 1813', 'acct-port 1814'],
  ['wiredAuth', 'acct-port 1813', 'acct-port 1814'],
  ['svcBackup', 'ftp://lab:Copy-71@10.0.1.10/after.cfg', 'tftp:'],
  ['stfix', 'no ip route 10.2.0.0 255.255.255.0 10.21.0.2', 'exit\nconfigure terminal'],
  ['ospffix', 'no ip mtu', 'ip ospf mtu-ignore'],
  ['hsrpfix', 'track 1 decrement 20', 'track 1']
]) {
  const L = LESSONS.find(l => l.id === id), n = S.make(LABS.find(c => c.id === L.lab), L.k);
  S.fault(n, L.apply); S.mark(n);
  const at = L.steps.findIndex(s => s.c?.includes(find));
  if (at < 0) B(id, 'нет шага для проверки', find);
  for (const s of L.steps.slice(0, at + 1)) {
    if (s.c) run(n, s.dev, s.c.replace(find, wrong), id);
    if (!s.c?.includes(find)) continue;
    if (n.test({ f: s.test })) B(id, 'принят неверный вариант', wrong);
    if (wrong.includes('1814') && !run(n, s.dev, 'show aaa servers', id).includes('acct-port 1814')) B(id, 'не виден настроенный порт');
    run(n, s.dev, s.c, id);
    if (!n.test({ f: s.test })) B(id, 'не принят ремонт');
  }
}
const rest = LESSONS.find(l => l.id === 'restconf');
const [headers, payload] = rest.example.split('\n\n');
if (!headers.includes('Content-Length: ' + Buffer.byteLength(payload)) || !JSON.parse(payload)['ietf-interfaces:interface']) B('restconf', 'тело запроса');
const label = new RegExp(rest.steps.find(s => s.c === 'show interfaces description').out);
if (label.test('Gi0/1 up up OFFICE-A WRONG')) B('restconf', 'лишний текст в описании');
cl.tasks.forEach((t, k) => { const g = GUIDE[t.id]; if (!g) return B(t.id, 'нет разбора'); if (!LESSONS.some(l => l.id === g.les)) B(t.id, 'урок', g.les); const n = S.make(cl, k); S.fault(n, t.apply); S.mark(n); for (const p of g.plan) if (p.c) run(n, p.dev, p.c, t.id + ' план'); for (const h of g.how) if (h[2]) run(n, h[1], h[2], t.id + ' разбор'); if (t.fix.KASSA) { Object.assign(n.d.KASSA.pc, t.fix.KASSA); n.touch(); } for (const x of S.checks(cl, k)) if (!n.test(x)) B(t.id, 'по разбору не чинится:', x.n); });



// Exercise the controller against live IOS changes, not just the reference replay.
{
  const assert = require('node:assert/strict');
  const T = {net:S.make(LABS.find(l => l.id === 'sites'),0)};
  const execute = (key, input=Workshop.files[key][2]) => Workshop.execute(T,key,input);
  const change = value => run(T.net,'R2','configure terminal\ninterface GigabitEthernet0/1\ndescription '+value+'\nend','workshop');
  execute('inventory');
  execute('play',Workshop.files.play[2].replace('Label office links','Office').replace('{{ peer }}','{{peer}}'));
  assert.match(execute('preview'),/changed=1/);
  assert.match(execute('first'),/changed=1/);
  assert.match(execute('fleet'),/R1 .*changed=0[\s\S]*R2 .*changed=1/);
  change('MANUAL');
  assert.throws(() => execute('again'), /changed=1/);
  assert.doesNotMatch(execute('again'),/changed=1/);
  assert.match(execute('get'),/"r7"/);
  change('NEW');
  assert.throws(() => execute('patch'), /412[\s\S]*NEW/);
  assert.match(execute('read'),/"r8"[\s\S]*NEW/);
  assert.match(execute('patch',Workshop.solution(T,'patch')),/204/);
  assert.throws(() => execute('patch'), /412/);
  assert.match(execute('read'),/"r9"[\s\S]*OFFICE-A/);
}

{
  const assert = require('node:assert/strict');
  const run = Workshop.docker();
  const command = key => Workshop.files[key][2];
  assert.throws(() => run(command('mountOnce')));
  run(command('mountBuild'));
  assert.equal(run(command('baselineRun')), 'Gi0/1');
  assert.equal(run(command('mountOnce')), 'Gi0/7');
  assert.equal(run(command('withoutMount')), 'Gi0/1');
  assert.doesNotMatch(run('docker ps -a'), /Exited/);
  run(command('mountBuild'), '{');
  assert.match(run(command('withoutMount')), /JSONDecodeError/);
  assert.equal(run(command('mountOnce')), 'Gi0/7');
}
{
  const assert = require('node:assert/strict');
  const docker = Workshop.docker(), build = 'docker build -t check:1 .';
  const run = name => 'docker run --name '+name+' check:1';
  assert.throws(()=>docker(run('first')));
  docker(build);
  assert.equal(docker(run('first')),'Gi0/1');
  assert.throws(()=>docker(run('first')));
  const fixed = Workshop.files.ports[2].replace('"down"','"up"');
  assert.equal(docker(run('old'),fixed),'Gi0/1');
  docker(build,fixed);
  assert.doesNotMatch(docker(run('fresh')), /Gi0/);
  assert.equal(docker('docker logs first'),'Gi0/1');
  docker(build,fixed.replace('true','"false"'));
  assert.match(docker(run('badtype')), /ValueError/);
  assert.match(docker('docker ps -a'),/Exited \(1\) +badtype/);
  docker(build,'{');
  assert.match(docker(run('broken')), /JSONDecodeError/);
  assert.match(docker('docker ps -a'),/Exited \(1\) +broken/);
  assert.doesNotMatch(docker('docker ps'), /broken/);
  docker('docker rm broken');
  assert.throws(()=>docker('docker logs broken'));
}

// Verify alternative solutions and reject configurations that hide the lesson's failure mode.
for (const [id, index, before, after, expected] of [
  ['vrrpTie', 1, 'vrrp 10 ip', 'vrrp 10 priority 95\nvrrp 10 ip', false],
  ['vrrpTie', 3, 'vrrp 10 priority 100', 'no vrrp 10 priority 110', true],
  ['slaTrack', 5, 'access-list 101 deny', 'access-list 101 deny ip any any\naccess-list 101 deny', false]
]) {
  const lesson = LESSONS.find(l => l.id === id);
  const net = S.make(LABS.find(l => l.id === lesson.lab), lesson.k);
  S.fault(net, lesson.apply); S.mark(net);
  for (const s of lesson.steps.slice(0,index)) if (s.c) run(net,s.dev,s.c,id);
  const step = lesson.steps[index];
  if (!step.c.includes(before)) B(id,'шаг изменился',before);
  run(net,step.dev,step.c.replace(before,after),id);
  if (!!net.test({f:step.test}) !== expected) B(id,'ошибка проверки',after);
}

for (const step of LESSONS.find(l => l.id === 'ebgp').steps.filter(s => s.test)) {
  const net = S.make(LABS.find(l => l.id === 'sites'),0);
  const extra = 'network 10.12.0.0 mask 255.255.255.252';
  run(net,step.dev,step.c.replace('\nend','\n'+extra+'\nend'),'eBGP');
  if (net.test({f:step.test})) B('eBGP',step.dev,'объявлен стык');
  run(net,step.dev,step.c.replace('\nend','\nno '+extra+'\nend'),'eBGP');
  if (!net.test({f:step.test})) B('eBGP',step.dev,'не принято исправление');
}
console.log('ошибок:', bad); process.exitCode = bad ? 1 : 0;

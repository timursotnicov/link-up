/* node test/themes.js: каждая тема игры попадает в «Темы», на обоих языках одинаково, у каждой темы есть что решать */
const fs = require('fs'), path = require('path'), R = f => require(path.join(__dirname, '..', f)); globalThis.window = globalThis;
R('engine.js'); R('cli.js'); for (const d of ['clients', 'en']) for (const f of fs.readdirSync(path.join(__dirname, '..', d))) if (f.endsWith('.js')) R(d + '/' + f); R('cards.js'); R('exam.js'); const H = R('themes.js'); let bad = 0; const E = (...a) => { bad++; console.log('ОШИБКА', ...a); };
const all = [...CLIENTS.flatMap(c => [...c.tasks.map(t => ['T', t]), ...(c.wild || []).map(t => ['W', t])]), ...Object.values(CARDS).flat().map(c => ['C', c])], n = Object.fromEntries(H.L.map(t => [t[0], { T: 0, W: 0, C: 0, N: 0 }]));
for (const [k, x] of all) { const o = H.of(x.topic); if (!o.length) E('без темы', x.id, x.topic); for (const id of o) { n[id][k]++; if (k === 'T' && H.newT(x.id)) n[id].N++; } }
/* английское название должно вести обратно к той же группе */
const TR = {}; for (const c of [...CLIENTS.map(c => [c, EN[c.id]]), [CARDS, EN.cards]]) for (const p in c[1]) if (p.endsWith('|topic')) { let o = c[0]; for (const s of p.split('|')) o = Array.isArray(o) ? o.find(x => x?.id === s) || o[s] : o[s]; if (TR[c[1][p]] && String(H.of(TR[c[1][p]])) !== String(H.of(o))) E('один перевод у разных тем', c[1][p], TR[c[1][p]], o); TR[c[1][p]] = o; }
for (const id in n) { if (n[id].T + n[id].W + n[id].C < 3) E('почти пусто', id, JSON.stringify(n[id])); if (process.argv[2]) console.log(id.padEnd(8), JSON.stringify(n[id])); }
const v1 = [all.filter(([k, x]) => k === 'T' && !H.newT(x.id)).length, all.filter(([k, x]) => k === 'C' && !H.newC(x.id)).length]; if (v1.join() !== '55,72') E('первая версия', v1);
const have = [...new Set(all.map(x => x[1].topic))]; for (const x of Object.values(EXAM.X)) for (const d of x.D) for (const q of d[3]) { const m = have.some(t => q[2].test(t)), to = H.near(q[2], have); if (m && !to) E('экзамен без темы', q[0]); if (process.argv[2] && m && x.n === 'CCNA') console.log(q[0], '->', to); }
console.log(bad ? bad + ' ошибок' : 'темы: ошибок нет'); process.exitCode = bad ? 1 : 0;

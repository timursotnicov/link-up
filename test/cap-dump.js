/* Кадры с живой сети клиента: node test/cap-dump.js coffee 3 "PC1: ping 10.0.0.1; SW1: clear mac address-table dynamic" @PC1 [фильтр] [text]
   Клиент, номер тикета от нуля (3+ после ремонта) или id поломки дежурства, команды, точка захвата. Печатает поле f карточки, с text список как в игре. */
globalThis.LANG = 'ru'; require('../engine.js'); require('../cli.js'); require('../term.js'); require('../cap.js'); const S = globalThis.NetSim, C = globalThis.CAP, [, , id, tk, cmds, at, ...rest] = process.argv;
require('../clients/' + id + '.js'); const cl = globalThis.CLIENTS.find(c => c.id === id); let net; const w = cl.wild?.find(w => w.id === tk);
if (w) { const L = cl.tasks.length - 1; net = S.make(cl, L); S.patch(net, cl.tasks[L].apply); S.patch(net, cl.tasks[L].fix); S.fault(net, w.apply); }
else { const k = parseInt(tk); net = S.make(cl, k); S.patch(net, cl.tasks[k].apply); if (tk.endsWith('+')) S.patch(net, cl.tasks[k].fix); }
const [d, i] = at.slice(1).split('|'), wire = C.wire(net), s = wire.open(d + '|' + (net.d[d].pc ? 'Ethernet0' : S.normIf(i))), cli = {}, text = rest.at(-1) === 'text' && rest.pop();
for (const c of cmds.split(';')) { const m = /^\s*(\S+?):\s*(.+)$/.exec(c), n = m[1]; const q = cli[n] ||= new S.Cli(net, n); q.priv = 1; const o = q.run(m[2]); if (text) console.log(`${n}> ${m[2]}\n${o}`); }
const F = C.filter(rest.join(' ')), L = C.mark(s.ev); if (!F) console.log('фильтр неверный'); else if (text) for (const f of L.filter(F)) console.log(String(f.no).padStart(3), f.t.toFixed(6), (f.tag ?? '-') + '', f.ends.join(' > ').padEnd(36), f.proto.padEnd(7), f.len, f.info);
else { const t0 = s.ev[0]?.t || 0; console.log('f: [\n' + s.ev.filter((_, i) => F(L[i])).map(f => '  ' + JSON.stringify({ ...f, t: +(f.t - t0).toFixed(6) }).replace(/"(\w+)":/g, '$1: ').replace(/,(?=[\w{])/g, ', ').replace(/"/g, "'")).join(',\n') + '\n]'); }

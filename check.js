/* Автотест: node check.js [client]. Каждая задача: до поломки всё работает, после неё нет, эталонный ремонт чинит всё. */
const fs = require('fs'); require('./engine.js'); require('./cli.js'); const S = globalThis.NetSim;
for (const f of fs.readdirSync('./clients')) if (f.endsWith('.js')) require('./clients/' + f);
const only = process.argv[2]; let bad = 0, n = 0; const E = (...a) => { bad++; console.log('ОШИБКА', ...a); };
const SHOW = ['show running-config', 'show ip interface brief', 'show interfaces', 'show interfaces status', 'show interfaces trunk', 'show interfaces description', 'show vlan brief', 'show mac address-table', 'show arp', 'show ip route', 'show ip protocols', 'show ip ospf', 'show ip ospf neighbor', 'show ip ospf interface', 'show ip ospf interface brief', 'show ip bgp', 'show ip bgp summary', 'show ip bgp neighbors', 'show ip dhcp pool', 'show ip dhcp binding', 'show ip dhcp snooping', 'show ip nat translations', 'show ip nat statistics', 'show access-lists', 'show crypto isakmp sa', 'show crypto isakmp policy', 'show crypto isakmp key', 'show crypto ipsec sa', 'show crypto ipsec transform-set', 'show crypto ipsec profile', 'show crypto map', 'show crypto session', 'show standby', 'show standby brief', 'show etherchannel summary', 'show port-security', 'show spanning-tree', 'show cdp neighbors', 'show cdp neighbors detail', 'show logging', 'show version', 'show ip route static', 'show ip route connected', 'show ip route ospf', 'show ip interface', 'show interfaces switchport', 'show interfaces counters errors', 'show interfaces transceiver', 'show interfaces transceiver detail', 'show inventory', 'show power inline', 'dir', 'show ip ospf neighbor detail', 'show port-security address', 'show spanning-tree root', 'show spanning-tree blockedports', 'show vlan id 10', 'show ip bgp neighbors 192.0.2.1 advertised-routes', 'ping 8.8.8.8 size 1500 df-bit repeat 10', 'ping 8.8.8.8', 'traceroute 8.8.8.8'];
const all = (net, T) => T.filter(t => !net.test(t)).map(t => t.n);
const fuzz = (net, id) => { for (const d in net.d) { const c = new S.Cli(net, d); for (const s of net.d[d].pc ? ['ipconfig /all', 'arp -a', 'ping 8.8.8.8', 'tracert 8.8.8.8', 'nslookup ya.ru'] : SHOW) { try { const o = c.run(s); if (/undefined|NaN|\[object/.test(o)) E(id, d, s, 'мусор в выводе'); } catch (e) { E(id, d, s, e.message, e.stack.split('\n')[1]); } } } };
const size = net => Object.values(S.delta(net)).reduce((a, x) => a + x.add.length + x.del.length, 0) + Object.values(net.d).filter(d => d.pc && JSON.stringify(d.pc) !== d.pc0).length;
for (const cl of CLIENTS) {
  if (only && cl.id !== only) continue; let saved = null;
  cl.tasks.forEach((t, k) => {
    n++; const T = S.checks(cl, k), net = S.make(cl, k); if (net.bad.length) E(t.id, 'конфиг:', net.bad.slice(0, 4).join(' ; '));
    if (k) { const p = all(net, S.checks(cl, k - 1)); if (p.length) E(t.id, 'до задачи уже сломано:', p.join('; ')); }
    let b = S.fault(net, t.apply); if (b.length) E(t.id, 'apply:', b.join(' ; ')); const f = all(net, T); if (!f.length) E(t.id, 'поломка ничего не ломает'); fuzz(net, t.id);
    b = S.patch(net, t.fix); if (cl.live && !t.reply) E(t.id, 'нет ответа клиента'); if (b.length) E(t.id, 'fix:', b.join(' ; ')); const g = all(net, T); if (g.length) E(t.id, 'ремонт не чинит:', g.join('; ')); fuzz(net, t.id + ' fix');
    const r = S.make(cl, k, S.save(net)), h = all(r, T); if (h.length) E(t.id, 'после сохранения и загрузки ломается:', h.join('; ')); if (r.bad.length) E(t.id, 'загрузка:', r.bad.join(' ; '));
    for (const f of ['title', 'ticket', 'topic', 'why', 'life', 'kind', 'lvl']) if (!t[f]) E(t.id, 'нет поля', f); if (t.hints?.length !== 3) E(t.id, 'нужно 3 подсказки');
    console.log(t.id.padEnd(14), t.title.padEnd(34), 'ломается:', f.length + '/' + T.length, 'строк в ремонте:', size(net));
  });
  const L = cl.tasks.length - 1, T = S.checks(cl, L);
  for (const w of cl.wild || []) { n++; const net = S.make(cl, L); S.patch(net, cl.tasks[L].apply); S.patch(net, cl.tasks[L].fix); let b = S.fault(net, w.apply); if (b.length) E(w.id, b.join(' ; ')); const W = T.concat(w.tests || []), f = all(net, W); if (!f.length) E(w.id, 'ничего не ломает'); fuzz(net, w.id); b = S.patch(net, w.fix); const g = all(net, W); if (g.length || b.length) E(w.id, 'ремонт не чинит', g.join('; '), b.join(';')); console.log(w.id.padEnd(14), w.topic.padEnd(34), 'ломается:', f.length + '/' + T.length, f.join('; ')); }
}
if (!n) E('нет задач', only);
console.log(n, 'задач,', bad, 'ошибок'); process.exitCode = bad ? 1 : 0;

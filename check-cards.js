// node check-cards.js [show]: проверка cards.js; show печатает строки, отмеченные как неверные
require('./cards.js');
const { line, read, pairs, sit = [], cap = [] } = globalThis.CARDS, W = 44;
const T = new Set('Адресация,VLAN,Транк,DHCP,DNS,NAT,ACL,Маршрутизация,OSPF,BGP,IPsec,GRE,EtherChannel,STP,HSRP,SSH,Порты,Port security,MTU,Кабели,Оптика,PoE,Консоль,Режимы IOS,Конфигурация,Роли устройств,LAN и WAN,Модель OSI,Ethernet,ARP,IPv4,ICMP,TCP и UDP,Захват пакетов,IPv6,WLAN,WPA,CAPWAP,FlexConnect,Радио,Роуминг,Точки доступа,Угрозы,Уязвимости,Обучение людей,Физический доступ,Пароли,Политика паролей,MFA,VPN,DHCP snooping,DAI,AAA,802.1X,NTP,QoS,Syslog,SNMP,VRRP,FTP и TFTP,Архитектура сети,VRF,Виртуализация,Облака,Автоматизация,SDN,SD-Access,CDP и LLDP,REST API,JSON,Ansible и Terraform,ИИ в сетях'.split(','));
let err = 0; const ids = new Set(), wide = [];
const E = (c, m) => { err++; console.log('ОШИБКА', c.id, m); };
const text = v => typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(text) : [];
for (const c of [...line, ...read, ...pairs, ...sit, ...cap]) {
  if (!c.id || ids.has(c.id)) E(c, 'id пустой или повторяется'); ids.add(c.id);
  if (![1, 2, 3].includes(c.lvl)) E(c, 'lvl');
  if (!T.has(c.topic)) E(c, 'тема ' + c.topic);
  if (text(c).some(s => /[\u2014\u2013\t]/.test(s))) E(c, 'длинное тире или табуляция');
}
const need = (c, ks) => ks.forEach(k => { if (typeof c[k] !== 'string' || !c[k].trim()) E(c, 'нет поля ' + k); });
for (const c of line) {
  need(c, ['say', 'fix', 'why']);
  if (!(c.blocks?.length >= 1 && c.blocks.length <= 2)) E(c, 'блоков должно быть 1-2');
  if (!c.bad?.length) E(c, 'нет bad');
  for (const [i, j] of c.bad) {
    const s = c.blocks[i]?.t[j];
    if (s === undefined) { E(c, `bad ${i},${j} мимо`); continue; }
    if (process.argv[2] === 'show') console.log(c.id.padEnd(20), c.blocks[i].h, '|' + s + '|  =>  |' + c.fix + '|');
    if (s === c.fix) E(c, 'fix совпадает с неверной строкой');
    if (/^ /.test(s) !== /^ /.test(c.fix)) E(c, 'отступ fix');
  }
  for (const s of [...c.blocks.flatMap(x => x.t), c.fix]) { if (!s.trim()) E(c, 'пустая строка'); if (s.length > W) wide.push([c.id, s.length]); }
}
for (const c of read) {
  need(c, ['dev', 'cmd', 'out', 'q', 'why']); if (c.no && (c.no.length !== 3 || c.no.some(s => !s?.trim()))) E(c, 'no: ровно 3 объяснения');
  if (c.a?.length !== 4 || new Set(c.a).size !== 4) E(c, 'нужно 4 разных варианта');
  const n = c.a.map(s => s.length);
  if (n[0] > Math.max(...n.slice(1))) E(c, 'верный вариант самый длинный ' + n);
  if (Math.max(...n) > 44) E(c, 'вариант длиннее 44');
  const m = Math.max(...c.out.split('\n').map(s => s.length)); if (m > W) wide.push([c.id, m]);
}
for (const c of pairs) {
  need(c, ['title', 'l', 'r']);
  if (c.p?.length !== 5 || c.p.some(x => x.length !== 2)) E(c, 'нужно 5 пар');
  for (const k of [0, 1]) if (new Set(c.p.map(x => x[k])).size !== 5) E(c, 'дубль в столбце ' + k);
  if (c.p.flat().some(s => !s || s.length > 60)) E(c, 'текст пустой или длиннее 60');
}
for (const c of sit) {
  need(c, ['say', 'why']);
  if (c.a?.length !== 4 || new Set(c.a).size !== 4 || c.a.some(s => !s?.trim())) { E(c, 'нужно 4 разных варианта'); continue; }
  if (c.no?.length !== 3 || c.no.some(s => !s?.trim())) E(c, 'no: нужно 3 объяснения, по одному на неверный вариант');
  const n = c.a.map(s => s.length);
  if (n[0] > Math.max(...n.slice(1))) E(c, 'верный вариант самый длинный ' + n);
  if (Math.max(...n) > 90) E(c, 'вариант длиннее 90');
  if (c.say.length > 320) E(c, 'случай длиннее 320');
}
/* «Захват»: кадры записаны данными, строки колонки «Инфо» считает cap.js */
if (cap.length) { require('./engine.js'); require('./cap.js'); }
for (const c of cap) {
  need(c, ['at', 'q', 'why']); const F = c.f || [], ip = s => globalThis.NetSim.isIp(String(s || ''));
  if (c.a?.length !== 4 || new Set(c.a).size !== 4 || c.a.some(s => !s?.trim())) { E(c, 'нужно 4 разных варианта'); continue; }
  const n = c.a.map(s => s.length); if (n[0] > Math.max(...n.slice(1))) E(c, 'верный вариант самый длинный ' + n); if (Math.max(...n) > 60) E(c, 'вариант длиннее 60');
  if (c.no && (c.no.length !== 3 || c.no.some(s => !s?.trim()))) E(c, 'no: ровно 3 объяснения');
  if (F.length < 4 || F.length > 8) { E(c, 'кадров должно быть 4-8'); continue; }
  F.forEach((f, i) => {
    const X = m => E(c, `кадр ${i + 1}: ${m}`), k = f.icmp;
    if (typeof f.t !== 'number' || i && f.t < F[i - 1].t) X('время'); if (!f.src || !f.dst) X('нет src или dst'); if (!!f.arp === !!f.ip) X('нужно либо arp, либо ip');
    if (f.arp && (![1, 2].includes(f.arp.op) || !ip(f.arp.sip) || !ip(f.arp.tip))) X('arp'); if (f.ip && (!ip(f.ip.src) || !ip(f.ip.dst))) X('адрес ip'); if (f.ip?.off % 8) X('off не кратен 8');
    if (f.ip && [k, f.tcp, f.udp || f.dns || f.dhcp, f.gre, f.esp].filter(Boolean).length !== 1) X('нужен один протокол внутри ip'); if (f.tcp && (!/^[SAPFR]+$/.test(f.tcp.fl || '') || !f.tcp.sp || !f.tcp.dp)) X('tcp');
    if (k && (![0, 3, 8, 11].includes(k.type) || (k.type === 3 || k.type === 11) !== !!k.q)) X('icmp: type, у 3 и 11 нужен q'); if (k?.type === 3 && ![0, 1, 3, 4, 13].includes(k.code)) X('icmp code'); if (f.dhcp && !/^(Discover|Offer|Request|ACK|NAK)$/.test(f.dhcp.type)) X('dhcp type');
  });
  try { const C = globalThis.CAP, M = C.mark(C.norm(F)); if (/undefined|NaN/.test(JSON.stringify([M.map(f => [f.info, f.ends]), M.map(f => C.layers(f))]))) E(c, 'в кадрах не хватает полей'); if (process.argv[2] === 'show') { console.log(c.id, c.at); for (const f of M) console.log('  ', f.no, f.t.toFixed(4), f.ends.join(' > '), f.proto, f.len, f.info); } } catch (e) { E(c, 'кадры не читаются: ' + e.message); }
}
for (const [n, l, k] of [['line', line, 63], ['read', read, 103], ['pairs', pairs, 49], ['sit', sit, 114], ['cap', cap, 0]]) {
  if (k ? l.length !== k : 0) { err++; console.log('ОШИБКА', n, l.length, 'вместо', k); }
  console.log(n, l.length, 'уровни', [1, 2, 3].map(v => l.filter(c => c.lvl === v).length).join('/'));
}
console.log(`Шире ${W}:`, wide.map(x => x.join(':')).join(' '));
console.log(err ? `Ошибок: ${err}` : 'Всё в порядке'); process.exitCode = err ? 1 : 0;

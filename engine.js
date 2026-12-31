/* Симулятор сети: состояние считается из конфигурации, поэтому любой верный ремонт засчитывается.
   Net: устройства, L2, маршрутизация, NAT, ACL, IPsec, DHCP. Консоль лежит в cli.js. */
(function (G) {
'use strict';
/* IPv4 это Number, IPv6 это BigInt: ip2n, n2ip, base и inNet понимают оба, поэтому таблица маршрутов и поиск в ней одни */
const M6 = new Map(), is6 = s => typeof s === 'string' && s.includes(':');
function num6(s) {
  if (M6.has(s)) return M6.get(s); let t = String(s).toLowerCase().replace(/%.*$/, ''), r = null; const v4 = /^(.*:)(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(t); if (v4 && isIp(v4.slice(2).join('.'))) t = v4[1] + (+v4[2] * 256 + +v4[3]).toString(16) + ':' + (+v4[4] * 256 + +v4[5]).toString(16);
  const h = t.split('::'), g = x => x ? x.split(':') : [], a = g(h[0]), b = h.length > 1 ? g(h[1]) : [], k = 8 - a.length - b.length;
  if (h.length < 3 && [...a, ...b].every(x => /^[\da-f]{1,4}$/.test(x)) && (h.length === 2 ? k > 0 : k === 0)) r = BigInt('0x' + [...a, ...Array(k).fill('0'), ...b].map(x => x.padStart(4, '0')).join(''));
  if (M6.size > 5000) M6.clear(); M6.set(s, r); return r;
}
const str6 = n => { const g = n.toString(16).padStart(32, '0').match(/.{4}/g).map(x => x.replace(/^0+(?=.)/, '')); let at = -1, L = 1; for (let i = 0; i < 8; i++) { let j = i; while (g[j] === '0') j++; if (j - i > L) { L = j - i; at = i; } if (j > i) i = j; } return at < 0 ? g.join(':') : g.slice(0, at).join(':') + '::' + g.slice(at + L).join(':'); };
const isIp6 = s => is6(s) && num6(s) !== null, can6 = s => str6(num6(s)), lla = s => is6(s) && /^fe[89ab]/i.test(s), ula = s => /^f[cd]/i.test(s), snm = ip => can6('ff02::1:ff' + (ip2n(ip) & 0xffffffn).toString(16).padStart(6, '0').replace(/^(..)/, '$1:'));
/* «2001:db8::1/64» → { ip, len } */
const pfx6 = s => { const m = /^([^/]+)\/(\d{1,3})$/.exec(s || ''); return m && isIp6(m[1]) && +m[2] <= 128 ? { ip: can6(m[1]), len: +m[2] } : null; };
/* идентификатор интерфейса: EUI-64 из MAC или постоянный случайный */
const eui = mac => { const h = mac.replace(/\./g, '').match(/../g); h[0] = (parseInt(h[0], 16) ^ 2).toString(16).padStart(2, '0'); return BigInt('0x' + [...h.slice(0, 3), 'ff', 'fe', ...h.slice(3)].join('')); };
const iid = s => { let o = ''; for (let k = 0; k < 4; k++) { let h = 2166136261 ^ k * 7919; for (const c of s + k) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; o += ((h >>> 7) % 65535 + 1).toString(16).padStart(4, '0'); } return BigInt('0x' + o); };
const ip2n = s => s.includes(':') ? num6(s) : s.split('.').reduce((a, b) => a * 256 + +b, 0);
const n2ip = n => typeof n === 'bigint' ? str6(n) : [24, 16, 8, 0].map(s => Math.floor(n / 2 ** s) % 256).join('.');
const isIp = s => /^\d{1,3}(\.\d{1,3}){3}$/.test(s) && s.split('.').every(x => +x < 256);
const interfaceIp = ip => isIp(ip) && (first => first > 0 && first !== 127 && first < 224)(+ip.split('.')[0]);
const reservedVlan = v => v === 1 || v >= 1002 && v <= 1005;
const l2m = l => n2ip(l ? 2 ** 32 - 2 ** (32 - l) : 0);
const m2l = m => { for (let l = 0; l <= 32; l++) if (l2m(l) === m) return l; return -1; };
const base = (n, l) => { if (typeof n === 'bigint') { const k = BigInt(128 - l); return n >> k << k; } return n - n % 2 ** (32 - l); };
const inNet = (ip, p, l) => base(ip, l) === base(p, l);
const band = (a, b) => ((a & b) >>> 0);
const TYPES = [['GigabitEthernet', 'Gi'], ['FastEthernet', 'Fa'], ['Loopback', 'Lo'], ['Vlan', 'Vl'], ['Tunnel', 'Tu'], ['Port-channel', 'Po'], ['Null', 'Nu'], ['TenGigabitEthernet', 'Te'], ['TwoGigabitEthernet', 'Tw'], ['Virtual-Template', 'Vt'], ['Virtual-Access', 'Vi']];
const normIf = s => {
  const m = /^([a-z-]+)\s*(\d+(?:\/\d+)*(?:\.\d+)?)$/i.exec(s); if (!m) return null;
  const t = TYPES.find(t => t[0].toLowerCase().startsWith(m[1].toLowerCase()));
  return t ? t[0] + m[2] : null;
};
const shIf = n => { const t = TYPES.find(t => n.startsWith(t[0])); return t ? t[1] + n.slice(t[0].length) : n; };
const vlist = s => { const r = new Set(); if (s === 'all') s = '1-4094'; if (s && s !== 'none') for (const p of s.split(',')) { const [a, b] = p.split('-').map(Number); for (let i = a; i <= (b || a); i++) r.add(i); } return r; };
const vstr = set => { const a = [...set].sort((x, y) => x - y), o = []; for (let i = 0; i < a.length;) { let j = i; while (a[j + 1] === a[j] + 1) j++; o.push(j > i ? a[i] + (j > i + 1 ? '-' : ',') + a[j] : '' + a[i]); i = j + 1; } return o.join(',') || 'none'; };
const PORTS = { www: 80, domain: 53, telnet: 23, smtp: 25, isakmp: 500, 'non500-isakmp': 4500, bootps: 67, bootpc: 68, ftp: 21, ntp: 123, snmp: 161, tftp: 69, bgp: 179, syslog: 514, snmptrap: 162, tacacs: 49 };
/* имена портов и протоколов, как их печатает IOS: отдельно для tcp и udp. В справке «?» рядом с описанием стоит номер */
const PT = 'bgp 179 Border Gateway Protocol,chargen 19 Character generator,cmd 514 Remote commands (rcmd),daytime 13 Daytime,discard 9 Discard,domain 53 Domain Name Service,echo 7 Echo,exec 512 Exec (rsh),finger 79 Finger,ftp 21 File Transfer Protocol,ftp-data 20 FTP data connections,gopher 70 Gopher,hostname 101 NIC hostname server,ident 113 Ident Protocol,irc 194 Internet Relay Chat,klogin 543 Kerberos login,kshell 544 Kerberos shell,login 513 Login (rlogin),lpd 515 Printer service,nntp 119 Network News Transport Protocol,pim-auto-rp 496 PIM Auto-RP,pop2 109 Post Office Protocol v2,pop3 110 Post Office Protocol v3,smtp 25 Simple Mail Transport Protocol,sunrpc 111 Sun Remote Procedure Call,tacacs 49 TAC Access Control System,talk 517 Talk,telnet 23 Telnet,time 37 Time,uucp 540 Unix-to-Unix Copy Program,whois 43 Nicname,www 80 World Wide Web (HTTP)';
const PU = 'biff 512 Biff (mail notification),bootpc 68 Bootstrap Protocol (BOOTP) client,bootps 67 Bootstrap Protocol (BOOTP) server,discard 9 Discard,dnsix 195 DNSIX security protocol auditing,domain 53 Domain Name Service (DNS),echo 7 Echo,isakmp 500 Internet Security Association and Key Management Protocol,mobile-ip 434 Mobile IP registration,nameserver 42 IEN116 name service (obsolete),netbios-dgm 138 NetBios datagram service,netbios-ns 137 NetBios name service,netbios-ss 139 NetBios session service,non500-isakmp 4500 Internet Security Association and Key Management Protocol,ntp 123 Network Time Protocol,pim-auto-rp 496 PIM Auto-RP,rip 520 Routing Information Protocol (router; in.routed),snmp 161 Simple Network Management Protocol,snmptrap 162 SNMP Traps,sunrpc 111 Sun Remote Procedure Call,syslog 514 System Logger,tacacs 49 TAC Access Control System,talk 517 Talk,tftp 69 Trivial File Transfer Protocol,time 37 Time,who 513 Who service (rwho),xdmcp 177 X Display Manager Control Protocol';
const tab_ = s => s.split(',').map(x => /^(\S+) (\S+) (.+)$/.exec(x.replace(';', ',')).slice(1)), PN = { tcp: tab_(PT), udp: tab_(PU) };
const portNo = (pr, x) => { const r = PN[pr]?.find(y => y[0] === x); return r ? +r[1] : Object.hasOwn(PORTS, x) ? PORTS[x] : /^\d+$/.test(x || '') && +x < 65536 ? +x : -1; }, portNm = (pr, n) => PN[pr]?.find(y => +y[1] === n)?.[0] || '' + n;
const PNUM = { 1: 'icmp', 2: 'igmp', 4: 'ipinip', 6: 'tcp', 17: 'udp', 47: 'gre', 50: 'esp', 51: 'ahp', 88: 'eigrp', 89: 'ospf', 94: 'nos', 103: 'pim', 108: 'pcp' }, PROTO = ['ip', ...Object.values(PNUM)];
/* типы ICMP: имя и номер с кодом. Числа IOS сам меняет на имена */
const ICT = 'administratively-prohibited 3/13,alternate-address 6,conversion-error 31,dod-host-prohibited 3/10,dod-net-prohibited 3/9,echo 8,echo-reply 0,general-parameter-problem 12/0,host-isolated 3/8,host-precedence-unreachable 3/14,host-redirect 5/1,host-tos-redirect 5/3,host-tos-unreachable 3/12,host-unknown 3/7,host-unreachable 3/1,information-reply 16,information-request 15,mask-reply 18,mask-request 17,mobile-redirect 32,net-redirect 5/0,net-tos-redirect 5/2,net-tos-unreachable 3/11,net-unreachable 3/0,network-unknown 3/6,no-room-for-option 12/2,option-missing 12/1,packet-too-big 3/4,parameter-problem 12,port-unreachable 3/3,precedence-unreachable 3/15,protocol-unreachable 3/2,reassembly-timeout 11/1,redirect 5,router-advertisement 9,router-solicitation 10,source-quench 4,source-route-failed 3/5,time-exceeded 11,timestamp-reply 14,timestamp-request 13,traceroute 30,ttl-exceeded 11/0,unreachable 3'.split(',').map(x => x.split(' ')), ICMP = ICT.map(x => x[0]);
const POP = { eq: (a, ...L) => L.includes(a), neq: (a, ...L) => !L.includes(a), gt: (a, p) => a > p, lt: (a, p) => a < p, range: (a, p, b) => a >= Math.min(p, b) && a <= Math.max(p, b) };
const pHit = (r, p) => !r || POP[r[0]](p, ...r.slice(1));
/* порт в правиле: [оператор, номер, ещё номера]; NaN при ошибке. У eq и neq номеров бывает до десяти */
const ports_ = (t, pr, out) => { if (!Object.hasOwn(POP, t[0]) || !PN[pr]) return 0; const r = [t.shift()]; out.push(r[0]); for (let k = r[0] === 'range' ? 2 : 1; k--;) { const n = portNo(pr, t.shift()); if (n < 0) return NaN; out.push(portNm(pr, n)); r.push(n); } while (/^n?eq$/.test(r[0]) && r.length < 11 && t[0] && !isIp(t[0]) && portNo(pr, t[0]) >= 0) { const n = portNo(pr, t.shift()); out.push(portNm(pr, n)); r.push(n); } return r; };

/* Ход по строке ACL слово за словом: одно и то же правило проверяет ввод и отвечает на «?».
   o: std, v6, multi (в именованном списке у eq несколько портов). Ответ: что можно дальше { w: [[слово или тип, описание]], cr, out } или ошибка { err, at } */
const OPS = [['eq', 'Match only packets on a given port number'], ['gt', 'Match only packets with a greater port number'], ['lt', 'Match only packets with a lower port number'], ['neq', 'Match only packets not on a given port number'], ['range', 'Match only packets in the range of port numbers']];
const PRD = [['<0-255>', 'An IP protocol number'], ['ahp', 'Authentication Header Protocol'], ['eigrp', "Cisco's EIGRP routing protocol"], ['esp', 'Encapsulation Security Payload'], ['gre', "Cisco's GRE tunneling"], ['icmp', 'Internet Control Message Protocol'], ['igmp', 'Internet Gateway Message Protocol'], ['ip', 'Any Internet Protocol'], ['ipinip', 'IP in IP tunneling'], ['nos', 'KA9Q NOS compatible IP over IP tunneling'], ['ospf', 'OSPF routing protocol'], ['pcp', 'Payload Compression Protocol'], ['pim', 'Protocol Independent Multicast'], ['tcp', 'Transmission Control Protocol'], ['udp', 'User Datagram Protocol']];
const PRD6 = [['<0-255>', 'An IPv6 protocol number'], ['ahp', 'Authentication Header Protocol'], ['esp', 'Encapsulation Security Payload'], ['icmp', 'Internet Control Message Protocol'], ['ipv6', 'Any IPv6'], ['tcp', 'Transmission Control Protocol'], ['udp', 'User Datagram Protocol']];
const LOG = ['log', 'Log matches against this entry'], LOGI = ['log-input', 'Log matches against this entry, including input interface'], EST = ['established', 'Match established connections'];
const ICD = { echo: 'Echo (ping)', 'echo-request': 'Echo request (ping)', 'packet-too-big': 'Fragmentation needed and DF set', 'time-exceeded': 'All time exceededs', unreachable: 'All unreachables', redirect: 'All redirects', 'parameter-problem': 'All parameter problems', 'ttl-exceeded': 'TTL exceeded', 'administratively-prohibited': 'Administratively prohibited', 'nd-na': 'Neighbor discovery neighbor advertisements', 'nd-ns': 'Neighbor discovery neighbor solicitations', 'router-advertisement': 'Router discovery advertisements', 'router-solicitation': 'Router discovery solicitations', 'no-admin': 'Administration prohibited destination', 'no-route': 'No route to destination', 'hop-limit': 'Hop limit exceeded in transit', 'mld-query': 'Multicast Listener Discovery Query', 'mld-report': 'Multicast Listener Discovery Report', 'port-unreachable': 'Port unreachable', 'net-unreachable': 'Net unreachable' }, icd = x => ICD[x] || x[0].toUpperCase() + x.slice(1).replace(/-/g, ' ').replace(/\btos\b/, 'TOS');
function aclWalk(t0, { std, v6, multi } = {}) {
  const t = t0.map(x => x.toLowerCase()), out = []; let i = 0;
  const ty = (k, x) => { const m = /^<(\d+)-(\d+)>$/.exec(k); return m ? /^\d+$/.test(x) && +x >= +m[1] && +x <= +m[2] : k === '<ip>' || k === '<mask>' ? isIp(x) : k === '<ip6>' ? isIp6(x) : k === '<pfx6>' ? !!pfx6(x) : false; };
  const ask = (L, cr) => { if (i >= t.length) throw { w: L, cr: !!cr, out }; const x = t[i], W = L.filter(y => y[0][0] !== '<'), ex = W.find(y => y[0] === x), h = W.filter(y => y[0].startsWith(x)), z = L.find(y => y[0][0] === '<' && ty(y[0], x)); const r = ex ? x : z ? x : h.length === 1 ? h[0][0] : null; if (r === null) throw { err: h.length ? 'amb' : 'inv', at: i }; i++; out.push(r); return r; };
  const A = s => { const w = s ? 'source' : 'destination', W = s ? 'Source' : 'Destination'; return v6 ? [['<pfx6>', `IPv6 ${w} prefix x:x::y/<z>`], ['any', 'Any ' + w + ' prefix'], ['host', `A single ${w} host`]] : std ? [['<ip>', 'Address to match'], ['any', 'Any source host'], ['host', 'A single host address']] : [['<ip>', W + ' address'], ['any', `Any ${w} host`], ['host', `A single ${w} host`]]; };
  const addr = (x, s) => { const W = s ? 'Source' : 'Destination'; if (x === 'host') ask([v6 ? ['<ip6>', `IPv6 ${W.toLowerCase()} address x:x::y`] : ['<ip>', std ? 'Host address' : W + ' address']]); else if (x !== 'any' && !v6 && !std) ask([['<mask>', W + ' wildcard bits']]); };
  try {
    ask([['deny', 'Specify packets to reject'], ['permit', 'Specify packets to forward']]);
    if (std) { const x = ask(A(1)); if (x === 'any' || x === 'host') { addr(x, 1); if (ask([LOG], 1)) ask([], 1); } if (ask([['<mask>', 'Wildcard bits'], LOG], 1) !== 'log') ask([LOG], 1); ask([], 1); }
    let x = ask(v6 ? [...PRD6, ...A(1)] : PRD), pr = x, src; if (v6 && (x === 'any' || x === 'host' || ty('<pfx6>', x))) { pr = 'ipv6'; src = x; out.splice(1, 0, 'ipv6'); } else { pr = /^\d+$/.test(x) ? +x === 58 && v6 ? 'icmp' : PNUM[+x] || x : x; src = ask(A(1)); }
    addr(src, 1); const P1 = PN[pr] && [['<0-65535>', 'Port number'], ...PN[pr].map(y => [y[0], `${y[2]} (${y[1]})`])], isP = y => P1.some(z => z[0] === y) || /^\d+$/.test(y);
    /* порты после оператора; вернёт первое слово за ними, если оно уже съедено */
    const port = (op, L, cr) => { ask(P1); if (op === 'range') { ask(P1); return null; } if (!multi || !/^n?eq$/.test(op)) return null; for (let k = 1; k < 10; k++) { const y = ask([...P1, ...L], cr); if (!isP(y)) return y; } return null; };
    let y = ask([...A(0), ...(P1 ? OPS : [])]); if (OPS.some(o => o[0] === y)) y = port(y, A(0)) || ask(A(0)); addr(y, 0);
    let L = [...(pr === 'tcp' ? [EST] : []), LOG, LOGI, ...(v6 ? [['sequence', 'Sequence number for this entry']] : [])]; const IC = pr === 'icmp' ? (v6 ? IC6 : ICMP).map(z => [z, icd(z)]) : [];
    y = ask([...(P1 ? OPS : []), ...(IC.length && !v6 ? [['<0-255>', 'ICMP message type']] : []), ...IC, ...L], 1); if (OPS.some(o => o[0] === y)) y = port(y, L, 1) || ask(L, 1); else if (/^\d+$/.test(y)) { y = ask([['<0-255>', 'ICMP message code'], ...L], 1); if (/^\d+$/.test(y)) y = ask(L, 1); } else if (IC.some(z => z[0] === y)) y = ask(L, 1);
    for (;;) { L = L.filter(z => z[0] !== y && !(/^log/.test(y) && /^(log|est)/.test(z[0]))); if (y === 'sequence') { ask([['<1-4294967294>', 'Sequence number for this entry']]); L = []; } y = ask(L, 1); }
  } catch (e) { if (e instanceof Error) throw e; return e; }
}

/* Разбор строки ACL: возвращает объект и каноничную запись */
function ace(t, std) {
  t = t.map(x => /[A-Z]/.test(x) ? x.toLowerCase() : x); const pick = (l, x) => l.includes(x) ? x : x && l.filter(y => y.startsWith(x)).length === 1 ? l.find(y => y.startsWith(x)) : null;
  const act = pick(['permit', 'deny'], t.shift()); if (!act) return null;
  const e = { act, proto: 'ip' }, out = [act];
  const addr = () => {
    const x = t.shift(); if (!x) return null;
    if ('any'.startsWith(x)) { out.push('any'); return [0, 2 ** 32 - 1]; }
    if ('host'.startsWith(x)) { const i = t.shift(); if (!i || !isIp(i)) return null; out.push('host', i); return [ip2n(i), 0]; }
    if (!isIp(x)) return null;
    if (std && (!t.length || /^log/.test(t[0]))) { out.push(x); return [ip2n(x), 0]; }
    const w = t.shift(); if (!w || !isIp(w)) return null; const h = band(ip2n(x), (~ip2n(w)) >>> 0); out.push(n2ip(h), w); return [h, ip2n(w)]; /* IOS сам обнуляет биты под маской */
  };
  const port = () => ports_(t, e.proto, out);
  if (!std) { e.proto = /^\d+$/.test(t[0] || '') ? +t[0] > 255 ? null : PNUM[+t[0]] || t[0] : pick(PROTO, t[0]); t.shift(); if (!e.proto) return null; out.push(e.proto); }
  if (!(e.src = addr())) return null;
  if (std) e.dst = [0, 2 ** 32 - 1];
  else {
    if (Number.isNaN(e.sp = port())) return null;
    if (!(e.dst = addr())) return null;
    if (Number.isNaN(e.dp = port())) return null;
    if (t[0] && 'established'.startsWith(t[0]) && e.proto === 'tcp') { t.shift(); e.est = 1; out.push('established'); }
    if (e.proto === 'icmp' && ICMP.includes(t[0])) { e.it = t.shift(); out.push(e.it); }
    else if (e.proto === 'icmp' && /^\d+$/.test(t[0] || '')) { let k = +t.shift(); if (/^\d+$/.test(t[0] || '')) k += '/' + +t.shift(); e.it = ICT.find(x => x[1] === '' + k)?.[0] || ('' + k).replace('/', ' '); out.push(e.it); }
  }
  if (t[0] === 'log' || t[0] === 'log-input') out.push(std ? (t.shift(), 'log') : t.shift());
  if (t.length) return null;
  e.txt = out.join(' '); return e;
}
/* Строка IPv6 ACL. Протокол OSPF пишется числом 89: слова для него в IPv6 нет */
const PR6 = ['ipv6', 'tcp', 'udp', 'icmp', 'esp', 'ahp'], IC6 = ['echo-request', 'echo-reply', 'nd-na', 'nd-ns', 'router-advertisement', 'router-solicitation', 'packet-too-big', 'time-exceeded', 'hop-limit', 'unreachable', 'no-route', 'no-admin', 'port-unreachable', 'destination-unreachable', 'parameter-problem', 'mld-query', 'mld-report'];
function ace6(t) {
  t = t.map(x => x.toLowerCase()); const one = (l, x) => l.includes(x) ? x : x && l.filter(y => y.startsWith(x)).length === 1 ? l.find(y => y.startsWith(x)) : null; let seq = 0;
  if ('sequence'.startsWith(t[0] || '-') && /^\d+$/.test(t[1] || '')) { seq = +t[1]; t = t.slice(2); } const act = one(['permit', 'deny'], t.shift()); if (!act) return null; const e = { act, seq }, out = [act];
  const pr = t.shift(); e.proto = /^\d+$/.test(pr || '') ? PNUM[+pr] || (+pr === 58 ? 'icmp' : pr) : one(PR6, pr); if (!e.proto) return null; if (/^\d+$/.test(pr) && !PR6.includes(e.proto)) out.push(pr); else out.push(e.proto);
  const addr = () => { const x = t.shift(); if (!x) return null; if ('any'.startsWith(x)) { out.push('any'); return [0n, 0]; } if ('host'.startsWith(x)) { const i = t.shift(); if (!isIp6(i)) return null; out.push('host', can6(i).toUpperCase()); return [ip2n(i), 128]; } const p = pfx6(x); if (!p) return null; const b = base(ip2n(p.ip), p.len); out.push(n2ip(b).toUpperCase() + '/' + p.len); return [b, p.len]; };
  const port = () => ports_(t, e.proto, out);
  if (!(e.src = addr()) || Number.isNaN(e.sp = port()) || !(e.dst = addr()) || Number.isNaN(e.dp = port())) return null;
  if (t[0] && 'established'.startsWith(t[0]) && e.proto === 'tcp') { t.shift(); e.est = 1; out.push('established'); } if (e.proto === 'icmp' && t[0]) { const i = one(IC6, t[0]); if (i) { t.shift(); e.it = i; out.push(i); } }
  if (t[0] === 'log' || t[0] === 'log-input') out.push(t.shift()); if (t[0] && 'sequence'.startsWith(t[0]) && /^\d+$/.test(t[1] || '')) { e.seq = +t[1]; t = t.slice(2); } if (t.length) return null; e.txt = out.join(' '); return e;
}
const ace6Hit = (e, p) => (e.proto === 'ipv6' || e.proto === p.proto) && inNet(ip2n(p.src), e.src[0], e.src[1]) && inNet(ip2n(p.dst), e.dst[0], e.dst[1]) && pHit(e.sp, p.sport) && pHit(e.dp, p.dport) && (!e.est || p.est) && (!e.it || (p.it ? p.it.includes(e.it) : e.it === 'echo-request' ? !p.est : e.it === 'echo-reply' && !!p.est));
const END6 = ['permit icmp any any nd-na', 'permit icmp any any nd-ns', 'deny ipv6 any any'].map(x => ace6(x.split(' ')));
/* устройство из коробки: кроме заводского имени и выключенных портов, в конфигурации пусто */
const bare = t => /^hostname (Switch|Router)$/m.test(t) && t.split('\n').every(l => /^(hostname (Switch|Router)|interface \S+|end|!|)$|^ +(shutdown|no ip address)$/.test(l));
const cfgEq = (a, b) => { const f = t => t.split('\n').map(l => l.trim()).filter(l => l && l !== '!').join('\n'); return f(a) === f(b); };
const aceHit = (e, p) => {
  const m = (r, ip) => { const w = (~r[1]) >>> 0; return band(ip, w) === band(r[0], w); };
  return (e.proto === 'ip' || e.proto === p.proto) && m(e.src, ip2n(p.src)) && m(e.dst, ip2n(p.dst)) &&
    pHit(e.sp, p.sport) && pHit(e.dp, p.dport) && (!e.est || p.est) && (!e.it || (p.it ? p.it.includes(e.it) : e.it === 'echo' ? !p.est : e.it === 'echo-reply' && !!p.est));
};

/* Модули SFP: мощность передатчика, пороги (верхняя авария, верхнее и нижнее предупреждение, нижняя авария), потери на км и предел длины */
const OPT = { SX: { nm: 850, tx: -5.3, T: [1, -3, -9.5, -13.5], R: [3, 0, -17, -21], km: 3, m: 1000, f: 'mm', n: '1000BaseSX SFP', pid: 'GLC-SX-MMD' }, LX: { nm: 1310, tx: -6, T: [.9, -3, -9.5, -13.5], R: [.7, -1, -20, -24], km: .4, m: 10000, f: 'sm', n: '1000BaseLX SFP', pid: 'GLC-LH-SMD' }, T: { n: '10/100/1000BaseTX SFP', pid: 'GLC-T' } };

/* пароль типа 7: обратимая маскировка, как в IOS. Хеши типов 5, 8 и 9 здесь ненастоящие, но для одного пароля всегда одни и те же */
const K7 = 'dsfd;kfoA,.iyewrkldJKDHSUBsgvca69834ncxv9873254k;fg87', pw7 = s => { let k = s.length % 16; return String(k).padStart(2, '0') + [...s].map(c => (c.charCodeAt(0) & 255 ^ K7.charCodeAt(k++ % 53)).toString(16).toUpperCase().padStart(2, '0')).join(''); };
const pw5 = s => { const A = './0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'; let h = 2166136261, o = ''; for (let i = 0; i < 26; i++) { for (const c of s + i) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; o += A[(h >>> 9) % 64]; } return `$1$${o.slice(0, 4)}$${o.slice(4)}`; };
const un7 = s => { let k = +s.slice(0, 2); return (s.slice(2).match(/../g) || []).map(h => String.fromCharCode(parseInt(h, 16) ^ K7.charCodeAt(k++ % 53))).join(''); };
const pwx = (s, t) => { if (t === 5) return pw5(s); const A = './0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'; let h = 2166136261, o = ''; for (let i = 0; i < 57; i++) { for (const c of s + t + i) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; o += A[(h >>> 9) % 64]; } return `$${t}$${o.slice(0, 14)}$${o.slice(14)}`; };
/* w: запись из конфигурации без слова secret или password («5 $1$…», «7 0822…», «plain») */
const pwEq = (w, s) => { const m = /^(?:([057-9]) )?(\S+)$/.exec(w || ''); return !!m && (/^\$([189])\$/.test(m[2]) ? pwx(s, m[2][1] === '1' ? 5 : +m[2][1]) === m[2] : m[1] === '7' ? un7(m[2]) === s : m[2] === s); };
const NOW = Date.UTC(2026, 2, 5, 3, 14, 7), SEV = ['emergencies', 'alerts', 'critical', 'errors', 'warnings', 'notifications', 'informational', 'debugging'], sevOf = (s, d) => s === undefined ? d : /^\d$/.test(s) ? +s : Math.max(0, SEV.findIndex(x => x.startsWith(s)));
const DSCP = { ef: 46, default: 0, cs1: 8, cs2: 16, cs3: 24, cs4: 32, cs5: 40, cs6: 48, cs7: 56, ...Object.fromEntries([1, 2, 3, 4].flatMap(c => [1, 2, 3].map(d => ['af' + c + d, c * 8 + d * 2]))) }, dscpN = x => /^\d+$/.test(x) ? +x : DSCP[x];

class Net {
  constructor(b, stage = 99) {
    this.b = b; this.stage = stage; this.d = {}; this.peer = {}; this.rt = { err: {}, hsrp: {} }; this.hits = {}; this.svc = b.svc || {}; this.dns = b.dns || {};
    let k = 0;
    for (const n in b.dev) {
      const x = b.dev[n]; k++; if ((x.at || 0) > stage) continue;
      this.d[n] = { n, t: x.t, idx: k, g: [], s: [], ports: [], pc: x.pc ? { ...x.pc } : null, lock: x.lock, label: x.label, tftp: x.tftp ? { ...x.tftp } : null, saved: '', model: x.model, dumb: x.dumb, upt: x.upt, phone: x.phone, rev: x.rev || 0, ...(x.wlc ? { wlc: 1 } : {}), ...(x.lap ? { lap: 1 } : {}), ...(x.wifi ? { wifi: x.wifi === 1 ? {} : x.wifi } : {}) };
    }
    this.lines = []; for (const [a, i, c, j, at, med] of b.links) {
      const I = this.pcLike(a) ? 'Ethernet0' : normIf(i), J = this.pcLike(c) ? 'Ethernet0' : normIf(j);
      if (this.d[a]?.pc && this.d[c]?.pc) { if ((at || 0) <= stage) { const [ph, pc] = this.d[a].phone ? [a, c] : [c, a], l = { a, i: I, b: c, j: J, m: med ? { ...med } : null, o: JSON.stringify(med || null) }; this.lines.push(l); this.d[ph].behind = pc; this.d[pc].via = l; } }
      else if (this.d[a] && this.d[c] && (at || 0) <= stage) { const l = { a, i: I, b: c, j: J, m: med ? { ...med } : null, o: JSON.stringify(med || null) }; this.lines.push(l); this.peer[a + '|' + I] = { d: c, i: J, l }; this.peer[c + '|' + J] = { d: a, i: I, l }; }
      if (this.d[a]) this.addPort(a, I); if (this.d[c]) this.addPort(c, J);
    }
    for (const n in this.d) this.hang(n);
    for (const n in this.d) { for (const p of (b.dev[n].ports || [])) this.addPort(n, normIf(p)); }
    for (const n in this.d) { const d = this.d[n]; if (d.pc) continue; d.ports.sort((a, b) => a.localeCompare(b, 'en', { numeric: true })); for (const p of d.ports) d.s.push({ h: 'interface ' + p, l: [] }); }
    this.dirty = 1;
  }
  pkey(k) { const [n, i] = k.split('|'); return n + '|' + (normIf(i || '') || i); }
  /* компьютер воткнут в телефон: для сети он сидит на том же порту коммутатора, только без метки */
  hang(ph) { const w = this.d[ph].behind, p = this.peer[ph + '|Ethernet0']; if (w && p) this.peer[w + '|Ethernet0'] = { d: p.d, i: p.i, l: this.d[w].via, via: ph }; }
  /* все, кто сидит за портом: телефон и компьютер за ним */
  ends(n, i) { const p = this.peer[n + '|' + i]; return !p ? [] : [p.d, this.d[p.d].behind].filter(Boolean); }
  /* голосовой VLAN телефон узнаёт от коммутатора по CDP или LLDP-MED; pc.vlan задан на самом телефоне */
  pvl(n) { const p = this.peer[n + '|Ethernet0'], m = this.d[n].phone && p && this.sw(p.d) && this.L(this.isec(p.d, p.i), /^switchport voice vlan (\d+)/); return this.d[n].phone && this.d[n].pc.vlan || (m && (this.cdpOn(p.d, p.i) || this.gl(p.d, /^lldp run$/) && !this.L(this.isec(p.d, p.i), /^no lldp transmit$/)) ? +m[1] : null); }
  cdpOn(n, i) { return !this.gl(n, /^no cdp run$/) && !this.L(this.isec(n, i), /^no cdp enable$/); }
  addPort(n, p) { if (!this.d[n].ports.includes(p)) this.d[n].ports.push(p); }
  pcLike(n) { return 'pvn'.includes(this.b.dev[n].t); }
  sw(n) { return 'sm'.includes(this.d[n].t); }
  sec(n, h) { return this.d[n].s.find(s => s.h === h); }
  secs(n, re) { return this.d[n].s.filter(s => re.test(s.h)); }
  isec(n, i) { return this.sec(n, 'interface ' + i); }
  gl(n, re) { for (const l of this.d[n].g) { const m = re.exec(l); if (m) return m; } return null; }
  L(s, re) { if (s) for (const l of s.l) { const m = re.exec(l); if (m) return m; } return null; }
  mac(n, i) { const d = this.d[n]; if (d.pc && d.pc.mac) return d.pc.mac; const h = (d.idx * 4919 + 40961 + (this.b.macs?.[n] || 0)).toString(16).padStart(4, '0').slice(-4); const p = d.ports.indexOf(i) + 1; return (d.pc ? '3c52.82' : '0c75.bd') + h.slice(0, 2) + '.' + h.slice(2) + (p > 0 ? p : 0).toString(16).padStart(2, '0'); }

  /* ---------- физика и L2 ---------- */
  shut(n, i) { return !this.d[n].pc && !!this.L(this.isec(n, i), /^shutdown$/); }
  err(n, i) { return this.rt.err[n + '|' + i]; }
  raw(n, i) {
    const p = this.peer[n + '|' + i]; if (!p) return false;
    if (this.shut(n, i) || this.shut(p.d, p.i) || this.err(n, i) || this.err(p.d, p.i)) return false;
    if (this.d[n].off || this.d[p.d].off || this.noPoe(n, i) || this.noPoe(p.d, p.i)) return false;
    const a = this.spd(n, i), b = this.spd(p.d, p.i), q = this.phy(n, i); if (!q.up || p.l.m && (q.only ? [a, b].some(x => x && +x !== q.only) : +a > q.cap || +b > q.cap)) return false; if (q.only && !!this.L(this.isec(n, i), /^speed nonegotiate$/) !== !!this.L(this.isec(p.d, p.i), /^speed nonegotiate$/)) return false; return !(a && b && a !== b);
  }
  /* ---------- среда: кабель и модули ---------- */
  /* p.l.m: { t: cat | mm | sm, m: метры, x: кроссовый, pr: целых пар, sa, sb: модули на концах A и B, sw: волокна не перекрещены, db: лишнее затухание } */
  lineOf(k) { const [d, i] = k.split('|'); return this.peer[d + '|' + (this.d[d]?.pc ? 'Ethernet0' : normIf(i || ''))]?.l; }
  setMed(l, f) { l.m = { ...l.m, ...f }; for (const k in l.m) if (!l.m[k] || k === 'pr' && l.m[k] > 2) delete l.m[k]; }
  sfp(n, i) { const l = this.peer[n + '|' + i]?.l; return l?.m?.[l.a === n && l.i === i ? 'sa' : 'sb']; }
  fib(n, i) { return /m$/.test(this.peer[n + '|' + i]?.l.m?.t); }
  /* свет на приёмнике порта, дБм; -40 значит темно */
  rx(n, i) {
    const p = this.peer[n + '|' + i], m = p?.l.m, a = OPT[this.sfp(n, i)], b = OPT[p && this.sfp(p.d, p.i)]; if (!a?.nm || !b?.nm || !this.fib(n, i) || m.sw || this.shut(p.d, p.i) || this.d[p.d].off) return -40;
    return Math.max(-40, Math.round((this.rx1(m, b) - (a !== b ? 25 : 0)) * 10) / 10); /* чужую длину волны приёмник почти не видит */
  }
  /* up: линк возможен, cap: предел скорости, crc: кадры приходят битыми, only: другой скорости модуль не умеет */
  phy(n, i) {
    const p = this.peer[n + '|' + i], m = p?.l.m || {}, cap = /^Fast/.test(i) || p && /^Fast/.test(p.i) ? 100 : /^Ten/.test(i) && p && /^Ten/.test(p.i) ? 10000 : 1000; if (!p) return { up: false, cap };
    const a = this.sfp(n, i), b = this.sfp(p.d, p.i);
    if (!this.fib(n, i)) { const nx = (d, j) => !this.d[d].pc && (!!this.L(this.isec(d, j), /^no mdix auto$/) || !!p.l.m && !!this.spd(d, j) && !!this.L(this.isec(d, j), /^duplex (full|half)$/)) /* auto-MDIX работает, только пока скорость и дуплекс auto */, like = this.sw(n) === this.sw(p.d); return { up: !OPT[a]?.nm && !OPT[b]?.nm && !(m.m > 160) && !(nx(n, i) && nx(p.d, p.i) && like !== !!m.x), cap: m.pr ? 100 : cap, crc: m.m > 100 }; }
    const o = OPT[a], q = OPT[b]; if (!o?.nm || !q?.nm || o !== q || m.sw || m.m > (m.t === 'mm' ? Math.min(o.m, o.f === 'mm' ? 1000 : 550) : o.m)) return { up: false, cap, only: 1000 };
    const w = this.rx1(m, o) - o.R[2]; return { up: w >= o.R[3] - o.R[2], cap, only: 1000, crc: w < 0 };
  }
  /* сколько света доходит при включённых портах */
  rx1(m, o) { return o.tx - .6 - (m.m || 0) / 1000 * o.km - (m.db || 0) - (o.f === 'mm' && m.t === 'sm' ? 18 : 0); }
  /* скорость, о которой договорились концы */
  speed(n, i) { const p = this.peer[n + '|' + i], h = (d, j) => this.L(this.isec(d, j), /^duplex half$/); return Math.min(h(n, i) || p && h(p.d, p.i) ? 100 : 1e4, +this.spd(n, i) || +(p && this.spd(p.d, p.i)) || 1e4, this.phy(n, i).cap); }
  /* бюджет PoE: сначала порты static, потом устройства в том порядке, в каком они записаны в poe.on. Кому не хватило, тот в power-deny */
  poe(n) {
    const q = this.b.dev[n].poe, o = {}; if (!q) return o; let left = q.max; const cf = {}, on = Object.fromEntries(Object.entries(q.on).map(([i, w]) => [normIf(i), w])), real = Object.fromEntries(Object.entries(q.real || {}).map(([i, w]) => [normIf(i), w]));
    for (const p of q.ports) { const i = normIf(p), m = this.L(this.isec(n, i), /^power inline (auto|never|static)(?: max (\d+))?/); cf[i] = { a: m?.[1] || 'auto', max: m?.[2] ? m[2] / 1000 : q.top || 30 }; }
    const cons = i => +(this.L(this.isec(n, i), /^power inline consumption (\d+)/)?.[1] || 0) / 1000;
    const need = i => { if (cf[i].a === 'never' || this.shut(n, i) || !this.peer[n + '|' + i] || !on[i]) return null; const c = cons(i); return { w: c || on[i], low: !!(c && c < (real[i] ?? Math.min(on[i], 8)) - 1e-6) }; };
    for (const i in cf) { const c = cf[i], x = need(i); o[i] = { a: c.a, max: c.max, w: 0, st: 'off' }; if (c.a !== 'static' || this.shut(n, i)) continue; if (c.max > left + 1e-6) { if (x) o[i].st = 'power-deny'; continue; } left -= o[i].w = c.max; if (x) o[i].st = x.low || x.w > c.max ? 'power-deny' : 'on'; }
    for (const i in on) { if (!cf[i] || cf[i].a === 'static') continue; const x = need(i); if (!x) continue; if (x.low || x.w > left + 1e-6 || x.w > cf[i].max) o[i].st = 'power-deny'; else { left -= o[i].w = x.w; o[i].st = 'on'; } }
    return o;
  }
  /* за портом устройство, которое питается по кабелю, а питание на порту выключено */
  noPoe(n, i) { const p = this.peer[n + '|' + i]; return !!p && !!(this.b.dev[p.d].ap || this.d[p.d].phone && !this.d[p.d].pc.adapter) && (!!this.L(this.isec(n, i), /^power inline never$/) || this.poe(n)[i]?.st === 'power-deny'); }
  /* плохой кабель или слабый свет: линк есть, кадры приходят битыми */
  crc(n, i) { const p = this.peer[n + '|' + i]; return !!p && !!(this.d[p.d].pc?.cable || p.l.m && this.phy(n, i).crc) && this.up(n, i); }
  spd(n, i) { const m = this.L(this.isec(n, i), /^speed (\d+)/); return m && m[1]; }
  /* pc.port: компьютер переставили в другой порт того же коммутатора */
  replug(n) { const w = this.d[n].pc?.port, p = this.peer[n + '|Ethernet0']; if (!w || !p || p.i === normIf(w) && !p.via) return; if (p.via) delete this.d[p.via].behind; else delete this.peer[p.d + '|' + p.i]; const i = normIf(w), l = p.l; l[l.a === n ? 'j' : 'i'] = i; this.addPort(p.d, i); this.peer[p.d + '|' + i] = { d: n, i: 'Ethernet0', l }; this.peer[n + '|Ethernet0'] = { d: p.d, i, l }; this.hang(n); }
  dup(n, i) { const m = this.L(this.isec(n, i), /^duplex (full|half)/); if (m) return m[1]; const p = this.peer[n + '|' + i]; if (!p) return 'auto'; const q = this.L(this.isec(p.d, p.i), /^duplex (full|half)/); return !q ? 'full' : /^100?$/.test(this.spd(p.d, p.i)) ? 'half' : q[1]; } /* согласование молчит, только когда на той стороне прибиты и скорость 10 или 100, и дуплекс */
  dupBad(n, i) { const p = this.peer[n + '|' + i]; return !!p && this.raw(n, i) && this.dup(n, i) !== this.dup(p.d, p.i); }
  cg(n, i) { const m = this.L(this.isec(n, i), /^channel-group (\d+) mode (\S+)/); return m && { g: m[1], m: m[2] }; }
  chan(n, i) {
    const a = this.cg(n, i), p = this.peer[n + '|' + i], b = p && this.cg(p.d, p.i); if (!a && !b) return null;
    /* PAgP без ответа, в том числе против LACP и on, оставляет свои порты работать поодиночке. LACP без ответа их приостанавливает */
    const pg = x => !x || /^(auto|desirable)$/.test(x.m), own = pg(a) && (a || pg(b)) && 'I'; if (!a || !b) return own || 's';
    const k = [a.m, b.m].sort().join(); if (!['active,active', 'active,passive', 'on,on', 'desirable,desirable', 'auto,desirable'].includes(k)) return own || 's'; if (a.m === 'on') return 'P';
    /* LACP и PAgP собирают в агрегат только порты к одному соседу и в одну его группу */
    const lead = (m, x, g) => { for (const j of this.d[m].ports) { const c = this.cg(m, j), q = c && c.g === g && this.peer[m + '|' + j], e = q && this.cg(q.d, q.i); if (e && this.raw(m, j)) return q.d + e.g; } return x; };
    return lead(n, p.d + b.g, a.g) === p.d + b.g && lead(p.d, n + a.g, b.g) === n + a.g ? 'P' : 's';
  }
  /* канал не собрался: приостановленный конец не принимает и не шлёт кадры, даже если второй работает поодиночке */
  sus(n, i) { const p = this.peer[n + '|' + i]; return this.chan(n, i) === 's' || !!p && this.chan(p.d, p.i) === 's'; }
  /* port-security restrict и protect: порт жив, но кадры чужого MAC отбрасываются */
  psOk(s) { return s.l.map(l => /port-security mac-address (?:sticky )?([\da-f.]{14})/.exec(l)?.[1]).filter(Boolean); }
  /* на порту первыми занимают места записанные адреса, потом телефон, потом компьютер за ним */
  psOver(n, i, dev) { const s = this.isec(n, i), mx = +(this.L(s, /^switchport port-security maximum (\d+)/)?.[1] || 1), ok = this.psOk(s); let k = ok.length; for (const x of this.ends(n, i)) { const m = this.mac(x, 'Ethernet0'); if (ok.includes(m)) { if (x === dev) return false; continue; } if (k++ >= mx) { if (x === dev) return true; } else if (x === dev) return false; } return false; }
  psDrop(n, i, dev) {
    if (this.dx) { const q = this.dx[n + '|' + i]; if (q) { const x = q[dev || this.peer[n + '|' + i]?.d]; if (x && !x.ok) return true; } }
    const p = this.peer[n + '|' + i], s = this.sw(n) && this.isec(n, i); if (!s || !p || !this.d[p.d].pc || !this.L(s, /^switchport port-security$/) || !this.L(s, /violation (restrict|protect)/)) return false;
    return this.psOver(n, i, dev || p.d);
  }
  up(n, i) {
    if (this.d[n].wifi) return !!this.air?.[n]?.ok;
    if (!this.raw(n, i)) return false; const c = this.chan(n, i); if (c === 's') return this.cg(n, i)?.m === 'on'; /* сторона on не ждёт партнёра и считает канал живым */
    if (c === 'P') { const p = this.peer[n + '|' + i]; if (this.shut(n, 'Port-channel' + this.cg(n, i).g) || this.shut(p.d, 'Port-channel' + this.cg(p.d, p.i).g)) return false; }
    return true;
  }
  isSwp(n, i) { return this.sw(n) && /^(Gig|Fast|Port|Ten|Two)/.test(i) && !this.L(this.isec(n, i), /^no switchport$/); }
  pcfg(n, i) { const c = this.cg(n, i); return c && this.chan(n, i) === 'P' ? this.isec(n, 'Port-channel' + c.g) || this.isec(n, i) : this.isec(n, i); }
  adm(n, i) { const m = this.L(this.pcfg(n, i), /^switchport mode (access|trunk|dynamic \S+)/); return m ? m[1] : 'dynamic auto'; }
  mode(n, i) {
    if (this.d[n].dumb) return 'trunk'; /* неуправляемый: метки не читает, пропускает как есть, кадры без метки общие для всех портов */
    const a = this.adm(n, i); if (!a.startsWith('dyn')) return a;
    const p = this.peer[n + '|' + i]; if (!p || !this.sw(p.d) || !this.isSwp(p.d, p.i) || this.d[p.d].dumb || this.L(this.pcfg(p.d, p.i), /^switchport nonegotiate$/) || this.dtpDom(n, i)) return 'access';
    const b = this.adm(p.d, p.i); return b === 'trunk' || b === 'dynamic desirable' || (a === 'dynamic desirable' && b !== 'access') ? 'trunk' : 'access';
  }
  /* DTP не договаривается, если домены VTP заданы и разные */
  dtpDom(n, i) { const p = this.peer[n + '|' + i], a = this.vtp(n).dom, b = p && this.sw(p.d) && this.vtp(p.d).dom; return !!a && !!b && a !== b; }
  avl(n, i) { const w = this.dx?.[n + '|' + i]?.vlan; if (w) return w; const m = this.L(this.pcfg(n, i), /^switchport access vlan (\d+)/); return m ? +m[1] : 1; }
  nat1(n, i) { const m = this.L(this.pcfg(n, i), /^switchport trunk native vlan (\d+)/); return m ? +m[1] : 1; }
  allowed(n, i) { const m = this.L(this.pcfg(n, i), /^switchport trunk allowed vlan (\S+)/); return m ? vlist(m[1]) : null; }
  hasV(n, v) { if (v === 1 || this.d[n].dumb) return true; if (reservedVlan(v)) return false; const s = this.sec(n, 'vlan ' + v); return !!s && !this.L(s, /^(shutdown|state suspend)$/); }
  /* сессии SPAN: { id: { src: [{ i | v, dir }], dst, rep } }. Порт назначения обычные кадры не носит */
  spans(n) {
    const o = {}; for (const l of this.d[n].g) { if (l[0] !== 'm') continue; const m = /^monitor session (\d+) (source|destination) (interface|vlan) (\S+)(?: (.+))?$/.exec(l); if (!m) continue; const s = o[m[1]] ||= { src: [], dst: null }; if (m[2][0] === 'd') { s.dst = m[4]; s.rep = m[5]?.startsWith('encap'); } else for (const x of m[3] === 'vlan' ? vlist(m[4]) : [m[4]]) s.src.push({ [m[3] === 'vlan' ? 'v' : 'i']: x, dir: m[5] || 'both' }); }
    return o;
  }
  spanTo(n, i) { return this.d[n].g.some(l => l[0] === 'm' && l.startsWith('monitor') && Object.values(this.spans(n)).some(s => s.dst === i && s.src.length)); }
  /* undefined: VLAN через порт не идёт, null: без тега, число: тег */
  tagOut(n, i, v) { return this.deaf(n, i, v) ? undefined : this.tag0(n, i, v); }
  tag0(n, i, v) {
    if (!this.hasV(n, v) || this.spanTo(n, i)) return undefined;
    if (this.mode(n, i) === 'access') return this.avl(n, i) === v ? null : this.voice(n, i) === v ? v : undefined;
    const a = this.allowed(n, i); if (a && !a.has(v)) return undefined; return this.nat1(n, i) === v ? null : v;
  }
  voice(n, i) { const m = !this.d[n].dumb && this.L(this.pcfg(n, i), /^switchport voice vlan (\d+)/); return m ? +m[1] : 0; }
  /* STP держит порт закрытым для VLAN: guard, разный native или запасной порт в тот же сегмент. В шторме не проходит ничего */
  deaf(n, i, v) { if (this.nostp) return false; const x = this.stpAll(v); return x.dead.size > 0 && (x.dead.has(n) || x.dead.has(n + '|' + (this.chan(n, i) === 'P' ? 'Port-channel' + this.cg(n, i).g : i))); }
  vlanIn(n, i, tag) { const v = this.vin0(n, i, tag); return v && this.deaf(n, i, v) ? 0 : v; }
  vin0(n, i, tag) {
    let v; if (this.spanTo(n, i)) return 0; if (this.mode(n, i) === 'access') { if (tag != null && tag !== this.voice(n, i)) return 0; v = tag != null ? tag : this.avl(n, i); }
    else { v = tag == null ? this.nat1(n, i) : tag; const a = this.allowed(n, i); if (a && !a.has(v)) return 0; }
    return this.hasV(n, v) ? v : 0;
  }
  /* m.uni: сторона (a или b), которая перестала слышать соседа, хотя линк горит: оборвана одна жила за конвертером . hears(n, i): доходит ли до соседа то, что шлёт порт n|i */
  hears(n, i) { const p = this.peer[n + '|' + i], u = p?.l.m?.uni; return !u || (p.l.a === n && p.l.i === i ? 'a' : 'b') === u; }
  swPorts(n) { return this.d[n].ports.filter(p => this.isSwp(n, p)); }

  /* Все L3-интерфейсы в широковещательном домене интерфейса f */
  bcast(f) {
    const key = f.dev + '|' + f.n; if (this.bc[key]) return this.bc[key];
    const res = this.bc[key] = [], seen = new Set(), q = [];
    if (!f.up) return res;
    const add = (x, path) => { if (x && x.up && x !== f && !res.some(r => r.f === x)) res.push({ f: x, path }); };
    if (f.kind === 'tun') { const p = this.tunPeer(f); if (p) add(p, []); return res; }
    const rx = (n, i, tag, path) => {
      if (this.isSwp(n, i)) { const v = this.vlanIn(n, i, tag); if (v) q.push([n, v, i, path]); return; }
      const own = tag == null ? this.l3[n].find(x => x.kind === 'sub' && x.par === i && x.natv) || this.l3[n].find(x => x.n === i && x.kind === 'phys') : this.l3[n].find(x => x.kind === 'sub' && x.par === i && x.vlan === tag && !x.natv);
      add(own, path); if (this.air && this.d[n].lap) this.airTag(n, tag, x => add(this.l3[x][0], path));
    };
    const tx = (n, i, tag, path) => { if (this.up(n, i) && !this.sus(n, i)) { const p = this.peer[n + '|' + i], w = this.d[p.d].behind, hear = this.hears(n, i), pc = this.d[n].pc ? n : undefined; if (hear && !this.psDrop(n, i) && !this.psDrop(p.d, p.i, pc)) rx(p.d, p.i, tag, path); if (w && !this.psDrop(n, i, w)) rx(w, 'Ethernet0', tag, path); if (pc && !tag) for (const x of this.ends(p.d, p.i)) if (x !== n && !this.psDrop(p.d, p.i, n)) rx(x, 'Ethernet0', null, path); } };
    const aw = this.air?.[f.dev]; if (aw) { if (!aw.ok) return res; if (aw.local) { this.airTag(aw.ap, aw.tag, x => { if (x !== f.dev && !aw.p2p) add(this.l3[x][0], []); }); if (aw.tag === null) add(this.l3[aw.ap][0], []); tx(aw.ap, 'Ethernet0', aw.tag, []); } else q.push([aw.wlc, aw.vlan, null, []]); }
    else if (f.kind === 'svi') q.push([f.dev, f.vlan, null, []]);
    else if (f.kind === 'phys') tx(f.dev, f.n, null, []);
    else if (f.kind === 'sub') tx(f.dev, f.par, f.natv ? null : f.vlan, []);
    while (q.length) {
      const [n, v, from, path] = q.shift(); if (seen.has(n + v)) continue; seen.add(n + v);
      add(this.l3[n].find(x => x.kind === 'svi' && x.vlan === v), path); if (this.air && this.d[n].wlc && this.hasV(n, v)) this.airCen(n, v, x => { if (!(aw?.p2p && aw.wlc === n)) add(this.l3[x][0], path); });
      for (const i of this.swPorts(n)) if (i !== from) { const t = this.tagOut(n, i, v); if (t !== undefined) tx(n, i, t, [...path, { sw: n, i, v }]); }
    }
    return res;
  }

  /* ---------- пересчёт ---------- */
  touch() { this.dirty = 1; this.stpC = {}; if (this.hold) return; /* конфигурация ещё загружается */ this.vtpSync(); this.errd(); this.lgSync(); this.stpC = {}; }
  lgOn(n, i) { const g = this.L(this.pcfg(n, i), /^spanning-tree guard (\S+)/)?.[1]; return g === 'loop' || !g && !!this.gl(n, /^spanning-tree loopguard default$/) && !this.edge(n, i); }
  /* loop guard закрывает порт, который слышал BPDU и перестал. Если его включили, когда порт уже оглох, или порт перезапустили, он ничего не заметит: rt.lgx */
  lgSync() {
    const was = this.lgWas, now = this.lgWas = {}, X = this.rt.lgx ||= {}; for (const k in X) { const [n, i] = k.split('|'); if (!this.d[n] || !this.lgOn(n, i)) delete X[k]; }
    for (const n in this.d) if (this.sw(n) && !this.d[n].dumb && (this.gl(n, /^spanning-tree loopguard default$/) || this.d[n].s.some(s => s.l.includes('spanning-tree guard loop')))) for (const i of this.d[n].ports) {
      const p = this.peer[n + '|' + i], k = n + '|' + i; if (!p || !this.lgOn(n, i)) continue; const deaf = !this.hears(p.d, p.i) || !this.d[p.d].pc && this.bfil(p.d, p.i), off = this.shut(n, i) || this.shut(p.d, p.i); now[k] = off ? 2 : 1; if (!deaf) delete X[k]; else if (was && was[k] !== 1) X[k] = 1;
    }
    if (!Object.keys(X).length) delete this.rt.lgx;
  }
  recov(n, why) { return why !== 'cut' && this.d[n].g.some(l => l === 'errdisable recovery cause all' || l === 'errdisable recovery cause ' + why.split(' ')[0]); }
  /* порт без ожидания STP: portfast на порту доступа, portfast trunk, portfast default, голосовой VLAN включает его сам */
  edge(n, i) { const s = this.isec(n, i), a = this.mode(n, i) === 'access'; return !this.L(s, /^spanning-tree portfast disable$/) && (!!this.L(s, /^spanning-tree portfast trunk$/) || a && !!(this.L(s, /^spanning-tree portfast$/) || this.gl(n, /^spanning-tree portfast default$/) || this.voice(n, i))); }
  bfil(n, i) { return !!this.L(this.pcfg(n, i), /^spanning-tree bpdufilter enable$/); }
  /* приходят ли на порт BPDU от чужого коммутатора */
  bpdu(n, i) { const p = this.peer[n + '|' + i]; if (!p || this.d[p.d].pc) return !!this.d[p?.d]?.pc?.loop; return this.sw(p.d) && (this.trans(p.d, 1) ? this.up(n, i) && this.seg(n, i, this.avl(n, i)).some(x => !this.bfil(x.n, x.i)) : !this.bfil(p.d, p.i) && this.hears(p.d, p.i)); }
  errd() {
    for (const k in this.rt.err) { const [n, i] = k.split('|'); if (this.d[n] && this.recov(n, this.rt.err[k])) { delete this.rt.err[k]; this.stpC = {}; } }
    for (const n in this.d) if (this.sw(n) && !this.d[n].wlc && !this.gl(n, /^no spanning-tree etherchannel guard misconfig$/)) { const G = {}; for (const i of this.d[n].ports) { const c = this.cg(n, i); if (c?.m === 'on' && this.raw(n, i)) (G[c.g] ||= []).push(i); } for (const g in G) if (G[g].length > 1 && G[g].every(i => { const p = this.peer[n + '|' + i]; return this.sw(p.d) && !this.d[p.d].dumb && !this.cg(p.d, p.i) && !this.bfil(p.d, p.i); })) for (const i of G[g]) this.rt.err[n + '|' + i] = 'channel-misconfig (STP)'; }
    for (const n in this.d) if (this.sw(n)) for (const i of this.d[n].ports) {
      const k = n + '|' + i, s = this.isec(n, i), p = this.peer[k];
      if (this.shut(n, i)) { delete this.rt.err[k]; continue; }
      if (!p || this.rt.err[k] || this.shut(p.d, p.i)) continue;
      const guard = !this.bfil(n, i) && (this.L(s, /^spanning-tree bpduguard enable$/) || this.gl(n, /^spanning-tree portfast bpduguard default$/) && !this.L(s, /^spanning-tree bpduguard disable$/) && this.edge(n, i));
      if (guard && this.bpdu(n, i)) this.rt.err[k] = 'bpduguard';
      if (this.L(s, /^switchport port-security$/) && this.d[p.d].pc) {
        for (const x of this.ends(n, i)) {
          if (this.rt.err[k] || this.psOk(s).includes(this.mac(x, 'Ethernet0'))) continue;
          if (this.psOver(n, i, x)) { if (!this.L(s, /violation (restrict|protect)/)) this.rt.err[k] = 'psecure-violation'; } else if (this.L(s, /mac-address sticky$/)) s.l.push('switchport port-security mac-address sticky ' + this.mac(x, 'Ethernet0'));
        }
      }
    }
  }
  /* ---------- VTP ---------- */
  vtp(n) { const g = re => this.gl(n, re)?.[1]; return { dom: g(/^vtp domain (\S+)/) || '', mode: g(/^vtp mode (\S+)/) || 'server', pw: g(/^vtp password (\S+)/) || '', ver: g(/^vtp version (\d)/) || '1', rev: this.d[n].rev || 0 }; }
  /* база VLAN с большей ревизией затирает чужую в том же домене, чья бы она ни была. Ревизию даёт только правка на сервере */
  vtpSync() {
    const W = Object.keys(this.d).filter(n => this.sw(n) && !this.d[n].dumb); if (!W.some(n => this.gl(n, /^vtp domain /))) return;
    const db = n => this.d[n].s.filter(s => /^vlan \d+$/.test(s.h) && +s.h.slice(5) < 1006), sig = n => JSON.stringify(db(n).map(s => s.h + s.l).sort());
    for (const n of W) { const d = this.d[n], v = this.vtp(n), s = sig(n); if (/^(tr|of)/.test(v.mode)) d.rev = 0; else if (d.vsig !== undefined && d.vsig !== s && v.dom && v.mode === 'server') { d.rev = (d.rev || 0) + 1; d.vby = n; } d.vsig = s; }
    for (let k = 0; k < W.length + 1; k++) {
      let ch = 0; for (const y of W) {
        const a = this.vtp(y); if (!a.dom || /^(tr|of)/.test(a.mode)) continue; const seen = new Set([y]), q = [y];
        while (q.length) { const n = q.shift(); for (const i of this.swPorts(n)) {
          const p = this.peer[n + '|' + i]; if (!p || seen.has(p.d) || !W.includes(p.d) || !this.isSwp(p.d, p.i) || !this.up(n, i) || this.sus(n, i) || this.mode(n, i) !== 'trunk' || this.mode(p.d, p.i) !== 'trunk') continue; const x = p.d, d = this.d[x], b = this.vtp(x); seen.add(x);
          if (b.mode === 'transparent') { q.push(x); continue; } if (b.mode === 'off') continue; if (!b.dom && a.pw === b.pw) { d.g.push('vtp domain ' + a.dom); b.dom = a.dom; ch = 1; } if (b.dom !== a.dom || b.pw !== a.pw) continue; q.push(x);
          if (a.rev > b.rev) { d.s = d.s.filter(s => !db(x).includes(s)).concat(db(y).map(s => ({ h: s.h, l: s.l.slice() }))); d.rev = a.rev; d.vsig = sig(x); d.vby = this.d[y].vby || y; ch = 1; }
        } }
      }
      if (!ch) break;
    }
  }
  get S() { if (this.dirty) { this.dirty = 0; this.calc(); } return this; }
  calc() {
    this.bc = {}; this.stpC = {}; this.l3 = {}; this.rib = {}; this.rec = {}; this.nbr = {}; this.lease = {}; this.bgpT = {}; this.rib6 = {}; this.nbr6 = {}; this.l6 = {}; this.dfail6 = {}; this.ras6 = {}; this.rc = {};
    const w6 = l => l.startsWith('ipv6'); this.v6 = Object.values(this.d).some(d => d.pc ? d.pc.ip6 : d.g.some(w6) || d.s.some(s => w6(s.h) || s.l.some(w6))); /* пока IPv6 нигде нет, он ничего не стоит */
    for (const n in this.d) this.l3[n] = this.build(n);
    const fx = this.scan(), h0 = fx.trk && { ...this.rt.hsrp }; this.vpn = null; this.trk = null; this.dx = null; this.air = null; this.bnd = null; this.ntM = {}; this.qm = null; this.dai = fx.dai;
    this.hs(); this.wait = {};
    const run = () => { this.bc = {}; for (const n in this.d) this.rib[n] = this.ribBase(n); this.tunState(); this.bc = {}; for (const n in this.d) this.rib[n] = this.ribBase(n); this.ospf(); this.bgp(); this.late(); if (this.v6) { this.dad(); for (const n in this.d) this.rib6[n] = this.ribBase(n, 6); this.ospf(6); this.late(6); } };
    run(); if (Object.keys(this.d).some(n => this.bgpT[n] && this.oprocs(n).some(s => this.L(s, /^default-information/)))) run(); /* default из BGP попадает в OSPF со второго прохода */
    let again = 0;
    for (const n in this.d) for (const f of this.l3[n]) if (f.kind === 'tun' && f.up && f.tdst) { const r = this.look(n, f.tdst); if (r && r.ifn === f.n) { this.rec[n + '|' + f.n] = 1; again = 1; } }
    if (again) run(); if (fx.trk) this.tracks(run, h0);
    if (Object.keys(this.bas).length || this.rt.sessions) this.bgpStats();
    if (fx.dx) { this.dxRun(); this.bc = {}; }
    this.dhcp(); if (fx.air && this.airRun) { this.airRun(); this.bc = {}; this.dhcp(1); } if (fx.vpn) this.vpnRun(); if (this.v6) this.auto6();
  }
  build(n) {
    const d = this.d[n], r = [];
    if (d.pc) return [{ dev: n, n: 'Ethernet0', ...(this.pvl(n) ? { kind: 'sub', par: 'Ethernet0', vlan: this.pvl(n) } : { kind: 'phys' }), ip: d.pc.dhcp || !interfaceIp(d.pc.ip) ? null : d.pc.ip, len: d.pc.len, up: this.up(n, 'Ethernet0'), s: { l: [] }, v6: this.v6 ? this.pc6(n) : [] }];
    for (const s of d.s) {
      const m = /^interface (\S+)$/.exec(s.h); if (!m) continue; const i = m[1], addr = this.L(s, /^ip address (\S+) (\S+)$/), a = addr && interfaceIp(addr[1]) ? addr : null;
      const f = { dev: n, n: i, s, ip: a ? a[1] : null, len: a ? m2l(a[2]) : 0, adm: !this.L(s, /^shutdown$/) };
      const g = re => this.L(s, re)?.[1];
      f.in = g(/^ip access-group (\S+) in/); f.out = g(/^ip access-group (\S+) out/); f.nat = g(/^ip nat (inside|outside)/); f.mss = +g(/^ip tcp adjust-mss (\d+)/) || 0;
      f.cmap = g(/^crypto map (\S+)/); f.mtu = +g(/^mtu (\d+)/) || 1500; f.ipmtu = +g(/^ip mtu (\d+)/) || 0;
      if (/^Vlan/.test(i)) { f.kind = 'svi'; f.vlan = +i.slice(4); f.up = f.adm && this.hasV(n, f.vlan) && this.swPorts(n).some(p => this.up(n, p) && this.tag0(n, p, f.vlan) !== undefined); }
      else if (/^Loop/.test(i)) { f.kind = 'loop'; f.up = f.adm; }
      else if (/^Tunnel/.test(i)) { f.kind = 'tun'; f.up = false; f.tsrc = g(/^tunnel source (\S+)/); f.tdst = g(/^tunnel destination (\S+)/); f.key = g(/^tunnel key (\d+)/) || ''; f.prof = g(/^tunnel protection ipsec profile (\S+)/); f.vti = !!g(/^tunnel mode (ipsec) ipv4/); if (!f.ipmtu) f.ipmtu = f.prof ? 1438 : 1476; }
      else if (/\.\d+$/.test(i)) { f.kind = 'sub'; f.par = i.replace(/\.\d+$/, ''); const e = this.L(s, /^encapsulation dot1Q (\d+)( native)?/); f.vlan = e ? +e[1] : 0; f.natv = !!(e && e[2]); f.up = f.adm && this.up(n, f.par); }
      else { f.kind = 'phys'; f.swp = this.isSwp(n, i); f.up = this.up(n, i); if (f.swp) f.ip = null; }
      f.v6 = this.v6 && !f.swp ? this.adr6(n, f) : []; if (this.v6) { f.in6 = g(/^ipv6 traffic-filter (\S+) in$/); f.out6 = g(/^ipv6 traffic-filter (\S+) out$/); f.mtu6 = +g(/^ipv6 mtu (\d+)/) || 0; f.mss6 = +g(/^ipv6 tcp adjust-mss (\d+)/) || 0; }
      r.push(f);
    }
    return r;
  }
  /* ---------- IPv6: адреса ---------- */
  adr6(n, f) {
    const o = [], id = () => eui(this.mac(n, /^(Tun|Loop)/.test(f.n) ? this.d[n].ports[0] : f.par || f.n)); let on = 0, ll = null;
    for (const l of f.s.l) { if (!l.startsWith('ipv6 ')) continue; if (l === 'ipv6 enable') on = 1; const m = /^ipv6 address (\S+)(?: (\S+))?$/.exec(l); if (!m) continue; on = 1; if (m[2] === 'link-local') { ll = can6(m[1]); continue; } const p = pfx6(m[1]); if (p) o.push(m[2] === 'eui-64' ? { ip: n2ip(base(ip2n(p.ip), 64) + id()), len: p.len, how: 'eui' } : { ip: p.ip, len: p.len, how: 'static' }); }
    return on ? [{ ip: ll || n2ip(ip2n('fe80::') + id()), len: 10, lla: 1, set: !!ll }, ...o] : [];
  }
  pc6(n) { const p = this.d[n].pc; if (p.v6 === 'off') return []; return [{ ip: n2ip(ip2n('fe80::') + eui(this.mac(n, 'Ethernet0'))), len: 64, lla: 1 }, ...(p.ip6 || '').split(/[ ,]+/).map(pfx6).filter(Boolean).map(x => ({ ...x, how: 'static' }))]; }
  /* DAD: адрес, который на линии уже занят, не работает. Занял тот, кто раньше в net.dev */
  dad() { for (const n in this.d) for (const f of this.l3[n]) if (f.up && f.kind !== 'tun' && f.kind !== 'loop') for (const a of f.v6) a.dup = this.bcast(f).some(x => this.d[x.f.dev].idx < this.d[n].idx && x.f.v6.some(b => b.ip === a.ip)); }
  own6(f, ip) { return !!f.v6 && f.v6.some(a => a.ip === ip && !a.dup); }
  ll(f) { return f.v6?.find(a => a.lla && !a.dup)?.ip; }
  gua(f) { return (f.v6 || []).filter(a => !a.lla && !a.dup); }
  routes6(n) { const t = this.d[n].t; return (t === 'r' || t === 'm') && this.d[n].g.includes('ipv6 unicast-routing'); }
  /* адрес отправителя: та же область, что у получателя, временный раньше постоянного, потом самый похожий */
  src6(n, out, dst) {
    if (lla(dst)) return this.ll(out); const w = a => (ula(a.ip) === ula(dst) ? 1e3 : 0) + (a.how === 'temp' ? 200 : 0) + (inNet(ip2n(a.ip), ip2n(dst), a.len) ? 500 : 0), pick = L => L.sort((a, b) => w(b) - w(a))[0]?.ip;
    return pick(this.gua(out)) || pick(this.l3[n].filter(f => f.up).flatMap(f => this.gua(f))) || this.ll(out);
  }
  /* сосед отвечает на Neighbor Solicitation, если фильтры на входе не съели NS и NA */
  nd(out, g, to) { const L = this.ll(out); return !!L && (!g.in6 || this.pass(g.dev, g.in6, { src: L, dst: snm(to), proto: 'icmp', it: ['nd-ns'] })) && (!out.in6 || this.pass(out.dev, out.in6, { src: to, dst: L, proto: 'icmp', it: ['nd-na'] })); }
  /* RA Guard на входе порта: политика порта важнее политики VLAN. Без имени действует default, в ней роль host. Политика, которой нет, не защищает */
  raPol(n, i, v) {
    const re = /^ipv6 nd raguard(?: attach-policy(?: (?!vlan )(\S+))?)?(?: vlan (\S+))?$/, at = s => { const m = this.L(s, re); return m && (!m[2] || vlist(m[2]).has(v)) ? m[1] || 'default' : ''; };
    return at(this.isec(n, i)) || at(this.pcfg(n, i)) || this.secs(n, /^vlan configuration /).filter(s => vlist(s.h.slice(19)).has(v)).map(at).find(Boolean) || '';
  }
  raRole(n, name) { const s = this.sec(n, 'ipv6 nd raguard policy ' + name); return !s ? name === 'default' ? 'host' : '' : this.L(s, /^trusted-port$/) ? 'trusted' : this.L(s, /^device-role (\S+)/)?.[1] || 'host'; }
  raBlock(n, i, v) { const p = this.raPol(n, i, v); return !!p && this.raRole(n, p) === 'host'; }
  /* объявления роутеров, которые слышит интерфейс f. stale: suppress без all, на вопрос роутер ещё отвечает, а сам молчит */
  ras(f) {
    const o = []; for (const { f: g, path } of this.bcast(f)) {
      if (this.d[g.dev].pc || !this.ll(g) || !this.routes6(g.dev) || g.kind === 'tun') continue; const L = re => this.L(g.s, re); if (L(/^ipv6 nd ra suppress all$/)) continue;
      if (path.some(s => this.raBlock(s.sw, s.i, s.v))) { (this.drop6 ||= {})[g.dev + '|' + g.n] = 1; continue; }
      const N = g.s.l.map(l => /^ipv6 nd prefix (\S+)(?: (.+))?$/.exec(l)).filter(Boolean), df = N.find(m => m[1] === 'default')?.[2] || '', P = this.gua(g).map(a => ({ p: base(ip2n(a.ip), a.len), len: a.len })); for (const m of N) { const x = m[1] !== 'default' && pfx6(m[1]); if (x) { const p = base(ip2n(x.ip), x.len), h = P.find(y => y.p === p && y.len === x.len); if (h) h.o = m[2] || ''; else P.push({ p, len: x.len, o: m[2] || '' }); } }
      o.push({ f: g, stale: !!L(/^ipv6 nd ra suppress$/), M: !!L(/^ipv6 nd managed-config-flag$/), O: !!L(/^ipv6 nd other-config-flag$/), pref: { high: 2, low: 0 }[L(/^ipv6 nd router-preference (\S+)/)?.[1]?.toLowerCase()] ?? 1, life: +(L(/^ipv6 nd ra lifetime (\d+)/)?.[1] ?? 1800), P: P.map(x => ({ ...x, o: x.o ?? df })).filter(x => !/no-advertise/.test(x.o)).map(x => ({ p: x.p, len: x.len, A: !/no-autoconfig/.test(x.o), L: !/off-link/.test(x.o) })) });
    } return o;
  }
  /* ---------- DHCPv6 ---------- */
  pools6(n) { return this.secs(n, /^ipv6 dhcp pool /).map(s => { const m = this.L(s, /^address prefix (\S+)/), l = this.L(s, /^link-address (\S+)/); return { name: s.h.slice(15), a: m && pfx6(m[1]), link: l && pfx6(l[1]), dns: s.l.filter(x => x.startsWith('dns-server ')).map(x => can6(x.slice(11))).join(' '), dom: this.L(s, /^domain-name (\S+)/)?.[1] }; }); }
  /* кто ответит клиенту на интерфейсе f: сервер на том же порту или relay */
  srv6(f) {
    let why = 'none'; const me = this.ll(f);
    for (const { f: g } of this.bcast(f).slice().sort((a, b) => a.path.length - b.path.length)) {
      if (this.d[g.dev].pc || !this.ll(g)) continue; const rel = g.s.l.map(l => /^ipv6 dhcp relay destination (\S+)(?: (\S+))?$/.exec(l)).filter(Boolean), sv = this.L(g.s, /^ipv6 dhcp server(?: (\S+))?/); if (!sv && !rel.length) continue;
      if (g.in6 && !this.pass(g.dev, g.in6, { src: me, dst: 'ff02::1:2', proto: 'udp', sport: 546, dport: 547 })) { why = 'acl'; continue; }
      const pick = (n, name, link) => { const P = this.pools6(n); return name && name !== 'automatic' ? P.find(p => p.name === name) : P.find(p => [p.link, p.a].some(x => x && link && inNet(ip2n(link), ip2n(x.ip), x.len))); }, link = this.gua(g)[0]?.ip;
      if (sv) { const p = pick(g.dev, sv[1], link); if (p) return { srv: g.dev, sip: this.ll(g), g, p }; why = 'pool'; continue; }
      for (const m of rel) { const to = can6(m[1]), a = this.fwd(g.dev, { src: null, dst: to, proto: 'udp', sport: 547, dport: 547, oif: m[2] }); if (!a.ok) { why = 'relay'; continue; } const q = a.inF && this.L(a.inF.s, /^ipv6 dhcp server(?: (\S+))?/), p = q && pick(a.dev, q[1], link); if (!p) { why = q ? 'pool' : 'noserver'; continue; } if (!this.fwd(a.dev, { src: to, dst: a.p.src, proto: 'udp', sport: 547, dport: 547, est: 1 }).ok) { why = 'relay'; continue; } return { srv: a.dev, sip: to, g, p, rel: to }; }
    } return { why };
  }
  auto6() {
    this.drop6 = {}; for (const n in this.d) {
      const d = this.d[n], f = d.pc && this.l3[n][0]; if (!f || !f.up || !f.v6.length || d.pc.v6 === 'manual' || this.gua(f).length) continue; const R = this.ras6[n] = this.ras(f), mac = this.mac(n, 'Ethernet0'), add = (ip, len, how) => { if (!f.v6.some(a => a.ip === ip)) f.v6.push({ ip, len, how }); };
      for (const r of R) for (const p of r.P) { if (!p.A || p.len !== 64) continue; if (d.t !== 'p' || d.phone) add(n2ip(p.p + eui(mac)), 64, 'slaac'); else { add(n2ip(p.p + iid(mac + p.p)), 64, 'slaac'); add(n2ip(p.p + iid('t' + mac + p.p)), 64, 'temp'); } }
      if (!R.some(r => r.M || r.O)) continue; const s = this.srv6(f), M = R.some(r => r.M); if (s.why) { this.dfail6[n] = s.why; continue; }
      const ip = M && s.p.a ? n2ip(base(ip2n(s.p.a.ip), s.p.a.len) + (iid('d' + mac) >> BigInt(Math.max(0, s.p.a.len - 64)))) : null; if (M && !ip) this.dfail6[n] = 'noaddr'; if (ip) add(ip, 128, 'dhcp'); this.l6[n] = { ip, dns: s.p.dns, dom: s.p.dom, srv: s.srv, sip: s.sip, pool: s.p.name, rel: s.rel };
    }
  }
  /* шлюз и DNS компьютера для IPv6. fresh: адреса только что запросили заново, и шлюз из ответа на RS ещё не протух; проверка тикета на это не смотрит */
  pcc6(n) {
    const p = this.d[n].pc, f = this.l3[n][0]; if (p.v6 === 'manual' || f.v6.some(a => a.how === 'static')) return { gw: p.gw6 && isIp6(p.gw6) ? can6(p.gw6) : '', dns: p.dns6 || '' };
    const R = (this.ras6[n] || []).filter(r => r.life && (!r.stale || this.d[n].fresh6 && !this.tst)).sort((a, b) => b.pref - a.pref), g = R[0]?.f; return { gw: g ? this.ll(g) : '', gws: [...new Set(R.map(r => this.ll(r.f)))], gdev: g?.dev, dns: p.dns6 || this.l6[n]?.dns || '', dom: this.l6[n]?.dom };
  }
  on6(n, ip) { const f = this.l3[n][0], x = ip2n(ip); return this.gua(f).some(a => a.how !== 'dhcp' && a.how !== 'temp' && inNet(x, ip2n(a.ip), a.len)) || (this.ras6[n] || []).some(r => r.P.some(p => p.L && inNet(x, p.p, p.len))); }
  iface(n, i) { return this.l3[n].find(f => f.n === i); }
  hs() {
    this.vip = {};
    const all = [], g1 = (f, re) => this.L(f.s, re)?.[1]; for (const n in this.d) for (const f of this.l3[n]) for (const l of f.s.l) {
      const c = l[0], m = c === 's' ? /^standby (\d+) ip (\S+)$/.exec(l) : c === 'v' ? /^vrrp (\d+) ip (\S+)$/.exec(l) : null; if (!m) continue; const g = m[1], V = c === 'v', w = V ? 'vrrp' : 'standby', q = x => g1(f, new RegExp(`^${w} ${g} ${x}`)), own = V && m[2] === f.ip;
      const base = own ? 255 : +(q('priority (\\d+)') || 100), dec = []; for (const x of f.s.l) { const t = x.startsWith(w + ' ' + g + ' track ') && /^\w+ \d+ track (\S+)(?: (?:decrement )?(\d+))?/.exec(x); if (t && this.trkSt(n, t[1]) === false) dec.push(+(t[2] || 10)); }
      all.push({ dev: n, f, g, ip: m[2], pr: own ? 255 : Math.max(V ? 1 : 0, base - dec.reduce((a, b) => a + b, 0)), base, pre: V ? !f.s.l.includes(`no vrrp ${g} preempt`) : !!this.L(f.s, new RegExp(`^standby ${g} preempt( |$)`)), v: V ? 'vrrp' : '', ver: V ? 3 : +(g1(f, /^standby version (\d)/) || 1), au: q('authentication (.+)') || '' });
    }
    const doing = new Set();
    for (const h of all) {
      h.st = 'Init'; if (!h.f.up || !h.f.ip || !inNet(ip2n(h.ip), ip2n(h.f.ip), h.f.len)) continue; const k = h.v + h.g + '|' + h.ip, hello = o => !h.f.in || this.pass(h.dev, h.f.in, h.v ? { src: o.f.ip, dst: '224.0.0.18', proto: 'vrrp' } : { src: o.f.ip, dst: h.ver === 2 ? '224.0.0.102' : '224.0.0.2', proto: 'udp', sport: 1985, dport: 1985 });
      const seen = this.bcast(h.f).map(x => x.f), grp = all.filter(o => o.f.up && o.f.ip && inNet(ip2n(o.ip), ip2n(o.f.ip), o.f.len) && o.v === h.v && o.g === h.g && o.ip === h.ip && (o === h || seen.includes(o.f) && o.ver === h.ver && o.au === h.au && hello(o)));
      const best = grp.slice().sort((a, b) => b.pr - a.pr || ip2n(b.f.ip) - ip2n(a.f.ip))[0];
      let cur = grp.find(o => o.dev === this.rt.hsrp[k]); if (!cur || best.pr > cur.pr && best.pre) cur = best; /* VRRP: при равном приоритете Backup роль не отбирает, RFC 5798, 6.4.2 */
      h.act = cur; h.st = cur === h ? 'Active' : 'Standby'; h.sb = grp.find(o => o !== cur);
      if (!doing.has(k)) { doing.add(k); h.keep = [k, cur.dev]; }
    }
    for (const h of all) { if (h.keep) this.rt.hsrp[h.keep[0]] = h.keep[1]; if (h.st === 'Active') (this.vip[h.dev] ||= {})[h.ip] = h; }
    this.hsrp = all.filter(h => !h.v); this.vrrp = all.filter(h => h.v); this.bc = {};
  }
  routes(n) { const t = this.d[n].t; return t === 'r' || !!this.d[n].wlc || t === 'm' && !!this.gl(n, /^ip routing$/); }
  /* ip route сеть маска [порт] [адрес] [дистанция] [name X] [tag N] [permanent]; ipv6 route то же с «сеть/длина» */
  srt(l) {
    const v = l.startsWith('ipv6 route ') ? 6 : 4, t = l.split(' ').slice(2); let p, len; if (v === 6) { const x = pfx6(t.shift()); if (!x) return null; p = ip2n(x.ip); len = x.len; } else { p = ip2n(t.shift()); len = m2l(t.shift()); }
    const e = { p, len, nh: null, ifn: null, ad: 1, l }; if (/^[A-Z][a-z]/.test(t[0] || '')) e.ifn = t.shift(); if (v === 6 ? isIp6(t[0]) : isIp(t[0] || '')) e.nh = v === 6 ? can6(t.shift()) : t.shift(); if (/^\d+$/.test(t[0] || '')) e.ad = +t.shift(); if (t.includes('permanent')) e.perm = 1; const k = t.indexOf('track'); if (k >= 0) e.trk = t[k + 1]; return e;
  }
  ribBase(n, v = 4) {
    const r = []; if (this.d[n].pc) return r; const A = f => v === 6 ? this.gua(f) : f.ip ? [f] : [];
    for (const f of this.l3[n]) if (f.up) for (const a of A(f)) { const e = { p: base(ip2n(a.ip), a.len), len: a.len, src: 'C', ad: 0, m: 0, ifn: f.n }; if (v === 4 || !r.some(x => x.p === e.p && x.len === e.len)) r.push(e); }
    if (v === 4 && !this.routes(n)) return r; const pre = v === 6 ? 'ipv6 route ' : 'ip route ';
    const st = this.d[n].g.filter(l => l.startsWith(pre)).map(l => this.srt(l)).filter(s => s && s.ad < 255 && (!s.trk || this.trkSt(n, s.trk) !== false));
    for (let pass = 0; pass < 3; pass++) for (const s of st) {
      if (s.done) continue;
      if (s.nh && s.ifn) { if (this.iface(n, s.ifn)?.up) { this.ins(r, { ...s, src: 'S', m: 0, gw: s.nh, both: 1 }); s.done = 1; } }
      else if (s.nh) { const c = this.lpm(r, s.nh); if (!c || !c.len) continue; this.ins(r, { ...s, src: 'S', m: 0, ifn: c.ifn, gw: c.src === 'C' ? s.nh : c.gw }); s.done = 1; }
      else if (/^Null/.test(s.ifn) || this.iface(n, s.ifn)?.up) { this.ins(r, { ...s, src: 'S', m: 0 }); s.done = 1; }
    }
    /* permanent: порт упал, а маршрут остался и заслоняет запасной */
    for (const s of st) if (s.perm && !s.done) { const f = s.ifn ? this.iface(n, s.ifn) : this.l3[n].find(f => A(f).some(a => inNet(ip2n(s.nh), ip2n(a.ip), a.len))); if (f) { this.ins(r, { ...s, src: 'S', m: 0, ifn: f.n, gw: s.nh }); s.done = 1; } }
    ((v === 6 ? this.wait6 ||= {} : this.wait ||= {}))[n] = st.filter(s => !s.done && s.nh && !s.ifn); return r;
  }
  /* следующий узел известен только из OSPF или BGP: статический маршрут встаёт после них (рекурсивный поиск) */
  late(v = 4) { const W = (v === 6 ? this.wait6 : this.wait) || {}, B = v === 6 ? this.rib6 : this.rib; for (const n in W) for (let k = 0; k < 3; k++) for (const s of W[n]) { if (s.done) continue; const r = B[n], a = ip2n(s.nh), c = this.lpm(r, s.nh); if (!c || !c.len || s.len >= c.len && inNet(a, s.p, s.len) && c.p === s.p) continue; this.ins(r, { ...s, src: 'S', m: 0, ifn: c.ifn, gw: c.src === 'C' ? s.nh : c.gw }); s.done = 1; } }
  ins(r, e) { if (e.ad >= 255) return; const o = r.filter(x => x.p === e.p && x.len === e.len); if (o.length) { const a = o[0]; if (a.ad < e.ad || a.ad === e.ad && a.m < e.m) return; if (a.ad > e.ad || a.m > e.m) for (const x of o) r.splice(r.indexOf(x), 1); else if (o.some(x => x.gw === e.gw && x.ifn === e.ifn)) return; } r.push(e); }
  lpm(r, ip) { const a = ip2n(ip); let b = null; for (const e of r) if (inNet(a, e.p, e.len) && (!b || e.len > b.len)) b = e; return b; }
  /* равные маршруты: CEF раскладывает потоки по паре «откуда, куда», один поток всегда идёт одной дорогой */
  eq(r, e, src, dst) { if (!e) return e; const L = r.filter(x => x.p === e.p && x.len === e.len); if (L.length < 2) return e; let h = 0; for (const c of (src || '') + '>' + dst) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return L[(h >>> 5) % L.length]; }
  look6(n, ip, src, oif) {
    const d = this.d[n]; if (d.pc) { const f = this.l3[n][0]; if (!f.up || !f.v6.length) return null; if (lla(ip) || this.on6(n, ip)) return { ifn: f.n, src: 'C' }; const g = this.pcc6(n).gw; return g && this.gua(f).length && (lla(g) || this.on6(n, g)) ? { ifn: f.n, gw: g, src: 'S', len: 0 } : null; }
    if (lla(ip)) return oif && this.iface(n, oif)?.up ? { ifn: oif, src: 'C', len: 128 } : null; const r = this.rib6[n] || []; return this.eq(r, this.lpm(r, ip), src, ip);
  }
  look(n, ip, src, oif) {
    if (is6(ip)) return this.look6(n, ip, src, oif); const d = this.d[n];
    if (d.pc) { const f = this.l3[n][0], c = this.pcc(n); if (!f.ip) return null; if (inNet(ip2n(ip), ip2n(f.ip), f.len)) return { ifn: f.n, src: 'C' }; let b = null; for (const x of d.pc.rt || []) { const [w, g] = x.split(' '), [p, l] = w.split('/'); if (inNet(ip2n(ip), ip2n(p), +l) && inNet(ip2n(g), ip2n(f.ip), f.len) && (!b || +l > b.len)) b = { ifn: f.n, gw: g, src: 'S', len: +l, rt: w }; } if (b) return b; return c.gw && inNet(ip2n(c.gw), ip2n(f.ip), f.len) ? { ifn: f.n, gw: c.gw, src: 'S', len: 0 } : null; }
    const e = this.lpm(this.rib[n], ip); if (e || this.routes(n)) return src === undefined ? e : this.eq(this.rib[n], e, src, ip);
    const g = this.gl(n, /^ip default-gateway (\S+)/); if (!g) return null; const c = this.lpm(this.rib[n], g[1]); return c && { ifn: c.ifn, gw: g[1], src: 'S', len: 0 };
  }
  pcc(n) { const c = this.d[n].pc; return c.dhcp ? !this.lease[n] ? {} : c.dn ? { ...this.lease[n], dns: c.dn } : this.lease[n] : c; }
  local(n, ip) { if (is6(ip)) return this.l3[n].some(f => f.up && this.own6(f, ip)); return this.l3[n].some(f => f.up && f.ip === ip) || !!this.vip[n]?.[ip]; }

  /* ---------- ACL ---------- */
  acl(n, name) { const s = this.d[n].s.find(s => s.h === 'ip access-list standard ' + name || s.h === 'ip access-list extended ' + name); if (!s) return null; const std = s.h.includes('standard'); return s.l.filter(l => /^\d+ /.test(l)).map(l => { const t = l.split(' '), e = ace(t.slice(1), std); e.seq = +t[0]; return e; }); }
  acl6(n, name) { const s = this.d[n].s.find(s => s.h === 'ipv6 access-list ' + name); return s && s.l.filter(l => !/^remark/.test(l)).map(l => ace6(l.split(' '))).filter(Boolean).map((e, i, L) => { e.seq ||= (L[i - 1]?.seq || 0) + 10; return e; }); }
  pass(n, name, p) {
    if (is6(p.dst)) { const a = this.acl6(n, name); if (!a || !a.length) return true; const e = [...a, ...END6].find(e => ace6Hit(e, p)); if (e.seq && this.live && / log(-input)?$/.test(e.txt)) this.aclLog(n, name, e, p); if (e.seq && this.live) { const k = n + '|6' + name + '|' + e.seq; this.hits[k] = (this.hits[k] || 0) + this.live; } return e.act === 'permit'; }
    const a = this.acl(n, name); if (!a || !a.length) return true;
    const e = a.find(e => aceHit(e, p)); if (e && this.live && / log(-input)?$/.test(e.txt)) this.aclLog(n, name, e, p); if (e && this.live) { const k = n + '|' + name + '|' + e.seq; this.hits[k] = (this.hits[k] || 0) + this.live; }
    return !!e && e.act === 'permit';
  }

  /* правило со словом log: первый пакет сразу пишет строку, следующие увеличивают счётчик */
  aclTxt(n, name, e, p, k) {
    const act = e.act === 'permit' ? 'permitted' : 'denied', x = v => v + ' packet' + (v > 1 ? 's' : ''), v6 = is6(p.dst), f = / log-input$/.test(e.txt) && this.inF, g = f && this.bcast(f).find(z => z.f.dev === this.prev)?.f, I = f ? ` (${f.n}${g ? ' ' + this.mac(g.dev, g.par || g.n) : ''})` : '', pn = { esp: 50, ahp: 51, gre: 47, ospf: 89, eigrp: 88, ip: 0 }[p.proto];
    if (v6) return `%IPV6_ACL-6-ACCESSLOG${p.proto === 'icmp' ? 'DP' : pn !== undefined ? 'NP' : 'P'}: list ${name}/${e.seq} ${act} ${p.proto === 'icmp' ? 'icmpv6' : pn ?? p.proto} ${p.src.toUpperCase()}${p.proto === 'icmp' || pn !== undefined ? '' : `(${p.sport || 0})`}${I} -> ${p.dst.toUpperCase()}${p.proto === 'icmp' ? ` (${p.est ? '129/0' : '128/0'})` : pn !== undefined ? '' : `(${p.dport || 0})`}, ${x(k)}`;
    if (this.sec(n, 'ip access-list standard ' + name)) return `%SEC-6-IPACCESSLOGS: list ${name} ${act} ${p.src} ${x(k)}`;
    if (p.proto === 'icmp') return `%SEC-6-IPACCESSLOGDP: list ${name} ${act} icmp ${p.src}${I} -> ${p.dst} (${p.it?.includes('unreachable') ? '3/1' : p.it?.includes('time-exceeded') ? '11/0' : p.est ? '0/0' : '8/0'}), ${x(k)}`;
    return pn !== undefined ? `%SEC-6-IPACCESSLOGNP: list ${name} ${act} ${pn} ${p.src}${I} -> ${p.dst}, ${x(k)}` : `%SEC-6-IPACCESSLOGP: list ${name} ${act} ${p.proto} ${p.src}(${p.sport || 0})${I} -> ${p.dst}(${p.dport || 0}), ${x(k)}`;
  }
  aclLog(n, name, e, p) {
    const C = (this.con ||= {})[n] ||= [], cut = l => l.replace(/,? \d+ packets?$/, ''), t = this.aclTxt(n, name, e, p, 1), i = C.findIndex(l => cut(l) === cut(t)), k = this.live + (i < 0 ? 0 : +(/(\d+) packets?$/.exec(C[i])?.[1] || 0)); if (i >= 0) C.splice(i, 1); C.push(this.aclTxt(n, name, e, p, k)); if (C.length > 60) C.shift();
  }

  /* ---------- пересылка пакета ---------- */
  /* роутер выбросил пакет и сказал об этом отправителю (ICMP unreachable) */
  says(f) { return ['acl', 'noroute', 'null'].includes(f.why) && !f.mute && f.hops.length > 0; }
  /* p.ttl: считать TTL; p.cap: пакет идёт под захватом, о каждом переходе узнаёт this.tap (cap.js), без DF он дробится */
  ttl0(n) { const d = this.d[n]; return !d.pc ? 255 : d.t === 'p' && !this.b.dev[n].os ? 128 : 64; }
  fwd(n, p, sess = [], inF = null, depth = 0, clear = false) {
    p = { ...p }; const hops = [], path = [n], srcs = []; let slow = 0, crc = 0; const no = (why, at, x) => ({ ok: false, why, at, hops, path, srcs, p, inF, mute: !!inF && !!this.L(inF.s, /^no ip unreachables$/), ...x });
    if (this.live && !inF && this.d[n].pc && !this.tst && !p.cap) {
      const port = this.peer[n + '|Ethernet0'];
      if (port && this.sw(port.d) && this.psDrop(port.d, port.i, n)) {
        const cfg = this.isec(port.d, port.i);
        if (this.L(cfg, /^switchport port-security$/) && this.L(cfg, /^switchport port-security violation restrict$/) && this.psOver(port.d, port.i, n)) {
          const counts = this.rt.violations ||= {}, key = port.d + '|' + port.i;
          counts[key] = (counts[key] || 0) + this.live;
        }
      }
    }
    if (depth > 3) return no('loop', n); const v6 = is6(p.dst);
    for (let k = 0; k < (p.ttl ? 300 : 16); k++) {
      const d = this.d[n];
      this.inF = inF; this.prev = path[path.length - 2]; if (inF) {
        const fi = v6 ? inF.in6 : inF.in, ms = v6 ? inF.mss6 : inF.mss; if (fi && !clear && !this.pass(n, fi, p)) return no('acl', n, { acl: fi, ifn: inF.n });
        if (!v6 && inF.nat === 'outside') this.natIn(n, p, sess);
        if (ms && p.mss) p.mss = Math.min(p.mss, ms);
      }
      clear = false;
      if (!inF && !v6 && d.pc && /^127\./.test(p.dst)) { p.src ||= p.dst; return { ok: true, dev: n, p, hops, path, srcs, slow, crc, inF }; }
      if (this.local(n, p.dst) && !(v6 && p.oif && !k && !this.own6(this.iface(n, p.oif), p.dst))) { p.src ||= p.dst; return { ok: true, dev: n, p, hops, path, srcs, slow, crc, inF }; }
      if (!v6 && (!interfaceIp(p.dst) || p.src && !interfaceIp(p.src))) return no('martian', n);
      if (inF && !(v6 ? this.routes6(n) : this.routes(n))) return no('nofwd', n); if (v6 && inF && (lla(p.src) || lla(p.dst))) return no('scope', n);
      if (inF && p.ttl && --p.ttl < 1) return no('ttl', n);
      const r = this.look(n, p.dst, p.src, p.oif); if (!r) return no('noroute', n);
      if (/^Null/.test(r.ifn)) return no('null', n);
      const out = this.iface(n, r.ifn); if (!p.src) p.src = v6 ? this.src6(n, out, p.dst) : out.ip; if (!p.src) return no('noip', n);
      if (!v6 && (!inF || inF.nat === 'inside') && out.nat === 'outside' && this.natOut(n, p, sess, out.n) === 'full') return no('nat', n); /* и свои пакеты, если источник попал в список */
      const fo = v6 ? out.out6 : out.out, mo = v6 ? out.mss6 : out.mss; if (inF && fo && !this.pass(n, fo, p)) return no('acl', n, { acl: fo, ifn: out.n });
      if (mo && p.mss) p.mss = Math.min(p.mss, mo);
      let nx = null; const vt = !v6 && this.vpn && this.vpnHop(n, r, p, depth, no); const big = m => p.size > m && (v6 || !(p.cap && !p.df && (p.frag = Math.min(p.frag || m, m)))); /* роутер IPv6 не дробит никогда */ if (vt) { if (vt.why) return vt; if (vt.out.mtu && big(vt.out.mtu)) return no('mtu', n, { mtu: vt.out.mtu, tun: 1 }); if (p.cap) this.tap.tun(n, p, { ...vt.out, ts: 'vpn' }, depth); n = vt.nx.dev; inF = vt.nx; path.push(n); hops.push(vt.nx.ip); srcs.push(p.src); continue; }
      if (out.kind === 'tun') {
        if (!out.up) return no('tun', n);
        if (big(v6 && out.mtu6 || out.ipmtu)) return no('mtu', n, { mtu: v6 && out.mtu6 || out.ipmtu, tun: 1 });
        const t = this.tunTo(out, depth); if (!t.ok) return no('tun', n, { t }); nx = t.f; if (p.cap) this.tap.tun(n, p, { src: this.tsrc(out), dst: out.tdst, gre: !out.vti, ts: out.prof && this.profTs(n, out.prof), key: out.key }, depth);
      } else if (out.cmap && !v6) {
        let ae = null; const c = this.cm(n, out).find(c => c.acl && (ae = this.acl(n, c.acl)?.find(e => aceHit(e, p))) && ae.act === 'permit');
        if (c) {
          const s = this.sa(n, { src: out.ip, dst: c.peer, ts: c.ts, acl: c.acl, pfs: c.pfs, ace: ae }, depth); if (!s.p2) return no('ipsec', n, { s });
          if (this.enc) this.enc.push(n + '|' + c.peer + '|' + ae.txt);
          const o = this.fwd(n, { src: out.ip, dst: c.peer, proto: 'esp' }, [], null, depth + 1); if (!o.ok) return no('ipsec', n, { s, o });
          if (big(1438)) return no('mtu', n, { mtu: 1438, tun: 1 });
          nx = o.inF; clear = true; if (p.cap) this.tap.tun(n, p, { src: out.ip, dst: c.peer, ts: c.ts }, depth);
        }
      }
      if (!nx) {
        const to = r.gw || p.dst, near = this.bcast(out); let c = v6 ? near.filter(x => this.own6(x.f, to) && this.nd(out, x.f, to)) : near.filter(x => x.f.ip === to || this.vip[x.f.dev]?.[to]?.f === x.f); if (!v6 && !c.length) c = near.filter(x => x.f.nat === 'outside' && this.natOwn(x.f, to));
        /* маршрут через интерфейс без адреса соседа: за чужой адрес отвечает роутер с proxy ARP, если сам знает дорогу */
        if (!v6 && !c.length && r.src === 'S' && !r.gw) c = near.filter(x => this.routes(x.f.dev) && !this.d[x.f.dev].pc && !this.L(x.f.s, /^no ip proxy-arp$/) && (e => e && e.ifn !== x.f.n)(this.look(x.f.dev, to))).slice(0, 1);
        if (!v6 && c.length) { const sp = near.filter(x => this.d[x.f.dev].pc?.spoof === to && x.f.dev !== n); if (sp.length) c = [...sp, ...c]; if (this.dai) c = c.filter(x => this.arpOk(x.f, to, x.path) && this.arpOk(out, out.ip, this.bcast(x.f).find(y => y.f === out)?.path || [])); if (c[0] && sp.includes(c[0])) return no('spoof', n, { to, out, by: c[0].f.dev }); }
        if (!c.length) return no('arp', n, { to, out }); c.sort((a, b) => !!this.d[b.f.dev].pc - !!this.d[a.f.dev].pc || (this.d[b.f.dev].pc?.arp || 0) - (this.d[a.f.dev].pc?.arp || 0)); /* два компьютера с одним адресом: выигрывает тот, кто громче отвечает на ARP */ nx = c[0].f; if (p.tk) p.tk.push({ n, out, nx, path: c[0].path, inF, p: { ...p } }); if (this.air && (this.air[n]?.slow || this.air[nx.dev]?.slow)) slow = 1; if (this.dupBad(n, out.par || out.n) || c[0].path.some(h => this.dupBad(h.sw, h.i))) slow = 1; if (this.d[n].pc?.cable || this.d[nx.dev].pc?.cable || this.crc(n, out.par || out.n) || c[0].path.some(h => this.crc(h.sw, h.i))) slow = crc = 1;
        if (!v6 && out.ipmtu && big(out.ipmtu)) return no('mtu', n, { mtu: out.ipmtu }); /* свой и транзитный пакет с DF больше ip mtu */
        const om = v6 && out.mtu6 || out.mtu; if (big((p.cap || v6) && !om ? 1500 : om)) return no('mtu', n, { mtu: om || 1500 });
        if (p.cap) this.tap.hop(n, out, nx, to, c, p);
      }
      n = nx.dev; inF = nx; path.push(n); hops.push(v6 ? this.gua(nx)[0]?.ip || this.src6(n, nx, p.src) : nx.ip); srcs.push(p.src);
    }
    return no('loop', n);
  }
  statics(n) { return this.d[n].g.map(l => /^ip nat inside source static (?:(tcp|udp) (\S+) (\d+) (?:interface (\S+)|(\S+)) (\d+)|(\S+) (\S+))$/.exec(l)).filter(Boolean).map(m => m[7] ? { in: m[7], out: m[8] } : { proto: m[1], in: m[2], ip: +m[3], out: m[4] ? this.iface(n, m[4])?.ip : m[5], op: +m[6] }); }
  /* пул NAT: диапазон внешних адресов. Без overload один внешний адрес на один внутренний, кому не хватило, тот остаётся без интернета */
  npool(n, name) { const m = name && this.gl(n, new RegExp('^ip nat pool ' + name.replace(/[^\\w-]/g, '.') + ' (\\S+) (\\S+) (?:netmask (\\S+)|prefix-length (\\d+))')); return m && { name, a: ip2n(m[1]), b: ip2n(m[2]), len: m[3] ? m2l(m[3]) : +m[4], size: ip2n(m[2]) - ip2n(m[1]) + 1 }; }
  ndyn(n) { return this.d[n].g.map(l => /^ip nat inside source (list|route-map) (\S+) pool (\S+)( overload)?$/.exec(l)).filter(Boolean).map(m => ({ list: m[2], rm: m[1][0] === 'r', pool: this.npool(n, m[3]), ov: !!m[4] })); }
  natOwn(f, to) { const n = f.dev; if (!f.ip || !inNet(ip2n(to), ip2n(f.ip), f.len)) return false; const x = ip2n(to); return this.statics(n).some(s => s.out === to) || this.ndyn(n).some(d => d.pool && x >= d.pool.a && x <= d.pool.b); }
  /* внешний адрес из пула для внутреннего: сначала чужие (rt.ng), потом компьютеры схемы по порядку */
  natPick(n, q, src, hit) {
    if (q.ov) return n2ip(q.pool.a); const k0 = this.rt.ng?.[n] || 0, L = []; for (const x in this.d) { const ip = this.d[x].pc && this.l3[x][0].ip; if (!ip || !hit(ip)) continue; const r = this.lpm(this.rib[n], ip); if (r && this.iface(n, r.ifn)?.nat === 'inside') L.push(ip); } let i = L.indexOf(src); if (i < 0) i = L.length; return k0 + i < q.pool.size ? n2ip(q.pool.a + k0 + i) : null;
  }
  natOut(n, p, sess, ofn) {
    for (const s of this.statics(n)) if (s.in === p.src && (!s.proto || s.proto === p.proto && s.ip === p.sport)) { p.src = s.out; if (s.proto) p.sport = s.op; return; }
    for (const l of this.d[n].g) {
      const m = /^ip nat inside source (?:list|route-map) (\S+) interface (\S+) overload$/.exec(l); if (!m) continue; let nm = m[1];
      /* route-map: адреса из ACL плюс «только если пакет уходит через этот интерфейс». Нужна, когда провайдеров два */
      if (l.includes(' route-map ')) { const s = this.d[n].s.filter(s => s.h.startsWith('route-map ' + nm + ' permit ')).find(s => { const i = this.L(s, /^match interface (\S+)/); return !i || i[1] === ofn; }); if (!s) continue; nm = this.L(s, /^match ip address (\S+)/)?.[1]; }
      const a = nm ? this.acl(n, nm) : [{ act: 'permit', all: 1 }], o = this.iface(n, m[2]); if (!a || !o || !o.ip) continue; const e = a.find(e => e.all || aceHit(e, p));
      if (e && e.act === 'permit') { this.sess1(n, p, sess, o.ip); return; }
    }
    for (const q of this.ndyn(n)) {
      let nm = q.list; if (q.rm) { const s = this.d[n].s.find(s => s.h.startsWith('route-map ' + nm + ' permit ')); if (!s) continue; nm = this.L(s, /^match ip address (\S+)/)?.[1]; } const a = nm && this.acl(n, nm); if (!a || !q.pool) continue; const hit = src => (e => e && e.act === 'permit')(a.find(e => aceHit(e, { ...p, src }))); if (!hit(p.src)) continue;
      const b = this.natPick(n, q, p.src, hit); if (!b) { if (this.live) this.d[n].nmiss = (this.d[n].nmiss || 0) + this.live; return 'full'; } this.sess1(n, p, sess, b, !q.ov); return;
    }
  }
  sess1(n, p, sess, b, one) { const x = { n, a: p.src, b, proto: p.proto, dst: p.dst, port: p.dport, ...(one ? { one: 1 } : {}) }; sess.push(x); if (this.live) { const T = this.d[n].tr ||= []; if (!T.some(y => y.a === x.a && y.dst === x.dst && y.b === b)) T.push(x); } p.src = b; }
  natIn(n, p, sess) {
    const x = sess.find(x => x.n === n && x.b === p.dst); if (x && p.est) { p.dst = x.a; return; }
    for (const s of this.statics(n)) if (s.out === p.dst && (!s.proto || s.proto === p.proto && s.op === p.dport)) { p.dst = s.in; if (s.proto) p.dport = s.ip; return; }
  }
  /* Обмен туда и обратно. o: {src, proto, port, size, mss} */
  talk(n, dst, o = {}) {
    if (is6(dst)) dst = can6(dst); const p = { src: o.src || null, dst, ...(o.oif ? { oif: o.oif } : {}), proto: o.proto || 'icmp', sport: o.sport || (o.proto === 'udp' && o.port === 123 ? 123 : 49152), dport: o.port || 0, size: o.size || 100, mss: o.mss }, sess = [];
    const f = this.fwd(n, p, sess); if (!f.ok) return { ok: false, st: 'fwd', f, sess };
    const back = { ...f.p, src: f.p.dst, dst: f.p.src, sport: f.p.dport, dport: f.p.sport, est: 1 }; if (o.replySize) back.size = o.replySize; delete back.oif; if (lla(back.dst)) back.oif = f.inF?.n;
    const r = this.fwd(f.dev, back, sess); if (!r.ok || r.dev !== n || r.p.src !== dst || p.proto !== 'icmp' && r.p.sport !== p.dport) return { ok: false, st: 'rev', f, r, sess };
    if (p.proto !== 'icmp' && !this.listens(f.dev, f.p, n, f)) return { ok: false, st: 'refused', f }; /* отказ тоже пакет: он должен найти дорогу обратно */
    return { ok: true, f, r, sess, mss: r.p.mss };
  }
  listens(n, p) {
    if (this.d[n].pc?.arp && Object.keys(this.d).some(x => x !== n && this.d[x].pc && this.l3[x].some(f => f.ip === p.dst))) return false; /* чужой адрес: нужной службы на этой машине нет */
    if (p.proto !== 'tcp') return true;
    const s = this.svc[p.dst] || this.svc[n], q = this.d[n].pc; if (s && s.includes(p.dport) || q && (p.dport === 49 && q.tac || p.dport === 21 && q.ftp || p.dport === 22 && q.scp)) return true;
    if ((p.dport === 22 || p.dport === 23) && !this.d[n].pc) return this.vty(n, p).ok;
    return p.dport === 179 && !!this.secs(n, /^router bgp/)[0] || p.dport === 443 && !!this.d[n].wlc;
  }
  /* сессия берёт младшую свободную линию, поэтому на деле решает первый кусок, обычно 0 4 */
  vtyS(n) { const k = s => +s.h.split(' ')[2]; return this.secs(n, /^line vty/).sort((a, b) => k(a) - k(b)); }
  /* пускает хоть одна из линий: когда младшие заняты, очередь доходит и до 5 15 */
  vtyAny(n, p) { return !this.d[n].pc && this.vtyS(n).some(s => this.vty(n, p, s).ok); }
  vty(n, p, s = this.vtyS(n)[0]) {
    if (!s) return { why: 'novty' };
    const t = this.L(s, /^transport input (.+)$/)?.[1] || 'none', w = p.dport === 22 ? 'ssh' : 'telnet';
    if (!(t === 'all' || t.split(' ').includes(w))) return { why: 'transport' };
    const a = this.L(s, /^access-class (\S+) in/); if (a && !this.pass(n, a[1], p)) return { why: 'class' };
    if (w === 'ssh' && !this.d[n].rsa) return { why: 'rsa' };
    if (this.gl(n, /^aaa new-model$/) || this.L(s, /^login local$/)) return this.gl(n, /^username /) || this.gl(n, /^aaa new-model$/) && this.methods(n, 'login', this.L(s, /^login authentication (\S+)/)?.[1]).some(m => m[0] === 'group' ? this.group(n, m[1]).some(x => this.srvUp(n, x)) : m[0] !== 'local') ? { ok: true } : { why: 'login' };
    if (w === 'ssh') return { why: 'login' }; /* SSH всегда спрашивает имя */ if (this.L(s, /^no login$/)) return { ok: true }; if (!this.L(s, /^password /)) return { why: 'nopass' };
    return { ok: true };
  }
  /* Загрузка страницы: сегмент полного размера с битом DF */
  web(n, ip, port = 443) {
    if (is6(ip)) return this.webv6(n, ip, port);
    const a = this.talk(n, ip, { proto: 'tcp', port, mss: 1460 }); if (!a.ok) return a;
    let size = (a.mss || 1460) + 40;
    for (let k = 0; k < 4; k++) {
      const server = this.d[a.f.dev].pc;
      const b = this.talk(n, ip, { proto: 'tcp', port, size: server?.largeReply ? 100 : size, replySize: size }); if (b.ok) return b;
      const q = b.st === 'fwd' ? b.f : b.r;
      if (q?.why !== 'mtu' || (q.tun && !server?.largeReply) || (b.st === 'rev' && server?.blockFragNeeded) || q.mute || q.mtu < 576 || !q.p.src || q.at !== n && !(x => x.ok && x.dev === (b.st === 'fwd' ? n : b.f.dev))(this.fwd(q.at, { src: q.inF?.ip || null, dst: q.p.src, proto: 'icmp', it: ['packet-too-big', 'unreachable'], est: 1 }, (b.sess || []).slice()))) return { ...b, st: 'big' };
      size = q.mtu;
    }
    return { ...a, ok: false, st: 'big' };
  }
  /* IPv6: про слишком большой пакет роутер пишет отправителю (Packet Too Big), и тот уменьшает сегмент. Если это письмо режут, страница висит */
  webv6(n, ip, port) {
    const a = this.talk(n, ip, { proto: 'tcp', port, mss: 1440 }); if (!a.ok) return a; let size = (a.mss || 1440) + 60;
    for (let k = 0; k < 4; k++) { const b = this.talk(n, ip, { proto: 'tcp', port, size }); if (b.ok) return b; const q = b.st === 'fwd' ? b.f : b.r; if (q?.why !== 'mtu' || q.mtu < 1280 || !q.p.src || q.at !== n && !(x => x.ok && this.local(x.dev, q.p.src))(this.fwd(q.at, { src: q.inF ? this.gua(q.inF)[0]?.ip || null : null, dst: q.p.src, proto: 'icmp', it: ['packet-too-big'], est: 1 }))) return { ...b, st: 'big' }; size = q.mtu; }
    return { ...a, ok: false, st: 'big' };
  }
  /* ---------- DNS ---------- */
  /* запись может быть адресом, списком, именем (CNAME) или { a, aaaa, cname, ttl }; ключ с адресом это PTR */
  zone(s) { if (this.dns[s]) return this.dns[s]; const k = Object.keys(this.dns).find(k => Object.keys(this.d).some(x => this.l3[x].some(f => f.ip === k || this.own6(f, k)) && this.local(x, s))); return k && this.dns[k]; }
  /* имена, которые знает сервер: { a, aaaa, cn: цепочка CNAME, ttl, ptr } или null */
  dnsRec(Z, name, d = 0) {
    const v = Z?.[name]; if (v === undefined || v === null || d > 8) return null; if (isIp(name) || isIp6(name)) return { a: [], aaaa: [], cn: [], ptr: String(v), ttl: 300 };
    const o = { a: [], aaaa: [], cn: [], ttl: v.ttl || 300 }, L = typeof v === 'string' ? [v] : Array.isArray(v) ? v : [v.a, v.aaaa, v.cname].flat().filter(Boolean); for (const x of L) if (isIp(x)) o.a.push(x); else if (isIp6(x)) o.aaaa.push(can6(x)); else { const r = this.dnsRec(Z, x, d + 1); o.cn.push(x, ...(r?.cn || [])); if (r) { o.a.push(...r.a); o.aaaa.push(...r.aaaa); } } return o;
  }
  /* спросить сервер s с устройства n: undefined, если не ответил; null, если имени нет */
  ask(n, s, name, d = 0) {
    name = String(name).toLowerCase().replace(/\.$/, ''); if (isIp6(name)) name = can6(name); if (d > 3) return undefined; const x = this.talk(n, s, { proto: 'udp', port: 53 }); if (!x.ok) return undefined; const Z = this.zone(s); if (Z) return this.dnsRec(Z, name);
    const r = x.f.dev; if (this.d[r].pc || !this.d[r].g.includes('ip dns server') || !this.local(r, s)) return undefined; return this.ios(r, name, d + 1);
  }
  /* роутер: свои ip host, потом серверы из ip name-server */
  hosts(n) { const Z = {}; for (const l of this.d[n].g) { const m = /^(ip|ipv6) host (\S+) (.+)$/.exec(l); if (m) Z[m[2].toLowerCase()] = [...(Z[m[2].toLowerCase()] || []), ...m[3].split(' ')]; } return Z; }
  nsL(n) { return this.d[n].g.filter(l => /^ip name-server /.test(l)).flatMap(l => l.split(' ').slice(2)).map(x => is6(x) ? can6(x) : x); }
  iosName(n, name) {
    if (name.endsWith('.')) return name.slice(0, -1).toLowerCase();
    const dom = !name.includes('.') && this.gl(n, /^ip domain-name (\S+)/)?.[1];
    return dom ? name + '.' + dom.toLowerCase() : name;
  }
  ios(n, name, d = 0) {
    const abs = name.endsWith('.'), bare = abs ? name.slice(0, -1) : name;
    const hosts = this.hosts(n), q = d || abs ? bare : this.iosName(n, bare);
    const h = this.dnsRec(hosts, bare) || (q !== bare && this.dnsRec(hosts, q)); if (h) return { ...h, perm: 1 }; if (this.d[n].g.includes('no ip domain lookup')) return undefined; for (const s of this.nsL(n)) { const r = this.ask(n, s, q, d); if (r !== undefined) return r && { ...r, srv: s }; } return undefined; }
  dnsOf(n) { const c = this.pcc(n); return [...(this.vpn?.[n]?.dns || '').split(' '), ...(this.v6 ? (this.pcc6(n).dns || '').split(/[ ,]+/) : []), ...(c.dns || '').split(' ')].filter(Boolean); }
  /* порядок адресов как в RFC 6724: глобальный IPv6, потом IPv4, потом ULA; без своего глобального адреса AAAA не нужна */
  sort6(n, r) { const f = this.l3[n][0], has = this.d[n].pc ? this.gua(f).length : this.routes6(n) || (this.rib6[n] || []).length; const g = r.aaaa.filter(x => !ula(x)), u = r.aaaa.filter(ula); return has ? [...g, ...r.a, ...u] : r.a; }
  resolve(n, name) {
    if (isIp(name)) return { ip: name, ips: [name] }; const rawNm = name.toLowerCase().replace(/^\[|\]$/g, ''), nm = rawNm.replace(/\.$/, ''); if (isIp6(nm)) return { ip: can6(nm), ips: [can6(nm)] };
    if (!this.d[n].pc) { const r = this.ios(n, rawNm); if (r === undefined) return { why: 'dns', srv: this.nsL(n)[0] }; const L = r ? this.sort6(n, r) : []; return L.length ? { ip: L[0], ips: L, srv: r.srv, rec: r } : { why: 'nx', srv: r?.srv, rec: r }; }
    const cc = this.d[n].pc.cache?.[nm]; if (cc) { const L = [cc].flat().map(x => is6(x) ? can6(x) : x); return { ip: L[0], ips: L, cached: 1 }; }
    const S = this.dnsOf(n); if (!S.length) return { why: 'nodns' }; const dom = this.pcc(n).dom || this.v6 && this.pcc6(n).dom;
    for (const s of S) { let r = this.ask(n, s, nm); if (r === null && !nm.includes('.') && dom) r = this.ask(n, s, nm + '.' + dom); if (r === undefined) continue; const L = r ? this.sort6(n, r) : []; return L.length ? { ip: L[0], ips: L, srv: s, rec: r } : { why: 'nx', srv: s, rec: r }; }
    return { why: 'dns', srv: S[0] };
  }
  /* открыть соединение по имени: первый адрес, который ответил. Браузер и curl пробуют IPv6 и сами уходят на IPv4 */
  reach(n, name, f) { const r = this.resolve(n, name); let x = null; for (const ip of r.ips || []) { const y = f(ip); if (y.ok) return { r, ip, x: y }; x ||= y; } return { r, ip: r.ip, x }; }

  /* ---------- туннели и IPsec ---------- */
  tsrc(f) { return !f.tsrc ? null : isIp(f.tsrc) ? (this.l3[f.dev].some(x => x.ip === f.tsrc && x.up) ? f.tsrc : null) : (x => x && x.up ? x.ip : null)(this.iface(f.dev, f.tsrc)); }
  tunState() {
    for (const n in this.d) for (const f of this.l3[n]) if (f.kind === 'tun') {
      const s = this.tsrc(f); f.up = false; if (!f.adm || !s || !f.tdst || this.rec[n + '|' + f.n]) continue;
      const r = this.look(n, f.tdst); f.up = !!r && r.ifn !== f.n;
    }
    for (const n in this.d) for (const f of this.l3[n]) if (f.kind === 'tun' && f.up && f.vti) f.up = this.tunSa(f, 0).p2;
  }
  tunSa(f, depth) { return this.sa(f.dev, { src: this.tsrc(f), dst: f.tdst, ts: this.profTs(f.dev, f.prof), pfs: this.profPfs(f.dev, f.prof) }, depth); }
  profPfs(n, p) { const s = p && this.sec(n, 'crypto ipsec profile ' + p); return this.L(s, /^set pfs (\S+)/)?.[1]; }
  profTs(n, p) { const s = p && this.sec(n, 'crypto ipsec profile ' + p); return this.L(s, /^set transform-set (.+)/)?.[1]; }
  tunTo(f, depth) {
    const src = this.tsrc(f); let s = null;
    if (f.prof) { s = this.tunSa(f, depth); if (!s.p2) return { why: 'ipsec', s }; }
    const o = this.fwd(f.dev, { src, dst: f.tdst, proto: f.prof ? 'esp' : 'gre' }, [], null, depth + 1); if (!o.ok) return { why: 'path', o };
    const g = this.l3[o.dev].find(x => x.kind === 'tun' && x.up && this.tsrc(x) === f.tdst && x.tdst === src); if (!g) return { why: 'peer' };
    if (!!g.prof !== !!f.prof) return { why: 'half' }; if (g.key !== f.key) return { why: 'key' }; if (g.vti !== f.vti) return { why: 'mode' };
    return { ok: true, f: g };
  }
  tunPeer(f) { const a = this.tunTo(f, 0); if (!a.ok) return null; const b = this.tunTo(a.f, 0); return b.ok && b.f === f ? a.f : null; }
  cm(n, f) { return this.d[n].s.filter(s => s.h.startsWith(`crypto map ${f.cmap} `) && /^\d+ /.test(s.h.slice(12 + f.cmap.length))).map(s => ({ seq: +s.h.split(' ')[3], peer: this.L(s, /^set peer (\S+)/)?.[1], ts: this.L(s, /^set transform-set (.+)/)?.[1], acl: this.L(s, /^match address (\S+)/)?.[1], pfs: this.L(s, /^set pfs (\S+)/)?.[1] })).filter(c => c.peer).sort((a, b) => a.seq - b.seq); }
  pol(n) { return this.secs(n, /^crypto isakmp policy/).map(s => ({ no: +s.h.split(' ')[3], enc: this.L(s, /^encryption (.+)/)?.[1] || 'des', hash: this.L(s, /^hash (\S+)/)?.[1] || 'sha', auth: this.L(s, /^authentication (\S+)/)?.[1] || 'rsa-sig', grp: this.L(s, /^group (\d+)/)?.[1] || '1', lt: +(this.L(s, /^lifetime (\d+)/)?.[1] || 86400) })); }
  psk(n, ip) { for (const x of [ip, '0.0.0.0']) for (const l of this.d[n].g) { const m = /^crypto isakmp key (\S+) address (\S+)/.exec(l); if (m && m[2] === x) return m[1]; } return null; }
  tset(n, name) { const s = name && this.d[n].s.find(s => s.h.startsWith(`crypto ipsec transform-set ${name} `)); return s ? s.h.split(' ').slice(4).join(' ').split(/ (?=esp|ah)/).sort((a, b) => /hmac/.test(a) - /hmac/.test(b)).join(' ') + '|' + (this.L(s, /^mode (\S+)/)?.[1] || 'tunnel') : null; }
  sa(n, c, depth = 0) {
    const no = (p1, why, x) => ({ p1, p2: false, why, ...x });
    if (!c.src || !c.dst) return no('', 'cfg');
    const a = this.fwd(n, { src: c.src, dst: c.dst, proto: 'udp', sport: 500, dport: 500 }, [], null, depth + 1); if (!a.ok || !this.pol(a.dev).length) return no('MM_NO_STATE', 'reach');
    const m = a.dev; const b = this.fwd(m, { src: c.dst, dst: c.src, proto: 'udp', sport: 500, dport: 500 }, [], null, depth + 1); if (!b.ok || b.dev !== n) return no('MM_NO_STATE', 'reach', { m }); /* ответ мог увести чужой NAT */
    const P = this.pol(n), Q = this.pol(m); if (!P.some(x => Q.some(y => x.enc === y.enc && x.hash === y.hash && x.auth === y.auth && x.grp === y.grp))) return no('MM_NO_STATE', 'policy', { m });
    const k = this.psk(n, c.dst), l = this.psk(m, c.src); if (!k || !l) return no('MM_NO_STATE', 'nokey', { m }); if (k !== l) return no('MM_KEY_EXCH', 'psk', { m });
    let o = null; for (const f of this.l3[m]) { if (f.kind === 'tun' && f.prof && this.tsrc(f) === c.dst && f.tdst === c.src) o = { ts: this.profTs(m, f.prof), pfs: this.profPfs(m, f.prof) }; if (f.cmap && f.ip === c.dst) for (const x of this.cm(m, f)) if (x.peer === c.src) o = { ts: x.ts, acl: x.acl, pfs: x.pfs }; }
    if (!o || !!o.acl !== !!c.acl) return no('QM_IDLE', 'nopeer', { m });
    const md = x => c.acl && x ? x.replace(/\|.*/, '') : x; /* для сетей за шлюзами IOS сам берёт tunnel mode */
    const T = (r, x) => (x || '').split(' ').map(y => md(this.tset(r, y))).filter(Boolean), U = T(m, o.ts), t = T(n, c.ts).find(x => U.includes(x)); if (!t) return no('QM_IDLE', 'ts', { m }); /* наборов может быть несколько, берётся первый общий */
    if ((c.pfs || '') !== (o.pfs || '')) return no('QM_IDLE', 'ts', { m, pfs: 1 });
    if (c.acl) {
      const cov = (d, e) => (d.proto === 'ip' || d.proto === e.proto) && [0, 1].every(k => { const a = k ? d.dst : d.src, b = k ? e.dst : e.src; return ((b[1] & ~a[1]) >>> 0) === 0 && (((a[0] ^ b[0]) & ~a[1]) >>> 0) === 0; });
      const perm = L => L.filter((e, i) => e.act === 'permit' && !L.slice(0, i).some(d => d.act === 'deny' && cov(d, e)));
      const x = perm(this.acl(n, c.acl) || []), y = perm(this.acl(m, o.acl) || []), s = e => [e.proto, e.src, e.dst].join('/'), z = e => [e.proto, e.dst, e.src].join('/');
      if (!(c.ace ? x.filter(e => e === c.ace || e.seq === c.ace.seq) : x).some(e => y.some(q => s(e) === z(q)))) return no('QM_IDLE', 'proxy', { m });
    }
    return { p1: 'QM_IDLE', p2: true, m, ts: t.replace(/\|.*/, '') };
  }

  /* ---------- OSPF ---------- */
  oprocs(n, v = 4) { return v === 6 ? this.routes6(n) ? this.secs(n, /^ipv6 router ospf /) : [] : this.routes(n) ? this.secs(n, /^router ospf /) : []; }
  oproc(n, v = 4) { return this.oprocs(n, v)[0] || null; }
  /* ridOld: процесс уже работает со старым router-id, новый он возьмёт после clear ip ospf process */
  rid(n, v = 4, s0 = this.oproc(n, v)) { const o = this.d[n][v === 6 ? 'ridOld6' : 'ridOld']; if (o && s0) { if (o.s === s0) return o.id; if (o.m?.[s0.h]) return o.m[s0.h]; } const m = this.L(s0, /^router-id (\S+)/); if (m) return m[1]; const c = this.l3[n].filter(f => f.ip && f.up), l = c.filter(f => f.kind === 'loop'); return (l.length ? l : c).map(f => f.ip).sort((a, b) => ip2n(b) - ip2n(a))[0] || '0.0.0.0'; }
  brid(n) { const m = this.L(this.bsec(n), /^bgp router-id (\S+)/); if (m) return m[1]; const c = this.l3[n].filter(f => f.ip && f.up), l = c.filter(f => f.kind === 'loop'); return (l.length ? l : c).map(f => f.ip).sort((a, b) => ip2n(b) - ip2n(a))[0] || '0.0.0.0'; }
  oif(n, v = 4, only = null) {
    const procs = only ? [only] : this.oprocs(n, v), V6 = v === 6, w = V6 ? 'ipv6 ospf ' : 'ip ospf '; if (!procs.length) return [];
    const refOf = s => +(this.L(s, /^auto-cost reference-bandwidth (\d+)/)?.[1] || 100), bw = f => +(this.L(f.s, /^bandwidth (\d+)/)?.[1] || 0) / 1000 || (f.kind === 'tun' ? .1 : /^Fast/.test(f.n) ? 100 : 1000), aid = x => isIp(x) ? ip2n(x) : +x;
    const pmap = procs.filter(s => !V6 || this.rid(n, 6, s) !== '0.0.0.0').map(s => ({
      s, pid: s.h.split(' ')[V6 ? 3 : 2],
      nets: s.l.map(l => /^network (\S+) (\S+) area (\S+)/.exec(l)).filter(Boolean).sort((a, b) => ip2n(a[2]) - ip2n(b[2])),
      def: this.L(s, /^passive-interface default$/),
      ref: refOf(s),
      arA: new Map(s.l.map(l => /^area (\S+) authentication( message-digest)?$/.exec(l)).filter(Boolean).map(m => [aid(m[1]), m[2] ? 'md5' : 'text'])),
    }));
    if (!pmap.length) return [];
    return this.l3[n].filter(f => V6 ? f.up && f.v6.length : f.ip && f.up).map(f => {
      const x = this.L(f.s, V6 ? /^ipv6 ospf (\d+) area (\S+)/ : /^ip ospf (\d+) area (\S+)/);
      let P = null, a = null;
      if (x) { P = pmap.find(q => q.pid === x[1]); if (!P) return null; a = [0, x[2]]; }
      else if (!V6) { for (const q of pmap) { const m = q.nets.find(m => { const wm = (~ip2n(m[2])) >>> 0; return band(ip2n(f.ip), wm) === band(ip2n(m[1]), wm); }); if (m) { P = q; a = [0, m[3]]; break; } } }
      if (!P || !a) return null;
      const s = P.s, g = re => { for (const l of f.s.l) if (l.startsWith(w)) { const m = re.exec(l.slice(w.length)); if (m) return m[1]; } }, h = +g(/^hello-interval (\d+)/) || 10, area = aid(a[1]), am = g(/^authentication (message-digest|null)$/) || (f.s.l.includes(w + 'authentication') ? 'text' : '') || P.arA.get(area) || '', md = /^m/.test(am), tx = am === 'text';
      return { f, v, pid: P.pid, proc: s, area, exp: !!x, pas: P.def ? !s.l.includes('no passive-interface ' + f.n) : s.l.includes('passive-interface ' + f.n), h, dd: +g(/^dead-interval (\d+)/) || h * 4, cost: +g(/^cost (\d+)/) || (f.kind === 'loop' ? 1 : Math.min(65535, Math.max(1, Math.floor(P.ref / bw(f))))), ks: md ? f.s.l.filter(l => /^ip ospf message-digest-key /.test(l)) : [], pri: +(g(/^priority (\d+)/) ?? 1), au: md ? 'md5:' + (g(/^message-digest-key (.+)/) || '') : tx ? 'text:' + (g(/^authentication-key (.+)/) || '') : '', mi: f.s.l.includes(w + 'mtu-ignore'), pt: f.kind === 'tun' && !g(/^network (broadcast)/) || !!g(/^network (point-to-point)/) };
    }).filter(Boolean);
  }
  ospf(v = 4) {
    const O = {}, P = {}, V6 = v === 6, NB = {}, RB = V6 ? this.rib6 : this.rib, src = f => V6 ? this.ll(f) : f.ip, ad = f => V6 ? this.gua(f) : [f], filt = f => V6 ? f.in6 : f.in, MC = V6 ? 'ff02::5' : '224.0.0.5'; if (V6) this.nbr6 = NB; else this.nbr = NB;
    const pkey = (n, pid) => n + '|' + pid, rid = {};
    for (const n in this.d) if (!this.d[n].pc) {
      O[n] = this.oif(n, v); NB[n] = [];
      for (const s of this.oprocs(n, v)) { const pid = s.h.split(' ')[V6 ? 3 : 2], k = pkey(n, pid); P[k] = { n, pid, s, ifs: O[n].filter(x => x.proc === s), nb: [], areas: new Set() }; for (const x of P[k].ifs) P[k].areas.add(x.area); P[k].abr = P[k].areas.has(0) && P[k].areas.size > 1; rid[k] = this.rid(n, v, s); }
    }
    if (V6) this.oifs6 = O; else this.oifs = O;
    for (const n in O) for (const a of O[n]) for (const { f } of this.bcast(a.f)) {
      const b = O[f.dev]?.find(x => x.f === f); if (!b || a.pas || b.pas) continue;
      const ak = pkey(n, a.pid), bk = pkey(f.dev, b.pid);
      let why = ''; const hello = (x, y) => !filt(y.f) || this.pass(y.f.dev, filt(y.f), { src: src(x.f), dst: MC, proto: 'ospf' }), k = x => x.au.slice(0, 3);
      if (a.area !== b.area) why = 'area'; else if (!V6 && (a.f.len !== b.f.len && !(a.pt && b.pt) || !inNet(ip2n(a.f.ip), ip2n(b.f.ip), Math.min(a.f.len, b.f.len)))) why = 'subnet'; else if (a.h !== b.h || a.dd !== b.dd) why = 'timers'; else if (k(a) !== k(b)) why = 'auth'; else if (k(a) === 'tex' && a.au !== b.au || k(a) === 'md5' && (a.ks.length || b.ks.length) && !a.ks.some(k => b.ks.includes(k))) why = 'auth'; else if (rid[ak] === rid[bk]) why = 'rid';
      const iMtu = x => V6 && x.f.mtu6 || (x.f.kind === 'tun' ? x.f.ipmtu : !V6 && x.f.ipmtu || x.f.mtu);
      let st = why ? '' : !hello(b, a) ? '' : !hello(a, b) ? 'INIT' : iMtu(a) !== iMtu(b) && !(iMtu(a) > iMtu(b) ? b.mi || a.mi && 0 : a.mi) ? iMtu(a) > iMtu(b) ? 'EXCHANGE' : 'EXSTART' : 'FULL'; /* меньший MTU отбрасывает чужие DBD и остаётся в EXSTART, больший их принимает и ждёт в EXCHANGE: Cisco, документ 13684 */
      const edge = { a, b, dev: f.dev, pkey: bk, st, why }; NB[n].push(edge); P[ak].nb.push(edge);
    }
    /* туннель пропускает только в одну сторону: принимающий слышит Hello без своего router-id */
    for (const n in O) for (const b of O[n]) if (b.f.kind === 'tun' && b.f.up && !b.pas && !this.bcast(b.f).length) { const t = this.tunTo(b.f, 0), a = t.ok && O[t.f.dev]?.find(x => x.f === t.f); if (a && !a.pas) { const edge = { a, b, dev: n, pkey: pkey(n, b.pid), st: a.area === b.area ? 'INIT' : '', why: a.area === b.area ? '' : 'area' }; NB[t.f.dev].push(edge); P[pkey(t.f.dev, a.pid)].nb.push(edge); } }
    this.elect(O, NB, rid, v);
    const act = pk => P[pk].nb.filter(x => x.st === 'FULL' && x.a.pt === x.b.pt); /* разный тип сети: сосед FULL, а маршрутов нет */
    const max = {}; for (const pk in P) max[pk] = +(this.L(P[pk].s, /^maximum-paths (\d+)/)?.[1] || 4);
    const step = (st, ea, abr, skAbr) => {
      if (st === 'init') return ea === 0 ? 'in0' : 'n:' + ea;
      if (st === 'in0') return ea === 0 ? 'in0' : 'a:' + ea;
      if (st.startsWith('n:')) { const A = +st.slice(2); return ea === A ? st : skAbr ? null : ea === 0 ? 'via0' : abr ? 'a:' + ea : null; }
      if (st === 'via0') return ea === 0 ? 'via0' : 'a:' + ea;
      return ea === +st.slice(2) ? st : null;
    };
    const rsrc = (st, ax, abr, skAbr) => {
      if (st === 'in0') return ax === 0 ? 'O' : V6 ? 'OI' : 'O IA';
      if (st.startsWith('n:')) { const A = +st.slice(2); return ax === A ? 'O' : !skAbr && (ax === 0 || abr) ? V6 ? 'OI' : 'O IA' : null; }
      if (st === 'via0') return V6 ? 'OI' : 'O IA';
      return ax === +st.slice(2) ? V6 ? 'OI' : 'O IA' : null;
    };
    const rbCache = {};
    for (const sk in P) {
      const sp = P[sk], n = sp.n; if (!sp.ifs.length) continue;
      /* H: первые шаги к узлу-состоянию (с учётом правила магистрали Area 0), при равной стоимости их несколько */
      const start = sk + '@init', D = { [start]: 0 }, H = {}, q = [{ k: start, pk: sk, st: 'init' }], ids = { [rid[sk]]: sk }; /* два роутера с одним router-id в базе неразличимы: дальний теряется */
      const reached = {};
      while (q.length) {
        q.sort((a, b) => D[a.k] - D[b.k]); const u = q.shift();
        for (const e of act(u.pk)) {
          const ns = step(u.st, e.a.area, P[u.pk].abr, sp.abr); if (!ns) continue;
          if ((ids[rid[e.pkey]] ||= e.pkey) !== e.pkey) continue;
          const vk = e.pkey + '@' + ns, c = D[u.k] + e.a.cost, h = u.k === start ? [{ gw: src(e.b.f), ifn: e.a.f.n }] : H[u.k];
          if (D[vk] === undefined || c < D[vk]) { D[vk] = c; H[vk] = h.slice(); if (!q.some(x => x.k === vk)) q.push({ k: vk, pk: e.pkey, st: ns }); (reached[e.pkey] ||= new Map()).set(ns, vk); }
          else if (c === D[vk] && e.pkey !== sk) for (const x of h) if (H[vk].length < max[sk] && !H[vk].some(y => y.gw === x.gw && y.ifn === x.ifn)) H[vk].push(x);
        }
      }
      const put = (vk, mk, e) => {
        /* внутри OSPF порядок свой: O, IA, E1, E2, потом метрика, а у E2 ещё и дорога до того, кто принёс маршрут */
        const K = x => [x.src === 'O' ? 0 : /I/.test(x.src) ? 1 : /1$/.test(x.src) ? 2 : 3, x.m, /2$/.test(x.src) ? x.fm : 0], old = RB[n].filter(x => x.p === e.p && x.len === e.len && x.src[0] === 'O'); if (old.length) { const a = K(e), b = K(old[0]), d = a[0] - b[0] || a[1] - b[1] || a[2] - b[2]; if (d > 0) return; if (d < 0) for (const x of old) RB[n].splice(RB[n].indexOf(x), 1); }
        for (const h of H[vk]) if (RB[n].filter(x => x.p === e.p && x.len === e.len && x.ad === e.ad && x.m === e.m).length < max[sk]) this.ins(RB[n], { ...e, ...h, from: rid[mk], pid: sp.pid }); }, E = V6 ? 'OE' : 'O E';
      for (const mk in reached) {
        if (mk === sk) continue;
        const mp = P[mk], states = [...reached[mk].entries()];
        for (const [st, vk] of states) for (const x of mp.ifs) {
          const rs = rsrc(st, x.area, mp.abr, sp.abr); if (!rs) continue;
          for (const y of ad(x.f)) { const len = x.f.kind === 'loop' && !x.pt ? V6 ? 128 : 32 : y.len; put(vk, mk, { p: base(ip2n(y.ip), len), len, src: rs, ad: 110, m: D[vk] + x.cost }); }
        }
        const rank = st => st === 'in0' || st.startsWith('n:') ? 0 : 1, ranked = states.map(([st, vk]) => ({ r: rank(st), d: D[vk], vk })).sort((a, b) => a.r - b.r || a.d - b.d), best = ranked[0], bestVks = ranked.filter(x => x.r === best.r && x.d === best.d).map(x => x.vk);
        const s = mp.s, rb = (rbCache[mp.n] ||= this.ribBase(mp.n, v)), ex = (tail, df, d0) => { const M = +(/ metric (\d+)/.exec(tail || '')?.[1] ?? df), t = / metric-type 1/.test(tail || '') ? 1 : 2; return { t, m: t === 1 ? M + d0 : M, fm: d0 }; };
        const df = this.L(s, /^default-information originate( always)?(.*)$/); if (df && (df[1] || rb.some(e => !e.len) || !V6 && this.bgpT[mp.n]?.some(e => !e.len && !e.ib && e.best))) for (const vk of bestVks) { const x = ex(df[2], 1, D[vk]); put(vk, mk, { p: V6 ? 0n : 0, len: 0, src: (V6 ? 'OE' : 'O*E') + x.t, ad: 110, m: x.m, fm: x.fm }); }
        for (const w of ['static', 'connected']) { const rd = this.L(s, new RegExp('^redistribute ' + w + '(.*)$')); if (rd) for (const vk of bestVks) { const x = ex(rd[1], 20, D[vk]); for (const e of rb) if (e.len && e.src === (w === 'static' ? 'S' : 'C') && !mp.ifs.some(x => x.f.n === e.ifn && w === 'connected')) put(vk, mk, { p: e.p, len: e.len, src: E + x.t, ad: 110, m: x.m, fm: x.fm }); } }
      }
    }
  }
  /* DR и BDR. Роли помнит rt.dr: пришедший позже с большим приоритетом никого не вытесняет, пока процесс не перезапустят */
  elect(O, NB, rid, v) {
    const ridOf = x => rid[x.f.dev + '|' + x.pid] || rid[x.f.dev];
    const R = this.rt.dr ||= {}, key = x => v + '|' + x.f.dev + '|' + x.f.n, seen = new Set(), live = new Set(), best = L => L.sort((a, b) => b.pri - a.pri || ip2n(ridOf(b)) - ip2n(ridOf(a)))[0];
    for (const n in O) for (const x of O[n]) {
      if (x.pt || x.f.kind === 'loop' || seen.has(x)) continue; const G = [x]; seen.add(x); if (!x.pas) for (const y of G) for (const e of NB[y.f.dev]) if (e.a === y && !e.b.pt && /^(FULL|EXSTART|EXCHANGE)$/.test(e.st) && !seen.has(e.b)) { seen.add(e.b); G.push(e.b); }
      const C = G.filter(y => y.pri > 0), was = r => C.filter(y => R[key(y)] === r); let d = best(was('DR')), b = best(was('BDR').concat(was('DR')).filter(y => y !== d)); if (!d) { d = b || best(C.slice()); b = b === d ? null : b; } if (!b) b = best(C.filter(y => y !== d));
      /* сосед с типом point-to-point в выборах не участвует, но этот конец видит его Hello и сам отводит ему место: старшему DR, младшему BDR */
      const M = x.pas ? [] : G.flatMap(y => NB[y.f.dev].filter(e => e.a === y && e.b.pt && /^(FULL|EXSTART|EXCHANGE)$/.test(e.st))), Q = M.map(e => e.b).filter(y => y.pri > 0); if (Q.length) { const top = best([...C, ...Q]); if (!was('DR').length && !was('BDR').length && Q.includes(top)) { d = top; b = null; } else if (!b) b = best(Q); } for (const e of M) e.nr = e.b === d ? 'DR' : e.b === b ? 'BDR' : 'DROTHER';
      for (const y of G) { y.role = y === d ? 'DR' : y === b ? 'BDR' : 'DROTHER'; y.DR = d; y.BDR = b; R[key(y)] = y.role; live.add(key(y)); }
      if (!d) for (const y of G) for (const e of NB[y.f.dev]) if (e.a === y && /^(FULL|EXSTART|EXCHANGE)$/.test(e.st)) e.st = '2WAY'; /* приоритет 0 у всех: выбирать некого, базой никто не обменивается */
    }
    for (const k in R) if (k[0] === '' + v && !live.has(k)) delete R[k];
  }

  /* ---------- BGP ---------- */
  plist(n, name, e) {
    const L = name ? this.d[n].g.map(l => /^ip prefix-list (\S+) seq (\d+) (permit|deny) (\S+)\/(\d+)(?: ge (\d+))?(?: le (\d+))?$/.exec(l)).filter(m => m && m[1] === name).sort((a, b) => a[2] - b[2]) : [];
    if (!L.length) return true; const h = L.find(m => e.len >= +(m[6] || m[5]) && e.len <= +(m[7] || (m[6] ? 32 : m[5])) && inNet(e.p, ip2n(m[4]), +m[5])); return !!h && h[3] === 'permit';
  }
  bsec(n) { return this.d[n].pc ? null : this.secs(n, /^router bgp /)[0]; }
  bgp() {
    const A = {}; this.bn = {};
    for (const n in this.d) { const s = this.bsec(n); if (s) A[n] = +s.h.split(' ')[2]; }
    const nb = n => { const s = this.bsec(n), g = (ip, w) => this.L(s, new RegExp(`^neighbor ${ip.replace(/\./g, '\\.')} ${w}`)); return s.l.map(l => /^neighbor (\S+) remote-as (\d+)/.exec(l)).filter(Boolean).map(m => ({ ip: m[1], as: +m[2], us: g(m[1], 'update-source (\\S+)')?.[1], nhs: !!g(m[1], 'next-hop-self'), mh: !!g(m[1], 'ebgp-multihop'), sd: !!g(m[1], 'shutdown'), pli: g(m[1], 'prefix-list (\\S+) in')?.[1], plo: g(m[1], 'prefix-list (\\S+) out')?.[1] })); };
    const N = {}; for (const n in A) N[n] = nb(n);
    const src = (n, x) => { if (x.us) return this.iface(n, x.us)?.ip; const r = this.look(n, x.ip); return r && this.iface(n, r.ifn)?.ip; };
    const tries = (n, x) => {
      const s = src(n, x), r = this.look(n, x.ip); if (!s || !r || !r.len && x.as === A[n]) return { st: 'Idle' };
      if (x.as !== A[n] && r.src !== 'C' && !x.mh) return { st: 'Idle' };
      const f = this.fwd(n, { src: s, dst: x.ip, proto: 'tcp', sport: 50000, dport: 179 }); if (!f.ok || A[f.dev] === undefined) return { st: 'Active' };
      const y = N[f.dev].find(y => y.ip === s); if (!y) return { st: 'Active' };
      const b = this.fwd(f.dev, { src: x.ip, dst: s, proto: 'tcp', sport: 179, dport: 50000, est: 1 }); if (!b.ok) return { st: 'Active' };
      if (x.as !== A[f.dev] || y.as !== A[n]) return { st: 'Idle', why: 'as', real: A[f.dev] }; if (x.sd || y.sd) return { st: 'Idle' };
      return { st: 'Established', m: f.dev, y };
    };
    for (const n in A) this.bn[n] = N[n].map(x => ({ ...x, r: x.sd ? { st: 'Idle (Admin)' } : tries(n, x) }));
    for (const n in A) for (const x of this.bn[n]) if (x.r.st === 'Active') for (const m in A) if (m !== n) for (const y of this.bn[m]) if (y.r.st === 'Established' && y.r.m === n && y.r.y.ip === x.ip) x.r = { st: 'Established', m, y };
    const T = {}; for (const n in A) { T[n] = []; for (const l of this.bsec(n).l) { const m = /^network (\S+)(?: mask (\S+))?/.exec(l); if (!m) continue; const p = ip2n(m[1]), len = m[2] ? m2l(m[2]) : p < 2 ** 31 ? 8 : p < 3 * 2 ** 30 ? 16 : 24; if (this.rib[n].some(e => e.p === p && e.len === len)) T[n].push({ p, len, path: [], nh: '0.0.0.0', own: 1 }); } }
    /* next hop может находиться и через маршрут по умолчанию из BGP: IOS считает такой путь годным */
    const brid = {}, devs = Object.keys(A).sort(); for (const n of devs) brid[n] = ip2n(this.brid(n));
    const dflt = n => T[n].some(e => !e.len && !e.own && this.look(n, e.nh)?.len);
    const best = (n, p, len) => { const lm = e => this.look(n, e.nh)?.m ?? 1e12; return T[n].filter(e => e.p === p && e.len === len && (e.own || (e.ok = this.look(n, e.nh) ? !!(e.len || this.look(n, e.nh).len || !e.ib) : !!e.len && dflt(n)))).sort((a, b) => !!b.own - !!a.own || a.path.length - b.path.length || !!a.ib - !!b.ib || lm(a) - lm(b) || (brid[a.from] || 0) - (brid[b.from] || 0) || ip2n(a.nh) - ip2n(b.nh))[0]; };
    for (let k = 0; k < Math.max(12, devs.length * 2); k++) { let ch = 0; for (const n of devs) for (const x of this.bn[n]) if (x.r.st === 'Established') {
      const m = x.r.m, ib = A[n] === A[m], back = this.bn[m].find(y => y.r.m === n) || {}, seen = new Set();
      for (const e of T[n].slice()) {
        const id = e.p + '/' + e.len; if (seen.has(id)) continue; seen.add(id); const b = best(n, e.p, e.len); const path = !b ? [] : ib ? b.path : [A[n], ...b.path];
        if (!b || ib && b.ib || b.from === m || path.includes(A[m]) || !this.plist(n, x.plo, e) || !this.plist(m, back.pli, e)) { const z = T[m].findIndex(y => y.p === e.p && y.len === e.len && y.from === n); if (z >= 0) { T[m].splice(z, 1); ch = 1; } continue; }
        const nh = !ib || b.own || x.nhs ? back.ip || src(n, x) : b.nh;
        const o = T[m].find(y => y.p === e.p && y.len === e.len && y.from === n), v = { p: e.p, len: e.len, path, nh, ib, from: n }; if (o) { if (o.nh !== v.nh || o.ib !== v.ib || o.path.join() !== v.path.join()) { Object.assign(o, v); ch = 1; } } else { T[m].push(v); ch = 1; }
      }
      for (let z = T[m].length - 1; z >= 0; z--) { const y = T[m][z]; if (y.from === n && !seen.has(y.p + '/' + y.len)) { T[m].splice(z, 1); ch = 1; } }
    } if (!ch) break; }
    for (const n in A) {
      const done = new Set(); for (const e of T[n].slice().sort((a, b) => a.len - b.len)) { const id = e.p + '/' + e.len; if (done.has(id)) continue; done.add(id); const b = best(n, e.p, e.len); if (!b) continue; b.best = 1; if (b.own) continue; const c = this.look(n, b.nh); if (c) this.ins(this.rib[n], { p: b.p, len: b.len, src: b.len ? 'B' : 'B*', ad: b.ib ? 200 : 20, m: 0, ifn: c.ifn, gw: c.src === 'C' ? b.nh : c.gw, nh: b.nh }); }
    }
    this.bgpT = T; this.bas = A;
  }
  /* Считаем изменения после сходимости, а не на промежуточных проходах SPF. */
  bgpStats() {
    const T = this.bgpT, prev = this.rt.sessions || {}, tables = this.rt.bgpTables ||= {};
    this.rt.sessions = {};
    const signature = entries => entries.map(e => [e.p, e.len, e.nh, e.path, e.best].join('/')).sort().join(';');
    for (const n in this.bas) {
      const table = signature(T[n]), prior = tables[n];
      if (prior?.table !== table) tables[n] = { table, version: (prior?.version || 0) + 1 };
      for (const x of this.bn[n]) {
        const key = n + '|' + x.ip, old = prev[key], up = x.r.st === 'Established';
        const rx = up ? signature(T[n].filter(e => e.from === x.r.m)) : '';
        const tx = up ? signature(T[x.r.m].filter(e => e.from === n)) : '';
        const s = this.rt.sessions[key] = old?.up === up && old.as === x.as ? old : { up, as: x.as, since: Date.now(), sent: 0, recv: 0 };
        if (up && s.rx !== rx && (rx || s.rx)) s.recv++;
        if (up && s.tx !== tx && (tx || s.tx)) s.sent++;
        s.rx = rx; s.tx = tx;
      }
    }
  }

  /* ---------- DHCP ---------- */
  dopt(s) { const g = re => this.L(s, re)?.[1], o = {}; if (!s) return o; for (const l of s.l) { const m = /^option (\d+) (?:ip|hex|ascii) (.+)$/.exec(l); if (m) o[m[1]] = m[2].replace(/"/g, ''); } return { gw: g(/^default-router (\S+)/), dns: g(/^dns-server (.+)/), dom: g(/^domain-name (\S+)/), opt: o }; }
  pools(n) { return this.secs(n, /^ip dhcp pool /).map(s => { const m = this.L(s, /^network (\S+) (\S+)/); return m && { name: s.h.slice(13), p: ip2n(m[1]), len: m2l(m[2]), ...this.dopt(s) }; }).filter(Boolean); }
  /* пул под одно устройство: host АДРЕС МАСКА и client-identifier (01 + MAC) или hardware-address. Чего в нём нет, берётся из пула сети */
  hpools(n) { return this.secs(n, /^ip dhcp pool /).map(s => { const m = this.L(s, /^host (\S+) (\S+)/); return m && { name: s.h.slice(13), ip: m[1], len: m2l(m[2]), cid: this.L(s, /^client-identifier (\S+)/)?.[1].replace(/\./g, '').toLowerCase(), hw: this.L(s, /^hardware-address (\S+)/)?.[1].toLowerCase(), ...this.dopt(s) }; }).filter(Boolean); }
  mine(srv, n, p) { const m = this.mac(n, 'Ethernet0').replace(/\./g, ''), no = this.d[n].pc.noid; return this.hpools(srv).find(h => inNet(ip2n(h.ip), p.p, p.len) && (no ? h.hw?.replace(/\./g, '') === m : h.cid === '01' + m)); }
  /* конфликты: сервер перед выдачей пингует адрес. rt.conf хранит найденные раньше, dconf те, что видны сейчас */
  /* rt.sq: адреса живых чужих устройств. После clear список пуст до следующего запроса (ipconfig /renew или новая выдача), и они в него вернутся */
  confl(n) { const o = { ...(this.dconf?.[n] || {}), ...(this.rt.conf?.[n] || {}) }, h = this.d[n].clc; if (h && !this.tst && h.sig === this.csig(n)) for (const ip of h.ips) if (!this.rt.conf?.[n]?.[ip]) delete o[ip]; return o; }
  csig(n) { return JSON.stringify([Object.keys(this.dconf?.[n] || {}), Object.entries(this.lease).filter(([, l]) => l.srv === n).map(([x, l]) => x + l.ip)]); }
  /* клиент заново просит адрес */
  renew(n) { delete this.d[n].rel; for (const m in this.d) { delete this.d[m].clc; delete this.d[m].clb?.[n]; } this.dirty = 1; }
  excl(n) { return this.d[n].g.map(l => /^ip dhcp excluded-address (\S+)(?: (\S+))?/.exec(l)).filter(Boolean).map(m => [ip2n(m[1]), ip2n(m[2] || m[1])]); }
  /* rt.gh: сколько чужих телефонов прошло через пул за месяц. Чем длиннее аренда, тем больше адресов занято; уже выданные аренды живут, пока их не сбросят */
  dlease(n, name) { const m = this.L(this.sec(n, 'ip dhcp pool ' + name), /^lease (\S+)(?: (\d+))?(?: (\d+))?/); return !m ? 24 : m[1] === 'infinite' ? 1e6 : +m[1] * 24 + +(m[2] || 0) + (m[3] || 0) / 60; }
  dsize(n, p) { let e = 0, at = p.p + 1; const top = p.p + 2 ** (32 - p.len) - 2; for (const [a, b] of this.excl(n).sort((a, b) => a[0] - b[0])) { const lo = Math.max(a, at), hi = Math.min(b, top); if (hi >= lo) { e += hi - lo + 1; at = hi + 1; } } for (const c of new Set([...Object.keys(this.rt.conf?.[n] || {}), ...(this.rt.sq?.[n] || [])])) { const x = ip2n(c); if (x > p.p && x <= top && !this.excl(n).some(r => x >= r[0] && x <= r[1])) e++; } return top - p.p - e; }
  dneed(n, p) { const g = this.rt.gh?.[n]; if (!g || ip2n(g.net) !== p.p) return 0; const h = this.dlease(n, p.name); return Math.round(g.n * (h >= 168 ? 1 : h >= 24 ? .4 : .12)); }
  dheld(n, p) { const g = this.rt.gh?.[n]; return !g || ip2n(g.net) !== p.p ? 0 : g.old ? g.n : this.dneed(n, p); }
  dcrowd(n, p, used) { const h = this.dheld(n, p); return h > 0 && this.dsize(n, p) - h - Object.values(this.lease).filter(l => l.srv === n && inNet(ip2n(l.ip), p.p, p.len)).length <= 0; }
  freeIp(n, p, used, st) { const x = this.excl(n), rs = new Set(this.hpools(n).map(h => h.ip)); for (let i = p.p + 1; i < p.p + 2 ** (32 - p.len) - 1; i++) { const z = x.find(r => i >= r[0] && i <= r[1]); if (z) { i = z[1]; continue; } const a = n2ip(i); if (this.rt.conf?.[n]?.[a] || rs.has(a)) continue; if (this.rt.sq?.[n]?.includes(a)) { if (st) ((this.dconf ||= {})[n] ||= {})[a] = 'Ping'; continue; } if (!used.has(a)) return a; if (st?.has(a) && !this.l3[n].some(f => f.ip === a)) ((this.dconf ||= {})[n] ||= {})[a] = 'Ping'; } return null; }
  dhcp(w = 0) {
    if (!w) { const used = new Set(); for (const n in this.d) for (const f of this.l3[n]) if (f.ip) used.add(f.ip); this.dfail = {}; this.drops = {}; this.dconf = {}; this.dused = [used, new Set(used)]; } const [used, st] = this.dused;
    for (const n in this.d) if (!!this.d[n].wifi !== !!w) continue; else if (!this.d[n].pc?.dhcp) delete this.d[n].rel; else {
      const f = this.l3[n][0]; this.dfail[n] = 'none'; if (!f.up) { delete this.d[n].rel; this.dfail[n] = 'link'; continue; }
      for (const { f: g, path } of this.bcast(f).slice().sort((a, b) => a.path.length - b.path.length)) {
        if (!g.ip || this.d[g.dev].pc) continue; let srv = null, sip = g.ip;
        if (g.in && !this.pass(g.dev, g.in, { src: '0.0.0.0', dst: '255.255.255.255', proto: 'udp', sport: 68, dport: 67 })) { this.dfail[n] = 'acl'; continue; }
        const pool = m => this.pools(m).find(p => p.len === g.len && inNet(ip2n(g.ip), p.p, p.len));
        if (pool(g.dev)) srv = g.dev;
        else for (const l of g.s.l) { const h = !srv && /^ip helper-address (\S+)/.exec(l); if (!h) continue; const a = this.fwd(g.dev, { src: g.ip, dst: h[1], proto: 'udp', sport: 67, dport: 67 }); if (a.ok && this.fwd(a.dev, { src: h[1], dst: g.ip, proto: 'udp', sport: 67, dport: 67 }).ok && pool(a.dev)) { srv = a.dev; sip = h[1]; } }
        if (!srv) continue;
        const bad = path.find(s => this.gl(s.sw, /^ip dhcp snooping$/) && this.d[s.sw].g.some(l => { const m = /^ip dhcp snooping vlan (\S+)/.exec(l); return m && vlist(m[1]).has(s.v); }) && !this.L(this.pcfg(s.sw, s.i), /^ip dhcp snooping trust$/));
        if (!bad && this.op82(f, g, srv)) { this.dfail[n] = 'opt82'; continue; }
        if (bad) { this.dfail[n] = 'snoop'; (this.drops ||= {})[bad.sw + '|' + bad.i] = 1; continue; }
        const p = pool(srv), h = this.mine(srv, n, p), ip = h ? h.ip : this.dcrowd(srv, p, used) ? null : this.freeIp(srv, p, used, st); if (!ip) { this.dfail[n] = 'full'; continue; }
        used.add(ip); if (this.d[n].rel) { this.dfail[n] = 'rel'; break; } (this.lvia ||= {})[n] = g; this.lease[n] = { ip, hours: this.dlease(srv, h && this.L(this.sec(srv, 'ip dhcp pool ' + h.name), /^lease /) ? h.name : p.name), len: p.len, gw: h?.gw || p.gw, dns: h?.dns || p.dns, srv, sip, dom: h?.dom || p.dom, opt: { ...p.opt, ...h?.opt }, ...(h ? { man: h.name } : {}) }; f.ip = ip; f.len = p.len; delete this.dfail[n]; break;
      }
      if (!f.ip && !this.d[n].rel) { f.apipa = '169.254.' + (this.d[n].idx * 37 % 254 + 1) + '.' + (this.d[n].idx * 91 % 254 + 1); }
    }
  }
  dhcpRenew(n) {
    const L = this.lease[n]; if (!L) return false;
    if (!L.sip) return true;
    const f = this.fwd(n, { src: L.ip, dst: L.sip, proto: 'udp', sport: 68, dport: 67 });
    if (!f.ok || f.dev !== L.srv) return false;
    const b = this.fwd(L.srv, { src: L.sip, dst: L.ip, proto: 'udp', sport: 67, dport: 68 });
    return b.ok && b.dev === n;
  }

  /* ---------- этап 2: что из нового вообще есть в сети. Чего нет, то не считается ---------- */
  scan() {
    const fx = { dai: null }; for (const n in this.d) {
      const d = this.d[n]; if (d.wifi || d.lap) fx.air = 1; if (d.pc) { if (d.pc.vpn?.on) fx.vpn = 1; continue; }
      for (const s of d.s) if (s.h[0] === 't' && s.h.startsWith('track ')) { fx.trk = 1; break; }
      for (const l of d.g) if (l[0] === 'd') { if (l === 'dot1x system-auth-control') fx.dx = 1; } else if (l.startsWith('ip arp inspection vlan ')) { fx.dai ||= {}; const S = fx.dai[n] ||= new Set(); for (const v of vlist(l.split(' ')[4])) S.add(v); }
    } return fx;
  }
  get flows() { return this.rt.flow || this.b.flow || []; }
  rateOf(n, i) { const k = n + '|' + i, f = o => { for (const x in o || {}) if (this.pkey(x) === k) return o[x]; }; return f(this.rt.rate) ?? f(this.b.rate) ?? 0; }
  /* ---------- track и IP SLA ---------- */
  trkOf(n, id) { return this.secs(n, /^track /).find(s => s.h.split(' ')[1] === '' + id); }
  /* true, false или undefined, если такого track нет. Старая запись standby track называет сам интерфейс */
  trkSt(n, id, k = 0) {
    if (!/^\d+$/.test(id)) { const f = this.iface(n, normIf(id) || id); return f ? !!f.up && !f.swp || this.up(n, f.n) : false; } const s = this.trkOf(n, id); if (!s || k > 5) return undefined; const w = s.h.split(' ');
    if (w[2] === 'interface') { const f = this.iface(n, w[3]); return !!f && !!(f.swp ? this.up(n, f.n) : f.up) && (w[4] !== 'ip' || !!f.ip); }
    if (w[2] === 'list') { const L = s.l.map(l => /^object (\d+)( not)?/.exec(l)).filter(Boolean).map(m => !!this.trkSt(n, m[1], k + 1) !== !!m[2]); return L.length > 0 && (w[4] === 'or' ? L.some(Boolean) : L.every(Boolean)); }
    return this.trk?.[n + '|' + id] ?? true;
  }
  slaOf(n, id) { const s = this.sec(n, 'ip sla ' + id); return s && { s, run: !!this.gl(n, new RegExp(`^ip sla schedule ${id} .*start-time now`)), m: this.L(s, /^(icmp-echo|tcp-connect) (\S+)(?: (\d+))?(?: source-(?:interface|ip) (\S+))?/) }; }
  slaOk(n, id) { const x = this.slaOf(n, id); if (!x?.run || !x.m) return false; const src = x.m[4] && (isIp(x.m[4]) ? x.m[4] : this.iface(n, x.m[4])?.ip); return !(x.m[4] && (!src || !this.local(n, src))) && this.talk(n, x.m[2], { src, ...(x.m[1][0] === 't' ? { proto: 'tcp', port: +x.m[3] } : {}) }).ok; }
  /* пробы идут по готовым маршрутам, поэтому сначала все живы, потом упавшие меняют HSRP и маршруты. Упавшая в этом же расчёте не оживает: иначе она прыгала бы, как в жизни прыгает проба через запасной канал */
  tracks(run, was) {
    for (let k = 0; k < 4; k++) {
      const T = this.trk ||= {}; let ch = 0; for (const n in this.d) if (!this.d[n].pc) for (const s of this.secs(n, /^track /)) { const w = s.h.split(' '), key = n + '|' + w[1]; if (w[2] !== 'ip' || T[key] === false) continue; const ok = w[3] === 'sla' ? this.slaOk(n, w[4]) : this.rib[n].some(r => r.p === ip2n(w[4]) && r.len === m2l(w[5])); if (!ok) { T[key] = false; ch = 1; } }
      if (!ch) return; this.rt.hsrp = { ...was }; this.hs(); this.wait = {}; run();
    }
  }

  /* ---------- AAA ---------- */
  k0(x) { const m = /^(?:([067]) )?(\S+)$/.exec(x || ''); return !m ? '' : m[1] === '7' || m[1] === '6' ? un7(m[2]) : m[2]; }
  srcOf(n, i) { return i ? this.iface(n, i)?.up && this.iface(n, i).ip || null : null; }
  /* серверы группы: { p: radius | tacacs, ip, port, key, src } */
  group(n, name) {
    const s = /^(radius|tacacs\+)$/.test(name) ? null : this.secs(n, /^aaa group server /).find(s => s.h.split(' ')[4] === name), p = s ? s.h.split(' ')[3].replace('+', '') : name.replace('+', ''); if (!s && !/^(radius|tacacs\+)$/.test(name)) return [];
    const gk = this.k0(this.gl(n, new RegExp(`^${p}-server key (.+)$`))?.[1]), si = this.L(s, new RegExp(`^ip ${p} source-interface (\\S+)`))?.[1] || this.gl(n, new RegExp(`^ip ${p} source-interface (\\S+)`))?.[1], R = p === 'radius', all = [];
    for (const x of this.secs(n, new RegExp(`^${p} server `))) { const a = this.L(x, /^address ipv4 (\S+)(?: auth-port (\d+))?(?: acct-port (\d+))?/); if (a) all.push({ p, name: x.h.split(' ')[2], ip: a[1], acct: R ? +(a[3] || 1813) : undefined, port: R ? +(a[2] || 1812) : +(this.L(x, /^port (\d+)/)?.[1] || 49), key: this.k0(this.L(x, /^key (.+)$/)?.[1]) || gk }); }
    for (const l of this.d[n].g) { const m = l.startsWith(p + '-server host ') && /^\S+ host (\S+)(?: auth-port (\d+))?(?: acct-port (\d+))?(?: key (.+))?$/.exec(l); if (m) all.push({ p, ip: m[1], acct: R ? +(m[3] || 1646) : undefined, port: R ? +(m[2] || 1645) : 49, key: this.k0(m[4]) || gk }); }
    const L = !s ? all : s.l.flatMap(l => { const m = /^server name (\S+)/.exec(l), q = /^server (\d\S+)/.exec(l), v = /^server-private (\S+)(?: auth-port (\d+))?(?: acct-port (\d+))?(?: key (.+))?$/.exec(l); return m ? all.filter(x => x.name === m[1]) : q ? all.filter(x => x.ip === q[1]).slice(0, 1) : v ? [{ p, ip: v[1], acct: R ? +(v[3] || 1813) : undefined, port: R ? +(v[2] || 1812) : 49, key: this.k0(v[4]) || gk }] : []; });
    return L.map(x => ({ ...x, si, src: this.srcOf(n, si) }));
  }
  /* запрос к одному серверу. dead: пакет не дошёл, не вернулся, сервер не знает этого клиента или ключ не тот */
  srvAsk(n, x) {
    const T = x.p !== 'radius', r = this.talk(n, x.ip, { proto: T ? 'tcp' : 'udp', port: x.port, src: x.src }); if (!r.ok) return null; const q = this.d[r.f.dev].pc?.[T ? 'tac' : 'rad']; if (!q || T ? !q : ![1812, 1645].includes(x.port)) return null;
    const k = q.cl?.[r.f.p.src]; return k !== undefined && k === x.key ? q : null;
  }
  srvUp(n, x) { return !!this.srvAsk(n, x); }
  srvTry(n, x, user, pass, mab) {
    const q = this.srvAsk(n, x); if (!q) return { r: 'dead' }; if (mab) return (q.mab || []).includes(mab) ? { r: 'accept', ...(q.users?.[mab] || {}) } : { r: 'reject' };
    const u = q.users?.[user], pw = u && typeof u === 'object' ? u.pw : u; return u !== undefined && pw === pass ? { r: 'accept', priv: u.priv, vlan: u.vlan } : { r: 'reject' };
  }
  groupTry(n, g, user, pass, mab) { for (const x of this.group(n, g)) { const r = this.srvTry(n, x, user, pass, mab); if (r.r !== 'dead') return { ...r, srv: x, p: x.p }; } return { r: 'dead' }; }
  /* методы списка: [['group', имя], ['local'], ...]. undefined: списка нет */
  methods(n, kind, list) {
    const w = kind === 'exec' ? 'authorization exec' : kind === 'net' ? 'authorization network' : 'authentication ' + kind, m = this.gl(n, new RegExp(`^aaa ${w} ${String(list || 'default').replace(/[^\w-]/g, '.')} (.+)$`)); if (!m) return kind === 'login' ? list && list !== 'default' ? [] : [['local']] : undefined;
    const t = m[1].split(' '), o = []; while (t.length) { const x = t.shift(); o.push(x === 'group' ? ['group', t.shift()] : [x]); } return o;
  }
  userOf(n, u) { const m = this.gl(n, new RegExp(`^username ${String(u).replace(/[^\w-]/g, '.')} (?:privilege (\\d+) )?(?:secret|password) (.+)$`)); return m && { priv: +(m[1] || 1), pw: m[2] }; }
  enPw(n) { return (this.gl(n, /^enable secret (.+)$/) || this.gl(n, /^enable password (.+)$/))?.[1]; }
  authBy(n, M, user, pass, line) {
    for (const [k, g] of M || []) {
      if (k === 'group') { const r = this.groupTry(n, g, user, pass); if (r.r === 'dead') continue; return { ...r, by: g }; }
      if (k === 'none') return { r: 'accept', by: k }; if (/^local/.test(k)) { const u = this.userOf(n, user); return { r: u && pwEq(u.pw, pass) ? 'accept' : 'reject', priv: u?.priv, by: 'local' }; }
      const w = k === 'enable' ? this.enPw(n) : k === 'line' ? this.L(line, /^password (.+)$/)?.[1] : ''; if (!w) continue; return { r: pwEq(w, pass) ? 'accept' : 'reject', by: k };
    } return { r: 'dead' };
  }
  /* вход на линию: { ok, lvl, r } */
  login(n, user, pass, way = 'ssh', s = way === 'con' ? this.secs(n, /^line con/)[0] : this.vtyS(n)[0]) {
    const lv = +(this.L(s, /^privilege level (\d+)/)?.[1] || 0), nm = !!this.gl(n, /^aaa new-model$/); if (!s) return { ok: false, r: 'reject' };
    if (nm) {
      const r = this.authBy(n, this.methods(n, 'login', this.L(s, /^login authentication (\S+)/)?.[1]), user, pass, s); if (r.r !== 'accept') return { ok: false, r: r.r, by: r.by }; let lvl = lv || 1; /* на консоли exec не проверяют без aaa authorization console */ const E = way === 'con' && !this.gl(n, /^aaa authorization console$/) ? undefined : this.methods(n, 'exec', this.L(s, /^authorization exec (\S+)/)?.[1]); let done = !E;
      for (const [k, g] of E || []) { if (k === 'group') { const q = this.groupTry(n, g, user, pass); if (q.r === 'dead') continue; if (q.r === 'reject') return { ok: false, r: 'authz', by: g }; lvl = q.priv || lvl; done = true; break; } if (/^local/.test(k)) { const u = this.userOf(n, user); if (!u) return { ok: false, r: 'authz', by: k }; lvl = Math.max(u.priv, lv); done = true; break; } done = true; break; }
      if (!done) return { ok: false, r: 'authz' }; /* все серверы молчат, а запасного метода в списке нет: % Authorization failed */
      return { ok: true, lvl, r: 'accept', by: r.by };
    }
    if (this.L(s, /^login local$/)) { const u = this.userOf(n, user), ok = !!u && pwEq(u.pw, pass); return { ok, lvl: Math.max(u?.priv || 1, lv), r: ok ? 'accept' : 'reject', by: 'local' }; }
    if (way === 'ssh') return { ok: false, r: 'reject' }; if (this.L(s, /^no login$/)) return { ok: true, lvl: lv || 1, r: 'accept' }; const w = this.L(s, /^password (.+)$/)?.[1], ok = !!w && pwEq(w, pass); return { ok, lvl: lv || 1, r: ok ? 'accept' : 'reject', by: 'line' };
  }
  /* какой уровень нужен команде: по умолчанию 1 или 15, privilege exec level меняет */
  cmdLvl(n, cmd) {
    const c = cmd.trim().toLowerCase(); let L = /^(conf|wr|copy|erase|delete|reload|clear|debug|undebug|test|clock|sh\w* (run|start|tech|access-l|ip access|crypto|snmp)|monitor|more|dir)/.test(c) ? 15 : 1, k = 0; const T = c.split(/\s+/);
    for (const l of this.d[n].g) { const m = /^privilege exec (?:all )?level (\d+) (.+)$/.exec(l); if (!m) continue; const w = m[2].toLowerCase().split(' '); if (w.length > k && w.length <= T.length && w.every((x, i) => x.startsWith(T[i]))) { k = w.length; L = +m[1]; } } return L;
  }
  /* ---------- 802.1X и MAB ---------- */
  dxCfg(n, i) {
    const s = this.isec(n, i), g = re => this.L(s, re)?.[1]; if (!this.sw(n) || !s || !this.gl(n, /^dot1x system-auth-control$/) || (g(/^(?:authentication|dot1x) port-control (\S+)/) || 'force-authorized') === 'force-authorized') return null; const ord = (g(/^authentication order (.+)$/) || 'dot1x mab').split(' '), pae = !!this.L(s, /^dot1x pae (authenticator|both)$/), mab = !!this.L(s, /^mab( eap)?$/);
    const ev = k => +(this.L(s, new RegExp(`^authentication event ${k} action authorize vlan (\\d+)`))?.[1] || 0); return { force: g(/^(?:authentication|dot1x) port-control (\S+)/) === 'force-unauthorized', ord: ord.filter(x => x === 'dot1x' ? pae : mab), hm: g(/^authentication host-mode (\S+)/) || 'single-host', fail: ev('fail'), nores: ev('no-response'), dead: ev('server dead'), open: !!this.L(s, /^authentication open$/) };
  }
  dxRun() {
    const D = {}; for (const n in this.d) if (this.sw(n) && !this.d[n].dumb) for (const i of this.d[n].ports) {
      const c = this.dxCfg(n, i); if (!c) continue; const o = {}, E = this.ends(n, i), M = this.methods(n, 'dot1x') || []; let data = 0, k = 0;
      for (const x of E) {
        const pc = this.d[x].pc, ph = !!this.d[x].phone; if (!pc) { o[x] = { ok: false, r: 'none' }; continue; } let r = { ok: false, r: 'none' };
        if (!c.force) for (const w of c.ord) {
          if (w === 'dot1x' && !pc.dot1x) continue; const g = M.find(m => m[0] === 'group')?.[1], a = g ? this.groupTry(n, g, pc.user, pc.pass, w === 'mab' ? x : null) : { r: 'dead' }; r = { ok: a.r === 'accept', r: a.r, m: w, vlan: a.vlan, user: w === 'mab' ? this.mac(x, 'Ethernet0').replace(/\./g, '') : pc.user, srv: a.srv }; if (r.ok) break;
        }
        if (!r.ok && !c.force) { const v = r.r === 'dead' ? c.dead : r.r === 'reject' && r.m === 'dot1x' ? c.fail : !pc.dot1x ? c.nores : 0; if (v) r = { ...r, ok: true, vlan: v, ev: r.r === 'dead' ? 'dead' : r.r === 'reject' && r.m === 'dot1x' ? 'fail' : 'nores' }; }
        if (r.ok) { if (c.hm === 'single-host' && k || c.hm === 'multi-domain' && !ph && data) r = { ...r, ok: false, many: 1 }; k++; if (!ph) data++; }
        if (c.open) r.ok = true; o[x] = r; if (r.ok && r.vlan && !ph) o.vlan = +r.vlan;
      }
      D[n + '|' + i] = o;
    }
    for (const k in D) { const { vlan, ...m } = D[k]; D[k] = m; Object.defineProperty(m, 'vlan', { value: vlan, enumerable: false }); } this.dx = D; this.stpC = {};
  }
  dxOf(x) { const p = this.peer[x + '|Ethernet0'], q = p && this.dx?.[p.d + '|' + p.i]; return q && q[x]; }
  /* ---------- DAI, опция 82 ---------- */
  snoopV(n, v) { return !!this.gl(n, /^ip dhcp snooping$/) && this.d[n].g.some(l => { const m = l.startsWith('ip dhcp snooping vlan') && /^ip dhcp snooping vlan (\S+)/.exec(l); return m && vlist(m[1]).has(v); }); }
  /* ARP от f с адресом ip на пути path: каждый коммутатор с DAI проверяет его на своём входном порту */
  arpBad(f, ip, path) {
    if (!f || this.d[f.dev].t === 'z') return null; const mac = this.mac(f.dev, f.par || f.n);
    for (const { sw, i, v } of path || []) {
      if (!this.dai?.[sw]?.has(v) || this.L(this.pcfg(sw, i), /^ip arp inspection trust$/)) continue; let ok = 0, st = 0;
      for (const l of this.d[sw].g) { const m = l.startsWith('ip arp inspection filter') && /^ip arp inspection filter (\S+) vlan (\S+)( static)?$/.exec(l); if (!m || !vlist(m[2]).has(v)) continue; const e = (this.sec(sw, 'arp access-list ' + m[1])?.l || []).map(x => /^(permit|deny) ip (?:any|host (\S+)) mac (?:any|host (\S+))/.exec(x)).find(x => x && (!x[2] || x[2] === ip) && (!x[3] || x[3] === mac)); if (e) { if (e[1] === 'permit') ok = 1; else st = 1; } else if (m[3]) st = 1; }
      if (ok) continue; if (!st && (this.lease[f.dev]?.ip === ip && this.snoopV(sw, v) && !this.L(this.pcfg(sw, i), /^ip dhcp snooping trust$/) || this.gl(sw, new RegExp(`^ip source binding ${mac.replace(/\./g, '\\.')} vlan ${v} ${ip.replace(/\./g, '\\.')} interface ${i.replace(/\//g, '\\/')}$`)))) continue; return { sw, i, v, mac, ip, acl: st };
    } return null;
  }
  arpOk(f, ip, path) { return !this.arpBad(f, ip, path); }
  /* порты, через которые запрос клиента f входит в коммутаторы по дороге к g, от клиента к серверу */
  inPorts(f, g) { return (this.bcast(g).find(x => x.f === f)?.path || []).slice().reverse(); }
  snTrust(n, i) { return !!this.L(this.pcfg(n, i), /^ip dhcp snooping trust$/); }
  op82(f, g) {
    const P = this.inPorts(f, g), un = s => this.snoopV(s.sw, s.v) && !this.snTrust(s.sw, s.i), ins = P.findIndex(s => un(s) && !this.d[s.sw].g.includes('no ip dhcp snooping information option')); if (ins < 0) return false;
    if (P.slice(ins + 1).some(s => un(s) && !this.d[s.sw].g.includes('ip dhcp snooping information option allow-untrusted'))) return true;
    /* relay или сервер на коммутаторе, где для этого VLAN включён snooping, запрос с опцией 82 берёт; без snooping IOS видит giaddr 0 и отбрасывает */
    if (g.kind === 'svi' && this.snoopV(g.dev, g.vlan)) return false;
    return !this.d[g.dev].g.includes('ip dhcp relay information trust-all') && !this.L(g.s, /^ip dhcp relay information trusted$/);
  }
  /* таблица DHCP snooping: запись ставит недоверенный порт, в который запрос клиента вошёл в VLAN. Клиент Wi-Fi с central switching до контроллера едет в CAPWAP, поэтому виден только за ним */
  snoopT(n) {
    const o = []; if (!this.gl(n, /^ip dhcp snooping$/)) return o; for (const x in this.lease) { const f = this.l3[x]?.[0], g = this.lvia?.[x]; if (!f || !g || this.d[n].dumb) continue;
      const s = this.inPorts(f, g).find(s => s.sw === n && this.snoopV(n, s.v) && !this.snTrust(n, s.i)); if (s) o.push({ x, ip: this.lease[x].ip, v: s.v, i: this.chan(n, s.i) === 'P' ? 'Port-channel' + this.cg(n, s.i).g : s.i, k: this.d[n].ports.indexOf(s.i) }); } return o.sort((a, b) => a.k - b.k);
  }
  /* ---------- часы и NTP ---------- */
  /* на сколько секунд врут собственные часы */
  skewOf(n) { const c = this.d[n].clk; if (c) { const t = Date.parse(c.replace(/^(\S+) UTC \w+ (\w+ \d+ \d+)$/, '$2 $1 UTC')); if (!Number.isNaN(t)) return Math.round((t - NOW) / 1000) - this.tz(n).m * 60; } return this.rt.clk?.[n] ?? this.b.dev[n].skew ?? 0; }
  ntpL(n) { return this.d[n].g.map(l => /^ntp (server|peer) (\S+)(.*)$/.exec(l)).filter(m => m && isIp(m[2])).map(m => ({ peer: m[1] === 'peer', ip: m[2], key: /key (\d+)/.exec(m[3])?.[1], pref: / prefer/.test(m[3]), si: /source (\S+)/.exec(m[3])?.[1] })); }
  nkey(n, k) { const q = this.d[n].pc?.ntp; return q ? q.keys?.[k] : this.k0((m => m && (m[2] === '7' ? '7 ' : '') + m[1])(this.gl(n, new RegExp(`^ntp authentication-key ${k} md5 (\\S+)(?: (7))?$`)))); }
  /* с кем синхронизировано: { st: свой stratum, err: ошибка часов, ip, dev, all: все кандидаты } */
  ntp(n, seen = []) {
    const M = this.ntM ||= {}; if (M[n]) return M[n]; if (seen.includes(n)) return { st: 16, all: [] }; const q = this.d[n].pc?.ntp; if (q) return M[n] = { st: q.st || 2, err: this.skewOf(n), all: [], own: 1 }; if (this.d[n].pc) return { st: 16, all: [] };
    const all = this.ntpL(n).map(x => {
      const r = this.talk(n, x.ip, { proto: 'udp', port: 123, src: this.srcOf(n, x.si || this.gl(n, /^ntp source (\S+)/)?.[1]) }); if (!r.ok) return { ...x, why: 'reach' }; const m = r.f.dev, s = this.ntp(m, [...seen, n]); if (s.st >= 16 && !(m === n)) return { ...x, dev: m, why: this.d[m].pc && !this.d[m].pc.ntp ? 'reach' : 'unsync' }; if (m === n) return { ...x, why: 'reach' };
      const ac = this.d[m].pc ? [] : this.d[m].g.filter(l => /^ntp access-group (peer|serve|serve-only) /.test(l)); if (ac.length && !ac.some(l => this.pass(m, l.split(' ')[3], { src: r.f.p.src, dst: x.ip, proto: 'udp', sport: 123, dport: 123 }))) return { ...x, why: 'reach' };
      const au = this.gl(n, /^ntp authenticate$/);
      if (au && !x.key) return { ...x, dev: m, st: s.st, why: 'auth' };
      if (x.key) { const a = this.nkey(n, x.key); if (!a || a !== this.nkey(m, x.key) || au && !this.d[n].g.some(l => { const t = /^ntp trusted-key (\d+)(?: - (\d+))?$/.exec(l); return t && +x.key >= +t[1] && +x.key <= +(t[2] || t[1]); })) return { ...x, dev: m, st: s.st, why: 'auth' }; }
      return { ...x, dev: m, st: s.st, err: s.err, ref: s };
    });
    const ok = all.filter(x => !x.why && x.st < 15).sort((a, b) => b.pref - a.pref || a.st - b.st), b = ok[0], mst = this.gl(n, /^ntp master(?: (\d+))?$/), ms = mst && +(mst[1] || 8);
    const r = b && !(ms && ms <= b.st) ? { st: b.st + 1, err: b.err, ip: b.ip, dev: b.dev, all } : mst ? { st: ms, err: this.skewOf(n), own: 1, all } : { st: 16, all }; if (!seen.length) M[n] = r; return r;
  }
  /* { off: ошибка часов в секундах, sync } */
  clockOf(n) { const s = this.d[n].pc && !this.d[n].pc.ntp ? { st: 16 } : this.ntp(n); return s.st < 16 && !s.own ? { off: s.err, sync: true } : { off: this.skewOf(n), sync: s.st < 16, set: !!this.d[n].clk }; }
  tz(n) { const m = this.gl(n, /^clock timezone (\S+) (-?\d+)(?: (\d+))?/); return m ? { n: m[1], m: +m[2] * 60 + (+m[2] < 0 ? -1 : 1) * +(m[3] || 0) } : { n: 'UTC', m: 0 }; }
  now(n, loc = 1) { return new Date(NOW + this.clockOf(n).off * 1000 + (loc ? this.tz(n).m * 6e4 : 0)); }
  /* ---------- syslog, SNMP ---------- */
  logOut(n) { return this.d[n].g.includes('no logging on') ? [] : this.d[n].g.map(l => /^logging (?:host )?(\d\S+)/.exec(l)).filter(Boolean).map(m => { const f = this.fwd(n, { src: this.srcOf(n, this.gl(n, /^logging source-interface (\S+)/)?.[1]), dst: m[1], proto: 'udp', sport: 514, dport: 514 }); return { ip: m[1], ok: f.ok && !!this.d[f.dev].pc?.syslog, dev: f.dev, src: f.p.src, lvl: sevOf(this.gl(n, /^logging trap (\S+)/)?.[1], 6) }; }); }
  snmpL(n) { return this.d[n].g.filter(l => l.startsWith('snmp-server')); }
  /* c: строка community или { u, a, p } для v3. w: на запись. Ответ: '' или причина timeout | auth | user | acl */
  snmpTry(m, n, c, w, ip = this.ipOf(n)) {
    const S = this.snmpL(n), r = this.talk(m, ip, { proto: 'udp', port: 161 }); if (!r.ok || r.f.dev !== n || !S.length) return 'timeout'; const src = r.f.p.src, acl = a => !a || this.pass(n, a, { src, dst: ip, proto: 'udp', sport: 49152, dport: 161 });
    if (typeof c === 'string') { const q = S.map(l => /^snmp-server community (\S+)(?: view \S+)?(?: (ro|rw))?(?: (\S+))?$/i.exec(l)).find(q => q && q[1] === c); return !q || !acl(q[3]) || w && !/rw/i.test(q[2] || 'ro') ? w && q && acl(q[3]) ? 'noaccess' : 'timeout' : ''; }
    const u = S.map(l => /^snmp-server user (\S+) (\S+) v3(?: auth (\S+) (\S+)(?: priv (.+) (\S+))?)?(?: access (\S+))?$/.exec(l)).find(q => q && q[1] === c.u); if (!u) return 'user'; const g = S.map(l => /^snmp-server group (\S+) v3 (auth|noauth|priv)(.*)$/.exec(l)).find(q => q && q[1] === u[2]); if (!g) return 'noaccess';
    const aa = x => (x || '').toLowerCase().replace(/-/g, '').replace(/^sha1$/, 'sha'), pa = x => (x || '').toLowerCase().replace(/[\s-]+/g, '').replace(/^aes$/, 'aes128');
    if (!acl(u[7]) || !acl(/access (\S+)/.exec(g[3])?.[1])) return 'timeout'; if ((c.a || '') !== (u[4] || '') || c.aa && aa(c.aa) !== aa(u[3])) return 'auth'; if (c.p && (c.p !== u[6] || c.pa && pa(c.pa) !== pa(u[5]))) return 'timeout'; if (g[2] === 'priv' && !c.p || g[2] === 'auth' && !c.a) return 'noaccess'; return w && !/write \S+/.test(g[3]) ? 'noaccess' : '';
  }
  traps(n) { const S = this.snmpL(n); return !S.some(l => /^snmp-server enable traps/.test(l)) ? [] : S.map(l => /^snmp-server host (\S+)/.exec(l)).filter(m => m && isIp(m[1])).map(m => { const f = this.fwd(n, { src: this.srcOf(n, S.map(l => /^snmp-server (?:trap-source|source-interface traps) (\S+)/.exec(l)?.[1]).find(Boolean)), dst: m[1], proto: 'udp', sport: 162, dport: 162 }); return { ip: m[1], ok: f.ok, dev: f.dev }; }); }
  /* ---------- QoS ---------- */
  polOf(n, name) { const o = []; for (const l of this.sec(n, 'policy-map ' + name)?.l || []) { const m = /^class (\S+)/.exec(l); if (m) o.push({ n: m[1], l: [] }); else o[o.length - 1]?.l.push(l); } return o; }
  clsHit(n, name, f, ds) {
    if (name === 'class-default') return true; const s = this.secs(n, /^class-map /).find(s => s.h.split(' ').pop() === name); if (!s) return false; const L = s.l.filter(l => /^match /.test(l)).map(l => {
      let m; if (l === 'match any') return true; if (m = /^match (?:ip )?dscp (.+)$/.exec(l)) return m[1].split(' ').some(x => dscpN(x) === ds); if (m = /^match (?:ip )?precedence (.+)$/.exec(l)) return m[1].split(' ').some(x => +x === ds >> 3); if (m = /^match cos (.+)$/.exec(l)) return m[1].split(' ').some(x => +x === ds >> 3);
      if (m = /^match access-group (?:name )?(\S+)$/.exec(l)) { const a = this.acl(n, m[1]); return !!a && (e => !!e && e.act === 'permit')(a.find(e => aceHit(e, f.p))); } if (m = /^match protocol (\S+)/.exec(l)) return m[1] === 'rtp' ? f.p.proto === 'udp' && f.p.dport >= 16384 && f.p.dport < 32768 : f.p.dport === ({ http: 80, https: 443, cifs: 445, ...PORTS }[m[1]] || -1); return false;
    }); return L.length > 0 && (/ match-any /.test(s.h) ? L.some(Boolean) : L.every(Boolean));
  }
  clsOf(n, pol, f, ds) { return pol.find(c => c.n !== 'class-default' && this.clsHit(n, c.n, f, ds)) || pol.find(c => c.n === 'class-default') || { n: 'class-default', l: [] }; }
  /* порты, через которые поток выходит, по порядку, и сам пакет на каждом */
  hopsOf(n, p0, depth = 0) {
    const tk = [], r = this.fwd(n, { ...p0, tk }), E = []; for (let k = 0; k + 1 < r.path.length; k++) {
      const a = r.path[k], t = tk.find(t => t.n === a && t.nx.dev === r.path[k + 1]); if (!t) { const w = depth < 2 && this.look(a, r.p.dst, r.p.src), f = w && this.iface(a, w.ifn); if (f?.kind === 'tun') E.push(...this.hopsOf(a, { src: this.tsrc(f), dst: f.tdst, proto: f.prof ? 'esp' : 'gre' }, depth + 1).E.map(e => ({ ...e, p: { ...r.p } }))); continue; }
      if (t.out.kind !== 'svi') E.push({ d: a, i: t.out.par || t.out.n, s: t.out.n, p: t.p }); for (const h of t.path) E.push({ d: h.sw, i: h.i, s: h.i, p: t.p });
    } return { r, E };
  }
  qos() {
    if (this.qm) return this.qm; const F = [], P = {}, kb = x => +(/(\d+)$/.exec(x || '')?.[1] || 0);
    for (const f of this.flows) for (const [a, b] of f.voip ? [[f.a, f.b], [f.b, f.a]] : [[f.a, f.b]]) { const { r, E } = this.d[a] ? this.hopsOf(a, { src: null, dst: this.ipOf(b), proto: f.voip || f.udp ? 'udp' : 'tcp', sport: f.voip ? 16384 : 49152, dport: f.port || (f.voip ? 16384 : 80) }) : { r: { ok: false }, E: [] }; F.push({ ...f, a, b, ok: r.ok, bad: r.crc ? .05 : 0, E, in: E.map(() => f.kb), ds: [], dl: [], jt: [] }); }
    /* метка: доверяет ли порт входа, что ставит политика на входе */
    for (const f of F) { let ds = f.dscp !== undefined ? dscpN(f.dscp) : f.voip ? 46 : 0; f.pol = []; f.E.forEach((e, k) => { if (k) { const q = f.E[k - 1], x = this.peer[q.d + '|' + q.i]; if (x && x.d === e.d) { const s = this.pcfg(x.d, x.i), sw = this.sw(x.d) && this.gl(x.d, /^mls qos$/), g = re => this.L(s, re), ph = this.ends(x.d, x.i).some(z => this.d[z].phone); if (sw && !g(/^service-policy input/)) { const okd = !g(/^mls qos trust device cisco-phone$/) || ph; if (!(g(/^mls qos trust dscp$/) && okd)) { if (g(/^mls qos trust(?: cos)?$/) && okd) { const m = this.gl(x.d, /^mls qos map cos-dscp (.+)$/)?.[1].split(' ').map(Number), c = this.mode(x.d, x.i) === 'trunk' || this.d[f.a].phone ? ds >> 3 : 0; ds = m ? m[c] ?? c * 8 : c * 8; } else ds = 0; } } const ip = (this.L(this.isec(x.d, q.s === q.i ? x.i : q.s), /^service-policy input (\S+)/) || g(/^service-policy input (\S+)/))?.[1]; if (ip) { const c = this.clsOf(x.d, this.polOf(x.d, ip), { p: e.p }, ds), st = c.l.map(l => /^set (?:ip )?dscp (\S+)/.exec(l)).find(Boolean); f.pol[k] = c.l.map(l => /^police (?:cir )?(\d+)/.exec(l)).find(Boolean)?.[1] / 1000 || 0; if (st) ds = dscpN(st[1]); } } } f.ds[k] = ds; }); }
    const T = {}; for (const f of F) f.E.forEach((e, k) => (T[e.d + '|' + e.i] ||= []).push({ f, k, e }));
    const port = key => {
      const Q = T[key], [d, i] = key.split('|'), hard = this.rateOf(d, i), line = this.speed(d, i) * 1000, s = Q.map(q => this.L(this.isec(d, q.e.s), /^service-policy output (\S+)/)).find(Boolean) || this.L(this.isec(d, i), /^service-policy output (\S+)/); let C = line, pol = s ? this.polOf(d, s[1]) : [], top = null;
      const dq = c => Math.min(600, 768000 / c), df = pol.find(c => c.n === 'class-default'), sh = df && kb(df.l.find(l => /^shape average \d+/.test(l))?.replace(/^(shape average \d+).*/, '$1')) / 1000, ch = df?.l.map(l => /^service-policy (\S+)$/.exec(l)).find(Boolean); if (sh) C = Math.min(C, sh); if (ch && pol.length === 1) { top = pol; pol = this.polOf(d, ch[1]); }
      const X = Q.map(q => ({ ...q, in: q.f.pol[q.k] ? Math.min(q.f.in[q.k], q.f.pol[q.k]) : q.f.in[q.k], c: this.clsOf(d, pol, { p: q.e.p }, q.f.ds[q.k]) })), G = new Map(); for (const x of X) { const g = G.get(x.c.n) || { c: x.c, in: 0, X: [] }; g.in += x.in; g.X.push(x); G.set(x.c.n, g); }
      let left = C, tot = 0; for (const g of G.values()) { const f = re => g.c.l.map(l => re.exec(l)).find(Boolean), po = f(/^police (?:cir )?(\d+)/), pr = f(/^priority(?: (percent) (\d+)| (\d+))?/), bw = f(/^bandwidth (remaining percent|percent|remaining ratio)? ?(\d+)/), sp = g.c.n !== 'class-default' || !top ? f(/^shape average (\d+)/) : null; g.off = g.in; if (po) g.off = Math.min(g.off, po[1] / 1000); if (sp) g.off = Math.min(g.off, sp[1] / 1000); g.pr = !!pr; g.lim = pr && (pr[1] ? C * pr[2] / 100 : +pr[3] || (po ? po[1] / 1000 : C)); g.rem = bw && /^rem/.test(bw[1] || '') ? +bw[2] : 0; g.gu = bw && !g.rem ? bw[1] ? C * bw[2] / 100 : +bw[2] : 0; tot += g.off; }
      const over = tot > C + 1e-6; for (const g of G.values()) if (g.pr) { g.out = over ? Math.min(g.off, g.lim) : g.off; left -= g.out; } const N = [...G.values()].filter(g => !g.pr); for (const g of N) { g.out = Math.min(g.off, g.gu, Math.max(0, left)); left -= g.out; }
      for (let k = 0; k < 8 && left > 1e-6; k++) { const W = N.filter(g => g.off - g.out > 1e-6), w = g => g.rem || g.gu / C * 100 || (N.some(x => x.rem) ? 1 : 10), sum = W.reduce((a, g) => a + w(g), 0); if (!W.length) break; let give = 0; for (const g of W) { const a = Math.min(g.off - g.out, left * w(g) / sum); g.out += a; give += a; } left -= give; }
      const sent = [...G.values()].reduce((a, g) => a + g.out, 0), cut = hard && sent > hard + 1e-6 ? hard / sent : 1; let ch2 = 0;
      for (const g of G.values()) { const z = g.in ? g.out / g.in * cut : 1, w = g.pr ? 0 : over ? dq(C) * (g.off > g.out + 1e-6 ? 1 : .15) : 0; for (const x of g.X) { const o = x.f.in[x.k] ? x.in * z : 0; x.f.dl[x.k] = w; x.f.jt[x.k] = w / 2; x.f.last ||= []; if (Math.abs((x.f.last[x.k] ?? -1) - o) > .01) { x.f.last[x.k] = o; ch2 = 1; } if (x.k + 1 < x.f.in.length) x.f.in[x.k + 1] = o; } }
      P[key] = { C, line, hard, pol: s?.[1], over, cut, top, G: [...G.values()].map(g => ({ c: g.c, in: g.in, out: g.out * cut, pr: g.pr, lim: g.lim, gu: g.gu, ds: [...new Set(g.X.map(x => x.f.ds[x.k]))] })) }; return ch2;
    };
    for (let k = 0; k < 12; k++) { let ch = 0; for (const key in T) if (port(key)) ch = 1; if (!ch) break; }
    for (const f of F) { const a = f.E.length ? f.last?.[f.E.length - 1] ?? f.kb : f.kb, s = L => L.reduce((x, y) => x + (y || 0), 0); f.out = f.ok ? a * (1 - f.bad) : 0; f.loss = 1 - f.out / f.kb; f.delay = Math.round(20 + s(f.dl)); f.jit = Math.round(2 + s(f.jt)); }
    return this.qm = { F, P };
  }
  /* ---------- удалённый доступ: FlexVPN с AnyConnect-EAP ---------- */
  vpnSrv(n) {
    const pr = this.secs(n, /^crypto ikev2 profile /).find(s => this.L(s, /^virtual-template \d+/) && this.L(s, /^aaa authentication anyconnect-eap /)); if (!pr) return null; const g = re => this.L(pr, re)?.[1], vt = this.sec(n, 'interface Virtual-Template' + g(/^virtual-template (\d+)/)), pf = this.L(vt, /^tunnel protection ipsec profile (\S+)/)?.[1];
    const ipf = pf && this.sec(n, 'crypto ipsec profile ' + pf);
    if (!vt || !this.L(vt, /^tunnel mode ipsec ipv4$/) || this.L(vt, /^shutdown$/) || !ipf || this.L(ipf, /^set ikev2-profile (\S+)/)?.[1] !== pr.h.split(' ')[3]) return null;
    const ts = this.L(ipf, /^set transform-set (.+)/)?.[1]; if (!ts || !ts.split(/\s+/).some(t => this.tset(n, t)?.endsWith('|tunnel'))) return null;
    const propOk = nm => nm === 'default' ? !this.d[n].g.includes('no crypto ikev2 proposal default') : (p => !!p && !!this.L(p, /^encryption /) && !!this.L(p, /^integrity /) && !!this.L(p, /^group /))(this.sec(n, 'crypto ikev2 proposal ' + nm));
    const pols = this.secs(n, /^crypto ikev2 policy /), noDef = this.d[n].g.includes('no crypto ikev2 policy default');
    if (pols.length ? !pols.some(p => p.l.some(l => { const m = /^proposal (\S+)/.exec(l); return m && propOk(m[1]); })) : (noDef || !propOk('default'))) return null;
    const po = this.sec(n, 'crypto ikev2 authorization policy ' + (/^aaa authorization group anyconnect-eap list \S+ (\S+)/.exec(pr.l.find(l => /^aaa authorization group/.test(l)) || '')?.[1] || 'default')), pool = this.gl(n, new RegExp(`^ip local pool ${this.L(po, /^pool (\S+)/)?.[1] || '-'} (\\S+) (\\S+)`)), sp = this.L(po, /^route set access-list (\S+)/)?.[1], un = this.L(vt, /^ip unnumbered (\S+)/)?.[1];
    return { list: g(/^aaa authentication anyconnect-eap (\S+)/), vt, un, pool: pool && [ip2n(pool[1]), ip2n(pool[2])], dns: this.L(po, /^dns (.+)$/)?.[1], split: sp ? (this.acl(n, sp) || []) : null };
  }
  vpnRun() {
    this.vpn = {}; this.vbad = {}; const used = {};
    for (const n in this.d) {
      const v = this.d[n].pc?.vpn; if (!v?.on) continue; const no = w => { this.vbad[n] = w; }; const host = this.resolve(n, v.host || '').ip; if (!host) { no('name'); continue; } const f = this.l3[n][0], a = this.talk(n, host, { proto: 'udp', port: 500 }), b = a.ok && this.talk(n, host, { proto: 'udp', port: 4500 }); if (!a.ok || !b.ok || !f.ip) { no('reach'); continue; }
      const m = a.f.dev, s = !this.d[m].pc && this.vpnSrv(m); if (!s) { no('reach'); continue; } const u = this.authBy(m, this.methods(m, 'login', s.list), v.user, v.pass); if (u.r !== 'accept') { no('auth'); continue; } const k = used[m] ||= 0; if (!s.pool || s.pool[0] + k > s.pool[1]) { no('pool'); continue; } const uf = this.iface(m, s.un); if (!uf?.up || !uf.ip) { no('cfg'); continue; }
      const ip = n2ip(s.pool[0] + used[m]++), va = 'Virtual-Access' + used[m], q = re => this.L(s.vt, re)?.[1], cf = { dev: n, n: 'Ethernet1', kind: 'va', ip, len: 32, up: true, s: { l: [] }, v6: [], vpn: 1, mtu: 1500 }, sf = { dev: m, n: va, kind: 'va', ip: uf.ip, len: 32, up: true, s: s.vt, v6: [], mtu: 1500, ipmtu: +q(/^ip mtu (\d+)/) || 0, in: q(/^ip access-group (\S+) in/), out: q(/^ip access-group (\S+) out/), nat: q(/^ip nat (inside|outside)/), mss: +q(/^ip tcp adjust-mss (\d+)/) || 0 };
      this.l3[n].push(cf); this.l3[m].push(sf); this.rib[m].push({ p: ip2n(ip), len: 32, src: 'S', ad: 1, m: 0, ifn: va }); this.vpn[n] = { srv: m, host, ip, dns: s.dns, split: s.split, cf, sf, out: f.ip };
    }
  }
  vpnHop(n, r, p) {
    const c = this.vpn[n]; if (c) { if (p.dst === c.host || c.split && (e => !e || e.act !== 'permit')(c.split.find(e => band(ip2n(p.dst), (~e.src[1]) >>> 0) === e.src[0]))) return null; if (p.src === c.out) p.src = c.ip; return { nx: c.sf, out: { src: c.out, dst: c.host, mtu: c.sf.ipmtu } }; }
    if (r.ifn.startsWith('Virtual-Access')) for (const x in this.vpn) if (this.vpn[x].srv === n && this.vpn[x].ip === p.dst) return { nx: this.vpn[x].cf, out: { src: this.vpn[x].host, dst: this.vpn[x].out, mtu: this.vpn[x].sf.ipmtu } }; return null;
  }
  /* АТС телефона: задана на нём или пришла в опции 150 (адрес) либо 66 (имя или адрес) */
  pbx(n) { const p = this.d[n].pc; if (p.pbx) return p.pbx; if (!p.tftp) return ''; const o = this.lease[n]?.opt || {}; return (o[150] || '').split(' ')[0] || o[66] && this.resolve(n, o[66]).ip || ''; }

  /* ---------- STP ---------- */
  /* неуправляемый коммутатор и коммутатор с выключенным STP сами BPDU не шлют, но чужие пропускают */
  trans(n, v) { return !!this.d[n].dumb || !!this.d[n].wlc || this.d[n].g.some(l => { const m = /^no spanning-tree vlan (\S+)$/.exec(l); return m && vlist(m[1]).has(v); }); }
  /* порты других коммутаторов в том же сегменте, что и порт i */
  seg(n, i, v, seen = new Set()) {
    const p = this.peer[n + '|' + i]; if (!p || !this.sw(p.d) || !this.up(n, i) || this.sus(n, i) || !this.isSwp(p.d, p.i) || this.tag0(n, i, v) === undefined || this.tag0(p.d, p.i, v) === undefined) return [];
    if (!this.trans(p.d, v)) return [{ n: p.d, i: p.i }]; if (seen.has(p.d)) return []; seen.add(p.d);
    return this.swPorts(p.d).filter(j => j !== p.i).flatMap(j => this.seg(p.d, j, v, seen).filter(x => x.n !== n || x.i !== i));
  }
  poName(n, i) { const c = this.cg(n, i); return c && this.chan(n, i) !== 'I' ? 'Port-channel' + c.g : i; }
  /* номер порта в BPDU идёт от номера самого порта: Fa0/5 это 5, а Gi0/1 на коммутаторе с 24 портами Fa это 25 */
  pno(n, i) { if (/^Port/.test(i)) return 55 + +i.slice(12); const m = /(\d+)\/(?:(\d+)\/)?(\d+)$/.exec(i); if (!m) return 0; const last = p => +/\d+$/.exec(p)[0], up = m[2] === undefined ? /^Gig/.test(i) && this.d[n].ports.filter(p => /^Fast/.test(p)) : m[2] !== '0' && this.d[n].ports.filter(p => /^\D+\d+\/0\/\d+$/.test(p)); return +m[3] + (up && (up.length || m[2]) ? up.some(p => last(p) > 24) ? 48 : 24 : 0) + (m[2] !== undefined && +m[1] > 1 ? (+m[1] - 1) * 64 : 0); }
  smode(n) { return this.gl(n, /^spanning-tree mode (\S+)/)?.[1] || 'pvst'; }
  /* настройка вида spanning-tree vlan СПИСОК ключ N */
  sv(L, v, k) { for (const l of L || []) { const m = l.startsWith('spanning-tree vlan') && /^spanning-tree vlan (\S+) (\S+) (\d+)$/.exec(l); if (m && m[2] === k && vlist(m[1]).has(v)) return +m[3]; } return undefined; }
  timers(n, v) { const g = this.d[n].g; return { h: this.sv(g, v, 'hello-time') || 2, m: this.sv(g, v, 'max-age') || 20, f: this.sv(g, v, 'forward-time') || 15 }; }
  scost(n, i, v) {
    const s = this.pcfg(n, i), x = this.sv(s?.l, v, 'cost') || +this.L(s, /^spanning-tree cost (\d+)/)?.[1]; if (x) return x; const c = this.chan(n, i) === 'P' && this.cg(n, i).g, w = c ? this.d[n].ports.filter(j => this.cg(n, j)?.g === c && this.up(n, j)).reduce((a, j) => a + this.speed(n, j), 0) : this.speed(n, i);
    return this.gl(n, /^spanning-tree pathcost method long$/) ? Math.round(2e7 / w) : w >= 1e4 ? 2 : w >= 2000 ? 3 : w >= 1000 ? 4 : w >= 400 ? 8 : w >= 300 ? 9 : w >= 200 ? 12 : w >= 100 ? 19 : 100;
  }
  /* всё дерево VLAN: каждый коммутатор выбирает корень по тем BPDU, которые до него дошли */
  stpAll(v) {
    const C = this.stpC ||= {}; if (C[v]) return C[v]; const was = this.nostp; this.nostp = 1;
    const all = Object.keys(this.d).filter(n => this.sw(n) && this.hasV(n, v)), sw = all.filter(n => !this.trans(n, v)), B = {}, E = [], at = {};
    for (const n of sw) { const pr = (this.sv(this.d[n].g, v, 'priority') ?? 32768) + v, mac = this.mac(n, ''); B[n] = { pr, mac, id: String(pr).padStart(6, '0') + mac }; }
    for (const n of sw) for (const i of this.swPorts(n)) {
      if (!this.up(n, i) || this.tag0(n, i, v) === undefined) continue; const nm = this.poName(n, i); if (at[n + '|' + nm]) continue; const s = this.pcfg(n, i), gd = this.L(s, /^spanning-tree guard (\S+)/)?.[1];
      E.push(at[n + '|' + nm] = { n, i: nm, p: i, cost: this.scost(n, i, v), pr: this.sv(s?.l, v, 'port-priority') ?? +(this.L(s, /^spanning-tree port-priority (\d+)/)?.[1] ?? 128), no: this.pno(n, nm), fil: this.bfil(n, i), rg: gd === 'root', lg: this.lgOn(n, i) && !this.rt.lgx?.[n + '|' + i] });
    }
    for (const e of E) { e.pid = e.pr * 1000 + e.no; e.seg = [...new Set(this.seg(e.n, e.p, v).map(x => at[x.n + '|' + this.poName(x.n, x.i)]).filter(Boolean))]; e.m = e.seg.find(x => x.n !== e.n)?.n || null; }
    const cmp = (a, b) => { for (let k = 0; k < a.length; k++) if (a[k] !== b[k]) return a[k] < b[k] ? -1 : 1; return 0; }, by = {}; for (const e of E) (by[e.n] ||= []).push(e);
    const run = ideal => {
      let V = {}; for (const n of sw) V[n] = { r: B[n].id, c: 0, e: null }; const adv = e => [V[e.n].r, V[e.n].c, B[e.n].id, e.pid], got = e => { let b = null; for (const s of e.seg) { if (!ideal && (s.fil || e.fil || !this.hears(s.n, s.p))) continue; const a = adv(s); if (!b || cmp(a, b) < 0) b = a; } return b; };
      for (let k = 0; k < sw.length + 2; k++) { const N = {}; let ch = 0; for (const n of sw) { let b = [B[n].id, 0, B[n].id, 0, 0], w = null; for (const e of by[n] || []) { if (e.rg) continue; const a = got(e); if (!a || a[0] >= B[n].id) continue; const c = [a[0], a[1] + e.cost, a[2], a[3], e.pid]; if (cmp(c, b) < 0) { b = c; w = e; } } N[n] = { r: b[0], c: b[1], e: w }; if (N[n].r !== V[n].r || N[n].c !== V[n].c || N[n].e !== V[n].e) ch = 1; } V = N; if (!ch) break; }
      return { V, role: e => { const a = got(e), up = a && cmp(a, adv(e)) < 0; return { a, up, r: V[e.n].e === e ? 'Root' : !up || e.rg ? 'Desg' : a[2] === B[e.n].id ? 'Back' : 'Altn' }; } };
    };
    const R = run(), odd = E.some(e => e.lg) && E.some(e => e.fil || this.peer[e.n + '|' + e.p].l.m?.uni), I = odd && run(1), dead = new Set();
    for (const e of E) {
      const x = R.role(e); e.role = x.r; e.rx = x.a; if (e.rg && x.up) e.inc = 'ROOT'; else if (I && e.lg && !x.a && I.role(e).r !== 'Desg') e.inc = 'LOOP';
      const p = this.peer[e.n + '|' + e.p]; if (this.isSwp(p.d, p.i) && !this.trans(p.d, v) && this.mode(e.n, e.p) === 'trunk' && this.mode(p.d, p.i) === 'trunk') { const a = this.nat1(e.n, e.p), b = this.nat1(p.d, p.i); if (a !== b && (a === v || b === v)) e.inc = 'PVID'; } /* разный native: PVST+ блокирует оба VLAN */
      if (e.inc) e.role = 'Desg'; e.st = e.inc ? 'BKN' : /^(Root|Desg)$/.test(e.role) ? 'FWD' : 'BLK'; if (e.inc || e.role === 'Back') dead.add(e.n + '|' + e.i);
    }
    /* петля: если пересылающие порты замкнулись в кольцо, кадры ходят по нему вечно */
    const up = {}, find = x => up[x] === undefined || up[x] === x ? x : (up[x] = find(up[x])), done = new Set(), ring = new Set(), bad = new Set();
    for (const n of all) for (const i of this.swPorts(n)) {
      const p = this.peer[n + '|' + i]; if (!p || !all.includes(p.d) || !this.isSwp(p.d, p.i) || !this.up(n, i) || !this.up(p.d, p.i) || this.sus(n, i) || this.tag0(n, i, v) === undefined || this.tag0(p.d, p.i, v) === undefined) continue;
      const a = this.poName(n, i), b = this.poName(p.d, p.i), k = [n + '|' + a, p.d + '|' + b].sort().join(), x = at[n + '|' + a], y = at[p.d + '|' + b]; if (done.has(k) || x && x.st !== 'FWD' || y && y.st !== 'FWD') continue; done.add(k); const f = find(n), g = find(p.d); if (f === g) { bad.add(n); ring.add(n + '|' + a); ring.add(p.d + '|' + b); } else up[f] = g;
    }
    const st = new Set([...bad].map(find)); if (st.size) for (const n of all) if (st.has(find(n))) dead.add(n);
    this.nostp = was; return C[v] = { sw, B, E, V: R.V, dead, storm: st.size > 0, ring, all };
  }
  /* me: считать только тот остров L2, где стоит этот коммутатор */
  stp(v, me) {
    const x = this.stpAll(v), { B, V } = x; let { sw, E } = x, root;
    if (me) { const c = new Set([me]); for (const q of c) for (const e of E) if (e.n === q) for (const s of e.seg) c.add(s.n); sw = sw.filter(n => c.has(n)); E = E.filter(e => c.has(e.n)); root = sw.find(n => B[n].id === V[me]?.r); }
    else root = sw.slice().sort((a, b) => B[a].id < B[b].id ? -1 : 1)[0];
    const D = {}, rp = {}; for (const n of sw) { D[n] = V[n].c; if (V[n].e) rp[n] = V[n].e; }
    return { root, B, D, E, rp, storm: x.storm && (!me || x.dead.has(me)) };
  }
  port(n, v, i) { const nm = normIf(i); return this.stp(v, n).E.find(e => e.n === n && (e.i === nm || e.p === nm)); }

  text(n) { return new G.NetSim.Cli(this, n).text(); }
  /* startup-config: последнее сохранение, иначе то, с чем устройство пришло в тикет */
  start(n) { const d = this.d[n], t = d.sc ?? d.boot ?? ''; return d.savedOk ? d.saved : bare(t) ? '!' : t; }

  /* ---------- проверки сервиса ---------- */
  ipOf(x) { if (isIp(x)) return x; if (is6(x)) return can6(x); const f = this.l3[x]?.find(f => f.ip); return f ? f.ip : '0.0.0.0'; }
  /* глобальный IPv6-адрес устройства */
  ip6Of(x) { if (is6(x)) return can6(x); for (const f of this.l3[x] || []) if (f.up) { const a = this.gua(f).find(a => a.how !== 'temp'); if (a) return a.ip; } return ''; }
  /* отданный через ipconfig /release адрес проверку не портит: компьютер возьмёт его снова */
  test(t) { const R = Object.values(this.d).filter(d => d.rel); if (R.length) { for (const d of R) d.rel = 0; this.dirty = 1; } this.S; this.tst = 1; try { return this.test_(t); } finally { this.tst = 0; if (R.length) { for (const d of R) d.rel = 1; this.dirty = 1; } } }
  test_(t) {
    if (t.f) return t.f(this); const [k, a, b, c] = t.c, at = r => r.ok && (isIp(b) || is6(b) || r.f.dev === b), T6 = (o, f) => { const ip = this.ip6Of(b); return !!ip && f(this.talk(a, ip, o)); }; /* ответить должно само устройство, а не чужой с тем же адресом */
    switch (k) {
      case 'ping': return at(this.talk(a, this.ipOf(b)));
      case 'deny': { if (!c) return [0, 22, 80, 443, 3389].every(q => { const r = this.talk(a, this.ipOf(b), q ? { proto: 'tcp', port: q } : {}); return !r.ok && r.st !== 'refused'; }); const r = this.talk(a, this.ipOf(b), { proto: 'tcp', port: c }); return !r.ok && !(r.st === 'refused' && (c === 22 || c === 23) && this.vtyAny(r.f.dev, r.f.p)); } /* вход закрыт на всех линиях */
      case 'tcp': return at(this.talk(a, this.ipOf(b), { proto: 'tcp', port: c }));
      case 'big': return at(this.web(a, this.ipOf(b), c));
      /* сеть закрыта совсем: ни ответа, ни отказа ни на пинг, ни на порты. Отказ порта значит, что пакет дошёл */
      case 'iso': return [0, ...(c || [22, 80, 443, 3389])].every(q => { const r = this.talk(a, this.ipOf(b), q ? { proto: 'tcp', port: q } : {}); return !r.ok && r.st !== 'refused'; });
      case 'web': { const r = this.resolve(a, b); return !!r.ips && r.ips.some(ip => this.web(a, ip).ok); }
      /* IPv6. ['web6', A, имя]: страница открылась именно по IPv6. ['pfx', A, сеть, как?], ['only', A, сеть]: адрес из этой сети, и других глобальных нет */
      case 'web6': case 'web4': { const r = this.resolve(a, b), L = (r.ips || []).filter(ip => is6(ip) === (k === 'web6')); return L.some(ip => this.web(a, ip).ok); }
      case 'ping6': return T6({}, at);
      case 'deny6': return c ? T6({ proto: 'tcp', port: c }, r => !r.ok) : [0, 22, 80, 443, 3389].every(q => T6(q ? { proto: 'tcp', port: q } : {}, r => !r.ok && r.st !== 'refused'));
      case 'tcp6': return T6({ proto: 'tcp', port: c }, at);
      case 'big6': { const ip = this.ip6Of(b); return !!ip && at(this.web(a, ip, c)); }
      case 'pfx': { const p = pfx6(b); return (this.l3[a] || []).some(f => f.up && this.gua(f).some(x => inNet(ip2n(x.ip), ip2n(p.ip), p.len) && (!c || x.how === c))); }
      case 'only': { const p = pfx6(b), L = (this.l3[a] || []).flatMap(f => f.up ? this.gua(f) : []); return L.length > 0 && L.every(x => inNet(ip2n(x.ip), ip2n(p.ip), p.len)); }
      case 'gw6': { const g = this.pcc6(a).gw; return !!g && this.bcast(this.l3[a][0]).some(x => x.f.dev === b && this.own6(x.f, g)); }
      case 'dns6': return (this.pcc6(a).dns || '').split(/[ ,]+/).filter(Boolean).map(can6).includes(can6(b));
      case 'dhcp6': return !!this.l6[a] && (!b || b.split('|').includes(this.l6[a].srv));
      case 'ospf6': return !!this.nbr6[a]?.some(x => x.dev === b && x.st === 'FULL');
      /* маршрутизация. ['nh', R, куда, через]: один из путей идёт через этот адрес; ['eq', R, куда, N]: ровно N равных путей; ['path', A, B, R]: пакеты идут через R */
      case 'nh': { const x = b.split('/'), r = is6(b) ? this.rib6[a] : this.rib[a], e = x[1] ? r.find(e => e.p === base(ip2n(x[0]), +x[1]) && e.len === +x[1]) : this.lpm(r, b); return !!e && r.some(y => y.p === e.p && y.len === e.len && (y.nh === c || y.gw === c || !y.gw && y.ifn === normIf(c))); }
      case 'eq': { const x = b.split('/'), r = is6(b) ? this.rib6[a] : this.rib[a], e = x[1] ? r.find(e => e.p === base(ip2n(x[0]), +x[1]) && e.len === +x[1]) : this.lpm(r, b); return !!e && r.filter(y => y.p === e.p && y.len === e.len).length === c; }
      case 'path': { const r = this.talk(a, this.ipOf(b)); return r.ok && r.f.path.includes(c); }
      case 'cost': { const x = (this.oifs[a] || []).find(x => x.f.n === normIf(b)); return !!x && x.cost === c; }
      case 'dr': return !!(this.oifs[a] || []).find(x => x.f.n === normIf(b) && x.role === (c || 'DR'));
      case 'rid': return this.rid(a) === b;
      /* ['alt', 'R1|Gi0/1', [вид, ...]]: проверка проходит и тогда, когда эта линия оборвана (несколько линий через запятую) */
      case 'alt': { const w = JSON.stringify(this.rt), hw = this.tst; for (const x of a.split(',')) { const [d, i] = x.split('|'); this.rt.err[d + '|' + (this.d[d].pc ? 'Ethernet0' : normIf(i))] = 'cut'; } this.dirty = 1; let ok; try { ok = this.test({ c: b }); } finally { this.rt = JSON.parse(w); this.dirty = 1; this.S; this.tst = hw; } return ok; }
      /* DNS, DHCP, NAT */
      case 'res': return !!this.resolve(a, b).ips?.includes(is6(c) ? can6(c) : c);
      case 'ptr': { for (const s of this.dnsOf(a)) { const r = this.ask(a, s, b); if (r !== undefined) return r?.ptr === c; } return false; }
      case 'addr': return this.l3[a].some(f => f.up && (f.ip === b || this.own6(f, is6(b) ? can6(b) : b)));
      case 'opt': return (this.lease[a]?.opt?.[b] || '').split(' ').includes(c);
      case 'reg': { const x = this.pbx(a); return !!x && this.talk(a, x).ok; }
      case 'natip': { const r = this.talk(a, b); return r.ok && new RegExp('^(?:' + c + ')$').test(r.f.p.src); }
      case 'conf': return !Object.keys(this.confl(a)).length;
      case 'dhcp': return !!this.lease[a] && (!b || b.split('|').includes(this.lease[a].srv)) && this.dhcpRenew(a);
      case 'room': { const p = this.pools(a).find(p => inNet(ip2n(b), p.p, p.len)); return !!p && this.dsize(a, p) > this.dneed(a, p); }
      /* линия поднята на этой скорости и без ошибок; startup равен running; копия текущей конфигурации лежит на TFTP; порт питает устройство */
      case 'spd': { const i = normIf(b); return this.up(a, i) && this.speed(a, i) === c && !this.crc(a, i) && !this.dupBad(a, i); }
      case 'saved': return cfgEq(this.start(a), this.text(a));
      case 'bak': return Object.values(this.d).some(d => Object.values(d.tftp || {}).some(t => cfgEq(t, this.text(a))));
      case 'pwr': return this.poe(a)[normIf(b)]?.st === 'on';
      case 'kept': { const p = this.d[a].pc, c = p.con; return !c || !!c.dhcp === !!p.dhcp && String(c.rt || '') === String(p.rt || '') && (c.dns || '') === ((p.dhcp ? p.dn : p.dns) || '') && (p.dhcp || ['ip', 'len', 'gw'].every(k => (c[k] || '') === (p[k] || ''))); } /* настройка переживёт перезагрузку компьютера */
      case 'cab': return !this.d[a].pc.cable;
      case 'ospf': return !!this.nbr[a]?.some(x => x.dev === b && x.st === 'FULL');
      case 'bgp': return !!this.bn[a]?.some(x => x.r.st === 'Established' && x.r.m === b);
      case 'enc': return this.l3[a].some(f => f.kind === 'tun' && f.prof && this.tunTo(f, 0).ok) || this.l3[a].some(f => f.cmap && this.cm(a, f).some(x => this.sa(a, { src: f.ip, dst: x.peer, ts: x.ts, acl: x.acl, pfs: x.pfs }).p2));
      case 'has': return this.d[a].s.concat({ h: '', l: this.d[a].g }).some(s => (!b || s.h === b) && s.l.some(l => new RegExp(c).test(l)));
      case 'hsrp': return this.hsrp.filter(h => h.g === '' + b).some(h => h.dev === a && h.st === 'Active');
      case 'stb': return b.every(g => this.hsrp.some(h => h.g === '' + g && h.dev === a && h.st === 'Standby'));
      case 'pre': return b.every(g => this.hsrp.some(h => h.g === '' + g && h.dev === a && h.pre));
      case 'stp': return this.stp(b).root === a;
      /* ['stp2', SW, v]: если корень умрёт, корнем станет SW. ['role', SW, v, порт, 'Root|Desg|Altn']. ['noloop', v]: в VLAN нет петли и ни один порт не заперт guard */
      case 'stp2': { const x = this.stp(b); return Object.keys(x.B).filter(n => n !== x.root).sort((p, q) => x.B[p].id < x.B[q].id ? -1 : 1)[0] === a; }
      case 'role': { const e = this.port(a, b, c); return !!e && !e.inc && t.c[4].split('|').includes(e.role); }
      case 'noloop': { const x = this.stpAll(a); return !x.storm && !x.E.some(e => e.inc); }
      /* ['guard', SW, порт, что]: root, loop, bpdu, fast, ra (чужие RA не проходят, политикой порта или VLAN); порт живой, и защита на нём работает */
      case 'guard': { const i = normIf(b), s = this.pcfg(a, i), g = this.L(s, /^spanning-tree guard (\S+)/)?.[1]; return this.d[a].ports.includes(i) && !this.err(a, i) && (c === 'fast' ? this.edge(a, i) : c === 'ra' ? this.raBlock(a, i, this.mode(a, i) === 'access' ? this.avl(a, i) : this.nat1(a, i)) : c === 'bpdu' ? !this.bfil(a, i) && (!!this.L(s, /^spanning-tree bpduguard enable$/) || !!this.gl(a, /^spanning-tree portfast bpduguard default$/) && this.edge(a, i) && !this.L(s, /^spanning-tree bpduguard disable$/)) : c === 'loop' ? g === 'loop' || !g && !!this.gl(a, /^spanning-tree loopguard default$/) : g === c); }
      /* ['vlan', SW, v, имя?]: VLAN есть в базе и работает. ['voice', телефон, v]: телефон сидит в голосовом VLAN и включён */
      case 'vlan': return !!this.sec(a, 'vlan ' + b) && this.hasV(a, b) && (!c || this.L(this.sec(a, 'vlan ' + b), /^name (.+)/)?.[1] === c);
      case 'voice': return this.up(a, 'Ethernet0') && this.pvl(a) === b;
      /* ['vtp', SW, mode, домен?]; ['nodtp', SW, порт]: порт сам не договаривается о транке; ['quiet', SW, порт]: порт не рассказывает о себе по CDP и LLDP */
      case 'vtp': { const x = this.vtp(a); return b.split('|').includes(x.mode) && (c === undefined || x.dom === c); }
      case 'nodtp': return !this.adm(a, normIf(b)).startsWith('dyn') && (this.adm(a, normIf(b)) === 'access' || !!this.L(this.pcfg(a, normIf(b)), /^switchport nonegotiate$/));
      case 'quiet': return !this.cdpOn(a, normIf(b)) && (!this.gl(a, /^lldp run$/) || !!this.L(this.isec(a, normIf(b)), /^no lldp transmit$/));
      case 'po': { const N = {}; for (const i of this.d[a].ports) { const x = this.cg(a, i); if (x && this.up(a, i) && this.chan(a, i) === 'P') N[x.g] = (N[x.g] || 0) + 1; } return Math.max(0, ...(b === '*' ? Object.values(N) : [N[b] || 0])) >= c; }
      /* фильтр на входе стоит и не сведён к «разрешить всё» */
      case 'tight': { const f = this.iface(a, normIf(b)), L = f?.in && this.acl(a, f.in); return !!L && L.length > 0 && !L.some(e => e.act === 'permit' && (e.proto === 'ip' || t.c[3] && /^(udp|tcp)$/.test(e.proto) && !e.est && !e.sp && !e.dp) && e.src[1] === 2 ** 32 - 1 && e.dst[1] === 2 ** 32 - 1); }
      case 'dup': return this.up(a, normIf(b)) && !this.dupBad(a, normIf(b)) && this.dup(a, normIf(b)) !== 'half';
      case 'rt': { const r = this.d[a].pc ? null : this.look(a, this.ipOf(b)); return !!r && !!r.len && r.src[0] === c; }
      case 'vl': return this.up(a, normIf(b)) && this.mode(a, normIf(b)) === 'trunk' && this.tagOut(a, normIf(b), c) !== undefined;
      case 'esp': { const L = this.l3[a].filter(f => f.kind === 'tun' && f.prof && f.adm).map(f => this.tunSa(f, 0)); return L.length > 0 && L.every(s => s.p2 && new RegExp(b).test(s.ts)); }
      case 'leak': return !(this.bgpT[b] || []).some(e => e.from === a && !(e.len >= c.split('/')[1] && inNet(e.p, ip2n(c.split('/')[0]), +c.split('/')[1])));
      case 'up': return this.up(a, normIf(b));
    }
    const X = Net.T[k]; if (X) return !!X.call(this, a, b, c, t.c); throw Error('test ' + k);
  }
}
/* проверки этапа 2. Вызов: X.call(net, a, b, c, все слова проверки) */
const loginT = (N, [, a, b, u, p, w, lv]) => { const r = N.talk(a, N.ipOf(b), { proto: 'tcp', port: w === 'telnet' ? 23 : 22 }); if (!r.ok || r.f.dev !== b) return null; const x = N.login(b, u, p, w === 'telnet' ? 'telnet' : 'ssh'); return x.ok && (lv === undefined || x.lvl === lv); };
Net.T = {
  login(a, b, c, t) { return loginT(this, t) === true; }, nologin(a, b, c, t) {
    const w = t[5] === 'telnet' ? 'telnet' : 'ssh', r = this.talk(a, this.ipOf(b), { proto: 'tcp', port: w === 'telnet' ? 23 : 22 }); if (!r.ok && r.st !== 'refused' || r.f.dev !== b || this.d[b].pc) return true;
    return !this.vtyS(b).some(s => this.vty(b, r.f.p, s).ok && this.login(b, c, t[4], w, s).ok);
  },
  aaa(a, b, c, t) { return this.groupTry(a, t[5] || 'radius', b, c).r === t[4]; },
  dot1x(a, b) { const x = this.dxOf(a), p = this.peer[a + '|Ethernet0']; return !!x?.ok && (!x.ev || b !== undefined) && this.up(a, 'Ethernet0') && (b === undefined || (this.d[a].phone ? this.pvl(a) : this.avl(p.d, p.i)) === b); },
  nodot1x(a) { const x = this.dxOf(a); return !!x && !x.ok; },
  cmd(a, b, c, t) { const x = this.login(a, b, c); return x.ok && x.lvl >= this.cmdLvl(a, t[4]); }, nocmd(a, b, c, t) { const x = this.login(a, b, c); return !x.ok || x.lvl < this.cmdLvl(a, t[4]); },
  pwok(a) { const L = this.d[a].g.filter(l => /^(enable|username) /.test(l) && / (secret|password) /.test(l)); return !L.some(l => / password /.test(l) || !/ secret [589] /.test(l)) && !!this.gl(a, /^enable secret [589] /); },
  arpsafe(a, b) { const f = this.l3[a][0]; return !!f.up && !this.bcast(f).some(x => x.f.dev !== a && this.d[x.f.dev].pc?.spoof === b && (!this.dai || this.arpOk(x.f, b, x.path))); },
  dai(a, b) { return !!this.dai?.[a]?.has(b) && this.d[a].ports.every(i => this.mode(a, i) !== 'access' || this.avl(a, i) !== b || this.ends(a, i).every(x => !this.d[x].pc || this.d[x].pc.spoof || !this.l3[x][0].ip || this.arpOk(this.l3[x][0], this.l3[x][0].ip, [{ sw: a, i, v: b }]))); },
  voip(a, b) { const L = this.qos().F.filter(f => f.voip && (f.a === a && f.b === b || f.a === b && f.b === a)); return L.length > 0 && L.every(f => f.ok && f.loss <= .01 && f.delay <= 150 && f.jit <= 30); },
  rate(a, b, c) { const L = this.qos().F.filter(f => f.a === a && f.b === b); return L.length > 0 && L.reduce((s, f) => s + f.out, 0) >= c - .5; },
  ntp(a, b) { const s = this.ntp(a); return s.st < 16 && !s.own && (!b || s.dev === b); }, clock(a, b = 5) { return Math.abs(this.clockOf(a).off) <= b; },
  vrrp(a, b) { return this.vrrp.some(h => h.dev === a && h.g === '' + b && h.st === 'Active'); }, track(a, b, c) { return this.trkSt(a, b) === (c !== 'down'); },
  log(a, b, c = 5) { return this.logOut(a).some(x => x.ok && x.dev === b && x.lvl >= c); },
  snmp(a, b, c, t) { return this.snmpTry(a, b, c, t[4] === 'rw') === ''; }, nosnmp(a, b, c, t) { return this.snmpTry(a, b, c, t[4] === 'rw') !== ''; }, trap(a, b) { return this.traps(a).some(x => x.ok && x.dev === b); },
  vpn(a, b) { if (!this.vpn?.[a]) return false; const r = this.talk(a, this.ipOf(b)); return r.ok && r.f.dev === b && r.f.path[1] === this.vpn[a].srv; }, novpn(a) { return !this.vpn?.[a]; },
};
G.NetSim = { interfaceIp, reservedVlan, pw5, pw7, un7, pwx, pwEq, NOW, SEV, sevOf, DSCP, dscpN, is6, isIp6, num6, str6, can6, pfx6, lla, ula, eui, ace6, ace6Hit, IC6, Net, OPT, cfgEq, bare, ip2n, n2ip, isIp, l2m, m2l, base, inNet, normIf, shIf, vlist, vstr, ace, aceHit, aclWalk, PORTS, PN, TYPES };
})(typeof window === 'undefined' ? globalThis : window);

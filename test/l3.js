/* Маршрутизация, IPv6, DNS, DHCP и NAT: этапы 1.5, 1.6, 1.7. Запуск: node test/l3.js */
globalThis.LANG = 'ru'; require('../engine.js'); require('../cli.js'); require('../cap.js');
const S = NetSim; let bad = 0; const ok = (n, x, i = '') => { if (!x) { bad++; console.log('FAIL', n, String(i).slice(0, 900)); } };
const mk = (dev, links, x = {}, saved) => {
  const cl = { net: { dev, links, ...x }, tasks: [{ tests: [] }] }, net = S.make(cl, 0, saved), c = {}; if (net.bad.length) ok('конфигурация принята', 0, net.bad.join('\n'));
  const g = (d, l) => { const k = c[d] ||= new S.Cli(net, d); if (!k.pc && k.m !== 'exec' && !/^(?!end)/.test(l)) k.run('end'); let o = ''; for (const y of l.split('; ')) o = k.run(y); if (/undefined|NaN|\[object/.test(o)) ok('чистый вывод: ' + l, 0, o); return o; };
  return { net, cl, g, t: (...c) => net.test({ c }), copy: () => mk(dev, links, x, JSON.parse(JSON.stringify(S.save(net)))) };
};
const I = (n, ip, x = '') => `interface ${n}\n ip address ${ip}\n${x}`, M24 = ' 255.255.255.0', OS = 'router ospf 1\n network 10.0.0.0 0.255.255.255 area 0\n';

/* ---------- 1.5: статика ---------- */
{
  const x = mk({ R1: { t: 'r', cfg: I('Gi0/0', '10.0.1.1' + M24) + I('Gi0/1', '10.0.12.1' + M24) + I('Gi0/2', '10.0.13.1' + M24) + 'ip route 10.0.4.0 255.255.255.0 10.0.12.2\nip route 10.0.4.0 255.255.255.0 10.0.13.3 200 name RESERVE\nip route 10.0.4.128 255.255.255.128 10.0.13.3' }, R2: { t: 'r', cfg: I('Gi0/1', '10.0.12.2' + M24) + I('Gi0/2', '10.0.4.1' + M24) + 'ip route 10.0.1.0 255.255.255.0 10.0.12.1' }, R3: { t: 'r', cfg: I('Gi0/1', '10.0.13.3' + M24) }, A: { t: 'p', pc: { ip: '10.0.1.10', len: 24, gw: '10.0.1.1' } }, B: { t: 'v', pc: { ip: '10.0.4.10', len: 24, gw: '10.0.4.1' } } }, [['A', '', 'R1', 'Gi0/0'], ['B', '', 'R2', 'Gi0/2'], ['R1', 'Gi0/1', 'R2', 'Gi0/1'], ['R1', 'Gi0/2', 'R3', 'Gi0/1']]);
  let o = x.g('R1', 'show ip route'); ok('таблица как в IOS 15', /^ {6}10\.0\.0\.0\/8 is variably subnetted, 8 subnets, 3 masks$/m.test(o) && /^S {8}10\.0\.4\.0\/24 \[1\/0\] via 10\.0\.12\.2$/m.test(o) && /^L {8}10\.0\.12\.1\/32 is directly connected, GigabitEthernet0\/1$/m.test(o), o);
  ok('плавающий ждёт', !/\[200\/0\]/.test(o)); ok('самый длинный префикс', x.t('nh', 'R1', '10.0.4.200', '10.0.13.3') && x.t('nh', 'R1', '10.0.4.5', '10.0.12.2'));
  o = x.g('R1', 'show ip route 10.0.4.5'); ok('show ip route <ip>', /Routing entry for 10\.0\.4\.0\/24\n {2}Known via "static", distance 1, metric 0\n/.test(o) && /\* 10\.0\.12\.2\n/.test(o), o);
  x.g('R1', 'conf t; int gi0/1; shutdown; end'); o = x.g('R1', 'show ip route static'); ok('плавающий вышел на смену', /10\.0\.4\.0\/24 \[200\/0\] via 10\.0\.13\.3/.test(o) && !/directly/.test(o), o);
  x.g('R1', 'conf t; no ip route 10.0.4.0 255.255.255.0 10.0.12.2; ip route 10.0.4.0 255.255.255.0 10.0.12.2 permanent; end'); ok('permanent держится без порта', /10\.0\.4\.0\/24 \[1\/0\] via 10\.0\.12\.2/.test(x.g('R1', 'show ip route')));
  ok('permanent и name в конфигурации', /^ip route 10\.0\.4\.0 255\.255\.255\.0 10\.0\.12\.2 permanent$/m.test(x.net.text('R1')) && /200 name RESERVE/.test(x.net.text('R1')), x.net.text('R1'));
  ok('маршрута нет', /not in table/.test(x.g('R1', 'show ip route 172.16.0.1'))); ok('summary', /^static +\d/m.test(x.g('R1', 'show ip route summary'))); ok('ip route с ошибкой', /Invalid|Incomplete|Inconsistent/.test(x.g('R1', 'conf t; ip route 10.0.4.0 255.255.255.0')));
}
/* ---------- 1.5: OSPF, стоимость, равные пути ---------- */
const ring = (o = {}) => mk({
  R1: { t: 'r', cfg: I('Gi0/0', '10.0.1.1' + M24) + I('Gi0/1', '10.0.12.1' + M24, o.r1 || '') + I('Gi0/2', '10.0.13.1' + M24) + (o.os1 || OS) }, R2: { t: 'r', cfg: I('Gi0/1', '10.0.12.2' + (o.m2 || M24), o.r2 || '') + I('Gi0/2', '10.0.24.2' + M24) + (o.g2 || '') + (o.os2 || OS) },
  R3: { t: 'r', cfg: I('Gi0/1', '10.0.13.3' + M24) + I('Gi0/2', '10.0.34.3' + M24) + (o.os3 || OS) }, R4: { t: 'r', cfg: I('Gi0/0', '10.0.4.1' + M24) + I('Gi0/1', '10.0.24.4' + M24) + I('Gi0/2', '10.0.34.4' + M24) + OS + (o.os4 || '') },
  A: { t: 'p', pc: { ip: '10.0.1.10', len: 24, gw: '10.0.1.1' } }, B: { t: 'v', pc: { ip: '10.0.4.10', len: 24, gw: '10.0.4.1' } } }, [['A', '', 'R1', 'Gi0/0'], ['R1', 'Gi0/1', 'R2', 'Gi0/1'], ['R1', 'Gi0/2', 'R3', 'Gi0/1'], ['R2', 'Gi0/2', 'R4', 'Gi0/1'], ['R3', 'Gi0/2', 'R4', 'Gi0/2'], ['B', '', 'R4', 'Gi0/0']]);
{
  const x = ring({ os4: ' default-information originate always\n' }); let o = x.g('R1', 'show ip route'); ok('два равных пути', x.t('eq', 'R1', '10.0.4.0/24', 2) && /^O {8}10\.0\.4\.0\/24 \[110\/3\] via .+\n {21}\[110\/3\] via /m.test(o), o); ok('O*E2 и шлюз', /^O\*E2 {2}0\.0\.0\.0\/0 \[110\/1\]/m.test(o) && /Gateway of last resort is 10\.0\.1[23]\.\d to network 0\.0\.0\.0/.test(o), o);
  ok('поток держится одного пути', new Set([1, 2, 3].map(() => x.net.talk('A', '10.0.4.10').f.path.join())).size === 1); ok('резерв при обрыве', x.t('alt', 'R1|Gi0/1', ['ping', 'A', 'B']) && x.t('alt', 'R1|Gi0/2', ['ping', 'A', 'B']) && x.t('eq', 'R1', '10.0.4.0/24', 2));
  x.g('R1', 'conf t; int gi0/1; ip ospf cost 10; end'); ok('стоимость уводит трафик', x.t('eq', 'R1', '10.0.4.0/24', 1) && x.t('path', 'A', 'B', 'R3') && x.t('cost', 'R1', 'Gi0/1', 10));
  x.g('R1', 'conf t; int gi0/1; no ip ospf cost; router ospf 1; auto-cost reference-bandwidth 10000; end'); ok('reference-bandwidth', x.t('cost', 'R1', 'Gi0/1', 10) && /unit is 10000 mbps/.test(x.g('R1', 'show ip ospf')));
  for (const c of ['show ip ospf', 'show ip ospf neighbor', 'show ip ospf neighbor detail', 'show ip ospf interface', 'show ip ospf interface brief', 'show ip ospf interface gi0/1', 'show ip ospf database', 'show ip protocols', 'show ip route ospf', 'show ip route summary', 'show ip route 10.0.4.0']) ok(c, x.g('R1', c).length > 40, x.g('R1', c));
  ok('E2: ближе тот, до кого дешевле', (y => y.t('eq', 'R1', '0.0.0.0/0', 1) && y.t('nh', 'R1', '0.0.0.0/0', '10.0.12.2'))(ring({ os2: OS + ' default-information originate always\n', os4: ' default-information originate always\n' })));
  x.g('R1', 'conf t; router ospf 1; no auto-cost reference-bandwidth; passive-interface default; end'); ok('passive-interface default', !x.t('ospf', 'R1', 'R2')); x.g('R1', 'conf t; router ospf 1; no passive-interface gi0/1; end'); ok('исключение из passive', x.t('ospf', 'R1', 'R2') && !x.t('ospf', 'R1', 'R3'));
}
for (const [n, o] of Object.entries({ area: { os2: 'router ospf 1\n network 10.0.0.0 0.255.255.255 area 1\n' }, таймеры: { r2: ' ip ospf hello-interval 5\n' }, маска: { m2: ' 255.255.255.128' }, MTU: { r2: ' ip mtu 1400\n' }, пароль: { r2: ' ip ospf authentication message-digest\n ip ospf message-digest-key 1 md5 A\n' }, passive: { os2: OS + ' passive-interface Gi0/1\n' }, ACL: { r2: ' ip access-group X in\n', g2: 'ip access-list extended X\n permit icmp any any\n' } })) { const x = ring(o); ok('нет соседа: ' + n, !x.t('ospf', 'R1', 'R2') && x.t('ospf', 'R1', 'R3') && x.t('ping', 'A', 'B')); }
{ const x = ring({ r2: ' ip mtu 1400\n' }); ok('MTU: у большего EXCHANGE, у меньшего EXSTART (Cisco 13684)', /EXCHANGE/.test(x.g('R1', 'show ip ospf neighbor')) && /EXSTART/.test(x.g('R2', 'show ip ospf neighbor'))); } { const x = ring({ r2: ' ip ospf network point-to-point\n' }); ok('тип сети: сосед есть, маршрутов нет', /FULL/.test(x.g('R1', 'show ip ospf neighbor')) && x.t('eq', 'R1', '10.0.4.0/24', 1), x.g('R1', 'show ip ospf neighbor')); }
/* DR без вытеснения, приоритет 0, смена router-id */
{
  const r = (i, x = '') => ({ t: 'r', cfg: I('Gi0/0', `10.0.0.${i}` + M24, x) + I('Lo0', `10.9.${i}.1` + M24) + OS }), L = [['R1', 'Gi0/0', 'SW', 'Gi0/1'], ['R2', 'Gi0/0', 'SW', 'Gi0/2'], ['R3', 'Gi0/0', 'SW', 'Gi0/3']]; let x = mk({ R1: r(1), R2: r(2), R3: r(3), SW: { t: 's' } }, L);
  ok('DR по router-id', x.t('dr', 'R3', 'Gi0/0', 'DR') && x.t('dr', 'R2', 'Gi0/0', 'BDR') && x.t('dr', 'R1', 'Gi0/0', 'DROTHER')); x.g('R1', 'conf t; int gi0/0; ip ospf priority 200; end'); ok('приоритет не вытесняет', x.t('dr', 'R3', 'Gi0/0') && x.copy().t('dr', 'R3', 'Gi0/0')); o = x.g('R3', 'clear ip ospf process'); ok('clear спрашивает', o === '' && x.t('dr', 'R3', 'Gi0/0')); x.g('R3', 'no'); ok('no ничего не сбрасывает', x.t('dr', 'R3', 'Gi0/0')); x.g('R3', 'clear ip ospf process'); ok('непонятный ответ', /Please answer/.test(x.g('R3', 'what'))); x.g('R3', 'yes'); ok('после clear старый BDR стал DR', x.t('dr', 'R2', 'Gi0/0') && x.t('dr', 'R1', 'Gi0/0', 'BDR')); x.g('R2', 'clear ip ospf 1 process; y'); ok('теперь выбран R1', x.t('dr', 'R1', 'Gi0/0'));
  S.patch(x.net, { _dr: { 'R3|Gi0/0': 'DR', 'R2|Gi0/0': 'BDR' } }); ok('_dr в задаче', x.t('dr', 'R3', 'Gi0/0') && x.t('dr', 'R2', 'Gi0/0', 'BDR') && x.t('dr', 'R1', 'Gi0/0', 'DROTHER'));
  ok('новый router-id ждёт clear', /clear ip ospf process/.test(x.g('R1', 'conf t; router ospf 1; router-id 9.9.9.9')) && (x.g('R1', 'end'), !x.t('rid', 'R1', '9.9.9.9')) && (x.g('R1', 'clear ip ospf process; '), !x.t('rid', 'R1', '9.9.9.9')) && (x.g('R1', 'clear ip ospf process; yes'), x.t('rid', 'R1', '9.9.9.9')));
  x = mk({ R1: r(1, ' ip ospf priority 0\n'), R2: r(2, ' ip ospf priority 0\n'), SW: { t: 's' } }, L.slice(0, 2)); ok('приоритет 0 у обоих: 2WAY', /0 {3}2WAY\/DROTHER/.test(x.g('R1', 'show ip ospf neighbor')) && !/^O /m.test(x.g('R1', 'show ip route')), x.g('R1', 'show ip ospf neighbor'));
}
/* ---------- 1.6 ---------- */
const v6 = (o = {}) => mk({
  R1: { t: 'r', cfg: (o.nofw ? '' : 'ipv6 unicast-routing\n') + (o.pool || '') + I('Gi0/0', '10.0.1.1' + M24, ` ipv6 address ${o.pfx || '2001:db8:10::1/64'}\n ipv6 address fe80::1 link-local\n${o.ra || ''}`) + 'interface Gi0/1\n ip address 10.0.12.1 255.255.255.0\n ipv6 address 2001:db8:12::1/64\n ipv6 address fe80::1 link-local\n' + (o.rt || 'ipv6 route ::/0 GigabitEthernet0/1 fe80::2\n') + 'ip route 0.0.0.0 0.0.0.0 10.0.12.2\n' },
  R2: { t: 'r', cfg: 'ipv6 unicast-routing\ninterface Gi0/1\n ip address 10.0.12.2 255.255.255.0\n ipv6 address 2001:db8:12::2/64\n ipv6 address fe80::2 link-local\n' + (o.r2 || '') + 'interface Gi0/0\n ip address 10.0.99.1 255.255.255.0\n ipv6 address 2001:db8:99::1/64\n' + (o.r2b || '') + 'ipv6 route 2001:db8:10::/60 2001:db8:12::1\nip route 10.0.1.0 255.255.255.0 10.0.12.1\n' + (o.g2 || '') },
  A: { t: 'p', pc: { ip: '10.0.1.10', len: 24, gw: '10.0.1.1', dns: '10.0.99.80' } }, M: { t: 'p', os: 'mac', pc: { ip: '10.0.1.11', len: 24, gw: '10.0.1.1', dns: '10.0.99.80' } }, U: { t: 'p', os: 'linux', pc: { ip: '10.0.1.12', len: 24, gw: '10.0.1.1', dns: '10.0.99.80' } }, W: { t: 'v', pc: { ip: '10.0.99.80', len: 24, gw: '10.0.99.1', ip6: '2001:db8:99::80/64', gw6: '2001:db8:99::1' } }, SW: { t: 's', cfg: o.sw || '' }, KIT: { t: 'r', cfg: o.kit || 'interface Gi0/0\n shutdown' }
}, [['A', '', 'SW', 'Fa0/1'], ['M', '', 'SW', 'Fa0/2'], ['U', '', 'SW', 'Fa0/3'], ['KIT', 'Gi0/0', 'SW', 'Fa0/9'], ['R1', 'Gi0/0', 'SW', 'Gi0/1'], ['R1', 'Gi0/1', 'R2', 'Gi0/1'], ['W', '', 'R2', 'Gi0/0']], { svc: { W: [80, 443] }, dns: { '10.0.99.80': { 'www.x.example': ['10.0.99.80', '2001:db8:99::80'], 'six.x.example': '2001:db8:99::80', 'shop.x.example': 'www.x.example', '10.0.99.80': 'www.x.example', '2001:db8:99::80': 'www.x.example' } } });
{
  {
    const z = v6();
    z.g('R1', 'conf t; ip name-server 10.0.99.80; ip domain-name x.example; end');
    ok('IOS DNS suffix', z.net.resolve('R1', 'six').ip === '2001:db8:99::80' && /!!!!!/.test(z.g('R1', 'ping www')));
    ok('IOS FQDN без повторного суффикса', !z.net.resolve('R1', 'www.other').ip && z.net.resolve('R1', 'www.x.example').ip);
    ok('IOS trailing dot не дополняется суффиксом', !z.net.resolve('R1', 'www.').ip && z.net.resolve('R1', 'www.x.example.').ip === '2001:db8:99::80');
    {
      const y = mk({ R1: { t: 'r', cfg: I('Loopback0', '10.0.1.1' + M24) + '\nipv6 host only6 2001:db8:99::80\nip name-server 10.0.1.99' } }, []);
      const o = y.g('R1', 'ping only6');
      ok('статический IPv6 host без IPv6 не шлёт DNS', !/Translating/.test(o) && /Unrecognized/.test(o), o);
    }
    {
      const y = mk({
        PC: { t: 'p', pc: { ip: '10.0.1.10', len: 24, gw: '10.0.1.1', dns: '10.0.1.1' } },
        R1: { t: 'r', cfg: I('Gi0/0', '10.0.1.1' + M24) + I('Gi0/1', '10.0.12.1' + M24) + '\nip dns server\nip domain-name wrong.test\nip name-server 10.0.12.2' },
        R2: { t: 'r', cfg: I('Gi0/1', '10.0.12.2' + M24) + '\nip dns server\nip host web.wrong.test 10.0.12.2' },
      }, [['PC', '', 'R1', 'Gi0/0'], ['R1', 'Gi0/1', 'R2', 'Gi0/1']]);
      const wire = CAP.wire(y.net), ses = wire.open('R1|GigabitEthernet0/1');
      const po = y.g('PC', 'ping web'); wire.close(ses);
      const qs = CAP.mark(ses.ev).filter(f => f.dns && !f.dns.qr).map(f => f.dns.q);
      ok('cap.js: форвардер DNS не дописывает свой domain-name', qs.length > 0 && qs.every(q => q === 'web') && /could not find host/.test(po) && !CAP.mark(ses.ev).some(f => f.dns?.qr && (f.dns.a || f.dns.an?.length)), JSON.stringify({ qs, po }));
    }
    z.g('R1', 'conf t; interface gi0/1; ipv6 mtu 1300; end');
    for (const size of [1300, 1400]) {
      const o = z.g('R1', 'ping ipv6 2001:db8:99::80 size ' + size);
      ok('локальный MTU IPv6 ' + size, o.includes(size === 1300 ? '!!!!!' : 'BBBBB'), o);
    }
  }
  { const z = v6(), wire = CAP.wire(z.net), session = wire.open('A|Ethernet0');
    z.g('A','curl https://[2001:db8:99::80]'); wire.close(session);
    ok('IPv6 curl 443', CAP.mark(session.ev).some(f => f.tcp?.dp === 443)); }
  const x = v6(); ok('SLAAC и шлюз из RA', x.t('pfx', 'A', '2001:db8:10::/64', 'slaac') && x.t('only', 'A', '2001:db8:10::/64') && x.t('gw6', 'A', 'R1')); ok('ping6, web6, web4', x.t('ping6', 'A', 'W') && x.t('web6', 'A', 'www.x.example') && x.t('web4', 'A', 'www.x.example') && x.t('web', 'A', 'six.x.example')); ok('литерал в старых проверках', x.t('ping', 'A', '2001:db8:99::80') && x.t('tcp', 'A', '2001:db8:99::80', 443) && x.t('deny', 'A', '2001:db8:99::80', 25) !== undefined);
  let o = x.g('R1', 'show run'); ok('адреса заглавными', /^ ipv6 address 2001:DB8:10::1\/64$/m.test(o) && /^ ipv6 address FE80::1 link-local$/m.test(o) && /^ipv6 route ::\/0 GigabitEthernet0\/1 FE80::2$/m.test(o), o);
  o = x.g('R1', 'show ipv6 route'); ok('show ipv6 route', /^S {3}::\/0 \[1\/0\]\n {5}via FE80::2, GigabitEthernet0\/1$/m.test(o) && /^C {3}2001:DB8:10::\/64 \[0\/0\]\n {5}via GigabitEthernet0\/0, directly connected$/m.test(o) && /^L {3}FF00::\/8/m.test(o), o); ok('show ipv6 int brief', /GigabitEthernet0\/0 {5}\[up\/up\]\n {4}FE80::1\n {4}2001:DB8:10::1/.test(x.g('R1', 'show ipv6 interface brief')), x.g('R1', 'show ipv6 interface brief')); ok('соседи', /^FE80::2 +\d+ [\da-f.]{14} +(STALE|REACH) +Gi0\/1$/m.test(x.g('R1', 'show ipv6 neighbors')), x.g('R1', 'show ipv6 neighbors'));
  for (const c of ['show ipv6 interface', 'show ipv6 interface gi0/0', 'show ipv6 protocols', 'show ipv6 route static', 'show ipv6 route connected', 'show ipv6 route summary', 'show ipv6 route 2001:db8:99::80']) ok(c, x.g('R1', c).length > 30);
  ok('ping с роутера', /!!!!!/.test(x.g('R1', 'ping 2001:db8:99::80')) && /!!!!!/.test(x.g('R1', 'ping ipv6 2001:db8:99::80')) && /2001:DB8:99::80/.test(x.g('R1', 'traceroute 2001:db8:99::80'))); const linkCli = new S.Cli(x.net, 'R1'); linkCli.run('ping fe80::2'); ok('LLA спрашивает порт', /Output Interface/.test(linkCli.prompt()) && !!linkCli.ask);
  o = x.g('A', 'ipconfig'); ok('ipconfig', /Temporary IPv6 Address[ .]+: 2001:db8:10:/.test(o) && /Link-local IPv6 Address[ .]+: fe80::.+%5/.test(o) && /Default Gateway[ .]+: fe80::1%5\n +10\.0\.1\.1/.test(o), o); ok('ping -6, ping -4', /Reply from 2001:db8:99::80: time/.test(x.g('A', 'ping -6 www.x.example')) && /Reply from 10\.0\.99\.80/.test(x.g('A', 'ping -4 www.x.example')) && /tracert|Tracing/.test(x.g('A', 'tracert -6 www.x.example'))); ok('netsh', /fe80::1 .*Router/.test(x.g('A', 'netsh interface ipv6 show neighbors')), x.g('A', 'netsh interface ipv6 show neighbors'));
  ok('macOS', /bytes from 2001:db8:99::80, icmp_seq=0/.test(x.g('M', 'ping6 -c 2 www.x.example')) && /autoconf temporary/.test(x.g('M', 'ifconfig en0')) && /2001:db8:99::80/.test(x.g('M', 'dig AAAA www.x.example')) && /fe80::1%en0/.test(x.g('M', 'ndp -an')) && /2001:db8:12::2/.test(x.g('M', 'traceroute6 www.x.example'))); ok('Linux', /default via fe80::1 dev/.test(x.g('U', 'ip -6 route')) && /router REACHABLE/.test(x.g('U', 'ip -6 neigh')) && /temporary dynamic/.test(x.g('U', 'ip -6 addr')) && / 0% packet loss/.test(x.g('U', 'ping -6 -c 2 www.x.example')));
  x.g('M', 'networksetup -setv6manual Ethernet 2001:db8:10::77 64 fe80::1'); ok('статика в macOS', x.t('addr', 'M', '2001:db8:10::77') && x.t('web6', 'M', 'www.x.example')); x.g('U', 'sudo nmcli con mod "Wired connection 1" ipv6.addresses 2001:db8:10::88/64 ipv6.gateway 2001:db8:10::1 ipv6.method manual'); ok('профиль ещё не включён', !x.t('addr', 'U', '2001:db8:10::88')); x.g('U', 'sudo nmcli con up "Wired connection 1"'); ok('статика в Linux', x.t('addr', 'U', '2001:db8:10::88') && x.t('ping6', 'U', 'W')); x.g('A', 'netsh interface ipv6 set address "Ethernet" 2001:db8:10::99/64'); ok('статика в Windows', x.t('pfx', 'A', '2001:db8:10::/64', 'static'));
  ok('сохранение', (y => y.t('addr', 'M', '2001:db8:10::77') && y.t('addr', 'U', '2001:db8:10::88') && y.net.text('R1') === x.net.text('R1'))(x.copy())); S.patch(x.net, { A: { v6: 'auto', ip6: '', gw6: '' } }); ok('возврат к автомату', x.t('pfx', 'A', '2001:db8:10::/64', 'slaac'));
}
{
  let x = v6({ nofw: 1 }); ok('без unicast-routing нет RA', !x.t('pfx', 'A', '2001:db8:10::/64') && !x.t('ping6', 'A', 'W') && x.t('web', 'A', 'www.x.example')); x.g('R1', 'conf t; ipv6 unicast-routing; end'); ok('включили', x.t('web6', 'A', 'www.x.example'));
  x = v6({ pfx: '2001:db8:10::1/63' }); ok('не /64: SLAAC нет', !x.t('pfx', 'A', '2001:db8:10::/63')); x = v6({ ra: ' ipv6 nd ra suppress\n' }); ok('suppress: шлюз протух', x.t('pfx', 'A', '2001:db8:10::/64') && !x.t('ping6', 'A', 'W')); x.g('A', 'ipconfig /renew6'); ok('renew6 помогает только на экране', /fe80::1%5/.test(x.g('A', 'ipconfig')) && !x.t('ping6', 'A', 'W')); ok('suppress all: пусто', !v6({ ra: ' ipv6 nd ra suppress all\n' }).t('pfx', 'A', '2001:db8:10::/64')); x = v6({ ra: ' ipv6 nd ra lifetime 0\n' }); ok('lifetime 0: адрес есть, шлюза нет', x.t('pfx', 'A', '2001:db8:10::/64') && !x.t('gw6', 'A', 'R1'));
  const pool = 'ipv6 dhcp pool L\n address prefix 2001:db8:10::/64\n dns-server 2001:db8:99::80\n domain-name x.example\n'; x = v6({ pool, ra: ' ipv6 nd managed-config-flag\n ipv6 nd prefix default no-autoconfig\n ipv6 dhcp server L\n' }); ok('stateful', x.t('dhcp6', 'A', 'R1') && x.t('pfx', 'A', '2001:db8:10::/64', 'dhcp') && !x.t('pfx', 'A', '2001:db8:10::/64', 'slaac') && x.t('dns6', 'A', '2001:db8:99::80') && x.t('web6', 'A', 'www.x.example')); ok('show ipv6 dhcp', /IA NA: IA ID/.test(x.g('R1', 'show ipv6 dhcp binding')) && /Active clients: 3/.test(x.g('R1', 'show ipv6 dhcp pool')), x.g('R1', 'show ipv6 dhcp pool'));
  x = v6({ pool: pool.replace(/ address.*\n/, ''), ra: ' ipv6 nd other-config-flag\n ipv6 dhcp server L\n' }); ok('stateless', x.t('pfx', 'A', '2001:db8:10::/64', 'slaac') && !x.t('pfx', 'A', '2001:db8:10::/64', 'dhcp') && x.t('dns6', 'A', '2001:db8:99::80'));
  x = v6({ ra: ' ipv6 nd managed-config-flag\n ipv6 nd prefix default no-autoconfig\n ipv6 dhcp relay destination 2001:db8:12::2\n', r2: ' ipv6 dhcp server automatic\n', g2: pool }); ok('relay', x.t('dhcp6', 'A', 'R2') && x.t('ping6', 'A', 'W')); x.g('R1', 'conf t; int gi0/0; no ipv6 dhcp relay destination 2001:db8:12::2; end'); ok('без relay адреса нет', !x.t('dhcp6', 'A'));
  const kit = 'ipv6 unicast-routing\ninterface Gi0/0\n ipv6 address 2001:db8:bad::1/64\n ipv6 nd router-preference high'; x = v6({ kit }); ok('чужой RA портит шлюз', !x.t('only', 'A', '2001:db8:10::/64') && !x.t('gw6', 'A', 'R1') && !x.t('ping6', 'A', 'W') && x.t('web', 'A', 'www.x.example')); x.g('SW', 'conf t; int fa0/9; ipv6 nd raguard; end'); ok('RA guard', x.t('only', 'A', '2001:db8:10::/64') && x.t('ping6', 'A', 'W') && x.copy().t('gw6', 'A', 'R1'));
  x = v6({ rt: 'ipv6 route ::/0 GigabitEthernet0/1 fe80::22\n' }); ok('старый LLA соседа: IPv4 цел', !x.t('ping6', 'A', 'W') && x.t('ping', 'A', 'W')); ok('LLA без порта не принят', /Interface|Invalid|%/i.test(x.g('R1', 'conf t; ipv6 route 2001:db8:5::/64 fe80::2'))); x = v6({ rt: 'ipv6 route ::/0 2001:db8:12::9 5\nipv6 route ::/0 2001:db8:12::2 200\n' }); ok('шлюза нет, плавающий не нужен', !x.t('ping6', 'A', 'W'));
  x = v6({ rt: 'ipv6 router ospf 1\n router-id 1.1.1.1\n', r2: ' ipv6 ospf 1 area 0\n', r2b: ' ipv6 ospf 1 area 0\n', g2: 'ipv6 router ospf 1\n router-id 2.2.2.2\n default-information originate always\n' }); x.g('R1', 'conf t; int gi0/1; ipv6 ospf 1 area 0; end'); ok('OSPFv3', x.t('ospf6', 'R1', 'R2') && x.t('rt', 'R1', '2001:db8:99::80', 'O') && x.t('ping6', 'A', 'W') && /^OE2 ::\/0 \[110\/1\]/m.test(x.g('R1', 'show ipv6 route')), x.g('R1', 'show ipv6 route')); for (const c of ['show ipv6 ospf', 'show ipv6 ospf neighbor', 'show ipv6 ospf interface', 'show ipv6 ospf interface brief', 'show ipv6 ospf database']) ok(c, x.g('R1', c).length > 60); x.g('R1', 'conf t; int gi0/1; ipv6 ospf hello-interval 5; end'); ok('OSPFv3: таймеры', !x.t('ospf6', 'R1', 'R2'));
  const F = a => ({ r2: ' ipv6 traffic-filter F in\n', g2: `ipv6 access-list F\n ${a.join('\n ')}\n` }); x = v6(F(['permit tcp any host 2001:db8:99::80 eq 443'])); ok('фильтр: неявные nd', x.t('web6', 'A', 'www.x.example') && !x.t('ping6', 'A', 'W') && x.t('ping', 'A', 'W')); ok('счётчики', (x.g('A', 'curl https://www.x.example'), /permit tcp any host 2001:DB8:99::80 eq 443 \(\d+ matches\) sequence 10/.test(x.g('R2', 'show ipv6 access-list'))), x.g('R2', 'show ipv6 access-list')); x = v6(F(['permit tcp any any', 'deny ipv6 any any'])); ok('явный deny глушит ND', !x.t('web6', 'A', 'www.x.example') && /INCMP/.test(x.g('R1', 'show ipv6 neighbors')), x.g('R1', 'show ipv6 neighbors')); x.g('R2', 'conf t; ipv6 access-list F; permit icmp any any nd-na sequence 15; permit icmp any any nd-ns sequence 16; end'); ok('ND разрешили', x.t('web6', 'A', 'www.x.example'), x.net.text('R2'));
  x = v6(); S.patch(x.net, { R2: 'interface Gi0/0\n shutdown' }); ok('IPv6 мёртв целиком', !x.t('web', 'A', 'www.x.example')); x = v6({ rt: 'ipv6 route ::/0 Null0\n' }); ok('браузер уходит на IPv4', x.t('web', 'A', 'www.x.example') && !x.t('web6', 'A', 'www.x.example'));
  { const y = v6(), w = CAP.wire(y.net), s = w.open('A|Ethernet0'); y.g('A', 'ipconfig /renew6'); y.g('A', 'ping -6 www.x.example'); w.close(s); const L = CAP.mark(s.ev), T = L.map(f => f.info).join('\n'); ok('захват: ND, RA, эхо', /Router Solicitation/.test(T) && /Router Advertisement/.test(T) && /Neighbor Solicitation for fe80::1/.test(T) && /Echo \(ping\) reply/.test(T) && /AAAA www\.x\.example AAAA 2001:db8:99::80/.test(T), T); ok('фильтры захвата', L.filter(CAP.filter('icmpv6')).length > 8 && L.filter(CAP.filter('ipv6.addr == 2001:DB8:99::80')).length === 8 && !L.filter(CAP.filter('icmp')).length && L.every(f => CAP.layers(f).length > 1 && !/undefined|NaN/.test(JSON.stringify(CAP.layers(f)) + CAP.dump(f)))); }
}
/* ---------- 1.7 ---------- */
const s7 = (o = {}) => mk({
  R1: { t: 'r', cfg: (o.pre || '') + I('Gi0/0', '10.0.1.1' + M24, ` ip nat ${o.swap ? 'outside' : 'inside'}\n${o.if0 || ''}`) + I('Gi0/1', '203.0.113.2 255.255.255.0', ` ip nat ${o.swap ? 'inside' : 'outside'}\n`) + 'ip route 0.0.0.0 0.0.0.0 203.0.113.1\nip access-list standard 1\n permit 10.0.1.0 0.0.0.255\n' + (o.nat ?? 'ip nat inside source list 1 interface Gi0/1 overload\n') + (o.r1 || '') },
  ISP: { t: 'r', cfg: I('Gi0/1', '203.0.113.1' + M24) + I('Lo8', '8.8.8.8 255.255.255.255') + I('Lo9', '198.51.100.80 255.255.255.255') }, A: { t: 'p', pc: o.a || { ip: '10.0.1.10', len: 24, gw: '10.0.1.1', dns: '8.8.8.8' } }, B: { t: 'p', pc: { ip: '10.0.1.11', len: 24, gw: '10.0.1.1', dns: '8.8.8.8' } }, W: { t: 'v', pc: { ip: '10.0.1.80', len: 24, gw: '10.0.1.1', dns: '10.0.1.1' } }, ...(o.dev || {}), SW: { t: 's' }
}, [['A', '', 'SW', 'Fa0/1'], ['B', '', 'SW', 'Fa0/2'], ['W', '', 'SW', 'Fa0/3'], ['R1', 'Gi0/0', 'SW', 'Gi0/1'], ['R1', 'Gi0/1', 'ISP', 'Gi0/1'], ...(o.links || [])], { svc: { '198.51.100.80': [80, 443], W: [443] }, dns: { '8.8.8.8': { 'www.x.example': '198.51.100.80', 'cdn.x.example': 'www.x.example', 'ttl.x.example': { a: '198.51.100.80', ttl: 60 }, '198.51.100.80': 'www.x.example' }, ...(o.dns || {}) } });
{
  let x = s7({ r1: 'ip dns server\nip name-server 8.8.8.8\nip host nas.x.local 10.0.1.80\n' }), o; ok('CNAME, PTR', x.t('res', 'A', 'cdn.x.example', '198.51.100.80') && x.t('ptr', 'A', '198.51.100.80', 'www.x.example') && /Aliases: {2}cdn\.x\.example/.test(x.g('A', 'nslookup cdn.x.example'))); ok('роутер как DNS', x.t('res', 'W', 'www.x.example', '198.51.100.80') && x.t('res', 'W', 'nas.x.local', '10.0.1.80') && !x.t('res', 'A', 'nas.x.local', '10.0.1.80')); o = x.g('R1', 'ping www.x.example'); ok('ping имя с роутера', /^Translating "www\.x\.example"\.\.\.domain server \(8\.8\.8\.8\) \[OK\]/.test(o) && /!!!!/.test(o) && /temp, OK/.test(x.g('R1', 'show hosts')) && /nas\.x\.local.*perm/.test(x.g('R1', 'show hosts')), o);
  S.patch(x.net, { A: { cache: { 'www.x.example': '198.51.100.9' } } }); ok('старый кэш', !x.t('web', 'A', 'www.x.example') && /198\.51\.100\.9\b/.test(x.g('A', 'ipconfig /displaydns')) && /198\.51\.100\.80/.test(x.g('A', 'nslookup www.x.example')) && !x.copy().t('web', 'A', 'www.x.example')); x.g('A', 'ipconfig /flushdns'); ok('flushdns', x.t('web', 'A', 'www.x.example') && !/Record/.test(x.g('A', 'ipconfig /displaydns'))); x.g('A', 'ping ttl.x.example'); ok('TTL в кэше', /Time To Live[ .]+: 46/.test(x.g('A', 'ipconfig /displaydns')), x.g('A', 'ipconfig /displaydns')); S.patch(x.net, { _dns: { '8.8.8.8': { 'www.x.example': '10.9.9.9' } } }); ok('_dns и сохранение', x.t('res', 'A', 'www.x.example', '10.9.9.9') && x.copy().t('res', 'A', 'www.x.example', '10.9.9.9'));
  const pool = 'ip dhcp excluded-address 10.0.1.1 10.0.1.9\nip dhcp pool L\n network 10.0.1.0 255.255.255.0\n default-router 10.0.1.1\n dns-server 8.8.8.8\n domain-name x.example\n option 150 ip 10.0.1.80\n'; x = s7({ pre: pool, a: { dhcp: 1 } }); ok('адрес занят вручную: конфликт', x.t('dhcp', 'A') && x.t('addr', 'A', '10.0.1.10'), x.net.lease.A?.ip); ok('опция 150', x.t('opt', 'A', 150, '10.0.1.80')); S.patch(x.net, { _conf: { R1: ['10.0.1.10'] } }); o = x.g('R1', 'show ip dhcp conflict'); ok('conflict', /^10\.0\.1\.10 +Ping +Mar/m.test(o) && !x.t('conf', 'R1') && !x.t('addr', 'A', '10.0.1.10'), o); ok('10.0.1.11 занят B, тоже в списке', /^10\.0\.1\.11 +Ping/m.test(o), o); const cf = () => x.g('R1', 'show ip dhcp conflict').split('\n').length - 1; x.g('R1', 'clear ip dhcp conflict *'); ok('clear conflict: список пуст, проверка видит', cf() === 0 && !x.t('conf', 'R1')); x.g('A', 'ipconfig /renew'); ok('чужое устройство ответило снова', cf() === 2 && !x.t('addr', 'A', '10.0.1.10') && /^10\.0\.1\.10 /m.test(x.g('R1', 'show ip dhcp conflict')));
  { const y = s7({ pre: pool, a: { dhcp: 1 } }); y.net.rt.conf = { R1: { '10.0.1.10': 'Ping' } }; y.net.touch(); ok('старое сохранение: clear снимает конфликт', !y.t('addr', 'A', '10.0.1.10') && (y.g('R1', 'clear ip dhcp conflict *'), y.t('addr', 'A', '10.0.1.10'))); }
  { const y = s7({ pre: pool, a: { dhcp: 1 } }), ip = y.net.lease.A.ip, b = () => y.g('R1', 'show ip dhcp binding').includes(ip + ' '), i = () => y.g('A', 'ipconfig'); ok('аренда видна', b()); y.g('R1', 'clear ip dhcp binding 10.0.1.99'); ok('чужой адрес не сбрасывает', b()); y.g('R1', 'clear ip dhcp binding ' + ip); ok('clear binding АДРЕС', !b() && i().includes(ip)); y.g('A', 'ipconfig /renew'); ok('renew вернул аренду', b()); y.g('A', 'ipconfig /release'); ok('release: адреса нет', !b() && !/IPv4|undefined/.test(i()) && !/Reply from/.test(y.g('A', 'ping 10.0.1.1')) && y.t('dhcp', 'A') && !b(), i()); y.g('A', 'ipconfig /renew'); ok('renew после release', b() && i().includes(ip)); }
  const mac = x.net.mac('A', 'Ethernet0').replace(/\./g, ''), id = ('01' + mac).match(/.{1,4}/g).join('.'); x = s7({ pre: pool + `ip dhcp pool PRN\n host 10.0.1.50 255.255.255.0\n client-identifier ${id}\n`, a: { dhcp: 1 } }); ok('host по client-id', x.t('addr', 'A', '10.0.1.50') && /10\.0\.1\.50 +01.*Infinite +Manual/.test(x.g('R1', 'show ip dhcp binding')), x.g('R1', 'show ip dhcp binding')); x = s7({ pre: pool + 'ip dhcp pool PRN\n host 10.0.1.50 255.255.255.0\n client-identifier 0100.1122.3344.55\n', a: { dhcp: 1 } }); ok('чужой client-id', x.t('addr', 'A', '10.0.1.10')); ok('show ip dhcp pool', /Leased addresses +: 1/.test(x.g('R1', 'show ip dhcp pool')));
  x = s7({ if0: ' ip helper-address 203.0.113.99\n ip helper-address 203.0.113.1\n', a: { dhcp: 1 } }); S.patch(x.net, { ISP: 'ip dhcp pool Z\n network 10.0.1.0 255.255.255.0\n default-router 10.0.1.1\nip route 10.0.1.0 255.255.255.0 203.0.113.2' }); ok('второй relay выручает', x.t('dhcp', 'A'));
  const P3 = 'ip nat pool P 203.0.113.10 203.0.113.12 netmask 255.255.255.0\nip nat inside source list 1 pool P'; x = s7({ nat: P3 + '\n' }); ok('пул: каждому свой адрес', x.t('natip', 'A', '8.8.8.8', '203.0.113.10') && x.t('natip', 'B', '8.8.8.8', '203.0.113.11') && x.t('ping', 'A', '8.8.8.8')); S.patch(x.net, { _nat: { R1: 2 } }); ok('пул кончился', x.t('ping', 'A', '8.8.8.8') && !x.t('ping', 'B', '8.8.8.8')); x.g('B', 'ping 8.8.8.8'); o = x.g('R1', 'show ip nat statistics'); ok('statistics', /total addresses 3, allocated \d \(\d+%\), misses [1-9]/.test(o), o); ok('translations', /^--- 203\.0\.113\.10 +10\.0\.1\.201 +--- +---$/m.test(x.g('R1', 'show ip nat translations')), x.g('R1', 'show ip nat translations')); x.g('R1', 'conf t; no ip nat inside source list 1 pool P; ip nat inside source list 1 pool P overload; end'); ok('overload лечит', x.t('ping', 'A', '8.8.8.8') && x.t('ping', 'B', '8.8.8.8') && x.copy().t('ping', 'B', '8.8.8.8')); ok('перепутаны inside и outside', !s7({ swap: 1 }).t('ping', 'A', '8.8.8.8'));
  x = s7({ r1: 'ip nat inside source static tcp 10.0.1.80 443 203.0.113.20 443\n' }); ok('проброс порта', x.t('tcp', 'ISP', '203.0.113.20', 443) && !x.t('tcp', 'ISP', '203.0.113.20', 80) && !x.t('ping', 'A', '203.0.113.20'));
}
/* петля маршрутов: traceroute идёт до 30 прыжков и чередует адреса */
{
  const x = mk({ R1: { t: 'r', cfg: I('Gi0/0', '10.0.1.1' + M24) + I('Gi0/1', '10.0.12.1' + M24) + 'ip route 0.0.0.0 0.0.0.0 10.0.12.2' }, R2: { t: 'r', cfg: I('Gi0/1', '10.0.12.2' + M24) + 'ip route 0.0.0.0 0.0.0.0 10.0.12.1' }, A: { t: 'p', pc: { ip: '10.0.1.10', len: 24, gw: '10.0.1.1' } }, M: { t: 'p', os: 'mac', pc: { ip: '10.0.1.11', len: 24, gw: '10.0.1.1' } }, SW: { t: 's' } }, [['A', '', 'SW', 'Fa0/1'], ['M', '', 'SW', 'Fa0/2'], ['R1', 'Gi0/0', 'SW', 'Gi0/1'], ['R1', 'Gi0/1', 'R2', 'Gi0/1']]);
  let o = x.g('A', 'tracert 172.16.0.1'); const H = o.split('\n').filter(l => /^ *\d+ .* ms/.test(l)); ok('tracert по петле', H.length === 30 && /10\.0\.1\.1$/.test(H[0]) && /10\.0\.12\.2$/.test(H[1]) && /10\.0\.12\.1$/.test(H[2]) && /10\.0\.12\.2$/.test(H[29]), o);
  o = x.g('R1', 'traceroute 172.16.0.1'); ok('traceroute на роутере', /^ 30 10\.0\.12\./m.test(o) && !/^ 31/m.test(o), o); ok('macOS идёт до 64', /^64 /m.test(x.g('M', 'traceroute 172.16.0.1')));
}
/* тип сети: прочерк ставит свой порт */
{
  const T = (a, b, ra = 1, rb = 2) => mk({ R1: { t: 'r', cfg: I('Gi0/0', '10.0.12.1' + M24) + a + `\nrouter ospf 1\n router-id ${ra}.0.0.1\n network 10.0.0.0 0.255.255.255 area 0` }, R2: { t: 'r', cfg: I('Gi0/0', '10.0.12.2' + M24) + b + `\nrouter ospf 1\n router-id ${rb}.0.0.1\n network 10.0.0.0 0.255.255.255 area 0` } }, [['R1', 'Gi0/0', 'R2', 'Gi0/0']]), P = ' ip ospf network point-to-point', nb = (x, r) => x.g(r, 'show ip ospf neighbor'), x = T(P, ''), y = T(P, '', 3, 2);
  ok('point-to-point: прочерк', /^2\.0\.0\.1 +0 +FULL\/  -/m.test(nb(x, 'R1')), nb(x, 'R1')); ok('broadcast: сосед BDR', /^1\.0\.0\.1 +1 +FULL\/BDR/m.test(nb(x, 'R2')), nb(x, 'R2')); ok('старший сосед DR, и роль не скачет', /FULL\/DR /.test(nb(y, 'R2')) && (y.net.touch(), /FULL\/DR /.test(nb(y, 'R2'))), nb(y, 'R2'));
}
/* Сброс OSPF требует согласия, в том числе при вставке. */
{
  const x = ring({}), cli = new S.Cli(x.net, 'R1');
  x.g('R1', 'conf t; router ospf 1; router-id 9.9.9.9; end');
  for (const a of ['', 'no', 'yes']) {
    cli.run('clear ip ospf process');
    ok('OSPF ждёт ответа', cli.prompt() === 'Reset ALL OSPF processes? [no]: ' && !x.t('rid', 'R1', '9.9.9.9'));
    cli.run(a);
    ok('OSPF ответ ' + a, !cli.ask && !!x.t('rid', 'R1', '9.9.9.9') === (a === 'yes'));
  }
  const c = new S.Cli(x.net, 'R1'); c.run('clear ipv6 ospf process'); ok('clear ipv6 спрашивает', /OSPF processes\? \[no\]: $/.test(c.prompt())); c.run(''); ok('Enter это no', c.prompt().endsWith('#'));
}
/* ---------- Волна 1 аудита: регрессии ---------- */
{
  /* #1: static route с AD 255 не устанавливается, а с AD 254 работает */
  const x = mk({
    R1: { t: 'r', cfg: I('Gi0/0', '10.0.12.1 255.255.255.252') + 'ip route 0.0.0.0 0.0.0.0 10.0.12.2 255\n' },
    R2: { t: 'r', cfg: I('Gi0/0', '10.0.12.2 255.255.255.252') + I('Loopback0', '8.8.8.8 255.255.255.255') + 'ip route 10.0.12.0 255.255.255.252 10.0.12.1\n' }
  }, [['R1', 'Gi0/0', 'R2', 'Gi0/0']]);
  ok('#1 AD 255 не в таблице и не маршрутизирует', !/\[255\//.test(x.g('R1', 'show ip route')) && !x.t('ping', 'R1', '8.8.8.8'));
  x.g('R1', 'conf t; ip route 0.0.0.0 0.0.0.0 10.0.12.2 254; end');
  ok('#1 AD 254 работает', /\[254\/0\]/.test(x.g('R1', 'show ip route')) && x.t('ping', 'R1', '8.8.8.8'));
  require('../clients/clinic.js');
  const cc = CLIENTS.find(c => c.id === 'clinic'), i8 = cc.tasks.findIndex(t => t.id === 'clinic-8'), t8 = cc.tasks[i8];
  const runC8 = cfg => { const n = S.make(cc, i8); S.fault(n, t8.apply); for (const [d, v] of Object.entries({ ...t8.fix, ...cfg })) { const q = new S.Cli(n, d); q.priv = 1; for (const l of ['conf t', ...v.split('\n'), 'end']) q.run(l.trim()); } return S.checks(cc, i8).every(k => n.test(k)); };
  const dr = Object.entries(t8.fix).find(([, v]) => /ip route 10\.20\.40\.0/.test(v));
  ok('#1 clinic-8 маршрут найден', !!dr);
  if (dr) {
    ok('#1 clinic-8 с AD 255 не засчитывается', !runC8({ [dr[0]]: dr[1].replace(/ip route 10\.20\.40\.0 255\.255\.255\.0 (\S+)/, 'ip route 10.20.40.0 255.255.255.0 $1 255') }));
    ok('#1 clinic-8 с AD 254 засчитывается', runC8({ [dr[0]]: dr[1].replace(/ip route 10\.20\.40\.0 255\.255\.255\.0 (\S+)/, 'ip route 10.20.40.0 255.255.255.0 $1 254') }));
  }
}
{
  /* #5: NAT требует совпадения source IP ответа с dst запроса */
  require('../clients/logist.js');
  const cl = CLIENTS.find(c => c.id === 'logist'), i4 = cl.tasks.findIndex(t => t.id === 'logist-4'), t4 = cl.tasks[i4];
  const n = S.make(cl, i4); S.fault(n, t4.apply);
  for (const [d, v] of Object.entries(t4.fix)) { if (typeof v !== 'string') continue; const q = new S.Cli(n, d); q.priv = 1; for (const l of ['conf t', ...v.split('\n'), 'end']) q.run(l.trim()); }
  ok('#5 logist-4 с эталоном проходит', S.checks(cl, i4).every(k => n.test(k)));
  const r1 = new S.Cli(n, 'R1'); r1.priv = 1; for (const l of ['conf t', 'interface GigabitEthernet0/1', 'no ip nat inside', 'end']) r1.run(l);
  ok('#5 logist-4 без ip nat inside падает', !S.checks(cl, i4).every(k => n.test(k)));
  /* проброс порта TCP 80 -> 8080 работает, несовпадение source port отвергается */
  const pf = mk({
    EXT: { t: 'p', pc: { ip: '203.0.113.10', len: 24, gw: '203.0.113.1' } },
    R1: { t: 'r', cfg: I('Gi0/0', '203.0.113.1' + M24, ' ip nat outside\n') + I('Gi0/1', '10.0.1.1' + M24, ' ip nat inside\n') + 'ip nat inside source static tcp 10.0.1.20 8080 203.0.113.1 80\n' },
    SRV: { t: 'v', pc: { ip: '10.0.1.20', len: 24, gw: '10.0.1.1' } }
  }, [['EXT', '', 'R1', 'Gi0/0'], ['R1', 'Gi0/1', 'SRV', '']], { svc: { SRV: [8080] } });
  ok('#5 static PAT 80->8080 проходит', pf.net.talk('EXT', '203.0.113.1', { proto: 'tcp', port: 80 }).ok);
  pf.g('R1', 'conf t; int gi0/1; no ip nat inside; end');
  ok('#5 static PAT без ip nat inside отвергается', !pf.net.talk('EXT', '203.0.113.1', { proto: 'tcp', port: 80 }).ok);
}
{
  /* #6 & #31: HSRP и VRRP без IP в подсети VIP остаются в Init */
  const x = mk({
    R1: { t: 'r', cfg: 'interface Gi0/0\n standby 1 ip 10.0.1.254\n standby 1 priority 110\n vrrp 1 ip 10.0.1.253\n vrrp 1 priority 110\n' },
    R2: { t: 'r', cfg: I('Gi0/0', '10.0.1.2 255.255.255.0', ' standby 1 ip 10.0.1.254\n vrrp 1 ip 10.0.1.253\n') }
  }, [['R1', 'Gi0/0', 'R2', 'Gi0/0']]);
  ok('#6 HSRP без IP остаётся Init', /Init/.test(x.g('R1', 'show standby brief')) && /Active/.test(x.g('R2', 'show standby brief')));
  ok('#31 VRRP без IP остаётся Init', /Init/.test(x.g('R1', 'show vrrp brief')) && /Master/.test(x.g('R2', 'show vrrp brief')));
  x.g('R1', 'conf t; int gi0/0; ip address 10.0.99.1 255.255.255.0; end');
  ok('#6/#31 HSRP и VRRP с чужой подсетью остаются Init', /Init/.test(x.g('R1', 'show standby brief')) && /Init/.test(x.g('R1', 'show vrrp brief')));
  require('../clients/dc.js');
  const dc = CLIENTS.find(c => c.id === 'dc'), i8 = dc.tasks.findIndex(t => t.id === 'dc-8'), t8 = dc.tasks[i8];
  const strand = dc.wild.find(t => t.id === 'dc-w15'), ringNet = S.make(dc, strand.at);
  S.fault(ringNet, strand.apply);
  const flaps = d => new S.Cli(ringNet, d).run('show logging').split('\n').filter(l => l.includes('MACFLAP'));
  ok('dc-w15: только принимающие порты', flaps('DSW1').length && !flaps('ASW2').some(l => l.includes('Fa0/24')));
  S.patch(ringNet, strand.fix); ok('dc-w15: петля ушла', !flaps('DSW1').length);
  const n = S.make(dc, i8); S.fault(n, t8.apply);
  for (const [d, v] of Object.entries({ ...t8.fix, DSW1: t8.fix.DSW1.replace(/ip address 203\.0\.113\.130 255\.255\.255\.224\n?/, '') })) { if (typeof v !== 'string') continue; const q = new S.Cli(n, d); q.priv = 1; for (const l of ['conf t', ...v.split('\n'), 'end']) q.run(l.trim()); }
  ok('#6 dc-8 без IP на DSW1 Vlan30 падает', !n.test({ c: ['hsrp', 'DSW1', 30] }));
}
{
  /* #23: транзитный ip mtu + IPv4 PMTUD (в том числе за NAT) + adjust-mss + Tunnel/FlexVPN MTU */
  const x = mk({
    PC1: { t: 'p', pc: { ip: '10.0.1.10', len: 24, gw: '10.0.1.1' } },
    R1: { t: 'r', cfg: I('Gi0/0', '10.0.1.1' + M24, ' ip nat inside\n') + I('Gi0/1', '203.0.113.1 255.255.255.252', ' ip nat outside\n') + 'ip nat inside source list 1 interface Gi0/1 overload\naccess-list 1 permit 10.0.1.0 0.0.0.255\nip route 0.0.0.0 0.0.0.0 203.0.113.2\n' },
    R2: { t: 'r', cfg: I('Gi0/0', '203.0.113.2 255.255.255.252', ' ip mtu 1400\n') + I('Gi0/1', '198.51.100.1' + M24, ' ip mtu 1400\n') },
    SRV: { t: 'v', pc: { ip: '198.51.100.10', len: 24, gw: '198.51.100.1' } }
  }, [['PC1', '', 'R1', 'Gi0/0'], ['R1', 'Gi0/1', 'R2', 'Gi0/0'], ['R2', 'Gi0/1', 'SRV', '']], { svc: { SRV: [443] } });
  ok('#23 транзитный ping -f > ip mtu падает', /fragmented but DF set/.test(x.g('PC1', 'ping 198.51.100.10 -l 1450 -f')));
  ok('#23 web за NAT проходит по PMTUD', x.net.web('PC1', '198.51.100.10', 443).ok);
  x.g('R2', 'conf t; int gi0/0; no ip unreachables; end');
  ok('#23 без ICMP unreachable web падает (big)', x.net.web('PC1', '198.51.100.10', 443).st === 'big');
  x.g('R1', 'conf t; int gi0/1; ip tcp adjust-mss 1360; end');
  ok('#23 adjust-mss чинит web', x.net.web('PC1', '198.51.100.10', 443).ok);
  /* tunnel path-mtu-discovery не обходит проверку pharma-6 */
  require('../clients/pharma.js');
  const ph = CLIENTS.find(c => c.id === 'pharma'), i6 = ph.tasks.findIndex(t => t.id === 'pharma-6');
  const np = S.make(ph, i6); S.fault(np, ph.tasks[i6].apply);
  const ap1 = new S.Cli(np, 'AP1'); ap1.priv = 1; for (const l of ['conf t', 'interface Tunnel1', 'tunnel path-mtu-discovery', 'end']) ap1.run(l);
  ok('#23 tunnel path-mtu-discovery не обходит pharma-6', !np.web('K1', '10.10.0.10', 443).ok);
  /* FlexVPN Virtual-Access ip mtu */
  const fv = mk({
    LAP: { t: 'p', pc: { ip: '203.0.113.10', len: 24, gw: '203.0.113.1', vpn: { on: 1, host: '203.0.113.1', user: 'u', pass: 'p' } } },
    R1: { t: 'r', cfg: 'aaa new-model\naaa authentication login VPN local\nusername u secret p\nip local pool VP 10.99.0.10 10.99.0.20\ncrypto ikev2 authorization policy VA\n pool VP\ncrypto ikev2 profile VP\n aaa authentication anyconnect-eap VPN\n aaa authorization group anyconnect-eap list default VA\n virtual-template 1\ncrypto ipsec transform-set TS esp-aes 256 esp-sha-hmac\n mode tunnel\ncrypto ipsec profile VS\n set transform-set TS\n set ikev2-profile VP\n' + I('Loopback0', '10.255.0.1 255.255.255.255') + 'interface Virtual-Template1\n ip unnumbered Loopback0\n ip mtu 1300\n tunnel mode ipsec ipv4\n tunnel protection ipsec profile VS\n' + I('Gi0/0', '203.0.113.1' + M24) + I('Gi0/1', '10.2.0.1' + M24) },
    SRV: { t: 'v', pc: { ip: '10.2.0.10', len: 24, gw: '10.2.0.1' } }
  }, [['LAP', '', 'R1', 'Gi0/0'], ['R1', 'Gi0/1', 'SRV', '']], { svc: { SRV: [443] } });
  ok('#23 FlexVPN ip mtu 1300 режет ping -f и web', /fragmented but DF set/.test(fv.g('LAP', 'ping 10.2.0.10 -l 1450 -f')) && fv.net.web('LAP', '10.2.0.10', 443).st === 'big');
}
{
  /* #28: односторонний IPsec PFS срывает Phase 2 (VTI и crypto map + show crypto) */
  const pol = 'crypto isakmp policy 10\n encr aes 256\n hash sha256\n authentication pre-share\n group 14\ncrypto ipsec transform-set TS esp-aes 256 esp-sha256-hmac\n mode tunnel\n';
  const x = mk({
    R1: { t: 'r', cfg: pol + 'crypto isakmp key S address 10.0.12.2\ncrypto ipsec profile VPN\n set transform-set TS\n set pfs group14\n' + I('Gi0/0', '10.0.12.1 255.255.255.252') + 'interface Tunnel0\n ip address 172.16.0.1 255.255.255.252\n tunnel source Gi0/0\n tunnel destination 10.0.12.2\n tunnel protection ipsec profile VPN\n' },
    R2: { t: 'r', cfg: pol + 'crypto isakmp key S address 10.0.12.1\ncrypto ipsec profile VPN\n set transform-set TS\n' + I('Gi0/0', '10.0.12.2 255.255.255.252') + 'interface Tunnel0\n ip address 172.16.0.2 255.255.255.252\n tunnel source Gi0/0\n tunnel destination 10.0.12.1\n tunnel protection ipsec profile VPN\n' }
  }, [['R1', 'Gi0/0', 'R2', 'Gi0/0']]);
  const s = x.net.tunSa(x.net.iface('R1', 'Tunnel0'), 0);
  ok('#28 односторонний PFS не поднимает Phase 2', !s.p2 && s.pfs === 1 && !x.t('ping', 'R1', '172.16.0.2'));
  x.g('R2', 'conf t; crypto ipsec profile VPN; set pfs group14; end');
  ok('#28 двусторонний PFS поднимает Phase 2', x.net.tunSa(x.net.iface('R1', 'Tunnel0'), 0).p2 && x.t('ping', 'R1', '172.16.0.2'));
  const cm = mk({
    PC1: { t: 'p', pc: { ip: '10.1.0.10', len: 24, gw: '10.1.0.1' } },
    R1: { t: 'r', cfg: pol + 'crypto isakmp key S address 10.0.12.2\nip access-list extended CRY\n permit ip 10.1.0.0 0.0.0.255 10.2.0.0 0.0.0.255\ncrypto map CM 10 ipsec-isakmp\n set peer 10.0.12.2\n set transform-set TS\n set pfs group14\n match address CRY\n' + I('Gi0/0', '10.1.0.1' + M24) + I('Gi0/1', '10.0.12.1 255.255.255.252', ' crypto map CM\n') + 'ip route 10.2.0.0 255.255.255.0 10.0.12.2\n' },
    R2: { t: 'r', cfg: pol + 'crypto isakmp key S address 10.0.12.1\nip access-list extended CRY\n permit ip 10.2.0.0 0.0.0.255 10.1.0.0 0.0.0.255\ncrypto map CM 10 ipsec-isakmp\n set peer 10.0.12.1\n set transform-set TS\n set pfs group14\n match address CRY\n' + I('Gi0/0', '10.0.12.2 255.255.255.252', ' crypto map CM\n') + I('Gi0/1', '10.2.0.1' + M24) + 'ip route 10.1.0.0 255.255.255.0 10.0.12.1\n' },
    PC2: { t: 'p', pc: { ip: '10.2.0.10', len: 24, gw: '10.2.0.1' } }
  }, [['PC1', '', 'R1', 'Gi0/0'], ['R1', 'Gi0/1', 'R2', 'Gi0/0'], ['R2', 'Gi0/1', 'PC2', '']]);
  ok('#28 crypto map с одинаковым PFS показывает UP-ACTIVE', /UP-ACTIVE/.test(cm.g('R1', 'show crypto session')) && !/spi: 0x0/.test(cm.g('R1', 'show crypto ipsec sa')));
  cm.g('R2', 'conf t; crypto map CM 10 ipsec-isakmp; no set pfs; end');
  ok('#28 crypto map с односторонним PFS не UP-ACTIVE', !/UP-ACTIVE/.test(cm.g('R1', 'show crypto session')) && !cm.t('enc', 'R1'));
}
{
  /* #29: строка deny в Crypto Map ACL (и deny перед permit) не проходит как proxy-ID */
  const pol = 'crypto isakmp policy 10\n encr aes\n hash sha\n authentication pre-share\n group 14\ncrypto ipsec transform-set TS esp-aes esp-sha-hmac\n';
  const x = mk({
    PC1: { t: 'p', pc: { ip: '10.1.0.10', len: 24, gw: '10.1.0.1' } },
    R1: { t: 'r', cfg: pol + 'crypto isakmp key S address 10.0.12.2\nip access-list extended CRY\n permit ip 10.1.0.0 0.0.0.255 10.2.0.0 0.0.0.255\ncrypto map CM 10 ipsec-isakmp\n set peer 10.0.12.2\n set transform-set TS\n match address CRY\n' + I('Gi0/0', '10.1.0.1' + M24) + I('Gi0/1', '10.0.12.1 255.255.255.252', ' crypto map CM\n') + 'ip route 10.2.0.0 255.255.255.0 10.0.12.2\n' },
    R2: { t: 'r', cfg: pol + 'crypto isakmp key S address 10.0.12.1\nip access-list extended CRY\n deny ip 10.2.0.0 0.0.0.255 10.1.0.0 0.0.0.255\ncrypto map CM 10 ipsec-isakmp\n set peer 10.0.12.1\n set transform-set TS\n match address CRY\n' + I('Gi0/0', '10.0.12.2 255.255.255.252', ' crypto map CM\n') + I('Gi0/1', '10.2.0.1' + M24) + 'ip route 10.1.0.0 255.255.255.0 10.0.12.1\n' },
    PC2: { t: 'p', pc: { ip: '10.2.0.10', len: 24, gw: '10.2.0.1' } }
  }, [['PC1', '', 'R1', 'Gi0/0'], ['R1', 'Gi0/1', 'R2', 'Gi0/0'], ['R2', 'Gi0/1', 'PC2', '']]);
  ok('#29 deny в crypto ACL отклоняет proxy-ID', !x.t('enc', 'R1') && !x.t('enc', 'R2'));
  x.g('R2', 'conf t; ip access-list extended CRY; permit ip 10.2.0.0 0.0.0.255 10.1.0.0 0.0.0.255; end');
  ok('#29 deny перед permit в crypto ACL всё ещё отклоняет proxy-ID', !x.t('enc', 'R1'));
}
{
  /* #2: несколько независимых OSPF Process ID, save/make ridOld, clear, show isolation */
  const x = mk({
    R1: { t: 'r', cfg: I('Gi0/0', '10.0.12.1 255.255.255.252', ' ip ospf 2 area 0\n') + I('Gi0/1', '10.0.13.1 255.255.255.252', ' ip ospf 1 area 0\n') + 'router ospf 1\n router-id 1.1.1.1\n' },
    R2: { t: 'r', cfg: I('Gi0/0', '10.0.12.2 255.255.255.252', ' ip ospf 5 area 0\n') + I('Loopback0', '10.2.2.2 255.255.255.255', ' ip ospf 5 area 0\n') + 'router ospf 5\n router-id 2.2.2.2\n' },
    R3: { t: 'r', cfg: I('Gi0/0', '10.0.13.2 255.255.255.252', ' ip ospf 1 area 0\n') + I('Loopback0', '10.3.3.3 255.255.255.255', ' ip ospf 1 area 0\n') + 'router ospf 1\n router-id 3.3.3.3\n' }
  }, [['R1', 'Gi0/0', 'R2', 'Gi0/0'], ['R1', 'Gi0/1', 'R3', 'Gi0/0']]);
  const br = x.g('R1', 'show ip ospf interface brief'), db = x.g('R1', 'show ip ospf database'), pr = x.g('R1', 'show ip protocols'), os = x.g('R1', 'show ip ospf'), rs = x.g('R1', 'show ip route summary');
  ok('#2 ip ospf 2 создаёт процесс 2 и показывает PID 2', /Gi0\/0 +2 +0 /.test(br) && /Gi0\/1 +1 +0 /.test(br), br);
  const db2 = db.split('Process ID 2')[1]?.split('Process ID 1')[0] || '';
  ok('#2 database/protocols/ospf/summary разделяют процессы', /Process ID 1/.test(db) && /Process ID 2/.test(db) && /ospf 1/.test(pr) && /ospf 2/.test(pr) && /ospf 1/.test(rs) && /ospf 2/.test(rs) && os.split('Routing Process "ospf 2"')[1] && !/3\.3\.3\.3/.test(db2), db);
  ok('#2 два процесса OSPF не смешивают маршруты', !x.t('ping', 'R2', '10.3.3.3') && !x.t('ping', 'R3', '10.2.2.2') && x.t('ospf', 'R1', 'R2') && x.t('ospf', 'R1', 'R3'));
  ok('#2 clear ip ospf <id> проверяет существующий процесс', /No router process 99/.test(x.g('R1', 'clear ip ospf 99 process')));
  /* save/make сохраняет ridOld отдельно для каждого процесса */
  x.g('R1', 'conf t; router ospf 2; router-id 9.9.9.9; end');
  const y = x.copy();
  ok('#2 save/make сохраняет ridOld только для PID 2', y.net.rid('R1', 4, y.net.sec('R1', 'router ospf 1')) === '1.1.1.1' && y.net.rid('R1', 4, y.net.sec('R1', 'router ospf 2')) !== '9.9.9.9');
  y.g('R1', 'clear ip ospf 2 process; yes');
  ok('#2 clear ip ospf 2 process применяет новый RID', y.net.rid('R1', 4, y.net.sec('R1', 'router ospf 2')) === '9.9.9.9');
  /* удаление и пересоздание router ospf 2 очищает старый ridOld */
  const adj = x.g('R1', 'conf t; no router ospf 2');
  ok('#2 ADJCHG логирует Process 2', /Process 2, Nbr 2\.2\.2\.2 on GigabitEthernet0\/0/.test(adj), adj);
  x.g('R1', 'end');
  x.g('R1', 'conf t; int gi0/0; shutdown; router ospf 2; router-id 8.8.8.8; int gi0/0; no shutdown; end');
  ok('#2 no router ospf 2 сбрасывает ridOld', x.net.rid('R1', 4, x.net.sec('R1', 'router ospf 2')) === '8.8.8.8');
  /* прямое удаление router ospf 2 в памяти без пересоздания не отдаёт интерфейс в PID 1 */
  x.net.d.R1.s = x.net.d.R1.s.filter(s => s.h !== 'router ospf 2'); x.net.touch(); x.net.S;
  ok('#2 без секции router ospf 2 интерфейс не попадает в PID 1', !x.net.oifs.R1.some(i => i.f.n === 'GigabitEthernet0/0'));
}
{
  /* #7: правило магистрали Area 0 в Multi-Area OSPF (маршруты, LSDB, ABR sk) */
  const broken = mk({
    R1: { t: 'r', cfg: I('Gi0/0', '10.0.12.1 255.255.255.252') + I('Loopback0', '10.1.1.1 255.255.255.255') + 'router ospf 1\n network 10.0.12.0 0.0.0.3 area 1\n network 10.1.1.1 0.0.0.0 area 1\n' },
    R2: { t: 'r', cfg: I('Gi0/0', '10.0.12.2 255.255.255.252') + I('Gi0/1', '10.0.23.1 255.255.255.252') + 'router ospf 1\n network 10.0.12.0 0.0.0.3 area 1\n network 10.0.23.0 0.0.0.3 area 2\n' },
    R3: { t: 'r', cfg: I('Gi0/0', '10.0.23.2 255.255.255.252') + I('Loopback0', '10.3.3.3 255.255.255.255') + 'router ospf 1\n network 10.0.23.0 0.0.0.3 area 2\n network 10.3.3.3 0.0.0.0 area 2\n' }
  }, [['R1', 'Gi0/0', 'R2', 'Gi0/0'], ['R2', 'Gi0/1', 'R3', 'Gi0/0']]);
  const bdb = broken.g('R1', 'show ip ospf database');
  ok('#7 межзонные маршруты и LSDB без Area 0 не появляются', broken.t('ospf', 'R1', 'R2') && broken.t('ospf', 'R2', 'R3') && !/10\.3\.3\.3/.test(broken.g('R1', 'show ip route')) && !broken.t('ping', 'R1', '10.3.3.3') && !/Summary Net Link States/.test(bdb), bdb);
  const good = mk({
    R1: { t: 'r', cfg: I('Gi0/0', '10.0.12.1 255.255.255.252') + I('Loopback0', '10.1.1.1 255.255.255.255') + 'router ospf 1\n network 10.0.12.0 0.0.0.3 area 1\n network 10.1.1.1 0.0.0.0 area 1\n' },
    R2: { t: 'r', cfg: I('Gi0/0', '10.0.12.2 255.255.255.252') + I('Gi0/1', '10.0.23.1 255.255.255.252') + 'router ospf 1\n network 10.0.12.0 0.0.0.3 area 1\n network 10.0.23.0 0.0.0.3 area 0\n' },
    R3: { t: 'r', cfg: I('Gi0/0', '10.0.23.2 255.255.255.252') + I('Gi0/1', '10.0.34.1 255.255.255.252') + 'router ospf 1\n network 10.0.23.0 0.0.0.3 area 0\n network 10.0.34.0 0.0.0.3 area 2\n' },
    R4: { t: 'r', cfg: I('Gi0/0', '10.0.34.2 255.255.255.252') + I('Loopback0', '10.4.4.4 255.255.255.255') + 'router ospf 1\n network 10.0.34.0 0.0.0.3 area 2\n network 10.4.4.4 0.0.0.0 area 2\n' }
  }, [['R1', 'Gi0/0', 'R2', 'Gi0/0'], ['R2', 'Gi0/1', 'R3', 'Gi0/0'], ['R3', 'Gi0/1', 'R4', 'Gi0/0']]);
  ok('#7 межзонные маршруты через Area 0 работают как O IA', /O IA +10\.4\.4\.4\/32/.test(good.g('R1', 'show ip route')) && good.t('ping', 'R1', '10.4.4.4'));
  /* ABR не принимает межзонные маршруты через не-backbone зону */
  const disc = mk({
    R1: { t: 'r', cfg: I('Loopback0', '10.1.0.1 255.255.255.255') + I('Gi0/0', '10.0.12.1 255.255.255.252') + 'router ospf 1\n network 10.1.0.1 0.0.0.0 area 0\n network 10.0.12.0 0.0.0.3 area 1\n' },
    R2: { t: 'r', cfg: I('Loopback0', '10.2.0.1 255.255.255.255') + I('Gi0/0', '10.0.12.2 255.255.255.252') + I('Gi0/1', '10.0.23.1 255.255.255.252') + 'router ospf 1\n network 10.2.0.1 0.0.0.0 area 0\n network 10.0.12.0 0.0.0.3 area 1\n network 10.0.23.0 0.0.0.3 area 2\n' },
    R3: { t: 'r', cfg: I('Gi0/0', '10.0.23.2 255.255.255.252') + I('Loopback0', '10.3.3.3 255.255.255.255') + 'router ospf 1\n network 10.0.23.0 0.0.0.3 area 2\n network 10.3.3.3 0.0.0.0 area 2\n' }
  }, [['R1', 'Gi0/0', 'R2', 'Gi0/0'], ['R2', 'Gi0/1', 'R3', 'Gi0/0']]);
  ok('#7 ABR не учит Area 2 через Area 1', !/10\.3\.3\.3/.test(disc.g('R1', 'show ip route')));
}
{
  /* #16: IPv6 ND ACL использует solicited-node multicast dst (RFC 4861) */
  const mk6 = acl => mk({
    R1: { t: 'r', cfg: 'ipv6 unicast-routing\ninterface Gi0/0\n ipv6 address 2001:db8::1/64\n' },
    R2: { t: 'r', cfg: 'ipv6 unicast-routing\nipv6 access-list ND\n ' + acl + '\ninterface Gi0/0\n ipv6 address 2001:db8::2/64\n ipv6 traffic-filter ND in\n' }
  }, [['R1', 'Gi0/0', 'R2', 'Gi0/0']]);
  const good = mk6('permit icmp any ff02::1:ff00:0/104 nd-ns\n permit ipv6 any any');
  const badU = mk6('permit icmp any host 2001:db8::2 nd-ns\n deny icmp any any nd-ns\n permit ipv6 any any');
  ok('#16 IPv6 ND ACL: solicited-node multicast проходит', good.t('ping6', 'R1', '2001:db8::2'));
  ok('#16 IPv6 ND ACL: только unicast nd-ns режет первичное разрешение', !badU.t('ping6', 'R1', '2001:db8::2'));
}
{
  /* #8 & #10: раздельные OSPF/BGP RID и сходимость BGP независимо от порядка устройств */
  const tracked = mk({ R: { t: 'r', cfg: 'ip route 10.2.0.0 255.255.255.0 Null0\nip route 10.2.0.0 255.255.255.128 Null0\ntrack 1 ip route 10.2.0.0 255.255.255.0 reachability' } }, []);
  ok('track sees exact /24 behind /25', tracked.net.S.trkSt('R', 1) === true);
  tracked.g('R','conf t; no ip route 10.2.0.0 255.255.255.0 Null0; end');
  ok('track loses /24 despite /25', tracked.net.S.trkSt('R', 1) === false);
  const b1 = mk({
    R1: { t: 'r', cfg: I('Loopback0', '10.1.1.1 255.255.255.255') + I('Gi0/0', '10.0.12.1 255.255.255.252') + 'router ospf 1\n router-id 9.9.9.9\nrouter bgp 65001\n neighbor 10.0.12.2 remote-as 65002\n network 10.1.1.1 mask 255.255.255.255\n' },
    R2: { t: 'r', cfg: I('Loopback0', '10.2.2.2 255.255.255.255') + I('Gi0/0', '10.0.12.2 255.255.255.252') + 'router bgp 65002\n neighbor 10.0.12.1 remote-as 65001\n' }
  }, [['R1', 'Gi0/0', 'R2', 'Gi0/0']]);
  const summary = b1.g('R1','show ip bgp summary');
  ok('BGP summary', /TblVer +InQ +OutQ/.test(summary) && /00:00:0\d/.test(summary), summary);
  const bgKey = 'R1|10.0.12.2';
  b1.net.rt.sessions[bgKey].since = 1234;
  b1.net.test({ c: ['alt','R1|Gi0/0',['ping','R1','10.0.12.2']] });
  ok('alt preserves BGP session', b1.net.rt.sessions[bgKey].since === 1234);
  b1.g('R1','conf t; int gi0/0; shutdown; end');
  b1.g('R1','conf t; int gi0/0; no shutdown; end');
  ok('real flap resets BGP session', /00:00:0\d/.test(b1.g('R1','show ip bgp summary')));
  ok('#8 OSPF router-id не подменяет BGP RID', /identifier 10\.1\.1\.1/.test(b1.g('R1', 'show ip bgp summary')) && b1.net.rid('R1') === '9.9.9.9' && b1.net.brid('R1') === '10.1.1.1');
  b1.g('R1', 'conf t; router bgp 65001; bgp router-id 7.7.7.7; end');
  ok('#8 bgp router-id обновляет только BGP RID', /identifier 7\.7\.7\.7/.test(b1.g('R1', 'show ip bgp summary')) && /local router ID is 7\.7\.7\.7/.test(b1.g('R1', 'show ip bgp')) && /\(7\.7\.7\.7\)/.test(b1.g('R1', 'show ip bgp 10.1.1.1')) && b1.net.rid('R1') === '9.9.9.9');
  /* цепочка из 8 AS (> 6 итераций) + перестановка порядка устройств */
  const chain = rev => {
    const N = 8, devs = {}, links = [], ids = [...Array(N)].map((_, i) => i + 1);
    if (rev) ids.reverse();
    for (const i of ids) {
      let cfg = I('Loopback0', `10.${i}.${i}.${i} 255.255.255.255`);
      if (i > 1) cfg += I('Gi0/0', `10.0.${i - 1}${i}.2 255.255.255.252`);
      if (i < N) cfg += I('Gi0/1', `10.0.${i}${i + 1}.1 255.255.255.252`);
      cfg += `router bgp ${65000 + i}\n`;
      if (i === 1) cfg += ' network 10.1.1.1 mask 255.255.255.255\n';
      if (i > 1) cfg += ` neighbor 10.0.${i - 1}${i}.1 remote-as ${65000 + i - 1}\n`;
      if (i < N) cfg += ` neighbor 10.0.${i}${i + 1}.2 remote-as ${65000 + i + 1}\n`;
      devs['R' + i] = { t: 'r', cfg };
    }
    for (let i = 1; i < N; i++) links.push(['R' + i, 'Gi0/1', 'R' + (i + 1), 'Gi0/0']);
    return mk(devs, links);
  };
  const ch1 = chain(0), ch2 = chain(1), bgp8 = ch1.g('R8', 'show ip bgp');
  ok('#10 цепочка из 8 AS сходится независимо от порядка', ch1.t('rt', 'R8', '10.1.1.1', 'B') && ch2.t('rt', 'R8', '10.1.1.1', 'B') && /65007 65006 65005 65004 65003 65002 65001 i/.test(bgp8) && bgp8 === ch2.g('R8', 'show ip bgp'), bgp8);
}
{
  /* #30: FlexVPN проверяет transform-set, ikev2 policy/proposal и deny в split-ACL */
  const baseV = (extra = '', split = ' permit 10.2.0.0 0.0.0.255\n', ts = ' set transform-set TS\n') => mk({
    LAP: { t: 'p', pc: { ip: '203.0.113.10', len: 24, gw: '203.0.113.1', vpn: { on: 1, host: '203.0.113.1', user: 'u', pass: 'p' } } },
    R1: { t: 'r', cfg: 'aaa new-model\naaa authentication login VPN local\nusername u secret p\nip local pool VP 10.99.0.10 10.99.0.20\nip access-list standard SPL\n' + split + 'crypto ikev2 authorization policy VA\n pool VP\n route set access-list SPL\ncrypto ikev2 profile VP\n aaa authentication anyconnect-eap VPN\n aaa authorization group anyconnect-eap list default VA\n virtual-template 1\ncrypto ipsec transform-set TS esp-aes 256 esp-sha-hmac\n mode tunnel\n' + extra + 'crypto ipsec profile VS\n' + ts + ' set ikev2-profile VP\n' + I('Loopback0', '10.255.0.1 255.255.255.255') + 'interface Virtual-Template1\n ip unnumbered Loopback0\n tunnel mode ipsec ipv4\n tunnel protection ipsec profile VS\n' + I('Gi0/0', '203.0.113.1' + M24) + I('Gi0/1', '10.2.0.1' + M24) + I('Gi0/2', '10.2.1.1' + M24) },
    SRV: { t: 'v', pc: { ip: '10.2.0.10', len: 24, gw: '10.2.0.1' } },
    NO: { t: 'v', pc: { ip: '10.2.1.10', len: 24, gw: '10.2.1.1' } }
  }, [['LAP', '', 'R1', 'Gi0/0'], ['R1', 'Gi0/1', 'SRV', ''], ['R1', 'Gi0/2', 'NO', '']]);
  ok('#30 FlexVPN без transform-set не поднимается', !baseV('', ' permit 10.2.0.0 0.0.0.255\n', '').t('vpn', 'LAP', 'SRV'));
  ok('#30 FlexVPN с несуществующим transform-set не поднимается', !baseV('', ' permit 10.2.0.0 0.0.0.255\n', ' set transform-set NOPE\n').t('vpn', 'LAP', 'SRV'));
  ok('#30 FlexVPN с пустой/битой ikev2 policy не поднимается', !baseV('crypto ikev2 policy P1\n proposal MISSING\n').t('vpn', 'LAP', 'SRV'));
  const defV = baseV();
  defV.g('R1', 'conf t; no crypto ikev2 proposal default; end');
  ok('#30 no crypto ikev2 proposal default гасит FlexVPN', !defV.t('vpn', 'LAP', 'SRV'));
  defV.g('R1', 'conf t; crypto ikev2 proposal default; end');
  ok('#30 возврат crypto ikev2 proposal default поднимает FlexVPN', defV.t('vpn', 'LAP', 'SRV'));
  defV.g('R1', 'conf t; no crypto ikev2 policy default; end');
  ok('#30 no crypto ikev2 policy default гасит FlexVPN', !defV.t('vpn', 'LAP', 'SRV'));
  const sp = baseV('', ' deny 10.2.1.0 0.0.0.255\n permit 10.2.0.0 0.0.255.255\n');
  ok('#30 deny перед permit в split-ACL исключает подсеть из туннеля', sp.t('vpn', 'LAP', 'SRV') && sp.net.talk('LAP', '10.2.0.10').f.p.src === '10.99.0.10' && sp.net.talk('LAP', '10.2.1.10').f.p.src === '203.0.113.10');
  require('../clients/logist.js');
  const lg = CLIENTS.find(c => c.id === 'logist'), i16 = lg.tasks.findIndex(t => t.id === 'logist-16'), t16 = lg.tasks[i16];
  const n16 = S.make(lg, i16); S.fault(n16, t16.apply); S.patch(n16, t16.fix);
  const c16 = new S.Cli(n16, 'R1'); c16.priv = 1; c16.run('conf t'); c16.run('no crypto ipsec transform-set REMOTE'); c16.run('end');
  ok('#30 logist-16 без transform-set REMOTE падает', !t16.tests.every(t => n16.test(t)));
}
{
  /* #40 / #9: logist-10 (area md5), pharma-17 (priority 110), dc-8 (failover DSW2) */
  require('../clients/logist.js');
  const lg = CLIENTS.find(c => c.id === 'logist'), i10 = lg.tasks.findIndex(t => t.id === 'logist-10'), t10 = lg.tasks[i10];
  const n10 = S.make(lg, i10); S.fault(n10, t10.apply);
  S.patch(n10, { R3: 'interface Gi0/0\n no ip ospf authentication\n no ip ospf message-digest-key 1\n ip ospf message-digest-key 1 md5 TransPort26\ninterface Gi0/2\n ip ospf authentication null\nrouter ospf 1\n area 0 authentication message-digest' });
  ok('#40 logist-10 принимает area 0 authentication message-digest', S.checks(lg, i10).every(t => n10.test(t)), S.checks(lg, i10).filter(t => !n10.test(t)).map(t => t.n).join('; '));
  require('../clients/pharma.js');
  const ph = CLIENTS.find(c => c.id === 'pharma'), i17 = ph.tasks.findIndex(t => t.id === 'pharma-17'), t17 = ph.tasks[i17];
  const d17 = S.make(ph, i17); S.fault(d17, t17.apply); S.patch(d17, { ...t17.fix, HQ: t17.fix.HQ.replace('decrement 20', 'decrement 10') });
  const shop = S.make(ph, 5), cash = () => shop.web('K1', '10.10.0.10');
  ok('pharma-6: сервер теряет ICMP', cash().st === 'big' && cash().r?.why === 'mtu');
  shop.d.SRV.pc.blockFragNeeded = false; shop.touch();
  ok('pharma-6: с ICMP работает PMTUD', cash().ok);
  shop.d.SRV.pc.blockFragNeeded = true; shop.touch(); S.patch(shop, ph.tasks[5].fix);
  ok('pharma-6: MSS помогает при фильтре', cash().ok);
  ok('#40 pharma-17 с decrement 10: при равенстве Backup не отбирает роль', !d17.test(t17.tests[2]) && d17.test(t17.tests[0]));
  require('../clients/dc.js');
  const dc = CLIENTS.find(c => c.id === 'dc'), i8 = dc.tasks.findIndex(t => t.id === 'dc-8'), t8 = dc.tasks[i8];
  const n8 = S.make(dc, i8); S.fault(n8, t8.apply); S.patch(n8, t8.fix);
  ok('#9 dc-8 с эталонным ремонтом проходит', t8.tests.every(t => n8.test(t)));
  const n8b = S.make(dc, i8); S.fault(n8b, t8.apply); S.patch(n8b, { ...t8.fix, DSW2: t8.fix.DSW2.replace(/ standby 30 ip 203\.0\.113\.129\n/, '') });
  ok('#9 dc-8 без standby 30 на DSW2 падает', !t8.tests.every(t => n8b.test(t)));
}
/* 31.12.2026: журнал OSPF и HSRP, полный show standby (Cisco 6154, 13780, 10583) */
{
  const x = ring({ os2: 'router ospf 1\n network 10.0.0.0 0.255.255.255 area 1\n' });
  ok('чужую area пишет только сторона вне area 0', /mismatch area ID, from backbone area must be virtual-link but not found from 10\.0\.12\.1, GigabitEthernet0\/1/.test(x.g('R2', 'show logging')) && !/mismatch area/.test(x.g('R1', 'show logging')));
  const y = ring(); const o = y.g('R2', 'conf t; int gi0/1; ip ospf hello-interval 5'); ok('ADJCHG называет причину', /FULL to DOWN, Neighbor Down: Dead timer expired/.test(o), o);
  ok('сосед тоже записал потерю', /FULL to DOWN, Neighbor Down: Dead timer expired/.test(y.g('R1', 'show logging'))); ok('свой порт выключен', /Interface down or detached/.test(y.g('R1', 'conf t; int gi0/2; shutdown')));
  const h = mk({ R1: { t: 'r', cfg: I('Gi0/0', '10.0.1.1' + M24, ' standby 1 ip 10.0.1.254\n standby 1 priority 110\n standby 1 track 1 decrement 20\n') + 'track 1 interface Gi0/1 line-protocol\n' + I('Gi0/1', '10.0.2.1' + M24, ' shutdown\n') },
    R2: { t: 'r', cfg: I('Gi0/0', '10.0.1.2' + M24, ' standby 1 ip 10.0.1.254\n') }, R3: { t: 'r', cfg: I('Gi0/1', '10.0.2.2' + M24) }, SW: { t: 's', cfg: '' } }, [['R1', 'Gi0/0', 'SW', 'Gi0/1'], ['R2', 'Gi0/0', 'SW', 'Gi0/2'], ['R1', 'Gi0/1', 'R3', 'Gi0/1']]);
  h.g('R2', 'conf t; int gi0/0; standby 1 preempt; end'); const s = h.g('R1', 'show standby');
  ok('show standby: MAC, таймеры, приоритет и track', /Active virtual MAC address is 0000\.0c07\.ac01\n {4}Local virtual MAC address is 0000\.0c07\.ac01 \(v1 default\)\n {2}Hello time 3 sec, hold time 10 sec/.test(s) && /Priority 90 \(configured 110\)\n {4}Track object 1 state Down decrement 20/.test(s) && /Active router is 10\.0\.1\.2, priority 100 \(expires in/.test(s), s);
  const z = h.g('R2', 'conf t; int gi0/0; shutdown; end; show logging'); ok('HSRP Init в журнале', /Grp 1 state Active -> Init/.test(z) && !/Init[\s\S]*Speak/.test(z), z); ok('порт выключен: Init', /State is Init \(interface down\)/.test(h.g('R2', 'show standby')));
}
console.log(bad ? 'ошибок ' + bad : 'всё сошлось'); process.exit(bad ? 1 : 0);

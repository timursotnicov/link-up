/* Клиент 5. Хостинг: STP, HSRP, EtherChannel, OSPF, iBGP/eBGP со своим публичным префиксом */
(G => {
const MGMT = (id, n) => `hostname ${id}
ip domain-name cedar.local
username noc privilege 15 secret 9 $9$Kdr7sVw2qLm0aX
interface Loopback0
 ip address 10.255.0.${n} 255.255.255.255
ip access-list standard MGMT
 permit 10.99.0.0 0.0.0.255
line vty 0 4
 access-class MGMT in
 login local
 transport input ssh`;
const VL = `vlan 10
 name SITES
vlan 20
 name SHOP
vlan 99
 name MGMT`;
const trunk = (p, d, v) => `interface ${p}
 description ${d}
 switchport trunk allowed vlan ${v}
 switchport mode trunk`;
const svi = (v, ip, mask, vip, pr) => `interface Vlan${v}
 ip address ${ip} ${mask}
 standby ${v} ip ${vip}
 standby ${v} priority ${pr}`;
const dsw = (k, lo, up, upip, pr) => `${MGMT('DSW' + k, lo)}
ip routing
${VL}
interface Port-channel1
 description DSW${3 - k}
 switchport trunk encapsulation dot1q
 switchport trunk allowed vlan 10,20,99
 switchport mode trunk
interface GigabitEthernet0/1
 description DSW${3 - k} Po1
 switchport trunk encapsulation dot1q
 switchport trunk allowed vlan 10,20,99
 switchport mode trunk
 channel-group 1 mode active
interface GigabitEthernet0/2
 description DSW${3 - k} Po1
 switchport trunk encapsulation dot1q
 switchport trunk allowed vlan 10,20,99
 switchport mode trunk
 channel-group 1 mode active
${trunk('GigabitEthernet0/3', 'ASW1', '10,20,99')}
${trunk('GigabitEthernet0/4', 'ASW2', '10,99')}
interface GigabitEthernet0/24
 description ${up}
 no switchport
 ip address ${upip} 255.255.255.252
${svi(10, '203.0.113.' + (k + 1), '255.255.255.192', '203.0.113.1', pr)}
${svi(20, '203.0.113.' + (k + 65), '255.255.255.192', '203.0.113.65', pr)}
${svi(99, '10.99.0.' + (k + 1), '255.255.255.0', '10.99.0.1', pr)}
router ospf 1
 router-id 10.255.0.${lo}
 passive-interface default
 no passive-interface GigabitEthernet0/24
 no passive-interface Vlan99
 network 10.0.0.0 0.255.255.255 area 0
 network 203.0.113.0 0.0.0.255 area 0`;
const EDGE = () => `ip access-list extended EDGE-IN
 deny ip 203.0.113.0 0.0.0.255 any
 permit tcp any 203.0.113.0 0.0.0.255 eq www
 permit tcp any 203.0.113.0 0.0.0.255 eq 443
 permit tcp any 203.0.113.0 0.0.0.255 established
 permit udp any eq domain 203.0.113.0 0.0.0.255
 permit icmp any any
 deny ip any any log
interface GigabitEthernet0/1
 ip access-group EDGE-IN in`;
const EFIX = (peer, me) => `ip access-list extended EDGE-IN
 61 permit tcp host ${peer} host ${me} eq bgp
 62 permit tcp host ${peer} eq bgp host ${me}`;
const pc = (ip, gw, len) => ({ ip, len, gw, dns: '8.8.8.8' });

/* на чужом коммутаторе задали самый сильный приоритет: корень должен остаться у ядра 1, магазин не должен этого заметить */
const rival = n => { const g = n.d.SHOPSW.g, old = [...g]; g.push('spanning-tree vlan 20 priority 0'); g.splice(0, g.length, ...g.filter(l => !/^spanning-tree vlan 1-4094/.test(l))); n.dirty = 1; try { n.S; return n.stp(20, 'DSW1').root === 'DSW1' && n.test({ c: ['tcp', 'SHOP', '203.0.113.75', 5432] }); } finally { g.splice(0, g.length, ...old); n.dirty = 1; n.S; } };
/* запрос от a до b идёт через соседние узлы x и y, и ответ возвращается */
const hop = (n, a, b, x, y) => { const r = n.talk(a, b, { proto: 'tcp', port: 443 }), p = r.ok ? r.f.path : [], i = p.indexOf(x); return i >= 0 && p[i + 1] === y; };
/* сервер входа: жив или в ремонте. Проверки смотрят оба случая, в каком бы состоянии он ни был сейчас */
const TAC = { ip: '10.99.0.20', tac: { cl: { '10.255.0.1': 'Rack-key-7', '10.255.0.2': 'Rack-key-7' }, users: { avi: { pw: 'Night-owl-31', priv: 15 }, josh: { pw: 'Manual-page-1', priv: 15 } } } }, SICK = { ip: '192.168.1.20', tac: 0 };
const tac = (n, x, f) => { const d = n.d.TAC, was = d.pc; try { d.pc = { ...was, ...x }; n.touch(); return f(n); } finally { d.pc = was; n.touch(); } };
const enter = (u, p, ...R) => n => R.every(r => n.test({ c: ['login', 'NOC', r, u, p, 'ssh', 15] })), out = (u, p, ...R) => n => R.every(r => n.test({ c: ['nologin', 'NOC', r, u, p, 'ssh'] }));
const VTY = `username noc privilege 15 secret Envelope-44
tacacs server CEDAR
 address ipv4 10.99.0.20
 key Rack-key-7
ip tacacs source-interface Loopback0
aaa new-model
aaa authentication login default group tacacs+ local
aaa authentication login REMOTE group tacacs+
aaa authorization exec default group tacacs+ local
line vty 0 4
 login authentication REMOTE`;
/* время в строке журнала: сдвиг от UTC в минутах, null: метки времени нет или это время работы */
const UP3 = (n, c) => n.test({ c: ['alt', c === 1 ? NO1 : NO1.replace(/DSW1/g, 'DSW2'), ['ping', c === 1 ? 'R2' : 'R1', '10.99.0.13']] });
const FOUR = ['R1', 'R2', 'DSW1', 'DSW2'], CLK = 'service timestamps log datetime msec\nntp source Loopback0\nntp server 10.99.0.20', zone = (n, d) => { const g = n.d[d].g; if (g.some(l => /^no service timestamps log/.test(l))) return null; const l = n.gl(d, /^service timestamps log (.+)$/)?.[1] || 'datetime msec'; return /^uptime/.test(l) ? null : /localtime/.test(l) ? n.tz(d).m : 0; };
/* ядро 1 выключили из розетки: все его линии погасли */
const NO1 = ['Gi0/1', 'Gi0/2', 'Gi0/3', 'Gi0/4', 'Gi0/8', 'Gi0/24'].map(i => 'DSW1|' + i).join(',');
/* входной фильтр сети сайтов: без строки для hello ядра не слышат друг друга */
const SITEF = 'ip access-list extended SITES-IN\n permit tcp 203.0.113.0 0.0.0.63 any\n permit udp 203.0.113.0 0.0.0.63 any eq domain\n permit icmp 203.0.113.0 0.0.0.63 any\ninterface Vlan10\n ip access-group SITES-IN in', HELLO = 'ip access-list extended SITES-IN\n permit udp 203.0.113.0 0.0.0.63 host 224.0.0.2 eq 1985';
(G.CLIENTS ||= []).push({
  id: 'dc', order: 5, name: 'Хостинг «Сидар»', field: 'дата-центр', lvl: 3,
  about: 'Небольшой дата-центр со своей публичной сетью. Два ядра, два пограничных роутера, серверы клиентов и телефон, который ночью звонит сам.',
  who: { n: 'Ави', r: 'начальник ночной смены' },
  done: 'Ядро держит отказ любого узла, интернет приходит от двух провайдеров, чужие маршруты через «Сидар» не текут. Ави впервые за год проспал всю ночь.',
  net: {
    macs: { ASW2: 47620, SHOPSW: 2849 },
    svc: { '203.0.113.10': [80, 443, 3306], '203.0.113.70': [80, 443], '203.0.113.75': [5432], '203.0.113.140': [80, 443], '192.0.2.161': [443], '8.8.8.8': [53] },
    dns: { '8.8.8.8': { 'site.example': '203.0.113.10', 'shop.example': '203.0.113.70', 'pay.example': '192.0.2.161', 'tickets.example': '203.0.113.140' } },
    dev: {
      USER: { t: 'p', x: 18, y: 4, label: 'Зонд в интернете', pc: pc('198.51.100.70', '198.51.100.65', 26) },
      ISP1: { t: 'r', x: 18, y: 22, label: 'Меридиан', lock: 1, cfg: `hostname MERIDIAN
interface GigabitEthernet0/0
 ip address 198.51.100.65 255.255.255.192
interface GigabitEthernet0/1
 ip address 198.51.100.1 255.255.255.252
interface GigabitEthernet0/2
 ip address 198.51.100.9 255.255.255.252
interface Loopback8
 ip address 8.8.8.8 255.255.255.255
ip route 0.0.0.0 0.0.0.0 Null0
router bgp 64500
 neighbor 198.51.100.2 remote-as 64496
 neighbor 198.51.100.10 remote-as 64505
 network 0.0.0.0 mask 0.0.0.0
 network 8.8.8.8 mask 255.255.255.255
 network 198.51.100.64 mask 255.255.255.192` },
      ISP2: { t: 'r', x: 50, y: 22, label: 'Блувейв', lock: 1, at: 11, cfg: `hostname BLUEWAVE
interface GigabitEthernet0/1
 ip address 192.0.2.1 255.255.255.252
interface GigabitEthernet0/2
 ip address 198.51.100.10 255.255.255.252
ip route 0.0.0.0 0.0.0.0 Null0
router bgp 64505
 neighbor 198.51.100.9 remote-as 64510
 neighbor 192.0.2.2 remote-as 64496
 network 0.0.0.0 mask 0.0.0.0` },
      PAY: { t: 'r', x: 82, y: 22, label: 'Платёжный шлюз', lock: 1, cfg: `hostname PAYGW
interface GigabitEthernet0/1
 ip address 192.0.2.129 255.255.255.252
interface Loopback0
 ip address 192.0.2.161 255.255.255.224
router bgp 64507
 neighbor 192.0.2.130 remote-as 64496
 network 192.0.2.160 mask 255.255.255.224` },
      R1: { t: 'r', x: 18, y: 41, label: 'Граница 1', rsa: 1, cfg: `${MGMT('R1', 1)}
interface GigabitEthernet0/0
 description DSW1
 ip address 10.0.1.1 255.255.255.252
interface GigabitEthernet0/1
 description MERIDIAN
 ip address 198.51.100.2 255.255.255.252
interface GigabitEthernet0/2
 description R2
 ip address 10.0.12.1 255.255.255.252
router ospf 1
 router-id 10.255.0.1
 network 10.0.0.0 0.255.255.255 area 0
 default-information originate
router bgp 64496
 bgp router-id 10.255.0.1
 neighbor 10.255.0.2 remote-as 64496
 neighbor 10.255.0.2 description R2
 neighbor 10.255.0.2 update-source Loopback0
 neighbor 10.255.0.2 next-hop-self
 neighbor 198.51.100.1 remote-as 64500
 neighbor 198.51.100.1 description MERIDIAN
 neighbor 198.51.100.1 prefix-list OUR-NET out
 network 203.0.113.0 mask 255.255.255.0
ip prefix-list OUR-NET seq 5 permit 203.0.113.0/24
ip route 203.0.113.0 255.255.255.0 Null0` },
      R2: { t: 'r', x: 82, y: 41, label: 'Граница 2', rsa: 1, cfg: `${MGMT('R2', 2)}
interface GigabitEthernet0/0
 description DSW2
 ip address 10.0.2.1 255.255.255.252
interface GigabitEthernet0/1
 description reserved
 ip address 192.0.2.2 255.255.255.252
interface GigabitEthernet0/2
 description R1
 ip address 10.0.12.2 255.255.255.252
interface GigabitEthernet0/3
 description PAYGW
 ip address 192.0.2.130 255.255.255.252
router ospf 1
 router-id 10.255.0.2
 network 10.0.0.0 0.255.255.255 area 0
router bgp 64496
 bgp router-id 10.255.0.2
 neighbor 10.255.0.1 remote-as 64496
 neighbor 10.255.0.1 description R1
 neighbor 10.255.0.1 update-source Loopback0
 neighbor 10.255.0.1 next-hop-self
 neighbor 192.0.2.129 remote-as 64507
 neighbor 192.0.2.129 description PAYGW
 neighbor 192.0.2.129 prefix-list OUR-NET out
ip prefix-list OUR-NET seq 5 permit 203.0.113.0/24` },
      DSW1: { t: 'm', x: 18, y: 60, label: 'Ядро 1', rsa: 1, cfg: dsw(1, 11, 'R1', '10.0.1.2', 110) },
      DSW2: { t: 'm', x: 82, y: 60, label: 'Ядро 2', rsa: 1, ports: ['Gi0/6'], cfg: dsw(2, 12, 'R2', '10.0.2.2', 100) + `
interface GigabitEthernet0/5
 description shop-db
 switchport mode access
 switchport access vlan 20
 spanning-tree portfast` },
      ASW1: { t: 's', x: 38, y: 76, label: 'Стойка 1', ports: ['Fa0/4'], cfg: `hostname ASW1
${VL}
interface FastEthernet0/1
 description site
 switchport mode access
 switchport access vlan 10
 spanning-tree portfast
interface FastEthernet0/2
 description shop
 switchport mode access
 switchport access vlan 20
 spanning-tree portfast
interface FastEthernet0/3
 switchport mode access
${trunk('GigabitEthernet0/1', 'DSW1', '10,20,99')}
${trunk('GigabitEthernet0/2', 'DSW2', '10,20,99')}
interface Vlan99
 ip address 10.99.0.11 255.255.255.0
ip default-gateway 10.99.0.1` },
      ASW2: { t: 's', upt: '1 day, 3 hours', x: 62, y: 76, label: 'Стойка 2', cfg: `hostname ASW2
vlan 10
 name SITES
vlan 99
 name MGMT
interface FastEthernet0/1
 description noc
 switchport mode access
 switchport access vlan 99
 spanning-tree portfast
${trunk('FastEthernet0/23', 'DSW1', '10,99')}
${trunk('FastEthernet0/24', 'DSW2', '10,99')}
interface Vlan99
 ip address 10.99.0.12 255.255.255.0
ip default-gateway 10.99.0.1` },
      SITE: { t: 'v', x: 10, y: 94, label: 'Сайт', pc: pc('203.0.113.10', '203.0.113.1', 26) },
      SHOP: { t: 'v', x: 30, y: 94, label: 'Магазин', pc: pc('203.0.113.70', '203.0.113.65', 26) },
      TICKET: { t: 'v', x: 50, y: 94, label: 'Билеты', at: 7, pc: pc('203.0.113.140', '203.0.113.129', 27) },
      NOC: { t: 'p', x: 71, y: 94, label: 'Пульт смены', pc: pc('10.99.0.50', '10.99.0.1', 24) },
      SHOPDB: { t: 'v', x: 94, y: 94, label: 'База магазина', pc: pc('203.0.113.75', '203.0.113.65', 26) },
      ASW3: { t: 's', x: 100, y: 76, label: 'Стойка 3', at: 19, ports: ['Fa0/1'], cfg: 'hostname ASW3' },
      OOB: { t: 'r', x: 78, y: 76, label: 'Вход', at: 15, cfg: 'hostname OOB' },
      SHOPSW: { t: 's', x: 8, y: 76, label: 'Их стойка', at: 13, lock: 1, upt: '9 minutes', cfg: `hostname SHOP-RACK
vlan 20
 name SHOP
interface GigabitEthernet0/1
 description hosting
 switchport mode access
 switchport access vlan 20
interface Vlan20
 ip address 203.0.113.77 255.255.255.192
ip default-gateway 203.0.113.65` },
      TAC: { t: 'v', x: 50, y: 50, label: 'TACACS+', at: 17, lock: 1, pc: { len: 24, gw: '10.99.0.1', dns: '', ...TAC } },
    },
    links: [['DSW1', 'Gi0/8', 'ASW3', 'Gi0/1', 19], ['DSW2', 'Gi0/8', 'ASW3', 'Gi0/2', 19], ['OOB', 'Gi0/0', 'ASW2', 'Fa0/2', 15], ['USER', '', 'ISP1', 'Gi0/0'], ['ISP1', 'Gi0/1', 'R1', 'Gi0/1'], ['ISP1', 'Gi0/2', 'ISP2', 'Gi0/2', 11], ['ISP2', 'Gi0/1', 'R2', 'Gi0/1', 11], ['PAY', 'Gi0/1', 'R2', 'Gi0/3'],
      ['R1', 'Gi0/2', 'R2', 'Gi0/2'], ['R1', 'Gi0/0', 'DSW1', 'Gi0/24'], ['R2', 'Gi0/0', 'DSW2', 'Gi0/24'], ['DSW1', 'Gi0/1', 'DSW2', 'Gi0/1'], ['DSW1', 'Gi0/2', 'DSW2', 'Gi0/2'],
      ['DSW1', 'Gi0/3', 'ASW1', 'Gi0/1'], ['DSW2', 'Gi0/3', 'ASW1', 'Gi0/2'], ['DSW1', 'Gi0/4', 'ASW2', 'Fa0/23'], ['DSW2', 'Gi0/4', 'ASW2', 'Fa0/24'],
      ['SITE', '', 'ASW1', 'Fa0/1'], ['SHOP', '', 'ASW1', 'Fa0/2'], ['TICKET', '', 'ASW1', 'Fa0/3'], ['NOC', '', 'ASW2', 'Fa0/1'], ['SHOPDB', '', 'DSW2', 'Gi0/5'], ['ASW1', 'Fa0/4', 'SHOPSW', 'Gi0/1', 13], ['TAC', '', 'DSW2', 'Gi0/7', 17]],
  },
  tasks: [
    { id: 'dc-1', kind: 'fault', lvl: 2, topic: 'STP', title: 'Коммутатор со склада',
      ticket: 'Доброй ночи, Ави, смена. Вчера днём стажёр Джош поставил во вторую стойку коммутатор со склада, ему лет двенадцать. Ничего не упало. Но с вечера обмен между ядрами еле ползёт, графики на прямом канале между ними почти на нуле, зато порты в сторону второй стойки забиты под сотню мегабит. Серверы в той стойке столько не качают.',
      apply: {}, fix: { DSW1: 'spanning-tree vlan 10,20,99 priority 4096', DSW2: 'spanning-tree vlan 10,20,99 priority 8192' },
      tests: [{ n: 'Трафик сайтов между ядрами идёт прямым каналом', c: ['stp', 'DSW1', 10] }, { n: 'Трафик магазина между ядрами идёт прямым каналом', c: ['stp', 'DSW1', 20] }, { n: 'Трафик управления идёт прямым каналом', c: ['stp', 'DSW1', 99] },
        { n: 'Сайт открывается из интернета', c: ['web', 'USER', 'site.example'] }, { n: 'Магазин открывается из интернета', c: ['web', 'USER', 'shop.example'] }, { n: 'Магазин принимает оплату', c: ['web', 'SHOP', 'pay.example'] }, { n: 'Магазин работает со своей базой', c: ['tcp', 'SHOP', '203.0.113.75', 5432] }],
      hints: ['Прямой канал поднят и пуст. Кто решил, что ходить по нему нельзя?', 'show spanning-tree vlan 10 на DSW1 и DSW2. Кто корень и какой порт стоит в Altn BLK?', 'Корнем должно быть ядро. DSW1: spanning-tree vlan 10,20,99 priority 4096. DSW2: то же с priority 8192, чтобы он стал запасным.'],
      why: 'Приоритет STP никто не настраивал, у всех стояло 32768. При равенстве корнем становится коммутатор с меньшим MAC, а у старого железа он обычно меньше. Корень оказался в стойке, и прямой канал между ядрами заблокировался как лишний.',
      life: 'Корень STP всегда назначают руками, и он совпадает с основным узлом HSRP. Иначе топологию сети выбирает самый старый коммутатор. На портах доступа к этому добавляют root guard или BPDU guard.',
      reply: 'Прямой канал снова широкий, вторая стойка дышит. Джош отнёс ветерана на склад и подписал на нём год рождения.',
      next: 'В первом ядре посвистывает блок питания. Новый я уже заказал.' },
    { id: 'dc-2', kind: 'fault', lvl: 2, topic: 'HSRP', title: 'После замены блока питания',
      ticket: 'В первом ядре меняли блок питания, оно полчаса лежало. Переключилось красиво, никто не заметил. А теперь ядро 1 уже час как в строю, но весь трафик серверов по-прежнему идёт через второе. По регламенту второе должно отдыхать. Вручную я его гасить не стану, клиенты живые.',
      apply: { _rt: { '10|203.0.113.1': 'DSW2', '20|203.0.113.65': 'DSW2', '99|10.99.0.1': 'DSW2' } }, fix: { DSW1: 'interface Vlan10\n standby 10 preempt\ninterface Vlan20\n standby 20 preempt\ninterface Vlan99\n standby 99 preempt' },
      tests: [{ n: 'Сайты обслуживает ядро 1', c: ['hsrp', 'DSW1', 10] }, { n: 'Магазин обслуживает ядро 1', c: ['hsrp', 'DSW1', 20] }, { n: 'Управление обслуживает ядро 1', c: ['hsrp', 'DSW1', 99] }, { n: 'После следующей аварии ядро 1 вернётся само', c: ['has', 'DSW1', 'interface Vlan10', '^standby 10 preempt'] }, { n: 'И в сетях магазина и управления ядро 1 вернётся само', c: ['pre', 'DSW1', [20, 99]] }, { n: 'Ядро 2 стоит в запасе во всех сетях', c: ['stb', 'DSW2', [10, 20, 99]] }],
      hints: ['Серверы ходят на виртуальный шлюз. Кто сейчас на него отвечает и почему не уступает?', 'show standby brief на DSW1. Приоритет 110 против 100, но состояние Standby. Обрати внимание на колонку P.', 'На DSW1 в каждом Vlan: standby 10 preempt, standby 20 preempt, standby 99 preempt.'],
      why: 'Больший приоритет в HSRP решает только на выборах. Если активный узел уже есть, вернувшийся сосед с приоритетом 110 ждёт его падения. Отбирать роль ему разрешает команда preempt.',
      life: 'Забытый preempt обнаруживают через месяцы, когда трафик давно ходит через запасной узел. На живых сетях к нему добавляют preempt delay, чтобы ядро не хватало роль раньше, чем поднимется маршрутизация.',
      reply: 'Ядро 1 при деле. Выдернул его ещё раз, для проверки: роль вернулась сама, я только чай успел налить.' },
    { id: 'dc-3', kind: 'fault', lvl: 2, topic: 'EtherChannel', title: 'Бэкап не влезает в ночь',
      ticket: 'Ночью менял во втором ядре модуль SFP. Порт с новым модулем капризничал, пришлось сбросить его и настроить заново. Лампочки горят, всё зелёное. Но копирование между ядрами теперь заканчивается в девять утра, а раньше укладывалось до четырёх. Копируют сразу двадцать серверов. Второй провод между ними как будто для красоты.',
      apply: { DSW2: 'interface GigabitEthernet0/2\n no channel-group' }, fix: { DSW2: 'interface GigabitEthernet0/2\n channel-group 1 mode active' },
      tests: [{ n: 'Между ядрами работают оба провода', c: ['po', 'DSW1', '*', 2] }],
      hints: ['Проводов два, а скорость одного. Они должны работать как один канал. Проверь, оба ли в него входят.', 'show etherchannel summary на DSW1 и DSW2. На DSW1 у Gi0/2 буква s. А есть ли этот порт в списке на DSW2? show logging на DSW1 говорит, чего не хватает.', 'На DSW2: interface Gi0/2, затем channel-group 1 mode active.'],
      why: 'Порт Gi0/2 на DSW2 после замены модуля сбросили и настроили заново, а строку channel-group забыли. DSW1 не получает от него LACP и держит свой конец в suspended, хотя линк физически поднят и лампочка зелёная.',
      life: 'Агрегат с одним живым участником не роняет сеть, поэтому об этом узнают по медленному бэкапу. LACP раскладывает по проводам целые потоки: одному серверу второй провод скорости не добавит, а двадцати добавит. show etherchannel summary стоит смотреть после любых работ с модулями, и буквы P должны быть у всех портов.',
      reply: 'Бэкап закончился в 3:50. Оба провода работают, красоту отменили.',
      next: 'Джош читает в перерыве какую-то статью и кивает. Мне это не нравится.',
      say: 'Копия между ядрами закончилась в 9:10, норма четыре. На обоих проводах лампочки горят. На прошлой неделе обновляли ядро 2, и тогда я ничего не заметил, а сейчас пришло двадцать писем от двадцати серверов.' },
    { id: 'dc-4', kind: 'fault', lvl: 3, topic: 'HSRP и транки', title: 'Магазин потерял базу',
      ticket: 'Джош прочитал статью про порядок в сети и навёл его на втором ядре. Сайты работают, пульт работает. А магазин открывается и показывает «нет связи с базой», и оплата не идёт. Причём сама база жива, я подходил к ней с монитором. Магазин Джош не трогал, он вообще в другой стойке.',
      apply: { DSW2: 'interface Port-channel1\n switchport trunk allowed vlan 10,99\ninterface GigabitEthernet0/3\n switchport trunk allowed vlan 10,99' },
      fix: { DSW2: 'interface Port-channel1\n switchport trunk allowed vlan add 20\ninterface GigabitEthernet0/3\n switchport trunk allowed vlan add 20' },
      tests: [{ n: 'Магазин снова видит базу', c: ['ping', 'SHOP', '203.0.113.75'] }, { n: 'База магазина достаёт до платёжного шлюза', c: ['tcp', 'SHOPDB', '192.0.2.161', 443] }, { n: 'Сеть магазина проходит и вниз от ядра 2, в стойку', c: ['vl', 'DSW2', 'Gi0/3', 20] }],
      hints: ['Магазин и база сидят в одном VLAN, но на разных ядрах. Как VLAN 20 попадает с одного на другое?', 'show standby brief на обоих ядрах: в группе 20 Active сразу двое, соседа не видит никто. Значит, их Hello не доходят. Дальше show interfaces trunk на DSW2.', 'На DSW2 верни VLAN 20: interface Po1 и interface Gi0/3, в обоих switchport trunk allowed vlan add 20.'],
      why: 'VLAN 20 сняли со всех транков второго ядра. Он распался на два острова с одинаковыми адресами: на одном магазин, на другом база. Ядра перестали слышать Hello друг друга, и каждое объявило себя активным шлюзом.',
      life: 'Два Active в одной группе HSRP почти никогда не означают проблему самого HSRP. Это разрыв L2 между соседями: VLAN не создан или срезан на транке. Обрезать VLAN на транках правильно, но сначала узнай, кто в них живёт.',
      reply: 'Магазин видит базу, платежи пошли. Статьи Джош теперь читает вслух, и только при мне.',
      say: 'Магазин открывается и пишет «нет связи с базой», оплата стоит. Сайт и пульт в порядке. База жива, я сходил и поздоровался. На втором ядре освобождали место под новых клиентов, но клиентов пока ноль.' },
    { id: 'dc-5', kind: 'fault', lvl: 3, topic: 'BGP', title: 'Маршрут в никуда',
      ticket: 'Красная тревога: снаружи не открывается ничего, ни сайт, ни магазин. Каналы подняты, внутри всё пингуется, Меридиан говорит, что сессия с нами жива и претензий нет. Перед этим Джош чистил конфиг первого пограничного роутера от мусора. Джош сидит в коридоре и ни с кем не разговаривает.',
      apply: { R1: 'no ip route 203.0.113.0 255.255.255.0 Null0' }, fix: { R1: 'ip route 203.0.113.0 255.255.255.0 Null0' },
      tests: [{ n: 'Сайт снова виден из интернета', c: ['tcp', 'USER', '203.0.113.10', 443] }],
      hints: ['Сессия жива, а гости не доходят. Знает ли интернет, что 203.0.113.0/24 живёт у вас?', 'На R1: show ip bgp. Своего префикса в таблице нет, хотя network в конфиге на месте. Сравни с show ip route: есть ли там ровно 203.0.113.0/24?', 'Верни на R1: ip route 203.0.113.0 255.255.255.0 Null0.'],
      why: 'Команда network в BGP объявляет сеть, только если в таблице маршрутизации есть точно такая же: тот же адрес и та же маска. Из OSPF приходят куски /26, а маршрут на весь /24 давала строка в Null0. Её приняли за мусор.',
      life: 'Маршрут в Null0 для своего блока стоит на каждом пограничном роутере. Он держит анонс, даже когда внутри что-то моргает, а реальные пакеты уходят по более точным маршрутам и в Null0 не попадают.',
      reply: 'Снаружи всё открылось. Джош вышел из коридора и повесил над столом листок: «Null0 это не мусор».',
      next: 'Начальство читает мой отчёт за ту ночь. Вопросов пока два, оба начинаются с «почему».',
      say: 'Снаружи не открывается ничего. Внутри всё отвечает, сессия с Меридианом поднята, они нас видят и желают удачи. Первую границу ночью меняли по гарантии, новая стоит, гудит, настройки в ней из распечатки.' },
    { id: 'dc-6', kind: 'fault', lvl: 2, topic: 'SSH и ACL', title: 'Пульт не пускают',
      ticket: 'После истории с Null0 начальство велело закрутить доступ к железу. Закрутили. Теперь с пульта смены я не могу зайти по SSH ни на один пограничный роутер: Connection refused. Пинг есть. Тебе хорошо, ты на консоли, а мне что делать ночью? Только не открывай вход всем подряд, у нас полный зал чужих серверов.',
      apply: { R1: 'no ip access-list standard MGMT\nip access-list standard MGMT\n permit 10.99.0.0 0.0.0.15', R2: 'no ip access-list standard MGMT\nip access-list standard MGMT\n permit 10.99.0.0 0.0.0.15' },
      fix: { R1: 'ip access-list standard MGMT\n no 10\n permit 10.99.0.0 0.0.0.255', R2: 'ip access-list standard MGMT\n no 10\n permit 10.99.0.0 0.0.0.255' },
      tests: [{ n: 'С пульта можно зайти на границу 1', c: ['tcp', 'NOC', '10.255.0.1', 22] }, { n: 'С пульта можно зайти на границу 2', c: ['tcp', 'NOC', '10.255.0.2', 22] }, { n: 'С сервера клиента на роутер не войти', x: 'С сервера клиента можно войти на роутер, а не должно быть', c: ['deny', 'SITE', '10.255.0.1', 22] }, { n: 'С сервера клиента на второй роутер не войти', x: 'С сервера клиента можно войти на второй роутер, а не должно быть', c: ['deny', 'SHOP', '10.255.0.2', 22] }, { n: 'Telnet на границах закрыт', x: 'На границу можно войти по Telnet, а не должно быть', f: n => ['10.255.0.1', '10.255.0.2'].every(ip => n.test({ c: ['deny', 'NOC', ip, 23] })) }, { n: 'Из интернета на границу не войти', x: 'Из интернета можно войти на границу, а не должно быть', c: ['deny', 'USER', '198.51.100.2', 22] }],
      hints: ['Refused приходит быстро: роутер запрос получил и отказал сам. Кто решает, кого пускать на vty?', 'show running-config, раздел line vty, и show access-lists. Адрес пульта 10.99.0.50. Попадает ли он в разрешённый диапазон?', 'Маска 0.0.0.15 покрывает только .0-.15. В ip access-list standard MGMT на R1 и R2: no 10, затем permit 10.99.0.0 0.0.0.255.'],
      why: 'В access-class стоит список MGMT с обратной маской 0.0.0.15, в него попадают адреса от .0 до .15. Пульт с адресом .50 оказался за бортом, и роутер отклоняет сессию сразу.',
      life: 'Работы с доступом к самому себе делают так: одну сессию оставить открытой, во второй проверить вход, и только потом write memory. Полезен и reload in 10: ошибся, подожди, и роутер вернётся к старому конфигу.',
      reply: 'С пульта захожу на обе границы, с клиентского сервера не захожу. Проверил дважды, второй раз для удовольствия.',
      say: 'С пульта меня не пускает ни одна граница: Connection refused, хором. Пинг есть. До консоли идти через весь зал, а там плюс шестнадцать. Всем подряд вход не открывай.' },
    { id: 'dc-7', kind: 'fault', lvl: 3, topic: 'OSPF', title: 'Резерв, которого нет',
      ticket: 'Сервисы работают, клиенты молчат. А мониторинг с ночи ругается: ядро 1 и граница 1 не соседи, трафик серверов делает крюк через второе ядро. Линк поднят, пинг между ними проходит. Ночью готовили порты под репликацию хранилищ, по списку. Список, кажется, писал я.',
      apply: { DSW1: 'interface GigabitEthernet0/24\n mtu 9198' }, fix: { DSW1: 'interface GigabitEthernet0/24\n no mtu' },
      tests: [{ n: 'Ядро 1 выходит наружу своей дорогой', c: ['ospf', 'DSW1', 'R1'] }, { n: 'Ядро 2 выходит наружу своей дорогой', c: ['ospf', 'DSW2', 'R2'] }],
      hints: ['Hello маленькие и проходят. Посмотри, на каком шаге соседство останавливается.', 'show ip ospf neighbor на DSW1: EXCHANGE и дальше ни шагу, а на R1 EXSTART. На этом шаге соседи сравнивают размер пакета. show interfaces Gi0/24 на DSW1 и Gi0/0 на R1, строка MTU.', 'Верни стандартный размер: на DSW1 interface Gi0/24, no mtu. Подойдёт и mtu 9198 на R1 Gi0/0, если линк должен носить большие кадры.'],
      why: 'На Gi0/24 ядра 1 поставили mtu 9198, а роутер остался на 1500. В пакете DBD OSPF передаёт MTU интерфейса, и сторона с меньшим значением отбрасывает чужие DBD. Поэтому R1 с меньшим MTU висит в EXSTART, ядро 1 в EXCHANGE, и соседство периодически сбрасывается.',
      life: 'Соседство в EXSTART или EXCHANGE при живом пинге почти всегда упирается в MTU. ip ospf mtu-ignore спрячет симптом, но большие пакеты на таком линке всё равно потеряются. Лучше выровнять MTU.',
      reply: 'Ядро 1 и граница 1 снова соседи. В том списке нашёл свой почерк, исправил молча.',
      next: 'Звонили, спрашивали, сколько человек в минуту мы выдержим. Назвали число. Я попросил повторить.',
      say: 'Мониторинг жёлтый: ядро 1 и граница 1 опять чужие. Пинг между ними ходит, линк зелёный, а серверы ездят наружу через второе ядро. Хранилища зато копируются быстро, впервые за месяц.' },
    { id: 'dc-8', kind: 'build', lvl: 3, topic: 'VLAN и HSRP', title: 'Билетный сервис',
      ticket: 'Новый клиент, продаёт билеты на концерты, завтра старт продаж. Сервер стоит в первой стойке, порт Fa0/3, адрес уже прописан: 203.0.113.140/27, шлюз 203.0.113.129. VLAN 30. Шлюз на двух ядрах, как у всех: ядро 1 основное, .130 и .131 их собственные адреса. И чтобы упавшее ядро вернулось само, второй раз я на это не попадусь.',
      apply: {}, fix: {
        ASW1: 'vlan 30\n name TICKETS\ninterface FastEthernet0/3\n switchport access vlan 30\n spanning-tree portfast\ninterface GigabitEthernet0/1\n switchport trunk allowed vlan add 30\ninterface GigabitEthernet0/2\n switchport trunk allowed vlan add 30',
        DSW1: 'vlan 30\n name TICKETS\ninterface GigabitEthernet0/3\n switchport trunk allowed vlan add 30\ninterface Port-channel1\n switchport trunk allowed vlan add 30\ninterface Vlan30\n ip address 203.0.113.130 255.255.255.224\n standby 30 ip 203.0.113.129\n standby 30 priority 110\n standby 30 preempt\nspanning-tree vlan 30 priority 4096',
        DSW2: 'vlan 30\n name TICKETS\ninterface GigabitEthernet0/3\n switchport trunk allowed vlan add 30\ninterface Port-channel1\n switchport trunk allowed vlan add 30\ninterface Vlan30\n ip address 203.0.113.131 255.255.255.224\n standby 30 ip 203.0.113.129\n standby 30 priority 100\nspanning-tree vlan 30 priority 8192' },
      tests: [{ n: 'Билеты открываются из интернета', c: ['web', 'USER', 'tickets.example'] }, { n: 'Билеты обслуживает ядро 1', c: ['hsrp', 'DSW1', 30] }, { n: 'Ядро 2 готово подхватить билеты', f: n => { n.S; const cut = Object.keys(n.peer).filter(k => k.startsWith('DSW1|')).join(','); return n.hsrp.some(h => h.dev === 'DSW2' && h.g === '30' && h.st === 'Standby') && n.test({ c: ['alt', cut, ['hsrp', 'DSW2', 30]] }) && n.test({ c: ['alt', cut, ['web', 'USER', 'tickets.example']] }); } }, { n: 'Ядро 1 после аварии вернётся само', c: ['has', 'DSW1', 'interface Vlan30', '^standby 30 preempt'] }, { n: 'Прямой канал между ядрами несёт и билеты', c: ['stp', 'DSW1', 30] }, { n: 'Ядра видят друг друга в новой сети', c: ['ping', 'DSW1', '203.0.113.131'] }],
      hints: ['Снизу вверх: VLAN на трёх коммутаторах, порт сервера, транки, интерфейсы Vlan30, HSRP. И корень STP для нового VLAN, ты уже знаешь, чем это кончается.', 'VLAN 30 нужен на Po1 и на транках в стойку 1 с обеих сторон, везде allowed vlan add 30. OSPF сеть подхватит сам: 203.0.113.0/24 уже объявлена на ядрах.', 'DSW1 Vlan30: ip address 203.0.113.130 255.255.255.224, standby 30 ip 203.0.113.129, priority 110, preempt. DSW2: адрес .131, standby 30 ip 203.0.113.129. На DSW1 spanning-tree vlan 30 priority 4096.'],
      why: 'Каждая прошлая авария теперь пункт в списке: корень STP на ядре, preempt, VLAN на всех транках. Наружу новую сеть отдельно объявлять не нужно, она часть /24, которую уже знает интернет.',
      life: 'Подключение VLAN клиента в дата-центре делают десятки раз в год, поэтому его держат шаблоном. Проверка в конце одна и та же: show standby brief, show interfaces trunk, show spanning-tree vlan.',
      reply: 'Продажи открылись в десять, в 10:04 кончился первый ряд. Сервер даже не вспотел.' },
    { id: 'dc-9', kind: 'fault', lvl: 3, topic: 'BGP', title: 'Оплата не проходит',
      ticket: 'Билеты продаются, магазин открывается, а оплатить нельзя нигде: платёжный шлюз недоступен. Канал к ним отдельный, приходит на вторую границу, и их дежурный говорит, что видит нас. С самой границы 2 их адрес пингуется, а с серверов нет. Днём подрядчик делал «ревизию BGP».',
      apply: { R2: 'router bgp 64496\n no neighbor 10.255.0.1 next-hop-self' }, fix: { R2: 'router bgp 64496\n neighbor 10.255.0.1 next-hop-self' },
      tests: [{ n: 'Магазин снова принимает оплату', c: ['tcp', 'SHOP', '192.0.2.161', 443] }, { n: 'Билеты принимают оплату', c: ['web', 'TICKET', 'pay.example'] }],
      hints: ['Граница 2 дорогу знает, серверы ходят через границу 1. Что знает она?', 'На R1: show ip bgp. Сеть 192.0.2.160/27 на месте, next hop 192.0.2.129. А как R1 пойдёт к самому 192.0.2.129? Набери show ip route 192.0.2.129, потом traceroute 192.0.2.161.', 'На R2: router bgp 64496, neighbor 10.255.0.1 next-hop-self.'],
      why: 'iBGP передаёт соседу маршрут, не меняя next hop: там остаётся 192.0.2.129, адрес на стыке R2 с платёжным шлюзом. R1 этой сети не знает и ищет next hop через маршрут по умолчанию. Пакеты уходят к Меридиану, и там их выбрасывают.',
      life: 'Маршрут есть в таблице, а трафика нет: проверь, куда ведёт его next hop. Без маршрута по умолчанию было бы нагляднее, IOS написал бы inaccessible и не поставил бы значок >. Лечат либо next-hop-self на границе, либо добавлением стыковых сетей в OSPF. Первое чище.',
      reply: 'Оплата идёт, двести двенадцать заказов из очереди списались за минуту. Подрядчик говорит, что ревизию ещё не закончил.',
      next: 'От Меридиана пришло длинное письмо. Я переслал его директору, директор переслала мне.',
      say: 'Платить нельзя ни за билеты, ни в магазине. С границы 2 платёжный шлюз пингуется, с серверов нет. Их дежурный видит нас, я вижу его, а денег не видит никто.' },
    { id: 'dc-10', kind: 'fault', lvl: 2, topic: 'BGP', title: 'Меридиан сменил вывеску',
      ticket: 'Интернет пропал целиком в 02:10. Меридиан ночью проводил работы, их купила компания побольше, и они «объединяли сети». На почте лежит письмо от них недельной давности, на английском, семь страниц, никто не читал. Дозвониться не могу, музыка играет. Кабель горит, шлюз их пингуется.',
      apply: { ISP1: 'no router bgp 64500\nrouter bgp 64510\n neighbor 198.51.100.2 remote-as 64496\n neighbor 198.51.100.10 remote-as 64505\n network 0.0.0.0 mask 0.0.0.0\n network 8.8.8.8 mask 255.255.255.255\n network 198.51.100.64 mask 255.255.255.192' },
      fix: { R1: 'router bgp 64496\n neighbor 198.51.100.1 remote-as 64510' },
      tests: [{ n: 'Сессия с Меридианом поднята', c: ['bgp', 'R1', 'ISP1'] }, { n: 'Серверы видят интернет', c: ['ping', 'SITE', '8.8.8.8'] }, { n: 'Меридиан получает от нас только нашу сеть', c: ['leak', 'R1', 'ISP1', '203.0.113.0/24'] }],
      hints: ['Связь с роутером Меридиана есть, а разговора нет. На чём он обрывается?', 'На R1: show ip bgp summary, show logging и show ip bgp neighbors. В логе NOTIFICATION 2/2, peer in wrong AS. Последние байты сообщения это номер их новой AS в шестнадцатеричном виде.', 'FBFE это 64510. На R1: router bgp 64496, neighbor 198.51.100.1 remote-as 64510.'],
      why: 'После слияния Меридиан переехал в AS 64510, а у вас в neighbor записана 64500. При открытии сессии номер AS из OPEN сверяется с настроенным, и при расхождении роутер закрывает соединение с кодом 2/2.',
      life: 'При слияниях провайдеры часто дают переходный период через local-as, чтобы клиенты меняли номер постепенно. Но письмо об этом приходит на ящик, который никто не читает. Заведи общий адрес для уведомлений.',
      reply: 'Интернет вернулся в 03:05. Письмо я всё-таки прочёл: то самое было на шестой странице.' },
    { id: 'dc-11', kind: 'fault', lvl: 3, topic: 'BGP', title: 'Две границы не разговаривают',
      ticket: 'Опять оплата. Дежавю, но нет: next-hop-self на месте, я сам проверил, учусь у тебя. Подрядчик вернулся закончить ревизию и «причесал описание соседей» на обеих границах. Между собой границы пингуются, сайты открываются, а платёжный шлюз с серверов недоступен.',
      apply: { R1: 'router bgp 64496\n no neighbor 10.255.0.2 update-source Loopback0', R2: 'router bgp 64496\n no neighbor 10.255.0.1 update-source Loopback0' },
      fix: { R1: 'router bgp 64496\n neighbor 10.255.0.2 update-source Loopback0', R2: 'router bgp 64496\n neighbor 10.255.0.1 update-source Loopback0' },
      tests: [{ n: 'Границы обмениваются маршрутами', c: ['bgp', 'R1', 'R2'] }, { n: 'Магазин и билеты принимают оплату', c: ['tcp', 'TICKET', '192.0.2.161', 443] }],
      hints: ['В прошлый раз маршрут на первой границе был, но негодный. А сейчас он там есть?', 'show ip bgp summary на R1: сосед 10.255.0.2 не поднимается. С какого адреса R1 к нему приходит и какой адрес ждёт R2? Посмотри раздел router bgp в show running-config на обеих.', 'На R1: neighbor 10.255.0.2 update-source Loopback0. На R2: neighbor 10.255.0.1 update-source Loopback0.'],
      why: 'Без update-source роутер открывает TCP с адреса ближайшего интерфейса, здесь 10.0.12.1. R2 ждёт соседа 10.255.0.1 и чужого отклоняет. Хватило бы команды на одной стороне, но убрали с обеих.',
      life: 'iBGP строят между Loopback, чтобы сессия пережила падение любого линка. Плата за это одна строка update-source, и её теряют при каждом копировании соседей.',
      reply: 'Границы меняются маршрутами, оплата идёт. Подрядчику закрыли доступ и открыли дверь.',
      next: 'Директор после той ночи с Меридианом рисует на салфетках. На каждой вторая труба.',
      say: 'Оплата встала в 00:40. Границы пингуют друг друга, а маршрутами не меняются. Сайты живы. Next-hop-self на месте, это я теперь смотрю первым делом, спросонья.' },
    { id: 'dc-12', kind: 'build', lvl: 3, topic: 'BGP', title: 'Второй провайдер',
      ticket: 'После ночи с Меридианом директор подписала договор с «Блувейвом» за один день. Кабель уже в границе 2, порт Gi0/1, адрес 192.0.2.2/30 прописан. Их сторона 192.0.2.1, AS 64505, дадут нам маршрут по умолчанию. Наша сеть должна уходить к ним и без участия первой границы. И отдельная просьба от Блувейва: никаких чужих маршрутов, фильтр как к Меридиану, OUR-NET.',
      apply: {}, fix: { R2: 'ip route 203.0.113.0 255.255.255.0 Null0\nrouter bgp 64496\n neighbor 192.0.2.1 remote-as 64505\n neighbor 192.0.2.1 description BLUEWAVE\n neighbor 192.0.2.1 prefix-list OUR-NET out\n network 203.0.113.0 mask 255.255.255.0\nrouter ospf 1\n default-information originate' },
      tests: [{ n: 'Сессия с Блувейвом поднята', c: ['bgp', 'R2', 'ISP2'] }, { n: 'Граница 2 объявляет нашу сеть сама', c: ['has', 'R2', 'router bgp 64496', '^network 203\\.0\\.113\\.0( mask 255\\.255\\.255\\.0)?$'] }, { n: 'Граница 2 держит нашу сеть у себя в таблице', c: ['has', 'R2', '', '^ip route 203\\.0\\.113\\.0 255\\.255\\.255\\.0 Null0'] }, { n: 'Чужие маршруты через нас не утекают к Блувейву', c: ['leak', 'R2', 'ISP2', '203.0.113.0/24'] }, { n: 'Без Меридиана серверы уйдут через Блувейв', c: ['has', 'R2', 'router ospf 1', '^default-information originate'] }],
      hints: ['Почти всё есть на R1. Сравни там router bgp, prefix-list, ip route и router ospf с тем, что на R2.', 'Четыре вещи: сосед с фильтром, network для своего /24, маршрут в Null0 под него и default-information originate в OSPF. Null0 ты уже один раз возвращал.', 'R2: ip route 203.0.113.0 255.255.255.0 Null0. В router bgp 64496: neighbor 192.0.2.1 remote-as 64505, neighbor 192.0.2.1 prefix-list OUR-NET out, network 203.0.113.0 mask 255.255.255.0. В router ospf 1: default-information originate.'],
      why: 'Без фильтра граница 2 отдала бы Блувейву маршруты Меридиана и платёжного шлюза, и «Сидар» стал бы транзитом для чужого трафика. А без своего network и Null0 анонс зависел бы от первой границы, и резерв умер бы вместе с ней.',
      life: 'Утечка маршрутов от клиента с двумя провайдерами регулярно роняет куски настоящего интернета. Исходящий фильтр «только своё» ставят до того, как поднимут сессию.',
      reply: 'Выдернули Меридиана на минуту, сайт не моргнул. Директор повесила ту салфетку в рамку.' },
    { id: 'dc-13', kind: 'fault', lvl: 3, topic: 'BGP и ACL', title: 'Три минуты тишины',
      ticket: 'Вечером на сайт пошла атака, лезли прямо в базу на 3306. Мы с Джошем поставили на обе границы одинаковый входной фильтр: веб можно, остальное нельзя. Проверили, всё открывается, пожали руки. Через три минуты пропал интернет. Оба провайдера разом! Фильтр без базы наружу нужен, атака ещё идёт.',
      apply: { R1: EDGE(), R2: EDGE() }, fix: { R1: EFIX('198.51.100.1', '198.51.100.2'), R2: EFIX('192.0.2.1', '192.0.2.2') },
      tests: [{ n: 'Меридиан снова с нами', c: ['bgp', 'R1', 'ISP1'] }, { n: 'Блувейв снова с нами', c: ['bgp', 'R2', 'ISP2'] }, { n: 'База сайта закрыта от интернета', x: 'База сайта открыта в интернет, а должна быть закрыта', c: ['deny', 'USER', '203.0.113.10', 3306] }, { n: 'Фильтр стоит на границе 1', c: ['has', 'R1', 'interface GigabitEthernet0/1', '^ip access-group \\S+ in$'] }, { n: 'Фильтр стоит на границе 2', c: ['has', 'R2', 'interface GigabitEthernet0/1', '^ip access-group \\S+ in$'] }, { n: 'База магазина закрыта от интернета', x: 'База магазина открыта в интернет, а должна быть закрыта', c: ['deny', 'USER', '203.0.113.75', 5432] }],
      hints: ['Почему не сразу, а через три минуты? Что в BGP длится ровно 180 секунд?', 'show ip bgp summary: оба внешних соседа не поднимаются. show logging: hold time expired, а рядом строки о пакетах с порта 179, которые режет EDGE-IN.', 'Разреши BGP выше последнего deny. На R1 в EDGE-IN: 61 permit tcp host 198.51.100.1 host 198.51.100.2 eq bgp и 62 permit tcp host 198.51.100.1 eq bgp host 198.51.100.2. На R2 так же для 192.0.2.1 и 192.0.2.2.'],
      why: 'Фильтр пропускает трафик к серверам, но не к самим роутерам. Keepalive от провайдеров на tcp 179 попали под последний deny, через 180 секунд истёк hold time, сессии закрылись, а вместе с ними ушли и маршруты.',
      life: 'Любой ACL на границе начинай со строк для самого роутера: BGP с соседом, ICMP, управление. И не расходись сразу после работ: ошибки с BGP всплывают через три минуты, а с ARP могут и через четыре часа.',
      reply: 'Оба провайдера держатся второй час. База снаружи молчит, атакующие, кажется, обиделись.',
      next: '«Магазин» берёт у нас ещё одну стойку. Со своим админом, очень самостоятельным.' },
    { id: 'dc-14', kind: 'fault', lvl: 3, topic: 'STP', title: 'Чужой коммутатор командует',
      ticket: '«Магазин» вырос и взял у нас ещё одну стойку, со своим коммутатором и своим админом. В час дня мы включили их в первую стойку, порт Fa0/4. Всё работает. Но свой коммутатор они настраивают и перезагружают, и каждый раз сам магазин вместе с базой замирает на полминуты, хотя его кабели никто не трогал. Уже четыре раза. И на графиках трафик магазина между ядрами опять идёт в обход, я такое уже видел, когда Джош притащил коммутатор со склада. Я им позвонил, говорят: «Наша железка, наши настройки», и по договору они правы. Стойка должна работать, но командовать нашей сетью их коммутатор не должен, что бы на нём ни набрали.',
      apply: { SHOPSW: 'spanning-tree vlan 1-4094 priority 4096', ASW1: 'interface Fa0/4\n description shop rack\n switchport mode access\n switchport access vlan 20\n no shutdown' }, fix: { DSW1: 'spanning-tree vlan 20 priority 0', ASW1: 'interface Fa0/4\n spanning-tree guard root' },
      tests: [{ n: 'Новая стойка на связи с магазином', c: ['ping', 'SHOP', '203.0.113.77'] }, { n: 'Что бы ни набрали в чужой стойке, путь магазина не меняется', f: rival }],
      hints: ['Каждая перезагрузка чужого коммутатора заставляет твою сеть заново выбирать пути. Посмотри show spanning-tree vlan 20 на DSW1: чей адрес в строке Root ID и какой у него приоритет?', 'У них 4096, столько же бывает и у ядра, а MAC меньше. Нужны две вещи: ядро 1 должно выигрывать честно, а порт к чужой стойке не должен верить чужому корню. BPDU Guard здесь не годится: он просто погасит стойку.', 'DSW1: spanning-tree vlan 20 priority 0. ASW1: interface Fa0/4, spanning-tree guard root. Проверь show spanning-tree vlan 20 и show spanning-tree inconsistentports: сейчас там должно быть пусто.'],
      why: 'Коммутатор магазина пришёл с приоритетом 4096 и меньшим MAC и выиграл выборы корня в VLAN 20. Теперь дерево строится от чужой стойки, прямой канал между ядрами для этой VLAN закрыт, а каждая перезагрузка корня запускает новые выборы. С приоритетом 0 ядро 1 выигрывает сейчас, а Root Guard на Fa0/4 нужен на будущее: если там снова захотят стать корнем, порт закроется в root-inconsistent и сам откроется, когда они передумают. Пострадает только их стойка.',
      life: 'Root Guard ставят там, где кончается твоя власть: в сторону клиента, арендатора, соседнего отдела. BPDU Guard ставят там, где коммутатора не должно быть совсем. На стыке с чужими часто идут ещё дальше: отдают им маршрутизируемый порт, и тогда общего STP нет вообще. Перезагрузка корня заметнее всего в PVST+, в Rapid PVST+ пауза обычно короче.',
      reply: 'Они перезагрузились ещё дважды, я смотрел на графики: ни одной ямки. Чай сегодня допил горячим.' },
    { id: 'dc-15', kind: 'fault', lvl: 2, topic: 'OSPF', title: 'Короткая дорога пустует',
      ticket: 'Ничего не лежит, поэтому я пишу спокойно. В ночь на вторник на линии между ядром 1 и границей 1 меняли патч-корд. Джош сделал всё по инструкции: сначала увёл с неё трафик, чтобы никто не заметил, потом позвал подрядчика. Никто и не заметил. Кабель новый, ошибок ноль, соседство стоит. Но на графике эта линия уже четвёртый день ровная, как пульс у выключенного сервера. Всё ходит через второе ядро и вторую границу, и вечером канал между ядрами забит на девяносто процентов. Если сейчас упадёт ядро 2, запаса у меня нет, а в пятницу распродажа у «Магазина».',
      apply: { DSW1: 'interface GigabitEthernet0/24\n ip ospf cost 1000', R1: 'interface GigabitEthernet0/0\n ip ospf cost 1000' }, fix: { DSW1: 'interface GigabitEthernet0/24\n no ip ospf cost', R1: 'interface GigabitEthernet0/0\n no ip ospf cost' },
      tests: [{ n: 'Сайт отправляет ответы прямо из ядра 1 в границу 1', f: n => hop(n, 'SITE', '192.0.2.161', 'DSW1', 'R1') }, { n: 'Запросы из интернета идут из границы 1 прямо в ядро 1', f: n => hop(n, 'USER', '203.0.113.10', 'R1', 'DSW1') }, { n: 'Второе ядро по-прежнему в запасе и знает свою дорогу наружу', f: n => n.test({ c: ['ospf', 'DSW2', 'R2'] }) && n.look('DSW2', '10.255.0.2')?.ifn === 'GigabitEthernet0/24' }],
      hints: ['Соседи на месте, линия чистая, а OSPF её обходит. Он выбирает не короткую дорогу, а дешёвую. Кто назначает цену?', 'Набери на DSW1 show ip ospf interface brief, колонка Cost. Потом то же на R1: у каждой стороны цена своя, она считается на выходе.', 'На DSW1: interface Gi0/24, no ip ospf cost. На R1: interface Gi0/0, no ip ospf cost. Проверь show ip route ospf на обоих.'],
      why: 'Чтобы увести трафик, линии на время работ подняли цену до 1000, с обеих сторон, и не вернули. OSPF складывает стоимость выходных интерфейсов по пути, и дорога через второе ядро стоит 3 против 1000. Цена у каждого конца своя: на DSW1 она решает, как уходят ответы, на R1 как приходят запросы. Поправишь одну сторону, и трафик пойдёт в одну сторону прямо, в другую в обход. Поднимать цену остальным линиям тоже можно, но тогда странных чисел станет три. И остаться без запаса Ави боялся зря: дорогая линия не выключена, при отказе ядра 2 OSPF сразу пошёл бы по ней. Плохо то, что она пустует, пока соседняя забита.',
      life: 'Приём правильный: перед работами трафик уводят ценой, а не выдёргивают кабель, тогда не рвётся ни одна сессия. Ошибка в том, что возврат не записали в план работ отдельным шагом. Полезно знать и про цену по умолчанию: 100 Мбит/с делят на скорость порта, и у гигабита, и у десятки выходит 1. Поэтому в сети с быстрыми линиями на всех роутерах ставят auto-cost reference-bandwidth побольше, и обязательно одинаковый.',
      reply: 'Линия ожила, между ядрами осталось двенадцать процентов. Джош дописал в инструкцию пункт девять: «Верни как было». Восемь пунктов до него работали безупречно.',
      next: 'Купил кое-что на случай, если мы снова сами себя закроем. Коробочка маленькая, гонору на целую стойку.',
      say: 'Линия между ядром 1 и границей 1 живая и пустая. Сосед стоит, ошибок нет, а на графике ноль. Через второе ядро зато пробка, девяносто процентов. В выходные линию мерили прибором, и она всем понравилась.' },
    { id: 'dc-16', kind: 'build', lvl: 3, topic: 'OSPF: DR и BDR', title: 'Маленький роутер с амбициями',
      ticket: 'Помнишь, как мы сами себя отрезали фильтром? Я купил аварийный вход: маленький роутер с мобильным модемом, чтобы попасть внутрь, когда лежит всё остальное. Он стоит в стойке 2, пустой. Воткнут в ASW2, порт Fa0/2, это сеть управления, VLAN 99. Нужно: Gi0/0 адрес 10.99.0.5/24, Loopback0 10.255.0.5/32, OSPF процесс 1, зона 0, router-id как у Loopback0. И одно условие. На прошлой работе такой же малыш выиграл в сегменте выборы и стал главным, а раз в неделю он сам себя обновлял и перезагружался. Весело было всем. Поэтому в VLAN 99 главным должно быть ядро 1, запасным ядро 2, а этот пусть не станет ни тем, ни другим. Никогда, даже если оба ядра выключат.',
      apply: {}, fix: { ASW2: 'interface Fa0/2\n description OOB\n switchport mode access\n switchport access vlan 99', OOB: 'interface Loopback0\n ip address 10.255.0.5 255.255.255.255\ninterface Gi0/0\n description MGMT\n ip address 10.99.0.5 255.255.255.0\n ip ospf priority 0\n no shutdown\nrouter ospf 1\n router-id 10.255.0.5\n network 10.0.0.0 0.255.255.255 area 0', DSW1: 'interface Vlan99\n ip ospf priority 200', DSW2: 'interface Vlan99\n ip ospf priority 100\ndo clear ip ospf process' },
      tests: [{ n: 'Аварийный вход обменивается маршрутами с ядром 1', c: ['ospf', 'OOB', 'DSW1'] }, { n: 'Аварийный вход обменивается маршрутами с ядром 2', c: ['ospf', 'OOB', 'DSW2'] }, { n: 'С пульта отвечает 10.255.0.5', c: ['ping', 'NOC', '10.255.0.5'] }, { n: 'Главное в сети управления ядро 1', x: 'Ядро 1 сейчас не DR в VLAN 99', c: ['dr', 'DSW1', 'Vlan99', 'DR'] }, { n: 'Запасное в сети управления ядро 2', x: 'Ядро 2 сейчас не BDR в VLAN 99', c: ['dr', 'DSW2', 'Vlan99', 'BDR'] }, { n: 'Аварийный вход в выборах не участвует', x: 'Аварийный вход всё ещё может стать главным, если ядра выключат', c: ['has', 'OOB', 'interface GigabitEthernet0/0', '^ip ospf priority 0$'] }],
      hints: ['Сначала связь: порт на ASW2, адреса на OOB, пинг до 10.99.0.2 и 10.99.0.3. Потом OSPF. И только потом смотри, кто главный: show ip ospf neighbor и show ip ospf interface Vlan99.', 'Роли решает ip ospf priority на интерфейсе: у кого больше, тот DR, ноль не участвует совсем. На OOB Gi0/0 поставь 0, на DSW1 Vlan99 больше, чем на DSW2.', 'Приоритеты верные, а главный прежний? В OSPF роль не отбирают. На DSW2 набери clear ip ospf process и ответь yes: он уйдёт, ядро 1 станет DR, а ядро 2 вернётся запасным.'],
      why: 'Пока приоритеты у всех 1, выборы решает больший router-id, и главным было ядро 2. Приоритет 0 на OOB значит, что он не кандидат вообще. На ядрах 200 и 100 расставляют роли, но действуют они только на следующих выборах: действующий DR остаётся, даже если пришёл кто-то с большим числом. Поэтому нужен сброс процесса на ядре 2. В рабочей сети это обрыв соседств на несколько секунд, и делают его в окно работ.',
      life: 'Приоритет задают до того, как включить новое устройство в сегмент, тогда сбрасывать ничего не придётся. Проверка в одну строку: show ip ospf neighbor. На OOB оба ядра должны быть FULL, одно DR, второе BDR. DR не передаёт через себя чужой трафик, он только собирает и раздаёт сведения о сегменте, поэтому слабый роутер в этой роли заметен по процессору и по суете при каждой перезагрузке.',
      reply: 'Зашёл через модем из дома, с дивана, в тапках. Ядро 1 главное. Малышу я объяснил, что титулы ему не полагаются, он не возражал.',
      next: 'Электрики просятся в зал, всего на одну ночь. Мне не нравится слово «всего».' },
    { id: 'dc-17', kind: 'fault', lvl: 3, topic: 'OSPF', title: 'Электрик в 3:12',
      ticket: 'В 3:12 электрик задвигал шкаф у ядра 1. В 3:12 из интернета пропало всё: сайт, магазин, билеты. Электрик сидит на барабане с кабелем и боится дышать, но спрашиваю я не с него. У меня два ядра и две границы как раз на такой случай! Месяц назад Джош при мне погасил порт на этой самой линии, и никто ничего не заметил, всё пошло через ядро 2. Сегодня не пошло ничего. Подними сайты, это первое. А второе: я хочу, чтобы в следующий раз я узнал о таком утром из отчёта, а не от телефона. Мелочь до кучи: вход с модема с той недели капризничает, это подождёт.',
      apply: { _med: { 'R1|Gi0/0': { t: 'mm', m: 15, sa: 'SX', sb: 'SX', db: 30 } }, DSW1: 'router ospf 1\n passive-interface Vlan99' },
      fix: { _med: { 'R1|Gi0/0': { db: 0 } }, DSW1: 'router ospf 1\n no passive-interface Vlan99' },
      tests: [{ n: 'Сайт открывается из интернета и без линии от ядра 1 к границе 1', x: 'Выдернули линию от ядра 1 к границе 1, и сайт снова пропал из интернета', c: ['alt', 'DSW1|Gi0/24', ['web', 'USER', 'site.example']] }, { n: 'Магазин открывается из интернета и без этой линии', x: 'Без линии от ядра 1 к границе 1 магазин снова пропадает из интернета', c: ['alt', 'DSW1|Gi0/24', ['web', 'USER', 'shop.example']] }],
      hints: ['Начни с линии: show ip interface brief на DSW1, потом «Провода». И держи в голове вопрос Ави: куда должно было пойти ядро 1, когда линия погасла, и от кого оно узнаёт об этой дороге?', 'Набери на DSW1 show ip ospf neighbor. Месяц назад там было ядро 2, через Vlan99. Сейчас его нет, хотя ping 10.99.0.3 идёт. Посмотри show ip protocols: на каких интерфейсах OSPF молчит?', 'Линия R1 Gi0/0: «Провода», осмотреть, почистить и переложить оптику. На DSW1: router ospf 1, no passive-interface Vlan99. Проверь: сосед 10.255.0.12 в FULL.'],
      why: 'Электрик пережал оптику, но это только половина. Запасная дорога ядра 1 идёт через Vlan99 к ядру 2, и за последний месяц кто-то сделал Vlan99 пассивным: там пульт смены, рабочее место, а на них OSPF обычно глушат. Соседство с ядром 2 пропало, а с ним и запасной маршрут. Пока главная линия жива, снаружи этого не видно. Почини одну оптику, и сайты вернутся, но до следующего шкафа. Почини один OSPF, и сайты тоже вернутся, в обход, а линия так и останется тёмной. Знак второй причины был в самом вопросе Ави: почему не сработал запас?',
      life: 'Авария при живом резерве почти всегда значит две поломки: свежую и ту, что лежала тихо. Поэтому после ремонта проверяют и запас: гасят порт в спокойный час и смотрят. Мелкие жалобы за последние недели стоит перечитать, вход с модема держался на том же соседстве. Пассивным делают порт, за которым нет роутеров. Vlan99 похож на сеть для людей, но через него разговаривают оба ядра.',
      reply: 'Я сам выдернул эту линию, засёк минуту и открыл сайт. Открылся! Электрику налили кофе, Джош добавил в отчёт строку «соседи OSPF: сколько было, сколько стало».',
      say: 'Снаружи тихо: ни сайта, ни магазина, ни билетов. Мимо ядра 1 катили новый ИБП, полтонны на колёсиках, и одна линия погасла. Допустим. Но дорог у меня две, и вторая должна была подхватить. Верни сайты, а потом объясни мне вторую.',
      next: 'Начальство прочло мой отчёт и решило, что общий пароль от границ это тоже резерв, только для хакеров. Нам ставят сервер входа.' },
    { id: 'dc-18', kind: 'fault', lvl: 2, topic: 'TACACS+', title: 'Сервер на операционном столе',
      ticket: 'Месяц назад нам поставили сервер входа: у каждого своё имя, и видно, кто что набирал. Хорошая штука. Сегодня в 2:40 у неё умер диск. Джош вскрыл корпус и ставит систему заново, говорит, к обеду. Казалось бы, при чём тут роутеры? А на границы теперь не войти. Моё имя не берут. Тут я не волнуюсь, для этого есть запасная запись, noc с паролем Envelope-44, лежит в конверте у меня в столе. Её не берут тоже! Джош клянётся, что запасной вход настроен, и показывает строчку, в конце которой написано local. Если до обеда мигнёт провайдер, я буду смотреть на это через стекло. У тебя консоль, помоги. Именные входы не снимай, к обеду они понадобятся, и вход без пароля мне тоже не нужен.',
      apply: { DSW2: 'interface Gi0/7\n description login server\n switchport mode access\n switchport access vlan 99\n spanning-tree portfast', TAC: SICK, R1: VTY, R2: VTY },
      fix: { R1: 'aaa authentication login REMOTE group tacacs+ local', R2: 'aaa authentication login REMOTE group tacacs+ local' },
      tests: [{ n: 'С пульта на границу 1 пускает запись из конверта, пока сервер в ремонте', f: n => tac(n, SICK, enter('noc', 'Envelope-44', 'R1')) }, { n: 'С пульта на границу 2 пускает запись из конверта, пока сервер в ремонте', f: n => tac(n, SICK, enter('noc', 'Envelope-44', 'R2')) }, { n: 'Без верного пароля не войти, даже когда сервера нет', x: 'Пока сервер в ремонте, на границу пускает с любым паролем, а не должно', f: n => tac(n, SICK, m => out('noc', '12345', 'R1', 'R2')(m) && out('guest', 'guest', 'R1', 'R2')(m)) }, { n: 'Когда сервер вернётся, Ави войдёт под своим именем на обе границы', x: 'С живым сервером входа Ави под своим именем на границы не попадёт', f: n => tac(n, TAC, enter('avi', 'Night-owl-31', 'R1', 'R2')) }],
      hints: ['Джош показал настоящую строчку, она есть и в конфигурации. Вопрос, пользуется ли ею тот вход, через который идёт Ави. Набери show running-config на R1 и найди все строки aaa authentication login. Сколько их?', 'Списков два: default и REMOTE. Теперь посмотри на line vty 0 4: какой из них там назван? И что в этом списке стоит после tacacs+?', 'На R1 и на R2: aaa authentication login REMOTE group tacacs+ local. Или на line vty 0 4 набери login authentication default. Проверка с пульта: ssh noc@10.255.0.1.'],
      why: 'Список default действует на всех линиях, где не назван другой. На vty назван REMOTE, а в нём один метод, tacacs+. Сервер молчит, методы кончились, и роутер отказывает всем, правильный пароль или нет. Строчка с local в default честная, только по SSH её никто не читает. Слово none в конце REMOTE тоже открыло бы дверь, всем и без пароля. А no aaa new-model сломает именные входы и вход по конверту сам не вернёт: login local на линиях уже нет, и SSH будет отказывать, пока не напишешь его заново.',
      life: 'К каждому списку с group дописывай local, и запись для него заводи тут же. Проверяют это до аварии: выключи порт сервера на минуту и войди по конверту, не закрывая первую сессию. Отличай молчание от отказа. Сервер молчит: роутер берёт следующий метод. Сервер ответил «нет»: дальше он не пойдёт, сколько методов ни пиши. В отладке это ERROR и FAIL. Консоль часто оставляют на отдельном списке с одним local, чтобы хоть одна дверь ни от кого не зависела.',
      reply: 'Вошёл по конверту на обе. Заклеил его обратно и подписал дату. Джош поставил систему к одиннадцати, а в отчёт теперь входит строка «открывали конверт: да, работает».',
      next: 'Меридиан прислал счёт за ночь, в которую лежал не он. Или он. Вот это мы сейчас и выясним.' },
    { id: 'dc-19', kind: 'fault', lvl: 3, topic: 'NTP', title: 'Кто упал первым',
      ticket: 'Ночью на четыре минуты пропали оба провайдера. По договору платит тот, кто упал первым, и наши юристы просят журналы обеих границ. Я открыл их рядом. По первой границе Меридиан упал в 3:10. По второй Блувейв упал накануне вечером, хотя я в это время сидел за пультом и смотрел на зелёный экран. Умножал, вычитал, в школе мне это давалось легче. Сервер времени у нас есть, он в той же коробке, что и сервер входа, 10.99.0.20, и ядра с ним сходятся до секунды. Джош подвёл часы второй границы руками. Через неделю они снова ушли, а журнал и сразу после его подвига не сошёлся с первым. Прошлую ночь уже не спасти, сделай так, чтобы следующую можно было прочитать: четыре железки, один и тот же миг, одно и то же время в строчке.',
      apply: { TAC: { ...TAC, ntp: { st: 2 } }, R1: CLK, DSW1: CLK, DSW2: CLK, R2: 'clock timezone EST -5\nservice timestamps log datetime msec localtime\nntp source GigabitEthernet0/1\nntp server 10.99.0.20', _clk: { R2: 2820 } },
      fix: { R2: 'no ntp source GigabitEthernet0/1\nntp source Loopback0\nservice timestamps log datetime msec' },
      tests: [{ n: 'Граница 2 сама сверяет часы', x: 'Граница 2 ни с кем не сверяет часы, и они снова уйдут', c: ['ntp', 'R2'] }, { n: 'Часы обеих границ и обоих ядер верные', x: 'Часы хотя бы одной из четырёх железок врут', f: n => FOUR.every(d => n.test({ c: ['clock', d, 5] })) }, { n: 'Один и тот же миг записан в четырёх журналах одинаково', x: 'Строки, записанные в один миг, стоят в журналах под разным временем', f: n => { const z = FOUR.map(d => zone(n, d)); return z.every(x => x !== null && x === z[0]); } }],
      hints: ['Расхождений два, и они разной природы. Набери show clock на R1 и на R2 и сравни минуты и часовой пояс. Потом show ntp status: кто из четырёх сверяется с сервером, а кто нет?', 'На R2 сервер в списке есть, а ответов нет, хотя ping 10.99.0.20 source Loopback0 проходит. С какого адреса R2 спрашивает время? Найди в настройках ntp source и подумай, куда пойдёт ответ на 192.0.2.2. Вторая разница видна в строках service timestamps и clock timezone.', 'На R2: ntp source Loopback0 вместо GigabitEthernet0/1. Потом service timestamps log datetime msec, без слова localtime, как на остальных. Проверка: show ntp status пишет synchronized, show logging на R1 и R2 идёт в одном времени.'],
      why: 'R2 спрашивал время с адреса внешнего порта, 192.0.2.2. Вопрос доходил, а ответ уходил на адрес в сети провайдера, мимо внутренней сети, и до R2 не добирался. Часы шли сами по себе и убежали на 47 минут. Это первая половина, и clock set лечит её ровно до следующей недели. Вторая остаётся и при верных часах: R2 писал журнал по местному времени, со словом localtime, а остальные по UTC, вот и пять часов разницы. Поэтому подвиг Джоша не помог. NTP всегда передаёт UTC, пояс это украшение на каждом устройстве, и выбирать его надо одинаково для всех.',
      life: 'Соглашение на все железки одно: UTC в журналах, service timestamps log datetime msec, а show-timezone в конце избавит от споров. Источник для NTP, syslog, SNMP и TACACS+ берут один, Loopback0: он не гаснет вместе с портом, и по нему устройство узнают. Проверка в две команды: show ntp status, там нужно synchronized, и show ntp associations, там звёздочка у выбранного сервера. Адрес источника важен не для вопроса, а для ответа, его дорогу и проверяй.',
      reply: 'Погасил порт на обеих границах с разницей в три секунды. В журналах разница в три секунды! Юристам отправил, они спросили, что такое UTC.',
      next: 'Билеты растут, просят место под второй сервер. В зале как раз освободился угол, директор уже нарисовала на салфетке третью стойку.' },
    { id: 'dc-20', kind: 'build', lvl: 3, topic: 'Архитектура', title: 'Третья стойка',
      ticket: 'Третья стойка стоит, внутри один коммутатор, ASW3, и на нём только имя. Серверы приедут в четверг: второй сервер билетов в порт Fa0/1 и что-то от «Магазина», они ещё думают. Значит, туда нужны сети 20 и 30, плюс управление, 99. Сеть сайтов, 10, в этой стойке не нужна, лишнего не тяни. Два кабеля до ядер Джош проложил: Gi0/1 к ядру 1, Gi0/2 к ядру 2, на обоих ядрах это порт Gi0/8. Для управления свободен 10.99.0.13, шлюз как у всех, 10.99.0.1. Порт билетов подготовь заранее. И главное: я приду ночью, выключу любое ядро, какое захочу, и третья стойка не должна этого заметить. Джош спрашивает, нельзя ли сложить два кабеля в один EtherChannel, раз их всё равно два. Ответь ему делом.',
      apply: {}, fix: {
        ASW3: 'vlan 20\n name SHOP\nvlan 30\n name TICKETS\nvlan 99\n name MGMT\ninterface GigabitEthernet0/1\n description DSW1\n switchport trunk allowed vlan 20,30,99\n switchport mode trunk\ninterface GigabitEthernet0/2\n description DSW2\n switchport trunk allowed vlan 20,30,99\n switchport mode trunk\ninterface FastEthernet0/1\n description tickets 2\n switchport mode access\n switchport access vlan 30\n spanning-tree portfast\ninterface Vlan99\n ip address 10.99.0.13 255.255.255.0\n no shutdown\nip default-gateway 10.99.0.1',
        DSW1: 'interface GigabitEthernet0/8\n description ASW3\n switchport trunk encapsulation dot1q\n switchport trunk allowed vlan 20,30,99\n switchport mode trunk', DSW2: 'interface GigabitEthernet0/8\n description ASW3\n switchport trunk encapsulation dot1q\n switchport trunk allowed vlan 20,30,99\n switchport mode trunk' },
      tests: [{ n: 'С пульта отвечает коммутатор третьей стойки', c: ['ping', 'NOC', '10.99.0.13'] }, { n: 'Он отвечает и границе 2, из другой сети', c: ['ping', 'R2', '10.99.0.13'] },
        { n: 'Ядро 1 выключено, третья стойка на связи', x: 'Выключили ядро 1, и третья стойка пропала', f: n => UP3(n, 1) }, { n: 'Ядро 2 выключено, третья стойка на связи', x: 'Выключили ядро 2, и третья стойка пропала', f: n => UP3(n, 2) },
        { n: 'Сети магазина и билетов приходят в стойку по обоим кабелям', x: 'Сеть магазина или билетов доходит до стойки 3 не по обоим кабелям', f: n => [1, 2].every(c => ['20', '30'].every(v => n.test({ c: ['vl', 'ASW3', 'Gi0/' + c, +v] }) && n.test({ c: ['vl', 'DSW' + c, 'Gi0/8', +v] }))) }, { n: 'Сеть сайтов в третью стойку не заходит', x: 'В третью стойку приходит и сеть сайтов, 10', f: n => ![1, 2].some(c => n.test({ c: ['vl', 'DSW' + c, 'Gi0/8', 10] })) },
        { n: 'Порт для второго сервера билетов готов', x: 'Порт Fa0/1 в третьей стойке не в сети билетов', f: n => n.avl('ASW3', 'FastEthernet0/1') === 30 }, { n: 'Ядро 1 остаётся главным в кольце', x: 'Главным коммутатором хотя бы в одной сети стало не ядро 1', f: n => [20, 30, 99].every(v => n.test({ c: ['stp', 'DSW1', v] })) }],
      hints: ['Нарисуй стойку и два ядра: вышел треугольник. Кто в нём следит, чтобы кадры не бегали по кругу, и что он сделает с одним из двух кабелей? Подсмотри, как подключена стойка 1: show interfaces trunk на ASW1.', 'Сети 20, 30 и 99 должны существовать на самом ASW3, там пока только VLAN 1. Оба кабеля это отдельные транки с одним и тем же списком, с обеих сторон. Адрес для управления живёт на Vlan99, а без ip default-gateway коммутатор ответит только соседям по сети.', 'ASW3: vlan 20, vlan 30, vlan 99; на Gi0/1 и Gi0/2 switchport mode trunk и switchport trunk allowed vlan 20,30,99; Vlan99 с адресом 10.99.0.13 255.255.255.0; ip default-gateway 10.99.0.1; Fa0/1 в access vlan 30. На DSW1 и DSW2 то же самое на Gi0/8, перед mode trunk набери switchport trunk encapsulation dot1q.'],
      why: 'Это двухуровневая схема, collapsed core: внизу коммутаторы доступа, наверху пара ядер, которая совмещает уровни distribution и core. Каждая стойка держится за оба ядра. Петли не будет, потому что STP закрывает лишний путь: корень на ядре 1, и у ASW3 рабочий кабель ведёт к нему, а кабель к ядру 2 ждёт. Выключат ядро 1, второй кабель откроется, а шлюз по HSRP уже переедет на ядро 2. EtherChannel на эти два кабеля не ложится: группа должна заканчиваться на одном устройстве, а ядра здесь два отдельных. LACP увидит двух разных соседей и оставит в группе только одного, а с mode on, без переговоров, ASW3 заподозрит петлю и погасит оба порта в err-disabled. Один кабель тоже прошёл бы проверку связи, до первой ночи, когда Ави выключит не то ядро.',
      life: 'Две ступени хватает зданию или небольшому дата-центру. Третью, отдельное ядро, добавляют, когда пар распределения становится много и соединять их каждую с каждой уже неудобно. EtherChannel к двум коммутаторам возможен, если они притворяются одним: стек, StackWise Virtual или vPC на Nexus. Чтобы второй кабель не простаивал, половине VLAN назначают корнем и главным HSRP второе ядро. И запас считается запасом после проверки: выключи по очереди каждое ядро и посмотри сам.',
      reply: 'Пришёл ночью, выключил ядро 1. Стойка не заметила. Включил, подождал, выключил ядро 2, тоже тишина. Джош смотрел на лампочки и сказал, что про EtherChannel вопрос снимает.' },
  ],
  wild: [
    { id: 'dc-w1', lvl: 2, topic: 'BGP', say: 'С утра границы не обмениваются маршрутами, оплата не проходит. Линк между ними зелёный, пинг ровный. Джош всю ночь спал, я проверял.', apply: { R2: 'interface Loopback0\n shutdown' }, fix: { R2: 'interface Loopback0\n no shutdown' }, why: 'Loopback0 на R2 выключили: проводов в нём нет, вот и показался лишним. iBGP живёт на этих адресах, и сессия с R1 упала.', reply: 'Маршруты вернулись, деньги пошли. На тот интерфейс повесили описание: «Без провода, но нужен».' },
    { id: 'dc-w2', lvl: 2, topic: 'VLAN', say: 'Сайт пропал сразу после того, как в стойке 1 переподключали сервер.', apply: { ASW1: 'interface FastEthernet0/1\n switchport access vlan 20' }, fix: { ASW1: 'interface FastEthernet0/1\n switchport access vlan 10' }, why: 'Порт сервера в VLAN 20, а адрес у него из сети VLAN 10.', reply: 'Сайт открылся. На порт наклеили имя сервера, крупным шрифтом.' },
    { id: 'dc-w3', at: 11, lvl: 2, topic: 'BGP', say: 'Меридиан закончил плановые работы, а трафик так и идёт только через Блувейв.', apply: { R1: 'router bgp 64496\n neighbor 198.51.100.1 shutdown' }, fix: { R1: 'router bgp 64496\n no neighbor 198.51.100.1 shutdown' }, why: 'На время работ соседа выключили командой neighbor shutdown и забыли включить.', reply: 'Меридиан снова везёт свою половину. На графике две линии, сижу любуюсь.' },
    { id: 'dc-w4', lvl: 2, topic: 'OSPF', say: 'Мониторинг: ядро 2 потеряло прямую дорогу к границе 2, всё идёт в обход.', apply: { DSW2: 'router ospf 1\n passive-interface GigabitEthernet0/24' }, fix: { DSW2: 'router ospf 1\n no passive-interface GigabitEthernet0/24' }, why: 'На DSW2 интерфейс Gi0/24 стал passive, OSPF по нему не шлёт Hello.', reply: 'Ядро 2 ходит напрямую. Мониторинг зевает, я тоже.' },
    { id: 'dc-w5', lvl: 2, topic: 'HSRP', say: 'Вчера перед работами на ядре 1 билеты увели на ядро 2. Работы закончились, а билеты назад не вернулись.', apply: { DSW1: 'interface Vlan30\n standby 30 priority 90', _rt: { '30|203.0.113.129': 'DSW2' } }, fix: { DSW1: 'interface Vlan30\n standby 30 priority 110' }, why: 'На время работ приоритет группы 30 на DSW1 снизили до 90 и не вернули. У соседа 100.', reply: 'Билеты дома. В плане работ теперь есть строка «вернуть», раньше была только «увести».' },
    { id: 'dc-w6', lvl: 3, topic: 'BGP и ACL', say: 'Оплата не проходит, хотя сессия с платёжным шлюзом поднята. Их дежурный уверен, что дело в нас. Я уверен, что в них. Спорим вежливо, уже полчаса.', apply: { R2: 'ip access-list extended PAY-IN\n permit tcp host 192.0.2.129 host 192.0.2.130 eq bgp\n permit tcp host 192.0.2.129 eq bgp host 192.0.2.130\n deny ip any any log\ninterface GigabitEthernet0/3\n ip access-group PAY-IN in' }, tests: [{ n: 'Фильтр на стыке остался', c: ['has', 'R2', '', '^ip access-group PAY-IN in'] }, { n: 'Фильтр не пропускает всё подряд', c: ['tight', 'R2', 'Gi0/3'] }, { n: 'Со стороны шлюза не достать до базы магазина', x: 'Со стороны шлюза можно достать до базы магазина, а не должно быть', c: ['deny', 'PAY', '203.0.113.75', 5432] }], fix: { R2: 'ip access-list extended PAY-IN\n 25 permit tcp 192.0.2.160 0.0.0.31 203.0.113.0 0.0.0.255 established\n 26 permit icmp 192.0.2.160 0.0.0.31 any' }, why: 'Фильтр на стыке с платёжным шлюзом разрешает только BGP. Ответы серверам магазинов он режет.', reply: 'Платежи пошли в 01:20. Их дежурному я сказал правду, он обещал никому не рассказывать.' },
    { id: 'dc-w7', lvl: 1, topic: 'Адресация', say: 'Сервер магазина переставили, и он больше не выходит дальше своей сети.', apply: { SHOP: { gw: '203.0.113.1' } }, fix: { SHOP: { gw: '203.0.113.65' } }, why: 'Серверу вписали шлюз соседней сети, 203.0.113.1. Для его подсети шлюз 203.0.113.65.', reply: 'Сервер магазина видит мир. Переставлять его больше никто не вызывается.' },
    { id: 'dc-w8', lvl: 3, topic: 'EtherChannel', say: 'Ночная копия двадцати серверов между ядрами снова идёт вдвое дольше обычного.', apply: { DSW1: 'interface GigabitEthernet0/2\n shutdown' }, fix: { DSW1: 'interface GigabitEthernet0/2\n no shutdown' }, why: 'Gi0/2 на DSW1 выключен административно, агрегат работает на одном порту.', reply: 'Копия уложилась к четырём. Двадцать серверов, ноль писем.' },
    { id: 'dc-w9', lvl: 2, topic: 'Оптика', say: 'Мониторинг: первая стойка висит только на ядре 2, прямой линии с ядром 1 нет. Вечером подрядчик переложил её новым кабелем, говорит, лучшим из каталога. Остальное воткнул как было. Клиенты пока ничего не заметили, но запаса у нас ноль.', apply: { _med: { 'DSW1|Gi0/3': { t: 'sm', m: 60, sa: 'SX', sb: 'SX' } } }, fix: { _med: { 'DSW1|Gi0/3': { sa: 'LX', sb: 'LX' } } }, tests: [{ n: 'Стойка 1 снова подключена и к ядру 1', c: ['spd', 'DSW1', 'Gi0/3', 1000] }], why: 'Подрядчик проложил одномод, а модули остались SX, они для многомода. Свет 850 нм из широкого луча почти не попадает в тонкую сердцевину одномода, и приёмнику его не хватает. Подходят модули LX с обеих сторон или многомодный кабель под старые SX.', reply: 'Первая стойка на двух линиях. Запас был ноль, стал один, живу богато.' },
    { id: 'dc-w10', at: 12, lvl: 2, topic: 'TCP и порты', say: 'Клиенты пишут: сайт не открывается. Джош открывает его по http и показывает мне, что всё есть. А по https браузер крутит колёсико и сдаётся. Ночью входной фильтр на обеих границах перенабрали по новому шаблону, чтобы строки шли в одном порядке. Оплата и BGP в порядке.', apply: { R1: 'ip access-list extended EDGE-IN\n no permit tcp any 203.0.113.0 0.0.0.255 eq 443\n 30 permit tcp any 203.0.113.0 0.0.0.255 eq 433', R2: 'ip access-list extended EDGE-IN\n no permit tcp any 203.0.113.0 0.0.0.255 eq 443\n 30 permit tcp any 203.0.113.0 0.0.0.255 eq 433' }, tests: [{ n: 'Обе границы впускают https к сайту', f: n => ['R1', 'R2'].every(r => { n.S; const a = n.iface(r, 'GigabitEthernet0/1')?.in; return !a || n.pass(r, a, { src: '198.51.100.70', dst: '203.0.113.10', proto: 'tcp', sport: 49152, dport: 443, size: 100 }); }) }, { n: 'Фильтр на границе 1 стоит', c: ['has', 'R1', 'interface GigabitEthernet0/1', '^ip access-group \\S+ in$'] }, { n: 'Фильтр на границе 2 стоит', c: ['has', 'R2', 'interface GigabitEthernet0/1', '^ip access-group \\S+ in$'] }, { n: 'Фильтр на границе 1 не пропускает всё подряд', c: ['tight', 'R1', 'Gi0/1'] }, { n: 'Фильтр на границе 2 не пропускает всё подряд', c: ['tight', 'R2', 'Gi0/1'] }], fix: { R1: 'ip access-list extended EDGE-IN\n no 30\n 30 permit tcp any 203.0.113.0 0.0.0.255 eq 443', R2: 'ip access-list extended EDGE-IN\n no 30\n 30 permit tcp any 203.0.113.0 0.0.0.255 eq 443' }, why: 'В шаблоне опечатка: 433 вместо 443. HTTPS живёт на TCP 443, поэтому SYN дошёл до последнего deny, и сервер его не увидел. Отсюда и долгое колёсико: браузер не дождался SYN-ACK и пробует снова. Если бы не слушал сам сервер, он ответил бы RST, и отказ пришёл бы сразу. Опечатку выдаёт show access-lists: на строке 30 ни одного совпадения, а на deny счётчик растёт.', reply: 'https открывается. Джош повторяет номер порта шёпотом, как телефон любимой девушки.' },
    { id: 'dc-w11', lvl: 2, topic: 'STP', say: 'Первая стойка пропала целиком: сайт, магазин, билеты. Лампочки на портах горят. Полчаса назад Джош вычитал про защиту корня STP и включил её на первой стойке. Говорит, на самых важных портах, а то вдруг кто-нибудь отнимет корень у ядра.', apply: { ASW1: 'interface Gi0/1\n spanning-tree guard root\ninterface Gi0/2\n spanning-tree guard root' }, fix: { ASW1: 'interface Gi0/1\n no spanning-tree guard root\ninterface Gi0/2\n no spanning-tree guard root' }, why: 'Root Guard значит «за этим портом корня быть не может». А корень, ядро 1, как раз за этими портами. Услышав его BPDU, стойка закрыла оба порта в сторону ядер: в show spanning-tree inconsistentports стоит Root Inconsistent. Эту защиту ставят на портах от корня: на ядрах в сторону стоек и на стойках в сторону чужих. Shutdown не нужен, порт откроется сам, как только защиту снимут.', reply: 'Стойка вернулась, все трое отвечают. Полчаса без звонков. Давно столько не было.' },
    { id: 'dc-w12', lvl: 2, topic: 'EtherChannel', say: 'Копирование между ядрами опять не влезает в ночь. Вечером подрядчик обновлял второе ядро и заодно привёл канал между ядрами к своему шаблону. Уверяет, что агрегация на месте: в его шаблоне стоит самый настойчивый режим, desirable.', apply: { DSW2: 'interface Gi0/1\n channel-group 1 mode desirable\ninterface Gi0/2\n channel-group 1 mode desirable' }, fix: { DSW2: 'interface Gi0/1\n channel-group 1 mode active\ninterface Gi0/2\n channel-group 1 mode active' }, why: 'desirable это PAgP, а первое ядро говорит на LACP (active). Протоколы разные, и канал не собирается: первое ядро не слышит LACP и держит свои порты в suspended (s), у второго они остались поодиночке (I), а копии идут в обход через этажный коммутатор. Настойчивость не помогает: договориться можно только внутри одного протокола. Верни active, это LACP. Перевести оба ядра на desirable тоже сработает, но LACP понимают коммутаторы всех фирм.', reply: 'Копия влезла в ночь, час остался лишним. Шаблон отправили автору с одним исправлением.' },
    { id: 'dc-w13', at: 7, lvl: 2, topic: 'Маршрутизация', say: 'Билеты не открываются ни у кого снаружи. С пульта сервер отвечает, нагрузки на нём ноль, и это меня и пугает. Ночью на него шёл мусорный трафик, гигабиты со всего света, и дежурный Амир прикрыл его на границах, чтобы не легли остальные. К шести всё стихло, Амир ушёл спать и телефон выключил. Сайт и магазин работают.', apply: { R1: 'ip route 203.0.113.140 255.255.255.255 Null0', R2: 'ip route 203.0.113.140 255.255.255.255 Null0' }, fix: { R1: 'no ip route 203.0.113.140 255.255.255.255 Null0', R2: 'no ip route 203.0.113.140 255.255.255.255 Null0' }, why: 'На границах остался маршрут 203.0.113.140/32 в Null0, чёрная дыра. Он точнее, чем 203.0.113.128/27 из OSPF, поэтому весь трафик к билетам роутер выбрасывает. Во время атаки так и делают: жертвуют одним адресом, чтобы канал остался другим. Смотри show ip route 203.0.113.140 на R1, потом то же на R2, строка стоит на обеих. Соседнюю строку 203.0.113.0/24 в Null0 не трогай: она нужна, чтобы BGP объявлял вашу сеть, и никому не мешает, потому что внутри есть маршруты точнее.', reply: 'Билеты продаются. Амир проснулся и спросил, что пропустил. Я сказал: концерт.' },
    { id: 'dc-w14', at: 7, lvl: 1, topic: 'DNS', say: 'Наш зонд в интернете с утра показывает, что магазин лежит. Из дома он у меня открывается, у клиентов тоже, заказы идут. На выходных магазин вернулся к нам из резерва, у него снова прежний адрес, 203.0.113.70. Джош предлагает перезагрузить границу, я пока держу его за руку.', apply: { USER: { cache: { 'shop.example': '198.51.100.90' } } }, fix: { USER: { cache: null } }, why: 'Граница ни при чём. Зонд помнит старый адрес магазина, 198.51.100.90, из резерва. nslookup спрашивает сервер и показывает верный 203.0.113.70, а ping shop.example берёт адрес из кэша и идёт не туда. Старую запись видно в ipconfig /displaydns, убирает её ipconfig /flushdns. Когда сервис открывается у всех, кроме одного компьютера, сначала сравни, в какой адрес у него превращается имя. Сама запись исчезла бы, когда выйдет TTL. Перед переездом его уменьшают заранее.', reply: 'Зонд позеленел. Руку Джоша я отпустил.' },
    { id: 'dc-w15', at: 2, lvl: 3, topic: 'STP', say: 'С вечера пульт то видит сеть, то нет, сайт клиента открывается через раз, лампы на второй стойке горят сплошь. Она стоит в дальнем зале, туда две оптические линии через конвертеры, обе зелёные. После обеда там двигали лоток с кабелями. Монтажник приедет в понедельник, а нам надо дожить.', apply: { _med: { 'DSW2|Gi0/4': { uni: 'b' } } }, fix: { ASW2: 'interface Fa0/24\n shutdown' }, tests: [{ n: 'До приезда монтажника запасная линия второй стойки молчит', x: 'Повреждённая линия второй стойки включена, до приезда монтажника её лучше погасить', f: n => !n.up('DSW2', 'GigabitEthernet0/4') }], why: 'У линии к ядру 2 оборвана одна жила. Конвертер держит лампочку зелёной, но ASW2 больше не слышит BPDU от DSW2. Запасной порт Fa0/24 решил, что соседа нет, стал Desg и открылся. Получилось кольцо, в логе DSW1 %SW_MATM-4-MACFLAP_NOTIF: один MAC скачет между портами. Погаси Fa0/24, стойка поживёт на одной линии. Loop Guard придуман ровно для этого: порт, который слышал BPDU и вдруг перестал, он закрывает. Но поставить его надо было заранее. После ремонта жилы включи на Fa0/23 и Fa0/24 spanning-tree guard loop, а на оптике ещё UDLD.', reply: 'Пульт видит сеть, лампы мигают как люди. До понедельника дотянем.' },
    { id: 'dc-w16', at: 15, lvl: 3, topic: 'OSPF', say: 'Сгорел роутер, через который мы заходим с модема. Джош взял такой же из коробки и настроил по шаблону ядра 2, поменял имя и адреса. С пульта он пингуется по 10.99.0.5, а маршрутов у него ноль, и по 10.255.0.5 не отвечает. Остальное живёт, но случись что ночью, я в сеть не попаду.', apply: { OOB: 'router ospf 1\n router-id 10.255.0.12\n passive-interface default' }, fix: { OOB: 'router ospf 1\n router-id 10.255.0.5\n no passive-interface Gi0/0' }, why: 'С шаблоном приехали две чужие строки. passive-interface default у ядра глушит порты к серверам, а здесь заглушил единственный порт, где есть соседи. Набери no passive-interface Gi0/0. Сосед появится, но один, ядро 1, а ядра 2 нет. В логе OOB причина названа: %OSPF-4-DUP_RTRID_NBR, номер 10.255.0.12 уже занят, это ядро 2. Впиши router-id 10.255.0.5 и сделай clear ip ospf process, иначе работающий процесс номер не сменит. Один сосед из двух легко принять за победу, поэтому считай, сколько их должно быть. В шаблоне заранее помечают строки, которые у каждого роутера свои.', reply: 'Захожу через модем, маршруты есть. Теперь пусть что-нибудь случится. Шучу.' },
    { id: 'dc-w17', at: 17, lvl: 3, topic: 'TACACS+', say: 'Граница 2 меня разлюбила. На первую захожу под своим именем, на вторую с тем же паролем нельзя, только по записи из конверта. Сервер входа жив, с границы 2 он пингуется, я смотрел. Вечером Джош чистил на ней строки, которые «ни на что не влияют», и ключ с тех пор сверил три раза.', apply: { TAC, R2: 'no ip tacacs source-interface Loopback0' }, fix: { R2: 'ip tacacs source-interface Loopback0' }, tests: [{ n: 'Ави входит на границу 2 под своим именем', c: ['login', 'NOC', 'R2', 'avi', 'Night-owl-31', 'ssh', 15] }, { n: 'Пока сервер жив, конверт на границе 2 не нужен', x: 'На границу 2 пускает запись из конверта при живом сервере, а не должна', c: ['nologin', 'NOC', 'R2', 'noc', 'Envelope-44', 'ssh'] }], why: 'Сервер входа знает границу 2 по адресу 10.255.0.2, это Loopback0. Джош убрал ip tacacs source-interface Loopback0, и роутер стал ходить с адреса того порта, через который ближе, 10.0.2.1. Такого клиента у сервера нет, и отвечать он не стал. Для роутера это молчание, поэтому он перешёл к local и пустил по конверту. Вот и примета: если работает запасная запись, сервер считается мёртвым, даже когда он пингуется. Ключ и пароль тут ни при чём, а сравнить стоило строки source-interface на двух границах.', reply: 'Снова узнаёт, и по имени. Джош завёл список строк, которые влияют. Пока там одна.' },
    { id: 'dc-w18', at: 12, lvl: 3, topic: 'HSRP', say: 'Оба ядра считают себя главными в сети сайтов. Оба! Пульт сыплет строчками про повтор адреса 203.0.113.1, сайт открывается, но я этой картинке не верю. Ночью Джош поставил на эту сеть входной фильтр на обоих ядрах, чтобы серверы клиентов не ходили куда попало. Сайту там разрешено всё, что ему нужно, он проверял. Фильтр мне нравится, оставь.', apply: { DSW1: SITEF, DSW2: SITEF }, fix: { DSW1: HELLO, DSW2: HELLO }, tests: [{ n: 'Главное в сети сайтов ядро 1', c: ['hsrp', 'DSW1', 10] }, { n: 'Ядро 2 в сети сайтов ждёт, а не командует', x: 'Ядро 2 тоже считает себя главным в сети сайтов', f: n => { n.S; return n.hsrp.some(h => h.dev === 'DSW2' && h.g === '10' && h.st === 'Standby'); } }, { n: 'Ядро 1 знает, что у него есть запасной', x: 'Ядро 1 не слышит ядра 2 в сети сайтов', f: n => { n.S; return n.hsrp.some(h => h.dev === 'DSW1' && h.g === '10' && h.sb?.dev === 'DSW2'); } }, { n: 'Фильтр в сети сайтов стоит на обоих ядрах', x: 'Фильтра в сети сайтов больше нет, а его просили оставить', f: n => ['DSW1', 'DSW2'].every(d => n.test({ c: ['has', d, 'interface Vlan10', '^ip access-group \\S+ in$'] })) }, { n: 'Фильтр не пропускает всё подряд', c: ['tight', 'DSW1', 'Vlan10', 1] }], why: 'Ядра договариваются, кто главный, через hello: UDP 1985 на адрес 224.0.0.2. Эти пакеты приходят на тот же Vlan10 и попадают под тот же входной фильтр, а строки для них в нём нет. Каждое ядро не слышит соседа, решает, что тот умер, и берёт общий адрес себе. На линии между ядрами порядок, поэтому искать надо в show standby и show access-lists. Нужна строка permit udp 203.0.113.0 0.0.0.63 host 224.0.0.2 eq 1985 на обоих ядрах: с одной стороны мало, второе так и останется глухим. Менять приоритеты бесполезно, спорить с тем, кого не слышишь, нельзя. На сетях с HSRP в любой фильтр сразу пишут строку для hello, у VRRP это протокол 112 на 224.0.0.18.', reply: 'Одно ядро командует, второе слушает. Джош повесил над столом номер 1985 и говорит, что это не год рождения.' },
    { id: 'dc-w19', at: 7, lvl: 2, topic: 'HSRP', say: 'Билеты. В окно работ Джош перезагрузил ядро 1, всё как в учебнике: ядро 2 подхватило, сайт и магазин никто не хватился. А билеты молчали, пока ядро 1 не поднялось. Сейчас всё открывается, жаловаться не на что. Но в пятницу я выключаю ядро 1 на час, менять вентилятор, и час без билетов мне не простят. Их сервер на прошлой неделе клиент переставил сам, адреса вписывал тоже сам.', apply: { TICKET: { gw: '203.0.113.130' } }, fix: { TICKET: { gw: '203.0.113.129' } }, tests: [{ n: 'Билеты открываются и без ядра 1', x: 'Выключили ядро 1, и билеты пропали из интернета', c: ['alt', NO1, ['web', 'USER', 'tickets.example']] }, { n: 'И без ядра 2 тоже', x: 'Выключили ядро 2, и билеты пропали из интернета', c: ['alt', NO1.replace(/DSW1/g, 'DSW2'), ['web', 'USER', 'tickets.example']] }], why: 'На сервере билетов шлюзом записан 203.0.113.130. Адрес настоящий, но это собственный адрес ядра 1, а общий, который HSRP переносит между ядрами, 203.0.113.129. Пока ядро 1 живо, разницы нет, поэтому жаловаться не на что. Как только оно гаснет, общий адрес уходит на ядро 2, а сервер продолжает стучаться в мёртвый. Ядра настроены верно: show standby brief это подтверждает, столбец Virtual IP и есть правильный шлюз. На серверах, в пулах DHCP и в чужих инструкциях всегда пиши общий адрес, а проверяй отказом, пинг в обычный день эту ошибку не покажет.', reply: 'Выключил ядро 1 в четверг, на пробу. Билеты продавались. Вентилятор меняю спокойно, как человек.' },
    { id: 'dc-w20', at: 5, lvl: 3, topic: 'SSH и ACL', say: 'Нам прислали отчёт проверки: с сервера сайта можно войти на ядро 1 по SSH. Не может быть, там список, пускающий только пульт, я его сам ставил! Проверил с того сервера: Connection refused. Позвонил им, а они говорят: теперь откройте с пульта пять сессий и попробуйте шестую с сайта. Открыл. Попробовал. Спрашивает пароль. На ядре 2 такого нет.', apply: { DSW1: 'line vty 5 15\n login local\n transport input ssh' }, fix: { DSW1: 'line vty 5 15\n access-class MGMT in' }, tests: [{ n: 'С сервера сайта не войти на ядро 1, сколько бы сессий ни было открыто', x: 'Когда первые линии заняты, ядро 1 спрашивает пароль у сервера сайта', f: n => !n.vtyAny('DSW1', { src: '203.0.113.10', dst: '10.255.0.11', proto: 'tcp', sport: 50000, dport: 22 }) }, { n: 'Пульт по-прежнему входит на ядро 1', c: ['tcp', 'NOC', '10.255.0.11', 22] }], why: 'Линий vty шестнадцать, и в настройках они лежат двумя кусками: 0 4 и 5 15. Список MGMT стоит только на первом. Пока свободна хоть одна из первых пяти линий, новый вход попадает на неё и получает отказ. Займи их, и следующему достанется линия 5, а там списка нет. Поэтому проверка одной попыткой показывает, что всё закрыто. Посмотри show running-config до самого конца, все строки line vty. Повесь access-class MGMT in на 5 15 или закрой эти линии командой transport input none. Править сам список MGMT незачем, он верный.', reply: 'Открыл с пульта пять окон, попробовал с сайта шестым: отказ. Джош теперь листает настройки до самого end и другим велит.' },
  ],
}); })(typeof window === 'undefined' ? globalThis : window);

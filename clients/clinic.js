/* Клиент 2. Клиника: кампус одного здания, L3-ядро и коммутаторы доступа */
(G => {
/* обрыв линии: что останется работать, если вынуть кабель из порта i */
const cut = (n, d, i, f) => { const k = d + '|' + i, was = n.rt.err[k], hs = { ...n.rt.hsrp }; n.rt.err[k] = 'cut'; n.dirty = 1; try { n.S; return f(n); } finally { if (was) n.rt.err[k] = was; else delete n.rt.err[k]; n.rt.hsrp = hs; n.dirty = 1; n.S; } };
/* запрос от a до b проходит через x, и ответ возвращается */
const via = (n, a, b, x) => { const r = n.talk(a, b, { proto: 'tcp', port: 443 }); return r.ok && r.f.path.includes(x); };
const acc = (h, ip) => `hostname ${h}
ip domain-name north.local
username admin secret North-2019
vlan 99
 name MGMT
interface Vlan99
 ip address ${ip} 255.255.255.0
ip default-gateway 10.20.99.1
line vty 0 4
 login local
 transport input ssh`;
const SNMP3 = { u: 'watcher', aa: 'sha', a: 'Corridor-lamp-7', pa: 'aes 128', p: 'Quiet-floor-22' }, V3 = 'snmp-server group WATCH v3 priv\nsnmp-server user watcher WATCH v3 auth sha Corridor-lamp-7 priv aes 128 Quiet-floor-22';
(G.CLIENTS ||= []).push({
  id: 'clinic', order: 2, name: 'Клиника «Нортсайд»', field: 'частная клиника', lvl: 2,
  about: 'Трёхэтажное здание: врачи, регистратура, сервер медкарт. Сеть строил Эйтан, он уволился. По вечерам приходит Омер, айтишник по договору, и что-нибудь улучшает.',
  who: { n: 'Ноа', r: 'администратор клиники' },
  done: 'Три этажа, регистратура, УЗИ и гостевой Wi-Fi работают через новое ядро. Медкарты видят только те, кому положено.',
  net: {
    svc: { '10.20.30.10': [443, 3389, 8443], '10.20.30.20': [443, 3389], '198.51.100.20': [80, 443], '198.51.100.10': [80, 443], '8.8.8.8': [53] },
    dns: {
      '10.20.30.10': { 'med.north.example': '10.20.30.10', 'lab.north.example': '10.20.30.20', 'cloud.north.example': '198.51.100.20', 'north.example': '198.51.100.10' },
      '8.8.8.8': { 'cloud.north.example': '198.51.100.20', 'north.example': '198.51.100.10' } },
    dev: {
      ISP: { t: 'r', x: 50, y: 5, label: 'Провайдер', lock: 1, cfg: `hostname ISP
interface GigabitEthernet0/0
 ip address 203.0.113.9 255.255.255.252
interface Loopback8
 ip address 8.8.8.8 255.255.255.255
interface Loopback10
 ip address 198.51.100.10 255.255.255.255
interface Loopback20
 ip address 198.51.100.20 255.255.255.255` },
      R1: { t: 'r', x: 50, y: 23, label: 'Роутер', cfg: `hostname R1
ip dhcp excluded-address 10.20.10.1 10.20.10.20
ip dhcp excluded-address 10.20.20.1 10.20.20.99
ip dhcp pool DOCTORS
 network 10.20.10.0 255.255.255.0
 default-router 10.20.10.1
 dns-server 10.20.30.10
ip dhcp pool FRONTDESK
 network 10.20.20.0 255.255.255.0
 default-router 10.20.20.1
 dns-server 10.20.30.10
interface GigabitEthernet0/0
 description ISP
 ip address 203.0.113.10 255.255.255.252
 ip nat outside
interface GigabitEthernet0/1
 description CORE
 ip address 10.20.0.1 255.255.255.252
 ip nat inside
ip nat inside source list NAT interface GigabitEthernet0/0 overload
ip route 0.0.0.0 0.0.0.0 203.0.113.9
ip route 10.20.10.0 255.255.255.0 10.20.0.2
ip route 10.20.20.0 255.255.255.0 10.20.0.2
ip route 10.20.30.0 255.255.255.0 10.20.0.2
ip route 10.20.99.0 255.255.255.0 10.20.0.2
ip access-list standard NAT
 permit 10.20.0.0 0.0.255.255` },
      CORE: { t: 'm', x: 50, y: 41, label: 'Ядро', rsa: 1, cfg: `hostname CORE
ip routing
ip domain-name north.local
username admin secret North-2019
spanning-tree vlan 1-4094 priority 4096
vlan 10
 name DOCTORS
vlan 20
 name FRONTDESK
vlan 30
 name SERVERS
vlan 99
 name MGMT
interface GigabitEthernet0/1
 description ACC1 link 1
 switchport mode trunk
 channel-group 1 mode active
interface GigabitEthernet0/2
 description ACC1 link 2
 switchport mode trunk
 channel-group 1 mode active
interface Port-channel1
 description ACC1
interface GigabitEthernet0/3
 description ACC2
 switchport mode trunk
interface GigabitEthernet0/4
 description backup floor 3
 switchport mode access
 switchport access vlan 10
 spanning-tree portfast
 spanning-tree bpduguard enable
interface GigabitEthernet0/10
 description MED server
 switchport mode access
 switchport access vlan 30
 spanning-tree portfast
interface GigabitEthernet0/11
 description admin
 switchport mode access
 switchport access vlan 30
 spanning-tree portfast
interface GigabitEthernet0/12
 description LAB server
 switchport mode access
 switchport access vlan 30
 spanning-tree portfast
interface GigabitEthernet0/24
 description R1
 no switchport
 ip address 10.20.0.2 255.255.255.252
interface Vlan10
 ip address 10.20.10.1 255.255.255.0
 ip helper-address 10.20.0.1
interface Vlan20
 ip address 10.20.20.1 255.255.255.0
 ip helper-address 10.20.0.1
interface Vlan30
 ip address 10.20.30.1 255.255.255.0
interface Vlan99
 ip address 10.20.99.1 255.255.255.0
ip route 0.0.0.0 0.0.0.0 10.20.0.1
line vty 0 4
 login local
 transport input ssh` },
      ACC1: { t: 's', x: 20, y: 59, label: '2 этаж', rsa: 1, ports: ['Fa0/2'], poe: { max: 370, ports: ['Fa0/1', 'Fa0/2', 'Fa0/3', 'Fa0/4'], on: { 'Fa0/4': 13 }, real: { 'Fa0/4': 13 } }, cfg: acc('ACC1', '10.20.99.11') + `
vlan 10
 name DOCTORS
interface GigabitEthernet0/1
 description CORE link 1
 switchport mode trunk
 channel-group 1 mode active
interface GigabitEthernet0/2
 description CORE link 2
 switchport mode trunk
 channel-group 1 mode active
interface Port-channel1
 description CORE
interface FastEthernet0/1
 description room 201
 switchport mode access
 switchport access vlan 10
 spanning-tree portfast
interface FastEthernet0/2
 switchport mode access
 switchport access vlan 10
 spanning-tree portfast
interface FastEthernet0/3
 description room 204
 switchport mode access
 switchport access vlan 10
 spanning-tree portfast
interface FastEthernet0/4
 description wifi hall
 switchport mode access
 spanning-tree portfast` },
      ACC2: { t: 's', x: 80, y: 59, label: '1 этаж', rsa: 1, ports: ['Fa0/4'], cfg: acc('ACC2', '10.20.99.12') + `
vlan 20
 name FRONTDESK
interface GigabitEthernet0/1
 description CORE
 switchport mode trunk
interface FastEthernet0/1
 description frontdesk
 switchport mode access
 switchport access vlan 20
 spanning-tree portfast
interface FastEthernet0/2
 description printer
 switchport mode access
 switchport access vlan 20
 spanning-tree portfast
interface FastEthernet0/3
 description room 105
 switchport mode access
 spanning-tree portfast` },
      ACC3: { t: 's', x: 50, y: 59, label: '3 этаж', at: 7, ports: ['Fa0/2'], cfg: 'hostname ACC3' },
      ADM: { t: 'p', x: 16, y: 41, label: 'Твой ноутбук', pc: { ip: '10.20.30.50', len: 24, gw: '10.20.30.1', dns: '10.20.30.10' } },
      MED: { t: 'v', x: 84, y: 41, label: 'Сервер медкарт', pc: { ip: '10.20.30.10', len: 24, gw: '10.20.30.1', dns: '8.8.8.8' } },
      LAB: { t: 'v', x: 84, y: 23, label: 'Анализы', at: 10, pc: { ip: '10.20.30.20', len: 24, gw: '10.20.30.1', dns: '8.8.8.8' } },
      DOC: { t: 'p', x: 10, y: 77, label: 'Кабинет 201', pc: { dhcp: 1 } },
      REG: { t: 'p', x: 70, y: 77, label: 'Регистратура', pc: { dhcp: 1 } },
      PRN: { t: 'n', x: 90, y: 77, label: 'Принтер', at: 1, pc: { mac: '0017.c8a4.51e0', ip: '10.20.20.50', len: 24, gw: '10.20.20.1', dns: '' } },
      WIFI: { t: 'r', x: 30, y: 77, label: 'Кабинет 204', lock: 1, at: 2, cfg: `hostname WIFI
ip dhcp excluded-address 192.168.0.1 192.168.0.99
ip dhcp pool LAN
 network 192.168.0.0 255.255.255.0
 default-router 192.168.0.1
 dns-server 192.168.0.1
interface FastEthernet0/1
 ip address 192.168.0.1 255.255.255.0
 shutdown` },
      PROC: { t: 'p', x: 50, y: 86, label: 'Процедурная', at: 7, pc: { dhcp: 1 } },
      LTE: { t: 'r', x: 16, y: 5, label: 'Запасной LTE', at: 14, lock: 1, cfg: `hostname LTE
interface GigabitEthernet0/0
 ip address 192.168.8.1 255.255.255.0
 ip nat inside
interface GigabitEthernet0/1
 ip address 198.51.100.42 255.255.255.252
 ip nat outside
ip nat inside source list NAT interface GigabitEthernet0/1 overload
ip route 0.0.0.0 0.0.0.0 198.51.100.41
ip route 10.20.0.0 255.255.0.0 192.168.8.2
ip route 172.16.50.0 255.255.255.0 192.168.8.2
ip access-list standard NAT
 permit any` },
      UZI: { t: 'p', x: 80, y: 95, label: 'Аппарат УЗИ', at: 8, pc: { ip: '172.16.50.10', len: 24, gw: '172.16.50.1', dns: '10.20.30.10' } },
      GUEST: { t: 'p', x: 20, y: 95, label: 'Телефон пациента', at: 9, ap: 1, pc: { dhcp: 1 } },
      USERS: { t: 'v', x: 16, y: 23, label: 'Учётные записи', at: 17, pc: { ip: '10.20.99.20', len: 24, gw: '10.20.99.1', dns: '', rad: { cl: { '10.20.99.1': 'Ward-key-18' }, users: { omer: { pw: 'Lamp-on-the-3rd', priv: 15 }, support: { pw: 'Tea-at-night-6', priv: 15 } } } } },
    },
    links: [['ISP', 'Gi0/0', 'R1', 'Gi0/0'], ['LTE', 'Gi0/0', 'R1', 'Gi0/2', 14], ['LTE', 'Gi0/1', 'ISP', 'Gi0/1', 14], ['R1', 'Gi0/1', 'CORE', 'Gi0/24'], ['CORE', 'Gi0/1', 'ACC1', 'Gi0/1'], ['CORE', 'Gi0/2', 'ACC1', 'Gi0/2'], ['CORE', 'Gi0/3', 'ACC2', 'Gi0/1'], ['CORE', 'Gi0/4', 'ACC3', 'Gi0/1'],
      ['MED', '', 'CORE', 'Gi0/10'], ['ADM', '', 'CORE', 'Gi0/11'], ['LAB', '', 'CORE', 'Gi0/12'], ['DOC', '', 'ACC1', 'Fa0/1'], ['WIFI', 'Fa0/1', 'ACC1', 'Fa0/3'], ['GUEST', '', 'ACC1', 'Fa0/4'],
      ['REG', '', 'ACC2', 'Fa0/1'], ['PRN', '', 'ACC2', 'Fa0/2'], ['UZI', '', 'ACC2', 'Fa0/3'], ['PROC', '', 'ACC3', 'Fa0/1'], ['CORE', 'Gi0/5', 'ACC3', 'Gi0/2', 13], ['USERS', '', 'CORE', 'Gi0/13', 17]],
  },
  tasks: [
    { id: 'clinic-1', kind: 'fault', lvl: 1, topic: 'DHCP relay', title: 'Последний день Эйтана',
      ticket: 'Привет, это Ноа из клиники. Эйтан вчера отработал последний день и развёл врачей и регистратуру по разным сетям, «чтобы было правильно». С 8:00 второй этаж не может открыть медкарты, на компьютерах адрес начинается на 169. Регистратура работает. Телефон Эйтана выключен. Первый приём в 9:00.',
      apply: { CORE: 'interface Vlan10\n no ip helper-address' }, fix: { CORE: 'interface Vlan10\n ip helper-address 10.20.0.1' },
      tests: [{ n: 'Кабинет 201 получает адрес', c: ['dhcp', 'DOC', 'R1|CORE'] }, { n: 'Врач открывает медкарты', c: ['web', 'DOC', 'med.north.example'] }, { n: 'Регистратура открывает медкарты', c: ['web', 'REG', 'med.north.example'] }],
      hints: ['169.254.x.x: запрос DHCP остался без ответа. Адреса раздаёт R1, а он в другой подсети. Кто должен донести до него запрос?', 'Сравни на CORE: show running-config interface Vlan10 и Vlan20. Чего не хватает врачам?', 'interface Vlan10, затем ip helper-address 10.20.0.1.'],
      why: 'Запрос DHCP широковещательный и за пределы VLAN не выходит. Пересылает его шлюз этого VLAN, если на нём указан ip helper-address. На Vlan20 он есть, на Vlan10 его забыли.',
      life: 'Шаг, который чаще всего забывают при заведении нового VLAN. Проверка за полминуты: поставь на ПК статический адрес. Всё заработало, значит дело только в DHCP.',
      reply: '8:52, второй этаж в медкартах. Первый пациент ещё снимал пальто. Эйтану я оставила голосовое: пусть отдыхает.',
      say: 'Второй этаж без медкарт с 7:50, адреса на компьютерах опять начинаются на 169. Первый этаж работает. Ночью в коридоре второго меняли светильники, и все смотрят на потолок. Я смотрю на часы.' },
    { id: 'clinic-2', kind: 'fault', lvl: 1, topic: 'Адресация', title: 'Новый принтер в регистратуре',
      ticket: 'В 11:20 в регистратуру привезли новый принтер, мастер ввёл в него какие-то цифры с наклейки и уехал. С 11:25 Эмили не может открыть ни медкарты, ни почту. Самое обидное, что принтер печатает с её компьютера прекрасно. У врачей всё работает. Компьютер перезагружали дважды.',
      apply: { PRN: { ip: '10.20.20.1' } }, fix: { PRN: { ip: '10.20.20.50' } },
      tests: [{ n: 'Регистратура видит принтер', c: ['ping', 'REG', 'PRN'] }, { n: 'Врач печатает на принтер регистратуры', c: ['ping', 'DOC', 'PRN'] }, { n: 'Регистратура выходит в интернет', c: ['web', 'REG', 'north.example'] }],
      hints: ['Эмили видит соседа по сети, но не видит ничего за шлюзом. Кто на самом деле отвечает по адресу шлюза?', 'arp -a в регистратуре: чей это MAC у 10.20.20.1? Сверь с show mac address-table на ACC2 и загляни в show logging на CORE.', 'Принтеру вписали адрес шлюза. Открой его адаптер и поставь свободный 10.20.20.50.'],
      why: 'Принтеру дали адрес 10.20.20.1, а это шлюз регистратуры на CORE. Компьютер узнал по ARP MAC принтера и отправляет туда все пакеты «наружу».',
      life: 'IOS честно пишет %IP-4-DUPADDR и MAC нарушителя, дальше show mac address-table приводит к порту. В жизни такая поломка мерцает: кто последним ответил на ARP, тот и шлюз.',
      reply: 'Эмили разбирает почту с 11:25, там сорок одно письмо. Наклейку с принтера я содрала.',
      next: 'Доктор Миллер из 204-го с утра в чудесном настроении. На него это не похоже.',
      say: 'Эмили с 14:05 без медкарт и без почты, а печатает как ни в чём не бывало. У врачей медкарты открываются. В 14:00 в принтере меняли картридж, и он после этого долго о чём-то думал. Компьютер Эмили я уже перезагружала.' },
    { id: 'clinic-3', kind: 'fault', lvl: 2, topic: 'DHCP', title: 'Доктору не хватало Wi-Fi',
      ticket: 'С утра на втором этаже опять нет медкарт. Адрес при этом есть, и он не на 169, я теперь проверяю! Но какой-то незнакомый. Первый этаж работает. Из необычного: доктор Миллер из 204-го второй день хвалится, что у него «ловит на полную».',
      apply: { WIFI: 'interface Fa0/1\n no shutdown' }, fix: { ACC1: 'interface Fa0/3\n shutdown' },
      tests: [{ n: 'Кабинет 201 печатает в регистратуре', c: ['ping', 'DOC', 'PRN'] }],
      hints: ['Посмотри ipconfig /all в кабинете 201: из какой сети адрес и какой сервер его выдал?', 'arp -a покажет MAC этого «сервера». Найди его порт: show mac address-table на ACC1.', 'Чужое устройство в порту Fa0/3 на ACC1. interface Fa0/3, затем shutdown.'],
      why: 'Миллер принёс домашний роутер и воткнул его в розетку портом LAN. Роутер стал раздавать адреса 192.168.0.x всему VLAN врачей и отвечает быстрее, чем R1.',
      life: 'Незнакомая подсеть у пользователей почти всегда значит чужой DHCP. Ищут его по MAC шлюза в таблице коммутатора, а насовсем закрывает вопрос DHCP snooping.',
      reply: 'Миллер сдал мне коробочку под расписку. В 204-м стало медленнее, зато у этажа есть медкарты.',
      next: 'Главврач просит, чтобы такое не повторялось. Омер сказал, что у него есть идея.' },
    { id: 'clinic-4', kind: 'fault', lvl: 2, topic: 'DHCP snooping', title: 'Омер поставил защиту',
      ticket: 'Историю с Миллером я рассказала Омеру, это наш приходящий айтишник, он у нас по договору. Вчера вечером он включил на втором этаже защиту «от таких умников». Умников нет, но и адресов на втором этаже нет, снова 169. Защиту, пожалуйста, оставь: главврач её уже одобрил.',
      apply: { ACC1: 'ip dhcp snooping\nip dhcp snooping vlan 10\nno ip dhcp snooping information option\ninterface Port-channel1\n no ip dhcp snooping trust\ninterface Gi0/1\n no ip dhcp snooping trust\ninterface Gi0/2\n no ip dhcp snooping trust' },
      fix: { ACC1: 'interface Port-channel1\n ip dhcp snooping trust' },
      tests: [{ n: 'Защита от чужих роутеров включена', c: ['has', 'ACC1', '', '^ip dhcp snooping$'] }, { n: 'Защита действует в сети врачей', f: n => !!n.gl('ACC1', /^ip dhcp snooping$/) && n.d.ACC1.g.some(l => { const m = /^ip dhcp snooping vlan (\S+)/.exec(l); return m && NetSim.vlist(m[1]).has(10); }) }, { n: 'Розеткам в кабинетах защита не доверяет', x: 'Розетки в кабинетах помечены доверенными, а не должны', f: n => !n.secs('ACC1', /^interface Fast/).some(s => n.L(s, /^ip dhcp snooping trust$/)) }],
      hints: ['Защита отбрасывает ответы DHCP. Все подряд или только с некоторых портов?', 'На ACC1: show ip dhcp snooping и show logging. Какие порты в списке Trusted?', 'Ответы R1 приходят через аплинк. interface Port-channel1, затем ip dhcp snooping trust.'],
      why: 'DHCP snooping пропускает ответы сервера только с доверенных портов. Аплинк к ядру доверенным не сделали, и вместе с чужими отбрасываются ответы нашего R1.',
      life: 'После включения snooping первым делом ставят trust на аплинки. Второй сюрприз из той же серии: опция 82, из-за неё запросы может отбросить relay на ядре. Омер её отключил, и правильно сделал.',
      reply: 'Адреса раздаются, защита стоит. Миллер уже спрашивал, как попасть в список доверенных. Никак.',
      say: 'На втором этаже снова 169, с 8:10. Защиту от чужих роутеров главврач просил не снимать, она у нас с зимы и ни разу не подвела. В субботу этаж мыли паром, и все подозревают уборщиков.' },
    { id: 'clinic-5', kind: 'fault', lvl: 2, topic: 'EtherChannel', title: 'Ускорение второго этажа',
      ticket: 'Врачи жаловались, что снимки открываются долго. Омер в 21:40 написал мне: «Агрегацию на втором этаже перенастроил, будет летать». В 8:00 второй этаж не видит вообще ничего. Кабели на месте, лампочки горят. Омер до шести у другого клиента.',
      apply: { ACC1: 'interface Gi0/1\n channel-group 1 mode on\ninterface Gi0/2\n channel-group 1 mode on', CORE: 'interface Gi0/1\n channel-group 1 mode active\ninterface Gi0/2\n channel-group 1 mode active' },
      fix: { ACC1: 'interface Gi0/1\n channel-group 1 mode active\ninterface Gi0/2\n channel-group 1 mode active' },
      tests: [{ n: 'Второй этаж подключён двумя кабелями сразу', c: ['po', 'ACC1', '*', 2] }],
      hints: ['Кабели целы, а этаж отрезан. К ядру он подключён двумя линками, собранными в один. Договорились ли стороны?', 'show etherchannel summary и на CORE, и на ACC1. Сравни буквы у портов и колонку Protocol.', 'На CORE LACP (active), на ACC1 режим on. На ACC1 на Gi0/1 и Gi0/2: channel-group 1 mode active.'],
      why: 'Режим on собирает канал молча, без протокола. CORE ждёт пакеты LACP, не получает их и выводит оба порта из работы (s, suspended). ACC1 при этом уверен, что у него всё хорошо.',
      life: 'С одной стороны канал SU, с другой SD: это всегда разные режимы. Рабочие пары: active с active или passive, on только с on. На практике везде ставят active.',
      reply: 'Этаж ожил в 8:34, я засекла. Снимки всё ещё думают, но теперь хотя бы есть кому на это жаловаться.',
      say: 'Второй этаж отрезан с 8:00. Оба кабеля на месте, лампочки горят, я сверила с фотографией. Ночью моргало электричество, но первый этаж этого даже не заметил.' },
    { id: 'clinic-6', kind: 'fault', lvl: 2, topic: 'Duplex', title: 'Всё равно медленно',
      ticket: 'Спасибо, второй этаж вернулся. Но снимки открываются по четыре минуты, теперь уже и у врачей, и в регистратуре. Мелкое, вроде расписания, открывается сразу. Омер грешит на сам сервер: старый, мол, пора менять. Сисадмины из лаборатории его проверили, он почти ничем не занят.',
      apply: { CORE: 'interface Gi0/10\n speed 100\n duplex full' }, fix: { CORE: 'interface Gi0/10\n speed auto\n duplex auto' },
      tests: [{ n: 'Снимки с сервера открываются без задержек', c: ['dup', 'CORE', 'Gi0/10'] }],
      hints: ['Пинг ходит, маленькое открывается, большое ползёт. Похоже на потери на каком-то одном линке, общем для всех.', 'На CORE: show interfaces Gi0/10. Посмотри скорость, дуплекс и счётчики CRC. Сравни с соседними портами в show interfaces status.', 'interface Gi0/10, затем speed auto и duplex auto.'],
      why: 'На порту вручную заданы 100 и full, автосогласование выключено. Сетевая карта сервера в режиме auto скорость угадала, а дуплекс угадать нельзя, и по стандарту она выбрала half. Под нагрузкой пошли поздние коллизии и CRC.',
      life: 'Со стороны full растут CRC, со стороны half поздние коллизии. Правило простое: auto с обеих сторон или одинаковые ручные значения с обеих сторон.',
      reply: 'Снимок колена открылся за две секунды вместо четырёх минут. Врач не поверил и открыл его ещё раз.',
      next: 'Почта молчит второй день. У нас так не бывает.',
      say: 'Снимки опять открываются по четыре минуты, на всех этажах. Расписание и талоны при этом появляются сразу. На выходных сервер медкарт чистили от пыли: он теперь блестит и никуда не торопится.' },
    { id: 'clinic-7', kind: 'fault', lvl: 2, topic: 'Native VLAN', title: 'Письма каждые пять минут',
      ticket: 'Эйтан когда-то настроил, чтобы сбои приходили мне на почту. С ночи каждые пять минут пишет: «Коммутатор 1 этажа недоступен». Но первый этаж работает, Эмили записывает пациентов! Омер уверен, что врёт сама программа с письмами, и предлагает её выключить. За ночь пришло 94 письма.',
      apply: { ACC2: 'interface Gi0/1\n switchport trunk native vlan 99', CORE: 'interface Gi0/3\n no switchport trunk native vlan' }, fix: { ACC2: 'interface Gi0/1\n no switchport trunk native vlan' },
      tests: [{ n: 'Коммутатор первого этажа отвечает мониторингу', c: ['ping', 'ADM', 'ACC2'] }, { n: 'На коммутатор первого этажа можно зайти', c: ['tcp', 'ADM', 'ACC2', 22] }, { n: 'На коммутатор второго этажа можно зайти', c: ['tcp', 'ADM', 'ACC1', 22] }],
      hints: ['Пользователи работают, не отвечает только адрес самого коммутатора. Он живёт в VLAN 99. Что происходит с этим VLAN на транке?', 'show interfaces trunk на обеих сторонах, колонка Native vlan. И show logging: коммутаторы сами друг на друга жалуются.', 'На ACC2: interface Gi0/1, затем no switchport trunk native vlan.'],
      why: 'На ACC2 VLAN 99 стал native и уходит в транк без тега. На CORE кадры без тега попадают в VLAN 1. Управление провалилось не в тот VLAN, к тому же PVST+ видит чужой номер VLAN в BPDU и блокирует на этом порту оба: 1 и 99. А регистратура едет с тегом 20 и ничего не заметила.',
      life: 'Native VLAN меняют на обоих концах транка в одно окно работ. Предупреждение %CDP-4-NATIVE_VLAN_MISMATCH сыплется в лог раз в минуту, его трудно не заметить, если лог кто-то читает.',
      reply: 'За час ни одного письма. Девяносто четыре старых я удалила разом, с большим удовольствием.',
      next: 'Маляры ушли с третьего этажа. Главврач уже водит туда гостей.',
      say: 'Письма вернулись: «Коммутатор 1 этажа недоступен», каждые пять минут, с 23:40. Эмили при этом записывает пациентов. Я бы отключила рассылку, но однажды она оказалась права.' },
    { id: 'clinic-8', kind: 'build', lvl: 3, topic: 'Новый этаж', title: 'Открываем третий этаж',
      ticket: 'В понедельник открываем третий этаж! Эйтан перед уходом оставил листок, переписываю как есть: «Коммутатор ACC3 воткнут портом Gi0/1 в CORE Gi0/4. VLAN 40, сеть 10.20.40.0/24, шлюз на CORE 10.20.40.1. Адреса раздаёт R1, DNS 10.20.30.10. Компьютер в ACC3 Fa0/1». Монтажник говорит, что кабель включил, но на порту в ядре темно.',
      apply: {}, fix: {
        CORE: 'vlan 40\n name TREATMENT\ninterface Gi0/4\n description ACC3\n no spanning-tree bpduguard\n no spanning-tree portfast\n switchport mode trunk\n shutdown\n no shutdown\ninterface Vlan40\n ip address 10.20.40.1 255.255.255.0\n ip helper-address 10.20.0.1',
        ACC3: 'vlan 40\n name TREATMENT\ninterface Gi0/1\n description CORE\n switchport mode trunk\ninterface Fa0/1\n switchport mode access\n switchport access vlan 40\n spanning-tree portfast',
        R1: 'ip dhcp excluded-address 10.20.40.1 10.20.40.20\nip dhcp pool TREATMENT\n network 10.20.40.0 255.255.255.0\n default-router 10.20.40.1\n dns-server 10.20.30.10\nip route 10.20.40.0 255.255.255.0 10.20.0.2' },
      tests: [{ n: 'Процедурная получает адрес от R1', c: ['dhcp', 'PROC', 'R1'] }, { n: 'В процедурной открываются медкарты', c: ['web', 'PROC', 'med.north.example'] }, { n: 'В процедурной открывается сайт клиники', c: ['web', 'PROC', 'north.example'] }],
      hints: ['Сначала подними порт Gi0/4 на CORE: show interfaces status err-disabled и show logging объяснят, почему он погас.', 'Порт готовили под компьютер: access, portfast и bpduguard. Для коммутатора нужен trunk без bpduguard, потом shutdown и no shutdown. Дальше VLAN 40 на обоих коммутаторах и Vlan40 на CORE с ip helper-address.', 'На R1 нужны пул TREATMENT и обратный маршрут ip route 10.20.40.0 255.255.255.0 10.20.0.2. Без маршрута R1 не сможет ответить даже на запрос DHCP.'],
      why: 'Порт с bpduguard увидел BPDU нового коммутатора и выключился, для этого защита и стоит. А новая подсеть требует работы в трёх местах: VLAN и транк на доступе, шлюз с relay на ядре, пул и обратный маршрут на роутере.',
      life: 'Чек-лист новой подсети: VLAN, транк, SVI, helper, пул, маршрут обратно, NAT. Забытый обратный маршрут коварен: с ядра до R1 пинг есть, а клиенты молчат.',
      reply: 'Третий этаж открыли в понедельник, как и обещали. Первый пациент заблудился, но это уже к табличкам.',
      next: 'В 105-й внесли ящик размером со шкаф. На нём написано: «Не вскрывать без инженера».' },
    { id: 'clinic-9', kind: 'fault', lvl: 2, topic: 'Маршрутизация', title: 'УЗИ без облака',
      ticket: 'В 105-м поставили новый аппарат УЗИ. Инженер от производителя сказал, что сеть у аппарата своя, 172.16.50.0/24, по-другому гарантия не действует, и всё вбил сам вместе с Омером. Снимок на наш сервер сохраняется. А отправка в облачный архив не идёт: «нет связи с cloud.north.example». Инженер улетел в Денвер.',
      apply: { CORE: 'vlan 50\n name ULTRASOUND\ninterface Vlan50\n ip address 172.16.50.1 255.255.255.0', ACC2: 'vlan 50\n name ULTRASOUND\ninterface Fa0/3\n switchport mode access\n switchport access vlan 50', R1: 'ip access-list standard NAT\n permit 172.16.50.0 0.0.0.255' },
      fix: { R1: 'ip route 172.16.50.0 255.255.255.0 10.20.0.2' },
      tests: [{ n: 'Аппарат УЗИ видит сервер медкарт', c: ['web', 'UZI', 'med.north.example'] }, { n: 'Аппарат УЗИ отправляет снимки в облако', c: ['web', 'UZI', 'cloud.north.example'] }, { n: 'Аппарат отвечает на адресе из гарантии, 172.16.50.10', c: ['ping', 'R1', '172.16.50.10'] }],
      hints: ['Аппарат находит адрес облака и доходит до ядра. Где теряется пакет, по дороге туда или обратно? Запусти tracert.', 'На CORE сравни ping 10.20.0.1 и ping 10.20.0.1 source Vlan50. Потом на R1 посмотри show ip route 172.16.50.10.', 'R1 не знает, где живёт 172.16.50.0. ip route 172.16.50.0 255.255.255.0 10.20.0.2.'],
      why: 'CORE по маршруту по умолчанию отдаёт пакеты аппарата роутеру, и NAT их пропускает. Ответы из облака R1 вернуть не может: маршрута к 172.16.50.0/24 нет, и он отправляет их обратно провайдеру.',
      life: 'Маршрут нужен в обе стороны. ping с опцией source с интерфейса новой подсети находит эту ошибку сразу, обычный ping с ядра её прячет: он уходит со «знакомого» адреса.',
      reply: 'Первый снимок ушёл в облако за сорок секунд. Инженеру в Денвер я отправила фото экрана, без подписи.' },
    { id: 'clinic-10', kind: 'build', lvl: 3, topic: 'Гости и ACL', title: 'Wi-Fi для пациентов',
      ticket: 'Пациенты ждут приёма и просят Wi-Fi. Точку повесили в холле второго этажа, порт Fa0/4 на ACC1. Омер выделил VLAN 60 и сеть 10.20.60.0/24, шлюз на CORE. Условие главврача, и моё тоже: ни медкарт, ни врачей, ни аппарата УЗИ гости видеть не должны. Только интернет. DNS пусть будет 8.8.8.8, а не наш.',
      apply: {}, fix: {
        ACC1: 'vlan 60\n name GUEST\ninterface Fa0/4\n switchport mode access\n switchport access vlan 60',
        CORE: 'vlan 60\n name GUEST\nip access-list extended GUEST-IN\n permit udp any any eq bootps\n deny ip any 10.20.0.0 0.0.255.255\n deny ip any 172.16.50.0 0.0.0.255\n permit ip any any\ninterface Vlan60\n ip address 10.20.60.1 255.255.255.0\n ip helper-address 10.20.0.1\n ip access-group GUEST-IN in',
        R1: 'ip dhcp excluded-address 10.20.60.1 10.20.60.20\nip dhcp pool GUEST\n network 10.20.60.0 255.255.255.0\n default-router 10.20.60.1\n dns-server 8.8.8.8\nip route 10.20.60.0 255.255.255.0 10.20.0.2' },
      tests: [{ n: 'Телефон пациента получает адрес', c: ['dhcp', 'GUEST', 'R1'] }, { n: 'У пациента открывается сайт клиники', c: ['web', 'GUEST', 'north.example'] }, { n: 'Пациент не достаёт до медкарт', x: 'Пациент достаёт до медкарт, а не должен', c: ['iso', 'GUEST', 'MED', [22, 53, 80, 443, 3389]] }, { n: 'Пациент не видит компьютеры врачей', x: 'Пациент видит компьютеры врачей, а не должен', c: ['iso', 'GUEST', 'DOC'] }, { n: 'Пациент не видит аппарат УЗИ', x: 'Пациент видит аппарат УЗИ, а не должен', c: ['iso', 'GUEST', 'UZI'] }, { n: 'Пациент не видит регистратуру и принтер', x: 'Пациент видит регистратуру или принтер, а не должен', f: n => n.test({ c: ['iso', 'GUEST', 'REG'] }) && n.test({ c: ['iso', 'GUEST', 'PRN'] }) }],
      hints: ['Повтори маршрут третьего этажа: VLAN на ACC1 и CORE, порт, Vlan60 с relay, пул и маршрут на R1. Потом займись запретами.', 'Запреты ставятся расширенным ACL на Vlan60 в направлении in. Первой строкой разреши DHCP: permit udp any any eq bootps.', 'Дальше deny ip any 10.20.0.0 0.0.255.255, deny ip any 172.16.50.0 0.0.0.255, permit ip any any. И ip access-group GUEST-IN in на Vlan60.'],
      why: 'Ядро маршрутизирует между всеми своими VLAN, поэтому отдельный VLAN сам по себе никого не изолирует. Режет доступ только ACL на входе в шлюз гостей. Про 172.16.50.0 легко забыть: аппарат живёт вне общего плана адресов.',
      life: '«Мы же вынесли гостей в отдельный VLAN» говорят на половине аудитов, где с гостевого Wi-Fi открывается 1С. Проверяй изоляцию сам, с телефона.',
      reply: 'В холле тишина, все в телефонах. За утро никто не спросил, скоро ли его очередь.',
      next: 'На той неделе придут смотреть, как мы храним персональные данные. Папки я уже расставила по алфавиту.' },
    { id: 'clinic-11', kind: 'fault', lvl: 2, topic: 'ACL', title: 'Результаты анализов',
      ticket: 'После проверки по персональным данным Омер ограничил регистратуру: медкарты можно, остальное на серверах нельзя. Сегодня лаборатория поставила у нас свой сервер, lab.north.example. Омер разрешение для Эмили добавил, у меня и скриншот есть. У Эмили не открывается, у врачей открывается. Ограничения не снимай: проверяющие обещали вернуться через месяц.',
      apply: { CORE: 'no ip access-list extended REG-IN\nip access-list extended REG-IN\n permit udp any any eq bootps\n permit udp any host 10.20.30.10 eq domain\n permit tcp any host 10.20.30.10 eq 443\n permit tcp any 10.20.30.0 0.0.0.255 established\n deny ip any 10.20.30.0 0.0.0.255\n permit ip any any\n permit tcp any host 10.20.30.20 eq 443\ninterface Vlan20\n ip access-group REG-IN in' },
      fix: { CORE: 'ip access-list extended REG-IN\n no 70\n 35 permit tcp any host 10.20.30.20 eq 443' },
      tests: [{ n: 'Эмили открывает результаты анализов', c: ['web', 'REG', 'lab.north.example'] }, { n: 'Врач открывает результаты анализов', c: ['web', 'DOC', 'lab.north.example'] }, { n: 'Регистратуре закрыт рабочий стол сервера медкарт', x: 'Регистратуре открыт рабочий стол сервера медкарт, а должен быть закрыт', c: ['deny', 'REG', 'MED', 3389] }, { n: 'Регистратуре закрыт рабочий стол сервера анализов', x: 'Регистратуре открыт рабочий стол сервера анализов, а должен быть закрыт', c: ['deny', 'REG', 'LAB', 3389] }, { n: 'Пациент не достаёт до сервера анализов', x: 'Пациент достаёт до сервера анализов, а не должен', c: ['iso', 'GUEST', 'LAB', [22, 443, 3389]] }],
      hints: ['Разрешение и правда есть. Вопрос, доходит ли до него очередь.', 'Попробуй открыть lab.north.example из регистратуры и посмотри на CORE show access-lists REG-IN: у какой строки растут совпадения?', 'Строка 70 стоит после запрета в строке 50. no 70, затем 35 permit tcp any host 10.20.30.20 eq 443.'],
      why: 'ACL читается сверху вниз до первого совпадения. Новая строка дописалась в конец, после deny ip any 10.20.30.0 0.0.0.255, и до неё пакет не доходит.',
      life: 'IOS всегда дописывает новую строку в хвост списка. Перед правкой посмотри номера через show access-lists и укажи номер явно. Счётчики совпадений сразу показывают, какая строка сработала.',
      reply: 'Эмили распечатала первый анализ. И показала мне, что на рабочий стол сервера её не пускает. Пробовала она охотно.',
      next: 'Главный коммутатор гудит громче обычного. Гарантия на него кончается через месяц.',
      say: 'Эмили не видит результатов анализов, а врачи видят. Медкарты у неё открываются. Список доступа для регистратуры недавно привели в порядок, теперь в нём всё по темам, хоть в рамку вешай. Сами ограничения остаются.' },
    { id: 'clinic-12', kind: 'fault', lvl: 2, topic: 'L3-коммутатор', title: 'Ночная замена ядра',
      ticket: 'Ночью по гарантии поменяли главный коммутатор. Омер перенёс настройки из распечатки Эйтана, до четырёх утра. Сейчас 7:15. Эмили печатает на свой принтер, а медкарты не открываются ни у кого, интернета нет, УЗИ не сохраняет снимки. Омер сверил по листу: адреса все на месте. Он спит в ординаторской, будить жалко, но могу.',
      apply: { CORE: 'no ip routing' }, fix: { CORE: 'ip routing' },
      tests: [{ n: 'Процедурная печатает в регистратуре', c: ['ping', 'PROC', 'PRN'] }],
      hints: ['Внутри своей подсети всё живо, между подсетями глухо. Чья это работа?', 'Из кабинета 201 шлюз пингуется, а сервер медкарт за ним нет. На CORE набери show ip route и посмотри, похоже ли это на таблицу маршрутов.', 'На CORE в режиме конфигурации: ip routing.'],
      why: 'На многих коммутаторах третьего уровня маршрутизация по умолчанию выключена. Строку ip routing при переносе пропустили: адреса на VLAN отвечают, но пакеты между ними ядро не пересылает.',
      life: 'show ip route со словами «Default gateway is not set» вместо таблицы выдаёт это сразу. После замены железа сравнивай конфигурации построчно, а копию держи в файле, а не на бумаге.',
      reply: '7:48, медкарты открылись на всех этажах. Омера я не разбудила, только накрыла пледом.',
      say: '7:05. Эмили печатает на своём принтере, и это всё, что работает: медкарт нет ни у кого, интернета нет, УЗИ копит снимки у себя. Главный коммутатор ночью обновился и поднялся, лампочки у него ровные. Омер едет, но стоит в пробке.' },
    { id: 'clinic-13', kind: 'fault', lvl: 3, topic: 'TCP и порты', title: 'Требование страховой',
      ticket: 'В соседней клинике вирус через сервер вылез в интернет и выкачал карты. Наша страховая прислала требование: серверы сами никуда не ходят, только отвечают тем, кто пришёл. Омер вчера закрыл их сеть фильтром. Список показал: каждая строчка разрешает именно то, что нужно, и 443 там есть. А медкарты не открываются ни с одного этажа, и анализы тоже. Омер проверял с твоего ноутбука в серверной, оттуда всё прекрасно! Фильтр должен остаться, страховая придёт в четверг.',
      apply: { CORE: 'ip access-list extended SRV-IN\n permit ip host 10.20.30.50 any\n permit udp any eq domain any\n permit udp any any eq domain\n permit icmp any any\n permit tcp any any eq 443\ninterface Vlan30\n ip access-group SRV-IN in' }, fix: { CORE: 'ip access-list extended SRV-IN\n no permit tcp any any eq 443\n permit tcp any eq 443 any' },
      tests: [{ n: 'Кабинет 201 открывает медкарты', c: ['web', 'DOC', 'med.north.example'] }, { n: 'Регистратура открывает анализы', c: ['web', 'REG', 'lab.north.example'] }, { n: 'Фильтр на сети серверов стоит', c: ['has', 'CORE', 'interface Vlan30', '^ip access-group \\S+ in$'] }, { n: 'Фильтр серверов не пропускает всё подряд', c: ['tight', 'CORE', 'Vlan30'] }, { n: 'Сервер медкарт сам не открывает сайты в интернете', x: 'Сервер медкарт сам открывает сайты в интернете, а не должен', f: n => !n.talk('MED', '198.51.100.20', { proto: 'tcp', port: 443 }).ok }],
      hints: ['Фильтр стоит на входе из сети серверов, то есть видит только то, что серверы отправляют. Нарисуй ответ сервера кабинету 201: какой порт в нём у отправителя, а какой у получателя?', 'Кабинет пришёл на порт 443 со своего случайного, скажем 49152. В ответе всё наоборот: источник 443, получатель 49152. Найди в show access-lists SRV-IN строку про 443 и посмотри, с какой стороны стоит порт.', 'На CORE: ip access-list extended SRV-IN, затем no permit tcp any any eq 443 и permit tcp any eq 443 any. Или вместо второй строки permit tcp any any established.'],
      why: 'Запись permit tcp any any eq 443 говорит о порте получателя. Это запросы самих серверов к чужим сайтам, то есть как раз то, что просили закрыть. А ответы врачам уходят с порта 443 на случайный порт компьютера, и для них в списке строки не было. SYN от кабинета до сервера доходил, SYN-ACK погибал на обратном пути. Ноутбук в серверной стоит в той же сети, его трафик через ядро не идёт.',
      life: 'Перед каждой строкой ACL спроси себя: в какую сторону летит пакет, который здесь проверяют? Порт сервера стоит у получателя по пути к серверу и у отправителя по пути назад. Слово established пропускает только пакеты с флагом ACK или RST. Первый SYN так не пройдёт, поэтому сам сервер соединение не откроет. Для UDP этого слова нет, соединений там не бывает.',
      reply: 'Страховая прошлась по списку и поставила подпись. Спросили, кто делал, хотят такой же в трёх клиниках. Омер молча показал на тебя.',
      next: 'На третий этаж едет эндоскоп. Врачи уже спорят, кто первый.',
      say: 'У нас всё открывается, и всё равно беда. Страховая прислала повторную проверку: сервер медкарт сам ходит на чужие сайты, а договаривались, что не будет. Ответ ждут до 16:00. Фильтр на серверах есть, я видела его своими глазами.' },
    { id: 'clinic-14', kind: 'fault', lvl: 2, topic: 'EtherChannel', title: 'Второй кабель не помог',
      ticket: 'На третьем этаже поставили эндоскоп, он пишет видео прямо на сервер медкарт. Два врача одновременно, и запись начинает отставать. Омер сказал, что одного кабеля на этаж мало, и во вторник проложил второй. Обещал: «Теперь этаж подключён двумя кабелями как одним, вдвое шире». Ничего не сломалось, спасибо ему, но и не ускорилось. Инженер эндоскопа посмотрел и говорит, что второй кабель у нас просто висит. Омер обиделся: он всё сделал по инструкции и обе стороны настроил совершенно одинаково.',
      apply: { CORE: 'interface Gi0/4\n switchport mode trunk\n no switchport trunk allowed vlan\n channel-group 3 mode auto\ninterface Gi0/5\n description ACC3 link 2\n switchport mode trunk\n channel-group 3 mode auto\ninterface Port-channel3\n description ACC3\n switchport mode trunk', ACC3: 'interface Gi0/1\n switchport mode trunk\n no switchport trunk allowed vlan\n channel-group 1 mode auto\ninterface Gi0/2\n description CORE link 2\n switchport mode trunk\n channel-group 1 mode auto\ninterface Port-channel1\n description CORE\n switchport mode trunk' },
      fix: { CORE: 'interface Gi0/4\n channel-group 3 mode active\ninterface Gi0/5\n channel-group 3 mode active', ACC3: 'interface Gi0/1\n channel-group 1 mode active\ninterface Gi0/2\n channel-group 1 mode active' },
      tests: [{ n: 'Третий этаж подключён двумя кабелями сразу', c: ['po', 'ACC3', '*', 2] }, { n: 'Процедурная открывает медкарты', c: ['web', 'PROC', 'med.north.example'] }],
      hints: ['Оба кабеля горят, но работает один. Спроси сам агрегат: show etherchannel summary на CORE и на ACC3. Какие буквы стоят у портов?', 'Буква I значит, что порт сам по себе и в агрегат не вошёл, а лишний путь закрыл STP. Посмотри режим в show run на обеих сторонах. Что это за протокол и кто из двоих начинает разговор?', 'auto это PAgP, и он только отвечает. На CORE: interface range Gi0/4 - 5, channel-group 3 mode active. На ACC3 то же с Gi0/1 - 2 и группой 1. Проверь show etherchannel summary: у обоих портов должна стоять P.'],
      why: 'На обоих концах стоял режим auto. Это PAgP, протокол Cisco, и такая сторона ждёт, пока сосед заговорит первым, и оба вежливо молчали. Порты остались поодиночке, получилась петля из двух линий, и STP одну из них закрыл. Поэтому всё работало, но на одном кабеле. Хватило бы desirable на одном конце. Но второй этаж уже собран на LACP, active с обеих сторон, и держать в одной сети два протокола незачем.',
      life: 'Пары запомни так: в LACP один конец active, другой active или passive; в PAgP один desirable, другой desirable или auto; on работает только с on. Двое ждущих канал не соберут. И не обещай врачам двойную скорость для одного файла: каждый поток идёт по одной линии. Канал помогает, когда потоков несколько, как здесь, с двумя врачами. Какие адреса делят потоки, показывает show etherchannel load-balance.',
      reply: 'Два врача пишут одновременно, и ничего не отстаёт. Омер сказал: «Одинаково ещё не значит правильно». Записал себе на стикер.',
      say: 'Эндоскоп на третьем этаже снова отстаёт, когда врачей двое. По одному всё хорошо. Этаж подключён двумя кабелями, оба горят зелёным, я поднималась и считала.' },
    { id: 'clinic-15', kind: 'fault', lvl: 2, topic: 'Плавающий маршрут', title: 'Пятьдесят гигабайт за два дня',
      ticket: 'В августе у провайдера была авария, и мы полдня записывали пациентов в тетрадь. Поэтому Омер купил коробочку с сим-картой: если кабель пропадёт, клиника пойдёт через неё. Во вторник поставил, показал, что она работает, я его похвалила. Сегодня пишет мобильный оператор: пакет на 50 гигабайт кончился, дальше по тарифу. Аварии при этом не было! Провайдер говорит, что наш кабель исправен и по нему почти ничего не ходит. Снимки УЗИ едут в облако втрое дольше. Омер уверен, что дело не в нём: он специально дал основному каналу приоритет вдвое больше, чем запасному. Коробочку не выбрасывай, тетрадь я больше не хочу.',
      apply: { ISP: 'interface GigabitEthernet0/1\n ip address 198.51.100.41 255.255.255.252', R1: 'interface GigabitEthernet0/2\n description LTE backup\n ip address 192.168.8.2 255.255.255.0\n no shutdown\nno ip route 0.0.0.0 0.0.0.0\nip route 0.0.0.0 0.0.0.0 203.0.113.9 20\nip route 0.0.0.0 0.0.0.0 192.168.8.1 10' },
      fix: { R1: 'no ip route 0.0.0.0 0.0.0.0 203.0.113.9\nno ip route 0.0.0.0 0.0.0.0 192.168.8.1\nip route 0.0.0.0 0.0.0.0 203.0.113.9\nip route 0.0.0.0 0.0.0.0 192.168.8.1 10' },
      tests: [{ n: 'Снимки УЗИ уходят в облако по кабелю провайдера', f: n => via(n, 'UZI', '198.51.100.20', 'ISP') && !via(n, 'UZI', '198.51.100.20', 'LTE') }, { n: 'Врачи ходят на сайты по кабелю провайдера', f: n => via(n, 'DOC', '198.51.100.10', 'ISP') && !via(n, 'DOC', '198.51.100.10', 'LTE') }, { n: 'Если кабель провайдера пропадёт, клиника останется в сети', x: 'Без кабеля провайдера клиника остаётся без интернета, а должна перейти на запасной канал', f: n => cut(n, 'R1', 'GigabitEthernet0/0', n => via(n, 'CORE', '198.51.100.20', 'LTE')) }],
      hints: ['Кабель цел, а трафик идёт мимо. Кто выбирает дорогу наружу? Набери на R1 show ip route и посмотри, куда ведёт Gateway of last resort.', 'В таблице только один маршрут по умолчанию, а записано их два: show running-config, строки ip route 0.0.0.0. Последнее число это административное расстояние. Какое из двух побеждает?', 'Расстояние 10 ближе, чем 20. На R1 убери обе строки через no и впиши: ip route 0.0.0.0 0.0.0.0 203.0.113.9 и ip route 0.0.0.0 0.0.0.0 192.168.8.1 10.'],
      why: 'Последнее число в ip route это административное расстояние, а не приоритет: побеждает меньшее. Омер дал кабелю 20, модему 10, и роутер честно отправил всё в модем. Маршрут с 20 в таблице даже не виден, он появится, только если исчезнет первый. Удалить модемный маршрут нельзя: клиника снова останется с тетрадью при первой аварии. Правильно наоборот: у кабеля обычное расстояние 1, у модема больше. Такой маршрут называют плавающим, он всплывает, когда основной пропал.',
      life: 'Больше значит главнее в HSRP и при выборе DR, а в расстояниях, стоимости и STP главнее меньшее, отсюда и путаница. Запасной канал проверяют дважды: сейчас трафик идёт не через него, а при вынутом кабеле идёт. И помни его слабое место: маршрут уходит из таблицы, когда гаснет порт. Если порт горит, а у провайдера авария дальше, роутер ничего не заметит. Для этого к маршруту привязывают проверку, ip sla и track.',
      reply: 'За вечер по сим-карте прошло ноль. Омер выдернул кабель на минуту, и регистратура даже не заметила. Тетрадь унесла домой, дочке рисовать.',
      say: 'Мобильный оператор желает мне доброго дня и пишет, что половина пакета израсходована. Аварий не было, кабель провайдера цел, а снимки едут в облако медленно. Коробочку с сим-картой не убирай, она у нас на чёрный день.' },
    { id: 'clinic-16', kind: 'fault', lvl: 2, topic: 'DHCP', title: 'Архив не узнаёт процедурную',
      ticket: 'Архив видео с эндоскопа принимает записи только с одного адреса, с 10.20.40.15, так его поставила фирма. Омер когда-то закрепил этот адрес за компьютером в процедурной, и мы про это забыли. На той неделе в компьютере сгорела сетевая карта, мастер вставил новую. Сеть есть, медкарты и сайты открываются, а архив пишет «неизвестное устройство». Омер вписал адрес в компьютер руками, архив заработал, но у нас правило: все компьютеры получают настройки сами. Иначе после каждой замены я ищу бумажку. Поэтому он вернул как было. Сделай, чтобы компьютер сам получал свой адрес.',
      apply: { R1: 'ip dhcp pool ENDO\n host 10.20.40.15 255.255.255.0\n client-identifier 013c.5282.ad03.01\n default-router 10.20.40.1\n dns-server 10.20.30.10', PROC: { mac: '9c7b.ef24.61d0' } },
      fix: { R1: 'ip dhcp pool ENDO\n client-identifier 019c.7bef.2461.d0' },
      tests: [{ n: 'Процедурная получает настройки от роутера, а не вручную', c: ['dhcp', 'PROC', 'R1'] }, { n: 'Архив узнаёт компьютер в процедурной', x: 'У компьютера в процедурной не тот адрес, архив его не принимает', c: ['addr', 'PROC', '10.20.40.15'] }],
      hints: ['Сеть у компьютера есть, а адрес не тот. Кто раздаёт адреса третьему этажу и по какой примете он отличает процедурную от остальных?', 'На R1 посмотри show running-config, пул ENDO, строка client-identifier. Потом show ip dhcp binding: под каким номером пришёл компьютер сейчас? Сравни с ipconfig /all на нём.', 'Номер это 01 и MAC карты. На R1 посмотри в show ip dhcp binding, какой адрес у компьютера сейчас, и сбрось его: clear ip dhcp binding АДРЕС. Потом ip dhcp pool ENDO и client-identifier 019c.7bef.2461.d0. На компьютере ipconfig /release и ipconfig /renew.'],
      why: 'Адрес закреплён не за компьютером, а за его сетевой картой. В пуле ENDO записан client-identifier старой: 01 и её MAC. Новая карта называет другой номер, и роутер честно выдаёт ей адрес из общего пула. Прописать адрес на компьютере вручную опасно: 10.20.40.15 живёт только в голове Омера, и при следующей замене всё повторится. Поправь номер в резервировании и обнови аренду. 01 в начале это тип, Ethernet. Без него IOS запись не узнает, если клиент представляется по client-id, как Windows.',
      life: 'Резервирование удобнее статики: шлюз и DNS меняются в одном месте. Но у него есть обратная сторона, и её пишут в карточку оборудования: меняешь карту или док-станцию, меняй MAC в резервировании. Точный номер не набирай с наклейки, возьми из show ip dhcp binding. На Windows проверь ещё, не включены ли случайные аппаратные адреса у Wi-Fi: они ломают резервирование сами собой.',
      reply: 'Архив принял запись, эндоскоп доволен, врач тоже. Бумажку с адресом я всё-таки сохранила. На всякий случай.',
      next: 'Фирма, которая делала нам медкарты, обещает сюрприз. Эмили на всякий случай точит карандаши.',
      say: 'Архив эндоскопа не узнаёт процедурную: «неизвестное устройство». Сеть там есть, медкарты открываются. Компьютер возили в ремонт, вернулся тихий и чистый. Правило прежнее: руками адрес не вписывать, пусть получает сам.' },
    { id: 'clinic-17', kind: 'fault', lvl: 3, topic: 'TCP и порты', title: 'Запись на приём',
      ticket: 'Фирма, которая делала нам медкарты, поставила на тот же сервер новую программу, запись на приём. Адрес прежний, med.north.example, только в конце надо дописать :8443. На самом сервере она открывается, я видела своими глазами. А у врачей крутится колёсико, у регистратуры тоже. Омер сказал: «Это фильтр, сейчас открою», дописал строчку про 8443 и уехал. Лучше не стало. С понедельника вся запись идёт через программу, а Эмили уже отнесла бумажный журнал в архив. Одна просьба: всё, что раньше закрыли от регистратуры и от самого сервера, пусть так и остаётся. Страховая обещала зайти ещё раз.',
      apply: { CORE: 'ip access-list extended REG-IN\n 45 permit tcp any eq 8443 host 10.20.30.10' },
      fix: { CORE: 'ip access-list extended SRV-IN\n 55 permit tcp any eq 8443 any\nip access-list extended REG-IN\n no 45\n 36 permit tcp any host 10.20.30.10 eq 8443' },
      tests: [{ n: 'Врачи открывают запись на приём', c: ['tcp', 'DOC', 'MED', 8443] }, { n: 'Процедурная открывает запись на приём', c: ['tcp', 'PROC', 'MED', 8443] }, { n: 'Регистратура открывает запись на приём', c: ['tcp', 'REG', 'MED', 8443] }, { n: 'Пациентам запись изнутри закрыта', x: 'Телефон пациента из гостевой сети достаёт до сервера медкарт по порту 8443, а не должен', c: ['deny', 'GUEST', 'MED', 8443] }],
      hints: ['Не открывается ни у кого, даже у врачей, а на их сети фильтра нет. Значит, дело не только в строчке Омера. Мимо какого списка проходят все, и врачи, и регистратура? Подумай об ответах сервера.', 'Набери на CORE show access-lists. SRV-IN смотрит на то, что сервер отправляет: ответ уходит С порта 8443. REG-IN смотрит на запросы регистратуры: они идут НА порт 8443. Где в каждой строке стоит порт, до адреса получателя или после?', 'На CORE: ip access-list extended SRV-IN, 55 permit tcp any eq 8443 any. Потом ip access-list extended REG-IN, no 45 и 36 permit tcp any host 10.20.30.10 eq 8443. Номер должен быть меньше 50, там стоит deny.'],
      why: 'На дороге к серверу два фильтра, и новый порт не знал ни один. Запросы врачей доходили до сервера, а ответы гибли на SRV-IN: там разрешён только исходный порт 443. Регистратуре мешал ещё и REG-IN. Омер угадал список, но порт написал у источника, а запрос идёт на 8443, поэтому совпадений у его строки ноль. После правки SRV-IN врачи заходят, а регистратура по-прежнему ждёт, и это главный знак: разные люди стоят за разными фильтрами, причина была не одна. Снять фильтр с серверов нельзя: сервер опять сможет ходить в интернет сам.',
      life: 'Новую программу проверяют от каждой группы людей, а не с одного компьютера. Если починка помогла половине, не ищи ошибку в ней, ищи, чем отличается вторая половина. Счётчики в show access-lists отвечают быстрее догадок: набери clear access-list counters, попроси человека открыть страницу и посмотри, какая строка выросла. И запомни пару: в сторону сервера порт стоит после адреса получателя, в обратную сторону после адреса источника.',
      reply: 'Первым записался мой сосед, к окулисту. Врачи видят, регистратура видит. Омер просил передать, что строчка у него была почти правильная.',
      next: 'Страховая прислала анкету. Вопрос номер один: «Кто знает пароль от вашей сети?» Я пишу список, он уже на второй странице.' },
    { id: 'clinic-18', kind: 'build', lvl: 3, topic: 'AAA', title: 'Кто знает пароль',
      ticket: 'Страховая спросила, кто может зайти на наш главный коммутатор. Я честно написала: Омер, ты и все, кому Эйтан за шесть лет говорил пароль. Он там один на всех, admin и North-2019. И сам Эйтан, конечно, хотя он уволился. Ответ: «До пятницы сделать вход по личным именам». Омер поставил в серверной маленький сервер учётных записей, это RADIUS, адрес 10.20.99.20, порты обычные, 1812 и 1813, ключ Ward-key-18. Имена там уже есть: omer с паролем Lamp-on-the-3rd и support с паролем Tea-at-night-6, это твоё. Оба должны сразу попадать в полные права. Общий admin пусть исчезнет. И ещё главврач спросил: «А если этот ваш сервер сломается?» На такой случай заведи одну запись, sealed с паролем Cabinet-12-blue, я положу её в конверт и в сейф. Пока сервер жив, конверт работать не должен. Начни с главного коммутатора, этажи потом.',
      apply: { CORE: 'interface Gi0/13\n description accounts server\n switchport mode access\n switchport access vlan 99\n spanning-tree portfast' },
      fix: { CORE: 'radius server ACCOUNTS\n address ipv4 10.20.99.20 auth-port 1812 acct-port 1813\n key Ward-key-18\nusername sealed privilege 15 secret Cabinet-12-blue\naaa new-model\naaa authentication login default group radius local\naaa authorization exec default group radius local\nno username admin' },
      tests: [{ n: 'Омер входит под своим именем и сразу может настраивать', c: ['login', 'ADM', 'CORE', 'omer', 'Lamp-on-the-3rd', 'ssh', 15] }, { n: 'Ты входишь под своим именем и сразу можешь настраивать', c: ['login', 'ADM', 'CORE', 'support', 'Tea-at-night-6', 'ssh', 15] }, { n: 'Старый общий пароль больше не подходит', x: 'По имени admin и старому паролю на главный коммутатор всё ещё можно войти', c: ['nologin', 'ADM', 'CORE', 'admin', 'North-2019', 'ssh'] }, { n: 'Конверт из сейфа открывает дверь, когда сервер сломан', x: 'Сервер учётных записей отключили, и запись из конверта не даёт полных прав', c: ['alt', 'CORE|Gi0/13', ['login', 'ADM', 'CORE', 'sealed', 'Cabinet-12-blue', 'ssh', 15]] }, { n: 'Пока сервер жив, конверт не нужен', x: 'Запись из конверта пускает и при живом сервере, а не должна', c: ['nologin', 'ADM', 'CORE', 'sealed', 'Cabinet-12-blue', 'ssh'] }, { n: 'Без сервера старый общий пароль тоже не подходит', x: 'Сервер отключили, и по старому общему паролю снова можно войти', c: ['alt', 'CORE|Gi0/13', ['nologin', 'ADM', 'CORE', 'admin', 'North-2019', 'ssh']] }],
      hints: ['Коммутатору надо объяснить три вещи: где сервер, в каком порядке спрашивать (сначала сервер, потом свою память) и кто записан в его памяти на чёрный день. Начни с записи для конверта. Не выходи с консоли, пока не проверишь вход со своего ноутбука.', 'Сервер: radius server ИМЯ, внутри address ipv4 10.20.99.20 auth-port 1812 acct-port 1813 и key Ward-key-18. Новый порядок входа включает aaa new-model, сам порядок пишут в aaa authentication login default. Права приходят отдельной строкой, aaa authorization exec default. Проверка до выхода: test aaa group radius omer Lamp-on-the-3rd legacy.', 'На CORE: username sealed privilege 15 secret Cabinet-12-blue, aaa new-model, aaa authentication login default group radius local, aaa authorization exec default group radius local, no username admin. Плюс сервер из прошлой подсказки.'],
      why: 'Общий пароль нельзя забрать у одного человека, можно только сменить у всех. RADIUS хранит людей в одном месте: уволился, запись выключили, и двери закрылись на всех устройствах сразу. В строке group radius local порядок важен. Коммутатор идёт к local, только если сервер молчит. Если сервер ответил «нет», это окончательно, поэтому конверт при живом сервере не работает. Отсюда же ловушка: admin нужно удалить, иначе Эйтан дождётся, когда сервер выключат, и войдёт по-старому. Поменяешь слова местами, local group radius, и первой будет память коммутатора. А слово none в конце пустит без пароля любого, как только сервер замолчит. Authentication отвечает на вопрос «кто ты», authorization на вопрос «что тебе можно»: без второй строки Омер вошёл бы в режим > и остался там.',
      life: 'Порядок работ, чтобы не остаться снаружи: сначала запись на чёрный день, потом сервер, test aaa, и только потом списки. Одну сессию держи открытой, вход проверяй во второй. Раз в полгода отключай сервер и открывай конверт: пароль в сейфе, который никто не пробовал, обычно с опечаткой. RADIUS работает по UDP и шифрует в пакете только пароль. Для входа на сетевые устройства часто берут TACACS+: TCP 49, шифруется всё содержимое, и можно разрешать команды по одной.',
      reply: 'Омер вошёл под своим именем и сказал, что чувствует себя взрослым. Конверт в сейфе. Эйтану я ничего не говорила, пусть будет сюрприз.',
      next: 'Страховая довольна и поэтому прислала ещё одну страницу. Там что-то про фильтр внутри здания.' },
    { id: 'clinic-19', kind: 'fault', lvl: 3, topic: 'DHCP и ACL', title: 'Фильтр по списку страховой',
      ticket: 'Пишу за Рейчел, медсестру из процедурной: у неё нет сети, поэтому и письма от неё нет. Она пришла в семь, включила компьютер, адрес на 169. За ней врачи, за ними Эмили, и пациенты в холле тоже без Wi-Fi. А принтер, аппарат УЗИ и оба сервера работают, будто ничего не было. Вчера в девять вечера Омер выполнил последний пункт страховой: второй фильтр, внутри, между роутером и главным коммутатором. Из интернета проходят только ответы. Уходя, он проверил сайты со своего компьютера во врачебной, всё открывалось. Про адреса он помнил и прислал мне снимок, там отдельная строчка для DHCP. Фильтр уже записан в отчёт, убирать его нельзя. На девять тридцать у Рейчел первая капельница.',
      apply: { CORE: 'ip access-list extended INET-IN\n permit tcp any any established\n permit udp any eq domain any\n permit udp any any eq bootpc\n permit icmp any any\ninterface Gi0/24\n ip access-group INET-IN in' },
      fix: { CORE: 'ip access-list extended INET-IN\n permit udp host 10.20.0.1 eq bootps any eq bootps' },
      tests: [{ n: 'Процедурная получает адрес', c: ['dhcp', 'PROC', 'R1'] }, { n: 'Врачи получают адрес', c: ['dhcp', 'DOC', 'R1'] }, { n: 'Регистратура получает адрес', c: ['dhcp', 'REG', 'R1'] }, { n: 'Пациенты в холле получают адрес', c: ['dhcp', 'GUEST', 'R1'] }, { n: 'У Рейчел открываются медкарты', c: ['web', 'PROC', 'med.north.example'] }, { n: 'Фильтр между роутером и главным коммутатором стоит', c: ['has', 'CORE', 'interface GigabitEthernet0/24', '^ip access-group \\S+ in$'] }, { n: 'Фильтр не пропускает всё подряд', x: 'Фильтра на линии к роутеру нет, или он пропускает всё подряд', c: ['tight', 'CORE', 'Gi0/24', 1] }, { n: 'Со стороны роутера не открыть рабочий стол сервера', x: 'Со стороны роутера открывается рабочий стол сервера медкарт, а не должен', c: ['deny', 'R1', 'MED', 3389] }],
      hints: ['Без сети только те, кто просит адрес, у остальных он вписан руками. Значит, ломается сам разговор о DHCP. Запросы идут через ядро к R1, а фильтр смотрит на то, что приходит от R1. Какая половина разговора через него проходит?', 'Набери show access-lists INET-IN: у строки про bootpc совпадений нет, хотя ответы шлют всё утро. Кому R1 отвечает? Не компьютеру: запрос принёс ему relay, Vlan10 или Vlan40 с командой ip helper-address. Какой порт у того, кто переправляет?', 'Между relay и сервером с обеих сторон порт 67, это bootps. На CORE: ip access-list extended INET-IN, permit udp host 10.20.0.1 eq bootps any eq bootps. Строку про bootpc лучше оставь: аренду компьютер продлевает у R1 напрямую, и ответ приходит ему на порт 68.'],
      why: 'Омер помнил, что у клиента DHCP порт 68, bootpc, и для кабеля прямо к компьютеру это верно. Но здесь между компьютером и сервером стоит посредник. Компьютер кричит в своей сети, ядро берёт крик и отправляет роутеру обычным пакетом от имени шлюза: 10.20.40.1 порт 67 на 10.20.0.1 порт 67. Ответ идёт тем же путём назад, с 67 на 67, и на Gi0/24 попадает под фильтр. Строка про 68 его не узнаёт, а дальше невидимый deny. Запрос дошёл, R1 предложил адрес, а предложение выбросили по дороге. Вечером всё работало, потому что аренда у компьютеров ещё была. Раздать адреса руками тоже поможет, до первого нового телефона в холле.',
      life: 'Две пары, которые стоит запомнить. Без посредника: клиент 68, сервер 67. Через relay: 67 и 67 в обе стороны. Продлевают аренду уже без посредника, поэтому фильтру нужны обе строки. На входе в сеть клиентов фильтр видит крик 0.0.0.0 на 255.255.255.255 порт 67, а ближе к серверу уже пакеты между шлюзом и сервером. Рисуй пакет для того места, где стоит фильтр. После нового ACL проверяй и то, что случается раз в сутки: ipconfig /release и /renew на одном компьютере показали бы это вечером.',
      reply: 'Рейчел в сети с 8:52, капельница пошла вовремя. Омер попросил нарисовать ему этот пакет, и теперь рисунок висит у меня в кабинете между календарём и лицензией.',
      next: 'Страховая спросила, какое слово открывает наши коммутаторы. Я сказала, что пароль. Они сказали, что другое.' },
    { id: 'clinic-20', kind: 'build', lvl: 3, topic: 'SNMP', title: 'Волшебное слово public',
      ticket: 'К нам приходила девушка от страховой, вежливая, с ноутбуком. Села у меня в кабинете, набрала одно слово, и на экране появились все наши коммутаторы: названия, порты, кто сколько передал. Слово было public. Потом она попробовала private и сказала, что через главный коммутатор могла бы выключить нам второй этаж. Не выключила, спасибо ей. Это всё осталось от программы наблюдения, которую Эйтан ставил ещё в первый год. Сама программа нужна, она живёт теперь на сервере учётных записей, 10.20.99.20, и смотрит на главный коммутатор и на коммутаторы первого и второго этажей. Требование такое: версия 3, с паролем и шифрованием, старых слов чтобы не было. В программе Омер уже вписал: пользователь watcher, SHA с паролем Corridor-lamp-7, AES 128 с паролем Quiet-floor-22. Менять ей ничего не нужно, только смотреть.',
      apply: { CORE: 'snmp-server community public RO\nsnmp-server community private RW', ACC1: 'snmp-server community public RO', ACC2: 'snmp-server community public RO' },
      fix: { CORE: 'no snmp-server community public\nno snmp-server community private\n' + V3, ACC1: 'no snmp-server community public\n' + V3, ACC2: 'no snmp-server community public\n' + V3 },
      tests: [{ n: 'Программа наблюдения видит главный коммутатор', c: ['snmp', 'USERS', 'CORE', SNMP3] }, { n: 'Программа наблюдения видит коммутатор второго этажа', c: ['snmp', 'USERS', 'ACC1', SNMP3] }, { n: 'Программа наблюдения видит коммутатор первого этажа', c: ['snmp', 'USERS', 'ACC2', SNMP3] }, { n: 'Слово public больше ничего не открывает', x: 'Хотя бы один коммутатор ещё отвечает на слово public', f: n => ['USERS', 'ADM', 'DOC'].every(a => ['CORE', 'ACC1', 'ACC2'].every(b => n.test({ c: ['nosnmp', a, b, 'public'] }))) }, { n: 'Слово private больше ничего не открывает', x: 'Главный коммутатор ещё отвечает на слово private', f: n => ['USERS', 'ADM'].every(a => n.test({ c: ['nosnmp', a, 'CORE', 'private'] })) }, { n: 'Без шифрования коммутаторы не отвечают', x: 'Коммутатор отвечает пользователю watcher и без шифрования', f: n => ['CORE', 'ACC1', 'ACC2'].every(b => n.test({ c: ['nosnmp', 'USERS', b, { u: 'watcher', a: SNMP3.a }] })) }, { n: 'Программа может только смотреть', x: 'Пользователь watcher может менять настройки, а его просили только смотреть', f: n => ['CORE', 'ACC1', 'ACC2'].every(b => n.test({ c: ['nosnmp', 'USERS', b, SNMP3, 'rw'] })) }],
      hints: ['Посмотри на ноутбуке глазами гостьи: snmpget -v2c -c public 10.20.99.1 sysName.0. Потом на коммутаторах show running-config, строки snmp-server. Одно и то же нужно сделать на трёх: CORE, ACC1, ACC2.', 'В версии 3 сначала заводят группу и говорят, какая защита для неё обязательна: noauth, auth или priv. Потом в эту группу пользователя с двумя паролями. Старые слова убирают отдельно, сами они не исчезнут.', 'На каждом: snmp-server group WATCH v3 priv, snmp-server user watcher WATCH v3 auth sha Corridor-lamp-7 priv aes 128 Quiet-floor-22, no snmp-server community public. На CORE ещё no snmp-server community private. Проверка с сервера: snmpget -v3 -l authPriv -u watcher -a SHA -A Corridor-lamp-7 -x AES -X Quiet-floor-22 10.20.99.1 sysName.0.'],
      why: 'В версии 2c единственный пароль это community, и он едет по сети открытым текстом. Слова public и private пробуют первыми, их знает любая программа для осмотра сети. RO позволяет читать, RW позволяет менять, вплоть до выключения порта. Версия 3 проверяет, кто спрашивает (auth, SHA), и шифрует ответ (priv, AES). Слово priv в строке группы важно: с auth вместо него коммутатор станет отвечать и без шифрования. Поменять public на слово похитрее мало, его прочтёт любой, кто увидит трафик. А если добавить версию 3 и забыть убрать community, новая дверь будет с замком, а старая так и останется рядом открытой.',
      life: 'Порядок переезда: завести версию 3, убедиться, что программа видит устройство, и только потом убирать community. Строку snmp-server user в show running-config не ищи, IOS её там не показывает, пользователи видны в show snmp user. Ещё один слой это список доступа в конце строки группы: access и номер, чтобы отвечать только серверу наблюдения. Опрос идёт на UDP 161, а trap, сообщения от самих устройств, на UDP 162.',
      reply: 'Девушка пришла снова, набрала своё слово и ничего не увидела. Улыбнулась, закрыла ноутбук и попросила кофе. Кажется, мы ей понравились.' },
  ],
  wild: [
    { id: 'clinic-w1', lvl: 1, topic: 'SSH', say: 'Омер не может зайти на коммутатор второго этажа, пишет «отказано». Этаж работает.', apply: { ACC1: 'line vty 0 4\n transport input telnet' }, tests: [{ n: 'Telnet на коммутаторе второго этажа закрыт', x: 'Telnet на коммутаторе второго этажа открыт, а должен быть закрыт', c: ['deny', 'ADM', 'ACC1', 23] }], fix: { ACC1: 'line vty 0 4\n transport input ssh' }, why: 'На линиях vty разрешён только telnet, поэтому коммутатор отклоняет SSH.', reply: 'Омер зашёл на коммутатор и тут же вышел. Сказал, что просто проверял.' },
    { id: 'clinic-w2', at: 9, lvl: 2, topic: 'SSH', say: 'После аудита на коммутатор первого этажа не пускает никого из ИТ, хотя пинг есть.', apply: { ACC2: 'ip access-list standard MGMT\n permit 10.20.99.0 0.0.0.255\nline vty 0 4\n access-class MGMT in' }, tests: [{ n: 'Вход на коммутатор остался ограничен списком адресов', c: ['has', 'ACC2', 'line vty 0 4', '^access-class \\S+ in'] }, { n: 'Телефоны пациентов не попадают на коммутатор', x: 'Телефоны пациентов попадают на коммутатор, а не должны', c: ['deny', 'GUEST', 'ACC2', 22] }, { n: 'Врачи не заходят на коммутатор', x: 'Врачи могут зайти на коммутатор, а не должны', c: ['deny', 'DOC', 'ACC2', 22] }], fix: { ACC2: 'ip access-list standard MGMT\n permit 10.20.30.0 0.0.0.255' }, why: 'access-class пускает только из 10.20.99.0/24, а ноутбук администратора стоит в 10.20.30.0/24.', reply: 'ИТ снова пускает на первый этаж. В журнал аудита внесла одной строкой.' },
    { id: 'clinic-w3', lvl: 2, topic: 'Управление', say: 'Письма «коммутатор второго этажа недоступен», а врачи работают.', apply: { ACC1: 'ip default-gateway 10.20.99.254' }, fix: { ACC1: 'ip default-gateway 10.20.99.1' }, why: 'У коммутатора неверный ip default-gateway. Из своей подсети он отвечает, в чужие ответить не может.', reply: 'Последнее письмо пришло в 10:12. Жду уже час, и ничего.' },
    { id: 'clinic-w4', lvl: 1, topic: 'VLAN', say: 'Регистратура и принтер пропали из сети, лампочки на портах горят.', apply: { ACC2: 'no vlan 20' }, fix: { ACC2: 'vlan 20\n name FRONTDESK' }, why: 'На ACC2 удалили VLAN 20. Порты остались в нём числиться, но кадры никуда не идут.', reply: 'Эмили печатает талоны, очередь у стойки разошлась за десять минут.' },
    { id: 'clinic-w5', lvl: 1, topic: 'Адресация', say: 'На сервере медкарт меняли сетевую карту. С ноутбука в серверной он открывается, с этажей нет.', apply: { MED: { gw: '10.20.30.254' } }, fix: { MED: { gw: '10.20.30.1' } }, why: 'На сервере неверный шлюз: ответы за пределы своей подсети не уходят.', reply: 'Медкарты открываются на этажах, я поднялась и проверила сама. По лестнице.' },
    { id: 'clinic-w6', lvl: 2, topic: 'DHCP relay', say: 'Третий этаж утром включил компьютеры, адреса на 169.', apply: { CORE: 'interface Vlan40\n no ip helper-address\n ip helper-address 10.20.0.11' }, fix: { CORE: 'interface Vlan40\n no ip helper-address 10.20.0.11\n ip helper-address 10.20.0.1' }, why: 'ip helper-address на Vlan40 смотрит на 10.20.0.11, там никого нет. DHCP-сервер 10.20.0.1.', reply: 'Третий этаж в сети. Процедуры сдвинулись на двадцать минут, пациенты не заметили.' },
    { id: 'clinic-w7', lvl: 2, topic: 'DHCP', say: 'Регистратура после выходных без адреса, остальные этажи в порядке. На выходных там перекладывали плитку, пыль везде, и в розетках тоже.', apply: { R1: 'ip dhcp excluded-address 10.20.20.100 10.20.20.254' }, fix: { R1: 'no ip dhcp excluded-address 10.20.20.100 10.20.20.254' }, why: 'Вместо пары адресов Омер исключил весь хвост сети. Теперь из пула регистратуры убраны все адреса: 1-99 и 100-254. Раздавать нечего.', reply: 'У Эмили есть адрес. Пыль из розеток мы всё равно убрали.' },
    { id: 'clinic-w8', lvl: 2, topic: 'Транк', say: 'Аппарат УЗИ не сохраняет снимки ни к нам, ни в облако. Регистратура на том же этаже работает.', apply: { CORE: 'interface Gi0/3\n switchport trunk allowed vlan 20,99' }, fix: { CORE: 'interface Gi0/3\n switchport trunk allowed vlan add 50' }, why: 'На транке CORE Gi0/3 в списке разрешённых нет VLAN 50.', reply: 'Снимки сохраняются. Пациентка с УЗИ ушла с фотографией для холодильника.' },
    { id: 'clinic-w9', at: 8, lvl: 2, topic: 'Порты', say: 'УЗИ на первом этаже: снимок уходит на сервер по пять минут, иногда обрывается. Остальные компьютеры на этаже летают. На выходных в 105-м двигали кушетку.', apply: { UZI: { cable: 'bad' } }, tests: [{ n: 'Снимки с УЗИ уходят без потерь', c: ['cab', 'UZI'] }], fix: { UZI: { cable: '' } }, why: 'На порту Fa0/3 коммутатора ACC2 растут input errors и CRC, а duplex с обеих сторон full. Значит, кадры портятся в самом проводе: его передавили колесом кушетки. Настройками это не лечится, меняют патч-корд.', reply: 'Провод заменили, снимок уходит за три секунды. Кушетке теперь отмечено место на полу, скотчем.' },
    { id: 'clinic-w10', at: 9, lvl: 1, topic: 'PoE', say: 'В холле второго этажа у пациентов пропал Wi-Fi, точка на потолке не светится совсем. Врачи работают. Вчера в холле меняли лампы, электрики два часа ходили под потолком.', apply: { ACC1: 'interface Fa0/4\n power inline never' }, fix: { ACC1: 'interface Fa0/4\n power inline auto' }, why: 'Точка доступа питается по тому же кабелю (PoE), а на порту Fa0/4 стоит power inline never. Порт выглядит как notconnect, будто кабель вынули. Проверяют командой show power inline.', reply: 'Точка светится, в холле снова тихо. Извинилась перед электриками.' },
    { id: 'clinic-w11', at: 1, lvl: 2, topic: 'STP', say: 'Эмили без сети. Под столом у неё коробочка, в которую воткнуты все провода. Утром она там прибралась и подключила всё аккуратно, чтобы ничего не болталось. Принтер рядом работает.', apply: { ACC2: 'interface Fa0/1\n spanning-tree bpduguard enable', REG: { loop: 1 } }, tests: [{ n: 'Защита порта от петли осталась', c: ['has', 'ACC2', 'interface FastEthernet0/1', '^spanning-tree bpduguard enable$'] }], fix: { REG: { loop: 0 }, ACC2: 'interface Fa0/1\n shutdown\n no shutdown' }, why: 'Под столом стоит маленький коммутатор, и один провод воткнули в него обоими концами. По петле в порт вернулись BPDU, которые он сам и отправил, и BPDU Guard его выключил: err-disabled. Сначала убирают петлю, потом shutdown и no shutdown. Без защиты петля могла бы положить весь этаж.', reply: 'Эмили в сети. Лишний провод она принесла мне и молча положила на стол.' },
    { id: 'clinic-w12', at: 10, lvl: 2, topic: 'Адресация', say: 'С утра не открываются ни медкарты, ни анализы, ни сайты, у всех этажей сразу. Ночью лаборатория переустановила свой сервер. Адрес у него по договору 10.20.30.20, и он, говорят, прежний.', apply: { LAB: { ip: '10.20.30.10', arp: 1 } }, fix: { LAB: { ip: '10.20.30.20' } }, why: 'После переустановки серверу анализов вписали 10.20.30.10, а это адрес сервера медкарт. В сети два хозяина одного адреса, и кто ответит на ARP последним, тот и получает пакеты. А на адресе .10 жил ещё и DNS, поэтому пропали и сайты. На ядре набери show arp и посмотри, какой MAC у 10.20.30.10, потом найди его порт в show mac address-table. Порт приведёт к серверу анализов, ipconfig /all на нём это подтвердит.', reply: 'Медкарты, анализы, сайты: прошла по списку, всё открывается. Лаборатория прислала торт.' },
    { id: 'clinic-w13', lvl: 2, topic: 'Частные сети', say: 'Ни с одного компьютера не открывается наш сайт, а с телефона через сотовую связь открывается. И снимки с УЗИ не уходят в облако. Остальной интернет в клинике работает. Вчера подрядчик заводил отдельную сеть под камеры, пока только на главном коммутаторе, сами камеры ещё едут.', apply: { CORE: 'vlan 70\n name CAMERAS\ninterface Vlan70\n description cameras\n ip address 198.51.100.1 255.255.255.0\n no shutdown' }, tests: [{ n: 'Сеть для камер работает', f: n => { n.S; return n.l3.CORE.some(f => f.n === 'Vlan70' && f.ip && f.up && /^(10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.)/.test(f.ip)); } }], fix: { CORE: 'interface Vlan70\n ip address 10.20.70.1 255.255.255.0' }, why: 'Для камер взяли сеть 198.51.100.0/24. Это публичные адреса, они принадлежат кому-то в интернете, и сайт клиники живёт как раз там. Теперь для ядра эта сеть подключена напрямую (C в show ip route), и пакеты к сайту уходят в пустой VLAN 70. Внутри берут только частные диапазоны: 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16. Свободна, например, 10.20.70.0/24.', reply: 'Наш сайт открылся с компьютера, снимки ушли. Подрядчик по камерам переписывает свою схему.' },
    { id: 'clinic-w14', at: 10, lvl: 3, topic: 'TCP и UDP', say: 'У пациентов в Wi-Fi не открывается ничего, хотя значок сети горит. Наш сайт с моего компьютера работает, медкарты тоже. Вчера Омер закрыл роутер от интернета: пускать внутрь только ответы, раз сами мы никого не ждём. Мысль хорошая, пусть так и останется.', apply: { R1: 'ip access-list extended WAN-IN\n permit tcp any any established\n permit icmp any any\ninterface Gi0/0\n ip access-group WAN-IN in' }, tests: [{ n: 'Фильтр со стороны интернета стоит', c: ['has', 'R1', 'interface GigabitEthernet0/0', '^ip access-group \\S+ in$'] }, { n: 'Фильтр со стороны интернета не пропускает всё подряд', c: ['tight', 'R1', 'Gi0/0', 1] }], fix: { R1: 'ip access-list extended WAN-IN\n permit udp any eq domain any' }, why: 'Слово established работает только для TCP: оно ищет флаги ACK и RST. У UDP флагов нет, поэтому ответ от DNS 8.8.8.8 для фильтра просто чужой пакет, и он его выбросил. Пациенты спрашивают имена у 8.8.8.8, а компьютеры клиники у своего сервера в здании, поэтому у них всё осталось. Нужна строка для ответов: permit udp any eq domain any, порт 53 здесь у отправителя.', reply: 'Пациенты читают новости, роутер закрыт, как и просили. Омер скромно молчит.' },
    { id: 'clinic-w15', lvl: 2, topic: 'Транк', say: 'Регистратура без сети, и принтер тоже. Лампочки на линии к главному коммутатору горят с обеих сторон. Ночью в здании отключали воду, и охранник слышал, как в подвале что-то капало.', apply: { ACC2: 'interface Gi0/1\n no switchport mode', CORE: 'interface Gi0/3\n no switchport mode' }, fix: { ACC2: 'interface Gi0/1\n switchport mode trunk', CORE: 'interface Gi0/3\n switchport mode trunk' }, why: 'Без команды порт остаётся в dynamic auto: он согласится на транк, если сосед предложит. Предлагать некому, оба ждут, и линия стала обычным access-портом в VLAN 1. VLAN регистратуры через неё не проходит. Это видно в show interfaces Gi0/3 switchport: Administrative Mode: dynamic auto, Operational Mode: static access. Пиши switchport mode trunk на обоих концах и не надейся на DTP.', reply: 'Регистратура печатает. Воду тоже дали, но это уже не к тебе.' },
    { id: 'clinic-w16', lvl: 3, topic: 'VLAN', say: 'Ночью на первом этаже сгорел коммутатор. Омер достал из кладовки старый, он когда-то стоял у нас же, и вбил в него настройки сгоревшего. Включил, и в ту же минуту первый этаж заработал, а у врачей всё пропало: ни медкарт, ни анализов, ни третьего этажа. На их коммутаторах никто ничего не менял, Омер туда даже не заходил.', apply: { ACC2: 'vtp domain NORTH\nvlan 888\n name OLD\nno vlan 888' }, fix: { CORE: 'vlan 10\n name DOCTORS\nvlan 30\n name SERVERS\nvlan 40\n name TREATMENT\nvlan 60\n name GUEST' }, why: 'Старый коммутатор помнил домен VTP и номер ревизии больше, чем у остальных. Они поверили большему номеру и заменили свою базу VLAN на его, а в ней нет ни врачей, ни серверов. Порты остались на месте, но их VLAN больше не существует: это видно в show vlan brief, а в show vtp status видно, кто обновил базу последним. Создай пропавшие VLAN на CORE, он сервер VTP и разошлёт их сам. А чтобы не повторилось, ставят vtp mode transparent.', reply: 'У врачей всё вернулось, первый этаж не пострадал. На старый коммутатор я наклеила: «Не будить».' },
    { id: 'clinic-w17', at: 7, lvl: 2, topic: 'Маршрутизация', say: 'Третий этаж без сети, на компьютерах адреса на 169. Второй и первый работают. Омер вчера вечером навёл красоту на роутере: было много похожих строчек, стала одна, общая на все этажи. Говорит, сам посчитал и проверил на докторах.', apply: { R1: 'no ip route 10.20.10.0 255.255.255.0 10.20.0.2\nno ip route 10.20.20.0 255.255.255.0 10.20.0.2\nno ip route 10.20.30.0 255.255.255.0 10.20.0.2\nno ip route 10.20.40.0 255.255.255.0 10.20.0.2\nip route 10.20.0.0 255.255.224.0 10.20.0.2' }, fix: { R1: 'no ip route 10.20.0.0 255.255.224.0 10.20.0.2\nip route 10.20.0.0 255.255.192.0 10.20.0.2' }, why: 'Маршрут 10.20.0.0 255.255.224.0 это /19, он накрывает третьи октеты с 0 по 31. Второй этаж 10, первый 20 и серверы 30 туда попали, а третий этаж, 10.20.40.0/24, остался снаружи. Ответ DHCP для него R1 теперь отправляет провайдеру. Нужен /18, 255.255.192.0, он кончается на 63, или отдельная строка для 40. Идея сжать строки верная, но для суммы считают последний адрес и сверяют со списком всех сетей, а не с одной комнатой. Проверка на роутере: show ip route 10.20.40.1 должен показать маршрут к CORE.', reply: 'Третий этаж в сети. Омер пересчитал всё заново, на этот раз вслух и с калькулятором.' },
    { id: 'clinic-w18', at: 1, lvl: 2, topic: 'Маршрутизация', say: 'Медкарты открываются, регистратура печатает, а сайтов нет ни у кого, и УЗИ не отдаёт снимки в облако. У провайдера ночью были работы, и я сразу написала им. Они проверили: до нашего роутера всё живое, дальше не их дело.', apply: { CORE: 'no ip route 0.0.0.0 0.0.0.0\nip default-gateway 10.20.0.1' }, fix: { CORE: 'ip route 0.0.0.0 0.0.0.0 10.20.0.1' }, why: 'На CORE маршрут по умолчанию заменили на ip default-gateway 10.20.0.1. Эта команда для коммутатора, который сам не маршрутизирует: он берёт из неё шлюз для своего управления. На CORE включён ip routing, и такую строку он не читает. В show ip route видно Gateway of last resort is not set. Нужен ip route 0.0.0.0 0.0.0.0 10.20.0.1. На коммутаторах этажей default-gateway верен, там ip routing нет.', reply: 'Сайты открылись, четыре снимка ушли в облако сами. Провайдеру написала «спасибо, это были мы».' },
    { id: 'clinic-w19', at: 10, lvl: 2, topic: 'DHCP relay', say: 'Утром Эмили включила компьютер в регистратуре, а сети нет, адрес на 169. Принтер рядом работает. Остальные этажи тоже. Вечером Омер подтягивал список доступа для регистратуры: теперь оттуда выпускают только её собственные адреса, а ничьи больше. И выбросил одну строку, у неё почти не было совпадений.', apply: { CORE: 'ip access-list extended REG-IN\n no permit udp any any eq bootps\n no permit ip any any\n permit ip 10.20.20.0 0.0.0.255 any' }, fix: { CORE: 'ip access-list extended REG-IN\n 5 permit udp any any eq bootps' }, why: 'Из REG-IN на Vlan20 пропала строка permit udp any any eq bootps, а последнее разрешение теперь только для источника 10.20.20.0/24. У компьютера без адреса источник 0.0.0.0, получатель 255.255.255.255, порт 67. Ни под одну строку он не попадает, и запрос гибнет на неявном deny раньше, чем сработает ip helper-address. Принтер на ручном адресе, ему DHCP не нужен. Совпадений у строки мало, потому что адрес просят пару раз в сутки, а не с каждым пакетом. Верни её, а ограничение по источнику можно оставить, оно полезное.', reply: 'Эмили в сети с 8:20. На той строке уже два совпадения, Омер ходит смотреть.' },
    { id: 'clinic-w20', at: 7, lvl: 2, topic: 'Маршрутизация', say: 'Процедурная на третьем этаже не открывает медкарты. Сайты у них есть. Второй и первый этаж в медкарты заходят. Вчера приезжал наладчик базы, работал прямо на сервере: ему нужно было дотянуться до своей железки, он что-то временно вписал и уехал.', apply: { MED: { rt: ['10.20.40.0/24 10.20.30.254'] } }, fix: { MED: { rt: [] } }, why: 'На сервере медкарт остался ручной маршрут: сеть 10.20.40.0/24 через 10.20.30.254. Он точнее шлюза по умолчанию, поэтому ответы третьему этажу сервер отдаёт соседу, которого уже нет. Остальным он отвечает через 10.20.30.1. Таблица маршрутов есть у каждого компьютера, и правило там то же: побеждает самый длинный префикс. На сервере набери route print и удали строку: route delete 10.20.40.0. Сеть на CORE и R1 в порядке, это видно по тому, что пинг с сервера до других этажей идёт.', reply: 'Процедурная в медкартах. Наладчик придёт ещё раз в среду, посажу его рядом с собой.' },
    { id: 'clinic-w21', lvl: 1, topic: 'DNS', say: 'Врачи не могут открыть медкарты, браузер пишет, что не нашёл такой адрес. Сайты у них открываются. Регистратура в медкарты заходит спокойно. На выходных врачам обновили браузер, и теперь все грешат на него.', apply: { R1: 'ip dhcp pool DOCTORS\n dns-server 8.8.8.8' }, fix: { R1: 'ip dhcp pool DOCTORS\n dns-server 10.20.30.10' }, why: 'Врачам по DHCP раздают DNS 8.8.8.8. Он знает весь интернет, но имя med.north.example живёт только на вашем сервере 10.20.30.10, снаружи его нет. Проверка: nslookup med.north.example, потом то же с адресом сервера в конце. Верни в пул dns-server 10.20.30.10 и обнови адрес на компьютере, ipconfig /renew. Вписывать оба адреса сразу плохая идея: Windows спросит второй только при молчании первого, а ответ «нет такого имени» считает ответом.', reply: 'Врачи открыли медкарты. Браузер оправдан, терапевт перед ним извинился.' },
    { id: 'clinic-w22', at: 1, lvl: 1, topic: 'Порты', say: 'Врач из двести первого передвинул стол и воткнулся в соседнюю розетку, она всегда была пустая. Сети нет, на компьютере крестик. Омер весной наводил порядок с розетками, которыми никто не пользуется, но что именно он сделал, не помнит.', apply: { ACC1: 'vlan 999\n name PARKING\ninterface Fa0/2\n description PARKED\n switchport mode access\n switchport access vlan 999\n shutdown', DOC: { port: 'Fa0/2' } }, fix: { ACC1: 'interface Fa0/2\n switchport access vlan 10\n no shutdown' }, why: 'Пустые порты Омер «запарковал» по всем правилам: выключил и ещё перевёл в ничью VLAN 999. На ACC1 show interfaces status покажет у Fa0/2 слово disabled. После no shutdown крестик пропадёт, но адрес будет 169.254: порт горит, а VLAN чужая, DHCP в ней нет. Смотри в той же строке колонку Vlan. Нужна VLAN врачей, switchport access vlan 10. Симптом сменился с «нет линка» на «нет адреса», значит, первая правка была верной, просто причина лежала в два слоя. Парковать порты так правильно, открывая порт, снимают оба запрета.', reply: 'Крестик пропал, врач сидит у окна и принимает. Остальные пустые розетки так и закрыты, правильно.' },
    { id: 'clinic-w23', at: 3, lvl: 2, topic: 'Port security', say: 'Врач из двести первого вернулся из отпуска, а сети у него нет, адрес на 169. Лампочка на розетке горит, провод новый. Пока его не было, в кабинете два дня сидели монтажники кондиционеров со своими ноутбуками. Омер на это время поставил на розетку защиту: запомнить компьютеры и чужих не пускать. Защиту оставь, она мне нравится. А монтажники уже уехали.', apply: { ACC1: 'interface Fa0/1\n switchport port-security maximum 2\n switchport port-security violation restrict\n switchport port-security mac-address sticky 5c26.0a41.7d10\n switchport port-security mac-address sticky 5c26.0a41.88e3\n switchport port-security mac-address sticky\n switchport port-security' }, fix: { ACC1: 'interface Fa0/1\n no switchport port-security mac-address sticky 5c26.0a41.7d10\n no switchport port-security mac-address sticky 5c26.0a41.88e3' }, tests: [{ n: 'Розетка в 201 по-прежнему пускает только своих', x: 'Защита на розетке в 201 снята, а Ноа просила её оставить', f: n => !!n.L(n.isec('ACC1', 'FastEthernet0/1'), /^switchport port-security$/) }, { n: 'Ноутбуки монтажников в 201 больше не пустят', x: 'Розетка в 201 всё ещё помнит ноутбук монтажников', f: n => !n.isec('ACC1', 'FastEthernet0/1').l.some(l => /5c26\.0a41\.(7d10|88e3)/.test(l)) }], why: 'Port security запоминает первые адреса, которые увидела, а мест на порту два. Оба заняли ноутбуки монтажников, и sticky записал их в конфигурацию, сами они оттуда не уйдут. Доктор стал третьим. Режим violation restrict порт не гасит: лампочка горит, show interfaces status говорит connected, а кадры чужого адреса выбрасываются. Поэтому и err-disabled искать бесполезно. Правду говорит show port-security interface Fa0/1: Total 2 из Maximum 2, растёт Violation Count и виден последний чужой адрес. Удали старые sticky, порт запомнит доктора сам. Если поднять maximum до трёх, он тоже заработает, но и ноутбуки монтажников останутся желанными гостями. Не забудь write memory: sticky живёт в running-config.', reply: 'Врач в сети и первым делом показал мне фотографии с моря. Монтажникам я на всякий случай тоже позвонила, попрощаться.' },
    { id: 'clinic-w24', at: 17, lvl: 3, topic: 'NTP', say: 'Страховая сверила две бумаги: журнал входов с сервера учётных записей и журнал главного коммутатора. В одном Омер вошёл в 18:40, в другом настройки поменяли в 18:31, раньше, чем он вошёл. Мне пришлось объяснять, что Омер не призрак. Они требуют, чтобы коммутатор брал время у сервера, 10.20.99.20, и обязательно с ключом. Омер ключ вписал, Pendulum-3 под номером 1, я сверила с бумажкой буква в букву. А часы всё равно отстают.', apply: { USERS: { ntp: { st: 2, keys: { 1: 'Pendulum-3' } } }, CORE: 'ntp authenticate\nntp authentication-key 1 md5 Pendulum-3\nntp server 10.20.99.20 key 1', _clk: { CORE: -540 } }, fix: { CORE: 'ntp trusted-key 1' }, tests: [{ n: 'Главный коммутатор берёт время у сервера', x: 'Главный коммутатор ни с кем не сверяет часы', c: ['ntp', 'CORE', 'USERS'] }, { n: 'Часы главного коммутатора верные', x: 'Часы главного коммутатора расходятся с сервером', c: ['clock', 'CORE', 5] }, { n: 'Время принимается только с ключом', x: 'Коммутатор берёт время без ключа, а страховая требует с ключом', f: n => n.d.CORE.g.includes('ntp authenticate') && n.d.CORE.g.filter(l => /^ntp server /.test(l)).every(l => / key \d+/.test(l)) }], why: 'У NTP с ключом четыре строки, и не хватает одной. ntp authentication-key 1 md5 записывает ключ, ntp server с key 1 говорит, каким ключом подписывать, ntp authenticate велит проверять, а ntp trusted-key 1 разрешает этому ключу верить. Без последней коммутатор знает ключ, но не доверяет ему и время не берёт: в show ntp associations у сервера нет звёздочки, в show ntp status написано unsynchronized. Убрать ntp authenticate тоже поможет, только проверять подпись станет некому. А стрелки, подведённые руками, уйдут снова.', reply: 'Омер теперь входит раньше, чем что-то меняет. Бумаги сошлись, страховая разочарована.' },
  ],
}); })(typeof window === 'undefined' ? globalThis : window);

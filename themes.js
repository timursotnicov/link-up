/* Темы: сведение тем тикетов, звонков и карточек к общим. Работает и в node (test/themes.js).
   Раздел: [по-русски, по-английски, темы], тема: [id, по-русски, по-английски, выражение по русским темам игры]. Одна поломка может попасть в две темы («ACL и IPsec»).
   Новая тема из clients/*.js и cards.js должна попасть хотя бы в одну строку, это сторожит тест. id темы стоит в адресе страницы */
(G => {
const S = [
  ['Основы', 'Fundamentals', [
    ['ip', 'Адреса и подсети', 'Addresses and subnets', /Адресац|Подсет|IPv4|Частные|Пересечение/], ['ipv6', 'IPv6', 'IPv6', /IPv6|DHCPv6|OSPFv3/], ['cable', 'Кабели, оптика, PoE', 'Copper, fiber, PoE', /Кабел|Оптик|PoE/], ['port', 'Состояние порта, duplex', 'Port status, duplex', /^Порты$|Duplex/],
    ['eth', 'Кадры, MAC и ARP', 'Frames, MAC, ARP', /Ethernet|ARP/], ['tcp', 'TCP, UDP и уровни OSI', 'TCP, UDP, OSI layers', /TCP|UDP|OSI/], ['icmp', 'Ping, TTL и MTU', 'Ping, TTL, MTU', /ICMP|TTL|MTU/], ['ios', 'Консоль и настройка IOS', 'IOS console and setup', /Консоль|Режимы IOS|Базовая|Конфигурац|Сохранен/],
    ['arch', 'Роли устройств, схемы и соседи', 'Device roles, designs and neighbors', /CDP|LLDP|Архитектур|LAN и WAN|Роли устр|Проектир|L3-коммут/], ['virt', 'Виртуализация и облака', 'Virtualization and cloud', /Виртуал|Облак|VRF/]]],
  ['Коммутация', 'Switching', [
    ['vlan', 'VLAN', 'VLANs', /VLAN|Новый этаж|L3-коммут/], ['trunk', 'Транки', 'Trunks', /[Тт]ранк|Native/], ['stp', 'STP', 'STP', /STP/], ['ec', 'EtherChannel', 'EtherChannel', /EtherChannel/]]],
  ['Wi-Fi', 'Wi-Fi', [
    ['wlan', 'Сеть Wi-Fi и защита', 'WLANs and security', /WLAN|WPA/], ['ap', 'Точки доступа и контроллер', 'Access points and the WLC', /CAPWAP|FlexConnect|Точки доступа/], ['radio', 'Каналы, сигнал, роуминг', 'Channels, signal, roaming', /Радио|Роуминг/]]],
  ['Маршрутизация', 'Routing', [
    ['route', 'Маршруты и статика', 'Routes and static routing', /Маршрут|маршрут|Петля/], ['ospf', 'OSPF', 'OSPF', /OSPF/], ['bgp', 'BGP', 'BGP', /BGP/], ['fhrp', 'HSRP и VRRP', 'HSRP and VRRP', /HSRP|VRRP/]]],
  ['Службы', 'Services', [
    ['dhcp', 'DHCP', 'DHCP', /DHCP(?! snoop|v6)/], ['dns', 'DNS', 'DNS', /DNS/], ['nat', 'NAT и проброс портов', 'NAT and port forwarding', /NAT|Проброс/], ['qos', 'QoS', 'QoS', /QoS/], ['ntp', 'NTP', 'NTP', /NTP/], ['syslog', 'Syslog', 'Syslog', /[Ss]yslog/], ['snmp', 'SNMP', 'SNMP', /SNMP/], ['backup', 'Резервные копии, FTP и TFTP', 'Backups, FTP, TFTP', /Резервн|FTP/]]],
  ['Безопасность', 'Security', [
    ['acl', 'ACL', 'ACLs', /ACL|Фильтр/], ['l2sec', 'Port security, snooping, DAI', 'Port security, snooping, DAI', /Port security|snooping|DAI/], ['aaa', 'AAA и 802.1X', 'AAA and 802.1X', /AAA|TACACS|RADIUS|802\.1X/], ['ssh', 'SSH и управление', 'SSH and management', /SSH|Управлен/], ['pw', 'Пароли и MFA', 'Passwords and MFA', /[Пп]арол|MFA/],
    ['vpn', 'VPN, IPsec, GRE', 'VPN, IPsec, GRE', /VPN|IPsec|GRE|Crypto/], ['threat', 'Угрозы и люди', 'Threats and people', /Угроз|Уязвим|Обучение|Физическ/]]],
  ['Автоматизация', 'Automation', [
    ['api', 'REST API и JSON', 'REST APIs and JSON', /REST|JSON/], ['auto', 'Ansible, Terraform, SDN, ИИ', 'Ansible, Terraform, SDN, AI', /Ansible|Terraform|SDN|SD-Access|Автоматиз|ИИ/]]],
];
const L = S.flatMap(s => s[2]), by = Object.fromEntries(L.map(t => [t[0], t])), has = (id, topic) => by[id][3].test(topic), of = topic => L.filter(t => t[3].test(topic)).map(t => t[0]);
/* первая версия игры (24.12.2026): 55 тикетов и 72 карточки. Всё, чего здесь нет, «новое», пока не решено */
const V1 = { coffee: 8, clinic: 12, logist: 10, pharma: 12, dc: 13 }, C1 = new Set('l-sw-gateway l-link-subnet l-access-vlan l-nat-role l-default-route l-ssh-transport l-acl-port l-dhcp-dns l-dhcp-excluded l-nat-static l-acl-direction l-nat-wildcard l-ospf-area l-trunk-allowed l-trunk-native l-hsrp-group l-bgp-as l-gre-destination l-ike-policy l-dhcp-helper l-ssh-acl l-dhcp-mask l-hsrp-track l-bgp-default l-gre-crypto-acl l-nat-exempt l-gre-mss l-ospf-key l-gre-recursive l-ike-key-peer r-apipa r-media r-nslookup r-admin-down r-no-default r-vlan-brief r-ssh-refused r-dhcp-pool r-wrong-gw r-acl-implicit r-arp-incomplete r-bpduguard r-trunk-inactive r-port-security r-ospf-exstart r-nat-stat r-hsrp-split r-etherchannel r-bgp-active r-mm-no-state r-ipsec-oneway r-tunnel-down r-ping-df r-ospf-passive r-ospf-hello r-static-ad r-stp-root r-bgp-nexthop r-nat-vpn r-duplex p-pc-commands p-switch-commands p-user-complaints p-port-status p-ospf-states p-log-messages p-nat-symptoms p-dhcp-symptoms p-acl-ports p-bgp-states p-ipsec-states p-stp-lag'.split(' '));
const newT = id => { const [c, n] = id.split('-'); return !(+n <= V1[c]); }, newC = id => !C1.has(id);
/* тема экзамена (exam.js) ведёт к той теме, где больше всего её заданий */
const near = (re, topics) => { const n = {}; for (const t of topics) if (re.test(t)) for (const id of of(t)) n[id] = (n[id] || 0) + 1; return Object.keys(n).sort((a, b) => n[b] - n[a])[0] || ''; };
const E = G.THEMES = { S, L, by, has, of, newT, newC, near }; if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);

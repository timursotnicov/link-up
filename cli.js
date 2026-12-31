/* Консоль: грамматика с сокращениями, Tab и «?», режим конфигурации, show-команды и командная строка Windows. */
(function (G) {
'use strict';
const { interfaceIp, reservedVlan, Net, OPT, bare, ip2n, n2ip, isIp, l2m, m2l, base, inNet, normIf, shIf, vlist, vstr, ace, aceHit, is6, isIp6, can6, pfx6, lla, ula, ace6, ace6Hit, IC6, aclWalk, TYPES } = G.NetSim, UP = s => String(s || '').toUpperCase();
const tr = (ru, en) => G.LANG === 'ru' ? ru : en;
const P = (s, n) => String(s).padEnd(n), R = (s, n) => String(s).padStart(n), R_ = R;

/* ---- грамматика: «=» отделяет ключ, по которому новая строка заменяет старую ---- */
const EXEC = ['enable', 'configure terminal', 'configure', 'exit', 'write memory', 'write', 'copy running-config startup-config', 'ping <ip>', 'ping ip <ip>', 'ping ipv6 <ip6>', 'ping <ip> source <ifip>', 'ping <ip> size <n>', 'ping <ip> size <n> df-bit', 'traceroute <ip>', 'telnet <ip>', 'telnet <ip> <n>', 'ssh -l <w> <ip>',
  'clear ip nat translation *', 'clear crypto sa', 'clear crypto isakmp', 'clear ip ospf process', 'clear ip bgp *', 'clear arp-cache', 'clear access-list counters', 'reload', 'terminal length <n>', 'terminal monitor', 'debug <line>', 'debug spanning-tree events', 'undebug all', 'undebug spanning-tree events', 'show debugging', 'show ipv6 nd raguard policy', 'show ipv6 nd raguard policy <w>',
  'show running-config', 'show running-config interface <if>', 'show startup-config', 'show ip interface brief', 'show ip interface <if>', 'show interfaces', 'show interfaces <if>', 'show interfaces status', 'show interfaces status err-disabled', 'show interfaces trunk', 'show interfaces description', 'show interfaces <if> switchport', 'show vlan brief', 'show vlan', 'show mac address-table', 'show arp', 'show ip arp',
  'show ip route', 'show ip route <ip>', 'show ip protocols', 'show ip ospf', 'show ip ospf neighbor', 'show ip ospf interface', 'show ip ospf interface brief', 'show ip ospf interface <if>', 'show ip bgp', 'show ip bgp summary', 'show ip bgp neighbors', 'show ip bgp <ip>', 'show ip prefix-list', 'show ip dhcp pool', 'show ip dhcp binding', 'show ip dhcp conflict', 'show ip dhcp snooping', 'show ip nat translations', 'show ip nat statistics', 'show access-lists', 'show access-lists <w>', 'show ip access-lists', 'show ip access-lists <w>',
  'show crypto isakmp sa', 'show crypto isakmp policy', 'show crypto isakmp key', 'show crypto ipsec sa', 'show crypto ipsec transform-set', 'show crypto ipsec profile', 'show crypto map', 'show crypto session', 'show standby', 'show standby brief', 'show etherchannel summary', 'show port-security', 'show port-security interface <if>', 'show spanning-tree', 'show spanning-tree vlan <n>', 'show cdp neighbors', 'show cdp neighbors detail', 'show logging', 'show running-config all', 'write terminal', 'show ip route static', 'show ip route connected', 'show ip route ospf', 'show ip route bgp', 'show ip route <ip> <mask>', 'show ip route <ip> longer-prefixes', 'show ip interface', 'show interfaces <if> status', 'show interfaces <if> trunk', 'show interfaces <if> description', 'show interfaces switchport', 'show interfaces counters errors', 'show vlan id <n>', 'show mac address-table dynamic', 'show mac address-table address <mac>', 'show mac address-table vlan <n>', 'show mac address-table interface <if>', 'show ip arp <ip>', 'show arp <ip>', 'show cdp neighbors <if>', 'show cdp neighbors <if> detail', 'show ip ospf neighbor detail', 'show ip ospf neighbor <if>', 'show ip bgp <pfx>', 'show ip bgp neighbors <ip>', 'show ip bgp neighbors <ip> advertised-routes', 'show ip bgp neighbors <ip> routes', 'show bgp summary', 'show bgp ipv4 unicast summary', 'show bgp ipv4 unicast', 'show ip dhcp pool <w>', 'show crypto isakmp sa detail', 'show crypto ipsec sa peer <ip>', 'show crypto session detail', 'show etherchannel <n> summary', 'show etherchannel port-channel', 'show port-security address', 'show spanning-tree root', 'show spanning-tree blockedports', 'show spanning-tree interface <if>', 'show privilege',
  'ping <ip> repeat <n>', 'traceroute <ip> source <ifip>', 'clear ip ospf <n> process', 'clear ip bgp * soft', 'clear ip bgp * soft in|out', 'clear ip bgp <ip>', 'clear ip bgp <ip> soft', 'clear ip bgp <ip> soft in|out', 'clear crypto session', 'clear ip arp <ip>', 'clear mac address-table dynamic', 'clear counters', 'clear counters <if>', 'clear logging', 'clear ip dhcp binding *', 'clear ip dhcp conflict *', 'clear port-security sticky', 'clear port-security sticky interface <if>', 'clear port-security all', 'reload in <n>', 'reload cancel', 'terminal no monitor', 'disable', 'logout',
  'show spanning-tree detail', 'show spanning-tree vlan <n> detail', 'show spanning-tree vlan <n> root', 'show spanning-tree vlan <n> blockedports', 'show spanning-tree inconsistentports', 'show spanning-tree interface <if> portfast', 'show spanning-tree interface <if> detail', 'show vtp password', 'show dtp', 'show dtp interface <if>', 'show etherchannel load-balance', 'show lacp neighbor', 'show pagp neighbor', 'show cdp', 'show lldp', 'show lldp neighbors detail', 'show lldp neighbors <if>', 'show lldp neighbors <if> detail',
  'show vtp status', 'show spanning-tree summary', 'show errdisable recovery', 'show ip dhcp snooping binding', 'show lldp neighbors', 'show version', 'show clock', 'show users', 'show ip ssh', 'show ssh', 'show history', 'show route-map', 'show power inline', 'show power inline <if>', 'show inventory',
  'copy running-config tftp:', 'copy running-config <url>', 'copy startup-config running-config', 'copy startup-config tftp:', 'copy startup-config <url>', 'copy tftp: running-config', 'copy tftp: startup-config', 'copy <url> running-config', 'copy <url> startup-config', 'erase startup-config', 'write erase', 'delete vlan.dat', 'delete flash:vlan.dat', 'dir', 'dir flash:', 'show flash:',
  'copy running-config flash:', 'copy running-config <fl>', 'copy startup-config <fl>', 'copy <fl> running-config', 'copy <fl> startup-config', 'configure replace <fl>', 'more <fl>', 'more nvram:startup-config', 'erase nvram:', 'dir nvram:', 'show boot', 'show reload', 'clock set <line>', 'show interfaces counters', 'show interfaces <if> counters', 'show interfaces <if> counters errors',
  'test cable-diagnostics tdr interface <if>', 'show cable-diagnostics tdr interface <if>', 'show interfaces transceiver', 'show interfaces transceiver detail', 'show interfaces <if> transceiver', 'show interfaces <if> transceiver detail',
  'show mac address-table count',   'monitor capture <w> interface <if> both|in|out', 'monitor capture <w> match ipv4 any any', 'monitor capture <w> match ipv4 host <ip> any', 'monitor capture <w> match ipv4 any host <ip>', 'monitor capture <w> match ipv4 host <ip> host <ip>', 'monitor capture <w> match ipv4 protocol tcp|udp|icmp any any', 'monitor capture <w> start|stop|clear', 'no monitor capture <w>', 'show monitor capture', 'show monitor capture <w>', 'show monitor capture <w> buffer', 'show monitor capture <w> buffer brief', 'show monitor', 'show monitor session <n>', 'show monitor session all',
  'show ip route summary', 'show ip ospf database', 'show ip cef <ip>', 'show ip cef exact-route <ip> <ip>', 'show hosts', 'show ip dns view', 'clear host *', 'clear host <w>', 'clear ip dhcp conflict <ip>', 'clear ip dhcp binding <ip>',
  'show ipv6 interface brief', 'show ipv6 interface', 'show ipv6 interface <if>', 'show ipv6 route', 'show ipv6 route static', 'show ipv6 route connected', 'show ipv6 route ospf', 'show ipv6 route summary', 'show ipv6 route <ip6>', 'show ipv6 route <pfx6>', 'show ipv6 neighbors', 'show ipv6 neighbors <if>', 'show ipv6 protocols', 'show ipv6 routers', 'show ipv6 access-list', 'show ipv6 access-list <w>', 'show ipv6 dhcp', 'show ipv6 dhcp pool', 'show ipv6 dhcp binding', 'show ipv6 dhcp interface', 'show ipv6 dhcp interface <if>',
  'show ipv6 ospf', 'show ipv6 ospf neighbor', 'show ipv6 ospf interface', 'show ipv6 ospf interface brief', 'show ipv6 ospf interface <if>', 'show ipv6 ospf database', 'clear ipv6 ospf process', 'clear ipv6 neighbors', 'clear ipv6 dhcp binding', 'clear ipv6 dhcp binding *', 'traceroute <ip6>', 'traceroute ipv6 <ip6>', 'telnet <ip6>', 'telnet <ip6> <n>', 'ssh -l <w> <ip6>'];
/* статический маршрут: порт или адрес, потом дистанция, name, permanent, tag в этом порядке */
const RTAIL = ['', ' <n>'].flatMap(a => ['', ' name <w>'].flatMap(b => ['', ' permanent'].flatMap(c => ['', ' tag <n>'].map(d => a + b + c + d))));
const RT4 = ['<ifip>', '<if> <ip>'].flatMap(x => RTAIL.map(t => 'ip route <ip> <mask> ' + x + t)), RT6 = ['<ip6>', '<if>', '<if> <ip6>'].flatMap(x => RTAIL.map(t => 'ipv6 route <pfx6> ' + x + t));
const DIO = ['', 'always'].flatMap(a => ['', 'metric <n>'].flatMap(b => ['', 'metric-type 1|2'].map(c => [a, b, c].filter(Boolean).join(' ')))).map(x => 'default-information originate' + (x ? ' = ' + x : '')), RED = w => ['static', 'connected'].flatMap(k => ['', ' metric <n>'].flatMap(b => ['', ' metric-type 1|2'].flatMap(c => w.map(q => 'redistribute ' + k + q + b + c))));
/* в «>» нет настройки, сохранения, сброса и показа конфигурации */
let user_; const USER = () => user_ ||= EXEC.filter(p => !/^(configure|write|copy|erase|delete|test|clear|reload|debug|undebug|disable|more|clock|monitor|no |show (running-config|startup-config))/.test(p));
const GL = ['hostname = <w>', 'monitor session <n> source interface <if>', 'monitor session <n> source interface <if> both|rx|tx', 'monitor session <n> source vlan <vl>', 'monitor session <n> source vlan <vl> both|rx|tx', 'monitor session <n> destination interface <if>', 'monitor session <n> destination interface <if> encapsulation replicate', 'monitor session <n>', 'interface <if>', 'interface range <rng>', 'default interface <if>', 'default interface range <rng>', 'enable password = <w>', 'enable password = 0 <w>', 'enable password = 7 <w>', 'banner login = <line>', 'vlan <vl>', 'router ospf <n>', 'router bgp <n>', ...RT4, 'aaa new-model', 'aaa authentication login default = local', 'aaa authorization exec default = local', 'ip routing', 'ip default-gateway = <ip>', 'ip dhcp excluded-address <ip>', 'ip dhcp excluded-address <ip> <ip>', 'ip dhcp pool <w>', 'ip dhcp snooping', 'ip dhcp snooping vlan = <vl>', 'ip dhcp snooping information option', 'ip access-list extended <w>', 'ip access-list standard <w>', 'ip access-list resequence <w> <n> <n>', 'access-list <n> <acl>', 'access-list <n> remark <line>', ...['', ' seq <n>'].flatMap(q => ['', ' ge <n>', ' le <n>', ' ge <n> le <n>'].map(t => `ip prefix-list <w>${q} permit|deny <pfx>${t}`)),
  'ip nat inside source list <w> interface <if> overload', 'ip nat inside source list <w> interface <if>', 'ip nat inside source route-map <w> interface <if> overload', 'route-map <w> permit <n>', 'ip nat inside source static <ip> <ip>', 'ip nat inside source static udp <ip> <n> interface <if> <n>', 'ip nat inside source static udp <ip> <n> <ip> <n>', 'ip nat inside source static tcp|udp <ip> <n> <ip> <n> extendable', 'ip nat inside source static tcp <ip> <n> interface <if> <n>', 'ip nat inside source static tcp <ip> <n> <ip> <n>', 'crypto isakmp policy <n>', 'crypto isakmp key <w> address <ip>', 'crypto isakmp key <w> address <ip> <mask>', 'crypto isakmp key 0 <w> address <ip>', 'crypto isakmp enable', 'crypto isakmp keepalive = <n>', 'crypto isakmp keepalive = <n> <n>', 'crypto ipsec transform-set <w> = <tsl>', 'crypto ipsec profile <w>', 'crypto map <w> <n> ipsec-isakmp', 'crypto key generate rsa', 'crypto key generate rsa modulus <n>', 'crypto key generate rsa general-keys modulus <n>', 'crypto key zeroize rsa', 'line vty <n> <n>', 'line console <n>', 'username <w> = <line>', 'ip domain-name = <w>', 'ip domain name <w>', 'ip domain-lookup', 'ip domain lookup', 'ip name-server <ip>', 'service password-encryption', 'banner motd = <line>', 'ntp server <ip>', 'logging host <ip>', 'logging buffered = <n>', 'cdp run', 'lldp run', 'vtp mode = transparent|server|client|off', 'vtp domain = <w>', 'vtp password = <w>', 'vtp version = 1|2|3', 'port-channel load-balance = src-mac|dst-mac|src-dst-mac|src-ip|dst-ip|src-dst-ip', 'spanning-tree vlan <vl>', 'spanning-tree vlan <vl> hello-time|forward-time|max-age = <n>', 'spanning-tree pathcost method = long|short', 'spanning-tree loopguard default', 'spanning-tree portfast bpdufilter default', 'spanning-tree etherchannel guard misconfig', 'ip ssh version = <n>', 'enable secret = <w>', 'enable secret = 0 <w>', 'enable secret = 5 <w>', 'spanning-tree vlan <vl> priority = <n>', 'spanning-tree vlan <vl> root primary', 'spanning-tree vlan <vl> root secondary', 'spanning-tree portfast default', 'spanning-tree portfast bpduguard default', 'spanning-tree mode = pvst|rapid-pvst|mst', 'errdisable recovery cause <w>', 'errdisable recovery interval = <n>',
  'ip dns server', 'ip host <host> <ip>', 'ip host <host> <ip> <ip>', 'ip host <host> <ip6>', 'ipv6 host <host> <ip6>', 'ip name-server <ip> <ip>', 'ip name-server <ip> <ip> <ip>', 'ip name-server <ip6>', 'ip nat pool <w> <ip> <ip> netmask <mask>', 'ip nat pool <w> <ip> <ip> prefix-length <n>', 'ip nat inside source list <w> pool <w>', 'ip nat inside source list <w> pool <w> overload', 'ip nat inside source route-map <w> pool <w>', 'ip nat inside source route-map <w> pool <w> overload',
  'ipv6 nd raguard policy <w>', 'vlan configuration <vl>', 'ipv6 unicast-routing', 'ipv6 cef', 'ipv6 access-list <w>', 'ipv6 dhcp pool <w>', 'ipv6 router ospf <n>', ...RT6, 'no', 'do'];
const RAG = ['ipv6 nd raguard', 'ipv6 nd raguard attach-policy', 'ipv6 nd raguard attach-policy <w>', 'ipv6 nd raguard attach-policy <w> vlan <vl>', 'ipv6 nd raguard vlan <vl>'];
const IFS = ['shutdown', 'description = <line>', 'ip address = <ip> <mask>', 'switchport', 'switchport mode = access|trunk', 'switchport mode = dynamic auto|desirable', 'switchport access vlan = <n>', 'switchport voice vlan = <n>', 'power inline = auto|never', 'power inline consumption = <n>', 'power inline = auto max <n>', 'power inline = static', 'power inline = static max <n>', 'switchport trunk native vlan = <n>', 'switchport trunk encapsulation dot1q', 'switchport trunk allowed vlan = <vl>', 'switchport trunk allowed vlan = all|none', 'switchport trunk allowed vlan add <vl>', 'switchport trunk allowed vlan remove <vl>', 'switchport trunk allowed vlan except <vl>', 'switchport nonegotiate', 'switchport port-security', 'switchport port-security maximum = <n>', 'switchport port-security violation = shutdown|restrict|protect', 'switchport port-security mac-address sticky', 'switchport port-security mac-address sticky <mac>', 'switchport port-security mac-address <mac>', 'channel-group = <n> mode active|passive|on|desirable|auto', 'spanning-tree portfast', 'spanning-tree portfast trunk', 'spanning-tree portfast disable', 'spanning-tree cost = <n>', 'spanning-tree port-priority = <n>', 'spanning-tree vlan <vl> cost = <n>', 'spanning-tree vlan <vl> port-priority = <n>', 'spanning-tree guard = root|loop|none', 'spanning-tree bpdufilter = enable|disable', 'spanning-tree link-type = point-to-point|shared', 'lldp transmit', 'lldp receive', 'ip dhcp snooping limit rate = <n>', 'channel-protocol = lacp|pagp', 'cdp enable', 'mdix auto', 'negotiation auto', 'load-interval = <n>', 'spanning-tree bpduguard = enable|disable', 'ip dhcp snooping trust', ...RAG, 'speed = 10|100|1000|auto', 'speed = nonegotiate', 'duplex = full|half|auto'];
const IFR = ['encapsulation dot1Q = <n>', 'encapsulation dot1Q = <n> native', 'ip helper-address <ip>', 'ip access-group <w> in', 'ip access-group <w> out', 'ip nat = inside|outside', 'ip redirects', 'ip unreachables', 'ip proxy-arp', 'ip mtu = <n>', 'mtu = <n>', 'ip tcp adjust-mss = <n>', 'ip ospf hello-interval = <n>', 'ip ospf dead-interval = <n>', 'ip ospf cost = <n>', 'ip ospf mtu-ignore', 'ip ospf authentication = message-digest', 'ip ospf authentication', 'ip ospf authentication = null', 'ip ospf authentication-key = <w>', 'ip ospf message-digest-key <n> md5 = <w>', 'ip ospf network = point-to-point|broadcast', 'ip ospf <n> area = <n>', 'ip ospf <n> area = <ip>', 'ip ospf priority = <n>', 'bandwidth = <n>', 'standby <n> ip = <ip>', 'standby <n> priority = <n>', 'standby <n> preempt', 'standby <n> preempt delay minimum <n>', 'standby version = <n>', 'crypto map = <w>',
  'ipv6 address <adr6>', 'ipv6 address <adr6> eui-64', 'ipv6 address <ip6> link-local', 'ipv6 address', 'ipv6 enable', 'ipv6 mtu = <n>', 'ipv6 tcp adjust-mss = <n>', 'ipv6 traffic-filter <w> in', 'ipv6 traffic-filter <w> out', 'ipv6 nd other-config-flag', 'ipv6 nd managed-config-flag', 'ipv6 nd ra suppress = all', 'ipv6 nd ra suppress', 'ipv6 nd ra lifetime = <n>', 'ipv6 nd ra interval = <n>', 'ipv6 nd router-preference = high|medium|low', ...['default', '<pfx6>'].flatMap(p => ['', ' no-advertise', ' no-autoconfig', ' <n> <n>', ' <n> <n> no-autoconfig', ' <n> <n> off-link', ' <n> <n> off-link no-autoconfig'].map(t => 'ipv6 nd prefix ' + p + t)),
  'ipv6 dhcp server = <w>', 'ipv6 dhcp server = <w> rapid-commit', 'ipv6 dhcp server = automatic', 'ipv6 dhcp server', 'ipv6 dhcp relay destination <ip6>', 'ipv6 dhcp relay destination <ip6> <if>', 'ipv6 ospf <n> area = <n>', 'ipv6 ospf <n> area = <ip>', 'ipv6 ospf cost = <n>', 'ipv6 ospf priority = <n>', 'ipv6 ospf hello-interval = <n>', 'ipv6 ospf dead-interval = <n>', 'ipv6 ospf network = point-to-point|broadcast', 'ipv6 ospf mtu-ignore'];
const IFT = ['tunnel source = <ifip>', 'tunnel destination = <ip>', 'tunnel mode = gre ip', 'tunnel mode = ipsec ipv4', 'tunnel key = <n>', 'tunnel path-mtu-discovery', 'tunnel protection', 'tunnel protection ipsec profile', 'tunnel protection ipsec profile = <w>'];
const SUB = {
  rag: ['device-role = host|router', 'trusted-port'], vcfg: RAG.slice(0, 3),
  vlan: ['name = <w>', 'state active', 'state suspend', 'shutdown'],
  ospf: ['router-id = <ip>', 'network <ip> <mask> area = <n>', 'network <ip> <mask> area = <ip>', 'passive-interface <if>', 'passive-interface default', ...DIO, ...RED(['', ' subnets']), 'auto-cost reference-bandwidth = <n>', 'maximum-paths = <n>', 'area <n> authentication', 'area <n> authentication message-digest', 'log-adjacency-changes'],
  ospf6: ['router-id = <ip>', 'passive-interface <if>', 'passive-interface default', ...DIO, ...RED(['']), 'auto-cost reference-bandwidth = <n>', 'maximum-paths = <n>', 'log-adjacency-changes'],
  dhcp6: ['address prefix = <pfx6>', 'address prefix = <pfx6> lifetime <n> <n>', 'dns-server <ip6>', 'domain-name = <w>', 'link-address = <pfx6>'],
  acl6: ['<acl6>', 'sequence <n>', 'sequence <n> <acl6>', 'remark <line>'],
  bgp: ['bgp router-id = <ip>', 'bgp log-neighbor-changes', 'neighbor <ip> remote-as = <n>', 'neighbor <ip> description = <line>', 'neighbor <ip> update-source = <if>', 'neighbor <ip> next-hop-self', 'neighbor <ip> ebgp-multihop = <n>', 'neighbor <ip> shutdown', 'neighbor <ip> prefix-list <w> in|out', 'network <ip> mask <mask>', 'network <ip>', 'neighbor <ip> activate', 'neighbor <ip> soft-reconfiguration inbound', 'address-family ipv4', 'address-family ipv4 unicast', 'exit-address-family', 'synchronization', 'auto-summary'],
  dhcp: ['network = <ip> <mask>', 'network = <pfl>', 'default-router = <ip>', 'dns-server = <ip>', 'dns-server = <ip> <ip>', 'lease = <n> <n>', 'lease = <n> <n> <n>', 'lease = infinite', 'domain-name = <w>', 'lease = <n>', 'dns-server = <ip> <ip> <ip>', 'option <n> ip <ip>', 'option <n> ip <ip> <ip>', 'option <n> hex <hex>', 'option <n> ascii <line>', 'host = <ip> <mask>', 'host = <pfl>', 'client-identifier = <hex>', 'hardware-address = <mac>', 'hardware-address = <mac> ethernet', 'client-name = <w>', 'next-server = <ip>', 'bootfile = <w>'],
  isakmp: ['encryption = des|3des|aes', 'encryption = aes 128|192|256', 'hash = sha|sha256|sha384|sha512|md5', 'authentication = pre-share|rsa-sig', 'group = 1|2|5|14|15|16|19|20|21|24', 'lifetime = <n>'],
  rmap: ['match ip address = <w>', 'match interface = <if>', 'description <line>'],
  ts: ['mode = tunnel|transport'], prof: ['set transform-set = <wl>', 'set pfs = <w>', 'set security-association lifetime seconds = <n>'], cmap: ['set peer = <ip>', 'set transform-set = <wl>', 'set security-association lifetime seconds = <n>', 'reverse-route', 'description = <line>', 'match address = <w>', 'set pfs = <w>'],
  line: ['transport input = ssh|telnet|all|none', 'transport input = telnet ssh', 'transport input = ssh telnet', 'login', 'login local', 'access-class = <w> in', 'password = <w>', 'password = 0 <w>', 'password = 7 <w>', 'privilege level = <n>', 'exec-timeout = <n> <n>', 'exec-timeout = <n>', 'logging synchronous'],
  acl: ['<n> <acl>', '<acl>', 'remark <line>'],
};
const HDR = [[/^interface /, 'if'], [/^vlan configuration /, 'vcfg'], [/^ipv6 nd raguard policy /, 'rag'], [/^vlan /, 'vlan'], [/^router ospf /, 'ospf'], [/^router bgp /, 'bgp'], [/^ip dhcp pool /, 'dhcp'], [/^ip access-list /, 'acl'], [/^crypto isakmp policy /, 'isakmp'], [/^crypto ipsec transform-set /, 'ts'], [/^crypto ipsec profile /, 'prof'], [/^crypto map \S+ \d+ /, 'cmap'], [/^line /, 'line'], [/^route-map /, 'rmap'], [/^ipv6 router ospf /, 'ospf6'], [/^ipv6 access-list /, 'acl6'], [/^ipv6 dhcp pool /, 'dhcp6']];
const PRM = { if: 'config-if', vlan: 'config-vlan', ospf: 'config-router', bgp: 'config-router', dhcp: 'dhcp-config', acl: 'config-ext-nacl', isakmp: 'config-isakmp', ts: 'cfg-crypto-trans', prof: 'ipsec-profile', cmap: 'config-crypto-map', line: 'config-line', rmap: 'config-route-map', ospf6: 'config-rtr', acl6: 'config-ipv6-acl', dhcp6: 'config-dhcpv6', rag: 'config-nd-raguard', vcfg: 'config-vlan-config' };
const TS = ['esp-des', 'esp-3des', 'esp-aes', 'esp-md5-hmac', 'esp-sha-hmac', 'esp-sha256-hmac', 'esp-gcm', 'ah-sha-hmac'];

const cfgEq = G.NetSim.cfgEq, stdNo = n => +n < 100 || +n >= 1300 && +n < 2000, aclNo = n => +n >= 1 && +n < 200 || +n >= 1300 && +n < 2700, STPV = /^spanning-tree vlan (\S+) priority (\d+)$/;
const pid = (n, me) => n.oproc(me)?.h.split(' ')[2] || 1;
/* почему пропал сосед: свой порт больше не в OSPF, обмен DBD упёрся в MTU или замолчали Hello */
const lost = (n, me, x, v = 4) => { const i = x.split(' on ')[1], o = (v === 6 ? n.oifs6 : n.oifs)?.[me]?.find(q => q.f.n === i && q.f.up && !q.pas); return !o ? 'Interface down or detached' : (v === 6 ? n.nbr6 : n.nbr)[me]?.some(y => y.a === o && /^EX/.test(y.st)) ? 'Too many retransmissions' : 'Dead timer expired'; };
const n6p = (n, me) => n.oproc(me, 6)?.h.split(' ')[3] || 1;
const cache = new Map();
/* шаблон для своего режима: в разных режимах у одинаковых слов разные пределы чисел */
const comp = (s, mode = '') => { const id = mode + ' ' + s; let c = cache.get(id); if (!c) { const t = s.split(' '), k = t.indexOf('='); c = { s, mode, key: k < 0 ? 99 : k, t: t.filter(x => x !== '=').map(x => x[0] === '<' && x.length > 1 ? { ty: x } : { l: x.split('|') }) }; const g = TL[(mode || 'cfg') + ':' + s]; if (g) c.t[c.t.length - 1] = { ty: '<@' + g + '>' }; cache.set(id, c); } return c; };
/* «Gi0/1 - 2, Fa0/5» → список интерфейсов */
function rng(s) { const o = []; for (const p of s.split(',')) { const m = /^\s*([a-z-]+?)\s*((?:\d+\/)*)(\d+)\s*(?:-\s*(?:[a-z-]*\s*(?:\d+\/)*)?(\d+)\s*)?$/i.exec(p); if (!m) return null; for (let i = +m[3]; i <= +(m[4] || m[3]) && o.length < 64; i++) { const f = normIf(m[1] + m[2] + i); if (!f) return null; o.push(f); } } return o.length ? o : null; }
/* Команды, включённые по умолчанию или безвредные: принимаются, на сеть не влияют и в конфиге не хранятся */
const NOOP = new Set(['lldp transmit', 'lldp receive', 'spanning-tree etherchannel guard misconfig', 'ip domain-lookup', 'ip domain lookup', 'cdp run', 'cdp enable', 'mdix auto', 'negotiation auto', 'ip redirects', 'ip unreachables', 'ip proxy-arp', 'state active', 'neighbor <ip> activate', 'address-family ipv4', 'address-family ipv4 unicast', 'exit-address-family', 'synchronization', 'auto-summary', 'crypto isakmp enable', 'ipv6 cef']);
const QUIET = new Set([...NOOP, 'load-interval = <n>', 'channel-protocol = lacp|pagp', 'tunnel protection', 'tunnel protection ipsec profile', 'crypto isakmp key 0 <w> address <ip>', 'terminal no monitor', 'enable secret = 5 <w>', 'enable password = 7 <w>', 'configure', 'copy running-config flash:', 'copy running-config <fl>', 'copy startup-config <fl>', 'copy <fl> running-config', 'copy <fl> startup-config', 'erase nvram:', 'more nvram:startup-config', 'password = 0 <w>', 'password = 7 <w>', 'copy running-config <url>', 'copy startup-config <url>', 'copy <url> running-config', 'copy <url> startup-config', ...[...RT4, ...RT6].filter(p => / tag | permanent/.test(p)), 'ipv6 address', 'show ip dns view']); QUIET.delete('mdix auto'); /* не показывать в подсказках */
/* Тип → [каноничное значение, сколько слов съедено] или null */
function typed(ty, t, i, o, path) {
  const x = t[i];
  switch (ty) {
    case '<ip>': case '<mask>': return isIp(x) ? [x, 1] : null;
    case '<n>': return /^\d+$/.test(x) && (LAX || inRng(o.mode, path, x)) ? [x, 1] : null;
    case '<N>': return /^\d+$/.test(x) && inRng(o.mode, path, x, ty) ? [x, 1] : null;
    case '<int>': return /^-?\d+$/.test(x) && (LAX || Math.abs(x) <= 23) ? [x, 1] : null;
    case '<time>': return /^([01]?\d|2[0-3])(:[0-5]\d){2}$/.test(x) ? [x, 1] : null;
    case '<hhmm>': return /^([01]?\d|2[0-3]):[0-5]\d$/.test(x) ? [x, 1] : null;
    case '<mon>': return /^(jan(uary)?|feb(ruary)?|mar(ch)?|apr(il)?|may|june?|july?|aug(ust)?|sep(t|tember)?|oct(ober)?|nov(ember)?|dec(ember)?)$/i.test(x) ? [x, 1] : null;
    case '<day>': return /^(mon|tue|wed|thu|fri|sat|sun)[a-z]*$/i.test(x) ? [x, 1] : null;
    case '<dscp>': return /^\d+$/.test(x) && +x < 64 ? [x, 1] : null;
    case '<prec>': case '<cos>': return /^[0-7]$/.test(x) ? [x, 1] : null;
    case '<w>': return [x, 1];
    case '<ip6>': return isIp6(x) ? [UP(can6(x)), 1] : null;
    case '<pfx6>': case '<adr6>': { const p = pfx6(x); return p ? [UP(ty === '<adr6>' ? p.ip : n2ip(base(ip2n(p.ip), p.len))) + '/' + p.len, 1] : null; }
    case '<host>': return /^[a-z][\w.-]*$/i.test(x) ? [x, 1] : null;
    case '<hex>': return /^[\da-f]{1,4}(\.?[\da-f]{1,4})*$/i.test(x) ? [x.toLowerCase(), 1] : null;
    case '<acl6>': { const a = !LAX && (w => !w.err && w.cr ? ace6(w.out) : null)(aclWalk(t.slice(i), { v6: 1 })) || LAX && ace6(t.slice(i)); return a ? [a.txt + (a.seq ? ' sequence ' + a.seq : ''), t.length - i] : null; }
    case '<url>': { const m = /^(?:tftp:\/{1,2}|(?:ftp|scp):\/\/(?:[^@\s]+@)?)([\d.]+)(\/\S*)?$/i.exec(x); return m && isIp(m[1]) ? [x, 1] : null; }
    case '<fl>': return /^flash:\/?[^\s/]+$/i.test(x) ? ['flash:' + x.slice(6).replace(/^\//, ''), 1] : null;
    case '<wl>': return LAX || t.length - i <= 6 ? [t.slice(i).join(' '), t.length - i] : null;
    case '<rng>': { const a = rng(t.slice(i).join(' ')); return a ? [a.join(','), t.length - i] : null; }
    case '<pfl>': { const m = /^\/(\d+)$/.exec(t[i + 1] || ''); return isIp(x) && m && +m[1] <= 32 ? [x + ' ' + l2m(+m[1]), 2] : null; }
    case '<vl>': return /^\d{1,4}(-\d{1,4})?(,\d{1,4}(-\d{1,4})?)*$/.test(x) && x.split(/[,-]/).every(v => +v >= 1 && +v <= 4094) && x.split(',').every(q => (([a, b]) => !b || +a < +b)(q.split('-'))) ? [vstr(vlist(x)), 1] : null;
    case '<mac>': return /^[\da-f]{4}\.[\da-f]{4}\.[\da-f]{4}$/i.test(x) ? [x.toLowerCase(), 1] : null;
    case '<ifip>': if (isIp(x)) return [x, 1]; /* falls through */
    case '<if>': { const a = normIf(x); if (a) return [a, 1]; if (/^[a-z-]+$/i.test(x) && /^\d/.test(t[i + 1] || '')) { const b = normIf(x + t[i + 1]); if (b) return [b, 2]; } return null; }
    case '<line>': return [t.slice(i).join(' '), t.length - i];
    case '<acl>': { const w = aclWalk(t.slice(i), { std: o.std, multi: o.mode === 'acl' }), a = w.err || !w.cr ? LAX ? ace(t.slice(i), o.std) : null : ace(w.out.slice(), o.std); return a ? [a.txt, t.length - i] : null; }
    case '<pfx>': { const m = /^(\S+)\/(\d+)$/.exec(x || ''); if (!m || !isIp(m[1]) || +m[2] > 32) return null; const p = n2ip(base(ip2n(m[1]), +m[2])) + '/' + +m[2]; return [p, 1]; }
    case '<tsl>': { const o = []; for (let j = i; j < t.length; j++) { if (/^\d+$/.test(t[j]) && o.length) o.push(t[j]); else { const m = TS.includes(t[j]) ? t[j] : null; if (!m) return null; o.push(m); } } return [o.join(' '), t.length - i]; }
  }
}
/* o: { std, mode, base }. В ответе ещё c: шаблоны, которые к этому месту подходят, и tails: где начались хвосты со своей грамматикой */
function match(pats, t, o) {
  if (!o || typeof o !== 'object') o = { std: o }; const base = o.base || [], tails = [];
  let c = pats.map(s => ({ p: comp(s, o.mode), k: 0, out: [], path: base, keyTxt: null })), i = 0;
  while (i < t.length) {
    const x = t[i].toLowerCase(), lit = new Set(), was = c; c = c.filter(a => a.k < a.p.t.length);
    for (const a of c) { const q = a.p.t[a.k]; if (q.l) for (const w of q.l) if (w.toLowerCase().startsWith(x)) lit.add(w); }
    const ex = [...lit].find(w => w.toLowerCase() === x), pick = ex || (lit.size === 1 ? [...lit][0] : null); let te = null;
    const ty = c.filter(a => a.p.t[a.k].ty).map(a => { const k = a.p.t[a.k].ty; if (!isTail(k)) return [a, typed(k, t, i, o, a.path)]; if (ex && k !== '<line>') return [a, null]; tails.push([a, i]); if (k === '<line>') return [a, typed(k, t, i)]; const w = tail(k, t.slice(i), o, a.path), v = !w.err && w.cr ? k[1] === '@' ? [w.out.join(' '), t.length - i] : typed(k, t, i, o) : LAX ? k[1] === '@' ? [t.slice(i).join(' '), t.length - i] : typed(k, t, i, o) : null; if (!v) { const e = w.err ? { err: w.err, at: i + w.at } : { err: 'inc', at: 1e3, tail: 1, part: a.out.join(' ') }; if (!te || e.at > te.at) te = e; } return [a, v]; }).filter(a => a[1]);
    const spec = ty.filter(a => a[0].p.t[a[0].k].ty !== '<w>');
    if (lit.size > 1 && !ex && !spec.length) return { err: 'amb', at: i, c, tails };
    if (!pick && !ty.length) { if (te) return { ...te, c: [], tails }; if (c.some(a => /^<ifi?p?>$/.test(a.p.t[a.k].ty)) && i === t.length - 1 && TYPES.some(q => q[0].toLowerCase().startsWith(x))) return { err: 'inc', part: '', c: [], tails, ifn: x }; return { err: 'inv', at: i, c: was, tails }; }
    let nx = []; const push = (a, v, w) => { if (a.k === a.p.key) a.keyTxt = a.out.join(' '); a.out.push(v); a.path = [...a.path, w]; a.k++; nx.push(a); };
    if (pick && !(spec.length && !ex)) { for (const a of c) if (a.p.t[a.k].l?.includes(pick)) push(a, pick, pick); i++; }
    else { const w = Math.max(...ty.map(a => a[1][1])); for (const [a, v] of ty) if (v[1] === w) push(a, v[0], a.p.t[a.k].ty); i += w; }
    c = nx;
  }
  const f = c.find(a => a.k === a.p.t.length);
  return f ? { p: f.p.s, out: f.out, txt: f.out.join(' '), key: f.keyTxt, c, tails } : { err: 'inc', part: c[0] ? c[0].out.join(' ') : '', c, tails };
}

/* ---- хвосты строк: у них свои слова и порядок ---- */
let LAX = 0; /* 1: читаем сохранённую конфигурацию, старые записи не проверяем строго */
const nTimes = (a, n) => Array.from({ length: n }, (x, i) => a.replace(/#/g, i)), METHS = ['group <w>', 'local', 'local-case', 'enable', 'line', 'none', 'if-authenticated'], WDS = L => L.split(' ');
const PWS = ['secret <line>', 'secret 0|5|8|9 <line>', 'password <line>', 'password 0|7 <line>', 'algorithm-type md5|sha256|scrypt secret <w>'];
/* p: обычные шаблоны; r: повторяемые части, не больше max и каждая один раз; pre: шаблоны перед ними */
const TG = {
  meth: { r: METHS, max: 4 }, acc: { p: ['none', 'start-stop|stop-only group <w>', 'start-stop|stop-only group <w> group <w>'] },
  user: { p: [...PWS, ...PWS.map(x => 'privilege <n> ' + x), 'privilege <n>', 'nopassword'] },
  comm: { p: ['ro|rw', 'ro|rw <w>', 'view <w> ro|rw', 'view <w> ro|rw <w>'] },
  sgrp: { pre: ['noauth|auth|priv'], r: ['read <w>', 'write <w>', 'notify <w>', 'access <w>'], max: 4, min: 0 },
  susr: { p: ['', ' priv aes 128|192|256 <w>', ' priv des|3des <w>'].flatMap(x => ['', ' access <w>'].map(y => 'auth md5|sha <w>' + x + y)).concat('access <w>') },
  shst: { p: ['', 'traps ', 'informs '].flatMap(x => ['<w>', 'version 1|2c <w>', 'version 3 auth|noauth|priv <w>'].map(y => x + y)) },
  vald: { r: ['src-mac', 'dst-mac', 'ip'], max: 3 }, ordr: { r: ['dot1x', 'mab', 'webauth'], max: 3 }, outp: { p: ['all', 'none', 'ssh', 'telnet', 'ssh telnet', 'telnet ssh'] },
  stmp: { pre: ['datetime', 'uptime'], r: ['msec', 'localtime', 'show-timezone', 'year'], max: 4, min: 0, only: 'datetime' },
  dst: { p: ['<w> recurring', '<w> recurring <n>|first|last <day> <mon> <hhmm> <n>|first|last <day> <mon> <hhmm>', '<w> date <n> <mon> <n> <hhmm> <n> <mon> <n> <hhmm>'].flatMap(x => x.includes('<n>|') ? ['<n>', 'first|last'].flatMap(a => ['<n>', 'first|last'].map(b => `<w> recurring ${a} <day> <mon> <hhmm> ${b} <day> <mon> <hhmm>`)) : [x]) },
  clk: { p: ['<time> <n> <mon> <n>', '<time> <mon> <n> <n>'] },
  sched: { r: ['life forever', 'life <n>', 'start-time now', 'start-time pending', 'start-time after <time>', 'start-time <time>', 'ageout <n>', 'recurring'], max: 4 },
  dscp: { r: ['<dscp>', ...WDS('default ef af11 af12 af13 af21 af22 af23 af31 af32 af33 af41 af42 af43 cs1 cs2 cs3 cs4 cs5 cs6 cs7')], max: 8, many: 1 }, prec: { r: ['<prec>'], max: 4, many: 1 }, cos: { r: ['<cos>'], max: 4, many: 1 },
  pol: { p: ['<n>', '<n> <n>', 'cir <n>', 'cir <n> bc <n>'].flatMap(x => ['', ' conform-action transmit exceed-action drop'].map(y => x + y)) },
  enc: { r: WDS('3des aes-cbc-128 aes-cbc-192 aes-cbc-256 aes-gcm-128 aes-gcm-256 des'), max: 7 }, integ: { r: WDS('md5 sha1 sha256 sha384 sha512'), max: 5 }, dh: { r: WDS('1 2 5 14 15 16 19 20 21 24'), max: 10 },
  dbg: { p: ['all', 'arp', 'aaa authentication', 'crypto isakmp', 'crypto ipsec', 'dot1x all', 'ip packet', 'ip icmp', 'ip nat', 'ip routing', 'ip ssh', 'ip ospf adj|events|hello', 'ip bgp', 'ip bgp updates', 'ip dhcp server events|packet', 'ipv6 nd', 'ipv6 packet', 'ntp events', 'radius', 'standby'] },
  ping: { r: ['source <ifip>', 'source <ip6>', 'size <n>', 'repeat <n>', 'timeout <n>', 'df-bit'], max: 5, min: 0 }, tset: { r: ['esp-des', 'esp-3des', 'esp-aes', 'esp-aes 128|192|256', 'esp-gcm', 'esp-gcm 128|192|256', 'esp-md5-hmac', 'esp-sha-hmac', 'esp-sha256-hmac', 'ah-sha-hmac'], max: 4 },
};
/* какой шаблон каким хвостом кончается */
const TL = { 'cfg:aaa authentication login|dot1x <w> = <line>': 'meth', 'cfg:aaa authentication enable default = <line>': 'meth', 'cfg:aaa authorization exec|network <w> = <line>': 'meth', 'cfg:aaa authorization commands <n> <w> = <line>': 'meth', 'cfg:aaa accounting exec|dot1x|network <w> = <line>': 'acc', 'cfg:aaa accounting commands <n> <w> = <line>': 'acc', 'cfg:username <w> = <line>': 'user', 'cfg:snmp-server community <w> = <line>': 'comm', 'cfg:snmp-server group <w> v3 = <line>': 'sgrp', 'cfg:snmp-server user <w> <w> v3 = <line>': 'susr', 'cfg:snmp-server host <ip> <line>': 'shst', 'cfg:ip arp inspection validate = <line>': 'vald', 'cfg:service timestamps log|debug = <line>': 'stmp', 'cfg:clock summer-time = <line>': 'dst', 'cfg:ip sla schedule <n> = <line>': 'sched', 'exec:clock set <line>': 'clk', 'exec:debug <line>': 'dbg', 'if:authentication order = <line>': 'ordr', 'if:authentication priority = <line>': 'ordr', 'line:transport output = <line>': 'outp', 'cmapq:match dscp <line>': 'dscp', 'cmapq:match ip dscp <line>': 'dscp', 'cmapq:match precedence <line>': 'prec', 'cmapq:match ip precedence <line>': 'prec', 'cmapq:match cos <line>': 'cos', 'pmap:police <line>': 'pol', 'iprop:encryption = <line>': 'enc', 'iprop:integrity = <line>': 'integ', 'iprop:group = <line>': 'dh', 'iprop:prf = <line>': 'integ' };
const isTail = k => k[1] === '@' || /^<(line|acl6?|tsl|wl|rng)>$/.test(k), IFNO = { Gig: '0-1', Fas: '0-1', Ten: '0-1', Two: '0-1', Loo: '0-2147483647', Tun: '0-2147483647', Vla: '1-4094', Por: '1-48', Nul: '0-0', Vir: '1-4096' };
/* ответ хвоста: { w: [[подпись, описание, слово]], cr, out } или { err, at } */
function tail(k, t, o, path = []) {
  const K = x => ({ w: x.w.map(([a, d]) => [a[0] === '<' && !/^<\d/.test(a) ? LBL[a] || a : a, d, /^<\d/.test(a) ? '<n>' : a]), cr: x.cr, out: x.out, acl: 1 });
  if (k === '<acl>' || k === '<acl6>') { const x = aclWalk(t, k === '<acl6>' ? { v6: 1 } : { std: o.std, multi: o.mode === 'acl' }); return x.err ? x : K(x); }
  if (k === '<line>') return { w: look(o.mode, path, k, 'LINE'), cr: !!t.length, out: t };
  if (k === '<wl>') return t.length > 6 ? { err: 'inv', at: 6 } : { w: t.length < 6 ? look(o.mode, path, k, 'WORD') : [], cr: !!t.length, out: t };
  if (k === '<rng>') { if (!t.length) return { w: ifTypes(o), cr: false, out: [] }; const j = t.join(' '); if (rng(j)) return { w: /,\s*$/.test(j) ? ifTypes(o) : [[',', 'comma', ','], ...(/-\s*\d+$/.test(j) ? [] : [['-', 'dash', '-']])], cr: true, out: t }; if (/,$/.test(j) && rng(j.replace(/[\s,]+$/, ''))) return { w: ifTypes(o), cr: false, out: t }; if (/\d\s*-$/.test(j) && rng(j.replace(/[\s-]+$/, ''))) return { w: [['<0-48>', 'Ending interface number', '<n>']], cr: false, out: t }; const h = /(?:^|,\s*)([a-z-]+)$/i.exec(j); if (h && TYPES.some(q => q[0].toLowerCase().startsWith(h[1].toLowerCase()))) return { w: ifNo(h[1]), cr: false, out: t }; return { err: 'inv', at: t.length > 1 && normIf(t[0]) ? 1 : 0 }; }
  const G1 = TG[k === '<tsl>' ? 'tset' : k.slice(2, -1)]; if (G1.p) { const r = match(G1.p, t, { ...o, base: path }); return r.err && r.err !== 'inc' ? r : { ...items(r, { ...o, base: path }, t), out: r.out || [], ...(r.err === 'inc' ? { cr: false } : {}) }; }
  let i = 0, out = [], used = new Set(), n = 0, P0 = path, first = G1.pre; const rest = () => G1.r.filter(x => G1.many || !used.has(x.split(' ')[0] === 'group' || x[0] === '<' ? x : x.split(' ')[0]));
  for (;;) {
    const L = first || (n < G1.max && !(G1.only && out[0] !== G1.only) ? rest() : []), s = t.slice(i), cr = !first && n >= (G1.min ?? 1); if (!s.length) { const r = items(match(L, [], { ...o, base: P0 }), o, []); return { w: r.w, cr, out }; }
    let b = null, l = 0; for (let j = 1; j <= 3 && j <= s.length; j++) { const r = match(L, s.slice(0, j), { ...o, base: P0 }); if (!r.err) { b = r; l = j; } }
    if (!b) { const r = match(L, s, { ...o, base: P0 }); if (r.err === 'inc') return { w: items(r, o, s).w, cr: false, out: [...out, ...(r.c[0]?.out || [])] }; return { err: r.err || 'inv', at: i + (r.at || 0) }; }
    let more = []; if (l === s.length) { const r = items(b, o, s); more = r.w; } /* слово может иметь продолжение: esp-aes 256 */
    out.push(...b.out); i += l; P0 = [...P0, ...b.c.find(a => a.k === a.p.t.length).path.slice(P0.length)]; if (first) first = null; else { n++; const g = b.p.split(' ')[0]; used.add(g === 'group' && G1 === TG.dh ? b.txt : g === 'group' || b.p[0] === '<' ? '' : g); }
    if (l === s.length && more.length) { const L2 = n < G1.max ? items(match(rest(), [], { ...o, base: P0 }), o, []).w : []; return { w: uniqW([...more, ...L2]), cr: n >= (G1.min ?? 1), out }; }
  }
}
/* эти шаблоны целиком годятся только для «no» */
const NOCR = new Set(['monitor session <n>', 'ipv6 address', 'standby <n> ip', 'tunnel protection', 'tunnel protection ipsec profile', 'sequence <n>', 'wlan <w>.', 'security pmf', 'security wpa psk set-key', 'radio policy dot11']);
const uniqW = L => { const S = new Set(); return L.filter(x => !S.has(x[0]) && S.add(x[0])); };
/* типы портов устройства и номер после типа */
const ifTypes = o => { const d = o.cli?.d, n = o.cli?.net, sw = d && n.sw(o.cli.n), ph = new Set((d?.ports || []).map(p => /^[A-Za-z-]+/.exec(p)[0])); return TYPES.map(x => x[0]).filter(x => ph.has(x) || x === 'Loopback' || x === 'Null' || (sw ? x === 'Vlan' || x === 'Port-channel' : x === 'Tunnel' || x === 'Virtual-Template')).sort().map(x => [x, DICT()['fc:' + x], x]); };
const ifNo = x => { const L = TYPES.filter(q => q[0].toLowerCase().startsWith(x.toLowerCase())); return L.length > 1 && x.length < 2 ? L.map(q => [q[0], DICT()['fc:' + q[0]], q[0]]) : [[`<${IFNO[L[0][0].slice(0, 3)]}>`, (L[0][0] === 'Vlan' ? 'Vlan' : L[0][0]) + ' interface number', '<n>']]; };
/* ---- описания для «?»: разбираются при первом вопросе. «режим:путь слово = описание»; у чисел и слов подпись стоит перед ~, несколько подписей через & ---- */
let dict_; const DICT = () => dict_ ||= Object.assign(Object.create(null), Object.fromEntries(HTXT.split('\n').map(l => { const i = l.indexOf(' = '); return [l.slice(0, i), l.slice(i + 3)]; })));
const LBL = { '<ip>': 'A.B.C.D', '<mask>': 'A.B.C.D', '<ifip>': 'A.B.C.D', '<w>': 'WORD', '<host>': 'WORD', '<wl>': 'WORD', '<line>': 'LINE', '<mac>': 'H.H.H', '<pfx>': 'A.B.C.D/nn', '<ip6>': 'X:X:X:X::X', '<pfx6>': 'X:X:X:X::X/<0-128>', '<adr6>': 'X:X:X:X::X/<0-128>', '<hex>': 'Hex-string', '<fl>': 'flash:', '<url>': 'tftp:', '<vl>': 'WORD', '<time>': 'hh:mm:ss', '<hhmm>': 'hh:mm', '<mon>': 'MONTH', '<day>': 'DAY', '<dscp>': '<0-63>', '<prec>': '<0-7>', '<cos>': '<0-7>' };
const AKA = { ospf6: 'ospf', vcfg: 'if', prof: 'cmap', aaagrp: 'radsrv' }, seen_ = new Map();
/* самое длинное совпадение пути выигрывает, при равной длине режим важнее общего */
const find = (mode, path, w) => { const id = mode + ' ' + path.join(' ') + ' ' + w; let r = seen_.get(id); if (r === undefined) { const D = DICT(), M = [mode + ':', ...(AKA[mode] ? [AKA[mode] + ':'] : []), '']; r = null; for (let i = Math.max(0, path.length - 9); i <= path.length && r === null; i++) { const s = [...path.slice(i), w].join(' '); for (const m of M) if (D[m + s] !== undefined) { r = D[m + s]; break; } } seen_.set(id, r); } return r; };
const look = (mode, path, w, lb) => { const s = find(mode, path, w); if (s === null) return [[lb || LBL[w] || w, '', w]]; return s.split(' & ').map(x => { const i = x.indexOf('~'); return i < 0 ? [lb || LBL[w] || w, x, w] : [x.slice(0, i), x.slice(i + 1), w]; }); };
const inRng = (mode, path, x, k = '<n>') => { const s = find(mode, path, k); if (!s || !s.includes('~')) return true; return s.split(' & ').some(q => { const m = /^<(\d+)-(\d+)>~/.exec(q); return !m || +x >= +m[1] && +x <= +m[2]; }); };
/* что можно ввести после разобранного: по тем же шаблонам, по которым строку примут */
function items(r, o, t) {
  const w = []; let cr = false, acl = 0; for (const a of r.c || []) { if (r.err === 'inv' || r.err === 'amb') break; if (a.k >= a.p.t.length) { if (!NOCR.has(a.p.s)) cr = true; continue; } const q = a.p.t[a.k], P0 = a.path; if (q.l) for (const x of q.l) w.push(...look(o.mode, P0, x)); else if (isTail(q.ty)) { const s = tail(q.ty, [], o, P0); w.push(...s.w); acl ||= s.acl; } else if (q.ty === '<pfl>') continue; else { if (/^<ifi?p?>$/.test(q.ty)) w.push(...ifTypes(o)); if (q.ty !== '<if>') w.push(...look(o.mode, P0, q.ty)); } }
  if (r.ifn) w.push(...ifNo(r.ifn)); let ok = !r.err || r.err === 'inc' && r.c?.length || !!r.ifn;
  for (const [a, i] of r.tails || []) { const s = tail(a.p.t[a.p.t.length - 1].ty, t.slice(i), o, a.path.slice(0, (o.base?.length || 0) + a.p.t.length - 1)); if (s.err) continue; ok = true; w.push(...s.w); cr ||= s.cr; acl ||= s.acl; }
  return { w: uniqW(w), cr, acl, bad: ok ? '' : r.err };
}
const HTXT = `configure = Enter configuration mode
configure terminal = Configure from the terminal
configure replace = Replace the running-config with a new config file
configure replace <fl> = flash:~Configuration file URL
copy = Copy from one file to another
exec:exit = Exit from the EXEC
exit = Exit from current mode
cfg:exit = Exit from configure mode
end = Exit from configure mode
no = Negate a command or set its defaults
do = To run exec commands in config mode
default = Set a command to its defaults
default interface = Interface to restore to default configuration
write = Write running configuration to memory, network, or terminal
write memory = Write to NV memory
write terminal = Write to terminal
write erase = Erase NV memory
erase = Erase a filesystem
erase startup-config = Erase contents of configuration memory
erase nvram: = Filesystem to be erased
delete = Delete a file
delete vlan.dat = File to be deleted
delete flash:vlan.dat = File to be deleted
dir = List files on a filesystem
dir flash: = Directory or file name
dir nvram: = Directory or file name
more = Display the contents of a file
more <fl> = flash:~File to display
more nvram:startup-config = File to display
running-config = Copy from current system configuration
show running-config = Current operating configuration
copy <fl> running-config = Update (merge with) current system configuration
copy running-config startup-config = Copy to startup configuration
copy <fl> startup-config = Copy to startup configuration
copy running-config <fl> = flash:~Copy to flash: file system
copy startup-config <fl> = flash:~Copy to flash: file system
copy <fl> = flash:~Copy from flash: file system
copy <url> = tftp:~Copy from a URL, e.g. tftp://10.0.0.5/R1.cfg
copy running-config <url> = tftp:~Copy to a URL, e.g. tftp://10.0.0.5/R1.cfg
copy startup-config <url> = tftp:~Copy to a URL, e.g. tftp://10.0.0.5/R1.cfg
copy startup-config = Copy from startup configuration
show startup-config = Contents of startup configuration
flash: = Copy to flash: file system
tftp: = Copy to tftp: file system
ftp: = Copy to ftp: file system
scp: = Copy to scp: file system
copy tftp: = Copy from tftp: file system
copy ftp: = Copy from ftp: file system
copy scp: = Copy from scp: file system
running-config startup-config = Copy to startup configuration
startup-config running-config = Update (merge with) current system configuration
tftp: running-config = Update (merge with) current system configuration
tftp: startup-config = Copy to startup configuration
ftp: running-config = Update (merge with) current system configuration
ftp: startup-config = Copy to startup configuration
scp: running-config = Update (merge with) current system configuration
scp: startup-config = Copy to startup configuration
<url> running-config = Update (merge with) current system configuration
<url> startup-config = Copy to startup configuration
ping = Send echo messages
ping <ip> = WORD~Ping destination address or hostname
ping ip = IP echo
ping ipv6 = IPv6 echo
ping ip <ip> = WORD~Ping destination address or hostname
ping ipv6 <ip6> = WORD~Ping destination address or hostname
source = Source address
size = Specify datagram size
size <n> = <36-18024>~Datagram size
repeat = Specify repeat count
repeat <n> = <1-2147483647>~Repeat count
timeout = Specify timeout interval
exec:timeout <n> = <0-3600>~Timeout in seconds
df-bit = Enable do not fragment bit in IP header
exec:source <ifip> = A.B.C.D~Source address or name
exec:source <ip6> = X:X:X:X::X~Source address or name
ping source <ifip> = A.B.C.D~Source address or name
ping source <ip6> = X:X:X:X::X~Source address or name
traceroute = Trace route to destination
traceroute <ip> = WORD~Trace route to destination address or hostname
traceroute <ip6> = WORD~Trace route to destination address or hostname
traceroute ip = IP Trace
traceroute ipv6 = IPv6 Trace
traceroute ipv6 <ip6> = WORD~Trace route to destination address or hostname
traceroute source <ifip> = A.B.C.D~Source address
telnet = Open a telnet connection
telnet <ip> = WORD~IP address or hostname of a remote system
telnet <ip6> = WORD~IP address or hostname of a remote system
telnet <ip> <n> = <0-65535>~Port number
telnet <ip6> <n> = <0-65535>~Port number
ssh = Open a secure shell client connection
-l = Log in using this user name
ssh -l <w> = WORD~Login name
ssh -l <w> <ip> = WORD~IP address or hostname of a remote system
ssh -l <w> <ip6> = WORD~IP address or hostname of a remote system
clear = Reset functions
clear ip = IP
clear ip nat = Clear NAT
clear ip nat translation = Clear dynamic translation
clear ip nat translation * = Delete all dynamic translations
clear crypto = Encryption subsystem
clear crypto sa = Clear all crypto SAs
clear crypto isakmp = Flush the ISAKMP database
clear crypto session = Clear crypto sessions
clear ip ospf = OSPF clear commands
clear ipv6 ospf = OSPF clear commands
clear ip ospf <n> = <1-65535>~Process ID number
clear ip ospf process = Reset OSPF process
clear ipv6 ospf process = Reset OSPF process
clear ip ospf <n> process = Reset OSPF process
clear ip bgp = Clear BGP connections
clear ip bgp * = Clear all peers
clear ip bgp <ip> = BGP neighbor address to clear
soft = Soft reconfig inbound and outbound updates
soft in = Soft reconfig inbound update
soft out = Soft reconfig outbound update
clear arp-cache = Clear the entire ARP cache
clear access-list = Clear access list statistical information
clear access-list counters = Clear access list counters
clear counters = Clear counters on one or all interfaces
clear logging = Clear logging buffer
clear host = Delete host table entries
clear host * = Remove all host-to-address entries
clear host <w> = Hostname to remove
clear mac = MAC forwarding table
clear mac address-table = MAC forwarding table
clear mac address-table dynamic = Clear dynamic mac addresses
clear port-security = Clear secure addresses from MAC table
clear port-security all = Clear all secure MAC addresses
clear port-security sticky = Clear sticky secure MAC addresses
clear port-security sticky interface = Clear secure MAC addresses on interface
clear ip arp = Clear ARP cache
clear ip arp <ip> = IP address of dynamic ARP entry to clear
clear ip dhcp = Delete items from the DHCP database
clear ip dhcp binding = DHCP address bindings
clear ip dhcp binding * = Clear all automatic bindings
clear ip dhcp binding <ip> = Clear a specific binding
clear ip dhcp conflict = DHCP address conflicts
clear ip dhcp conflict * = Clear all address conflicts
clear ip dhcp conflict <ip> = Clear a specific conflict
clear ipv6 = IPv6
clear ipv6 neighbors = Clear neighbor entries
clear ipv6 dhcp = IPv6 DHCP
clear ipv6 dhcp binding = DHCP for IPv6 bindings
clear ipv6 dhcp binding * = Clear all bindings
clear authentication = Authentication Manager clear commands
clear authentication sessions = Clear authentication sessions
clear authentication sessions interface = Clear sessions on an interface
reload = Halt and perform a cold restart
reload in = Reload after a time interval
reload in <n> = <1-1440>~Delay before reload (mmm)
reload cancel = Cancel pending reload
terminal = Set terminal line parameters
terminal length = Set number of lines on a screen
terminal length <n> = <0-512>~Number of lines on screen (0 for no pausing)
terminal monitor = Copy debug output to the current terminal line
terminal no = Negate a command or set its defaults
terminal no monitor = Copy debug output to the current terminal line
debug = Debugging functions (see also 'undebug')
undebug = Disable debugging functions (see also 'debug')
undebug all = Enable all debugging
debug all = Enable all debugging
debug spanning-tree = Spanning Tree Protocol debugging
undebug spanning-tree = Spanning Tree Protocol debugging
debug spanning-tree events = Spanning Tree topology events
undebug spanning-tree events = Spanning Tree topology events
debug ip = IP information
debug ip packet = General IP debugging and IPSO security transactions
debug ip icmp = ICMP transactions
debug ip nat = NAT events
debug ip routing = Routing table events
debug ip ospf = OSPF information
debug ip ospf adj = OSPF adjacency
debug ip ospf events = OSPF events
debug ip ospf hello = OSPF hello
debug ip bgp = BGP information
debug ip bgp updates = BGP updates
debug ip dhcp = Dynamic Host Configuration Protocol
debug ip dhcp server = DHCP server debugging
debug ip dhcp server events = Report address assignments, lease expirations, etc.
debug ip dhcp server packet = Decode message receptions and transmissions
debug ip ssh = Incoming ssh connections
debug arp = IP ARP and HP Probe transactions
debug standby = Hot Standby Router Protocol (HSRP)
debug crypto = Cryptographic subsystem
debug crypto isakmp = ISAKMP Key Management
debug crypto ipsec = IPSEC processing
debug aaa = AAA Authentication, Authorization and Accounting
debug aaa authentication = Authentication
debug radius = RADIUS protocol
debug ntp = NTP information
debug ntp events = NTP events
debug dot1x = Dot1x debugging
debug dot1x all = Dot1x all debugging
debug ipv6 = IPv6 information
debug ipv6 nd = IPv6 Neighbor Discovery debugging
debug ipv6 packet = IPv6 packet debugging
disable = Turn off privileged commands
enable = Turn on privileged commands
exec:enable <n> = <0-15>~Enable level
logout = Exit from the EXEC
test = Test subsystems, memory, and interfaces
test cable-diagnostics = Test cable diagnostics
test cable-diagnostics tdr = Test cable diagnostics using TDR
test cable-diagnostics tdr interface = Interface on which to run the test
test aaa = AAA authentication, authorization and accounting
test aaa group = Server group
test aaa group <w> = Server group name, for example radius or tacacs+
test aaa group <w> <w> = Test username
test aaa group <w> <w> <w> = Test password
legacy = Use legacy code path
new-code = Use new code path
exec:clock = Manage the system clock
clock set = Set the time and date
clock set <time> = hh:mm:ss~Current Time
clock set <time> <mon> = MONTH~Month of the year
clock set <time> <n> = <1-31>~Day of the month
clock set <time> <n> <mon> = MONTH~Month of the year
clock set <time> <mon> <n> = <1-31>~Day of the month
clock set <time> <n> <mon> <n> = <1993-2035>~Year
clock set <time> <mon> <n> <n> = <1993-2035>~Year
exec:monitor = Monitoring different system events
monitor capture = Capture
monitor capture <w> = Name of the Capture
no monitor = Monitoring different system events
no monitor capture = Capture
monitor capture <w> interface = Interface
monitor capture <w> interface <if> both = Both inbound and outbound
monitor capture <w> interface <if> in = Inbound only
monitor capture <w> interface <if> out = Outbound only
monitor capture <w> match = Describe filters inline
match ipv4 = IPv4 packets only
match ipv4 protocol = Protocol
protocol tcp = TCP protocol
protocol udp = UDP protocol
protocol icmp = ICMP protocol
match ipv4 any = Any source prefix
match ipv4 host = A single source host
match ipv4 host <ip> = Source address
match ipv4 host <ip> any = Any destination prefix
match ipv4 host <ip> host = A single destination host
match ipv4 host <ip> host <ip> = Destination address
match ipv4 any any = Any destination prefix
match ipv4 any host = A single destination host
match ipv4 any host <ip> = Destination address
match ipv4 protocol tcp any = Any source prefix
match ipv4 protocol udp any = Any source prefix
match ipv4 protocol icmp any = Any source prefix
any any = Any destination prefix
monitor capture <w> start = Enable Capture
monitor capture <w> stop = Disable Capture
monitor capture <w> clear = Clear Buffer
show = Show running system information
show ipv6 = IPv6 information
show ipv6 nd = Display IPv6 nd
show ipv6 nd raguard = IPv6 RA Guard
show ipv6 nd raguard policy = RA Guard policy
show ipv6 nd raguard policy <w> = Policy name
show running-config interface = Show interface configuration
show running-config all = Configuration with defaults
show ip = IP information
show ip interface = IP interface status and configuration
show ip interface brief = Brief summary of IP status and configuration
brief = Brief summary
show interfaces = Interface status and configuration
show interfaces status = Show interface line status
show interfaces <if> status = Show interface line status
show interfaces status err-disabled = Show interface error disabled state
show interfaces trunk = Show interface trunk information
show interfaces <if> trunk = Show interface trunk information
show interfaces description = Show interface description
show interfaces <if> description = Show interface description
show interfaces switchport = Show interface switchport information
show interfaces <if> switchport = Show interface switchport information
show interfaces counters = Show interface counters
show interfaces <if> counters = Show interface counters
counters errors = Show interface error counters
show interfaces transceiver = Show interface transceiver
show interfaces <if> transceiver = Show interface transceiver
transceiver detail = Show interface transceiver detail information
show vlan = VTP VLAN status
show vlan brief = VTP all VLAN status in brief
show vlan id = VTP VLAN status by VLAN id
show vlan id <n> = <1-4094>~ISL VLAN IDs 1-4094
show mac = MAC configuration
show mac address-table = MAC forwarding table
show mac address-table dynamic = Dynamic address table
show mac address-table address = Address to lookup in the table
show mac address-table address <mac> = 48-bit mac address
show mac address-table vlan = VLAN keyword
show mac address-table vlan <n> = <1-4094>~Vlan interface number
show mac address-table interface = Interface keyword
show mac address-table count = MAC Address Table count
show arp = ARP table
show arp <ip> = IP address or hostname of ARP entry
show arp access-list = ARP access list
show ip arp = IP ARP table
show ip arp <ip> = IP address or hostname of ARP entry
show ip arp inspection = ARP Inspection configuration
show ip arp inspection vlan = Selected vlan range
show ip arp inspection vlan <vl> = WORD~vlan range, example: 1,3-5,7,9-11
show ip arp inspection interfaces = Interface status
show ip arp inspection statistics = Packet statistics on DAI configured vlans
show ip source = Source information
show ip source binding = IP source bindings
show ip route = IP routing table
show ip route <ip> = Network to display information about
show ip route <ip> <mask> = Network mask
show ip route <ip> longer-prefixes = Show route matching the specified Network/Mask pair only
show ip route static = Static routes
show ip route connected = Connected
show ip route ospf = Open Shortest Path First (OSPF)
show ip route bgp = Border Gateway Protocol (BGP)
show ip route summary = Summary of all routes
show ip protocols = IP routing protocol process parameters and statistics
show ip ospf = OSPF information
show ip ospf neighbor = Neighbor list
show ip ospf neighbor detail = Detail of all neighbors
show ip ospf interface = Interface information
show ip ospf interface brief = Summary information of interfaces
show ip ospf database = Database summary
show ip bgp = BGP information
show ip bgp <ip> = Network in the BGP routing table to display
show ip bgp <pfx> = A.B.C.D/nn~IP prefix <network>/<length>, e.g., 35.0.0.0/8
show ip bgp summary = Summary of BGP neighbor status
show ip bgp neighbors = Detailed information on TCP and BGP neighbor connections
show ip bgp neighbors <ip> = Neighbor to display information about
show ip bgp neighbors <ip> advertised-routes = Display the routes advertised to a BGP neighbor
show ip bgp neighbors <ip> routes = Display routes learned from neighbor
show bgp = BGP information
show bgp summary = Summary of BGP neighbor status
show bgp ipv4 = Address family
show bgp ipv4 unicast = Address Family modifier
show bgp ipv4 unicast summary = Summary of BGP neighbor status
show ip prefix-list = List IP prefix lists
show ip dhcp = Show items in the DHCP database
show ip dhcp pool = DHCP pools information
show ip dhcp pool <w> = Pool name
show ip dhcp binding = DHCP address bindings
show ip dhcp conflict = DHCP address conflicts
show ip dhcp snooping = DHCP snooping
show ip dhcp snooping binding = DHCP snooping bindings
show ip nat = IP NAT information
show ip nat translations = Translation entries
show ip nat statistics = Translation statistics
show ip access-lists = List IP access lists
show ip access-lists <w> = <1-199>~Access list number & <1300-2699>~Access list number (expanded range) & WORD~Access list name
show access-lists = List access lists
show access-lists <w> = <1-2799>~ACL number & WORD~ACL name
show ip cef = Cisco Express Forwarding
show ip cef <ip> = IP prefix
show ip cef exact-route = Get exact-route information
show ip cef exact-route <ip> = Source address
show ip cef exact-route <ip> <ip> = Destination address
show ip dns = Domain Name System
show ip dns view = DNS view information
show ip ssh = Information on SSH
show ssh = Status of SSH server connections
show ip sla = Service Level Agreement (SLA)
show ip sla summary = IP SLAs statistics summary
show ip sla statistics = IP SLAs Statistics (Aggregated and Real-time)
show ip sla statistics <n> = <1-2147483647>~Entry Number
show ip sla configuration = IP SLAs Configuration
show ip local = IP local options
show ip local pool = Local pool information
show crypto = Encryption module
show crypto isakmp = Show ISAKMP
show crypto isakmp sa = Show ISAKMP Security Associations
show crypto isakmp sa detail = Show ISAKMP SA Detail
show crypto isakmp policy = Show ISAKMP protection suite policy
show crypto isakmp key = Show ISAKMP preshared keys
show crypto ipsec = Show IPSEC policy
show crypto ipsec sa = IPSEC SA table
show crypto ipsec sa peer = Show IPSEC SAs for the peer
show crypto ipsec sa peer <ip> = Peer address
show crypto ipsec transform-set = Crypto transform sets
show crypto ipsec profile = Show ipsec profile information
show crypto map = Crypto maps
show crypto session = Status of active crypto sessions
show crypto session detail = Detailed session information
show crypto ikev2 = Shows ikev2 info
show crypto ikev2 sa = Shows ikev2 SAs
show crypto ikev2 session = Shows ikev2 active session
show standby = Hot Standby Router Protocol (HSRP) information
show vrrp = VRRP information
show etherchannel = EtherChannel information
show etherchannel summary = One-line summary per channel-group
show etherchannel <n> = <1-48>~Channel group number
show etherchannel <n> summary = One-line summary per channel-group
show etherchannel port-channel = Port-channel information
show etherchannel load-balance = Load-balance/frame-distribution scheme among ports in port-channel
show lacp = Port channel information
show lacp neighbor = LACP neighbor information
show pagp = Port channel information
show pagp neighbor = PAgP neighbor information
show port-security = Show secure port information
show port-security interface = Show secure interface
show port-security address = Show secure address
show spanning-tree = Spanning tree topology
show spanning-tree vlan = VLAN Switch Spanning Trees
show spanning-tree vlan <n> = <1-4094>~vlan range, example: 1,3-5,7,9-11
show spanning-tree root = Status and configuration of the root bridge
show spanning-tree vlan <n> root = Status and configuration of the root bridge
blockedports = Show blocked ports
inconsistentports = Show inconsistent ports
show spanning-tree interface = Spanning Tree interface status and configuration
show spanning-tree interface <if> portfast = Show portfast operational state
show spanning-tree summary = Summary of port states
detail = Detailed information
details = Detailed information
show cdp = CDP information
show cdp neighbors = CDP neighbor entries
show cdp neighbors detail = Show detailed information
show cdp neighbors <if> detail = Show detailed information
show lldp = LLDP information
show lldp neighbors = LLDP neighbor entries
show lldp neighbors detail = Show detailed information
show lldp neighbors <if> detail = Show detailed information
show logging = Show the contents of logging buffers
show privilege = Show current privilege level
show vtp = VTP information
show vtp status = VTP domain status
show vtp password = VTP password
show dtp = DTP information
show dtp interface = DTP interface
show errdisable = Error disable
show errdisable recovery = Error disable recovery
show version = System hardware and software status
show clock = Display the system clock
show clock detail = Display detailed information
show users = Display information about terminal lines
show history = Display the session command history
show route-map = route-map information
show power = Switch Power
show power inline = Inline power
show inventory = Show the physical inventory
show flash: = display information about flash: file system
show boot = show boot attributes
show reload = Scheduled reload information
show cable-diagnostics = Show Cable Diagnostics Results
show cable-diagnostics tdr = Show TDR Diagnostics
show cable-diagnostics tdr interface = Show TDR for the Interface
show monitor = Monitoring different system events
show monitor capture = Capture
show monitor capture <w> = Name of the Capture
show monitor capture <w> buffer = Buffer of the Capture
show monitor session = Show a SPAN session
show monitor session <n> = <1-66>~SPAN session number
show monitor session all = Show all SPAN sessions
show hosts = IP domain-name, lookup style, nameservers, and host table
show ipv6 interface = IPv6 interface status and configuration
show ipv6 interface brief = Brief summary of IPv6 status and configuration
show ipv6 route = Show IPv6 route table entries
show ipv6 route static = Show static entries
show ipv6 route connected = Show connected entries
show ipv6 route ospf = Show OSPF entries
show ipv6 route summary = Summary display
show ipv6 route <ip6> = IPv6 address
show ipv6 route <pfx6> = IPv6 prefix
show ipv6 neighbors = Show IPv6 neighbor cache entries
show ipv6 protocols = IPv6 Routing Protocols
show ipv6 routers = Show local IPv6 routers
show ipv6 access-list = Summary of access lists
show ipv6 access-list <w> = Access list name
show ipv6 dhcp = IPv6 DHCP
show ipv6 dhcp pool = DHCP for IPv6 pools
show ipv6 dhcp binding = DHCP for IPv6 bindings
show ipv6 dhcp interface = DHCP for IPv6 interface
show ipv6 ospf = OSPF information
show ipv6 ospf neighbor = Neighbor list
show ipv6 ospf interface = Interface information
show ipv6 ospf interface brief = Summary information of interfaces
show ipv6 ospf database = Database summary
show aaa = Show AAA values
show aaa servers = Shows all AAA servers as seen by AAA Server MIB
show radius = Shows radius information
show radius server-group = Shows radius server group information
show radius server-group all = Shows all radius server group information
show radius statistics = Statistics for radius packets
show tacacs = Shows tacacs+ server statistics
show dot1x = Dot1x information
show dot1x all = Show 802.1x information for all interfaces
show dot1x interface = Interface information to display
show authentication = Shows Auth Manager registrations or sessions
show authentication sessions = Shows sessions currently managed by the Auth Manager
show authentication sessions interface = Shows sessions on a given interface
show login = Display Secure Login Configurations and State
show ntp = Network time protocol
show ntp status = NTP status
show ntp associations = NTP associations
show track = Tracking information
show track <n> = <1-1000>~Tracked object
show track brief = Brief tracking information
show class-map = Show QoS Class Map
show policy-map = Show QoS Policy Map
show policy-map <w> = Policy-map name
show policy-map interface = Show Qos Policy Interface
show mls = Show MultiLayer Switching information
show mls qos = MLS QoS
show mls qos interface = QoS interface information
show snmp = snmp statistics
show snmp location = show snmp sysLocation string
show snmp contact = show snmp sysContact string
show snmp community = show snmp communities
show snmp user = show snmpv3 users
show snmp group = show snmpv3 groups
show snmp host = show snmp-server hosts
show debugging = State of each debugging option
show wlan = WLAN information
show wlan summary = Show summary of all WLANs
show wlan all = Show all WLANs
show wlan id = Show WLAN by ID
show wlan id <n> = <1-4096>~WLAN identifier
show wlan name = Show WLAN by profile name
show wlan name <w> = WLAN profile name
show wireless = Wireless information
show wireless profile = Wireless profile information
show wireless profile policy = Policy profile
show wireless profile flex = Flex profile
show wireless tag = Wireless tag information
show wireless tag policy = Policy tag
show wireless tag site = Site tag
detailed = Show detailed information
detailed <w> = WORD~Name to display
summary = Show summary information
show ap = Access point information
show ap tag = AP tag information
show ap uptime = AP uptime
show ap name = Name of the AP
show ap name <w> = AP name
show ap name <w> config = AP configuration
show ap name <w> config general = General AP configuration
show ap name <w> tag = AP tags
show ap name <w> tag info = AP tag details
show ap name <w> auto-rf = RRM information of the radio
show ap dot11 = 802.11 radio information
dot11 = 802.11 radio
dot11 24ghz = 2.4 GHz radio
dot11 5ghz = 5 GHz radio
show wireless stats = Wireless statistics
show wireless stats ap = AP statistics
show wireless stats ap join = AP join statistics
show wireless client = Wireless client information
show wireless client mac-address = Client MAC address
show wireless client mac-address <mac> = Client MAC address
show wireless interface = Wireless interface information
show wireless management = Wireless management information
show wireless management trustpoint = Trustpoint of the management interface
exec:ap = Access point commands
ap name = Name of the AP
ap name <w> = AP name
ap name <w> dot11 = 802.11 radio
ap name <w> no = Negate a command or set its defaults
ap name <w> no dot11 = 802.11 radio
exec:channel = Set the channel of the radio
exec:channel <n> = <1-196>~Channel number
exec:channel auto = Channel is chosen by RRM
exec:txpower = Set the transmit power of the radio
exec:txpower <n> = <1-8>~Transmit power level, 1 is the highest
exec:txpower auto = Power is chosen by RRM
exec:shutdown = Disable the radio
exec:slot = Radio slot
exec:slot <n> = <0-3>~Slot ID
no shutdown = Enable the radio
exec:dot11 24ghz no = Negate a command or set its defaults
exec:dot11 5ghz no = Negate a command or set its defaults
exec:slot <n> no = Negate a command or set its defaults
ap name <w> name = Rename the AP
ap name <w> name <w> = New AP name
ap name <w> controller = Controller the AP should join
ap name <w> controller primary = Primary controller
ap name <w> controller primary <w> = Controller name
ap name <w> controller primary <w> <ip> = Controller IP address
ap name <w> reset = Restart the AP
ap name <w> mode = Set the AP mode
ap name <w> mode local = Local mode
ap name <w> mode monitor = Monitor mode
ap name <w> mode sniffer = Sniffer mode
ap name <w> mode flexconnect = FlexConnect mode
wireless = Wireless commands
exec:wireless client = Wireless client commands
exec:wireless client mac-address = Client MAC address
exec:wireless client mac-address <mac> = Client MAC address
deauthenticate = Deauthenticate the client
hostname = Set system's network name
hostname <w> = This system's network name
cfg:monitor = Monitoring different system events
monitor session = Configure a SPAN session
monitor session <n> = <1-66>~SPAN session number
monitor session <n> source = SPAN source interface, VLAN
monitor session <n> destination = SPAN destination interface, VLAN
monitor session <n> source interface = SPAN source interface
monitor session <n> destination interface = SPAN destination interface
monitor session <n> source vlan = SPAN source VLAN
monitor session <n> source vlan <vl> = WORD~SPAN source VLAN
both = Monitor received and transmitted traffic
rx = Monitor received traffic only
tx = Monitor transmitted traffic only
monitor session <n> destination interface <if> encapsulation = Set encapsulation for destination interface
replicate = Interface replicates source encapsulation
interface = Select an interface to configure
interface range = interface range command
interface <if> type = Set the type of a virtual template
interface <if> type tunnel = Tunnel virtual template
default interface range = interface range command
cfg:enable = Modify enable password parameters
enable password = Assign the privileged level password
enable password 0 = Specifies an UNENCRYPTED password will follow
enable password 0 <w> = LINE~The UNENCRYPTED (cleartext) 'enable' password
enable password 7 = Specifies a HIDDEN password will follow
enable password 7 <w> = LINE~The HIDDEN 'enable' password string
enable password <w> = LINE~The UNENCRYPTED (cleartext) 'enable' password
enable secret = Assign the privileged level secret
enable secret 0 = Specifies an UNENCRYPTED password will follow
enable secret 5 = Specifies a MD5 HASHED secret will follow
enable secret 8 = Specifies a PBKDF2 HASHED secret will follow
enable secret 9 = Specifies a SCRYPT HASHED secret will follow
enable secret <w> = LINE~The UNENCRYPTED (cleartext) 'enable' secret
enable secret 0 <w> = LINE~The UNENCRYPTED (cleartext) 'enable' secret
enable secret 5 <w> = LINE~The HASHED 'enable' secret string
enable secret 8 <w> = LINE~The HASHED 'enable' secret string
enable secret 9 <w> = LINE~The HASHED 'enable' secret string
algorithm-type = Algorithm to use for hashing the plaintext 'enable' secret
algorithm-type md5 = Encode the password using the MD5 algorithm
algorithm-type sha256 = Encode the password using the PBKDF2 algorithm
algorithm-type scrypt = Encode the password using the SCRYPT algorithm
algorithm-type md5 secret = Assign the secret
algorithm-type sha256 secret = Assign the secret
algorithm-type scrypt secret = Assign the secret
secret <w> = LINE~The UNENCRYPTED (cleartext) secret
banner = Define a login banner
banner login = Set login banner
banner motd = Set Message of the Day banner
banner <line> = LINE~c banner-text c, where 'c' is a delimiting character
banner login <line> = LINE~c banner-text c, where 'c' is a delimiting character
banner motd <line> = LINE~c banner-text c, where 'c' is a delimiting character
cfg:vlan = VLAN commands
cfg:vlan <vl> = WORD~ISL VLAN IDs 1-4094
vlan configuration = vlan feature configuration mode
vlan configuration <vl> = WORD~vlan id or vlan-range, for example: 1,3-5,7,9-11
router = Enable a routing process
router ospf = Open Shortest Path First (OSPF)
router ospf <n> = <1-65535>~Process ID
router bgp = Border Gateway Protocol (BGP)
router bgp <n> = <1-4294967295>~Autonomous system number
cfg:ip = Global IP configuration subcommands
cfg:ipv6 = Global IPv6 configuration commands
ip route = Establish static routes
ip route <ip> = Destination prefix
ip route <ip> <mask> = Destination prefix mask
ip route <ip> <mask> <ifip> = A.B.C.D~Forwarding router's address
ip route <ip> <mask> <if> <ip> = Forwarding router's address
ipv6 route = Configure static routes
ipv6 route <pfx6> = X:X:X:X::X/<0-128>~IPv6 prefix
ipv6 route <pfx6> <ip6> = IPv6 address of next-hop
ipv6 route <pfx6> <if> <ip6> = IPv6 address of next-hop
permanent = Permanent route
cfg:tag = Set tag for this route
cfg:tag <n> = <1-4294967295>~Tag value
cfg:name = Specify name of the next hop
cfg:name <w> = Name of the next hop
cfg:ip route <ip> <mask> <ifip> <n> = <1-255>~Distance metric for this route
cfg:ip route <ip> <mask> <if> <ip> <n> = <1-255>~Distance metric for this route
cfg:ipv6 route <pfx6> <ip6> <n> = <1-254>~Administrative distance
cfg:ipv6 route <pfx6> <if> <n> = <1-254>~Administrative distance
cfg:ipv6 route <pfx6> <if> <ip6> <n> = <1-254>~Administrative distance
cfg:track = Object tracking configuration commands
ip route <ip> <mask> <ifip> track = Install route depending on tracked item
<n> track = Install route depending on tracked item
name <w> track = Install route depending on tracked item
<ip> track = Install route depending on tracked item
cfg:track <n> = <1-1000>~Tracked object number
ip routing = Enable IP routing
ip default-gateway = Specify default gateway (if not routing IP)
ip default-gateway <ip> = IP address of default gateway
cfg:ip dhcp = Configure DHCP server and relay parameters
ip dhcp excluded-address = Prevent DHCP from assigning certain addresses
ip dhcp excluded-address <ip> = Low IP address
ip dhcp excluded-address <ip> <ip> = High IP address
ip dhcp pool = Configure DHCP address pools
ip dhcp pool <w> = Pool name
ip dhcp snooping = DHCP Snooping
ip dhcp snooping vlan = DHCP Snooping vlan
ip dhcp snooping vlan <vl> = WORD~DHCP Snooping vlan first number or vlan range, example: 1,3-5,7,9-11
ip dhcp snooping information = DHCP Snooping information
ip dhcp snooping information option = DHCP Snooping information option
ip dhcp snooping information option allow-untrusted = DHCP Snooping information option allow-untrusted
ip dhcp relay = DHCP relay agent parameters
ip dhcp relay information = Relay agent information option
trust-all = Received DHCP packets may contain relay info option with zero giaddr
trusted = Received DHCP packet may contain relay info option with zero giaddr
ip access-list = Named access-list
ip access-list extended = Extended Access List
ip access-list standard = Standard Access List
ip access-list extended <w> = <100-199>~Extended IP access-list number & <2000-2699>~Extended IP access-list number (expanded range) & WORD~Access-list name
ip access-list standard <w> = <1-99>~Standard IP access-list number & <1300-1999>~Standard IP access-list number (expanded range) & WORD~Access-list name
ip access-list resequence = Resequence Access List
ip access-list resequence <w> = <1-199>~Access-list number & <1300-2699>~Access-list number (expanded range) & WORD~Access-list name
ip access-list resequence <w> <n> = <1-2147483647>~Starting Sequence Number
ip access-list resequence <w> <n> <n> = <1-2147483647>~Step to increment the sequence number
cfg:access-list = Add an access list entry
access-list <n> = <1-99>~IP standard access list & <100-199>~IP extended access list & <1300-1999>~IP standard access list (expanded range) & <2000-2699>~IP extended access list (expanded range)
remark = Access list entry comment
remark <line> = LINE~Comment up to 100 characters
acl:<n> = <1-2147483647>~Sequence Number
acl6:sequence = Sequence number for this entry
acl6:sequence <n> = <1-4294967294>~Sequence number for this entry
ip prefix-list = Build a prefix list
ip prefix-list <w> = Name of a prefix list
ip prefix-list <w> seq = sequence number of an entry
ip prefix-list <w> seq <n> = <1-4294967294>~Sequence number
permit = Specify packets to forward
deny = Specify packets to reject
prefix-list <w> permit <pfx> = A.B.C.D/nn~IP prefix <network>/<length>, e.g., 35.0.0.0/8
prefix-list <w> deny <pfx> = A.B.C.D/nn~IP prefix <network>/<length>, e.g., 35.0.0.0/8
seq <n> permit <pfx> = A.B.C.D/nn~IP prefix <network>/<length>, e.g., 35.0.0.0/8
seq <n> deny <pfx> = A.B.C.D/nn~IP prefix <network>/<length>, e.g., 35.0.0.0/8
ge = Minimum prefix length to be matched
le = Maximum prefix length to be matched
ge <n> = <1-32>~Minimum prefix length
le <n> = <1-32>~Maximum prefix length
cfg:ip nat = NAT configuration commands
ip nat inside = Inside address translation
ip nat outside = Outside address translation
ip nat inside source = Source address translation
ip nat inside source list = Specify access list describing local addresses
ip nat inside source list <w> = <1-2699>~Access list number for local addresses & WORD~Access list name for local addresses
ip nat inside source route-map = Specify route-map
ip nat inside source route-map <w> = Route-map name
source static = Specify static local->global mapping
source static <ip> = Inside local IP address
source static <ip> <ip> = Inside global IP address
source static tcp = Transmission Control Protocol
source static udp = User Datagram Protocol
static tcp <ip> = Inside local IP address
static udp <ip> = Inside local IP address
static tcp <ip> <n> = <1-65535>~Local UDP/TCP port
static udp <ip> <n> = <1-65535>~Local UDP/TCP port
static tcp <ip> <n> <ip> = Inside global IP address
static udp <ip> <n> <ip> = Inside global IP address
static tcp <ip> <n> <ip> <n> = <1-65535>~Global UDP/TCP port
static udp <ip> <n> <ip> <n> = <1-65535>~Global UDP/TCP port
static tcp <ip> <n> interface <if> <n> = <1-65535>~Global UDP/TCP port
static udp <ip> <n> interface <if> <n> = <1-65535>~Global UDP/TCP port
static tcp <ip> <n> interface = Specify interface for global address
static udp <ip> <n> interface = Specify interface for global address
extendable = Extend this translation when used
ip nat inside source list <w> interface = Specify interface for global address
ip nat inside source route-map <w> interface = Specify interface for global address
source list <w> pool = Name pool of global addresses
source route-map <w> pool = Name pool of global addresses
source list <w> pool <w> = Pool name for global addresses
source route-map <w> pool <w> = Pool name for global addresses
overload = Overload an address translation
ip nat pool = Define pool of addresses
ip nat pool <w> = Pool name
ip nat pool <w> <ip> = Start IP address
ip nat pool <w> <ip> <ip> = End IP address
ip nat pool <w> <ip> <ip> netmask = Specify the network mask
netmask <mask> = Network mask
prefix-length = Specify the prefix length
prefix-length <n> = <1-32>~Prefix length
route-map = Create route-map or enter route-map command mode
route-map <w> = Route map tag
route-map <w> permit = Route map permits set operations
route-map <w> permit <n> = <0-65535>~Sequence to insert to/delete from existing route-map entry
cfg:crypto = Encryption module
crypto isakmp = Configure ISAKMP policy
crypto isakmp enable = Enable ISAKMP
crypto isakmp policy = Set policy for an ISAKMP protection suite
crypto isakmp policy <n> = <1-10000>~Priority of protection suite
crypto isakmp key = Set pre-shared key for remote peer
crypto isakmp key 0 = Specifies an UNENCRYPTED password will follow
crypto isakmp key <w> = WORD~The UNENCRYPTED (cleartext) user password
crypto isakmp key 0 <w> = WORD~The UNENCRYPTED (cleartext) user password
crypto isakmp key <w> address = define shared key with IP address
crypto isakmp key 0 <w> address = define shared key with IP address
crypto isakmp key <w> address <ip> = Peer IP address
crypto isakmp key 0 <w> address <ip> = Peer IP address
crypto isakmp key <w> address <ip> <mask> = Peer IP subnet mask
crypto isakmp keepalive = Set a keepalive interval for use with IOS peers
crypto isakmp keepalive <n> = <10-3600>~Number of seconds between keep alives
crypto isakmp keepalive <n> <n> = <2-60>~Number of seconds between retries if keepalive fails
cfg:crypto ipsec = Configure IPSEC policy
crypto ipsec transform-set = Define transform and settings
crypto ipsec transform-set <w> = Transform set tag
esp-des = ESP transform using DES cipher (56 bits)
esp-3des = ESP transform using 3DES(EDE) cipher (168 bits)
esp-aes = ESP transform using AES cipher
esp-gcm = ESP transform using GCM cipher
esp-md5-hmac = ESP transform using HMAC-MD5 auth
esp-sha-hmac = ESP transform using HMAC-SHA auth
esp-sha256-hmac = ESP transform using HMAC-SHA256 auth
ah-sha-hmac = AH-HMAC-SHA transform
esp-aes 128 = 128 bit keys
esp-aes 192 = 192 bit keys
esp-aes 256 = 256 bit keys
esp-gcm 128 = 128 bit keys
esp-gcm 192 = 192 bit keys
esp-gcm 256 = 256 bit keys
crypto ipsec profile = Configure an ipsec policy profile
crypto ipsec profile <w> = Name of the ipsec profile
cfg:crypto map = Enter a crypto map
crypto map <w> = WORD~Crypto map tag
crypto map <w> <n> = <1-65535>~Sequence to insert into crypto map entry
ipsec-isakmp = IPSEC w/ISAKMP
crypto key = Long term key operations
crypto key generate = Generate new keys
crypto key generate rsa = Generate RSA keys
crypto key generate rsa general-keys = Generate a general purpose RSA key pair for signing and encryption
modulus = Provide number of modulus bits on the command line
modulus <n> = <360-4096>~size of the key modulus [360-4096]
crypto key zeroize = Remove keys
crypto key zeroize rsa = Remove RSA keys
crypto ikev2 = Configure IKEv2 Options
crypto ikev2 authorization = IKEv2 authorization
crypto ikev2 authorization policy = Define IKEv2 authorization policy
crypto ikev2 authorization policy <w> = Name of the authorization policy
crypto ikev2 profile = Define IKEv2 Profiles
crypto ikev2 profile <w> = Name of IKEv2 Profile
crypto ikev2 proposal = Define IKEv2 proposals
crypto ikev2 proposal <w> = Name of IKEv2 proposal
crypto ikev2 policy = Define IKEV2 policies
crypto ikev2 policy <w> = Name of IKEv2 policy
line = Configure a terminal line
cfg:line vty = Virtual terminal
line vty <n> = <0-15>~First Line number
line vty <n> <n> = <0-15>~Last Line number
line console = Primary terminal line
line console <n> = <0-0>~First Line number
username = Establish User Name Authentication
username <w> = User name
username <w> privilege = Set user privilege level
username <w> privilege <n> = <0-15>~User privilege level
username <w> secret = Specify the secret for the user
username <w> password = Specify the password for the user
privilege <n> secret = Specify the secret for the user
privilege <n> password = Specify the password for the user
username <w> algorithm-type = Algorithm to use for hashing the plaintext secret for the user
privilege <n> algorithm-type = Algorithm to use for hashing the plaintext secret for the user
nopassword = No password is required for the user to log in
secret 0 = Specifies an UNENCRYPTED secret will follow
secret 5 = Specifies a MD5 HASHED secret will follow
secret 8 = Specifies a PBKDF2 HASHED secret will follow
secret 9 = Specifies a SCRYPT HASHED secret will follow
username <w> secret <line> = LINE~The UNENCRYPTED (cleartext) user secret
secret <line> = LINE~The UNENCRYPTED (cleartext) user secret
secret 0 <line> = LINE~The UNENCRYPTED (cleartext) user secret
secret 5 <line> = LINE~The HASHED user secret string
secret 8 <line> = LINE~The HASHED user secret string
secret 9 <line> = LINE~The HASHED user secret string
password 0 = Specifies an UNENCRYPTED password will follow
password 7 = Specifies a HIDDEN password will follow
password <line> = LINE~The UNENCRYPTED (cleartext) user password
password 0 <line> = LINE~The UNENCRYPTED (cleartext) user password
password 7 <line> = LINE~The HIDDEN user password string
ip domain-name = Define the default domain name
ip domain-name <w> = Default domain name
ip domain-lookup = Enable IP Domain Name System hostname translation
ip domain = IP DNS Resolver
ip domain name = Define the default domain name
ip domain name <w> = Default domain name
ip domain lookup = Enable IP Domain Name System hostname translation
ip name-server = Specify address of name server to use
name-server <ip> = Domain server IP address (maximum of 6)
name-server <ip> <ip> = Domain server IP address (maximum of 6)
name-server <ip> <ip> <ip> = Domain server IP address (maximum of 6)
name-server <ip6> = Domain server IP address (maximum of 6)
service = Modify use of network based services
service password-encryption = Encrypt system passwords
service timestamps = Timestamp debug/log messages
service timestamps log = Timestamp log messages
service timestamps debug = Timestamp debug messages
service sequence-numbers = Stamp logger messages with a sequence number
datetime = Timestamp with date and time
uptime = Timestamp with system uptime
msec = Include milliseconds in timestamp
localtime = Use local time zone for timestamps
show-timezone = Add time zone information to timestamp
year = Include year in timestamp
cfg:ntp = Configure NTP
ntp server = Configure NTP server
ntp peer = Configure NTP peer
ntp server <ip> = IP address of peer
ntp peer <ip> = IP address of peer
ntp server <ip> key = Configure peer authentication key
ntp peer <ip> key = Configure peer authentication key
key <n> = <1-65535>~Peer key number
prefer = Prefer this peer when possible
ntp server <ip> source = Interface for source address
ntp peer <ip> source = Interface for source address
ntp master = Act as NTP master clock
ntp master <n> = <1-15>~Stratum number
ntp source = Configure interface for source address
ntp authenticate = Authenticate time sources
ntp authentication-key = Authentication key for trusted time sources
ntp authentication-key <n> = <1-65535>~Key number
ntp authentication-key <n> md5 = MD5 authentication
ntp authentication-key <n> md5 <w> = Authentication key
ntp authentication-key <n> md5 <w> <n> = <0-7>~Authentication key encryption type
ntp trusted-key = Key numbers for trusted time sources
ntp trusted-key <n> = <1-65535>~Key number
ntp trusted-key <n> - = Range of trusted keys
ntp trusted-key <n> - <n> = <1-65535>~Last key number
cfg:ntp access-group = Control NTP access
ntp access-group peer = Provide full access
ntp access-group serve = Provide server and query access
ntp access-group serve-only = Provide only server access
ntp access-group query-only = Allow only control queries
ntp access-group peer <w> = <1-99>~Standard IP access list & <1300-1999>~Standard IP access list (expanded range) & WORD~Named access list
ntp access-group serve <w> = <1-99>~Standard IP access list & <1300-1999>~Standard IP access list (expanded range) & WORD~Named access list
ntp access-group serve-only <w> = <1-99>~Standard IP access list & <1300-1999>~Standard IP access list (expanded range) & WORD~Named access list
ntp access-group query-only <w> = <1-99>~Standard IP access list & <1300-1999>~Standard IP access list (expanded range) & WORD~Named access list
if:ntp = Configure NTP
if:ntp disable = Disable NTP traffic (both IP and IPv6)
cfg:clock = Configure time-of-day clock
clock timezone = Configure time zone
clock timezone <w> = name of time zone
clock timezone <w> <int> = <-23 - 23>~Hours offset from UTC
clock timezone <w> <int> <n> = <0-59>~Minutes offset from UTC
clock summer-time = Configure summer (daylight savings) time
clock summer-time <w> = name of time zone in summer
clock summer-time <w> recurring = Configure recurring summer time
clock summer-time <w> date = Configure absolute summer time
recurring <n> = <1-4>~Week number to start
recurring first = First week of the month
recurring last = Last week of the month
<day> = DAY~Weekday
<mon> = MONTH~Month
<hhmm> = hh:mm~Time (hh:mm)
<day> <mon> <hhmm> first = First week of the month
<day> <mon> <hhmm> last = Last week of the month
<day> <mon> <hhmm> <n> = <1-4>~Week number to end
recurring <n> <day> = DAY~Weekday to start
date <n> = <1-31>~Date to start
date <n> <mon> = MONTH~Month to start
date <n> <mon> <n> = <1993-2035>~Year to start
date <n> <mon> <n> <hhmm> = hh:mm~Time to start (hh:mm)
date <n> <mon> <n> <hhmm> <n> = <1-31>~Date to end
date <n> <mon> <n> <hhmm> <n> <mon> = MONTH~Month to end
date <n> <mon> <n> <hhmm> <n> <mon> <n> = <1993-2035>~Year to end
date <n> <mon> <n> <hhmm> <n> <mon> <n> <hhmm> = hh:mm~Time to end (hh:mm)
cfg:logging = Modify message logging facilities
logging <ip> = IP address of the logging host
logging host = Set syslog server IP address and parameters
logging host <ip> = IP address of the syslog server
logging on = Enable logging to all enabled destinations
logging buffered = Set buffered logging parameters
logging buffered <n> = <0-7>~Logging severity level
logging buffered <N> = <4096-2147483647>~Logging buffer size
logging buffered <N> <n> = <0-7>~Logging severity level
logging trap = Set syslog server logging level
logging trap <n> = <0-7>~Logging severity level
logging console = Set console logging parameters
logging monitor = Set terminal line (monitor) logging parameters
logging source-interface = Specify interface for source address in logging transactions
logging facility = Facility parameter for syslog messages
logging facility <w> = WORD~Facility, for example local0-local7, syslog or user
logging origin-id = Add origin ID to syslog messages
logging origin-id <w> = WORD~hostname, ip, ipv6 or string
emergencies = System is unusable (severity=0)
alerts = Immediate action needed (severity=1)
critical = Critical conditions (severity=2)
errors = Error conditions (severity=3)
warnings = Warning conditions (severity=4)
notifications = Normal but significant conditions (severity=5)
informational = Informational messages (severity=6)
debugging = Debugging messages (severity=7)
cdp = Configure CDP parameters
cfg:cdp = Global CDP configuration subcommands
if:cdp = CDP interface subcommands
cdp run = Enable CDP
cdp enable = Enable CDP on interface
cfg:lldp = Global LLDP configuration subcommands
lldp run = Enable LLDP
if:lldp = LLDP interface subcommands
lldp transmit = Enable LLDP transmission on interface
lldp receive = Enable LLDP reception on interface
cfg:vtp = Configure global VTP state
vtp mode = Configure VTP device mode
vtp mode transparent = Set the device to transparent mode
vtp mode server = Set the device to server mode
vtp mode client = Set the device to client mode
vtp mode off = Set the device to off mode
vtp domain = Set the name of the VTP administrative domain
vtp domain <w> = The ascii name for the VTP administrative domain
vtp password = Set the password for the VTP administrative domain
vtp password <w> = The ascii password for the VTP administrative domain
vtp version = Set the administrative domain to VTP version
vtp version 1 = Set the administrative domain VTP version number to 1
vtp version 2 = Set the administrative domain VTP version number to 2
vtp version 3 = Set the administrative domain VTP version number to 3
port-channel = EtherChannel configuration
port-channel load-balance = Load Balancing method
src-mac = Src Mac Addr
dst-mac = Dst Mac Addr
src-dst-mac = Src XOR Dst Mac Addr
src-ip = Src IP Addr
dst-ip = Dst IP Addr
src-dst-ip = Src XOR Dst IP Addr
spanning-tree = Spanning Tree Subsystem
cfg:spanning-tree vlan = VLAN Switch Spanning Tree
if:spanning-tree vlan = VLAN Switch Spanning Tree
spanning-tree vlan <vl> = WORD~vlan range, example: 1,3-5,7,9-11
hello-time = Set the hello interval for the spanning tree
forward-time = Set the forward delay for the spanning tree
max-age = Set the max age interval for the spanning tree
hello-time <n> = <1-10>~number of seconds between generation of config BPDUs
forward-time <n> = <4-30>~number of seconds for the forward delay timer
max-age <n> = <6-40>~maximum number of seconds the information in a BPDU is valid
spanning-tree vlan <vl> priority = Set the bridge priority for the spanning tree
spanning-tree vlan <vl> priority <n> = <0-61440>~bridge priority in increments of 4096
spanning-tree vlan <vl> root = Configure switch as root
root primary = Configure this switch as primary root for this spanning tree
root secondary = Configure switch as secondary root
spanning-tree pathcost = Spanning tree pathcost options
spanning-tree pathcost method = Method to calculate default port path cost
method long = Use 32 bit based values for default port path costs
method short = Use 16 bit based values for default port path costs
spanning-tree loopguard = Spanning tree loopguard options
spanning-tree loopguard default = Enable loopguard by default on all ports
cfg:spanning-tree portfast = Spanning tree portfast options
spanning-tree portfast default = Enable portfast by default on all access ports
portfast bpduguard = Enable portfast bpdu guard on this switch
portfast bpduguard default = Enable bpdu guard by default on all portfast ports
portfast bpdufilter = Enable portfast bpdu filter on this switch
portfast bpdufilter default = Enable bpdu filter by default on all portfast ports
spanning-tree etherchannel = Spanning tree etherchannel specific configuration
spanning-tree etherchannel guard = Configure guard features for etherchannel
misconfig = Enable guard to protect against etherchannel misconfiguration
spanning-tree mode = Spanning tree operating mode
mode pvst = Per-Vlan spanning tree mode
mode rapid-pvst = Per-Vlan rapid spanning tree mode
mode mst = Multiple spanning tree mode
ip ssh = Configure ssh options
ip ssh version = Specify protocol version to be supported
ip ssh version <n> = <1-2>~Protocol version
errdisable = Error disable
errdisable recovery = Error disable recovery
errdisable recovery cause = Enable error disable recovery for application
errdisable recovery cause <w> = WORD~Cause, for example all, bpduguard, psecure-violation or link-flap
errdisable recovery interval = Error disable recovery timer value
errdisable recovery interval <n> = <30-86400>~timer-interval(sec)
ip dns = Configure DNS server for a zone
ip dns server = Enable DNS server
ip host = Add an entry to the ip hostname table
ip host <host> = Name of host
ip host <host> <ip> = Host IP address
ip host <host> <ip> <ip> = Host IP address
ip host <host> <ip6> = Host IPv6 Address
ipv6 host = Configure static hostnames
ipv6 host <host> = Name of host
ipv6 host <host> <ip6> = IPv6 address
ipv6 nd raguard = RA_Guard Configuration Command
ipv6 nd raguard policy = Configure a policy for feature RA Guard
ipv6 nd raguard policy <w> = Policy name for feature RA Guard
ipv6 unicast-routing = Enable unicast routing
ipv6 cef = Cisco Express Forwarding for IPv6
cfg:ipv6 access-list = Configure access lists
cfg:ipv6 access-list <w> = User selected string identifying this access list
cfg:ipv6 dhcp = Configure IPv6 DHCP
ipv6 dhcp pool = Configure IPv6 DHCP pool
cfg:ipv6 dhcp pool <w> = DHCP pool name
ipv6 router = Enable an IPV6 routing process
ipv6 router ospf = Open Shortest Path First (OSPF)
ipv6 router ospf <n> = <1-65535>~Process ID
cfg:aaa = Authentication, Authorization and Accounting.
aaa new-model = Enable NEW access control commands and functions. (Disables OLD commands.)
aaa session-id = AAA Session ID
aaa session-id common = Use the same Session ID for all AAA service types
cfg:aaa group = AAA group definitions
aaa group server = AAA Server group definitions
aaa group server radius = Radius server-group definition
aaa group server tacacs+ = Tacacs+ server-group definition
aaa group server radius <w> = Server-group name
aaa group server tacacs+ <w> = Server-group name
cfg:aaa authentication = Authentication configurations parameters.
aaa authentication login = Set authentication lists for logins.
aaa authentication dot1x = Set authentication lists for IEEE 802.1x.
aaa authentication enable = Set authentication list for enable.
aaa authentication enable default = Use the default authentication method
aaa authentication login <w> = WORD~Named authentication list (max 31 characters), or default
aaa authentication dot1x <w> = WORD~Named authentication list, or default
cfg:aaa authorization = Authorization configurations parameters.
aaa authorization exec = For starting an exec (shell).
aaa authorization network = For network services. (PPP, SLIP, ARAP)
aaa authorization console = For enabling console authorization
aaa authorization commands = For exec (shell) commands.
aaa authorization commands <n> = <0-15>~Enable level
aaa authorization exec <w> = WORD~Named authorization list, or default
aaa authorization network <w> = WORD~Named authorization list, or default
aaa authorization commands <n> <w> = WORD~Named authorization list, or default
aaa accounting = Accounting configurations parameters.
aaa accounting exec = For starting an exec (shell).
aaa accounting dot1x = For dot1x sessions.
aaa accounting network = For network services. (PPP, SLIP, ARAP)
aaa accounting commands = For exec (shell) commands.
aaa accounting commands <n> = <0-15>~Enable level
aaa accounting exec <w> = WORD~Named accounting list, or default
aaa accounting dot1x <w> = WORD~Named accounting list, or default
aaa accounting network <w> = WORD~Named accounting list, or default
aaa accounting commands <n> <w> = WORD~Named accounting list, or default
start-stop = Record start and stop without waiting
stop-only = Record stop when service terminates.
start-stop group = Use Server-group
stop-only group = Use Server-group
<w> group = Use Server-group
default group = Use Server-group
local group = Use Server-group
enable group = Use Server-group
line group = Use Server-group
local-case group = Use Server-group
none group = Use Server-group
if-authenticated group = Use Server-group
cfg:group <w> = WORD~Server-group name, for example radius or tacacs+
cfg:local = Use local username authentication.
cfg:local-case = Use case-sensitive local username authentication.
cfg:none = NO authentication.
if-authenticated = Succeed if user has authenticated.
<w> enable = Use enable password for authentication.
<w> line = Use line password for authentication.
default enable = Use enable password for authentication.
default line = Use line password for authentication.
local enable = Use enable password for authentication.
local line = Use line password for authentication.
line enable = Use enable password for authentication.
enable line = Use line password for authentication.
none enable = Use enable password for authentication.
none line = Use line password for authentication.
local-case enable = Use enable password for authentication.
local-case line = Use line password for authentication.
if-authenticated enable = Use enable password for authentication.
if-authenticated line = Use line password for authentication.
cfg:radius = RADIUS server configuration command
cfg:tacacs = TACACS+ server configuration command
radius server = Configure a RADIUS server
tacacs server = Configure a TACACS+ server
radius server <w> = Name for the radius server configuration
tacacs server <w> = Name for the tacacs server configuration
radius-server = Modify RADIUS query parameters
radius-server host = Specify a RADIUS server
radius-server host <ip> = IP address of RADIUS server
radius-server host <ip> key = per-server encryption key (overrides default)
<n> key = per-server encryption key (overrides default)
key <w> = LINE~The UNENCRYPTED (cleartext) shared key
key 7 = Specifies HIDDEN key will follow
key 0 = Specifies an UNENCRYPTED key will follow
key 7 <w> = LINE~The HIDDEN shared key
key 0 <w> = LINE~The UNENCRYPTED (cleartext) shared key
auth-port = UDP port for RADIUS authentication server (default is 1645)
acct-port = UDP port for RADIUS accounting server (default is 1646)
auth-port <n> = <0-65535>~Port number
acct-port <n> = <0-65535>~Port number
radius-server key = encryption key shared with the radius servers
radius-server timeout = Time to wait for a RADIUS server to reply
radius-server retransmit = Specify the number of retries to active server
radius-server deadtime = Time to stop using a server that doesn't respond
radius-server timeout <n> = <1-1000>~Wait time (default 5 seconds)
radius-server retransmit <n> = <0-100>~Number of retries for a transaction (default is 3)
radius-server deadtime <n> = <1-1440>~time in minutes
radius-server vsa = Vendor specific attribute configuration
radius-server vsa send = Send vendor-specific attributes in requests
radius-server vsa send authentication = Send in access requests
tacacs-server = Modify TACACS query parameters
tacacs-server host = Specify a TACACS server
tacacs-server host <ip> = IP address of TACACS server
tacacs-server host <ip> key = per-server encryption key (overrides default)
tacacs-server key = Set TACACS+ encryption key.
ip radius = RADIUS configuration commands
ip tacacs = TACACS configuration commands
source-interface = Specify interface for source address
dot1x = IEEE 802.1X configuration
cfg:dot1x = IEEE 802.1X global configuration commands
if:dot1x = Interface Config Commands for IEEE 802.1X
dot1x system-auth-control = Enable or Disable SysAuthControl
security = Infra Security CLIs
security passwords = Password security CLIs
security passwords min-length = Minimum length of passwords
security passwords min-length <n> = <0-16>~Minimum length of all user/enable passwords
cfg:privilege = Command privilege parameters
privilege exec = Exec mode
privilege exec level = Set privilege level of command
privilege exec level <n> = <0-15>~Privilege level
privilege exec level <n> <line> = LINE~Initial keywords of the command to modify
cfg:login = Enable secure login checking
login block-for = Set quiet-mode active time period
login block-for <n> = <1-65535>~Time period in seconds
attempts = Set max number of fail attempts
attempts <n> = <1-65535>~Fail attempts
within = Watch period for fail attempts
within <n> = <1-65535>~Time period in seconds
login on-failure = Set options for failed login attempt
login on-success = Set options for successful login attempt
login on-failure log = Generate syslogs on failure logins
login on-success log = Generate syslogs on successful logins
arp = Set a static ARP entry
arp access-list = Named access-list
arp access-list <w> = Access-list name
cfg:ip arp = IP ARP global configuration
ip arp inspection = Arp Inspection configuration
cfg:ip arp inspection vlan = Enable/Disable ARP Inspection on vlans
ip arp inspection vlan <vl> = WORD~vlan range, example: 1,3-5,7,9-11
ip arp inspection validate = Validate addresses
validate src-mac = Validate source MAC address
validate dst-mac = Validate destination MAC address
validate ip = Validate IP addresses
dst-mac src-mac = Validate source MAC address
ip src-mac = Validate source MAC address
src-mac dst-mac = Validate destination MAC address
ip dst-mac = Validate destination MAC address
src-mac ip = Validate IP addresses
dst-mac ip = Validate IP addresses
ip arp inspection filter = Specify ARP acl to be applied
ip arp inspection filter <w> = ARP acl name
filter <w> vlan = Vlans to apply the ARP acl
filter <w> vlan <vl> = WORD~vlan range, example: 1,3-5,7,9-11
filter <w> vlan <vl> static = Apply the ACL statically
cfg:ip source = Configure source binding
ip source binding = IP source guard static binding
ip source binding <mac> = binding MAC address
ip source binding <mac> vlan = binding VLAN
ip source binding <mac> vlan <n> = <1-4094>~binding VLAN number
ip source binding <mac> vlan <n> <ip> = binding IP address
ip source binding <mac> vlan <n> <ip> interface = binding interface
snmp-server = Modify SNMP engine parameters
snmp-server community = Enable SNMP; set community string and access privs
snmp-server community <w> = SNMP community string
ro = Read-only access with this community string
rw = Read-write access with this community string
community <w> view = Restrict this community to a named MIB view
view <w> = MIB view name
ro <w> = <1-99>~Std IP accesslist allowing access with this community string & <1300-1999>~Expanded IP accesslist allowing access with this community string & WORD~Access-list name
rw <w> = <1-99>~Std IP accesslist allowing access with this community string & <1300-1999>~Expanded IP accesslist allowing access with this community string & WORD~Access-list name
snmp-server group = Define a User Security Model group
snmp-server group <w> = Name of the group
v3 = user using the v3 security model
v3 noauth = group using the noAuthNoPriv Security Level
v3 auth = group using the authNoPriv Security Level
v3 priv = group using SNMPv3 authPriv security level
cfg:read = specify a read view for the group
cfg:write = specify a write view for the group
cfg:notify = specify a notify view for the group
cfg:access = specify an access-list associated with this group
cfg:read <w> = read view name
cfg:write <w> = write view name
cfg:notify <w> = notify view name
cfg:access <w> = <1-99>~Standard IP Access list allowing access with this group & WORD~Access-list name
snmp-server user = Define a user who can access the SNMP engine
snmp-server user <w> = Name of the user
snmp-server user <w> <w> = Group to which the user belongs
snmp-server user <w> <w> v3 auth = authentication parameters for the user
auth md5 = Use HMAC MD5 algorithm for authentication
auth sha = Use HMAC SHA algorithm for authentication
auth md5 <w> = authentication pasword for user
auth sha <w> = authentication pasword for user
<w> priv = encryption parameters for the user
priv aes = Use AES algorithm for encryption
priv des = Use 56 bit DES algorithm for encryption
priv 3des = Use 168 bit 3DES algorithm for encryption
priv aes 128 = Use 128 bit AES algorithm for encryption
priv aes 192 = Use 192 bit AES algorithm for encryption
priv aes 256 = Use 256 bit AES algorithm for encryption
priv aes 128 <w> = privacy pasword for user
priv aes 192 <w> = privacy pasword for user
priv aes 256 <w> = privacy pasword for user
priv des <w> = privacy pasword for user
priv 3des <w> = privacy pasword for user
cfg:snmp-server view = Define an SNMPv3 MIB view
snmp-server view <w> = Name of the view
snmp-server view <w> <w> = MIB view family name
included = MIB family is included in the view
excluded = MIB family is excluded from the view
snmp-server host = Specify hosts to receive SNMP notifications
snmp-server host <ip> = IP address of SNMP notification host
host <ip> traps = Send Trap messages to this host
host <ip> informs = Send Inform messages to this host
snmp-server host <ip> version = SNMP version to use for notification messages
traps version = SNMP version to use for notification messages
informs version = SNMP version to use for notification messages
version 1 = Use SNMPv1
version 2c = Use SNMPv2c
version 3 = Use SNMPv3
version 3 auth = Use the SNMPv3 authNoPriv Security Level
version 3 noauth = Use the SNMPv3 noAuthNoPriv Security Level
version 3 priv = Use the SNMPv3 authPriv Security Level
version 1 <w> = SNMPv1/v2c community string or SNMPv3 user name
version 2c <w> = SNMPv1/v2c community string or SNMPv3 user name
version 3 auth <w> = SNMPv1/v2c community string or SNMPv3 user name
version 3 noauth <w> = SNMPv1/v2c community string or SNMPv3 user name
version 3 priv <w> = SNMPv1/v2c community string or SNMPv3 user name
host <ip> <w> = SNMPv1/v2c community string or SNMPv3 user name
host <ip> traps <w> = SNMPv1/v2c community string or SNMPv3 user name
host <ip> informs <w> = SNMPv1/v2c community string or SNMPv3 user name
snmp-server enable = Enable SNMP Traps
snmp-server enable traps = Enable SNMP Traps
traps <line> = WORD~Trap type, for example snmp, config, syslog or port-security
snmp-server location = Text for mib object sysLocation
snmp-server contact = Text for mib object sysContact
snmp-server location <line> = LINE~The physical location of this node
snmp-server contact <line> = LINE~identification of the contact person for this managed node
snmp-server trap-source = Assign an interface for the source address of all traps
track <n> interface = Select an interface to track
line-protocol = Track interface line-protocol
track <n> interface <if> ip = Interface IP parameters
track <n> interface <if> ip routing = Track interface IP routing capability
track <n> ip = IP protocol
track <n> ip sla = IP Service Level Agreement
track <n> ip sla <n> = <1-2147483647>~Entry number
track <n> ip sla <n> reachability = Reachability
track <n> ip sla <n> state = Return code state
track <n> ip route = IP route
track <n> ip route <ip> = Network prefix
track <n> ip route <ip> <mask> = Network mask
track <n> ip route <ip> <mask> reachability = Reachability
track <n> list = Group objects in a list
track <n> list boolean = Boolean list
boolean and = Boolean and
boolean or = Boolean or
ip sla = IP Service Level Agreement
ip sla <n> = <1-2147483647>~Entry Number
ip sla schedule = IP SLAs Entry Scheduling
ip sla schedule <n> = <1-2147483647>~Entry number
life = Length of time to execute in seconds
life forever = continue running forever
life <n> = <0-2147483647>~Life seconds (default 3600)
start-time = When to start this entry
start-time now = Start now
start-time pending = Start pending
start-time after = Start after a certain amount of time from now
start-time after <time> = hh:mm:ss~Start after hh:mm:ss from now
start-time <time> = hh:mm:ss~Start time (hh:mm:ss)
ageout = How long to keep this Entry when inactive
ageout <n> = <0-2073600>~Ageout seconds (default 0 never ages out)
cfg:recurring = Probe to be scheduled automatically every day
class-map = Configure QoS Class Map
class-map match-any = Logical-OR all matching statements under this classmap
class-map match-all = Logical-AND all matching statements under this classmap
class-map <w> = class-map name
class-map match-any <w> = class-map name
class-map match-all <w> = class-map name
policy-map = Configure QoS Policy Map
policy-map <w> = Policy-map name
mls = Global MLS configuration commands
if:mls = mls interface commands
cfg:mls qos = Enable QoS globally
mls qos map = Global QoS map configuration
mls qos map cos-dscp = CoS-to-DSCP map: 8 dscp values for cos values 0-7
cos-dscp <n> = <0-63>~8 dscp values separated by spaces
cos-dscp <n> <n> = <0-63>~8 dscp values separated by spaces
cos-dscp <n> <n> <n> = <0-63>~8 dscp values separated by spaces
cos-dscp <n> <n> <n> <n> = <0-63>~8 dscp values separated by spaces
cos-dscp <n> <n> <n> <n> <n> = <0-63>~8 dscp values separated by spaces
cos-dscp <n> <n> <n> <n> <n> <n> = <0-63>~8 dscp values separated by spaces
cos-dscp <n> <n> <n> <n> <n> <n> <n> = <0-63>~8 dscp values separated by spaces
cos-dscp <n> <n> <n> <n> <n> <n> <n> <n> = <0-63>~8 dscp values separated by spaces
cfg:ip local = Specify local options
ip local pool = IP Local address pool lists
ip local pool <w> = Pool name
ip local pool <w> <ip> = First IP address of range
ip local pool <w> <ip> <ip> = Last IP address of range
ip ftp = FTP configuration commands
ip ftp username = Specify username for FTP connections
ip ftp username <w> = username used for FTP connections
ip ftp password = Specify password for FTP connections
ip ftp password 7 = Specifies a HIDDEN password will follow
ip ftp password <w> = LINE~The UNENCRYPTED (cleartext) password
ip ftp password 7 <w> = LINE~The HIDDEN password string
ip tftp = tftp configuration commands
ip scp = Scp commands
ip scp server = Scp server configuration
ip scp server enable = Enable scp server
wlan = Configure WLAN
wlan <w> = WLAN profile name
cfg:wlan <w> <n> = <1-4096>~WLAN identifier
cfg:wlan <w> <n> <line> = WORD~SSID
wireless management = Wireless management commands
wireless management interface = Wireless management interface
wireless management trustpoint = Trustpoint of the management interface
wireless management trustpoint <w> = Trustpoint name
wireless profile = Configure a wireless profile
wireless profile policy = Configure a policy profile
wireless profile flex = Configure a flex profile
wireless profile policy <w> = Policy profile name
wireless profile flex <w> = Flex profile name
wireless tag = Configure a wireless tag
wireless tag policy = Configure a policy tag
wireless tag site = Configure a site tag
wireless tag rf = Configure an RF tag
wireless tag policy <w> = Policy tag name
wireless tag site <w> = Site tag name
wireless tag rf <w> = RF tag name
wireless country = Configure the country code
wireless country <w> = Two letter country code, for example US
wireless mobility = Configure mobility
wireless mobility group = Configure the mobility group
wireless mobility group name = Configure the mobility group name
wireless mobility group name <w> = Mobility group name
cfg:ap = Access point configuration
cfg:ap <mac> = Ethernet MAC address of the AP
ap country = Country code
ap country <w> = Two letter country code, for example US
cfg:ap dot11 = 802.11 radio configuration
cfg:ap dot11 24ghz shutdown = Disable the 2.4 GHz network
cfg:ap dot11 5ghz shutdown = Disable the 5 GHz network
shutdown = Shutdown the selected interface
description = Interface specific description
description <line> = LINE~Up to 200 characters describing this interface
if:ip = Interface Internet Protocol config commands
if:ipv6 = IPv6 interface subcommands
if:ip address = Set the IP address of an interface
ip address <ip> = IP address
ip address <ip> <mask> = IP subnet mask
switchport = Set switching mode characteristics
switchport mode = Set trunking mode of the interface
switchport mode access = Set trunking mode to ACCESS unconditionally
switchport mode trunk = Set trunking mode to TRUNK unconditionally
switchport mode dynamic = Set trunking mode to dynamically negotiate access or trunk mode
switchport mode dynamic auto = Set trunking mode dynamic negotiation parameter to AUTO
switchport mode dynamic desirable = Set trunking mode dynamic negotiation parameter to DESIRABLE
switchport access = Set access mode characteristics of the interface
switchport access vlan = Set VLAN when interface is in access mode
switchport access vlan <n> = <1-4094>~VLAN ID of the VLAN when this port is in access mode
switchport voice = Voice appliance attributes
switchport voice vlan = Vlan for voice traffic
switchport voice vlan <n> = <1-4094>~Vlan for voice traffic
switchport trunk = Set trunking characteristics of the interface
switchport trunk native = Set trunking native characteristics when interface is in trunking mode
switchport trunk native vlan = Set native VLAN when interface is in trunking mode
switchport trunk native vlan <n> = <1-4094>~VLAN ID of the native VLAN when this port is in trunking mode
switchport trunk encapsulation = Set trunking encapsulation when interface is in trunking mode
trunk encapsulation dot1q = Interface uses only 802.1q trunking encapsulation when trunking
switchport trunk allowed = Set allowed VLAN characteristics when interface is in trunking mode
switchport trunk allowed vlan = Set allowed VLANs when interface is in trunking mode
allowed vlan <vl> = WORD~VLAN IDs of the allowed VLANs when this port is in trunking mode
allowed vlan add = add VLANs to the current list
allowed vlan all = all VLANs
allowed vlan except = all VLANs except the following
allowed vlan none = no VLANs
allowed vlan remove = remove VLANs from the current list
allowed vlan add <vl> = WORD~VLAN IDs of the allowed VLANs when this port is in trunking mode
allowed vlan except <vl> = WORD~VLAN IDs of the disallowed VLANs when this port is in trunking mode
allowed vlan remove <vl> = WORD~VLAN IDs of the disallowed VLANs when this port is in trunking mode
switchport nonegotiate = Device will not engage in negotiation protocol on this interface
switchport port-security = Security related command
switchport port-security maximum = Max secure addresses
switchport port-security maximum <n> = <1-6144>~Maximum addresses
switchport port-security violation = Security violation mode
switchport port-security violation shutdown = Security violation shutdown mode
switchport port-security violation restrict = Security violation restrict mode
switchport port-security violation protect = Security violation protect mode
switchport port-security mac-address = Secure mac address
switchport port-security mac-address <mac> = 48 bit mac address
switchport port-security mac-address sticky = Configure dynamic secure addresses as sticky
switchport port-security mac-address sticky <mac> = 48 bit mac address
channel-group = Etherchannel/port bundling configuration
channel-group <n> = <1-48>~Channel group number
channel-group <n> mode = Etherchannel Mode of the interface
mode active = Enable LACP unconditionally
mode passive = Enable LACP only if a LACP device is detected
mode on = Enable Etherchannel only
mode desirable = Enable PAgP unconditionally
mode auto = Enable PAgP only if a PAgP device is detected
channel-protocol = Select the channel protocol (LACP, PAgP)
channel-protocol lacp = Prepare interface for LACP protocol
channel-protocol pagp = Prepare interface for PAgP protocol
power = Power configuration
power inline = Inline power configuration
power inline auto = Automatically detect and power inline devices
power inline never = Never apply inline power
power inline static = High priority inline power interface
power inline consumption = Configure the inline device consumption
power inline consumption <n> = <4000-30000>~milli-watts
power inline auto max = Maximum power configured on this interface
power inline static max = Maximum power configured on this interface
max <n> = <4000-60000>~milli-watts
if:spanning-tree portfast = Enable an interface to move directly to forwarding on link up
if:spanning-tree portfast trunk = Enable portfast on the interface even in trunk mode
if:spanning-tree portfast disable = Disable portfast for this interface
if:spanning-tree cost = Change an interface's spanning tree port path cost
if:spanning-tree cost <n> = <1-200000000>~port path cost
if:spanning-tree port-priority = Change an interface's spanning tree port priority
if:port-priority <n> = <0-240>~port priority in increments of 16
if:spanning-tree vlan <vl> cost = Change an interface's per VLAN spanning tree path cost
if:spanning-tree vlan <vl> cost <n> = <1-200000000>~Change an interface's per VLAN spanning tree path cost
if:spanning-tree vlan <vl> port-priority = Change an interface's spanning tree port priority
if:spanning-tree guard = Change an interface's spanning tree guard mode
if:spanning-tree guard root = Set guard mode to root guard on interface
if:spanning-tree guard loop = Set guard mode to loop guard on interface
if:spanning-tree guard none = Set guard mode to none
if:spanning-tree bpdufilter = Don't send or receive BPDUs on this interface
if:spanning-tree bpdufilter enable = Enable BPDU filtering for this interface
if:spanning-tree bpdufilter disable = Disable BPDU filtering for this interface
if:spanning-tree bpduguard = Don't accept BPDUs on this interface
if:spanning-tree bpduguard enable = Enable BPDU guard for this interface
if:spanning-tree bpduguard disable = Disable BPDU guard for this interface
if:spanning-tree link-type = Specify a link type for spanning tree protocol use
link-type point-to-point = Consider the interface as point-to-point
link-type shared = Consider the interface as shared
if:ip dhcp = Configure DHCP parameters for this interface
ip dhcp snooping limit = DHCP Snooping limit
ip dhcp snooping limit rate = DHCP Snooping limit
ip dhcp snooping limit rate <n> = <1-2048>~DHCP snooping rate limit
ip dhcp snooping trust = DHCP Snooping trust config
mdix = Set Media Dependent Interface with Crossover
mdix auto = Enable automatic MDI crossover detection on this interface
negotiation = Select Autonegotiation mode
negotiation auto = Perform link autonegotiation
load-interval = Specify interval for load calculation for an interface
load-interval <n> = <30-600>~Load interval delay in seconds
ipv6 nd raguard attach-policy = Attach a policy for feature RA Guard
ipv6 nd raguard attach-policy <w> = Policy name for feature RA Guard
ipv6 nd raguard vlan = Apply RA Guard to a vlan
raguard vlan <vl> = WORD~VLAN IDs of the VLANs to which the policy applies
ipv6 nd raguard attach-policy <w> vlan = Attach the policy to a vlan
ipv6 nd raguard attach-policy <w> vlan <vl> = WORD~VLAN IDs of the VLANs to which the policy applies
speed = Configure speed operation.
speed 10 = Force 10 Mbps operation
speed 100 = Force 100 Mbps operation
speed 1000 = Force 1000 Mbps operation
speed auto = Enable AUTO speed configuration
speed nonegotiate = Do not negotiate speed
duplex = Configure duplex operation.
duplex auto = Enable AUTO duplex configuration
duplex full = Force full duplex operation
duplex half = Force half-duplex operation
if:authentication = Auth Manager Interface Configuration Commands
authentication port-control = Set the port-control value
port-control auto = PortState will be set to AUTO
port-control force-authorized = PortState set to Authorized
port-control force-unauthorized = PortState set to UnAuthorized
authentication host-mode = Set the Host mode for authentication on this interface
host-mode single-host = Single Host Mode
host-mode multi-domain = Multi Domain Mode
host-mode multi-auth = Multiple Authentication Mode
host-mode multi-host = Multiple Host Mode
authentication order = Add an authentication method to the order list
authentication priority = Add an authentication method to the priority list
<w> dot1x = 802.1X authentication
order dot1x = Authentication method "dot1x" allowed
order mab = Authentication method "mab" allowed
order webauth = Authentication method "webauth" allowed
priority dot1x = Authentication method "dot1x" allowed
priority mab = Authentication method "mab" allowed
priority webauth = Authentication method "webauth" allowed
mab dot1x = Authentication method "dot1x" allowed
webauth dot1x = Authentication method "dot1x" allowed
dot1x mab = Authentication method "mab" allowed
webauth mab = Authentication method "mab" allowed
webauth = Authentication method "webauth" allowed
authentication event = Set action for authentication events
event fail = Configure failed authentication actions/parameters
event no-response = Configure non-responsive host actions
event server = Configure actions for AAA server events
event server dead = Configure AAA server dead action/parameters
action = Configure required actions for authentication events
action authorize = Authorize the port
action authorize vlan = Configure Authentication Fail vlan
action authorize vlan <n> = <1-4094>~Enter a VlanId
authentication violation = Configure action to take on security violations
authentication violation protect = Drop unexpected incoming MAC addresses. No syslog
authentication violation replace = Remove the existing session and initiate authentication for the new host
authentication violation restrict = Generate a syslog when a violation occurs
authentication violation shutdown = Error disable the port
authentication periodic = Enable or Disable Reauthentication for this port
authentication open = Enable or Disable open access on this port
dot1x pae = Set 802.1x interface pae type
dot1x pae authenticator = Set pae type to Authenticator
dot1x port-control = Set the port-control value
dot1x timeout = Various Timeouts
dot1x timeout tx-period = Timeout for supplicant retries
dot1x timeout tx-period <n> = <1-65535>~Enter value between 1 and 65535
mab = MAC Authentication Bypass Interface Config Commands
if:ip arp = Configure ARP features
if:ip arp inspection trust = Configure Trust state
if:ip arp inspection limit = Configure Rate limit of incoming ARP packets
if:ip arp inspection limit rate = Rate Limit
if:ip arp inspection limit rate <n> = <0-2048>~Packets per second
if:service-policy = Configure CBWFQ policy
service-policy input = Assign policy-map to the input of an interface
service-policy output = Assign policy-map to the output of an interface
service-policy input <w> = policy-map name
service-policy output <w> = policy-map name
if:mls qos = QoS interface commands
mls qos trust = Configure port trust state
mls qos trust cos = Classify by packet COS
mls qos trust dscp = Classify by packet DSCP
mls qos trust device = trusted device class
mls qos trust device cisco-phone = Cisco IP Phone
mls qos cos = Configure interface COS parameters
mls qos cos <n> = <0-7>~class of service value between 0 and 7
encapsulation = Set encapsulation type for an interface
encapsulation dot1Q = IEEE 802.1Q Virtual LAN
encapsulation dot1Q <n> = <1-4094>~IEEE 802.1Q VLAN ID
encapsulation dot1Q <n> native = Make this as native vlan
ip helper-address = Specify a destination address for UDP broadcasts
ip helper-address <ip> = IP destination address
if:ip access-group = Specify access control for packets
ip access-group <w> = <1-199>~IP access list (standard or extended) & <1300-2699>~IP expanded access list (standard or extended) & WORD~Access-list name
ip access-group <w> in = inbound packets
ip access-group <w> out = outbound packets
if:ip nat = NAT interface commands
if:ip nat inside = Inside interface for address translation
if:ip nat outside = Outside interface for address translation
ip redirects = Enable sending ICMP Redirect messages
ip unreachables = Enable sending ICMP Unreachable messages
ip proxy-arp = Enable proxy ARP
if:ip mtu = Set IP Maximum Transmission Unit
if:ip mtu <n> = <68-1500>~MTU (bytes)
if:mtu = Set the interface Maximum Transmission Unit (MTU)
if:mtu <n> = <64-9216>~MTU size in bytes
if:ip tcp = TCP interface commands
adjust-mss = Adjust the mss of transit packets
adjust-mss <n> = <500-1460>~Maximum segment size in bytes
if:ipv6 tcp = TCP interface commands
ipv6 tcp adjust-mss <n> = <40-1940>~Maximum segment size in bytes
if:ip ospf = OSPF interface commands
if:ipv6 ospf = OSPF interface commands
hello-interval = Time between HELLO packets
hello-interval <n> = <1-65535>~Seconds
dead-interval = Interval after which a neighbor is declared dead
dead-interval <n> = <1-65535>~Seconds
ospf cost = Interface cost
ospf cost <n> = <1-65535>~Cost
mtu-ignore = Ignores the MTU in DBD packets
ip ospf authentication = Enable authentication
ip ospf authentication message-digest = Use message-digest authentication
ip ospf authentication null = Use no authentication
ip ospf authentication-key = Authentication password (key)
ip ospf authentication-key <w> = LINE~The OSPF password (key) (only the first 8 characters are used)
ip ospf message-digest-key = Message digest authentication password (key)
ip ospf message-digest-key <n> = <1-255>~Key ID
ip ospf message-digest-key <n> md5 = Use MD5 algorithm
ip ospf message-digest-key <n> md5 <w> = LINE~The OSPF password (key) (only the first 16 characters are used)
ospf network = Network type
ospf network point-to-point = Specify OSPF point-to-point network
ospf network broadcast = Specify OSPF broadcast multi-access network
if:ip ospf <n> = <1-65535>~Process ID
if:ipv6 ospf <n> = <1-65535>~Process ID
if:ip ospf <n> area = Set the OSPF area ID
if:ipv6 ospf <n> area = Set the OSPF area ID
area <n> = <0-4294967295>~OSPF area ID as a decimal value
area <ip> = A.B.C.D~OSPF area ID in IP address format
ospf priority = Router priority
ospf priority <n> = <0-255>~Priority
if:bandwidth = Set bandwidth informational parameter
if:bandwidth <n> = <1-10000000>~Bandwidth in kilobits
standby = HSRP interface configuration commands
standby <n> = <0-4095>~group number
standby <n> ip = Enable HSRP and set the virtual IP address
standby <n> ip <ip> = Virtual IP address
standby <n> priority = Priority level
standby <n> priority <n> = <0-255>~Priority value
standby <n> preempt = Overthrow lower priority Active routers
preempt delay = Wait before preempting
preempt delay minimum = Delay at least this long
preempt delay minimum <n> = <0-3600>~Number of seconds for minimum delay
standby version = HSRP version
standby version <n> = <1-2>~Version number
standby <n> authentication = Authentication
standby <n> authentication <w> = WORD~Plain text authentication string (8 chars max)
standby <n> authentication text = Plain text authentication
standby <n> authentication text <w> = WORD~Plain text authentication string (8 chars max)
standby <n> authentication md5 = Use MD5 authentication
vrrp <n> authentication md5 = Use MD5 authentication
key-string = Set key string
key-string <w> = WORD~Key string (64 chars max)
standby <n> track = Priority tracking
standby <n> track <n> = <1-1000>~Tracked object number
standby <n> track <n> decrement = Priority decrement
vrrp <n> track <n> decrement = Priority decrement
decrement <n> = <1-255>~Decrement value
standby <n> track <if> <n> = <1-255>~Decrement value
standby <n> name = Redundancy name string
standby <n> name <w> = name string
standby <n> timers = Hello and hold timers
standby <n> timers <n> = <1-254>~Hello interval in seconds
standby <n> timers <n> <n> = <1-255>~Hold time in seconds
vrrp = VRRP Interface configuration commands
vrrp <n> = <1-255>~Group number
vrrp <n> ip = Enable Virtual Router Redundancy Protocol (VRRP) for IP
vrrp <n> ip <ip> = VRRP group IP address
vrrp <n> priority = Priority of this VRRP group
vrrp <n> priority <n> = <1-254>~Priority level
vrrp <n> preempt = Enable preemption of lower priority Master
vrrp <n> track = Event Tracking
vrrp <n> track <n> = <1-1000>~Tracked object number
vrrp <n> authentication = Authentication string
vrrp <n> authentication text = Plain text authentication
vrrp <n> authentication text <w> = WORD~Plain text authentication string
vrrp <n> timers = Set the VRRP timers
vrrp <n> timers advertise = Set the Advertisement timer
vrrp <n> timers advertise <n> = <1-255>~Advertisement interval in seconds
vrrp <n> description = Group specific description
vrrp <n> description <w> = LINE~Up to 80 characters describing this group
if:crypto = Encryption/Decryption commands
if:crypto map = Assign a Crypto Map
if:crypto map <w> = WORD~Crypto Map tag
ip unnumbered = Enable IP processing without an explicit address
ip dhcp relay information trusted = Received DHCP packet may contain relay info option with zero giaddr
ipv6 address = Configure IPv6 address on interface
ipv6 address <adr6> = IPv6 prefix
ipv6 address <ip6> = IPv6 link-local address
eui-64 = Use eui-64 interface identifier
link-local = Use link-local address
ipv6 enable = Enable IPv6 on interface
ipv6 mtu = Set IPv6 Maximum Transmission Unit
ipv6 mtu <n> = <1280-9216>~MTU (bytes)
ipv6 traffic-filter = Access control list for packets
ipv6 traffic-filter <w> = Access-list name
ipv6 traffic-filter <w> in = inbound packets
ipv6 traffic-filter <w> out = outbound packets
ipv6 nd = IPv6 interface Neighbor Discovery subcommands
other-config-flag = Hosts should use DHCP for non-address config
managed-config-flag = Hosts should use DHCP for address config
ipv6 nd ra = Router Advertisement control
ipv6 nd ra suppress = Suppress IPv6 Router Advertisements
ipv6 nd ra suppress all = Suppress all IPv6 RA
ipv6 nd ra lifetime = Set IPv6 Router Advertisement Lifetime
ipv6 nd ra lifetime <n> = <0-9000>~RA Lifetime (seconds)
ipv6 nd ra interval = Set IPv6 Router Advertisement Interval
ipv6 nd ra interval <n> = <4-1800>~RA Interval (sec)
router-preference = Set default router preference value
router-preference high = High default router preference
router-preference medium = Medium default router preference
router-preference low = Low default router preference
ipv6 nd prefix = Configure IPv6 Routing Prefix Advertisement
ipv6 nd prefix default = Specify prefix default parameters
ipv6 nd prefix <pfx6> = IPv6 prefix
nd prefix default <n> = <0-4294967295>~Valid Lifetime (secs)
nd prefix <pfx6> <n> = <0-4294967295>~Valid Lifetime (secs)
nd prefix default <n> <n> = <0-4294967295>~Preferred Lifetime (secs)
nd prefix <pfx6> <n> <n> = <0-4294967295>~Preferred Lifetime (secs)
no-advertise = Do not advertise prefix
no-autoconfig = Do not use prefix for autoconfiguration
off-link = Do not use prefix for onlink determination
if:ipv6 dhcp = IPv6 DHCP interface subcommands
if:ipv6 dhcp server = Act as an IPv6 DHCP server
if:ipv6 dhcp server <w> = Name of IPv6 DHCP pool
if:ipv6 dhcp server automatic = Automatically select a pool
rapid-commit = Enable Rapid-Commit
if:ipv6 dhcp relay = Act as an IPv6 DHCP relay agent
if:ipv6 dhcp relay destination = Configure relay destination
if:ipv6 dhcp relay destination <ip6> = IPv6 address
tunnel = protocol-over-protocol tunneling
tunnel source = source of tunnel packets
tunnel source <ifip> = A.B.C.D~ip address
tunnel destination = destination of tunnel
tunnel destination <ip> = ip address
tunnel mode = tunnel encapsulation method
tunnel mode gre = generic route encapsulation protocol
tunnel mode gre ip = over IP
tunnel mode ipsec = IPSec tunnel encapsulation
tunnel mode ipsec ipv4 = over IPv4
tunnel key = security or selector key
tunnel key <n> = <0-4294967295>~key
tunnel path-mtu-discovery = Enable Path MTU Discovery on tunnel
tunnel protection = Enable tunnel protection
tunnel protection ipsec = Use ipsec to protect this tunnel interface
tunnel protection ipsec profile = Determine the ipsec policy profile to use.
tunnel protection ipsec profile <w> = WORD~IPSEC profile name
rag:device-role = Sets the role of the device attached to the port
device-role host = Attached device is a host
device-role router = Attached device is a router
trusted-port = setup trusted port
vlan:name = Ascii name of the VLAN
vlan:name <w> = The ascii name for the VLAN
vlan:state = Operational state of the VLAN
vlan:state active = VLAN Active State
vlan:state suspend = VLAN Suspended State
vlan:shutdown = Shutdown VLAN switching
ospf:exit = Exit from routing protocol configuration mode
bgp:exit = Exit from routing protocol configuration mode
router-id = router-id for this OSPF process
router-id <ip> = OSPF router-id in IP address format
ospf:network = Enable routing on an IP network
ospf:network <ip> = Network number
ospf:network <ip> <mask> = OSPF wild card bits
ospf:network <ip> <mask> area = Set the OSPF area ID
passive-interface = Suppress routing updates on an interface
passive-interface default = Suppress routing updates on all interfaces
default-information = Control distribution of default information
default-information originate = Distribute a default route
originate always = Always advertise default route
ospf:metric = OSPF default metric
ospf:metric <n> = <0-16777214>~OSPF default metric
metric-type = OSPF metric type for default routes
metric-type 1 = Set OSPF External Type 1 metrics
metric-type 2 = Set OSPF External Type 2 metrics
redistribute = Redistribute information from another routing protocol
redistribute static = Static routes
redistribute connected = Connected
subnets = Consider subnets for redistribution into OSPF
auto-cost = Calculate OSPF interface cost according to bandwidth
reference-bandwidth = Use reference bandwidth method to assign OSPF cost
reference-bandwidth <n> = <1-4294967>~The reference bandwidth in terms of Mbits per second
maximum-paths = Forward packets over multiple paths
maximum-paths <n> = <1-32>~Number of paths
ospf:area = OSPF area parameters
ospf:area <n> authentication = Enable authentication
ospf:area <n> authentication message-digest = Use message-digest authentication
log-adjacency-changes = Log changes in adjacency state
dhcp6:address = IPv6 address allocation
address prefix = Configure IPv6 address prefix
address prefix <pfx6> = IPv6 prefix
address prefix <pfx6> lifetime = Set prefix lifetimes
address prefix <pfx6> lifetime <n> = <60-4294967295>~Valid lifetime (seconds)
address prefix <pfx6> lifetime <n> <n> = <60-4294967295>~Preferred lifetime (seconds)
dns-server = DNS servers
dhcp6:dns-server <ip6> = Server's IPv6 address
domain-name = Domain name
domain-name <w> = Domain name
link-address = Link-address to match
link-address <pfx6> = IPv6 prefix
bgp:bgp = BGP specific commands
bgp router-id = Override configured router identifier (peers will reset)
bgp router-id <ip> = Manually configured router identifier
bgp log-neighbor-changes = Log neighbor up/down and reset reason
neighbor = Specify a neighbor router
neighbor <ip> = Neighbor address
neighbor <ip> remote-as = Specify a BGP neighbor
neighbor <ip> remote-as <n> = <1-4294967295>~AS of remote neighbor
neighbor <ip> description = Neighbor specific description
neighbor <ip> description <line> = LINE~Up to 80 characters describing this neighbor
neighbor <ip> update-source = Source of routing updates
neighbor <ip> next-hop-self = Disable the next hop calculation for this neighbor
neighbor <ip> ebgp-multihop = Allow EBGP neighbors not on directly connected networks
neighbor <ip> ebgp-multihop <n> = <1-255>~maximum hop count
neighbor <ip> shutdown = Administratively shut down this neighbor
neighbor <ip> prefix-list = Filter updates to/from this neighbor
neighbor <ip> prefix-list <w> = WORD~Name of a prefix list
neighbor <ip> prefix-list <w> in = Filter incoming updates
neighbor <ip> prefix-list <w> out = Filter outgoing updates
neighbor <ip> activate = Enable the Address Family for this Neighbor
soft-reconfiguration = Per neighbor soft reconfiguration
soft-reconfiguration inbound = Allow inbound soft reconfiguration for this neighbor
bgp:network = Specify a network to announce via BGP
bgp:network <ip> = Network number
bgp:network <ip> mask = Network mask
bgp:network <ip> mask <mask> = Network mask
address-family = Enter Address Family command mode
address-family ipv4 = Address family
address-family ipv4 unicast = Address Family modifier
exit-address-family = Exit from Address Family configuration mode
synchronization = Perform IGP synchronization
auto-summary = Enable automatic network number summarization
dhcp:network = Network number and mask
dhcp:network <ip> = Network number in dotted-decimal notation
dhcp:network <ip> <mask> = /nn or A.B.C.D~Network mask or prefix length
default-router = Default routers
default-router <ip> = WORD~Router's name or IP address
dhcp:dns-server = Set name servers
dhcp:dns-server <ip> = WORD~Server's name or IP address
dhcp:dns-server <ip> <ip> = WORD~Server's name or IP address
dhcp:dns-server <ip> <ip> <ip> = WORD~Server's name or IP address
lease = Address lease time
lease infinite = Infinite lease
lease <n> = <0-365>~Days
lease <n> <n> = <0-23>~Hours
lease <n> <n> <n> = <0-59>~Minutes
option = Raw DHCP options
option <n> = <0-254>~DHCP option code
option <n> ip = Data is one or more IP addresses
option <n> ip <ip> = A.B.C.D~Server's IP address
option <n> ip <ip> <ip> = A.B.C.D~Server's IP address
option <n> hex = Data is a hexadecimal string
option <n> hex <hex> = Hex-string~Dotted-hexadecimal string
option <n> ascii = Data is an NVT ASCII string
option <n> ascii <line> = WORD~NVT ASCII string
dhcp:host = Client IP address and mask
dhcp:host <ip> = Client IP address in dotted-decimal notation
dhcp:host <ip> <mask> = /nn or A.B.C.D~Network mask or prefix length
client-identifier = Client identifier
client-identifier <hex> = Hex-string~Dotted-hexadecimal string (01xx.xxxx.xxxx.xx)
hardware-address = Client hardware address
hardware-address <mac> = Dotted-hexadecimal string (aabb.cc03.8234 ...)
hardware-address <mac> ethernet = 10Mb Ethernet
client-name = Client name
client-name <w> = Client name string without domain
next-server = Next server in boot process
next-server <ip> = Server's name or IP address
bootfile = Boot file name
bootfile <w> = Bootfile name
isakmp:encryption = Set encryption algorithm for protection suite
isakmp:encryption des = DES - Data Encryption Standard (56 bit keys).
isakmp:encryption 3des = Three key triple DES
isakmp:encryption aes = AES - Advanced Encryption Standard.
aes 128 = 128 bit keys.
aes 192 = 192 bit keys.
aes 256 = 256 bit keys.
isakmp:hash = Set hash algorithm for protection suite
hash md5 = Message Digest 5
hash sha = Secure Hash Standard
hash sha256 = Secure Hash Standard 2 (256 bit)
hash sha384 = Secure Hash Standard 2 (384 bit)
hash sha512 = Secure Hash Standard 2 (512 bit)
isakmp:authentication = Set authentication method for protection suite
isakmp:authentication pre-share = Pre-Shared Key
isakmp:authentication rsa-sig = Rivest-Shamir-Adleman Signature
isakmp:group = Set the Diffie-Hellman group
group 1 = Diffie-Hellman group 1 (768 bit)
group 2 = Diffie-Hellman group 2 (1024 bit)
group 5 = Diffie-Hellman group 5 (1536 bit)
group 14 = Diffie-Hellman group 14 (2048 bit)
group 15 = Diffie-Hellman group 15 (3072 bit)
group 16 = Diffie-Hellman group 16 (4096 bit)
group 19 = Diffie-Hellman group 19 (256 bit ecp)
group 20 = Diffie-Hellman group 20 (384 bit ecp)
group 21 = Diffie-Hellman group 21 (521 bit ecp)
group 24 = Diffie-Hellman group 24 (2048 bit, 256 bit subgroup)
isakmp:lifetime = Set lifetime for ISAKMP security association
isakmp:lifetime <n> = <60-86400>~lifetime in seconds
rmap:match = Match values from routing table
match ip = IP specific information
match ip address = Match address of route or match packet
match ip address <w> = <1-199>~IP access-list number & <1300-2699>~IP access-list number (expanded range) & WORD~IP access-list name
match interface = Match first hop interface of route
rmap:description = Route-map comment
rmap:description <line> = LINE~Comment up to 100 characters
ts:mode = encapsulation mode (transport/tunnel)
ts:mode tunnel = tunnel (datagram encapsulation) mode
ts:mode transport = transport (payload encapsulation) mode
set = Set values for encryption/decryption
set transform-set = Specify list of transform sets in priority order
transform-set <wl> = WORD~Proposal tag
set pfs = Specify pfs settings
set pfs <w> = WORD~D-H group, for example group14 or group19
set security-association = Security association parameters
set security-association lifetime = security association lifetime
set security-association lifetime seconds = Time-based key duration
set security-association lifetime seconds <n> = <120-2592000>~Security association duration in seconds
set ikev2-profile = Specify ikev2 Profile
set ikev2-profile <w> = Specify ikev2 profile name
set peer = Allowed Encryption/Decryption peer.
set peer <ip> = IP address of peer
reverse-route = Reverse Route Injection.
cmap:match = Match values.
cmap:match address = Match address of packets to encrypt.
cmap:match address <w> = <100-199>~IP access-list number & <2000-2699>~IP access-list number (expanded range) & WORD~Access-list name
cmap:description = Description of the crypto map statement policy
cmap:description <line> = LINE~Up to 80 characters describing this crypto map
line:transport = Define transport protocols for line
transport input = Define which protocols to use when connecting to the terminal server
transport output = Define which protocols to use for outgoing connections
transport preferred = Specify the preferred protocol to use
transport preferred none = No protocols
transport input ssh = TCP/IP SSH protocol
transport input telnet = TCP/IP Telnet protocol
transport input all = All protocols
transport input none = No protocols
transport input telnet ssh = TCP/IP SSH protocol
transport output ssh = TCP/IP SSH protocol
transport output telnet = TCP/IP Telnet protocol
transport output all = All protocols
transport output none = No protocols
telnet ssh = TCP/IP SSH protocol
ssh telnet = TCP/IP Telnet protocol
line:login = Enable password checking
line:login local = Local password checking
login authentication = Authentication parameters.
login authentication <w> = WORD~Use an authentication list with this name, or default
access-class = Filter connections based on an IP access list
access-class <w> = <1-199>~IP access list & <1300-2699>~IP expanded access list & WORD~Access-list name
access-class <w> in = Filter incoming connections
line:password = Set a password
line:password <w> = LINE~The UNENCRYPTED (cleartext) line password
line:password 0 <w> = LINE~The UNENCRYPTED (cleartext) line password
line:password 7 <w> = LINE~The HIDDEN line password string
line:privilege = Change privilege level for line
privilege level = Assign default privilege level for line
privilege level <n> = <0-15>~Default privilege level for line
exec-timeout = Set the EXEC timeout
exec-timeout <n> = <0-35791>~Timeout in minutes
exec-timeout <n> <n> = <0-2147483>~Timeout in seconds
line:logging = Modify message logging facilities
logging synchronous = Synchronized message output
line:authorization = Authorization parameters
authorization exec = For starting an exec (shell).
authorization exec <w> = WORD~Use an authorization list with this name, or default
radsrv:address = Specify the radius server address
address ipv4 = IPv4 Address
address ipv4 <ip> = IPv4 Address of radius server
radsrv:key = Per-server encryption key
radsrv:timeout = Time to wait (in seconds) for this radius server to reply
radsrv:timeout <n> = <1-1000>~Wait time (default 5 seconds)
radsrv:retransmit = Number of retries to active server (overrides default)
radsrv:retransmit <n> = <0-100>~Number of retries for a transaction (default is 3)
radsrv:port = TCP port for TACACS+ server (default is 49)
radsrv:port <n> = <1-65535>~Port number
single-connection = Multiplex all packets over a single tcp connection to server
aaagrp:server = Specify a RADIUS server
server name = Specify the name of a server configured earlier
server name <w> = WORD~Name of the server
aaagrp:server <ip> = IP address of the server
server-private = Specify a private server
server-private <ip> = IP address of the server
server-private <ip> key = per-server encryption key (overrides default)
aaagrp:ip = IP parameters
aaagrp:deadtime = Specify time in minutes to ignore an unresponsive server
aaagrp:deadtime <n> = <1-1440>~Length of time, in minutes
aacl:permit = Specify packets to forward
permit ip = Sender IP address
deny ip = Sender IP address
aacl:ip any = Any IP address
aacl:ip host = Single Sender host
aacl:ip host <ip> = Sender's IP address
aacl:mac = Sender MAC address
aacl:mac any = Any MAC address
aacl:mac host = Single Sender host
aacl:mac host <mac> = Sender's MAC address
delay = Tracking delay
delay up = Delay up change notification
delay down = Delay down change notification
delay up <n> down = Delay down change notification
delay up <n> = <0-180>~Seconds to delay
down <n> = <0-180>~Seconds to delay
object = Specify an object to be tracked in the list
object <n> = <1-1000>~Tracked object number
object <n> not = Negate the state of the object
icmp-echo = ICMP Echo Operation
icmp-echo <ip> = Destination IP address or hostname
source-ip = Source address
source-ip <ip> = Source IP address
tcp-connect = TCP Connect Operation
tcp-connect <ip> = Destination IP address or hostname
tcp-connect <ip> <n> = <1-65535>~Port Number
frequency = Frequency of an operation
frequency <n> = <1-604800>~Frequency in seconds (default 60)
sla:timeout = Timeout of an operation
sla:timeout <n> = <0-604800000>~Timeout in milliseconds
threshold = Operation threshold in milliseconds
threshold <n> = <0-60000>~Millisecond threshold value
sla:tag = User defined tag
sla:tag <w> = Tag string
cmapq:match = classification criteria
cmapq:match dscp = Match DSCP in IPv4 and IPv6 packets
cmapq:match ip = IP specific values
match ip dscp = Match IP DSCP (DiffServ CodePoints)
match precedence = Match Precedence in IPv4 and IPv6 packets
match ip precedence = Match IP precedence
match cos = IEEE 802.1Q/ISL class of service/user priority values
match access-group = Access group
match access-group name = Named Access List
match access-group name <w> = Access List name
match access-group <n> = <1-2699>~Access list index
match protocol = Protocol
match protocol <w> = WORD~Protocol, for example http, https, dns or rtp
match any = Any packets
cmapq:description = Class-Map description
cmapq:description <line> = LINE~Up to 200 characters
pmap:description = Policy-Map description
pmap:description <line> = LINE~Up to 200 characters
<dscp> = <0-63>~Differentiated services codepoint value
<prec> = <0-7>~Enter up to 4 precedence values separated by white-spaces
<cos> = <0-7>~Enter up to 4 class-of-service values separated by white-spaces
cmapq:default = Match packets with default dscp (000000)
ef = Match packets with EF dscp (101110)
af11 = Match packets with AF11 dscp (001010)
af12 = Match packets with AF12 dscp (001100)
af13 = Match packets with AF13 dscp (001110)
af21 = Match packets with AF21 dscp (010010)
af22 = Match packets with AF22 dscp (010100)
af23 = Match packets with AF23 dscp (010110)
af31 = Match packets with AF31 dscp (011010)
af32 = Match packets with AF32 dscp (011100)
af33 = Match packets with AF33 dscp (011110)
af41 = Match packets with AF41 dscp (100010)
af42 = Match packets with AF42 dscp (100100)
af43 = Match packets with AF43 dscp (100110)
cs1 = Match packets with CS1(precedence 1) dscp (001000)
cs2 = Match packets with CS2(precedence 2) dscp (010000)
cs3 = Match packets with CS3(precedence 3) dscp (011000)
cs4 = Match packets with CS4(precedence 4) dscp (100000)
cs5 = Match packets with CS5(precedence 5) dscp (101000)
cs6 = Match packets with CS6(precedence 6) dscp (110000)
cs7 = Match packets with CS7(precedence 7) dscp (111000)
pmap:class = policy criteria
pmap:class <w> = WORD~class-map name, or class-default
pmap:priority = Strict Scheduling Priority for this Class
pmap:priority <n> = <1-10000000>~Kilo Bits per second
pmap:priority percent = % of total bandwidth
pmap:percent <n> = <1-100>~Percentage
pmap:bandwidth = Bandwidth
pmap:bandwidth <n> = <1-10000000>~Kilo Bits per second
pmap:bandwidth percent = % of total Bandwidth
pmap:bandwidth remaining = % of the remaining bandwidth
pmap:bandwidth remaining percent = % of the remaining bandwidth
police = Police
police <n> = <8000-10000000000>~Bits per second
police cir = Committed information rate
police cir <n> = <8000-10000000000>~Bits per second
police <n> <n> = <1000-512000000>~Burst bytes
police cir <n> bc = Conform burst
bc <n> = <1000-512000000>~Conform burst bytes
conform-action = action when rate is less than conform burst
exceed-action = action when rate is within conform and conform + exceed burst
transmit = transmit packet
drop = drop packet
shape = Traffic Shaping
shape average = configure token bucket: CIR (bps) [Bc (bits) [Be (bits)]], send out Bc only per interval
shape average <n> = <8000-10000000000>~Target Bit Rate (bits/sec)
pmap:set = Set QoS values
pmap:set dscp = Set DSCP in IP(v4) and IPv6 packets
pmap:set ip = Set IP specific values
pmap:set ip dscp = Set IP DSCP (DiffServ CodePoint)
set dscp <w> = <0-63>~Differentiated services codepoint value & WORD~Codepoint name, for example ef, af31, cs3 or default
set ip dscp <w> = <0-63>~Differentiated services codepoint value & WORD~Codepoint name, for example ef, af31, cs3 or default
pmap:set cos = Set IEEE 802.1Q/ISL class of service/user priority
pmap:set cos <n> = <0-7>~cos value
fair-queue = Enable Flow-based Fair Queuing in this Class
random-detect = Enable Random Early Detection as drop policy
random-detect dscp-based = Enable dscp-based WRED as drop policy
pmap:service-policy = Configure QoS Service Policy
pmap:service-policy <w> = policy-map name
ipol:pool = Address pool
ipol:pool <w> = Pool name
ipol:dns = Specify DNS Addresses
ipol:dns <ip> = Primary DNS server
ipol:dns <ip> <ip> = Secondary DNS server
ipol:netmask = Netmask of the client address
def-domain = Set default domain name to send to client
def-domain <w> = Default domain name
ipol:route = IKEv2 route
route set = Set routes to send to the peer
route set interface = Interface
route set access-list = Access list
route set access-list <w> = <1-199>~Access-list number & WORD~Access-list name
iprof:match = Match values of peer
match identity = Match identity
match identity remote = Remote identity
match identity remote any = Any peer identity
match identity remote key-id = Match a key-id
match identity remote key-id <w> = key-id opaque string
match address = Local interface address
match address local = Local address
match address local <ip> = Local IP address
identity = Specify IKE identity to use
identity local = Specify the local IKE identity to use for the negotiations
identity local dn = Distinguished name
identity local address = Address
identity local address <ip> = IPv4 Address
identity local fqdn = Fully Qualified Domain Name
identity local fqdn <w> = FQDN string
iprof:authentication = Set authentication method
authentication local = Set local authentication method
authentication remote = Set remote authentication method
authentication local rsa-sig = Rivest-Shamir-Adleman Signature
authentication local pre-share = Pre-Shared Key
anyconnect-eap = AnyConnect EAP
anyconnect-eap aggregate = Aggregate authentication
pki = Specify certificate authorities to use
pki trustpoint = Trustpoint to use
pki trustpoint <w> = Trustpoint name
iprof:aaa = Specify AAA related configs
iprof:aaa authentication = AAA authentication
iprof:aaa authentication anyconnect-eap <w> = AAA authentication list name
iprof:aaa authorization = AAA authorization
aaa authorization group = Group authorization
aaa authorization user = User authorization
anyconnect-eap list = AAA method list
anyconnect-eap list <w> = AAA list name
anyconnect-eap list <w> <w> = Authorization policy name
cached = Use cached attributes from EAP
virtual-template = Specify the virtual-template for the IKEv2 profile
virtual-template <n> = <1-4096>~Virtual-Template interface number
dpd = Enable IKE liveness check for peers
dpd <n> = <10-3600>~DPD R-U-THERE interval
dpd <n> <n> = <2-60>~DPD Retry Interval
periodic = Periodic mode
on-demand = On-demand mode
anyconnect = Enable profile download
anyconnect profile = AnyConnect profile
anyconnect profile <w> = Profile name
iprop:encryption = Set encryption algorithm(s) for proposal
iprop:integrity = Set integrity hash algorithm(s) for proposal
iprop:group = Set the Diffie-Hellman group(s)
iprop:prf = Set prf algorithm(s) for proposal
3des = 3DES
des = DES
aes-cbc-128 = AES-CBC with 128-bit key
aes-cbc-192 = AES-CBC with 192-bit key
aes-cbc-256 = AES-CBC with 256-bit key
aes-gcm-128 = Combined-mode ,128 bit key,16 byte ICV(Authentication Tag)
aes-gcm-256 = Combined-mode ,256 bit key,16 byte ICV(Authentication Tag)
md5 = Message Digest 5
sha1 = Secure Hash Standard
sha256 = Secure Hash Standard 2 (256 bit)
sha384 = Secure Hash Standard 2 (384 bit)
sha512 = Secure Hash Standard 2 (512 bit)
iprop:1 = DH 768 MODP
iprop:2 = DH 1024 MODP
iprop:5 = DH 1536 MODP
iprop:14 = DH 2048 MODP
iprop:15 = DH 3072 MODP
iprop:16 = DH 4096 MODP
iprop:19 = DH 256 ECP
iprop:20 = DH 384 ECP
iprop:21 = DH 521 ECP
iprop:24 = DH 2048 (256 subgroup) MODP
ikpol:proposal = Specify Proposal
ikpol:proposal <w> = Specify the name of proposal to be attached
ikpol:match = Match values of local
match fvrf = fvrf of the profile
match fvrf any = Any fvrf
wlan:shutdown = Disable the WLAN
broadcast-ssid = Broadcast the SSID in beacons
wlan:security = Configure the security policy for the WLAN
security wpa = Configure WPA/WPA2/WPA3 support
security wpa wpa2 = Configure WPA2 support
security wpa wpa3 = Configure WPA3 support
security wpa wpa2 ciphers = Configure WPA2 ciphers
security wpa wpa2 ciphers aes = AES cipher
security wpa akm = Configure authentication key management
akm dot1x = 802.1X authentication
akm psk = Pre-shared key
akm sae = Simultaneous Authentication of Equals (WPA3)
akm ft = Fast Transition 802.11r
akm ft psk = Fast Transition with pre-shared key
akm ft dot1x = Fast Transition with 802.1X
akm ft sae = Fast Transition with SAE
security wpa psk = Pre-shared key
security wpa psk set-key = Set the pre-shared key
set-key ascii = Key is given in ASCII
set-key ascii 0 = Specifies an UNENCRYPTED password will follow
set-key ascii 8 = Specifies an AES encrypted password will follow
set-key ascii <w> = WORD~Pre-shared key, 8 to 63 characters
set-key ascii 0 <w> = WORD~Pre-shared key, 8 to 63 characters
set-key ascii 8 <w> = WORD~Encrypted pre-shared key
security dot1x = Configure 802.1X
security dot1x authentication-list = Authentication list
security dot1x authentication-list <w> = Authentication list name
security pmf = Protected Management Frames
security pmf mandatory = PMF is required
security pmf optional = PMF is optional
security ft = Fast Transition 802.11r
security ft adaptive = Adaptive 802.11r
security ft over-the-ds = Fast Transition over the distribution system
radio = Configure the radio policy
radio policy = Configure the radio policy
radio policy dot11 = 802.11 band
radio policy dot11 24ghz = 2.4 GHz only
radio policy dot11 5ghz = 5 GHz only
radio policy dot11 all = All bands
peer-blocking = Block traffic between clients of the WLAN
peer-blocking drop = Drop peer-to-peer traffic
peer-blocking forward-upstream = Send peer-to-peer traffic to the upstream switch
wlan:client = Client settings
client association = Client association settings
client association limit = Maximum number of clients
client association limit <n> = <0-10000>~Maximum number of clients
client vlan = VLAN of the clients
client vlan <w> = WORD~VLAN name or ID
session-timeout = Client session timeout
session-timeout <n> = <0-86400>~Timeout in seconds
channel-scan = Off-channel scanning
channel-scan defer-time = Time to defer scanning
channel-scan defer-time <n> = <0-60000>~Time in milliseconds
load-balance = Load balancing of clients between APs
band-select = Allow band select for the WLAN
wpol:shutdown = Disable the policy profile
wpol:vlan = Configure the VLAN of the clients
wpol:vlan <w> = WORD~VLAN name or ID
central = Central features
central switching = Traffic is switched by the controller
central dhcp = DHCP is processed by the controller
central association = Association is handled by the controller
central authentication = Authentication is handled by the controller
aaa-override = Apply attributes received from the AAA server
aaa-policy = AAA policy of the profile
aaa-policy <w> = AAA policy name
idle-timeout = Client idle timeout
idle-timeout <n> = <15-100000>~Timeout in seconds
ipv4 = IPv4 settings
ipv4 dhcp = DHCP settings
ipv4 dhcp required = Client must get its address by DHCP
nac = Network Access Control
accounting-list = Accounting list
accounting-list <w> = Accounting list name
wpol:service-policy = Configure a QoS policy
wpol:service-policy input = Policy for traffic from the client
wpol:service-policy output = Policy for traffic to the client
wpol:description = Description of the policy profile
wptag:description = Description of the policy tag
wstag:description = Description of the site tag
wrtag:description = Description of the RF tag
wflex:description = Description of the flex profile
wpol:description <line> = LINE~Text up to 80 characters
wptag:description <line> = LINE~Text up to 80 characters
wstag:description <line> = LINE~Text up to 80 characters
wrtag:description <line> = LINE~Text up to 80 characters
wflex:description <line> = LINE~Text up to 80 characters
wptag:wlan = Map a WLAN profile to a policy profile
wptag:wlan <w> policy = Policy profile for the WLAN
wptag:wlan <w> policy <w> = Policy profile name
local-site = The site is local, APs work in local mode
flex-profile = Flex profile of the site
flex-profile <w> = Flex profile name
ap-profile = AP join profile of the site
ap-profile <w> = AP join profile name
24ghz-rf-policy = RF profile of the 2.4 GHz band
24ghz-rf-policy <w> = RF profile name
5ghz-rf-policy = RF profile of the 5 GHz band
5ghz-rf-policy <w> = RF profile name
native-vlan-id = Native VLAN of the AP trunk
native-vlan-id <n> = <1-4094>~VLAN ID
vlan-name = VLAN on the AP
vlan-name <w> = VLAN name
vlan-id = VLAN ID
vlan-id <n> = <1-4094>~VLAN ID
arp-caching = Answer ARP requests on behalf of clients
local-auth = Local authentication on the AP
local-auth radius-server-group = RADIUS server group
local-auth radius-server-group <w> = Server group name
policy-tag = Policy tag of the AP
policy-tag <w> = Policy tag name
site-tag = Site tag of the AP
site-tag <w> = Site tag name
rf-tag = RF tag of the AP
rf-tag <w> = RF tag name
fc:FastEthernet = FastEthernet IEEE 802.3
fc:GigabitEthernet = GigabitEthernet IEEE 802.3z
fc:TenGigabitEthernet = Ten Gigabit Ethernet
fc:TwoGigabitEthernet = Two Gigabit Ethernet
fc:Loopback = Loopback interface
fc:Null = Null interface
fc:Port-channel = Ethernet Channel of interfaces
fc:Tunnel = Tunnel interface
fc:Virtual-Template = Virtual Template interface
fc:Vlan = Catalyst Vlans`;

/* линк физически жив, протокол нет: порт выпал из агрегата */
const DENY = i => `%ILPOWER-5-ILPOWER_POWER_DENY: Interface ${shIf(i)}: inline power denied. Reason: insufficient power`;
const n_ = (c, i) => !c.net.up(c.n, i) && c.net.raw(c.n, i);
/* пароль типа 7: обратимая маскировка, как в IOS. md5 здесь ненастоящий, но для одного пароля всегда один и тот же */
const { pw5, pw7, un7, pwx, pwEq } = G.NetSim;
const BLANK = '!'; /* startup-config стёрт */
const noVl = t => t.split(/\n(?=\S)/).filter(b => !/^vlan \d/.test(b)).join('\n');
/* команды контроллера Wi-Fi видны только на нём */
const wlM = new Map(), wl = (L, c) => { if (c.d.wlc || !WLP.size) return L; let r = wlM.get(L); if (!r || r.n !== L.length) wlM.set(L, r = { n: L.length, L: L.filter(p => !WLP.has(p)) }); return r.L; };
/* у «no» хвост можно не писать, если уже ясно, что убирают */
const NOWL = /^(spanning-tree vlan \S+ root|ip helper-address|ip name-server|ipv6 address|snmp-server|ntp|logging host)$/, NOBAD = /^(ip route \S+|ip nat inside source static.*|crypto isakmp key .*|ip prefix-list \S+ seq \d+ \S+|interface.*)$/;
const noOk = r => !!LAX || !r.tail && !NOBAD.test(r.part) && (NOWL.test(r.part) || r.c.some(a => a.k >= a.p.key || a.k && a.p.t[a.k - 1].ty));
const cmpW = (a, b) => { const n = /^<(-?\d+)/.exec(a), m = /^<(-?\d+)/.exec(b); return n && m ? n[1] - m[1] : a < b ? -1 : a > b ? 1 : 0; }, IFW = new Set(TYPES.map(x => x[0]));
const ALIEN = /^(show )?(spanning-tree|vtp|vlan|mls|dtp|errdisable|port-security|etherchannel|lacp|pagp|power|cable-diagnostics)( |$)|^(monitor session|port-channel load|ip dhcp snooping|ip arp inspection|ip source binding|ipv6 nd raguard|dot1x|clear (mac|port-security)|debug spanning|undebug spanning|test cable)|^show (mac|monitor session|interfaces (<if> )?(status|trunk|switchport|counters|transceiver)|ip (dhcp snooping|arp inspection|source)|ipv6 nd raguard|dot1x|authentication|arp access)/;
const HEAD = { cfg: 'Configure', if: 'Interface configuration', vlan: 'VLAN configuration', ospf: 'Router configuration', ospf6: 'Router configuration', bgp: 'Router configuration', dhcp: 'DHCP pool configuration', dhcp6: 'IPv6 DHCP configuration', std: 'Standard Access List configuration', ext: 'Ext Access List configuration', acl6: 'IPv6 Access List configuration', isakmp: 'ISAKMP', ts: 'Crypto transform configuration', prof: 'Crypto Map configuration', cmap: 'Crypto Map configuration', line: 'Line configuration', rmap: 'Route Map configuration', cmapq: 'Class-map configuration', pmap: 'Policy-map configuration' };
class Cli {
  constructor(net, n) { this.net = net; this.n = n; this.d = net.d[n]; this.m = 'exec'; this.sec = null; this.hist = []; this.pc = !!this.d.pc; this.priv = 1; /* 0: режим «>», смотреть можно, менять нельзя */ }
  get dflt() { return this.d.t === 'r' ? 'Router' : 'Switch'; }
  get host() { return this.net.gl(this.n, /^hostname (\S+)/)?.[1] || this.n; }
  prompt() { if (this.ask) return this.ask.q; if (this.os) return `${this.user}@${this.os}${this.os === 'mac' ? ' ~ % ' : ':~$ '}`; if (this.pc) return this.d.phone ? 'IP Phone>' : this.d.t === 'p' ? 'C:\\>' : this.d.t === 'n' ? this.net.b.dev[this.n].icon === 'c' ? 'camera>' : 'printer>' : 'srv$'; return this.host + (this.m === 'exec' ? this.priv || this.lvl > 1 ? '#' : '>' : this.m === 'cfg' ? '(config)#' : `(${this.m === 'if' && this.range ? 'config-if-range' : this.m === 'pmap' && this.cls ? 'config-pmap-c' : /\.\d/.test(this.sec.h) && this.m === 'if' ? 'config-subif' : this.m === 'acl' && this.sec.h.includes('standard') ? 'config-std-nacl' : PRM[this.m]})#`); }
  pats(m = this.m) {
    if (m === 'exec') return this.priv ? wl(EXEC, this) : wl(this.lvl > 1 ? this.midL() : USER(), this); if (m === 'cfg') return wl(GL, this);
    if (m === 'if') { const i = this.sec.h.slice(10), sw = this.net.sw(this.n), ph = /^(Gig|Fast|Ten|Two|Port)/.test(i); return [...IFS.filter(p => (!/^(switchport|channel|spanning|ip dhcp snoop|power|authentication|dot1x|mab|ip arp|mls)/.test(p) || sw && ph) && !(/^channel/.test(p) && /^Port/.test(i))), ...(sw && this.d.t === 's' ? [] : IFR), ...(/^(Tunnel|Virt)/.test(i) ? IFT : [])]; }
    return SUB[m];
  }
  err(r, raw, t) {
    if (r.err === 'amb') return `% Ambiguous command:  "${raw.trim()}"`; if (r.err === 'inc') return '% Incomplete command.';
    if (r.pos !== undefined) return ' '.repeat(this.prompt().length + r.pos) + "^\n% Invalid input detected at '^' marker.";
    let pos = 0, s = raw, off = 0; for (let k = 0; k <= r.at; k++) { const m = /\S+/.exec(s); if (!m) break; pos = off + m.index; off += m.index + m[0].length; s = raw.slice(off); }
    return ' '.repeat(this.prompt().length + pos) + "^\n% Invalid input detected at '^' marker.";
  }
  lookupSession() {
    let server = '', type = '';
    const wait = () => { this.ask = { q: '> ', lookup: true, f: line => {
      if (/^exit$/i.test(line)) return '';
      const a = line.split(/\s+/);
      let out = '';
      if (/^server$/i.test(a[0])) {
        if (a.length === 2 && (isIp(a[1]) || isIp6(a[1]))) { server = a[1]; out = 'Default server: ' + server; }
        else out = 'Usage: server address';
      } else if (/^set$/i.test(a[0])) {
        const m = /^set\s+(?:q|type|querytype)=(a|aaaa)$/i.exec(line);
        if (m) type = m[1].toUpperCase(); else out = 'Usage: set type=A|AAAA';
      } else if (line) {
        const host = a[0], sv = a[1] || server;
        if (!/^[\w.:][\w.:-]*$/.test(host) || a.length > 2 || sv && !isIp(sv) && !isIp6(sv)) out = 'Usage: name [server]';
        else {
          const cmd = ['nslookup', type && '-type=' + type, host, sv].filter(Boolean).join(' ');
          G.CAP?.live(this.net)?.cmd(this.n, cmd);
          out = this.win(cmd);
        }
      }
      wait(); return out;
    } }; };
    wait(); return '';
  }
  run(raw) {
    if (this.ask) { const f = this.ask.f; this.ask = null; return f(raw.trim()) || ''; }
    const line = this.os || !this.pc ? raw.trim() : raw.trim().replace(/^(ipconfig|ping|tracert|arp)(?=[\/-])/i, '$1 '); if (!line) return ''; if (this.hist[this.hist.length - 1] !== line) this.hist.push(line);
    if (this.pc) { if (!this.d.phone && (this.os ? line === 'nslookup' : /^nslookup$/i.test(line))) return this.lookupSession(); const err = !this.d.phone && badOpt(this, line); if (err) return err; G.CAP?.live(this.net)?.cmd(this.n, line); return this.win(line); }
    if (line[0] === '!') return '';
    if (this.m === 'exec') return this.exec(line, raw);
    const t = line.split(/\s+/);
    if (/^(end|\^z)$/i.test(line)) { this.m = 'exec'; return ''; }
    if (/^exi?t?$/i.test(line)) { if (this.m === 'pmap' && this.cls) { this.cls = null; return ''; } this.m = this.m === 'cfg' ? 'exec' : 'cfg'; return ''; }
    if (/^do$/i.test(t[0])) return t[1] ? this.exec(t.slice(1).join(' '), raw) : '% Incomplete command.';
    if (!['if', 'line'].includes(this.m) || /^(int|line)/i.test(t[0])) this.range = null;
    return this.range ? this.many(t, raw) : this.conf(t, raw);
  }
  /* interface range: команда выполняется на каждом порту */
  many(t, raw) { const R = this.range, M = this.m, o = []; for (const s of R) { this.sec = s; o.push(this.conf(t.slice(), raw)); if (this.m !== M || this.sec !== s) { this.range = null; return o.filter(Boolean).join('\n'); } if (/\^\n%|Ambiguous|Incomplete/.test(o[0])) break; } this.sec = R[0]; return [...new Set(o.filter(Boolean).join('\n').split('\n'))].join('\n'); }
  /* ---- конфигурация ---- */
  conf(t, raw) {
    const neg = /^no$/i.test(t[0]); if (neg) t = t.slice(1); if (!t.length) return '% Incomplete command.';
    const std = this.m === 'acl' && this.sec.h.includes('standard'), sub = this.m !== 'cfg';
    let g = !sub, r = match(this.pats(), t, { std: sub ? std : stdNo(t[1]), mode: this.m, cli: this }); const ok_ = r => neg && r.err === 'inc' && r.part && noOk(r);
    if (r.err && !ok_(r) && sub) { const q = match(wl(GL, this), t, { std: stdNo(t[1]), mode: 'cfg', cli: this }); if (!q.err || q.err === 'inc' && r.err !== 'inc') { r = q; g = true; } }
    if (r.err && !ok_(r)) return this.err(neg && r.at !== undefined ? { ...r, at: r.at + 1 } : r, raw, t);
    if (g) this.m = 'cfg'; /* глобальная команда выводит из подрежима, как в IOS; если она сама открывает раздел, apply поставит его режим */
    const before = this.net.quiet ? null : this.snap(), ids = before && [4, 6].flatMap(v => this.net.oprocs(this.n, v).map(s => [v, s, this.net.rid(this.n, v, s)])), o = this.apply(g, neg, r, raw) || ''; if (ids && !/^router-id/.test(r.txt || r.part || '')) for (const [v, s, id] of ids) this.stick(v, s, id); if (!this.net.quiet) this.hide(); if (!g && this.m === 'if' && /^interface Port-channel/.test(this.sec.h) && /^switchport/.test(r.txt || r.part || '')) for (const p of this.d.ports) if (this.net.cg(this.n, p)?.g === this.sec.h.slice(22)) { const q = this.net.isec(this.n, p); q.l = [...q.l.filter(l => !/^switchport/.test(l)), ...this.sec.l.filter(l => /^switchport/.test(l))]; } /* IOS копирует настройки Po в участников */ this.net.touch(); if (this.net.quiet) return o; return [o, this.seen(this.diff(before))].filter(Boolean).join('\n');
  }
  /* router-id выбирается при старте процесса: новый адрес или Loopback сами его не меняют */
  stick(v, s, id) { const n = this.net, k = v === 6 ? 'ridOld6' : 'ridOld', o = this.d[k], cur = o?.s === s ? o.id : o?.m?.[s.h]; if (!s || id === '0.0.0.0' || cur === id) return; for (const i in n.l3) if (i === this.n) n.l3[i] = n.build(i); if (n.oprocs(this.n, v).includes(s) && n.rid(this.n, v, s) !== id) this.d[k] = { s, id, m: { ...(o?.m || {}), ...(o?.s ? { [o.s.h]: o.id } : {}), [s.h]: id } }; }
  /* enable secret и username secret хранятся хешем; service password-encryption прячет остальные пароли */
  hide() {
    const g = this.d.g, on = g.includes('service password-encryption'), h = l => l.replace(/^(enable secret|username \S+(?: priv\w* \d+)? secret) (?:0 )?([^\s$]+)$/, (m, a, w) => /^5$/.test(w) ? m : `${a} 5 ${pw5(w)}`).replace(/^((?:enable )?password|username \S+(?: priv\w* \d+)? password) (?:0 )?(\S+)$/, (m, a, w) => on ? `${a} 7 ${pw7(w)}` : `${a} ${/^user/.test(a) ? '0 ' : ''}${w}`);
    for (const L of [g, ...this.d.s.filter(s => /^line/.test(s.h)).map(s => s.l)]) L.forEach((l, i) => { L[i] = h(l); });
  }
  /* баннер: первый знак служит ограничителем; пока второго нет, IOS читает строки дальше */
  banner(t, w = 'motd') {
    const c = t.startsWith('^C') ? '^C' : t[0], put = s => { this.list(this.d.g, false, `banner ${w} ^C${s}^C`, 'banner ' + w); this.net.touch(); return ''; }; let s = t.slice(c.length), e = s.indexOf(c); if (e >= 0) return put(s.slice(0, e));
    const more = () => { this.ask = { q: '', f: x => { const k = x.indexOf(c); s += '\n' + (k < 0 ? x : x.slice(0, k)); return k < 0 ? (more(), '') : put(s); } }; }; more(); return `Enter TEXT message.  End with the character '${c}'.`;
  }
  get motd() { return /^banner motd \^C([^]*)\^C$/.exec(this.d.g.find(l => l.startsWith('banner motd ')) || '')?.[1] || ''; }
  list(s, neg, txt, key) {
    const same = l => l === txt || l.startsWith(txt + ' ');
    if (neg) { const k = s.length; for (let i = s.length; i--;) if (same(s[i]) || key && s[i].startsWith(key + ' ')) s.splice(i, 1); return k !== s.length; }
    if (key) { const i = s.findIndex(l => l === key || l.startsWith(key + ' ')); if (i >= 0) { s[i] = txt; return true; } }
    if (!s.includes(txt)) s.push(txt); return true;
  }
  apply(g, neg, r, raw = '') {
    for (const h of PRE) { const x = h.call(this, g, neg, r, raw); if (x !== undefined) return x; }
    const d = this.d, n = this.net, p = r.p || '', o = r.out || []; let txt = r.txt || r.part; if (NOOP.has(p)) { if (p === 'state active') this.list(this.sec.l, true, 'state suspend'); if (/^(ip domain|cdp|lldp|spanning|mdix|negotiation|ip redirects|ip unreachables|ip proxy)/.test(p)) this.list(g ? d.g : this.sec.l, !neg, 'no ' + p.replace('domain-lookup', 'domain lookup')); return ''; }
    if (g) {
      if (/^interface range /.test(txt)) {
        if (neg) return '% Removal of physical interfaces is not permitted'; const L = o[2].split(','); for (const i of L) if (/^(Gig|Fast|Ten|Two)/.test(i) && !d.ports.includes(i)) return tr(`% Invalid input: порта ${shIf(i)} на устройстве нет`, `% Invalid input: this device has no port ${shIf(i)}`);
        const S = L.map(i => { let s = n.sec(this.n, 'interface ' + i); if (!s) d.s.push(s = { h: 'interface ' + i, l: [] }); return s; }); this.range = S; this.sec = S[0]; this.m = 'if'; return '';
      }
      if (/^default interface range /.test(txt)) { const S = o[3].split(',').map(i => n.sec(this.n, 'interface ' + i)); if (S.some(s => !s)) return '% Invalid interface'; return S.map(s => { s.l = []; return `Interface ${s.h.slice(10)} set to default configuration`; }).join('\n'); }
      if (/^default interface /.test(txt)) { const i = o[2], s = n.sec(this.n, 'interface ' + i); if (!s) return '% Invalid interface'; s.l = []; return `Interface ${i} set to default configuration`; }
      if (txt === 'crypto key zeroize rsa') { d.rsa = 0; return '% All keys will be removed.\n% All router certs issued using these keys will also be removed.'; }
      if (/^crypto isakmp key /.test(txt)) { let w = txt.split(' '); if (w[3] === '0' && w[5] === 'address') w.splice(3, 1); if (w[6] === '255.255.255.255' || w[5] === '0.0.0.0') w.length = 6; if (w[6]) return tr('% В тренажёре ключ задают на один адрес или на 0.0.0.0', '% In this simulator a key is set for a single address or for 0.0.0.0'); txt = w.join(' '); }
      if (/^monitor session/.test(txt)) return this.span(o, neg, txt);
      if (/^banner \w+ ./.test(txt) && !neg) return this.banner(o[2], o[1]);
      if (/^enable (secret|password)/.test(txt) && !this.auto) d.own = neg ? 0 : 1;
      if (neg && /^hostname/.test(txt)) { this.list(d.g, false, 'hostname ' + this.dflt, 'hostname'); return ''; }
      if (/^ip domain name /.test(txt)) { txt = 'ip domain-name ' + o[3]; r = { ...r, key: 'ip domain-name' }; }
      txt = txt.replace(/^(ip nat inside source list \S+ interface \S+)$/, '$1 overload').replace(/^(ip nat inside source static .+) extendable$/, '$1');
      const spr = /^spanning-tree vlan \S+ priority (\d+)$/.exec(txt); if (spr && !neg && (+spr[1] % 4096 || +spr[1] > 61440)) return '% Bridge Priority must be in increments of 4096.\n% Allowed values are:\n  0     4096  8192  12288 16384 20480 24576 28672\n  32768 36864 40960 45056 49152 53248 57344 61440';
      const stv = /^spanning-tree vlan (\S+)(?: (hello-time|forward-time|max-age)(?: (\d+))?)?$/.exec(txt);
      if (stv && !stv[2]) { const q = d.g.map(l => /^no spanning-tree vlan (\S+)$/.exec(l)).filter(Boolean).flatMap(m => [...vlist(m[1])]), off = new Set(q); for (const v of vlist(stv[1])) neg ? off.add(v) : off.delete(v); d.g = d.g.filter(l => !/^no spanning-tree vlan /.test(l)); if (off.size) d.g.push('no spanning-tree vlan ' + vstr(off)); return ''; }
      if (stv) { const [lo, hi] = { 'hello-time': [1, 10], 'forward-time': [4, 30], 'max-age': [6, 40] }[stv[2]], x = +stv[3]; if (!neg && !(x >= lo && x <= hi)) return this.err({ pos: raw.search(/\d+\s*$/) }, raw); this.list(d.g, neg, txt, `spanning-tree vlan ${stv[1]} ${stv[2]}`); return ''; }
      if (/^vtp /.test(txt)) return this.vtpCmd(neg, txt, o);
      if (/^spanning-tree pathcost method short$/.test(txt)) { this.list(d.g, true, 'spanning-tree pathcost method'); return ''; }
      if (/^port-channel load-balance/.test(txt) && !n.sw(this.n)) return NOSW();
      if (/^spanning-tree vlan /.test(txt)) {
        /* приоритет живёт отдельно у каждого VLAN, одинаковые IOS печатает одной строкой */
        const vs = vlist(o[2] || txt.split(' ')[2] || ''), pr = {}; for (const l of d.g) { const m = STPV.exec(l); if (m) for (const v of vlist(m[1])) pr[v] = +m[2]; }
        const best = v => { let lo = Infinity, who = 0; for (const x in n.d) if (n.sw(x) && x !== this.n && !n.d[x].dumb && n.hasV(x, v)) { let q = 32768; for (const l of n.d[x].g) { const m = STPV.exec(l); if (m && vlist(m[1]).has(v)) q = +m[2]; } if (q < lo) { lo = q; who = x; } } return lo; };
        for (const v of vs) { if (neg) delete pr[v]; else if (/primary$/.test(txt)) { const lo = best(v); pr[v] = lo > 24576 ? 24576 : Math.max(0, lo - 4096); } else pr[v] = /secondary$/.test(txt) ? 28672 : +o[o.length - 1]; }
        const by = {}; for (const v in pr) (by[pr[v]] ||= new Set()).add(+v); d.g = d.g.filter(l => !STPV.test(l)); for (const q of Object.keys(by).sort((x, y) => Math.min(...by[x]) - Math.min(...by[y]))) d.g.push(`spanning-tree vlan ${vstr(by[q])} priority ${q}`); return '';
      }
      if (/^crypto key generate/.test(txt)) { if (neg) { d.rsa = 0; return ''; } if (this.host === this.dflt && !this.auto) return `% Please define a hostname other than ${this.dflt}.`; const dom = n.gl(this.n, /^ip domain-name (\S+)/); if (!dom) return '% Please define a domain-name first.'; const nm = 'The name for the keys will be: ' + this.host + '.' + dom[1];
        const gen = k => { if (!(k >= 360 && k <= 4096)) return '% A decimal number between 360 and 4096.'; d.rsa = k >= 768 ? 1 : 0; return `% Generating ${k} bit RSA keys, keys will be non-exportable...\n[OK] (elapsed time was ${k > 2048 ? 9 : 2} seconds)` + (d.rsa ? `\n%SSH-5-ENABLED: SSH ${n.gl(this.n, /^ip ssh version 2$/) ? '2.0' : '1.99'} has been enabled` : ''); }, md = /modulus (\d+)$/.exec(txt); if (md) return `${nm}\n\n% The key modulus size is ${md[1]} bits\n` + gen(+md[1]); if (this.auto || G.GAME_FAST) { d.rsa = 1; return ''; }
        const ask = () => this.q('How many bits in the modulus [512]: ', '512', x => { const y = gen(+x); if (/^% A dec/.test(y)) ask(); return y; }); ask(); return `${nm}\nChoose the size of the key modulus in the range of 360 to 4096 for your\n  General Purpose Keys. Choosing a key modulus greater than 512 may take\n  a few minutes.\n`; }
      if (/^access-list /.test(txt)) { const num = o[1] || txt.split(' ')[1]; if (!aclNo(num)) return this.err({ pos: raw.search(/\d/) }, raw); const h = `ip access-list ${stdNo(num) ? 'standard' : 'extended'} ${num}`; if (neg) { d.s = d.s.filter(s => s.h !== h); return ''; } let s = n.sec(this.n, h); if (!s) d.s.push(s = { h, l: [] }); if (o[2] === 'remark') s.l.push('remark ' + o[3]); else this.addAce(s, o[2]); return ''; }
      if (/^line vty /.test(txt)) {
        /* IOS хранит линии двумя кусками, 0 4 и 5 15, и «line vty 0 15» правит оба сразу */
        const [a, b] = [+o[2], +(o[3] ?? o[2])]; if (a > b || b > 15) return this.err({ pos: raw.search(/\d+\s*$/) }, raw); if (neg) { if (a <= 4) return `% Can't delete last 5 VTY lines`; d.s = d.s.filter(s => s.h !== 'line vty 5 15'); return ''; }
        const get = h => { let x = n.sec(this.n, h); if (!x) d.s.push(x = { h, l: [] }); return x; }, Z = get('line vty 0 4') /* линии 0 4 есть всегда */, S = [...(a <= 4 ? [Z] : []), ...(b > 4 ? [get('line vty 5 15')] : [])]; this.sec = S[0]; this.m = 'line'; this.range = S.length > 1 ? S : null; return '';
      }
      if (/^vlan configuration|^ipv6 nd raguard/.test(txt)) { if (!n.sw(this.n)) return NOSW(); if (!o[/^v/.test(txt) ? 2 : 4]) return '% Incomplete command.'; }
      if (/^ip access-list /.test(txt)) {
        if (o[2] === 'resequence' || /^ip access-list resequence/.test(txt)) { if (neg) return '% Incomplete command.'; const s = d.s.find(s => s.h === 'ip access-list standard ' + o[3] || s.h === 'ip access-list extended ' + o[3]); if (!s) return '% Access-list resequence failed. Access list does not exist'; let q = +o[4]; s.l = s.l.map(l => /^\d+ /.test(l) ? l.replace(/^\d+/, () => { const v = q; q += +o[5]; return v; }) : l); return ''; }
        const w = o[3] || txt.split(' ')[3]; if (/^\d+$/.test(w) && !LAX && !(aclNo(w) && stdNo(w) === (o[2] || txt.split(' ')[2])[0].startsWith('s'))) return this.err({ pos: raw.search(/\d+\s*$/) }, raw);
      }
      const h = HDR.find(x => x[0].test(txt + ' '));
      if (h) {
        let H = txt, find = x => x.h === txt; if (h[1] === 'ts') { const k = o.slice(0, 4).join(' ') || txt; find = x => x.h.startsWith(k + ' '); }
        if (h[1] === 'vlan') { const v = [...vlist(o[1] || '')];
          if (v.some(reservedVlan)) return tr('% VLAN по умолчанию нельзя изменить или удалить', '% Default VLANs cannot be modified or deleted');
          if (!neg && (!v.length || v.some(x => !(x >= 1 && x <= 4094)) || /(^|[,-])(0|\d{5,}|409[5-9]|4[1-9]\d\d|[5-9]\d{3})(?=$|[,-])/.test(o[1]))) return this.err({ pos: raw.search(/\d[\d,-]*\s*$/) }, raw); const vt = n.vtp(this.n); if (!n.quiet && vt.mode === 'client') return 'VTP VLAN configuration not allowed when device is in CLIENT mode.'; if (!n.quiet && !neg && vt.dom && vt.mode === 'server' && v.some(x => x > 1005)) return `% Failed to create VLANs ${v.filter(x => x > 1005).join(',')}\nExtended VLAN(s) not allowed in current VTP mode.\n%Failed to commit extended VLAN(s) changes.`; if (neg) { d.s = d.s.filter(s => !v.some(x => s.h === 'vlan ' + x)); this.m = 'cfg'; return ''; } for (const x of v) if (!n.sec(this.n, 'vlan ' + x)) d.s.push({ h: 'vlan ' + x, l: [`name VLAN${String(x).padStart(4, '0')}`] }); H = 'vlan ' + v[0]; find = x => x.h === H; }
        const i = d.s.findIndex(find), ifn = h[1] === 'if' ? H.slice(10) : '';
        if (h[1] === 'ospf6' && !neg && !n.quiet && !d.g.includes('ipv6 unicast-routing')) return '% IPv6 routing not enabled';
        if (/^crypto ikev2 (proposal|policy) default$/.test(txt)) { const nl = 'no ' + txt; if (neg) { if (!d.g.includes(nl)) d.g.push(nl); if (i >= 0) d.s.splice(i, 1); if (this.sec && !d.s.includes(this.sec)) this.m = 'cfg'; return ''; } d.g = d.g.filter(l => l !== nl); }
        if (neg) { if (/^(Gig|Fast|Ten|Two)[^.]*$/.test(ifn)) return '% Removal of physical interfaces is not permitted'; if (i < 0) return ''; const [rm] = d.s.splice(i, 1); if (h[1] === 'ospf' || h[1] === 'ospf6') { const K = h[1] === 'ospf6' ? 'ridOld6' : 'ridOld', o = d[K]; if (o) { if (o.m) delete o.m[rm.h]; if (o.s === rm) { const live = n.oprocs(this.n, h[1] === 'ospf6' ? 6 : 4), rem = Object.entries(o.m || {}).find(([hk]) => live.some(p => p.h === hk)); if (rem) { o.s = live.find(p => p.h === rem[0]); o.id = rem[1]; } else delete d[K]; } else if (o.m && !Object.keys(o.m).length && !d.s.includes(o.s)) delete d[K]; } } if (this.sec && !d.s.includes(this.sec)) this.m = 'cfg'; return ''; }
        if (i < 0) { if (/^(Gig|Fast|Ten|Two)[^.]*$/.test(ifn) || /\./.test(ifn) && !d.ports.includes(ifn.split('.')[0])) return tr("% Invalid input: такого порта на устройстве нет", "% Invalid input: this device has no such port"); if (h[1] === 'bgp' && n.secs(this.n, /^router bgp/).length) return '% BGP is already running; process is already configured'; d.s.push({ h: H, l: [] }); }
        else d.s[i].h = H;
        this.sec = d.s.find(x => x.h === H); this.m = h[1]; return '';
      }
      if (/^ip(v6)? route /.test(txt) && !neg && !n.quiet) { const x = n.srt(txt); if (x?.nh && lla(x.nh) && !x.ifn) return '% Interface has to be specified for a link-local nexthop'; if (x?.nh && n.S.local(this.n, x.nh)) return is6(x.nh) ? '% Invalid next hop address (it\'s this router)' : "%Invalid next hop address (it's this router)"; }
      if (/^ipv6 route /.test(txt) && !neg) { const f = l => { const x = l.startsWith('ipv6 route ') && n.srt(l); return x && [x.p, x.len, x.ifn, x.nh].join(); }, k = f(txt), i = d.g.findIndex(l => f(l) === k); if (i >= 0) { d.g[i] = txt; return ''; } }
      if (/^ip(v6)? route /.test(txt) && neg) { const L = d.g.filter(l => l === txt || l.startsWith(txt + ' ')); if (!L.length) return /^ipv6/.test(txt) ? '%No matching route to delete' : '%No matching route to delete'; }
      if (/^ip name-server /.test(txt)) { for (const x of txt.split(' ').slice(2)) this.list(d.g, neg, 'ip name-server ' + x); return ''; }
      if (/^ip(v6)? host /.test(txt)) { const w = txt.split(' '), k = `${w[0]} host ${w[2]}`; if (is6(w[3])) txt = txt.replace(/^ip /, 'ipv6 '); this.list(d.g, neg, txt, neg ? '' : k); return ''; }
      if (/^ip nat pool /.test(txt)) { const nm = o[3] || txt.split(' ')[3], P = `ip nat pool ${nm}`; if (neg) { if (d.g.some(l => / pool (\S+)/.exec(l.startsWith('ip nat inside') ? l : '')?.[1] === nm)) return `%Pool ${nm} in use, cannot destroy`; this.list(d.g, true, P); return ''; } const a = ip2n(o[4]), b = ip2n(o[5]), len = o[6] === 'netmask' ? m2l(o[7]) : +o[7]; if (len < 1 || len > 32) return '%Pool ' + nm + ' prefix length ' + o[7] + ' is invalid'; if (b < a || base(a, len) !== base(b, len)) return b < a ? '%End address less than start address' : '%Pool ' + nm + ' mask ' + l2m(len) + ' too small; should be at least ' + l2m((k => { while (k && base(a, k) !== base(b, k)) k--; return k; })(len)) + '\n%Start and end addresses on different subnets'; this.list(d.g, false, txt, P); return ''; }
      if (/^ip nat inside source (list|route-map) \S+ (pool|interface)/.test(txt) && !neg) { const k = txt.split(' ').slice(0, 6).join(' '); if (d.g.some(l => l !== txt && l.startsWith(k + ' ')) && !n.quiet) { const i = d.g.findIndex(l => l.startsWith(k + ' ')); if (d.tr?.length) return '%Dynamic mapping in use, cannot change'; d.g[i] = txt; return ''; } }
      if (/^ip route /.test(txt) && !neg) { if (base(ip2n(o[2]), m2l(o[3])) !== ip2n(o[2]) || m2l(o[3]) < 0) return '%Inconsistent address and mask'; const f = l => { const x = l.startsWith('ip route ') && n.srt(l); return x && [x.p, x.len, x.ifn, x.nh].join(); }, k = f(txt), was = d.g.findIndex(l => f(l) === k); if (was >= 0) { d.g[was] = txt; return ''; } /* тот же маршрут с другой дистанцией заменяет старый */ }
      if (/^crypto isakmp key \S+ address /.test(txt) && !neg) { const ad = txt.split(' ')[5], old = n.gl(this.n, new RegExp(`^crypto isakmp key (\\S+) address ${ad.replace(/\./g, '\\.')}$`)); if (old && old[0] !== txt) return `A pre-shared key for address mask ${ad} 255.255.255.255 already exists!`; }
      if (/^ip prefix-list /.test(txt)) { const m = /\/(\d+)(?: ge (\d+))?(?: le (\d+))?$/.exec(txt), q = m && [m[1], m[2] ?? m[1], m[3] ?? 32].map(Number); if (m && !neg && (m[2] && +m[2] <= q[0] || m[3] && (+m[3] <= q[0] || q[1] > q[2]))) return '% Invalid prefix range for ' + txt.split(' ').slice(txt.includes(' seq ') ? 6 : 4).join(' ') + ', make sure: len < ge-value <= le-value'; }
      if (/^ip prefix-list \S+ (permit|deny) /.test(txt)) {
        const nm = txt.split(' ')[2], tail = txt.split(' ').slice(3).join(' '), mine = d.g.filter(l => l.startsWith(`ip prefix-list ${nm} seq `));
        if (neg) { d.g = d.g.filter(l => !(mine.includes(l) && l.split(' ').slice(5).join(' ') === tail)); return ''; } if (mine.some(l => l.split(' ').slice(5).join(' ') === tail)) return '';
        d.g.push(`ip prefix-list ${nm} seq ${Math.floor(Math.max(0, ...mine.map(l => +l.split(' ')[4])) / 5) * 5 + 5} ${tail}`); return '';
      }
      if (txt === 'ip dhcp snooping information option') { this.list(d.g, !neg, 'no ' + txt); return ''; }
      if (txt === 'ip dhcp snooping' && neg) { d.g = d.g.filter(l => l !== txt); return ''; }
      const st = !neg && !n.quiet && /^(ip nat inside source static (tcp|udp)) \S+ \d+ (.+)$/.exec(txt), dup = st && d.g.find(l => l !== txt && l.startsWith(st[1]) && l.endsWith(' ' + st[3])); if (dup) return `% similar static entry (${dup.split(' ')[6]}:${dup.split(' ')[7]}) already exists`;
      const ok = this.list(d.g, neg, txt, r.key); if (neg && !ok) return /^ip route/.test(txt) ? '%No matching route to delete' : ''; return '';
    }
    const L = this.sec.l; if (this.m === 'vcfg') return this.rag(neg, txt, o, L);
    if (this.m === 'acl') {
      if (neg) { const i = L.findIndex(l => l === txt || l.split(' ')[0] === txt || l.replace(/^\d+ /, '') === txt); if (i >= 0) L.splice(i, 1); return ''; }
      if (/^remark/.test(txt)) { L.push(txt); return ''; }
      return this.addAce(this.sec, o[o.length - 1], o.length > 1 ? +o[0] : 0);
    }
    if (this.m === 'acl6') {
      const last = () => L.filter(l => !/^remark/.test(l)).reduce((a, l) => +/^sequence (\d+)/.exec(l)?.[1] || a + 10, 0), all = () => { let q = 0; return L.map(l => { if (/^remark/.test(l)) return { r: l, q }; const m = /^sequence (\d+) (.+)$/.exec(l); q = m ? +m[1] : q + 10; return { q, t: m ? m[2] : l }; }); }, put = A => { let q = 0; L.splice(0, 999, ...A.map(x => { if (x.r) return x.r; const z = x.q === q + 10 ? x.t : `sequence ${x.q} ${x.t}`; q = x.q; return z; })); };
      if (/^remark/.test(txt)) { neg ? this.list(L, true, txt) : L.push(txt); return ''; } const m = /^(?:sequence (\d+) ?)?(.*?)(?: sequence (\d+))?$/.exec(txt), q = +(m[1] || m[3] || 0), A = all();
      if (neg) { put(A.filter(x => x.r || !(q ? x.q === q : x.t === m[2]))); return ''; } if (!m[2]) return '% Incomplete command.'; if (A.some(x => x.t === m[2])) return '% Duplicate entry'; const Q = q || last() + 10, i = A.findIndex(x => x.q === Q && !x.r); if (i >= 0) A[i].t = m[2]; else A.push({ q: Q, t: m[2] }); put(A.sort((a, b) => a.q - b.q)); return '';
    }
    if (this.m === 'dhcp') {
      if (/^option /.test(txt)) { const k = 'option ' + (o[1] || txt.split(' ')[1]); this.list(L, neg, txt, k); return ''; }
      const own = /^(client-identifier|hardware-address|host) /.exec(txt); if (own && !neg && !n.quiet && L.some(l => /^network /.test(l))) return `% This command may not be used with network, origin, vrf or relay pools.`; if (/^network /.test(txt) && !neg && !n.quiet && L.some(l => /^(host|client-id|hardware)/.test(l))) return '% This command may not be used with host pools.';
    }
    if (this.m === 'if') {
      const i = this.sec.h.slice(10), pm = !neg && /^power inline (auto|static)(?: max (\d+))?$/.exec(txt);
      if (pm) { const top = (n.b.dev[this.n].poe?.top || 30) * 1000; if (pm[2] && !(+pm[2] >= 4000 && +pm[2] <= top)) return this.err({ pos: raw.search(/\d+\s*$/) }, raw); if (pm[1] === 'static') { const was = L.slice(); this.list(L, false, txt, 'power inline'); const w = n.poe(this.n), s = Object.values(w).reduce((a, x) => a + (x.a === 'static' ? x.max : 0), 0); if (!n.quiet && s > (n.b.dev[this.n].poe?.max || 0)) { L.splice(0, 99, ...was); return `Command rejected: power inline static: pwr not available`; } } }
      if (txt === 'speed nonegotiate' && !neg && !n.quiet && !OPT[n.sfp(this.n, i)]?.nm) return this.err({ pos: raw.search(/\S+\s*$/) }, raw);
      if (/^(speed 1000|duplex half)$/.test(txt) && !neg && !n.quiet && L.includes(txt === 'duplex half' ? 'speed 1000' : 'duplex half')) return tr('% На скорости 1000 half duplex не бывает', '% Half duplex is not available at speed 1000');
      if (/^power inline consumption/.test(txt)) { if (!neg && !(+o[3] >= 4000 && +o[3] <= 30000)) return this.err({ pos: raw.search(/\d+\s*$/) }, raw); this.list(L, neg, txt, 'power inline consumption'); return neg || this.auto ? '' : `%CAUTION: Interface ${shIf(i)}: Misconfiguring the 'power inline consumption/allocation' command may cause damage to the switch and void your warranty. Take precaution not to oversubscribe the power supply. It is recommended to enable power policing if the switch supports it.`; }
      if (/^power inline (auto|never|static)/.test(txt) || neg && /^power inline$/.test(txt)) { const c = L.filter(l => /^power inline consumption/.test(l)), z = L.filter(l => !c.includes(l)); L.splice(0, 99, ...z); this.list(L, neg, txt, neg ? '' : 'power inline'); L.push(...c); return ''; }
      if (/^speed 10+$/.test(txt) && !neg && !n.quiet && n.fib(this.n, i) && OPT[n.sfp(this.n, i)]?.nm) return this.err({ pos: raw.search(/\d+\s*$/) }, raw);
      if (/^switchport trunk allowed vlan (add|remove)/.test(txt)) { const c = n.L(this.sec, /^switchport trunk allowed vlan (\S+)$/), s = vlist(c ? c[1] : 'all'); for (const v of vlist(o[5] || o[o.length - 1])) txt.includes(' add ') ? s.add(v) : s.delete(v); const k = 'switchport trunk allowed vlan'; if (!c && txt.includes(' add ')) return ''; this.list(L, false, k + ' ' + vstr(s), k); return ''; }
      if (/^switchport trunk allowed vlan except /.test(txt)) { const x = vlist(o[5]), k = 'switchport trunk allowed vlan'; if (neg) { this.list(L, true, k); return ''; } const s = vlist('1-4094'); for (const v of x) s.delete(v); this.list(L, false, k + ' ' + vstr(s), k); return ''; }
      if (/^standby \d+ preempt/.test(txt)) { const k = o.slice(0, 3).join(' '); for (let i = L.length; i--;) if (L[i].startsWith(k)) L.splice(i, 1); if (!neg) L.push(txt); return ''; }
      if (/^spanning-tree portfast/.test(txt)) { this.list(L, true, 'spanning-tree portfast'); if (neg) return ''; L.push(txt); if (/disable$/.test(txt) || this.auto) return ''; return `%Warning: portfast should only be enabled on ports connected to a single\n host. Connecting hubs, concentrators, switches, bridges, etc... to this\n interface  when portfast is enabled, can cause temporary bridging loops.\n Use with CAUTION` + (/trunk$/.test(txt) ? '' : `\n\n%Portfast has been configured on ${i} but will only\n have effect when the interface is in a non-trunking mode.`); }
      if (/^spanning-tree (vlan \S+ )?port-priority \d/.test(txt) && !neg && (+o[o.length - 1] % 16 || +o[o.length - 1] > 240)) return '% Port Priority in increments of 16 is required';
      if (/^spanning-tree guard none$/.test(txt) && !n.gl(this.n, /^spanning-tree loopguard default$/)) { this.list(L, true, 'spanning-tree guard'); return ''; }
      if (txt === 'switchport nonegotiate' && !neg && !n.quiet && n.adm(this.n, i).startsWith('dyn')) return `Command rejected: Conflict between 'nonegotiate' and 'dynamic' status on this interface: ${shIf(i)}`;
      if (/^switchport mode dynamic/.test(txt) && !neg && !n.quiet && n.L(this.sec, /^switchport nonegotiate$/)) return `Command rejected: Conflict between 'nonegotiate' and 'dynamic' status on this interface: ${shIf(i)}`;
      if (/^switchport (access|voice) vlan \d+$/.test(txt) && !neg && +o[3] >= 1002 && +o[3] <= 1005) return tr('% VLAN 1002-1005 зарезервированы', '% VLANs 1002-1005 are reserved');
      if (/^switchport voice vlan \d/.test(txt) && +o[3] !== 1 && !neg && !n.quiet && !n.sec(this.n, 'vlan ' + +o[3]) && n.vtp(this.n).mode !== 'client') { const vid = String(+o[3]); this.list(L, false, 'switchport voice vlan ' + vid, r.key); this.d.s.push({ h: 'vlan ' + vid, l: [`name VLAN${vid.padStart(4, '0')}`] }); return `% Voice VLAN does not exist. Creating vlan ${vid}`; }
      if (/^tunnel protection( ipsec profile)?$/.test(txt)) { if (!neg) return '% Incomplete command.'; this.list(L, true, 'tunnel protection'); return ''; }
      if (txt === 'switchport trunk allowed vlan all') { this.list(L, true, 'switchport trunk allowed vlan'); return ''; }
      if (txt === 'switchport') { if (neg) { if (!L.includes('no switchport')) { for (let k = L.length; k--;) if (/^switchport|^channel/.test(L[k])) L.splice(k, 1); L.push('no switchport'); } } else this.list(L, true, 'no switchport'); return ''; }
      if (/^switchport/.test(txt) && L.includes('no switchport')) return tr('% Command rejected: порт работает в режиме L3, сначала switchport', '% Command rejected: the port is in Layer 3 mode, enter switchport first');
      if (/^switchport (access|voice|trunk native) vlan \d/.test(txt) && !neg && !(+o[o.length - 1] >= 1 && +o[o.length - 1] <= 4094)) return this.err({ pos: raw.search(/\d+\s*$/) }, raw);
      if (/^switchport access vlan/.test(txt) && !neg && !n.quiet && +o[3] !== 1 && !n.sec(this.n, 'vlan ' + +o[3]) && n.vtp(this.n).mode !== 'client') { const vid = String(+o[3]); this.list(L, false, 'switchport access vlan ' + vid, r.key); this.d.s.push({ h: 'vlan ' + vid, l: [`name VLAN${vid.padStart(4, '0')}`] }); return `% Access VLAN does not exist. Creating vlan ${vid}`; }
      if (txt === 'switchport port-security' && !neg && !n.quiet && n.adm(this.n, i).startsWith('dyn')) return `Command rejected: ${i} is a dynamic port.`;
      if (/^ip(v6)? ospf \d+ area/.test(txt) && !neg) { const V6 = txt.startsWith('ipv6'), h = `${V6 ? 'ipv6 ' : ''}router ospf ${o[2]}`; if (!n.sec(this.n, h)) { if (V6 && !n.quiet && !this.d.g.includes('ipv6 unicast-routing')) return '% IPv6 routing not enabled'; this.d.s.push({ h, l: [] }); } for (let k = L.length; k--;) if (new RegExp('^' + o[0] + ' ospf \\d+ area ').test(L[k])) L.splice(k, 1); }
      if (/^ip ospf authentication( null| message-digest)?$/.test(txt)) { for (let k = L.length; k--;) if (/^ip ospf authentication( |$)/.test(L[k])) L.splice(k, 1); if (!neg) L.push(txt); return ''; }
      if (/^ip(v6)? ospf priority/.test(txt) && !neg && +o[3] > 255 || /^ip(v6)? ospf cost/.test(txt) && !neg && !(+o[3] >= 1 && +o[3] <= 65535)) return this.err({ pos: raw.search(/\d+\s*$/) }, raw);
      if (/^ipv6 /.test(txt)) { const r6 = this.if6(neg, txt, o, L, i, raw); if (r6 !== undefined) return r6; }
      if (/^ip address/.test(txt) && !neg && !n.quiet) {
        if (/^(Gig|Fast|Ten|Two)/.test(i) && n.isSwp(this.n, i)) return tr("% Invalid input: порт коммутатора L2, сначала no switchport", "% Invalid input: this is a Layer 2 switch port, enter no switchport first"); if (/\.\d+$/.test(i) && !n.L(this.sec, /^encapsulation/)) return '% Configuring IP routing on a LAN subinterface is only allowed if that\nsubinterface is already configured as part of an IEEE 802.10, IEEE 802.1Q,\nor ISL vLAN.';
        if (!interfaceIp(o[2])) return `% Invalid IP address ${o[2]}`;
        const len = m2l(o[3]), a = ip2n(o[2]); if (len === 32 && !/^Loopback/.test(i)) return `Bad mask /32 for address ${o[2]}`; if (len < 1) return `Bad mask 0x${ip2n(o[3]).toString(16).toUpperCase()} for address ${o[2]}`; if (len < 31 && (a === base(a, len) || a === base(a, len) + 2 ** (32 - len) - 1)) return `Bad mask /${len} for address ${o[2]}`;
        for (const s of this.d.s) if (s !== this.sec) { const m = n.L(s, /^ip address (\S+) (\S+)/); if (m && (inNet(a, ip2n(m[1]), Math.min(len, m2l(m[2]))))) return `% ${n2ip(base(a, len))} overlaps with ${shIf(s.h.slice(10))}`; }
      }
      if (/^channel-group/.test(txt) && !neg && !n.sec(this.n, 'interface Port-channel' + o[1])) { const cp = L.filter(l => /^switchport/.test(l)); this.d.s.push({ h: 'interface Port-channel' + o[1], l: cp }); this.list(L, false, txt, r.key); return 'Creating a port-channel interface Port-channel ' + o[1]; }
      if (/^switchport port-security mac-address sticky$/.test(txt) && neg) { for (let k = L.length; k--;) if (/mac-address sticky/.test(L[k])) L.splice(k, 1); return ''; }
      if (neg && /^switchport port-security$/.test(txt)) { const k = L.indexOf(txt); if (k >= 0) L.splice(k, 1); return ''; }
      if (!neg && /^switchport port-security mac-address sticky$/.test(txt)) { if (!L.includes(txt)) L.push(txt); return ''; }
      if (/^ip ospf message-digest-key/.test(txt) && !neg && !n.quiet && L.some(l => l !== txt && l.startsWith(txt.split(' ').slice(0, 4).join(' ') + ' '))) return `OSPF: Key ${o[3]} already exists`;
      if (/^standby \d+$/.test(txt) && neg) { for (let k = L.length; k--;) if (L[k].startsWith(txt + ' ')) L.splice(k, 1); return ''; }
      if (/^ip access-group/.test(txt) && !neg) { const dir = o[3], k = L.findIndex(l => /^ip access-group/.test(l) && l.endsWith(' ' + dir)); if (k >= 0) L.splice(k, 1); }
      if (/^crypto map/.test(txt) && !neg && !this.d.s.some(s => s.h.startsWith('crypto map ' + o[2] + ' '))) { this.list(L, false, txt, r.key); return tr(`% NOTE: crypto map "${o[2]}" пока не описана`, `% NOTE: crypto map "${o[2]}" is not configured yet`); }
    }
    if (this.m === 'bgp') {
      const m = /^neighbor (\S+) (remote-as|prefix-list \S+ (in|out))/.exec(txt);
      if (m && neg && m[2] === 'remote-as') { this.sec.l = L.filter(l => !l.startsWith(`neighbor ${m[1]} `)); return ''; }
      if (m && m[3] && !neg) { const k = L.findIndex(l => new RegExp(`^neighbor ${m[1].replace(/\./g, '\\.')} prefix-list \\S+ ${m[3]}$`).test(l)); if (k >= 0) { L[k] = txt; return ''; } }
      if (/^neighbor \S+ /.test(txt) && !neg && !/ remote-as /.test(txt) && !L.some(l => l.startsWith(`neighbor ${o[1]} remote-as `))) return '% Specify remote-as or peer-group commands first';
    }
    if (this.m === 'ospf' || this.m === 'ospf6') {
      const V = this.m === 'ospf6' ? 6 : 4; if (/^auto-cost/.test(txt)) { this.list(L, neg, txt, r.key); return n.quiet ? '' : '% OSPF: Reference bandwidth is changed.\n        Please ensure reference bandwidth is consistent across all routers.'; }
      if (/^default-information/.test(txt) && !neg) { this.list(L, false, txt, 'default-information originate'); return ''; } if (/^area \S+ authentication/.test(txt)) { this.list(L, true, o.slice(0, 3).join(' ') || txt); if (!neg) L.push(txt); return ''; }
      if (/^redistribute/.test(txt) && V === 6 && !neg) { this.list(L, false, txt, o.slice(0, 2).join(' ')); return ''; }
      if (/^router-id/.test(txt) && !n.quiet) { const K = V === 6 ? 'ridOld6' : 'ridOld', id = n.rid(this.n, V, this.sec), live = ((V === 6 ? n.S.nbr6 : n.S.nbr)[this.n] || []).some(x => x.st && x.a.proc === this.sec); this.list(L, neg, txt, r.key); if (live && n.rid(this.n, V, this.sec) !== id) { const o = this.d[K]; this.d[K] = { s: this.sec, id, m: { ...(o?.m || {}), ...(o?.s ? { [o.s.h]: o.id } : {}), [this.sec.h]: id } }; return '% OSPF: Reload or use "clear ip ospf process" command, for this to take effect'; } return ''; }
      if (/^passive-interface (?!default)/.test(txt)) { const df = L.includes('passive-interface default'), f = o[1]; if (df) { this.list(L, !neg, 'no passive-interface ' + f); return ''; } this.list(L, neg, txt); return ''; }
      if (txt === 'passive-interface default') { for (let k = L.length; k--;) if (/passive-interface/.test(L[k])) L.splice(k, 1); if (!neg) L.push(txt); return ''; }
      if (/^redistribute/.test(txt) && !neg) { const k = o.slice(0, 2).join(' '); this.list(L, false, txt.includes('subnets') ? txt : txt.replace(k, k + ' subnets'), k); return ''; }
    }
    this.list(L, neg, txt, r.key); return '';
  }
  /* команды ipv6 на порту. undefined: дальше обычный путь */
  if6(neg, txt, o, L, i, raw) {
    const n = this.net, d = this.d, k = o.slice(0, 3).join(' '); if (/^ipv6 nd raguard/.test(txt)) return this.rag(neg, txt, o, L);
    if (/^(Gig|Fast|Ten|Two)/.test(i) && n.isSwp(this.n, i)) return n.quiet ? undefined : tr("% Invalid input: порт коммутатора L2, сначала no switchport", "% Invalid input: this is a Layer 2 switch port, enter no switchport first");
    if (/^ipv6 address/.test(txt)) {
      if (neg) { if (txt === 'ipv6 address') { for (let q = L.length; q--;) if (/^ipv6 address/.test(L[q])) L.splice(q, 1); } else this.list(L, true, txt); return ''; } if (!o[2]) return '% Incomplete command.';
      if (o[3] === 'link-local') { if (!lla(o[2])) return '% Invalid link-local address'; const q = L.findIndex(l => / link-local$/.test(l)); if (q >= 0) L.splice(q, 1); L.push(txt); return ''; }
      const p = pfx6(o[2]); if (lla(p.ip)) return '% ' + UP(o[2]) + tr(': адрес link-local пишут без длины: ipv6 address FE80::1 link-local', ': a link-local address takes no prefix length: ipv6 address FE80::1 link-local'); if (/^ff/i.test(p.ip)) return `%${UP(o[2])} is not a valid unicast address`; if (o[3] === 'eui-64') { if (p.len > 64) return '%Address length for EUI-64 must be 64 or less'; txt = `ipv6 address ${UP(n2ip(base(ip2n(p.ip), p.len)))}/${p.len} eui-64`; } else if (p.len < 127 && ip2n(p.ip) === base(ip2n(p.ip), p.len) && !n.quiet && p.len === 128) return '%Invalid address';
      if (!n.quiet) for (const s of d.s) if (s !== this.sec) for (const l of s.l) { const m = /^ipv6 address (\S+\/\d+)/.exec(l), q = m && pfx6(m[1]); if (q && inNet(ip2n(p.ip), ip2n(q.ip), Math.min(p.len, q.len))) return `%${i}: Error: ${UP(n2ip(base(ip2n(p.ip), p.len)))}/${p.len} is overlapping with ${UP(n2ip(base(ip2n(q.ip), q.len)))}/${q.len} on ${s.h.slice(10)}`; }
      if (!L.includes(txt)) L.push(txt); return '';
    }
    if (/^ipv6 traffic-filter/.test(txt) && !neg) { const q = L.findIndex(l => /^ipv6 traffic-filter/.test(l) && l.endsWith(' ' + o[3])); if (q >= 0) L.splice(q, 1); L.push(txt); return ''; }
    if (/^ipv6 nd prefix/.test(txt)) { const h = 'ipv6 nd prefix ' + (o[3] || txt.split(' ')[3]); this.list(L, neg, txt, h); return ''; }
    if (/^ipv6 nd ra suppress/.test(txt)) { for (let q = L.length; q--;) if (/^ipv6 nd ra suppress/.test(L[q])) L.splice(q, 1); if (!neg) L.push(txt); return ''; }
    if (/^ipv6 dhcp server/.test(txt)) { for (let q = L.length; q--;) if (/^ipv6 dhcp server/.test(L[q])) L.splice(q, 1); if (neg) return ''; if (L.some(l => /^ipv6 dhcp relay/.test(l)) && !n.quiet) return '% Interface is in DHCP relay mode'; L.push(txt); return ''; }
    if (/^ipv6 dhcp relay/.test(txt) && !neg && !n.quiet) { if (L.some(l => /^ipv6 dhcp server/.test(l))) return '% Interface is in DHCP server mode'; if (lla(o[4]) && !o[5]) return '% Interface has to be specified for a link-local destination'; }
    if (/^ipv6 mtu/.test(txt) && !neg && !(+o[2] >= 1280 && +o[2] <= 9216)) return this.err({ pos: raw.search(/\d+\s*$/) }, raw);
    return undefined;
  }
  /* RA Guard на порту или в vlan configuration: действует одна политика, новая заменяет прежнюю */
  rag(neg, txt, o, L) {
    const n = this.net, nm = o[3] === 'attach-policy' && o[4]; if (!n.sw(this.n)) return NOSW(); if (!neg && nm && nm !== 'default' && !n.quiet && !n.sec(this.n, 'ipv6 nd raguard policy ' + nm)) return `% Policy ${nm} does not exist`;
    const q = L.findIndex(l => /^ipv6 nd raguard/.test(l)); if (neg) { if (q >= 0 && (L[q] === txt || L[q].startsWith(txt + ' '))) L.splice(q, 1); return ''; } txt = txt.replace(/ attach-policy$/, ''); if (q >= 0) L[q] = txt; else L.push(txt); return '';
  }
  /* VTP хранится в vlan.dat: в show run его видно только в режимах transparent и off */
  vtpCmd(neg, txt, o) {
    const d = this.d, n = this.net, v = n.vtp(this.n), k = o[1] || txt.split(' ')[1], x = o[2], set = w => { this.list(d.g, !w, w ? `vtp ${k} ${w}` : 'vtp ' + k, 'vtp ' + k); }, Q = n.quiet; if (!n.sw(this.n)) return NOSW();
    if (k === 'domain') { if (neg) return '% Invalid input'; if (x === v.dom) return `Domain name already set to ${x}.`; if (v.dom && !Q) d.rev = 0; set(x); if (!Q) d.vsig = undefined; return `Changing VTP domain name from ${v.dom || 'NULL'} to ${x}`; }
    if (k === 'mode') { const w = neg ? 'server' : x, nm = w[0].toUpperCase() + w.slice(1); if (w === v.mode) return `Device mode already VTP ${nm} for VLANS.`; if (/^(tr|of)/.test(w)) d.rev = 0; set(w === 'server' ? '' : w); return `Setting device to VTP ${nm} mode for VLANS.`; }
    if (k === 'password') { if (neg) { set(''); return 'Clearing device VTP password.'; } if (x === v.pw) return `Password already set to ${x}`; set(x); return `Setting device VTP password to ${x}`; }
    if (neg || x === '1') { set(''); return ''; } if (x === '3' && !v.dom) return '%  Cannot set the version to 3 because domain name is not configured'; if (v.mode === 'client') return 'Cannot modify version in VTP client mode unless the system is in VTP version 3'; if (x === '3') return tr('% VTP версии 3 в тренажёре нет, здесь версии 1 и 2', '% VTP version 3 is not simulated here, use version 1 or 2'); set(x); return '';
  }
  /* SPAN: порт либо источник, либо назначение; у сессии одно назначение */
  span(o, neg, txt) {
    const n = this.net, g = this.d.g, i = o[5], S = n.spans(this.n), all = Object.values(S); if (!n.sw(this.n)) return tr('% На роутере SPAN нет, здесь захват: monitor capture', '% Routers have no SPAN, use monitor capture here'); if (!neg && !o[3]) return '% Incomplete command.';
    if (neg) { this.list(g, true, txt); return ''; } if (+o[2] < 1 || +o[2] > 66) return '% Invalid session number';
    if (o[4] === 'interface' && !this.d.ports.includes(i) && !this.d.s.some(s => s.h === 'interface ' + i)) return '% Invalid interface';
    if (o[3] === 'destination') { if (all.some(s => s.src.some(x => x.i === i)) || Object.entries(S).some(([k, s]) => k !== o[2] && s.dst === i)) return `% Interface ${shIf(i)} is already configured as a SPAN ${all.some(s => s.dst === i) ? 'destination' : 'source'}`; this.list(g, false, txt, `monitor session ${o[2]} destination`); return ''; }
    if (all.some(s => s.dst === i)) return `% Interface ${shIf(i)} is already configured as a SPAN destination`;
    this.list(g, true, o.slice(0, 6).join(' ')); this.list(g, false, txt.replace(/ both$/, '')); return '';
  }
  /* Embedded Packet Capture: команды EXEC, в конфигурацию не попадают */
  epc(o) {
    const n = this.net, C = this.d.epc ||= {}, k = o[2], c = C[k]; if (this.d.t !== 'r' || !G.CAP) return tr('% На коммутаторе захват идёт через SPAN: monitor session', '% On a switch, capture through SPAN: monitor session'); const w = G.CAP.wire(n), act = o[3];
    if (act === 'interface') { if (!n.iface(this.n, o[4])) return '% Invalid interface'; if (c?.s?.on) return `% Capture ${k} is active, stop it first`; C[k] = { ...c, i: o[4], dir: o[5] }; return ''; }
    if (act === 'match') { const x = o.slice(5), pr = x[0] === 'protocol' ? (x.shift(), x.shift()) : '', A = () => x[0] === 'host' ? (x.shift(), x.shift()) : (x.shift(), ''), a = A(), b = A(); C[k] = { ...c, m: { pr, a, b }, mt: o.slice(4).join(' ') }; return ''; }
    if (!c) return `% Capture ${k} does not exist`;
    if (act === 'start') { if (!c.i || !c.m) return `% Capture ${k}: ${!c.i ? tr('не задан интерфейс (monitor capture ИМЯ interface ... both)', 'no interface attached (monitor capture NAME interface ... both)') : tr('не задан фильтр (monitor capture ИМЯ match ipv4 any any)', 'no match criteria (monitor capture NAME match ipv4 any any)')}`; if (c.s?.on) return `% Capture ${k} is already active`; const m = c.m; c.s = w.open(this.n + '|' + c.i, { ip: 1, dir: c.dir, hit: f => f.ip && (!m.pr || f.ip.pr === m.pr) && (!m.a || f.ip.src === m.a) && (!m.b || f.ip.dst === m.b) }); return `Started capture point : ${k}\n%BUFCAP-6-ENABLE: Capture Point ${k} enabled.`; }
    if (act === 'stop') { if (!c.s?.on) return `% Capture ${k} is not active`; w.close(c.s); return `Stopped capture point : ${k}\n%BUFCAP-6-DISABLE: Capture Point ${k} disabled.`; }
    if (c.s) c.s.ev = []; return '';
  }
  addAce(s, txt, seq) { const q = s.l.map(l => +l.split(' ')[0]).filter(x => x); if (s.l.some(l => l.replace(/^\d+ /, '') === txt)) return '% Duplicate entry'; if (seq && q.includes(seq)) return '% Duplicate sequence number'; s.l.push((seq || Math.max(0, ...q) + 10) + ' ' + txt); s.l.sort((a, b) => parseInt(a) - parseInt(b)); return ''; }
  /* ---- что изменилось: сообщения syslog ---- */
  /* порты чужого устройства: что напечатает его консоль, когда на этом что-то поменяют */
  side(m) { const n = this.net, o = {}; for (const i of n.d[m].ports) { o['A' + i] = n.shut(m, i); o['L' + i] = n.up(m, i); if (n.err(m, i)) o['E' + i] = n.err(m, i); } for (const f of n.l3[m]) if (f.kind === 'svi') { o['A' + f.n] = !f.adm; o['L' + f.n] = f.up; } return this.roles(m, o); }
  /* соседи OSPF и роли HSRP: про них пишет в журнал и сам роутер, и его сосед */
  roles(m, o) { const n = this.net; for (const x of n.nbr[m] || []) if (x.st === 'FULL') o['O' + (x.a.pid || pid(n, m)) + ', Nbr ' + n.rid(x.dev, 4, x.b.proc) + ' on ' + x.a.f.n] = 1; for (const h of n.hsrp || []) if (h.dev === m) o['H' + h.f.n + ' Grp ' + h.g] = h.st; return o; }
  snap() { const n = this.net.S, o = {}; o.z = this.tree(); o.nb = {}; for (const m in n.d) if (m !== this.n && !n.d[m].pc && !n.d[m].lock && !n.d[m].dumb) o.nb[m] = this.side(m); for (const i of this.d.ports) { o['A' + i] = n.shut(this.n, i); o['L' + i] = n.up(this.n, i); } for (const f of n.l3[this.n]) if (f.kind === 'svi') o['A' + f.n] = !f.adm; for (const f of n.l3[this.n]) if (!this.d.ports.includes(f.n)) o['L' + f.n] = f.up; this.roles(this.n, o); for (const x of n.nbr6?.[this.n] || []) if (x.st === 'FULL') o['Q' + (x.a.pid || n6p(n, this.n)) + ', Nbr ' + n.rid(x.dev, 6, x.b.proc) + ' on ' + x.a.f.n] = 1; for (const x of n.bn[this.n] || []) if (x.r.st === 'Established') o['B' + x.ip] = 1; if (n.v6) for (const f of n.l3[this.n]) for (const a of f.v6) if (a.dup) o['D' + a.ip + ' on ' + f.n] = 1; const pw = n.poe(this.n); for (const i in pw) if (pw[i].st === 'power-deny') o['P' + i] = 1; for (const k in n.rt.err) if (k.startsWith(this.n + '|')) o['E' + k.split('|')[1]] = n.rt.err[k]; return o; }
  /* состояния портов STP всей сети: по ним видно, кто сменил роль после команды */
  tree() { const n = this.net, T = {}; if (!Object.keys(n.d).some(x => n.sw(x) && !n.d[x].dumb)) return T; const V = new Set([1]); for (const x in n.d) if (n.sw(x)) for (const s of n.d[x].s) if (/^vlan \d+$/.test(s.h)) V.add(+s.h.slice(5)); for (const v of V) T[v] = n.stpAll(v); return T; }
  stpDiff(a, b, me = this.n) {
    const n = this.net, r = [], my = (x, m) => Object.fromEntries((x?.E || []).filter(e => e.n === m).map(e => [e.i, e])); let wait = 0;
    for (const v in b) {
      const A = a[v], B = b[v]; if (!A) continue; const V4 = 'VLAN' + String(v).padStart(4, '0');
      for (const m of B.sw) { const P0 = my(A, m), P1 = my(B, m), q = n.smode(m) !== 'pvst'; for (const i in P1) { const x = P0[i], y = P1[i]; if (!x) continue; if (x.st === 'BLK' && y.st === 'FWD' && !q) { const t = n.timers(n.stp(+v, m).root || m, +v), old = A.V[m]?.e; wait = Math.max(wait, 2 * t.f + (old && !P1[old.i] ? 0 : t.m)); }
        if (m !== me) continue; const say = (f, t) => r.push(`%SPANTREE-6-PORT_STATE: Port ${shIf(i)} instance ${v} moving from ${f} to ${t}`); if (x.st === 'BLK' && y.st === 'FWD') q ? say('blocking', 'forwarding') : (say('blocking', 'listening'), say('learning', 'forwarding')); if (x.st === 'FWD' && y.st === 'BLK') say('forwarding', 'blocking');
        for (const [k, w] of [['ROOT', 'Root'], ['LOOP', 'Loop']]) if ((x.inc === k) !== (y.inc === k)) r.push(`%SPANTREE-2-${k}GUARD_${y.inc === k ? 'BLOCK' : 'UNBLOCK'}: ${w} guard ${y.inc === k ? 'blocking' : 'unblocking'} port ${i} on ${V4}.`); if (x.inc !== 'PVID' && y.inc === 'PVID') { const p = n.peer[me + '|' + y.p]; r.push(`%SPANTREE-2-BLOCK_PVID_${n.nat1(me, y.p) === +v ? 'LOCAL' : 'PEER'}: Blocking ${i} on ${V4}. Inconsistent ${n.nat1(me, y.p) === +v ? 'local' : 'peer'} vlan.`); } } }
      const x = A.V[me], y = B.V[me]; if (x && y && x.r !== y.r) r.push(`%SPANTREE-5-ROOTCHANGE: Root Changed for vlan ${v}: New Root Port is ${y.e?.i || 'none'}. New Root Mac Address is ${y.r.slice(6)}`);
      if (!A.dead.has(me) && B.dead.has(me)) { const msg = this.flap(+v, me); if (msg) r.push(msg); } if (n.d[me].dbg && x && y) r.push(...this.stpDbg(+v, me, x, y, my(A, me), my(B, me)));
    }
    if (wait && me === this.n) r.push(tr(`(PVST+: запасной порт открывается не сразу. ${wait > 40 ? 'Сначала истекает Max Age, потом' : 'Он проходит'} listening и learning, на это уходит ${wait} секунд, и всё это время связи через него нет. В игре ждать не нужно.)`, `(PVST+: the backup port doesn't open at once. ${wait > 40 ? 'Max Age expires first, then come' : 'It goes through'} listening and learning, ${wait} seconds in all, with no traffic through it. You don't have to wait in the game.)`));
    return r;
  }
  /* debug spanning-tree events: старый STP пишет «STP: VLAN…», Rapid PVST+ «RSTP(n): …» */
  stpDbg(v, me, x, y, P0, P1) {
    const n = this.net, r = [], q = n.smode(me) !== 'pvst', h = q ? `RSTP(${v}): ` : `STP: VLAN${String(v).padStart(4, '0')} `, s = t => r.push(h + t), rp = y.e && shIf(y.e.i), old = x.e && shIf(x.e.i);
    if (q && old && old !== rp && !P1[x.e.i]) s(`updt roles, root port ${old} going down`);
    if (!y.e && x.e) s('we are the spanning tree root'); else if (y.e && x.r !== y.r) s(`new root is ${+y.r.slice(0, 6)}, ${y.r.slice(6)} on port ${rp}, cost ${y.c}`); else if (y.e && rp !== old && !q) s(`new root port ${rp}, cost ${y.c}`);
    for (const i in P1) { const a = P0[i], b = P1[i], w = shIf(i); if (q) { if (a?.role !== b.role || a.st !== b.st) s(`${w} is now ${{ Root: 'root port', Desg: 'designated', Altn: 'alternate', Back: 'backup' }[b.role]}`); continue; } if (a?.st === b.st) continue; if (b.st !== 'FWD') s(w + ' -> blocking'); else { const e = n.edge(me, b.p); if (!e) { s(w + ' -> listening'); s(w + ' -> learning'); if (rp) s('sent Topology Change Notice on ' + rp); } s(w + ' -> forwarding'); } }
    return r;
  }
  flap(v, me = this.n) { const n = this.net, x = n.stpAll(v), L = [...x.E.filter(e => e.n === me && e.st === 'FWD' && e.seg.length).map(e => e.i), ...(x.E.some(e => e.n === me) ? [] : n.swPorts(me).filter(i => n.up(me, i) && !n.d[n.peer[me + '|' + i].d].pc && n.tag0(me, i, v) !== undefined))].filter(i => { const p = n.peer[me + '|' + i]; return !p || n.hears(p.d, p.i); }), h = Object.keys(n.d).find(q => { const p = n.d[q].pc && n.peer[q + '|Ethernet0']; return p && n.sw(p.d) && (n.pvl(q) || n.avl(p.d, p.i)) === v; }); if (L.length < 2) return ''; return `%SW_MATM-4-MACFLAP_NOTIF: Host ${h ? n.mac(h, 'Ethernet0') : '0c75.bd00.0001'} in vlan ${v} is flapping between port ${shIf(L[0] || '')} and port ${shIf(L[1] || L[0] || '')}`; }
  diff(a) {
    const b = this.snap(), Z = this.stpDiff(a.z, b.z), n = this.net, out = this.events(a, b, this.n); for (const m in b.nb) { const o = [...this.events(a.nb[m] || {}, b.nb[m], m), ...(n.sw(m) ? this.stpDiff(a.z, b.z, m) : [])]; if (o.length) { this.logged(m, o); G.CAP?.say?.(n, m, o.join('\n')); } }
    this.logged(this.n, [...out, ...Z].filter(l => /^(%(LIN|SPAN|SW_M|PM|HSRP|OSPF-)|R?STP)/.test(l))); return [...out, ...Z].join('\n');
  }
  /* журнал устройства помнит, что случилось за время тикета */
  logged(m, L) { const C = (this.net.con ||= {})[m] ||= []; C.push(...L); if (C.length > 60) C.splice(0, C.length - 60); }
  events(a, b, me) {
    const r = [], E = k => k[0] === 'E', own = me === this.n; for (const k of [...new Set([...Object.keys(a), ...Object.keys(b)])].sort((x, y) => E(y) - E(x))) {
      if (k === 'z' || k === 'nb') continue; const x = k.slice(1), u = !!b[k]; if (k[0] === 'H') { const f = a[k] || 'Init', t = b[k] || 'Init'; if (f !== t) r.push(...(t === 'Active' ? ['Standby -> Active'] : t === 'Init' ? [f + ' -> Init'] : f === 'Active' ? ['Active -> Speak', 'Speak -> Standby'] : ['Speak -> Standby']).map(w => `%HSRP-5-STATECHANGE: ${x} state ${w}`)); continue; } if (k[0] === 'A' && own && a[k] && !u && !b['L' + x] && !b['E' + x] && /^(Gig|Fast|Ten|Two)[^.]*$/.test(x)) r.push(`%LINK-3-UPDOWN: Interface ${x}, changed state to down`); if (!!a[k] === !!b[k]) continue;
      if (k[0] === 'E' && !u && !b['A' + x] && this.net.recov(me, a[k])) r.push(`%PM-4-ERR_RECOVER: Attempting to recover from ${a[k]} err-disable state on ${shIf(x)}`);
      if (k[0] === 'E' && u && b[k] === 'bpduguard') r.push(`%SPANTREE-2-BLOCK_BPDUGUARD: Received BPDU on port ${shIf(x)} with BPDU Guard enabled. Disabling port.`);
      if (k[0] === 'A' && u) r.push(`%LINK-5-CHANGED: Interface ${x}, changed state to administratively down`);
      if (k[0] === 'L') { if (!(k in b)) continue; const w = u ? 'up' : 'down', Q = [`%LINEPROTO-5-UPDOWN: Line protocol on Interface ${x}, changed state to ${w}`]; if (/^(Gig|Fast|Ten|Two|Vlan|Port)[^.]*$/.test(x) && !b['A' + x] && !n_({ net: this.net, n: me }, x) && (x[0] !== 'V' || !!a['A' + x] || !(k in a))) Q[u ? 'unshift' : 'push'](`%LINK-3-UPDOWN: Interface ${x}, changed state to ${w}`); r.push(...Q); }
      if (k[0] === 'O') r.push(`%OSPF-5-ADJCHG: Process ${x} from ${u ? 'LOADING to FULL, Loading Done' : 'FULL to DOWN, Neighbor Down: ' + lost(this.net, me, x)}`);
      if (k[0] === 'D' && u) r.push(`%IPV6_ND-4-DUPLICATE: Duplicate address ${UP(x.split(' ')[0])} on ${x.split(' ')[2]}`);
      if (k[0] === 'Q') r.push(`%OSPFv3-5-ADJCHG: Process ${x} from ${u ? 'LOADING to FULL, Loading Done' : 'FULL to DOWN, Neighbor Down: ' + lost(this.net, me, x, 6)}`);
      if (k[0] === 'B') r.push(`%BGP-5-ADJCHANGE: neighbor ${x} ${u ? 'Up' : 'Down'}`);
      if (k[0] === 'P' && u) r.push(DENY(x));
      if (k[0] === 'E' && u) r.push(`%PM-4-ERR_DISABLE: ${b[k]} error detected on ${shIf(x)}, putting ${shIf(x)} in err-disable state`);
    } return r;
  }
  /* ---- подсказки ---- */
  next(line, all) {
    let t = line.trim().split(/\s+/).filter(Boolean); const open = /\s$/.test(line) || !line, last = open ? '' : t.pop() || '', low = last.toLowerCase();
    if (this.pc) { const pats = G.NetSim.TERM[this.os] || WIN, r = match(pats, t), w = new Set(); if (r.err && r.err !== 'inc') return { w: [], last, bad: r.err }; let cr = false; for (const a of r.c) { if (a.k >= a.p.t.length) { cr = true; continue; } const q = a.p.t[a.k]; if (q.l) q.l.forEach(x => w.add(x)); else w.add(q.ty); } return { w: [...w].filter(x => x[0] === '<' || x.toLowerCase().startsWith(low)), last, cr, t }; }
    let mode = this.m, neg = false, pats = this.pats(); if (mode !== 'exec') { if (/^do$/i.test(t[0])) { pats = wl(EXEC, this); mode = 'exec'; t = t.slice(1); } else if (/^no$/i.test(t[0])) { neg = true; t = t.slice(1); } } const top = !t.length, o = m => ({ mode: m, cli: this, std: m === 'acl' ? this.sec.h.includes('standard') : stdNo(t[1]) });
    if (mode === 'exec' && /^(sh\w*)$/i.test(t[0]) && t.includes('|')) return this.pipeNext(t.slice(t.indexOf('|') + 1), last);
    if (mode === 'exec' && t.length > 1 && /^(ping?|trace\w*|telnet|ssh)$/i.test(t[0])) { const k = /^s/i.test(t[0]) ? 3 : /^ip(v6)?$/i.test(t[1]) ? 2 : 1; if (/^[a-z][\w.-]*$/i.test(t[k] || '') && !/^ip(v6)?$/i.test(t[k])) t[k] = /^ipv6$/i.test(t[k - 1]) ? '::1' : '1.1.1.1'; if (/^p/i.test(t[0]) && t[k] && (isIp(t[k]) || isIp6(t[k]))) { const s = tail('<@ping>', t.slice(k + 1), o('exec'), ['ping']); return s.err ? { w: [], last, bad: s.err } : this.pack({ ...s }, last, t, mode, neg, all, 0); } }
    const hid = p => this.alien(p, mode) || !all && QUIET.has(p); let r = match(pats.filter(p => !hid(p)), t, o(mode)), x = items(r, o(mode), t), m2 = mode;
    if (x.bad && mode !== 'exec' && mode !== 'cfg') { const q = match(wl(GL, this).filter(p => !hid(p)), t, o('cfg')), y = items(q, o('cfg'), t); if (!y.bad) { x = y; r = q; m2 = 'cfg'; } }
    if (x.bad && !all) { r = match(pats, t, o(mode)); x = items(r, o(mode), t); if (!x.bad) x.w = []; } if (x.bad) return { w: [], last, bad: x.bad };
    if (neg && !x.cr && (!r.err || r.err === 'inc' && r.part && noOk(r))) x.cr = true; if (top && mode !== 'exec') x.w = x.w.filter(y => y[0] !== 'no' && y[0] !== 'do');
    if (top && this.m !== 'exec' && mode !== 'exec' && !neg) x.w.push(['do', DICT().do, 'do'], ['end', DICT().end, 'end'], ['exit', find(m2, [], 'exit'), 'exit'], ['no', DICT().no, 'no']);
    if (mode === 'exec' && !top && /^sh/i.test(t[0]) && x.cr) x.w.push(['|', 'Output modifiers', '|']); return this.pack(x, last, t, mode, neg, all, top);
  }
  /* w: слова и типы для кнопок и Tab, it: строки справки [подпись, описание, слово] */
  pack(x, last, t, mode, neg, all, top) {
    const low = last.toLowerCase(), ty = k => /^[A-Z.:]/.test(k[0]) && k[2][0] === '<' ? k[2] === '<w>' || k[2] === '<line>' || k[2] === '<@' || !!typed(k[2] === '<ifip>' ? '<ip>' : k[2], [last], 0, { mode: '' }, []) : /^<(-?\d+)( ?- ?)(\d+)>$/.test(k[0]) ? /^-?\d+$/.test(last) : false;
    const it = uniqW(x.w).filter(k => !last || (k[2][0] === '<' ? ty(k) : k[0].toLowerCase().startsWith(low))), W = L => [...new Set(L.map(k => k[2]))];
    const kinds = new Set(x.w.filter(k => IFW.has(k[0])).map(k => k[0])), isIf = kinds.size > 2 && x.w.some(k => k[0] === 'Loopback'); let w = W(x.w).filter(k => k[0] === '<' || k.toLowerCase().startsWith(low)); if (isIf) { w = w.filter(k => !IFW.has(k)); if (!w.includes('<ifip>')) w.push('<if>'); }
    return { w: w.filter(k => k !== '|' && k !== ',' && k !== '-'), it, last, neg, cr: x.cr, t, acl: x.acl, mode, top };
  }
  pipeNext(t, last) { const O = [['append', 0], ['begin', 'Begin with the line that matches', 'begin'], ['count', 'Count number of lines which match regexp', 'count'], ['exclude', 'Exclude lines that match', 'exclude'], ['include', 'Include lines that match', 'include'], ['section', 'Filter a section of output', 'section']].filter(x => x[1]); if (!t.length) return this.pack({ w: O, cr: false }, last, t, 'exec'); if (!O.some(x => x[0].startsWith(t[0].toLowerCase()))) return { w: [], last, bad: 'inv' }; return this.pack({ w: [['LINE', 'Regular Expression', '<line>']], cr: t.length > 1 }, last, t, 'exec'); }
  /* команды чужого устройства принимаются с объяснением, но в справке их нет */
  alien(p, m = this.m) {
    const n = this.net, sw = n.sw(this.n); if (m === 'exec' || m === 'cfg') return !sw && ALIEN.test(p); if (m === 'pmap') return !this.cls && !/^(class|description)/.test(p); if (m === 'wflex') return p === 'vlan-id <n>' && !this.fv;
    if (m !== 'if') return false; const i = this.sec.h.slice(10); return !sw && /^ipv6 nd raguard/.test(p) || p === 'speed = nonegotiate' && !OPT[n.sfp(this.n, i)]?.nm || p === 'ip address = <ip> <mask>' && /^(Gig|Fast|Ten|Two)/.test(i) && n.isSwp(this.n, i);
  }
  /* «?»: как в IOS, слова по алфавиту и описания вторым столбцом. «sh?» без пробела показывает только слова */
  help(line) {
    if (this.ask) return ''; const r = this.next(line, 1); if (r.bad) return r.bad === 'amb' ? `% Ambiguous command:  "${line.trim()}"` : '% Unrecognized command'; if (r.last) { const L = [...new Set(r.it.map(x => x[0]))].sort(cmpW); return L.join('  ') || '% Unrecognized command'; }
    const it = (r.it || r.w.map(x => [LBL[x] || x, '', x])).slice().sort((a, b) => cmpW(a[0], b[0])), n = Math.max(0, ...it.map(x => x[0].length)), o = it.map(x => `  ${x[1] ? x[0].padEnd(n) + '  ' + x[1] : x[0]}`); if (r.cr) o.push('  <cr>'); const h = r.top && (r.mode === 'exec' ? 'Exec' : HEAD[r.mode === 'acl' ? this.sec.h.includes('standard') ? 'std' : 'ext' : r.mode]); return (h && o.length ? h + ' commands:\n' : '') + o.join('\n') || '% Unrecognized command';
  }
  tab(line) { if (this.ask) return line; const r = this.next(line, 1); if (r.it) { const W = [...new Set(r.it.filter(x => x[2][0] !== '<').map(x => x[0]))]; r.w = W.length > 1 && W.some(x => x.toLowerCase() === r.last.toLowerCase()) ? [] : W; } if (!r.last) return line; const w = r.w.filter(x => x[0] !== '<'); if (w.length !== 1) return line; return line.slice(0, line.length - r.last.length) + w[0] + ' '; }
  /* Кнопки-подсказки над клавиатурой: сначала то, что в работе набирают чаще. Чего в списке нет, остаётся в конце */
  order(pre, w) {
    const s = this.d.t === 's', m = this.m, p = pre.trim().toLowerCase().replace(/^(do|no) /, ''), top = !p || p === 'do' || p === 'no';
    const L = m === 'exec' || /^do /i.test(pre) ? { 'show': s ? 'interfaces vlan ip running-config mac spanning-tree etherchannel port-security cdp logging' : 'ip interfaces running-config access-lists logging crypto standby arp cdp version', 'show ip': s ? 'interface dhcp route arp' : 'interface route nat access-lists ospf bgp dhcp arp protocols', 'show interfaces': s ? 'status trunk switchport description' : 'description', 'clear': 'ip crypto mac counters', 'show spanning-tree': 'vlan root interface', 'show ip ospf': 'neighbor interface database', 'show ipv6': s ? 'interface neighbors' : 'interface route neighbors ospf dhcp access-list routers protocols', 'show ipv6 interface': 'brief', 'show ipv6 ospf': 'neighbor interface database', 'show ipv6 dhcp': 'binding pool interface', 'show ip dhcp': 'binding pool conflict', 'show ip nat': 'translations statistics', 'show ip route': 'static ospf connected summary', 'clear ip': 'nat dhcp ospf arp bgp', 'ping': '<ip>', 'show ip bgp': 'summary neighbors' }[p]
      : top && m === 'cfg' ? s ? 'interface vlan ip spanning-tree no do exit end line hostname access-list' : 'interface ip router no do exit end access-list crypto line hostname'
      : top && m === 'if' ? s ? 'switchport no shutdown description spanning-tree channel-group ip exit end do speed duplex' : 'ip no shutdown encapsulation tunnel standby crypto description exit end do mtu duplex speed'
      : top ? 'permit deny remark network neighbor default-router dns-server passive-interface router-id transport login access-class encryption hash authentication group exit end no do'
      : { 'ip': m === 'cfg' ? s ? 'default-gateway dhcp access-list route' : 'route nat access-list dhcp' : 'address access-group nat ospf helper-address mtu tcp', 'ipv6': m === 'cfg' ? 'route access-list dhcp router unicast-routing' : 'address nd ospf traffic-filter dhcp enable mtu', 'ipv6 nd': 'ra other-config-flag managed-config-flag prefix', 'ip dhcp': s ? 'snooping pool' : 'pool excluded-address snooping', 'switchport': 'mode access trunk port-security voice nonegotiate', 'switchport mode': 'access trunk', 'switchport trunk': 'allowed native encapsulation', 'switchport trunk allowed vlan': 'add remove', 'switchport port-security': 'mac-address maximum violation', 'spanning-tree': m === 'cfg' ? 'vlan mode portfast' : 'portfast bpduguard', 'crypto': 'isakmp ipsec map', 'neighbor': '', 'ip ospf': 'network cost hello-interval authentication message-digest-key mtu-ignore' }[p] || (/^neighbor \S+$/.test(p) ? 'remote-as update-source next-hop-self prefix-list description shutdown' : '');
    const q = (L || '').split(' '), k = x => { const i = q.indexOf(x); return i < 0 ? 99 : i; }; return w.slice().sort((a, b) => k(a) - k(b));
  }
  /* Кнопки-подсказки над клавиатурой */
  chips(line) {
    if (this.ask) return (/yes\/no|\[no\]: $/.test(this.ask.q) ? ['yes', 'no'] : /host/.test(this.ask.q) ? [...(this.notes?.() || []), ...this.addrs()] : []).filter(x => x.startsWith(line));
    if (!line) {
      if (this.os) return G.NetSim.CHIPS[this.os]; if (this.d.phone) return ['status']; if (this.pc) return this.d.t === 'n' ? ['ipconfig', 'ping '] : ['ipconfig', 'ipconfig /all', 'ping ', 'tracert ', 'nslookup ', 'arp -a', ...(this.net.v6 ? ['ipconfig /renew6', 'netsh interface ipv6 show neighbors'] : []), ...(this.d.pc.cache || this.d.hc ? ['ipconfig /displaydns', 'ipconfig /flushdns'] : []), ...(this.d.pc.dhcp ? ['ipconfig /renew'] : []), 'curl ', 'ssh '];
      if (this.m === 'exec') { const t = this.d.t; if (!this.priv) return ['enable', 'show ', 'ping ', ...(t === 's' ? ['show interfaces status', 'show vlan brief', 'show interfaces trunk'] : ['show ip interface brief', 'show ip route'])]; return ['show ', 'configure terminal', 'ping ', ...(t === 's' ? ['show interfaces status', 'show vlan brief', 'show interfaces trunk'] : ['show ip interface brief', 'show ip route']), 'show logging', 'show running-config', 'write memory']; }
    }
    const r = this.next(line), o = [], nn = [], pre = r.last ? line.slice(0, line.length - r.last.length) : line, full = r.neg ? this.negs(line) : [];
    if (line.trim().split(/\s+/).length > 1) for (const x of full) o.push(x); else nn.push(...full); /* «no» отдельно: сначала слова */
    if (r.bad) return o; const lw = r.last.toLowerCase();
    let ws = this.order(pre, r.w); const few = r.acl && /\s(eq|neq|gt|lt|range)( [\w-]+)* $/i.test(pre) ? (/\sudp\s/i.test(pre) ? 'domain bootps bootpc ntp snmp tftp syslog isakmp' : 'www 443 22 domain smtp ftp telnet') : r.acl && (ws.length > 12 || ws.includes('tcp')) ? (/\sicmp\s/i.test(pre) ? 'echo echo-reply echo-request unreachable port-unreachable time-exceeded packet-too-big nd-na nd-ns router-advertisement log' : 'ip ipv6 tcp udp icmp esp gre ospf eigrp') : ''; /* портов и типов десятки: на кнопках только ходовые, остальное по «?» и по первым буквам */
    if (few) { const F = few.split(' '), at = x => { const i = F.indexOf(x); return i < 0 ? 99 : i; }; ws = lw || ws.includes('<ip>') && !ws.includes('domain') && !ws.includes('tcp') ? ws : F.filter(x => ws.includes(x) || /^\d/.test(x)); if (lw) ws.sort((x, y) => at(x) - at(y)); }
    if (ws.includes('<if>')) ws.sort((x, y) => (x !== '<if>' && x !== '<ifip>') - (y !== '<if>' && y !== '<ifip>'));
    for (const w of ws) {
      if (w[0] !== '<') { o.push(pre + w + (w === 'exit' || w === 'end' ? '' : ' ')); continue; }
      if (w === '<if>' || w === '<ifip>') { const L = [...new Set([...this.d.ports, ...this.d.s.filter(s => /^interface/.test(s.h)).map(s => s.h.slice(10))])].sort((a, b) => a.localeCompare(b, 'en', { numeric: true })); for (const i of L) if (!lw || i.toLowerCase().startsWith(lw) || shIf(i).toLowerCase().startsWith(lw)) o.push(pre + shIf(i) + ' '); }
      if ((w === '<ip>' || w === '<ifip>' || w === '<w>' && this.pc) && (this.pc || this.m === 'exec' || /^do /.test(line))) for (const a of [...(this.notes?.() || []), ...this.addrs()]) if (a.startsWith(lw) && (w === '<w>' || !a.includes(':') || /^(do )?ping $/.test(pre))) o.push(pre + a);
      if (w === '<ip>' && !this.pc && this.m !== 'exec' && !/^do /.test(line)) for (const a of this.notes?.() || []) if (a.startsWith(lw)) o.push(pre + a + ' ');
      if (/^<(ip6|pfx6|adr6)>$/.test(w)) for (const a of [...(this.notes?.() || []), ...(w === '<ip6>' && (this.m === 'exec' || /^do /.test(line)) ? this.addrs() : [])]) if (a.includes(':') && a.toLowerCase().startsWith(lw) && (w === '<ip6>') === !a.includes('/')) o.push(pre + a + ' '); if (w === '<pfx6>' && /route $/.test(pre)) o.push(pre + '::/0 ');
      if (w === '<w>' && !this.pc) { const names = /raguard (attach-)?policy $/.test(pre) ? this.net.secs(this.n, /^ipv6 nd raguard policy/).map(s => s.h.slice(23)) : /ipv6 traffic-filter $|ipv6 access-list $/.test(pre) ? this.net.secs(this.n, /^ipv6 access-list/).map(s => s.h.slice(17)) : /ipv6 dhcp (server|pool) $/.test(pre) ? this.net.secs(this.n, /^ipv6 dhcp pool/).map(s => s.h.slice(15)) : /transform-set $/.test(pre) ? this.net.secs(this.n, /^crypto ipsec transform-set/).map(s => s.h.split(' ')[3]) : /profile $/.test(pre) ? this.net.secs(this.n, /^crypto ipsec profile/).map(s => s.h.split(' ')[3]) : /(access-group|access-lists?|extended|standard|list|address|access-class) $/.test(pre) ? this.net.secs(this.n, /^ip access-list/).filter(s => !/(extended|standard) $/.test(pre) || s.h.includes(pre.trim().split(' ').pop())).map(s => s.h.split(' ')[3]) : /pool $/.test(pre) ? this.net.secs(this.n, /^ip dhcp pool/).map(s => s.h.slice(13)) : /map $/.test(pre) ? [...new Set(this.net.secs(this.n, /^crypto map/).map(s => s.h.split(' ')[2]))] : []; for (const x of names) if (x.toLowerCase().startsWith(lw)) o.push(pre + x + ' '); }
      if (w === '<mask>') for (const x of /area|network/.test(line) && this.m === 'ospf' || this.m === 'acl' || /^access-l/.test(line) ? ['0.0.0.255', '0.0.0.3', '0.0.0.0'] : ['255.255.255.0', '255.255.255.252', '0.0.0.0']) if (x.startsWith(lw)) o.push(pre + x + ' ');
      if (w === '<tsl>') for (const x of TS) if (x.startsWith(lw)) o.push(pre + x + ' ');
      if (w === '<n>' && /^(router (ospf|bgp)|crypto isakmp policy|line vty) $/.test(pre)) for (const s of this.d.s) if (s.h.startsWith(pre.trim() + ' ')) o.push(s.h);
      if (w === '<n>' && /^crypto map \S+ $/.test(pre)) for (const s of this.d.s) if (s.h.startsWith(pre)) o.push(s.h);
      if ((w === '<n>' || w === '<vl>') && /vlan (add |remove )?$/.test(pre)) for (const s of this.net.secs(this.n, /^vlan \d/)) if (s.h.slice(5).startsWith(lw)) o.push(pre + s.h.slice(5) + ' ');
    }
    return [...new Set([...o, ...nn])].slice(0, 40);
  }
  negs(line) { const L = this.m === 'cfg' ? this.d.g : this.sec.l, q = line.replace(/^no\s*/i, '').toLowerCase(); return L.filter(l => l.toLowerCase().startsWith(q) && !/^(hostname|no )/.test(l)).map(l => 'no ' + l); }
  addrs() { const n = this.net.S, a = []; for (const x in n.d) if (x !== this.n) for (const f of n.l3[x]) { if (f.ip) a.push(f.ip); if (n.v6) for (const y of f.v6 || []) if (y.how === 'static') a.push(y.ip); } const t = [...new Set([...Object.keys(n.b.svc || {}).filter(x => !n.d[x]), ...a])]; if (this.pc) { const nm = Object.values(n.dns)[0]; if (nm) t.unshift(...Object.keys(nm).filter(x => /[a-z]/i.test(x) && !x.includes(':'))); const g = n.pcc(this.n).gw; if (g) t.unshift(g); const g6 = n.v6 && n.pcc6(this.n).gw; if (g6) t.push(g6); } return [...new Set(t)]; }
  
  /* ---- exec ---- */
  exec(line, raw) {
    let [cmd, ...f] = line.split('|').map(s => s.trim()); if (/^quit$/i.test(cmd)) cmd = 'exit'; if (/^show ?run.*\|/i.test(line) || f.length > 1 && /^\s*(i|e|s|b)\w* /i.test(f[0])) f = [line.slice(line.indexOf('|') + 1).trim()]; /* в шаблоне бывает «a|b» */
    if (/^(no\s+deb\S*|und\S*)\s+\S/i.test(cmd) && this.priv) { const one = /\sspan\S*(\s+ev\S*)?$/i.test(cmd); this.d.dbg = 0; return one ? 'Spanning Tree event debugging is off' : 'All possible debugging has been turned off'; }
    if (this.priv !== undefined && /^(ping?|trace\w*|telnet|ssh)\s/i.test(cmd)) { const nm = this.named(cmd); if (typeof nm === 'string') return nm; if (nm) { const w = this.exec(nm.cmd, nm.cmd); return nm.say ? nm.say + '\n' + w : w; } }
    const pg = /^ping?\s+(?:ip\s+|ipv6\s+(?=\S*:))?(\d\S*|\S*:\S*)(\s.+)?$/i.exec(cmd), r = pg && (isIp(pg[1]) || isIp6(pg[1])) ? this.pargs(pg[1], (pg[2] || '').trim(), cmd) : match(this.pats('exec'), cmd.split(/\s+/), { mode: 'exec', cli: this }); if (r.err === 'inv' && !r.at && /^[a-z][\w.-]*$/i.test(cmd)) { const ns = this.net.gl(this.n, /^ip name-server (\S+)/)?.[1] || '255.255.255.255'; return (this.d.g.includes('no ip domain lookup') ? '' : `Translating "${cmd}"...domain server (${ns})\n`) + '% Unknown command or computer name, or unable to find computer address'; }
    if (r.err) return r.err === 'inc' && /^sh/.test(cmd) ? '% Incomplete command.' : this.err(r, raw, cmd);
    this.net.live = 0; const n = this.net.S; let o = '';
    if (ALI[r.p]) { o = ALI[r.p].call(this, r.out, n) ?? ''; for (const x of f) o = this.pipe(o, x); return o; }
    if (/^clear ip dhcp conflict/.test(r.txt)) { if (r.out[4] !== '*' && !n.confl(this.n)[r.out[4]]) return ''; const C = { ...n.rt.conf }; if (r.out[4] === '*') delete C[this.n]; else if (C[this.n]) { C[this.n] = { ...C[this.n] }; delete C[this.n][r.out[4]]; } const ips = r.out[4] === '*' ? Object.keys(n.confl(this.n)) : [...(this.d.clc?.ips || []), r.out[4]]; n.rt.conf = C; n.touch(); n.S; this.d.clc = { ips, sig: n.csig(this.n) }; return ''; }
    if (r.txt.startsWith('show')) { o = this.show(r) ?? ''; for (const x of f) o = this.pipe(o, x); return o; }
    const a = r.out;
    switch (a[0]) {
      case 'configure': if (a[1] === 'replace') return this.replace(a[2]); if (!a[1] && !this.auto) return this.q('Configuring from terminal, memory, or network [terminal]? ', 'terminal', x => 'terminal'.startsWith(x.toLowerCase()) ? this.exec('configure terminal', '') : tr('% Здесь настраивают только с терминала', '% Only configuration from the terminal works here')); this.m = 'cfg'; return 'Enter configuration commands, one per line.  End with CNTL/Z.';
      case 'write': case 'copy': case 'erase': case 'delete': if (r.txt === 'write erase' || a[0] === 'erase') return this.erase(); if (a[0] === 'delete') return this.unvlan(); if (r.txt !== 'copy running-config startup-config' && a[0] === 'copy') return this.copy(a[1], a[2]); this.d.saved = this.text(); this.d.savedOk = 1; return a[0] === 'copy' ? 'Destination filename [startup-config]?\nBuilding configuration...\n[OK]' : 'Building configuration...\n[OK]';
      case 'ping': return a[1] ? this.ping(r) : this.dlg('ping'); case 'traceroute': return !a[1] ? this.dlg('trace') : a[1] === 'ipv6' ? this.trace(a[2]) : this.trace(a[1], a[3]);
      case 'enable': return this.enable(a[1]); case 'disable': this.priv = 0; this.lvl &&= 1; return ''; case 'exit': case 'logout': if (this.via) return this.bye(); this.priv = 0; return `\n${this.host} con0 is now available\n\nPress RETURN to get started.\n${this.motd ? '\n' + this.motd + '\n' : ''}`; case 'terminal': if (/^mon/.test(a[1])) { if (!this.via) return '% Console already monitors'; this.mon = 1; } if (a[1] === 'no') this.mon = 0; return '';
      case 'telnet': return this.tel(a[1], +(a[2] || 23)); case 'ssh': return this.tel(a[3], 22, a[2]);
      case 'clear': if (a[1] === 'mac' && n.sw(this.n)) G.CAP?.wire(n).clear(this.n); if (a[1] === 'access-list') for (const k in n.hits) if (k.startsWith(this.n + '|')) delete n.hits[k]; if (a[2] === 'nat') { this.d.tr = []; this.d.nmiss = 0; } if (a[1] === 'ip' && a[2] === 'dhcp' && a[3] === 'binding') for (const x in n.lease) { const l = n.lease[x]; if (l.srv === this.n && !l.man && (a[4] === '*' || a[4] === l.ip)) (this.d.clb ||= {})[x] = l.ip; } if (a[2] === 'dhcp' && a[3] === 'binding' && a[4] === '*' && n.rt.gh?.[this.n]?.old) { n.rt.gh = { ...n.rt.gh, [this.n]: { ...n.rt.gh[this.n], old: 0 } }; n.touch(); n.S; } if (a[2] === 'ospf') return this.clrOspf(a); if (a[1] === 'logging' && n.con) delete n.con[this.n]; if (a[1] === 'host') { if (a[2] === '*') delete this.d.hc; else delete (this.d.hc || {})[a[2]]; } return '';
      case 'reload': if (a[1] === 'cancel') { if (!this.d.rl) return '%No reload is scheduled.'; this.d.rl = 0; return '\n\n***\n*** --- SHUTDOWN ABORTED ---\n***'; } if (a[1]) return this.reloadIn(+a[2]); return this.reload();
      case 'monitor': return this.epc(a); case 'no': { const c = this.d.epc?.[a[3]]; if (!c) return `% Capture ${a[3]} does not exist`; if (c.s) G.CAP.wire(n).close(c.s); delete this.d.epc[a[3]]; return ''; }
      case 'dir': return a[1] === 'nvram:' ? this.nvram() : this.dir(); case 'more': { const f = a[1] === 'nvram:startup-config' ? 'config.text' : a[1].slice(6), t = this.file(f); return t === undefined ? `%Error opening ${a[1]} (No such file or directory)` : t; } case 'clock': return this.clock(a[2], cmd, raw); case 'test': return this.tdr(a[4]);
      case 'debug': if (n.sw(this.n) && /^span\S*\s+ev/i.test(a.slice(1).join(' '))) { this.d.dbg = 1; return 'Spanning Tree event debugging is on'; } return tr('% debug на загруженном узле может его положить. Здесь хватит show и ping.', '% debug can take down a busy device. show and ping are enough here.');
    } return '';
  }
  /* сброс OSPF спрашивает, и Enter значит «нет». Вставка ждёт ответа, если следующая строка не ответ */
  clrOspf(a) {
    const n = this.net, d = this.d, V = a[1] === 'ipv6' ? 6 : 4, K = V === 6 ? 'ridOld6' : 'ridOld', id = /^\d+$/.test(a[3]) ? a[3] : '', procs = n.oprocs(this.n, V), target = id ? procs.find(s => s.h.split(' ').pop() === id) : null; if (id && !target) return `%OSPF: No router process ${id}`;
    const t = id ? `Reset OSPF process ${id}? [no]: ` : 'Reset ALL OSPF processes? [no]: ', done = () => { n.touch(); n.S; return ''; }, go = () => {
      if (target) { if (d[K]) { if (d[K].m) delete d[K].m[target.h]; if (d[K].s === target) { const rem = Object.entries(d[K].m || {}).find(([hk]) => procs.some(p => p.h === hk)); if (rem) { d[K].s = procs.find(p => p.h === rem[0]); d[K].id = rem[1]; } else delete d[K]; } else if (d[K].m && !Object.keys(d[K].m).length && !procs.includes(d[K].s)) delete d[K]; } const ifs = new Set(n.oif(this.n, V).filter(x => x.proc === target).map(x => V + '|' + this.n + '|' + x.f.n)); for (const k in n.rt.dr || {}) if (ifs.has(k)) delete n.rt.dr[k]; }
      else { delete d[K]; for (const k in n.rt.dr || {}) if (k.startsWith(V + '|' + this.n + '|')) delete n.rt.dr[k]; }
      return done();
    };
    if (this.auto) return go();
    const ask = () => this.q(t, 'no', x => { if ('yes'.startsWith(x.toLowerCase())) return go(); if ('no'.startsWith(x.toLowerCase())) return ''; ask(); return "% Please answer 'yes' or 'no'."; }); return ask();
  }
  /* вопрос консоли: ответ придёт следующей строкой, пустая строка значит значение в скобках. Без игрока (загрузка конфигурации) вопросов нет */
  q(t, dflt, f) { if (this.auto) return f(dflt); this.ask = { q: t, dflt, f: x => f(x || dflt) }; return ''; }
  conf_(t, f) { return this.q(t + ' [confirm]', 'y', x => /^y/i.test(x) ? f() : ''); }
  get auto() { return this.net.quiet || this.bot; } /* bot: команды вводит загрузка, а не игрок */
  get start() { return this.net.start(this.n); }
  /* пароль на enable спрашиваем, только если его задал сам игрок: чужой он знать не может */
  enable() {
    if (this.via) return this.enVty(); const S = this.net.gl(this.n, /^enable secret [589] (\S+)$/)?.[1], w = this.net.gl(this.n, /^enable password (7 )?(\S+)$/), pw = w && (w[1] ? un7(w[2]) : w[2]), in_ = () => { this.priv = 1; return ''; };
    if (this.priv || !this.d.own || !S && !pw || this.auto || G.GAME_FAST) return in_(); let k = 0;
    const ask = () => { this.ask = { q: 'Password: ', secret: 1, f: x => { if (S ? pwEq(S, x) : x === pw) return in_(); if (++k < 3) { ask(); return ''; } in_(); return `% ${S ? 'Bad secrets' : 'Bad passwords'}\n` + tr('(Игра пускает и так. В жизни забытый пароль сбрасывают через ROMMON, для этого нужно стоять у устройства с консольным кабелем.)', '(The game lets you in anyway. In real life you reset a forgotten password through ROMMON, standing at the device with a console cable.)'); } }; }; ask(); return '';
  }
  erase() { return this.conf_('Erasing the nvram filesystem will remove all configuration files! Continue?', () => { this.d.saved = BLANK; this.d.savedOk = 1; return '[OK]\nErase of nvram: complete\n%SYS-7-NV_BLOCK_INIT: Initialized the geometry of nvram'; }); }
  unvlan() { return this.q('Delete filename [vlan.dat]? ', 'vlan.dat', () => this.conf_('Delete flash:/vlan.dat?', () => { this.d.novl = 1; return ''; })); }
  /* перезагрузка: несохранённое пропадает, VLAN коммутатор берёт из vlan.dat, err-disabled и роль HSRP начинаются заново */
  reload() {
    const go = () => this.conf_('Proceed with reload?', () => {
      sesGone(this.net, this.n); const n = this.net, d = this.d, st = this.start, sw = n.sw(this.n), none = st === BLANK || !st, vl = d.novl ? [] : d.s.filter(s => /^vlan \d/.test(s.h)), vt = d.novl ? [] : d.g.filter(l => /^vtp /.test(l)), was = n.quiet;
      d.off = 1; for (const k in n.rt.err) if (k.startsWith(this.n + '|')) delete n.rt.err[k]; n.touch(); n.S;
      d.g = []; d.s = d.ports.map(p => ({ h: 'interface ' + p, l: [] })); if (sw) d.s.push(...vl); n.quiet = n.hold = 1;
      load(n, this.n, none ? `hostname ${this.dflt}` + (d.t === 'r' ? d.ports.map(p => `\ninterface ${p}\n shutdown`).join('') : '') : sw ? noVl(st) : st); if (none && d.t === 's') d.s.push({ h: 'interface Vlan1', l: [] }); if (sw) { d.g = [...d.g.filter(l => !/^vtp /.test(l)), ...vt]; if (d.novl) { d.rev = 0; d.vsig = undefined; } }
      for (const k of ['off', 'dbg', 'novl', 'ridOld', 'ridOld6', 'nmiss', 'arp', 'tr', 'tdr', 'rl', 'clk']) delete d[k]; n.quiet = was; n.hold = 0; if (n.rt.gh?.[this.n]) n.rt.gh = { ...n.rt.gh, [this.n]: { ...n.rt.gh[this.n], old: 0 } }; for (const k in n.hits) if (k.startsWith(this.n + '|')) delete n.hits[k]; n.touch(); n.S; Object.assign(this, { m: 'exec', sec: null, range: null, priv: 0 }); d.upt = '1 minute'; if (none) { d.saved = BLANK; d.savedOk = 1; }
      const dlg = () => this.q('Would you like to enter the initial configuration dialog? [yes/no]: ', '', x => { if (/^n/i.test(x)) return '\n\nPress RETURN to get started!'; dlg(); return /^y/i.test(x) ? tr('% Мастер настройки в тренажёре не работает, да и в жизни его пропускают: ответь no', "% The setup wizard doesn't work here, and engineers skip it in real life too: answer no") : "% Please answer 'yes' or 'no'."; }), head = '%SYS-5-RELOAD: Reload requested by console. Reload Reason: Reload command.\n\n'; if (none && !this.auto && !G.GAME_FAST) { dlg(); return head + '         --- System Configuration Dialog ---\n'; }
      return `${head}Press RETURN to get started!\n\n%SYS-5-CONFIG_I: Configured from memory by console\n%SYS-5-RESTART: System restarted --${this.motd ? '\n\n' + this.motd : ''}`;
    });
    if (this.auto || cfgEq(this.start, this.text())) return go(); const ask = () => this.q('System configuration has been modified. Save? [yes/no]: ', '', x => { if (/^y/i.test(x)) { this.d.saved = this.text(); this.d.savedOk = 1; go(); return 'Building configuration...\n[OK]'; } if (/^n/i.test(x)) return go(); ask(); return "% Please answer 'yes' or 'no'."; }); return ask();
  }
  /* время в игре не идёт: перезагрузка записана, но сама не случится */
  reloadIn(k) { return this.conf_(`Reload scheduled in ${k} minutes by console\nReload reason: Reload Command\nProceed with reload?`, () => { this.d.rl = k; return tr('(Время в игре не идёт, сама перезагрузка не случится. В жизни так страхуют правку удалённого узла: потеряешь связь, он вернётся к сохранённой конфигурации. Всё хорошо: reload cancel.)', '(Time stands still in the game, so the reload never comes. In real life this insures a change on a remote device: lose the connection and it returns to the saved configuration. All good: reload cancel.)'); }); }
  /* файлы на flash: копии, которые сделал игрок, и config.text */
  file(f) { if (f === 'config.text') { const t = this.start; return !t || t === BLANK ? undefined : t; } return this.d.fl?.[f]; }
  nvram() { const t = this.start, z = !t || t === BLANK ? 0 : t.length; return `Directory of nvram:/\n\n${z ? `   62  -rw-  ${R(z, 11)}                    <no date>  startup-config\n` : ''}   63  ----  ${R(z ? 5 : 0, 11)}                    <no date>  private-config\n\n65536 bytes total (${65536 - z - (z ? 1029 : 0)} bytes free)`; }
  clock(x, cmd, raw) { const m = /^(\d{1,2}:\d\d:\d\d) (?:(\d{1,2}) ([a-z]{3,})|([a-z]{3,}) (\d{1,2})) (\d{4})$/i.exec(x), M = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' '), mo = m && M.findIndex(q => q.toLowerCase() === (m[3] || m[4]).slice(0, 3).toLowerCase()), d = +(m?.[2] || m?.[5]); if (!m || mo < 0 || !d || d > 31 || m[1].split(':').some((v, i) => +v > (i ? 59 : 23))) return this.err({ pos: raw.toLowerCase().indexOf('set') + 4 }, raw); this.d.clk = `${m[1].padStart(8, '0')}.000 ${this.net.tz(this.n).n} ${new Date(Date.UTC(+m[6], mo, d)).toUTCString().slice(0, 3)} ${M[mo]} ${d} ${m[6]}`; return `%SYS-6-CLOCKUPDATE: System clock has been updated from 03:14:07 UTC Thu Mar 5 2026 to ${this.d.clk.replace('.000', '')}, configured from console by console.`; }
  /* configure replace: в отличие от copy, лишнее убирается. VLAN коммутатор хранит отдельно, они остаются */
  replace(u) {
    const t = this.file(u.slice(6)); if (t === undefined) return `%Error opening ${u} (No such file or directory)`;
    return this.q(`This will apply all necessary additions and deletions\nto replace the current running configuration with the\ncontents of the specified configuration file, which is\nassumed to be a complete configuration, not a partial\nconfiguration. Enter Y if you are sure you want to proceed. ? [no]: `, 'no', x => { if (!/^y/i.test(x)) return ''; const n = this.net, d = this.d, b = n.quiet ? null : this.snap(), Q = n.quiet, sw = n.sw(this.n), vl = d.s.filter(s => /^vlan \d/.test(s.h)); d.g = []; d.s = [...d.ports.map(p => ({ h: 'interface ' + p, l: [] })), ...(sw ? vl : [])]; n.quiet = n.hold = 1; load(n, this.n, sw ? noVl(t) : t); n.quiet = Q; n.hold = 0; n.touch(); this.m = 'exec'; return ['Total number of passes: 1\nRollback Done', b && this.diff(b)].filter(Boolean).join('\n'); });
  }
  /* copy: from и to это running-config, startup-config, tftp: или полный адрес tftp://сервер/файл */
  copy(from, to) {
    if (/^(ftp|scp):/i.test(from + '\n') || /^(ftp|scp):/i.test(to)) return this.copy2(from, to);
    const net = this.net, up = /^tftp:/i.test(to), url = up ? to : from, u = /^tftp:\/+([\d.]+)(?:\/(.*))?$/i.exec(url), dst = to.slice(0, 7) === 'startup' ? 'startup-config' : 'running-config', nm = this.host.toLowerCase() + '-confg';
    const put = t => { if (dst[0] === 's') { this.d.saved = t; this.d.savedOk = 1; return '[OK]'; } const b = net.quiet ? null : this.snap(), M = this.m, Q = net.quiet; net.quiet = net.hold = 1; load(net, this.n, t); net.quiet = Q; net.hold = 0; if (Q) return ''; this.hide(); net.touch(); this.m = M; return this.diff(b); };
    if (/^flash:/i.test(to)) { const go = f => { const t = from[0] === 's' ? this.start : this.text(); if (t === BLANK || !t) return '%% Non-volatile configuration memory is not present'; if (f === 'config.text') return tr('% Это файл startup-config. Сохраняй командой write memory', '% That file is the startup-config. Save with write memory'); (this.d.fl ||= {})[f] = t; return `${t.length} bytes copied in 0.612 secs (${Math.round(t.length / .612)} bytes/sec)`; }, f0 = to.slice(6) || nm; return this.q(`Destination filename [${f0}]? `, f0, f => this.d.fl?.[f] !== undefined ? this.conf_(`%Warning:There is a file already existing with this name\nDo you want to over write?`, () => go(f)) : go(f)); }
    if (/^flash:/i.test(from)) return this.q(`Destination filename [${dst}]? `, dst, () => { const t = this.file(from.slice(6)); return t === undefined ? `%Error opening ${from} (No such file or directory)` : [put(t), `${t.length} bytes copied in 0.527 secs (${Math.round(t.length / .527)} bytes/sec)`].filter(Boolean).join('\n'); });
    if (!/^tftp/i.test(url)) return this.q('Destination filename [running-config]? ', dst, () => { const t = this.start; if (t === BLANK || !t) return '%% Non-volatile configuration memory is not present'; return [put(t), `${t.length} bytes copied in 0.412 secs (${Math.round(t.length / .412)} bytes/sec)`].filter(Boolean).join('\n'); });
    const go = (ip, f) => {
      const x = net.S.talk(this.n, ip, { proto: 'udp', port: 69 }), srv = x.ok && net.d[x.f.dev].tftp, A = `tftp://${ip}/${f}`, no = w => (up ? '' : `Accessing ${A}...\n`) + `%Error opening ${A} (${w})`; if (!srv) return no('Timed out');
      if (up) { const t = from[0] === 's' ? this.start : this.text(); if (t === BLANK || !t) return '%% Non-volatile configuration memory is not present'; srv[f] = t; (net.d[x.f.dev].uploadVia ||= Object.create(null))[f] = 'tftp'; return `${'!'.repeat(Math.ceil(t.length / 5120) + 1)}\n${t.length} bytes copied in 1.074 secs (${Math.round(t.length / 1.074)} bytes/sec)`; }
      const t = srv[f]; if (t === undefined) return no('No such file or directory'); const o = put(t), r = net.look(this.n, ip); return `Accessing ${A}...\nLoading ${f} from ${ip} (via ${r?.ifn}): !\n[OK - ${t.length} bytes]\n${dst[0] === 's' ? '[OK]\n' : ''}\n${t.length} bytes copied in 3.214 secs (${Math.round(t.length / 3.214)} bytes/sec)\n%SYS-5-CONFIG_I: Configured from ${A} by console${o && dst[0] !== 's' ? '\n' + o : ''}`;
    };
    /* адрес и имя из tftp://сервер/файл становятся значениями по умолчанию, как в IOS */
    const none = '%Error parsing filename (No such file or directory)', host = u?.[1] || '', name = u?.[2] || (up ? nm : ''), dest = (ip, f) => this.q(`Destination filename [${dst}]? `, dst, () => go(ip, f)), file = ip => u?.[2] && !up ? dest(ip, u[2]) : this.q(`${up ? 'Destination' : 'Source'} filename [${name}]? `, name, f => !f ? none : up ? go(ip, f) : dest(ip, f));
    return u && !up ? file(host) : this.q(`Address or name of remote host [${host}]? `, host, x => isIp(x) ? file(x) : !x ? none : tr(`% Имя ${x} не находится, укажи адрес`, `% Unable to resolve ${x}, use an IP address`));
  }
  dir() { const st = this.start, sw = this.net.sw(this.n), im = this.d.t === 'm' ? [18629632, 'c3560e-universalk9-mz.150-2.SE11.bin'] : [11607161, 'c2960-lanbasek9-mz.150-2.SE11.bin'], F = sw ? [im, ...(this.d.novl || !this.net.secs(this.n, /^vlan \d/).length ? [] : [[676 + 60 * this.net.secs(this.n, /^vlan \d/).length, 'vlan.dat']]), ...(st && st !== BLANK ? [[st.length, 'config.text']] : [])] : [this.d.model ? [486899872, 'isr4300-universalk9.16.09.06.SPA.bin'] : [97794040, 'c2900-universalk9-mz.SPA.152-4.M11.bin']], T = sw ? 32514048 : this.d.model ? 3224170496 : 255744000; for (const f in this.d.fl || {}) F.push([this.d.fl[f].length, f]); return `Directory of flash:/\n\n${F.map(([z, f], i) => `${R(i + 2, 5)}  -rwx  ${R(z, 11)}   Mar 1 2026 00:0${i + 1}:32 +00:00  ${f}`).join('\n')}\n\n${T} bytes total (${T - F.reduce((a, x) => a + x[0], 0)} bytes free)`; }
  tdr(i) { const n = this.net; if (!n.sw(this.n)) return NOSW(); if (!this.d.ports.includes(i)) return '% Invalid interface'; if (n.fib(this.n, i) || n.sfp(this.n, i)) return `% TDR test is not supported on interface ${shIf(i)}`; (this.d.tdr ||= {})[i] = 1; return `TDR test started on interface ${shIf(i)}\nA TDR test can take a few seconds to run on an interface\nUse 'show cable-diagnostics tdr' to read the TDR results.`; }
  pipe(o, x) {
    const m = /^(i\w*|e\w*|s\w*|b\w*|c\w*)\s+(.+)$/i.exec(x.replace(/^(s\w*)\s+inc\w*\s+(?=\S)/i, '$1 ')); if (!m) return '% Invalid filter'; let re; try { re = new RegExp(m[2]); } catch { return '% Bad regexp'; } const L = o.split('\n');
    if (/^i/i.test(m[1])) return L.filter(l => re.test(l)).join('\n'); if (/^e/i.test(m[1])) return L.filter(l => !re.test(l)).join('\n'); if (/^c/i.test(m[1])) return `Number of lines which match regexp = ${L.filter(l => re.test(l)).length}`; if (/^b/i.test(m[1])) { const i = L.findIndex(l => re.test(l)); return i < 0 ? '' : L.slice(i).join('\n'); }
    const r = []; let on = false; for (const l of L) { if (!/^\s/.test(l)) on = re.test(l); if (on && l !== '!') r.push(l); } return r.join('\n');
  }
  /* ping, traceroute, telnet и ssh по имени: сначала ip host, потом сервер имён */
  named(cmd) {
    const t = cmd.trim().split(/\s+/), k = t[0].toLowerCase(), i = /^s/.test(k) ? t.length - 1 : /^ip(v6)?$/i.test(t[1] || '') ? 2 : 1, x = t[i] || '', n = this.net.S; if (!/^[a-z][\w.-]*$/i.test(x) || /^s/.test(k) && t.length < 4 || i === 1 && /^(ip|ipv6|mpls|vrf)$/i.test(x)) return null;
    const r = n.resolve(this.n, x); if (!r.ip && this.d.g.includes('no ip domain lookup')) return /^p/.test(k) ? '% Unrecognized host or address, or protocol not running.' : /^t/.test(k) && !/^te/.test(k) ? '% Unrecognized host or address.' : `% Unknown command or computer name, or unable to find computer address`;
    if (r.rec?.perm && !r.srv) { t[i] = r.ip; return r.ip ? { cmd: t.join(' '), say: '' } : '% Unrecognized host or address, or protocol not running.'; }
    G.CAP?.live(n)?.dns(this.n, n.iosName(this.n, x), n.nsL(this.n)); const L = n.nsL(this.n), say = `Translating "${x}"...domain server ${(L.length ? L : ['255.255.255.255']).map(y => `(${UP(y)})`).join(' ')}`; if (!r.ip) return say + '\n% Unrecognized host or address, or protocol not running.'; t[i] = r.ip; (this.d.hc ||= {})[x] = r.ips; return { cmd: t.join(' '), say: say + ' [OK]\n' };
  }
  /* параметры ping в любом порядке */
  pargs(ip, rest, cmd) {
    const t = rest.split(/\s+/).filter(Boolean), out = ['ping', ip], O = ['source <ifip>', 'source <ip6>', 'size <n>', 'repeat <n>', 'timeout <n>', 'df-bit'];
    for (let i = 0; i < t.length;) { let m; for (let k = 1; k <= 3 && i + k <= t.length; k++) { m = match(O, t.slice(i, i + k), { mode: 'exec' }); if (!m.err) { i += k; break; } } if (m.err) return m.err === 'inv' ? { err: 'inv', pos: cmd.length - t.slice(i + m.at).join(' ').length } : m; out.push(...m.out); }
    return { out, txt: out.join(' '), p: 'ping' };
  }
  /* IPv6: у link-local адреса нет сети, поэтому IOS спрашивает порт */
  ping6(a) {
    const n = this.net, dst = can6(a[1]), si = a.indexOf('source'), src = si < 0 ? null : is6(a[si + 1]) ? can6(a[si + 1]) : n.gua(n.iface(this.n, a[si + 1]) || {})[0]?.ip; if (si > 0 && (!src || !n.local(this.n, src))) return '% Invalid source. Must use IPv6 address or full interface name without spaces';
    const go = oif => {
      const size = a.includes('size') ? +a[a.indexOf('size') + 1] : 100, N = Math.min(100, Math.max(1, +(a.includes('repeat') ? a[a.indexOf('repeat') + 1] : 5))); n.live = N; const x = n.talk(this.n, dst, { src, size, oif }); n.live = 0; G.CAP?.live(n)?.ping(this.n, dst, { count: N, size, src, oif });
      const none = !x.ok && x.st === 'fwd' && x.f.why === 'noroute' && x.f.at === this.n, far = !x.ok && x.st === 'fwd' && x.f.at !== this.n && !x.f.mute, m = x.ok ? '!' : x.st === 'fwd' && x.f.at === this.n && x.f.why === 'mtu' ? 'B' : far ? { acl: 'A', noroute: 'U', null: 'U', mtu: 'B', arp: 'H', ttl: 'T', loop: 'T' }[x.f.why] || '.' : '.', bad = x.ok && (x.f.crc || x.r.crc), L = Array.from({ length: N }, (_, i) => bad && i % 5 === 2 ? '.' : m), got = L.filter(c => c === '!').length;
      return `Type escape sequence to abort.\nSending ${N}, ${size}-byte ICMP Echos to ${UP(dst)}, timeout is 2 seconds:` + (src ? `\nPacket sent with a source address of ${UP(src)}` : '') + (none ? '\n\n% No valid route for destination\nSuccess rate is 0 percent (0/1)' : `\n${L.join('')}\nSuccess rate is ${Math.floor(100 * got / N)} percent (${got}/${N})` + (got ? ', round-trip min/avg/max = 1/2/4 ms' : ''));
    };
    if (!lla(dst)) return go(); if (n.S.local(this.n, dst)) return go(n.l3[this.n].find(f => n.own6(f, dst)).n); const only = n.l3[this.n].filter(f => f.up && f.v6.length); if (this.auto || G.GAME_FAST) return only.length ? go(only[0].n) : go();
    return this.q('Output Interface: ', '', x => { const i = normIf(x); return i && n.iface(this.n, i) ? go(i) : '% Invalid interface. Use full interface name without spaces (e.g. Serial0/1)'; });
  }
  ping(r) {
    if (r.out.includes('repeat') && +r.out[r.out.indexOf('repeat') + 1] > 100) return tr('Лимит тренажёра: 100 пакетов за команду ping.', 'Simulator limit: 100 packets per ping command.');
    if (is6(r.out[1])) return this.ping6(r.out); const n = this.net, a = r.out, dst = a[1]; let src = null, size = 100; const si = a.indexOf('source'); if (si > 0) { src = isIp(a[si + 1]) ? a[si + 1] : n.iface(this.n, a[si + 1])?.ip; if (!src || !n.local(this.n, src)) return '% Invalid source. Must use IP address or full interface name without spaces'; }
    if (a.includes('size')) size = +a[a.indexOf('size') + 1]; const df = a.includes('df-bit'), N = Math.min(100, Math.max(1, +(a.includes('repeat') ? a[a.indexOf('repeat') + 1] : 5))); n.live = N; const x = n.talk(this.n, dst, { src, size: df ? size : 100 }); n.live = 0;
    const nx = x.ok && (n.look(this.n, dst)?.gw || dst), cold = nx && !n.quiet && !n.b.warm && !(this.d.arp ||= new Set()).has(nx) && !n.local(this.n, dst) && N > 1 && !x.f.why; G.CAP?.live(n)?.ping(this.n, dst, { count: N, size, df, src, cold }); if (nx) this.d.arp?.add(nx); const bad = x.ok && (x.f.crc || x.r.crc), lost = i => bad && i % 5 === 2, got = x.ok ? N - (cold ? 1 : 0) - Array.from({ length: N }, (_, i) => +lost(i)).reduce((a, b) => a + b, 0) : 0; /* первый пакет теряется, пока ARP узнаёт MAC */
    const u = !x.ok && x.st === 'fwd' && (n.says(x.f) && x.f.at !== this.n), loop = x.f.why === 'loop', mark = (x.ok ? '!!' : x.st === 'fwd' && x.f.why === 'mtu' ? 'M.' : u ? 'U.' : loop ? '&&' : '..').repeat(50).slice(0, N).replace(/^!/, cold ? '.' : '!').split('').map((c, i) => lost(i) ? '.' : c).join('');
    return `Type escape sequence to abort.\nSending ${N}, ${size}-byte ICMP Echos to ${dst}, timeout is 2 seconds:` + (src ? `\nPacket sent with a source address of ${src}` : '') + (df ? '\nPacket sent with the DF bit set' : '') + `\n${mark}\nSuccess rate is ${Math.floor(100 * got / N)} percent (${got}/${N})` + (x.ok ? ', round-trip min/avg/max = 1/2/4 ms' : '');
  }
  /* промежуточный узел виден, только если его ответ сам находит дорогу обратно */
  hops(dst, src, max = 30, icmp = !!(this.pc && !this.os)) {
    if (is6(dst)) dst = can6(dst);
    const n = this.net, v6 = is6(dst), out = []; let up = 33434, lost = 0;
    const back = (f, ip, it) => { const p = { src: ip, dst: f.p.src, proto: 'icmp', it, size: 60, est: 1, ...(lla(f.p.src) && f.inF ? { oif: f.inF.n } : {}) }, b = n.fwd(f.ok ? f.dev : f.at, p, f.sess.slice()); return b.ok && b.dev === this.n; };
    for (let ttl = 1; ttl <= max; ttl++) {
      const sess = [], p = { src: src || null, dst, proto: icmp ? 'icmp' : 'udp', ...(icmp ? { it: [v6 ? 'echo-request' : 'echo'] } : { sport: 49152 + ttl, dport: up }), size: icmp ? 60 : v6 ? 48 : 28, ttl }; up += 3;
      const f = n.fwd(this.n, p, sess); f.sess = sess;
      if (f.ok) { const it = icmp ? ['echo-reply'] : v6 ? ['port-unreachable', 'destination-unreachable', 'unreachable'] : ['port-unreachable', 'unreachable']; if (back(f, f.p.dst, it)) { out.push({ ip: dst, i: ttl - 1 }); break; } out.push({}); if (++lost >= 3) break; continue; }
      if (f.why === 'ttl') { const ip = f.hops[f.hops.length - 1], it = v6 ? ['time-exceeded', 'hop-limit'] : ['time-exceeded', 'ttl-exceeded']; if (ip && back(f, ip, it)) out.push({ ip, i: ttl - 1 }); else out.push({}); continue; }
      if (n.says(f)) { const ip = f.hops[f.hops.length - 1], it = v6 ? [f.why === 'acl' ? 'no-admin' : 'no-route', 'destination-unreachable', 'unreachable'] : [f.why === 'acl' ? 'administratively-prohibited' : 'host-unreachable', 'unreachable']; if (ip && back(f, ip, it)) out.push({ u: ip, a: f.why === 'acl' }); else out.push({}, {}, {}); break; }
      out.push({}, {}, {}); break;
    }
    return out;
  }
  trace(dst, sr) { if (is6(dst)) { G.CAP?.live(this.net)?.trace(this.n, can6(dst)); return `Type escape sequence to abort.\nTracing the route to ${UP(can6(dst))}\n\n` + this.hops(dst).map((h, i) => R(i + 1, 3) + ' ' + (h.u ? `${UP(h.u)} ${h.a ? '!A  !A  !A' : '!U  !U  !U'}` : h.ip ? `${UP(h.ip)} ${i + 1} msec ${i + 1} msec ${i + 2} msec` : ' *  *  *')).join('\n'); } const n = this.net, src = !sr ? null : isIp(sr) ? sr : n.iface(this.n, sr)?.ip; if (sr && (!src || !n.local(this.n, src))) return '% Invalid source address or interface'; G.CAP?.live(n)?.trace(this.n, dst, { src }); return `Type escape sequence to abort.\nTracing the route to ${dst}\nVRF info: (vrf in name/id, vrf out name/id)\n` + this.hops(dst, src).map((h, i) => R(i + 1, 3) + ' ' + (h.u ? `${h.u} ${h.a ? '!A  *  !A' : '!H  *  !H'}` : h.ip ? `${h.ip} ${i + 1} msec ${i + 1} msec ${i + 2} msec` : ' *  *  *')).join('\n'); }
  tel(ip, port, user) {
    if (is6(ip)) ip = UP(ip);
    const n = this.net; G.CAP?.live(n)?.tcp(this.n, ip, port); n.live = 1; const x = n.talk(this.n, ip, { proto: 'tcp', port }); n.live = 0;
    if (x.st === 'refused' && port === 23 && n.vty(x.f.dev, x.f.p).why === 'nopass') return `Trying ${ip} ... Open\n\n\nPassword required, but none set\n\n[Connection to ${ip} closed by foreign host]`;
    const go2 = x.ok && this.into(x, user, port, ip); if (typeof go2 === 'string') return port === 23 ? `Trying ${ip} ... Open\n${go2}` : go2;
    if (x.ok) return `Trying ${ip}${port === 23 ? '' : ', ' + port} ... Open` + (port === 22 ? tr('\n(порт открыт, устройство спрашивает пароль)', '\n(the port is open, the device asks for a password)') : '\n[Connection to ' + ip + ' closed by foreign host]');
    if (x.st === 'refused') return `Trying ${ip}, ${port} ...\n% Connection refused by remote host`; return `Trying ${ip}, ${port} ...\n% ${n.says(x.f) && x.st === 'fwd' ? 'Destination unreachable; gateway or host down' : 'Connection timed out; remote host not responding'}`;
  }
  text() {
    const rank = [/^service/, /^(no )?logging (buffered|console|monitor|on)/, /^enable/, /^security/, /^aaa new/, /^aaa group/, /^aaa auth/, /^aaa/, /^clock/, /^login/, /^username/, /^wireless|^ap |^wlan/, /^(no )?ip (domain|host|name)/, /^ip routing/, /^ip dhcp/, /^ipv6 (host|unicast)/, /^ipv6 dhcp/, /^ipv6 nd/, /^vtp/, /^port-ch/, /^(no )?spanning|^errdis/, /^vlan/, /^dot1x/, /^track/, /^mls/, /^class-map/, /^policy-map/, /^crypto isakmp/, /^crypto ikev2 auth/, /^crypto ikev2 prop/, /^crypto ikev2 pol/, /^crypto ikev2/, /^crypto ipsec/, /^crypto map/, /^interface Loop/, /^interface Port/, /^interface Tun/, /^interface (Fa|Gi|Te|Tw)/, /^interface Vl/, /^interface/, /^router/, /^ip local/, /^ip default/, /^ip nat pool/, /^ip (nat|dns)/, /^ip route/, /^ip (radius|tacacs|ftp|tftp|scp)/, /^ip ssh/, /^ip sla/, /^ip access/, /^(no )?logging/, /^ipv6 route/, /^ipv6 router/, /^ipv6 access/, /^arp access/, /^snmp/, /^(radius|tacacs)/, /^privilege/, /^banner/, /^line/, /^ntp/];
    const it = [...this.d.g.filter(l => !/^hostname/.test(l)).map((h, i) => ({ h, i })), ...this.d.s.map((s, i) => ({ h: s.h, l: s.l, i: 100 + i }))].map(x => ({ ...x, r: (r => r < 0 ? 99 : r)(rank.findIndex(q => q.test(x.h))) }));
    const nat = (a, b) => a.localeCompare(b, 'en', { numeric: true }); it.sort((a, b) => a.r - b.r || (a.l && b.l && /^(interface|vlan)/.test(a.h) ? nat(a.h, b.h) : a.i - b.i));
    const o = ['hostname ' + this.host, '!']; for (const x of it) { if (/^service/.test(x.h)) { o.splice(-2, 0, x.h); continue; } if (!x.l) { o.push(x.h); continue; } if (o[o.length - 1] !== '!') o.push('!'); o.push(x.h.replace(/^line console/, 'line con')); const L = /^interface/.test(x.h) ? [...x.l.filter(l => /^desc/.test(l)), ...x.l.filter(l => !/^(desc|shut)/.test(l)), ...x.l.filter(l => /^shut/.test(l))] : x.l; if ((x.h === 'interface Vlan1' && this.d.t === 's' || /^interface (Tun|Port-|Gig|Fast)/.test(x.h) && this.d.t === 'r') && !L.some(l => /^ip address/.test(l))) { const k = L.findIndex(l => /^shut/.test(l)); L.splice(k < 0 ? L.length : k, 0, 'no ip address'); } const nst = /^policy-map/.test(x.h) ? /^(class|description) / : /^wireless profile flex/.test(x.h) ? /^(?!vlan-id)/ : null; if (/^interface Virtual-Template/.test(x.h)) o[o.length - 1] += ' type tunnel'; for (const l of L) o.push(nst && !nst.test(l) ? '  ' + l : ' ' + l); o.push('!'); }
    return o.concat('end').join('\n');
  }
  show(r) {
    const n = this.net, me = this.n, d = this.d, a = r.out, k = r.p.slice(5), l3 = n.l3[me], isR = d.t !== 's', arg = a[a.length - 1];
    const v = V[k.replace(/ <.*?>/g, '#').trim()]; if (!v) return ''; return v.call(this, n, me, d, arg, l3, isR);
  }
  stat(i) { const n = this.net; if (n.err(this.n, i)) return 'err-disabled'; if (n.shut(this.n, i)) return 'disabled'; if (n.isSwp(this.n, i) && n.up(this.n, i) && n.mode(this.n, i) === 'access' && !n.hasV(this.n, n.avl(this.n, i))) return 'inactive'; if (n.chan(this.n, i) === 's' && !n.up(this.n, i)) return !n.raw(this.n, i) ? 'notconnect' : n.cg(this.n, i) ? 'suspended' : 'connected'; return n.up(this.n, i) ? 'connected' : 'notconnect'; }
  po(d = this.d) { return d.s.filter(s => /^interface Port-/.test(s.h)).map(s => s.h.slice(10)); }

  /* соседи, чьи MAC компьютер знает: IP → MAC */
  arpT() { const n = this.net.S, f = n.l3[this.n][0]; const e = n.bcast(f).filter(x => x.f.ip || n.vip[x.f.dev]); if (!f.ip) return new Map(); const m = new Map(); for (const { f: x } of e.sort((a, b) => !!n.d[b.f.dev].pc?.arp - !!n.d[a.f.dev].pc?.arp || !!n.d[b.f.dev].pc - !!n.d[a.f.dev].pc)) { if (x.ip && inNet(ip2n(x.ip), ip2n(f.ip), f.len) && !m.has(x.ip)) m.set(x.ip, n.mac(x.dev, x.par || x.n)); for (const v in n.vip[x.dev] || {}) if (n.vip[x.dev][v].f === x) m.set(v, vmac(n, n.vip[x.dev][v])); } return m; }
  get os() { return this.pc ? this.net.b.dev[this.n].os : ''; }
  get user() { return this.net.b.dev[this.n].user || 'user'; }

  /* ---- Windows, а с os: 'mac' | 'linux' разбирает term.js ---- */
  /* у телефона нет консоли: всё, что видно, это экран «Состояние» */
  phoneScr() {
    const n = this.net.S, me = this.n, d = this.d, c = n.pcc(me), f = n.l3[me][0], up = n.up(me, 'Ethernet0'), p = n.peer[me + '|Ethernet0']; if (!p) return tr('Телефон никуда не воткнут', 'The phone is not plugged in'); if (n.noPoe(p.d, p.i)) return tr('Экран тёмный: питания нет', 'The screen is dark: no power');
    const pb = n.pbx(me), ok = pb && f.ip && n.talk(me, pb).ok; return `Cisco IP Phone ${phm(n, me)}  ${sep(n, me)}\n${up ? '' : tr('Кабель Ethernet отключён', 'Ethernet cable disconnected') + '\n'}Operational VLAN Id : ${f.vlan || 4095}\nIPv4 address        : ${f.up && f.ip || '0.0.0.0'}\nSubnet mask         : ${f.up && f.ip ? l2m(f.len) : '0.0.0.0'}\nDefault router      : ${f.up && c.gw || '0.0.0.0'}\nPC port             : ${d.behind ? up ? '1000 Full' : 'No Link' : 'No Link'}\n` + (pb ? `Server 1            : ${pb}  ${ok ? 'Active' : f.ip ? 'Unreachable' : tr('Регистрация...', 'Registering...')}` : '');
  }
  /* запомнить ответ DNS: его показывает ipconfig /displaydns */
  keep(nm, r) { if (r?.ips?.length && !r.cached && /[a-z]/i.test(nm) && !/^[\d.]+$|:/.test(nm)) (this.d.hc ||= {})[nm.toLowerCase()] = { a: r.ips, cn: r.rec?.cn || [], ttl: r.rec?.ttl || 300 }; }
  /* сбросить кэш DNS: и ответы, и старую запись, которую подложила задача */
  flush() { delete this.d.hc; if (this.d.pc.cache) { delete this.d.pc.cache; this.net.touch(); this.net.S; this.did = 1; } }
  /* спросить DNS мимо кэша, как nslookup и dig: { srv, r } , r: undefined молчит, null имени нет */
  look(nm, srv) { const n = this.net.S, L = srv ? [srv] : n.dnsOf(this.n), dm = n.pcc(this.n).dom || n.v6 && n.pcc6(this.n).dom; for (const s of L) { let r = n.ask(this.n, s, nm), q = nm; if (r === null && !nm.includes('.') && dm) r = n.ask(this.n, s, q = nm + '.' + dm); if (r !== undefined || s === L[L.length - 1]) return { srv: s, r, nm: r ? q : nm }; } return {}; }
  /* Windows: соседи IPv6 */
  nd6() { const n = this.net.S, f = n.l3[this.n][0]; return !f.up || !f.v6.length ? [] : n.bcast(f).flatMap(({ f: g }) => (g.v6 || []).filter(a => !a.dup && !(n.d[g.dev].pc && ['slaac', 'temp', 'dhcp'].includes(a.how)) && (a.lla || n.on6(this.n, a.ip)) && n.nd(f, g, a.ip)).map(a => ({ ip: a.ip, mac: n.mac(g.dev, g.par || g.n), r: !n.d[g.dev].pc && n.routes6(g.dev) }))); }
  set6(o) { const p = this.d.pc; Object.assign(p, o); for (const k of ['ip6', 'gw6', 'dns6', 'v6']) if (!p[k]) delete p[k]; delete this.d.fresh6; this.net.touch(); this.net.S; this.did = 1; return ''; }
  netsh(t) {
    const n = this.net.S, me = this.n, f = n.l3[me][0], pc = this.d.pc, w = t.slice(1).map(x => x.toLowerCase()), z = w.slice(2).join(' '), bad = 'The syntax supplied for this command is not valid. Check help for the correct syntax.'; if (!/^int/.test(w[0] || '') || w[1] !== 'ipv6') return 'The following command was not found: ' + t.slice(1).join(' ') + '.';
    const v = t.slice(5).filter(x => !/^(interface=)?"?ethernet"?$/i.test(x) && !/^(store=|static$)/i.test(x)).map(x => x.replace(/^(address|prefix|nexthop|interface)=/i, '')), q = n.pcc6(me), life = a => a.how === 'static' ? 'infinite   infinite' : ' 29d23h41m59s  6d23h41m59s';
    if (/^show addr/.test(z)) return `\nInterface 5: Ethernet\n\nAddr Type  DAD State   Valid Life Pref. Life Address\n---------  ----------- ---------- ---------- ------------------------\n` + (f.up ? f.v6 : []).map(a => `${P({ slaac: 'Public', temp: 'Temporary', dhcp: 'Dhcp', static: 'Manual', eui: 'Public' }[a.how] || 'Other', 11)}${P(a.dup ? 'Duplicate' : 'Preferred', 12)}${a.lla || a.how === 'static' ? '  infinite   infinite' : '29d23h41m  6d23h41m '} ${a.ip}${a.lla ? '%5' : ''}`).join('\n');
    if (/^show nei/.test(z)) return `\nInterface 5: Ethernet\n\n\nInternet Address                              Physical Address   Type\n--------------------------------------------  -----------------  -----------\n` + this.nd6().map(x => P(x.ip, 46) + P(x.mac.replace(/\./g, '').match(/../g).join('-'), 19) + 'Stale' + (x.r ? ' (Router)' : '')).join('\n');
    if (/^show route/.test(z)) { const R = [...(q.gw ? [['No', pc.ip6 ? 'Manual' : 'Manual', 256, '::/0', 5, q.gw]] : []), ...(f.up ? n.gua(f) : []).filter(a => a.how !== 'dhcp').filter((a, i, L) => L.findIndex(b => base(ip2n(b.ip), b.len) === base(ip2n(a.ip), a.len)) === i).map(a => ['No', 'System', 256, n2ip(base(ip2n(a.ip), a.len)) + '/' + a.len, 5, 'Ethernet']), ...(f.up ? f.v6 : []).map(a => ['No', 'System', 256, a.ip + '/128', 5, 'Ethernet']), ...(f.up ? [['No', 'System', 256, 'fe80::/64', 5, 'Ethernet']] : [])]; return '\nPublish  Type      Met  Prefix                    Idx  Gateway/Interface Name\n-------  --------  ---  ------------------------  ---  ------------------------\n' + R.map(r => P(r[0], 9) + P(r[1], 10) + P(r[2], 5) + P(r[3], 26) + R_(r[4], 3) + '  ' + r[5]).join('\n'); }
    if (/^(set|add) addr/.test(z)) { const a = pfx6(/\//.test(v[0] || '') ? v[0] : (v[0] || '') + '/64'); if (!a || lla(a.ip)) return bad; return this.set6({ ip6: a.ip + '/' + a.len }); }
    if (/^del\w* addr/.test(z)) return can6(v[0] || '') && (pc.ip6 || '').split('/')[0] === can6(v[0]) ? this.set6({ ip6: '', gw6: '' }) : 'Element not found.';
    if (/^(add|set) route/.test(z)) { if (v[0] !== '::/0' || !isIp6(v[1] || '')) return bad; if (!pc.ip6) return tr('(Шлюз раздаёт роутер сообщением RA. Руками его ставят вместе со статическим адресом: сначала netsh interface ipv6 set address)', '(The router announces the gateway in its RA. Set it by hand together with a static address: first netsh interface ipv6 set address)'); return this.set6({ gw6: can6(v[1]) }); }
    if (/^del\w* route/.test(z)) return pc.gw6 ? this.set6({ gw6: '' }) : 'Element not found.';
    if (/^(add|set) dns/.test(z)) return isIp6(v[0] || '') ? this.set6({ dns6: can6(v[0]) }) : bad;
    return bad;
  }
  /* ping и tracert по IPv6 в Windows */
  winPing6(k, host, ip, size, count) {
    const n = this.net.S, me = this.n, f = n.l3[me][0], a6 = host === ip ? ip : `${host} [${ip}]`, src = n.v6 && f.v6?.length && n.look(me, ip) && n.src6(me, f, ip);
    if (k !== 'ping') { const h = `\nTracing route to ${a6} over a maximum of 30 hops\n\n`; return h + (!f.up || !n.look(me, ip) ? '  1  General failure.' : this.hops(ip).map((h, i) => R(i + 1, 3) + (h.u ? `  ${h.u}  reports: ${h.a ? 'Destination net unreachable.' : 'No route to destination.'}` : h.ip ? `    ${i + 1} ms    ${i + 1} ms    ${i + 1} ms  ${h.ip}` : '     *        *        *     Request timed out.')).join('\n')); }
    const h = `\nPinging ${a6} with ${size} bytes of data:\n`, rep = (s, ok) => h + (s + '\n').repeat(count) + `\nPing statistics for ${ip}:\n    Packets: Sent = ${count}, Received = ${ok ? count : 0}, Lost = ${ok ? '0 (0% loss)' : count + ' (100% loss)'},`; if (!f.up || !src) return h + 'PING: transmit failed. General failure.\n'.repeat(count);
    n.live = count; const x = n.talk(me, ip, { size: size + 48 }); n.live = 0; if (x.ok) return rep(`Reply from ${ip}: time=${1 + x.f.hops.length}ms`, 1); if (x.st === 'rev') return rep('Request timed out.');
    if (x.f.at === me) return rep('Destination host unreachable.'); if (n.says(x.f)) return rep(`Reply from ${x.f.hops[x.f.hops.length - 1]}: ${x.f.why === 'acl' ? 'Destination net unreachable.' : 'No route to destination.'}`); if (x.f.why === 'arp') return rep(`Reply from ${x.f.hops[x.f.hops.length - 1]}: Destination host unreachable.`); return rep('Request timed out.');
  }
  win(line, raw) {
    if (/^route print(?: -4)?$/i.test(line) && !this.os) {
      const n = this.net.S, f = n.l3[this.n][0], gw = n.pcc(this.n).gw;
      const rows = ['IPv4 Route Table', 'Active Routes:', 'Network Destination        Netmask          Gateway       Interface  Metric'];
      const add = (dst, mask, via, ip, metric) => rows.push(R(dst, 19) + R(mask, 15) + R(via, 17) + R(ip, 16) + R(metric, 8));
      if (f.up && f.ip && gw) add('0.0.0.0', '0.0.0.0', gw, f.ip, 25);
      add('127.0.0.0', '255.0.0.0', 'On-link', '127.0.0.1', 331);
      if (f.up && f.ip) {
        add(n2ip(base(ip2n(f.ip), f.len)), l2m(f.len), 'On-link', f.ip, 281);
        add(f.ip, '255.255.255.255', 'On-link', f.ip, 281);
      }
      return rows.join('\n');
    }
    if (this.d.phone) return this.phoneScr(); if (!raw && /^ssh(\.exe)?\s+-/i.test(line)) line = sshN(line);
    if (!raw) { const z = this.srv2(line.replace(/^sudo\s+/, ''), line.replace(/^sudo\s+/, '').split(/\s+/)); if (z !== undefined) return z; }
    if (this.os && !raw) return G.NetSim.term(this, line);
    const n = this.net.S, me = this.n, f = n.l3[me][0], c = n.pcc(me), pc = this.d.pc, t = line.split(/\s+/), k = t[0].toLowerCase().replace(/\.exe$/, ''), arg = t.slice(1).filter((x, i) => x[0] !== '-' && x[0] !== '/' && !(/^(ping|trace)/.test(k) && /^[-\/][nlwihcst]$/i.test(t[i]))).pop()?.replace(/^localhost$/i, '127.0.0.1');
    const ip = () => f.up ? f.ip || f.apipa : null, name = x => { const r = n.resolve(me, x); return r; };
    n.live = 0;
    if (k === 'help' || k === '?') return tr('ipconfig, ipconfig /all, ipconfig /renew, ping, tracert, nslookup, arp -a, curl, ssh, telnet <ip> <порт>\nАдрес, маску, шлюз и DNS меняй кнопкой «Адаптер».', 'ipconfig, ipconfig /all, ipconfig /renew, ping, tracert, nslookup, arp -a, curl, ssh, telnet <ip> <port>\nUse the "Adapter" button to change the address, mask, gateway and DNS.');
    if (k === 'ipconfig' || k === 'ip' || k === 'ifconfig') {
      if (/\/flushdns/i.test(line)) { this.flush(); return '\nWindows IP Configuration\n\nSuccessfully flushed the DNS Resolver Cache.'; }
      if (/\/displaydns/i.test(line)) { const C = { ...this.d.hc }; for (const x in pc.cache || {}) C[x] = { a: [pc.cache[x]].flat(), cn: [], ttl: 2714 }; const b = (nm, ty, ttl, len, w, v) => `    Record Name . . . . . : ${nm}\n    Record Type . . . . . : ${ty}\n    Time To Live  . . . . : ${ttl}\n    Data Length . . . . . : ${len}\n    Section . . . . . . . : Answer\n    ${w} : ${v}\n`; return '\nWindows IP Configuration\n' + Object.entries(C).map(([x, e]) => { const last = e.cn[e.cn.length - 1] || x, tt = Math.max(1, e.ttl - 14); return `\n    ${x}\n    ----------------------------------------\n` + [...e.cn.map((c, i) => b(i ? e.cn[i - 1] : x, 5, tt, 8, 'CNAME Record  . . . .', c)), ...e.a.map(a => is6(a) ? b(last, 28, tt, 16, 'AAAA Record . . . . .', a) : b(last, 1, tt, 4, 'A (Host) Record . . .', a))].join('\n\n'); }).join('\n'); }
      if (/\/release6/i.test(line)) { delete this.d.fresh6; if (n.v6) { n.touch(); n.S; } return '\nWindows IP Configuration\n\n' + tr('(адреса IPv6 отданы; ipconfig /renew6 запросит новые)', '(IPv6 addresses released; ipconfig /renew6 will request new ones)'); }
      if (/\/renew6/i.test(line)) { if (!f.up) return 'No operation can be performed on Ethernet while it has its media disconnected.'; if (pc.ip6 || pc.v6 === 'manual' || pc.v6 === 'off') return 'The operation failed as no adapter is in the state permissible for\nthis operation.'; this.d.fresh6 = 1; n.touch(); n.S; if ((n.ras6?.[me] || []).some(r => r.M) && !n.l6[me]?.ip) return 'An error occurred while renewing interface Ethernet : unable to contact your DHCPv6 server. Request has timed out.'; }
      if (/\/release/i.test(line)) { if (!pc.dhcp) return 'The operation failed as no adapter is in the state permissible for\nthis operation.'; if (!f.up) return 'No operation can be performed on Ethernet while it has its media disconnected.'; this.d.rel = 1; n.dirty = 1; n.S; return '\nEthernet adapter Ethernet:\n\n   Default Gateway . . . . . . . . . :\n' + tr('(адрес отдан; ipconfig /renew запросит новый)', '(address released; ipconfig /renew will request a new one)'); }
      if (/renew(?!6)/i.test(line)) { if (!pc.dhcp) return 'The operation failed as no adapter is in the state permissible for\nthis operation.'; n.renew(me); n.S; if (!n.lease[me]) return f.up ? 'An error occurred while renewing interface Ethernet : unable to contact your DHCP server. Request has timed out.' : 'No operation can be performed on Ethernet while it has its media disconnected.'; }
      if (!f.up) return '\nEthernet adapter Ethernet:\n\n   Media State . . . . . . . . . . . : Media disconnected'; const q = n.pcc(me), all = /all/.test(line), g = n.l3[me][0], q6 = n.v6 ? n.pcc6(me) : null, dom = q.dom || q6?.dom || '', pr = all ? '(Preferred)' : '', L6 = n.v6 ? g.v6 || [] : [], nl = '\n' + ' '.repeat(39);
      return '\nEthernet adapter Ethernet:\n\n' + (n.v6 || dom ? `   Connection-specific DNS Suffix  . : ${dom}\n` : '') + (all ? `   Physical Address. . . . . . . . . : ${n.mac(me, 'Ethernet0').replace(/\./g, '').match(/../g).join('-').toUpperCase()}\n   DHCP Enabled. . . . . . . . . . . : ${pc.dhcp ? 'Yes' : 'No'}\n` : '') + [...L6.filter(a => !a.lla && a.how !== 'temp').map(a => `   IPv6 Address. . . . . . . . . . . : ${a.ip}${a.dup ? '(Duplicate)' : pr}\n`), ...L6.filter(a => a.how === 'temp').map(a => `   Temporary IPv6 Address. . . . . . : ${a.ip}${pr}\n`), ...L6.filter(a => a.lla).map(a => `   Link-local IPv6 Address . . . . . : ${a.ip}%5${a.dup ? '(Duplicate)' : pr}\n`)].join('') + ((n.v6 || pc.dhcp) && !g.ip && !g.apipa ? '' : `   ${g.ip ? 'IPv4 Address. . . . . . . . . . . ' : 'Autoconfiguration IPv4 Address. . '}: ${g.ip || g.apipa}\n   Subnet Mask . . . . . . . . . . . : ${g.ip ? l2m(g.len) : '255.255.0.0'}\n`) + `   Default Gateway . . . . . . . . . : ${[...(q6?.gws?.length ? q6.gws : [q6?.gw]).map(x => x && x + (lla(x) ? '%5' : '')), q.gw].filter(Boolean).join(nl)}` + (all ? (q.sip ? `\n   DHCP Server . . . . . . . . . . . : ${n.d[q.srv].t === 'r' && n.l3[me][0].ip ? q.sip : q.sip}` : '') + `\n   DNS Servers . . . . . . . . . . . : ${n.dnsOf(me).join(nl)}` : '');
    }
    if (this.d.tftp && /^(dir|ls|type|cat)$/.test(k)) { const F = this.d.tftp, f = t[1]?.replace(/^.*[\\/]/, ''); if (/^(type|cat)$/.test(k)) return F[f] ?? (this.d.t === 'p' ? 'The system cannot find the file specified.' : `cat: ${f || ''}: No such file or directory`); return tr('Папка TFTP:', 'TFTP folder:') + '\n' + (Object.keys(F).map(x => R(F[x].length, 8) + '  ' + x).join('\n') || tr('пусто', 'empty')); }
    if (k === 'netsh') return this.netsh(t);
    if (k === 'arp') { const m = this.arpT(); if (!m.size) return 'No ARP Entries Found.'; return `\nInterface: ${f.ip} --- 0x5\n  Internet Address      Physical Address      Type\n` + [...m].map(([i, x]) => `  ${P(i, 22)}${P(x.replace(/\./g, '').match(/../g).join('-'), 22)}dynamic`).join('\n'); }
    if (!arg) return ['ping', 'tracert', 'traceroute', 'nslookup', 'curl', 'ssh', 'telnet'].includes(k) ? tr('Нужен адрес или имя, например: ', 'An address or name is required, for example: ') + k + ' 8.8.8.8' : `'${t[0]}' is not recognized as an internal or external command,\noperable program or batch file.`;
    if (k === 'nslookup') {
      const A = t.slice(1).filter(x => x[0] !== '-'), nm = A[0], ty = /^-(?:q|t|ty|typ|type|querytype)=(\w+)$/i.exec(t.find(x => /=/.test(x)) || '')?.[1].toUpperCase(); let sv = A[1]; if (sv && !isIp(sv) && !isIp6(sv)) { sv = n.resolve(me, sv).ip; if (!sv) return `*** Can't find server address for '${A[1]}'`; }
      const { srv, r, nm: qn } = this.look(nm, sv); if (!srv) return '*** Default servers are not available'; const tm = 'DNS request timed out.\n    timeout was 2 seconds.\n'; if (r === undefined) return `${tm}Server:  UnKnown\nAddress:  ${srv}\n\n*** Request to UnKnown timed-out`; const H = `Server:  dns\nAddress:  ${srv}\n\n`, rv = isIp(nm) || isIp6(nm); if (rv) return H + (r?.ptr ? `Name:    ${r.ptr}\nAddress:  ${nm}` : `*** dns can't find ${nm}: Non-existent domain`); if (!r) return H + `*** dns can't find ${nm}: Non-existent domain`;
      const L = [...(ty === 'A' ? [] : r.aaaa), ...(ty === 'AAAA' ? [] : r.a)], c = r.cn; if (ty === 'CNAME') return H + (c.length ? `${qn}\tcanonical name = ${c[0]}` : `${qn}`); return H + `Name:    ${c[c.length - 1] || qn}` + (L.length > 1 ? `\nAddresses:  ${L.join('\n          ')}` : L.length ? `\nAddress:  ${L[0]}` : '') + (c.length ? `\nAliases:  ${[qn, ...c.slice(0, -1)].join('\n          ')}` : '');
    }
    const U = /^(https?:\/\/)?(?:\[[^\]]*\]|[^\/:\[]+)(?::(\d+))?(?:\/|$)/.exec(isIp6(arg) ? '' : arg), hd = t.slice(1).some(x => /^(-\w*[iI]\w*|--include|--head)$/.test(x)), port = k === 'curl' ? +(U?.[2] || (/^https:/.test(arg) ? 443 : 80)) : k === 'ssh' ? 22 : 0; let host = (k === 'telnet' ? t.slice(1).find(x => !/^-[46]$/.test(x)) || arg : arg).replace(/^https?:\/\//, '').replace(/^.*@/, '').replace(/\/.*$/, ''); if (k === 'curl' && !isIp6(host)) host = host.replace(/:\d+$/, ''); host = host.replace(/^\[(.*)\]$/, '$1').replace(/%\w+$/, '');
    if (!['ping', 'tracert', 'traceroute', 'curl', 'ssh', 'telnet'].includes(k)) return `'${t[0]}' is not recognized as an internal or external command,\noperable program or batch file.`;
    const opts = k === 'ping' ? G.NetSim.pingOptions(t.slice(1), true) : {};
    if (opts.error) return opts.error;
    const count = opts.count ?? 4, size = opts.size ?? 32;
    if (/^127\./.test(host)) return k === 'ping' ? `\nPinging ${host} with ${size} bytes of data:\n` + `Reply from ${host}: bytes=${size} time<1ms TTL=128\n`.repeat(count) + `\nPing statistics for ${host}:\n    Packets: Sent = ${count}, Received = ${count}, Lost = 0 (0% loss),` : `${k}: connect to host ${host}: Connection refused`;
    const fam = t.includes('-6') ? 6 : t.includes('-4') ? 4 : 0, r = name(host); this.keep(host, r); if (fam && r.ips) { r.ips = r.ips.filter(x => is6(x) === (fam === 6)); r.ip = r.ips[0]; } if (r.ip && isIp6(host)) host = r.ip; if (/^(ping|trace)/.test(k) && r.ip && is6(r.ip)) return this.winPing6(k, host, r.ip, size, count);
    if (!r.ip) return k === 'curl' ? `curl: (6) Could not resolve host: ${host}` : k === 'ssh' ? `ssh: Could not resolve hostname ${host}: No such host is known.` : `Ping request could not find host ${host}. Please check the name and try again.`;
    if (k === 'ping') {
      const h = `\nPinging ${host === r.ip ? host : `${host} [${r.ip}]`} with ${size} bytes of data:\n`, rep = s => h + (s + '\n').repeat(count) + `\nPing statistics for ${r.ip}:\n    Packets: Sent = ${count}, Received = ${/time=/.test(s) ? count : /Reply/.test(s) ? count : 0}, Lost = ${/Reply/.test(s) ? '0 (0% loss)' : count + ' (100% loss)'},`;
      if (!f.up || !f.ip) return h + 'PING: transmit failed. General failure.\n'.repeat(count); if (/(^|\s)[-\/]f\b/i.test(line) && size > 1472) return rep('Packet needs to be fragmented but DF set.'); n.live = count; const x = n.talk(me, r.ip, { size: /-f/.test(line) ? size + 28 : 60 }); n.live = 0;
      if (x.ok) { const o = rep(`Reply from ${r.ip}: bytes=${size} time=${1 + x.f.hops.length}ms TTL=${n.ttl0(x.f.dev) + 1 - x.f.hops.length}`); if (count < 3 || !x.f.crc && !x.r.crc) return o; let k = 0; return o.replace(/^Reply.*$/gm, l => ++k === 3 ? 'Request timed out.' : l).replace(`Received = ${count}, Lost = 0 (0% loss)`, `Received = ${count-1}, Lost = 1 (${Math.floor(100/count)}% loss)`); } if (x.st === 'rev') return rep('Request timed out.');
      if (x.f.why === 'mtu' && !x.f.mute) return rep('Packet needs to be fragmented but DF set.'); if (x.f.at === me) return x.f.why === 'noroute' && !n.pcc(me).gw ? h + 'PING: transmit failed. General failure.\n'.repeat(count) : rep(`Reply from ${f.ip}: Destination host unreachable.`); if (n.says(x.f)) return rep(`Reply from ${x.f.hops[x.f.hops.length - 1]}: Destination ${x.f.why === 'acl' ? 'net' : 'host'} unreachable.`); if (x.f.why === 'loop') { const e = n.fwd(me, { dst: r.ip, proto: 'icmp', size: 60, ttl: 128 }); if (e.why === 'ttl') return rep(`Reply from ${e.hops[e.hops.length - 1]}: TTL expired in transit.`); } return rep('Request timed out.');
    }
    if (/^trace/.test(k)) { if (f.up && f.ip && !n.look(me, r.ip) && n.pcc(me).gw) return `\nTracing route to ${r.ip} over a maximum of 30 hops\n\n  1  ${f.ip}  reports: Destination host unreachable.`; if (!f.up || !f.ip || !n.look(me, r.ip)) return `\nTracing route to ${r.ip} over a maximum of 30 hops\n\n  1  General failure.`; return `\nTracing route to ${r.ip} over a maximum of 30 hops\n\n` + this.hops(r.ip).map((h, i) => R(i + 1, 3) + (h.u ? `  ${h.u}  reports: Destination host unreachable.` : h.ip ? `    ${i + 1} ms    ${i + 1} ms    ${i + 1} ms  ${h.ip}` : '     *        *        *     Request timed out.')).join('\n'); }
    const p = k === 'telnet' ? +(t.filter(x => !/^-/.test(x))[2] || 23) : port; let x; for (const ip of r.ips) { n.live = 1; const y = k === 'curl' ? n.web(me, ip, p) : n.talk(me, ip, { proto: 'tcp', port: p }); n.live = 0; if (y.ok || !x) { x = y; r.ip = ip; } if (y.ok) break; }
    const H1 = hd ? 'HTTP/1.1 200 OK\nContent-Type: text/html\n\n' : '', hdOnly = t.slice(1).some(x => /^(-\w*I\w*|--head)$/.test(x));
    if (k === 'curl') return x.ok && (x.f.slow || x.r.slow) ? H1 + '  % Total    Time Total   Average Speed\n100 48.2M    0:04:07      199k\n' + tr('страница загрузилась, но ползла четыре минуты', 'the page loaded, but it crawled for four minutes') : x.ok ? hdOnly ? H1.trimEnd() : H1 + '<html>...' + tr('страница загрузилась полностью', 'the page loaded completely') + '...</html>' : x.f?.at === me && x.st !== 'refused' && x.f.why === 'noroute' ? `curl: (7) Failed to connect to ${host} port ${p} after 0 ms: Couldn't connect to server` : x.st === 'big' ? `* Connected to ${host} (${r.ip}) port ${p}\n* TLS handshake, Client hello (1)\n... ${tr('соединение установлено, но данные не приходят', 'connection established, but no data is arriving')}\ncurl: (28) Operation timed out after 30000 ms with 0 bytes received` : x.st === 'refused' ? `curl: (7) Failed to connect to ${host} port ${p}: Connection refused` : `curl: (28) Failed to connect to ${host} port ${p}: Timed out`;
    const go2 = x.ok && (p === 22 || p === 23) && k !== 'curl' && this.into(x, /([^\s@]+)@/.exec(line)?.[1] || (k === 'ssh' ? 'user' : ''), p, r.ip); if (typeof go2 === 'string') return go2;
    return x.ok ? (k === 'ssh' ? n.d[x.f.dev].pc ? tr('Вход выполнен. Чинить на этой машине нечего, поэтому сессия сразу закрылась.', 'Logged in. There is nothing to repair on this machine, so the session closed right away.') : tr('Порт открыт, устройство спрашивает пароль.', 'The port is open, the device asks for a password.') : `Connected to ${r.ip}.`) : x.st === 'refused' ? `${k}: connect to host ${r.ip} port ${p}: Connection refused` : `${k}: connect to host ${r.ip} port ${p}: Connection timed out`;
  }
}
const WIN = ['ipconfig /displaydns', 'ipconfig /renew6', 'ipconfig /release6', 'ping -6 <w>', 'ping -4 <w>', 'tracert -6 <w>', 'nslookup -type=aaaa <w>', 'curl -6 <w>', 'netsh interface ipv6 show addresses|neighbors|route', 'netsh interface ipv6 set address Ethernet <w>', 'netsh interface ipv6 add route ::/0 Ethernet <w>', 'netsh interface ipv6 add dnsservers Ethernet <w>', 'ipconfig', 'ipconfig /all', 'ipconfig /renew', 'ping <w>', 'tracert <w>', 'nslookup <w>', 'nslookup <w> <w>', 'ipconfig /release', 'ipconfig /flushdns', 'ping -f -l <n> <w>', 'arp -a', 'curl <w>', 'ssh <w>', 'telnet <w> <n>'];

/* ---- show: ключ «running-config», параметры заменены на # ---- */
/* Порт без channel-group напротив агрегата: линк физически поднят, хотя та сторона держит его в suspended */
const poUp = (n, me, i) => { const m = n.d[me].ports.filter(p => n.cg(me, p)?.g === i.slice(12) && n.up(me, p)); return m.length ? m : null; };
const lone = (n, me, i) => n.up(me, i) || n.chan(me, i) === 's' && !n.cg(me, i) && n.raw(me, i);
const V = {};
const def = (k, f) => k.split(',').forEach(x => V[x.trim()] = f);
const hideVtp = (n, me, t0) => hideV(n, me, t0.replace(/^snmp-server user .*\n/gm, '')), hideV = (n, me, t) => /^(tr|of)/.test(n.vtp(me).mode) ? t : t.replace(/^vtp .*\n/gm, '');
def('running-config', function (n, me) { const t = hideVtp(n, me, this.text()); return `Building configuration...\n\nCurrent configuration : ${t.length} bytes\n!\n` + t; });
def('startup-config', function (n, me) { const t = hideVtp(n, me, this.start || ''); return !t || t === BLANK ? 'startup-config is not present' : `Using ${t.length} out of 65536 bytes\n!\n` + t; });
def('boot', function (n, me, d) { return n.sw(me) ? `BOOT path-list      : flash:/${d.t === 'm' ? 'c3560e-universalk9-mz.150-2.SE11.bin' : 'c2960-lanbasek9-mz.150-2.SE11.bin'}\nConfig file         : flash:/config.text\nPrivate Config file : flash:/private-config.text\nEnable Break        : no\nManual Boot         : no` : 'BOOT variable =\nCONFIG_FILE variable =\nConfiguration register is 0x2102'; });
def('reload', function (n, me, d) { return d.rl ? `Reload scheduled in ${d.rl} minutes by console\nReload reason: Reload Command` : 'No reload is scheduled.'; });
def('flash:', function () { return this.dir(); });
def('running-config interface#', function (n, me, d, i) { const s = n.isec(me, i); return s ? `!\ninterface ${i}\n` + s.l.map(l => ' ' + l).join('\n') + '\nend' : '% Interface not found'; });
def('history', function () { return this.hist.map(h => '  ' + h).join('\n'); });
def('users', function (n, me, d) {
  const b = d.t === 'r' ? 2 : 1, row = (own, no, l, u, loc) => `${own ? '*' : ' '}${R(no, 3)} ${P(l, 10)}${P(u, 11)}${P('idle', 21)}00:00:00${loc ? '   ' + loc : ''}`;
  return '    Line       User       Host(s)              Idle       Location\n' + [...(this.via ? [] : [row(1, 0, 'con 0', 'admin')]), ...sesOf(n, me).map(c => row(c === this, b + c.via.line, 'vty ' + c.via.line, c.via.user || '', c.via.src))].join('\n') + '\n\n  Interface    User               Mode         Idle     Peer Address';
});
def('ssh', function (n, me) {
  const L = [...sesOf(n, me).map(c => [c, 'IN ']), ...sesOf(n).filter(c => c.via.parent.n === me).map(c => [c, 'OUT'])].filter(([c]) => c.via.ssh); return (L.length ? 'Connection Version Mode Encryption  Hmac           State                 Username\n' + L.map(([c, m]) => P(m[0] === 'I' ? c.via.line : 0, 11) + `2.0     ${m}  aes128-ctr  hmac-sha2-256  Session started       ` + c.via.user).join('\n') : '%No SSHv2 server connections running.') + '\n%No SSHv1 server connections running.';
});
/* модель для таблички: у техники из магазина своя, остальным подбираем по портам */
const pidOf = (n, me) => { const d = n.d[me], q = n.b.dev[me].poe; return d.model ? d.model + (d.t === 'r' ? '/K9' : '') : d.t === 'r' ? 'CISCO2911/K9' : d.t === 'm' ? 'WS-C3560X-24T-S' : d.ports.some(p => /^Fast/.test(p)) ? q ? 'WS-C2960-24PC-L' : 'WS-C2960-24TT-L' : q ? 'WS-C2960L-8PS-LL' : 'WS-C2960G-24TC-L'; }, snOf = d => 'FCW24' + (30 + d.idx) + 'A0' + d.idx + 'K';
def('version', function (n, me, d) {
  const r = d.t === 'r', sim = tr(' (учебный симулятор)', ' (training simulator)'), id = pidOf(n, me), cnt = re => d.ports.filter(p => re.test(p)).length, F = cnt(/^Fast/), g = cnt(/^Gig/), V1 = n.secs(me, /^interface Vlan/).length, up = d.upt || (d.model ? '3 hours, 12 minutes' : bare(n.b.dev[me].cfg || '') ? '12 minutes' : '41 weeks, 2 days');
  const os = d.model ? r ? 'Cisco IOS XE Software, Version 16.09.06' : 'Cisco IOS Software, C1000 Software (C1000-UNIVERSALK9-M), Version 15.2(7)E' : r ? 'Cisco IOS Software, C2900 Software (C2900-UNIVERSALK9-M), Version 15.2(4)M11, RELEASE SOFTWARE (fc2)' : d.t === 'm' ? 'Cisco IOS Software, C3560E Software (C3560E-UNIVERSALK9-M), Version 15.0(2)SE11, RELEASE SOFTWARE (fc3)' : 'Cisco IOS Software, C2960 Software (C2960-LANBASEK9-M), Version 15.0(2)SE11, RELEASE SOFTWARE (fc3)';
  return `${os}${sim}\n\n${this.host} uptime is ${up}\nSystem returned to ROM by ${d.upt === '1 minute' ? 'reload' : 'power-on'}\n\ncisco ${id} processor with ${r ? 491520 : 131072}K bytes of memory.\nProcessor board ID ${snOf(d)}\n${[V1 && `${V1} Virtual Ethernet interface${V1 > 1 ? 's' : ''}`, F && `${F} FastEthernet interface${F > 1 ? 's' : ''}`, g && `${g} Gigabit Ethernet interface${g > 1 ? 's' : ''}`].filter(Boolean).join('\n')}\n${r ? '' : `\nBase ethernet MAC Address       : ${n.mac(me, '').replace(/\./g, '').match(/../g).join(':').toUpperCase()}\nModel number                    : ${id}\nSystem serial number            : ${snOf(d)}\n`}\nConfiguration register is ${r ? '0x2102' : '0xF'}`;
});
def('ip ssh', function (n, me, d) { return d.rsa ? 'SSH Enabled - version 2.0\nAuthentication timeout: 120 secs; Authentication retries: 3' : 'SSH Disabled - version 1.99\n%Please create RSA keys (of at least 768 bits size) to enable SSH v2.'; });
def('ip interface brief', function (n, me, d, x, l3) {
  const o = ['Interface                  IP-Address      OK? Method Status                Protocol'], done = new Set(), row = (i, ip, s, p) => { done.add(i); o.push(P(i, 27) + P(ip || 'unassigned', 16) + 'YES ' + P(ip ? 'NVRAM' : 'unset', 7) + P(s, 22) + p); };
  const all = [...new Set([...d.ports, ...l3.map(f => f.n)])].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  for (const i of all) { const f = l3.find(f => f.n === i), sh = n.shut(me, i), ph = d.ports.includes(i), po = /^Port-/.test(i), u = po ? d.ports.some(p => n.cg(me, p)?.g === i.slice(12) && n.up(me, p)) : ph ? lone(n, me, i) : f.up; row(i, f && f.ip, sh ? 'administratively down' : /^(Tun|Vlan)/.test(i) || u ? (/^Vlan/.test(i) && !u ? 'down' : 'up') : 'down', u ? 'up' : 'down'); }
  return o.join('\n');
});
/* чем занят порт: медь на корпусе, модуль или пустой слот под оптику */
const mtype = (n, me, i) => OPT[n.sfp(me, i)]?.n || (n.fib(me, i) ? 'Not Present' : /^Fast/.test(i) ? '10/100BaseTX' : '10/100/1000BaseTX');
const ifShow = function (n, me, d, i, l3) {
  const f = l3.find(f => f.n === i), ph = d.ports.includes(i); if (!f && !ph) return '% Invalid interface'; const sh = n.shut(me, i), er = n.err(me, i), po = /^Port-/.test(i) && poUp(n, me, i), u = ph ? lone(n, me, i) : /^Port-/.test(i) ? !!po : f.up, par = i.split('.')[0], su = ph && !sh && !er && !u && n.raw(me, i) && n.chan(me, i) === 's';
  const o = [`${i} is ${sh ? 'administratively down' : er ? 'down' : /^(Tun|Loop)/.test(i) || u || su ? 'up' : 'down'}, line protocol is ${ph && u && n.sw(me) && n.spanTo(me, i) ? 'down (monitoring)' : u ? 'up' + (ph && n.sw(me) ? ' (connected)' : '') : 'down' + (su ? ' (suspended)' : er ? ' (err-disabled)' : ph && n.sw(me) && !sh ? ' (notconnect)' : '')}`];
  const ds = n.L(n.isec(me, i), /^description (.+)/); if (ds) o.push('  Description: ' + ds[1]); if (!/^(Tun|Loop)/.test(i)) o.push(`  Hardware is ${/^Vlan/.test(i) ? 'EtherSVI' : 'Gigabit Ethernet'}, address is ${n.mac(me, par)}`); if (f && f.ip) o.push(`  Internet address is ${f.ip}/${f.len}`);
  o.push(`  MTU ${f?.mtu || 1500} bytes, BW ${n.L(n.isec(me, i), /^bandwidth (\d+)/)?.[1] || (/^Fast/.test(i) ? 100000 : /^Tun/.test(i) ? 100 : (ph && u ? n.speed(me, i) * 1000 : 1000000) * (po ? po.length : 1))} Kbit/sec, reliability 255/255, txload ${n.dupBad(me, i) ? 88 : 3}/255, rxload 2/255`);
  if (po) o.push(`  Members in this channel: ${po.map(shIf).join(' ')}`);
  if (f?.kind === 'sub') o.push(`  Encapsulation 802.1Q Virtual LAN, Vlan ID  ${f.vlan}.`);
  if (f?.kind === 'tun') o.push(`  Encapsulation TUNNEL, loopback not set\n  Tunnel source ${n.tsrc(f) || tr('не определён', 'not set')}${f.tsrc && !isIp(f.tsrc) ? ` (${f.tsrc})` : ''}, destination ${f.tdst || 'UNKNOWN'}\n  Tunnel protocol/transport ${f.vti ? 'IPSEC/IP' : 'GRE/IP'}${f.key ? `\n    Key ${f.key}` : '\n    Key disabled'}\n  Tunnel transport MTU ${f.ipmtu} bytes${f.prof ? `\n  Tunnel protection via IPSec (profile "${f.prof}")` : ''}`);
  if (ph) { const db = n.dupBad(me, i), du = n.dup(me, i); o.push(`  ${u ? (du === 'half' ? 'Half' : 'Full') + '-duplex, ' + n.speed(me, i) + 'Mb/s' : 'Auto-duplex, Auto-speed'}, ${n.fib(me, i) || n.sfp(me, i) ? 'link type is auto, ' : ''}media type is ${mtype(n, me, i)}`); o.push(`     ${db && du === 'full' || n.crc(me, i) ? '4817 input errors, 4817 CRC, 212 frame' : '0 input errors, 0 CRC, 0 frame'}, 0 overrun, 0 ignored\n     ${db && du === 'half' ? '3920 output errors, 11873 collisions, 0 interface resets\n     0 babbles, 3920 late collision, 0 deferred' : '0 output errors, 0 collisions, 0 interface resets\n     0 babbles, 0 late collision, 0 deferred'}`); }
  return o.join('\n');
};
def('interfaces#', ifShow);
def('interfaces', function (n, me, d, x, l3) { return [...new Set([...d.ports, ...l3.map(f => f.n)])].sort().map(i => ifShow.call(this, n, me, d, i, l3)).join('\n'); });
def('ip interface#', function (n, me, d, i, l3) { const f = l3.find(f => f.n === i); if (!f) return '% Invalid interface'; return `${i} is ${f.adm === false ? 'administratively down' : 'up'}, line protocol is ${f.up ? 'up' : 'down'}\n` + (f.ip ? `  Internet address is ${f.ip}/${f.len}\n  Broadcast address is 255.255.255.255\n  MTU is ${f.ipmtu || f.mtu} bytes\n  Helper address is ${n.L(f.s, /^ip helper-address (\S+)/)?.[1] || 'not set'}\n  Outgoing access list is ${f.out || 'not set'}\n  Inbound  access list is ${f.in || 'not set'}` : '  Internet protocol processing disabled'); });
def('interfaces description', function (n, me, d, x, l3) { return 'Interface                      Status         Protocol Description\n' + [...new Set([...d.ports, ...l3.map(f => f.n)])].sort().map(i => P(shIf(i), 31) + P(n.shut(me, i) ? 'admin down' : (d.ports.includes(i) ? n.up(me, i) : /^Port-/.test(i) ? poUp(n, me, i) : n.iface(me, i).up) ? 'up' : 'down', 15) + P((d.ports.includes(i) ? n.up(me, i) : /^Port-/.test(i) ? poUp(n, me, i) : n.iface(me, i).up) ? 'up' : 'down', 9) + (n.L(n.isec(me, i), /^description (.+)/)?.[1] || '')).join('\n'); });
const NOSW = () => tr('% Invalid input: команда есть только на коммутаторе', '% Invalid input: the command exists only on a switch');
def('interfaces status', function (n, me, d) { if (!n.sw(me)) return NOSW(); return 'Port      Name               Status       Vlan       Duplex  Speed  Type\n' + d.ports.map(i => { const u = lone(n, me, i); return P(shIf(i), 10) + P((n.L(n.isec(me, i), /^description (.+)/)?.[1] || '').slice(0, 18), 19) + P(n.spanTo(me, i) && u ? 'monitoring' : this.stat(i), 13) + P(!n.isSwp(me, i) ? 'routed' : n.mode(me, i) === 'trunk' && u ? 'trunk' : n.avl(me, i), 11) + P(u ? (n.L(n.isec(me, i), /^duplex (full|half)/) ? '' : 'a-') + n.dup(me, i) : 'auto', 8) + P(u ? (n.spd(me, i) ? '' : 'a-') + n.speed(me, i) : 'auto', 7) + mtype(n, me, i); }).join('\n'); });
def('interfaces status err-disabled', function (n, me, d) { if (!n.sw(me)) return NOSW(); const e = d.ports.filter(i => n.err(me, i)); return 'Port      Name               Status       Reason               Err-disabled Vlans\n' + e.map(i => P(shIf(i), 10) + P((n.L(n.isec(me, i), /^description (.+)/)?.[1] || '').slice(0, 18), 19) + P('err-disabled', 13) + n.err(me, i)).join('\n'); });
const trunks = (n, me, d) => { const o = [], s = new Set(); for (const i of d.ports) if (n.isSwp(me, i) && n.up(me, i) && n.mode(me, i) === 'trunk') { const nm = n.poName(me, i); if (!s.has(nm)) { s.add(nm); o.push([nm, i]); } } return o; };
def('interfaces trunk', function (n, me, d) {
  if (!n.sw(me)) return NOSW(); const T = trunks(n, me, d); if (!T.length) return ''; const ex = [1, ...n.secs(me, /^vlan \d/).map(s => +s.h.slice(5))]; const al = i => n.allowed(me, i);
  const pvid = i => { const p = n.peer[me + '|' + i], a = n.nat1(me, i), b = p && n.isSwp(p.d, p.i) && n.mode(p.d, p.i) === 'trunk' ? n.nat1(p.d, p.i) : a; return a === b ? [] : [a, b]; }; /* при разном native STP блокирует оба VLAN */
  const act = i => vstr(new Set(ex.filter(v => !al(i) || al(i).has(v)))); const fwd = (nm, i) => vstr(new Set(ex.filter(v => (!al(i) || al(i).has(v)) && !pvid(i).includes(v) && n.stp(v, me).E.find(e => e.n === me && e.i === nm)?.st === 'FWD')));
  return 'Port        Mode             Encapsulation  Status        Native vlan\n' + T.map(([a, i]) => P(shIf(a), 12) + P(n.adm(me, i).startsWith('dyn') ? n.adm(me, i).split(' ')[1] : 'on', 17) + P('802.1q', 15) + P('trunking', 14) + n.nat1(me, i)).join('\n') + '\n\nPort        Vlans allowed on trunk\n' + T.map(([a, i]) => P(shIf(a), 12) + (al(i) ? vstr(al(i)) : '1-4094')).join('\n') + '\n\nPort        Vlans allowed and active in management domain\n' + T.map(([a, i]) => P(shIf(a), 12) + act(i)).join('\n') + '\n\nPort        Vlans in spanning tree forwarding state and not pruned\n' + T.map(([a, i]) => P(shIf(a), 12) + fwd(a, i)).join('\n');
});
def('interfaces# switchport', function (n, me, d) { return ''; });
V['interfaces# switchport'] = function (n, me) {
  const i = this._if; if (!n.isSwp(me, i)) return `Name: ${shIf(i)}\nSwitchport: Disabled`; const al = n.allowed(me, i), a = n.adm(me, i), po = /^Port/.test(i), m = po ? this.d.ports.find(p => n.poName(me, p) === i && n.up(me, p)) : i, up = m && n.up(me, m), tk = up && n.mode(me, m) === 'trunk', c = !po && n.chan(me, i) === 'P' && n.cg(me, i), vo = n.voice(me, i), nm = v => v === 1 ? 'default' : n.L(n.sec(me, 'vlan ' + v), /^name (.+)/)?.[1] || 'Inactive', pv = v => `${v} (${nm(v)})`;
  return `Name: ${shIf(i)}\nSwitchport: Enabled\nAdministrative Mode: ${a === 'access' ? 'static access' : a}\nOperational Mode: ${!up ? 'down' : tk ? 'trunk' : 'static access'}${c ? ` (member of bundle Po${c.g})` : ''}\nAdministrative Trunking Encapsulation: dot1q\n${up ? `Operational Trunking Encapsulation: ${tk ? 'dot1q' : 'native'}\n` : ''}Negotiation of Trunking: ${a === 'access' || n.L(n.pcfg(me, i), /^switchport nonegotiate$/) ? 'Off' : 'On'}\nAccess Mode VLAN: ${pv(n.avl(me, i))}\nTrunking Native Mode VLAN: ${pv(n.nat1(me, i))}\nAdministrative Native VLAN tagging: enabled\nVoice VLAN: ${vo ? pv(vo) : 'none'}\nTrunking VLANs Enabled: ${al ? vstr(al) : 'ALL'}\nPruning VLANs Enabled: 2-1001\nCapture Mode Disabled\nCapture VLANs Allowed: ALL`;
};
def('vlan brief, vlan', function (n, me, d) { if (!n.sw(me)) return NOSW(); const L = [[1, 'default'], ...n.secs(me, /^vlan \d/).filter(s => !reservedVlan(+s.h.slice(5))).map(s => [+s.h.slice(5), n.L(s, /^name (.+)/)?.[1] || ''])].sort((a, b) => a[0] - b[0]); return 'VLAN Name                             Status    Ports\n---- -------------------------------- --------- -------------------------------\n' + L.map(([v, nm]) => { const p = d.ports.filter(i => n.isSwp(me, i) && n.poName(me, i) === i && !(n.up(me, i) && n.mode(me, i) === 'trunk') && n.adm(me, i) !== 'trunk' && (n.avl(me, i) === v || n.voice(me, i) === v)).map(shIf); const rows = []; for (let k = 0; k < Math.max(1, p.length); k += 4) rows.push(p.slice(k, k + 4).join(', ')); return P(v, 5) + P(nm, 33) + (n.hasV(me, v) ? 'active    ' : 'act/lshut ') + rows.join('\n' + ' '.repeat(48)); }).concat(['fddi-default', 'token-ring-default', 'fddinet-default', 'trnet-default'].map((x, i) => P(1002 + i, 5) + P(x, 33) + 'act/unsup')).join('\n'); });
def('mac address-table', function (n, me, d) {
  if (!n.sw(me)) return NOSW(); const cw = G.CAP?.live(n), o = new Map(), sc = {}, blk = (s, i, v) => n.sw(s) && (sc[v + s] ||= n.stp(v, s)).E.some(e => e.n === s && e.st !== 'FWD' && e.i === n.poName(s, i)); for (const x in n.d) if (x !== me) for (const f of n.l3[x]) if (f.up && f.kind !== 'tun' && f.kind !== 'loop') {
    const mc = n.mac(f.dev, f.par || f.n); const seen = new Set(), q = []; const rx = (s, i, tag, first) => { if (!n.isSwp(s, i)) return; const v = n.vlanIn(s, i, tag); if (!v || seen.has(s) || blk(s, i, v)) return; seen.add(s); if (s === me) { if (!cw || cw.knows(me, v, mc, !n.d[x].pc)) o.set(v + mc, [v, mc, shIf(n.poName(s, i))]); return; } q.push([s, v, i]); };
    const tx = (s, i, tag) => { if (n.up(s, i) && !n.sus(s, i) && !n.psDrop(s, i)) { const p = n.peer[s + '|' + i]; if (n.hears(s, i) && !n.psDrop(p.d, p.i, n.d[s].pc ? s : undefined)) rx(p.d, p.i, tag); } }; const aw = n.d[x].wifi && n.air?.[x]; if (aw) { if (aw.local) { if (n.peer[aw.ap + '|Ethernet0']) tx(aw.ap, 'Ethernet0', aw.tag); } else if (aw.vlan > 0) q.push([aw.wlc, aw.vlan, null]); } else if (f.kind === 'svi') q.push([x, f.vlan, null]); else tx(x, f.par || f.n, f.kind === 'sub' && !f.natv ? f.vlan : null);
    while (q.length) { const [s, v, fr] = q.shift(); seen.add(s); for (const i of n.swPorts(s)) if (i !== fr && !blk(s, i, v)) { const t = n.tagOut(s, i, v); if (t !== undefined) tx(s, i, t); } }
  } return '          Mac Address Table\n-------------------------------------------\n\nVlan    Mac Address       Type        Ports\n----    -----------       --------    -----\n' + [...o.values()].sort((a, b) => a[0] - b[0]).map(r => R(r[0], 4) + '    ' + r[1] + '    DYNAMIC     ' + r[2]).join('\n') + '\nTotal Mac Addresses for this criterion: ' + o.size;
});
def('arp, ip arp', function (n, me, d, x, l3) { const o = ['Protocol  Address          Age (min)  Hardware Addr   Type   Interface'], s = new Set(); for (const f of l3) if (f.ip && f.up && f.kind !== 'loop' && f.kind !== 'tun') { o.push('Internet  ' + P(f.ip, 17) + R('-', 9) + '  ' + n.mac(me, f.par || f.n) + '  ARPA   ' + f.n); for (const { f: g } of n.bcast(f).slice().sort((a, b) => !!n.d[b.f.dev].pc?.arp - !!n.d[a.f.dev].pc?.arp || !!n.d[b.f.dev].pc - !!n.d[a.f.dev].pc)) if (g.ip && g.ip !== f.ip && inNet(ip2n(g.ip), ip2n(f.ip), f.len) && !s.has(g.ip)) { s.add(g.ip); o.push('Internet  ' + P(g.ip, 17) + R(n.d[g.dev].idx * 3, 9) + '  ' + n.mac(g.dev, g.par || g.n) + '  ARPA   ' + f.n); } } return o.join('\n'); });
const CODES = `Codes: L - local, C - connected, S - static, R - RIP, M - mobile, B - BGP
       D - EIGRP, EX - EIGRP external, O - OSPF, IA - OSPF inter area
       N1 - OSPF NSSA external type 1, N2 - OSPF NSSA external type 2
       E1 - OSPF external type 1, E2 - OSPF external type 2
       i - IS-IS, su - IS-IS summary, L1 - IS-IS level-1, L2 - IS-IS level-2
       ia - IS-IS inter area, * - candidate default, U - per-user static route
       o - ODR, P - periodic downloaded static route, H - NHRP, l - LISP
       + - replicated route, % - next hop override`;
const via = e => e.src === 'C' || e.src[0] === 'S' && !e.gw ? `is directly connected, ${e.ifn}` : `[${e.ad}/${e.m}] via ${e.nh || e.gw}${/^B/.test(e.src) ? ', 02:14:33' : /^S/.test(e.src) ? e.both ? ', ' + e.ifn : '' : `, 02:14:33, ${e.ifn}`}`, viaS = via;
const same_ = (a, b) => a.p === b.p && a.len === b.len, isDef = e => !e.len ? { ...e, src: e.src === 'S' ? 'S*' : e.src } : e;
/* таблица как в IOS 15: сети сгруппированы по классам, у подсетей есть общая строка */
function rtab(n, me, keep) {
  const all = []; for (const e of n.rib[me].slice().sort((a, b) => a.p - b.p || a.len - b.len)) { all.push(isDef(e)); if (e.src === 'C' && e.len < 32) { const f = n.iface(me, e.ifn); all.push({ p: ip2n(f.ip), len: 32, src: 'L', ifn: e.ifn }); } } all.sort((a, b) => a.p - b.p || a.len - b.len);
  const cl = p => { const a = Math.floor(p / 2 ** 24); return a < 128 ? 8 : a < 192 ? 16 : a < 224 ? 24 : 32; }, L = all.filter(e => !keep || keep(e)), G1 = new Map(), o = []; for (const e of L) { const c = cl(e.p), k = e.len < c ? 'x' + e.p + '/' + e.len : base(e.p, c); (G1.get(k) || G1.set(k, []).get(k)).push(e); }
  for (const [k, E] of G1) {
    const c = typeof k === 'number' ? cl(k) : 0, U = E.filter((e, i) => !i || !same_(e, E[i - 1])), M = new Set(U.map(e => e.len)), sub = c && U.some(e => e.len > c);
    if (sub) o.push(`      ${n2ip(k)}/${M.size === 1 ? U[0].len : c} is ${M.size === 1 ? `subnetted, ${U.length} subnets` : `variably subnetted, ${U.length} subnets, ${M.size} masks`}`);
    E.forEach((e, i) => { const h = `${P(e.src, sub ? 9 : 6)}${n2ip(e.p)}/${e.len} `; o.push((i && same_(e, E[i - 1]) ? ' '.repeat(h.length) : h) + (e.src === 'L' ? `is directly connected, ${e.ifn}` : viaS(e))); });
  } return o;
}
const rhead = (n, me) => { const df = n.rib[me].find(e => !e.len); return `${CODES}\n\nGateway of last resort is ${df ? `${df.nh || df.gw || '0.0.0.0'} to network 0.0.0.0` : 'not set'}\n\n`; };
const noRt = (n, me) => { const g = n.gl(me, /^ip default-gateway (\S+)/); return `Default gateway is ${g ? g[1] : 'not set'}\n\nHost               Gateway           Last Use    Total Uses  Interface\nICMP redirect cache is empty`; };
def('ip route', function (n, me) { return n.routes(me) ? rhead(n, me) + rtab(n, me).join('\n') : noRt(n, me); });
const OT = { O: 'intra area', 'O IA': 'inter area', OI: 'inter area', 'O E1': 'extern 1', 'O E2': 'extern 2', 'O*E1': 'extern 1', 'O*E2': 'extern 2', OE1: 'extern 1', OE2: 'extern 2' };
const KN = (n, me, e) => ({ C: 'connected', S: 'static', O: 'ospf ' + (e.pid || pid(n, me)), B: 'bgp ' + (n.bas?.[me] || '') })[e.src[0]];
def('ip route#', function (n, me, d, ip) {
  const e = n.lpm(n.rib[me], ip), own = n.l3[me].find(f => f.up && f.ip === ip && f.len < 32); if (own) return `Routing entry for ${ip}/32\n  Known via "connected", distance 0, metric 0 (connected)\n  Routing Descriptor Blocks:\n  * directly connected, via ${own.n}\n      Route metric is 0, traffic share count is 1`;
  if (!e) return '% Network not in table'; if (!e.len && ip !== '0.0.0.0') return `% Network not in table\n(${tr('маршрут по умолчанию', 'default route')}: ${`${isDef(e).src} 0.0.0.0/0 ${viaS(e)}`})`; const E = n.rib[me].filter(x => same_(x, e)), t = OT[e.src], x1 = E[0];
  return `Routing entry for ${n2ip(e.p)}/${e.len}${!e.len ? ', supernet' : ''}\n  Known via "${KN(n, me, e)}", distance ${e.ad}, metric ${e.m}${e.src === 'C' || e.src === 'S' && !e.gw ? ' (connected' + (e.src === 'C' ? ', via interface' : '') + ')' : ''}${!e.len ? ', candidate default path' : ''}${t ? (/^e/.test(t) ? `\n  Tag 1, type ${t}` : `, type ${t}`) + (e.fm !== undefined && /2$/.test(t) ? `, forward metric ${e.fm}` : '') : ''}` + (t ? `\n  Last update from ${x1.gw} on ${x1.ifn}, 02:14:33 ago` : '') + '\n  Routing Descriptor Blocks:\n' + E.map((x, i) => `  ${i ? ' ' : '*'} ${!x.gw ? 'directly connected, via ' + x.ifn : t ? `${x.gw}, from ${x.from}, 02:14:33 ago, via ${x.ifn}` : x.src[0] === 'B' ? `${x.nh}, from ${x.nh}, 02:14:33 ago` : (x.both ? `${x.gw}, via ${x.ifn}` : x.nh)}\n      Route metric is ${x.m}, traffic share count is 1`).join('\n');
});
def('ip route summary', function (n, me) {
  const U = n.rib[me], cl = p => { const a = Math.floor(p / 2 ** 24); return a < 128 ? 8 : a < 192 ? 16 : 24; }, T = [0, 0], row = (nm, L, x = '') => { const s = L.filter(e => e.len > cl(e.p)).length, a = L.length - s; T[0] += a; T[1] += s; return P(nm, 16) + P(a, 12) + P(s, 12) + P(0, 12) + P(L.length * 60, 12) + L.length * 172 + x; }, C = U.filter(e => e.src === 'C'), con = [...C, ...C.filter(e => e.len < 32).map(e => ({ p: e.p, len: 32 }))], O = U.filter(e => e.src[0] === 'O'), k = re => O.filter(e => re.test(e.src)).length;
  const o = ['IP routing table name is default (0x0)', 'IP routing table maximum-paths is 32', 'Route Source    Networks    Subnets     Replicates  Overhead    Memory (bytes)', row('connected', con), row('static', U.filter(e => e.src === 'S'))]; for (const p of uniq(O.map(e => e.pid || pid(n, me))).concat(O.length ? [] : n.oprocs(me).slice(0, 1).map(s => s.h.split(' ')[2]))) { const OP = O.filter(e => (e.pid || pid(n, me)) === p), kp = re => OP.filter(e => re.test(e.src)).length; o.push(row('ospf ' + p, OP, `\n  Intra-area: ${kp(/^O$/)} Inter-area: ${kp(/IA/)} External-1: ${kp(/E1/)} External-2: ${kp(/E2/)}\n  NSSA External-1: 0 NSSA External-2: 0`)); } if (n.bas?.[me]) o.push(row('bgp ' + n.bas[me], U.filter(e => e.src[0] === 'B'))); o.push(P('Total', 16) + P(T[0], 12) + P(T[1], 12) + P(0, 12) + P((T[0] + T[1]) * 60, 12) + (T[0] + T[1]) * 172); return o.join('\n');
});
const AN = x => x > 65535 ? n2ip(x) : '' + x, uniq = L => [...new Set(L)], asbr = s => s && s.l.some(l => /^(redistribute|default-information)/.test(l));
def('ip protocols', function (n, me) {
  const b = n.bsec(me), o = []; for (const s of n.oprocs(me)) { const p = s.h.split(' ')[2], X = n.oifs[me].filter(x => x.proc === s), rd = s.l.filter(l => /^redistribute/.test(l)), nr = uniq(X.map(x => x.area)).length, ex = uniq(X.filter(x => x.exp).map(x => x.area)); o.push(`Routing Protocol is "ospf ${p}"\n  Outgoing update filter list for all interfaces is not set\n  Incoming update filter list for all interfaces is not set\n  Router ID ${n.rid(me, 4, s)}\n` + (asbr(s) ? '  It is an autonomous system boundary router\n' : '') + (rd.length ? '  Redistributing External Routes from,\n' + rd.map(l => `    ${l.split(' ')[1]}${/ subnets/.test(l) ? ', includes subnets in redistribution' : ''}\n`).join('') : '') + `  Number of areas in this router is ${nr}. ${nr} normal 0 stub 0 nssa\n  Maximum path: ${n.L(s, /^maximum-paths (\d+)/)?.[1] || 4}\n  Routing for Networks:\n` + s.l.filter(l => /^network/.test(l)).map(l => '    ' + l.slice(8) + '\n').join('') + ex.map(a => `  Routing on Interfaces Configured Explicitly (Area ${AN(a)}):\n` + X.filter(x => x.exp && x.area === a).map(x => '    ' + x.f.n + '\n').join('')).join('') + (X.some(x => x.pas) ? '  Passive Interface(s):\n' + X.filter(x => x.pas).map(x => '    ' + x.f.n + '\n').join('') : '') + '  Routing Information Sources:\n    Gateway         Distance      Last Update\n' + uniq(n.rib[me].filter(e => e.src[0] === 'O' && (!e.pid || e.pid === p)).map(e => e.from)).map(g => '    ' + P(g, 21) + '110      02:14:33\n').join('') + '  Distance: (default is 110)'); }
  if (b) o.push(`Routing Protocol is "${b.h.slice(7)}"\n  Neighbor(s):\n` + n.bn[me].map(x => '    ' + x.ip).join('\n')); return ['*** IP Routing is NSF aware ***', ...o].join('\n\n');
});
/* роли на сегменте считает Net.elect */
const RL = x => x.pt ? '  -' : x.role || 'DROTHER', RN = x => x.a.pt ? '  -' : x.b.pt ? x.nr || 'DROTHER' : RL(x.b) /* прочерк ставит тип своего порта, а не соседа */, role2 = x => x.st === 'INIT' ? 'INIT/' + (x.a.pt ? '  -' : 'DROTHER') : x.st === '2WAY' || x.st === 'FULL' && !x.a.pt && RN(x) === 'DROTHER' && RL(x.a) === 'DROTHER' ? '2WAY/DROTHER' : x.st + '/' + RN(x), dead = (n, x) => { const s = Math.max(1, x.a.dd - 1 - n.d[x.dev].idx % Math.max(1, x.a.h)); return `00:${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
const nbs = (n, me, v) => ((v === 6 ? n.nbr6 : n.nbr)[me] || []).filter(x => x.st), oifs = (n, me, v) => (v === 6 ? n.oifs6 : n.oifs)?.[me] || [], ifid = (n, f) => Math.max(1, n.d[f.dev].ports.indexOf(f.n) + 3) + (/^(Vlan|Loop|Tun)/.test(f.n) ? 20 : 0);
const H6 = (n, me) => `\n            OSPFv3 Router with ID (${n.rid(me, 6)}) (Process ID ${n6p(n, me)})\n\n`;
def('ip ospf neighbor', function (n, me) { const L = nbs(n, me); return L.length ? '\nNeighbor ID     Pri   State           Dead Time   Address         Interface\n' + L.map(x => P(n.rid(x.dev, 4, x.b.proc), 16) + R(x.a.pt ? 0 : x.b.pri, 3) + '   ' + P(role2(x), 16) + P(dead(n, x), 12) + P(x.b.f.ip, 16) + x.a.f.n).join('\n') : ''; });
def('ipv6 ospf neighbor', function (n, me) { const procs = n.oprocs(me, 6); if (!procs.length) return ''; return procs.map(s => { const L = nbs(n, me, 6).filter(x => x.a.proc === s), px = s.h.split(' ')[3]; return L.length ? `\n            OSPFv3 Router with ID (${n.rid(me, 6, s)}) (Process ID ${px})\n\n` + 'Neighbor ID     Pri   State           Dead Time   Interface ID    Interface\n' + L.map(x => P(n.rid(x.dev, 6, x.b.proc), 16) + R(x.a.pt ? 0 : x.b.pri, 3) + '   ' + P(role2(x), 16) + P(dead(n, x), 12) + P(ifid(n, x.b.f), 16) + x.a.f.n).join('\n') : ''; }).filter(Boolean).join('\n'); });
const obr = v => function (n, me) { if (!n.oprocs(me, v).length) return ''; return `Interface    PID   Area            ${v === 6 ? 'Intf ID   ' : 'IP Address/Mask   '} Cost  State Nbrs F/C\n` + oifs(n, me, v).map(x => { const N = nbs(n, me, v).filter(y => y.a === x), f = N.filter(y => y.st === 'FULL' && !/^2WAY/.test(role2(y))).length; return P(shIf(x.f.n), 13) + P(x.pid || (v === 6 ? n6p(n, me) : pid(n, me)), 6) + P(AN(x.area), 16) + (v === 6 ? P(ifid(n, x.f), 11) : P(x.f.ip + '/' + x.f.len, 19)) + P(x.cost, 6) + P(x.f.kind === 'loop' ? 'LOOP' : x.pt ? 'P2P' : RL(x).replace('DROTHER', 'DROTH'), 6) + f + '/' + N.length; }).join('\n'); };
def('ip ospf interface brief', obr(4)); def('ipv6 ospf interface brief', obr(6));
const oi = (n, me, x, v = 4) => {
  const N = nbs(n, me, v).filter(y => y.a === x), F = N.filter(y => y.st === 'FULL' && !/^2WAY/.test(role2(y))), lo = x.f.kind === 'loop', V6 = v === 6, id = y => n.rid(y.f.dev, v, y.proc), at = y => V6 ? 'local address ' + UP(n.ll(y.f)) : 'Interface address ' + y.f.ip, nt = x.pt ? 'POINT_TO_POINT' : lo ? 'LOOPBACK' : 'BROADCAST', px = x.pid || (V6 ? n6p(n, me) : pid(n, me)), myId = n.rid(me, v, x.proc);
  return `${x.f.n} is up, line protocol is up\n` + (V6 ? `  Link Local Address ${UP(n.ll(x.f))}, Interface ID ${ifid(n, x.f)}\n  Area ${AN(x.area)}, Process ID ${px}, Instance ID 0, Router ID ${myId}\n  Network Type ${nt}, Cost: ${x.cost}\n` : `  Internet Address ${x.f.ip}/${x.f.len}, Area ${AN(x.area)}, Attached via ${x.exp ? 'Interface Enable' : 'Network Statement'}\n  Process ID ${px}, Router ID ${myId}, Network Type ${nt}, Cost: ${x.cost}\n`) + (lo ? '  Loopback interface is treated as a stub Host' : `  Transmit Delay is 1 sec, State ${x.pt ? 'POINT_TO_POINT' : x.role || 'DR'}${x.pt ? '' : `, Priority ${x.pri}`}\n` + (x.pt ? '' : (x.DR ? `  Designated Router (ID) ${id(x.DR)}, ${at(x.DR)}\n` : '  No designated router on this network\n') + (x.BDR ? `  Backup Designated router (ID) ${id(x.BDR)}, ${at(x.BDR)}\n` : '  No backup designated router on this network\n')) + `  Timer intervals configured, Hello ${x.h}, Dead ${x.dd}, Wait ${x.dd}, Retransmit 5\n` + (x.pas ? '    No Hellos (Passive interface)\n' : `    Hello due in 00:00:0${Math.min(9, x.h - 1) || 1}\n`) + `  Neighbor Count is ${N.length}, Adjacent neighbor count is ${F.length}` + F.map(y => `\n    Adjacent with neighbor ${n.rid(y.dev, v, y.b.proc)}${y.b === x.DR ? '  (Designated Router)' : y.b === x.BDR ? '  (Backup Designated Router)' : ''}`).join('') + '\n  Suppress hello for 0 neighbor(s)' + (/^md5/.test(x.au) ? '\n  Message digest authentication enabled' + (/^md5:\d/.test(x.au) ? `\n    Youngest key id is ${/\d+/.exec(x.au.slice(4))[0]}` : '\n    No key configured, using default key id 0') : /^text/.test(x.au) ? '\n  Simple password authentication enabled' : ''));
};
def('ip ospf interface', function (n, me) { return oifs(n, me).map(x => oi(n, me, x)).join('\n'); }); def('ipv6 ospf interface', function (n, me) { return oifs(n, me, 6).map(x => oi(n, me, x, 6)).join('\n'); });
def('ip ospf interface#', function (n, me, d, i) { const x = oifs(n, me).find(x => x.f.n === i); return x ? oi(n, me, x) : `%OSPF: OSPF not enabled on ${i}`; }); def('ipv6 ospf interface#', function (n, me, d, i) { const x = oifs(n, me, 6).find(x => x.f.n === i); return x ? oi(n, me, x, 6) : `%OSPFv3: OSPFv3 not enabled on ${i}`; });
/* база: роутеры и сети, до которых есть дорога по соседствам. Номера и суммы условные, но у одной записи на всех роутерах одинаковые */
const lsdb = (n, me, v = 4, proc = n.oproc(me, v)) => {
  const N = v === 6 ? n.nbr6 : n.nbr, O = v === 6 ? n.oifs6 : n.oifs, V6 = v === 6, s0 = proc, pOf = s => s.h.split(' ')[V6 ? 3 : 2];
  const node = new Map([[me + '|' + pOf(s0), [me, s0]]]); for (const [k, [x, sx]] of node) for (const y of N[x] || []) if (y.st === 'FULL' && y.a.proc === sx) { const pk = y.dev + '|' + y.b.pid; if (!node.has(pk)) node.set(pk, [y.dev, y.b.proc]); }
  const mine = (O[me] || []).filter(x => x.proc === s0), A = {}, ar = uniq(mine.map(x => x.area)).sort((a, b) => a - b); for (const a of ar) A[a] = { r: [], n: [], s: [], k: [], p: [] }; const ext = [];
  for (const [m, s] of node.values()) { const L = (O[m] || []).filter(x => x.proc === s), my = uniq(L.map(x => x.area)), id = n.rid(m, v, s), abr = my.includes(0) && my.length > 1, nm = (N[m] || []).filter(y => y.a.proc === s); for (const a of my) { if (!A[a]) continue; const X = L.filter(x => x.area === a); A[a].r.push({ id, rt: id, x: X.reduce((c, x) => c + (x.pt && x.f.kind !== 'loop' ? 1 + nm.some(y => y.a === x && y.st === 'FULL') : 1), 0), b: (abr ? 'B' : '') + (asbr(s) ? (abr ? ' ' : '') + 'E' : '') || 'None', w: X.filter(x => nm.some(y => y.a === x && y.st === 'FULL')).length }); for (const x of X) { if (x.role === 'DR' && nm.some(y => y.a === x && y.st === 'FULL')) A[a].n.push({ id: V6 ? ifid(n, x.f) : x.f.ip, rt: id, x: 1 + nm.filter(y => y.a === x && y.st === 'FULL').length }); if (V6 && a === x.area) { if (mine.some(z => z === x || (N[me] || []).some(y => y.a === z && y.b === x && y.st === 'FULL'))) A[a].k.push({ id: ifid(n, x.f), rt: id, i: shIf(mine.includes(x) ? x.f.n : N[me].find(y => y.b === x && y.a.proc === s0).a.f.n) }); if (n.gua(x.f).length) A[a].p.push({ id: 0, rt: id }); } }
      if (abr) for (const b of my) if (b !== a) for (const x of L.filter(x => x.area === b)) for (const f of V6 ? n.gua(x.f) : [x.f]) { const l = x.f.kind === 'loop' ? V6 ? 128 : 32 : f.len; A[a].s.push({ id: n2ip(base(ip2n(f.ip), l)), len: l, rt: id }); } }
    const rb = n.ribBase(m, v); if (n.L(s, /^default-information/) && (rb.some(e => !e.len) || n.L(s, /originate always/))) ext.push({ id: V6 ? '::' : '0.0.0.0', len: 0, rt: id }); for (const w of ['static', 'connected']) if (n.L(s, new RegExp('^redistribute ' + w))) for (const e of rb) if (e.len && e.src === (w === 'static' ? 'S' : 'C') && !L.some(x => x.f.n === e.ifn && w === 'connected')) ext.push({ id: n2ip(e.p), len: e.len, rt: id }); }
  return { A, ar, ext };
};
const ls3 = k => { let h = 7; for (const c of k) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return [h % 1700 + 12, '0x800000' + (h % 40 + 3).toString(16).toUpperCase().padStart(2, '0'), '0x00' + (h >>> 8 & 0xffff).toString(16).toUpperCase().padStart(4, '0')]; };
def('ip ospf database', function (n, me) {
  const procs = n.oprocs(me); if (!procs.length) return ''; const H = 'Link ID         ADV Router      Age         Seq#       Checksum', row = (t, x, z = '') => { const [a, q, c] = ls3(t + x.id + x.rt); return P(x.id, 16) + P(x.rt, 16) + P(a, 12) + q + ' ' + c + z; }, by = L => L.sort((a, b) => ip2n(a.id) - ip2n(b.id) || ip2n(a.rt) - ip2n(b.rt));
  return procs.map(s => { const px = s.h.split(' ')[2], { A, ar, ext } = lsdb(n, me, 4, s); let o = `\n            OSPF Router with ID (${n.rid(me, 4, s)}) (Process ID ${px})\n`; for (const a of ar) { const x = A[a]; o += `\n                Router Link States (Area ${AN(a)})\n\n${H} Link count\n${by(x.r).map(y => row('r' + a, y, ' ' + y.x)).join('\n')}\n`; if (x.n.length) o += `\n                Net Link States (Area ${AN(a)})\n\n${H}\n${by(x.n).map(y => row('n' + a, y)).join('\n')}\n`; if (x.s.length) o += `\n                Summary Net Link States (Area ${AN(a)})\n\n${H}\n${by(x.s).map(y => row('s' + a, y)).join('\n')}\n`; } if (ext.length) o += `\n                Type-5 AS External Link States\n\n${H} Tag\n${by(ext).map(y => row('e', y, y.len ? ' 0' : ' ' + px)).join('\n')}\n`; return o.trimEnd(); }).join('\n');
});
def('ipv6 ospf database', function (n, me) {
  const procs = n.oprocs(me, 6); if (!procs.length) return ''; const T = (t, x) => { const [a, q] = ls3('6' + t + x.id + x.rt); return P(' ' + x.rt, 17) + P(a, 12) + P(q, 12); }, px = x => UP(x.id) + '/' + x.len, S = (nm, h, L, f) => L.length ? `\n                ${nm}\n\n${h}\n${L.map(f).join('\n')}\n` : '';
  return procs.map(s => { const p = s.h.split(' ')[3], { A, ar, ext } = lsdb(n, me, 6, s); let o = `\n            OSPFv3 Router with ID (${n.rid(me, 6, s)}) (Process ID ${p})\n`; for (const a of ar) { const x = A[a], z = ` (Area ${AN(a)})`; o += S('Router Link States' + z, 'ADV Router       Age         Seq#        Fragment ID  Link count  Bits', x.r, y => T('r', y) + P(0, 13) + P(y.w, 12) + y.b) + S('Net Link States' + z, 'ADV Router       Age         Seq#        Link ID    Rtr count', x.n, y => T('n', y) + P(y.id, 11) + y.x) + S('Inter Area Prefix Link States' + z, 'ADV Router       Age         Seq#        Prefix', x.s, y => T('s', y) + px(y)) + S('Link (Type-8) Link States' + z, 'ADV Router       Age         Seq#        Link ID    Interface', x.k, y => T('k', y) + P(y.id, 11) + y.i) + S('Intra Area Prefix Link States' + z, 'ADV Router       Age         Seq#        Link ID    Ref-lstype  Ref-LSID', uniq(x.p.map(y => y.rt)).map(rt => ({ id: 0, rt })), y => T('p', y) + P(0, 11) + P('0x2001', 12) + 0); } return (o + S('Type-5 AS External Link States', 'ADV Router       Age         Seq#        Prefix', ext, y => T('e', y) + px(y))).trimEnd(); }).join('\n');
});
const osp = v => function (n, me) {
  const procs = n.oprocs(me, v); if (!procs.length) return ''; const V6 = v === 6;
  return procs.map(s => {
    const px = s.h.split(' ')[V6 ? 3 : 2], myId = n.rid(me, v, s), X = oifs(n, me, v).filter(x => x.proc === s), ar = uniq(X.map(x => x.area)).sort((a, b) => a - b), D = lsdb(n, me, v, s), abr = ar.includes(0) && ar.length > 1, w = [...(abr ? ['area border'] : []), ...(asbr(s) ? ['autonomous system boundary'] : [])], rd = s.l.filter(l => /^redistribute/.test(l)), kids = a => D.A[a] ? V6 ? D.A[a].r.length + D.A[a].n.length + D.A[a].s.length + D.A[a].k.length + D.A[a].p.length : D.A[a].r.length + D.A[a].n.length + D.A[a].s.length : 0;
    if (V6 && myId === '0.0.0.0') return `%OSPFv3: Router process ${px} is not running, please configure a router-id`;
    return ` Routing Process "${V6 ? 'ospfv3' : 'ospf'} ${px}" with ID ${myId}\n` + (V6 ? '' : ' Start time: 00:00:31.216, Time elapsed: 02:14:33.408\n Supports only single TOS(TOS0) routes\n Supports opaque LSA\n Supports Link-local Signaling (LLS)\n Supports area transit capability\n Supports NSSA (compatible with RFC 3101)\n') + ' Event-log enabled, Maximum number of events: 1000, Mode: cyclic\n' + (w.length ? ` It is an ${w.join(' and ')} router\n` : '') + (rd.length ? ' Redistributing External Routes from,\n' + rd.map(l => `    ${l.split(' ')[1]}${/ subnets/.test(l) ? ', includes subnets in redistribution' : ''}\n`).join('') : '') + ` Router is not originating router-LSAs with maximum metric\n Initial SPF schedule delay 5000 msecs\n Minimum hold time between two consecutive SPFs 10000 msecs\n Maximum wait time between two consecutive SPFs 10000 msecs\n Number of external LSA ${D.ext.length}. Checksum Sum 0x${(D.ext.length * 0x5b7c).toString(16).padStart(6, '0')}\n Number of areas in this router is ${ar.length}. ${ar.length} normal 0 stub 0 nssa\n Reference bandwidth unit is ${n.L(s, /^auto-cost reference-bandwidth (\d+)/)?.[1] || 100} mbps\n` + ar.map(a => { const L = X.filter(x => x.area === a), lo = L.filter(x => x.f.kind === 'loop').length, au = n.L(s, new RegExp(`^area ${AN(a).replace(/\./g, '\\.')} authentication(.*)$`)); return `    Area ${a === 0 ? 'BACKBONE(0)' : AN(a)}\n        Number of interfaces in this area is ${L.length}${lo ? ` (${lo} loopback)` : ''}\n` + (V6 ? '' : `        Area has ${au ? au[1] ? 'message digest' : 'simple password' : 'no'} authentication\n`) + `        SPF algorithm ${V6 ? '' : 'last executed 02:13:12.512 ago\n        SPF algorithm '}executed ${3 + kids(a)} times\n        Number of LSA ${kids(a)}. Checksum Sum 0x${(kids(a) * 0x61a3).toString(16).toUpperCase().padStart(6, '0')}`; }).join('\n');
  }).join('\n');
};
def('ip ospf', osp(4)); def('ipv6 ospf', osp(6));
def('ip bgp summary', function (n, me) {
  if (!n.bn[me]) return '% BGP not active';
  const pad = v => String(v).padStart(2, '0');
  const rows = n.bn[me].map(x => {
    const s = n.rt.sessions[me + '|' + x.ip], sec = Math.max(0, Math.floor((Date.now() - s.since) / 1000));
    const age = !s.up ? 'never' : sec >= 86400 ? Math.floor(sec / 86400) + 'd' + pad(Math.floor(sec / 3600) % 24) + 'h' : [Math.floor(sec / 3600), Math.floor(sec / 60) % 60, sec % 60].map(pad).join(':');
    return P(x.ip, 16) + '4 ' + R(x.as, 12) + R(s.recv, 8) + R(s.sent, 8) + R(s.up ? n.rt.bgpTables[me].version : 0, 9) + R(0, 5) + R(0, 5) + ' ' + P(age, 9) + (s.up ? n.bgpT[me].filter(y => y.from === x.r.m).length : x.r.st);
  });
  return `BGP router identifier ${n.brid(me)}, local AS number ${n.bas[me]}\n\nNeighbor        V           AS MsgRcvd MsgSent   TblVer  InQ OutQ Up/Down  State/PfxRcd\n` + rows.join('\n');
});
def('ip bgp', function (n, me) { if (!n.bn[me]) return '% BGP not active'; const s = new Set(); return `BGP table version is ${n.rt.bgpTables[me].version}, local router ID is ${n.brid(me)}\nStatus codes: * valid, > best, i - internal\n\n     Network            Next Hop            Metric LocPrf Weight Path\n` + n.bgpT[me].slice().sort((a, b) => a.p - b.p).map(e => { const id = n2ip(e.p) + '/' + e.len, f = s.has(id) ? '' : id; s.add(id); return ` *${e.best ? '>' : ' '}${e.ib ? 'i' : ' '} ` + P(f, 19) + P(e.nh, 20) + R(e.own ? 0 : '', 6) + R(e.ib ? 100 : '', 7) + R(e.own ? 32768 : 0, 7) + ' ' + [...e.path, 'i'].join(' '); }).join('\n'); });
def('ip bgp neighbors', function (n, me) { return (n.bn[me] || []).map(x => `BGP neighbor is ${x.ip},  remote AS ${x.as}, ${x.as === n.bas[me] ? 'internal' : 'external'} link\n  BGP state = ${x.r.st}${x.r.why === 'as' ? `\n  Last reset, due to BGP Notification: OPEN Message Error, peer in wrong AS (${x.r.real})` : ''}`).join('\n'); });
def('ip bgp#', function (n, me, d, ip) {
  if (!n.bn[me]) return '% BGP not active'; const h = n.lpm(n.bgpT[me], ip); if (!h) return '% Network not in table'; const L = n.bgpT[me].filter(e => e.p === h.p && e.len === h.len), b = L.findIndex(e => e.best);
  return `BGP routing table entry for ${n2ip(h.p)}/${h.len}, version 9\nPaths: (${L.length} available, ${b < 0 ? 'no best path' : `best #${b + 1}, table default`})\n` + L.map(e => { const x = n.bn[me].find(y => y.r.m === e.from); return `  ${e.path.join(' ') || 'Local'}\n    ${e.nh}${e.own || e.ok ? '' : ' (inaccessible)'} from ${e.own ? '0.0.0.0' : x?.ip} (${n.brid(e.own ? me : e.from)})\n      Origin IGP, metric 0, localpref 100, ${e.own ? 'weight 32768, valid, sourced, local' : 'valid, ' + (e.ib ? 'internal' : 'external')}${e.best ? ', best' : ''}`; }).join('\n');
});
def('ip prefix-list', function (n, me, d) { const G1 = {}; for (const l of d.g) { const m = /^ip prefix-list (\S+) (.+)/.exec(l); if (m) (G1[m[1]] ||= []).push(m[2]); } return Object.entries(G1).map(([k, L]) => `ip prefix-list ${k}: ${L.length} entries\n` + L.sort((a, b) => a.split(' ')[1] - b.split(' ')[1]).map(l => '   ' + l).join('\n')).join('\n'); });
def('ip dhcp pool', function (n, me) { return n.pools(me).map(p => { const used = Object.values(n.lease).filter(l => l.srv === me && inNet(ip2n(l.ip), p.p, p.len)).length, x = n.excl(me), tot = 2 ** (32 - p.len) - 2; let e = 0, at = p.p + 1; for (const [a, b] of x.slice().sort((a, b) => a[0] - b[0])) { const lo = Math.max(a, at), hi = Math.min(b, p.p + tot); if (hi >= lo) { e += hi - lo + 1; at = hi + 1; } } return `Pool ${p.name} :\n Utilization mark (high/low)    : 100 / 0\n Subnet size (first/next)       : 0 / 0\n Total addresses                : ${tot}\n Leased addresses               : ${Math.min(n.dsize(me, p), used + n.dheld(me, p))}\n Excluded addresses             : ${e}\n Pending event                  : none\n 1 subnet is currently in the pool :\n Current index        IP address range                    Leased/Excluded/Total\n ${P(n.freeIp(me, p, new Set(Object.values(n.lease).map(l => l.ip))) || '0.0.0.0', 21)}${P(n2ip(p.p + 1), 17)}- ${P(n2ip(p.p + tot), 17)}${P(Math.min(n.dsize(me, p), used + n.dheld(me, p)), 6)}/ ${P(e, 6)}/ ${tot}`; }).join('\n\n'); });
def('ip dhcp binding', function (n, me) {
  const exp = ip => { const p = n.pools(me).find(p => inNet(ip2n(ip), p.p, p.len)), h = p ? n.dlease(me, p.name) : 24; if (h >= 1e6) return P('Infinite', 24); const d = new Date(Date.UTC(2026, 2, 5, 3 + h, 14)), H = d.getUTCHours(); return `${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getUTCMonth()]} ${String(d.getUTCDate()).padStart(2, '0')} ${d.getUTCFullYear()} ${String(H % 12 || 12).padStart(2, '0')}:14 ${H < 12 ? 'AM' : 'PM'}    `; };
  const row = (ip, mac) => P(ip, 20) + P('01' + mac.replace(/\./g, '').replace(/^(..)(....)(....)(..)$/, '$1.$2.$3.$4'), 24) + exp(ip) + 'Automatic', L = Object.entries(n.lease).filter(([x, l]) => l.srv === me && !l.man && n.d[me].clb?.[x] !== l.ip).map(([x, l]) => row(l.ip, n.mac(x, 'Ethernet0')));
  for (const h of n.hpools(me)) { const id = h.cid || h.hw?.replace(/\./g, '') || ''; L.push(P(h.ip, 20) + P((id.match(/.{1,4}/g) || []).join('.'), 24) + 'Infinite                ' + 'Manual'); }
  for (const p of n.pools(me)) { const h = Math.min(n.dheld(me, p), n.dsize(me, p)), used = new Set(Object.values(n.lease).map(l => l.ip)); let k = 0; for (; k < Math.min(h, 24); k++) { const ip = n.freeIp(me, p, used); if (!ip) break; used.add(ip); L.push(row(ip, `${(0x2a00 + k * 263 % 0xfff).toString(16)}.${(0x3100 + k * 7919 % 0xcfff).toString(16)}.${(0x1000 + k * 4909 % 0xdfff).toString(16)}`)); } if (h > k) L.push(tr(`... и ещё ${h - k} телефонов с такой же арендой`, `... and ${h - k} more phones with the same lease`)); }
  return 'Bindings from all pools not associated with VRF:\nIP address          Client-ID/              Lease expiration        Type\n                    Hardware address\n' + L.join('\n');
});
def('ip dhcp conflict', function (n, me) { return 'IP address        Detection method   Detection time          VRF' + Object.entries(n.confl(me)).sort((a, b) => ip2n(a[0]) - ip2n(b[0])).map(([ip, h], i) => `\n${P(ip, 18)}${P(h, 19)}Mar 05 2026 ${String(2 + (i / 6 | 0) % 9).padStart(2, '0')}:${String(4 + i * 9 % 55).padStart(2, '0')} AM`).join(''); });
def('ip dhcp snooping', function (n, me, d) { const on = n.gl(me, /^ip dhcp snooping$/), v = n.gl(me, /^ip dhcp snooping vlan (\S+)/); return `Switch DHCP snooping is ${on ? 'enabled' : 'disabled'}\nDHCP snooping is configured on following VLANs:\n${v ? v[1] : 'none'}\n\nInterface                  Trusted    Allow option    Rate limit (pps)\n-----------------------    -------    ------------    ----------------\n` + d.s.filter(s => /^interface/.test(s.h) && n.L(s, /^ip dhcp snooping trust$/)).map(s => P(s.h.slice(10), 27) + 'yes        yes             unlimited').join('\n'); });
/* трансляции пула без overload: пара «внутренний, внешний» держится сама по себе; чужие машины из _nat тоже держат адреса */
const one1 = (n, me, d) => { const o = new Map(), q = n.ndyn(me).find(q => q.pool && !q.ov), h = q ? Math.min(n.rt.ng?.[me] || 0, q.pool.size) : 0; if (h) { const p = n.acl(me, q.list)?.find(e => e.act === 'permit')?.txt?.match(/(\d+\.\d+\.\d+)\.\d+/)?.[1] || '10.0.0'; for (let i = 0; i < h; i++) o.set(n2ip(q.pool.a + i), `${p}.${201 + i}`); } for (const x of d.tr || []) if (x.one && !is6(x.a)) o.set(x.b, x.a); return [...o]; };
def('ip nat translations', function (n, me, d) { const T = (d.tr || []).filter(x => !is6(x.a)), st = n.statics(me), O = one1(n, me, d); if (!T.length && !st.length && !O.length) return ''; const dash = (a, b) => P('---', 4) + P(a, 22) + P(b, 22) + P('---', 22) + '---'; return 'Pro Inside global         Inside local          Outside local         Outside global\n' + [...st.map(s => P(s.proto || '---', 4) + P(s.out + (s.op ? ':' + s.op : ''), 22) + P(s.in + (s.ip ? ':' + s.ip : ''), 22) + P('---', 22) + '---'), ...T.map((x, i) => P(x.proto, 4) + (x.proto.length > 3 ? ' ' : '') + P(x.b + ':' + (1024 + i), 22) + P(x.a + ':' + (1024 + i), 22) + P(x.dst + ':' + (x.port || 1024 + i), 22) + x.dst + ':' + (x.port || 1024 + i)), ...O.map(([a, b]) => dash(a, b))].join('\n'); });
def('ip nat statistics', function (n, me, d, x, l3) {
  const w = k => l3.filter(f => f.nat === k).map(f => f.n).join(', ') || tr('(нет)', '(none)'), T = (d.tr || []).filter(x => !is6(x.a)), S = n.statics(me).length, O = one1(n, me, d), dyn = T.length + O.length, miss = d.nmiss || 0; let id = 0;
  const M = d.g.map(l => /^ip nat inside source (list|route-map) (\S+) (interface|pool) (\S+)/.exec(l)).filter(Boolean).map(m => { const q = m[3] === 'pool' && n.npool(me, m[4]), h = `[Id: ${++id}] ${m[1] === 'list' ? 'access-list' : 'route-map'} ${m[2]} ${m[3]} ${m[4]} refcount ${q && !n.ndyn(me).find(y => y.pool?.name === m[4])?.ov ? O.length : T.length}`; if (!q) return h; const al = Math.min(q.size, O.length || +!!T.length); return h + `\n pool ${m[4]}: netmask ${l2m(q.len)}\n\tstart ${n2ip(q.a)} end ${n2ip(q.b)}\n\ttype generic, total addresses ${q.size}, allocated ${al} (${Math.floor(al * 100 / q.size)}%), misses ${miss}`; });
  return `Total active translations: ${S + dyn} (${S} static, ${dyn} dynamic; ${T.length} extended)\nOutside interfaces:\n  ${w('outside')}\nInside interfaces:\n  ${w('inside')}\nHits: ${T.length * 9}  Misses: ${miss}\nExpired translations: 0\nDynamic mappings:\n-- Inside Source\n` + M.join('\n');
});
const aclShow = function (n, me, d, name) { return d.s.filter(s => /^ip access-list/.test(s.h) && (!name || s.h.endsWith(' ' + name))).map(s => { const nm = s.h.split(' ')[3]; return `${s.h.includes('standard') ? 'Standard' : 'Extended'} IP access list ${nm}\n` + s.l.map(l => { const h = n.hits[me + '|' + nm + '|' + parseInt(l)]; return '    ' + (s.h.includes('standard') ? l.replace(/(\d) (\d+\.\d+\.\d+\.\d+)$/, '$1, wildcard bits $2') : l) + (h ? ` (${h} match${h > 1 ? 'es' : ''})` : ''); }).join('\n'); }).join('\n'); };
/* ---- IPv6 ---- */
const v6on = (n, me) => (n.l3[me] || []).filter(f => f.v6?.length), st6 = (n, me, f) => n.shut(me, f.n) || f.adm === false ? 'administratively down/down' : /^(Tun|Loop)/.test(f.n) ? 'up/' + (f.up ? 'up' : 'down') : f.up ? 'up/up' : 'down/down', dt6 = f => f.up && f.kind !== 'tun';
def('ipv6 interface brief', function (n, me, d) {
  const F = [...new Set([...d.ports, ...n.l3[me].map(f => f.n)])].sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).map(i => n.l3[me].find(f => f.n === i)).filter(f => f && !f.swp); return F.map(f => P(f.n, 23) + `[${st6(n, me, f)}]\n` + (f.v6?.length ? f.v6.map(a => '    ' + UP(a.ip)).join('\n') : '    unassigned')).join('\n');
});
const snm = x => { const h = (ip2n(x) & 0xffffffn).toString(16).padStart(6, '0'); return UP(can6(`ff02::1:ff${h.slice(0, 2)}:${h.slice(2)}`)); };
const if6s = (n, me, f) => {
  const R = n.routes6(me), L = re => n.L(f.s, re), l = f.v6.find(a => a.lla), G6 = f.v6.filter(a => !a.lla), q = !!n.oproc(me, 6) && n.oifs6[me]?.some(x => x.f === f), jn = ['FF02::1', ...(R ? ['FF02::2'] : []), ...(q ? ['FF02::5', 'FF02::6'] : []), ...(L(/^ipv6 dhcp (server|relay)/) ? ['FF02::1:2'] : []), ...new Set(f.v6.map(a => snm(a.ip)))], sup = L(/^ipv6 nd ra suppress( all)?$/), M = L(/^ipv6 nd managed-config-flag/), O = L(/^ipv6 nd other-config-flag/), pf = L(/^ipv6 nd router-preference (\S+)/)?.[1] || 'Medium';
  const [a, b] = st6(n, me, f).split('/'); return `${f.n} is ${a}, line protocol is ${b}\n  IPv6 is ${l.dup ? 'stalled' : f.up ? 'enabled' : 'tentative'}, link-local address is ${UP(l.ip)} ${l.dup ? '[DUP]' : f.up ? '' : '[TEN]'}\n  No Virtual link-local address(es):\n` + (G6.length ? '  Global unicast address(es):\n' + G6.map(x => `    ${UP(x.ip)}, subnet is ${UP(n2ip(base(ip2n(x.ip), x.len)))}/${x.len} ${x.how === 'eui' ? '[EUI]' : ''}${x.dup ? '[DUP]' : f.up ? '' : '[TEN]'}`.trimEnd() + '\n').join('') : '  No global unicast address is configured\n') + '  Joined group address(es):\n' + jn.map(x => '    ' + x + '\n').join('') + `  MTU is ${f.mtu6 || f.mtu || 1500} bytes\n  ICMP error messages limited to one every 100 milliseconds\n  ICMP redirects are enabled\n  ICMP unreachables are sent\n` + (f.in6 ? `  Input features: Access List\n  Inbound access list ${f.in6}\n` : '') + (f.out6 ? `  Output features: Access List\n  Outgoing access list ${f.out6}\n` : '') + '  ND DAD is enabled, number of DAD attempts: 1\n  ND reachable time is 30000 milliseconds (using 30000)' + (R && f.kind !== 'tun' && f.kind !== 'loop' ? '\n  ND advertised reachable time is 0 (unspecified)\n  ND advertised retransmit interval is 0 (unspecified)\n' + (sup ? '  ND router advertisements are suppressed' + (sup[1] ? ' (all)' : '') : `  ND router advertisements are sent every ${L(/^ipv6 nd ra interval (\d+)/)?.[1] || 200} seconds\n  ND router advertisements live for ${L(/^ipv6 nd ra lifetime (\d+)/)?.[1] || 1800} seconds\n  ND advertised default router preference is ${pf[0].toUpperCase() + pf.slice(1)}`) + '\n' + (M ? '  Hosts use DHCP to obtain routable addresses.' : '  Hosts use stateless autoconfig for addresses.') + (O ? '\n  Hosts use DHCP to obtain other configuration.' : '') : '');
};
def('ipv6 interface', function (n, me) { return v6on(n, me).map(f => if6s(n, me, f)).join('\n'); });
def('ipv6 interface#', function (n, me, d, i) { const f = n.iface(me, i); return !f ? '% Invalid interface' : f.v6?.length ? if6s(n, me, f) : ''; });
const C6 = `Codes: C - Connected, L - Local, S - Static, U - Per-user Static route
       B - BGP, R - RIP, H - NHRP, I1 - ISIS L1
       I2 - ISIS L2, IA - ISIS interarea, IS - ISIS summary, D - EIGRP
       EX - EIGRP external, ND - ND Default, NDp - ND Prefix, DCE - Destination
       NDr - Redirect, O - OSPF Intra, OI - OSPF Inter, OE1 - OSPF ext 1
       OE2 - OSPF ext 2, ON1 - OSPF NSSA ext 1, ON2 - OSPF NSSA ext 2`;
const via6 = (e, x = '') => e.src === 'C' || !e.gw ? `${e.ifn}, ${e.src === 'S' || x ? 'directly connected' : 'directly connected'}` : e.src === 'S' && !e.both ? UP(e.nh || e.gw) : `${UP(e.gw)}, ${e.ifn}`;
const all6 = (n, me) => { const o = []; for (const e of n.rib6[me] || []) o.push(e); for (const f of n.l3[me]) if (f.up) for (const a of n.gua(f)) if (a.len < 128) o.push({ p: ip2n(a.ip), len: 128, src: 'L', ad: 0, m: 0, ifn: f.n }); if (v6on(n, me).length) o.push({ p: ip2n('ff00::'), len: 8, src: 'L', ad: 0, m: 0, ifn: 'Null0' }); return o.sort((a, b) => a.p < b.p ? -1 : a.p > b.p ? 1 : a.len - b.len); };
const tab6 = (n, me, keep) => { const L = all6(n, me), T = keep ? L.filter(keep) : L, o = []; T.forEach((e, i) => { if (!i || !same_(e, T[i - 1])) o.push(`${P(e.src, 4)}${UP(n2ip(e.p))}/${e.len} [${e.ad}/${e.m}]`); o.push('     via ' + (e.src === 'L' ? `${e.ifn}, receive` : via6(e))); }); return `IPv6 Routing Table - default - ${L.filter((e, i) => !i || !same_(e, L[i - 1])).length} entries\n${C6}\n${o.join('\n')}`; };
const def6 = (k, f) => def('ipv6 route' + k, function (n, me) { return n.v6 && v6on(n, me).length || (n.rib6?.[me] || []).length ? tab6(n, me, f) : `IPv6 Routing Table - default - 0 entries\n${C6}`; });
def6('', null); def6(' static', e => e.src === 'S'); def6(' connected', e => e.src === 'C'); def6(' ospf', e => /^O/.test(e.src));
def('ipv6 route summary', function (n, me) { const A = all6(n, me), c = f => A.filter(f).length, O = c(e => /^O/.test(e.src)), S = c(e => e.src === 'S'), C = c(e => e.src === 'C'), L = c(e => e.src === 'L'), by = {}; for (const e of A) by[e.len] = (by[e.len] || 0) + 1; return `IPv6 routing table name is default(0) global scope - ${A.length} entries\nIPv6 routing table default maximum-paths is 16\nRoute Source    Networks    Overhead    Memory (bytes)\n` + [['connected', C], ['local', L], ['static', S], ...(n.oproc(me, 6) ? [['ospf ' + n6p(n, me), O]] : [])].map(([k, x]) => P(k, 16) + P(x, 12) + P(x * 96, 12) + x * 124).join('\n') + `\n${P('Total', 16) + P(A.length, 12) + P(A.length * 96, 12) + A.length * 124}\n\n  Number of prefixes:\n    ` + Object.keys(by).map(l => `/${l}: ${by[l]}`).join(', '); });
const KN6 = { C: 'connected', L: 'local', S: 'static' };
const rt6 = function (n, me, d, x) {
  const w = x.includes('/') ? pfx6(x) : null, L = all6(n, me), e = w ? L.find(e => e.len === w.len && e.p === base(ip2n(w.ip), w.len)) : n.lpm(L, can6(x)); if (!e) return '% Route not found'; const E = L.filter(y => same_(y, e)), o = /^O/.test(e.src);
  return `Routing entry for ${UP(n2ip(e.p))}/${e.len}\n  Known via "${o ? 'ospf ' + n6p(n, me) : KN6[e.src]}", distance ${e.ad}, metric ${e.m}${o ? ', type ' + { O: 'intra area', OI: 'inter area', OE1: 'extern 1', OE2: 'extern 2' }[e.src] : e.src === 'L' ? ', type receive' : e.src === 'C' ? ', type connected' : ''}\n  Route count is ${E.length}/${E.length}, share count 0\n  Routing paths:\n` + E.map(y => `    ${y.gw ? y.src === 'S' && !y.both ? UP(y.nh || y.gw) : `${UP(y.gw)}, ${y.ifn}` : `${e.src === 'L' ? 'receive via' : 'directly connected via'} ${y.ifn}`}\n      Last updated 02:14:33 ago`).join('\n');
};
def('ipv6 route#', rt6);
/* соседи: кого роутер спросил по ND. Фильтр съел ND: запись висит в INCMP */
const nb6 = (n, me, only) => { const o = []; for (const f of n.l3[me]) if (f.up && f.v6?.length && f.kind !== 'loop' && f.kind !== 'tun' && (!only || f.n === only)) for (const { f: g } of n.bcast(f)) for (const a of g.v6 || []) if (!a.dup && !(a.how === 'slaac' && g.v6.some(b => b.how === 'temp')) && (a.lla || f.v6.some(b => !b.lla && inNet(ip2n(a.ip), ip2n(b.ip), b.len)))) o.push({ ip: a.ip, ok: n.nd(f, g, a.ip), mac: n.mac(g.dev, g.par || g.n), i: f.n, k: n.d[g.dev].idx }); return o.sort((a, b) => ip2n(a.ip) < ip2n(b.ip) ? -1 : 1); };
const nbT = L => 'IPv6 Address                              Age Link-layer Addr State Interface\n' + L.map(x => P(UP(x.ip), 41) + R(x.ok ? x.k * 3 % 17 : 0, 4) + ' ' + (x.ok ? x.mac + '  ' + (x.k * 3 % 17 ? 'STALE' : 'REACH') : '-               INCMP') + ' ' + shIf(x.i)).join('\n');
def('ipv6 neighbors', function (n, me) { return nbT(nb6(n, me)); }); def('ipv6 neighbors#', function (n, me, d, i) { return nbT(nb6(n, me, i)); });
def('ipv6 routers', function (n, me) { return v6on(n, me).filter(f => f.up && f.kind !== 'loop').flatMap(f => n.ras(f).filter(r => !r.stale).map(r => `Router ${UP(n.ll(r.f))} on ${f.n}, last update 1 min\n  Hops 64, Lifetime ${r.life} sec, AddrFlag=${+r.M}, OtherFlag=${+r.O}, MTU=1500\n  HomeAgentFlag=0, Preference=${['Low', 'Medium', 'High'][r.pref]}\n  Reachable time 0 (unspecified), Retransmit time 0 (unspecified)` + r.P.map(p => `\n  Prefix ${UP(n2ip(p.p))}/${p.len} ${p.L ? 'onlink ' : ''}${p.A ? 'autoconfig' : ''}\n    Valid lifetime 2592000, preferred lifetime 604800`).join(''))).join('\n'); });
def('ipv6 protocols', function (n, me) {
  const o = ['IPv6 Routing Protocol is "connected"', 'IPv6 Routing Protocol is "ND"']; if (n.d[me].g.some(l => /^ipv6 route /.test(l))) o.push('IPv6 Routing Protocol is "static"');
  for (const s of n.oprocs(me, 6)) { const p = s.h.split(' ')[3], X = (n.oifs6[me] || []).filter(x => x.proc === s), ar = uniq(X.map(x => x.area)), rd = s.l.filter(l => /^redistribute/.test(l)); o.push(`IPv6 Routing Protocol is "ospf ${p}"\n  Router ID ${n.rid(me, 6, s)}\n${asbr(s) ? '  Autonomous system boundary router\n' : ''}  Number of areas: ${ar.length} normal, 0 stub, 0 nssa\n` + ar.map(a => `  Interfaces (Area ${AN(a)}):\n` + X.filter(x => x.area === a).map(x => '    ' + x.f.n + '\n').join('')).join('') + '  Redistribution:\n' + (rd.map(l => '    Redistributing protocol ' + l.split(' ')[1]).join('\n') || '    None')); } return o.join('\n');
});
const al6 = function (n, me, d, x) { return d.s.filter(s => /^ipv6 access-list /.test(s.h) && (!x || s.h.slice(17) === x)).map(s => `IPv6 access list ${s.h.slice(17)}` + (n.acl6(me, s.h.slice(17)) || []).map(e => { const h = n.hits[me + '|6' + s.h.slice(17) + '|' + e.seq]; return `\n    ${e.txt}${h ? ` (${h} match${h > 1 ? 'es' : ''})` : ''} sequence ${e.seq}`; }).join('')).join('\n'); };
def('ipv6 access-list', (n, me, d) => al6(n, me, d)); def('ipv6 access-list#', al6);
const duid = m => '00030001' + m.replace(/\./g, '').toUpperCase(), cl6 = (n, me, p) => Object.keys(n.l6 || {}).filter(x => n.l6[x].srv === me && (!p || n.l6[x].pool === p) && n.l6[x].ip);
def('ipv6 dhcp', function (n, me) { return `This device's DHCPv6 unique identifier(DUID): ${duid(n.mac(me, n.d[me].ports[0]))}`; });
def('ipv6 dhcp pool', function (n, me) { return n.pools6(me).map(p => `DHCPv6 pool: ${p.name}\n` + (p.a ? `  Address allocation prefix: ${UP(n2ip(base(ip2n(p.a.ip), p.a.len)))}/${p.a.len} valid 172800 preferred 86400 (${cl6(n, me, p.name).length} in use, 0 conflicts)\n` : '') + (p.dns ? p.dns.split(' ').map(x => `  DNS server: ${UP(x)}\n`).join('') : '') + (p.dom ? `  Domain name: ${p.dom}\n` : '') + `  Active clients: ${cl6(n, me, p.name).length}`).join('\n'); });
def('ipv6 dhcp binding', function (n, me) { return cl6(n, me).map(x => { const f = n.l3[x][0], m = n.mac(x, 'Ethernet0'); return `Client: ${UP(n.l6[x].rel ? n.gua(n.ras6[x]?.[0]?.f || {})[0]?.ip || n.ll(f) : n.ll(f))}\n  DUID: ${duid(m)}\n  Username : unassigned\n  VRF : default\n  IA NA: IA ID 0x0${(0x6005056 + n.d[x].idx).toString(16).toUpperCase()}, T1 43200, T2 69120\n    Address: ${UP(n.l6[x].ip)}\n            preferred lifetime 86400, valid lifetime 172800\n            expires at Mar 07 2026 03:14 AM (172512 seconds)`; }).join('\n'); });
const di6 = (n, f) => { const L = n.L(f.s, /^ipv6 dhcp server(?: (\S+))?( rapid-commit)?/), r = f.s.l.filter(l => /^ipv6 dhcp relay destination/.test(l)); return L ? `${f.n} is in server mode\n  Using pool: ${L[1] && L[1] !== 'automatic' ? L[1] : 'automatic'}\n  Preference value: 0\n  Hint from client: ignored\n  Rapid-Commit: ${L[2] ? 'enabled' : 'disabled'}` : r.length ? `${f.n} is in relay mode\n  Relay destinations:\n${r.map(l => '    ' + UP(l.split(' ')[4]) + (l.split(' ')[5] ? ' via ' + l.split(' ')[5] : '')).join('\n')}` : ''; };
def('ipv6 dhcp interface', function (n, me) { return n.l3[me].map(f => di6(n, f)).filter(Boolean).join('\n\n'); }); def('ipv6 dhcp interface#', function (n, me, d, i) { const f = n.iface(me, i); return f ? di6(n, f) : '% Invalid interface'; });
/* имена, которые роутер помнит: вписанные руками (perm) и узнанные у сервера (temp) */
def('hosts', function (n, me, d) { const H = n.hosts(me), dm = n.gl(me, /^ip domain-name (\S+)/)?.[1], row = (k, fl, L) => { const a = L.filter(x => !is6(x)), b = L.filter(x => is6(x)); return [[a, 'IP'], [b, 'IPV6']].filter(x => x[0].length).map(([y, t]) => P(k, 26) + `None  ${fl}  0   ${P(t, 6)}` + y.map((z, i) => (i ? '\n' + ' '.repeat(52) : '') + UP(z)).join('')).join('\n'); }; return `Default domain is ${dm || 'not set'}\nName/address lookup uses ${d.g.includes('no ip domain lookup') ? 'static mappings' : 'domain service'}\nName servers are ${n.nsL(me).map(UP).join(', ') || '255.255.255.255'}\n\nCodes: UN - unknown, EX - expired, OK - OK, ?? - revalidate\n       temp - temporary, perm - permanent\n       NA - Not Applicable None - Not defined\n\nHost                      Port  Flags      Age Type   Address(es)\n` + [...Object.entries(H).map(([k, L]) => row(k, '(perm, OK)', L)), ...Object.entries(d.hc || {}).filter(([k]) => !H[k]).map(([k, L]) => row(k, '(temp, OK)', L))].join('\n'); });
def('ip dns view', function (n, me, d) { return `DNS View default parameters:\nLogging is off\nDNS Resolver settings:\n  Domain lookup is ${d.g.includes('no ip domain lookup') ? 'disabled' : 'enabled'}\n  Default domain name: ${n.gl(me, /^ip domain-name (\S+)/)?.[1] || ''}\n  Domain search list:\n  Domain name-servers:\n${n.nsL(me).map(x => '    ' + UP(x)).join('\n')}\nDNS Server settings:\n  Forwarding of queries is ${d.g.includes('ip dns server') ? 'enabled' : 'disabled'}\n  Forwarder addresses:`; });
def('inventory', function (n, me, d) { return `NAME: "${d.t === 'r' ? 'Chassis' : '1'}", DESCR: "${d.model ? 'Cisco ' + d.model : pidOf(n, me).replace('/K9', '')}"\nPID: ${P(pidOf(n, me), 18)}, VID: V01  , SN: ${snOf(d)}` + d.ports.filter(i => n.sfp(me, i)).map((i, k) => `\n\nNAME: "${i}", DESCR: "${OPT[n.sfp(me, i)].n}"\nPID: ${P(OPT[n.sfp(me, i)].pid, 18)}, VID: V01  , SN: FNS20${30 + d.idx}A${k}K`).join(''); });
def('power inline', function (n, me, d) { const q = n.b.dev[me].poe; if (!n.sw(me)) return '% Module 0 does not support inline power'; if (!q) return 'Available:0.0(w)  Used:0.0(w)  Remaining:0.0(w)'; const W = n.poe(me), u = Object.values(W).reduce((a, x) => a + x.w, 0); return `Available:${q.max.toFixed(1)}(w)  Used:${u.toFixed(1)}(w)  Remaining:${(q.max - u).toFixed(1)}(w)\n\nInterface Admin  Oper       Power   Device              Class Max\n                            (Watts)\n--------- ------ ---------- ------- ------------------- ----- ----\n` + Object.entries(W).map(([f, x]) => { const on = x.st === 'on'; return P(shIf(f), 10) + P(x.a, 7) + P(x.st, 11) + P(x.w.toFixed(1), 8) + P(on ? (x => x ? 'IP Phone ' + (x === 1 || x === true ? 8841 : x) : 'Ieee PD')(n.d[n.peer[me + '|' + f]?.d]?.phone) : 'n/a', 20) + P(on ? x.w > 15.4 ? '4' : x.w > 7 ? '3' : '2' : 'n/a', 6) + x.max.toFixed(1); }).join('\n'); });
def('interfaces transceiver', function (n, me, d) { return dom(this, d.ports); }); def('interfaces# transceiver', function (n, me, d) { return dom(this, [this._if]); });
def('interfaces transceiver detail', function (n, me, d) { return dom(this, d.ports, 1); }); def('interfaces# transceiver detail', function (n, me, d) { return dom(this, [this._if], 1); });
/* датчики есть только в оптических модулях; знак у числа показывает, какой порог пройден */
const dom = (c, L, full) => {
  const n = c.net, me = c.n, d = c.d; if (L.length === 1 && !d.ports.includes(L[0])) return '% Invalid interface'; const L0 = L; L = L.filter(i => OPT[n.sfp(me, i)]?.nm); if (!L.length && L0.length === 1) return tr('Модулей с датчиками в этих портах нет.', 'No transceivers with diagnostic monitoring on these ports.');
  const V1 = i => { const o = OPT[n.sfp(me, i)], k = d.idx * 3 + d.ports.indexOf(i), off = n.shut(me, i); return [30 + k % 7 + .4, 3.3 - k % 3 / 100, off ? 0 : o.nm < 1e3 ? 5.6 : 18.2, off ? -40 : o.tx, n.rx(me, i), o]; }, mk = (v, T) => v > T[0] ? '++' : v > T[1] ? '+' : v < T[3] ? '--' : v < T[2] ? '-' : '';
  const leg = '++ : high alarm, +  : high warning, -  : low warning, -- : low alarm.\n', na = 'NA or N/A: not applicable, Tx: transmit, Rx: receive.\n', H = '---------  -----------------  ----------  ---------  ---------  ---------\n';
  if (!full) return `If device is externally calibrated, only calibrated values are printed.\n${leg}${na}mA: milliamperes, dBm: decibels (milliwatts).\n\n                                           Optical   Optical\n           Temperature  Voltage  Current   Tx Power  Rx Power\nPort       (Celsius)    (Volts)  (mA)      (dBm)     (dBm)\n---------  -----------  -------  --------  --------  --------\n` + L.map(i => { const v = V1(i), o = v[5]; return P(shIf(i), 11) + P(v[0].toFixed(1), 13) + P(v[1].toFixed(2), 9) + P(v[2].toFixed(1), 10) + P(v[3].toFixed(1) + (v[3] <= -40 ? ' --' : ''), 10) + v[4].toFixed(1) + (x => x && ' ' + x)(mk(v[4], o.R)); }).join('\n');
  const tb = (nm, u, j, T, dg) => `${P('', 11)}${P(nm[0], 19)}High Alarm  High Warn  Low Warn   Low Alarm\n${P('', 11)}${P(nm[1], 19)}Threshold   Threshold  Threshold  Threshold\n${P('Port', 11)}${P(u, 19)}${P(u, 12)}${P(u, 11)}${P(u, 11)}${u}\n${H}` + L.map(i => { const v = V1(i), t = T(v[5]); return P(shIf(i), 11) + P(v[j].toFixed(dg) + (x => x && ' ' + x)(mk(v[j], t)), 19) + P(t[0].toFixed(dg), 12) + P(t[1].toFixed(dg), 11) + P(t[2].toFixed(dg), 11) + t[3].toFixed(dg); }).join('\n');
  return `ITU Channel not available (Wavelength not available),\nTransceiver is internally calibrated.\nmA: milliamperes, dBm: decibels (milliwatts), NA or N/A: not applicable.\n${leg}A2D readouts (if they differ), are reported in parentheses.\nThe threshold values are calibrated.\n\n` + [tb(['', 'Temperature'], '(Celsius)', 0, () => [110, 93, -30, -40], 1), tb(['', 'Voltage'], '(Volts)', 1, () => [3.9, 3.7, 2.9, 2.7], 2), tb(['', 'Current'], '(mA)', 2, () => [80, 70, 4, 2], 1), tb(['Optical', 'Transmit Power'], '(dBm)', 3, o => o.T, 1), tb(['Optical', 'Receive Power'], '(dBm)', 4, o => o.R, 1)].join('\n\n');
};
def('cable-diagnostics tdr interface#', function (n, me, d, i) {
  if (!n.sw(me)) return NOSW(); if (!d.tdr?.[i]) return d.ports.includes(i) ? `TDR test was never issued on ${shIf(i)}` : '% Invalid interface';
  const p = n.peer[me + '|' + i], m = p?.l.m || {}, len = !p ? 0 : m.m || 4 + (n.d[p.d].idx * 7 + d.idx) % 23, bad = p && n.d[p.d].pc?.cable, fa = /^Fast/.test(i), S1 = p && n.up(me, i) ? n.speed(me, i) + 'M' : 'auto', X = 'BADC';
  return 'TDR test last run on: March 05 03:14:07\n\nInterface Speed Local pair Pair length        Remote pair Pair status\n--------- ----- ---------- ------------------ ----------- --------------------\n' + [...'ABCD'].map((c, k) => { const cut_ = !p || m.pr && k > 1, no = fa && k > 1, st = no ? 'Not Supported' : cut_ ? 'Open' : bad && k === 1 ? 'Impedance Mismatched' : 'Normal', l = cut_ && p ? Math.max(1, Math.round(len * .1)) : len; return P(k ? '' : shIf(i), 10) + P(k ? '' : S1, 6) + P('Pair ' + c, 11) + (no ? P('N/A', 19) : P(l, 4) + ' +/- 1  meters ') + P(no || cut_ ? 'N/A' : 'Pair ' + (m.x ? X[k] : c), 12) + st; }).join('\n');
});
def('route-map', function (n, me) { return n.secs(me, /^route-map /).map(s => { const [, w, a, q] = s.h.split(' '); return `route-map ${w}, ${a}, sequence ${q}\n  Match clauses:\n` + s.l.filter(l => /^match/.test(l)).map(l => '    ' + l.replace(/^match /, '').replace(/^ip address (\S+)/, 'ip address (access-lists): $1')).join('\n') + '\n  Set clauses:\n  Policy routing matches: 0 packets, 0 bytes'; }).join('\n'); });
def('access-lists, ip access-lists', (n, me, d) => aclShow(n, me, d)); def('access-lists#, ip access-lists#', (n, me, d, x) => aclShow(n, me, d, x));
const sas = (n, me) => { const o = []; for (const f of n.l3[me]) { if (f.kind === 'tun' && f.prof) o.push({ i: f, map: f.n + '-head-0', src: n.tsrc(f), dst: f.tdst, s: n.tunSa(f, 0), lp: [f.vti ? '0.0.0.0/0.0.0.0/0/0' : `${n.tsrc(f)}/255.255.255.255/47/0`, f.vti ? '0.0.0.0/0.0.0.0/0/0' : `${f.tdst}/255.255.255.255/47/0`], ok: n.tunTo(f, 0).ok }); if (f.cmap && f.ip) for (const c of n.cm(me, f)) { const A = (n.acl(me, c.acl || '') || []).filter(e => e.act === 'permit'), id = x => x ? `${n2ip(x[0])}/${n2ip((~x[1]) >>> 0)}/0/0` : tr('не задан', 'not set'); for (const e of A.length ? A : [null]) { const s = n.sa(me, { src: f.ip, dst: c.peer, ts: c.ts, acl: c.acl, pfs: c.pfs, ace: e }); o.push({ i: f, map: f.cmap, src: f.ip, dst: c.peer, s, e, lp: [id(e?.src), id(e?.dst)], tx: s.p2 && flow(n, me, c.peer, e), ok: s.p2 && flow(n, me, c.peer, e) && n.fwd(me, { src: f.ip, dst: c.peer, proto: 'esp' }).ok }); } } } return o; };
/* Доходит ли до шифрования трафик из строки crypto ACL (NAT может увести его раньше) */
const flow = (n, me, peer, e) => {
  if (!e) return false; const hit = (r, a) => a && ((ip2n(a) & ~r[1]) >>> 0) === ((r[0] & ~r[1]) >>> 0), H = Object.keys(n.d).flatMap(x => n.l3[x].filter(f => f.ip && f.up).map(f => [x, f.ip])), D = H.filter(h => hit(e.dst, h[1])); let r = false;
  for (const [x, a] of H.filter(h => h[0] !== me && hit(e.src, h[1]))) for (const [, b] of D) { n.enc = []; n.fwd(x, { src: a, dst: b, proto: e.proto === 'ip' ? 'icmp' : e.proto, size: 100 }); if (n.enc.includes(me + '|' + peer + '|' + e.txt)) r = true; n.enc = null; if (r) return r; } return r;
};
const resp = (n, me) => { const o = []; for (const m in n.d) if (m !== me && !n.d[m].pc) for (const x of sas(n, m)) if (x.s.m === me) o.push(x); return o; };
def('crypto isakmp sa', function (n, me) { const L = sas(n, me).filter(x => x.s.p1); return 'IPv4 Crypto ISAKMP SA\ndst             src             state          conn-id status\n' + L.map((x, i) => P(x.dst, 16) + P(x.src, 16) + P(x.s.p1, 15) + (x.s.p1 === 'QM_IDLE' ? 1000 + i + 1 : 0) + ' ' + (x.s.p1 === 'QM_IDLE' ? 'ACTIVE' : 'ACTIVE (deleted)')).join('\n'); });
def('crypto isakmp policy', function (n, me) { return 'Global IKE policy\n' + n.pol(me).map(p => `Protection suite of priority ${p.no}\n        encryption algorithm:   ${p.enc.startsWith('aes') ? `AES - Advanced Encryption Standard (${p.enc.split(' ')[1] || 128} bit keys)` : p.enc === '3des' ? 'Three key triple DES' : 'DES - Data Encryption Standard (56 bit keys)'}.\n        hash algorithm:         ${{ sha: 'Secure Hash Standard', sha256: 'Secure Hash Standard 2 (256 bit)', sha384: 'Secure Hash Standard 2 (384 bit)', sha512: 'Secure Hash Standard 2 (512 bit)', md5: 'Message Digest 5' }[p.hash]}\n        authentication method:  ${p.auth === 'pre-share' ? 'Pre-Shared Key' : 'Rivest-Shamir-Adleman Signature'}\n        Diffie-Hellman group:   #${p.grp} (${{ 1: 768, 2: 1024, 5: 1536, 14: 2048, 15: 3072, 16: 4096, 19: 256, 20: 384, 21: 521, 24: 2048 }[p.grp]} bit)\n        lifetime:               ${p.lt} seconds, no volume limit`).join('\n'); });
def('crypto isakmp key', function (n, me, d) { return 'Keyring      Hostname/Address                            Preshared Key\ndefault      ' + d.g.map(l => /^crypto isakmp key (\S+) address (\S+)/.exec(l)).filter(Boolean).map(m => P(m[2], 44) + m[1]).join('\n             '); });
def('crypto ipsec sa', function (n, me) { const L = sas(n, me); if (!L.length) return 'No SAs found'; return L.map(x => { const e = x.s.p2 && x.tx !== false ? 1482 : 0, dc = x.s.p2 && resp(n, me).some(y => y.ok && y.src === x.dst && (!x.e || x.lp[0] === y.lp[1] && x.lp[1] === y.lp[0])) ? 1479 : 0; return `interface: ${x.i.n}\n    Crypto map tag: ${x.map}, local addr ${x.src}\n\n   local  ident (addr/mask/prot/port): (${x.lp[0]})\n   remote ident (addr/mask/prot/port): (${x.lp[1]})\n   current_peer ${x.dst} port 500\n    #pkts encaps: ${e}, #pkts encrypt: ${e}, #pkts digest: ${e}\n    #pkts decaps: ${dc}, #pkts decrypt: ${dc}, #pkts verify: ${dc}\n    #send errors ${x.s.p2 ? 0 : 214}, #recv errors 0\n     current outbound spi: ${x.s.p2 ? '0x7A1B22F0(2048598768)' : '0x0(0)'}`; }).join('\n\n'); });
def('crypto ipsec transform-set', function (n, me) { return n.secs(me, /^crypto ipsec transform-set/).map(s => `Transform set ${s.h.split(' ')[3]}: { ${s.h.split(' ').slice(4).join(' ')} }\n   will negotiate = { ${n.L(s, /^mode transport/) ? 'Transport' : 'Tunnel'}, },`).join('\n'); });
def('crypto ipsec profile', function (n, me) { return n.secs(me, /^crypto ipsec profile/).map(s => `IPSEC profile ${s.h.split(' ')[3]}\n        Transform sets={ ${(n.L(s, /^set transform-set (.+)/)?.[1] || '').split(' ').join(', ')} }`).join('\n'); });
def('crypto map', function (n, me, d, x, l3) { return n.secs(me, /^crypto map/).map(s => { const w = s.h.split(' '), ac = n.L(s, /^match address (\S+)/)?.[1]; return `Crypto Map IPv4 "${w[2]}" ${w[3]} ipsec-isakmp\n        Peer = ${n.L(s, /^set peer (\S+)/)?.[1] || ''}\n        Extended IP access list ${ac || ''}\n` + (n.acl(me, ac || '') || []).map(e => `            access-list ${ac} ${e.txt}`).join('\n') + `\n        Transform sets={ ${(n.L(s, /^set transform-set (.+)/)?.[1] || '').split(' ').join(', ')} }\n        Interfaces using crypto map ${w[2]}:\n                ${l3.filter(f => f.cmap === w[2]).map(f => f.n).join(', ')}`; }).join('\n'); });
def('crypto session', function (n, me) { return 'Crypto session current status\n' + sas(n, me).map(x => `\nInterface: ${x.i.n}\nSession status: ${x.s.p2 ? 'UP-ACTIVE' : x.s.p1 === 'QM_IDLE' ? 'UP-IDLE' : x.s.p1 ? 'DOWN-NEGOTIATING' : 'DOWN'}\nPeer: ${x.dst} port 500`).join('\n'); });
def('standby brief', function (n, me) { return '                     P indicates configured to preempt.\n                     |\nInterface   Grp  Pri P State   Active          Standby         Virtual IP\n' + n.hsrp.filter(h => h.dev === me).map(h => P(shIf(h.f.n), 12) + P(h.g, 5) + P(h.pr, 4) + (h.pre ? 'P ' : '  ') + P(h.st, 8) + P(h.act ? h.st === 'Active' ? 'local' : h.act.f.ip : 'unknown', 16) + P(h.sb ? h.st === 'Standby' ? 'local' : h.sb.f.ip : 'unknown', 16) + h.ip).join('\n'); });
def('standby', function (n, me) {
  return n.hsrp.filter(h => h.dev === me).map(h => {
    const i = h.st === 'Init', T = h.f.s.l.map(l => new RegExp(`^standby ${h.g} timers (\\d+) (\\d+)`).exec(l)).find(Boolean) || [0, 3, 10], mac = vmac(n, h), far = (x, s) => `${x.f.ip}, priority ${x.pr} (expires in ${T[2] - 1}.${s} sec)`;
    return `${h.f.n} - Group ${h.g}${h.ver === 2 ? ' (version 2)' : ''}\n  State is ${h.st}${i ? h.f.up ? h.f.ip ? ' (virtual IP in wrong subnet)' : '' : ' (interface down)' : ''}\n    ${h.st === 'Active' ? 2 : 1} state change${h.st === 'Active' ? 's' : ''}, last state change 02:14:33\n  Virtual IP address is ${h.ip}\n  Active virtual MAC address is ${i ? 'unknown' : mac}\n    Local virtual MAC address is ${mac} (v${h.ver} default)\n  Hello time ${T[1]} sec, hold time ${T[2]} sec${i ? '' : '\n    Next hello sent in 0.912 secs'}`
      + (h.au ? '\n  Authentication ' + (/^md5/.test(h.au) ? 'MD5, key-string' : `text, string "${h.au.replace(/^text /, '')}"`) : '')
      + `\n  Preemption ${h.pre ? 'enabled' : 'disabled'}\n  Active router is ${i || !h.act ? 'unknown' : h.st === 'Active' ? 'local' : far(h.act, 184)}\n  Standby router is ${i || !h.sb ? 'unknown' : h.st === 'Standby' ? 'local' : far(h.sb, 408)}\n  Priority ${h.pr} (${h.base === 100 ? 'default 100' : 'configured ' + h.base})`
      + trkL(n, me, h) + `\n  Group name is "${h.f.s.l.map(l => new RegExp(`^standby ${h.g} name (\\S+)`).exec(l)?.[1]).find(Boolean) || `hsrp-${shIf(h.f.n)}-${h.g}" (default)`}${h.f.s.l.some(l => l.startsWith(`standby ${h.g} name `)) ? '" (cfgd)' : ''}`;
  }).join('\n');
});
def('etherchannel summary', function (n, me, d) { const G1 = {}; for (const i of d.ports) { const c = n.cg(me, i); if (c) (G1[c.g] ||= []).push([i, c.m]); } const fl = i => n.chan(me, i) === 'I' && n.up(me, i) ? 'I' : n.up(me, i) ? 'P' : n.raw(me, i) ? 's' : 'D'; return 'Flags:  D - down        P - bundled in port-channel\n        I - stand-alone s - suspended\n        S - Layer2      U - in use\n\nGroup  Port-channel  Protocol    Ports\n------+-------------+-----------+-----------------------------------------------\n' + Object.entries(G1).map(([g, L]) => { const u = L.some(([i]) => fl(i) === 'P'); return P(g, 7) + P(`Po${g}(S${u ? 'U' : 'D'})`, 14) + P(L[0][1] === 'on' ? '-' : /active|passive/.test(L[0][1]) ? 'LACP' : 'PAgP', 12) + L.map(([i]) => `${shIf(i)}(${fl(i)})`).join('  '); }).join('\n'); });
const secureMacs = (n, me, i) => {
  const s = n.isec(me, i);
  if (!n.L(s, /^switchport port-security$/)) return [];
  const devices = n.ends(me, i).filter(x => n.d[x].pc);
  const vlan = mac => { const x = devices.find(d => n.mac(d, 'Ethernet0') === mac); return x && n.pvl(x) || n.avl(me, i); };
  const rows = n.psOk(s).map(mac => [mac, s.l.includes('switchport port-security mac-address sticky ' + mac) ? 'SecureSticky' : 'SecureConfigured', vlan(mac)]);
  if (n.up(me, i)) for (const x of devices) {
    const mac = n.mac(x, 'Ethernet0');
    if (n.d[x].pc && !n.psDrop(me, i, x) && !rows.some(r => r[0] === mac)) rows.push([mac, 'SecureDynamic', n.pvl(x) || n.avl(me, i)]);
  }
  return rows;
};
const psRow = (n, me, i) => {
  const s = n.isec(me, i), p = n.peer[me + '|' + i], er = n.err(me, i) === 'psecure-violation', vi = n.L(s, /violation (\S+)/)?.[1] || 'shutdown';
  const vc = er ? 1 : vi === 'restrict' ? n.rt.violations?.[me + '|' + i] || 0 : 0;
  return { mx: n.L(s, /port-security maximum (\d+)/)?.[1] || 1, vi, cnt: secureMacs(n, me, i).length, er, vc, last: p && n.d[p.d].pc ? n.mac(p.d, 'Ethernet0') : '0000.0000.0000' };
};
def('port-security', function (n, me, d) { return 'Secure Port  MaxSecureAddr  CurrentAddr  SecurityViolation  Security Action\n                (Count)       (Count)          (Count)\n---------------------------------------------------------------------------\n' + d.ports.filter(i => n.L(n.isec(me, i), /^switchport port-security$/)).map(i => { const r = psRow(n, me, i); return R(shIf(i), 11) + R(r.mx, 15) + R(r.cnt, 13) + R(r.vc, 19) + R(r.vi[0].toUpperCase() + r.vi.slice(1), 17); }).join('\n'); });
def('port-security interface#', function (n, me, d, i) { if (!n.isec(me, i)) return '% Invalid interface'; const r = psRow(n, me, i), on = n.L(n.isec(me, i), /^switchport port-security$/); return `Port Security              : ${on ? 'Enabled' : 'Disabled'}\nPort Status                : ${r.er ? 'Secure-shutdown' : on ? 'Secure-up' : 'Secure-down'}\nViolation Mode             : ${r.vi[0].toUpperCase() + r.vi.slice(1)}\nMaximum MAC Addresses      : ${r.mx}\nTotal MAC Addresses        : ${r.cnt}\nSticky MAC Addresses       : ${n.isec(me, i).l.filter(l => /sticky [\da-f]/.test(l)).length}\nLast Source Address:Vlan   : ${r.last}:${n.avl(me, i)}\nSecurity Violation Count   : ${r.vc}`; });
const V4 = v => 'VLAN' + String(v).padStart(4, '0'), proto = (n, me) => /^rapid/.test(n.smode(me)) ? 'rstp' : n.smode(me) === 'mst' ? 'mstp' : 'ieee', INC = { ROOT: ' *ROOT_Inc', LOOP: ' *LOOP_Inc', PVID: ' *PVID_Inc' };
const mine = (n, me, v) => n.stp(v, me).E.filter(e => e.n === me), sts = e => e.inc ? 'BKN*' : e.st === 'FWD' ? 'FWD' : 'BLK', noV = v => `Spanning tree instance(s) for vlan ${v} does not exist.`;
const ltype = (n, me, e) => { const s = n.isec(me, e.i), t = n.L(s, /^spanning-tree link-type (\S+)/)?.[1], w = n.dup(me, e.p) === 'half' && t !== 'point-to-point' || t === 'shared' ? 'Shr' : 'P2p'; return w + (n.edge(me, e.p) && !e.seg.length ? ' Edge' : e.m && proto(n, me) === 'rstp' && proto(n, e.m) === 'ieee' ? ' Peer(STP)' : '') + (INC[e.inc] || ''); };
const stpShow = (n, me, v) => {
  if (!n.hasV(me, v) || n.trans(me, v) || !mine(n, me, v).length) return noV(v); const s = n.stp(v, me), b = s.B[me], r = s.B[s.root], rt = s.root === me, rp = s.rp[me], T = t => `Hello Time   ${t.h} sec  Max Age ${t.m} sec  Forward Delay ${t.f} sec`;
  return `${V4(v)}\n  Spanning tree enabled protocol ${proto(n, me)}\n  Root ID    Priority    ${r.pr}\n             Address     ${r.mac}\n` + (rt ? '             This bridge is the root\n' : `             Cost        ${s.D[me]}\n             Port        ${rp ? `${rp.no} (${rp.i})` : '-'}\n`) + `             ${T(n.timers(s.root, v))}\n\n  Bridge ID  Priority    ${b.pr}  (priority ${b.pr - v} sys-id-ext ${v})\n             Address     ${b.mac}\n             ${T(n.timers(me, v))}\n             Aging Time  300 sec\n\nInterface           Role Sts Cost      Prio.Nbr Type\n------------------- ---- --- --------- -------- --------------------------------\n` + mine(n, me, v).map(e => P(shIf(e.i), 20) + P(e.role, 5) + P(sts(e), 4) + P(e.cost, 10) + P(e.pr + '.' + e.no, 9) + ltype(n, me, e)).join('\n');
};
def('spanning-tree vlan#', (n, me, d, v) => n.sw(me) ? stpShow(n, me, +v) : NOSW()); def('spanning-tree', function (n, me) { return n.sw(me) ? vlans(n, me).map(v => stpShow(n, me, v)).join('\n\n') || 'No spanning tree instance exists.' : NOSW(); });
const cdp = (n, me, d) => d.ports.filter(i => n.raw(me, i) && (!n.d[n.peer[me + '|' + i].d].pc || n.d[n.peer[me + '|' + i].d].phone) && !n.d[n.peer[me + '|' + i].d].lock && cdpOn(n, me, i) && cdpOn(n, n.peer[me + '|' + i].d, n.peer[me + '|' + i].i)).map(i => [i, n.peer[me + '|' + i]]), cdpOn = (n, d, i) => n.cdpOn(d, i), sep = (n, d) => 'SEP' + n.mac(d, 'Ethernet0').replace(/\./g, '').toUpperCase(), phm = (n, d) => (x => x === 1 || x === true ? '8841' : String(x))(n.d[d].phone), hn = (n, d) => n.d[d].phone ? sep(n, d) : (n.gl(d, /^hostname (\S+)/)?.[1] || d) + (n.gl(d, /^ip domain-name (\S+)/) ? '.' + n.gl(d, /^ip domain-name (\S+)/)[1] : '');
const cap = t => t === 'r' ? 'R B' : t === 'm' ? 'R S I' : t === 'p' ? 'H P' : 'S I', plat = (n, d) => n.d[d].phone ? 'IP Phone' : n.d[d].model || (n.d[d].t === 'r' ? 'ISR4331' : n.d[d].t === 'm' ? 'WS-C3560' : 'WS-C2960'), nport = (n, p, f) => n.d[p.d].phone ? 'Port 1' : f ? p.i : shIf(p.i);
def('cdp neighbors', function (n, me, d) { if (n.gl(me, /^no cdp run$/)) return '% CDP is not enabled'; return 'Capability Codes: R - Router, S - Switch, I - IGMP, H - Host, P - Phone\n\nDevice ID        Local Intrfce     Holdtme    Capability  Platform  Port ID\n' + cdp(n, me, d).map(([i, p]) => (hn(n, p.d).length > 16 ? hn(n, p.d) + '\n' + ' '.repeat(17) : P(hn(n, p.d), 17)) + P(shIf(i), 18) + P(140 + n.d[p.d].idx, 11) + P(cap(n.d[p.d].t), 12) + P(plat(n, p.d), 10) + nport(n, p)).join('\n'); });
def('cdp neighbors detail', function (n, me, d) {
  if (n.gl(me, /^no cdp run$/)) return '% CDP is not enabled'; return cdp(n, me, d).map(([i, p]) => { const x = n.d[p.d], ip = n.l3[p.d].find(f => f.ip)?.ip, sw = n.sw(p.d); return `-------------------------\nDevice ID: ${hn(n, p.d)}\nEntry address(es): ${ip ? '\n  IP address: ' + ip : ''}\nPlatform: ${x.phone ? 'Cisco IP Phone ' + phm(n, p.d) : 'cisco ' + plat(n, p.d)},  Capabilities: ${x.phone ? 'Host Phone Two-port Mac Relay' : x.t === 'r' ? 'Router Source-Route-Bridge' : x.t === 'm' ? 'Router Switch IGMP' : 'Switch IGMP'}\nInterface: ${i},  Port ID (outgoing port): ${nport(n, p, 1)}\nHoldtime : ${140 + x.idx} sec\n\nadvertisement version: 2` + (sw ? `\nVTP Management Domain: '${n.vtp(p.d).dom}'` : '') + (n.isSwp(p.d, p.i) ? `\nNative VLAN: ${n.nat1(p.d, p.i)}` : '') + `\nDuplex: ${n.dup(p.d, p.i)}` + (x.phone ? '\nPower drawn: 12.000 Watts' : '') + (sw && ip ? `\nManagement address(es): \n  IP address: ${ip}` : ''); }).join('\n') + `\n\nTotal cdp entries displayed : ${cdp(n, me, d).length}`; });
def('logging', function (n, me, d, x, l3, isR, arr) {
  const o = [], T = i => '*03:0' + i % 10 + ':1' + i % 9 + '.21' + i % 10 + ': ';
  const pw = n.poe(me); for (const i in pw) if (pw[i].st === 'power-deny') o.push(DENY(i));
  for (const i of d.ports) { const p = n.peer[me + '|' + i]; if (n.err(me, i)) { if (n.err(me, i) === 'bpduguard') o.push(`%SPANTREE-2-BLOCK_BPDUGUARD: Received BPDU on port ${shIf(i)} with BPDU Guard enabled. Disabling port.`); else if (/^psec/.test(n.err(me, i))) o.push(`%PORT_SECURITY-2-PSECURE_VIOLATION: Security violation occurred, caused by MAC address ${n.mac(p.d, 'Ethernet0')} on port ${shIf(i)}.`); o.push(`%PM-4-ERR_DISABLE: ${n.err(me, i)} error detected on ${shIf(i)}, putting ${shIf(i)} in err-disable state`); }
    else if (n.psDrop(me, i) && n.L(n.isec(me, i), /violation restrict/)) o.push(`%PORT_SECURITY-2-PSECURE_VIOLATION: Security violation occurred, caused by MAC address ${n.mac(p.d, 'Ethernet0')} on port ${shIf(i)}.`);
    else if (n.shut(me, i)) o.push(`%LINK-5-CHANGED: Interface ${i}, changed state to administratively down`); else if (p && !n.raw(me, i)) o.push(`%LINK-3-UPDOWN: Interface ${i}, changed state to down`);
    if (p && n.raw(me, i) && !n.d[p.d].pc && !n.d[p.d].lock) { if (n.dupBad(me, i) && cdpOn(n, me, i) && cdpOn(n, p.d, p.i)) o.push(`%CDP-4-DUPLEX_MISMATCH: duplex mismatch discovered on ${i} (${n.dup(me, i) === 'half' ? '' : 'not '}half duplex), with ${p.d} ${p.i}.`); if (n.isSwp(me, i) && n.isSwp(p.d, p.i) && n.up(me, i) && n.mode(me, i) === 'trunk' && n.nat1(me, i) !== n.nat1(p.d, p.i)) o.push(`%CDP-4-NATIVE_VLAN_MISMATCH: Native VLAN mismatch discovered on ${i} (${n.nat1(me, i)}), with ${p.d} ${p.i} (${n.nat1(p.d, p.i)}).`.repeat(+(cdpOn(n, me, i) && cdpOn(n, p.d, p.i))), `%SPANTREE-2-RECV_PVID_ERR: Received BPDU with inconsistent peer vlan id ${n.nat1(p.d, p.i)} on ${i} VLAN${n.nat1(me, i)}.`, `%SPANTREE-2-BLOCK_PVID_PEER: Blocking ${i} on VLAN${String(n.nat1(p.d, p.i)).padStart(4, '0')}. Inconsistent peer vlan.`, `%SPANTREE-2-BLOCK_PVID_LOCAL: Blocking ${i} on VLAN${String(n.nat1(me, i)).padStart(4, '0')}. Inconsistent local vlan.`); if (n.chan(me, i) === 's') /active|passive/.test(n.cg(me, i)?.m) && o.push(`%EC-5-L3DONTBNDL2: ${shIf(i)} suspended: LACP currently not enabled on the remote port.`); } }
  if (n.sw(me) && !d.dumb) {
    for (const [v, x] of Object.entries(this.tree())) { if (x.dead.has(me)) { const msg = this.flap(+v); if (msg) o.push(msg); } for (const e of x.E) if (e.n === me && /^(ROOT|LOOP)$/.test(e.inc)) o.push(`%SPANTREE-2-${e.inc}GUARD_BLOCK: ${e.inc === 'ROOT' ? 'Root' : 'Loop'} guard blocking port ${e.i} on VLAN${String(v).padStart(4, '0')}.`); }
    for (const i of n.swPorts(me)) { const p = n.peer[me + '|' + i]; if (!p || !n.sw(p.d) || n.d[p.d].dumb || !n.up(me, i)) continue; const dy = n.adm(me, i).startsWith('dyn'), a = n.vtp(me), b = n.vtp(p.d); if (n.dtpDom(me, i) && dy) o.push(`%DTP-5-DOMAINMISMATCH: Unable to perform trunk negotiation on port ${shIf(i)} because of VTP domain mismatch.`); if (a.dom && a.dom === b.dom && a.pw !== b.pw && n.mode(me, i) === 'trunk') o.push(`%SW_VLAN-4-VTP_USER_NOTIFICATION: VTP protocol user notification: MD5 digest checksum mismatch on trunk: ${shIf(i)}`); }
  }
  const Y = { area: x => x.b.area === 0 ? `%OSPF-4-ERRRCV: Received invalid packet: mismatch area ID, from backbone area must be virtual-link but not found from ${x.b.f.ip}, ${x.a.f.n}` : '' /* пишет только сторона вне area 0: Cisco, документ 6154 */, rid: x => `%OSPF-4-DUP_RTRID_NBR: OSPF detected duplicate router-id ${n.rid(me, 4, x.a.proc)} from ${x.b.f.ip} on interface ${x.a.f.n}` };
  if (n.oifs?.[me]?.length) for (const x of uniq(n.oifs[me].map(x => x.proc))) { const id = n.rid(me, 4, x), ar0 = n.oifs[me].find(q => q.proc === x).area; for (const m in n.oifs) if (m !== me && n.oifs[m].length && uniq(n.oifs[m].map(q => q.proc)).some(s2 => n.rid(m, 4, s2) === id) && !n.nbr[me].some(y => y.dev === m && y.a.proc === x) && n.nbr[me].some(y => y.a.proc === x && y.st === 'FULL') && n.nbr[m].some(y => y.st === 'FULL')) o.push(`%OSPF-4-DUP_RTRID_AREA: Detected router with duplicate router ID ${id} in area ${ar0}`, `%OSPF-4-FLOOD_WAR: Process ${x.h.split(' ')[2]} re-originates LSA ID ${id} type-1 adv-rtr ${id} in area ${ar0}`); }
  for (const y of n.nbr[me] || []) { if (Y[y.why]) o.push(Y[y.why](y)); else if (y.st === 'FULL') o.push(`%OSPF-5-ADJCHG: Process ${y.a.pid || pid(n, me)}, Nbr ${n.rid(y.dev, 4, y.b.proc)} on ${y.a.f.n} from LOADING to FULL, Loading Done`); else if (/^EX/.test(y.st)) o.push(`%OSPF-5-ADJCHG: Process ${y.a.pid || pid(n, me)}, Nbr ${n.rid(y.dev, 4, y.b.proc)} on ${y.a.f.n} from ${y.st} to DOWN, Neighbor Down: Too many retransmissions`); }
  for (const f of l3) { if (n.rec[me + '|' + f.n]) { const ow = (n.oifs[me] || []).find(q => q.f === f); o.push(`%ADJ-5-PARENT: Midchain parent maintenance for IP midchain out of ${f.n} - looped chain attempting to stack`, `%TUN-5-RECURDOWN: ${f.n} temporarily disabled due to recursive routing`, `%LINEPROTO-5-UPDOWN: Line protocol on Interface ${f.n}, changed state to down`, ...Object.keys(n.d).flatMap(x => (n.oifs[x] || []).filter(q => q.f.kind === 'tun' && n.tsrc(q.f) === f.tdst).map(q => `%OSPF-5-ADJCHG: Process ${ow?.pid || pid(n, me)}, Nbr ${n.rid(x, 4, q.proc)} on ${f.n} from FULL to DOWN, Neighbor Down: Interface down or detached`))); } if (f.ip && f.up && n.bcast(f).some(x => x.f.ip === f.ip)) { const g = n.bcast(f).find(x => x.f.ip === f.ip).f; o.push(`%IP-4-DUPADDR: Duplicate address ${f.ip} on ${f.n}, sourced by ${n.mac(g.dev, g.n)}`); } }
  for (const s of [...sas(n, me), ...resp(n, me)]) { if (s.s.why === 'psk') o.push('%CRYPTO-4-IKMP_BAD_MESSAGE: IKE message from ' + (s.src && n.local(me, s.src) ? s.dst : s.src) + ' failed its sanity check or is malformed');
    const mine = n.local(me, s.src), he = mine ? s.dst : s.src, w = s.s.why, no = !n.psk(me, he); if (w === 'policy' || w === 'nokey') o.push(...(w === 'nokey' && no ? [`ISAKMP:(0):No pre-shared key with ${he}!`] : w === 'policy' && !mine ? ['ISAKMP:(0):no offers accepted! phase 1 SA policy not acceptable!'] : []), ...(mine ? [] : [`%CRYPTO-6-IKMP_MODE_FAILURE: Processing of Main mode failed with peer at ${he}`]));
    if (['ts', 'proxy', 'nopeer'].includes(w) && !mine) { const q = x => x.replace(/\/0\/0$/, '/256/0').replace(/\/47\/0$/, '/47/0'); o.push(`IPSEC(validate_proposal_request): proposal part #1,\n  (key eng. msg.) INBOUND local= ${s.dst}:0, remote= ${s.src}:0,\n    local_proxy= ${q(s.lp[1])},\n    remote_proxy= ${q(s.lp[0])}`, w === 'ts' ? `IPSEC(ipsec_process_proposal): transform proposal not supported for identity:\n    {${(n.tset(s.i.dev, n.profTs(s.i.dev, s.i.prof) || n.cm(s.i.dev, s.i).find(c => c.peer === s.dst)?.ts) || '').replace(/\|.*/, '')} }` : 'IPSEC(ipsec_process_proposal): proxy identities not supported', `%CRYPTO-6-IKMP_MODE_FAILURE: Processing of Quick mode failed with peer at ${he}`); } }
  /* открытый GRE на интерфейс, где туннель ждёт IPsec */
  for (const f of l3) if (f.kind === 'tun' && f.prof && f.up) for (const x in n.d) for (const g of n.l3[x]) if (g.kind === 'tun' && !g.prof && g.up && g.tdst === n.tsrc(f) && n.tsrc(g) === f.tdst && n.fwd(x, { src: f.tdst, dst: g.tdst, proto: 'gre' }).ok) o.push(`%CRYPTO-4-RECVD_PKT_NOT_IPSEC: Rec'd packet not an IPSEC packet. (ip) vrf/dest_addr= /${g.tdst}, src_addr= ${f.tdst}, prot= 47`);
  /* соседи, чьи пакеты режет входящий ACL со словом log */
  const deny = (dev, p, tail) => { if (!dev) return; const r = n.fwd(dev, p); if (r.ok || r.why !== 'acl' || r.at !== me || !r.acl) return; const e = n.acl(me, r.acl).find(e => aceHit(e, r.p || p)); if (e && / log(-input)?$/.test(e.txt)) { const l = tail(r.acl); if (!o.includes(l)) o.push(l); } }, own = ip => Object.keys(n.d).find(x => n.l3[x].some(f => f.ip === ip && f.up));
  for (const s of resp(n, me)) for (const [pr, sp] of [['udp', 500], ['esp', 0]]) if (s.dst && (pr === 'udp' || s.s.p2)) deny(s.i.dev, { src: s.src, dst: s.dst, proto: pr, sport: sp, dport: sp }, a => pr === 'esp' ? `%SEC-6-IPACCESSLOGNP: list ${a} denied 50 ${s.src} -> ${s.dst}, 214 packets` : `%SEC-6-IPACCESSLOGP: list ${a} denied udp ${s.src}(500) -> ${s.dst}(500), 12 packets`);
  /* IKE: и чужие запросы к нам, и ответы на наши */
  const ike = (x, s, d) => deny(x, { src: s, dst: d, proto: 'udp', sport: 500, dport: 500 }, a => `%SEC-6-IPACCESSLOGP: list ${a} denied udp ${s}(500) -> ${d}(500), 12 packets`);
  if (d.s.some(s => /^ip access-list/.test(s.h) && s.l.some(l => / log(-input)?$/.test(l)))) { for (const m in n.d) if (m !== me && !n.d[m].pc) for (const s of sas(n, m)) if (s.src && s.dst && n.local(me, s.dst)) ike(m, s.src, s.dst); for (const s of sas(n, me)) if (s.src && s.dst && own(s.dst)) ike(own(s.dst), s.dst, s.src); }
  for (const b of n.bn[me] || []) if (b.r.st === 'Active') { const r = n.look(me, b.ip), sr = b.us ? n.iface(me, b.us)?.ip : r && n.iface(me, r.ifn)?.ip; if (sr) deny(own(b.ip), { src: b.ip, dst: sr, proto: 'tcp', sport: 179, dport: 50000, est: 1 }, a => `%SEC-6-IPACCESSLOGP: list ${a} denied tcp ${b.ip}(179) -> ${sr}(50000), 6 packets`); }
  for (const h of n.hsrp) if (h.dev === me && h.st !== 'Init') o.push(`%HSRP-5-STATECHANGE: ${h.f.n} Grp ${h.g} state ${h.st === 'Active' ? 'Standby -> Active' : 'Speak -> Standby'}`);
  for (const b of n.bn[me] || []) o.push(b.r.why === 'as' ? `%BGP-3-NOTIFICATION: sent to neighbor ${b.ip} passive 2/2 (peer in wrong AS) 2 bytes ${b.r.real.toString(16).toUpperCase().padStart(4, '0')}` : b.r.st === 'Active' && !(n.bsec(me) && n.fwd(me, { src: null, dst: b.ip, proto: 'icmp' }).ok && b.as === n.bas[me]) ? `%BGP-3-NOTIFICATION: sent to neighbor ${b.ip} 4/0 (hold time expired) 0 bytes` : b.r.st === 'Established' ? `%BGP-5-ADJCHANGE: neighbor ${b.ip} Up` : `%BGP-5-NBR_RESET: Neighbor ${b.ip} active reset (Peer closed the session)`);
  for (const k in n.drops || {}) if (k.startsWith(me + '|')) o.push(`%DHCP_SNOOPING-5-DHCP_SNOOPING_UNTRUSTED_PORT: DHCP_SNOOPING drop message on untrusted port ${shIf(k.split('|')[1])}, message type: DHCPOFFER`);
  o.push(...log2(n, me)); const C = n.con?.[me] || []; let A = [...[...new Set(o)].filter(l => l && !C.includes(l)), ...C]; if (arr) return A; const lgc = d.g.some(l => /^(no )?logging /.test(l)), st = lgc || isT(n, me);
  if (!lgc) return 'Syslog logging: enabled\nLog Buffer (8192 bytes):\n\n' + A.map((l, i) => (st ? stamp(n, me, i) : T(i)) + l).join('\n');
  const B = n.gl(me, /^logging buffered(?: (\d+))?(?: (\S+))?$/), lb = sevOf(B?.[2], 7), cn = d.g.includes('no logging console') ? 'disabled' : `level ${SEV[sevOf(n.gl(me, /^logging console (\S+)/)?.[1], 7)]}, ${A.length} messages logged, xml disabled,\n                     filtering disabled`, H = n.logOut(me), lt = sevOf(n.gl(me, /^logging trap (\S+)/)?.[1], 6), Z = A.map((l, i) => stamp(n, me, i) + l).filter((l, i) => sevL(A[i]) <= lb);
  return `Syslog logging: ${d.g.includes('no logging on') ? 'disabled' : 'enabled'} (0 messages dropped, 3 messages rate-limited, 0 flushes, 0 overruns, xml disabled, filtering disabled)\n\nNo Active Message Discriminator.\n\n\nNo Inactive Message Discriminator.\n\n\n    Console logging: ${cn}\n    Monitor logging: level ${SEV[sevOf(n.gl(me, /^logging monitor (\S+)/)?.[1], 7)]}, 0 messages logged, xml disabled,\n                     filtering disabled\n    Buffer logging:  level ${SEV[lb]}, ${Z.length} messages logged, xml disabled,\n                    filtering disabled\n    Exception Logging: size (4096 bytes)\n    Count and timestamp logging messages: disabled\n    Persistent logging: disabled\n\nNo active filter modules.\n\n    Trap logging: level ${SEV[lt]}, ${A.length + 4} message lines logged` + H.map(h => `\n        Logging to ${h.ip}  (udp port 514, audit disabled,\n              link up),\n              ${A.filter(l => sevL(l) <= lt).length} message lines logged, \n              0 message lines rate-limited, \n              0 message lines dropped-by-MD, \n              xml disabled, sequence number disabled\n              filtering disabled`).join('') + `\n        Logging Source-Interface:       VRF Name:${(x => x ? '\n        ' + x : '')(n.gl(me, /^logging source-interface (\S+)/)?.[1])}\n\nLog Buffer (${B?.[1] || 8192} bytes):\n\n` + Z.join('\n');
});

/* ---- варианты команд: берут готовый вывод и отбирают нужное ---- */
const ALI = {}, ali = (p, f) => p.split('; ').forEach(x => ALI[x] = f), run = (c, s) => c.exec(s, s);
const pick = (t, head, re) => { const L = t.split('\n'); return [...L.slice(0, head), ...L.slice(head).filter(l => re.test(l))].join('\n'); };
const same = (p, to) => ali(p, function () { return run(this, to); });
same('show running-config all; write terminal', 'show running-config'); same('show mac address-table dynamic', 'show mac address-table'); same('show bgp summary; show bgp ipv4 unicast summary', 'show ip bgp summary'); same('show bgp ipv4 unicast', 'show ip bgp');
same('show crypto isakmp sa detail', 'show crypto isakmp sa'); same('show crypto session detail', 'show crypto session'); same('show etherchannel <n> summary; show etherchannel port-channel', 'show etherchannel summary');
const rfil = f => function (a, n) { return n.routes(this.n) ? rhead(n, this.n) + rtab(n, this.n, f).join('\n') : noRt(n, this.n); };
ali('show ip route static', rfil(e => /^S/.test(e.src))); ali('show ip route connected', rfil(e => /^[CL]$/.test(e.src))); ali('show ip route ospf', rfil(e => /^O/.test(e.src))); ali('show ip route bgp', rfil(e => /^B/.test(e.src)));
ali('show ip route <ip> <mask>', function (a, n) { const e = (n.rib[this.n] || []).find(e => n2ip(e.p) === a[3] && l2m(e.len) === a[4]); return e ? V['ip route#'].call(this, n, this.n, this.d, a[3]) : '% Subnet not in table'; });
ali('show ip route <ip> longer-prefixes', function (a, n) { const p = ip2n(a[3]), l = n.rib[this.n].find(e => e.p === p)?.len ?? 32; return rhead(n, this.n) + rtab(n, this.n, e => e.len >= l && inNet(e.p, p, l)).join('\n'); });
const cefp = (n, me, ip, src) => { const r = n.look(me, ip, src); return !r || /^Null/.test(r.ifn) ? null : r; };
ali('show ipv6 route <pfx6>', function (a, n) { return rt6(n, this.n, this.d, a[3]); }); ali('show ip cef <ip>', function (a, n) { const e = n.lpm(n.rib[this.n] || [], a[3]); if (n.local(this.n, a[3])) return `${a[3]}/32\n  receive for ${n.l3[this.n].find(f => f.ip === a[3])?.n}`; if (!e) return `0.0.0.0/0\n  no route`; return `${n2ip(e.p)}/${e.len}\n` + n.rib[this.n].filter(x => same_(x, e)).map(x => /^Null/.test(x.ifn) ? '  attached to Null0' : x.gw ? `  nexthop ${x.gw} ${x.ifn}` : `  attached to ${x.ifn}`).join('\n'); });
ali('show ip cef exact-route <ip> <ip>', function (a, n) { const r = cefp(n, this.n, a[5], a[4]); return `${a[4]} -> ${a[5]} => ` + (r ? `IP adj out of ${r.ifn}, addr ${r.gw || a[5]}` : 'drop'); });
ali('show ip interface', function (a, n) { return n.l3[this.n].filter(f => !f.swp).map(f => run(this, 'show ip interface ' + f.n)).join('\n'); });
const one = (cmd, h) => function (a) { const s = shIf(a[2]).replace(/[.]/g, '\\.'); return pick(run(this, cmd), h, new RegExp('^' + s + '\\s')); };
ali('show power inline <if>', function (a, n) { return pick(run(this, 'show power inline'), 5, new RegExp('^' + shIf(a[3]) + '\\s')).split('\n').slice(2).join('\n'); });
ali('show interfaces <if> status', one('show interfaces status', 1)); ali('show interfaces <if> description', one('show interfaces description', 1));
ali('show interfaces <if> trunk', function (a) { const t = run(this, 'show interfaces trunk'), s = shIf(a[2]); return t.split('\n').filter(l => !l || /^Port /.test(l) || l.startsWith(s + ' ')).join('\n'); });
ali('show interfaces switchport', function (a, n) { return this.d.ports.filter(i => n.isSwp(this.n, i)).map(i => run(this, 'show interfaces ' + i + ' switchport')).join('\n\n'); });
const cntErr = (c, n, L) => { const T = L.map(i => { const b = n.dupBad(c.n, i), f = b && n.dup(c.n, i) === 'full' || n.crc(c.n, i); return { s: shIf(i), f, h: b && !f }; }), row = (s, w, q) => P(s, w) + q.map(v => R(v, 11)).join(''); return 'Port       Align-Err    FCS-Err   Xmit-Err    Rcv-Err  UnderSize OutDiscards\n' + T.map(({ s, f, h }) => row(s, 9, [f ? 212 : 0, f ? 4817 : 0, h ? 3920 : 0, f ? 4817 : 0, 0, 0])).join('\n') + '\n\nPort      Single-Col  Multi-Col   Late-Col Excess-Col  Carri-Sen      Runts     Giants\n' + T.map(({ s, h }) => row(s, 9, [h ? 6120 : 0, h ? 1833 : 0, h ? 3920 : 0, 0, 0, 0, 0])).join('\n'); };
ali('show interfaces counters errors; show interfaces <if> counters errors', function (a, n) { return n.sw(this.n) ? cntErr(this, n, a[3] ? [a[2]] : this.d.ports) : NOSW(); });
ali('show interfaces counters; show interfaces <if> counters', function (a, n) { if (!n.sw(this.n)) return NOSW(); const L = a[2] === 'counters' ? this.d.ports : [a[2]], T = d => `Port       ${d}Octets  ${d}UcastPkts  ${d}McastPkts  ${d}BcastPkts\n` + L.map((i, k) => { const u = n.up(this.n, i) ? 1 : 0, z = (this.d.idx * 7 + this.d.ports.indexOf(i) * 13 + (d === 'In' ? 3 : 5)) * u; return P(shIf(i), 9) + R(z * 1843921, d === 'In' ? 10 : 11) + R(z * 2917, d === 'In' ? 13 : 14) + R(z * 41, d === 'In' ? 13 : 14) + R(z * 17, d === 'In' ? 13 : 14); }).join('\n'); return T('In') + '\n\n' + T('Out'); });
ali('show vlan id <n>', function (a, n) { const id = +a[3]; return n.sw(this.n) && !n.hasV(this.n, id) && !reservedVlan(id) && !n.sec(this.n, 'vlan ' + id) ? `VLAN id ${id} not found in current VLAN database` : pick(run(this, 'show vlan brief'), 2, new RegExp('^' + id + ' ')); });
const macs = f => function (a) { return pick(run(this, 'show mac address-table'), 5, f(a[a.length - 1])).replace(/\nTotal.*$/, ''); };
ali('show mac address-table address <mac>', macs(x => new RegExp(x.replace(/\./g, '\\.')))); ali('show mac address-table vlan <n>', macs(x => new RegExp('^\\s*' + x + ' '))); ali('show mac address-table interface <if>', macs(x => new RegExp(' ' + shIf(x) + '$')));
ali('show ip arp <ip>; show arp <ip>', function (a) { return pick(run(this, 'show ip arp'), 1, new RegExp(' ' + a[a.length - 1].replace(/\./g, '\\.') + ' ')); });
ali('show cdp neighbors <if>', function (a) { return run(this, 'show cdp neighbors').replace(/(\S)\n( {17})/g, '$1\r$2').split('\n').filter((l, i) => i < 3 || new RegExp('(^.{17}|\\r {17})' + shIf(a[3]) + ' ').test(l)).join('\n').replace(/\r/g, '\n'); });
ali('show cdp neighbors <if> detail', function (a) { return run(this, 'show cdp neighbors detail').split(/(?=-{20})/).map(x => x.replace(/\n\nTotal cdp.*$/, '')).filter(x => x.includes('Interface: ' + a[3] + ',')).join(''); });
ali('show ip ospf neighbor <if>', function (a) { return pick(run(this, 'show ip ospf neighbor'), 2, new RegExp(' ' + a[4] + '$')); });
ali('show ip ospf neighbor detail', function (a, n) { return nbs(n, this.n).map((x, i) => ` Neighbor ${n.rid(x.dev, 4, x.b.proc)}, interface address ${x.b.f.ip}\n    In the area ${AN(x.a.area)} via interface ${x.a.f.n}\n    Neighbor priority is ${x.a.pt ? 0 : x.b.pri}, State is ${role2(x).split('/')[0].trim()}, ${x.st === 'FULL' ? 6 : 3} state changes\n    DR is ${x.a.DR?.f.ip || '0.0.0.0'} BDR is ${x.a.BDR?.f.ip || '0.0.0.0'}\n    Options is 0x12 in Hello (E-bit, L-bit)\n    Dead timer due in ${dead(n, x)}\n    Neighbor is up for 02:14:33\n    Index ${i + 1}/${i + 1}, retransmission queue length 0, number of retransmission 0`).join('\n'); });
ali('show ip bgp <pfx>', function (a, n) { const [p, l] = a[3].split('/'); return !n.bn[this.n] ? '% BGP not active' : n.bgpT[this.n].some(e => n2ip(e.p) === p && e.len === +l) ? run(this, 'show ip bgp ' + p) : '% Network not in table'; });
ali('show ip bgp neighbors <ip>', function (a) { return run(this, 'show ip bgp neighbors').split(/\n(?=BGP neighbor)/).filter(x => x.startsWith(`BGP neighbor is ${a[4]},`)).join('\n') || '% No such neighbor or address family'; });
ali('show ip bgp neighbors <ip> routes; show ip bgp neighbors <ip> advertised-routes', function (a, n) {
  const x = (n.bn[this.n] || []).find(y => y.ip === a[4]); if (!x) return '% No such neighbor or address family'; if (x.r.st !== 'Established') return ''; const adv = a[5][0] === 'a', L = (adv ? n.bgpT[x.r.m] : n.bgpT[this.n]).filter(e => e.from === (adv ? this.n : x.r.m)).sort((p, q) => p.p - q.p);
  return '     Network            Next Hop            Path\n' + L.map(e => { const own = adv && n.bgpT[this.n].find(z => z.p === e.p && z.len === e.len && z.best); return (adv || e.best ? ' *>' : ' * ') + (e.ib && !adv ? 'i ' : '  ') + P(n2ip(e.p) + '/' + e.len, 19) + P(own ? own.nh : e.nh, 20) + [...(own ? own.path : e.path), 'i'].join(' '); }).join('\n') + '\n\nTotal number of prefixes ' + L.length;
});
ali('show ip dhcp pool <w>', function (a) { return run(this, 'show ip dhcp pool').split('\n\n').filter(x => x.startsWith(`Pool ${a[4]} `)).join('\n') || `% Pool ${a[4]} is not configured`; });
ali('show crypto ipsec sa peer <ip>', function (a) { return run(this, 'show crypto ipsec sa').split(/\n\n(?=interface:)/).filter(x => x.includes('current_peer ' + a[5] + ' ')).join('\n\n'); });
ali('show port-security address', function (a, n) { return '               Secure Mac Address Table\n-----------------------------------------------------\nVlan    Mac Address       Type            Ports\n----    -----------       ----            -----\n' + this.d.ports.flatMap(i => secureMacs(n, this.n, i).map(([mac, type, v]) => R(v, 4) + '    ' + mac + '    ' + P(type, 18) + shIf(i))).join('\n'); });
ali('show mac address-table count', function (a, n) { if (!n.sw(this.n)) return NOSW(); const L = run(this, 'show mac address-table').split('\n').map(l => /^ *(\d+) .*DYNAMIC/.exec(l)?.[1]).filter(Boolean), V1 = [...new Set([...n.secs(this.n, /^vlan \d/).map(s => s.h.slice(5)), '1', ...L])].sort((x, y) => x - y); return V1.map(v => { const k = L.filter(x => x === v).length; return `Mac Entries for Vlan ${v}:\n---------------------------\nDynamic Address Count  : ${k}\nStatic  Address Count  : 0\nTotal Mac Addresses    : ${k}\n`; }).join('\n') + `\nTotal Mac Address Space Available: ${8192 - L.length}`; });
const spanTxt = (n, me, id) => { const s = n.spans(me)[id]; if (!s) return ''; const L = (k, d) => s.src.filter(x => x[k] && x.dir === d).map(x => k === 'i' ? shIf(x.i) : x.v).join(','), rows = (k, h) => s.src.some(x => x[k]) ? `\n${P(h, 23)}:` + [['rx', 'RX Only'], ['tx', 'TX Only'], ['both', 'Both']].map(([d, w]) => L(k, d) && `\n    ${P(w, 19)}: ${L(k, d)}`).filter(Boolean).join('') : ''; return `Session ${id}\n---------\nType                   : Local Session${rows('i', 'Source Ports')}${rows('v', 'Source VLANs')}` + (s.dst ? `\nDestination Ports      : ${shIf(s.dst)}\n    Encapsulation      : ${s.rep ? 'Replicate' : 'Native'}\n          Ingress      : Disabled` : '') + '\n'; };
ali('show monitor; show monitor session all; show monitor session <n>', function (a, n) { const id = /^\d+$/.test(a.at(-1)) ? a.at(-1) : '', K = n.sw(this.n) ? Object.keys(n.spans(this.n)).filter(k => !id || k === id) : []; return K.length ? K.map(k => spanTxt(n, this.n, k)).join('\n') : id ? `% Session ${id} is not configured` : 'No SPAN configuration is present in the system.'; });
ali('show monitor capture; show monitor capture <w>', function (a) { const C = this.d.epc || {}, K = a[3] ? [a[3]].filter(k => C[k]) : Object.keys(C); return K.length ? K.map(k => { const c = C[k]; return `Status Information for Capture ${k}\n  Target Type:\n   Interface: ${c.i ? `${c.i}, Direction: ${c.dir}` : 'none'}\n   Status : ${c.s?.on ? 'Active' : 'Inactive'}\n  Filter Details:\n   ${c.mt || 'none'}\n  Buffer Details:\n   Buffer Type: LINEAR (default)\n   Buffer Size (in MB): 10`; }).join('\n') : a[3] ? `% Capture ${a[3]} does not exist` : ''; });
ali('show monitor capture <w> buffer; show monitor capture <w> buffer brief', function (a) {
  const c = this.d.epc?.[a[3]]; if (!c) return `% Capture ${a[3]} does not exist`; const E = c.s?.ev || []; if (a[5] !== 'brief') return ` buffer size (KB) : 10240\n buffer used (KB) : ${Math.ceil(E.reduce((x, f) => x + f.len + 32, 0) / 1024)}\n packets in buf   : ${E.length}\n packets dropped  : 0`; if (!E.length) return tr('% Буфер пуст', '% Buffer is empty');
  const l = ' ' + '-'.repeat(62), t0 = E[0].t; return `${l}\n #   size   timestamp     source             destination   protocol\n${l}\n` + E.map((f, i) => R(i, 4) + R(f.len, 5) + R((f.t - t0).toFixed(6), 12) + '   ' + P(f.ip.src, 15) + '  ->  ' + P(f.ip.dst, 16) + f.ip.pr.toUpperCase()).join('\n');
});
const vlans = (n, me) => [1, ...n.secs(me, /^vlan \d/).map(s => +s.h.slice(5))].sort((a, b) => a - b).filter(v => n.hasV(me, v) && !n.trans(me, v) && mine(n, me, v).length), VS = (c, n, a) => a[3] === 'vlan' ? vlans(n, c.n).filter(v => v === +a[4]) : vlans(n, c.n);
const rootT = function (a, n) { if (!n.sw(this.n)) return NOSW(); return '                                        Root    Hello Max Fwd\nVlan                   Root ID          Cost    Time  Age Dly  Root Port\n---------------- -------------------- --------- ----- --- ---  ------------\n' + VS(this, n, a).map(v => { const s = n.stp(v, this.n), r = s.B[s.root], t = n.timers(s.root, v); return P(V4(v), 17) + P(R(r.pr, 5) + ' ' + r.mac, 21) + R(s.D[this.n], 9) + R(t.h, 6) + R(t.m, 4) + R(t.f, 4) + '  ' + shIf(s.rp[this.n]?.i || ''); }).join('\n'); };
ali('show spanning-tree root; show spanning-tree vlan <n> root', rootT);
ali('show spanning-tree blockedports; show spanning-tree vlan <n> blockedports', function (a, n) { if (!n.sw(this.n)) return NOSW(); const L = VS(this, n, a).map(v => [v, mine(n, this.n, v).filter(e => e.st !== 'FWD')]).filter(x => x[1].length); return 'Name                 Blocked Interfaces List\n-------------------- ------------------------------------\n' + L.map(([v, E]) => P(V4(v), 21) + E.map(e => shIf(e.i)).join(', ')).join('\n') + '\n\nNumber of blocked ports (segments) in the system : ' + L.reduce((x, q) => x + q[1].length, 0); });
ali('show spanning-tree inconsistentports', function (a, n) { if (!n.sw(this.n)) return NOSW(); const L = vlans(n, this.n).flatMap(v => mine(n, this.n, v).filter(e => e.inc).map(e => P(V4(v), 21) + P(e.i, 23) + { ROOT: 'Root Inconsistent', LOOP: 'Loop Inconsistent', PVID: 'Port VLAN ID Mismatch' }[e.inc])); return 'Name                 Interface              Inconsistency\n-------------------- ---------------------- ------------------\n' + L.map(l => l + '\n').join('') + '\nNumber of inconsistent ports (segments) in the system : ' + L.length; });
const byIf = (c, n, i) => { const nm = c.d.ports.includes(i) ? n.poName(c.n, i) : i; return vlans(n, c.n).flatMap(v => mine(n, c.n, v).filter(e => e.i === nm).map(e => [v, e])); };
ali('show spanning-tree interface <if>', function (a, n) { if (!n.sw(this.n)) return NOSW(); const L = byIf(this, n, a[3]); return L.length ? 'Vlan                Role Sts Cost      Prio.Nbr Type\n------------------- ---- --- --------- -------- --------------------------------\n' + L.map(([v, e]) => P(V4(v), 20) + P(e.role, 5) + P(sts(e), 4) + P(e.cost, 10) + P(e.pr + '.' + e.no, 9) + ltype(n, this.n, e)).join('\n') : `no spanning tree info available for ${a[3]}`; });
ali('show spanning-tree interface <if> portfast', function (a, n) { if (!n.sw(this.n)) return NOSW(); const L = byIf(this, n, a[3]); return L.length ? L.map(([v, e]) => P(V4(v), 20) + (n.edge(this.n, e.p) ? 'enabled' : 'disabled')).join('\n') : `no spanning tree info available for ${a[3]}`; });
const eDet = (n, me, v, e, s) => { const r = s.B[s.root], w = e.role === 'Desg' || !e.rx ? [s.D[me], me, e.pr + '.' + e.no] : [e.rx[1], Object.keys(s.B).find(x => s.B[x].id === e.rx[2]), Math.floor(e.rx[3] / 1000) + '.' + e.rx[3] % 1000], nm = { Root: 'root', Desg: 'designated', Altn: 'alternate', Back: 'backup' }[e.role], gd = n.L(n.isec(me, e.i), /^spanning-tree guard (root|loop)/)?.[1] || (e.lg ? 'loop' : ''), I = n.isec(me, e.p); return ` Port ${e.no} (${e.i}) of ${V4(v)} is ${nm} ${e.inc ? `broken  (${{ ROOT: 'Root', LOOP: 'Loop', PVID: 'Port VLAN ID' }[e.inc]} Inconsistent)` : e.st === 'FWD' ? 'forwarding' : 'blocking'}\n   Port path cost ${e.cost}, Port priority ${e.pr}, Port Identifier ${e.pr}.${e.no}.\n   Designated root has priority ${r.pr}, address ${r.mac}\n   Designated bridge has priority ${s.B[w[1]].pr}, address ${s.B[w[1]].mac}\n   Designated port id is ${w[2]}, designated path cost ${w[0]}\n   Timers: message age ${e.role === 'Desg' ? 0 : 2}, forward delay 0, hold 0\n   Number of transitions to forwarding state: ${e.st === 'FWD' ? 1 : 0}\n${n.edge(me, e.p) ? '   The port is in the portfast mode\n' : ''}   Link type is point-to-point by default${n.L(I, /^spanning-tree bpduguard enable$/) ? '\n   Bpdu guard is enabled' : ''}${e.fil ? '\n   Bpdu filter is enabled' : ''}${gd ? `\n   ${gd === 'root' ? 'Root' : 'Loop'} guard is enabled on the port` : ''}\n   BPDU: sent ${e.fil ? 0 : e.role === 'Desg' ? 18432 + e.no : 3}, received ${e.fil || !e.rx ? 0 : e.role === 'Desg' ? 2 : 18297 + e.no}`; };
ali('show spanning-tree interface <if> detail', function (a, n) { if (!n.sw(this.n)) return NOSW(); const L = byIf(this, n, a[3]); return L.length ? L.map(([v, e]) => eDet(n, this.n, v, e, n.stp(v, this.n))).join('\n\n') : `no spanning tree info available for ${a[3]}`; });
ali('show spanning-tree detail; show spanning-tree vlan <n> detail', function (a, n) { if (!n.sw(this.n)) return NOSW(); const me = this.n; return VS(this, n, a).map(v => { const s = n.stp(v, me), b = s.B[me], r = s.B[s.root], rp = s.rp[me], t = n.timers(me, v), T = n.timers(s.root, v); return ` ${V4(v)} is executing the ${proto(n, me)} compatible Spanning Tree protocol\n  Bridge Identifier has priority ${b.pr - v}, sysid ${v}, address ${b.mac}\n  Configured hello time ${t.h}, max age ${t.m}, forward delay ${t.f}\n${s.root === me ? '  We are the root of the spanning tree' : `  Current root has priority ${r.pr}, address ${r.mac}\n  Root port is ${rp?.no} (${rp?.i}), cost of root path is ${s.D[me]}`}\n  Topology change flag not set, detected flag not set\n  Number of topology changes 3 last change occurred 02:14:33 ago\n  Times:  hold 1, topology change ${T.m + T.f}, notification 2\n          hello ${T.h}, max age ${T.m}, forward delay ${T.f}\n  Timers: hello 0, topology change 0, notification 0, aging 300\n\n` + mine(n, me, v).map(e => eDet(n, me, v, e, s)).join('\n\n'); }).join('\n\n') || (a[4] ? noV(a[4]) : ''); });
const sha = (s, k = 16) => { let h = 2166136261; return Array.from({ length: k }, (_, i) => { for (const c of s + i) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return '0x' + (h >>> 11 & 255).toString(16).toUpperCase().padStart(2, '0'); }); };
ali('show vtp status', function (a, n) {
  if (!n.sw(this.n)) return NOSW(); const v = n.vtp(this.n), f = n.l3[this.n].filter(f => f.kind === 'svi' && f.ip).sort((a, b) => a.vlan - b.vlan)[0], by = this.d.vby && n.l3[this.d.vby]?.find(f => f.ip)?.ip || '0.0.0.0', V9 = n.secs(this.n, /^vlan \d+$/), h = sha(v.dom + v.pw + v.rev + V9.map(s => s.h + s.l).sort());
  return `VTP Version capable             : 1 to 3\nVTP version running             : ${v.ver}\nVTP Domain Name                 : ${v.dom}\nVTP Pruning Mode                : Disabled\nVTP Traps Generation            : Disabled\nDevice ID                       : ${n.mac(this.n, '')}\nConfiguration last modified by ${by} at 3-1-26 00:14:07\n${v.mode === 'server' ? f ? `Local updater ID is ${f.ip} on interface Vl${f.vlan} (lowest numbered VLAN interface found)\n` : 'Local updater ID is 0.0.0.0 (no valid interface found)\n' : ''}\nFeature VLAN:\n--------------\nVTP Operating Mode                : ${v.mode[0].toUpperCase() + v.mode.slice(1)}\nMaximum VLANs supported locally   : ${this.d.t === 'm' ? 1005 : 255}\nNumber of existing VLANs          : ${V9.length + 5}\nConfiguration Revision            : ${/^(tr|of)/.test(v.mode) ? 0 : v.rev}\nMD5 digest                        : ${h.slice(0, 8).join(' ')}\n                                    ${h.slice(8).join(' ')}`;
});
ali('show vtp password', function (a, n) { if (!n.sw(this.n)) return NOSW(); const p = n.vtp(this.n).pw; return p ? 'VTP Password: ' + p : 'The VTP password is not configured.'; });
const sws = (c, n) => c.d.ports.filter(i => n.isSwp(c.n, i));
ali('show dtp', function (a, n) { return n.sw(this.n) ? `Global DTP information\n        Sending DTP Hello packets every 30 seconds\n        Dynamic Trunk timeout is 300 seconds\n        ${sws(this, n).filter(i => n.adm(this.n, i) !== 'access' && !n.L(n.pcfg(this.n, i), /^switchport nonegotiate$/)).length} interfaces using DTP` : NOSW(); });
ali('show dtp interface <if>', function (a, n) {
  if (!n.sw(this.n)) return NOSW(); const i = a[3], me = this.n; if (!n.isSwp(me, i)) return '% Invalid interface'; const ad = n.adm(me, i), up = n.up(me, i), tk = up && n.mode(me, i) === 'trunk', off = ad === 'access' || !!n.L(n.pcfg(me, i), /^switchport nonegotiate$/), p = n.peer[me + '|' + i], q = up && !off && p && n.sw(p.d) && !n.d[p.d].dumb && n.isSwp(p.d, p.i) && n.adm(p.d, p.i) !== 'access' && !n.L(n.pcfg(p.d, p.i), /^switchport nonegotiate$/), M = { access: 'OFF', trunk: 'ON', 'dynamic auto': 'AUTO', 'dynamic desirable': 'DESIRABLE' }[ad];
  return `DTP information for ${i}:\n  TOS/TAS/TNS:                              ${tk ? 'TRUNK' : 'ACCESS'}/${off && ad === 'trunk' ? 'NONEGOTIATE' : M}/${tk ? 'TRUNK' : 'ACCESS'}\n  TOT/TAT/TNT:                              ${tk ? '802.1Q' : 'NATIVE'}/802.1Q/${tk ? '802.1Q' : '802.1Q'}\n  Neighbor address 1:                       ${q ? n.mac(p.d, p.i).replace(/\./g, '').toUpperCase() : '000000000000'}\n  Neighbor address 2:                       000000000000\n  Hello timer expiration (sec/state):       ${off || !up ? 'never/STOPPED' : '12/RUNNING'}\n  Access timer expiration (sec/state):      ${q && tk && ad !== 'trunk' ? '274/RUNNING' : 'never/STOPPED'}\n  Negotiation timer expiration (sec/state): never/STOPPED\n  Multidrop timer expiration (sec/state):   never/STOPPED\n  FSM state:                                ${!up ? 'S1:OFF' : tk ? 'S6:TRUNK' : 'S2:ACCESS'}\n  # times multi & trunk                     0\n  Enabled:                                  ${up ? 'yes' : 'no'}\n  In STP:                                   no`;
});
const LB = { 'src-mac': ['Source MAC address', 'Source MAC address'], 'dst-mac': ['Destination MAC address', 'Destination MAC address'], 'src-dst-mac': ['Source XOR Destination MAC address', 'Source XOR Destination MAC address'], 'src-ip': ['Source MAC address', 'Source IP address'], 'dst-ip': ['Destination MAC address', 'Destination IP address'], 'src-dst-ip': ['Source XOR Destination MAC address', 'Source XOR Destination IP address'] };
ali('show etherchannel load-balance', function (a, n) { if (!n.sw(this.n)) return NOSW(); const m = n.gl(this.n, /^port-channel load-balance (\S+)/)?.[1] || 'src-mac'; return `EtherChannel Load-Balancing Configuration:\n        ${m}\n\nEtherChannel Load-Balancing Addresses Used Per-Protocol:\nNon-IP: ${LB[m][0]}\n  IPv4: ${LB[m][1]}\n  IPv6: ${LB[m][1]}`; });
const chans = (c, n, re) => { const G1 = {}; for (const i of c.d.ports) { const x = n.cg(c.n, i), p = n.peer[c.n + '|' + i], y = p && n.cg(p.d, p.i); if (x && re.test(x.m)) (G1[x.g] ||= []).push(...(n.raw(c.n, i) && y && re.test(y.m) && !/^(passive,passive|auto,auto)$/.test(x.m + ',' + y.m) ? [[i, p, y]] : [])); } return Object.entries(G1); };
ali('show lacp neighbor', function (a, n) { if (!n.sw(this.n)) return NOSW(); return 'Flags:  S - Device is requesting Slow LACPDUs\n        F - Device is requesting Fast LACPDUs\n        A - Device is in Active mode       P - Device is in Passive mode\n' + chans(this, n, /^(active|passive)$/).map(([g, L]) => `\nChannel group ${g} neighbors\n\nPartner's information:\n\n                  LACP port                        Admin  Oper   Port    Port\nPort      Flags   Priority  Dev ID          Age    key    Key    Number  State\n` + L.map(([i, p, y]) => P(shIf(i), 10) + P(y.m === 'active' ? 'SA' : 'SP', 8) + P(32768, 10) + P(n.mac(p.d, ''), 16) + P('11s', 7) + P('0x0', 7) + P('0x' + (+y.g).toString(16), 7) + P('0x' + (256 + n.pno(p.d, p.i)).toString(16), 8) + (y.m === 'active' ? '0x3D' : '0x3C')).join('\n')).join('\n'); });
ali('show pagp neighbor', function (a, n) { if (!n.sw(this.n)) return NOSW(); return 'Flags:  S - Device is sending Slow hello.  C - Device is in Consistent state.\n        A - Device is in Auto mode.        P - Device learns on physical port.\n' + chans(this, n, /^(auto|desirable)$/).map(([g, L]) => `\nChannel group ${g} neighbors\n          Partner              Partner          Partner         Partner Group\nPort      Name                 Device ID        Port       Age  Flags   Cap.\n` + L.map(([i, p, y]) => P(shIf(i), 10) + P(hn(n, p.d), 21) + P(n.mac(p.d, ''), 17) + P(shIf(p.i), 11) + P('12s', 5) + P(y.m === 'auto' ? 'SAC' : 'SC', 8) + '10001').join('\n')).join('\n'); });
ali('show cdp', function (a, n) { return n.gl(this.n, /^no cdp run$/) ? '% CDP is not enabled' : 'Global CDP information:\n        Sending CDP packets every 60 seconds\n        Sending a holdtime value of 180 seconds\n        Sending CDPv2 advertisements is  enabled'; });
ali('show lldp', function (a, n) { return n.gl(this.n, /^lldp run$/) ? 'Global LLDP Information:\n    Status: ACTIVE\n    LLDP advertisements are sent every 30 seconds\n    LLDP hold time advertised is 120 seconds\n    LLDP interface reinitialisation delay is 2 seconds' : '% LLDP is not enabled'; });
ali('show spanning-tree summary', function (a, n) { if (!n.sw(this.n)) return NOSW(); const me = this.n, on = re => n.gl(me, re) ? 'enabled' : 'disabled', V1 = vlans(n, me), rt = V1.filter(v => n.stp(v, me).root === me), S1 = V1.map(v => { const E = mine(n, me, v), b = E.filter(e => e.st !== 'FWD').length; return [v, b, E.length - b, E.length]; }), row = (x, q) => P(x, 22) + R(q[0], 8) + R(0, 10) + R(0, 9) + R(q[1], 11) + R(q[2], 11), H = '---------------------- -------- --------- -------- ---------- ----------\n'; return `Switch is in ${n.smode(me)} mode\nRoot bridge for: ${rt.length ? rt.map(V4).join(', ') : 'none'}\nExtended system ID           is enabled\nPortfast Default             is ${on(/^spanning-tree portfast default$/)}\nPortFast BPDU Guard Default  is ${on(/^spanning-tree portfast bpduguard default$/)}\nPortfast BPDU Filter Default is ${on(/^spanning-tree portfast bpdufilter default$/)}\nLoopguard Default            is ${on(/^spanning-tree loopguard default$/)}\nEtherChannel misconfig guard is ${n.gl(me, /^no spanning-tree etherchannel guard/) ? 'disabled' : 'enabled'}\nUplinkFast                   is disabled\nBackboneFast                 is disabled\nConfigured Pathcost method used is ${n.gl(me, /^spanning-tree pathcost method long$/) ? 'long' : 'short'}\n\nName                   Blocking Listening Learning Forwarding STP Active\n${H}` + S1.map(q => row(V4(q[0]), q.slice(1))).join('\n') + '\n' + H + row(S1.length + ' vlans', [1, 2, 3].map(k => S1.reduce((x, q) => x + q[k], 0))); });
ali('show errdisable recovery', function (a, n) { if (!n.sw(this.n)) return NOSW(); const on = this.d.g.map(l => /^errdisable recovery cause (\S+)/.exec(l)?.[1]).filter(Boolean); return 'ErrDisable Reason            Timer Status\n-----------------            --------------\n' + ['arp-inspection', 'bpduguard', 'channel-misconfig (STP)', 'dhcp-rate-limit', 'link-flap', 'psecure-violation', 'storm-control', 'udld'].map(x => P(x, 29) + (on.includes('all') || on.includes(x.split(' ')[0]) ? 'Enabled' : 'Disabled')).join('\n') + `\n\nTimer interval: ${n.gl(this.n, /^errdisable recovery interval (\d+)/)?.[1] || 300} seconds\n\nInterfaces that will be enabled at the next timeout:`; });
ali('show ip dhcp snooping binding', function (a, n) { if (!n.sw(this.n)) return NOSW(); const L = n.snoopT(this.n).map(({ x, ip, v, i }) => P(n.mac(x, 'Ethernet0').replace(/\./g, '').match(/../g).join(':').toUpperCase(), 20) + P(ip, 17) + P(n.lease[x].hours >= 1e6 ? 'infinite' : Math.round(n.lease[x].hours * 3600), 12) + P('dhcp-snooping', 15) + P(v, 6) + i); return 'MacAddress          IpAddress        Lease(sec)  Type           VLAN  Interface\n------------------  ---------------  ----------  -------------  ----  --------------------\n' + L.map(l => l + '\n').join('') + 'Total number of bindings: ' + L.length; });
const lldpOn = (n, x, i, w) => n.d[x].phone || !!n.gl(x, /^lldp run$/) && !n.L(n.isec(x, i), new RegExp(`^no lldp ${w}$`)), lldp = (c, n) => c.d.ports.filter(i => { const p = n.peer[c.n + '|' + i]; return p && n.raw(c.n, i) && (!n.d[p.d].pc || n.d[p.d].phone) && !n.d[p.d].lock && lldpOn(n, c.n, i, 'receive') && lldpOn(n, p.d, p.i, 'transmit'); }).map(i => [i, n.peer[c.n + '|' + i]]), lport = (n, p) => n.d[p.d].phone ? sep(n, p.d).slice(3) + ':P1' : shIf(p.i), lcap = t => t === 'r' ? 'R' : t === 'm' ? 'B,R' : t === 'p' ? 'B,T' : 'B';
const lldpT = function (a, n) { if (!n.gl(this.n, /^lldp run$/)) return '% LLDP is not enabled'; const L = lldp(this, n).filter(([i]) => !a[3] || i === a[3]); return 'Capability codes:\n    (R) Router, (B) Bridge, (T) Telephone, (C) DOCSIS Cable Device\n    (W) WLAN Access Point, (P) Repeater, (S) Station, (O) Other\n\nDevice ID           Local Intf     Hold-time  Capability      Port ID\n' + L.map(([i, p]) => P(hn(n, p.d).slice(0, 20), 20) + P(shIf(i), 15) + P(120, 11) + P(lcap(n.d[p.d].t), 16) + lport(n, p) + '\n').join('') + '\nTotal entries displayed: ' + L.length; };
ali('show lldp neighbors; show lldp neighbors <if>', lldpT);
ali('show lldp neighbors detail; show lldp neighbors <if> detail', function (a, n) { if (!n.gl(this.n, /^lldp run$/)) return '% LLDP is not enabled'; const L = lldp(this, n).filter(([i]) => a[3] === 'detail' || i === a[3]); return L.map(([i, p]) => { const x = n.d[p.d], ip = n.l3[p.d].find(f => f.ip)?.ip; return `------------------------------------------------\nLocal Intf: ${shIf(i)}\nChassis id: ${x.phone && ip ? ip : n.mac(p.d, x.pc ? 'Ethernet0' : '')}\nPort id: ${lport(n, p)}\nPort Description: ${x.phone ? 'SW PORT' : p.i}\nSystem Name: ${hn(n, p.d)}\n\nSystem Description: \n${x.phone ? 'Cisco IP Phone ' + phm(n, p.d) : 'Cisco IOS Software'}\n\nTime remaining: 104 seconds\nSystem Capabilities: ${x.phone ? 'B,T' : x.t === 'r' ? 'B,R' : 'B'}\nEnabled Capabilities: ${lcap(x.t)}\nManagement Addresses:\n${ip ? '    IP: ' + ip : '    - not advertised'}\nVlan ID: ${n.isSwp(p.d, p.i) ? n.nat1(p.d, p.i) : '- not advertised'}` + (x.phone ? `\n\nMED Information:\n\n    MED Codes:\n          (NP) Network Policy, (LI) Location Identification\n\n    Device type: Endpoint Class III\n    Network Policy(Voice): VLAN ${n.pvl(p.d) || 'untagged'}, tagged, Layer-2 priority: 5, DSCP: 46`.replace('VLAN untagged, tagged', 'untagged') : ''); }).join('\n') + `\n\nTotal entries displayed: ${L.length}`; });
ali('show debugging', function () { return this.d.dbg ? 'Spanning Tree:\n  Spanning Tree event debugging is on' : ''; });
/* политика RA Guard и где она стоит */
ali('show ipv6 nd raguard policy; show ipv6 nd raguard policy <w>', function (a, n) {
  if (!n.sw(this.n)) return NOSW(); const re = /^ipv6 nd raguard(?: attach-policy(?: (?!vlan )(\S+))?)?(?: vlan (\S+))?$/, T = this.d.s.filter(s => /^(interface|vlan configuration) /.test(s.h)).map(s => { const m = n.L(s, re); return m && { v: s.h[0] === 'v', to: s.h[0] === 'v' ? 'vlan ' + s.h.slice(19) : shIf(s.h.slice(10)), p: m[1] || 'default', r: m[2] || 'all' }; }).filter(Boolean), W = [...new Set([...n.secs(this.n, /^ipv6 nd raguard policy /).map(s => s.h.slice(23)), ...T.filter(t => t.p === 'default').map(t => t.p)])];
  if (a[5] && !W.includes(a[5])) return `% Policy ${a[5]} does not exist`; return W.filter(p => !a[5] || p === a[5]).map(p => { const L = T.filter(t => t.p === p), s = n.sec(this.n, 'ipv6 nd raguard policy ' + p), role = n.L(s, /^device-role (\S+)/)?.[1] || 'host'; return `Policy ${p} configuration: \n${n.L(s, /^trusted-port$/) ? '  trusted-port\n' : ''}  device-role ${role}` + (L.length ? `\nPolicy ${p} is applied on the following targets: \nTarget               Type  Policy               Feature        Target range\n` + L.map(t => P(t.to, 21) + P(t.v ? 'VLAN' : 'PORT', 6) + P(p, 21) + P('RA guard', 15) + 'vlan ' + t.r).join('\n') : ''); }).join('\n\n');
});
ali('show privilege', function () { return 'Current privilege level is ' + (this.priv ? 15 : this.lvl || 1); });
const psClear = function (a, n) { for (const s of n.secs(this.n, /^interface /)) if (!a[4] || s.h.slice(10) === a[4]) s.l = s.l.filter(l => !/^switchport port-security mac-address sticky [\da-f]/.test(l)); n.touch(); n.S; return ''; };
ali('clear port-security sticky; clear port-security sticky interface <if>; clear port-security all', psClear);

/* ================= этап 2: AAA, 802.1X, DAI, NTP, syslog, SNMP, VRRP, track, QoS, удалённый доступ ================= */
const { SEV, sevOf, dscpN } = G.NetSim, PRE = [], WLP = new Set(); /* PRE: первыми смотрят на строку конфигурации. WLP: шаблоны только для контроллера Wi-Fi */
const LV = SEV.join('|'), ACT = 'action authorize vlan <n>', MD = '= md5 key-string <w>';
EXEC.push('show aaa servers', 'show radius server-group all', 'show tacacs', 'test aaa group <w> <w> <w> legacy|new-code', 'show dot1x all', 'show dot1x interface <if>', 'show dot1x interface <if> details', 'show authentication sessions', 'show authentication sessions interface <if>', 'show authentication sessions interface <if> details', 'clear authentication sessions', 'clear authentication sessions interface <if>', 'show ip arp inspection', 'show ip arp inspection vlan <vl>', 'show ip arp inspection interfaces', 'show ip arp inspection statistics', 'show arp access-list', 'show ip source binding', 'show login', 'show ntp status', 'show ntp associations', 'show clock detail', 'show vrrp', 'show vrrp brief', 'show track', 'show track <n>', 'show track brief', 'show ip sla summary', 'show ip sla statistics', 'show ip sla statistics <n>', 'show ip sla configuration', 'show class-map', 'show policy-map', 'show policy-map <w>', 'show policy-map interface', 'show policy-map interface <if>', 'show mls qos', 'show mls qos interface <if>', 'show snmp', 'show snmp location', 'show snmp contact', 'show snmp community', 'show snmp user', 'show snmp group', 'show snmp host', 'show crypto ikev2 sa', 'show crypto ikev2 session', 'show ip local pool', 'enable <n>', 'ping', 'traceroute', 'copy running-config ftp:|scp:', 'copy startup-config ftp:|scp:', 'copy ftp:|scp: running-config|startup-config');
{ const drop = ['aaa authentication login default = local', 'aaa authorization exec default = local']; for (const x of drop) { const i = GL.indexOf(x); if (i >= 0) GL.splice(i, 1); } }
const TK4 = ['<ifip>', '<if> <ip>'].flatMap(x => ['', ' <n>', ' name <w>', ' <n> name <w>'].map(a => `ip route <ip> <mask> ${x}${a} track <n>`));
GL.splice(GL.length - 2, 0, 'line vty <n>', 'aaa authentication login|dot1x <w> = <line>', 'aaa authentication enable default = <line>', 'aaa authorization exec|network <w> = <line>', 'aaa authorization console', 'aaa authorization commands <n> <w> = <line>', 'aaa accounting exec|dot1x|network <w> = <line>', 'aaa accounting commands <n> <w> = <line>', 'aaa session-id common', 'aaa group server radius|tacacs+ <w>', 'radius server <w>', 'tacacs server <w>', 'radius-server host <ip> key <w>', 'radius-server host <ip> auth-port <n> acct-port <n> key <w>', 'radius-server key = <w>', 'radius-server key = 7 <w>', 'radius-server timeout|retransmit|deadtime = <n>', 'radius-server vsa send authentication', 'tacacs-server host <ip> key <w>', 'tacacs-server key = <w>', 'tacacs-server key = 7 <w>', 'ip radius source-interface = <if>', 'ip tacacs source-interface = <if>', 'dot1x system-auth-control', 'security passwords min-length = <n>', 'privilege exec level <n> <line>', 'login block-for = <n> attempts <n> within <n>', 'login on-failure log', 'login on-success log', 'enable secret = 8|9 <w>', 'enable algorithm-type md5|sha256|scrypt secret <w>',
  'ip arp inspection vlan <vl>', 'ip arp inspection validate = <line>', 'ip arp inspection filter <w> vlan <vl>', 'ip arp inspection filter <w> vlan <vl> static', 'arp access-list <w>', 'ip source binding <mac> vlan <n> <ip> interface <if>', 'ip dhcp snooping information option allow-untrusted', 'ip dhcp relay information trust-all',
  ...['server', 'peer'].flatMap(k => ['', ' key <n>', ' prefer', ' key <n> prefer', ' source <if>'].map(t => `ntp ${k} <ip>${t}`)).filter(p => !GL.includes(p)), 'ntp master', 'ntp master = <n>', 'ntp source = <if>', 'ntp authenticate', 'ntp authentication-key <n> md5 <w>', 'ntp authentication-key <n> md5 <w> <n>', 'ntp trusted-key <n>', 'ntp trusted-key <n> - <n>', 'ntp access-group peer|serve|serve-only|query-only <w>', 'clock timezone = <w> <int>', 'clock timezone = <w> <int> <n>', 'clock summer-time = <line>',
  'logging <ip>', 'logging trap = ' + LV, 'logging trap = <n>', 'logging source-interface = <if>', 'logging on', 'logging console', 'logging console = ' + LV, 'logging monitor = ' + LV, 'logging buffered = <N>', 'logging buffered = <N> ' + LV, 'logging buffered = <N> <n>', 'logging buffered = ' + LV, 'logging facility = <w>', 'logging origin-id = <w>', 'service timestamps log|debug = <line>', 'service sequence-numbers', 'snmp-server community <w> = <line>', 'snmp-server community <w>', 'snmp-server group <w> v3 = <line>', 'snmp-server user <w> <w> v3 = <line>', 'snmp-server view <w> <w> included|excluded', 'snmp-server host <ip> <line>', 'snmp-server enable traps', 'snmp-server enable traps <line>', 'snmp-server location|contact = <line>', 'snmp-server trap-source = <if>',
  'track <n> interface <if> line-protocol', 'track <n> interface <if> ip routing', 'track <n> ip sla <n>', 'track <n> ip sla <n> reachability|state', 'track <n> ip route <ip> <mask> reachability', 'track <n> list boolean and|or', 'track <n>', 'ip sla <n>', 'ip sla schedule <n> = <line>', ...TK4,
  'class-map <w>', 'class-map match-any|match-all <w>', 'policy-map <w>', 'mls qos', 'mls qos map cos-dscp = <n> <n> <n> <n> <n> <n> <n> <n>',
  'ip local pool <w> <ip> <ip>', 'crypto ikev2 authorization policy <w>', 'crypto ikev2 profile <w>', 'crypto ikev2 proposal <w>', 'crypto ikev2 policy <w>', 'interface <if> type tunnel', 'ip ftp username|password = <w>', 'ip ftp password = 7 <w>', 'ip ftp source-interface = <if>', 'ip tftp source-interface = <if>', 'ip scp server enable');
IFS.push('authentication port-control = auto|force-authorized|force-unauthorized', 'authentication host-mode = single-host|multi-domain|multi-auth|multi-host', 'authentication order = <line>', 'authentication priority = <line>', 'authentication event fail = ' + ACT, 'authentication event no-response = ' + ACT, 'authentication event server dead = ' + ACT, 'authentication violation = restrict|shutdown|protect|replace', 'authentication periodic', 'authentication open', 'dot1x pae = authenticator', 'dot1x port-control = auto|force-authorized|force-unauthorized', 'dot1x timeout tx-period = <n>', 'mab', 'ip arp inspection trust', 'ip arp inspection limit rate = <n>', 'service-policy input|output = <w>', 'mls qos trust', 'mls qos trust dscp|cos', 'mls qos trust device cisco-phone', 'mls qos cos = <n>');
IFR.push('ip dhcp relay information trusted', 'standby <n> authentication ' + MD, 'standby <n> authentication = text <w>', 'standby <n> authentication = <w>', 'standby <n> track <n>', 'standby <n> track <n> decrement <n>', 'standby <n> track <if>', 'standby <n> track <if> <n>', 'standby <n> name = <w>', 'standby <n> timers = <n> <n>', 'standby <n> ip', 'vrrp <n> ip = <ip>', 'vrrp <n> priority = <n>', 'vrrp <n> preempt', 'vrrp <n> track <n>', 'vrrp <n> track <n> decrement <n>', 'vrrp <n> authentication ' + MD, 'vrrp <n> authentication = text <w>', 'vrrp <n> timers advertise = <n>', 'vrrp <n> description = <w>', 'ip unnumbered = <if>', 'ntp disable');
const MTH = ['dscp', 'ip dscp', 'precedence', 'ip precedence', 'cos'].map(x => `match ${x} <line>`);
Object.assign(SUB, {
  radsrv: ['address ipv4 = <ip>', 'address ipv4 = <ip> auth-port <n>', 'address ipv4 = <ip> auth-port <n> acct-port <n>', 'key = <w>', 'key = 0|7 <w>', 'timeout = <n>', 'retransmit = <n>', 'port = <n>', 'single-connection'], aaagrp: ['server name <w>', 'server <ip>', 'server-private <ip> key <w>', 'server-private <ip> auth-port <n> acct-port <n> key <w>', 'ip radius source-interface = <if>', 'ip tacacs source-interface = <if>', 'deadtime = <n>'],
  aacl: ['permit|deny ip host <ip> mac host <mac>', 'permit|deny ip host <ip> mac any', 'permit|deny ip any mac host <mac>', 'permit|deny ip any mac any'], track: ['delay up <n>', 'delay down <n>', 'delay up <n> down <n>', 'object <n>', 'object <n> not'], sla: ['icmp-echo = <ip>', 'icmp-echo = <ip> source-interface <if>', 'icmp-echo = <ip> source-ip <ip>', 'tcp-connect = <ip> <n>', 'frequency = <n>', 'timeout = <n>', 'threshold = <n>', 'tag = <w>'],
  cmapq: [...MTH, 'match access-group name <w>', 'match access-group <n>', 'match protocol <w>', 'match any', 'description <line>'], pmap: ['class <w>', 'description <line>', 'priority', 'priority <n>', 'priority percent <n>', 'bandwidth <n>', 'bandwidth percent <n>', 'bandwidth remaining percent <n>', 'police <line>', 'shape average <n>', 'set dscp <w>', 'set ip dscp <w>', 'set cos <n>', 'fair-queue', 'random-detect', 'random-detect dscp-based', 'service-policy <w>'],
  ipol: ['pool = <w>', 'dns = <ip>', 'dns = <ip> <ip>', 'netmask = <mask>', 'def-domain = <w>', 'route set access-list = <w>', 'route set interface'], iprof: ['match identity remote any', 'match identity remote key-id = <w>', 'match address local = <ip>', 'identity local dn', 'identity local address = <ip>', 'identity local fqdn = <w>', 'authentication local = rsa-sig|pre-share', 'authentication remote = anyconnect-eap aggregate', 'pki trustpoint = <w>', 'aaa authentication anyconnect-eap = <w>', 'aaa authorization group anyconnect-eap list = <w> <w>', 'aaa authorization user anyconnect-eap cached', 'virtual-template = <n>', 'dpd = <n> <n> periodic|on-demand', 'anyconnect profile = <w>'], iprop: ['encryption = <line>', 'integrity = <line>', 'group = <line>', 'prf = <line>'], ikpol: ['proposal = <w>', 'match fvrf any'],
});
SUB.line.push('login authentication = <w>', 'authorization exec = <w>', 'transport output = <line>', 'transport preferred = none'); SUB.prof.push('set ikev2-profile = <w>');
HDR.unshift([/^(radius|tacacs) server /, 'radsrv'], [/^aaa group server /, 'aaagrp'], [/^arp access-list /, 'aacl'], [/^track /, 'track'], [/^ip sla \d+ $/, 'sla'], [/^class-map /, 'cmapq'], [/^policy-map /, 'pmap'], [/^crypto ikev2 authorization policy /, 'ipol'], [/^crypto ikev2 profile /, 'iprof'], [/^crypto ikev2 proposal /, 'iprop'], [/^crypto ikev2 policy /, 'ikpol']);
Object.assign(PRM, { radsrv: 'config-radius-server', aaagrp: 'config-sg-radius', aacl: 'config-arp-nacl', track: 'config-track', sla: 'config-ip-sla', cmapq: 'config-cmap', pmap: 'config-pmap', ipol: 'config-ikev2-author-policy', iprof: 'config-ikev2-profile', iprop: 'config-ikev2-proposal', ikpol: 'config-ikev2-policy' });
for (const p of ['logging on', 'logging console', 'aaa session-id common', 'ip sla <n>', 'mls qos trust', ...TK4.filter(p => / name /.test(p)), 'copy ftp:|scp: running-config|startup-config', 'crypto ikev2 policy <w>', 'enable <n>']) QUIET.add(p);
const METH = /^(group \S+|local|local-case|enable|line|none|if-authenticated)( (group \S+|local|local-case|enable|line|none|if-authenticated))*$/;
/* правила отдельных строк. undefined: дальше обычный путь */
PRE.push(function (g, neg, r, raw) {
  const d = this.d, n = this.net, Q = n.quiet, o = r.out || []; let txt = r.txt || r.part || ''; const sh = (L, re) => { for (let k = L.length; k--;) if (re.test(L[k])) L.splice(k, 1); }, put = (L, t, re) => { if (re) sh(L, re); if (!neg) L.push(t); return ''; }, q = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), bad = () => this.err({ pos: raw.search(/\S+\s*$/) }, raw);
  if (!g) {
    const L = this.sec.l;
    if (this.m === 'if') {
      if (/^interface Virtual-Template/.test(this.sec.h) && txt === 'shutdown') return undefined;
      if (/^mls qos trust( dscp| cos)?$/.test(txt)) return put(L, txt === 'mls qos trust' ? 'mls qos trust cos' : txt, /^mls qos trust( dscp| cos)?$/);
      if (/^(standby|vrrp) \d+ preempt/.test(txt) && txt[0] === 'v') { sh(L, new RegExp(`^no ${txt}`)); if (neg) L.push('no ' + txt); return ''; }
      let m = /^((?:standby|vrrp) \d+ track \S+)/.exec(txt); if (m) return put(L, txt, new RegExp(`^${q(m[1])}( |$)`));
      if (/^vrrp \d+ ip /.test(txt) && !neg && !Q && n.gl(this.n, /^fhrp version vrrp v3$/)) return '% VRRPv2 is disabled'; if (/^service-policy /.test(txt) && !neg) { if (!Q && !n.sec(this.n, 'policy-map ' + o[2])) return `% policy map ${o[2]} not configured`; if (!Q && o[1] === 'output') {
          const policy = n.sec(this.n, 'policy-map ' + o[2]);
          const total = policy.l.reduce((v, l) => v + +(/^(?:priority|bandwidth) percent (\d+)/.exec(l)?.[1] || 0), 0);
          if (total > 100) return '% Total bandwidth exceeds 100 percent';
        }
        return put(L, txt, new RegExp(`^service-policy ${o[1]} `)); }
      if (/^vrrp \d+$/.test(txt) && neg) { sh(L, new RegExp(`^(no )?${txt} `)); return ''; } if (/^standby \d+ ip$/.test(txt)) return neg ? put(L, '', new RegExp(`^${txt} `)) : '% Incomplete command.';
      if (/^(authentication|dot1x) /.test(txt) && /port-control/.test(txt) && !neg && !Q && n.adm(this.n, this.sec.h.slice(10)) !== 'access') return '% Command rejected: ' + shIf(this.sec.h.slice(10)) + ': 802.1X can be configured only on a static access port'; if (/^dot1x port-control/.test(txt)) { txt = txt.replace('dot1x', 'authentication'); return put(L, txt, /^authentication port-control/); }
      return undefined;
    }
    if (this.m === 'line' && /^login( local)?$/.test(txt) && d.g.includes('aaa new-model')) return Q || LAX || neg ? '' : '% AAA is enabled. Command not supported. Use an aaa authentication methodlist';
    if (this.m === 'radsrv' || this.m === 'aaagrp') { if (/^key /.test(txt)) return put(L, txt.replace(/^key 0 /, 'key '), /^key /); if (/^address ipv4/.test(txt) && /^radius/.test(this.sec.h) && !neg) return put(L, `address ipv4 ${o[2]} auth-port ${o[4] || 1645} acct-port ${o[6] || 1646}`, /^address ipv4/); return undefined; }
    if (this.m === 'cmapq' && !neg) { if (/^match (ip )?dscp /.test(txt)) { const w = o[o.length - 1].split(' '); if (w.some(x => dscpN(x) === undefined || dscpN(x) > 63)) return bad(); txt = txt.replace(/\d+/g, x => Object.keys(G.NetSim.DSCP).find(k => k !== 'default' && G.NetSim.DSCP[k] === +x) || x); } if (!L.includes(txt)) L.push(txt); return ''; }
    if (this.m === 'pmap') {
      if (/^class /.test(txt)) { const i = L.findIndex(l => l === txt); if (neg) { if (i >= 0) { let j = i + 1; while (L[j] && !/^class /.test(L[j])) j++; L.splice(i, j - i); } this.cls = null; return ''; } if (!Q && o[1] !== 'class-default' && !n.secs(this.n, /^class-map /).some(s => s.h.split(' ').pop() === o[1])) return `% class map ${o[1]} not configured`; if (i < 0) { const df = L.indexOf('class class-default'); if (df >= 0) L.splice(df, 0, txt); else L.push(txt); } this.cls = txt; return ''; }
      if (/^description/.test(txt)) { sh(L, /^description/); if (!neg) L.unshift(txt); return ''; } const i = L.indexOf(this.cls); if (i < 0) return bad(); let j = i + 1; const k = /^set/.test(txt) ? /^set (ip )?dscp/.test(txt) ? /^set (ip )?dscp/ : /^set cos/ : new RegExp('^' + q(txt.split(' ')[0]) + '( |$)'); while (L[j] && !/^class /.test(L[j])) { if (k.test(L[j])) L.splice(j, 1); else j++; } if (neg) return '';
      if (/^set (ip )?dscp/.test(txt)) { const v = dscpN(o[o.length - 1]); if (v === undefined) return bad(); } if (/^shape average/.test(txt) && +o[2] < 8000) return bad(); if (/^police/.test(txt)) { const b = /(\d+)/.exec(txt); if (!b || +b[1] < 8000) return bad(); txt = 'police cir ' + b[1]; } if (/^(priority|bandwidth)/.test(txt) && this.cls === 'class class-default' && txt[0] === 'p') return '%  Class-default is not allowed to have priority feature'; if (/^service-policy/.test(txt) && !Q && !n.sec(this.n, 'policy-map ' + o[1])) return `% policy map ${o[1]} not configured`;
      L.splice(j, 0, txt); return '';
    }
    if (this.m === 'iprof' && /^aaa authorization group/.test(txt)) return put(L, txt, /^aaa authorization group/); return undefined;
  }
  let m; if (/^interface \S+ type tunnel$/.test(txt)) { r.txt = txt.replace(/ type tunnel$/, ''); r.out = o.slice(0, 2); return undefined; }
  if (/^aaa /.test(txt) && !/^aaa (new-model|session-id|group)/.test(txt)) { if (!neg && !Q && !d.g.includes('aaa new-model')) return this.err({ pos: raw.search(/\S+/) + 4 }, raw); const L = o[o.length - 1]; if (!neg && /^aaa (authentication|authorization) (login|dot1x|enable|exec|network) /.test(txt) && !METH.test(L)) return bad(); return undefined; }
  if (txt === 'aaa new-model' && neg) { const had = d.g.includes(txt); d.g = d.g.filter(l => !/^aaa /.test(l)); if (had) for (const s of d.s) if (/^line /.test(s.h)) { sh(s.l, /^(login authentication|authorization) /); if (/^line vty/.test(s.h) && !s.l.some(l => /^(no )?login/.test(l))) s.l.push('login'); } d.s = d.s.filter(s => !/^aaa group/.test(s.h)); return ''; }
  /* с AAA строк login и login local на линиях больше нет: способ входа задаёт список default; после no aaa new-model остаётся голый login */
  if (txt === 'aaa new-model') for (const s of d.s) if (/^line /.test(s.h)) sh(s.l, /^(no )?login( local)?$/); if (txt === 'aaa session-id common') return '';
  if (/^enable algorithm-type/.test(txt)) { if (neg) return ''; const t = { md5: 5, sha256: 8, scrypt: 9 }[o[2]]; return this.minPw(o[4]) || (d.own = this.auto ? d.own : 1, put(d.g, `enable secret ${t} ${pwx(o[4], t)}`, /^enable secret /)); }
  if (/^(enable|username \S+)/.test(txt) && !neg && !Q) { const w = /(?:secret|password) (?:0 )?([^\s$]+)$/.exec(txt)?.[1], e = w && !/(?:secret|password) [5789] /.test(txt) && this.minPw(w); if (e) return e; }
  if (m = /^username (\S+)(?: privilege (\d+))? algorithm-type (\S+) secret (\S+)$/.exec(txt)) { const t = { md5: 5, sha256: 8, scrypt: 9 }[m[3]]; if (!t) return bad(); if (neg) return put(d.g, '', new RegExp(`^username ${q(m[1])} `)); return put(d.g, `username ${m[1]}${m[2] ? ' privilege ' + m[2] : ''} secret ${t} ${pwx(m[4], t)}`, new RegExp(`^username ${q(m[1])} `)); }
  if (m = /^ip arp inspection vlan (\S+)$/.exec(txt)) { if (!n.sw(this.n)) return NOSW(); const S = new Set(d.g.flatMap(l => /^ip arp inspection vlan /.test(l) ? [...vlist(l.split(' ')[4])] : [])); for (const v of vlist(m[1])) neg ? S.delete(v) : S.add(v); sh(d.g, /^ip arp inspection vlan /); if (S.size) d.g.push('ip arp inspection vlan ' + vstr(S)); return ''; }
  if (m = /^ntp (server|peer) (\S+)/.exec(txt)) return put(d.g, txt, new RegExp(`^ntp (server|peer) ${q(m[2])}( |$)`)); if (/^ntp master/.test(txt)) return put(d.g, txt, /^ntp master/);
  if (m = /^ntp authentication-key (\d+)/.exec(txt)) return put(d.g, o[5] ? txt : `ntp authentication-key ${m[1]} md5 ${pw7(o[4] || '')} 7`, new RegExp(`^ntp authentication-key ${m[1]} `)); if (m = /^ntp access-group (\S+)/.exec(txt)) return put(d.g, txt, new RegExp(`^ntp access-group ${m[1]} `));
  if (/^logging \d/.test(txt)) return put(d.g, 'logging host ' + o[1], new RegExp(`^logging host ${q(o[1])}$`)); if (txt === 'logging on') { sh(d.g, /^no logging on$/); if (neg) d.g.push('no logging on'); return ''; } if (txt === 'logging console' && neg) { sh(d.g, /^(no )?logging console/); d.g.push('no logging console'); return ''; } if (/^logging console/.test(txt)) { sh(d.g, /^(no )?logging console/); if (o[2]) d.g.push(txt); return ''; }
  if (/^logging (trap|buffered)/.test(txt) && !neg) { const w = txt.split(' ').map((x, i) => i > (o[1] === 'trap' ? 1 : 2) && /^[0-7]$/.test(x) ? SEV[+x] : x).join(' '); if (o[1] === 'buffered' && /^\d+$/.test(o[2]) && !(+o[2] >= 4096)) { if (+o[2] < 8 && !o[3]) return put(d.g, 'logging buffered ' + SEV[+o[2]], /^logging buffered/); return bad(); } return put(d.g, w === 'logging trap informational' ? 'logging trap informational' : w, new RegExp(`^logging ${o[1]}`)); }
  if (m = /^snmp-server community (\S+)(?: (.*))?$/.exec(txt)) { const x = /^(?:view (\S+) ?)?(ro|rw)?(?: ?(\S+))?$/i.exec(m[2] || ''); if (!neg && !x) return bad(); return put(d.g, `snmp-server community ${m[1]}${x?.[1] ? ' view ' + x[1] : ''} ${(x?.[2] || 'ro').toUpperCase()}${x?.[3] ? ' ' + x[3] : ''}`, new RegExp(`^snmp-server community ${q(m[1])}( |$)`)); }
  if (m = /^snmp-server user (\S+) (\S+) v3 ?(.*)$/.exec(txt)) { const x = /^(?:auth (md5|sha) (\S+)(?: priv (aes (?:128|192|256)|3des|des) (\S+))?)?(?: ?access (\S+))?$/i.exec(m[3]); if (!neg && !x) return bad(); if (!neg && !Q && [x[2], x[4]].some(w => w && w.length < 8)) return '% Password too short. It should be at least 8 characters long.'; const L = put(d.g, txt.trim(), new RegExp(`^snmp-server user ${q(m[1])} `)); return neg || Q ? L : 'Configuring snmpv3 USM user, persisting snmpEngineBoots. Please Wait...'; }
  if (m = /^snmp-server host (\S+) (.*)$/.exec(txt)) return put(d.g, `snmp-server host ${m[1]} ${m[2].replace(/^traps /, '')}`, new RegExp(`^snmp-server host ${q(m[1])} `)); if (/^snmp-server enable traps/.test(txt)) return put(d.g, txt, neg ? new RegExp('^' + q(txt) + '( |$)') : new RegExp('^' + q(txt) + '$')); if (/^snmp-server$/.test(txt) && neg) { sh(d.g, /^snmp-server/); return ''; }
  if (m = /^track (\d+)(.*)$/.exec(txt)) { const i = d.s.findIndex(s => s.h.startsWith(`track ${m[1]} `)); if (neg) { if (i >= 0) d.s.splice(i, 1); return ''; } let h = txt.replace(/^(track \d+ ip sla \d+)$/, '$1 state'); if (!m[2]) { if (i < 0) return '% Track object does not exist'; h = d.s[i].h; } if (i >= 0) d.s[i].h = h; else d.s.push({ h, l: [] }); this.sec = d.s.find(s => s.h === h); this.m = 'track'; return ''; }
  if (/^ip sla schedule/.test(txt)) { if (!neg && !Q && !n.sec(this.n, 'ip sla ' + o[3])) return `% Entry ${o[3]} does not exist`; return put(d.g, txt, new RegExp(`^ip sla schedule ${o[3]} `)); } if (m = /^ip sla (\d+)$/.exec(txt)) { if (neg) { sh(d.g, new RegExp(`^ip sla schedule ${m[1]} `)); return undefined; } if (!Q && n.gl(this.n, new RegExp(`^ip sla schedule ${m[1]} `))) return 'Entry already running and cannot be modified\n        (only can delete (no) and start over)\n        (check to see if the probe has finished exiting)'; return undefined; }
  if (m = /^class-map (?:match-(\w+) )?(\S+)$/.exec(txt)) { const s = n.secs(this.n, /^class-map /).find(s => s.h.split(' ').pop() === m[2]); r.txt = s && (neg || !m[1]) ? s.h : `class-map match-${m[1] || 'all'} ${m[2]}`; if (s && m[1] && !neg) s.h = r.txt; if (neg && s && n.secs(this.n, /^policy-map /).some(p => p.l.includes('class ' + m[2]))) return `% Class-map ${m[2]} is being used`; return undefined; } if (/^policy-map /.test(txt)) this.cls = null;
  if (m = /^ip local pool (\S+)/.exec(txt)) return put(d.g, txt, new RegExp(`^ip local pool ${q(m[1])} `)); if (/^mls qos/.test(txt) && !n.sw(this.n)) return NOSW(); if (/^privilege exec level/.test(txt)) { const w = o[o.length - 1]; return put(d.g, txt, new RegExp(`^privilege exec level \\d+ ${q(neg && /^\d+ /.test(w) ? w.replace(/^\d+ /, '') : w)}$`)); } if (/^security passwords min-length/.test(txt) && !neg && +o[3] > 16) return bad(); if (/^ip ftp password/.test(txt) && !neg) return put(d.g, 'ip ftp password ' + (o[4] ? '7 ' + o[4] : o[3]), /^ip ftp password/);
  if (/^service timestamps/.test(txt)) return put(d.g, txt, new RegExp(`^service timestamps ${o[2]}`)); return undefined;
});
/* ssh -l имя адрес и прочие ключи: дальше разбор знает только «ssh имя@адрес» */
const sshN = line => {
  const t = line.trim().split(/\s+/), o = [t[0]]; let u = '', h = ''; for (let i = 1; i < t.length; i++) { const m = /^-(.*?)([bcDEeFIiJLlmOopQRSWw])(.*)$/.exec(t[i]); if (t[i][0] !== '-') h ||= t[i]; else if (m) { const v = m[3] || t[++i] || ''; if (m[2] === 'l') u ||= v; } else if (/^-[46]$/.test(t[i])) o.push(t[i]); }
  return h ? [...o, u ? u + '@' + h.replace(/^.*@/, '') : h].join(' ') : line;
};
Object.assign(Cli.prototype, {
  minPw(w) { const k = +(this.net.gl(this.n, /^security passwords min-length (\d+)/)?.[1] || 0); return !this.net.quiet && w && w.length < k ? `% Password too short - must be at least ${k} characters. Password configuration failed` : ''; },
  /* вход по SSH или Telnet: пароль спрашиваем по-настоящему, потом открывается сессия. Вход из окна захвата и быстрые прогоны вопросов не задают */
  into(x, user, port, from) {
    const n = this.net, m = x.f.dev, pc = this.pc; if (n.d[m].pc || port !== 22 && port !== 23) return null; if (port === 22 && !user) return `${pc ? `Connected to ${from}.\n` : ''}SSH-2.0-Cisco-1.25\n` + (pc ? '' : `\n[Connection to ${from} closed by foreign host]`); if (this.auto || G.GAME_FAST) return null;
    const ssh = port === 22, w = ssh ? 'ssh' : 'telnet', s = n.vtyS(m)[0], aaa = !!n.gl(m, /^aaa new-model$/), named = ssh || aaa || !!n.L(s, /^login local$/), end = ssh && pc ? '' : pc ? '\nConnection to host lost.' : `[Connection to ${from} closed by foreign host]`; let u = user, k = 0;
    const who = ssh || !pc ? '' : tr(`\n(Забыл пароль? Открой вкладку ${m}, это консольный кабель:\nтам его можно задать заново.)`, `\n(Forgot the password? Open the ${m} tab, it is the console cable:\nyou can set a new one there.)`), help = who || tr(`\n(Забыл пароль? Открой вкладку ${m}, это консольный кабель:\nтам видно, какие имена заведены, и пароль можно задать заново.)`, `\n(Forgot the password? Open the ${m} tab, it is the console cable:\nyou can see the usernames there and set a new password.)`);
    const inn = lvl => { this.enter_(m, { ip: from, port, ssh, user: u || '', src: x.f.p.src, own: pc ? n.S.l3[this.n][0].ip : '' }, lvl); return [ssh ? bnr(n, m, 'motd') : '', bnr(n, m, 'exec')].filter(Boolean).join('\n') || '\n'; }, head = [ssh ? '' : bnr(n, m, 'motd'), bnr(n, m, 'login')].filter(Boolean).join('\n');
    const pass = () => { this.ask = { q: pc && ssh ? `${u}@${from}'s password: ` : 'Password: ', secret: 1, f: p => {
      const r = n.d[m].lock ? { r: 'reject' } : n.S.login(m, u, p, w); if (r.ok) return inn(r.lvl); if (r.r === 'authz') return '% Authorization failed.\n' + (ssh && pc ? `Connection to ${from} closed by remote host.` : end);
      if (++k < 3) { if (named && !ssh) name(); else pass(); return ssh ? pc ? 'Permission denied, please try again.' : '' : !named ? '' : aaa ? '% Authentication failed\n' : '% Login invalid\n'; }
      return (ssh && pc ? `${u}@${from}: Permission denied (publickey,keyboard-interactive,password).` : `% ${ssh || r.r === 'dead' || aaa ? 'Authentication failed' : named ? 'Login invalid' : 'Bad passwords'}\n${end}`) + help;
    } }; }, name = () => { this.ask = { q: 'Username: ', f: y => { if (y) { u = y; pass(); } else name(); return ''; } }; };
    if (ssh) { pass(); return head; } if (!named && n.L(s, /^no login$/)) return head + inn(n.S.login(m, '', '', w).lvl);
    if (named) name(); else pass(); return `${head}\n\nUser Access Verification\n`;
  },
  /* ping и traceroute без адреса спрашивают всё по порядку */
  dlg(kind) {
    const a = {}, ask = (q, d, f) => this.q(`${q}${d !== undefined && d !== '' ? ` [${d}]` : ''}: `, d ?? '', f), bad = '% Bad IP address', src = k => ask('Source address' + (kind === 'ping' ? ' or interface' : ''), '', x => { if (x) { const i = isIp(x) ? x : normIf(x); if (!i) return '% Invalid source'; a.src = i; } return k(); });
    if (kind === 'ping') return ask('Protocol', 'ip', () => ask('Target IP address', '', ip => { if (!isIp(ip)) return bad; return ask('Repeat count', 5, c => ask('Datagram size', 100, z => ask('Timeout in seconds', 2, () => ask('Extended commands', 'n', e => { const go = () => this.ping({ out: ['ping', ip, ...(a.src ? ['source', a.src] : []), 'size', z, 'repeat', c, ...(a.df ? ['df-bit'] : [])] }); return !/^y/i.test(e) ? ask('Sweep range of sizes', 'n', go) : src(() => ask('Type of service', 0, () => ask('Set DF bit in IP header?', 'no', f => { a.df = /^y/i.test(f); return ask('Validate reply data?', 'no', () => ask('Data pattern', '0xABCD', () => ask('Loose, Strict, Record, Timestamp, Verbose', 'none', () => ask('Sweep range of sizes', 'n', go)))); }))); })))); }));
    return ask('Protocol', 'ip', () => ask('Target IP address', '', ip => { if (!isIp(ip)) return bad; return ask('Ingress traceroute', 'n', () => src(() => ask('Numeric display', 'n', () => ask('Timeout in seconds', 3, () => ask('Probe count', 3, () => ask('Minimum Time to Live', 1, () => ask('Maximum Time to Live', 30, () => ask('Port Number', 33434, () => ask('Loose, Strict, Record, Timestamp, Verbose', 'none', () => this.trace(ip, a.src)))))))))); }));
  },
  /* copy … ftp: и scp: */
  copy2(from, to) {
    const net = this.net, up = /^(ftp|scp):/i.test(to), url = up ? to : from, pr = url.slice(0, 3).toLowerCase(), u = /^\w+:\/\/(?:([^:@/]+)(?::([^@/]*))?@)?([\d.]+)(?:\/(.*))?$/i.exec(url), dst = to[0] === 's' ? 'startup-config' : 'running-config', nm = u?.[4] || (up ? this.host.toLowerCase() + '-confg' : ''), gu = k => net.k0(net.gl(this.n, new RegExp(`^ip ftp ${k} (.+)$`))?.[1]);
    const go = (ip, f, user, pass) => {
      const A = `${pr}://${ip}/${f}`, x = net.S.talk(this.n, ip, { proto: 'tcp', port: pr === 'ftp' ? 21 : 22, src: net.srcOf(this.n, net.gl(this.n, /^ip ftp source-interface (\S+)/)?.[1]) }), q = x.ok && net.d[x.f.dev].pc, c = q && (q[pr] || q.ftp), no = w => `%Error ${up ? 'writing' : 'opening'} ${A} (${w})`; if (!x.ok || !c) return no(x.st === 'refused' ? 'Connection refused' : 'Timed out'); if ((c.user || 'anonymous') !== (user || 'anonymous') || (c.pass || '') !== (pass || '') && c.user) return no(pr === 'ftp' ? 'Incorrect Login/Password' : 'Permission denied'); const F = net.d[x.f.dev].tftp ||= {};
      if (up) { const t = from[0] === 's' ? this.start : this.text(); if (t === BLANK || !t) return '%% Non-volatile configuration memory is not present'; F[f] = t; (net.d[x.f.dev].uploadVia ||= Object.create(null))[f] = pr; return `Writing ${f} !\n${t.length} bytes copied in 1.284 secs (${Math.round(t.length / 1.284)} bytes/sec)`; }
      const t = F[f]; if (t === undefined) return no('No such file or directory'); let w = ''; if (dst[0] === 's') { this.d.saved = t; this.d.savedOk = 1; } else { const b = net.quiet ? null : this.snap(), M = this.m, Q = net.quiet; net.quiet = net.hold = 1; load(net, this.n, t); net.quiet = Q; net.hold = 0; if (Q) return ''; this.hide(); net.touch(); this.m = M; w = this.diff(b); } return `Accessing ${A}...\nLoading ${f} !\n[OK - ${t.length}/4096 bytes]\n\n${t.length} bytes copied in 2.110 secs (${Math.round(t.length / 2.11)} bytes/sec)${w ? '\n' + w : ''}`;
    };
    const us = u?.[1] || (pr === 'ftp' ? gu('username') : ''), pa = u?.[2] ?? (pr === 'ftp' ? gu('password') : ''), fin = (ip, f) => up && pr === 'scp' && !us ? this.q(`Destination username [${this.host}]? `, this.host, y => word(ip, f, y)) : pr === 'scp' && !pa ? word(ip, f, us) : go(ip, f, us, pa), word = (ip, f, y) => { if (this.auto) return go(ip, f, y, pa); this.ask = { q: 'Password: ', secret: 1, f: p => go(ip, f, y, p) }; return ''; };
    return this.q(`Address or name of remote host [${u?.[3] || ''}]? `, u?.[3] || '', ip => !isIp(ip) ? tr('% Нужен адрес сервера', '% A server address is required') : up ? this.q(`Destination filename [${nm}]? `, nm, f => fin(ip, f)) : this.q(`Source filename [${nm}]? `, nm, f => this.q(`Destination filename [${dst}]? `, dst, () => fin(ip, f))));
  },
});

/* ---- время и журнал ---- */
const MN = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' '), WD = 'Sun Mon Tue Wed Thu Fri Sat'.split(' '), hms = (t, ms) => t.toISOString().slice(11, ms ? 23 : 19), isT = (n, me) => n.d[me].g.some(l => /^(service timestamps|clock |ntp )/.test(l)) || n.rt.clk?.[me] !== undefined || n.b.dev[me].skew !== undefined;
const clkTxt = (n, me) => { const c = n.clockOf(me), t = n.now(me), z = n.tz(me).n; return `${c.sync || c.set ? '' : '*'}${hms(t)}.512 ${z} ${WD[t.getUTCDay()]} ${MN[t.getUTCMonth()]} ${t.getUTCDate()} ${t.getUTCFullYear()}`; };
def('clock', (n, me, d) => d.clk && !n.clockOf(me).sync ? d.clk : isT(n, me) ? clkTxt(n, me) : '*03:14:07.512 UTC Thu Mar 5 2026'); def('clock detail', (n, me, d) => V.clock(n, me, d) + '\n' + (n.clockOf(me).sync ? 'Time source is NTP' : d.clk ? 'Time source is user configuration' : 'No time source'));
/* метка времени строки журнала. i: порядковый номер, все строки за последние 20 минут */
const stamp = (n, me, i) => { const L = n.gl(me, /^service timestamps log (.+)$/)?.[1]; if (n.gl(me, /^no service timestamps log/)) return ''; if (/^uptime/.test(L || '')) return `00:0${i % 10}:1${i % 9}: `; const c = n.clockOf(me), t = new Date(n.now(me, /localtime/.test(L || '')) - (1200 - i * 17 % 1200) * 1000 + i * 137 % 1000), y = /year/.test(L || '') ? ' ' + t.getUTCFullYear() : ''; return `${c.sync || c.set ? '' : '*'}${MN[t.getUTCMonth()]} ${R(t.getUTCDate(), 2)}${y} ${hms(t, !L || /msec/.test(L))}${/show-timezone/.test(L || '') ? ' ' + (/localtime/.test(L) ? n.tz(me).n : 'UTC') : ''}: `; };
const sevL = l => +(/^%[\w-]+?-(\d)-/.exec(l)?.[1] ?? 7);
/* строки журнала, которые появились из-за нового: DAI, 802.1X, NTP, track, вход */
const log2 = (n, me) => {
  const o = [], d = n.d[me]; if (n.dai?.[me]) for (const x in n.d) if (n.d[x].pc && !(d.g.includes('no logging event')) ) { const f = n.l3[x][0]; for (const ip of new Set([n.d[x].pc.spoof, f.ip])) if (ip && f.up) for (const z of n.bcast(f).slice(0, 12)) { const b = z.path.length || n.peer[x + '|Ethernet0']?.d === me ? n.arpBad(f, ip, dpath(n, x)) : null; if (b && b.sw === me) { const t = n.now(me); o.push(`%SW_DAI-4-${b.acl ? 'ACL_DENY' : 'DHCP_SNOOPING_DENY'}: 1 Invalid ARPs (${ip === n.d[x].pc.spoof ? 'Res' : 'Req'}) on ${shIf(b.i)}, vlan ${b.v}.([${b.mac}/${ip}/0000.0000.0000/${n.pcc(x).gw || ip}/${hms(t)} ${n.tz(me).n} ${WD[t.getUTCDay()]} ${MN[t.getUTCMonth()]} ${t.getUTCDate()} ${t.getUTCFullYear()}])`); } break; } }
  for (const i of d.ports) for (const x in n.dx?.[me + '|' + i] || {}) { const r = n.dx[me + '|' + i][x], h = n.mac(x, 'Ethernet0'), w = `client (${h}) on Interface ${shIf(i)} AuditSessionID ${sid(n, me, i)}`; if (r.m) o.push(`%AUTHMGR-5-START: Starting '${r.m}' for ${w}`, r.r === 'accept' && !r.many ? `%${r.m === 'mab' ? 'MAB' : 'DOT1X'}-5-SUCCESS: Authentication successful for ${w}` : `%${r.m === 'mab' ? 'MAB' : 'DOT1X'}-5-FAIL: Authentication failed for ${w}`); if (r.many) o.push(`%AUTHMGR-5-SECURITY_VIOLATION: Security violation on the interface ${i}, new MAC address (${h}) is seen.AuditSessionID ${sid(n, me, i)}`); else if (r.ok) o.push(`%AUTHMGR-5-SUCCESS: Authorization succeeded for ${w}`); }
  const G1 = new Set(); if (n.dx || n.gl(me, /^aaa new-model$/)) for (const g of ['radius', 'tacacs+']) for (const s of n.group(me, g)) if (!n.srvUp(me, s) && !G1.has(s.ip)) { G1.add(s.ip); if (s.p === 'radius') o.push(`%RADIUS-4-RADIUS_DEAD: RADIUS server ${s.ip}:${s.port},${s.port + 1} is not responding.`); }
  if (n.ntpL(me).length && n.ntp(me).st < 16 && !n.ntp(me).own) o.push(`%NTP-6-PEERREACH: Peer ${n.ntp(me).ip} is reachable`); for (const s of n.secs(me, /^track /)) if (n.trkSt(me, s.h.split(' ')[1]) === false) { const w = s.h.split(' '); o.push(`%TRACK-6-STATE: ${w[1]} ${w.slice(2).join(' ')} Up -> Down`); }
  for (const h of n.vrrp || []) if (h.dev === me) o.push(`%VRRP-6-STATECHANGE: ${shIf(h.f.n)} Grp ${h.g} state Init -> ${h.st === 'Active' ? 'Master' : h.st === 'Init' ? 'Init' : 'Backup'}`);
  for (const h of n.hsrp || []) if (h.dev === me && h.f.up) for (const x of n.hsrp) if (x !== h && x.g === h.g && x.ip === h.ip && x.f.up && x.dev !== me && x.au !== h.au && n.bcast(h.f).some(y => y.f === x.f)) o.push(`%HSRP-4-BADAUTH: Bad authentication from ${x.f.ip}, group ${h.g}, remote state ${x.st}`); for (const x of n.hsrp || []) if (x.dev === me && x.f.up && n.hsrp.some(y => y !== x && y.dev !== me && y.ip === x.ip && y.st === 'Active' && x.st === 'Active' && y.f.up && n.bcast(x.f).some(z => z.f === y.f))) o.push(`%IP-4-DUPADDR: Duplicate address ${x.ip} on ${x.f.n}, sourced by ${vmac(n, x)}`);
  if (n.air && G.NetSim.wlog) o.push(...G.NetSim.wlog(n, me)); return o;
};
const sid = (n, me, i) => (ip => ip ? ip2n(ip).toString(16).toUpperCase().padStart(8, '0') : '00000000')(n.l3[me].find(f => f.ip)?.ip) + '0000000' + (n.pno(me, i) % 16).toString(16).toUpperCase() + sha(me + i, 4).map(x => x.slice(2).padStart(2, '0')).join('').toUpperCase();
const vmac = (n, h) => h.v ? '0000.5e00.01' + (+h.g).toString(16).padStart(2, '0') : h.ver === 2 ? '0000.0c9f.f' + (+h.g).toString(16).padStart(3, '0') : '0000.0c07.ac' + (+h.g).toString(16).padStart(2, '0');
/* путь от компьютера через его коммутатор: на своём порту ARP проверяют первым */
const dpath = (n, x) => { const p = n.peer[x + '|Ethernet0']; return p && n.sw(p.d) ? [{ sw: p.d, i: p.i, v: n.pvl(x) || n.avl(p.d, p.i) }] : []; };
/* весь журнал: сырые строки без времени */
def('ntp associations', function (n, me) {
  const s = n.ntp(me), L = s.all || [], o = ['', '  address         ref clock       st   when   poll reach  delay  offset   disp']; if (n.gl(me, /^ntp master/)) L.unshift({ ip: '127.127.1.1', st: s.own ? s.st - 1 : 7, lc: 1 });
  for (const x of L) { const b = x.lc ? s.own : x.ip === s.ip && !s.own, up = !x.why || x.lc, rf = x.lc ? '.LOCL.' : up ? n.d[x.dev].pc ? '.GPS.' : x.ref.own ? '127.127.1.1' : x.ref.ip : '.INIT.'; o.push(`${b ? '*' : up ? '+' : ' '}~${P(x.ip, 16)}${P(rf, 15)}${R(up ? x.st : 16, 3)}${R(up ? 21 : '-', 7)}${R(64, 7)}${R(up ? 377 : 0, 6)}${R(up ? x.lc ? '0.000' : '1.015' : '0.000', 7)}${R('0.000', 8)}${R(up ? '0.941' : '15937.', 7)}`); }
  return L.length ? o.join('\n') + '\n * sys.peer, # selected, + candidate, - outlyer, x falseticker, ~ configured' : '';
});
def('ntp status', function (n, me) { const s = n.ntp(me), on = s.st < 16; if (!n.d[me].g.some(l => /^ntp (server|peer|master)/.test(l))) return '%NTP is not enabled.'; const t = n.now(me, 0), hex = Math.floor(t / 1000 + 2208988800).toString(16).toUpperCase(); return `Clock is ${on ? 'synchronized' : 'unsynchronized'}, stratum ${s.st}, ${on ? 'reference is ' + (s.own ? '127.127.1.1' : s.ip) : 'no reference clock'}\nnominal freq is 250.0000 Hz, actual freq is 250.0000 Hz, precision is 2**10\nntp uptime is 1200000 (1/100 of seconds), resolution is 4000\nreference time is ${on ? hex : '00000000'}.${on ? '83126E98' : '00000000'} (${on ? `${hms(t)}.512 UTC ${WD[t.getUTCDay()]} ${MN[t.getUTCMonth()]} ${t.getUTCDate()} ${t.getUTCFullYear()}` : '00:00:00.000 UTC Mon Jan 1 1900'})\nclock offset is ${on ? '0.5000' : '0.0000'} msec, root delay is ${on ? '1.01' : '0.00'} msec\nroot dispersion is ${on ? '7.94' : '16.12'} msec, peer dispersion is ${on ? '0.94' : '0.00'} msec\nloopfilter state is '${on ? 'CTRL' : 'FSET'}' (${on ? 'Normal Controlled Loop' : 'Drift set from file'}), drift is 0.000000000 s/s\nsystem poll interval is 64, ${on ? 'last update was 21 sec ago' : 'never updated'}.`; });
/* ---- track, SLA, VRRP, HSRP ---- */
const trkTxt = (n, me, s) => { const w = s.h.split(' '), st = n.trkSt(me, w[1]), u = w[2] === 'ip' && w[3] === 'sla' || w[2] === 'ip' && w[6] === 'reachability' ? 'Reachability' : w[2] === 'list' ? 'Boolean ' + w[4].toUpperCase() : w[4] === 'ip' ? 'IP routing' : 'Line protocol', by = n.l3[me].flatMap(f => f.s.l.filter(l => new RegExp(`^(standby|vrrp) \\d+ track ${w[1]}( |$)`).test(l)).map(l => `    ${l[0] === 's' ? 'HSRP' : 'VRRP'} ${f.n} ${l.split(' ')[1]}`)).concat(n.d[me].g.filter(l => l.startsWith('ip route ') && l.endsWith(' track ' + w[1])).map(() => '    Static IP Routing 0')), sl = w[3] === 'sla'; return `Track ${w[1]}\n  ${w[2] === 'interface' ? `Interface ${w[3]} ${w.slice(4).join(' ')}` : sl ? `IP SLA ${w[4]} ${w[5]}` : w[2] === 'list' ? 'List boolean ' + w[4] : `IP route ${w[4]} ${w[5]} reachability`}\n  ${sl && w[5] === 'state' ? 'State' : u} is ${st ? 'Up' : 'Down'}\n    ${st ? 1 : 2} change${st ? '' : 's'}, last change 00:0${st ? 9 : 2}:14` + s.l.filter(l => /^delay/.test(l)).map(l => `\n  Delay ${l.replace(/(up|down) (\d+)/g, '$1 $2 secs').slice(6).replace(/ (?=down)/, ', ')}`).join('') + (sl ? `\n  Latest operation return code: ${st ? 'OK' : 'Timeout'}${st ? '\n  Latest RTT (millisecs) 1' : ''}` : '') + s.l.filter(l => /^object/.test(l)).map(l => `\n    ${l} ${n.trkSt(me, l.split(' ')[1]) ? 'Up' : 'Down'}`).join('') + (by.length ? '\n  Tracked by:\n' + by.join('\n') : ''); };
def('track', function (n, me) { return n.secs(me, /^track /).sort((a, b) => a.h.split(' ')[1] - b.h.split(' ')[1]).map(s => trkTxt(n, me, s)).join('\n'); }); def('track#', function (n, me, d, x) { const s = n.trkOf(me, x); return s ? trkTxt(n, me, s) : ''; });
def('track brief', function (n, me) { return 'Track Type        Instance                   Parameter        State Last Change\n' + n.secs(me, /^track /).map(s => { const w = s.h.split(' '); return P(w[1], 6) + P(w[2] === 'ip' ? 'ip ' + w[3] : w[2], 12) + P(w[2] === 'interface' ? w[3] : w[4] || '', 27) + P(w[2] === 'interface' ? w.slice(4).join(' ') : w[w.length - 1], 17) + P(n.trkSt(me, w[1]) ? 'Up' : 'Down', 6) + '00:09:14'; }).join('\n'); });
const slas = (n, me) => n.secs(me, /^ip sla \d+$/).map(s => { const id = s.h.split(' ')[2], x = n.slaOf(me, id); return { id, ...x, ok: x.run && (n.trk?.[me + '|' + id] ?? n.slaOk(me, id)) }; });
def('ip sla summary', function (n, me) { return 'IPSLAs Latest Operation Summary\nCodes: * active, ^ inactive, ~ pending\nAll Stats are in milliseconds. Stats with u are in microseconds\n\nID           Type        Destination       Stats       Return      Last\n                                                       Code        Run\n-----------------------------------------------------------------------\n' + slas(n, me).map(x => (x.run ? '*' : '~') + P(x.id, 12) + P(x.m?.[1] || 'unknown', 12) + P(x.m?.[2] || '-', 18) + P(x.ok ? 'RTT=1' : '-', 12) + P(!x.run ? 'Unknown' : x.ok ? 'OK' : 'Timeout', 12) + (x.run ? '14 seconds ago' : 'never')).join('\n'); });
const slaSt = x => `IPSLA operation id: ${x.id}\n        Latest RTT: ${x.ok ? '1 milliseconds' : 'NoConnection/Busy/Timeout'}\nLatest operation start time: ${x.run ? '03:13:53 UTC Thu Mar 5 2026' : 'Unknown'}\nLatest operation return code: ${!x.run ? 'Unknown' : x.ok ? 'OK' : 'Timeout'}\nNumber of successes: ${x.ok ? 20 : 0}\nNumber of failures: ${x.run && !x.ok ? 20 : 0}\nOperation time to live: ${x.run ? 'Forever' : '0'}\n`;
def('ip sla statistics', function (n, me) { return 'IPSLAs Latest Operation Statistics\n\n' + slas(n, me).map(slaSt).join('\n'); }); def('ip sla statistics#', function (n, me, d, id) { const x = slas(n, me).find(x => x.id === id); return x ? 'IPSLAs Latest Operation Statistics\n\n' + slaSt(x) : ''; });
def('ip sla configuration', function (n, me) { return 'IP SLAs Infrastructure Engine-III\n' + slas(n, me).map(x => `Entry number: ${x.id}\nOwner: \nTag: \nOperation timeout (milliseconds): ${n.L(x.s, /^timeout (\d+)/)?.[1] || 5000}\nType of operation to perform: ${x.m?.[1] || 'none'}\nTarget address/Source ${isIp(x.m?.[4] || '') || !x.m?.[4] ? 'address' : 'interface'}: ${x.m?.[2] || '0.0.0.0'}/${x.m?.[4] || '0.0.0.0'}\nSchedule:\n   Operation frequency (seconds): ${n.L(x.s, /^frequency (\d+)/)?.[1] || 60}  (not considered if randomly scheduled)\n   Next Scheduled Start Time: ${x.run ? 'Start Time already passed' : 'Pending trigger'}\n   Group Scheduled : FALSE\n   Status of entry (SNMP RowStatus): Active\n`).join('\n'); });
def('vrrp brief', function (n, me) { return 'Interface          Grp Pri Time  Own Pre State   Master addr     Group addr\n' + (n.vrrp || []).filter(h => h.dev === me).map(h => P(shIf(h.f.n), 19) + P(h.g, 4) + P(h.pr, 4) + P(3000 + Math.round((256 - h.pr) / 256 * 1000), 7) + P(h.f.ip === h.ip ? 'Y' : '', 4) + P(h.pre ? 'Y' : '', 4) + P(h.st === 'Active' ? 'Master' : h.st === 'Init' ? 'Init' : 'Backup', 8) + P(h.act?.f.ip || '0.0.0.0', 16) + h.ip).join('\n'); });
def('vrrp', function (n, me) { return (n.vrrp || []).filter(h => h.dev === me).map(h => `${h.f.n} - Group ${h.g}\n  State is ${h.st === 'Active' ? 'Master' : h.st === 'Init' ? 'Init' : 'Backup'}\n  Virtual IP address is ${h.ip}\n  Virtual MAC address is ${vmac(n, h)}\n  Advertisement interval is 1.000 sec\n  Preemption ${h.pre ? 'enabled' : 'disabled'}\n  Priority is ${h.pr}${h.pr !== h.base && h.base < 255 ? `  (cfgd ${h.base})` : ''}` + trkL(n, me, h) + (h.au ? '\n  Authentication ' + (/^md5/.test(h.au) ? 'MD5, key-string' : `text, string "${h.au.replace(/^text /, '')}"`) : '') + (h.act ? `\n  Master Router is ${h.act.f.ip}${h.act === h ? ' (local)' : ''}, priority is ${h.act.pr}\n  Master Advertisement interval is 1.000 sec\n  Master Down interval is ${(3 + (256 - h.pr) / 256).toFixed(3)} sec` : '')).join('\n\n'); });
const trkL = (n, me, h) => h.f.s.l.map(l => new RegExp(`^${h.v ? 'vrrp' : 'standby'} ${h.g} track (\\S+)(?: (?:decrement )?(\\d+))?`).exec(l)).filter(Boolean).map(m => `\n    Track object ${m[1]} state ${n.trkSt(me, m[1]) === undefined ? 'unknown' : n.trkSt(me, m[1]) ? 'Up' : 'Down'} decrement ${m[2] || 10}`).join('');
/* ---- AAA, 802.1X ---- */
def('aaa servers', function (n, me) { return n.group(me, 'radius').map((s, i) => { const up = n.srvUp(me, s); return `RADIUS: id ${i + 1}, priority ${i + 1}, host ${s.ip}, auth-port ${s.port}, acct-port ${s.acct ?? s.port + 1}, hostname ${s.name || s.ip}\n     State: current ${up ? 'UP' : 'DEAD'}, duration ${up ? '2820' : '14'}s, previous duration 0s\n     Dead: total time ${up ? 0 : 14}s, count ${up ? 0 : 1}\n     Quarantined: No\n     Authen: request ${up ? 6 : 4}, timeouts ${up ? 0 : 4}, failover 0, retransmission ${up ? 0 : 3}\n             Response: accept ${up ? 5 : 0}, reject ${up ? 1 : 0}, challenge 0\n             Response: unexpected 0, server error 0, incorrect 0, time 2ms\n             Transaction: success ${up ? 6 : 0}, failure ${up ? 0 : 1}`; }).join('\n\n'); });
def('radius server-group all', function (n, me) { return [['radius', n.group(me, 'radius')], ...n.secs(me, /^aaa group server radius /).map(s => [s.h.split(' ')[4], n.group(me, s.h.split(' ')[4])])].map(([g, L]) => `Server group ${g}\n    Sharecount = 1  sg_unconfigured = FALSE\n    Type = standard  Memlocks = 1\n` + L.map(s => `    Server ${s.ip}:${s.port},${s.port + 1}\n      Authentication TX Rate = 0/60s`).join('\n')).join('\n'); });
def('tacacs', function (n, me) { return n.group(me, 'tacacs+').map(s => { const up = n.srvUp(me, s); return `Tacacs+ Server -  public  :\n               Server name: ${s.name || s.ip}\n            Server address: ${s.ip}\n               Server port: ${s.port}\n              Socket opens:          ${up ? 6 : 4}\n             Socket closes:          ${up ? 6 : 4}\n             Socket aborts:          0\n             Socket errors:          ${up ? 0 : 4}\n           Socket Timeouts:          ${up ? 0 : 4}\n   Failed Connect Attempts:          ${up ? 0 : 4}\n        Total Packets Sent:          ${up ? 12 : 0}\n        Total Packets Recv:          ${up ? 12 : 0}`; }).join('\n'); });
ali('test aaa group <w> <w> <w> legacy|new-code', function (a, n) {
  if (!n.gl(this.n, /^aaa new-model$/)) return '% AAA: Not enabled'; const g = a[3]; if (!n.group(this.n, g).length) return /^(radius|tacacs\+)$/.test(g) ? `Attempting authentication test to server-group ${g} using ${g}\nNo authoritative response from any server.` : `% Server group ${g} is not defined or has no servers`; const r = n.groupTry(this.n, g, a[4], a[5]), p = n.group(this.n, g)[0].p === 'tacacs' ? 'tacacs+' : 'radius';
  if (a[6] === 'new-code') return r.r === 'accept' ? `User successfully authenticated\n\nUSER ATTRIBUTES\n\nusername             0   "${a[4]}"${r.priv ? `\npriv-lvl             0   ${r.priv} (0x${r.priv.toString(16).toUpperCase()})` : ''}` : r.r === 'reject' ? 'User rejected' : 'User rejected\n' + tr('(ни один сервер не ответил)', '(no server answered)');
  return `Attempting authentication test to server-group ${g} using ${p}\n` + (r.r === 'accept' ? 'User was successfully authenticated.' : r.r === 'reject' ? 'User authentication request was rejected by server.' : 'No authoritative response from any server.');
});
const dxL = (n, me) => n.d[me].ports.flatMap(i => Object.entries(n.dx?.[me + '|' + i] || {}).filter(([x, r]) => n.up(me, i)).map(([x, r]) => ({ i, x, r })));
def('authentication sessions', function (n, me) { const L = dxL(n, me); return !L.length ? 'No sessions currently exist' : 'Interface                MAC Address    Method  Domain  Status Fg  Session ID\n--------------------------------------------------------------------------------------------\n' + L.map(({ i, x, r }) => P(shIf(i), 25) + P(n.mac(x, 'Ethernet0'), 15) + P(r.m || 'N/A', 8) + P(n.d[x].phone && r.ok ? 'VOICE' : r.ok ? 'DATA' : 'UNKNOWN', 8) + P(r.ok ? 'Auth' : 'Unauth', 11) + sid(n, me, i)).join('\n') + `\n\nSession count = ${L.length}`; });
const dxDet = (n, me, { i, x, r }) => `            Interface:  ${i}\n          MAC Address:  ${n.mac(x, 'Ethernet0')}\n         IPv6 Address:  Unknown\n         IPv4 Address:  ${r.ok && n.l3[x][0].ip || 'Unknown'}\n            User-Name:  ${r.user || 'Unknown'}\n               Status:  ${r.ok ? 'Authorized' : 'Unauthorized'}\n               Domain:  ${n.d[x].phone && r.ok ? 'VOICE' : r.ok ? 'DATA' : 'UNKNOWN'}\n       Oper host mode:  ${n.dxCfg(me, i)?.hm}\n     Oper control dir:  both\n      Session timeout:  N/A\n    Common Session ID:  ${sid(n, me, i)}\n` + (r.vlan ? `\nServer Policies:\n           Vlan Group:  Vlan: ${r.vlan}\n` : '') + `\nMethod status list:\n       Method           State\n${(n.dxCfg(me, i)?.ord || []).map(m => `       ${P(m, 16)} ${m === r.m ? r.r === 'accept' ? 'Authc Success' : 'Authc Failed' : m === 'dot1x' && !n.d[x].pc?.dot1x ? 'Stopped' : 'Not run'}`).join('\n')}`;
def('authentication sessions interface# details, authentication sessions interface#', function (n, me, d, x) { const i = d.ports.find(p => p === x) || this._if2; const L = dxL(n, me).filter(z => z.i === i); return L.length ? L.map(z => dxDet(n, me, z)).join('\n----------------------------------------\n') : 'No sessions match supplied criteria.'; }); ali('show authentication sessions interface <if> details', function (a, n) { this._if2 = a[4]; return V['authentication sessions interface#'].call(this, n, this.n, this.d, a[4]); });
ali('show dot1x interface <if> details', function (a, n) { return V['dot1x interface#'].call(this, n, this.n, this.d, a[3]); });
ali('clear authentication sessions; clear authentication sessions interface <if>', function (a, n) { n.touch(); n.S; return ''; });
def('dot1x all', function (n, me, d) { return `Sysauthcontrol              ${n.gl(me, /^dot1x system-auth-control$/) ? 'Enabled' : 'Disabled'}\nDot1x Protocol Version            3\n` + d.ports.filter(i => n.L(n.isec(me, i), /^dot1x pae/)).map(i => '\n' + dxI(n, me, i)).join('\n'); });
const dxI = (n, me, i) => `Dot1x Info for ${i}\n-----------------------------------\nPAE                       = AUTHENTICATOR\nQuietPeriod               = 60\nServerTimeout             = 0\nSuppTimeout               = 30\nReAuthMax                 = 2\nMaxReq                    = 2\nTxPeriod                  = ${n.L(n.isec(me, i), /^dot1x timeout tx-period (\d+)/)?.[1] || 30}`; def('dot1x interface#', function (n, me, d, i) { return n.L(n.isec(me, i), /^dot1x pae/) ? dxI(n, me, i) : `Dot1x is not configured on ${i}`; });
def('login', function (n, me) { const m = n.gl(me, /^login block-for (\d+) attempts (\d+) within (\d+)/); return m ? `     A default login delay of 1 second is applied.\n     No Quiet-Mode access list has been configured.\n\n     Router enabled to watch for login Attacks.\n     If more than ${m[2]} login failures occur in ${m[3]} seconds or less,\n     logins will be disabled for ${m[1]} seconds.\n\n     Router presently in Normal-Mode.\n     Current Watch Window\n         Time remaining: ${m[3]} seconds.\n         Login failures for current window: 0.\n     Total login failures: 0.` : '     No login delay has been applied.\n     No Quiet-Mode access list has been configured.\n\n     Router NOT enabled to watch for login Attacks'; });
/* ---- DAI ---- */
const daiV = (n, me) => [...(n.dai?.[me] || [])].sort((a, b) => a - b), daiBad = (n, me, v) => Object.keys(n.d).filter(x => n.d[x].pc && n.l3[x][0].up).flatMap(x => dpath(n, x).filter(p => p.sw === me && p.v === v).flatMap(p => [n.d[x].pc.spoof, n.l3[x][0].ip].filter(Boolean).map(ip => n.arpBad(n.l3[x][0], ip, [p])))).filter(Boolean);
def('ip arp inspection', function (n, me) {
  if (!n.sw(me)) return NOSW(); const va = n.gl(me, /^ip arp inspection validate (.+)/)?.[1] || '', fl = v => { for (const l of n.d[me].g) { const m = /^ip arp inspection filter (\S+) vlan (\S+)( static)?/.exec(l); if (m && vlist(m[2]).has(v)) return [m[1], m[3] ? 'Yes' : 'No']; } return ['', '']; }, L = daiV(n, me), e = w => va.includes(w) ? 'Enabled' : 'Disabled';
  return `\nSource Mac Validation      : ${e('src-mac')}\nDestination Mac Validation : ${e('dst-mac')}\nIP Address Validation      : ${/(^| )ip( |$)/.test(va) ? 'Enabled' : 'Disabled'}\n\n Vlan     Configuration    Operation   ACL Match          Static ACL\n ----     -------------    ---------   ---------          ----------\n${L.map(v => R(v, 5) + '     Enabled          Active      ' + P(fl(v)[0], 19) + fl(v)[1]).join('\n')}\n\n Vlan     ACL Logging      DHCP Logging      Probe Logging\n ----     -----------      ------------      -------------\n${L.map(v => R(v, 5) + '     Deny             Deny              Off').join('\n')}\n\n` + daiS(n, me);
});
const daiS = (n, me) => ` Vlan      Forwarded        Dropped     DHCP Drops      ACL Drops\n ----      ---------        -------     ----------      ---------\n${daiV(n, me).map(v => { const b = daiBad(n, me, v), a = b.filter(x => x.acl).length * 12, h = b.filter(x => !x.acl).length * 12; return R(v, 5) + R(214, 15) + R(a + h, 15) + R(h, 15) + R(a, 15); }).join('\n')}`; def('ip arp inspection statistics', function (n, me) { return n.sw(me) ? '\n' + daiS(n, me) : NOSW(); }); ali('show ip arp inspection vlan <vl>', function () { return run(this, 'show ip arp inspection'); });
def('ip arp inspection interfaces', function (n, me, d) { return !n.sw(me) ? NOSW() : ' Interface        Trust State     Rate (pps)    Burst Interval\n ---------------  -----------     ----------    --------------\n' + d.ports.filter(i => n.isSwp(me, i)).map(i => { const t = n.L(n.pcfg(me, i), /^ip arp inspection trust$/), q = n.L(n.isec(me, i), /^ip arp inspection limit rate (\d+)/)?.[1]; return ' ' + P(shIf(i), 17) + P(t ? 'Trusted' : 'Untrusted', 16) + R(t ? 'None' : q || 15, 10) + R(t ? 'N/A' : 1, 18); }).join('\n'); });
def('arp access-list', function (n, me) { return n.secs(me, /^arp access-list /).map(s => `ARP access list ${s.h.slice(16)}\n` + s.l.map(l => '    ' + l).join('\n')).join('\n'); }); def('ip source binding', function (n, me, d) { return 'MacAddress          IpAddress        Lease(sec)  Type           VLAN  Interface\n------------------  ---------------  ----------  -------------  ----  --------------------\n' + d.g.map(l => /^ip source binding (\S+) vlan (\d+) (\S+) interface (\S+)/.exec(l)).filter(Boolean).map(m => P(m[1].replace(/\./g, '').match(/../g).join(':').toUpperCase(), 20) + P(m[3], 17) + P('infinite', 12) + P('static', 15) + P(m[2], 6) + m[4]).join('\n'); });
/* ---- SNMP ---- */
def('snmp', function (n, me) { return n.snmpL(me).length ? `Chassis: FOC1802X0A1\nContact: ${n.gl(me, /^snmp-server contact (.+)/)?.[1] || ''}\nLocation: ${n.gl(me, /^snmp-server location (.+)/)?.[1] || ''}\n214 SNMP packets input\n    0 Bad SNMP version errors\n    0 Unknown community name\n    0 Illegal operation for community name supplied\n    0 Encoding errors\n    214 Number of requested variables\n214 SNMP packets output\nSNMP logging: ${n.traps(me).length ? 'enabled\n' + n.traps(me).map(t => `    Logging to ${t.ip}.162, 0/10, ${t.ok ? 6 : 0} sent, ${t.ok ? 0 : 6} dropped.`).join('\n') : 'disabled'}` : '%SNMP agent not enabled'; });
def('snmp location', (n, me) => n.gl(me, /^snmp-server location (.+)/)?.[1] || ''); def('snmp contact', (n, me) => n.gl(me, /^snmp-server contact (.+)/)?.[1] || '');
def('snmp community', function (n, me) { return n.snmpL(me).map(l => /^snmp-server community (\S+)(?: view \S+)? (R[OW])(?: (\S+))?/.exec(l)).filter(Boolean).map(m => `\nCommunity name: ${m[1]}\nCommunity Index: ${m[1]}\nCommunity SecurityName: ${m[1]}\nstorage-type: nonvolatile        active${m[3] ? '\taccess-list: ' + m[3] : ''}`).join('\n'); });
def('snmp user', function (n, me) { return n.snmpL(me).map(l => /^snmp-server user (\S+) (\S+) v3(?: auth (\S+) \S+)?(?: priv (.+) \S+)?/.exec(l)).filter(Boolean).map(m => `\nUser name: ${m[1]}\nEngine ID: 800000090300${n.mac(me, n.d[me].ports[0]).replace(/\./g, '').toUpperCase()}\nstorage-type: nonvolatile        active\nAuthentication Protocol: ${m[3] ? m[3].toUpperCase() : 'None'}\nPrivacy Protocol: ${m[4] ? m[4].toUpperCase().replace(/ /g, '') : 'None'}\nGroup-name: ${m[2]}`).join('\n'); });
def('snmp group', function (n, me) { return n.snmpL(me).map(l => /^snmp-server group (\S+) v3 (\S+)(?:.*? read (\S+))?(?:.*? write (\S+))?/.exec(l)).filter(Boolean).map(m => `groupname: ${P(m[1], 33)}security model:v3 ${m[2]}\ncontextname: <no context specified>          storage-type: nonvolatile\nreadview : ${P(m[3] || 'v1default', 34)}writeview: ${m[4] || '<no writeview specified>'}\nnotifyview: <no notifyview specified>\nrow status: active`).join('\n\n'); });
def('snmp host', function (n, me) { return n.snmpL(me).map(l => /^snmp-server host (\S+)(?: version (\S+)(?: (auth|noauth|priv))?)? (\S+)/.exec(l)).filter(Boolean).map(m => `Notification host: ${m[1]}\tudp-port: 162\ttype: trap\nuser: ${m[4]}\tsecurity model: ${m[2] === '3' ? 'v3 ' + m[3] : m[2] === '2c' ? 'v2c' : 'v1'}`).join('\n\n'); });
/* ---- QoS ---- */
def('class-map', function (n, me) { return [' Class Map match-any class-default (id 0)\n   Match any\n', ...n.secs(me, /^class-map /).map((s, i) => ` Class Map ${s.h.split(' ')[1]} ${s.h.split(' ')[2]} (id ${i + 1})\n` + (s.l.filter(l => /^match/.test(l)).map(l => '   ' + mTxt(l)).join('\n') || '   Match none') + '\n')].join('\n'); });
const mTxt = l => l.replace(/^match /, 'Match ').replace(/(dscp) (.+)$/, (m, a, b) => `${/ip/.test(l) ? '' : ' '}${a} ${b.split(' ').map(x => `${x} (${dscpN(x)})`).join(' ')}`).replace(/access-group (\d+)$/, 'access-group $1');
const pmTxt = (n, me, s) => `  Policy Map ${s.h.slice(11)}\n` + n.polOf(me, s.h.slice(11)).map(c => `    Class ${c.n}\n` + c.l.map(l => '      ' + l.replace(/^priority$/, 'Strict Priority').replace(/^priority percent (\d+)/, 'priority $1 (%)').replace(/^priority (\d+)$/, 'priority $1 (kbps)').replace(/^bandwidth percent (\d+)/, 'bandwidth $1 (%)').replace(/^bandwidth (\d+)$/, 'bandwidth $1 (kbps)').replace(/^shape average (\d+)/, 'Average Rate Traffic Shaping\n      cir $1 (bps)').replace(/^police cir (\d+)/, 'police cir $1 bc 31250\n        conform-action transmit\n        exceed-action drop')).join('\n')).join('\n').replace(/\n\n/g, '\n');
def('policy-map', function (n, me) { return n.secs(me, /^policy-map /).map(s => pmTxt(n, me, s)).join('\n\n'); }); def('policy-map#', function (n, me, d, x) { const s = n.sec(me, 'policy-map ' + x); return s ? pmTxt(n, me, s) : `% policy map ${x} not configured`; });
/* счётчики за пять минут работы с нынешней нагрузкой */
const pmIf = (n, me, i) => {
  const q = n.qos().P, o = [], S = n.isec(me, i); for (const dir of ['input', 'output']) {
    const nm = n.L(S, new RegExp(`^service-policy ${dir} (\\S+)`))?.[1]; if (!nm) continue; const pk = q[me + '|' + i.replace(/\..*/, '')], row = (cs, G, sp, C) => cs.map(c => {
      const g = G?.find(g => g.c.n === c.n), kb = dir === 'output' ? g?.in || 0 : 0, dr = dir === 'output' && g ? Math.max(0, g.in - g.out) : 0, pk = Math.round(kb * 300 / 8 / 1.0), by = Math.round(kb * 37500), M = c.n === 'class-default' ? ['Match: any'] : (n.secs(me, /^class-map /).find(s => s.h.split(' ').pop() === c.n)?.l || []).filter(l => /^match/.test(l)).map(l => mTxt(l).replace('Match ', 'Match: ').replace(/: +/, ': ').replace('Match: dscp', 'Match:  dscp')), any = / match-any /.test(n.secs(me, /^class-map /).find(s => s.h.split(' ').pop() === c.n)?.h || '') || c.n === 'class-default', L = [`Class-map: ${c.n} (match-${any ? 'any' : 'all'})`, `  ${pk} packets, ${by} bytes`, `  5 minute offered rate ${Math.round(kb) * 1000} bps, drop rate ${Math.round(dr) * 1000} bps`, ...M.map(x => '  ' + x)];
      for (const l of c.l) { let m; const bw = kbps => `${kbps} kbps`; if (m = /^priority(?: (percent) (\d+)| (\d+))?/.exec(l)) L.push('  Priority: ' + (m[1] ? `${m[2]}% (${bw(Math.round(C * m[2] / 100))}), burst bytes ${Math.round(C * m[2] / 100 * 25)}` : m[3] ? `${bw(m[3])}, burst bytes ${m[3] * 25}` : 'Strict') + `, b/w exceed drops: ${Math.round(dr * 37.5)}`); else if (m = /^bandwidth (?:(remaining percent|percent) )?(\d+)/.exec(l)) L.push('  Queueing', '  queue limit 64 packets', `  (queue depth/total drops/no-buffer drops) ${dr ? 64 : 0}/${Math.round(dr * 37.5)}/0`, `  (pkts output/bytes output) ${Math.round((kb - dr) * 37.5)}/${Math.round((kb - dr) * 37500)}`, `  bandwidth ${m[1] ? m[1] === 'percent' ? `${m[2]}% (${Math.round(C * m[2] / 100)} kbps)` : `remaining ${m[2]}%` : m[2] + ' kbps'}`); else if (m = /^shape average (\d+)/.exec(l)) L.push('  Queueing', '  queue limit 64 packets', `  (queue depth/total drops/no-buffer drops) ${pk0(G) ? 64 : 0}/${Math.round(sum(G) * 37.5)}/0`, `  shape (average) cir ${m[1]}, bc ${Math.round(m[1] / 250)}, be ${Math.round(m[1] / 250)}`, `  target shape rate ${m[1]}`); else if (m = /^set (?:ip )?dscp (\S+)/.exec(l)) L.push('  QoS Set', `    dscp ${m[1]}`, `      Packets marked ${pk}`); else if (m = /^police cir (\d+)/.exec(l)) L.push('  police:', `      cir ${m[1]} bps, bc ${Math.round(m[1] / 32)} bytes`, `    conformed ${Math.round((kb - dr) * 37.5)} packets, ${Math.round((kb - dr) * 37500)} bytes; actions:`, '      transmit', `    exceeded ${Math.round(dr * 37.5)} packets, ${Math.round(dr * 37500)} bytes; actions:`, '      drop', `    conformed ${Math.round(kb - dr) * 1000} bps, exceeded ${Math.round(dr) * 1000} bps`); else if (l === 'fair-queue') L.push(`  Fair-queue: per-flow queue limit 16 packets`); else if (m = /^service-policy (\S+)/.exec(l)) L.push('', `  Service-policy : ${m[1]}`, '', ...row(n.polOf(me, m[1]), pk && pkG(q, me, i), 1, C).split('\n').map(x => '    ' + x)); }
      return L.join('\n');
    }).join('\n\n');
    const top = n.polOf(me, nm), G = pk && pkG(q, me, i), df = top.find(c => c.n === 'class-default'), nest = top.length === 1 && df?.l.some(l => /^service-policy /.test(l)), tot = G && nest ? [{ c: { n: 'class-default' }, in: G.reduce((a, g) => a + g.in, 0), out: G.reduce((a, g) => a + g.out, 0) }] : G; o.push(`\n  Service-policy ${dir}: ${nm}\n\n` + row(top, tot, 0, pk?.C || n.speed(me, i) * 1000).split('\n').map(x => '    ' + x).join('\n'));
  } return o.length ? ' ' + i + ' ' + o.join('\n') : '';
}, pkG = (q, me, i) => q[me + '|' + i.replace(/\..*/, '')]?.G, sum = G => (G || []).reduce((a, g) => a + Math.max(0, g.in - g.out), 0), pk0 = G => sum(G) > 0;
def('policy-map interface#', function (n, me, d, i) { return n.isec(me, i) ? pmIf(n, me, i).replace(/ +$/gm, '') : '% Invalid interface'; }); def('policy-map interface', function (n, me, d) { return d.s.filter(s => /^interface /.test(s.h) && s.l.some(l => /^service-policy/.test(l))).map(s => pmIf(n, me, s.h.slice(10)).replace(/ +$/gm, '')).join('\n'); });
def('mls qos', function (n, me) { return !n.sw(me) ? NOSW() : `QoS is ${n.gl(me, /^mls qos$/) ? 'enabled' : 'disabled'}\nQoS ip packet dscp rewrite is enabled`; }); def('mls qos interface#', function (n, me, d, i) { if (!n.sw(me)) return NOSW(); const s = n.pcfg(me, i), t = n.L(s, /^mls qos trust (dscp|cos)/)?.[1], v = n.L(s, /^mls qos trust device/), ph = n.ends(me, i).some(x => n.d[x].phone), on = n.gl(me, /^mls qos$/), st = !on || !t || v && !ph ? 'not trusted' : 'trust ' + t; return `${i}\n${on ? '' : 'QoS is disabled. When QoS is enabled, following settings will be applied\n'}trust state: ${st}\ntrust mode: ${t ? 'trust ' + t : 'not trusted'}\ntrust enabled flag: ${v && !ph ? 'dis' : 'ena'}\nCOS override: dis\ndefault COS: 0\nDSCP Mutation Map: Default DSCP Mutation Map\nTrust device: ${v ? 'cisco-phone' : 'none'}\nqos mode: port-based`; });
/* ---- удалённый доступ ---- */
const vpnL = (n, me) => Object.entries(n.vpn || {}).filter(([, v]) => v.srv === me), pubOf = (n, x, v) => { const r = n.fwd(x, { src: null, dst: v.host, proto: 'udp', sport: 4500, dport: 4500 }); return r.p.src; };
{ const o = V['crypto ipsec sa']; V['crypto ipsec sa'] = function (n, me, ...a) {
  const L = vpnL(n, me); if (!L.length) return o.call(this, n, me, ...a); const s = L.map(([x, v]) => `interface: ${v.sf.n}\n    Crypto map tag: ${v.sf.n}-head-0, local addr ${v.host}\n\n   local  ident (addr/mask/prot/port): (0.0.0.0/0.0.0.0/0/0)\n   remote ident (addr/mask/prot/port): (${v.ip}/255.255.255.255/0/0)\n   current_peer ${pubOf(n, x, v)} port 49152\n    #pkts encaps: 1482, #pkts encrypt: 1482, #pkts digest: 1482\n    #pkts decaps: 1479, #pkts decrypt: 1479, #pkts verify: 1479\n    #send errors 0, #recv errors 0\n     current outbound spi: 0x5C3E91A7(1547604391)`).join('\n\n'), p = o.call(this, n, me, ...a); return (p === 'No SAs found' ? '' : p + '\n\n') + s; }; }
/* клиент VPN показывает на компьютере свой адаптер */
{ const w = Cli.prototype.win; Cli.prototype.win = function (line, raw) { const o = w.call(this, line, raw), v = !this.os && /^\s*ipconfig(\s+\/all)?\s*$/i.test(line) && this.net.S.vpn?.[this.n]; return !v || typeof o !== 'string' ? o : '\nEthernet adapter Cisco AnyConnect:\n\n' + (/all/i.test(line) ? '   Description . . . . . . . . . . . : Cisco AnyConnect Virtual Miniport Adapter for Windows x64\n' : '') + `   IPv4 Address. . . . . . . . . . . : ${v.ip}\n   Subnet Mask . . . . . . . . . . . : 255.255.255.255\n   Default Gateway . . . . . . . . . : ${v.split ? '' : '0.0.0.0'}\n` + (/all/i.test(line) && v.dns ? `   DNS Servers . . . . . . . . . . . : ${v.dns}\n` : '') + o; }; }
def('crypto ikev2 sa', function (n, me) { const L = vpnL(n, me); return !L.length ? '' : ' IPv4 Crypto IKEv2  SA\n\nTunnel-id Local                 Remote                fvrf/ivrf            Status\n' + L.map(([x, v], i) => { const pr = n.secs(me, /^crypto ikev2 proposal /)[0], e = re => n.L(pr, re)?.[1]; return P(i + 1, 10) + P(v.host + '/4500', 22) + P(pubOf(n, x, v) + '/' + (49152 + i), 22) + P('none/none', 21) + `READY\n      Encr: ${(e(/^encryption (.+)/) || 'aes-cbc-256').replace(/-cbc-(\d+)/, '-CBC, keysize: $1').toUpperCase().replace('KEYSIZE', 'keysize')}, PRF: ${e(/^integrity (\S+)/)?.toUpperCase() || 'SHA512'}, Hash: ${e(/^integrity (\S+)/)?.toUpperCase() || 'SHA512'}, DH Grp:${e(/^group (\d+)/) || 19}, Auth sign: RSA, Auth verify: AnyConnect-EAP\n      Life/Active Time: 86400/1284 sec`; }).join('\n\n') + '\n\n IPv6 Crypto IKEv2  SA'; });
def('crypto ikev2 session', function (n, me) { return vpnL(n, me).map(([x, v], i) => ` IPv4 Crypto IKEv2 Session\n\nSession-id:${i + 1}, Status:UP-ACTIVE, IKE count:1, CHILD count:1\n\nTunnel-id Local                 Remote                fvrf/ivrf            Status\n${P(i + 1, 10)}${P(v.host + '/4500', 22)}${P(pubOf(n, x, v) + '/' + (49152 + i), 22)}${P('none/none', 21)}READY\nChild sa: local selector  0.0.0.0/0 - 255.255.255.255/65535\n          remote selector ${v.ip}/0 - ${v.ip}/65535`).join('\n\n'); });
def('ip local pool', function (n, me, d) { return ' Pool                     Begin           End             Free  In use   Blocked\n' + d.g.map(l => /^ip local pool (\S+) (\S+) (\S+)/.exec(l)).filter(Boolean).map(m => { const all = ip2n(m[3]) - ip2n(m[2]) + 1, u = vpnL(n, me).filter(([, v]) => ip2n(v.ip) >= ip2n(m[2]) && ip2n(v.ip) <= ip2n(m[3])).length; return ' ' + P(m[1], 25) + P(m[2], 16) + P(m[3], 16) + R(all - u, 4) + R(u, 8) + R(0, 10); }).join('\n'); });
/* ---- что видно на сервере и клиенте: syslog, snmpget, NTP, VPN ---- */
Object.assign(Cli.prototype, {
  /* строки, которые принял сервер syslog */
  slog() {
    const n = this.net.S, o = []; for (const m in n.d) if (!n.d[m].pc && !n.d[m].lock) for (const h of n.logOut(m)) if (h.ok && h.dev === this.n) { const c = new Cli(n, m), t = V.logging.call(c, n, m, n.d[m], '', n.l3[m], 1, 1); t.forEach((l, i) => { if (sevL(l) <= h.lvl) o.push({ k: i, t: `Mar  5 03:${String(Math.min(13, i)).padStart(2, '0')}:${String(i * 17 % 60).padStart(2, '0')} ${h.src} ${i + 1}: ${n.gl(m, /^logging origin-id hostname/) ? m + ': ' : ''}${stamp(n, m, i)}${l.replace(/\n\s*/g, ' ')}` }); }); }
    return o.sort((a, b) => a.k - b.k).map(x => x.t);
  },
  srv2(line, t) {
    const n = this.net.S, k = t[0].replace(/^.*\//, ''), pc = this.d.pc; let m;
    if (/^(tail|cat|grep|less)$/.test(k) && pc.syslog && /\/var\/log/.test(line)) { const f = t.find(x => /^\/var\/log/.test(x)); if (f && !/^\/var\/log\/(network\.log|syslog)$/.test(f)) return `${k}: ${f}: No such file or directory`; let L = this.slog(); if (k === 'grep') { const w = t.slice(1).filter(x => x[0] !== '-' && x !== f)[0]?.replace(/["']/g, '') || '', D = n.d[w] && n.l3[w].filter(x => x.ip).map(x => x.ip), i = t.some(x => /^-\w*i/.test(x)); L = L.filter(l => (i ? l.toLowerCase().includes(w.toLowerCase()) : l.includes(w)) || D?.some(ip => l.includes(` ${ip} `))); } else if (k === 'tail') L = L.slice(-(+(/-n? ?(\d+)/.exec(line)?.[1] || 10))); return L.join('\n') || (k === 'grep' ? '' : tr('(файл пуст: ни одно устройство сюда не пишет)', '(the file is empty: no device logs here)')); }
    if (/^snmp(get|walk|set|bulkwalk)$/.test(k)) {
      const A = {}, z = []; for (let i = 1; i < t.length; i++) { const w = /^-([a-zA-Z])(.*)$/.exec(t[i]); if (!w) z.push(t[i].replace(/["']/g, '')); else A[w[1]] = (w[2] || t[++i] || '').replace(/["']/g, ''); } const ip = z[0]; if (!ip || !A.v) return `No hostname specified.\nUSAGE: ${k} [OPTIONS] AGENT OID [OID]...`; const oid = z[1] || (k === 'snmpget' ? '' : 'system'), M = isIp(ip) ? ip : n.resolve(this.n, ip).ip; if (!M) return `${k}: Unknown host (${ip})`; const r = n.talk(this.n, M, { proto: 'udp', port: 161 }), dev = r.ok && r.f.dev, w = k === 'snmpset', TO = `Timeout: No Response from ${ip}.`; if (!dev || n.d[dev].pc) return TO;
      const e = n.snmpTry(this.n, dev, A.v === '3' ? { u: A.u, aa: /^auth/.test(A.l || '') ? (A.a || 'MD5') : '', a: /^auth/.test(A.l || '') ? A.A : '', pa: A.l === 'authPriv' ? (A.x || 'DES') : '', p: A.l === 'authPriv' ? A.X : '' } : A.c, w, M); if (e === 'user') return `${k}: Unknown user name`; if (e === 'auth') return `${k}: Authentication failure (incorrect password, community or key)`; if (e === 'noaccess') return w ? 'Error in packet.\nReason: noAccess' : 'Error in packet\nReason: authorizationError (access denied to that object)'; if (e) return TO; const h = n.gl(dev, /^hostname (\S+)/)?.[1] || dev, dm = n.gl(dev, /^ip domain-name (\S+)/)?.[1];
      const IF = [...n.d[dev].ports, ...n.l3[dev].map(f => f.n)].filter((x, i, L) => L.indexOf(x) === i), T = [['sysDescr.0', 'STRING: ' + run(new Cli(n, dev), 'show version').split('\n')[0]], ['sysUpTime.0', 'Timeticks: (1284500) 3:34:05.00'], ['sysContact.0', 'STRING: ' + (n.gl(dev, /^snmp-server contact (.+)/)?.[1] || '')], ['sysName.0', 'STRING: ' + h + (dm ? '.' + dm : '')], ['sysLocation.0', 'STRING: ' + (n.gl(dev, /^snmp-server location (.+)/)?.[1] || '')], ...IF.map((i, j) => [`ifDescr.${j + 1}`, 'STRING: ' + i]), ...IF.map((i, j) => [`ifOperStatus.${j + 1}`, 'INTEGER: ' + ((n.iface(dev, i)?.up || n.up(dev, i)) ? 'up(1)' : 'down(2)')])], pre = x => (/^sys/.test(x) ? 'SNMPv2-MIB::' : 'IF-MIB::') + x, q = oid.replace(/^.*::/, '').replace(/^\.?1\.3\.6\.1\.2\.1\.1\.5\.0$/, 'sysName.0').replace(/^\.?1\.3\.6\.1\.2\.1\.1\.1\.0$/, 'sysDescr.0').replace(/^\.?1\.3\.6\.1\.2\.1\.1$/, 'system'); if (w) { const v = z.slice(3).join(' '), x = /^(sysName|sysLocation|sysContact)/.exec(q)?.[1]; if (!x) return 'Error in packet.\nReason: notWritable'; const c = new Cli(n, dev); c.m = 'cfg'; c.run(x === 'sysName' ? 'hostname ' + v : `snmp-server ${x === 'sysLocation' ? 'location' : 'contact'} ${v}`); return `SNMPv2-MIB::${x}.0 = STRING: ${v}`; }
      const L = T.filter(([x]) => k === 'snmpget' ? x === q : q === 'system' ? /^sys/.test(x) : /^(interfaces|ifTable)$/.test(q) ? /^if/.test(x) : x.startsWith(q)); return L.length ? L.map(([x, v]) => `${pre(x)} = ${v}`).join('\n') : `${/^sys/.test(q) ? 'SNMPv2-MIB' : 'IF-MIB'}::${q} = No Such Object available on this agent at this OID`;
    }
    if (/^(vpncli|vpn)$/.test(k) || /^vpncli/.test(line)) { const w = (t[1] || 'state').toLowerCase(), v = pc.vpn, on = n.vpn?.[this.n]; if (!v) return tr('(VPN-клиент на этом компьютере не настроен)', '(no VPN profile on this computer)'); const why = { name: 'The VPN service failed to resolve the gateway address.', reach: 'Connection attempt has timed out. Please verify Internet connectivity.', auth: 'Login failed.', pool: 'The secure gateway has rejected the connection attempt. No address available for SVC connection.', cfg: 'The secure gateway has rejected the connection attempt.' }; if (w === 'connect' || w === 'disconnect') { this.d.pc = { ...pc, vpn: { ...v, on: w === 'connect' ? 1 : 0 } }; n.touch(); n.S; this.did = 1; const b = n.vbad?.[this.n]; return w === 'disconnect' ? '  >> state: Disconnected' : n.vpn?.[this.n] ? `  >> contacting host (${v.host}) for login information...\n  >> state: Connected\n  >> notice: Connected to ${v.host}.` : `  >> contacting host (${v.host}) for login information...\n  >> error: ${why[b] || why.reach}`; } return `  >> state: ${on ? 'Connected' : 'Disconnected'}` + (w === 'stats' && on ? `\n    Client Address (IPv4):  ${on.ip}\n    Server Address:         ${on.host}\n    Tunnel Mode (IPv4):     ${on.split ? 'Split Include' : 'Tunnel All Traffic'}` : !on && v.on ? `\n  >> error: ${why[n.vbad?.[this.n]] || why.reach}` : ''); }
    if (pc.ntp && /^(chronyc|ntpq)$/.test(k)) return `Stratum         : ${pc.ntp.st || 2}\nLeap status     : Normal`;
    return undefined;
  },
});

const show0 = Cli.prototype.show; Cli.prototype.show = function (r) { if (/<if> (switchport|transceiver)/.test(r.p)) this._if = r.out[2]; return show0.call(this, r); };
/* Применить текст конфигурации без вывода */
const file = (net, t) => t[0] === '=' && net.d[t.slice(1)] ? net.text(t.slice(1)) : t; /* '=SW1': копия конфигурации SW1 на эту минуту */
function load(net, n, text) { LAX++; try { return load_(net, n, text); } finally { LAX--; } }
function load_(net, n, text) { const c = new Cli(net, n); c.m = 'cfg'; c.bot = 1; const bad = []; for (const l of text.split('\n')) { const x = l.trim(); if (!c.ask && (!x || x === '!')) { if (l[0] === '!' && c.m !== 'cfg') { c.m = 'cfg'; c.cls = c.range = null; } continue; } /* «!» с начала строки закрывает раздел: policy profile и следующий за ним vlan не путаются */ if (c.m === 'exec') c.m = 'cfg'; const o = c.run(x).replace(/^%[A-Z\d_v]+-\d-.*$\n?/gm, ''); if (/^%|\n%|Bad mask|rejected/.test(o) && !/Creating|NOTE|\[OK\]/.test(o)) bad.push(n + ': ' + x + ' → ' + o.trim()); } c.hide(); return bad; }
const RTK = ['dr', 'conf', 'sq', 'ng', 'lgx', 'clk', 'flow', 'rate', 'rf', 'fx']; /* что из net.rt переживает сохранение */
/* Сеть клиента на шаге k. saved: то, что игрок оставил после прошлой задачи; без него берётся эталон. */
function make(cl, k, saved) {
  const net = new Net(cl.net, k), bad = []; net.quiet = 1; net.hold = 1;
  /* сначала адаптеры: port security при загрузке должен видеть нынешний MAC, а не заводской */
  for (const n in net.d) if (net.d[n].pc && saved?.pc?.[n]) { net.d[n].pc = { ...saved.pc[n] }; net.replug(n); }
  for (const k in saved?.med || {}) { const l = net.lineOf(k); if (l) l.m = { ...saved.med[k] }; }
  for (const n in net.d) if (!net.d[n].pc) { const s = saved?.cfg?.[n]; bad.push(...load(net, n, s ? s.t : cl.net.dev[n].cfg || '')); if (s ? s.rsa : cl.net.dev[n].rsa) net.d[n].rsa = 1; if (s) for (const k of ['own', 'upt', 'fl']) if (s[k]) net.d[n][k] = s[k]; if (net.d[n].t === 's' && bare(net.text(n)) && !net.sec(n, 'interface Vlan1')) net.d[n].s.push({ h: 'interface Vlan1', l: [] }); }
  if (saved?.hsrp) net.rt.hsrp = { ...saved.hsrp }; for (const k of RTK) if (saved?.[k]) net.rt[k] = JSON.parse(JSON.stringify(saved[k])); if (saved?.dns) dnsPut(net, saved.dns);
  for (const n in saved?.cfg || {}) if (net.d[n]) for (const [k, v] of [['ridOld', 4], ['ridOld6', 6]]) { const val = saved.cfg[n][k]; if (!val) continue; const secs = net.secs(n, v === 6 ? /^ipv6 router ospf / : /^router ospf /); if (typeof val === 'string') { if (secs[0]) net.d[n][k] = { s: secs[0], id: val }; } else { const m = {}; let s0 = null, id0 = ''; for (const [h, id] of Object.entries(val)) { const s = secs.find(x => x.h === h); if (s) { m[h] = id; s0 ||= s; id0 ||= id; } } if (s0) net.d[n][k] = { s: s0, id: id0, m }; } }
  for (const n in saved?.cfg || {}) if (net.d[n] && saved.cfg[n].rev !== undefined) net.d[n].rev = saved.cfg[n].rev;
  if (saved?.err) net.rt.err = { ...saved.err }; if (saved?.gh) net.rt.gh = { ...saved.gh };
  /* защита портов судит по загруженной конфигурации целиком, а не по каждой строке */
  net.hold = 0; net.touch(); net.S; for (const n in net.d) if (net.d[n].tftp) { const F = net.d[n].tftp = { ...(saved?.tftp?.[n] || net.d[n].tftp) }; for (const f in F) F[f] = file(net, F[f]); }
  net.bulk = 1; if (!saved) for (let i = 0; i < k; i++) { bad.push(...patch(net, cl.tasks[i].apply), ...patch(net, cl.tasks[i].fix)); }
  net.bulk = 0; net.S; net.bad = bad; net.quiet = 0; return mark(net);
}
/* Запомнить текущую конфигурацию как исходную: от неё считается, сколько строк изменил игрок */
function mark(net) { for (const n in net.d) { const d = net.d[n]; if (d.pc) d.pc0 = JSON.stringify(d.pc); else { d.boot = new Cli(net, n).text(); d.savedOk = 0; } } return net; }
function fault(net, f) { net.quiet = 1; const b = patch(net, f); net.quiet = 0; net.hits = {}; mark(net); return b; }
function save(net) { const o = { cfg: {}, pc: {}, hsrp: { ...net.S.rt.hsrp }, err: { ...net.rt.err }, gh: { ...net.rt.gh }, ...Object.fromEntries(RTK.filter(k => Object.keys(net.rt[k] || {}).length).map(k => [k, JSON.parse(JSON.stringify(net.rt[k]))])), ...(net.dnsX ? { dns: JSON.parse(JSON.stringify(net.dnsX)) } : {}) }, md = net.lines.filter(l => JSON.stringify(l.m) !== l.o); if (md.length) o.med = Object.fromEntries(md.map(l => [net.d[l.b].pc ? l.b + '|' : l.a + '|' + l.i, { ...l.m }])); for (const n in net.d) if (net.d[n].tftp) (o.tftp ||= {})[n] = { ...net.d[n].tftp }; for (const n in net.d) { const d = net.d[n]; if (d.pc) o.pc[n] = { ...d.pc }; else { o.cfg[n] = { t: new Cli(net, n).text(), rsa: d.rsa || 0 }; if (d.own) o.cfg[n].own = 1; for (const [k, v] of [['ridOld', 4], ['ridOld6', 6]]) if (d[k]) { const secs = net.secs(n, v === 6 ? /^ipv6 router ospf / : /^router ospf /), m = {}; for (const [h, id] of Object.entries(d[k].m || {})) if (secs.some(s => s.h === h)) m[h] = id; if (d[k].s && d.s.includes(d[k].s)) m[d[k].s.h] = d[k].id; const ks = Object.keys(m); if (ks.length === 1 && secs[0]?.h === ks[0]) o.cfg[n][k] = m[ks[0]]; else if (ks.length) o.cfg[n][k] = m; } if (net.sw(n) && (d.rev || net.b.dev[n].rev)) o.cfg[n].rev = d.rev || 0; if (d.upt && d.upt !== net.b.dev[n].upt) o.cfg[n].upt = d.upt; if (d.fl) o.cfg[n].fl = { ...d.fl }; } } return o; }
/* Проверки шага k: свои и все прошлые */
function checks(cl, k) { const o = []; for (let i = 0; i <= k; i++) for (const t of cl.tasks[i].tests) if (t.until === undefined || k < t.until) o.push({ ...t, own: i === k }); return o; }
/* правки записей DNS в задаче: копия поверх данных клиента, null удаляет запись */
function dnsPut(net, X) { net.dns = { ...net.dns }; for (const s in X) { const Z = net.dns[s] = { ...net.dns[s] }; for (const k in X[s]) { if (X[s][k] === null) delete Z[k]; else Z[k] = X[s][k]; ((net.dnsX ||= {})[s] ||= {})[k] = X[s][k]; } } net.dirty = 1; }
function patch(net, f) { const bad = []; for (const n in f || {}) { if (n === '_dns') { dnsPut(net, f[n]); continue; } if (n === '_conf') { net.rt.conf = { ...net.rt.conf }; net.rt.sq = { ...net.rt.sq }; for (const d in f[n]) { if (f[n][d]) { net.rt.conf[d] = Object.fromEntries(f[n][d].map(x => [x, 'Ping'])); net.rt.sq[d] = f[n][d].slice(); } else { delete net.rt.conf[d]; delete net.rt.sq[d]; } } net.touch(); continue; } if (n === '_dr') { net.S; const R = net.rt.dr ||= {}; for (const k in f[n]) { const [d, i] = k.split('|'), F = net.iface(d, normIf(i)); if (!F) { bad.push('_dr: нет порта ' + k); continue; } for (const { f: y } of net.bcast(F)) if (R['4|' + y.dev + '|' + y.n] === f[n][k]) delete R['4|' + y.dev + '|' + y.n]; R['4|' + d + '|' + F.n] = f[n][k]; } net.touch(); continue; } if (n === '_flow') { net.rt.flow = f[n].map(x => ({ ...x })); net.touch(); continue; } if (n === '_rate' || n === '_clk') { const k = n.slice(1); net.rt[k] = { ...net.rt[k], ...f[n] }; if (k === 'clk') for (const d in f[n]) if (net.d[d]) delete net.d[d].clk; net.touch(); continue; } if (n === '_rf') { const R0 = net.rt.rf || {}, X = f[n]; net.rt.rf = { ...R0, ...(X.alien ? { alien: X.alien } : {}), ...(X.noise ? { noise: { ...R0.noise, ...X.noise } } : {}), ...(X.places ? { places: Object.fromEntries([...new Set([...Object.keys(R0.places || {}), ...Object.keys(X.places)])].map(p => [p, { ...R0.places?.[p], ...X.places[p] }])) } : {}) }; net.touch(); continue; } if (n === '_nat') { net.rt.ng = { ...f[n] }; net.touch(); continue; } if (n === '_med') { for (const k in f[n]) { const l = net.lineOf(k); if (l) net.setMed(l, f[n][k]); else bad.push('_med: нет линии ' + k); } net.touch(); continue; } if (n === '_tftp') { for (const d in f[n]) { const F = net.d[d].tftp ||= {}; for (const k in f[n][d]) F[k] = file(net, f[n][d][k]); } continue; } if (n === '_gh') { net.rt.gh = { ...f[n] }; net.touch(); continue; } if (n === '_rt') { Object.assign(net.rt.hsrp, f[n]); net.touch(); continue; } if (typeof f[n] === 'object') { Object.assign(net.d[n].pc, f[n]); net.replug(n); } else bad.push(...load(net, n, f[n])); net.touch(); if (!net.quiet) net.S; } if (!net.bulk) net.S; return bad; }
/* Чем конфигурация отличается от исходной */
function delta(net) { const r = {}; for (const n in net.d) { const d = net.d[n]; if (d.pc) continue; const A = flat(d.boot), B = flat(new Cli(net, n).text()); const add = B.filter(x => !A.includes(x)), del = A.filter(x => !B.includes(x)); if (add.length + del.length) r[n] = { add, del }; } return r; }
const flat = t => { let h = ''; return t.split('\n').map(l => { if (!/^\s/.test(l)) { h = l; return l; } return h + ' ›' + l; }).filter(l => l !== '!'); };
G.NetSim.ext = { EXEC, GL, IFS, IFR, SUB, HDR, PRM, QUIET, NOOP, PRE, WLP, V, def, ali, ALI, run, sha, stamp, clkTxt, match, P, R, tr, NOSW }; /* для wifi.js */
Object.assign(G.NetSim, { Cli, make, patch, delta, load, mark, fault, save, checks });
/* ================= сессии по сети: SSH и Telnet ================= */
/* Каждая сессия это ещё один Cli над той же конфигурацией. this.child: куда отсюда зашли, this.via: откуда пришли.
   Реестр лежит рядом с сетью, а не в ней, поэтому в сохранение сессии не попадают */
const SES = new WeakMap(), sesOf = (n, m) => (SES.get(n) || []).filter(c => !m || c.n === m), sesGone = (n, m) => { for (const c of sesOf(n)) if (c.n === m || c.via.parent.n === m) c.via.gone = 1; };
const bnr = (n, m, w) => new RegExp(`^banner ${w} \\^C([^]*)\\^C$`).exec(n.d[m].g.find(l => l.startsWith(`banner ${w} `)) || '')?.[1] || '';
const LOGL = /^(%[A-Z][A-Z\d_]*(-[A-Z\d_]+)?-[0-7]-|R?STP[:(])/;
Object.assign(Cli.prototype, {
  /* самая глубокая открытая сессия: с ней и говорит клавиатура */
  enter_(m, via, lvl) {
    const n = this.net, c = new Cli(n, m), L = SES.get(n) || [], busy = new Set(sesOf(n, m).map(x => x.via.line)); let i = 0; while (busy.has(i)) i++;
    c.via = { ...via, parent: this, line: i }; c.priv = lvl === 15 ? 1 : 0; c.lvl = lvl; c.notes = this.notes; this.child = c; L.push(c); SES.set(n, L);
  },
  /* закрыть эту сессию и все, что открыты из неё */
  shut() { const L = SES.get(this.net) || [], p = this.via.parent; for (let c = this; c; c = c.child) { c.over = 1; c.ask = null; c.m = 'exec'; if (L.includes(c)) L.splice(L.indexOf(c), 1); } delete p.child; return p; },
  bye() { const { ip, ssh } = this.via, p = this.shut(); return p.pc ? ssh ? `Connection to ${ip} closed by foreign host.` : '\nConnection to host lost.' : `\n[Connection to ${ip} closed by foreign host]`; },
  /* доходят ли пакеты уже открытой сессии. access-class и transport input проверяют только новый вход, старую сессию они не рвут */
  live_() {
    const v = this.via, a = v.parent.n, N = this.net.S, me = this.n; if (v.gone || v.parent.pc && N.l3[a][0].ip !== v.own) return false; const t = N.talk(a, v.ip, { proto: 'tcp', port: v.port }); if (t.f.dev === me && (t.ok || t.st === 'refused')) return true;
    const s = [], f = N.fwd(a, { src: null, dst: v.ip, proto: 'tcp', sport: 49152, dport: v.port, size: 100, est: 1 }, s); if (!f.ok || f.dev !== me) return false; const r = N.fwd(me, { ...f.p, src: f.p.dst, dst: f.p.src, sport: f.p.dport, dport: f.p.sport, est: 1 }, s); return r.ok && r.dev === a;
  },
  dead() { let R = null; for (let c = this; c.via; c = c.via.parent) if (!c.live_()) R = c; return R; },
  /* связь пропала: клиент долго ждёт и сдаётся. lost: строка, которая до устройства уже не дошла */
  cut(lost) {
    const { ip, ssh, gone } = this.via, h = this.n, p = this.shut(), os = p.os; p.drop = 1; if (gone) return p.pc ? ssh ? `Connection to ${ip} closed by remote host.\nConnection to ${ip} closed.` : '\nConnection to host lost.' : `\n[Connection to ${ip} closed by foreign host]`;
    const say = !p.pc ? `% Connection timed out; remote host not responding\n[Connection to ${ip} closed by foreign host]` : !ssh ? '\nConnection to host lost.' : `Read from remote host ${ip}: ${os === 'mac' ? 'Operation' : 'Connection'} timed out\nConnection to ${ip} closed.\nclient_loop: send disconnect: ${os ? 'Broken pipe' : 'Connection reset'}`;
    return tr(`(Сессия замерла: пакеты до ${h} и обратно больше не ходят.${lost ? '\nПоследняя строка до него не дошла.' : ''}\nЧерез пару минут клиент сдаётся.)`, `(The session froze: packets no longer get to ${h} and back.${lost ? '\nYour last line never reached it.' : ''}\nAfter a couple of minutes the client gives up.)`) + '\n' + say + '\n' + tr(`(Всё, что ${h} уже принял, на нём осталось.\nВкладка ${h} это консольный кабель, она работает и без сети.)`, `(Everything ${h} already accepted is still there.\nThe ${h} tab is the console cable, it works without the network.)`);
  },
  /* по сети сообщения журнала видны только после terminal monitor, на консоли устройства они появляются всегда */
  seen(t) { if (!this.via || !t) return t; const L = t.split('\n'), log = L.filter(l => LOGL.test(l)); if (log.length) G.CAP?.say?.(this.net, this.n, log.join('\n')); return this.mon ? t : L.filter(l => !LOGL.test(l)).join('\n'); },
  /* уровни 2-14: обычные команды и то, что открыли через privilege exec level */
  midL() { const G2 = this.d.g.map(l => /^privilege exec (?:all )?level (\d+) (.+)$/.exec(l)).filter(m => m && +m[1] <= this.lvl).map(m => m[2].toLowerCase().split(/\s+/)), U = new Set(USER()); return EXEC.filter(p => { if (U.has(p) || p === 'disable') return true; const t = p.split(' '); return G2.some(w => w.every((x, i) => (t[i] || '').split('|').some(y => y.startsWith(x)))); }); },
  /* enable по сети: без пароля не пустят, и забытый здесь не прощают */
  enVty() {
    if (this.priv) return ''; const n = this.net, S = n.enPw(this.n), M = n.gl(this.n, /^aaa new-model$/) && n.methods(this.n, 'enable'), in_ = () => { this.priv = 1; this.lvl = 15; return ''; }; if (M && M[0]?.[0] === 'none') return in_();
    if (!S && !M) return '% No password set\n' + tr(`(По сети enable без пароля не пускает.\nЗадать enable secret можно на вкладке ${this.n}, это консольный кабель.)`, `(Over the network, enable never works without a password.\nSet enable secret on the ${this.n} tab, which is the console cable.)`); let k = 0;
    const ask = () => { this.ask = { q: 'Password: ', secret: 1, f: x => { if (M ? n.S.authBy(this.n, M, this.via.user, x).r === 'accept' : pwEq(S, x)) return in_(); if (M) return '% Error in authentication.'; if (++k < 3) { ask(); return ''; } return /^enable secret/.test(n.gl(this.n, /^enable secret/)?.[0] || '') ? '% Bad secrets' : '% Bad passwords'; } }; }; ask(); return '';
  },
});
Object.defineProperty(Cli.prototype, 'top', { get() { let c = this; while (c.child) c = c.child; return c; } });
{ const run = Cli.prototype.run; Cli.prototype.run = function (raw) {
  if (this.child) return this.top.run(raw); if (this.over) return ''; if (sesOf(this.net).length && this.sec && !/^(exec|cfg)$/.test(this.m) && !this.d.s.includes(this.sec)) Object.assign(this, { m: 'cfg', sec: null, range: null }); /* раздел удалили из другой сессии */
  if (!this.via) return run.call(this, raw); let d = this.dead(); if (d) return d.cut(raw.trim()); const o = run.call(this, raw); if (this.over) return o; d = this.top.dead(); return d ? [d.via.gone ? '' : o, d.cut('')].filter(Boolean).join('\n') : o;
}; }
/* ключи, которых у команды нет. Возвращает ответ программы или undefined */
const IPCU = '\nError: unrecognized or incomplete command line.\n\nUSAGE:\n    ipconfig [/allcompartments] [/? | /all |\n                                 /renew [adapter] | /release [adapter] |\n                                 /renew6 [adapter] | /release6 [adapter] |\n                                 /flushdns | /displaydns | /registerdns |\n                                 /showclassid adapter |\n                                 /setclassid adapter [classid] |\n                                 /showclassid6 adapter |\n                                 /setclassid6 adapter [classid] ]';
const PNGU = '\nUsage: ping [-t] [-a] [-n count] [-l size] [-f] [-i TTL] [-v TOS]\n            [-r count] [-s count] [[-j host-list] | [-k host-list]]\n            [-w timeout] [-R] [-S srcaddr] [-c compartment] [-p]\n            [-4] [-6] target_name', TRCU = '\nUsage: tracert [-d] [-h maximum_hops] [-j host-list] [-w timeout]\n               [-R] [-S srcaddr] [-4] [-6] target_name', ARPU = '\nDisplays and modifies the IP-to-Physical address translation tables used by\naddress resolution protocol (ARP).\n\nARP -s inet_addr eth_addr [if_addr]\nARP -d inet_addr [if_addr]\nARP -a [inet_addr] [-N if_addr] [-v]';
const SSHU = 'usage: ssh [-46AaCfGgKkMNnqsTtVvXxYy] [-B bind_interface] [-b bind_address]\n           [-c cipher_spec] [-D [bind_address:]port] [-E log_file]\n           [-e escape_char] [-F configfile] [-I pkcs11] [-i identity_file]\n           [-J destination] [-L address] [-l login_name] [-m mac_spec]\n           [-O ctl_cmd] [-o option] [-P tag] [-p port] [-R address]\n           [-S ctl_path] [-W host:port] [-w local_tun[:remote_tun]]\n           destination [command [argument ...]]';
const CURL = new Set('head include silent show-error verbose location insecure max-time connect-timeout output user-agent header data data-raw json request resolve ipv4 ipv6 http1.0 http1.1 http2 http3 fail user proxy noproxy compressed tlsv1.2 tlsv1.3 cacert interface write-out remote-name retry version help manual trace trace-ascii range referer cookie form ssl-reqd no-progress-meter progress-bar dns-servers connect-to limit-rate path-as-is get url'.split(' '));
/* буквы ключей: V берёт значение, B нет. Слитные ключи разбираются по буквам */
const getopt = (a, B, V) => { for (let i = 0; i < a.length; i++) { if (a[i] === '--') return ''; if (a[i][0] !== '-' || a[i] === '-') continue; for (let j = 1; j < a[i].length; j++) { const c = a[i][j]; if (V.includes(c)) { if (j === a[i].length - 1) i++; break; } if (!B.includes(c)) return c; } } return ''; };
// Validate before capture too. A rejected command must not send DNS or ICMP.
G.NetSim.pingOptions = (args, win, os) => {
  let count, size;
  const V = os === 'mac' ? 'bcGghIiklMmPpSsTtWzK' : 'cCeFiIlmMNpQsStTwWH';
  const check = (isCount, value) => {
    const num = +value;
    if (!/^\d+$/.test(value) || (isCount ? num < 1 || num > 4294967295 : num > (win ? 65500 : 65507))) {
      if (win) return { error: isCount ? 'Bad value for option -n, valid range is from 1 to 4294967295.' : 'Bad value for option -l, valid range is from 0 to 65500.' };
      return { error: 'ping: invalid ' + (isCount ? 'count of packets to transmit' : 'packet size') + ': ' + value };
    }
    if (isCount) count = num; else size = num;
  };
  for (let i = 0; i < args.length; i++) {
    const flag = args[i];
    if (win) {
      const isCount = /^[-/]n$/i.test(flag);
      if (!isCount && !/^[-/]l$/i.test(flag)) continue;
      const err = check(isCount, args[++i] ?? '');
      if (err) return err;
      continue;
    }
    if (flag === '--') break;
    if (flag[0] !== '-' || flag === '-') continue;
    for (let j = 1; j < flag.length; j++) {
      const ch = flag[j];
      if (ch === 'c' || ch === 's') {
        const err = check(ch === 'c', j < flag.length - 1 ? flag.slice(j + 1) : args[++i] ?? '');
        if (err) return err;
        break;
      }
      if (V.includes(ch)) { if (j === flag.length - 1) i++; break; }
    }
  }
  if (count > 100) return { error: tr('Лимит тренажёра: 100 пакетов за команду ping.', 'Simulator limit: 100 packets per ping command.') };
  return { count, size };
};
const badOpt = (c, line) => {
  const t = line.trim().replace(/^sudo\s+/, '').split(/\s+/), k = t[0].toLowerCase().replace(/\.exe$/, ''), a = t.slice(1), os = c.os; let x;
  if (k === 'ssh') return (x = getopt(a.slice(0, a.findIndex((y, i) => y[0] !== '-' && !/^-\w*[bcDEeFIiJLlmOopPQRSWwB]$/.test(a[i - 1] || '')) >>> 0), '46AaCfGgKkMNnqsTtVvXxYy', 'BbcDEeFIiJLlmOopPQRSWw')) ? `${os === 'mac' ? 'ssh: illegal option' : 'unknown option'} -- ${x}\n${SSHU}` : undefined;
  if (k === 'curl') { x = a.find(y => /^--[a-z]/i.test(y) && !CURL.has(y.slice(2).replace(/^no-/, '').split('=')[0]) && !CURL.has(y.slice(2))) || (z => z && '-' + z)(getopt(a.filter(y => !/^--/.test(y)), '#01234aBfgGiIjJklLMnNOpqRsSvVZ:', 'AbcCdDeEFhHKmoPQrtTuUwxXyYz')); return x ? `curl: option ${x}: is unknown\ncurl: try 'curl --help' for more information` : undefined; }
  if (os) {
    const mac = os === 'mac';
    if (/^ping6?$/.test(k)) return (x = getopt(a, mac ? 'AaDdfnoQqRrv46' : '46aAbBdDfhLnOqrRUvV', mac ? 'bcGghIiklMmPpSsTtWzK' : 'cCeFiIlmMNpQsStTwWH')) ? mac ? `${k}: invalid option -- ${x}\nusage: ping [-AaDdfnoQqRrv] [-c count] [-G sweepmaxsize] [-g sweepminsize]\n            [-h sweepincrsize] [-i wait] [-l preload] [-M mask | time]\n            [-m ttl] [-p pattern] [-S src_addr] [-s packetsize]\n            [-t timeout] [-W waittime] [-z tos] host` : `ping: invalid option -- '${x}'\n\nUsage\n  ping [options] <destination>` : undefined;
    if (/^traceroute6?$/.test(k)) return (x = getopt(a, mac ? 'adDeFISnrvxE' : '46FInreUTDdA', mac ? 'AfgMmPpqstwziN' : 'fgimNqstwzpOMPl')) ? mac ? `traceroute: illegal option -- ${x}\nVersion 1.4a12+Darwin\nusage: traceroute [-adDeFInrSvx] [-A as_server] [-f first_ttl] [-g gateway] [-i iface]\n\t[-M first_ttl] [-m max_ttl] [-p port] [-P proto] [-q nqueries] [-s src_addr]\n\t[-t tos] [-w waittime] [-z pausemsecs] host [packetlen]` : `Bad option \`-${x}' (argc ${a.findIndex(y => y.includes(x)) + 1})` : undefined;
    if (k === 'netstat') return (x = getopt(a, mac ? 'AabcdgilLmnqrRsStvWx' : 'aAbceglnopNrsStuvwWxMi46CF', mac ? 'fIpw' : '')) ? mac ? `netstat: option requires an argument or is unknown -- ${x}\nusage: netstat [-AaLlnW] [-f address_family | -p protocol]\n       netstat [-gilns] [-f address_family]\n       netstat -r [-Aaln] [-f address_family]` : `netstat: invalid option -- '${x}'\nusage: netstat [-vWeenNcCF] [<Af>] -r         netstat {-V|--version|-h|--help}\n       netstat [-vWnNcaeol] [<Socket> ...]` : undefined;
    if (k === 'ip' && a[0]?.[0] === '-' && !/^-{1,2}(4|6|0|br\w*|c|color|d\w*|h\w*|j\w*|n|o\w*|p\w*|r\w*|s\w*|t\w*|a\w*|V\w*|f\w*)(=.*)?$/.test(a[0])) return `Option "${a[0]}" is unknown, try "ip -help".`; if (k === 'arp') return (x = getopt(a, mac ? 'adnlx' : 'aenvDd', mac ? 'fis' : 'HAifs')) ? mac ? 'usage: arp [-n] [-i interface] hostname\n       arp [-n] [-i interface] [-l] -a' : `arp: invalid option -- '${x}'\nUsage:\n  arp [-vn]  [<HW>] [-i <if>] [-a] [<hostname>]` : undefined; return undefined;
  }
  if (/^(ip|ifconfig)$/.test(k) && c.d.t === 'p') return `'${t[0]}' is not recognized as an internal or external command,\noperable program or batch file.`;
  const sw = a.filter(y => /^[-\/]/.test(y)).map(y => y.slice(1).toLowerCase());
  if (k === 'ipconfig') return a.length && (!/^[-\/]/.test(a[0]) || !/^(\?|all|allcompartments|renew6?|release6?|flushdns|displaydns|registerdns|(show|set)classid6?)$/i.test(a[0].slice(1)) || /^.(all|flushdns|displaydns|registerdns)$/i.test(a[0]) && a.length > 1 && !/^.all/i.test(a[0])) ? IPCU : /^.\?$/.test(a[0] || '') ? IPCU.slice(IPCU.indexOf('\nUSAGE')) : /^.registerdns$/i.test(a[0] || '') ? 'The requested operation requires elevation.' : undefined;
  const VAL = { ping: 'nlivrsjkwSc', tracert: 'hjwS' }[k], ALL = { ping: /^([tafrRp46nlivsjkwSc]|\?)$/, tracert: /^([dR46hjwS]|\?)$/ }[k];
  if (ALL) { const U = k === 'ping' ? PNGU : TRCU; for (let i = 0; i < a.length; i++) if (/^[-\/]./.test(a[i])) { const o = a[i].slice(1); if (o === '?') return U; if (!ALL.test(o)) return k === 'ping' ? `Bad option ${a[i]}.\n${U}` : `${a[i]} is not a valid command option.\n${U}`; if (VAL.includes(o)) { if (a[i + 1] === undefined) return `Value must be supplied for option ${a[i]}.`; i++; } } return undefined; }
  if (k === 'arp') return /^d$/.test(sw[0] || '') ? 'The ARP entry deletion failed: The requested operation requires elevation.' : a.length && !/^[ag]$/.test(sw[0] || '') || sw.some(y => !/^[agnv]$/.test(y)) ? ARPU : undefined;
  if (k === 'nslookup') { x = a.find(y => y[0] === '-' && y !== '-' && !/^-(q|t|ty|typ|type|querytype|cl|class|timeout|retry|port|domain|root|srchlist)=.+$|^-(no)?(deb\w*|d2|rec\w*|sea\w*|vc|def\w*|ig\w*|msxfr)$/i.test(y)); return x ? `*** Invalid option: ${x.slice(1)}` : undefined; }
  if (k === 'telnet') return sw.some(y => !/^[aeflt]$/.test(y[0])) ? '\ntelnet [-a][-e escape char][-f log file][-l user][-t term][host [port]]\n -a      Attempt automatic logon. Same as -l option except uses\n         the currently logged on user\'s name.\n -e      Escape character to enter telnet client prompt.\n -f      File name for client side logging\n -l      Specifies the user name to log in with on the remote system.\n -t      Specifies terminal type.\n host    Specifies the hostname or IP address of the remote computer\n         to connect to.\n port    Specifies a port number or service name.' : undefined;
};

})(typeof window === 'undefined' ? globalThis : window);
if (typeof require !== 'undefined') { require('./term.js'); require('./wifi.js'); }

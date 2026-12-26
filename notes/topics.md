# Темы игры: полный список владельца (24.12.2026) и покрытие

Правило: тема закрыта (2), когда она есть в игровой ситуации, а не только упомянута. Меняй статус здесь после каждой партии. После всех тем: полная проверка субагентами (жизненность, соответствие реальности, баги), это просил владелец. Всего строк: 125.

Статус: 2 есть, 1 частично, 0 нет. Формат: К консоль Cisco, Т терминал (Linux, Git, Python, curl), Г окно контроллера, Д дамп пакетов, Р расчёт адресов, С выбор схемы под требования клиента, П короткие ситуации на карточках. Порядок CCNA, DevNet, ENCOR и форматы утверждены 24.12.2026 (решения в plan.md). Этапы: plan.md.

Экзамены (проверено 24.12.2026): CCNA v1.1 сдают до 2 февраля 2027, с 3 февраля v2.0 (даты с сайтов подготовки, темы v2.0 на learningcontent.cisco.com). DevNet Associate теперь CCNA Automation 200-901 v1.1. ENCOR v1.2.


## 1. Fundamentals

| Тема | Статус | Формат | Партия |
|---|---|---|---|
| Hosts, clients, servers, LAN/WAN, device roles | 2 | П | 1 |
| IP vs MAC, ping, ARP | 2 | К | 1 |
| OSI and TCP/IP models, encapsulation, PDUs | 2 | Д | 1 |
| TCP vs UDP, ports, three-way handshake | 2 | Д | 1 |
| Copper cables, T568A/B, straight-through vs crossover | 2 | П | 1 |
| Fiber: single-mode, multimode | 2 | П | 1 |
| Interface errors, collisions, duplex and speed mismatch | 2 | К | 1 |
| Ethernet frame, MAC learning, flooding | 2 | К Д | 1 |
| Cisco IOS: modes, basic config, saving, backup | 2 | К | 1 |
| IPv4 header, TTL, fragmentation | 2 | Д | 1 |
| Private IPv4 addresses | 2 | Р | 1 |
| Subnetting: binary and block size | 2 | Р | 1 |
| VLSM | 2 | Р | 1 |
| Wildcard masks | 2 | К Р | 1 |
| IP settings on Windows, macOS, Linux | 2 | Т | 1 |

## 2. Switching

| Тема | Статус | Формат | Партия |
|---|---|---|---|
| VLANs, access ports, voice VLAN | 2 | К | 1 |
| Trunks, 802.1Q, native VLAN, allowed VLANs | 2 | К | 1 |
| DTP, VTP | 2 | К | 1 |
| Inter-VLAN routing: ROAS, SVI, routed ports | 2 | К | 1 |
| STP 802.1D: roles, states, timers, convergence | 2 | К | 1 |
| PVST+, Rapid PVST+ | 2 | К | 1 |
| PortFast, BPDU Guard, BPDU Filter, Root Guard, Loop Guard | 2 | К | 1 |
| MST: regions, instances, CIST | 0 | К | 4 |
| EtherChannel: PAgP, LACP, static, load balancing | 2 | К | 1 |
| CDP, LLDP | 2 | К | 1 |
| PoE | 2 | К П | 1 |

## 3. Wireless

| Тема | Статус | Формат | Партия |
|---|---|---|---|
| RF, 2.4 vs 5 GHz, channels | 2 | Г | 2 |
| BSS, ESS, IBSS, SSID, BSSID, roaming | 2 | Г П | 2 |
| WLC, LAG, SSID-to-VLAN mapping | 2 | Г | 2 |
| AP types and modes, CAPWAP | 2 | Г П | 2 |
| WPA, WPA2, WPA3, 802.1X | 2 | Г | 2 |
| WLAN setup in the GUI | 2 | Г | 2 |

## 4. Routing

| Тема | Статус | Формат | Партия |
|---|---|---|---|
| Routing table, longest prefix match, AD, metric | 2 | К | 1 |
| Static, default and floating routes | 2 | К | 1 |
| RIPv1/v2 | 0 | К | 4 |
| EIGRP: basics, metric, load balancing, comparison with OSPF | 0 | К | 4 |
| OSPF single area: router ID, hello, cost, DR/BDR, network types | 2 | К | 1 |
| OSPF multi-area: LSA types, summarization, filtering | 0 | К | 4 |
| PBR | 0 | К | 4 |
| BGP: AS, eBGP neighbors, best path | 2 | К | 4 |
| BGP: transit AS, filters, local preference, prepend, MP-BGP | 1 | К | 4 |
| Multicast: RPF, PIM SM, IGMPv2/v3, SSM, bidir, MSDP | 0 | К П | 4 |

## 5. IPv6

| Тема | Статус | Формат | Партия |
|---|---|---|---|
| Format, shortening, address types | 2 | Р | 1 |
| GUA, link-local, ULA, multicast, anycast | 2 | П | 1 |
| EUI-64 | 2 | Р | 1 |
| NDP, solicited-node, DAD | 2 | К | 1 |
| SLAAC, DHCPv6 | 2 | К | 1 |
| IPv6 static routes | 2 | К | 1 |
| OSPFv3 | 2 | К | 1 |

## 6. IP services

| Тема | Статус | Формат | Партия |
|---|---|---|---|
| DNS and record types | 2 | К Т | 1 |
| DHCP: DORA, pools, options, relay | 2 | К | 1 |
| NTP: stratum, server, client, peer, authentication | 2 | К | 2 |
| PTP | 0 | П | 4 |
| HSRPv1/v2, preempt, object tracking | 2 | К | 2 |
| VRRP | 2 | К | 2 |
| NAT: static, dynamic, PAT | 2 | К | 1 |
| TFTP, FTP | 2 | К | 2 |
| QoS: classification, marking, trust boundary | 2 | П К | 2 |
| QoS: queuing, congestion, policing, shaping | 2 | П К | 2 |
| QoS: reading a configuration | 0 | К | 4 |

## 7. Security

| Тема | Статус | Формат | Партия |
|---|---|---|---|
| Threats, vulnerabilities, exploits, mitigation | 2 | П | 2 |
| Security programs: awareness, training, physical access | 2 | П | 2 |
| Password policy, MFA, certificates, biometrics | 2 | П | 2 |
| Encryption, hashing, Diffie-Hellman | 2 | П | 2 |
| Password types, privilege levels | 2 | К | 2 |
| Telnet, SSH, line security | 2 | К | 2 |
| AAA: RADIUS, TACACS+ | 2 | К | 2 |
| Port security | 2 | К | 2 |
| DHCP attacks, DHCP snooping | 2 | К | 2 |
| DAI | 2 | К | 2 |
| Standard and extended ACLs | 2 | К | 2 |
| VPN: site-to-site, remote access | 2 | К П | 2 |
| IPsec: AH, ESP, modes, IKE phases | 2 | К | 4 |
| GRE, GRE over IPsec | 2 | К | 4 |
| CoPP | 0 | К | 4 |
| Next-generation firewall, IPS, threat defense, endpoint security | 0 | П С | 4 |
| TrustSec, MACsec | 0 | П | 4 |
| REST API security | 0 | Т П | 3 |
| Application security: secrets, XSS, SQL injection, CSRF | 0 | Т П | 3 |

## 8. Monitoring

| Тема | Статус | Формат | Партия |
|---|---|---|---|
| Syslog | 2 | К | 2 |
| SNMP | 2 | К | 2 |
| Debug, conditional debug | 0 | К | 4 |
| Ping, extended ping, traceroute | 2 | К | 2 |
| SPAN, RSPAN, ERSPAN | 0 | К | 4 |
| Flexible NetFlow | 0 | К | 4 |
| IP SLA | 0 | К | 4 |
| Catalyst Center | 0 | Г | 4 |

## 9. Design and architecture

| Тема | Статус | Формат | Партия |
|---|---|---|---|
| Access, distribution, core | 2 | С | 2 |
| 3-tier, 2-tier (collapsed core) | 2 | С | 2 |
| Spine-leaf | 2 | С | 2 |
| WAN, SOHO | 2 | С | 2 |
| High availability: redundancy, FHRP, SSO | 1 | С К | 4 |
| SD-Access: control plane, data plane, fabric | 0 | С П | 4 |
| SD-WAN: control plane, data plane | 0 | С П | 4 |

## 10. Virtualization and cloud

| Тема | Статус | Формат | Партия |
|---|---|---|---|
| VMs, hypervisor type 1 and 2 | 2 | П | 2 |
| Virtual switching | 2 | П С | 2 |
| Containers vs VMs | 2 | П | 2 |
| Docker: images, Dockerfile, ports | 0 | Т | 3 |
| VRF, VRF-lite | 0 | К | 4 |
| LISP, VXLAN | 0 | П С | 4 |
| Cloud: service models, deployment models, edge computing | 2 | П С | 2 |

## 11. Automation

| Тема | Статус | Формат | Партия |
|---|---|---|---|
| Linux CLI, Bash scripts | 0 | Т | 3 |
| Python: types, conditions, loops, files, functions | 0 | Т | 3 |
| Python: classes, modules, unit tests | 0 | Т | 3 |
| Software design: agile, lean, waterfall, TDD, MVC, Observer | 0 | П | 3 |
| Git: branch, merge, diff, code review | 0 | Т | 3 |
| Paramiko, Netmiko | 0 | Т | 3 |
| JSON, XML, YAML | 2 | Т | 2 |
| REST APIs: HTTP verbs, status codes, headers | 2 | Т | 2 |
| API authentication: basic, token, API key | 0 | Т | 3 |
| API styles, constraints, webhooks | 0 | П | 3 |
| Python requests | 0 | Т | 3 |
| Postman, curl | 0 | Т | 3 |
| NETCONF, ncclient | 0 | Т | 3 |
| RESTCONF | 0 | Т | 3 |
| YANG | 0 | Т | 3 |
| Ansible, Puppet, Chef | 2 | Т П | 2 |
| Terraform, Cisco NSO | 0 | Т П | 3 |
| Infrastructure as code | 0 | Т | 3 |
| CI/CD, DevOps | 0 | Т | 3 |
| CML, pyATS | 0 | Т П | 3 |
| EEM applets | 0 | К | 4 |
| Controller-based networking, SDN, northbound and southbound APIs | 2 | П С | 2 |
| Cisco APIs: Catalyst Center, Meraki, SD-WAN, ACI, Webex | 0 | Т | 3 |
| AI and machine learning in networking | 2 | П | 2 |

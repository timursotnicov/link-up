/* Быстрые упражнения на 1-2 минуты: найди строку, прочитай вывод, соедини пары, случай из работы */
(G => {
const b = (h, s) => ({ h, t: s.split('\n') });
G.CARDS = {
line: [
  // ---------- уровень 1 ----------
  { id: 'l-sw-gateway', lvl: 1, topic: 'Адресация', say: 'SW1 пингуется из своей сети, а из других нет. Шлюз сети управления 10.0.99.1.',
    blocks: [b('SW1', `hostname SW1
interface Vlan1
 no ip address
 shutdown
interface Vlan99
 ip address 10.0.99.11 255.255.255.0
ip default-gateway 10.0.9.1`)], bad: [[0, 6]], fix: 'ip default-gateway 10.0.99.1',
    why: 'Шлюз указан из чужой подсети. Соседям по VLAN 99 коммутатор отвечает напрямую, а ответ в другие сети отправить не может.' },
  { id: 'l-link-subnet', lvl: 1, topic: 'Адресация', say: 'Линк R1-R2 по плану 10.0.0.0/30. Линк горит, пинга между роутерами нет.',
    blocks: [b('R1', `interface Gi0/1
 description to R2
 ip address 10.0.0.1 255.255.255.252
 no shutdown`), b('R2', `interface Gi0/1
 description to R1
 ip address 10.0.0.5 255.255.255.252
 no shutdown`)], bad: [[1, 2]], fix: ' ip address 10.0.0.2 255.255.255.252',
    why: 'В 10.0.0.0/30 рабочие адреса только .1 и .2. Адрес 10.0.0.5 уже из следующей подсети, 10.0.0.4/30.' },
  { id: 'l-access-vlan', lvl: 1, topic: 'VLAN', say: 'Компьютер главбуха получает адрес отдела продаж. Бухгалтерия должна жить в VLAN 20.',
    blocks: [b('SW1', `vlan 20
 name ACCT
vlan 30
 name SALES
interface Fa0/5
 description accounting
 switchport mode access
 switchport access vlan 30
interface Fa0/6
 description sales
 switchport mode access
 switchport access vlan 30`)], bad: [[0, 7]], fix: ' switchport access vlan 20',
    why: 'Порт главбуха стоит в VLAN 30, поэтому адрес приходит из подсети продаж. На Fa0/6 тот же VLAN стоит правильно.' },
  { id: 'l-nat-role', lvl: 1, topic: 'NAT', say: 'Новый роутер: сам пингует 8.8.8.8, а офис за ним без интернета.',
    blocks: [b('R1', `interface Gi0/0
 description LAN
 ip address 192.168.1.1 255.255.255.0
 ip nat inside
interface Gi0/1
 description ISP
 ip address 203.0.113.2 255.255.255.252
 ip nat inside
ip route 0.0.0.0 0.0.0.0 203.0.113.1
access-list 1 permit 192.168.1.0 0.0.0.255
ip nat inside source list 1 int Gi0/1 overload`)], bad: [[0, 7]], fix: ' ip nat outside',
    why: 'Порт провайдера помечен как inside. Трансляция нужна при переходе из inside в outside, а outside на роутере нет.' },
  { id: 'l-default-route', lvl: 1, topic: 'Маршрутизация', say: 'Провайдер выдал сеть 203.0.113.8/29, его шлюз 203.0.113.9. Интернета нет даже с роутера.',
    blocks: [b('R1', `interface Gi0/1
 description ISP
 ip address 203.0.113.10 255.255.255.248
 ip nat outside
interface Gi0/0
 description LAN
 ip address 192.168.1.1 255.255.255.0
 ip nat inside
ip route 0.0.0.0 0.0.0.0 203.0.113.11`)], bad: [[0, 8]], fix: 'ip route 0.0.0.0 0.0.0.0 203.0.113.9',
    why: 'Маршрут по умолчанию смотрит на 203.0.113.11, а шлюз провайдера .9. На ARP-запрос по .11 никто не ответит.' },
  { id: 'l-ssh-transport', lvl: 1, topic: 'SSH', say: 'На роутер надо заходить по SSH, а он отвечает Connection refused. RSA-ключи созданы.',
    blocks: [b('R1', `hostname R1
ip domain name corp.local
username admin privilege 15 secret 9 $9$...
ip ssh version 2
line con 0
 logging synchronous
line vty 0 4
 login local
 transport input telnet`)], bad: [[0, 8]], fix: ' transport input ssh',
    why: 'Линии vty принимают только telnet. Пользователь, ключи и версия SSH на месте, но сам вход по SSH закрыт.' },
  { id: 'l-acl-port', lvl: 1, topic: 'ACL', say: 'Сайт на 192.0.2.10 по HTTPS снаружи не открывается, по HTTP открывается.',
    blocks: [b('R1', `ip access-list extended WAN-IN
 permit tcp any any established
 permit tcp any host 192.0.2.10 eq 80
 permit tcp any host 192.0.2.10 eq 433
 permit icmp any any echo-reply
 deny ip any any
interface Gi0/1
 description ISP
 ip access-group WAN-IN in`)], bad: [[0, 3]], fix: ' permit tcp any host 192.0.2.10 eq 443',
    why: 'HTTPS работает на порту 443, а в списке опечатка: 433. Новые соединения на 443 доходят до deny ip any any.' },
  { id: 'l-dhcp-dns', lvl: 1, topic: 'DNS', say: 'ping 8.8.8.8 идёт, сайты по имени не открываются. DNS-сервер компании 10.0.5.10.',
    blocks: [b('R1', `interface Gi0/0
 ip address 10.0.5.1 255.255.255.0
ip dhcp excluded-address 10.0.5.1 10.0.5.20
ip dhcp pool OFFICE
 network 10.0.5.0 255.255.255.0
 default-router 10.0.5.1
 dns-server 10.0.5.1
 domain-name corp.local`)], bad: [[0, 6]], fix: ' dns-server 10.0.5.10',
    why: 'Компьютерам выдаётся DNS 10.0.5.1, это сам роутер. Сервер имён стоит на 10.0.5.10. Шлюз 10.0.5.1 указан верно.' },
  { id: 'l-dhcp-excluded', lvl: 1, topic: 'DHCP', say: 'Принтер 192.168.1.15 на статике иногда конфликтует с ноутбуками. Под статику отведены адреса .1-.20.',
    blocks: [b('R1', `interface Gi0/0
 ip address 192.168.1.1 255.255.255.0
ip dhcp excluded-address 192.168.1.1 192.168.1.10
ip dhcp pool OFFICE
 network 192.168.1.0 255.255.255.0
 default-router 192.168.1.1
 dns-server 8.8.8.8`)], bad: [[0, 2]], fix: 'ip dhcp excluded-address 192.168.1.1 192.168.1.20',
    why: 'Из раздачи исключены только .1-.10. Пока принтер спит и не отвечает на проверочный ping, DHCP может отдать его адрес .15 ноутбуку.' },
  { id: 'l-nat-static', lvl: 1, topic: 'NAT', say: 'Почтовый сервер 10.0.1.17 должен быть виден снаружи как 192.0.2.7, но там никто не отвечает.',
    blocks: [b('R1', `interface Gi0/0
 description LAN
 ip address 10.0.1.1 255.255.255.0
 ip nat inside
interface Gi0/1
 description ISP
 ip address 203.0.113.2 255.255.255.252
 ip nat outside
ip nat inside source static 10.0.1.7 192.0.2.7`)], bad: [[0, 8]], fix: 'ip nat inside source static 10.0.1.17 192.0.2.7',
    why: 'Адрес 192.0.2.7 привязан к 10.0.1.7, а сервер стоит на 10.0.1.17. Запросы снаружи уходят на чужой или пустой адрес.' },
  // ---------- уровень 2 ----------
  { id: 'l-acl-direction', lvl: 2, topic: 'ACL', say: 'Гости из 192.168.30.0/24 спокойно открывают серверы 192.168.10.0/24. Правило запрета при этом есть.',
    blocks: [b('R1', `ip access-list extended GUEST
 deny ip any 192.168.10.0 0.0.0.255
 permit ip any any
interface Gi0/0.10
 encapsulation dot1Q 10
 ip address 192.168.10.1 255.255.255.0
interface Gi0/0.30
 encapsulation dot1Q 30
 ip address 192.168.30.1 255.255.255.0
 ip access-group GUEST out`)], bad: [[0, 9]], fix: ' ip access-group GUEST in',
    why: 'Пакеты от гостей входят в роутер через Gi0/0.30, это направление in. На out проверяется только трафик к гостям, и у него получатель никогда не из 192.168.10.0.' },
  { id: 'l-nat-wildcard', lvl: 2, topic: 'NAT', say: 'Половина офиса без интернета: у них адреса 192.168.11.x. У 192.168.10.x всё хорошо.',
    blocks: [b('R1', `interface Gi0/0
 description LAN
 ip address 192.168.10.1 255.255.254.0
 ip nat inside
interface Gi0/1
 description ISP
 ip address 203.0.113.2 255.255.255.252
 ip nat outside
access-list 1 permit 192.168.10.0 0.0.0.255
ip nat inside source list 1 int Gi0/1 overload`)], bad: [[0, 8]], fix: 'access-list 1 permit 192.168.10.0 0.0.1.255',
    why: 'Подсеть офиса /23, а ACL для NAT покрывает только первую половину. Для маски 255.255.254.0 обратная маска 0.0.1.255.' },
  { id: 'l-ospf-area', lvl: 2, topic: 'OSPF', say: 'R1 и R2 не видят друг друга по OSPF. По плану линк 10.0.12.0/30 в area 0, сеть филиала 10.2.0.0/16 в area 1.',
    blocks: [b('R1', `interface Gi0/1
 ip address 10.0.12.1 255.255.255.252
router ospf 1
 network 10.0.12.0 0.0.0.3 area 0
 network 10.1.0.0 0.0.255.255 area 0`), b('R2', `interface Gi0/1
 ip address 10.0.12.2 255.255.255.252
router ospf 1
 network 10.0.12.0 0.0.0.3 area 1
 network 10.2.0.0 0.0.255.255 area 1`)], bad: [[1, 3]], fix: ' network 10.0.12.0 0.0.0.3 area 0',
    why: 'Концы линка попали в разные области. Номер области идёт в каждом Hello, и при расхождении соседство не начинается.' },
  { id: 'l-trunk-allowed', lvl: 2, topic: 'Транк', say: 'На втором этаже (SW2) не работает только VLAN 30. VLAN 10 и 20 живут.',
    blocks: [b('SW1', `vlan 10,20,30
interface Gi0/1
 description to SW2
 switchport mode trunk
 switchport trunk allowed vlan 10,20,30`), b('SW2', `vlan 10,20,30
interface Gi0/1
 description to SW1
 switchport mode trunk
 switchport trunk allowed vlan 10,20`)], bad: [[1, 4]], fix: ' switchport trunk allowed vlan 10,20,30',
    why: 'VLAN должен быть разрешён с обеих сторон транка. SW1 его пропускает, SW2 на своём конце отбрасывает.' },
  { id: 'l-trunk-native', lvl: 2, topic: 'Транк', say: 'В логе обоих коммутаторов NATIVE_VLAN_MISMATCH. В компании native VLAN всегда 99.',
    blocks: [b('SW1', `vlan 99
 name NATIVE
interface Gi0/1
 description to SW2
 switchport trunk native vlan 99
 switchport trunk allowed vlan 10,20,99
 switchport mode trunk`), b('SW2', `vlan 99
 name NATIVE
interface Gi0/1
 description to SW1
 switchport trunk native vlan 9
 switchport trunk allowed vlan 10,20,99
 switchport mode trunk`)], bad: [[1, 4]], fix: ' switchport trunk native vlan 99',
    why: 'Нетегированные кадры SW1 считает своим VLAN 99, а SW2 относит к VLAN 9. CDP сравнивает номера и пишет о расхождении.' },
  { id: 'l-hsrp-group', lvl: 2, topic: 'HSRP', say: 'Оба роутера считают себя Active. Номер группы HSRP у нас равен номеру VLAN.',
    blocks: [b('R1', `interface Gi0/0.10
 encapsulation dot1Q 10
 ip address 10.1.10.2 255.255.255.0
 standby 10 ip 10.1.10.1
 standby 10 priority 110
 standby 10 preempt`), b('R2', `interface Gi0/0.10
 encapsulation dot1Q 10
 ip address 10.1.10.3 255.255.255.0
 standby 1 ip 10.1.10.1`)], bad: [[1, 3]], fix: ' standby 10 ip 10.1.10.1',
    why: 'Роутеры состоят в разных группах, 10 и 1, и выборы у каждого свои. Оба отвечают за адрес 10.1.10.1.' },
  { id: 'l-bgp-as', lvl: 2, topic: 'BGP', say: 'Сессия с провайдером не поднимается. Наша AS 65001, у провайдера AS 65010, его адрес 203.0.113.1.',
    blocks: [b('R1', `interface Gi0/1
 description ISP
 ip address 203.0.113.2 255.255.255.252
router bgp 65001
 bgp log-neighbor-changes
 neighbor 203.0.113.1 remote-as 65100
 neighbor 203.0.113.1 description ISP
 network 192.0.2.0
ip route 192.0.2.0 255.255.255.0 Null0`)], bad: [[0, 5]], fix: ' neighbor 203.0.113.1 remote-as 65010',
    why: 'В номере AS соседа переставлены цифры. TCP соединяется, но в сообщении OPEN приходит другая AS, и роутер рвёт сессию.' },
  { id: 'l-gre-destination', lvl: 2, topic: 'GRE', say: 'GRE между офисами на обеих сторонах up/up, а пинга 172.16.0.1 - 172.16.0.2 нет.',
    blocks: [b('R1', `interface Gi0/1
 ip address 203.0.113.2 255.255.255.240
interface Tunnel0
 ip address 172.16.0.1 255.255.255.252
 tunnel source Gi0/1
 tunnel destination 198.51.100.2`), b('R2', `interface Gi0/1
 ip address 198.51.100.2 255.255.255.240
interface Tunnel0
 ip address 172.16.0.2 255.255.255.252
 tunnel source Gi0/1
 tunnel destination 203.0.113.12`)], bad: [[1, 5]], fix: ' tunnel destination 203.0.113.2',
    why: 'R2 шлёт туннельные пакеты на 203.0.113.12, а у R1 адрес 203.0.113.2. Без keepalive GRE остаётся up, пока есть маршрут до destination.' },
  { id: 'l-ike-policy', lvl: 2, topic: 'IPsec', say: 'VPN висит в MM_NO_STATE. Стандарт компании для фазы 1: AES-256, SHA-256, группа 14.',
    blocks: [b('R1', `crypto isakmp policy 10
 encr aes 256
 hash sha256
 authentication pre-share
 group 14
crypto isakmp key Vpn77 address 198.51.100.2`), b('R2', `crypto isakmp policy 10
 encr aes 256
 hash sha256
 authentication pre-share
 group 2
crypto isakmp key Vpn77 address 203.0.113.2`)], bad: [[1, 4]], fix: ' group 14',
    why: 'Группы Diffie-Hellman разные, общей политики фазы 1 нет. Адреса у ключей разные и должны быть разными: каждый указывает на соседа.' },
  { id: 'l-dhcp-helper', lvl: 2, topic: 'DHCP', say: 'VLAN 20 получает адреса, VLAN 30 нет. Сервер DHCP на всю компанию один, оба пула на нём есть.',
    blocks: [b('SW-CORE', `ip routing
interface Vlan5
 description servers
 ip address 10.0.5.1 255.255.255.0
interface Vlan20
 ip address 10.0.20.1 255.255.255.0
 ip helper-address 10.0.5.10
interface Vlan30
 ip address 10.0.30.1 255.255.255.0
 ip helper-address 10.0.5.100`)], bad: [[0, 9]], fix: ' ip helper-address 10.0.5.10',
    why: 'Сервер один, и VLAN 20 находит его по 10.0.5.10. Запросы из VLAN 30 уходят на 10.0.5.100, где DHCP нет.' },
  { id: 'l-ssh-acl', lvl: 2, topic: 'SSH', say: 'Админы из 10.0.90.0/24 не могут зайти на роутер по SSH. Пинг до него идёт.',
    blocks: [b('R1', `ip access-list standard ADMINS
 permit 10.0.9.0 0.0.0.255
ip ssh version 2
line vty 0 4
 access-class ADMINS in
 login local
 transport input ssh`)], bad: [[0, 1]], fix: ' permit 10.0.90.0 0.0.0.255',
    why: 'access-class пускает на vty только 10.0.9.0/24, а админы сидят в 10.0.90.0/24. На пинг этот список не влияет.' },
  { id: 'l-dhcp-mask', lvl: 2, topic: 'DHCP', say: 'У отдела по плану сеть /25. С утра часть компьютеров получает адреса вроде 10.1.20.180, и сеть у них не работает. У остальных всё хорошо.',
    blocks: [b('R1', `interface GigabitEthernet0/0.20
 encapsulation dot1Q 20
 ip address 10.1.20.1 255.255.255.128
ip dhcp excluded-address 10.1.20.1 10.1.20.9
ip dhcp pool SALES
 network 10.1.20.0 255.255.255.0
 default-router 10.1.20.1
 dns-server 8.8.8.8`)],
    bad: [[0, 5]], fix: ' network 10.1.20.0 255.255.255.128',
    why: 'Пул раздаёт весь /24, а у роутера в этой сети только .1-.126. Компьютер с .180 для роутера чужой, и ответы ему не возвращаются. Маска в пуле должна совпадать с маской интерфейса. Если /25 уже мало, расширяют обе маски сразу.' },
  // ---------- уровень 3 ----------
  { id: 'l-hsrp-track', lvl: 3, topic: 'HSRP', say: 'На R1 упал провайдер, а Active всё ещё R1. Приоритеты 120 и 110 утверждены, их не трогаем.',
    blocks: [b('R1', `track 1 interface Gi0/1 line-protocol
interface Gi0/0
 ip address 10.1.1.2 255.255.255.0
 standby 1 ip 10.1.1.1
 standby 1 priority 120
 standby 1 preempt
 standby 1 track 1 decrement 5`), b('R2', `interface Gi0/0
 ip address 10.1.1.3 255.255.255.0
 standby 1 ip 10.1.1.1
 standby 1 priority 110
 standby 1 preempt`)], bad: [[0, 6]], fix: ' standby 1 track 1 decrement 20',
    why: 'После падения аплинка у R1 остаётся 120 - 5 = 115, это больше 110 у R2. Вычитать надо больше 10, иначе роли не поменяются.' },
  { id: 'l-bgp-default', lvl: 3, topic: 'BGP', say: 'От провайдера нужен один маршрут по умолчанию, а прилетает вся таблица, и память роутера кончается.',
    blocks: [b('R1', `router bgp 65001
 neighbor 203.0.113.1 remote-as 65010
 neighbor 203.0.113.1 prefix-list DEF in
 neighbor 203.0.113.1 prefix-list OUR out
 network 192.0.2.0
ip route 192.0.2.0 255.255.255.0 Null0
ip prefix-list DEF permit 0.0.0.0/0 le 32
ip prefix-list OUR permit 192.0.2.0/24`)], bad: [[0, 6]], fix: 'ip prefix-list DEF permit 0.0.0.0/0',
    why: 'Запись 0.0.0.0/0 le 32 совпадает с любым префиксом любой длины. Без le 32 она пропускает только сам маршрут по умолчанию.' },
  { id: 'l-gre-crypto-acl', lvl: 3, topic: 'IPsec', say: 'GRE over IPsec: туннель работает, но GRE идёт открытым текстом. Счётчики IPsec на нуле.',
    blocks: [b('R1', `interface Tunnel0
 ip address 172.16.0.1 255.255.255.252
 tunnel source 203.0.113.2
 tunnel destination 198.51.100.2
ip access-list extended VPN
 permit gre host 172.16.0.1 host 172.16.0.2
crypto map CM 10 ipsec-isakmp
 set peer 198.51.100.2
 set transform-set TS
 match address VPN
interface Gi0/1
 ip address 203.0.113.2 255.255.255.252
 crypto map CM`)], bad: [[0, 5]], fix: ' permit gre host 203.0.113.2 host 198.51.100.2',
    why: 'Crypto map на Gi0/1 видит уже готовый GRE-пакет, у него снаружи публичные адреса. ACL с внутренними адресами туннеля не совпадает ни с чем. На R2 та же ошибка, поэтому открытый GRE никто не отбросил.' },
  { id: 'l-nat-exempt', lvl: 3, topic: 'NAT', say: 'Из офиса 10.1.0.0/16 через IPsec не открыть филиал 10.2.0.0/16. Филиал у компании один, интернет в офисе работает.',
    blocks: [b('R1', `ip access-list extended NAT
 deny ip any 10.3.0.0 0.0.255.255
 permit ip 10.1.0.0 0.0.255.255 any
interface Gi0/0
 ip address 10.1.0.1 255.255.0.0
 ip nat inside
interface Gi0/1
 ip address 203.0.113.2 255.255.255.252
 ip nat outside
 crypto map CM`)], bad: [[0, 1]], fix: ' deny ip any 10.2.0.0 0.0.255.255',
    why: 'Исключение из NAT написано для 10.3.0.0, а филиал 10.2.0.0. NAT срабатывает раньше шифрования, адрес меняется на публичный, и пакет уже не подходит под crypto ACL.' },
  { id: 'l-gre-mss', lvl: 3, topic: 'MTU', say: 'GRE over IPsec: пинг и SSH через туннель идут, а файлы и веб-страницы зависают.',
    blocks: [b('R1', `interface Tunnel0
 ip address 172.16.0.1 255.255.255.252
 ip mtu 1400
 ip tcp adjust-mss 1460
 tunnel source Gi0/1
 tunnel destination 198.51.100.2
 tunnel protection ipsec profile VPN`)], bad: [[0, 3]], fix: ' ip tcp adjust-mss 1360',
    why: 'Хосты договорились о MSS 1460 и шлют пакеты по 1500 байт с запретом дробить. В туннель они не помещаются, а ответ роутера «нужна фрагментация» по дороге часто режет файрвол. MSS это ip mtu минус 40 байт заголовков IP и TCP: 1400 - 40 = 1360.' },
  { id: 'l-ospf-key', lvl: 3, topic: 'OSPF', say: 'После включения MD5 на линке соседство OSPF пропало. Пароль проверили, одинаковый.',
    blocks: [b('R1', `interface Gi0/1
 ip address 10.0.12.1 255.255.255.252
 ip ospf authentication message-digest
 ip ospf message-digest-key 1 md5 Core77`), b('R2', `interface Gi0/1
 ip address 10.0.12.2 255.255.255.252
 ip ospf authentication message-digest
 ip ospf message-digest-key 2 md5 Core77`)], bad: [[0, 3], [1, 3]], fix: ' ip ospf message-digest-key 1 md5 Core77 (на R1 и R2)',
    why: 'У ключей разные номера, 1 и 2. OSPF сверяет и номер, и пароль. Годится любой номер, лишь бы с обеих сторон был один.' },
  { id: 'l-gre-recursive', lvl: 3, topic: 'GRE', say: 'На R2 туннель каждую минуту падает с recursive routing. OSPF нужен только для LAN и туннеля.',
    blocks: [b('R1', `interface Gi0/1
 ip address 203.0.113.2 255.255.255.252
router ospf 1
 network 10.1.0.0 0.0.255.255 area 0
 network 172.16.0.0 0.0.0.3 area 0
 network 203.0.113.0 0.0.0.3 area 0`), b('R2', `interface Tunnel0
 ip address 172.16.0.2 255.255.255.252
 tunnel source Gi0/1
 tunnel destination 203.0.113.2
router ospf 1
 network 10.2.0.0 0.0.255.255 area 0
 network 172.16.0.0 0.0.0.3 area 0
ip route 0.0.0.0 0.0.0.0 198.51.100.1`)], bad: [[0, 5]], fix: ' no network 203.0.113.0 0.0.0.3 area 0',
    why: 'R1 анонсирует через туннель свою внешнюю сеть. Для R2 этот /30 точнее маршрута по умолчанию, и дорога до конца туннеля сама уходит в туннель.' },
  { id: 'l-ike-key-peer', lvl: 3, topic: 'IPsec', say: 'GRE over IPsec: фаза 1 не проходит. Сам ключ с соседом сверили по телефону, символы те же.',
    blocks: [b('R1', `crypto isakmp policy 10
 encr aes 256
 hash sha256
 authentication pre-share
 group 14
crypto isakmp key Vpn77 address 198.51.100.20
interface Tunnel0
 ip address 172.16.0.1 255.255.255.252
 tunnel source 203.0.113.2
 tunnel destination 198.51.100.2
 tunnel protection ipsec profile VPN`)], bad: [[0, 5]], fix: 'crypto isakmp key Vpn77 address 198.51.100.2',
    why: 'Ключ привязан к 198.51.100.20, а туннель строится до 198.51.100.2. Для настоящего соседа у роутера ключа нет.' },
  { id: 'l-lacp-passive', lvl: 3, topic: 'EtherChannel', say: 'Агрегация LACP не собирается, хотя кабели, скорость и VLAN на обеих сторонах одинаковы.',
    blocks: [b('SW1', `interface range Gi0/1 - 2
 switchport mode trunk
 switchport trunk allowed vlan 10,20
 channel-group 1 mode passive
interface Port-channel1
 switchport mode trunk
 switchport trunk allowed vlan 10,20`), b('SW2', `interface range Gi0/1 - 2
 switchport mode trunk
 switchport trunk allowed vlan 10,20
 channel-group 1 mode passive
interface Port-channel1
 switchport mode trunk
 switchport trunk allowed vlan 10,20`)], bad: [[0, 3], [1, 3]], fix: ' channel-group 1 mode active',
    why: 'В режиме passive порт только отвечает на LACP. Если обе стороны passive, переговоры никто не начнёт. Достаточно active на одной стороне, обычно ставят на обеих.' },
  // ---------- коммутация (1.4) ----------
  { id: 'l-voice-swap', lvl: 1, topic: 'VLAN', say: 'За телефоном стоит компьютер. Телефон работает, а компьютер попал в сеть телефонии. Телефоны живут в VLAN 30, компьютеры в VLAN 10.',
    blocks: [b('SW1', `vlan 10
 name OFFICE
vlan 30
 name VOICE
interface FastEthernet0/7
 description desk 7
 switchport mode access
 switchport access vlan 30
 switchport voice vlan 30
 spanning-tree portfast`)], bad: [[0, 7]], fix: ' switchport access vlan 10',
    why: 'На порту с телефоном две VLAN сразу. Голосовую (voice vlan) телефон узнаёт по CDP или LLDP и ставит на свои кадры метку. Компьютер за телефоном меток не ставит, поэтому попадает в access VLAN. Её здесь и перепутали.' },
  { id: 'l-guard-uplink', lvl: 2, topic: 'STP', say: 'После «защиты всех портов» коммутатор SW2 пропал из сети. На SW1 порт в его сторону погас с причиной bpduguard. Какая строка лишняя на этом порту?',
    blocks: [b('SW1', `interface FastEthernet0/1
 description front desk
 switchport mode access
 spanning-tree portfast
 spanning-tree bpduguard enable
interface GigabitEthernet0/1
 description SW2 uplink
 switchport mode trunk
 spanning-tree bpduguard enable`)], bad: [[0, 8]], fix: ' no spanning-tree bpduguard enable',
    why: 'BPDU Guard гасит порт, как только услышит BPDU, а соседний коммутатор шлёт их каждые две секунды. Место этой защиты на портах, куда включают компьютеры и телефоны. После правки порт поднимают: shutdown, потом no shutdown.' },
  { id: 'l-pagp-lacp', lvl: 2, topic: 'EtherChannel', say: 'Канал из двух линий не собирается. Коммутаторы разные, один из них не Cisco, поэтому в компании договорились о LACP.',
    blocks: [b('SW1', `interface range Gi0/1 - 2
 description to SW2
 switchport mode trunk
 channel-group 1 mode desirable`), b('SW2', `interface range Gi0/1 - 2
 description to SW1
 switchport mode trunk
 channel-group 1 mode active`)], bad: [[0, 3]], fix: ' channel-group 1 mode active',
    why: 'desirable и auto это PAgP, протокол только для Cisco. active и passive это LACP, стандарт IEEE. Друг друга они не понимают. Режимы собирают канал внутри одного протокола: active с active или passive, desirable с desirable или auto.' },
  { id: 'l-root-order', lvl: 2, topic: 'STP', say: 'Корнем для VLAN 20 должен быть CORE1, а CORE2 должен стоять в запасе. На деле корнем стал CORE2.',
    blocks: [b('CORE1', `spanning-tree mode rapid-pvst
spanning-tree vlan 10 priority 4096
spanning-tree vlan 20 priority 24576`), b('CORE2', `spanning-tree mode rapid-pvst
spanning-tree vlan 10 priority 8192
spanning-tree vlan 20 priority 8192`)], bad: [[0, 2]], fix: 'spanning-tree vlan 20 priority 4096',
    why: 'Корнем становится тот, у кого число меньше: 8192 меньше 24576. В PVST+ у каждой VLAN свои выборы, поэтому в VLAN 10 всё верно, а в VLAN 20 нет. Приоритет задают кратным 4096.' },
  { id: 'l-dtp-nonego', lvl: 3, topic: 'Транк', say: 'Транк между SW1 и SW2 не поднялся: SW1 считает порт транком, а SW2 оставил его в access. Настройку SW1 трогать нельзя, так велит стандарт компании.',
    blocks: [b('SW1', `interface GigabitEthernet0/1
 description SW2
 switchport mode trunk
 switchport nonegotiate`), b('SW2', `interface GigabitEthernet0/1
 description SW1
 switchport mode dynamic desirable`)], bad: [[1, 2]], fix: ' switchport mode trunk',
    why: 'nonegotiate выключает DTP: SW1 молчит, и SW2 не слышит предложения стать транком. Даже desirable в тишине остаётся access. Когда DTP выключен, режим trunk пишут руками на обоих концах.' },
  // ---------- IPv6 (1.6) ----------
  { id: 'l-v6-prefix80', lvl: 1, topic: 'IPv6', say: 'Включаем IPv6 в офисе. Роутер объявляет сеть, но компьютеры так и не составили себе адресов.',
    blocks: [b('R1', `ipv6 unicast-routing
interface GigabitEthernet0/0
 description office
 ip address 10.5.10.1 255.255.255.0
 ipv6 address 2001:DB8:5:10::1/80`)], bad: [[0, 4]], fix: ' ipv6 address 2001:DB8:5:10::1/64',
    why: 'Префикс роутера и 64 бита, которые компьютер выбирает сам, вместе должны дать 128. С /80 не сходится, и компьютер пропускает такой префикс. Экономить тут нечего: в /48 помещается 65 536 сетей /64.' },
  { id: 'l-v6-suppress', lvl: 1, topic: 'IPv6', say: 'В классе у компьютеров только адреса fe80. Если вписать адрес и шлюз руками, IPv6 работает.',
    blocks: [b('R1', `ipv6 unicast-routing
interface GigabitEthernet0/1
 description classroom
 ipv6 address 2001:DB8:7:20::1/64
 ipv6 nd ra suppress all
interface GigabitEthernet0/2
 description uplink
 ipv6 address 2001:DB8:7:FF::2/64
 ipv6 nd ra suppress all`)], bad: [[0, 4]], fix: ' no ipv6 nd ra suppress all',
    why: 'Роутер молчит: объявления (RA) в классе выключены, поэтому никто не узнаёт ни префикса, ни шлюза. На порту к провайдеру та же строка уместна: компьютеров там нет.' },
  { id: 'l-v6-lla-hop', lvl: 2, topic: 'IPv6', say: 'Провайдер пишет: «Наш шлюз FE80::1». Последнюю команду из заготовки роутер не принимает.',
    blocks: [b('R1', `ipv6 unicast-routing
interface GigabitEthernet0/1
 description ISP
 ipv6 address FE80::2 link-local
 ipv6 address 2001:DB8:0:9::2/64
ipv6 route ::/0 FE80::1`)], bad: [[0, 5]], fix: 'ipv6 route ::/0 Gi0/1 FE80::1',
    why: 'Адреса fe80 одинаковы на всех линиях, FE80::1 может стоять за каждым портом. Поэтому к такому соседу в маршруте всегда пишут ещё и порт. С глобальным адресом соседа порт не нужен.' },
  { id: 'l-v6-mflag', lvl: 2, topic: 'IPv6', say: 'Адреса сотрудникам должен выдавать роутер. Сейчас у компьютеров есть DNS, а глобальных IPv6-адресов нет.',
    blocks: [b('R1', `ipv6 dhcp pool STAFF6
 address prefix 2001:DB8:5:20::/64
 dns-server 2001:DB8:5:30::53
interface GigabitEthernet0/0.20
 encapsulation dot1Q 20
 ipv6 address 2001:DB8:5:20::1/64
 ipv6 nd prefix default 14400 14400 no-autoconfig
 ipv6 nd other-config-flag
 ipv6 dhcp server STAFF6`)], bad: [[0, 7]], fix: ' ipv6 nd managed-config-flag',
    why: 'Флаг O говорит: «за DNS сходи к серверу DHCPv6». Про адрес говорит флаг M, managed. Сами адрес компьютеры тоже не составят: no-autoconfig это запрещает.' },
  { id: 'l-ospf6-area', lvl: 2, topic: 'IPv6', say: 'R1 и R2 пингуют друг друга по FE80, но соседями в OSPFv3 не стали. В сети одна зона, нулевая.',
    blocks: [b('R1', `interface GigabitEthernet0/2
 ipv6 address FE80::1 link-local
 ipv6 ospf 1 area 0
ipv6 router ospf 1
 router-id 1.1.1.1`), b('R2', `interface GigabitEthernet0/0
 ipv6 address FE80::2 link-local
 ipv6 ospf 1 area 2
interface GigabitEthernet0/1
 ipv6 address 2001:DB8:5:40::1/64
 ipv6 ospf 1 area 0
ipv6 router ospf 1
 router-id 2.2.2.2`)], bad: [[1, 2]], fix: ' ipv6 ospf 1 area 0',
    why: 'Зона должна совпадать на обоих концах линии, иначе роутер отбрасывает чужие hello. В OSPFv3 её пишут прямо на порту. Глобальных адресов на линии нет, и это нормально: соседям хватает FE80.' },
  { id: 'l-v6-acl-nd', lvl: 3, topic: 'IPv6', say: 'После нового фильтра IPv6 проработал пару минут и пропал. IPv4 в порядке. Закрыть чужим доступ к компьютерам всё равно надо.',
    blocks: [b('R1', `ipv6 access-list WAN6-IN
 permit tcp any any established
 permit tcp any host 2001:DB8:5:30::10 eq 443
 deny ipv6 any any
interface GigabitEthernet0/1
 description ISP
 ipv6 address 2001:DB8:0:9::2/64
 ipv6 traffic-filter WAN6-IN in`)], bad: [[0, 3]], fix: ' permit icmp any any',
    why: 'В конце любого списка IPv6 есть невидимые строки: permit nd-na, permit nd-ns и deny всё остальное. Явный deny ipv6 any any стоит раньше них, и роутер больше не слышит вопросов соседа «кто здесь ::2?». Разреши ICMPv6, а остальное закроет невидимый deny.' },
  { id: 'l-float-ad', lvl: 1, topic: 'Маршрутизация', say: 'Запасной канал 192.0.2.1 должен включаться, только когда пропал основной 203.0.113.1. А сейчас весь трафик идёт через запасной.', blocks: [{ h: 'R1', t: ['interface Gi0/0', ' description MAIN', ' ip address 203.0.113.2 255.255.255.252', 'interface Gi0/1', ' description BACKUP', ' ip address 192.0.2.2 255.255.255.252', 'ip route 0.0.0.0 0.0.0.0 203.0.113.1 10', 'ip route 0.0.0.0 0.0.0.0 192.0.2.1 5'] }], bad: [[0, 7]], fix: 'ip route 0.0.0.0 0.0.0.0 192.0.2.1 20', why: 'Последнее число это расстояние, побеждает меньшее. У запасного оно должно быть больше, чем у основного: 20 против 10. Для основного обычно и вовсе ничего не пишут, тогда у него 1.' },
  { id: 'l-rt-summary', lvl: 2, topic: 'Маршрутизация', say: 'За R2 четыре сети: 10.6.16.0/24, 10.6.17.0/24, 10.6.18.0/24 и 10.6.19.0/24. С R1 первые две открываются, другие две нет.', blocks: [{ h: 'R1', t: ['interface Gi0/0', ' description R2', ' ip address 10.0.12.1 255.255.255.252', 'ip route 0.0.0.0 0.0.0.0 203.0.113.1', 'ip route 10.6.16.0 255.255.254.0 10.0.12.2'] }, { h: 'R2', t: ['interface Gi0/0', ' description R1', ' ip address 10.0.12.2 255.255.255.252', 'ip route 0.0.0.0 0.0.0.0 10.0.12.1'] }], bad: [[0, 4]], fix: 'ip route 10.6.16.0 255.255.252.0 10.0.12.2', why: 'Маска 255.255.254.0 накрывает две сети, 16 и 17. На четыре нужна 255.255.252.0, это 16-19. Пакеты к 18 и 19 уходили провайдеру по маршруту по умолчанию.' },
  { id: 'l-ospf-originate', lvl: 2, topic: 'OSPF', say: 'Интернет есть у R1, а у филиала R2 нет. Все внутренние сети R2 по OSPF знает.', blocks: [{ h: 'R1', t: ['interface Gi0/0', ' description ISP', ' ip address 203.0.113.2 255.255.255.252', 'interface Gi0/1', ' description R2', ' ip address 10.0.12.1 255.255.255.252', 'router ospf 1', ' network 10.0.0.0 0.255.255.255 area 0', ' redistribute static subnets', 'ip route 0.0.0.0 0.0.0.0 203.0.113.1'] }], bad: [[0, 8]], fix: ' default-information originate', why: 'redistribute static забирает в OSPF статические маршруты, но маршрут по умолчанию пропускает. Для него есть своя команда, default-information originate. Она работает, пока у самого R1 есть маршрут 0.0.0.0/0.' },
  { id: 'l-nat-pool-overload', lvl: 2, topic: 'NAT', say: 'В офисе 60 компьютеров, провайдер дал 4 адреса. Интернет есть у четверых, кто утром пришёл первым.', blocks: [{ h: 'R1', t: ['interface Gi0/0', ' ip address 203.0.113.2 255.255.255.252', ' ip nat outside', 'interface Gi0/1', ' ip address 10.1.0.1 255.255.255.0', ' ip nat inside', 'access-list 1 permit 10.1.0.0 0.0.0.255', 'ip nat pool P 203.0.113.9 203.0.113.12 netmask 255.255.255.248', 'ip nat inside source list 1 pool P'] }], bad: [[0, 8]], fix: 'ip nat inside source list 1 pool P overload', why: 'Без overload один внешний адрес достаётся одному компьютеру. Со словом overload роутер различает соединения по портам, и на каждый адрес приходятся десятки тысяч соединений.' },
  { id: 'l-dhcp-host-id', lvl: 3, topic: 'DHCP', say: 'Принтеру с MAC 3c52.82ec.dd01 закрепили 10.1.0.50. Он просит адрес, как обычный компьютер с Windows, а получает каждый раз случайный.', blocks: [{ h: 'R1', t: ['ip dhcp excluded-address 10.1.0.1 10.1.0.20', 'ip dhcp pool LAN', ' network 10.1.0.0 255.255.255.0', ' default-router 10.1.0.1', 'ip dhcp pool PRINTER', ' host 10.1.0.50 255.255.255.0', ' client-identifier 3c52.82ec.dd01', ' default-router 10.1.0.1'] }], bad: [[0, 6]], fix: ' client-identifier 013c.5282.ecdd.01', why: 'Клиент называет себя так: 01, то есть Ethernet, и следом MAC. Готовую строку проще скопировать из show ip dhcp binding. Устройства, которые client-id не шлют, закрепляют командой hardware-address.' },
  { id: 'l-bpdufilter', lvl: 2, topic: 'STP', say: 'В переговорной посетитель воткнул свой коммутатор двумя проводами, и сеть легла. BPDU Guard на порту стоит, но не сработал.', blocks: [{ h: 'SW1', t: ['interface Fa0/7', ' description meeting room', ' switchport mode access', ' switchport access vlan 20', ' spanning-tree portfast', ' spanning-tree bpduguard enable', ' spanning-tree bpdufilter enable'] }], bad: [[0, 6]], fix: ' no spanning-tree bpdufilter enable', why: 'BPDU Filter на порту выбрасывает BPDU раньше, чем их увидит BPDU Guard. Порт не шлёт их и не слышит, для STP его как будто нет, и петля остаётся незамеченной. Filter на порту и Guard вместе не ставят: победит Filter.' },
  { id: 'l-v6-host-route', lvl: 2, topic: 'IPv6', say: 'По отдельной линии к R3 должен ходить только сервер архива, 2001:db8:9::80. А туда ушли все соседи сервера, и линия забита.', blocks: [{ h: 'R1', t: ['ipv6 unicast-routing', 'interface Gi0/1', ' description R2 main', ' ipv6 address 2001:DB8:0:12::1/64', 'interface Gi0/2', ' description R3 archive', ' ipv6 address 2001:DB8:0:13::1/64', 'ipv6 route 2001:DB8:9::/64 2001:DB8:0:12::2', 'ipv6 route 2001:DB8:9::/64 2001:DB8:0:13::3'] }], bad: [[0, 8]], fix: 'ipv6 route 2001:DB8:9::80/128 2001:DB8:0:13::3', why: 'Маршрут на один узел в IPv6 пишут с /128, как /32 в IPv4. Он длиннее, чем /64, поэтому сервер пойдёт к R3, а остальная сеть останется на R2. С /64 оба маршрута равны, и роутер делит потоки между линиями.' },
  { id: 'l-v6-float', lvl: 2, topic: 'IPv6', say: 'Выход в интернет приходит к R2 по OSPFv3. Запасной канал через 2001:db8:0:77::1 должен ждать отказа, а весь IPv6 идёт через него.', blocks: [{ h: 'R2', t: ['ipv6 unicast-routing', 'interface Gi0/0', ' description R1', ' ipv6 address 2001:DB8:0:12::2/64', ' ipv6 ospf 1 area 0', 'interface Gi0/1', ' description BACKUP', ' ipv6 address 2001:DB8:0:77::2/64', 'ipv6 route ::/0 2001:DB8:0:77::1 90'] }], bad: [[0, 8]], fix: 'ipv6 route ::/0 2001:DB8:0:77::1 130', why: 'Расстояния в IPv6 те же: у OSPF 110. Запасной с 90 ближе и побеждает. Плавающему маршруту нужно число больше 110, тогда он появится в таблице, только когда OSPF перестанет отдавать ::/0.' },
  { id: 'l-wlc-lag', lvl: 2, topic: 'EtherChannel', say: 'Контроллер Wi-Fi подключили к SW1 двумя кабелями, по плану LACP. Оба порта на SW1 suspended, точки доступа отвалились.',
    blocks: [b('SW1', `interface range Gi0/3 - 4
 description WLC
 switchport mode trunk
 channel-group 1 mode active`), b('WLC', `interface range Te0/1/0 - 1
 description SW1
 switchport mode trunk
 channel-group 1 mode on`)], bad: [[1, 3]], fix: ' channel-group 1 mode active',
    why: 'mode on собирает канал молча, без LACP. SW1 ждёт переговоров, не слышит их и усыпляет порты. С LACP нужны active с обеих сторон или active и passive. On работает только с on.' },
  // CCNA, раздел 5: безопасность
  { id: 'l-login-local', lvl: 1, topic: 'Пароли', say: 'У каждого админа своя запись на SW1. По SSH он спрашивает пароль и отказывает всем, хотя пароли верные.',
    blocks: [b('SW1', `username dana privilege 15 secret Lake-4471
username omar privilege 15 secret Pine-2208
ip ssh version 2
line vty 0 15
 login
 transport input ssh`)], bad: [[0, 4]], fix: ' login local',
    why: 'Просто login проверяет один пароль самой линии, а его здесь нет. login local берёт имена и пароли из строк username. Так видно, кто входил, и уволенному закрывают одну запись.' },
  { id: 'l-acl-established', lvl: 3, topic: 'ACL', say: 'Снаружи в офис должны проходить только ответы на его же соединения и ответы DNS. А сканер из интернета открывает порт 3389 на компьютерах. Адреса у них публичные, NAT нет.',
    blocks: [b('R1', `ip access-list extended WAN-IN
 permit tcp any any
 permit udp any eq domain any
 deny ip any any
interface Gi0/1
 description ISP
 ip access-group WAN-IN in`)], bad: [[0, 1]], fix: ' permit tcp any any established',
    why: 'Строка пускает любой TCP, и первый пакет чужого соединения тоже. established пропускает только пакеты с ACK или RST, а новое соединение начинается с одного SYN. Сессии такой список не помнит, поэтому межсетевой экран он не заменит.' },
  { id: 'l-ps-max', lvl: 1, topic: 'Port security', say: 'На ресепшене через маленький коммутатор официально включены два компьютера. Первый работает, второй в сеть не попадает.',
    blocks: [b('SW1', `interface Fa0/7
 description Reception
 switchport mode access
 switchport access vlan 20
 switchport port-security
 switchport port-security maximum 1
 switchport port-security violation restrict`)], bad: [[0, 5]], fix: ' switchport port-security maximum 2',
    why: 'Порт разрешает один MAC, и его занял первый компьютер. В режиме restrict порт не гаснет, просто кадры второго пропадают. Ставь ровно столько адресов, сколько устройств положено: совсем снимать защиту незачем.' },
  { id: 'l-aaa-fallback', lvl: 2, topic: 'AAA', say: 'Сервер TACACS+ ушёл на обновление, и на SW1 не войти никому. Запасная запись backup на нём есть, но не подходит.',
    blocks: [b('SW1', `aaa new-model
username backup privilege 15 secret Pine-2208
tacacs server T1
 address ipv4 10.1.99.9
 key Kite-55
aaa group server tacacs+ TG
 server name T1
aaa authentication login VTY group TG
line vty 0 15
 login authentication VTY`)], bad: [[0, 7]], fix: 'aaa authentication login VTY group TG local',
    why: 'В списке VTY один метод. Сервер молчит, следующего метода нет, вход закрыт. local в конце включается, только когда сервер не отвечает. Если сервер ответил отказом, запасная запись не поможет, и это правильно.' },
  { id: 'l-snoop-user', lvl: 2, topic: 'DHCP snooping', say: 'Гость включил свой роутер в розетку переговорной, и тот раздаёт адреса всему VLAN 20. DHCP snooping при этом включён.',
    blocks: [b('SW1', `ip dhcp snooping
ip dhcp snooping vlan 20
interface Gi0/1
 description to R1, DHCP server
 ip dhcp snooping trust
interface Fa0/7
 description Meeting room
 switchport mode access
 switchport access vlan 20
 ip dhcp snooping trust`)], bad: [[0, 9]], fix: ' no ip dhcp snooping trust',
    why: 'С доверенного порта коммутатор принимает любые ответы DHCP. Trust нужен только там, где стоит свой сервер, здесь это Gi0/1. На порту людей его быть не должно: тогда Offer от чужого роутера отбросят.' },
  // службы, архитектура, облака, автоматизация
  { id: 'l-syslog-trap', lvl: 1, topic: 'Syslog', say: 'На сервере журналов нет строк %SYS-5-CONFIG_I, хотя в show logging на самом SW1 они есть. Сообщения %LINK-3-UPDOWN на сервер приходят.', blocks: [{ h: 'SW1', t: ['service timestamps log datetime msec', 'logging buffered 16384 debugging', 'logging host 10.4.0.9', 'logging trap errors'] }], bad: [[0, 3]], fix: 'logging trap notifications', why: 'logging trap задаёт, с какого уровня слать на сервер: названный и все более важные, то есть с меньшим числом. errors это уровень 3, поэтому пятый остаётся на устройстве. notifications это уровень 5. Память настраивает отдельная строка, logging buffered.' },
  { id: 'l-snmp-v3-priv', lvl: 2, topic: 'SNMP', say: 'Аудитор опросил SW1 по SNMPv3 с паролем, но без шифрования, и SW1 ответил. По правилам он должен отвечать только на зашифрованные запросы.', blocks: [{ h: 'SW1', t: ['snmp-server view ALL iso included', 'snmp-server group NMS v3 auth read ALL', 'snmp-server host 10.4.0.9 version 3 priv mon', 'snmp-server location Room 12'] }], bad: [[0, 1]], fix: 'snmp-server group NMS v3 priv read ALL', why: 'Слово после v3 это минимум для группы: noauth пускает по одному имени, auth требует пароль, priv ещё и шифрование. С auth запрос без шифрования проходит. Перед правкой проверь, что у программы наблюдения настроен priv, иначе она замолчит.' },
  { id: 'l-qos-ef', lvl: 2, topic: 'QoS', say: 'Канал забит, голос рвётся. Телефоны метят голос как EF, метка доходит до R1, но в классе VOICE ноль пакетов.', blocks: [{ h: 'R1', t: ['class-map match-any VOICE', ' match dscp af41', 'policy-map WAN', ' class VOICE', '  priority percent 20', ' class class-default', '  fair-queue', 'interface Gi0/1', ' service-policy output WAN'] }], bad: [[0, 1]], fix: ' match dscp ef', why: 'Класс ищет AF41, так обычно метят видеозвонки, а голос идёт с EF, это 46. Пакеты не узнаны и стоят в общей очереди. Счётчики класса в show policy-map interface показывают это сразу: идёт разговор, а там ноль.' },
  { id: 'l-vrf-default', lvl: 2, topic: 'VRF', say: 'У гостей на R1 своя VRF и свой провайдер, NAT делает он сам. Шлюз гостям отвечает, интернета у них нет.', blocks: [{ h: 'R1', t: ['vrf definition GUEST', ' address-family ipv4', 'interface Gi0/0', ' vrf forwarding GUEST', ' ip address 10.50.0.1 255.255.255.0', 'interface Gi0/1', ' vrf forwarding GUEST', ' ip address 198.51.100.2 255.255.255.252', 'ip route 0.0.0.0 0.0.0.0 198.51.100.1'] }], bad: [[0, 8]], fix: 'ip route vrf GUEST 0.0.0.0 0.0.0.0 198.51.100.1', why: 'У каждой VRF своя таблица маршрутов. Строка без vrf пишет маршрут в общую таблицу, а гости смотрят в таблицу GUEST. Проверяй тоже с именем: show ip route vrf GUEST и ping vrf GUEST. Обычный ping уйдёт из общей таблицы и обманет.' },
  { id: 'l-esxi-trunk', lvl: 2, topic: 'Виртуализация', say: 'На сервере ESXi-1 машины из VLAN 20 и 30, метки VLAN ставит его виртуальный коммутатор. Друг с другом внутри своей VLAN машины говорят, из офиса не видно ни одной.', blocks: [{ h: 'SW1', t: ['interface Gi0/1', ' description ESXi-1', ' switchport mode access', ' switchport access vlan 20', 'interface Gi0/24', ' description CORE', ' switchport mode trunk'] }], bad: [[0, 2]], fix: ' switchport mode trunk', why: 'Внутри сервера стоит ещё один коммутатор, виртуальный, и линия к нему это линия между коммутаторами. Кадры выходят с метками, а порт access их не ждёт. Машины внутри говорят потому, что их кадры сервер не покидают. На транке потом оставь только 20 и 30.' },
  { id: 'l-json-comma', lvl: 1, topic: 'JSON', say: 'Контроллер не принял файл. Проверка пишет: Expecting \',\' delimiter: line 4 column 3.', blocks: [{ h: 'vlan.json', t: ['{', '  "vlan": 40,', '  "name": "CAMERAS"', '  "gateway": "10.4.40.1",', '  "dhcp": false', '}'] }], bad: [[0, 2]], fix: '  "name": "CAMERAS",', why: 'Программа споткнулась на четвёртой строке, а запятой не хватает в конце третьей. Ищи на строку выше той, что названа в ошибке. После последней пары, "dhcp": false, запятая не нужна: лишняя тоже ошибка.' },
  { id: 'l-json-true', lvl: 2, topic: 'JSON', say: 'Файл набрали руками, подглядывая в скрипт на Python. API отвечает 400 Bad Request.', blocks: [{ h: 'switch.json', t: ['{', '  "hostname": "SW7",', '  "enabled": True,', '  "uplinks": ["Gi0/1", "Gi0/2"],', '  "location": null', '}'] }], bad: [[0, 2]], fix: '  "enabled": true,', why: 'В JSON да и нет пишут строчными: true и false, без кавычек. True с большой буквы это Python. С пустым значением то же самое: null в JSON, None в Python. Чтобы не ошибаться, в скрипте файл собирает json.dumps, он сам всё переведёт.' },
],

read: [
  // ---------- уровень 1 ----------
  { id: 'r-apipa', lvl: 1, topic: 'DHCP', dev: 'ПК', cmd: 'ipconfig', out: `Ethernet adapter Ethernet:

   Connection-specific DNS Suffix  . :
   Autoconfiguration IPv4 Address. . : 169.254.83.107
   Subnet Mask . . . . . . . . . . . : 255.255.0.0
   Default Gateway . . . . . . . . . :`,
    q: 'Сеть не работает. Что случилось?', a: ['ПК не дождался ответа DHCP-сервера', 'DHCP выдал адрес, но забыл про шлюз', 'Из компьютера выдернут сетевой кабель', 'Админ вписал неверный адрес вручную'],
    why: 'Autoconfiguration и 169.254.x.x значат, что Windows сама назначила себе адрес, не получив ответа DHCP. Без кабеля было бы Media disconnected.' },
  { id: 'r-media', lvl: 1, topic: 'Порты', dev: 'ПК', cmd: 'ipconfig', out: `Ethernet adapter Ethernet:

   Media State . . . . . . . . . . . : Media disconnected
   Connection-specific DNS Suffix  . :`,
    q: 'Какой следующий шаг?', a: ['Проверить кабель и порт коммутатора', 'Обновить адрес через ipconfig /renew', 'Прописать адрес и шлюз вручную', 'Проверить свободные адреса в пуле DHCP'],
    why: 'Media disconnected: нет линка на первом уровне. Пока его нет, ни DHCP, ни статический адрес не помогут.' },
  { id: 'r-nslookup', lvl: 1, topic: 'DNS', dev: 'ПК', cmd: 'nslookup bank.example', out: `DNS request timed out.
    timeout was 2 seconds.
Server:  UnKnown
Address:  192.168.1.5

DNS request timed out.
    timeout was 2 seconds.
DNS request timed out.
    timeout was 2 seconds.
*** Request to UnKnown timed-out`,
    q: 'Пинг 8.8.8.8 с этого ПК идёт. Какой следующий шаг?', a: ['Проверить DNS-сервер 192.168.1.5', 'Искать ошибку в записи bank.example', 'Настроить на роутере NAT для этого ПК', 'Сменить на этом ПК основной шлюз'],
    why: 'Сервер 192.168.1.5 вообще не отвечает. Если бы не было только записи, он ответил бы Non-existent domain. Шлюз и NAT живы, раз идёт пинг наружу.' },
  { id: 'r-admin-down', lvl: 1, topic: 'Порты', dev: 'SW1', cmd: 'show interfaces Fa0/3 | include line protocol', out: `FastEthernet0/3 is administratively down, line protocol is down (disabled)`,
    q: 'Почему порт не работает?', a: ['На порту введена команда shutdown', 'Порт выключила защита port security', 'В порт не вставлен сетевой кабель', 'У сторон не совпала скорость порта'],
    why: 'administratively down бывает только после команды shutdown. Защита дала бы err-disabled, а отсутствие линка notconnect.' },
  { id: 'r-no-default', lvl: 1, topic: 'Маршрутизация', dev: 'R1', cmd: 'show ip route | include Gateway', out: `Gateway of last resort is not set`,
    q: 'В офисе друг друга видят, интернета нет ни у кого. Какой следующий шаг?', a: ['Проверить маршрут 0.0.0.0/0 к провайдеру', 'Проверить адрес DNS-сервера в пуле на R1', 'Проверить, не заблокирован ли порт 443', 'Проверить VLAN на портах коммутатора'],
    why: 'Роутер не знает, куда слать пакеты в неизвестные сети. Маршрута по умолчанию нет: его не прописали или пропал путь до next-hop.' },
  { id: 'r-vlan-brief', lvl: 1, topic: 'VLAN', dev: 'SW1', cmd: 'show vlan brief', out: `VLAN Name                 Status    Ports
---- -------------------- --------- ------------------
1    default              active    Fa0/4, Fa0/5, Fa0/6
10   SALES                active    Fa0/1, Fa0/2
20   ACCT                 active    Fa0/3`,
    q: 'Компьютер бухгалтерии включён в Fa0/4 и не видит свою сеть. В чём причина?', a: ['Порт Fa0/4 остался в VLAN 1', 'На коммутаторе не создан VLAN 20', 'VLAN 20 создан, но выключен', 'Порт Fa0/4 поднялся как транк'],
    why: 'Fa0/4 стоит в строке default. VLAN 20 есть и active. Транк в этом списке не показывается вообще.' },
  { id: 'r-ssh-refused', lvl: 1, topic: 'SSH', dev: 'ПК', cmd: 'ssh admin@10.0.0.1', out: `ssh: connect to host 10.0.0.1 port 22: Connection refused`,
    q: '10.0.0.1 это роутер. Где искать причину?', a: ['В настройках SSH на роутере', 'В маршруте от ПК до роутера', 'В неверном пароле учётки admin', 'В питании: роутер выключен'],
    why: 'Refused означает, что адрес доступен и сам отказал в соединении: SSH не включён, vty его не принимает или мешает access-class. При выключенном роутере был бы таймаут, а до пароля дело не дошло.' },
  { id: 'r-dhcp-pool', lvl: 1, topic: 'DHCP', dev: 'R1', cmd: 'show ip dhcp pool GUEST', out: `Pool GUEST :
 Utilization mark (high/low)    : 100 / 0
 Subnet size (first/next)       : 0 / 0
 Total addresses                : 254
 Leased addresses               : 244
 Excluded addresses             : 10
 Pending event                  : none`,
    q: 'Новые гости не получают адрес, старые работают. Почему?', a: ['В пуле закончились свободные адреса', 'Для пула не указана подсеть гостей', 'Почти все адреса пула исключены', 'Гостевой пул выключен администратором'],
    why: '244 выдано и 10 исключено, это все 254. Помогут короткая аренда (lease) или подсеть побольше.' },
  { id: 'r-wrong-gw', lvl: 1, topic: 'Адресация', dev: 'ПК', cmd: 'ipconfig', out: `Ethernet adapter Ethernet:

   Connection-specific DNS Suffix  . :
   IPv4 Address. . . . . . . . . . . : 192.168.10.25
   Subnet Mask . . . . . . . . . . . : 255.255.255.0
   Default Gateway . . . . . . . . . : 192.168.1.1`,
    q: 'Соседи пингуются, интернета нет. В чём причина?', a: ['Шлюз указан из другой подсети', 'Адрес компьютера назначен Windows', 'Маска не подходит к адресу 192.168', 'ПК получил два адреса вместо одного'],
    why: 'ПК живёт в 192.168.10.0/24, а шлюз 192.168.1.1 лежит за её пределами. Шлюз обязан быть в одной подсети с компьютером.' },
  { id: 'r-acl-implicit', lvl: 1, topic: 'ACL', dev: 'R1', cmd: 'show access-lists GUEST-IN', out: `Extended IP access list GUEST-IN
    10 deny ip any 192.168.10.0 0.0.0.255 (57 matches)
    20 permit tcp any any eq 443 (812 matches)
    30 permit udp any any eq domain (96 matches)`,
    q: 'У гостей работают сайты на HTTPS, а старый сайт на HTTP нет. Почему?', a: ['Порт 80 в списке не разрешён', 'Сайт на HTTP попадает под строку 10', 'Гостям закрыт DNS, имя не находится', 'Список никем не проверяется вообще'],
    why: 'В конце любого ACL стоит невидимый deny ip any any, и HTTP доходит до него. Строка 10 закрывает только 192.168.10.0/24, DNS разрешён строкой 30, а счётчики растут.' },
  // ---------- уровень 2 ----------
  { id: 'r-arp-incomplete', lvl: 2, topic: 'Адресация', dev: 'R1', cmd: 'show ip arp 10.0.0.2', out: `Protocol  Address   Age (min)  Hardware Addr  Type
Internet  10.0.0.2         0   Incomplete     ARPA`,
    q: 'Сосед 10.0.0.2 по прямому линку не пингуется. О чём говорит вывод?', a: ['Сосед не отвечает на ARP: смотри L1 и L2', 'На R1 нет маршрута до адреса 10.0.0.2', 'Сосед получает пинг, но ICMP режет ACL', 'У соседа не настроен маршрут по умолчанию'],
    why: 'R1 считает сеть своей и спросил MAC, но ответа нет. Дальше проверяем линк, VLAN и адрес соседа. При ACL на ICMP запись ARP была бы полной.' },
  { id: 'r-bpduguard', lvl: 2, topic: 'STP', dev: 'SW1', cmd: 'show interfaces status err-disabled', out: `Port      Name         Status       Reason
Fa0/5     reception    err-disabled bpduguard`,
    q: 'Порт в приёмной погас. Что произошло?', a: ['В розетку включили другой коммутатор', 'К порту подключили ПК с новым MAC', 'Порт выключил администратор вручную', 'Кабель до приёмной перебит или вынут'],
    why: 'BPDU Guard выключает порт, получив BPDU, а их шлют коммутаторы. Чужой MAC дал бы причину psecure-violation.' },
  { id: 'r-trunk-inactive', lvl: 2, topic: 'Транк', dev: 'SW2', cmd: 'show interfaces trunk', out: `Port   Mode   Encapsulation  Status    Native vlan
Gi0/1  on     802.1q         trunking  1

Port   Vlans allowed on trunk
Gi0/1  10,20,30

Port   Vlans allowed and active in management domain
Gi0/1  10,20

Port   Vlans in spanning tree forwarding state and not pruned
Gi0/1  10,20`,
    q: 'VLAN 30 на этом коммутаторе не работает. Какой следующий шаг?', a: ['Проверить, создан ли VLAN 30 на SW2', 'Добавить VLAN 30 в allowed на Gi0/1', 'Перевести порт Gi0/1 в режим trunk', 'Искать блокировку VLAN 30 в STP'],
    why: 'VLAN 30 разрешён, но в списке active его нет: на SW2 он не создан или выключен. До STP он даже не дошёл, иначе был бы во втором списке.' },
  { id: 'r-port-security', lvl: 2, topic: 'Port security', dev: 'SW1', cmd: 'show port-security interface Fa0/7', out: `Port Security              : Enabled
Port Status                : Secure-shutdown
Violation Mode             : Shutdown
Aging Time                 : 0 mins
Aging Type                 : Absolute
SecureStatic Address Aging : Disabled
Maximum MAC Addresses      : 1
Total MAC Addresses        : 1
Configured MAC Addresses   : 0
Sticky MAC Addresses       : 1
Last Source Address:Vlan   : 3c52.8277.b002:10
Security Violation Count   : 1`,
    q: 'Сломанный принтер официально заменили новым. Какой следующий шаг?', a: ['Удалить старый sticky MAC, поднять порт', 'Только передёрнуть порт: shut и no shut', 'Поменять патч-корд и проверить линк', 'Перенести порт принтера в другой VLAN'],
    why: 'Место под единственный MAC занято старым sticky-адресом. Если просто передёрнуть порт, первый же кадр нового принтера снова его выключит.' },
  { id: 'r-ospf-exstart', lvl: 2, topic: 'OSPF', dev: 'R1', cmd: 'show ip ospf neighbor', out: `Neighbor ID  Pri  State        Dead Time  Address    Interface
2.2.2.2        1  EXSTART/BDR  00:00:35   10.0.12.2  Gi0/1`,
    q: 'Соседство висит так уже десять минут. Что вероятнее всего?', a: ['На концах линка разный MTU', 'На концах линка разные area', 'Не совпадают таймеры Hello', 'Не совпадает пароль OSPF'],
    why: 'На EXSTART роутеры договариваются об обмене базой, и разный MTU останавливает именно этот шаг. При разных area, таймерах или паролях соседа в таблице не было бы.' },
  { id: 'r-nat-stat', lvl: 2, topic: 'NAT', dev: 'R1', cmd: 'show ip nat statistics', out: `Total active translations: 0 (0 static, 0 dynamic; 0 extended)
Outside interfaces:
  GigabitEthernet0/1
Inside interfaces:
Hits: 0  Misses: 0
CEF Translated packets: 0, CEF Punted packets: 0
Expired translations: 0
Dynamic mappings:
-- Inside Source
[Id: 1] access-list 1 interface GigabitEthernet0/1 refcount 0`,
    q: 'Интернета нет во всём офисе. В чём причина?', a: ['На порту LAN нет ip nat inside', 'На порту ISP нет ip nat outside', 'Нет правила ip nat inside source', 'Закончились порты для трансляций'],
    why: 'Список Inside interfaces пуст, поэтому NAT не считает ни один пакет внутренним. Внешний порт назначен, правило для access-list 1 есть.' },
  { id: 'r-hsrp-split', lvl: 2, topic: 'HSRP', dev: 'R1', cmd: 'show standby', out: `GigabitEthernet0/0 - Group 10
  State is Active
    2 state changes, last state change 00:41:12
  Virtual IP address is 10.1.10.1
  Active virtual MAC address is 0000.0c07.ac0a
    Local virtual MAC address is 0000.0c07.ac0a (v1 default)
  Hello time 3 sec, hold time 10 sec
    Next hello sent in 0.512 secs
  Preemption enabled
  Active router is local
  Standby router is unknown
  Priority 110 (configured 110)
  Group name is "hsrp-Gi0/0-10" (default)`,
    q: 'На R2 группа 10, тот же VIP и тоже Active. Какой следующий шаг?', a: ['Проверить связь R1 и R2 в этом VLAN', 'Поднять приоритет R1 заметно выше 110', 'Включить на R1 команду preempt', 'Задать на R2 другой виртуальный IP'],
    why: 'Standby router is unknown: Hello от R2 не доходят. Роутеры не слышат друг друга, обычно из-за транка, VLAN или ACL между ними. Приоритет ничего не решает, пока нет обмена.' },
  { id: 'r-etherchannel', lvl: 2, topic: 'EtherChannel', dev: 'SW1', cmd: 'show etherchannel summary', out: `Flags:  D - down        P - bundled in port-channel
        I - stand-alone s - suspended
        R - Layer3      S - Layer2
        U - in use

Group  Port-channel  Protocol    Ports
------+-------------+-----------+----------------------
1      Po1(SU)         LACP      Gi0/1(P)    Gi0/2(s)`,
    q: 'Что происходит с каналом?', a: ['Работает только один порт, Gi0/1', 'Канал собран полностью, работают оба', 'Канал лежит целиком, трафик не ходит', 'На Gi0/2 нет линка: кабель не вставлен'],
    why: 'P значит, что порт в канале, s, что порт приостановлен. Линк на Gi0/2 есть, иначе был бы флаг D. Дальше сверяй настройки Gi0/2 с Gi0/1 и смотри, работает ли LACP на другом конце.' },
  { id: 'r-bgp-active', lvl: 2, topic: 'BGP', dev: 'R1', cmd: 'show ip bgp summary', out: `Neighbor      V    AS MsgRcvd MsgSent Up/Down  State/PfxRcd
203.0.113.1   4 65010       0       0 never    Active`,
    q: 'Сосед пингуется. Какой следующий шаг?', a: ['Проверить, открыт ли до соседа TCP 179', 'Выяснить, почему сосед дал 0 префиксов', 'Проверить анонсы в команде network', 'Подождать: сессия уже установлена'],
    why: 'Active значит, что роутер пытается открыть TCP-сессию и не может. Проверяем ACL, адреса и то, настроен ли сосед у провайдера. Префиксы появятся только после Established.' },
  { id: 'r-mm-no-state', lvl: 2, topic: 'IPsec', dev: 'R1', cmd: 'show crypto isakmp sa', out: `IPv4 Crypto ISAKMP SA
dst             src             state        conn-id status
198.51.100.2    203.0.113.2     MM_NO_STATE        0 ACTIVE`,
    q: 'VPN не поднимается, адрес соседа пингуется. Какой следующий шаг?', a: ['Сверить политики фазы 1 и UDP 500', 'Сверить transform-set на двух сторонах', 'Уменьшить MTU на внешнем интерфейсе', 'Проверить на R1 маршрут до соседа'],
    why: 'MM_NO_STATE: фаза 1 застряла в самом начале. Сосед не отвечает на UDP 500 или не нашёл общей политики. Transform-set относится к фазе 2, до неё не дошло.' },
  // ---------- уровень 3 ----------
  { id: 'r-ipsec-oneway', lvl: 3, topic: 'IPsec', dev: 'R1', cmd: 'show crypto ipsec sa | include pkts encaps|pkts decaps', out: `    #pkts encaps: 128, #pkts encrypt: 128, #pkts digest: 128
    #pkts decaps: 0, #pkts decrypt: 0, #pkts verify: 0`,
    q: 'Пинг в филиал через VPN не идёт. Где искать?', a: ['В филиале: ответы не приходят', 'На R1: трафик не попал в crypto ACL', 'В фазе 1: ключи сторон не совпадают', 'На R1: его пакеты забирает NAT'],
    why: 'R1 шифрует и отправляет, назад не вернулось ничего. Проверь в филиале маршрут, NAT и crypto ACL, а по дороге фильтр ESP. При ошибке ACL, NAT на R1 или ключа счётчик encaps не рос бы.' },
  { id: 'r-tunnel-down', lvl: 3, topic: 'GRE', dev: 'R1', cmd: 'show interfaces Tunnel0', out: `Tunnel0 is up, line protocol is down
  Hardware is Tunnel
  Internet address is 172.16.0.1/30
  MTU 17916 bytes, BW 100 Kbit/sec, DLY 50000 usec,
     reliability 255/255, txload 1/255, rxload 1/255
  Encapsulation TUNNEL, loopback not set
  Keepalive not set
  Tunnel source 203.0.113.2 (GigabitEthernet0/1), destination 198.51.100.2
  Tunnel protocol/transport GRE/IP`,
    q: 'Gi0/1 в up/up. Что вероятнее всего?', a: ['У R1 нет маршрута до 198.51.100.2', 'На другой стороне выключен Tunnel0', 'На Tunnel0 роутера R1 стоит shutdown', 'Не совпали адреса внутри туннеля'],
    why: 'GRE без keepalive ничего не знает о другой стороне. Протокол падает по местной причине: лежит source или нет маршрута до destination. Shutdown показал бы administratively down.' },
  { id: 'r-ping-df', lvl: 3, topic: 'MTU', dev: 'ПК', cmd: 'ping -f -l 1472 10.2.0.10', out: `Pinging 10.2.0.10 with 1472 bytes of data:
Packet needs to be fragmented but DF set.
Packet needs to be fragmented but DF set.
Packet needs to be fragmented but DF set.
Packet needs to be fragmented but DF set.

Ping statistics for 10.2.0.10:
    Packets: Sent = 4, Received = 0, Lost = 4 (100% loss),`,
    q: 'Обычный ping через VPN идёт, большие файлы виснут. Какой следующий шаг?', a: ['Найти рабочий размер, снизить MTU и MSS', 'Добавить на роутере маршрут до 10.2.0.10', 'Разрешить на межсетевом экране весь ICMP', 'Увеличить MTU сетевой карты на этом ПК'],
    why: '1472 байта данных и 28 байт заголовков дают пакет 1500, и на этом пути он не проходит: часть места забирает туннель. Уменьшай -l, пока ping не пройдёт. Найденное число плюс 28 и есть MTU пути, под него ставят ip mtu на туннеле, а ip tcp adjust-mss на 40 меньше ip mtu.' },
  { id: 'r-ospf-passive', lvl: 3, topic: 'OSPF', dev: 'R1', cmd: 'show ip ospf interface Gi0/1', out: `GigabitEthernet0/1 is up, line protocol is up
  Internet Address 10.0.12.1/30, Area 0
  Process ID 1, Router ID 1.1.1.1, Network Type BROADCAST, Cost: 1
  Transmit Delay is 1 sec, State DR, Priority 1
  Designated Router (ID) 1.1.1.1, Interface address 10.0.12.1
  No backup designated router on this network
  Timer intervals configured, Hello 10, Dead 40, Wait 40, Retransmit 5
    No Hellos (Passive interface)
  Neighbor Count is 0, Adjacent neighbor count is 0`,
    q: 'За Gi0/1 стоит R2 с OSPF, но соседства нет. В чём причина?', a: ['Интерфейс Gi0/1 объявлен пассивным', 'На Gi0/1 не запущен процесс OSPF', 'На Gi0/1 таймеры Hello сбиты вручную', 'На Gi0/1 приоритет 0, выборов DR нет'],
    why: 'No Hellos (Passive interface): сеть анонсируется, но Hello не уходят и соседство не строится. Нужно no passive-interface для Gi0/1. Таймеры 10 и 40 стандартные.' },
  { id: 'r-ospf-hello', lvl: 3, topic: 'OSPF', dev: 'R1', cmd: 'debug ip ospf hello', out: `OSPF-1 HELLO Gi0/1: Rcv hello from 2.2.2.2 area 0 10.0.12.2
OSPF-1 HELLO Gi0/1: Mismatched hello parameters from 10.0.12.2
OSPF-1 HELLO Gi0/1: Dead R 40 C 20, Hello R 10 C 5 Mask R 255.255.255.252 C 255.255.255.252`,
    q: 'Что именно не совпало?', a: ['У R1 Hello 5 секунд, у соседа 10', 'У R1 Hello 10 секунд, у соседа 5', 'У R1 и соседа разные маски линка', 'У R1 и соседа разные номера area'],
    why: 'R это received (пришло от соседа), C это configured (настроено у нас). Hello: пришло 10, у нас 5. Dead потянулся следом: по умолчанию он вчетверо больше. Маски одинаковые.' },
  { id: 'r-static-ad', lvl: 3, topic: 'Маршрутизация', dev: 'R1', cmd: 'show ip route 10.2.0.0', out: `Routing entry for 10.2.0.0/16
  Known via "static", distance 1, metric 0
  Routing Descriptor Blocks:
  * 192.0.2.1
      Route metric is 0, traffic share count is 1`,
    q: 'OSPF с филиалом поднят и даёт ту же сеть /16, но трафик идёт по старому каналу. Почему?', a: ['Static с distance 1 важнее OSPF со 110', 'У R1 пропало соседство OSPF с филиалом', 'OSPF даёт более длинную маску сети', 'Трафик делится между двумя каналами'],
    why: 'При одинаковой маске побеждает меньшая административная дистанция. Старый static надо убрать или сделать запасным, например с дистанцией 200.' },
  { id: 'r-stp-root', lvl: 3, topic: 'STP', dev: 'CORE', cmd: 'show spanning-tree vlan 10', out: `VLAN0010
  Spanning tree enabled protocol rstp
  Root ID    Priority    32778
             Address     0019.e8a1.4400
             Cost        4
             Port        25 (GigabitEthernet0/1)

  Bridge ID  Priority    32778  (priority 32768 sys-id-ext 10)
             Address     3c08.f6d2.1180`,
    q: 'Корнем должен быть CORE, а стал старый коммутатор на складе. Почему?', a: ['Приоритеты равны, у старого меньше MAC', 'У старого задан приоритет ниже, чем у CORE', 'На CORE для VLAN 10 выключен STP', 'У CORE больше стоимость пути до корня'],
    why: 'У обоих 32778, решает меньший MAC: 0019 меньше 3c08. MAC часто меньше у старых коммутаторов. Задай CORE приоритет явно: spanning-tree vlan 10 root primary.' },
  { id: 'r-bgp-nexthop', lvl: 3, topic: 'BGP', dev: 'R2', cmd: 'show ip bgp 198.51.100.0', out: `BGP routing table entry for 198.51.100.0/24, version 0
Paths: (1 available, no best path)
  Not advertised to any peer
  65010
    203.0.113.1 (inaccessible) from 10.0.0.1 (10.0.0.1)
      Origin IGP, metric 0, localpref 100, valid, internal`,
    q: 'R1 (10.0.0.1) это пограничный роутер, сосед по iBGP. Маршрут не попал в таблицу R2. Какой следующий шаг?', a: ['Задать на R1 next-hop-self для R2', 'Поднять local preference на роутере R2', 'Открыть TCP 179 между R1 и R2', 'Попросить провайдера об анонсе'],
    why: 'iBGP по умолчанию не меняет next-hop, поэтому R2 видит адрес провайдера 203.0.113.1, до которого у него нет дороги. Сессия работает, маршрут пришёл, другого пути для сравнения нет.' },
  { id: 'r-nat-vpn', lvl: 3, topic: 'NAT', dev: 'R1', cmd: 'show ip nat translations', out: `Pro  Inside global  Inside local  Outside local  Outside global
icmp 203.0.113.2:1  10.1.1.10:1   10.2.2.10:1    10.2.2.10:1`,
    q: '10.2.2.10 это сервер филиала за IPsec. Пинг к нему не идёт. В чём причина?', a: ['Трафик для VPN попал под NAT', 'Подсети 10.1.1.0 нет в ACL NAT', 'Inside и outside перепутаны', 'Сервер в филиале выключен'],
    why: 'Адрес 10.1.1.10 заменён на публичный, и пакет уже не подходит под crypto ACL. В ACL для NAT первым должен стоять deny для сети филиала.' },
  { id: 'r-duplex', lvl: 3, topic: 'Порты', dev: 'SW1', cmd: 'show interfaces Fa0/2 | include duplex|errors|collision', out: `  Half-duplex, 100Mb/s, media type is 10/100BaseTX
     0 input errors, 0 CRC, 0 frame, 0 overrun, 0 ignored
     1842 output errors, 3910 collisions, 1 interface resets
     0 babbles, 1842 late collision, 0 deferred`,
    q: 'Копирование на сервер в Fa0/2 еле ползёт. Что вероятнее всего?', a: ['Дуплекс не совпал: здесь half, там full', 'Патч-корд плохой, кадры приходят битыми', 'Скорость сторон не совпала: 100 и 1000', 'Порт отключается защитой port security'],
    why: 'Late collision на half-duplex при чистом CRC: другая сторона работает в full и передаёт, не слушая линию. Часто на одном конце дуплекс задан вручную, а на другом auto. При разной скорости линка бы не было.' },
  // ---------- кабели, консоль, PoE (1.1) ----------
  { id: 'r-startup-none', lvl: 1, topic: 'Конфигурация', dev: 'SW1', cmd: 'show startup-config', out: `startup-config is not present`,
    q: 'SW1 настроен и работает уже неделю. Что будет, если ночью моргнёт свет?', a: ['Он загрузится почти пустым', 'Он прочитает настройки из running-config', 'Ничего: настройки хранятся в файле IOS', 'Он не загрузится без этого файла вообще'],
    why: 'Настройки ни разу не сохраняли. После включения коммутатор не найдёт startup-config и предложит начальную настройку. Сейчас ещё не поздно: copy running-config startup-config. VLAN могут уцелеть, они лежат в vlan.dat.' },
  { id: 'r-status-a100', lvl: 1, topic: 'Кабели', dev: 'SW1', cmd: 'show interfaces status', out: `Port   Status     Vlan Duplex Speed Type
Gi0/1  connected  10   a-full a-1000 10/100/1000BaseTX
Gi0/2  connected  10   a-full a-100  10/100/1000BaseTX
Gi0/3  notconnect 10     auto   auto 10/100/1000BaseTX`,
    q: 'В Gi0/2 сервер с гигабитной картой, он качает медленно. Что проверить первым?', a: ['Кабель: гигабиту нужны все пары', 'Дуплекс: порт работает в полудуплексе', 'Настройку: на порту введено speed 100', 'VLAN: порт сервера стоит в чужой сети'],
    why: 'Буква a значит, что скорость выбрана автоматически. Порт и карта умеют 1000, а сошлись на 100: обычно в кабеле целы не все пары. Со speed 100 в настройке было бы 100 без буквы a.' },
  { id: 'r-crc-full', lvl: 2, topic: 'Порты', dev: 'SW1', cmd: 'show interfaces Gi0/5 | include duplex|CRC|collision', out: `  Full-duplex, 1000Mb/s, media type is 10/100/1000BaseTX
     4817 input errors, 4817 CRC, 0 frame, 0 overrun, 0 ignored
     0 output errors, 0 collisions, 1 interface resets
     0 babbles, 0 late collision, 0 deferred`,
    q: 'На другом конце тоже full. Где искать причину потерь?', a: ['В кабеле, вилке, помехах или порту', 'В дуплексе: одна сторона работает в half', 'В нагрузке: порту не хватает буферов', 'В VLAN: приходят кадры с чужой меткой'],
    why: 'Все input errors это CRC: кадры портятся по дороге. Коллизий нет, оба конца full, значит, дуплекс верный. При перегрузке росли бы drops, а не CRC.' },
  { id: 'r-dom-dark', lvl: 2, topic: 'Оптика', dev: 'SW1', cmd: 'show interfaces Gi0/1 transceiver', out: `                             Optical  Optical
        Temperature Voltage  Tx Power Rx Power
Port    (Celsius)   (Volts)  (dBm)    (dBm)
------- ----------- -------  -------- --------
Gi0/1     34.2        3.28     -5.6    -40.0 --`,
    q: 'Линка нет, порт на SW1 включён. О чём говорит вывод?', a: ['SW1 светит, но сам света не получает', 'SW1 не передаёт: его модуль сгорел', 'Приёмник SW1 перегружен слишком ярким светом', 'Свет в обе стороны идёт, виноваты настройки'],
    why: 'Tx -5,6 dBm в норме, Rx -40 это полная темнота, и значок -- отмечает тревогу по нижнему порогу. Проверь, включён ли порт на том конце, есть ли там модуль, не перепутаны ли волокна и цел ли кабель.' },
  { id: 'r-poe-deny', lvl: 2, topic: 'PoE', dev: 'SW1', cmd: 'show power inline', out: `Available:65.0(w) Used:61.6(w) Remaining:3.4(w)

Interface Admin Oper       Power Device  Class Max
                           (Watts)
--------- ----- ---------- ----- ------- ----- ----
Gi0/1     auto  on         15.4  Ieee PD 3     30.0
Gi0/2     auto  on         15.4  Ieee PD 3     30.0
Gi0/3     auto  on         15.4  Ieee PD 3     30.0
Gi0/4     auto  on         15.4  Ieee PD 3     30.0
Gi0/5     auto  power-deny 0.0   n/a     n/a   30.0`,
    q: 'Пятая камера не включается. Почему?', a: ['Бюджета не хватает: осталось 3,4 Вт', 'Камере нужно больше 30 Вт, это предел порта', 'На порту Gi0/5 введено power inline never', 'Камера неисправна, порт её не распознал'],
    why: 'power-deny значит, что устройство нашли, но мощности для него нет. При never в колонке Admin стояло бы never, Oper был бы off. Поможет инжектор, коммутатор с большим бюджетом или power inline consumption с меньшим числом, если по документации камеры берут меньше 15,4 Вт. С auto max меньше класса камеры порт питания не даст.' },
  { id: 'r-tdr-open', lvl: 3, topic: 'Кабели', dev: 'SW1', cmd: 'show cable-diagnostics tdr interface Gi0/3', out: `      Speed Local  Pair length    Remote Pair
            pair                  pair   status
----- ----- ------ -------------- ------ ------
Gi0/3 100M  Pair A 47 +/- 1 meters Pair A Normal
Gi0/3 100M  Pair B 47 +/- 1 meters Pair B Normal
Gi0/3 100M  Pair C 12 +/- 1 meters N/A    Open
Gi0/3 100M  Pair D 47 +/- 1 meters Pair D Normal`,
    q: 'Линк поднялся только на 100 мегабит. Куда идти с инструментом?', a: ['К обрыву одной пары, около 12 м от SW1', 'К дальней розетке: кабель короче на 12 м', 'К SW1: три его пары из четырёх сгорели', 'Никуда: кабель в порядке, дело в настройке'],
    why: 'Open это обрыв, длина показывает расстояние до него от коммутатора. Три пары целы на всех 47 м. Для 100 Мбит/с хватает двух пар, поэтому линк ещё живёт.' },
  // ---------- адресация (1.2) ----------
  { id: 'r-direct-26', lvl: 2, topic: 'Адресация', dev: 'ПК', cmd: 'ipconfig',
    out: `IPv4 Address . . . : 10.1.4.70
Subnet Mask  . . . : 255.255.255.192
Default Gateway  . : 10.1.4.65`,
    q: 'Кому этот ПК отправит пакет напрямую, минуя шлюз?',
    a: ['10.1.4.120', '10.1.4.130', '10.1.4.20', '10.1.5.70'],
    why: 'Маска .192 даёт блоки по 64. ПК с адресом .70 живёт в блоке 64-127, и напрямую ему доступны только .65-.126. Всё остальное, даже 10.1.4.20, идёт через шлюз .65.' },
  { id: 'r-mac-hexmask', lvl: 2, topic: 'Адресация', dev: 'Mac', cmd: 'ifconfig en0',
    out: `en0: flags=8863<UP,BROADCAST,RUNNING> mtu 1500
  inet 10.2.9.40 netmask 0xffffffe0 broadcast 10.2.9.63
  status: active`,
    q: 'Какая маска стоит на этом Mac?',
    a: ['255.255.255.224', '255.255.255.240', '255.255.255.192', '255.255.255.128'],
    why: 'macOS пишет маску в шестнадцатеричном виде: ff это 255, e0 это 224. Проверка по broadcast: блок из 32 адресов, 32-63, последний .63. В настройках сети Mac показывает ту же маску привычно.' },
  // ---------- уровни, кадр, TCP (1.3) ----------
  { id: 'r-syn-sent', lvl: 2, topic: 'TCP и UDP', dev: 'ПК', cmd: 'netstat -n',
    out: `Proto Local Address     Foreign Address   State
TCP   10.2.1.30:51840   10.2.9.5:445      ESTABLISHED
TCP   10.2.1.30:51902   203.0.113.40:443  SYN_SENT`,
    q: 'Сайт 203.0.113.40 не открывается. Что известно?',
    a: ['Запрос ушёл, ответа на него пока нет', 'Сервер отказал и сразу закрыл соединение', 'Рукопожатие прошло, страница грузится', 'Порт 443 закрыт на самом компьютере'],
    why: 'SYN_SENT значит, что компьютер отправил SYN и ждёт SYN-ACK. При отказе пришёл бы RST, и строка сразу исчезла бы. Дальше ищи, где теряется пакет: фильтр по дороге, маршрут туда или обратно.' },
  { id: 'r-tracert-loop', lvl: 2, topic: 'IPv4', dev: 'ПК', cmd: 'tracert -d 10.8.3.1',
    out: `1  1 ms  1 ms  1 ms  10.8.1.1
2  2 ms  2 ms  2 ms  10.8.0.2
3  3 ms  3 ms  3 ms  10.8.0.1
4  4 ms  4 ms  4 ms  10.8.0.2
5  5 ms  5 ms  5 ms  10.8.0.1`,
    q: 'Филиал 10.8.3.0 недоступен. Что делать?',
    a: ['Сверить маршруты на двух роутерах', 'Поднять TTL на компьютере до 255', 'Заменить кабель между двумя роутерами', 'Искать фильтр на роутере филиала'],
    why: 'Адреса .1 и .2 чередуются: два роутера отдают пакет друг другу. У одного из них маршрут смотрит не туда, часто это забытая статика. Кабель цел, раз пакеты по нему ходят. Больший TTL только удлинит прогулку.' },
  { id: 'r-mac-behind', lvl: 2, topic: 'Ethernet', dev: 'SW1', cmd: 'show mac address-table interface Fa0/7',
    out: `Vlan  Mac Address     Type     Ports
  10  3c52.8210.4a01  DYNAMIC  Fa0/7
  10  3c52.8233.1b01  DYNAMIC  Fa0/7
  10  b827.eb52.0d18  DYNAMIC  Fa0/7
  10  a483.e712.90c4  DYNAMIC  Fa0/7`,
    q: 'По схеме на Fa0/7 один компьютер. Что там на самом деле?',
    a: ['Ещё один коммутатор или точка доступа', 'Компьютер, который сменил четыре адреса', 'Петля: кадры возвращаются на SW1', 'Роутер, а это адреса из других сетей'],
    why: 'Коммутатор запоминает MAC отправителя и порт, куда пришёл кадр. Четыре разных MAC на одном порту значат, что за ним несколько устройств. Роутер для этой сети показал бы один MAC, свой: чужие кадры он дальше не пропускает.' },
  // ---------- коммутация (1.4) ----------
  { id: 'r-stp-altn', lvl: 1, topic: 'STP', dev: 'SW2', cmd: 'show spanning-tree vlan 10', out: `Interface  Role Sts Cost  Prio.Nbr Type
---------- ---- --- ----- -------- ----
Fa0/3      Desg FWD 19    128.3    P2p Edge
Gi0/1      Root FWD 4     128.25   P2p
Gi0/2      Altn BLK 4     128.26   P2p`,
    q: 'Почему Gi0/2 не передаёт данные?', a: ['Это запасной путь, он ждёт отказа Gi0/1', 'Порт сломан: BLK значит, что линка нет', 'Порт выключила защита BPDU Guard, как чужой', 'На порту забыли включить portfast'],
    why: 'Altn это запасной путь к корню. Пока Gi0/1 жив, второй путь создал бы петлю, поэтому STP держит его закрытым. Кадры BPDU порт слушает и откроется сам, если первый путь пропадёт.' },
  { id: 'r-lldp-phone', lvl: 1, topic: 'VLAN', dev: 'SW1', cmd: 'show interfaces Fa0/7 switchport', out: `Name: Fa0/7
Switchport: Enabled
Administrative Mode: static access
Operational Mode: static access
Access Mode VLAN: 10 (OFFICE)
Voice VLAN: none`,
    q: 'На столе 7 новый IP-телефон. В какую VLAN он попадёт?', a: ['В VLAN 10, вместе с компьютерами', 'В VLAN 1, она для всех новых устройств', 'Ни в какую, порт отключится сам по себе', 'В голосовую, её выберет сам телефон'],
    why: 'Voice VLAN: none, поэтому коммутатору нечего сообщить телефону. Он шлёт кадры без метки и попадает в access VLAN 10. Нужна строка switchport voice vlan с номером голосовой сети.' },
  { id: 'r-root-incon', lvl: 2, topic: 'STP', dev: 'CORE', cmd: 'show spanning-tree inconsistentports', out: `Name        Interface     Inconsistency
----------- ------------- ----------------
VLAN0010    Gi0/5         Root Inconsistent

Number of inconsistent ports in the
system : 1`,
    q: 'За Gi0/5 стоит коммутатор соседней фирмы. Что произошло?', a: ['Он захотел стать корнем, порт закрыли', 'На Gi0/5 петля, поэтому порт в err-disabled', 'У соседей другая native VLAN на транке', 'Соседи перестали слать BPDU, порт закрыт'],
    why: 'Root Guard услышал BPDU лучше, чем у нашего корня, и закрыл порт для VLAN 10. Порт не в err-disabled: как только соседи перестанут слать такие BPDU, он откроется сам. Если бы BPDU пропали, сработал бы Loop Guard.' },
  { id: 'r-dtp-auto', lvl: 2, topic: 'Транк', dev: 'SW2', cmd: 'show interfaces Gi0/1 switchport', out: `Name: Gi0/1
Switchport: Enabled
Administrative Mode: dynamic auto
Operational Mode: static access
Negotiation of Trunking: On
Access Mode VLAN: 1 (default)`,
    q: 'Порт ведёт к SW1, у которого всё по умолчанию. Почему это не транк?', a: ['На обоих концах auto, никто не начал', 'Для транка нужен кроссовый кабель', 'На порту выключено согласование по DTP', 'Сначала надо удалить VLAN 1 на SW2'],
    why: 'dynamic auto только соглашается, первым не предлагает. Два auto дают access, и проходит одна VLAN 1. Не полагайся на DTP: пиши switchport mode trunk на обоих концах.' },
  { id: 'r-vtp-rev', lvl: 3, topic: 'VLAN', dev: 'SPARE', cmd: 'show vtp status', out: `VTP version running             : 2
VTP Domain Name                 : OFFICE
VTP Operating Mode              : Client
Number of existing VLANs        : 6
Configuration Revision          : 57`,
    q: 'В сети домен OFFICE, revision 31, 18 VLAN. Что будет, если включить этот запасной коммутатор?', a: ['Его 6 VLAN заменят базу у всех', 'Он сам возьмёт у сервера все 18 VLAN', 'Ничего: клиент свою базу не рассылает', 'Две базы сложатся, станет 24 VLAN'],
    why: 'VTP верит большему номеру, и клиент рассылает базу так же, как сервер. 57 больше 31, значит, пропадут 12 VLAN или больше, а их порты замолчат. Перед включением revision обнуляют: меняют домен и возвращают его или ставят режим transparent.' },
  // ---------- IPv6 (1.6) ----------
  { id: 'r-v6-brief', lvl: 1, topic: 'IPv6', dev: 'R1', cmd: 'show ipv6 interface brief',
    out: `GigabitEthernet0/0     [up/up]
    FE80::5054:FF:FE12:3400
    2001:DB8:5:10::1
GigabitEthernet0/1     [up/up]
    FE80::5054:FF:FE12:3401`,
    q: 'На что годится адрес порта Gi0/1?', a: ['Говорить с соседями по этой линии', 'Ни на что: без глобального порт не работает', 'Выходить с него в интернет', 'Раздать компьютерам на линии префикс'],
    why: 'Адрес FE80 (link-local) появляется сам и живёт в пределах одной линии: роутеры такие пакеты дальше не пересылают. Соседям по OSPFv3 и маршрутам его хватает, поэтому на линии между роутерами глобального адреса часто и нет.' },
  { id: 'r-v6-eui64', lvl: 2, topic: 'IPv6', dev: 'R1', cmd: 'show interfaces Gi0/1 | include bia',
    out: `  Hardware is iGbE,
  address is 5254.0012.3456 (bia 5254.0012.3456)`,
    q: 'Какой link-local адрес роутер составит себе сам?', a: ['FE80::5054:FF:FE12:3456', 'FE80::5254:FF:FE12:3456', 'FE80::5054:12:3456', 'FE80::5254:FFFE:12:3456'],
    why: 'EUI-64 в два шага. MAC режут пополам и вставляют в середину FFFE: 5254:00FF:FE12:3456. Потом в первом байте переворачивают второй бит справа: 52 становится 50. FFFE посередине адреса и есть примета, что он сделан из MAC.' },
  { id: 'r-v6-incmp', lvl: 2, topic: 'IPv6', dev: 'R1', cmd: 'show ipv6 neighbors Gi0/0',
    out: `IPv6 Address        Age Link-layer Addr State
2001:DB8:5:10::50     0 -               INCMP
2001:DB8:5:10::51     3 3c52.8210.4a01  STALE`,
    q: 'Принтер ::50 не печатает по IPv6. Что известно?', a: ['R1 спросил его MAC, ответа нет', 'Принтер ответил, но с неверным MAC', 'Запись устарела, её обновит первый же пакет', 'У принтера адрес из другой сети'],
    why: 'INCMP значит: роутер отправил запрос соседу (NS) и ждёт ответа (NA). В IPv4 это была бы строка Incomplete в show arp. Дальше как всегда: включён ли принтер, та ли VLAN, тот ли адрес. STALE рядом это норма: сосед известен, просто с ним давно не говорили.' },
  { id: 'r-v6-temp', lvl: 2, topic: 'IPv6', dev: 'ПК', cmd: 'ipconfig',
    out: `IPv6 Address. . . : 2001:db8:5:10:9c1f:22a0:71d3:5e04
Temporary IPv6. . : 2001:db8:5:10:e4b7:91c8:3a55:206d
Link-local IPv6 . : fe80::4c1a:88f0:23b9:7d12%8
IPv4 Address. . . : 10.5.10.31
Default Gateway . : fe80::1%8
                    10.5.10.1`,
    q: 'С какого адреса ПК обычно открывает сайты с IPv6?', a: ['С временного, ...206d', 'С постоянного, ...5e04, он стоит первым', 'С fe80, раз шлюз тоже fe80', 'С 10.5.10.31, сначала пробуют IPv4'],
    why: 'Временный адрес меняется примерно раз в сутки, чтобы сайты не узнавали тебя по адресу. Поэтому ПК в журнале сервера сегодня один, завтра другой. Постоянный нужен, чтобы к нему подключались. Шлюз fe80 это норма: он приходит из RA роутера.' },
  { id: 'r-v6-curl', lvl: 2, topic: 'IPv6', dev: 'Linux', cmd: 'curl -4 -sI https://shop.example',
    out: `HTTP/1.1 200 OK

$ curl -6 -sSI -m 5 https://shop.example
curl: (28) Connection timed out after 5001 milliseconds`,
    q: 'Что заметит человек, который открывает этот сайт?', a: ['Сайт откроется, иногда с заминкой', 'Сайт не откроется ни в одной программе', 'Ничего: IPv6 пробуют, только если нет IPv4', 'Сайт откроется, но без картинок и видео'],
    why: 'Современный браузер начинает с IPv6 и через долю секунды пробует IPv4, поэтому поломку прячет. Это называется Happy Eyeballs. Программы попроще сначала полностью ждут отказа IPv6, а это уже десятки секунд. Жалоба звучит как «всё тормозит».' },
  { id: 'r-rt-lpm', lvl: 1, topic: 'Маршрутизация', dev: 'R1', cmd: 'show ip route', out: `S*    0.0.0.0/0          [1/0] via 203.0.113.1
C     10.1.0.0/24        is directly connected, GigabitEthernet0/3
S     10.2.0.0/16        [1/0] via 10.0.12.2
O     10.2.8.0/24        [110/2] via 10.0.13.2, 02:14:33, GigabitEthernet0/2`, q: 'Куда R1 отправит пакет для 10.2.8.77?', a: ['На 10.0.13.2, там маска длиннее', 'На 10.0.12.2, у статики расстояние 1', 'На 203.0.113.1, по маршруту по умолчанию', 'По очереди на 10.0.12.2 и на 10.0.13.2'], why: 'Адрес подходит трём строкам: /0, /16 и /24. Сначала роутер берёт самую длинную маску, и это OSPF /24. Расстояние сравнивают только между маршрутами в одну и ту же сеть с одной маской.' },
  { id: 'r-rt-brackets', lvl: 1, topic: 'Маршрутизация', dev: 'R1', cmd: 'show ip route ospf', out: `O     10.0.24.0/30       [110/2] via 10.0.12.2, 02:14:33, GigabitEthernet0/1
O     10.4.0.0/24        [110/7] via 10.0.13.2, 02:14:33, GigabitEthernet0/2`, q: 'Что значит [110/7] у сети 10.4.0.0/24?', a: ['Расстояние 110 и стоимость пути 7', 'Стоимость пути 110 и семь роутеров', 'Маршрут получен из зоны 110, номер 7', 'Приоритет 110 и семь минут с обновления'], why: 'Первое число это административное расстояние, доверие к источнику: у OSPF 110. Второе это метрика, у OSPF сумма стоимостей портов по дороге. Возраст маршрута стоит дальше, 02:14:33.' },
  { id: 'r-rt-local', lvl: 1, topic: 'Маршрутизация', dev: 'R1', cmd: 'show ip route connected', out: `C     10.1.0.0/24        is directly connected, GigabitEthernet0/3
L     10.1.0.1/32        is directly connected, GigabitEthernet0/3`, q: 'Откуда в таблице вторая строка, с L?', a: ['Это адрес самого порта Gi0/3', 'Это соседний компьютер в сети LAN', 'Это маршрут, вписанный вручную', 'Это резервный путь в сеть 10.1.0.0'], why: 'L значит local: собственный адрес порта, всегда /32. По этой строке роутер понимает, что пакет для него самого. Обе строки появляются и пропадают вместе с портом.' },
  { id: 'r-rt-floating', lvl: 2, topic: 'Маршрутизация', dev: 'R1', cmd: 'show running-config | include ip route', out: `ip route 0.0.0.0 0.0.0.0 203.0.113.1
ip route 0.0.0.0 0.0.0.0 192.0.2.1 10`, q: 'Вторая строка не видна в show ip route. Почему?', a: ['Она ждёт, пока пропадёт первая', 'Адрес 192.0.2.1 роутеру недоступен', 'Маршрут по умолчанию бывает один', 'Для неё нужна команда ip routing'], why: 'Число 10 это расстояние, у первой строки оно 1. В таблицу идёт меньшее, вторая строка появится, когда первая исчезнет. Это плавающий маршрут. Проверяют его так: гасят основной порт и смотрят show ip route static.' },
  { id: 'r-ospf-default', lvl: 2, topic: 'OSPF', dev: 'R2', cmd: 'show ip route', out: `Gateway of last resort is 10.0.12.1 to network 0.0.0.0

O*E2  0.0.0.0/0          [110/1] via 10.0.12.1, 02:14:33, GigabitEthernet0/0`, q: 'Как этот маршрут попал на R2?', a: ['Его раздаёт сосед по OSPF', 'Его вписали на R2 командой ip route', 'Его даёт провайдер, порт Gi0/0', 'Он сам появляется в зоне 0'], why: 'O*E2: маршрут по умолчанию, пришедший извне OSPF. Кто-то в сети дал default-information originate. Если у него пропадёт свой маршрут по умолчанию, строка уйдёт и здесь, если только там не стоит слово always.' },
  { id: 'r-ospf-2way', lvl: 2, topic: 'OSPF', dev: 'R1', cmd: 'show ip ospf neighbor', out: `Neighbor ID     Pri   State           Dead Time   Address         Interface
2.2.2.2           1   2WAY/DROTHER    00:00:33    10.0.0.2        GigabitEthernet0/0
3.3.3.3           1   2WAY/DROTHER    00:00:34    10.0.0.3        GigabitEthernet0/0
4.4.4.4           1   FULL/BDR        00:00:35    10.0.0.4        GigabitEthernet0/0
5.5.5.5           1   FULL/DR         00:00:36    10.0.0.5        GigabitEthernet0/0`, q: 'С двумя соседями только 2WAY. Что делать?', a: ['Ничего: так и должно быть', 'Сравнить MTU на R1, R2 и R3', 'Сбросить OSPF на R2 и на R3', 'Поднять приоритет на R1 до 255'], why: 'В общем сегменте база идёт через DR и BDR, с ними FULL. Остальные между собой останавливаются на 2WAY, и маршруты у всех есть. Тревожно, когда 2WAY со всеми соседями: тогда DR не выбран, обычно из-за приоритета 0.' },
  { id: 'r-ospf-nettype', lvl: 3, topic: 'OSPF', dev: 'R1', cmd: 'show ip ospf neighbor', out: `Neighbor ID     Pri   State           Dead Time   Address         Interface
2.2.2.2           0   FULL/  -        00:00:32    10.0.12.2       GigabitEthernet0/0`, q: 'На R2 про R1 написано FULL/BDR. Маршрутов нет у обоих. Что сверить?', a: ['Тип сети OSPF на обоих концах', 'Интервалы hello и dead на концах', 'Номер зоны на обоих интерфейсах', 'Пароль OSPF на обоих интерфейсах'], why: 'Прочерк значит point-to-point, там DR не выбирают. У соседа BDR, значит, он считает канал broadcast. Базы сошлись до FULL, но описания канала не стыкуются, и маршруты не ставятся. Разные таймеры, зона или пароль не дали бы и соседства.' },
  { id: 'r-ospf-cost', lvl: 2, topic: 'OSPF', dev: 'R1', cmd: 'show ip ospf interface brief', out: `Interface    PID   Area            IP Address/Mask    Cost  State Nbrs F/C
Gi0/1        1     0               10.0.12.1/30       20    BDR   1/1
Gi0/2        1     0               10.0.13.1/30       5     BDR   1/1`, q: 'До филиала два пути, дальше они одинаковые. Каким пойдёт трафик и что изменит выбор?', a: ['Через Gi0/2; решает Cost на R1', 'Через Gi0/1; у него больше Cost', 'Через оба порта, соседей поровну', 'Через Gi0/1; его адрес меньше'], why: 'OSPF складывает стоимость портов на выходе и берёт меньшую сумму. Обратный трафик считает другая сторона по своим портам, поэтому стоимость меняют с двух концов, иначе туда пойдёт одной дорогой, а обратно другой.' },
  { id: 'r-ospf-rid', lvl: 2, topic: 'OSPF', dev: 'R1', cmd: 'show ip ospf', out: ` Routing Process "ospf 1" with ID 10.255.0.3
 Number of areas in this router is 1`, q: 'Минуту назад ты набрал router-id 10.255.0.4. Почему в выводе старый?', a: ['Нужен clear ip ospf process', 'Такой адрес должен быть на Loopback0', 'Его должен подтвердить сосед', 'Router-id берут только из Loopback'], why: 'Работающий процесс свой номер не меняет, IOS сразу об этом пишет. Сброс рвёт соседства на несколько секунд, поэтому его делают в окно работ. Адрес может не существовать ни на одном порту, но для порядка его берут с Loopback0.' },
  { id: 'r-dhcp-conflict', lvl: 2, topic: 'DHCP', dev: 'R1', cmd: 'show ip dhcp conflict', out: `IP address        Detection method   Detection time          VRF
10.1.0.22         Ping               Mar 05 2026 08:41 AM
10.1.0.23         Ping               Mar 05 2026 08:42 AM`, q: 'На 10.1.0.22 уже никого нет, но адрес не выдают. Почему?', a: ['Раз ответил на ping, теперь вычеркнут', 'Его аренда у клиента ещё не кончилась', 'Он стоит в ip dhcp excluded-address', 'Роутер сам держит его на своём порту'], why: 'Перед выдачей роутер пингует адрес. Кто-то ответил, и адрес попал в этот список. Сам он оттуда не выйдет: сначала найди того, кто вписал адрес вручную, потом набери clear ip dhcp conflict *.' },
  { id: 'r-dhcp-clientid', lvl: 2, topic: 'DHCP', dev: 'R1', cmd: 'show ip dhcp binding', out: `IP address          Client-ID/              Lease expiration        Type
                    Hardware address
10.1.0.22           013c.5282.ecdd.01       Mar 06 2026 03:14 AM    Automatic`, q: 'Какой MAC у этого компьютера?', a: ['3c52.82ec.dd01', '013c.5282.ecdd', '5282.ecdd.0100', '013c.82ec.dd01'], why: 'Первые две цифры 01 означают Ethernet, MAC идёт сразу за ними: 3c 52 82 ec dd 01. Точки стоят через четыре цифры, поэтому глазом MAC не узнать. С этой же строкой закрепляют адрес: client-identifier 013c.5282.ecdd.01.' },
  { id: 'r-nat-pool', lvl: 2, topic: 'NAT', dev: 'R1', cmd: 'show ip nat statistics', out: `Dynamic mappings:
-- Inside Source
[Id: 1] access-list 1 pool OUT refcount 4
 pool OUT: netmask 255.255.255.248
  start 203.0.113.9 end 203.0.113.12
  type generic, total addresses 4, allocated 4 (100%), misses 37`, q: 'В офисе 60 человек. Кто сейчас выходит в интернет?', a: ['Четверо, кто вышел раньше остальных', 'Все 60, адреса делятся по портам', 'Никто, четыре адреса заняты роутером', '37 человек, по числу строк misses'], why: 'Без слова overload каждый компьютер забирает внешний адрес целиком. Четыре адреса розданы, misses считает пакеты, которым адреса не хватило. Лечит overload в строке ip nat inside source: тогда все делят адреса, а различают их порты.' },
  { id: 'r-nat-port', lvl: 1, topic: 'NAT', dev: 'R1', cmd: 'show ip nat translations', out: `Pro Inside global         Inside local          Outside local         Outside global
tcp 203.0.113.2:8443      10.1.0.80:443         ---                   ---`, q: 'Какой адрес дать клиенту, чтобы он открыл сайт из дома?', a: ['203.0.113.2:8443', '203.0.113.2 без порта', '10.1.0.80:8443', '10.1.0.80:443'], why: 'Inside global это то, что видно из интернета, Inside local это настоящий сервер. Роутер ждёт на 8443 и передаёт на 443. Адрес 10.1.0.80 из дома не открыть, он частный.' },
  { id: 'r-dns-nx', lvl: 1, topic: 'DNS', dev: 'PC1', cmd: 'nslookup crn.example.local', out: `Server:  dns
Address:  10.1.0.53

*** dns can't find crn.example.local: Non-existent domain`, q: 'Что точно известно из этого ответа?', a: ['Сервер жив, такого имени у него нет', 'До сервера 10.1.0.53 запрос не дошёл', 'Компьютер crn сейчас выключен', 'На PC1 не указан адрес сервера DNS'], why: 'Non-existent domain это ответ, а не тишина. Значит, сеть и DNS работают. Сверь имя по буквам: здесь crn вместо crm. Когда сервер молчит, пишут DNS request timed out.' },
  { id: 'r-dns-cache', lvl: 2, topic: 'DNS', dev: 'PC1', cmd: 'ipconfig /displaydns', out: `    crm.example.local
    ----------------------------------------
    Record Name . . . . . : crm.example.local
    Record Type . . . . . : 1
    Time To Live  . . . . : 2740
    Data Length . . . . . : 4
    Section . . . . . . . : Answer
    A (Host) Record . . . : 10.1.0.60`, q: 'nslookup даёт 10.1.0.80, а браузер идёт на .60. Почему?', a: ['Браузер взял старый ответ из памяти ПК', 'На DNS-сервере записан адрес 10.1.0.60', 'У сервера 10.1.0.80 закрыт порт 443', 'Шлюз подменяет ответы сервера DNS'], why: 'Windows помнит ответ, пока не выйдет Time To Live, тут ещё 45 минут. nslookup эту память не читает и спрашивает сервер сам. Ждать не нужно: ipconfig /flushdns.' },
  { id: 'r-dns-cname', lvl: 2, topic: 'DNS', dev: 'PC1', cmd: 'nslookup www.shop.example', out: `Server:  dns
Address:  10.1.0.53

Name:    shop.example
Address:  198.51.100.10
Aliases:  www.shop.example`, q: 'Сайт переезжает на другой адрес. Какую запись менять?', a: ['A у имени shop.example', 'A у имени www.shop.example', 'CNAME у имени www.shop.example', 'PTR у адреса 198.51.100.10'], why: 'www.shop.example это псевдоним, CNAME, своего адреса у него нет. Адрес хранит запись A у shop.example. Поправишь её, и оба имени поведут на новое место.' },
  { id: 'r-dns-ptr', lvl: 2, topic: 'DNS', dev: 'PC1', cmd: 'nslookup 10.1.0.80', out: `Server:  dns
Address:  10.1.0.53

Name:    old-crm.example.local
Address:  10.1.0.80`, q: 'Имя сервера сменили, запись A новая. Почему тут старое?', a: ['Запись PTR поменять забыли', 'PC1 помнит прежнюю запись A', 'Сервер ещё не перезагружали', 'У сервера остался старый MAC'], why: 'Имя в адрес переводит запись A, адрес в имя переводит PTR. Она лежит в отдельной обратной зоне, поэтому о ней забывают. Сайт это не ломает, а вот журналы и почтовые проверки путает.' },
  { id: 'r-rstp-blk', lvl: 2, topic: 'STP', dev: 'SW3', cmd: 'show spanning-tree vlan 10', out: `VLAN0010
  Spanning tree enabled protocol rstp

Interface  Role Sts Cost  Prio.Nbr Type
---------- ---- --- ----- -------- ----
Gi0/1      Root FWD 4     128.25   P2p
Gi0/2      Altn BLK 4     128.26   P2p`, q: 'Как состояние порта Gi0/2 называется в Rapid PVST+?', a: ['Discarding, хотя вывод пишет BLK', 'Listening, порт ещё слушает BPDU', 'Learning, порт уже учит MAC-адреса', 'Disabled, порт выключен вручную'], why: 'В Rapid всего три состояния: discarding, learning, forwarding. Discarding заменило blocking и listening. IOS по привычке печатает BLK, поэтому смотри на строку protocol rstp. BPDU такой порт слышит и при отказе Gi0/1 откроется почти сразу.' },
  { id: 'r-stp-tie', lvl: 3, topic: 'STP', dev: 'SW2', cmd: 'show spanning-tree vlan 10 detail', out: ` Port 25 (GigabitEthernet0/1) of VLAN0010 is alternate blocking
   Port path cost 4, Port priority 128, Port Identifier 128.25.
   Designated port id is 128.12, designated path cost 0
 Port 26 (GigabitEthernet0/2) of VLAN0010 is root forwarding
   Port path cost 4, Port priority 128, Port Identifier 128.26.
   Designated port id is 128.11, designated path cost 0`, q: 'Обе линии идут к корню SW1. Почему корневым стал Gi0/2?', a: ['У SW1 на том конце меньше номер порта', 'У SW2 больше свой номер порта, 26', 'Через Gi0/2 дешевле путь до корня', 'Gi0/2 поднялся раньше, чем поднялся Gi0/1'], why: 'Сначала сравнивают стоимость, потом Bridge ID соседа, потом номер порта соседа. Первые два равны, решает третий: 128.11 меньше 128.12. Свой номер SW2 вспомнил бы последним. Чтобы переставить выбор, меняют cost на SW2 или port-priority на SW1.' },
  { id: 'r-rt-ecmp', lvl: 2, topic: 'Маршрутизация', dev: 'R1', cmd: 'show ip route ospf', out: `O     10.4.0.0/24        [110/3] via 10.0.13.2, 02:14:33, GigabitEthernet0/2
                         [110/3] via 10.0.12.2, 02:14:33, GigabitEthernet0/1`, q: 'Как R1 отправит трафик в 10.4.0.0/24?', a: ['По обоим путям, каждый поток по своему', 'Через Gi0/2, эта строка стоит первой', 'Через Gi0/1, у его соседа меньше адрес', 'Через Gi0/2, а Gi0/1 ждёт отказа'], why: 'Расстояние и метрика равны, поэтому в таблицу попали оба пути, это ECMP. Пара адресов «откуда, куда» обычно держится одного пути, иначе пакеты приходили бы не по порядку. Отсюда странность: если один путь теряет пакеты, жалуется только часть людей.' },
  { id: 'r-ospf-rid-pick', lvl: 2, topic: 'OSPF', dev: 'R4', cmd: 'show ip interface brief', out: `Interface   IP-Address    Status  Protocol
Gi0/0       10.0.14.4     up      up
Gi0/1       192.168.9.1   up      up
Loopback0   10.255.0.4    up      up
Loopback7   10.255.7.7    administratively down down`, q: 'router-id не задан, OSPF запускают сейчас. Какой он возьмёт?', a: ['10.255.0.4', '192.168.9.1', '10.255.7.7', '10.0.14.4'], why: 'Порядок такой: команда router-id, потом старший адрес среди Loopback, потом старший среди остальных портов. Считают только поднятые, поэтому Loopback7 выпал. 192.168.9.1 больше, но он не Loopback. Чтобы номер не зависел от случая, пиши router-id руками.' },
  { id: 'r-v6-solicit', lvl: 2, topic: 'IPv6', dev: 'R1', cmd: 'show ipv6 interface Gi0/0', out: `  link-local address is FE80::1
  Global unicast address(es):
    2001:DB8:5:10::A1:B2C3, subnet is 2001:DB8:5:10::/64
  Joined group address(es):
    FF02::1
    FF02::2
    FF02::1:FF00:1
    FF02::1:FFA1:B2C3`, q: 'Зачем порту группа FF02::1:FFA1:B2C3?', a: ['По ней соседи спрашивают его MAC', 'По ней он рассылает свои RA всем', 'По ней он ищет серверы DHCPv6', 'По ней он говорит с роутерами OSPFv3'], why: 'Это solicited-node: FF02::1:FF и последние 24 бита адреса. Вместо ARP на всех сосед шлёт Neighbor Solicitation в эту группу, и беспокоит почти всегда одного хозяина. Группа FF00:1 здесь по той же причине: она для FE80::1.' },
  { id: 'r-v6-dad', lvl: 2, topic: 'IPv6', dev: 'R2', cmd: 'show ipv6 interface Gi0/1', out: `GigabitEthernet0/1 is up, line protocol is up
  link-local address is FE80::2
  Global unicast address(es):
    2001:DB8:5:20::1, subnet is 2001:DB8:5:20::/64 [DUP]
  ND DAD is enabled, number of DAD attempts: 1`, q: 'R2 не отвечает по 2001:db8:5:20::1. Почему?', a: ['Адрес уже занят кем-то на этой линии', 'Адрес записан дважды на самом R2', 'Префикс /64 не подходит для порта роутера', 'Не включён ipv6 unicast-routing'], why: 'Перед работой каждый адрес IPv6 проверяют: узел спрашивает «есть тут такой?» и ждёт ответа. Это DAD. Ответ пришёл, поэтому стоит [DUP], и адрес не используется. Найди второго хозяина в show ipv6 neighbors на соседе, убери дубль, потом выключи и включи порт.' },
  { id: 'r-wifi-band', lvl: 1, topic: 'Радио', dev: 'Ноутбук', cmd: 'netsh wlan show interfaces', out: `    State                  : connected
    SSID                   : MillRiver
    BSSID                  : 68:7d:b4:73:5e:00
    Network type           : Infrastructure
    Radio type             : 802.11n
    Authentication         : WPA2-Personal
    Cipher                 : CCMP
    Connection mode        : Profile
    Band                   : 2.4 GHz
    Channel                : 4
    Receive rate (Mbps)    : 172
    Transmit rate (Mbps)   : 172
    Signal                 : 88%`, q: 'Сигнал сильный, а сеть медленная. Что здесь не так?', a: ['Канал 4 задевает соседние 1 и 6', 'Нужен новый пароль, этот устарел', 'CCMP замедляет Wi-Fi, нужен TKIP', '88 % это слабый сигнал, далеко от точки'], why: 'На 2,4 ГГц канал шириной 20 МГц занимает около пяти номеров, поэтому не мешают друг другу только 1, 6 и 11. Точка на канале 4 портит эфир обеим соседкам и сама получает помехи. Процент сигнала говорит о громкости, о помехах он молчит.' },
  { id: 'r-wlan-sae', lvl: 2, topic: 'WPA', dev: 'WLC', cmd: 'show wlan summary', out: `Number of WLANs: 2

ID   Profile Name                     SSID                             Status 2.4GHz/5GHz Security
-------------------------------------------------------------------------------------------------------------
1    MillRiver                        MillRiver                        UP     [WPA3][SAE][AES]
2    MillRiver-Staff                  MillRiver-Staff                  UP     [WPA2][PSK][AES]`, q: 'Кто не войдёт в сеть MillRiver с верным паролем?', a: ['Устройства, которые не умеют WPA3', 'Все, потому что WLAN выключена', 'Все, кто работает на 2,4 ГГц', 'Те, у кого нет учётной записи RADIUS'], why: '[WPA3][SAE] без WPA2 и PSK: это чистый WPA3-Personal. Старая карта Wi-Fi вместо SAE умеет только обмен по PSK, и пароль ей не поможет. Учётные записи нужны при [802.1x]. Когда устройства разные, включают переходный режим: WPA2 + WPA3, PSK и SAE.' },
  { id: 'r-ap-discovery', lvl: 2, topic: 'CAPWAP', dev: 'AP-SHOP', cmd: 'show capwap client configuration', out: `AdminState                         : ADMIN_ENABLED(1)
Name                               : AP-SHOP
Location                           : default location
Primary controller name            :
Primary controller IP              : 0.0.0.0
ActiveMwar IP                      : 0.0.0.0
Discovery method                   : DHCP option 43
Operation State                    : DISCOVERY
AP Mode                            : Local`, q: 'Точка в филиале не выходит из этого состояния. Что проверить первым?', a: ['Адрес контроллера в опции 43 пула', 'Пароль сети Wi-Fi на самой точке', 'Номер канала, его выбрала точка', 'Отдельную лицензию на режим Local'], why: 'DISCOVERY значит, что точка ищет контроллер и ответа нет. Откуда она взяла адрес, видно тут же: DHCP option 43. Там f1, длина 04 и адрес в шестнадцатеричном виде, ошибаются чаще всего в нём. Если адрес верный, проверяй путь: маршрут и UDP 5246 и 5247. Пароли и каналы точка узнаёт уже от контроллера.' },
  { id: 'r-wlan-tag', lvl: 2, topic: 'WLAN', dev: 'WLC', cmd: 'show wireless tag policy detailed CAMPUS', out: `Policy Tag Name : CAMPUS
Description     :
Number of WLAN-POLICY maps: 2
WLAN Profile Name                 Policy Name
------------------------------------------------------------------------
MillRiver                         STUDENTS-PP
MillRiver-Staff                   STUDENTS-PP`, q: 'Для преподавателей есть политика STAFF-PP с VLAN 20. Что увидит преподаватель?', a: ['Войдёт, но попадёт в сеть студентов', 'Его сети не будет в списке на ноутбуке', 'Ноутбук скажет, что пароль неверный', 'Войдёт в сеть, но останется без адреса'], why: 'VLAN берётся из Policy Profile, а у обеих WLAN здесь одна политика, STUDENTS-PP. Имя сети и пароль при этом свои. Поэтому интернет есть, а рабочие ресурсы закрыты. Исправь строку: wlan MillRiver-Staff policy STAFF-PP.' },
  { id: 'r-ap-txpwr', lvl: 2, topic: 'Радио', dev: 'WLC', cmd: 'show ap dot11 5ghz summary', out: `AP Name                           Mac Address     Slot    Admin State    Oper State    Width     Txpwr           Channel                             Mode
-----------------------------------------------------------------------------------------------------------------------------------------------------------
AP1                               687d.b473.5e00  1       Enabled        Up            40        *1/8 (23 dBm)   (36,40)*                            Local
AP2                               687d.b486.9500  1       Enabled        Up            40        8/8 (2 dBm)     (36,40)*                            Local
AP-SHOP                           687d.b4d3.7100  1       Enabled        Up            40        *1/8 (23 dBm)   (36,40)*                            FlexConnect`, q: 'Рядом с AP2 сеть еле тянет. Почему?', a: ['AP2 говорит тише всех', 'AP2 на максимуме и всех оглушает', 'У AP2 выключено радио на 5 ГГц', 'AP2 потеряла связь с контроллером'], why: 'Уровни мощности считаются наоборот: 1 самый громкий, 8 самый тихий, шаг 3 дБ. У AP2 стоит 8/8, это 2 dBm против 23 у соседок. Звёздочки у неё нет, значит, уровень поставили руками. Верни auto, и мощность снова выберет контроллер.' },
  { id: 'r-ap-deftag', lvl: 2, topic: 'Точки доступа', dev: 'WLC', cmd: 'show ap tag summary', out: `Number of APs: 3

AP Name                           AP Mac          Site Tag Name                     Policy Tag Name                   RF Tag Name                       Misconfigured   Tag Source
--------------------------------------------------------------------------------------------------------------------------------------------------------------------------
AP1                               3c52.8273.5e01  default-site-tag                  CAMPUS                            default-rf-tag                    No              Static
AP2                               3c52.82f4.7710  default-site-tag                  default-policy-tag                default-rf-tag                    No              Default
AP-SHOP                           3c52.82d3.7101  SHOP-SITE                         SHOP-TAG                          default-rf-tag                    No              Static`, q: 'У клиентов AP2 нет адресов, у остальных есть. Почему?', a: ['AP2 осталась с тегами по умолчанию', 'У AP2 сломан сетевой порт или кабель', 'AP2 не подключилась к контроллеру', 'У AP2 неправильный MAC, его надо сменить'], why: 'Tag Source: Default. Точку никто не настроил, так бывает после замены: теги привязаны к MAC. default-policy-tag раздаёт WLAN с номерами до 16 через default-policy-profile, а это VLAN 1. Имена сетей видны, пароль подходит, адреса нет. Назначь AP2 тег CAMPUS.' },
  { id: 'r-flex-iplearn', lvl: 3, topic: 'FlexConnect', dev: 'WLC', cmd: 'show wireless client mac-address 3c52.82e6.a800 detail', out: `Client IPv4 Address : N/A
AP Name: AP-SHOP
Policy Profile : SHOP-PP
Flex Profile : SHOP-FLEX
WLAN Profile Name: MillRiver
Policy Manager State: IP Learn
VLAN : 45
FlexConnect Data Switching : Local
  Radio Signal Strength Indicator : -59 dBm`, q: 'Клиент ждёт адрес уже минуту. Где искать?', a: ['На порту точки: идёт ли там VLAN клиента', 'На транке контроллера: есть ли VLAN клиента', 'В пароле: клиент ещё не прошёл проверку', 'В мощности точки: сигнал слишком слабый'], why: 'IP Learn: клиент вошёл, пароль подошёл, ждёт только DHCP. FlexConnect Data Switching: Local значит, что его кадры точка отдаёт прямо в свой коммутатор и транк контроллера ни при чём. Проверь порт точки: нужен транк, native для самой точки и VLAN клиента в списке, а сам VLAN создан на коммутаторе.' },
  // CCNA, раздел 5: безопасность
  { id: 'r-pw-type7', lvl: 1, topic: 'Пароли', dev: 'SW1', cmd: 'show running-config | include password', out: `enable password 7 05240A0B6C1D
username bob password 7 051B0A0E2842`,
    q: 'Подрядчик просит прислать конфигурацию. Можно отдать эти строки как есть?', a: ['Нет, type 7 вскрывается за секунду', 'Да, пароли здесь зашифрованы надёжно', 'Да, без ключа SW1 их не прочитать', 'Нет, цифра 7 это уровень доступа, его прячут'],
    no: ['Это только маскировка от взгляда через плечо.', 'Ключ у type 7 один на все устройства, и он давно опубликован.', 'Уровень пишут после слова privilege, а 7 здесь тип записи.'],
    why: 'Type 7 появляется после service password-encryption. Шифр обратимый, сайты раскрывают его сразу. Вырежи пароли перед отправкой, а на устройстве замени password на secret.' },
  { id: 'r-enable-both', lvl: 1, topic: 'Пароли', dev: 'SW1', cmd: 'show running-config | include enable', out: `enable password Old-1
enable secret 5 $1$XKqW$.qBcvBuO5QQ7xhQD5gzo5Y`,
    q: 'Какой пароль подойдёт после команды enable?', a: ['Только тот, что задан в enable secret', 'Только Old-1, он стоит в файле первым', 'Подойдёт любой из этих двух', 'Сначала Old-1, следом второй пароль'],
    no: ['Порядок строк тут ничего не решает.', 'Когда есть secret, строку password IOS не проверяет.', 'IOS спрашивает один пароль, а не два подряд.'],
    why: 'enable secret всегда главнее enable password. Старую строку убери: no enable password. Она лежит открытым текстом и подсказывает чужому, какие пароли тут придумывают.' },
  { id: 'r-priv-5', lvl: 2, topic: 'Пароли', dev: 'SW1', cmd: 'show privilege', out: `Current privilege level is 5`,
    q: 'Дежурный op вошёл и видит SW1#, но configure terminal даёт % Invalid input. Почему?', a: ['Команда требует уровень 15, у него 5', 'Конфигурацию сейчас правит другой админ', 'По SSH настройка на SW1 запрещена всем', 'Пароль op устарел, пора задать новый'],
    no: ['Параллельной работе двух админов IOS не мешает.', 'transport input решает, как войти, а не что можно вводить.', 'С негодным паролем он бы вообще не вошёл.'],
    why: 'Уровень 1 это обычный вход, 15 это всё, между ними уровни для своих наборов команд. Значок # виден уже со второго уровня, поэтому смотри show privilege. Одну команду дают так: privilege exec level 5 show running-config.' },
  { id: 'r-acl-order', lvl: 2, topic: 'ACL', dev: 'R1', cmd: 'show ip access-lists OFFICE-IN', out: `Extended IP access list OFFICE-IN
    10 permit tcp 10.1.10.0 0.0.0.255 host 10.1.99.9 eq 443
    20 deny ip any host 10.1.99.9 (1 match)
    30 permit tcp host 10.1.10.21 host 10.1.99.9 eq 22
    40 permit ip any any (4 matches)`,
    q: 'Админ с 10.1.10.21 не может зайти на 10.1.99.9 по SSH. Что сделать?', a: ['Поставить разрешение SSH выше строки 20', 'Добавить ещё один permit SSH в самый конец', 'Исправить порт в строке 30, SSH это 23', 'Повесить этот же список ещё и на out'],
    no: ['До конца пакет не дойдёт, его уже отбросила строка 20.', 'SSH это TCP 22, а 23 это Telnet.', 'Пакет отброшен на входе, ещё одна проверка его не вернёт.'],
    why: 'ACL читают сверху вниз до первого совпадения. SSH админа совпал со строкой 20: на ней счётчик вырос, а на строке 30 пусто. Лечится номером: no 30, потом 15 permit tcp host 10.1.10.21 host 10.1.99.9 eq 22.' },
  { id: 'r-acl-wild127', lvl: 2, topic: 'ACL', dev: 'R1', cmd: 'show access-lists 10', out: `Standard IP access list 10
    10 permit 10.1.10.0, wildcard bits 0.0.0.127`,
    q: 'Какой адрес пройдёт этот список?', a: ['10.1.10.126', '10.1.10.129', '10.1.11.12', '10.1.100.12'],
    no: ['Последний октет больше 127, это вторая половина сети.', 'Третий октет должен быть ровно 10: там в wildcard стоит 0.', 'Третий октет 100, а нужен ровно 10.'],
    why: 'Ноль в wildcard значит «октет совпадает», 127 значит «любое от 0 до 127». Проходят 10.1.10.0-10.1.10.127, остальных отбросит невидимый deny any в конце.' },
  { id: 'r-acl-unused', lvl: 1, topic: 'ACL', dev: 'R1', cmd: 'show ip interface Gi0/0 | include access list', out: `  Outgoing access list is not set
  Inbound  access list is not set`,
    q: 'Список OFFICE-IN для Gi0/0 написан верно, но никого не останавливает. Почему?', a: ['Его не повесили на интерфейс', 'В нём нет строки deny ip any any', 'Он работает только после reload', 'Списку с именем нужен ещё и номер'],
    no: ['Этот запрет есть в конце любого списка и так.', 'ACL действует сразу, перезагрузка не нужна.', 'Имя заменяет номер, вместе они не нужны.'],
    why: 'Сам по себе ACL ничего не фильтрует. Нужна команда на порту: ip access-group OFFICE-IN in. Обе строки not set, и есть ответ. Счётчики в show ip access-lists при этом стоят на месте.' },
  { id: 'r-ps-restrict', lvl: 2, topic: 'Port security', dev: 'SW1', cmd: 'show port-security', out: `Secure Port  MaxSecureAddr  CurrentAddr  SecurityViolation  Security Action
                (Count)       (Count)          (Count)
---------------------------------------------------------------------------
      Fa0/3              1            1                 47         Restrict`,
    q: 'В Fa0/3 вместо телефона включили чужой ноутбук. Что с портом?', a: ['Порт поднят, кадры ноутбука отброшены', 'Порт погас и ждёт shutdown, no shutdown', 'Ноутбук работает, коммутатор только считает', 'Ноутбук занял место телефона в списке MAC'],
    no: ['Так ведёт себя режим Shutdown, а здесь Restrict.', 'Нарушитель в сеть не попадает ни в одном режиме.', 'Место одно, и его держит прежний адрес. Поэтому и растёт счётчик.'],
    why: 'Restrict пропускает известный MAC, остальные кадры отбрасывает, считает их и пишет в журнал. Protect делает то же молча, без счётчика. Shutdown гасит порт в err-disabled.' },
  { id: 'r-snoop-notrust', lvl: 2, topic: 'DHCP snooping', dev: 'SW1', cmd: 'show ip dhcp snooping', out: `Switch DHCP snooping is enabled
DHCP snooping is configured on following VLANs:
10

Interface                  Trusted    Allow option    Rate limit (pps)
-----------------------    -------    ------------    ----------------`,
    q: 'Сервер DHCP стоит за Gi0/1. Защиту включили, и адресов нет ни у кого. Что сделать?', a: ['На Gi0/1 ввести ip dhcp snooping trust', 'На портах ПК ввести ip dhcp snooping trust', 'Убрать VLAN 10 из списка защиты', 'Увеличить пул адресов на сервере'],
    no: ['Тогда чужой роутер у ПК снова сможет раздавать адреса.', 'Адреса появятся, но и защиты больше не будет.', 'Ответы сервера отбрасывает SW1, размер пула ни при чём.'],
    why: 'Snooping пускает ответы DHCP только с доверенных портов, а таблица внизу пустая: доверенных нет. Trust ставят в сторону своего сервера и на линки к другим коммутаторам, порты людей оставляют без него.' },
  { id: 'r-dai-uplink', lvl: 3, topic: 'DAI', dev: 'SW1', cmd: 'show ip arp inspection interfaces', out: ` Interface        Trust State     Rate (pps)    Burst Interval
 ---------------  -----------     ----------    --------------
 Fa0/1            Untrusted               15                 1
 Fa0/2            Untrusted               15                 1
 Fa0/3            Untrusted               15                 1
 Gi0/1            Untrusted               15                 1`,
    q: 'Шлюз со статическим адресом стоит за Gi0/1. После включения DAI он пропал для всех. Почему?', a: ['Его ARP отброшен: порт не доверенный', 'Предел 15 pps мал, порт сразу погас', 'DAI закрыл шлюзу все пакеты IP', 'На Gi0/1 закончились записи MAC-адресов'],
    no: ['Тогда порт был бы err-disabled, а несколько ARP в секунду до 15 не дотянут.', 'DAI смотрит только на ARP, обычные пакеты он не проверяет.', 'Сколько MAC можно на порту, решает port security.'],
    why: 'DAI сверяет ARP с таблицей DHCP snooping. Шлюз адрес по DHCP не брал, записи о нём нет, и его ответы отброшены. На Gi0/1 нужен ip arp inspection trust. Для принтера со статикой на обычном порту пишут ARP ACL.' },
  { id: 'r-dot1x-pae', lvl: 2, topic: '802.1X', dev: 'SW1', cmd: 'show dot1x interface Fa0/1', out: `Dot1x Info for FastEthernet0/1
-----------------------------------
PAE                       = AUTHENTICATOR
QuietPeriod               = 60
ServerTimeout             = 0
SuppTimeout               = 30
ReAuthMax                 = 2
MaxReq                    = 2
TxPeriod                  = 30`,
    q: 'За Fa0/1 ноутбук, проверка входа на сервере RADIUS. Какая роль у SW1?', a: ['Держит порт закрытым до ответа сервера', 'Сам хранит записи и решает, кого пустить', 'Просится в сеть и показывает имя с паролем', 'Только пропускает кадры, о входе не знает'],
    no: ['Это authentication server, то есть RADIUS.', 'Это supplicant, программа на ноутбуке.', 'Порт откроет и закроет именно он, по ответу сервера.'],
    why: 'PAE = AUTHENTICATOR. Коммутатор посредник: с ноутбуком говорит по EAPOL, с сервером по RADIUS, и открывает порт после Access-Accept. До этого через порт проходят только сам вход (EAPOL), CDP и STP.' },
  { id: 'r-aaa-reject', lvl: 2, topic: 'AAA', dev: 'SW1', cmd: 'test aaa group G anna Lake-77 legacy', out: `Attempting authentication test to server-group G using radius
User authentication request was rejected by server.`,
    q: 'anna не может войти на SW1. О чём говорит проверка?', a: ['Сервер ответил: имя или пароль не те', 'Сервер выключен, запрос остался без ответа', 'На SW1 и на сервере разные ключи RADIUS', 'На SW1 не хватает записи username anna'],
    no: ['Без ответа не было бы слов rejected by server.', 'Ответ с чужим ключом SW1 не принял бы, отказа ты бы не увидел.', 'Запись local здесь не спрашивали, проверял сервер.'],
    why: 'Отказ это тоже ответ: сеть, порт и ключ в порядке. Ищи на сервере: запись anna, пароль, правила для этого устройства. Запасной метод local при отказе не включится, он ждёт только молчания сервера.' },
  { id: 'r-ike-dh', lvl: 3, topic: 'IPsec', dev: 'HQ', cmd: 'show crypto isakmp policy', out: `Global IKE policy
Protection suite of priority 10
        encryption algorithm:   AES - Advanced Encryption Standard (256 bit keys).
        hash algorithm:         Secure Hash Standard
        authentication method:  Pre-Shared Key
        Diffie-Hellman group:   #5 (1536 bit)
        lifetime:               86400 seconds, no volume limit`,
    q: 'Какую работу здесь делает Diffie-Hellman?', a: ['Даёт общий секрет, не посылая его', 'Проверяет, что на том конце наш сосед', 'Шифрует файлы, которые идут по туннелю', 'Замечает, что пакет изменили по дороге'],
    no: ['Это строка authentication method, здесь общий ключ.', 'Шифрует AES, ему Diffie-Hellman помогает получить ключ.', 'Это работа хеша, строка hash algorithm.'],
    why: 'Это политика фазы 1. В ней четыре разных дела: шифр, хеш, проверка соседа и группа DH. Набор должен совпасть на обоих концах. Группа 5 устарела, в новых VPN берут 14 и выше.' },
  { id: 'r-ts-transport', lvl: 3, topic: 'IPsec', dev: 'HQ', cmd: 'show crypto ipsec transform-set', out: `Transform set TS: { esp-aes 256 esp-sha256-hmac }
   will negotiate = { Transport, },`,
    q: 'Между офисами GRE over IPsec с этим набором. Что увидит провайдер в пакетах?', a: ['Адреса двух роутеров, дальше шифр ESP', 'Адреса компьютеров в обоих офисах', 'Заголовок GRE, а данные за ним закрыты', 'Всё содержимое: в Transport шифра нет'],
    no: ['Они внутри GRE, а GRE целиком под шифром.', 'Заголовок GRE идёт после ESP, он тоже под шифром.', 'esp-aes шифрует в обоих режимах, меняется только заголовок IP.'],
    why: 'Transport оставляет заголовок IP на месте и шифрует то, что за ним. Здесь это заголовок с адресами роутеров, его поставил GRE. Tunnel добавил бы сверху ещё один заголовок и 20 лишних байт. Без GRE между офисами нужен Tunnel.' },
  // службы, архитектура, облака, автоматизация
  { id: 'r-ntp-16', lvl: 1, topic: 'NTP', dev: 'SW1', cmd: 'show ntp status | include stratum', out: 'Clock is unsynchronized, stratum 16, no reference clock', q: 'Сервер времени записан час назад и пингуется. Что говорит эта строка?', a: ['SW1 до сих пор ни с кем не сверил часы', 'Время верное, до сервера 16 роутеров', 'Часы SW1 отстают от сервера на 16 секунд', 'SW1 взял время, но сервер у него неточный'], no: ['Stratum считает ступени от точных часов, роутеры тут ни при чём. А 16 значит «не сверен».', 'Насколько ушли часы, показывает clock offset, в другой строке.', 'Тогда было бы synchronized и адрес сервера в этой же строке.'], why: 'Рабочие значения от 1 до 15. Дальше набери show ntp associations: если у сервера .INIT. и reach 0, ответы не приходят. Пинг это другой протокол, поэтому проверь, пропускают ли по дороге UDP 123.' },
  { id: 'r-hsrp-mac', lvl: 2, topic: 'HSRP', dev: 'PC1', cmd: 'arp -a', out: `Interface: 10.0.1.10 --- 0x5
  Internet Address      Physical Address      Type
  10.0.1.2              0c-75-bd-b3-38-01     dynamic
  10.0.1.1              00-00-0c-9f-f0-14     dynamic
  10.0.1.3              0c-75-bd-c6-6f-01     dynamic`, q: 'Шлюз у PC1 10.0.1.1. Чей это MAC, который стоит напротив него?', a: ['Общий MAC HSRP версии 2, группа 20', 'Общий MAC HSRP версии 1, группа 20', 'Общий MAC VRRP, номер группы 20', 'Собственный MAC порта одного из роутеров'], no: ['У первой версии начало другое: 00-00-0c-07-ac.', 'У VRRP начало 00-00-5e-00-01.', 'Собственные видны рядом, у 10.0.1.2 и 10.0.1.3.'], why: '0000.0c9f.f это начало HSRP v2, последние три цифры группа: hex 014 это 20. Когда роль переходит на другой роутер, MAC остаётся тем же, и компьютерам не надо ничего узнавать заново.' },
  { id: 'r-qos-police', lvl: 2, topic: 'QoS', dev: 'R1', cmd: 'show policy-map interface gi0/1', out: ` GigabitEthernet0/1
  Service-policy output: PL

    Class-map: class-default (match-any)
      3378000 packets, 3378000000 bytes
      5 minute offered rate 90080000 bps, drop rate 80080000 bps
      Match: any
      police:
          cir 10000000 bps, bc 312500 bytes
        conformed 375000 packets, 375000000 bytes; actions:
          transmit
        exceeded 3003000 packets, 3003000000 bytes; actions:
          drop
        conformed 10000000 bps, exceeded 80080000 bps`, q: 'Идёт ночная копия на 90 Мбит/с. Что R1 делает с тем, что не помещается в 10 Мбит/с?', a: ['Сразу выбрасывает', 'Держит в очереди и отправляет чуть позже', 'Пропускает, но ставит метку похуже', 'Только считает, пропускает всё'], no: ['Так работает shape: там были бы строки Queueing и target shape rate.', 'Тогда у exceeded стояло бы set-dscp-transmit.', 'У exceeded написано drop, и drop rate 80 Мбит/с.'], why: 'Policing меряет скорость, и действие для лишнего видно под exceeded: drop. TCP на потери отвечает рывками, а голос пропадает. Shaping то же самое придержал бы в очереди. Поэтому на своём выходе чаще ставят shape, а police на входе, чтобы чужой не занял лишнего.' },
  { id: 'r-api-401', lvl: 2, topic: 'REST API', dev: 'laptop', cmd: 'curl -i -H "X-Auth-Token: $T" $URL', out: `HTTP/1.1 401 Unauthorized
Content-Type: application/json`, q: 'Скрипт с утра спрашивал у контроллера список устройств, а через час пошли такие ответы. Адрес и скрипт не менялись. Что сделать?', a: ['Взять новый токен и повторить запрос', 'Попросить для скрипта больше прав', 'Исправить путь к списку устройств', 'Подождать, контроллер сейчас перегружен'], no: ['Когда не хватает прав, приходит 403: кто ты, сервер уже понял.', 'На неверный путь ответ 404.', 'Перегрузку показывают 429 или 503.'], why: '401 значит, что сервер не узнал, кто спрашивает. Токен выдают на время, у Catalyst Center на час. Его берут запросом POST с именем и паролем (Basic), а дальше кладут в заголовок. Хороший скрипт на 401 сам берёт новый токен и пробует ещё раз.' },
  { id: 'r-json-devices', lvl: 2, topic: 'JSON', dev: 'laptop', cmd: 'python3 devices.py', out: `{
  "response": [
    {
      "hostname": "SW-F1",
      "softwareVersion": "17.9.5",
      "reachabilityStatus": "Reachable"
    },
    {
      "hostname": "SW-F2",
      "softwareVersion": "17.12.4",
      "reachabilityStatus": "Reachable"
    },
    {
      "hostname": "SW-F3",
      "softwareVersion": "17.9.4",
      "reachabilityStatus": "Unreachable"
    }
  ]
}`, q: 'Контроллер отдал список коммутаторов, лишние поля скрипт убрал. Сегодня обновляешь всё, что старше 17.12 и сейчас на связи. Что в списке работ?', a: ['SW-F1', 'SW-F2', 'SW-F1 и SW-F3', 'Все три'], no: ['17.12 новее, чем 17.9: числа между точками сравнивают целиком, 12 больше 9.', 'SW-F3 старый, но Unreachable, обновление до него не доедет.', 'У SW-F2 версия уже 17.12, а SW-F3 не на связи.'], why: 'Читай по скобкам: квадратные это список, каждая пара фигурных внутри один коммутатор. Версия здесь строка, и скрипт, который сравнит строки, решит, что "17.9" больше "17.12". Это частая ошибка, версии сначала режут по точкам и сравнивают числа.' },
  { id: 'r-json-array', lvl: 2, topic: 'JSON', dev: 'laptop', cmd: 'cat gi2.json', out: `{
  "ietf-interfaces:interface": {
    "name": "GigabitEthernet2",
    "enabled": false,
    "ietf-ip:ipv4": {
      "address": [
        {
          "ip": "10.4.7.1",
          "netmask": "255.255.255.0"
        }
      ]
    }
  }
}`, q: 'Роутер отдал настройки порта через API. Что лежит под ключом address?', a: ['Массив, а в нём один объект', 'Объект, а в нём два массива', 'Массив, а в нём две строки', 'Одна строка с адресом и маской'], no: ['После address стоит [, а с неё начинается массив. Объект начинается с {.', 'Строки лежат глубже, внутри фигурных скобок, и у каждой есть ключ.', 'Строка стояла бы в кавычках сразу после двоеточия.'], why: 'Массив здесь потому, что у порта бывает несколько адресов. Скрипт берёт первый так: ["address"][0]["ip"]. Забудешь [0], получишь ошибку. Ещё деталь: false без кавычек это логическое значение, порт выключен.' },
  { id: 'r-ansible-hosts', lvl: 2, topic: 'Ansible и Terraform', dev: 'laptop', cmd: 'cat ntp.yml', out: `---
- name: NTP on access switches
  hosts: access
  gather_facts: false
  tasks:
    - name: Set NTP servers
      cisco.ios.ios_config:
        lines:
          - ntp server 10.4.0.5
          - ntp server 10.4.0.6
        save_when: modified`, q: 'CORE1 записан в инвентаре только в группе core. Что будет с ним, когда запустят этот файл?', a: ['Ничего: play идёт на группу access', 'Получит оба сервера NTP, как и остальные', 'Получит только первый сервер, 10.4.0.5', 'Ничего: gather_facts false запрещает правки'], no: ['Список устройств задаёт hosts, и core в нём нет.', 'Строки под lines идут вместе, и только на access.', 'gather_facts лишь отменяет сбор сведений перед работой, правки идут.'], why: 'Сначала читай hosts, потом tasks: где и что. Группы лежат в инвентаре. Отдельная программа на коммутаторы не нужна, Ansible заходит по SSH. Перед настоящим запуском проверь --list-hosts, а с --check --diff посмотри, что он собирается менять.' },
  { id: 'r-ansible-recap', lvl: 2, topic: 'Ansible и Terraform', dev: 'laptop', cmd: 'ansible-playbook ntp.yml | awk \'/ok=/{print $1,$3,$4,$5,$6}\'', out: `SW1 ok=1 changed=1 unreachable=0 failed=0
SW2 ok=1 changed=0 unreachable=0 failed=0
SW3 ok=0 changed=0 unreachable=0 failed=1`, q: 'Playbook из одной задачи прописывает два сервера NTP. Где они теперь точно записаны?', a: ['На SW1 и SW2', 'Только на SW1', 'Только на SW2', 'На всех трёх'], no: ['На SW2 changed=0 при ok=1: нужные строки там уже были.', 'changed=1 у SW1 значит, что строки туда только что вписали.', 'На SW3 задача упала, failed=1.'], why: 'Модуль сравнивает настройки с нужными и трогает только разницу. Это называют идемпотентностью: запускать можно хоть каждый день. Причина отказа SW3 выше в выводе, в строке fatal. Итог читают до конца: один failed на шестьдесят устройств легко пропустить.' },
  { id: 'r-tf-replace', lvl: 3, topic: 'Ansible и Terraform', dev: 'laptop', cmd: 'terraform plan', out: `  # iosxe_vlan.guest must be replaced
-/+ resource "iosxe_vlan" "guest" {
      ~ id      = "..." -> (known after apply)
        name    = "GUEST"
      ~ vlan_id = 30 -> 31 # forces replacement
    }

Plan: 1 to add, 0 to change, 1 to destroy.`, q: 'Гости сейчас работают в VLAN 30, в файле поправили одну цифру. Что произойдёт после terraform apply?', a: ['Удалит VLAN 30 и создаст VLAN 31', 'Поменяет номер на ходу, гости не заметят', 'Создаст VLAN 31, а 30 оставит рядом', 'Ничего: в итоге написано 0 to change'], no: ['Так было бы со знаком ~ у всей записи. Здесь -/+, удалить и создать.', 'В итоге есть 1 to destroy, это и есть VLAN 30.', 'Смотри соседние числа: 1 to add и 1 to destroy.'], why: 'Terraform описывает, что должно быть, и сам решает, как туда прийти. Номер VLAN на месте не меняется, поэтому запись пересоздают. Порты гостей при этом останутся в VLAN 30, которой уже нет, и гости пропадут. План для того и показывают до apply: destroy ищут первым.' },
],

pairs: [
  // ---------- уровень 1 ----------
  { id: 'p-pc-commands', lvl: 1, topic: 'Адресация', title: 'Первые команды на ПК', l: 'Что узнать', r: 'Команда Windows', p: [
    ['Какой DNS-сервер получил компьютер', 'ipconfig /all'],
    ['Отвечает ли шлюз 192.168.1.1', 'ping 192.168.1.1'],
    ['После какого узла обрывается путь', 'tracert 8.8.8.8'],
    ['Находится ли адрес по имени сайта', 'nslookup bank.example'],
    ['Какой MAC у соседа по подсети', 'arp -a']] },
  { id: 'p-switch-commands', lvl: 1, topic: 'Порты', title: 'Спроси коммутатор', l: 'Вопрос', r: 'Команда IOS', p: [
    ['Какие access-порты в VLAN 20', 'show vlan brief'],
    ['За каким портом сидит этот MAC', 'show mac address-table'],
    ['Какие VLAN разрешены на транке', 'show interfaces trunk'],
    ['Из-за какой защиты погас порт', 'show interfaces status err-disabled'],
    ['Какой Cisco на том конце кабеля', 'show cdp neighbors']] },
  { id: 'p-user-complaints', lvl: 1, topic: 'Адресация', title: 'Жалоба и причина', l: 'Что видно', r: 'Где причина', p: [
    ['Адрес начинается на 169.254', 'DHCP не ответил'],
    ['Соседи видны, другие сети нет', 'Неверный шлюз на ПК'],
    ['По IP открывается, по имени нет', 'Не работает DNS'],
    ['Windows пишет о конфликте адресов', 'Один IP у двух устройств'],
    ['«Сетевой кабель не подключен»', 'Нет линка с коммутатором']] },
  { id: 'p-port-status', lvl: 1, topic: 'Порты', title: 'Что пишет show interfaces status', l: 'В строке порта', r: 'Что это значит', p: [
    ['connected, Vlan 20', 'Линк есть, порт доступа'],
    ['connected, Vlan trunk', 'Линк есть, порт несёт много VLAN'],
    ['notconnect', 'Нет линка: кабель или ПК выключен'],
    ['disabled', 'Кто-то ввёл shutdown'],
    ['err-disabled', 'Порт погасила защита']] },
  // ---------- уровень 2 ----------
  { id: 'p-ospf-states', lvl: 2, topic: 'OSPF', title: 'Состояния соседа OSPF', l: 'Что в show ip ospf neighbor', r: 'Что это значит', p: [
    ['Соседа нет, хотя пинг идёт', 'Разные area или таймеры Hello'],
    ['INIT', 'Мы соседа слышим, он нас нет'],
    ['2WAY/DROTHER', 'Норма: ни один из двух не DR и не BDR'],
    ['Застрял в EXSTART', 'Разный MTU на концах линка'],
    ['FULL, но сети соседа нет в маршрутах', 'Сосед не включил сеть в OSPF']] },
  { id: 'p-log-messages', lvl: 2, topic: 'Порты', title: 'Сообщение в логе', l: 'Лог', r: 'Причина', p: [
    ['%CDP-4-NATIVE_VLAN_MISMATCH', 'Разный native VLAN на концах транка'],
    ['%SPANTREE-2-BLOCK_BPDUGUARD', 'В порт для ПК включили коммутатор'],
    ['%PORT_SECURITY-2-PSECURE_VIOLATION', 'На порту появился чужой MAC'],
    ['%IP-4-DUPADDR', 'Адрес роутера занял кто-то ещё'],
    ['%CDP-4-DUPLEX_MISMATCH', 'На одном конце full, на другом half']] },
  { id: 'p-nat-symptoms', lvl: 2, topic: 'NAT', title: 'Симптомы NAT', l: 'Жалоба', r: 'Что проверить', p: [
    ['Без интернета только новая подсеть', 'Есть ли подсеть в ACL для NAT'],
    ['Интернет есть, филиал по IPsec нет', 'Исключён ли из NAT трафик VPN'],
    ['Офис в сети, наш сайт снаружи закрыт', 'Есть ли static NAT на сервер'],
    ['В пуле 3 адреса, работают трое', 'Есть ли слово overload'],
    ['Сменили порт провайдера, NAT встал', 'На новом ли порту ip nat outside']] },
  { id: 'p-dhcp-symptoms', lvl: 2, topic: 'DHCP', title: 'Симптомы DHCP', l: 'Жалоба', r: 'Причина', p: [
    ['Адрес чужой подсети, шлюз незнакомый', 'Кто-то включил домашний роутер в LAN'],
    ['Без адреса целиком новый VLAN', 'На его шлюзе нет ip helper-address'],
    ['Утром адреса есть, к обеду кончаются', 'Длинная аренда и маленький пул'],
    ['Ноутбук получил адрес принтера', 'Адрес не внесён в excluded-address'],
    ['Адрес верный, поле шлюза пустое', 'В пуле нет default-router']] },
  // ---------- уровень 3 ----------
  { id: 'p-acl-ports', lvl: 3, topic: 'ACL', title: 'Что срезал ACL', l: 'Сломалось после нового ACL', r: 'Что забыли разрешить', p: [
    ['Новые ПК остаются с 169.254.x.x', 'UDP 67 и 68'],
    ['Имена не находятся, пинг по IP идёт', 'UDP 53'],
    ['Пропал сосед OSPF', 'Протокол IP 89'],
    ['BGP ушёл в Active', 'TCP 179'],
    ['IPsec застрял в MM_NO_STATE', 'UDP 500']] },
  { id: 'p-bgp-states', lvl: 3, topic: 'BGP', title: 'Состояния BGP', l: 'Что видно', r: 'Причина', p: [
    ['Active', 'Не открывается TCP 179 до соседа'],
    ['Idle (Admin)', 'Введено neighbor shutdown'],
    ['Idle (PfxCt)', 'Превышен maximum-prefix'],
    ['Established, префиксов получено 0', 'Сосед ничего не анонсирует нам'],
    ['Лог: 2/2 (peer in wrong AS)', 'Неверный remote-as']] },
  { id: 'p-ipsec-states', lvl: 3, topic: 'IPsec', title: 'Где застрял IPsec', l: 'Что видно', r: 'Где копать', p: [
    ['MM_NO_STATE', 'Политика ISAKMP или закрыт UDP 500'],
    ['Застрял в MM_KEY_EXCH', 'Разные pre-shared key'],
    ['QM_IDLE, фаза 2: PROPOSAL_NOT_CHOSEN', 'Разные transform-set'],
    ['Пингуем филиал, encaps на нуле', 'Трафик не попал в crypto ACL'],
    ['encaps растёт, decaps на нуле', 'Обратный путь на дальней стороне']] },
  { id: 'p-stp-lag', lvl: 3, topic: 'STP', title: 'Петли, корень и каналы', l: 'Симптом', r: 'Причина', p: [
    ['MAC прыгает между портами, сеть лежит', 'Петля без защиты STP'],
    ['Трафик ходит через старый свитч склада', 'Он выиграл выборы корня STP'],
    ['ПК ждёт сеть 30 секунд после включения', 'На порту нет portfast'],
    ['LACP не собрался, ошибок в логе нет', 'Обе стороны в режиме passive'],
    ['Порт err-disabled: channel-misconfig', 'Channel mode on только с одной стороны']] },
  // ---------- кабели (1.1) ----------
  { id: 'p-cable-choice', lvl: 1, topic: 'Кабели', title: 'Какой кабель взять', l: 'Что соединить', r: 'Что взять', p: [
    ['ПК и розетку в двух метрах от него', 'Прямой медный патч-корд'],
    ['Два старых коммутатора без auto-MDIX', 'Кроссовый медный кабель'],
    ['Ноутбук и порт Console нового роутера', 'Консольный кабель (rollover)'],
    ['Два корпуса, 300 м кабельной трассы', 'Многомод и пара модулей SX'],
    ['Две площадки, между ними 6 км', 'Одномод и пара модулей LX']] },
  { id: 'p-media-symptoms', lvl: 2, topic: 'Порты', title: 'Что не так с линком', l: 'Что видно', r: 'Причина', p: [
    ['Гигабитный порт поднялся как a-100', 'В кабеле целы не все четыре пары'],
    ['Оба конца full, растёт только CRC', 'Помехи или повреждённый кабель'],
    ['Здесь half, растут late collision', 'Другой конец работает в full'],
    ['Tx в норме, Rx -40 dBm на обоих концах', 'Волокна не перекрещены: TX в TX'],
    ['Камера не включается, порт power-deny', 'Бюджет PoE коммутатора исчерпан']] },
  // ---------- уровни и протоколы (1.3) ----------
  { id: 'p-pdu', lvl: 1, topic: 'Модель OSI', title: 'Что на каком уровне', l: 'Уровень', r: 'Что там живёт', p: [
    ['Прикладной, 7', 'запрос HTTP или DNS'],
    ['Транспортный, 4', 'сегмент TCP, номера портов'],
    ['Сетевой, 3', 'пакет, IP-адреса, TTL'],
    ['Канальный, 2', 'кадр, MAC-адреса, метка VLAN'],
    ['Физический, 1', 'биты: свет, ток или радио']] },
  { id: 'p-ports-daily', lvl: 1, topic: 'TCP и UDP', title: 'Порты на каждый день', l: 'Служба', r: 'Протокол и порт', p: [
    ['SSH', 'TCP 22'],
    ['Обычный запрос DNS', 'UDP 53'],
    ['HTTPS', 'TCP 443'],
    ['Сервер DHCP', 'UDP 67'],
    ['Общие папки Windows', 'TCP 445']] },
  { id: 'p-ports-admin', lvl: 2, topic: 'TCP и UDP', title: 'Порты администратора', l: 'Задача', r: 'Протокол и порт', p: [
    ['Сверить часы по NTP', 'UDP 123'],
    ['Отправить журнал на сервер syslog', 'UDP 514'],
    ['Опросить коммутатор по SNMP', 'UDP 161'],
    ['Скопировать образ IOS по TFTP', 'UDP 69'],
    ['Открыть старую консоль по Telnet', 'TCP 23']] },
  { id: 'p-layer-symptom', lvl: 2, topic: 'Модель OSI', title: 'Симптом и уровень', l: 'Симптом', r: 'Где искать', p: [
    ['Лампочка порта не горит', 'физический: кабель, модуль'],
    ['Линк есть, на ARP никто не отвечает', 'канальный: VLAN, порт'],
    ['Сосед пингуется, другая сеть нет', 'сетевой: шлюз, маршрут'],
    ['Пинг идёт, порт 443 молчит', 'транспортный: фильтр по портам'],
    ['По адресу открывается, по имени нет', 'прикладной: DNS']] },
  { id: 'p-icmp-codes', lvl: 3, topic: 'ICMP', title: 'О чём пишет роутер', l: 'Сообщение ICMP', r: 'Что случилось', p: [
    ['Тип 3, код 1: host unreachable', 'до узла не достучаться'],
    ['Тип 3, код 3: port unreachable', 'узел жив, порт UDP никто не слушает'],
    ['Тип 3, код 4: fragmentation needed', 'пакет больше MTU, а делить нельзя'],
    ['Тип 3, код 13: admin prohibited', 'пакет запретил фильтр'],
    ['Тип 11, код 0: time exceeded', 'TTL дошёл до нуля']] },
  // ---------- коммутация (1.4) ----------
  { id: 'p-stp-guards', lvl: 2, topic: 'STP', title: 'Какая защита нужна', l: 'Задача', r: 'Что включить', p: [
    ['В розетку для ПК не должны включать свитч', 'BPDU Guard'],
    ['Чужой свитч не должен стать корнем', 'Root Guard'],
    ['Запасной порт не откроется, если BPDU пропали', 'Loop Guard'],
    ['ПК не должен ждать 30 секунд после включения', 'PortFast'],
    ['Порт оживёт сам через пять минут', 'errdisable recovery']] },
  { id: 'p-switch-modes', lvl: 2, topic: 'EtherChannel', title: 'Что получится на линке', l: 'Два конца', r: 'Результат', p: [
    ['active и passive', 'Канал LACP'],
    ['desirable и auto в channel-group', 'Канал PAgP'],
    ['passive и passive', 'Канала нет, оба ждут'],
    ['Транк: dynamic auto и dynamic desirable', 'Транк поднимется'],
    ['Транк: dynamic auto и dynamic auto', 'Останется access']] },
  { id: 'p-stp-terms', lvl: 1, topic: 'STP', title: 'Роли и состояния STP', l: 'Слово', r: 'Что значит', p: [
    ['Root bridge', 'Коммутатор с наименьшим Bridge ID'],
    ['Root port', 'Самый дешёвый путь к корню'],
    ['Designated port', 'Ведёт сегмент со стороны корня'],
    ['Alternate port', 'Закрытый запасной путь к корню'],
    ['Learning', 'Запоминает MAC, данные ещё не передаёт']] },
  // ---------- IPv6 (1.6) ----------
  { id: 'p-v6-short', lvl: 1, topic: 'IPv6', title: 'Сократить адрес IPv6', l: 'Полностью', r: 'Коротко', p: [
    ['2001:0db8:0000:0000:0000:0000:0000:0001', '2001:db8::1'],
    ['2001:0db8:0005:0010:0000:0000:0000:0050', '2001:db8:5:10::50'],
    ['fe80:0000:0000:0000:0000:0000:0000:0001', 'fe80::1'],
    ['2001:0db8:0000:0001:0000:0000:0000:1000', '2001:db8:0:1::1000'],
    ['2001:0db8:1000:0000:0000:0000:0000:0001', '2001:db8:1000::1']] },
  { id: 'p-v6-types', lvl: 1, topic: 'IPv6', title: 'Чей это адрес', l: 'Адрес', r: 'Что это', p: [
    ['2001:db8:5:10::50', 'Глобальный (сам блок 2001:db8 только для примеров)'],
    ['fe80::1', 'Link-local, живёт на одной линии'],
    ['fd12:3456:789a::10', 'Локальный (ULA), как 10.x в IPv4'],
    ['ff02::1', 'Все устройства на линии'],
    ['ff02::2', 'Все роутеры на линии']] },
  { id: 'p-v6-v4', lvl: 1, topic: 'IPv6', title: 'Чем это стало в IPv6', l: 'IPv4', r: 'IPv6', p: [
    ['Запрос ARP', 'Neighbor Solicitation в ICMPv6'],
    ['Broadcast на всю сеть', 'Multicast на ff02::1'],
    ['DHCP Discover', 'DHCPv6 Solicit'],
    ['Запись A в DNS', 'Запись AAAA'],
    ['Адрес 169.254.x.x, когда DHCP молчит', 'fe80::, но он есть всегда']] },
  { id: 'p-v6-flags', lvl: 3, topic: 'IPv6', title: 'Что роутер велел в RA', l: 'В объявлении', r: 'Что сделает компьютер', p: [
    ['A=1, M=0, O=0', 'Составит адрес сам, к DHCPv6 не пойдёт'],
    ['A=1, M=0, O=1', 'Адрес сам, а DNS возьмёт у DHCPv6'],
    ['A=0, M=1', 'Возьмёт адрес только у DHCPv6'],
    ['A=1, M=1', 'Получит оба: свой и от DHCPv6'],
    ['Router lifetime 0', 'Не сделает этот роутер своим шлюзом']] },
  { id: 'p-rt-sources', lvl: 1, topic: 'Маршрутизация', title: 'Расстояние по умолчанию', l: 'Откуда маршрут', r: 'Расстояние', p: [['Сеть на своём порту', '0'], ['Строка ip route без числа', '1'], ['BGP от провайдера (eBGP)', '20'], ['OSPF', '110'], ['iBGP внутри своей AS', '200']] },
  { id: 'p-dns-types', lvl: 1, topic: 'DNS', title: 'Записи DNS', l: 'Что нужно', r: 'Запись', p: [['Имя ведёт на адрес IPv4', 'A'], ['Имя ведёт на адрес IPv6', 'AAAA'], ['Второе имя для того же сайта', 'CNAME'], ['Узнать имя по адресу', 'PTR'], ['Куда доставлять почту домена', 'MX']] },
  { id: 'p-rstp-states', lvl: 2, topic: 'STP', title: 'Состояния порта в Rapid PVST+', l: 'Состояние', r: 'Что делает порт', p: [['Discarding', 'Слышит BPDU, данные не пускает, MAC не учит'], ['Learning', 'Учит MAC, данные ещё не пускает'], ['Forwarding', 'Учит MAC и передаёт данные'], ['Listening', 'Есть только в старом STP, в Rapid его нет'], ['Blocking', 'Так discarding назывался в старом STP']] },
  { id: 'p-wifi-bands', lvl: 1, topic: 'Радио', title: 'Диапазоны и каналы', l: 'Что это', r: 'Ответ', p: [['Каналы без наложения на 2,4 ГГц в США', '1, 6, 11'], ['Дальше бьёт, но тесно от соседей', '2,4 ГГц'], ['Каналов много, стены гасят сильнее', '5 ГГц'], ['Появился в Wi-Fi 6E, старого WPA2 там нет', '6 ГГц'], ['Обычная ширина канала на 2,4 ГГц', '20 МГц']] },
  { id: 'p-wifi-names', lvl: 1, topic: 'WLAN', title: 'Имена в мире Wi-Fi', l: 'Слово', r: 'Что это', p: [['SSID', 'Имя сети, которое видят люди'], ['BSSID', 'MAC-адрес, под которым точка раздаёт эту сеть'], ['BSS', 'Одна точка и её клиенты'], ['ESS', 'Несколько точек с одной сетью и роумингом'], ['DS', 'Проводная сеть за точками доступа']] },
  { id: 'p-ap-modes', lvl: 2, topic: 'Точки доступа', title: 'Режимы точки доступа', l: 'Режим', r: 'Что делает точка', p: [['Local', 'Отдаёт трафик клиентов контроллеру в туннеле'], ['FlexConnect', 'Умеет сама отдавать трафик в местный коммутатор'], ['Monitor', 'Сканирует каналы, клиентов не берёт'], ['Sniffer', 'Шлёт кадры одного канала в анализатор'], ['Bridge', 'Соединяется с другой точкой по воздуху']] },
  { id: 'p-capwap', lvl: 2, topic: 'CAPWAP', title: 'Точка и контроллер: кто за что', l: 'Задача', r: 'Кто или что', p: [['Управление точкой, каналы и настройки', 'UDP 5246'], ['Кадры клиентов в туннеле', 'UDP 5247'], ['Шифрует канал управления', 'DTLS'], ['Маяки и подтверждения кадров, счёт на микросекунды', 'Точка доступа'], ['Вход клиентов и роуминг', 'Контроллер']] },
  { id: 'p-wpa', lvl: 2, topic: 'WPA', title: 'Поколения защиты Wi-Fi', l: 'Название', r: 'Примета', p: [['WPA', 'TKIP, временная замена WEP'], ['WPA2', 'Шифр AES-CCMP и четыре шага обмена ключами'], ['WPA3-Personal', 'SAE: пароль не подобрать по записи эфира'], ['WPA2-Enterprise', 'Вход по 802.1X через сервер RADIUS'], ['PMF (802.11w)', 'Защита служебных кадров, в WPA3 обязательна']] },
  { id: 'p-dot1x', lvl: 2, topic: 'WPA', title: '802.1X: роли при входе', l: 'Роль', r: 'Кто это в сети Wi-Fi', p: [['Supplicant', 'Ноутбук, который просится в сеть'], ['Authenticator', 'Точка с контроллером: держит дверь'], ['Authentication server', 'Сервер RADIUS: решает, пускать ли'], ['EAP', 'Язык, на котором ноутбук доказывает, кто он'], ['UDP 1812', 'Порт, на котором сервер ждёт проверки входа']] },
  // CCNA, раздел 5: безопасность
  { id: 'p-sec-words', lvl: 1, topic: 'Угрозы', title: 'Слова безопасности на примере', l: 'Слово', r: 'Пример про один роутер', p: [
    ['Уязвимость', 'Дыра в его веб-интерфейсе'],
    ['Эксплойт', 'Готовая программа, которая лезет в эту дыру'],
    ['Угроза', 'Группа, которая ищет такие роутеры в интернете'],
    ['Защитная мера', 'Обновить его или выключить веб-интерфейс'],
    ['Риск', 'Насколько это вероятно и во сколько обойдётся']] },
  { id: 'p-pw-types', lvl: 2, topic: 'Пароли', title: 'Цифра перед паролем в конфигурации', l: 'Тип', r: 'Как хранится пароль', p: [
    ['0', 'Открытым текстом, читай кто хочет'],
    ['7', 'Обратимым шифром, вскрывается за секунду'],
    ['5', 'Хеш MD5, уже слабый'],
    ['8', 'Хеш PBKDF2 на SHA-256'],
    ['9', 'Хеш scrypt, при подборе ест много памяти']] },
  { id: 'p-factors', lvl: 1, topic: 'MFA', title: 'Чем человек доказывает, кто он', l: 'Чем входит', r: 'Что это', p: [
    ['Пароль', 'То, что человек знает'],
    ['Ключ USB или карта', 'То, что у человека есть'],
    ['Отпечаток пальца', 'То, чем человек является'],
    ['Пароль и PIN-код', 'Два раза один и тот же фактор, не MFA'],
    ['Пароль и код из приложения', 'Два разных фактора, это MFA']] },
  { id: 'p-crypto', lvl: 2, topic: 'VPN', title: 'Кто что делает в криптографии', l: 'Инструмент', r: 'Для чего он', p: [
    ['Шифрование', 'Прячет данные, с ключом их можно вернуть'],
    ['Хеш', 'Отпечаток данных, назад текст не вернуть'],
    ['Цифровая подпись', 'Закрытым ключом ставят, открытым проверяют'],
    ['Diffie-Hellman', 'Общий секрет, который не посылали по сети'],
    ['Сертификат', 'Связывает имя с открытым ключом, заверен CA']] },
  { id: 'p-ike', lvl: 3, topic: 'IPsec', title: 'Из чего собран IPsec', l: 'Часть', r: 'Что делает', p: [
    ['IKE, фаза 1', 'Соседи узнают друг друга и строят канал для IKE'],
    ['IKE, фаза 2', 'Договариваются, как защищать сами данные'],
    ['ESP', 'Шифрует данные и проверяет целостность'],
    ['AH', 'Проверяет целостность, но не шифрует'],
    ['Lifetime', 'Через сколько ключи меняют на новые']] },
  { id: 'p-vpn-kinds', lvl: 2, topic: 'VPN', title: 'Какой это VPN', l: 'Название', r: 'Что это значит', p: [
    ['Site-to-site', 'Туннель держат роутеры офисов, люди его не видят'],
    ['Remote access', 'Сотрудник включает клиент на своём ноутбуке'],
    ['Tunnel mode', 'Весь пакет под шифром, сверху новый заголовок IP'],
    ['Transport mode', 'Под шифром груз, заголовок IP остаётся прежним'],
    ['GRE over IPsec', 'Несёт OSPF и multicast под шифром']] },
  { id: 'p-port-guard', lvl: 2, topic: 'Port security', title: 'Что сделает коммутатор с чужим', l: 'Что включено', r: 'Что произойдёт', p: [
    ['violation protect', 'Лишний MAC отброшен молча, счётчик стоит'],
    ['violation restrict', 'Лишний MAC отброшен, счётчик растёт, порт жив'],
    ['violation shutdown', 'Порт гаснет в err-disabled'],
    ['DHCP snooping', 'Адреса от чужого роутера не доходят до людей'],
    ['Dynamic ARP Inspection', 'Чужой не выдаст свой MAC за MAC шлюза']] },
  { id: 'p-aaa', lvl: 1, topic: 'AAA', title: 'Три A и два сервера', l: 'Слово', r: 'Что это значит', p: [
    ['Authentication', 'Проверяет, кто пришёл'],
    ['Authorization', 'Решает, что ему можно'],
    ['Accounting', 'Записывает, кто, когда и что делал'],
    ['RADIUS', 'UDP, в запросе спрятан только пароль'],
    ['TACACS+', 'TCP 49, проверяет даже отдельные команды']] },
  // службы, архитектура, облака, автоматизация
  { id: 'p-syslog-levels', lvl: 1, topic: 'Syslog', title: 'Уровни сообщений Cisco', l: 'Строка в журнале', r: 'Уровень и смысл', p: [['%SYS-2-MALLOCFAIL', 'Critical: не хватило памяти'], ['%LINK-3-UPDOWN', 'Error: порт упал или поднялся'], ['%CDP-4-NATIVE_VLAN_MISMATCH', 'Warning: на концах транка разный native VLAN'], ['%SYS-5-CONFIG_I', 'Notification: кто-то правил настройки'], ['%SEC-6-IPACCESSLOGP', 'Informational: сработала строка ACL со словом log']] },
  { id: 'p-snmp-ops', lvl: 2, topic: 'SNMP', title: 'Кто кого спрашивает по SNMP', l: 'Что происходит', r: 'Операция', p: [['Программа спрашивает одно значение: загрузку порта', 'Get'], ['Программа забирает большую таблицу портов кусками', 'GetBulk'], ['Программа меняет описание порта', 'Set'], ['Роутер сам пишет о беде и ответа не ждёт', 'Trap'], ['Роутер сам пишет о беде и ждёт подтверждения', 'Inform']] },
  { id: 'p-cloud-models', lvl: 1, topic: 'Облака', title: 'Что купили в облаке', l: 'Что получила компания', r: 'Название', p: [['Виртуальный сервер, систему на нём обновляешь сам', 'IaaS'], ['Место для своего кода, систему ведёт провайдер', 'PaaS'], ['Готовая почта в браузере, твои только учётные записи', 'SaaS'], ['Облако, которым пользуется одна эта компания', 'Private cloud'], ['Свой ЦОД и публичное облако работают вместе', 'Hybrid cloud']] },
  { id: 'p-sdn-parts', lvl: 2, topic: 'SD-Access', title: 'Сеть с контроллером по частям', l: 'Часть', r: 'Что это в SD-Access', p: [['Underlay', 'Обычные линии и маршруты между коммутаторами'], ['Overlay', 'Туннели поверх них, внутри трафик людей'], ['Fabric', 'Все эти коммутаторы вместе, как одна система'], ['Northbound API', 'По нему твой скрипт говорит с контроллером'], ['Southbound API', 'По нему контроллер настраивает коммутаторы']] },
  { id: 'p-http-verbs', lvl: 1, topic: 'REST API', title: 'Что сделать с VLAN через API', l: 'Задача', r: 'Метод HTTP', p: [['Посмотреть, какие VLAN есть', 'GET'], ['Завести новую в списке VLAN', 'POST'], ['Заменить всю запись VLAN 40 новой', 'PUT'], ['Поправить у VLAN 40 только имя', 'PATCH'], ['Убрать VLAN 40 насовсем', 'DELETE']] },
  { id: 'p-http-codes', lvl: 2, topic: 'REST API', title: 'API ответил кодом', l: 'Код', r: 'Что случилось', p: [['201 Created', 'Новая запись появилась'], ['400 Bad Request', 'Сервер не понял запрос, проверь своё тело JSON'], ['403 Forbidden', 'Кто ты, сервер знает, но прав не хватает'], ['404 Not Found', 'Такого пути или такой записи нет'], ['500 Internal Server Error', 'Сломалось на стороне сервера, смотри его журнал']] },
],
/* случай: { id, lvl, topic, say, a: [4 варианта, первый верный], no: [почему нет, для трёх неверных], why } */
sit: [
  // ---------- уровень 1 ----------
  { id: 's-save-ups', lvl: 1, topic: 'Конфигурация', say: 'Новый VLAN и порты на SW1 настроены минуту назад, всё работает. Электрик Дэн говорит: «Через пять минут обесточу шкаф, поменяю ИБП». Что сделаешь?',
    a: ['Введу copy running-config startup-config и дождусь [OK]', 'Ничего: IOS сохраняет каждую команду сразу после ввода', 'Введу copy startup-config running-config, чтобы обновить запись', 'Введу show running-config и проверю, что настройки на месте'],
    no: ['Команды действуют сразу, но живут в running-config, а он в оперативной памяти. Без питания он пропадёт.', 'Направление обратное: старая запись вольётся в рабочую конфигурацию, а новое всё равно не сохранится.', 'Ты увидишь содержимое памяти, а после отключения света его не будет.'],
    why: 'Running-config лежит в RAM, startup-config в NVRAM. После включения коммутатор читает только startup-config. Короткий вариант той же команды: write memory.' },
  { id: 's-mode-int', lvl: 1, topic: 'Режимы IOS', say: 'Майя первый день на работе. Она вводит interface Gi0/1 и получает % Invalid input detected. Приглашение на экране: SW1#. Что ей подсказать?',
    a: ['Сначала ввести configure terminal', 'Сначала ввести enable и пароль', 'Писать имя порта целиком: GigabitEthernet0/1', 'Поднять порт, выключенный порт настроить нельзя'],
    no: ['Знак # значит, что enable уже выполнен. Без него было бы SW1>.', 'Сокращение Gi0/1 IOS понимает. Дело в режиме, а не в имени.', 'Порт настраивается в любом состоянии, даже без кабеля.'],
    why: 'Команда interface живёт в режиме глобальной настройки, приглашение там SW1(config)#. Глядя на приглашение, сразу видно, какие команды сейчас доступны.' },
  { id: 's-do-show', lvl: 1, topic: 'Режимы IOS', say: 'Ты в середине настройки порта, приглашение SW1(config-if)#. Нужно быстро глянуть show vlan brief, но IOS отвечает % Invalid input. Как посмотреть и остаться в этом режиме?',
    a: ['Ввести do show vlan brief прямо здесь', 'Ввести exit и повторить команду', 'Ввести enable и повторить команду', 'Открыть вторую консоль, из настройки смотреть нельзя'],
    no: ['exit поднимет на один уровень, в SW1(config)#, и там show тоже не сработает.', 'enable вводят из SW1>, здесь привилегии уже есть.', 'Можно и отсюда: слово do выполняет команду EXEC из любого режима настройки.'],
    why: 'do выполняет одну команду привилегированного режима и оставляет тебя в том же режиме. Так же работает do write memory.' },
  { id: 's-console-garbage', lvl: 1, topic: 'Консоль', say: 'Ты подключаешь консольный кабель к коммутатору со склада. Вместо текста на экране квадраты и случайные символы. Что проверишь первым?',
    a: ['Скорость порта в программе терминала', 'IP-адрес ноутбука и коммутатора', 'Прошивку: файл IOS, скорее всего, повреждён', 'Кабель: консоль нужна через обычный патч-корд'],
    no: ['Консоль это последовательный порт, адреса ей не нужны.', 'С битым образом коммутатор выводит читаемый текст загрузчика. Мусор появляется при разной скорости.', 'С обычным патч-кордом на консоли была бы тишина. Раз символы идут, провод на месте.'],
    why: 'По умолчанию у Cisco 9600 бод, 8 бит данных, без чётности, 1 стоповый бит. Если 9600 тоже даёт мусор, кто-то сменил скорость на устройстве: попробуй 115200.' },
  { id: 's-logsync', lvl: 1, topic: 'Консоль', say: 'Ты набираешь команду в консоли, а посреди строки выскакивает %LINK-3-UPDOWN и рвёт ввод. Сообщения нужны, но печатать невозможно. Что настроишь?',
    a: ['logging synchronous на line con 0', 'no logging console в режиме глобальной настройки', 'exec-timeout 0 0 на line con 0', 'no ip domain-lookup в режиме глобальной настройки'],
    no: ['Сообщения вообще пропадут с консоли, а они тебе нужны.', 'Это отключает выход по бездействию. На сообщения не влияет, а открытая навсегда консоль ещё и дыра в защите.', 'Это спасает от долгой паузы при опечатке, когда IOS ищет слово в DNS. Логи тут ни при чём.'],
    why: 'С logging synchronous IOS печатает сообщение и заново выводит уже набранный текст. Сообщения остаются.' },
  { id: 's-gate-180m', lvl: 1, topic: 'Кабели', say: 'Клиент просит поставить камеру у ворот, до коммутатора 180 м по кабелю. Монтажник Сэм говорит: «Возьму Cat 6A, он толще, дотянет». Что ответишь?',
    a: ['Не дотянет: нужна оптика или коммутатор на полпути', 'Согласен: Cat 6A рассчитан на 200 м при 1 Гбит/с', 'Любой кабель дотянет, если порту задать speed 100', 'Нужен экранированный кабель, тогда предела длины нет'],
    no: ['Cat 6A даёт 10 Гбит/с на 100 м. Предел длины у него тот же.', 'У 100BASE-TX тот же предел, 100 м.', 'Экран защищает от помех, но сигнал всё равно затухает.'],
    why: 'Для Ethernet по витой паре стандарт обещает 100 м вместе с патч-кордами, для любой категории от 5e. Дальше оптика или активное устройство посередине. Камере у ворот ещё нужно питание, с оптикой продумай его отдельно.' },
  { id: 's-tester-cross', lvl: 1, topic: 'Кабели', say: 'Проверяешь самодельный кабель. Тестер показывает: 1-3, 2-6, 3-1, 6-2, остальные прямо. На одной вилке первой идёт бело-зелёная жила, на другой бело-оранжевая. Что у тебя в руках?',
    a: ['Кроссовый: на концах T568A и T568B', 'Брак: жилы перепутаны, вилку пора обжимать заново', 'Консольный кабель: у него тоже разные концы', 'Прямой кабель: цвета не важны, контакты совпадают'],
    no: ['Перестановка ровно та, что нужна: пары передачи и приёма меняются местами. Случайная ошибка выглядит иначе.', 'У консольного rollover порядок зеркальный: 1-8, 2-7, 3-6 и так далее.', 'У прямого 1 приходит на 1, 2 на 2. Здесь 1 приходит на 3.'],
    why: 'T568A начинается с бело-зелёной жилы, T568B с бело-оранжевой. Одинаковые вилки дают прямой кабель, разные кроссовый. Подпиши его: такой кабель в пачке обычных потом ищут часами.' },
  { id: 's-dallas-austin', lvl: 1, topic: 'LAN и WAN', say: 'У компании офис в Далласе и новый склад в Остине, около 300 км. Директор Рейчел спрашивает: «Нам нужен общий сервер. Купим кабель и протянем?» Что предложишь?',
    a: ['Арендовать канал или пустить VPN поверх интернета', 'Протянуть одномод, модули LX держат любое расстояние', 'Поставить цепочку коммутаторов через каждые 100 м', 'Объединить их одним VLAN, канал не нужен'],
    no: ['LX рассчитан на 10 км, а землю под кабель между городами компания не получит.', 'Это три тысячи коммутаторов на чужой земле.', 'VLAN делит сеть, но физического канала не заменяет. Между городами его всё равно надо арендовать.'],
    why: 'LAN это твоё здание или территория: кабели свои. WAN связывает далёкие площадки по чужой инфраструктуре: MPLS, выделенный Ethernet, интернет с VPN.' },
  { id: 's-role-l2', lvl: 1, topic: 'Роли устройств', say: 'В маленьком офисе один коммутатор L2. Сегодня на нём появились VLAN 10 для сотрудников и VLAN 20 для принтеров. С тех пор никто не печатает, хотя линки горят. Чего не хватает?',
    a: ['Роутера или коммутатора L3 между этими VLAN', 'Второго коммутатора: на каждый VLAN нужен свой', 'Кроссового кабеля от компьютеров к принтерам', 'Точки доступа, которая объединит обе сети'],
    no: ['Один коммутатор держит много VLAN, для этого их и придумали.', 'Линки горят, кабели годятся. Трафик останавливает граница VLAN.', 'Точка доступа заводит Wi-Fi в VLAN, но между подсетями не маршрутизирует.'],
    why: 'Коммутатор L2 пересылает кадры только внутри VLAN. Из одной подсети в другую переводит устройство третьего уровня, и его адреса становятся шлюзами.' },
  { id: 's-role-ngfw', lvl: 1, topic: 'Роли устройств', say: 'Директор клиники просит: «Чтобы в соцсети с рабочих компьютеров не ходили, а вирусы и атаки из интернета отсекались на входе». Роутер там обычный. Что предложишь поставить?',
    a: ['Межсетевой экран нового поколения, NGFW', 'Коммутатор L3 со списками доступа по портам', 'Контроллер Wi-Fi и новые точки доступа', 'Второй роутер с NAT, он спрячет сеть от атак'],
    no: ['ACL видит адреса и порты. Соцсеть и банк для него одинаковы: TCP 443.', 'Контроллер управляет точками доступа, проводные компьютеры и угрозы из интернета мимо него.', 'NAT прячет адреса, но содержимое не проверяет: заражённый файл сотрудник скачает и через два NAT.'],
    why: 'NGFW узнаёт приложения, фильтрует сайты по категориям и содержит IPS, который ищет признаки атак. Обычный роутер решает, куда отправить пакет.' },
  { id: 's-fiber-eye', lvl: 1, topic: 'Оптика', say: 'Оптический линк не поднялся. Стажёр Ноа вынул разъём из модуля и подносит к глазу: «Сейчас посмотрю, идёт ли свет». Что скажешь?',
    a: ['Не смотри: лазер невидим, мощность покажет прибор', 'Смотри, но быстро: одну секунду глаз выдержит', 'Смотри: если красного света нет, модуль сгорел', 'Смотри через камеру телефона, она покажет любой лазер'],
    no: ['Проверять глазом нельзя вообще. Боли ты не почувствуешь, а сетчатка может пострадать.', 'Волны 850, 1310 и 1550 нм почти или совсем не видны. Темнота ничего не говорит о модуле.', 'Камера иногда ловит 850 нм, а 1310 и 1550 обычно нет. Вывод будет ложным.'],
    why: 'Мощность смотрят командой show interfaces transceiver, если модуль умеет её сообщать, или измерителем. Свободные разъёмы закрывают колпачками: это и глаза, и чистота.' },
  { id: 's-poe-laptop', lvl: 1, topic: 'PoE', say: 'Бухгалтер Сара увидела наклейку PoE на коммутаторе и боится включать ноутбук: «Там же 48 вольт, он сгорит». Порт в режиме power inline auto. Что ответишь?',
    a: ['Можно включать: сначала порт проверяет, нужно ли питание', 'Можно, но сначала введи на порту power inline never', 'Нельзя: для ноутбуков нужен отдельный коммутатор без PoE', 'Можно: напряжение идёт по жилам, где нет данных'],
    no: ['Работать будет, но это лишнее. И телефон в этот порт потом не включишь.', 'Обычные компьютеры годами работают в портах PoE.', 'PoE может идти и по парам с данными. Ноутбук защищает проверка перед подачей питания.'],
    why: 'Порт сначала подаёт слабое напряжение и ищет у устройства особое сопротивление, около 25 кОм. Не нашёл, значит, питания не будет. Опасны только самодельные инжекторы без такой проверки.' },
  { id: 's-bcast-24', lvl: 1, topic: 'Адресация', say: 'Монтажник ставит камере адрес 10.2.7.255 с маской 255.255.255.0. Камера не принимает его и пишет «неверный адрес». Адрес никем не занят, это проверили. Что делаешь?',
    a: ['Дам другой адрес: последний в сети /24 узлам не выдают', 'Поставлю маску 255.255.255.255, тогда адрес подойдёт любой', 'Обновлю прошивку: камера не знает адресов больше 254', 'Сначала исключу 10.2.7.255 из DHCP, тогда камера его примет'],
    no: ['С такой маской камера останется в сети одна и не найдёт ни шлюза, ни сервера.', 'Дело в маске. В сети побольше, например /23, тот же октет 255 может быть обычным адресом.', 'DHCP здесь ни при чём: он и так не раздаёт этот адрес.'],
    why: 'В 10.2.7.0/24 адрес .0 обозначает саму сеть, а .255 широковещательный: пакет на него получают все. Узлам остаются .1-.254.' },
  { id: 's-size-70', lvl: 1, topic: 'Адресация', say: 'В отделе 40 телефонов, до конца года обещают ещё 30. Под телефоны нужна отдельная подсеть, адреса надо беречь. Какую маску возьмёшь?',
    a: ['/25, 126 адресов для узлов', '/26, 62 адреса для узлов', '/27, 30 адресов для узлов', '/22, 1022 адреса для узлов'],
    no: ['Сегодня хватит, а через полгода придётся менять маску у всех телефонов.', 'Не хватит даже на те 40, что уже есть.', 'Влезет, но больше 900 адресов будут лежать без дела.'],
    why: 'Нужно 70 адресов и ещё один роутеру. Ближайшая степень двойки 128, это 7 бит под узлы: 32 - 7 = 25. Считают по тому, что будет, а не по тому, что есть.' },
  { id: 's-rfc1918', lvl: 1, topic: 'Адресация', say: 'Открывается филиал, нужна внутренняя сеть. Подрядчик прислал четыре варианта и пишет: «Любая подойдёт, внутри же можно что угодно». Какую возьмёшь?',
    a: ['172.20.10.0/24', '172.32.10.0/24', '192.169.10.0/24', '11.20.10.0/24'],
    no: ['Частный диапазон кончается на 172.31.255.255. Это уже чьи-то адреса в интернете.', 'Частная только 192.168. Соседняя 192.169 публичная.', 'Частная вся десятка, а 11.0.0.0/8 публичная.'],
    why: 'Частные диапазоны: 10.0.0.0/8, 172.16.0.0/12 (от 172.16 до 172.31) и 192.168.0.0/16. Если взять чужую публичную сеть, сайты с этими адресами из филиала не откроются.' },
  { id: 's-gw-outside', lvl: 1, topic: 'Адресация', say: 'Терминал на складе: 172.16.4.70, маска 255.255.255.224, шлюз 172.16.4.1. Соседний терминал .75 отвечает, всё остальное нет. Маска по плану верная. Что проверишь первым?',
    a: ['Шлюз: он должен лежать в той же подсети, между .65 и .94', 'DNS: без него терминал не найдёт ничего за пределами склада', 'Кабель: соседи рядом, а до роутера сигнал уже не доходит', 'ACL на роутере: он пропускает только соседей по складу'],
    no: ['Имена тут ни при чём: пакеты не выходят из подсети и по адресу.', 'До соседа пакет идёт по тому же кабелю через тот же коммутатор.', 'Трафик соседей через роутер не идёт, а до роутера терминал и не добирается.'],
    why: 'Маска .224 даёт шаг 32, терминал сидит в блоке 64-95. Шлюз .1 из блока 0-31, терминал не может спросить его MAC у себя в сети. Скорее всего, верный шлюз .65.' },
  { id: 's-link-30', lvl: 1, topic: 'Адресация', say: 'Между роутерами восемь отдельных линий, под них выделили 10.9.9.0/27. На каждой линии ровно два адреса, по одному с конца. Какая маска подойдёт всем восьми?',
    a: ['255.255.255.252', '255.255.255.248', '255.255.255.240', '255.255.255.224'],
    no: ['В /27 поместятся только четыре такие сети.', 'Это сети по 16 адресов, их поместится две.', 'Это весь блок целиком, его хватит на одну линию.'],
    why: 'Маска /30 даёт 4 адреса: сеть, два узла, широковещательный. 32 / 4 = 8 линий. На роутерах Cisco годится и /31: там оба адреса рабочие, и блока хватило бы на 16 линий.' },
  // ---------- уровень 2 ----------
  { id: 's-merge-extra', lvl: 2, topic: 'Конфигурация', say: 'Коллега Итан случайно добавил на SW1 лишние VLAN и порты. Он сделал copy tftp: running-config со вчерашней копии, ошибок нет, а лишние строки остались. Почему?',
    a: ['Копия влилась в текущую, лишнего она не удаляет', 'Нужен был write memory, без него копия не действует', 'Файл с TFTP сначала попадает в startup-config', 'TFTP потерял часть файла, копию надо загрузить ещё раз'],
    no: ['Строки из копии действуют сразу. write memory только сохранит эту смесь.', 'Он попадает туда, куда указано в команде, здесь в running-config.', 'TFTP подтверждает каждый блок и сообщил бы об ошибке. Повтор даст то же самое.'],
    why: 'Копирование в running-config работает так, будто строки файла набрали руками: новое добавится, совпавшее заменится, лишнее останется. Точную замену даёт configure replace, а ещё можно положить копию в startup-config и перезагрузить.' },
  { id: 's-pair-100', lvl: 2, topic: 'Кабели', say: 'Дизайнер Ора качает макеты с сервера на 11 МБ/с, коллега за соседним столом на 110. Компьютеры и порты одинаковые, гигабитные, везде auto. У Оры линк поднялся на 100 Мбит/с. С чего начнёшь?',
    a: ['Поменяю патч-корд: похоже, целы не все четыре пары', 'Поставлю speed 1000, порт просто ошибся при выборе', 'Поставлю duplex full, порт застрял в полудуплексе', 'Уберу auto-MDIX, он мешает портам договориться'],
    no: ['Гигабиту нужны все четыре пары. На плохом кабеле с speed 1000 линк, скорее всего, совсем упадёт.', 'Два конца с auto выбирают full. И 11 МБ/с это как раз честные 100 Мбит/с.', 'auto-MDIX переставляет пары для приёма и передачи, скорость он не снижает.'],
    why: '100BASE-TX хватает двух пар, 1000BASE-T нужны все четыре. Если повреждён один контакт, концы часто поднимаются на 100, и линк выглядит здоровым.' },
  { id: 's-old-router-sw', lvl: 2, topic: 'Кабели', say: 'В лаборатории старое железо без auto-MDIX. Надо соединить роутер с коммутатором, а потом этот коммутатор со вторым таким же. Какие кабели возьмёшь?',
    a: ['К роутеру прямой, между коммутаторами кроссовый', 'К роутеру кроссовый, между коммутаторами прямой', 'Оба кроссовые: это всё сетевые устройства, а не ПК', 'Оба прямые: кроссовый нужен только между двумя ПК'],
    no: ['Наоборот: роутер передаёт на контактах 1 и 2, коммутатор на них слушает.', 'Роутер и ПК в этом смысле одинаковы: передают на 1 и 2. К коммутатору им нужен прямой.', 'Коммутаторы оба слушают на 1 и 2, без кроссового они друг друга не услышат.'],
    why: 'Устройства одной группы соединяют кроссовым, разных прямым. Группы: роутер, ПК, сервер с одной стороны, коммутатор и хаб с другой. На новом железе auto-MDIX сам переставит пары.' },
  { id: 's-elevator', lvl: 2, topic: 'Кабели', say: 'Линк в мастерскую теряет пакеты только днём, когда работают станки. Длина 60 м, медный кабель лежит в одном лотке с силовым. На порту растут CRC. Что исправит причину?',
    a: ['Проложить оптику или увести медь от силового кабеля', 'Поставить коммутатор посередине, чтобы усилить сигнал', 'Поставить на обоих концах speed 100 и duplex full', 'Очистить счётчики и сменить порт на коммутаторе'],
    no: ['60 м для меди в норме, усиливать нечего. Помеха попадёт и в более короткий кусок.', 'Ошибок может стать меньше, но кабель останется рядом с силовым, а скорость упадёт вдесятеро.', 'Порт исправен: ночью ошибок нет. Счётчики начнут расти снова.'],
    why: 'Силовые линии и моторы наводят помеху в меди, и кадры приходят с неверной контрольной суммой. По оптике идёт свет, электрические помехи ей не страшны.' },
  { id: 's-sfp-4km', lvl: 2, topic: 'Оптика', say: 'Между двумя цехами 4 км, нужен 1 Гбит/с по новой оптике. Менеджер Джейк прислал четыре варианта закупки. Какой берём?',
    a: ['Одномод OS2 и модули 1000BASE-LX на концах', 'Многомод OM3 и модули 1000BASE-SX на концах', 'Многомод OM3 и модули 1000BASE-LX: LX держит 10 км', 'Одномод OS2 и модули 1000BASE-SX: они дешевле'],
    no: ['SX по многомоду работает на сотни метров. До 4 км ему далеко.', '10 км у LX только по одномоду. По многомоду Cisco обещает не больше 550 м.', 'SX светит на 850 нм и рассчитан на толстую сердцевину. В одномод почти весь свет не попадёт.'],
    why: 'Считай тройкой: расстояние, волокно, модуль. До нескольких сотен метров SX и многомод, до 10 км LX и одномод. Дальше EX (40 км) и ZX (около 70 км).' },
  { id: 's-tx-tx', lvl: 2, topic: 'Оптика', say: 'Подрядчик сдаёт новую линию между складами: «Каждое волокно проверил рефлектометром, обрывов нет». Линка нет. Модули одинаковые, порты включены, на каждом конце Tx около -6 dBm, а Rx -40. Что сделаешь первым?',
    a: ['Поменяю местами два волокна на одном конце', 'Заменю оба модуля: они не передают свет', 'Поменяю местами волокна на обоих концах сразу', 'Поставлю аттенюаторы: приёмники перегружены'],
    no: ['Tx -6 dBm значит, что оба светят нормально. Свет не доходит до приёмников.', 'Два переворота отменяют друг друга, и TX снова попадёт в TX.', 'Перегрузка это слишком высокий Rx, около 0 dBm. А -40 это темнота.'],
    why: 'TX одного конца должен приходить в RX другого. Темно сразу на обоих приёмниках, а волокна целы: значит, они приходят не в те гнёзда. Не помогло, проверь патч-корды по пути.' },
  { id: 's-sfp-mix', lvl: 2, topic: 'Оптика', say: 'Линк между этажами, 80 м многомода, работал три года. Ночью на SW2 сгорел модуль, на нём было написано 850 nm. Тайлер взял из ящика новый, с надписью 1310 nm, волокна вернул на место. Линка нет. Что делать?',
    a: ['Поставить на SW2 тоже 1000BASE-SX на 850 нм', 'Поставить на оба конца кроссовый патч-корд', 'Прописать на SW1 и SW2 одинаковую длину волны', 'Задать на обоих портах speed 1000 и duplex full'],
    no: ['Кроссовый бывает у меди. У оптики перекрещены волокна, и их Тайлер вернул как было.', 'У обычного модуля волна задана лазером, командой её не сменить.', 'Настройки не помогут: приёмник SX не рассчитан на 1310 нм, а приёмник LX на 850.'],
    why: 'Концы линка должны работать на одной волне. Для 80 м многомода берут пару SX на 850 нм. Исключение: модули BX, они нарочно продаются парой с разными волнами для одного волокна.' },
  { id: 's-poe-sum', lvl: 2, topic: 'PoE', say: 'Ави выбирает коммутатор: 24 порта, бюджет PoE 370 Вт. Подключить надо 10 точек доступа по 30 Вт и 8 телефонов, по 15,4 Вт на порт. Хватит?',
    a: ['Нет: нужно 423 Вт, части устройств питания не достанется', 'Да: занято 18 портов из 24, запас ещё есть', 'Да: коммутатор поделит 370 Вт поровну между всеми', 'Нет: точки и телефоны нельзя питать от одного коммутатора'],
    no: ['Порты и ватты считают отдельно. Портов хватает, мощности нет.', 'Поровну он не делит. Устройство либо получает своё, либо порт уходит в power-deny.', 'Можно: каждый порт договаривается о мощности сам.'],
    why: '10 по 30 это 300 Вт, 8 по 15,4 это 123,2 Вт, вместе 423,2. Телефонам часто нужно меньше: по классу 2 резервируется 7 Вт, и тогда выходит 356 Вт. Поэтому смотри класс устройства в документации и оставляй запас.' },
  { id: 's-poe-at', lvl: 2, topic: 'PoE', say: 'Новая точка доступа по документации потребляет до 25 Вт. Коммутатор старый, только 802.3af. Точка включается, но пишет о нехватке питания и гасит часть радио. Что правильно сделать?',
    a: ['Дать ей 802.3at: другой коммутатор или инжектор', 'Включить power inline static, это добавит ватт', 'Включить точку сразу в два порта 802.3af', 'Заменить кабель на Cat 6A, потери станут меньше'],
    no: ['static только резервирует мощность заранее. Больше 15,4 Вт порт 802.3af не даст.', 'Обычная точка берёт питание с одного порта, второй ей ничего не добавит.', 'Потери чуть снизятся, но потолок порта останется тем же.'],
    why: '802.3af даёт 15,4 Вт на порту и 12,95 Вт устройству на конце кабеля. 802.3at (PoE+) даёт 30 и 25,5. 802.3bt доходит до 60 и 90 Вт на порту.' },
  { id: 's-isp-full', lvl: 2, topic: 'Порты', say: 'В цех привезли станок. Наладчик говорит: «Сеть в нём прибита на 100/full, менять нельзя, слетит гарантия». На порту SW1 стоит auto. Линк есть, но чертежи грузятся вечность, растут late collision. Почему?',
    a: ['На auto не ответили, порт выбрал 100/half', 'Твой порт поднялся на 1000, а станок на 100', 'Кабель до станка длиннее 100 м, сигнал слаб', 'Нужен кроссовый кабель, у станка нет auto'],
    no: ['При разной скорости линка бы не было. Скорость порт узнаёт по самому сигналу.', 'Слишком длинный кабель тоже бывает причиной late collision, но здесь дуплекс уже разный.', 'Линк есть, значит, пары стоят верно.'],
    why: 'Без согласования порт на 10 и 100 Мбит/с узнаёт скорость, но не дуплекс, и по правилу берёт half. Поставь у себя speed 100 и duplex full: обе стороны вручную или обе auto.' },
  { id: 's-crc-clean', lvl: 2, topic: 'Порты', say: 'На порту SW1 full-duplex, 1000 Мбит/с, коллизий ноль, а CRC растёт каждую минуту. На другом конце тоже full. Что делаешь?',
    a: ['Меняю кабель, не помогло: порт или модуль', 'Ставлю half-duplex, чтобы кадры не сталкивались', 'Увеличиваю MTU, кадры не помещаются в порт', 'Ищу петлю: лишние кадры портят друг друга'],
    no: ['Коллизий и так ноль. half на одной стороне только создаст новую проблему.', 'Слишком большие кадры считаются как giants, у CRC другая причина.', 'Петля даёт шторм и скачущие MAC, но контрольную сумму не портит.'],
    why: 'CRC значит, что кадр испортился по дороге. При верном дуплексе виновата физика: кабель, вилка, помехи, модуль, порт. Начинай с самого дешёвого и меняй по одному.' },
  { id: 's-23-255', lvl: 2, topic: 'Адресация', say: 'Ноутбук получил от DHCP адрес 10.4.0.255. Коллега пишет: «Это широковещательный, сервер сломан, перезагружаю». Сеть 10.4.0.0/23, у ноутбука всё работает. Что ответишь?',
    a: ['Не трогай: в /23 это обычный адрес, последний здесь 10.4.1.255', 'Перезагружай: адрес на .255 никогда нельзя выдавать узлам сети', 'Поменяй маску ноутбуку на /24, тогда адрес станет правильным', 'Пусть работает, но весь широковещательный трафик пойдёт на него'],
    no: ['Правило про .255 верно только для /24 и мельче. Здесь граница в другом месте.', 'Как раз в /24 он и станет широковещательным, и ноутбук отвалится.', 'Широковещательный кадр уходит на MAC ff:ff:ff:ff:ff:ff, адрес ноутбука ни при чём.'],
    why: 'Сеть /23 тянется от 10.4.0.0 до 10.4.1.255. Узлам не дают только эти два адреса, а 10.4.0.255 и 10.4.1.0 обычные. Иногда их всё же исключают: старые устройства ошибаются так же, как коллега.' },
  { id: 's-vlsm-order', lvl: 2, topic: 'Адресация', say: 'Блок 10.8.3.0/24 делят на 100, 50 и 20 устройств. Стажёр начал с маленькой: 10.8.3.0/27. Потом вписал 10.8.3.33 255.255.255.128 для ста устройств, и роутер ругается на пересечение. Как поступишь?',
    a: ['Начну с большой: /25 с .0, /26 с .128, /27 с .192', 'Сдвину большую на .64: там уже нет занятых адресов', 'Возьму три /26: все поровну и ничего не пересекается', 'Впишу большую вторым адресом с secondary, так можно'],
    no: ['Сеть /25 начинается только с .0 или .128. Адрес .65 с такой маской всё равно попадёт в 0-127.', 'В /26 только 62 узла, сто устройств не влезут.', 'Пересечение от этого не исчезнет: secondary проверяют так же.'],
    why: 'Подсеть начинается с адреса, кратного её размеру. Если класть от большей к меньшей, куски ложатся без дыр: 0-127, 128-191, 192-223, и остаются 224-255.' },
  { id: 's-wild-26', lvl: 2, topic: 'ACL', say: 'В стандартный ACL надо добавить одну подсеть: 10.6.3.64, маска 255.255.255.192. Какую строку впишешь?',
    a: ['permit 10.6.3.64 0.0.0.63', 'permit 10.6.3.64 255.255.255.192', 'permit 10.6.3.64 0.0.0.192', 'permit 10.6.3.0 0.0.0.63'],
    no: ['IOS строку примет, но прочтёт как wildcard. Совпадут адреса любой сети, у которых последний октет 0, 64, 128 или 192.', 'Совпадут только четыре адреса: .0, .64, .128 и .192.', 'Размер верный, но это соседний блок, .0-.63.'],
    why: 'Wildcard обратен маске: 255 минус каждый октет, 255 - 192 = 63. Ноль значит «бит должен совпасть», единица значит «любой». Для блока из 64 адресов хвост всегда 63.' },
  { id: 's-vpn-home', lvl: 2, topic: 'Адресация', say: 'Сервер в офисе: 192.168.1.20. Бухгалтер включает VPN дома, он поднимается, а сервер не открывается. Из кафе с того же ноутбука всё работает. Домашний роутер раздаёт 192.168.1.x. Что делать?',
    a: ['Сменить дома сеть, например на 192.168.77.0/24', 'Открыть на домашнем роутере порты для файлового сервера', 'Переустановить VPN-клиент: туннель поднимается не до конца', 'Вписать ноутбуку дома статический адрес 192.168.1.20'],
    no: ['Проброс портов нужен для входящих соединений, а тут пакет вообще не уходит из квартиры.', 'Из кафе туннель работает целиком, клиент исправен.', 'Тогда ноутбук будет искать сервер в самом себе.'],
    why: 'Дома и в офисе одна и та же 192.168.1.0/24. Ноутбук считает сервер соседом по квартире и ищет его в домашнем Wi-Fi. Надолго это лечат сменой адресов в офисе: 192.168.0.x и 192.168.1.x там лучше не брать вовсе.' },
  { id: 's-route-add', lvl: 2, topic: 'Маршрутизация', say: 'На сервере Linux не было дороги в 10.8.0.0/16. Команда ip route add всё починила, ping идёт. В воскресенье сервер перезагрузят после обновлений. Сетью там управляет NetworkManager. Что сделаешь до воскресенья?',
    a: ['Впишу маршрут в соединение: nmcli con mod, поле +ipv4.routes', 'Ничего: ping идёт, а значит, маршрут уже записан в систему', 'Выполню на сервере write memory, чтобы таблица пережила сбой', 'Впишу 10.8.0.0/16 и адрес шлюза отдельной строкой в /etc/hosts'],
    no: ['ip route add меняет только таблицу в памяти ядра. После перезагрузки её соберут заново из настроек.', 'Это команда Cisco IOS, в Linux её нет.', 'В /etc/hosts лежат имена и адреса, к маршрутам файл отношения не имеет.'],
    why: 'После nmcli con mod нужен nmcli con up, чтобы настройка применилась. Потом проверь ip route: у маршрута из настроек стоит proto static, у добавленного руками его нет.' },
  { id: 's-dhcp-static', lvl: 2, topic: 'DHCP', say: 'Принтеру вручную вписан 10.1.1.120, а роутер раздаёт .100-.200. На ночь принтер выключают. Раз в пару недель утром у кого-то «конфликт адресов», и печать пропадает. Как закрыть вопрос насовсем?',
    a: ['Уберу адрес из раздачи: ip dhcp excluded-address 10.1.1.120', 'Сокращу срок аренды до часа, чтобы адреса освобождались чаще', 'Выполню clear ip dhcp binding * и перезагружу принтер утром', 'Впишу пострадавшему ноутбуку вручную другой свободный адрес'],
    no: ['Адрес .120 по-прежнему будет в раздаче, и попадать на него станут даже чаще.', 'Поможет на сегодня. Через пару недель всё повторится.', 'Завтра .120 достанется другому, а у ноутбука появится ручной адрес, о котором все забудут.'],
    why: 'Перед выдачей роутер пингует адрес, но выключенный принтер молчит, и .120 уходит ноутбуку. Ручные адреса держат вне раздачи. Другой путь: закрепить адрес за MAC принтера в самом DHCP.' },
  { id: 's-overlap-ios', lvl: 2, topic: 'Адресация', say: 'На Gi0/0 стоит 10.3.0.1 255.255.255.0, там работает офис. На Gi0/1 ты вводишь 10.3.0.129 255.255.255.128, IOS отвечает: % 10.3.0.128 overlaps with GigabitEthernet0/0. Что дальше?',
    a: ['Возьму свободную сеть, например 10.3.1.0/25', 'Введу no shutdown на Gi0/1, и адрес применится', 'Уберу адрес с Gi0/0, введу новый и верну прежний', 'Поставлю на Gi0/1 ту же маску, что и на Gi0/0'],
    no: ['Адрес не принят вовсе, поднимать на порту нечего.', 'Офис останется без сети, а прежний адрес IOS уже не примет, по той же причине.', 'Тогда сети совпадут целиком, и ошибка будет та же.'],
    why: 'Каждая сеть за роутером живёт на одном интерфейсе, иначе непонятно, куда слать пакет. 10.3.0.0/24 уже включает .128-.255. Если нужен именно этот кусок, сначала сужают маску офиса до /25 и проверяют, кто сидит выше .127.' },
  // ---------- уровень 3 ----------
  { id: 's-merge-shut', lvl: 3, topic: 'Конфигурация', say: 'Роутер сгорел. На новый такой же загружена копия: copy tftp: running-config. Адреса на месте, а все порты administratively down. В копии слова shutdown нет. В чём дело?',
    a: ['Там уже стоял shutdown, копия его не снимает', 'Копия легла в startup-config, нужна перезагрузка', 'Порты нового роутера ждут write memory', 'На новом роутере другие MAC, порты закрыла защита'],
    no: ['Адреса уже видны на портах, значит, копия в running-config.', 'Команды работают сразу, запись в NVRAM на порты не влияет.', 'Port security бывает на коммутаторе и дала бы err-disabled.'],
    why: 'На новом роутере порты выключены по умолчанию. Включённый порт в конфигурации никак не помечен: no shutdown там не показывается. Поэтому после вливания копии пройди по нужным портам с no shutdown.' },
  { id: 's-reload-in', lvl: 3, topic: 'Конфигурация', say: 'Ночью тебе надо по SSH поменять ACL на роутере филиала. До филиала три часа езды, на месте никого. Как подстраховаться от того, что отрежешь себя?',
    a: ['Сохранить рабочее, ввести reload in 15, потом менять', 'Ввести write memory сразу после каждой новой строки', 'Открыть два окна SSH, старое точно не закроется', 'Начать с копии на TFTP: из неё роутер восстановится сам'],
    no: ['Так ошибка переживёт и перезагрузку.', 'ACL на порту проверяет каждый пакет, и старая сессия тоже оборвётся.', 'Копия полезна, но сам роутер за ней не пойдёт.'],
    why: 'Если связь пропала, через 15 минут роутер перезагрузится и прочитает старый startup-config. Если всё хорошо, введи reload cancel и только потом сохраняй.' },
  { id: 's-mdix-fixed', lvl: 3, topic: 'Кабели', say: 'Два старых Catalyst соединены прямым кабелем и работали. После speed 100 и duplex full на обоих концах линк упал. Настройки совпадают. Что случилось?',
    a: ['Без auto нет и auto-MDIX, теперь нужен кроссовый', 'Порты ушли в err-disabled из-за ручного дуплекса', 'Такая длина годится для 1000, но не для 100 Мбит/с', 'Прямой кабель не умеет full, только half-duplex'],
    no: ['Ручной дуплекс ничего не выключает. Порт был бы notconnect.', 'Предел у обоих 100 м, и 100 Мбит/с к кабелю менее требователен.', 'Дуплекс задают порты. Прямой кабель несёт full и half одинаково.'],
    why: 'Между коммутаторами нужен кроссовый, и раньше его заменял auto-MDIX. Документация Catalyst требует для него speed auto и duplex auto. Верни auto на обоих концах или поставь кроссовый кабель.' },
  { id: 's-zx-short', lvl: 3, topic: 'Оптика', say: 'На складе остались два модуля 1000BASE-ZX на 70 км. Тайлер поставил их на одномод длиной 300 м: «Дальнобойные, запас не помешает». Линк моргает, Rx около +1 dBm. Что скажешь?',
    a: ['Света слишком много: нужен LX или аттенюатор', 'Света мало: надо почистить разъёмы и усилить', 'Модули верные, для ZX нужен многомод', 'Мощность в норме, виноваты настройки дуплекса'],
    no: ['Плюс 1 dBm это много. Мало было бы около -25.', 'ZX сделан именно для одномода.', 'Для приёмника ZX верхняя граница -3 dBm, здесь она превышена.'],
    why: 'Мощный передатчик на коротком волокне перегружает приёмник и может его испортить. Cisco для ZX с потерями в линии меньше 8 дБ требует аттенюатор на 10 дБ. На 300 м одномода дешевле и проще пара LX.' },
  { id: 's-tdr-day', lvl: 3, topic: 'Кабели', say: 'Полдень, на порту телефона с PoE растут CRC. Стажёр хочет прямо сейчас запустить test cable-diagnostics tdr на этом порту: «Это же просто проверка». Сотрудник говорит с клиентом. Что ответишь?',
    a: ['Подождём: тест может оборвать этот разговор', 'Запускай: это команда show, на порт она не влияет', 'Не поможет: TDR проверяет только оптику', 'Сначала поставь на порту shutdown, тест требует'],
    no: ['Это команда test. Она посылает в пары импульсы, и на части моделей порт падает.', 'Наоборот, TDR для меди. Для оптики смотрят мощность и берут рефлектометр OTDR.', 'shutdown оборвёт разговор ещё надёжнее, а тесту он не нужен.'],
    why: 'TDR по отражению импульса показывает, какая пара повреждена и на каком метре. Запускай его, когда порт можно потерять на несколько секунд, а телефон на время перегрузки.' },
  { id: 's-rx-margin', lvl: 3, topic: 'Оптика', say: 'Линк LX работает, но раз в день теряет пакеты. Rx -19,5 dBm, чувствительность приёмника -20. Год назад в журнале было -9. Что это значит и что делать?',
    a: ['Запаса почти нет: проверить грязь и изгибы', 'Всё в норме: -19,5 лучше, чем -20, линк же есть', 'Приёмник перегружен: поставить аттенюатор 10 дБ', 'Модуль стареет: поднять мощность командой в IOS'],
    no: ['До порога полдецибела. Чуть теплее, чуть сильнее изгиб, и пошли ошибки.', 'Минус 19,5 это слабый свет. Аттенюатор погасит линк совсем.', 'У обычного SFP мощность командой не меняется.'],
    why: 'Потеряно больше 10 дБ, а волокно такое с годами не набирает: виноваты грязь, изгиб или плохая сварка. Сначала сравни Tx на другом конце: если он прежний, дело в линии. Полезно записывать мощность, когда линк здоров.' },
  { id: 's-summary-22', lvl: 3, topic: 'Маршрутизация', say: 'За роутером склада четыре сети: 10.5.12.0/24, 10.5.13.0/24, 10.5.14.0/24 и 10.5.15.0/24. Нужен один статический маршрут на все четыре и ни на что больше. Next hop 10.0.0.2. Что введёшь?',
    a: ['ip route 10.5.12.0 255.255.252.0 10.0.0.2', 'ip route 10.5.8.0 255.255.248.0 10.0.0.2', 'ip route 10.5.12.0 255.255.255.0 10.0.0.2', 'ip route 10.5.12.0 0.0.3.255 10.0.0.2'],
    no: ['Это сети с 10.5.8 по 10.5.15, четыре из них лишние.', 'Так дорога есть только к первой из четырёх.', 'В маршруте пишут маску, а wildcard нужен в ACL и OSPF. IOS эту строку не примет.'],
    why: 'Четыре /24 подряд, и первая кратна четырём: 12 / 4 = 3 без остатка. Значит, складываются в одну /22, маска 255.255.252.0. С 10.5.13.0 по 10.5.16.0 так бы не вышло.' },
  { id: 's-grow-23', lvl: 3, topic: 'Адресация', say: 'В 10.7.5.0/24 кончились адреса. Ты расширяешь её до /23, а IOS отвечает, что 10.7.4.0 пересекается с Vlan40. Там принтеры, 10.7.4.0/24. Сети 10.7.6.0/24 и 10.7.7.0/24 свободны. Как расширить без простоя принтеров?',
    a: ['Перенесу людей в 10.7.6.0/23: он занимает 10.7.6 и 10.7.7', 'Впишу 10.7.5.1 с маской /23 ещё раз, он займёт 10.7.5 и 10.7.6', 'Поменяю маску на /23 только у компьютеров, роутер трогать не буду', 'Поменяю и Vlan40 на /23, тогда маски совпадут и ошибки не будет'],
    no: ['Блок /23 начинается только с чётного числа: с 10.7.5 он не начнётся, это половина 10.7.4.0/23.', 'Новых адресов это не даст, а принтеры компьютеры начнут искать у себя в сети и потеряют.', 'Тогда оба VLAN займут 10.7.4.0/23 целиком, пересечение станет полным.'],
    why: 'Размер /23 это две /24 подряд, и первая чётная. Поэтому под рост сразу оставляют соседнюю чётно-нечётную пару. Перенос почти незаметен: на интерфейс временно вешают второй адрес, меняют пул DHCP и ждут, пока все обновят аренду.' },
  // ---------- уровни, TCP, ARP (1.3) ----------
  { id: 's-wrap-order', lvl: 1, topic: 'Модель OSI', say: 'Стажёр рисует, как запрос браузера превращается в сигнал на проводе. Данные уже есть. Он спрашивает, в каком порядке компьютер добавляет заголовки.',
    a: ['Сначала TCP, потом IP, потом Ethernet', 'Сначала Ethernet, потом IP, потом TCP', 'Сначала IP, потом TCP, потом Ethernet', 'Один общий заголовок со всеми адресами'],
    no: ['Это порядок получателя: он снимает заголовки снаружи внутрь.', 'IP несёт внутри себя сегмент TCP, поэтому TCP должен быть уже готов.', 'Каждый уровень добавляет своё: роутер меняет Ethernet, а TCP внутри не трогает.'],
    why: 'Каждый уровень оборачивает то, что получил сверху: данные в сегмент, сегмент в пакет, пакет в кадр. Это инкапсуляция. Получатель разворачивает в обратном порядке.' },
  { id: 's-start-layer', lvl: 1, topic: 'Модель OSI', say: 'У бухгалтера не открывается банк. Шлюз пингуется, 8.8.8.8 тоже, банк открывается, если вписать в браузер его адрес. Омер уже несёт новый патч-корд. Что скажешь?',
    a: ['Кабель цел, проверим DNS через nslookup', 'Меняй: с плохим кабелем имена теряются первыми', 'Кабель цел, проверим шлюз и маршрут к банку', 'Кабель цел, проверим VLAN на порту бухгалтера'],
    no: ['Кабель не знает, где в кадре имя, а где адрес. Он терял бы всё подряд.', 'По адресу банк открылся, значит, дорога туда и обратно есть.', 'В чужом VLAN не ответил бы и шлюз.'],
    why: 'Пинг до 8.8.8.8 разом проверяет уровни с первого по третий. Страница по адресу проверяет ещё и порт. Остаётся имя, то есть DNS. Чем больше проверяет один тест, тем меньше их нужно.' },
  { id: 's-voice-udp', lvl: 1, topic: 'TCP и UDP', say: 'Директор услышал, что TCP надёжнее UDP, и просит перевести на него звонки: «Чтобы ни одно слово не пропало». Что ответишь?',
    a: ['Не поможет: потерянный звук придёт заново слишком поздно', 'Поможет: TCP доставит всё, а задержки никто не услышит', 'Нельзя: пакеты TCP не проходят через телефонные порты', 'Не поможет: в TCP нет портов, телефоны перепутают звонки'],
    no: ['TCP доставит, но остановит всё после дыры, пока её не закроет. В разговоре это пауза и рывок.', 'Порту коммутатора всё равно, что внутри кадра, TCP или UDP.', 'Порты есть и у TCP, и у UDP.'],
    why: 'Звук нужен сейчас. Пропажу 20 миллисекунд телефон сгладит, а повтор через четверть секунды уже бесполезен. Для звонков чинят потери и задержку: очереди QoS, чистые линии. TCP хорош там, где важен каждый байт: сайты, файлы, SSH.' },
  { id: 's-unknown-mac', lvl: 1, topic: 'Ethernet', say: 'Коммутатор только что включился, таблица MAC пустая. Компьютер из Fa0/1 шлёт кадр компьютеру в Fa0/9, VLAN один. Что коммутатор сделает с этим кадром?',
    a: ['Отправит во все порты этой VLAN, кроме Fa0/1', 'Отбросит, потому что не знает, где получатель', 'Спросит через ARP, у кого этот MAC, и подождёт', 'Отправит роутеру, тот знает все адреса в сети'],
    no: ['Тогда сеть после каждой перезагрузки молчала бы.', 'ARP ищет MAC по IP, и спрашивает компьютер. Коммутатору IP не нужен.', 'Внутри одной сети роутер в пересылке не участвует.'],
    why: 'Это unknown unicast flooding. Заодно коммутатор запомнил отправителя: его MAC за Fa0/1. Когда Fa0/9 ответит, запомнит и его, и следующие кадры пойдут точно по адресу.' },
  { id: 's-two-tabs', lvl: 2, topic: 'TCP и UDP', say: 'Два окна браузера на одном компьютере открыли один и тот же сайт, оба на TCP 443. Стажёр спрашивает, как ответы не путаются: адреса ведь одинаковые, и порт тоже.',
    a: ['У каждого соединения свой порт на стороне компьютера', 'Сервер выдаёт каждому окну отдельный порт вместо 443', 'Браузер различает ответы по MAC-адресу отправителя', 'Второе окно ждёт, пока первое закончит загрузку'],
    no: ['Сервер отвечает всем с 443. Меняется порт клиента.', 'MAC в ответах один, это MAC шлюза.', 'Соединений к одному сайту может быть много сразу.'],
    why: 'Соединение TCP определяют четыре числа: два адреса и два порта. Порт клиента система берёт из свободных, у Windows это 49152-65535. Поэтому в ACL для ответов порт 443 стоит у отправителя, а порт получателя заранее не известен.' },
  { id: 's-trace-stars', lvl: 2, topic: 'ICMP', say: 'Клиент прислал трассировку до своего сайта: на четвёртом шаге звёздочки, дальше ещё три узла с адресами, последний и есть сайт. Он пишет: «Четвёртый роутер сломан, чините». Сайт открывается.',
    a: ['Всё в порядке: роутер просто не отвечает на трассировку', 'Четвёртый роутер теряет пакеты, надо писать его владельцу', 'На четвёртом шаге петля, поэтому адрес и не показали', 'Четвёртый роутер блокирует сайт, нужен другой маршрут'],
    no: ['Если бы терял, дальше были бы сплошные звёздочки.', 'При петле одни и те же адреса повторяются до конца.', 'Блокировка оборвала бы трассировку, а она дошла до сайта.'],
    why: 'Звёздочка значит, что роутер не прислал ICMP Time Exceeded. Многие ограничивают такие ответы или выключают их. Смотри на последний узел: если он ответил, путь цел. Беда выглядит иначе, звёздочки начинаются и уже не кончаются.' },
  { id: 's-ttl-count', lvl: 2, topic: 'IPv4', say: 'Ты пингуешь сервер в другом корпусе, ответы приходят с TTL=61. Сервер на Linux, начальный TTL у него 64. Что говорит это число?',
    a: ['Ответ прошёл через три роутера', 'Ответ был в пути 61 миллисекунду', 'По пути до сервера 61 роутер', 'Ответ прошёл три коммутатора'],
    no: ['Время написано рядом, в поле time.', 'TTL не растёт, а убывает: 61 осталось, 3 потрачено.', 'Коммутатор второго уровня в IP не заглядывает и TTL не меняет.'],
    why: 'Каждый роутер отнимает от TTL единицу: 64 минус 61 равно трём. Windows начинает со 128, Cisco с 255, поэтому начальное значение легко угадать. Если число вдруг изменилось, пакеты пошли другой дорогой.' },
  { id: 's-icmp-off', lvl: 3, topic: 'ICMP', say: 'После аудита на границе запретили весь ICMP. Пинг пропал, это ждали. Но теперь через туннель с филиалом мелкие страницы открываются, а большие файлы виснут в самом начале. Аудитор просит ICMP не возвращать. Что сделаешь?',
    a: ['Разрешу только тип 3, код 4: «пакет велик, делить нельзя»', 'Верну эхо-запросы и ответы: без пинга соединения замирают', 'Подниму на компьютерах TTL, чтобы большие пакеты доходили', 'Переведу файлы на UDP, ему сообщения ICMP не нужны вовсе'],
    no: ['Пинг на передачу файлов не влияет.', 'TTL считает роутеры, с размером он не связан.', 'Большие пакеты UDP упрутся в тот же MTU, только повторять их никто не станет.'],
    why: 'В туннеле MTU меньше 1500. Роутер отбрасывает большой пакет с DF и пишет отправителю, какой размер пройдёт. Фильтр съел это письмо, и отправитель повторяет тот же размер. Ещё один выход: ip tcp adjust-mss на туннеле, тогда TCP сразу договорится о меньших сегментах.' },
  // ---------- коммутация (1.4) ----------
  { id: 's-neighbor-who', lvl: 1, topic: 'CDP и LLDP', say: 'Схемы сети нет, а нужно узнать, какой коммутатор Cisco подключён к порту Gi0/2 и на какой его порт приходит кабель. До серверной с той стороны час езды. С чего начать?',
    a: ['Выполнить show cdp neighbors и найти строку с Gi0/2', 'Выключить Gi0/2 и посмотреть, кто первым пожалуется', 'Выполнить show ip route и найти там адрес соседа', 'Пройти по кабелю: из консоли это никак не узнать'],
    no: ['Узнаешь, но какой ценой. К тому же порт соседа так не увидеть.', 'Там сети, а не соседи по кабелю. Коммутатор второго уровня туда не попадёт.', 'Соседи Cisco сами рассказывают о себе раз в минуту.'],
    why: 'CDP показывает имя соседа, модель и порты с обеих сторон, а с detail ещё и адрес. Если на той стороне не Cisco, для того же есть LLDP: на многих Catalyst его сначала включают командой lldp run.' },
  { id: 's-portfast-dhcp', lvl: 1, topic: 'STP', say: 'Новый компьютер включается быстрее чем за десять секунд и показывает адрес 169.254.x.x. Если через минуту выполнить ipconfig /renew, адрес приходит. У соседей на том же коммутаторе такого нет. Что проверить?',
    a: ['Включён ли на порту компьютера PortFast', 'Не кончились ли у роутера адреса в пуле DHCP', 'Правильный ли DNS выдаёт роутер', 'Не перепутана ли VLAN на этом порту'],
    no: ['Тогда и через минуту адреса не было бы.', 'DNS нужен уже после того, как адрес получен.', 'С чужой VLAN повторный запрос дал бы чужой адрес или ничего.'],
    why: 'Без PortFast порт проходит listening и learning по 15 секунд и всё это время не пропускает данные. Компьютер успевает спросить адрес и сдаться. PortFast включают на портах конечных устройств, а рядом ставят BPDU Guard.' },
  { id: 's-lb-hash', lvl: 2, topic: 'EtherChannel', say: 'Канал собран из двух гигабитных линий. Ночная копия с одного сервера на другой всё равно идёт на скорости одного гигабита, вторая линия почти пустая. Начальник говорит, что канал сломан. Что ответишь?',
    a: ['Канал исправен: один поток всегда идёт по одной линии', 'Нужен режим on: протокол LACP делит скорость между линиями', 'Одна линия запасная, она включится при отказе', 'Надо включить STP, он разложит кадры поровну'],
    no: ['LACP только договаривается о сборке, на скорость он не влияет.', 'В канале работают обе линии сразу, запасной среди них нет.', 'Для STP весь канал один порт, раскладывать кадры он не умеет.'],
    why: 'Коммутатор выбирает линию по адресам в кадре, чтобы кадры одного разговора не обгоняли друг друга. Один поток не разделится никогда. Канал ускоряет много разных разговоров, а для одной копии нужна линия быстрее или копирование в несколько потоков с учётом портов.' },
  { id: 's-vtp-spare', lvl: 2, topic: 'VLAN', say: 'Со склада достали старый коммутатор на замену сгоревшему. Раньше он работал в этой же компании. В сети включён VTP, домен тот же. Ставить надо сегодня. Что сделать до того, как воткнуть кабель?',
    a: ['Проверить show vtp status и обнулить revision', 'Поставить ему режим client, тогда он безопасен', 'Удалить на нём startup-config и перезагрузить', 'Ничего: новый коммутатор всегда берёт базу у сервера'],
    no: ['Клиент с большей revision тоже перезапишет базу всем.', 'База VLAN лежит в отдельном файле vlan.dat, стирание startup-config её не тронет.', 'Он возьмёт базу, только если его номер меньше.'],
    why: 'Побеждает большая revision, и старый коммутатор может стереть VLAN во всей компании. Обнуляют её сменой домена, режимом transparent или удалением flash:vlan.dat с перезагрузкой. Во многих сетях VTP по этой причине держат в transparent или выключают.' },
  { id: 's-rstp-time', lvl: 3, topic: 'STP', say: 'Два ядра и коммутатор этажа стоят треугольником. Когда рвётся рабочая линия, этаж молчит около 30 секунд, хотя запасная линия на месте. Телефонные разговоры при этом обрываются. Железо менять не дают. Что сделаешь?',
    a: ['Переведу все коммутаторы на rapid-pvst', 'Включу PortFast на линиях между коммутаторами', 'Уменьшу приоритет STP на коммутаторе этажа', 'Выключу STP: два ядра и так не дадут петле появиться'],
    no: ['PortFast между коммутаторами открывает порт до проверки, и петля успеет положить сеть.', 'Так корнем станет этаж, а сходимость останется прежней.', 'Петлю даёт как раз треугольник. Без STP сеть ляжет сразу.'],
    why: 'PVST+ после обрыва ждёт listening и learning, по 15 секунд. Rapid PVST+ сразу открывает альтернативный порт, обычно быстрее секунды. Режим меняют везде: сосед со старым STP заставит порт работать по старым таймерам.' },
  // ---------- IPv6 (1.6) ----------
  { id: 's-v6-double', lvl: 1, topic: 'IPv6', say: 'Коллега Гвен прислала адрес новой камеры: 2001:db8::5::20. Консоль его не принимает. Что ответишь?',
    a: ['Два двоеточия можно поставить один раз, пришли адрес целиком', 'Буквы в адресе IPv6 пишут заглавными: 2001:DB8::5::20', 'В адресе должно быть 32 цифры без сокращений, допиши все нули', 'Не хватает маски 255.255.255.0 после адреса, поэтому и ошибка'],
    no: ['Регистр не важен, консоль поймёт оба варианта.', 'Сокращать можно. Нельзя сокращать дважды.', 'У IPv6 длина сети пишется через дробь, /64. Но дело здесь в самом адресе.'],
    why: '«::» заменяет столько нулей, сколько не хватает до восьми групп. Если таких мест два, непонятно, сколько нулей в каждом: адресов подойдёт несколько. Гадать не надо, спроси.' },
  { id: 's-v6-nonat', lvl: 1, topic: 'IPv6', say: 'В офисе вчера включили IPv6. Директор спрашивает: «Раньше снаружи до наших компьютеров было не достучаться. А теперь?»',
    a: ['Теперь можно, если на входе нет фильтра. Проверю, стоит ли он', 'Тоже нельзя: NAT на роутере прячет и адреса IPv6, как раньше', 'Тоже нельзя: адресов так много, что наши компьютеры никто не найдёт', 'Нельзя: ACL для IPv4 на порту провайдера закрывает и IPv6 тоже'],
    no: ['NAT переводит IPv4. У компьютера с IPv6 настоящий адрес, который виден снаружи.', 'Перебором найти трудно, но адрес остаётся в журналах каждого сайта, куда заходил компьютер.', 'Списки раздельные. Для IPv6 нужен свой ipv6 access-list и ipv6 traffic-filter.'],
    why: 'NAT заодно работал как дверь: снаружи внутрь никто не заходил. В IPv6 у каждого свой глобальный адрес, и дверь надо ставить самому: пускать ответы и то, что открыто специально, остальное закрыть.' },
  { id: 's-v6-cut48', lvl: 1, topic: 'IPv6', say: 'Провайдер выдал офису 2001:db8:9::/48. Нужны сети для 12 VLAN, самая большая на 200 устройств. Как поделишь?',
    a: ['Каждой VLAN по /64, номер VLAN в четвёртую группу', 'По числу устройств: самой большой /120, остальным ещё меньше', 'Поровну на 16 частей: каждой VLAN по /52, четыре оставлю про запас', 'Одну /48 на все VLAN сразу, адресов в ней хватит кому угодно'],
    no: ['В такой сети компьютер не составит себе адрес, SLAAC нужен /64.', 'Адресов хватит, но SLAAC в /52 не заработает. На VLAN ставят /64.', 'Роутеру нужна своя сеть за каждым портом, одна на все VLAN не выйдет.'],
    why: 'Привычка считать адреса здесь мешает. Любая сеть с компьютерами это /64, а в /48 их 65 536. Удобно писать номер VLAN прямо в адрес: 2001:db8:9:20::/64 для VLAN 20. Для линии между роутерами можно взять и /127.' },
  { id: 's-v6-slow', lvl: 2, topic: 'IPv6', say: 'Бухгалтерская программа с утра думает 20 секунд перед каждым входом на сервер в облаке, потом работает быстро. В браузере тот же адрес открывается сразу. Вчера провайдер менял оборудование. Что проверишь первым?',
    a: ['Есть ли у имени AAAA и отвечает ли сервер по IPv6', 'Скорость канала: после замены провайдер мог урезать тариф', 'Загрузку сервера: утром в программу входят все одновременно', 'Дуплекс на порту к провайдеру: он часто сбивается при замене'],
    no: ['При узком канале медленно было бы всё время, а не только в начале.', 'Тогда ждал бы и браузер, и пауза менялась бы от нагрузки.', 'Дуплекс даёт потери на каждом большом обмене, а после входа всё быстро.'],
    why: 'Ровная пауза в начале значит, что программа ждёт, пока кто-то не ответит, и берёт запасной путь. Windows на безответный SYN тратит около 21 секунды. Браузер пробует IPv4 почти сразу. Так снаружи выглядит сломанный IPv6 при живом IPv4.' },
  { id: 's-v6-icmp', lvl: 2, topic: 'IPv6', say: 'Новый безопасник Шон просит: «ICMP у нас закрыт, закрой на входе и ICMPv6 целиком». Что ответишь?',
    a: ['Закрою лишнее, но поиск соседей и Packet Too Big оставлю', 'Закрою весь: ICMPv6, как и в IPv4, нужен только для пинга', 'Закрою весь, а соседей роутер найдёт через обычный ARP', 'Ничего не закрою: IPv6 перестаёт работать от любого фильтра'],
    no: ['В ICMPv6 живут поиск соседей, объявления роутеров и сообщения о размере пакета.', 'ARP для IPv6 не существует, его работу делают NS и NA внутри ICMPv6.', 'Фильтр нужен: без NAT компьютеры видны снаружи. Нужно лишь оставить нужные типы.'],
    why: 'Без NS и NA роутер и сосед не найдут MAC друг друга, и IPv6 встанет. Роутеры в IPv6 пакеты не режут, поэтому без Packet Too Big зависают большие загрузки. Что именно пропускать, расписано в RFC 4890.' },
  { id: 's-v6-rogue', lvl: 2, topic: 'IPv6', say: 'В переговорной у всех появился второй шлюз fe80, и часть сайтов не открывается. Нашлась причина: гость воткнул в розетку свой домашний роутер. Как сделать, чтобы это не повторилось?',
    a: ['Включить RA Guard на портах, где сидят люди', 'Включить DHCP snooping, он отсекает чужие роутеры', 'Вписать правильный шлюз на каждом компьютере руками', 'Выключить на своём роутере объявления RA: будет тише'],
    no: ['Он проверяет DHCP для IPv4. Объявления роутеров это ICMPv6, мимо него они проходят.', 'Чужой RA всё равно добавит второй шлюз, а завтра придёт гость с новым ноутбуком.', 'Тогда останется только чужой.'],
    why: 'Компьютер верит любому, кто назвался роутером. RA Guard пропускает такие объявления только с порта, за которым стоит настоящий роутер. Это пара к DHCP snooping: один стережёт IPv6, другой IPv4.' },
  { id: 's-v6-android', lvl: 3, topic: 'IPv6', say: 'В гостевом Wi-Fi адреса IPv6 выдаёт только DHCPv6, сами устройства адрес не составляют. У ноутбуков и iPhone IPv6 есть, у телефонов на Android нет. В чём дело?',
    a: ['Android не берёт адрес по DHCPv6, ему нужен SLAAC', 'В пуле DHCPv6 кончились адреса, и телефонам не досталось', 'На телефонах старая версия Android, IPv6 появился только недавно', 'Телефоны отключают IPv6, когда экран гаснет, чтобы беречь заряд'],
    no: ['В пуле из /64 адреса не кончаются.', 'IPv6 в Android давно, по мобильной сети он часто и есть основной.', 'Спящий телефон может отложить часть работы, но адрес у него остаётся.'],
    why: 'Разработчики Android отказались от выдачи одного адреса по DHCPv6 намеренно. С конца 2025 года телефон умеет попросить у DHCPv6 целый префикс, но такая раздача в гостевых сетях редкость. Для Wi-Fi с чужими телефонами оставляют SLAAC, а DNS кладут прямо в RA. Адреса по DHCPv6 подходят там, где все компьютеры свои.' },
  { id: 's-ospf-newdr', lvl: 2, topic: 'OSPF', say: 'В сегменте пять роутеров, DR сейчас старый R3. Ты ставишь новый мощный R6 с ip ospf priority 200, у остальных 1. Через час смотришь: DR по-прежнему R3, R6 в списке как DROTHER. Начальник спрашивает, что сломано.', a: ['Ничего: роль перейдёт на следующих выборах', 'Приоритет 200 слишком велик, верхняя граница 100', 'У R6 должен быть самый большой router-id', 'На R6 не хватает команды preempt для OSPF'], no: ['Граница 255, и 200 годится.', 'Router-id сравнивают только при равном приоритете.', 'В OSPF такой команды нет, preempt бывает у HSRP.'], why: 'Действующих DR и BDR никто не вытесняет. Чтобы роль перешла сейчас, сбрасывают процесс на DR, потом на BDR: clear ip ospf process, в окно работ. Чтобы не сбрасывать, приоритеты расставляют заранее.' },
  { id: 's-ospf-refbw', lvl: 2, topic: 'OSPF', say: 'Между офисами две дороги: новая на 10 Гбит/с и старая на 1 Гбит/с. OSPF считает их одинаковыми и делит трафик пополам, старая забита. На всех роутерах настройки OSPF по умолчанию. Что сделаешь?', a: ['auto-cost reference-bandwidth 100000 на всех роутерах', 'auto-cost reference-bandwidth 100000 на одном роутере', 'Выключу старую линию, раз есть новая', 'ip ospf priority 255 на портах новой линии'], no: ['Стоимости станут считаться по-разному, и пути поедут.', 'Тогда при обрыве новой линии запаса не останется.', 'Приоритет решает, кто DR. На выбор пути он не влияет.'], why: 'По умолчанию 100 Мбит/с делят на скорость порта, а меньше 1 стоимость не бывает. Поэтому гигабит и десятка равны. С опорной скоростью 100 Гбит/с выйдет 100 и 10. Значение должно совпадать на всех роутерах, IOS об этом сам напоминает.' },
  { id: 's-float-over-ospf', lvl: 3, topic: 'Маршрутизация', say: 'Филиал приходит по OSPF. Есть запасной канал через другого оператора, OSPF по нему не пускают. Нужно, чтобы запасной работал, только когда основной пропал, и без твоего участия. Какую строку впишешь в офисе?', a: ['ip route 10.7.0.0 255.255.0.0 192.0.2.9 200', 'ip route 10.7.0.0 255.255.0.0 192.0.2.9', 'ip route 10.7.0.0 255.255.0.0 192.0.2.9 100', 'ip route 10.7.0.0 255.255.255.0 192.0.2.9 200'], no: ['Расстояние будет 1, и запасной заберёт весь трафик сразу.', '100 меньше, чем 110 у OSPF, запасной снова победит.', 'Маска /24 точнее: часть адресов уйдёт в запасной канал сразу.'], why: 'Плавающему маршруту нужны та же сеть, та же маска и расстояние больше, чем у основного: у OSPF 110, значит, подойдёт 200. На филиале ставят такую же строку обратно, иначе ответы не вернутся.' },
  { id: 's-rt-oneway', lvl: 2, topic: 'Маршрутизация', say: 'На складе завели новую сеть 10.8.5.0/24. Из неё пингуется роутер склада, а сервер в офисе нет. Захват на сервере показывает: запросы приходят, ответы уходят, но до склада не доходят. Остальные сети склада работают. Что проверишь?', a: ['Есть ли на роутере офиса маршрут в 10.8.5.0/24', 'Есть ли на роутере склада маршрут в сеть офиса', 'Есть ли на сервере правильный адрес DNS', 'Не закрыт ли на сервере входящий ping'], no: ['Запросы доходят, значит, дорога туда есть.', 'Пинг идёт по адресу, имена тут не нужны.', 'Сервер отвечает, это видно в захвате.'], why: 'Маршрут нужен в обе стороны. Туда пакет дошёл, а обратно роутер офиса новую сеть не знает и отдаёт ответ провайдеру по маршруту по умолчанию. Новая сеть это всегда вопрос: кто о ней узнал?' },
  { id: 's-dns-ttl', lvl: 2, topic: 'DNS', say: 'В субботу сайт магазина переезжает на новый адрес. У записи A стоит TTL 86400. Владелец просит, чтобы покупатели не попадали на старый сервер до воскресенья. Сегодня среда.', a: ['Сегодня снизить TTL до 300, в субботу сменить адрес, потом TTL вернуть', 'В субботу сменить адрес и сразу поставить TTL 300, чтобы все быстрее обновились', 'В субботу сменить адрес и попросить покупателей перезагрузить свои компьютеры', 'Сегодня добавить вторую запись A с новым адресом, пусть обе живут до субботы'], no: ['Кто спросил в пятницу вечером, тот уже запомнил старый адрес на сутки.', 'Ответ помнит ещё и сервер их провайдера, перезагрузка его не касается.', 'Половина покупателей уже сегодня пойдёт на сервер, где сайта ещё нет.'], why: 'TTL говорит, сколько секунд чужой DNS вправе помнить ответ. Новое значение увидят, только когда выйдет старое, поэтому снижают его минимум за сутки. Старый сервер всё равно подержи включённым пару дней.' },
  { id: 's-nat-inside-name', lvl: 3, topic: 'NAT', say: 'Сайт компании стоит в офисе, 10.1.0.80, наружу его выводит static NAT на 203.0.113.10. Из дома он открывается, из офиса по тому же имени нет. По https://10.1.0.80 из офиса открывается.', a: ['Завести имя сайта на DNS офиса с адресом 10.1.0.80', 'Убрать static NAT, чтобы офис и дом ходили одинаково', 'Открыть порт 443 во входящем ACL на порту провайдера', 'Вписать всем в офисе DNS 8.8.8.8, раз из дома работает'], no: ['Тогда сайт пропадёт из интернета.', 'Из дома сайт открывается, значит, там уже открыто.', '8.8.8.8 даст тот же 203.0.113.10, с которым из офиса и не выходит.'], why: 'Из офиса имя ведёт на внешний адрес. Пакет приходит на R1 изнутри, а обычный ip nat inside/outside переводит такой адрес только на входе снаружи. Проще всего, когда свой DNS даёт сотрудникам внутренний адрес.' },
  { id: 's-dhcp-lease', lvl: 1, topic: 'DHCP', say: 'Гостевой Wi-Fi в кофейне: сеть /24, аренда 1 день. Гость сидит минут сорок, за день их бывает человек четыреста. К трём часам новым гостям адресов не хватает, хотя в зале двадцать человек.', a: ['Сократить аренду, например до одного часа', 'Каждый день в три часа набирать clear ip dhcp binding *', 'Перезагружать точку доступа, когда гости жалуются', 'Раздать постоянным гостям адреса вручную, вне пула'], no: ['Поможет, пока кто-то помнит про это каждый день.', 'Адреса держит роутер, а точка про них не знает.', 'Гости приходят со своими телефонами, вписывать им адреса никто не будет.'], why: 'Гость ушёл, а его адрес занят до завтра. С арендой в час роутер забирает его вскоре после ухода. Команда в пуле: lease 0 1. Маску шире тоже можно, но тогда надо менять и адрес на шлюзе.' },
  { id: 's-bpdufilter', lvl: 2, topic: 'STP', say: 'В логе порта приёмной каждую неделю err-disabled из-за BPDU Guard: туда снова включают чужой коммутатор. Стажёр предлагает поставить вместо Guard BPDU Filter, «и порт перестанет гаснуть». Что ответишь?', a: ['Нет: Filter спрячет чужой коммутатор, и петлю никто не остановит', 'Да: Filter отбросит все BPDU, и петли через этот порт быть уже не может', 'Да, но вместе с portfast, иначе Filter на порту не заработает', 'Нет: Filter гасит порт ещё быстрее, чем это делает Guard'], no: ['BPDU он отбросит, а обычные кадры пойдут, и петля соберётся без помех.', 'На самом порту Filter работает и без portfast, от этого он не безопаснее.', 'Filter порт не гасит, в этом и беда.'], why: 'Guard видит BPDU и выключает порт. Filter, включённый на порту, молча выбрасывает BPDU в обе стороны, то есть отключает STP. Глобальный вариант, portfast bpdufilter default, мягче: услышит BPDU, и порт снова станет обычным. Лечить надо привычку: дай приёмной нужное число розеток.' },
  { id: 's-stp-tie-bridge', lvl: 2, topic: 'STP', say: 'SW5 соединён с CORE1 и CORE2 одинаковыми линиями. Корень стоит дальше, до него от обоих ядер одинаково далеко. Приоритет у CORE1 4096, у CORE2 8192. Какой порт SW5 станет корневым?', a: ['Порт к CORE1: у соседа меньше Bridge ID', 'Порт с меньшим номером на самом SW5, куда бы он ни вёл', 'Порт к CORE2: у соседа больше приоритет, он главнее', 'Оба порта: стоимость равна, трафик разделится поровну'], no: ['Свой номер порта смотрят в самую последнюю очередь.', 'В STP побеждает меньшее число, 8192 хуже.', 'STP не делит трафик, второй порт закроется.'], why: 'Порядок один и тот же: корень, стоимость пути, Bridge ID соседа, номер порта соседа. Стоимость равна, решает Bridge ID: приоритет и MAC. Чтобы запасной путь был предсказуемым, приоритеты ядер задают вручную.' },
  { id: 's-anycast', lvl: 1, topic: 'IPv6', say: 'Стажёр пингует один и тот же адрес публичного DNS из Бостона и из Тель-Авива. Оба раза ответ за 3 мс. Он спрашивает: «Как один сервер может быть рядом с обоими городами?»', a: ['Адрес anycast: серверов много, отвечает ближайший', 'Адрес multicast: запрос получают сразу все серверы', 'Ответ взят из кэша компьютера, сервер в нём не участвует', 'Сервер один, просто линии через океан сейчас очень быстрые'], no: ['Multicast доставил бы копию всем, кто в группе, а отвечает здесь один.', 'Кэш хранит имена, а пинг каждый раз идёт по сети.', 'До другого континента свет идёт десятки миллисекунд.'], why: 'Anycast это один адрес на нескольких узлах, маршруты ведут к ближайшему. По виду адреса этого не узнать: он берётся из обычных unicast, в IPv6 тоже. Если такой адрес ставят на порт роутера Cisco, дописывают слово anycast, чтобы DAD не принял второго хозяина за ошибку.' },
  { id: 's-v6-ula', lvl: 2, topic: 'IPv6', say: 'Фирма дважды за год сменила провайдера, и каждый раз у принтеров и серверов менялись адреса IPv6. Интернет им не нужен. Что им дать, чтобы внутренние адреса больше не менялись?', a: ['Свой блок ULA из fd00::/8, со случайным номером сети', 'Адреса fe80::/10, они от провайдера вообще не зависят', 'Любую сеть из 2001:db8::/32, она в интернете не занята', 'Старый префикс первого провайдера, он всё равно свободен'], no: ['fe80 живёт на одной линии, из другой VLAN принтер не увидят.', 'Этот блок отдан под примеры в документации, в сети его не ставят.', 'Префикс вернулся к провайдеру, его получит кто-то другой.'], why: 'ULA это частные адреса IPv6: внутри маршрутизируются, в интернет не выходят. Сорок бит после fd берут случайными, чтобы при слиянии двух фирм сети не совпали. Компьютерам рядом с ULA дают и глобальный адрес, для интернета.' },
  { id: 's-next-half', lvl: 1, topic: 'Маршрутизация', say: 'Утром склад и магазин остались без программы. Ты исправил маршрут, склад заработал, магазин нет. Маршрут в таблице верный. Что проверишь дальше?', a: ['Чем путь магазина отличается от пути склада', 'Тот же маршрут ещё раз: раз магазин стоит, он всё-таки неверный', 'Сервер программы: перезагружу его, чтобы он увидел магазин', 'Ничего: подожду час, маршрут до магазина ещё не дошёл'], no: ['Склад ожил, значит, правка была верной.', 'Со складом сервер работает, перезагрузка только прервёт его людей.', 'Статический маршрут действует сразу.'], why: 'Половина ожила, значит, первую причину ты нашёл. Осталась вторая, и лежит она там, где пути расходятся: другая VLAN, другой фильтр, другая строка NAT. Не откатывай верную правку, сравнивай живой путь с мёртвым.' },
  { id: 's-next-one-apipa', lvl: 1, topic: 'DHCP', say: 'У одного сотрудника адрес 169.254, у соседей по комнате всё работает. Он клянётся, что ничего не трогал. Какая проверка первая?', a: ['Порт этого компьютера: линк и VLAN', 'Пул DHCP на роутере: не кончились ли в нём адреса', 'Маршрут по умолчанию на роутере этой комнаты', 'Сервер DNS, который роутер раздаёт сотрудникам'], no: ['Если бы пул кончился, жаловались бы и новые компьютеры рядом. Проверить можно, но вторым.', 'Соседи ходят через тот же роутер, маршрут цел.', 'До DNS дело не дошло: нет даже адреса.'], why: 'Сначала спроси, у скольких людей сломалось. У одного, ищи в том, что есть только у него: кабель, порт, VLAN порта, настройка адаптера. show interfaces status отвечает сразу на два вопроса. Общие вещи, пул и маршрут, проверяют, когда не работает у многих.' },
  { id: 's-next-floor', lvl: 2, topic: 'DHCP', say: 'Весь третий этаж получил 169.254, другие этажи работают. DHCP стоит на роутере за ядром, релей настроен. Одной проверкой хочешь понять, где искать: на пути до шлюза или в раздаче адресов. Какой?', a: ['Вписать на ПК адрес этажа вручную и пинговать шлюз', 'Набрать ipconfig /renew на десяти компьютерах этажа', 'Перезагрузить роутер и посмотреть, вернутся ли адреса', 'Пинговать сервер DHCP с компьютера второго этажа'], no: ['Десять одинаковых отказов скажут то же, что один.', 'Остановишь работающие этажи и сотрёшь следы.', 'Второй этаж и так работает, про третий это ничего не скажет.'], why: 'Ручной адрес убирает DHCP из задачи. Шлюз ответил, значит, VLAN и транк целы, смотри релей и пул. Не ответил, адреса ни при чём, смотри транк и VLAN. Хорошая проверка делит задачу пополам при любом ответе. Ручной адрес потом убери.' },
  { id: 's-next-refused', lvl: 2, topic: 'TCP и UDP', say: 'Сайт клиента снаружи не открывался, браузер долго ждал. Ты исправил фильтр на роутере. Теперь ошибка приходит мгновенно: connection refused. Клиент говорит: «Ничего не изменилось». Куда смотришь?', a: ['Куда ведёт проброс и слушает ли там служба', 'Снова в фильтр: он по-прежнему выбрасывает пакеты', 'В маршрут у провайдера: пакеты до нас не доходят', 'В DNS: имя сайта ведёт на несуществующий адрес'], no: ['Молча выброшенный пакет дал бы долгое ожидание, как раньше.', 'Мгновенный отказ кто-то прислал, значит, дорога есть в обе стороны.', 'С несуществующего адреса никто бы не ответил.'], why: 'Симптом сменился, это и есть новость. Тишина была от фильтра, а refused это RST: пакет дошёл до машины, где на этом порту никого нет. Проверь адрес и порт в ip nat inside source static и саму службу. Записывай точный текст ошибки до и после правки.' },
  { id: 's-next-full', lvl: 2, topic: 'OSPF', say: 'После замены роутера в филиале ты починил соседство: в офисе show ip ospf neighbor пишет FULL. Но сети филиала 10.9.4.0/24 в таблице офиса нет, филиал молчит. Какая проверка следующая?', a: ['На роутере филиала: взял ли OSPF порт с этой сетью', 'На обоих роутерах: совпадают ли таймеры hello и dead', 'На линии: нет ли ошибок CRC, из-за которых пропал маршрут', 'В офисе: сбросить OSPF, чтобы он заново прочёл таблицу'], no: ['При разных таймерах соседства бы не было.', 'Плохая линия рвала бы соседство, а оно стоит в FULL.', 'Сброс уронит и остальные филиалы, а новой сети не прибавит.'], why: 'FULL значит, что базы одинаковы, а не что в них есть всё нужное. Набери в филиале show ip ospf interface brief: нет порта с 10.9.4.0, нет и маршрута. Обычно забыта строка network. Соседство и список объявленных сетей это две отдельные проверки.' },
  { id: 's-next-spare', lvl: 3, topic: 'Маршрутизация', say: 'Ночью оборвался основной канал филиала. Запасной есть, но филиал всё равно лежал два часа, пока канал не починили. Сейчас всё работает. Что сделаешь, прежде чем закрыть заявку?', a: ['В окно работ погашу основной порт и посмотрю на запасной', 'Ничего: причина найдена, канал починен, связь есть', 'Закажу третий канал: двух мало, авария это хорошо показала', 'Попрошу провайдера прислать отчёт и закрою заявку'], no: ['Причин две: обрыв и запас, который не включился. Вторая на месте.', 'Третий канал не включится по той же причине, что и второй.', 'Отчёт расскажет про обрыв, а не про твой запасной маршрут.'], why: 'Основной канал починил провайдер, а вопрос «почему не сработал запас» остался. Там может быть неверный шлюз, забытый NAT или заглушённый OSPF. Пока основной жив, снаружи этого не видно, поэтому запас проверяют отключением, в согласованное время, и потом повторяют по календарю.' },
  { id: 's-wifi-channel', lvl: 1, topic: 'Радио', say: 'В коридоре две точки доступа, на 2,4 ГГц у них каналы 1 и 6. Между ними вешают третью, она слышит обеих. Какой канал ей дать?',
    a: ['11', '3, он ровно посередине между соседями', '8, его никто рядом не занял', '1, вместе с первой точкой они станут мощнее'],
    no: ['Канал 3 наезжает и на 1, и на 6: хуже места нет.', 'Номер свободен, а частоты нет: 8 перекрывается с 6.', 'На одном канале точки не складываются, а делят время между собой.'],
    why: 'Каналы на 2,4 ГГц идут через 5 МГц, а занимают около 20. Без наложения в США помещаются три: 1, 6 и 11. Четвёртую точку рядом ставят так, чтобы повтор канала был как можно дальше, или переводят людей на 5 ГГц.' },
  { id: 's-ap-port', lvl: 1, topic: 'Точки доступа', say: 'Вешаешь точку доступа в режиме Local. Она раздаёт четыре сети в четырёх VLAN, трафик идёт через контроллер. Как настроить порт коммутатора под неё?',
    a: ['Access в VLAN, где живут сами точки', 'Транк со всеми четырьмя VLAN и native для точки', 'Access в VLAN той сети, где больше всего людей', 'EtherChannel из двух портов, иначе не хватит на четыре сети'],
    no: ['Такой порт нужен для FlexConnect с local switching. Здесь VLAN клиентов на порту точки не появляются.', 'Точка окажется среди клиентов, а их трафик всё равно выйдет у контроллера.', 'Число сетей и число кабелей не связаны, всё едет в одном туннеле.'],
    why: 'В режиме Local кадры клиентов едут к контроллеру внутри туннеля CAPWAP. Для коммутатора это обычный трафик одного устройства с одним адресом. Все VLAN клиентов нужны на транке между коммутатором и контроллером.' },
  { id: 's-wifi-sticky', lvl: 2, topic: 'Роуминг', say: 'Ханна идёт с ноутбуком из холла в переговорную. Там висит точка прямо над столом, а ноутбук держится за точку в холле с сигналом -78 dBm, и звонок рвётся. Что сделать, чтобы это не повторялось?',
    a: ['Убавить мощность точки в холле', 'Добавить мощности точке в холле', 'Дать точке в переговорной другой SSID', 'Поставить обеим точкам один канал'],
    no: ['Ноутбук станет держаться за неё ещё дольше.', 'Для ноутбука это чужая сеть, сам он в неё не перейдёт.', 'На общем канале точки мешают друг другу, а решение о переходе не изменится.'],
    why: 'Когда переходить, решает клиент, и часто он ждёт, пока сигнал станет совсем плохим. Зоны точек должны перекрываться немного: чем тише точка в холле, тем раньше ноутбук начнёт искать следующую. SSID и защита у точек одинаковые. Выключить и включить Wi-Fi помогает на один раз.' },
  { id: 's-wifi-mixed', lvl: 2, topic: 'WPA', say: 'В клинике новые телефоны с WPA3 и десяток сканеров, которые знают только WPA2. Сеть одна, пароль общий, сканеры заменят через год. Какую защиту включить?',
    a: ['WPA2 + WPA3: ключи PSK и SAE, PMF Optional', 'Только WPA3: сканеры перейдут на него сами', 'WPA2 + WPA3: ключи PSK и SAE, PMF Required', 'Открытую сеть: пароль попросит страница входа'],
    no: ['Без поддержки SAE в карте Wi-Fi сканер не войдёт вообще.', 'Обязательный PMF отсечёт старые сканеры, которые его не умеют.', 'Страница входа эфир не шифрует, данные пациентов услышит любой.'],
    why: 'Переходный режим WPA3 держит два входа с одним паролем: PSK для старых, SAE для новых. PMF защищает служебные кадры, для WPA3 он обязателен, поэтому тут ставят Optional: кто умеет, пользуется. Когда сканеры заменят, WPA2 выключи.' },
  { id: 's-wifi-leaver', lvl: 2, topic: 'WPA', say: 'Из фирмы на 200 человек уволился сотрудник. Пароль Wi-Fi один на всех, и его пришлось менять каждому. За год это третий раз. Что предложить?',
    a: ['802.1X: у каждого своя учётная запись', 'Пароль подлиннее, его уходящий не запомнит', 'Скрыть SSID, чтобы бывшие не видели сеть', 'WPA3 с SAE, там пароль у каждого получится свой'],
    no: ['Пароль помнит его ноутбук, длина тут не помеха.', 'Ноутбук помнит и имя сети, а в эфире его видно любому анализатору.', 'SAE защищает сам вход, а пароль в нём по-прежнему общий.'],
    why: 'WPA2 или WPA3 Enterprise: ноутбук (supplicant) показывает имя и пароль или сертификат, точка с контроллером (authenticator) передаёт их серверу RADIUS (authentication server). Уволился человек, отключили одну запись. Для дома и маленького офиса хватает общего пароля.' },
  { id: 's-ap-monitor', lvl: 2, topic: 'Точки доступа', say: 'Точка на складе горит, на контроллере Registered, тег и SSID такие же, как у соседних. А сетей вокруг неё не видно ни одной. В show ap name AP7 config general стоит AP Mode: Monitor. Что это значит?',
    a: ['Она только слушает эфир, верни режим Local', 'Ей не хватает питания PoE, поэтому радио молчит', 'Она потеряла контроллер и ждёт его возвращения', 'У неё скрыты SSID, включи Broadcast SSID'],
    no: ['Тогда режим остался бы Local, а нехватку питания показала бы строка Power Type.', 'На контроллере она Registered, связь есть.', 'WLAN общая с соседними точками, а у тех имя сети видно.'],
    why: 'В режиме Monitor точка сканирует каналы: ищет чужие точки и собирает данные об эфире. Клиентов она не обслуживает. Так же молчит Sniffer, он записывает кадры одного канала для анализатора. Людей обслуживают Local и FlexConnect.' },
  // CCNA, раздел 5: безопасность
  { id: 's-boss-mail', lvl: 1, topic: 'Обучение людей', say: 'Письмо подписано именем директора, но пришло с незнакомого адреса: «Я на переговорах, звонить нельзя. Срочно отключи мне MFA и пришли сюда новый пароль». Что сделаешь?',
    a: ['Позвоню ему по номеру из справочника компании', 'Отвечу на письмо и попрошу подтвердить, что это он', 'Сделаю, а директору напомню про правила безопасности', 'Удалю письмо и никому не скажу, чтобы не пугать людей'],
    no: ['Подтвердит тот же, кто писал. Проверяют по другому каналу.', 'Если писал не он, у чужого уже есть вход в почту директора.', 'Такое же письмо мог получить и бухгалтер. Сообщи тем, кто отвечает за безопасность.'],
    why: 'Это фишинг под конкретного человека. Признаки: спешка, запрет звонить, чужой адрес, просьба обойти правила. Перезвони по известному номеру и передай письмо безопасникам. Сотрудников учат этому заранее и проверяют учебными письмами.' },
  { id: 's-ladder', lvl: 1, topic: 'Физический доступ', say: 'У серверной стоит человек в жилете, со стремянкой и сумкой инструментов: «Я от провайдера, меняю модуль, откройте на пять минут». Тебя о нём никто не предупреждал. Что сделаешь?',
    a: ['Проверю заявку у провайдера и буду рядом с ним', 'Открою: жилет, стремянка и инструменты у него настоящие', 'Попрошу показать бейдж и оставлю его работать одного', 'Перезвоню по номеру, который он даст, и сразу открою'],
    no: ['Жилет и стремянку продают в любом магазине.', 'Бейдж печатают за минуту, а один в серверной он воткнёт что угодно.', 'По его номеру ответит его же приятель. Номер бери из договора.'],
    why: 'Кто дошёл до консоли, тот сбросит пароль и заберёт настройки, никакой ACL не спасёт. Поэтому серверную держат на замке с картой, гостей записывают и водят за руку. Настоящий монтажник к проверке привык.' },
  { id: 's-usb', lvl: 1, topic: 'Угрозы', say: 'Коллега нашёл на парковке флешку с наклейкой «Зарплаты» и просит посмотреть, чья она. Что сделаешь?',
    a: ['Отдам безопасникам, никуда её не вставляя', 'Открою на своём компьютере, на нём стоит антивирус', 'Открою на старом ноутбуке, подключённом к сети офиса', 'Отформатирую её и отдам коллеге, пусть пользуется'],
    no: ['Свежую заразу антивирус может не знать, а флешка умеет притвориться клавиатурой.', 'Из сети офиса зараза пойдёт дальше, возраст ноутбука ей не важен.', 'Чтобы форматировать, её уже надо вставить. Подделку под клавиатуру это не вылечит.'],
    why: 'Флешку подбрасывают нарочно, и наклейка выбрана так, чтобы её открыли. Технической защиты мало: порты USB можно закрыть политикой, но людям надо знать, куда нести находку.' },
  { id: 's-door', lvl: 1, topic: 'Физический доступ', say: 'Утром ты открываешь дверь офиса картой. Следом идёт незнакомый человек с двумя коробками пиццы: «Придержите, руки заняты!» Как поступишь?',
    a: ['Предложу проводить его на ресепшен, там его запишут', 'Придержу дверь: с пиццей чужие в офис не ходят', 'Придержу дверь, но запомню его лицо на всякий случай', 'Войду, а он пусть сам приложит карту, если она у него есть'],
    no: ['На вежливость и рассчитывают: с полными руками отказать неловко.', 'Внутрь он уже попал, а лицо не скажет, куда он пошёл.', 'Он дождётся следующего, а про чужого у двери никто не узнает.'],
    why: 'Проход следом за своим называется tailgating. Одна карта, один человек. Вежливый способ не пустить, это проводить на ресепшен. Где важнее, ставят турникет или шлюз из двух дверей.' },
  { id: 's-cve-web', lvl: 2, topic: 'Уязвимости', say: 'Cisco сообщила о дыре в веб-интерфейсе твоих роутеров, готовый эксплойт уже в сети. Обновление с перезагрузкой разрешили только в субботу, сегодня вторник. Веб-интерфейсом никто не пользуется. Что сделаешь сейчас?',
    a: ['Выключу его: no ip http server и no ip http secure-server', 'Подожду субботы: до обновления всё равно ничего не сделать', 'Сменю пароли админов на длинные, тогда эксплойт не сработает', 'Оставлю только HTTPS: зашифрованный трафик эксплойту не поддастся'],
    no: ['До субботы четыре дня, а искать такие роутеры умеет любой сканер.', 'Дыра в самой программе часто пускает и без пароля.', 'HTTPS закроет эксплойт от посторонних глаз, но доставит его туда же.'],
    why: 'Дыра это уязвимость, программа под неё это эксплойт. Пока исправить нельзя, сужай доступ: выключи лишнюю службу или закрой её ACL. Это временная мера, обновление в субботу всё равно нужно.' },
  { id: 's-pw-policy', lvl: 2, topic: 'Политика паролей', say: 'Пароли в компании меняют каждые 30 дней. Люди пишут Summer01, Summer02 и клеят бумажки на мониторы. Директор просит сделать надёжнее. Что предложишь?',
    a: ['Длинные пароли, проверку по списку утёкших и MFA', 'Менять каждые две недели, тогда украденный быстро устареет', 'Требовать восемь знаков: цифру, большую букву и символ', 'Выдать отделу один сложный пароль, его проще запомнить'],
    no: ['Станет Summer03 и больше бумажек, а украденным паролем пользуются в тот же день.', 'Этому правилу подходит Summer01!, и он есть в списках для подбора.', 'Не узнаешь, кто входил, и при увольнении менять придётся всем.'],
    why: 'NIST советует длину и проверку по списку утёкших паролей, а менять пароль велит при подозрении на утечку, не по календарю. Хранит длинные пароли менеджер паролей, а украденный пароль без второго фактора не пустит.' },
  { id: 's-mfa-push', lvl: 2, topic: 'MFA', say: 'Ночь. На телефон один за другим приходят запросы: «Это вы входите? Разрешить?» Ты никуда не входишь. Что сделаешь?',
    a: ['Отклоню, сменю пароль и сообщу безопасникам', 'Разрешу один раз, чтобы запросы наконец прекратились', 'Выключу звук до утра: без моего ответа никто не войдёт', 'Удалю приложение с кодами: не будет его, не будет запросов'],
    no: ['Этого и ждут: одно нажатие, и чужой внутри.', 'Пароль уже украден, и до утра его попробуют в других местах.', 'Войти не сможешь уже ты, а пароль останется у чужих.'],
    why: 'Запрос приходит после верного пароля, значит, его уже знают. Прислать десяток и ждать, что человек устанет, это push bombing. Помогает подтверждение числом с экрана, а ключ FIDO2 таких запросов не шлёт совсем.' },
  { id: 's-vpn-cert', lvl: 3, topic: 'VPN', say: 'У компании 40 филиалов, во всех роутерах один общий ключ VPN. Из одного филиала роутер украли, и ключ надо менять везде. Как строить дальше, чтобы такое больше не повторилось?',
    a: ['Выдать каждому роутеру сертификат, украденный отозвать', 'Взять общий ключ подлиннее: такой по украденному не прочесть', 'Включить AES-256 вместо AES-128, тогда ключ не пригодится', 'Взять группу Diffie-Hellman побольше, она заменит общий ключ'],
    no: ['Ключ лежит в самом роутере, длина его не спрячет.', 'AES шифрует данные, а роутер с верным ключом сосед примет как своего.', 'Diffie-Hellman даёт ключи шифрования, но не проверяет, кто на том конце.'],
    why: 'В фазе 1 соседи проверяют друг друга общим ключом или сертификатом. Сертификат у каждого свой, его подписал центр CA. Украли роутер, отозвали одну запись, остальные 39 работают. Для двух офисов хватает и общего ключа, только у каждой пары свой.' },
  { id: 's-acl-place', lvl: 3, topic: 'ACL', say: 'Этаж 10.1.10.0/24 сидит за R1, серверы 10.3.0.0/24 за R2, интернет тоже за R2. Закрыть этажу надо только серверы. Список стандартный: deny 10.1.10.0 0.0.0.255, permit any. Куда его повесить?',
    a: ['На R2, порт к серверам, направление out', 'На R1, порт в сторону этажа, направление in', 'На R1, порт в сторону R2, направление out', 'На R2, порт к серверам, направление in'],
    no: ['Этаж останется и без интернета: список смотрит только на отправителя.', 'Интернет тоже идёт через этот порт и пропадёт вместе с серверами.', 'На входе отсюда идут ответы серверов, отправителя 10.1.10.0 там не бывает.'],
    why: 'Стандартный ACL не знает, куда идёт пакет, поэтому его ставят ближе к получателю. Расширенный знает и отправителя, и получателя, и порт: его ставят ближе к отправителю, чтобы лишнее не ездило по сети.' },
  { id: 's-tacacs-cmd', lvl: 2, topic: 'AAA', say: 'На 60 коммутаторах стажёрам разрешат только команды show, инженерам всё, и каждую введённую команду надо записывать с именем. Что поставишь?',
    a: ['TACACS+: он проверяет и записывает каждую команду', 'RADIUS: он проверяет и записывает каждую команду сам', 'Записи username с разными уровнями на каждом устройстве', '802.1X на портах: он знает, кто именно подключился'],
    no: ['RADIUS решает всё разом при входе, отдельные команды на Cisco он не проверяет.', 'Шестьдесят копий, и общего журнала команд так не получить.', '802.1X пускает устройство в сеть, а что вводят в консоли, не видит.'],
    why: 'TACACS+ разделяет три дела: кто ты (authentication), что тебе можно (authorization), что ты делал (accounting). Работает по TCP 49 и шифрует весь пакет, кроме заголовка. RADIUS берут для Wi-Fi, VPN и 802.1X.' },
  // службы, архитектура, облака, автоматизация
  { id: 's-ntp-tree', lvl: 2, topic: 'NTP', say: 'В компании 80 коммутаторов, часы у всех разные, журналы не сопоставить. Наружу по NTP межсетевой экран выпускает только два роутера. Как раздать время?', a: ['Роутеры берут время снаружи, коммутаторы у обоих роутеров', 'Каждому коммутатору вписать сервер времени из интернета', 'На одном роутере ntp master 1, коммутаторы берут время у него', 'Раз в месяц выставлять время скриптом через clock set'], no: ['Экран их не выпустит, да и 80 запросов наружу ни к чему.', 'Он объявит свои часы самыми точными и будет раздавать собственную ошибку.', 'Часы разойдутся снова уже через несколько дней.'], why: 'Время раздают ступенями, это и есть stratum: чем дальше от точных часов, тем больше число. Если снаружи stratum 2, роутеры станут 3, коммутаторы 4, для журналов этого хватает. Два источника нужны, чтобы пережить ремонт одного.' },
  { id: 's-vrrp-vendor', lvl: 1, topic: 'VRRP', say: 'В филиале два роутера: один Cisco, второй другой фирмы. Компьютерам нужен один адрес шлюза, который переживёт поломку любого из них.', a: ['VRRP: это открытый стандарт', 'HSRP версии 2: она умеет больше первой', 'GLBP: он ещё и делит нагрузку', 'Один и тот же адрес на обоих роутерах'], no: ['Обе версии HSRP принадлежат Cisco, второй роутер их не поймёт.', 'GLBP тоже только у Cisco. Нагрузку он и правда делит.', 'Получится конфликт адресов: ответят оба, каждый со своим MAC.'], why: 'Все три протокола решают одну задачу: общий адрес и общий MAC, которые переходят к живому роутеру. У HSRP роли называются Active и Standby, у VRRP Master и Backup. Проверяют отказом: выключи главный и посмотри, идёт ли пинг.' },
  { id: 's-qos-shape', lvl: 2, topic: 'QoS', say: 'По договору канал 100 Мбит/с, а порт к провайдеру гигабитный. Всё, что выше 100, провайдер выбрасывает не глядя, и вечером рвётся голос. Что настроить на своём роутере?', a: ['Shaping чуть ниже 100 Мбит/с, а внутри очередь для голоса', 'Policing на 100 Мбит/с, чтобы самим выбрасывать лишнее заранее', 'Приоритетную очередь для голоса на порту, без ограничений скорости', 'Команду speed 100 на порту, чтобы он совпал с договором'], no: ['Потери просто переедут на твой роутер, голос пострадает так же.', 'Гигабитный порт не забит, очереди на нём нет, и приоритету нечего решать.', 'Провайдер на своей стороне ждёт гигабит, порт может не подняться вовсе.'], why: 'Shaping переносит узкое место к тебе: лишнее ждёт в твоей очереди, и ты решаешь, кого пропустить первым. Сама по себе очередь для голоса действует, только когда порт забит. Поэтому их ставят вместе: снаружи shape, внутри priority.' },
  { id: 's-copy-scp', lvl: 1, topic: 'FTP и TFTP', say: 'Надо забрать копию настроек с тридцати роутеров на сервер. Служба безопасности требует, чтобы ни пароль, ни сама копия не шли по сети открыто.', a: ['SCP: он идёт внутри SSH', 'FTP: он спрашивает имя и пароль', 'TFTP: пароля нет, красть нечего', 'TFTP, но на другом порту'], no: ['FTP спрашивает пароль, но везёт его открыто, и файл тоже.', 'Файл всё равно виден целиком, а в нём пароли и ключи.', 'Другой порт ничего не шифрует.'], why: 'TFTP работает по UDP 69 без пароля, FTP по TCP 21 и 20 с паролем, но открыто. SCP и SFTP идут через SSH, порт 22. TFTP ещё живёт там, где роутер загружают с нуля, в закрытой сети.' },
  { id: 's-arch-collapsed', lvl: 1, topic: 'Архитектура сети', say: 'Одно здание, четыре этажа, на каждом по коммутатору, 150 человек. Расширяться не собираются. Руководство просит, чтобы поломка одного коммутатора в серверной не останавливала офис. Какую схему предложишь?', a: ['Два уровня: коммутаторы этажей и пара ядер, линия к каждому', 'Три уровня: доступ, распределение на каждом этаже и отдельное ядро', 'Коммутаторы этажей цепочкой: первый во второй, второй в третий', 'Все этажи в один большой коммутатор: меньше железа, меньше поломок'], no: ['Лишний слой на четыре коммутатора: дороже, а надёжнее не станет.', 'Поломка в середине цепочки отрежет все этажи за ней.', 'Сломается он, и встанет всё здание. Как раз этого просят избежать.'], why: 'Схема с двумя уровнями называется collapsed core: ядро и распределение живут в одной паре коммутаторов. Для одного здания это обычный выбор. Отдельное ядро понадобится, когда таких пар распределения станет несколько.' },
  { id: 's-arch-3tier', lvl: 2, topic: 'Архитектура сети', say: 'Университет: девять зданий, в каждом по 15 коммутаторов доступа. Сейчас все 135 тянутся прямо в два ядра, порты кончились, и любая правка ядра задевает всех.', a: ['Поставить в каждом здании пару распределения, а их связать ядром', 'Докупить ядрам платы с портами и оставить схему как есть', 'Перевести все здания на spine-leaf, как в центрах обработки данных', 'Соединить здания кольцом, а от ядер отказаться'], no: ['Порты появятся, а каждая правка по-прежнему заденет девять зданий.', 'Он рассчитан на трафик между серверами, а здесь люди ходят к серверам и в интернет.', 'Каждое здание станет дорогой для чужого трафика, обрыв заденет соседей.'], why: 'Это три уровня: доступ, распределение, ядро. Маршруты, ACL и границы VLAN живут на распределении, поэтому ошибка остаётся в одном здании. Ядро только быстро пересылает, и к нему идут 18 коммутаторов распределения, а раньше шли 135.' },
  { id: 's-arch-spine', lvl: 2, topic: 'Архитектура сети', say: 'В новом зале 12 стоек. Почти весь трафик ходит между серверами в разных стойках, и задержка должна быть одинаковой для любой пары. Стойки будут добавлять. Как соединить?', a: ['Коммутатор каждой стойки к каждому из общих spine', 'Коммутатор каждой стойки к двум соседним, кольцом', 'Коммутатор каждой стойки к каждому другому напрямую', 'Три уровня, как в офисе: доступ, распределение, ядро'], no: ['До соседа один шаг, до дальней стойки шесть, задержка разная.', 'На 12 стоек выйдет 66 линий, а каждая новая потребует кабель ко всем.', 'Путь зависит от того, где стоят серверы, а STP ещё и закроет часть линий.'], why: 'Это spine-leaf. Коммутатор стойки, leaf, соединён со всеми spine, а между собой ни leaf, ни spine не связаны. Поэтому дорога всегда одна: leaf, spine, leaf. Мало скорости, добавляют spine, мало портов, добавляют leaf.' },
  { id: 's-arch-soho', lvl: 1, topic: 'Архитектура сети', say: 'Бюро из шести человек снимает одну комнату: ноутбуки, принтер, интернет по одному кабелю. Своих серверов нет, админа тоже нет. Что поставить?', a: ['Один роутер, в котором есть и порты, и Wi-Fi, и firewall', 'Роутер, коммутатор, контроллер Wi-Fi и две точки доступа', 'Два роутера с HSRP и два коммутатора, чтобы был запас', 'Только коммутатор: интернет и так приходит по кабелю'], no: ['Всё это надо настраивать и обновлять, а некому, и комната одна.', 'Кабель провайдера всё равно один, его обрыв запас не спасёт.', 'Коммутатор не делает NAT и не закрывает от интернета.'], why: 'Такую сеть называют SOHO: одна коробка сразу и роутер, и коммутатор, и точка доступа, и firewall. Не забудь сменить пароль администратора, обновить прошивку и завести отдельную сеть для гостей.' },
  { id: 's-wan-hub', lvl: 2, topic: 'Архитектура сети', say: 'У сети магазинов 40 точек с обычным интернетом. Кассы ходят только на сервер в центральном офисе, между собой магазины не общаются. Как связать их через VPN, чтобы один человек с этим справлялся?', a: ['Hub-and-spoke: по туннелю от каждого магазина до центра', 'Full mesh: туннель от каждого магазина до всех остальных', 'Цепочкой: каждый магазин через соседний, так туннели короче', 'Без VPN: открыть порт сервера в интернет, пароль у касс есть'], no: ['Вышло бы 820 туннелей, и почти все пустые.', 'Выключат свет в одном магазине, и встанут все за ним.', 'Сервер с деньгами увидит весь мир, пароли начнут подбирать в тот же день.'], why: 'Число туннелей при full mesh считают так: n(n-1)/2, для 41 узла это 820. Hub-and-spoke даёт 40. Плата за простоту: центр общая точка отказа, поэтому второй роутер и второй канал ставят именно там.' },
  { id: 's-vm-type1', lvl: 1, topic: 'Виртуализация', say: 'Купили мощный сервер, на нём должны круглосуточно жить пять виртуальных машин: три на Windows Server и две на Linux. Что поставить на голое железо?', a: ['Гипервизор первого типа, например ESXi', 'Обычную Windows, а в ней VirtualBox', 'Linux с Docker, а в нём пять контейнеров', 'Одну Windows Server, пять программ в ней'], no: ['Это второй тип: любая перезагрузка обычной Windows уронит все пять машин.', 'Контейнеры берут ядро хозяина, Windows Server на Linux так не запустить.', 'Пропадёт разделение: сбой или обновление одной программы заденет все.'], why: 'Первый тип работает прямо на железе: ESXi, Hyper-V, KVM. Второй ставят как программу в обычную систему, он удобен для лаборатории на ноутбуке. Для сети сервер с гипервизором это ещё один коммутатор, порт к нему обычно транк.' },
  { id: 's-container', lvl: 2, topic: 'Виртуализация', say: 'Разработчик просит место под свой веб-сервис на Linux. Копий то две, то тридцать, новая должна подниматься за пару секунд. Все копии одинаковые, система им нужна одна и та же.', a: ['Контейнеры: у них общее ядро, поэтому они лёгкие', 'Виртуальная машина на каждую копию: так надёжнее всего', 'Отдельный физический сервер на каждую копию сервиса', 'Своя VRF на каждую копию, они как раз делят одну систему'], no: ['Каждая грузит целую систему: это десятки секунд и гигабайты памяти на копию.', 'Тридцать серверов, из которых чаще всего заняты два.', 'VRF делит таблицу маршрутов на роутере, программы она не запускает.'], why: 'Виртуальная машина несёт свою систему целиком, контейнер только программу с её библиотеками. Поэтому он стартует почти сразу. Если нужна другая система или жёсткое разделение, берут виртуальную машину. Часто контейнеры живут внутри неё.' },
  { id: 's-cloud-iaas', lvl: 1, topic: 'Облака', say: 'Сервер бухгалтерии сыплется, новый покупать не хотят. Программа старая: ставится только на Windows Server, с особыми драйверами и правками реестра. Нужно убрать железо и сохранить программу. Что взять в облаке?', a: ['IaaS: виртуальный сервер, на котором ты администратор', 'PaaS: платформу, где провайдер сам ведёт систему', 'SaaS: готовую бухгалтерию, которая открывается в браузере', 'Только облачный диск, а программу держать на ноутбуке'], no: ['Туда загружают свой код. Драйвер и реестр системы тебе не дадут.', 'Это уже другая программа, а просили сохранить свою.', 'Программе нужен Windows Server, и работать с ней должны все.'], why: 'Смотри, где кончается твоя работа. IaaS: железо чужое, система и программа твои. PaaS: твои только код и данные. SaaS: только учётные записи и данные. С IaaS обновления Windows и закрытые порты остаются на тебе.' },
  { id: 's-cloud-onprem', lvl: 2, topic: 'Облака', say: 'На заводе программа управляет станками и должна отвечать за пару миллисекунд. Интернет там пропадает раза два в месяц, и станки вставать не должны. Директор хочет всё перевезти в облако. Что посоветуешь?', a: ['Управление станками оставить у себя, почту и отчёты в облако', 'Перевезти всё, но взять у того же провайдера канал побыстрее', 'Перевезти всё в облако и настроить туда VPN, он сократит задержку', 'Не трогать ничего: заводам облако не подходит, и почте тоже'], no: ['Быстрый канал тоже рвётся, а до облака чаще всего десятки миллисекунд.', 'VPN шифрует, а дорогу не укорачивает. Обрыв остановит станки.', 'Почта и отчёты минутный обрыв переживут, держать для них серверы незачем.'], why: 'Спроси про каждую программу: что будет, если связь пропадёт на час, и какая задержка ей нужна. Что не терпит, остаётся на месте, on-premises. Остальное можно вынести, выйдет гибридная схема. И посчитай ширину канала: теперь по нему пойдёт то, что раньше ходило внутри.' },
  { id: 's-auto-first', lvl: 1, topic: 'Автоматизация', say: 'Надо сменить ACL на 60 коммутаторах. Скрипт готов, на одном тестовом он отработал. Коллега говорит: «Запускай на все, руками мы бы ковырялись три дня».', a: ['Сначала пара рабочих, проверка, потом остальные частями', 'Сразу на все: скрипт не ошибается, в отличие от человека', 'Лучше руками на всех: так каждую ошибку заметишь сам', 'Сразу на все, а копии настроек снять после, для архива'], no: ['Он без ошибок повторит твою ошибку шестьдесят раз за минуту.', 'За три дня руками опечаток будет больше, и коммутаторы выйдут разными.', 'Копия нужна до правки, после неё возвращаться будет некуда.'], why: 'Автоматизация убирает опечатки и делает устройства одинаковыми, но и ошибку разносит мгновенно. Поэтому порядок такой: копия, малая группа, проверка, остальные, и готовый способ вернуть назад. С ACL особенно: им легко закрыть вход самому себе.' },
  { id: 's-ctrl-down', lvl: 2, topic: 'SDN', say: 'Сеть офиса построена на SD-Access, ею управляет Catalyst Center. Ночью сервер с контроллером сгорел. Утром приходят 300 человек. Чего ждать?', a: ['Сеть работает, но менять её и видеть отчёты пока нельзя', 'Сеть стоит: каждый пакет спрашивает дорогу у контроллера', 'Работают только те, кто не выключал компьютер на ночь', 'Коммутаторы вернутся к заводским настройкам и ждут новых'], no: ['Пакеты пересылают сами коммутаторы по своим таблицам.', 'Новых людей проверяет ISE, а адреса раздаёт DHCP. Контроллер в этом не участвует.', 'Настройки уже записаны на коммутаторах и никуда не денутся.'], why: 'В обычной сети ты настраиваешь каждое устройство отдельно, здесь описываешь всё в одном месте, а контроллер раскладывает по устройствам. Пересылка при этом остаётся на них. Правки по SSH мимо контроллера возможны, но потом настройки разойдутся, так что лучше восстановить его из копии.' },
  { id: 's-tf-or-ansible', lvl: 2, topic: 'Ansible и Terraform', say: 'Каждый месяц в публичном облаке надо создать 20 сетей и машин для учёбы, а через неделю всё удалить до последней, чтобы не платить. Нужен инструмент, который сам помнит, что он создал.', a: ['Terraform: он ведёт state и всё уберёт одной командой', 'Ansible: он хранит список созданного у себя в инвентаре', 'Список команд в заметках: вставлять в консоль облака по порядку', 'Git: он помнит каждую версию, вернёшься к пустой, и всё исчезнет'], no: ['Инвентарь это список, куда заходить. Созданное Ansible не запоминает, удаление надо описать отдельно.', 'Один пропущенный пункт, и забытая машина месяц тратит деньги.', 'Git хранит тексты. Файл станет пустым, а машины в облаке останутся.'], why: 'Terraform сравнивает описание, свой state и то, что есть на деле, поэтому знает, что убрать: terraform destroy. Ansible удобнее, когда устройства уже стоят и их надо настроить. Часто берут оба: один создаёт, другой настраивает. State береги, в нём бывают пароли.' },
  { id: 's-ai-predict', lvl: 2, topic: 'ИИ в сетях', say: 'Оптические модули в сети умирают без предупреждения. Есть показания мощности и температуры за два года и даты всех поломок. Хочется узнавать о поломке за неделю до неё. Какой инструмент подойдёт?', a: ['Предиктивный ИИ: он учится на истории и ищет те же признаки', 'Генеративный ИИ: попросить его написать, когда сломается модуль', 'Syslog с уровнем debugging: в нём будет видно каждую мелочь', 'Скрипт, который раз в минуту пингует все порты по очереди'], no: ['Он хорошо пишет тексты и настройки. Дату он сочинит, и звучать она будет уверенно.', 'Журнал пишет о том, что уже случилось, а ты утонешь в строках.', 'Пинг пропадёт вместе с модулем, недели в запасе не будет.'], why: 'Машинное обучение находит в прошлых данных закономерность: мощность неделю ползла вниз, потом отказ. Дальше оно ждёт такой же картины на живых портах. Качество зависит от данных, поэтому сначала проверь прогноз на поломках, которых оно ещё не видело.' },
  { id: 's-ai-config', lvl: 1, topic: 'ИИ в сетях', say: 'Чат с генеративным ИИ за минуту написал ACL для рабочего роутера. Выглядит аккуратно, с комментариями. Окно работ через час. Что сделаешь?', a: ['Разберу каждую строку и прогоню на стенде', 'Вставлю сразу: ошибку роутер сам не примет', 'Спрошу у того же чата, всё ли в нём верно', 'Вышлю чату весь конфиг, пусть сверит сам'], no: ['Роутер отвергнет опечатку, а верную по форме, но вредную строку примет.', 'Он так же уверенно подтвердит и свою ошибку.', 'Там пароли, ключи и адреса. Наружу их без разрешения не шлют.'], why: 'Генеративный ИИ составляет правдоподобный текст и может придумать команду или перепутать маску. Как черновик он экономит время, отвечает же за сеть тот, кто нажал Enter. В ACL проверь порядок строк, wildcard и неявный deny в конце, и держи наготове reload in.' },
],
/* Захват: кадры в виде, который показывает cap.js */
cap: [
  // ---------- уровень 1 ----------
  { id: 'c-syn-silent', lvl: 1, topic: 'TCP и UDP', at: 'Захват на PC1, 192.168.1.20',
    f: [
      { t: 0, src: 'PC1', dst: 'GW', ip: { src: '192.168.1.20', dst: '203.0.113.40' }, tcp: { sp: 51902, dp: 443, fl: 'S', seq: 0, mss: 1460 } },
      { t: 1.001, src: 'PC1', dst: 'GW', ip: { src: '192.168.1.20', dst: '203.0.113.40' }, tcp: { sp: 51902, dp: 443, fl: 'S', seq: 0, mss: 1460 } },
      { t: 3.004, src: 'PC1', dst: 'GW', ip: { src: '192.168.1.20', dst: '203.0.113.40' }, tcp: { sp: 51902, dp: 443, fl: 'S', seq: 0, mss: 1460 } },
      { t: 7.009, src: 'PC1', dst: 'GW', ip: { src: '192.168.1.20', dst: '203.0.113.40' }, tcp: { sp: 51902, dp: 443, fl: 'S', seq: 0, mss: 1460 } } ],
    q: 'Сайт не открывается, браузер долго думает. О чём говорит захват?',
    a: ['SYN или ответ на него теряется в пути', 'На сервере никто не слушает порт 443', 'Компьютер так и не узнал MAC своего шлюза', 'Соединение открылось, но сервер занят'],
    no: ['Тогда сервер сразу прислал бы RST.', 'Без MAC шлюза кадр не ушёл бы, вместо SYN были бы запросы ARP.', 'Открытое соединение начинается с SYN-ACK, а его здесь нет.'],
    why: 'Компьютер повторяет SYN через 1, 2 и 4 секунды, и всё в тишину. Так выглядит фильтр, который молча выбрасывает пакеты, потерянный обратный маршрут или выключенный сервер. Следующий захват сделай у сервера: дошёл ли SYN до него?' },
  { id: 'c-rst', lvl: 1, topic: 'TCP и UDP', at: 'Захват на PC1, 192.168.1.20',
    f: [
      { t: 0, src: 'PC1', dst: '*', arp: { op: 1, sip: '192.168.1.20', tip: '192.168.1.50' } },
      { t: 0.0004, src: 'SRV', dst: 'PC1', arp: { op: 2, sip: '192.168.1.50', tip: '192.168.1.20' } },
      { t: 0.0006, src: 'PC1', dst: 'SRV', ip: { src: '192.168.1.20', dst: '192.168.1.50' }, tcp: { sp: 51910, dp: 445, fl: 'S', seq: 0, mss: 1460 } },
      { t: 0.001, src: 'SRV', dst: 'PC1', ip: { src: '192.168.1.50', dst: '192.168.1.20', ttl: 64 }, tcp: { sp: 445, dp: 51910, fl: 'RA', seq: 1, ack: 1 } } ],
    q: 'Общая папка на 192.168.1.50 не открывается. С чего начать?',
    a: ['Проверить, запущена ли там служба', 'Искать фильтр, который теряет пакеты', 'Проверить кабель и питание сервера', 'Проверить маску и шлюз на компьютере'],
    no: ['Пакеты не теряются: ответ пришёл меньше чем за миллисекунду.', 'Выключенный сервер не ответил бы ни на ARP, ни на SYN.', 'Сервер в той же сети, и оба кадра дошли напрямую.'],
    why: 'RST, ACK в ответ на SYN значит: компьютер на месте, но порт 445 никто не слушает. Служба остановлена или работает на другом порту. Иногда RST шлёт и фильтр, поэтому полезно посмотреть на TTL и MAC отправителя.' },
  { id: 'c-arp-silence', lvl: 1, topic: 'ARP', at: 'Захват на PC1, 192.168.1.20',
    f: [
      { t: 0, src: 'PC1', dst: '*', arp: { op: 1, sip: '192.168.1.20', tip: '192.168.1.1' } },
      { t: 1.002, src: 'PC1', dst: '*', arp: { op: 1, sip: '192.168.1.20', tip: '192.168.1.1' } },
      { t: 2.003, src: 'PC1', dst: '*', arp: { op: 1, sip: '192.168.1.20', tip: '192.168.1.1' } },
      { t: 3.005, src: 'PC1', dst: '*', arp: { op: 1, sip: '192.168.1.20', tip: '192.168.1.1' } } ],
    q: 'Пинг до 8.8.8.8 не идёт. Куда смотреть?',
    a: ['На путь до шлюза: порт, VLAN, адрес .1', 'На маршрут роутера в сторону провайдера', 'На DNS: имя 8.8.8.8 не удалось определить', 'На фильтр, который запрещает ICMP наружу'],
    no: ['До роутера ещё ничего не дошло, его маршруты ни при чём.', '8.8.8.8 это уже адрес, спрашивать имя не нужно.', 'Ни одного пакета ICMP нет, запрещать пока нечего.'],
    why: 'Чтобы выйти наружу, компьютеру нужен MAC шлюза. Он кричит «у кого 192.168.1.1?», и никто не отвечает. Поэтому сам ping даже не отправлен. Проверь, что порт в нужной VLAN, а у роутера действительно такой адрес.' },
  { id: 'c-dns-only', lvl: 1, topic: 'TCP и UDP', at: 'Захват на PC1, 192.168.1.20',
    f: [
      { t: 0, src: 'PC1', dst: 'GW', ip: { src: '192.168.1.20', dst: '8.8.8.8' }, icmp: { type: 8, code: 0, id: 1, seq: 1 } },
      { t: 0.012, src: 'GW', dst: 'PC1', ip: { src: '8.8.8.8', dst: '192.168.1.20', ttl: 117 }, icmp: { type: 0, code: 0, id: 1, seq: 1 } },
      { t: 4.1, src: 'PC1', dst: 'GW', ip: { src: '192.168.1.20', dst: '8.8.8.8' }, udp: { sp: 52311, dp: 53 }, dns: { id: 4660, q: 'bank.example' } },
      { t: 5.103, src: 'PC1', dst: 'GW', ip: { src: '192.168.1.20', dst: '8.8.8.8' }, udp: { sp: 52311, dp: 53 }, dns: { id: 4660, q: 'bank.example' } },
      { t: 7.106, src: 'PC1', dst: 'GW', ip: { src: '192.168.1.20', dst: '8.8.8.8' }, udp: { sp: 52311, dp: 53 }, dns: { id: 4660, q: 'bank.example' } } ],
    q: 'После новых правил на роутере сайты не открываются. Что проверить?',
    a: ['Пропускает ли фильтр UDP 53 и ответы', 'Есть ли у роутера маршрут до 8.8.8.8', 'Пропускает ли фильтр TCP 443 к bank.example', 'Верно ли на компьютере указан адрес шлюза'],
    no: ['Маршрут есть: пинг до 8.8.8.8 вернулся.', 'До TCP дело не дошло, адреса сайта ещё нет.', 'Со шлюзом всё хорошо, через него только что прошёл пинг.'],
    why: 'Сервер на месте, дорога цела, а вопросы DNS уходят в тишину. Разница между ними в протоколе: ICMP пропускают, UDP 53 нет. Частые ошибки в ACL: разрешили DNS только по TCP или забыли, что ответ приходит с порта 53.' },
  // ---------- уровень 2 ----------
  { id: 'c-gw-mac', lvl: 2, topic: 'Ethernet', at: 'Захват на PC1, 192.168.1.20',
    f: [
      { t: 0, src: 'PC1', dst: '*', arp: { op: 1, sip: '192.168.1.20', tip: '192.168.1.1' } },
      { t: 0.0004, src: 'GW', dst: 'PC1', arp: { op: 2, sip: '192.168.1.1', tip: '192.168.1.20' } },
      { t: 0.0006, src: 'PC1', dst: 'GW', ip: { src: '192.168.1.20', dst: '203.0.113.40' }, tcp: { sp: 51920, dp: 443, fl: 'S', seq: 0, mss: 1460 } },
      { t: 0.018, src: 'GW', dst: 'PC1', ip: { src: '203.0.113.40', dst: '192.168.1.20', ttl: 54 }, tcp: { sp: 443, dp: 51920, fl: 'SA', seq: 0, ack: 1, mss: 1460 } },
      { t: 0.0182, src: 'PC1', dst: 'GW', ip: { src: '192.168.1.20', dst: '203.0.113.40' }, tcp: { sp: 51920, dp: 443, fl: 'A', seq: 1, ack: 1 } } ],
    q: 'Сервер в другом городе. Чей MAC стоит в кадрах с его IP-адресом?',
    a: ['Шлюза: MAC живёт только до роутера', 'Сервера: IP и MAC всегда ходят парой', 'Коммутатора: он подставляет свой MAC', 'Провайдера: у него общий MAC на город'],
    no: ['MAC сервера виден только в его собственной сети.', 'Коммутатор второго уровня кадры не переписывает.', 'MAC провайдера увидит только твой роутер, на своём внешнем порту.'],
    why: 'Компьютер видит, что адрес чужой, и отправляет кадр шлюзу. Каждый роутер снимает старый кадр и делает новый со своим MAC. IP-адреса при этом едут от начала до конца, если по пути нет NAT.' },
  { id: 'c-arp-two', lvl: 2, topic: 'ARP', at: 'Захват на PC1, 10.4.0.31',
    f: [
      { t: 0, src: 'PC1', dst: '*', arp: { op: 1, sip: '10.4.0.31', tip: '10.4.0.1' } },
      { t: 0.0005, src: 'GW', dst: 'PC1', arp: { op: 2, sip: '10.4.0.1', tip: '10.4.0.31' } },
      { t: 0.0021, src: 'TV', dst: 'PC1', arp: { op: 2, sip: '10.4.0.1', tip: '10.4.0.31' } },
      { t: 0.0023, src: 'PC1', dst: 'TV', ip: { src: '10.4.0.31', dst: '8.8.8.8' }, icmp: { type: 8, code: 0, id: 1, seq: 1 } },
      { t: 5.01, src: 'PC1', dst: 'TV', ip: { src: '10.4.0.31', dst: '8.8.8.8' }, icmp: { type: 8, code: 0, id: 1, seq: 2 } } ],
    q: 'Интернет то есть, то нет. Что показывает захват?',
    a: ['У адреса шлюза два хозяина в одной сети', 'Шлюз ответил дважды, потому что перегружен', 'Компьютер не дождался ответа ARP от шлюза', 'Сервер 8.8.8.8 отвечает через раз на пинг'],
    no: ['MAC в ответах разные, значит, это два устройства.', 'Ответов пришло даже больше, чем нужно.', 'До 8.8.8.8 пинг не добрался: оба кадра ушли на чужой MAC.'],
    why: 'На один запрос ответили двое, и компьютер запомнил последнего. Пинг ушёл на чужой MAC и там пропал. Найди этот MAC в show mac address-table, порт приведёт к устройству, которому вписали адрес шлюза.' },
  { id: 'c-two-offers', lvl: 2, topic: 'DHCP', at: 'Захват на PC1',
    f: [
      { t: 0, src: 'PC1', dst: '*', ip: { src: '0.0.0.0', dst: '255.255.255.255' }, udp: { sp: 68, dp: 67 }, dhcp: { type: 'Discover', xid: 7001 } },
      { t: 0.002, src: 'BOX', dst: 'PC1', ip: { src: '192.168.0.1', dst: '192.168.0.104', ttl: 64 }, udp: { sp: 67, dp: 68 }, dhcp: { type: 'Offer', xid: 7001, ip: '192.168.0.104', srv: '192.168.0.1', gw: '192.168.0.1', dns: '192.168.0.1', len: 24 } },
      { t: 0.031, src: 'GW', dst: 'PC1', ip: { src: '10.4.0.1', dst: '10.4.0.58', ttl: 255 }, udp: { sp: 67, dp: 68 }, dhcp: { type: 'Offer', xid: 7001, ip: '10.4.0.58', srv: '10.4.0.1', gw: '10.4.0.1', dns: '8.8.8.8', len: 24 } },
      { t: 0.033, src: 'PC1', dst: '*', ip: { src: '0.0.0.0', dst: '255.255.255.255' }, udp: { sp: 68, dp: 67 }, dhcp: { type: 'Request', xid: 7001, ip: '192.168.0.104', srv: '192.168.0.1' } },
      { t: 0.035, src: 'BOX', dst: 'PC1', ip: { src: '192.168.0.1', dst: '192.168.0.104', ttl: 64 }, udp: { sp: 67, dp: 68 }, dhcp: { type: 'ACK', xid: 7001, ip: '192.168.0.104', srv: '192.168.0.1', gw: '192.168.0.1', dns: '192.168.0.1', len: 24 } } ],
    q: 'В офисе сеть 10.4.0.0/24. Почему этот компьютер без программ?',
    a: ['Чужой DHCP-сервер ответил раньше нашего', 'В нашем пуле DHCP кончились адреса', 'Наш роутер выдал адрес не из той подсети', 'Компьютер попросил свой старый адрес'],
    no: ['Наш сервер предложил 10.4.0.58, адреса у него есть.', 'Роутер 10.4.0.1 предложил правильный адрес, просто вторым.', 'Он принял свежее предложение, которое пришло первым.'],
    why: 'На Discover пришли два Offer, компьютер взял первый. 192.168.0.1 похож на домашний роутер, который кто-то включил в офисную розетку. Найди его по MAC, а чтобы не повторялось, включи DHCP snooping: предложения пройдут только с доверенного порта.' },
  { id: 'c-ttl', lvl: 2, topic: 'ICMP', at: 'Захват на PC1, 10.8.1.20',
    f: [
      { t: 0, src: 'PC1', dst: 'GW', ip: { src: '10.8.1.20', dst: '10.8.3.1' }, icmp: { type: 8, code: 0, id: 1, seq: 1 } },
      { t: 0.041, src: 'GW', dst: 'PC1', ip: { src: '10.8.0.2', dst: '10.8.1.20', ttl: 254 }, icmp: { type: 11, code: 0, q: { src: '10.8.1.20', dst: '10.8.3.1', pr: 'icmp' } } },
      { t: 1.004, src: 'PC1', dst: 'GW', ip: { src: '10.8.1.20', dst: '10.8.3.1' }, icmp: { type: 8, code: 0, id: 1, seq: 2 } },
      { t: 1.046, src: 'GW', dst: 'PC1', ip: { src: '10.8.0.2', dst: '10.8.1.20', ttl: 254 }, icmp: { type: 11, code: 0, q: { src: '10.8.1.20', dst: '10.8.3.1', pr: 'icmp' } } } ],
    q: 'До филиала всего два роутера, компьютер шлёт с TTL 128. Что случилось?',
    a: ['Пакет кружит между роутерами, это петля', 'На компьютере стоит слишком маленький TTL', 'Роутер 10.8.0.2 запретил пинг фильтром', 'У 10.8.0.2 нет маршрута до филиала'],
    no: ['128 хватает на любой путь в интернете.', 'Про запрет роутер написал бы type 3, code 13.', 'Без маршрута он написал бы type 3, code 1.'],
    why: 'TTL 128 на двух роутерах не истратить. Значит, пакет много раз прошёл по одним и тем же. Сравни show ip route для этой сети на соседних роутерах: каждый показывает на другого. Обычно виновата забытая статика.' },
  // ---------- уровень 3 ----------
  { id: 'c-pmtud', lvl: 3, topic: 'IPv4', at: 'Захват на сервере, 10.10.0.10',
    f: [
      { t: 0, src: 'GW', dst: 'SRV', ip: { src: '10.10.7.21', dst: '10.10.0.10', ttl: 126 }, tcp: { sp: 51944, dp: 443, fl: 'S', seq: 0, mss: 1460 } },
      { t: 0.0002, src: 'SRV', dst: 'GW', ip: { src: '10.10.0.10', dst: '10.10.7.21' }, tcp: { sp: 443, dp: 51944, fl: 'SA', seq: 0, ack: 1, mss: 1460 } },
      { t: 0.021, src: 'GW', dst: 'SRV', ip: { src: '10.10.7.21', dst: '10.10.0.10', ttl: 126 }, tcp: { sp: 51944, dp: 443, fl: 'A', seq: 1, ack: 1 } },
      { t: 0.08, src: 'SRV', dst: 'GW', ip: { src: '10.10.0.10', dst: '10.10.7.21', df: 1 }, tcp: { sp: 443, dp: 51944, fl: 'A', seq: 1, ack: 1, n: 1460 } },
      { t: 0.0805, src: 'GW', dst: 'SRV', ip: { src: '10.10.0.1', dst: '10.10.0.10', ttl: 255 }, icmp: { type: 3, code: 4, mtu: 1400, q: { src: '10.10.0.10', dst: '10.10.7.21', pr: 'tcp', sp: 443, dp: 51944 } } },
      { t: 0.0809, src: 'SRV', dst: 'GW', ip: { src: '10.10.0.10', dst: '10.10.7.21', df: 1 }, tcp: { sp: 443, dp: 51944, fl: 'A', seq: 1, ack: 1, n: 1360 } } ],
    q: 'Аптека ходит к серверу через туннель. Что произошло в последних трёх кадрах?',
    a: ['Роутер назвал свой MTU, сервер уменьшил сегмент', 'Роутер запретил порт 443, сервер ушёл на другой', 'Роутер разрезал пакет, а сервер собрал его снова', 'Клиент попросил сервер слать медленнее и меньше'],
    no: ['Порт в обоих сегментах прежний, 443.', 'Резать нельзя, на пакете стоит DF. Поэтому роутер его и отбросил.', 'Сообщение прислал 10.10.0.1, это роутер. Клиент молчал.'],
    why: 'Так работает Path MTU Discovery. Пакет в 1500 байт не влез в туннель с MTU 1400, роутер ответил ICMP type 3, code 4 с нужным размером. Сервер убрал 40 байт на заголовки и шлёт по 1360. Если фильтр выбросит этот ICMP, сервер будет повторять 1460 и соединение повиснет.' },
  // ---------- коммутация (1.4) ----------
  { id: 'c-l2-loop', lvl: 2, topic: 'STP', at: 'Захват на PC1, 10.6.0.20',
    f: [
      { t: 0, src: 'PC7', dst: '*', arp: { op: 1, sip: '10.6.0.77', tip: '10.6.0.1' } },
      { t: 0.00004, src: 'PC7', dst: '*', arp: { op: 1, sip: '10.6.0.77', tip: '10.6.0.1' } },
      { t: 0.00008, src: 'PC7', dst: '*', arp: { op: 1, sip: '10.6.0.77', tip: '10.6.0.1' } },
      { t: 0.00012, src: 'PC7', dst: '*', arp: { op: 1, sip: '10.6.0.77', tip: '10.6.0.1' } },
      { t: 0.00016, src: 'PC7', dst: '*', arp: { op: 1, sip: '10.6.0.77', tip: '10.6.0.1' } },
      { t: 0.0002, src: 'PC7', dst: '*', arp: { op: 1, sip: '10.6.0.77', tip: '10.6.0.1' } } ],
    q: 'Сеть лежит, лампы на коммутаторах горят сплошь. Что случилось?',
    a: ['Петля: один и тот же кадр ходит по кругу', 'PC7 сканирует сеть, на нём сидит вирус', 'Роутер 10.6.0.1 выключен, PC7 его ищет', 'В сети два компьютера с адресом 10.6.0.77'],
    no: ['Вирус спрашивал бы разные адреса, а здесь один и тот же.', 'Без ответа компьютер повторяет вопрос раз в секунду, а не каждые 40 микросекунд.', 'Тогда были бы ответы с разных MAC, а здесь отправитель один.'],
    why: 'Шесть одинаковых запросов за доли миллисекунды компьютер не посылает. Широковещательный кадр попал в петлю, и коммутаторы раздают его копии без конца: у Ethernet нет TTL. Найди лишний кабель по порту, где в show mac address-table прыгает адрес, и проверь, что там включён STP.' },
  { id: 'c-dhcp-late', lvl: 3, topic: 'STP', at: 'Захват на PC1, компьютер только что включили',
    f: [
      { t: 0, src: 'PC1', dst: '*', ip: { src: '0.0.0.0', dst: '255.255.255.255' }, dhcp: { type: 'Discover', xid: '0x51c2a907' } },
      { t: 4.1, src: 'PC1', dst: '*', ip: { src: '0.0.0.0', dst: '255.255.255.255' }, dhcp: { type: 'Discover', xid: '0x51c2a907' } },
      { t: 12.3, src: 'PC1', dst: '*', ip: { src: '0.0.0.0', dst: '255.255.255.255' }, dhcp: { type: 'Discover', xid: '0x51c2a907' } },
      { t: 31.2, src: 'PC1', dst: '*', ip: { src: '0.0.0.0', dst: '255.255.255.255' }, dhcp: { type: 'Discover', xid: '0x51c2a907' } },
      { t: 31.203, src: 'GW', dst: 'PC1', ip: { src: '10.6.0.1', dst: '10.6.0.41' }, dhcp: { type: 'Offer', xid: '0x51c2a907', ip: '10.6.0.41', srv: '10.6.0.1', gw: '10.6.0.1' } },
      { t: 31.21, src: 'PC1', dst: '*', ip: { src: '0.0.0.0', dst: '255.255.255.255' }, dhcp: { type: 'Request', xid: '0x51c2a907', ip: '10.6.0.41' } },
      { t: 31.214, src: 'GW', dst: 'PC1', ip: { src: '10.6.0.1', dst: '10.6.0.41' }, dhcp: { type: 'ACK', xid: '0x51c2a907', ip: '10.6.0.41', srv: '10.6.0.1' } } ],
    q: 'Адрес приходит через полминуты после включения. Почему?',
    a: ['Порт без PortFast, STP держал его закрытым', 'DHCP-сервер перегружен и отвечает медленно', 'В пуле мало адресов, сервер ждал свободный', 'Компьютер спрашивал не тот DHCP-сервер'],
    no: ['На дошедший запрос сервер ответил за 3 миллисекунды.', 'Сервер без свободных адресов молчит, он не ждёт.', 'Discover уходит всем, выбрать сервер в нём нельзя.'],
    why: 'Первые три Discover пропали, а четвёртый получил ответ мгновенно. Около 30 секунд порт проходил listening и learning и данные не пропускал. На портах компьютеров включают spanning-tree portfast.' },
  { id: 'c-ttl-exceeded', lvl: 1, topic: 'Маршрутизация', at: 'Захват на PC1, 10.1.0.20, идёт ping 10.4.0.9', f: [{ t: 0, src: 'PC1', dst: 'GW', ip: { src: '10.1.0.20', dst: '10.4.0.9', ttl: 128 }, icmp: { type: 8, id: 1, seq: 31 } }, { t: 0.021, src: 'GW', dst: 'PC1', ip: { src: '10.0.12.2', dst: '10.1.0.20', ttl: 254 }, icmp: { type: 11, code: 0, q: { src: '10.1.0.20', dst: '10.4.0.9', ttl: 1, pr: 'icmp' } } }, { t: 1.01, src: 'PC1', dst: 'GW', ip: { src: '10.1.0.20', dst: '10.4.0.9', ttl: 128 }, icmp: { type: 8, id: 1, seq: 32 } }, { t: 1.031, src: 'GW', dst: 'PC1', ip: { src: '10.0.12.2', dst: '10.1.0.20', ttl: 254 }, icmp: { type: 11, code: 0, q: { src: '10.1.0.20', dst: '10.4.0.9', ttl: 1, pr: 'icmp' } } }, { t: 2.02, src: 'PC1', dst: 'GW', ip: { src: '10.1.0.20', dst: '10.4.0.9', ttl: 128 }, icmp: { type: 8, id: 1, seq: 33 } }, { t: 2.041, src: 'GW', dst: 'PC1', ip: { src: '10.0.12.2', dst: '10.1.0.20', ttl: 254 }, icmp: { type: 11, code: 0, q: { src: '10.1.0.20', dst: '10.4.0.9', ttl: 1, pr: 'icmp' } } }], q: 'Кто отвечает и что это значит?', a: ['Роутер 10.0.12.2: пакет ходит по кругу', 'Компьютер 10.4.0.9: он выключает ping', 'Шлюз PC1: у него нет дороги в 10.4.0.0', 'Роутер 10.0.12.2: пакет слишком большой'], no: ['Ответ пришёл с адреса 10.0.12.2, сам 10.4.0.9 молчит.', 'Без дороги пришло бы Destination unreachable.', 'Про размер сообщает Fragmentation needed, тип 3 код 4.'], why: 'Пакет вышел с TTL 128 и кончился в дороге. Столько роутеров между офисами не бывает, значит, два из них передают пакет друг другу. Дальше tracert 10.4.0.9: повторяющаяся пара адресов и есть место, где смотреть show ip route.' },
  { id: 'c-rt-noroute', lvl: 2, topic: 'Маршрутизация', at: 'Захват на PC1, 10.1.0.20, идёт ping 10.9.0.5', f: [{ t: 0, src: 'PC1', dst: '*', arp: { op: 1, sip: '10.1.0.20', tip: '10.1.0.1' } }, { t: 0.0005, src: 'GW', dst: 'PC1', arp: { op: 2, sip: '10.1.0.1', tip: '10.1.0.20' } }, { t: 0.001, src: 'PC1', dst: 'GW', ip: { src: '10.1.0.20', dst: '10.9.0.5', ttl: 128 }, icmp: { type: 8, id: 1, seq: 40 } }, { t: 0.0016, src: 'GW', dst: 'PC1', ip: { src: '10.1.0.1', dst: '10.1.0.20', ttl: 255 }, icmp: { type: 3, code: 1, q: { src: '10.1.0.20', dst: '10.9.0.5', ttl: 128, pr: 'icmp' } } }, { t: 1.012, src: 'PC1', dst: 'GW', ip: { src: '10.1.0.20', dst: '10.9.0.5', ttl: 128 }, icmp: { type: 8, id: 1, seq: 41 } }, { t: 1.0126, src: 'GW', dst: 'PC1', ip: { src: '10.1.0.1', dst: '10.1.0.20', ttl: 255 }, icmp: { type: 3, code: 1, q: { src: '10.1.0.20', dst: '10.9.0.5', ttl: 128, pr: 'icmp' } } }], q: 'Что проверить первым?', a: ['На шлюзе: show ip route 10.9.0.5', 'На PC1: правильный ли указан шлюз', 'На 10.9.0.5: не закрыт ли там ping', 'На коммутаторе: в той ли VLAN порт PC1'], no: ['Шлюз верный: он ответил на ARP и принял пакет.', 'До 10.9.0.5 пакет ещё не добрался, его вернул первый роутер.', 'С чужой VLAN не было бы и ответа ARP от шлюза.'], why: 'Host unreachable прислал сам шлюз 10.1.0.1, и сразу. Так роутер говорит, что не знает дороги к адресу. Смотри в его таблице и нужную сеть, и Gateway of last resort. Быстрый отказ всегда полезнее тишины: он подписан адресом того, кто отказал.' },
  { id: 'c-rt-proxyarp', lvl: 3, topic: 'Маршрутизация', at: 'Захват на канале R2 - R1, на R2 маршрут по умолчанию через интерфейс', f: [{ t: 0, src: 'R2', dst: '*', arp: { op: 1, sip: '10.0.12.2', tip: '198.51.100.10' } }, { t: 2, src: 'R2', dst: '*', arp: { op: 1, sip: '10.0.12.2', tip: '198.51.100.10' } }, { t: 2.4, src: 'R2', dst: '*', arp: { op: 1, sip: '10.0.12.2', tip: '8.8.8.8' } }, { t: 4.4, src: 'R2', dst: '*', arp: { op: 1, sip: '10.0.12.2', tip: '8.8.8.8' } }], q: 'Почему R2 ищет адреса интернета по ARP?', a: ['В его маршруте нет адреса соседа', 'У R2 неверная маска на канале к R1', 'R1 потерял свой маршрут в интернет', 'На R2 закончилось место в таблице ARP'], no: ['С маской /0 на порту не живут, а адрес канала тут верный.', 'R2 до таблицы R1 ещё не добрался, он не знает, кому отдать кадр.', 'При полной таблице роутер писал бы об этом в лог.'], why: 'Маршрут вида ip route 0.0.0.0 0.0.0.0 Gi0/0 говорит, что любой адрес лежит прямо на этом кабеле, и R2 спрашивает его MAC. Работает это, только пока сосед отвечает за чужие адреса, то есть включён proxy ARP. В Ethernet указывай адрес следующего роутера.' },
  { id: 'c-dns-wrongsrv', lvl: 1, topic: 'DNS', at: 'Захват на PC1. Свой DNS-сервер офиса: 10.1.0.53', f: [{ t: 0, src: 'PC1', dst: 'GW', ip: { src: '10.1.0.22', dst: '8.8.8.8' }, dns: { id: 4112, q: 'bank.example' } }, { t: 0.018, src: 'GW', dst: 'PC1', ip: { src: '8.8.8.8', dst: '10.1.0.22', ttl: 117 }, dns: { id: 4112, q: 'bank.example', a: '198.51.100.20' } }, { t: 3.2, src: 'PC1', dst: 'GW', ip: { src: '10.1.0.22', dst: '8.8.8.8' }, dns: { id: 4113, q: 'crm.example.local' } }, { t: 3.219, src: 'GW', dst: 'PC1', ip: { src: '8.8.8.8', dst: '10.1.0.22', ttl: 117 }, dns: { id: 4113, q: 'crm.example.local', nx: 1 } }], q: 'Банк открывается, crm.example.local нет. Почему?', a: ['PC1 спрашивает не тот сервер DNS', 'Сервер crm.example.local выключен', 'Ответы DNS теряются по дороге к PC1', 'Запись CRM на 10.1.0.53 удалили'], no: ['До самого сервера дело не дошло, PC1 не узнал его адрес.', 'Оба ответа на месте, второй гласит No such name.', '10.1.0.53 никто не спрашивал, в захвате его нет.'], why: 'Внутреннее имя знает только сервер офиса, а PC1 спросил 8.8.8.8. Публичный сервер честно ответил, что такого имени нет. Смотри ipconfig /all, строку DNS Servers, и откуда она взялась: из пула DHCP или вписана вручную.' },
  { id: 'c-dhcp-giaddr', lvl: 2, topic: 'DHCP', at: 'Захват на DHCP-сервере 10.0.0.53', f: [{ t: 0, src: 'GW', dst: 'SRV', ip: { src: '10.1.0.1', dst: '10.0.0.53', ttl: 254 }, dhcp: { type: 'Discover', xid: '0x2f10a8c1', gi: '10.1.0.1' } }, { t: 0.004, src: 'SRV', dst: 'GW', ip: { src: '10.0.0.53', dst: '10.1.0.1' }, dhcp: { type: 'Offer', xid: '0x2f10a8c1', ip: '10.1.0.31', srv: '10.0.0.53', gi: '10.1.0.1', gw: '10.1.0.1' } }, { t: 2.1, src: 'GW', dst: 'SRV', ip: { src: '10.2.0.1', dst: '10.0.0.53', ttl: 254 }, dhcp: { type: 'Discover', xid: '0x77b0c3e2', gi: '10.2.0.1' } }, { t: 6.1, src: 'GW', dst: 'SRV', ip: { src: '10.2.0.1', dst: '10.0.0.53', ttl: 254 }, dhcp: { type: 'Discover', xid: '0x77b0c3e2', gi: '10.2.0.1' } }, { t: 14.2, src: 'GW', dst: 'SRV', ip: { src: '10.2.0.1', dst: '10.0.0.53', ttl: 254 }, dhcp: { type: 'Discover', xid: '0x77b0c3e2', gi: '10.2.0.1' } }], q: 'Сеть 10.1.0.0 адреса получает, 10.2.0.0 нет. Что проверить?', a: ['Есть ли на сервере пул для 10.2.0.0/24', 'Есть ли ip helper-address на шлюзе 10.2.0.1', 'Открыт ли на сервере порт UDP 67', 'Вставлен ли кабель у самого клиента'], no: ['Шлюз переслал запрос, значит, helper-address на месте.', 'Первой сети сервер ответил на том же порту.', 'Запрос клиента уже дошёл до сервера.'], why: 'Роутер пересылает запрос и пишет в него свой адрес, Relay agent IP address. По нему сервер выбирает пул. Для 10.2.0.1 подходящего пула он не нашёл и промолчал. Проверь сам пул, его сеть и маску.' },
  { id: 'c-nat-private', lvl: 2, topic: 'NAT', at: 'Захват на порту провайдера, адрес офиса 203.0.113.2', f: [{ t: 0, src: 'R1', dst: 'ISP', ip: { src: '203.0.113.2', dst: '8.8.8.8', ttl: 127 }, icmp: { type: 8, id: 1, seq: 11 } }, { t: 0.014, src: 'ISP', dst: 'R1', ip: { src: '8.8.8.8', dst: '203.0.113.2', ttl: 118 }, icmp: { type: 0, id: 1, seq: 11 } }, { t: 1.2, src: 'R1', dst: 'ISP', ip: { src: '10.2.0.41', dst: '8.8.8.8', ttl: 127 }, icmp: { type: 8, id: 1, seq: 5 } }, { t: 6.2, src: 'R1', dst: 'ISP', ip: { src: '10.2.0.41', dst: '8.8.8.8', ttl: 127 }, icmp: { type: 8, id: 1, seq: 6 } }, { t: 11.2, src: 'R1', dst: 'ISP', ip: { src: '10.2.0.41', dst: '8.8.8.8', ttl: 127 }, icmp: { type: 8, id: 1, seq: 7 } }], q: 'Почему у 10.2.0.41 нет интернета?', a: ['R1 не перевёл его адрес в NAT', 'У 10.2.0.41 неверно указан шлюз', '8.8.8.8 блокирует пинги из офиса', 'На R1 нет маршрута по умолчанию'], no: ['До R1 и дальше пакет дошёл, шлюз верный.', 'На первый пинг из этого же офиса он ответил.', 'Пакеты уходят к провайдеру, маршрут есть.'], why: 'Частный адрес ушёл в интернет как есть, и ответ на него вернуться не может. Соседняя сеть выходит уже как 203.0.113.2. Смотри на R1 список для NAT, есть ли там 10.2.0.0, и слово ip nat inside на порту этой сети.' },
  { id: 'c-dhcp-nak', lvl: 2, topic: 'DHCP', at: 'Захват на PC1, ноутбук перенесли в другой кабинет', f: [{ t: 0, src: 'PC1', dst: '*', ip: { src: '0.0.0.0', dst: '255.255.255.255' }, dhcp: { type: 'Request', xid: '0x3ab01c55', req: '10.1.0.41' } }, { t: 0.006, src: 'GW', dst: '*', ip: { src: '10.2.0.1', dst: '255.255.255.255', ttl: 255 }, dhcp: { type: 'NAK', xid: '0x3ab01c55', srv: '10.2.0.1' } }, { t: 0.31, src: 'PC1', dst: '*', ip: { src: '0.0.0.0', dst: '255.255.255.255' }, dhcp: { type: 'Discover', xid: '0x3ab01c56' } }, { t: 2.32, src: 'GW', dst: 'PC1', ip: { src: '10.2.0.1', dst: '10.2.0.17', ttl: 255 }, dhcp: { type: 'Offer', xid: '0x3ab01c56', ip: '10.2.0.17', srv: '10.2.0.1', gw: '10.2.0.1' } }, { t: 2.33, src: 'PC1', dst: '*', ip: { src: '0.0.0.0', dst: '255.255.255.255' }, dhcp: { type: 'Request', xid: '0x3ab01c56', req: '10.2.0.17', srv: '10.2.0.1' } }, { t: 2.336, src: 'GW', dst: 'PC1', ip: { src: '10.2.0.1', dst: '10.2.0.17', ttl: 255 }, dhcp: { type: 'ACK', xid: '0x3ab01c56', ip: '10.2.0.17', srv: '10.2.0.1', gw: '10.2.0.1' } }], q: 'Что значит NAK во втором кадре?', a: ['Адрес 10.1.0.41 из прежней сети, тут он не годится', 'На сервере кончились адреса, свободных больше нет вовсе', 'MAC ноутбука запрещён в настройках этого сервера', 'Сервер сломан, ноутбуку нужен другой сервер DHCP'], no: ['Через две секунды сервер выдал 10.2.0.17.', 'Тот же ноутбук тут же получил адрес.', 'Дальше весь обмен прошёл как надо.'], why: 'Ноутбук помнит прошлый адрес и просит его снова. Здесь другая сеть, сервер отказывает, и ноутбук начинает с начала, с Discover. Это обычное дело при переезде, чинить нечего.' },
],
};
})(typeof window === 'undefined' ? globalThis : window);

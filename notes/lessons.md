# Уроки по темам CCNA: передача между тредами
Просьба владельца 26.12.2026: уроки вида NAT, DNS, ACL по всем темам CCNA («не помню, как это решать»). Один тред ведёт одну группу тем. Кнопку в тикетах владелец отменил сам, не добавлять. Экономно, но без потери качества.
**Читать**: этот файл, `AGENTS.md`, в `lessons.js` шапку и один урок-образец. Остальное через grep.

## Готово
- Старые 9: start, addr, gw, vlan, dhcp, dns, nat, order, acl (сеть кофейни).
- 26.12, раздел VPN: gre, ipsec (crypto map), greipsec, vpnfix (четыре поломки подряд).
- Волна 4 аудита, 7 практикумов на двух языках. В сети floor проходят stp, lacp и portsec, в sites проходят ospf и ipv6, в gateways проходит hsrp, в radio проходит wlan. Всего 20 уроков.
- В новых практикумах шаг с проверкой вывода требует ожидаемого результата. При ошибке можно исправить сеть вручную или воспользоваться кнопкой помощи.

## Как сделать урок
- Образец сборки с нуля: `greipsec`. Образец поиска поломки: `vpnfix`. Вставлять в конец `LESSONS`, раздел в списке задаёт `g: [рус, англ]`.
- Сеть: кофейня (`k` = номер тикета) или своя из `LABS` (`lab: 'vet'`, `k: 0`). Для новой темы проще своя сеть на 4-6 устройств. Английские подписи в `EN.<id>` тут же в lessons.js. `apply` это поломка или заготовка.
- Шаг: `do`, `dev`, `c`, потом `out` (вывод), `test` (массив проверки или функция `n => ...`), `q` (первый ответ верный), `ok`. `hide: 1` прячет команды под кнопку: ставь там, где игрок уже делал это один раз и должен вспомнить.
- Правило владельца (26.12): всё, что настроено заранее, урок называет абзацем «Что уже готово» в конце чтения и ещё раз в первом шаге. Двусторонние вещи (туннель, IPsec, транк, OSPF) игрок настраивает с обеих сторон: первую по командам, вторую по памяти (`hide`). Один конец сам не поднимается, это надо показать.
- Ритм: симптом, посмотреть, понять, сделать руками, повторить по памяти на втором устройстве, проверить. 9-17 коротких шагов. В `ok` пиши, как прочитать вывод и какая ошибка бывает в тикетах.
- Сначала прогони все команды будущего урока в node (`NetSim.make(LABS[0], 0)`, `new NetSim.Cli(n, 'R1').run('...')`) и пиши `out` по настоящему выводу.
- Проверка: `node check-lessons.js`, `test/lessons.mjs` (и с GLANG=en), `test/lessons2.mjs`.

## Что было неудобно
- На iPhone больше 6 строк команд не помещаются: список прокручивается сам, но лучше делить шаг.
- `test: ['has', ...]` засчитывает шаг по одной строке, ошибка в соседней проходит. Для настройки из нескольких строк пиши функцию.
- Последней командой шага настройки ставь `end`: шаг ждёт выхода из режима настройки, иначе засчитается раньше последней строки. test/lessons.mjs это ловит, вводя команды по одной.
- Шаг с `test` не должен быть пройден заранее, check-lessons это ловит.

## 28.12.2026, группы 1-8
Добавлено 17 уроков с 165 шагами, всего 37 уроков на русском и английском. Автоматизация и VLSM сочетают вопросы и проверку в консоли. Внешние API и инструменты не запускаются. При повторе по памяти лучший результат хранится в les.best по id урока. Помощь или неверный ответ снимают один самостоятельный шаг, повтор за опыт не засчитывается. Разбор открывается после завершения. У тикетов и проекта есть повторный просмотр через журнал.

Темы практикумов
1. Коммутация: транки и native VLAN, inter-VLAN (подынтерфейсы и SVI).
2. Маршрутизация: таблица, AD и самый длинный префикс, статика и плавающий маршрут.
3. Адреса: разбиение на подсети и VLSM.
4. Безопасность: DHCP snooping, DAI, SSH и пароли, AAA и 802.1X.
5. Службы: NTP, syslog, SNMP, QoS, копии конфигурации по TFTP/FTP, проброс портов и static NAT.
6. Порты и кабели: duplex, счётчики ошибок, PoE. Кадры и ARP. TCP и UDP встречаются в уроках по службам.
7. Wi-Fi: режимы точек, каналы.
8. Автоматизация: JSON, REST, Ansible, Terraform, SDN (больше чтение и вопросы, чем консоль).
Вне CCNA, но есть в тикетах: BGP, VRRP, VRF. Уроки после экзамена или по просьбе.
Самым последним этапом: новые картинки школы (`campus`), косметика.

Публикация: только из ветки `main`, порядок в AGENTS.md, раздел «Где правда».


## Сверка практикумов и консоли
- [Обратная зона IPv4](https://www.rfc-editor.org/rfc/rfc1035#section-3.5), [ipconfig macOS](https://github.com/apple-oss-distributions/bootp/blob/main/ipconfig.tproj/client.c). Интерактивный nslookup поддерживает имя или адрес, выбор сервера, типы A и AAAA, exit.
- Cisco о [маршрутизации между VLAN](https://www.cisco.com/c/en/us/support/docs/lan-switching/inter-vlan-routing/14976-50.html), [выборе маршрута](https://www.cisco.com/c/en/us/support/docs/ip/enhanced-interior-gateway-routing-protocol-eigrp/8651-21.html) и [MACFLAP](https://www.cisco.com/c/en/us/support/docs/ip/syslog/221140-troubleshoot-mac-address-flap-notificati.html).
- Cisco о [DAI](https://www.cisco.com/c/en/us/support/docs/switches/lan-switch-software/222274-troubleshoot-dynamic-arp-inspection-dai.pdf), [SSH](https://www.cisco.com/c/en/us/support/docs/security-vpn/secure-shell-ssh/19143-ssh-faq.pdf), [QoS](https://www.cisco.com/c/en/us/td/docs/routers/ios/config/17-x/qos/b-quality-of-service/m_qos-scheduling.html) и [копировании конфигураций](https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/fundamentals/command/Cisco_IOS_Configuration_Fundamentals_Command_Reference/C_commands.html).
- [PATCH](https://www.rfc-editor.org/rfc/rfc5789), [terraform plan](https://developer.hashicorp.com/terraform/cli/commands/plan), [режим проверки Ansible](https://docs.ansible.com/ansible/latest/playbook_guide/playbooks_checkmode.html).

## Автоматизация сети
После вводного урока добавлены четыре практикума, всего в игре 41 урок. После lessons.js загружается automation.js. В пяти уроках 20 шагов work с редактором, проверкой и ответом учебного контроллера. Он поддерживает ограниченный набор шаблонов, без внешних вызовов. Задания меняют конфигурацию сети sites, а show и ping проверяют её. Для повторного воспроизведения шага используется эквивалент IOS в c.
- На странице Ansible можно скачать hosts.ini, preview.yml и links.yml. В свободном запуске меняются description, переменные peer и inventory_hostname, --limit, --check и --diff. Сеть свободного запуска отделена от прогресса урока.
- Для прогона пяти уроков на двух языках запускай ONLY_LABS=automation,yang,ansible,netconf,restconf npm run test:ui -- lessons. Добавь WEBKIT=1 для проверки в WebKit.
- yang. Снимок интерфейса, конфигурация и фактическое состояние. [RFC 8343](https://www.rfc-editor.org/rfc/rfc8343#section-4), [RFC 7951](https://www.rfc-editor.org/rfc/rfc7951#section-5.4).
- ansible. Переменные, выбор узла, check, diff и повторное применение. [ios_interfaces](https://docs.ansible.com/ansible/latest/collections/cisco/ios/ios_interfaces_module.html).
- netconf. Возможности сервера, блокировка, проверка candidate и commit. [RFC 6241](https://www.rfc-editor.org/rfc/rfc6241#section-8.3).
- restconf. Ключ в пути, обычный PATCH, If-Match, 412 и 204. [RFC 8040](https://www.rfc-editor.org/rfc/rfc8040#section-4.6).

## Экзаменационная практика

Теперь 48 уроков. Семь новых практикумов содержат 48 шагов на русском и английском. Это выборка тем, а не полный курс или копия экзамена.

- [CCNA 200-301 v1.1](https://learningcontent.cisco.com/documents/marketing/exam-topics/200-301-CCNA-v1.1.pdf). discovery сопоставляет CDP, LLDP и состояние STP. returnPath показывает таймаут до появления обратного маршрута. [Руководство Cisco по CDP и LLDP](https://www.cisco.com/c/en/us/td/docs/switches/lan/c9000/lyr2-fwd/cdp-lldp-mac-udld/cdp-lldp-mac-udld-configuration-guide.pdf).
- [ENCOR 350-401 v1.2](https://learningcontent.cisco.com/documents/marketing/exam-topics/350-401-ENCORE-v1.2.pdf). areas связывает две LAN через area 0. ebgp проверяет прямое соседство, число принятых префиксов и маршрут. [BGP в IOS XE](https://www.cisco.com/c/en/us/td/docs/routers/ios-xe/ip-routing/b-ip-routing/m_irg-basic-net-0.html).
- [CCNA Automation 200-901](https://learningcontent.cisco.com/documents/marketing/exam-topics/200-901-CCNAAUTO_v.1.1.pdf). pythonJson, gitReview и dockerReport используют один снимок и отчёт. В игре пошаговый режим принимает команды по шаблону. В самостоятельной практике Docker можно изменить JSON, собрать образ, запустить именованный контейнер, проверить статус и журнал. Нет доступа к хосту, реестру и настоящему Docker Engine. [Dockerfile](https://docs.docker.com/reference/dockerfile/).
- Прогон семи уроков на обоих языках — ONLY_LABS=discovery,returnPath,areas,ebgp,pythonJson,gitReview,dockerReport npm run test:ui -- lessons. Для WebKit добавь WEBKIT=1.

Кандидаты на следующие уроки по результатам сверки с программами Cisco

1. CCNA. Выбор корневого моста при равных приоритетах, отдельная диагностика IPv6 ND и SLAAC, проверка SSID и аутентификации клиента.
2. ENCOR. Выбор пути BGP между двумя соседями, проверка VRF, SPAN и IP SLA с отказом основного канала.
3. Автоматизация. Запрос через Python requests, пагинация, обработка HTTP 429, тесты API с подменой ответов, монтирование входных данных в Docker только для чтения.

## 29.12.2026 · Диагностика и автоматизация

Всего 54 урока. В шести новых практикумах 42 шага на русском и английском.

- traceMac · по ARP, таблицам MAC и CDP до порта на втором коммутаторе. [Cisco Catalyst](https://www.cisco.com/c/en/us/support/docs/lan-switching/spanning-tree-protocol-stp-8021d/221722-troubleshoot-mac-flaps-loop-on-cisco-cat.pdf#page=4)
- slaac · IPv6 в сети с IPv4, RA, SLAAC и проверка соседей. [Cisco IPv6](https://www.cisco.com/c/en/us/td/docs/ios/ipv6/configuration/guide/ipv6-xe-16-book-cat8000/m_ip6-addrg-bsc-con.html), [RFC 4862](https://www.rfc-editor.org/rfc/rfc4862)
- vrrpTie · действующий Master при равном приоритете и переход роли при изменении приоритета. [Cisco VRRP](https://www.cisco.com/c/en/us/td/docs/routers/ios-xe/network-services/network-services/m_fhrp-vrrpv3-xe.html), [RFC 9568 §6.4](https://www.rfc-editor.org/rfc/rfc9568#section-6.4)
- slaTrack · [Cisco IP SLA](https://www.cisco.com/c/en/us/td/docs/routers/ios-xe/ip-addressing/ip-addressing/m_sla_icmp_echo.html), потеря Echo при работающем интерфейсе и возврат основного маршрута. Модель пересчитывает состояние сразу.
- pagination · [Requests](https://requests.readthedocs.io/en/stable/user/quickstart/) и два локальных JSON-файла. Номера страниц и null определены этим учебным API.
- dockerMount · [Docker bind mounts](https://docs.docker.com/engine/storage/bind-mounts/), сравнение трёх запусков. В мастерской команды и код проверяются по шаблонам, Python и Docker моделируются.

## 31.12.2026 · Маршрутизация, поиск поломок

Всего 57 уроков. Уроки ospf и hsrp сверены с Cisco, их команды и тексты верны, исправлен симулятор под ними. Базовая статика уже была (returnPath, prefix, floating), поэтому добавлены три урока по образцу vpnfix.

- stfix, сеть depot. Маршрут есть в конфигурации, но не в таблице, маска обратного маршрута, маршрут по умолчанию, выход только через Ethernet. [Next hop в статике](https://www.cisco.com/c/en/us/support/docs/dial-access/floating-static-route/118263-technote-nexthop-00.html), [шлюз по умолчанию](https://www.cisco.com/c/en/us/support/docs/ip/routing-information-protocol-rip/16448-default.html).
- ospffix, сеть sites. passive, area, таймеры, MTU, забытый network. [Проблемы соседства](https://www.cisco.com/c/en/us/support/docs/ip/open-shortest-path-first-ospf/13699-29.html).
- hsrpfix, сеть uplinks. Разные группы, track на аплинке, preempt с обеих сторон. [Preempt и track](https://www.cisco.com/c/en/us/support/docs/ip/hot-standby-router-protocol-hsrp/13780-6.html), [равный приоритет и decrement 10](https://www.cisco.com/c/en/us/td/docs/routers/ios/config/17-x/ntw-servs/b-network-services/m_fhp-hsrp-0.html).

Исправлено в симуляторе
- При разном MTU сторона с большим значением стоит в EXCHANGE, с меньшим в EXSTART, раньше обе были в EXSTART. [Cisco 13684](https://www.cisco.com/c/en/us/support/docs/ip/open-shortest-path-first-ospf/13684-12.html). Подправлены тексты dc-7 и logist-5.
- `mismatch area ID` пишет только сторона вне area 0, текст как у Cisco. [Cisco 6154](https://www.cisco.com/c/en/us/support/docs/ip/open-shortest-path-first-ospf/6154-19.html).
- ADJCHG называет причину потери соседа, и её видно в журнале обоих роутеров. HSRP пишет смену роли в консоль и журнал. `show standby` показывает виртуальный MAC, таймеры, приоритет соседа, имя группы и настоящий configured priority.
- В таблице маршрутов `1 subnets`, как печатает IOS.

Не подтверждено, оставлено как было
- `show ip route <адрес>`: IOS различает `% Subnet not in table` и `% Network not in table`, игра всегда пишет второе. Строка в скобках про маршрут по умолчанию это подсказка игры, в IOS её нет.
- `show ip route ospf`: игра считает в заголовке только показанные подсети, настоящий IOS, похоже, все подсети этой сети. Документа с точным примером не нашлось.
- Как именно IOS пишет причину, когда MTU меняют на уже поднятом соседстве. Игра рвёт его сразу.

Следующие этапы, факты ещё не сверены
1. Уроки stp, lacp, portsec из волны 4. Практикумы от 28 и 29.12 сверял со ссылками их автор, отдельной проверки не было.
2. Уроки ipv6 и wlan.
3. `set pfs` только на одном конце туннеля, предел 20 пакетов у Windows `ping -n` в игре.

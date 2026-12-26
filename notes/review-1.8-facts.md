# Ревью 1.8: факты и реализм (этапы 1.3-1.7)

Проверялась копия /tmp/qa18 от 25.12.2026. Прочитаны русские тексты всех карточек от 1.3 (19 line, 28 read, 12 pairs, 26 sit, 18 cap), 18 тикетов и 32 звонка этапов 1.3-1.7. Английский сверен только там, где есть находка. Сеть прогонялась через `sh.js` и свои скрипты в /tmp/rev-facts.

Страницы Cisco читались через WebFetch: он отдаёт пересказ с цитатами, а не полный текст. Там, где вывод мой, а не из документа, это сказано.

Второго верного ответа в карточках не нашлось. Неверно отмеченных ответов тоже.

## 1. Неверный факт

### 1.1 `logist-w11`, say: сайты не открываются, а клиент говорит, что открываются
- **Цитата:** «„Саутгейт“ с утра без складской программы, а сайты у них открываются.»
- **Как на самом деле:** сеть 10.30.20.0/24 пропала из OSPF, R1 обратной дороги не знает и шлёт ответы провайдеру. DNS склада стоит в офисе (10.30.10.15), поэтому и имена не разрешаются.
- **Проверка:** `web SKL2 epl.example`, `web SKL2 wms…` и `ping SKL2 8.8.8.8` не проходят на всех стадиях с 0 по 13. `curl https://epl.example` пишет Could not resolve host.
- **Вред:** звонок уводит искать не там и учит, что без обратного маршрута интернет работает.
- **ru say:** `«Саутгейт» с утра и без складской программы, и без сайтов. Ночью Тайлер приводил настройки складов к единому виду, «чтобы красиво». Клянётся, что ни один адрес не поменял.`
- **en say:** `Southgate has had neither the warehouse app nor any websites since this morning. Last night Tyler was making the warehouse configs uniform, "so they look nice". He swears he didn't change a single address.`
- **ru why**, вместо «Сосед при этом в FULL.»: `Сосед при этом в FULL. Запросы со склада уходят, а ответам вернуться некуда: офис не знает дороги в эту сеть. Поэтому нет ни программы, ни сайтов.`
- **en why**, вместо «The neighbor is still FULL.»: `The neighbor is still FULL. Requests leave the warehouse, but the replies have no way back: the office has no route to that network. So neither the app nor the websites work.`

### 1.2 `dc-w12`, why: у стороны PAgP порты не suspended
- **Цитата:** «Протоколы разные, и канал не собирается: оба порта ушли в suspended»
- **Как на самом деле:** suspended (s) показывает сторона LACP, DSW1. Порт PAgP без ответа от PAgP становится независимым (I) и живёт как обычный порт.
- **Источник:** Catalyst 2960, IOS 15.2(2)E, Configuring EtherChannels: https://www.cisco.com/c/en/us/td/docs/switches/lan/catalyst2960/software/release/15-2_2_e/configuration/guide/b_1522e_2960_2960c_2960s_2960sf_2960p_cg/b_1522e_2960_2960c_2960s_2960sf_2960p_cg_chapter_0100101.html (независимое состояние у PAgP; LACP standalone-disable включён по умолчанию)
- **ru:** `Протоколы разные, и канал не собирается: первое ядро не слышит LACP и держит свои порты в suspended (s), у второго они остались поодиночке (I), а копии идут в обход через этажный коммутатор.`
- **en:** `The protocols differ, so the channel doesn't form: core 1 hears no LACP and keeps its ports suspended (s), on core 2 they are left stand-alone (I), and the copies take a detour through an access switch.`
- **Движок:** `show etherchannel summary` на DSW2 пишет `Po1(SD) PAgP Gi0/1(s) Gi0/2(s)`, нужно `Gi0/1(I) Gi0/2(I)`. То же правило в notes/stage-1.4.md: «LACP против PAgP … s» и «оба порта s» у active против desirable.

### 1.3 Движок, `logist-12`: при разном типе сети сосед показан неверно
- **Что видно:** R1 (point-to-point) показывает `10.30.0.2 0 FULL/  -`, R2 (broadcast) показывает `10.30.0.1 1 FULL/  -`.
- **Как на самом деле:** на стороне broadcast стоит FULL/BDR или FULL/DR. Два независимых вывода: https://netdevops.me/2015/ospf-neighbors-on-a-point-to-broadcast-network/ и https://www.n-study.com/ospf-detail/ospf-misconfiguration-casestudy-part04/ (`3.3.3.3 1 FULL/BDR` против `4.4.4.4 0 FULL/  -`).
- **Вред:** игра спорит сама с собой. LIFE этого тикета и карточка `r-ospf-nettype` учат ловить поломку как раз по этой разнице, а в консоли её нет.
- **Правка:** cli.js, строка 817 в копии, `RL` и `role2`. Прочерк определяет тип СВОЕГО порта, а не соседа. На R2 должно быть `10.30.0.1 1 FULL/BDR`. Тексты верны, менять не надо.
- **Повтор:** `node sh.js logist 11 R1 'sh ip ospf neighbor' R2 'sh ip ospf neighbor'`. В живой папке ошибка та же.

## 2. Вводит в заблуждение

### 2.1 `college-2`: после `no-autoconfig` старый адрес сам сразу не исчезнет
- **Что в игре:** адрес SLAAC пропадает сразу после команды, в тексте об этом ни слова.
- **Как на самом деле:** RA без флага A новых адресов не создаёт, но уже составленный адрес живёт до конца своего срока. По умолчанию в IOS это 30 дней valid и 7 дней preferred. Для требования страховой это главный подвох: Гейл ещё неделю может ходить с адреса, которого нет в списке.
- **Источники:** RFC 8978, https://www.rfc-editor.org/rfc/rfc8978.html (до 7 дней до deprecated, до 30 дней до удаления; чужое RA не сокращает срок ниже двух часов); сроки IOS в записи `ipv6 nd prefix`: https://www3-realm.cisco.com/en/US/docs/ios-xml/ios/ipv6/command/ipv6-i3.pdf
- **ru life**, после «ставь M и убирай A.»: `Адрес, который компьютер уже составил, сам сразу не уйдёт: по умолчанию он живёт до 30 дней. Поэтому после правки компьютеры перезагружают или выключают и включают адаптер.`
- **en life**, после «set M and drop A.»: `An address the computer has already built won't go away at once: by default it lives for up to 30 days. So after the change you reboot the computers or turn the adapter off and on.`
- Движок можно не трогать, если фраза будет.

### 2.2 `clinic-16`, подсказка 3 и life: сначала очисти старую аренду
- **Цитата:** «ip dhcp pool ENDO, затем client-identifier 019c.7bef.2461.d0. На компьютере ipconfig /renew.»
- **Как на самом деле:** у новой карты уже есть автоматическая аренда. Cisco велит узнать номер из `show ip dhcp binding`, выполнить `clear ip dhcp binding <адрес>` и только потом писать закрепление. Одного `/renew` может не хватить: он просит продлить прежний адрес (это мой вывод из порядка DHCP).
- **Источник:** https://www.cisco.com/c/en/us/support/docs/ip/dynamic-address-allocation-resolution/226237-operate-a-robust-ios-xe-dhcp-server.html
- **ru hint 3:** `Номер это 01 и MAC карты. На R1 посмотри в show ip dhcp binding, какой адрес у компьютера сейчас, и сбрось его: clear ip dhcp binding АДРЕС. Потом ip dhcp pool ENDO и client-identifier 019c.7bef.2461.d0. На компьютере ipconfig /release и ipconfig /renew.`
- **en hint 3:** `The number is 01 plus the card's MAC. On R1 find the computer's current address in show ip dhcp binding and drop it: clear ip dhcp binding ADDRESS. Then ip dhcp pool ENDO and client-identifier 019c.7bef.2461.d0. On the computer, ipconfig /release and ipconfig /renew.`
- Решение без clear пусть проходит и дальше. Проверь только, что `clear ip dhcp binding` с адресом и `/release` в консоли работают.

### 2.3 `pharma-14`, why и подсказки 1-2: первым ломается обмен ключами, а не ESP
- **Цитата:** «страницы Мирьям, но заодно и ключи UDP 500, и пакеты ESP от аптек и склада. До самого HQ они не доходят, и туннели падают.»
- **Как на самом деле:** сам вывод верен, такая строка туннели убивает. Но по порядку Cisco на пути снаружи внутрь расшифровка идёт раньше NAT, поэтому про ESP написано слишком смело. Наверняка уходит серверу IKE, UDP 500. Туннели живут, пока действуют старые ключи, и пропадают по очереди (последнее мой вывод). Это совпадает со словами клиента «одна за другой» и спорит с подсказкой 1 «упало сразу».
- **Источники:** порядок NAT: https://www.cisco.com/c/en/us/support/docs/ip/network-address-translation-nat/6209-5.html ; случай, когда статический NAT на адрес порта забрал UDP 500 и site-to-site на роутере упал: https://community.cisco.com/t5/vpn/port-forwarding-for-anyconnect-having-an-impact-on-ipsec/m-p/3704382
- **ru why**, вместо от «Всё, что приходит» до «туннели падают.»: `То, что приходит на него снаружи, роутер переписывает на 10.10.0.10 и отправляет внутрь: страницы Мирьям, но заодно и обмен ключами, UDP 500, от аптек и склада. Договориться о новых ключах с HQ больше нельзя, и туннели падают один за другим.`
- **en why**, вместо от «Everything that arrives» до «tunnels go down.»: `What arrives there from outside gets rewritten to 10.10.0.10 and sent inside: Miriam's pages, but also the key exchange, UDP 500, from the pharmacies and the warehouse. They can no longer agree on new keys with HQ, and the tunnels go down one after another.`
- **ru hint 1**, начало: `Упало всё шифрованное, а настройки шифрования не трогали.` **en:** `Everything encrypted went down, and nobody touched the encryption.`
- **ru hint 2**, конец: `Что станет с ключами, которые приходят на 203.0.113.2, UDP 500?` **en:** `What happens to the key exchange that arrives at 203.0.113.2 on UDP 500?`
- **Движок, тот же тикет:** на HQ `show crypto session` пишет UP-ACTIVE у всех четырёх соседей и QM_IDLE в `show crypto isakmp sa`, а AP1 в ту же минуту показывает `MM_NO_STATE … (deleted)`, и проверки «канал зашифрован» красные. HQ должен показывать DOWN и MM_NO_STATE.
- **Там же:** AP1 показывает соседа OSPF на Tunnel1 как `INIT/DROTHER`. Туннель это point-to-point, DR там не бывает: писать `INIT/  -`, а раз GRE не проходит, строки быть не должно совсем.

### 2.4 `dc-15`: «запаса у меня нет» неправда, и why это не поправляет
- **Цитата:** «Если сейчас упадёт ядро 2, запаса у меня нет»
- **Как на самом деле:** линия со стоимостью 1000 остаётся в OSPF и принимает трафик, когда дешёвый путь пропал. Проверено: при погашенных портах DSW2 на DSW1 появляется `0.0.0.0/0 via 10.0.1.1, Gi0/24`, и SITE пингует интернет. Клиент ошибаться может, но разбор обязан это сказать: высокая цена не выключает линию.
- **ru why**, в конец: `И Дэн зря боялся остаться без запаса: дорогая линия не выключена, при отказе ядра 2 OSPF сразу пошёл бы по ней. Плохо то, что она пустует, пока соседняя забита.` Имя подставь то, под которым клиент dc живёт в игре, или напиши «клиент».
- **en why**, в конец: `And the fear of having no spare was misplaced: an expensive line isn't switched off, and if core 2 died OSPF would move to it. The bad part is that it sits idle while the other one is full.`

## 3. Нереалистично

### 3.1 `college-5`: верный ремонт политикой не принимался
- **Что было:** в копии `ipv6 nd raguard policy H`, `device-role host` и `ipv6 nd raguard attach-policy H` дают Invalid input. Это основной способ в документации, а голая `ipv6 nd raguard` сделает то же самое, роль по умолчанию host.
- **Источники:** https://networklessons.com/ipv6/ipv6-ra-guard , https://community.cisco.com/t5/networking-knowledge-base/ipv6-ra-guard/ta-p/3124519
- **Сейчас:** в живой папке инженер это уже сделал, политика на четырёх портах закрывает тикет. Осталось упомянуть её в тексте.
- **ru hint 3**, в конец: `Можно и политикой: ipv6 nd raguard policy, device-role host, а на портах ipv6 nd raguard attach-policy.`
- **en hint 3**, в конец: `A policy works too: ipv6 nd raguard policy, device-role host, and ipv6 nd raguard attach-policy on the ports.`

### 3.2 `pharma-w11`, движок: после `clear ip dhcp conflict *` касса получает адрес работающего чекера
- **Что видно:** `ipconfig /renew` на K3 даёт 10.10.3.21, список конфликтов пуст. Why при этом говорит «поможет до первой проверки».
- **Как на самом деле:** сервер пингует адрес перед выдачей, чекер ответит, и все пять вернутся в список. Источник: https://blog.ipspace.net/2007/08/dhcp-conflict-logging-true-story/
- **Правка:** пока чекеры «работают», после clear при первом же запросе снова класть .21-.25 в конфликты, а кассе оставлять 169.254. Тикет при этом и так не закрывается, проверка ловит. Текст верен.

## 4. Мелочи

### 4.1 `s-icmp-off`, say
- **Цитата:** «большие файлы виснут на первом мегабайте». Не пройдёт уже первый полный сегмент, около 1,5 КБ. Это же показывает ваша карточка `c-pmtud`.
- **ru:** `мелкие страницы открываются, а большие файлы виснут в самом начале` **en:** `big files hang right at the start`

### 4.2 `s-v6-android`, why: ответ верен, но с конца 2025 года есть исключение
- Android 11 и новее умеет DHCPv6 Prefix Delegation: телефон просит целый префикс. Отдельный адрес по DHCPv6 этим не появился. Источник: https://android-developers.googleblog.com/2025/09/simplifying-advanced-networking-with.html
- **ru why**, после «намеренно.»: `С конца 2025 года телефон умеет попросить у DHCPv6 целый префикс, но такая раздача в гостевых сетях редкость.` **en**, после «on purpose.»: `Since late 2025 a phone can ask DHCPv6 for a whole prefix, but guest networks rarely offer that.` Слово «редкость» моя оценка, источника нет.

### 4.3 `p-v6-types`: 2001:db8 из интернета не виден
- **Цитата:** «Глобальный, виден из интернета» у 2001:db8:5:10::50. Блок 2001:db8::/32 отдан под документацию, RFC 3849: https://www.rfc-editor.org/rfc/rfc3849
- **ru:** `Глобальный (сам блок 2001:db8 только для примеров)` **en:** `Global (the 2001:db8 block itself is for examples only)`

## 5. Ответы на отдельные сомнения

| Вопрос | Итог |
|---|---|
| on/on по одной стороне | Верно. Пока вторая сторона не в канале, STP видит петлю, и порты уходят в err-disabled channel-misconfig. Игра так и делает, если снять `channel-group` на втором конце: CORE Gi0/4-5 гаснут, shutdown и no shutdown собирают канал. Cisco советует сначала погасить порты: https://www.cisco.com/c/en/us/support/docs/lan-switching/etherchannel/12033-89.html |
| `no ipv6 unicast-routing` и OSPFv3 | Влияет. Справочник: команда «removes all IPv6 routing protocol entries from the IPv6 routing table» (https://www3-realm.cisco.com/en/US/docs/ios-xml/ios/ipv6/command/ipv6-i5.html). В игре так: соседа и маршрутов O нет, статика и connected на месте. Удаляет ли IOS ещё и строки `ipv6 router ospf` из конфигурации, документ не говорит, подтверждения я не нашёл. `college-w1` чинится одной строкой, это оставить |
| `ipv6 nd raguard` без политики | Работает, роль host. См. 3.1 |
| `ipv6 nd prefix default no-autoconfig` | В справочнике сроки стоят перед `no-autoconfig`: `ipv6 nd prefix default 14400 14400 no-autoconfig`. Тексты игроку так и пишут. Короткую форму из notes/stage-1.5-1.7.md игроку не показывать; принимают ли её новые версии, не подтверждено |
| Конфликты DHCP | Верно: пинг перед выдачей, адрес в списке, обратно только через clear. См. 3.2 |
| NAT 1:1 на адрес роутера и IPsec | Верно, туннели ломает. Механизм уточнить, см. 2.3 |
| Второй DNS в Windows | `clinic-w21` верна. Microsoft: клиент не идёт к следующему серверу, если ответ отрицательный, и пробует его, только когда первый недоступен: https://learn.microsoft.com/en-us/troubleshoot/windows-server/networking/dns-client-resolution-timeouts |

**Ремонт симптома не проходит, проверено:** снять фильтр (`clinic-13`), убрать запасной маршрут (`clinic-15`), статика вместо OSPF (`logist-12`), включить CDP обратно (`campus-15`), погасить порт 4 или защитить только его (`college-5`), DNS мимо роутера (`pharma-15`). **Другой верный ремонт проходит:** desirable на одном конце в `clinic-14`, проброс через адрес вместо interface в `pharma-14`.

## 6. Покрытие CCNA v1.1, темы части 1

Счёт по текстам задач и карточек, поиск по словам. Темы экзамена взяты с https://computingforgeeks.com/ccna-exam-topics/ (пересказ официального списка).

**Нет совсем:**
1. **BPDU Filter** (2.5, назван прямо). topics.md отмечает 2, а в карточках и задачах его нет. Нужна карточка: чем опасен на порту и чем отличается от BPDU Guard.
2. **Состояние discarding в Rapid PVST+** (2.5) и соответствие старым blocking, listening. Есть только `p-stp-terms` со словом Learning.
3. **Anycast** (1.9).
4. **Solicited-node multicast и DAD** (часть IPv6 и NDP): `ff02::1:ff…` видно в выводе, объяснения нет.
5. **Равные пути (ECMP)** как вопрос по таблице: строка с двумя `via`. Движок готов, содержания нет. В `s-ospf-refbw` это сказано словами.

**Один раз:**
- EUI-64 (`r-v6-eui64`; ещё есть тренажёр адресов), ULA (`p-v6-types`).
- Loop Guard как решение (`p-stp-guards`), случая с оборванной жилой нет, хотя движок умеет.
- Стоимость порта STP и выбор root port при равенстве: только вывод `r-stp-altn`.
- Маршрут на один хост: IPv4 только как поломка (`pharma-13`, `dc-w13`), IPv6 /128 нет (пункт о static routes, IPv4 и IPv6).
- Плавающий маршрут для IPv6: нет, для IPv4 хватает.
- Выбор router-id без команды (старший Loopback, потом старший адрес): объяснена только смена, порядок выбора не спрашивается.

**Порядок добавления:** BPDU Filter, discarding, ECMP в таблице, порядок выбора router-id, anycast и solicited-node одной парой, статика IPv6 (/128 и плавающая).

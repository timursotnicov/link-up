# Новая касса, порт погас

Это выгрузка из Link Up, тренажёра сетевых неисправностей с консолью в стиле Cisco IOS. Ниже задание, список проверок, схема и текущая конфигурация всех устройств.

**Что мне нужно:** я готовлюсь к CCNA и застрял на этом задании. Объясни, где проблема, почему она даёт именно такие красные проверки, и какой командой это подтвердить. Подскажи следующий шаг, а готовую конфигурацию дай, только если я попрошу. Если данных мало, скажи, вывод какой команды прислать.

## Задание

Кофейня Copper Kettle. Майя:

> Старая касса сгорела, привезли новую, настройки перенесли один в один. Включаю её в ту же розетку, а лампочка на коммутаторе загорелась и погасла. Кабель поменяла, не помогло.

## Проверки

Работает 8 из 10. ✅ работает, ❌ не работает. Состояние на момент выгрузки.

### Что должно работать

- ❌ Порт кассы поднят
- ✅ Защита порта осталась включённой

### Работало раньше и должно работать дальше

- ❌ Касса проводит оплату через банк
- ✅ В кабинете открываются сайты
- ✅ Кабинет получает адрес по DHCP
- ✅ Кабинет открывает сайт по имени
- ✅ Гость получает адрес от роутера
- ✅ У гостя открываются сайты
- ✅ Гость не достаёт до кассы
- ✅ Гость не достаёт до компьютера Майи

## Топология

| Устройство | Что это | Описание | Мои пометки на схеме |
| --- | --- | --- | --- |
| ISP | чужое устройство, доступа нет | Провайдер |  |
| R1 | роутер | Роутер |  |
| SW1 | коммутатор | Коммутатор |  |
| Касса | конечное устройство |  |  |
| Кабинет Майи | конечное устройство |  |  |
| Гость с ноутбуком | конечное устройство |  |  |

### Кабели

| Устройство | Порт | Устройство | Порт | Линк |
| --- | --- | --- | --- | --- |
| ISP | Gi0/0 | R1 | Gi0/1 | up |
| R1 | Gi0/0 | SW1 | Gi0/1 | up |
| Касса | сетевая карта | SW1 | Fa0/1 | **down** |
| Кабинет Майи | сетевая карта | SW1 | Fa0/5 | up |
| Гость с ноутбуком | сетевая карта | SW1 | Fa0/3 | up |

## Конфигурация устройств

### R1

```
R1#show running-config
Building configuration...

Current configuration : 1242 bytes
!
hostname R1
!
ip dhcp excluded-address 192.168.20.1 192.168.20.20
ip dhcp excluded-address 192.168.30.1 192.168.30.10
!
ip dhcp pool OFFICE
 network 192.168.20.0 255.255.255.0
 default-router 192.168.20.1
 dns-server 8.8.8.8
!
ip dhcp pool GUEST
 network 192.168.30.0 255.255.255.0
 default-router 192.168.30.1
 dns-server 8.8.8.8
!
interface GigabitEthernet0/0
 description SW1
 no ip address
!
interface GigabitEthernet0/0.10
 encapsulation dot1Q 10
 ip address 192.168.10.1 255.255.255.0
 ip nat inside
!
interface GigabitEthernet0/0.20
 encapsulation dot1Q 20
 ip address 192.168.20.1 255.255.255.0
 ip nat inside
!
interface GigabitEthernet0/0.30
 encapsulation dot1Q 30
 ip address 192.168.30.1 255.255.255.0
 ip nat inside
 ip access-group GUEST-IN in
!
interface GigabitEthernet0/1
 description ISP
 ip address 203.0.113.2 255.255.255.252
 ip nat outside
!
ip nat inside source list NAT interface GigabitEthernet0/1 overload
ip route 0.0.0.0 0.0.0.0 203.0.113.1
!
ip access-list standard NAT
 10 permit 192.168.10.0 0.0.0.255
 20 permit 192.168.20.0 0.0.0.255
 30 permit 192.168.30.0 0.0.0.255
!
ip access-list extended GUEST-IN
 10 deny ip any 192.168.10.0 0.0.0.255
 20 deny ip any 192.168.20.0 0.0.0.255
 30 permit ip any any
!
end
```

### SW1

```
SW1#show running-config
Building configuration...

Current configuration : 912 bytes
!
hostname SW1
!
vlan 10
 name POS
!
vlan 20
 name OFFICE
!
vlan 30
 name GUEST
!
interface FastEthernet0/1
 description register
 switchport mode access
 switchport access vlan 10
 spanning-tree portfast
 switchport port-security
 switchport port-security mac-address sticky
 switchport port-security mac-address sticky 3c52.8211.a001
!
interface FastEthernet0/2
 description office
 switchport mode access
 switchport access vlan 20
 spanning-tree portfast
!
interface FastEthernet0/3
 switchport mode access
 spanning-tree portfast
 switchport access vlan 30
!
interface FastEthernet0/4
!
interface FastEthernet0/5
 description office
 switchport mode access
 switchport access vlan 20
 spanning-tree portfast
!
interface FastEthernet0/6
!
interface FastEthernet0/7
 description to SW2
 shutdown
!
interface GigabitEthernet0/1
 description R1
 switchport trunk allowed vlan 10,20,30
 switchport mode trunk
!
end
```

## Компьютеры и другие конечные устройства

### Касса

```
> ipconfig /all
Ethernet adapter Ethernet:

   Media State . . . . . . . . . . . : Media disconnected
```

### Кабинет Майи

```
> ipconfig /all
Ethernet adapter Ethernet:

   Physical Address. . . . . . . . . : 3C-52-82-00-14-01
   DHCP Enabled. . . . . . . . . . . : Yes
   IPv4 Address. . . . . . . . . . . : 192.168.20.21
   Subnet Mask . . . . . . . . . . . : 255.255.255.0
   Default Gateway . . . . . . . . . : 192.168.20.1
   DHCP Server . . . . . . . . . . . : 192.168.20.1
   DNS Servers . . . . . . . . . . . : 8.8.8.8
```

### Гость с ноутбуком

```
> ipconfig /all
Ethernet adapter Ethernet:

   Physical Address. . . . . . . . . : 3C-52-82-13-4B-01
   DHCP Enabled. . . . . . . . . . . : Yes
   IPv4 Address. . . . . . . . . . . : 192.168.30.11
   Subnet Mask . . . . . . . . . . . : 255.255.255.0
   Default Gateway . . . . . . . . . : 192.168.30.1
   DHCP Server . . . . . . . . . . . : 192.168.30.1
   DNS Servers . . . . . . . . . . . : 8.8.8.8
```

/* Выгрузка тикета или этапа проекта одним текстом Markdown, чтобы спросить совета у ИИ.
   Берём только то, что игрок видит сам: схему, show running-config, адаптеры, список проверок, взятые подсказки.
   Причину, эталонный ремонт, поломки кабелей и настройки чужих устройств сюда не добавлять.
   o: { net, task, client, who, mode, stage, own, old, rest, resOf, fail, why, hints, sheet, notes, unsaved, off, lost, trials } */
(function (G) {
const S = () => G.NetSim, tr = (r, e) => G.LANG === 'ru' ? r : e, code = (t, l = '') => { const f = '`'.repeat(Math.max(3, ...[...t.matchAll(/`+/g)].map(m => m[0].length + 1))); return `${f}${l}\n${t.replace(/\s+$/, '')}\n${f}`; };
const cell = s => String(s ?? '').replace(/\|/g, '\\|').replace(/\s*\n\s*/g, ' '), table = (H, R) => [H, H.map(() => '---'), ...R].map(r => `| ${r.map(cell).join(' | ')} |`).join('\n');
/* новая консоль на каждую команду: история и режим игрока не меняются */
const run = (net, d, cmd) => { const c = new (S().Cli)(net, d); c.priv = 1; try { return String(c.run(cmd) ?? ''); } catch (e) { console.warn('export', d, cmd, e); return tr('(вывод не получен)', '(no output)'); } };
const hostCmd = (net, d) => { const x = net.d[d], os = net.b.dev[d]?.os; return x.phone ? ['status'] : os === 'mac' ? ['ifconfig en0', 'netstat -rn'] : os === 'linux' ? ['ip addr', 'ip route'] : ['ipconfig /all']; };
function md(o) {
  const net = o.net, n = net.S, ds = Object.keys(n.d), nm = d => { const x = n.d[d]; return x?.pc && !x.lap ? x.label : d; }, kind = d => { const x = n.d[d]; return x.lock ? tr('чужое устройство, доступа нет', 'not ours, no access') : x.wlc ? tr('контроллер Wi-Fi', 'Wi-Fi controller') : x.lap ? tr('точка доступа', 'access point') : x.pc ? tr('конечное устройство', 'end device') : x.t === 's' ? tr('коммутатор', 'switch') : tr('роутер', 'router'); };
  const P = [], all = [...o.own, ...o.old], bad = all.filter(t => !o.resOf(t)).length, row = t => o.resOf(t) ? `- ✅ ${t.n}` : `- ❌ ${o.fail(t)}${o.why(t) ? ` (${o.why(t)})` : ''}`;
  P.push(`# ${o.task.title}`, tr('Это выгрузка из Link Up, тренажёра сетевых неисправностей с консолью в стиле Cisco IOS. Ниже задание, список проверок, схема и текущая конфигурация всех устройств.', 'This is an export from Link Up, a network troubleshooting trainer with a Cisco IOS style console. Below are the ticket, the list of checks, the topology and the current configuration of every device.'),
    tr('**Что мне нужно:** я готовлюсь к CCNA и застрял на этом задании. Объясни, где проблема, почему она даёт именно такие красные проверки, и какой командой это подтвердить. Подскажи следующий шаг, а готовую конфигурацию дай, только если я попрошу. Если данных мало, скажи, вывод какой команды прислать.', '**What I need:** I am studying for the CCNA and I am stuck on this one. Explain where the problem is, why it causes exactly these red checks, and which command confirms it. Suggest the next step, and give me the finished configuration only if I ask for it. If something is missing, tell me which command output to send.'));
  P.push(`## ${tr('Задание', 'Ticket')}`, `${o.client}${o.stage ? `, ${o.stage}` : ''}. ${o.who}:`, String(o.task.ticket).split('\n').map(l => '> ' + l).join('\n'));
  if (o.sheet?.length) P.push(`### ${tr('Параметры', 'Parameters')}`, table([tr('Что', 'What'), tr('Значение', 'Value')], o.sheet));
  if (o.off) P.push(tr(`Ночью отключали свет, перезагрузились: ${o.off.join(', ')}.`, `There was a power cut overnight, restarted: ${o.off.join(', ')}.`) + (o.lost?.length ? tr(` Сохранённая конфигурация старее вчерашней рабочей: ${o.lost.join(', ')}.`, ` The saved configuration is older than yesterday's running one: ${o.lost.join(', ')}.`) : ''));
  P.push(`## ${tr('Проверки', 'Checks')}`, tr(`Работает ${all.length + o.rest - bad} из ${all.length + o.rest}. ✅ работает, ❌ не работает. Состояние на момент выгрузки.`, `${all.length + o.rest - bad} of ${all.length + o.rest} pass. ✅ works, ❌ does not. State at the time of the export.`));
  if (o.own.length) P.push(`### ${o.mode === 'wild' ? tr('Что упало', 'What is down') : tr('Что должно работать', 'What should work')}`, o.own.map(row).join('\n'));
  if (o.old.length) P.push(`### ${tr('Работало раньше и должно работать дальше', 'Worked before and has to keep working')}`, o.old.map(row).join('\n'));
  if (o.rest) P.push(tr(`Остальные проверки проходят: ${o.rest}.`, `The other checks pass: ${o.rest}.`));
  if (o.trials) P.push(`### ${tr('Испытания', 'Stress tests')}`, o.trials.map(r => `- ${r.bad.length ? '❌' : '✅'} ${r.n}`).join('\n'));
  if (o.hints.length) P.push(`### ${tr('Подсказки, которые я уже взял', 'Hints I have already used')}`, o.hints.map(h => '- ' + h.replace(/\n/g, ' ')).join('\n'));
  P.push(`## ${tr('Топология', 'Topology')}`, table([tr('Устройство', 'Device'), tr('Что это', 'What it is'), tr('Описание', 'Description'), tr('Мои пометки на схеме', 'My notes on the map')], ds.map(d => [nm(d), kind(d), nm(d) === n.d[d].label ? '' : n.d[d].label, (o.notes[d] || []).join('; ')])));
  const sh = t => t ? S().shIf(S().normIf(t) || t) : '', L = net.b.links.filter(l => n.d[l[0]] && n.d[l[2]] && (l[4] || 0) <= net.stage).map(([a, i, b, j]) => [nm(a), sh(i) || tr('сетевая карта', 'NIC'), nm(b), sh(n.d[a].pc?.port || j) || tr('сетевая карта', 'NIC'), n.up(a, n.d[a].pc ? 'Ethernet0' : S().normIf(i)) ? 'up' : '**down**']);
  P.push(`### ${tr('Кабели', 'Cables')}`, table([tr('Устройство', 'Device'), tr('Порт', 'Port'), tr('Устройство', 'Device'), tr('Порт', 'Port'), tr('Линк', 'Link')], L));
  const A = ds.filter(d => n.air?.[d]?.ok && n.d[n.air[d].ap]); if (A.length) P.push('### Wi-Fi', table([tr('Клиент', 'Client'), tr('Точка', 'AP'), 'SSID', tr('Канал', 'Channel'), tr('Сигнал', 'Signal')], A.map(d => { const a = n.air[d]; return [nm(d), a.ap, a.ssid, a.ch, a.rssi + ' dBm']; })));
  const cli = ds.filter(d => !n.d[d].lock && !n.d[d].pc && !n.d[d].lap), pcs = ds.filter(d => !n.d[d].lock && n.d[d].pc && !n.d[d].lap);
  P.push(`## ${tr('Конфигурация устройств', 'Device configuration')}`); if (o.unsaved.length) P.push(tr(`Не сохранено командой write memory: ${o.unsaved.join(', ')}.`, `Not saved with write memory: ${o.unsaved.join(', ')}.`));
  for (const d of cli) { const c = ['show running-config'], t = run(net, d, c[0]); P.push(`### ${d}`, code(`${d}#${c[0]}\n${t}`)); /* VTP server прячет свои VLAN из show run, как настоящий */ for (const x of [...(n.d[d].t === 's' && !/^vlan \d/m.test(t) ? ['show vlan brief'] : []), ...(n.d[d].wlc ? ['show ap summary'] : [])]) P.push(code(`${d}#${x}\n${run(net, d, x)}`)); }
  if (pcs.length) P.push(`## ${tr('Компьютеры и другие конечные устройства', 'Computers and other end devices')}`); for (const d of pcs) P.push(`### ${nm(d)}`, code(hostCmd(net, d).map(c => `> ${c}\n${run(net, d, c).replace(/^\n+/, '')}`).join('\n\n')));
  return P.join('\n\n') + '\n';
}
G.EXPORT = { md };
})(typeof window === 'undefined' ? globalThis : window);

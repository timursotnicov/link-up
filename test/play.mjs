/* Прогон игры через настоящий интерфейс. node test/play.mjs story [клиент] | shift [сколько] [две] | cards | resume | con | view [клиент]
   Без аргументов: все разделы параллельно. Сервер: npx http-server -p 8123 -c-1 . */
import { spawn } from 'child_process'; import { fileURLToPath } from 'url'; import fs from 'fs';
import { phone, ready, repair, check, bad, stop, shot, dev, con, paste, tapType, errs, OUT } from './lib.mjs';
const [mode, a1, a2] = process.argv.slice(2), IDS = ['coffee', 'campus', 'clinic', 'college', 'logist', 'pharma', 'dc'];

const M = {
  /* сюжет подряд в одном профиле */
  async story(only) {
    const p = await phone(); let n = 0, slow = 0;
    for (const id of only ? [only] : IDS) {
      const N = await p.evaluate(id => CLIENTS.find(c => c.id === id).tasks.length, id); await p.evaluate(id => location.hash = 'c-' + id, id); await p.click('.tk.cur');
      for (let k = 0; k < N; k++) {
        const t0 = Date.now(); await ready(p); slow = Math.max(slow, Date.now() - t0); const id2 = await p.evaluate(() => GAME.T.task.id); if (await p.isVisible('#sheet')) bad(id2, 'неожиданная шторка', await p.textContent('#sheet'));
        await repair(p, id === 'coffee' && k === 1 ? 'tap' : k % 4 === 2 ? 'key' : 'paste', id2); const h = await check(p), s = await p.evaluate(([c, t]) => GAME.S.docs['c_' + c].st[t], [id, id2]); n++;
        const last = k === N - 1; if (h !== (process.env.GLANG === 'en' ? last ? 'Site is live' : 'Ticket closed' : last ? 'Объект сдан' : 'Тикет закрыт') || s !== 3) bad(id2, 'итог', h, 'звёзд', s, (await p.textContent('#sheet')).slice(0, 300)); if (!/^(Объект сдан|Тикет закрыт|Site is live|Ticket closed)$/.test(h)) return;
        if (last) { await shot(p, 'done-' + id); await p.click('#sheet [data-act=shut]'); if (!/^#c-/.test(new URL(p.url()).hash)) bad('после сдачи не на объекте'); } else await p.click('#sheet [data-act^=story]');
      }
    }
    const x = await p.evaluate(() => GAME.S.docs.me); console.log('сюжет:', n, 'тикетов, опыт', x.xp, ', самый долгий вход', slow, 'мс'); if (!only) { fs.writeFileSync(OUT + '/state.json', await p.evaluate(() => localStorage.getItem('net-game-1'))); await p.evaluate(() => location.hash = 'clients'); await p.waitForTimeout(200); if (!/Все объекты сданы|Every site is up/.test(await p.textContent('#app'))) bad('нет экрана «все сданы»'); }
  },
  /* звонки: все уровни и две поломки, эталонный ремонт; процессор в 4 раза медленнее */
  async shift(n = 10, seed = 0) {
    const p = await phone(390, 760, true, state()), c = await p.context().newCDPSession(p); await c.send('Emulation.setCPUThrottlingRate', { rate: 4 }); let max = 0; const ids = [];
    await p.evaluate(() => { GAME.S.docs.me.wild = {}; location.hash = 'shift'; }); await p.waitForSelector('[data-act=wild]'); await p.waitForTimeout(700); /* человек читает экран */
    for (let i = 0; i < +n; i++) {
      const j = i + +seed; if (!await p.isVisible('#sheet')) { await p.click(`[data-act="lvl:${j % 4}"]`); if (await p.isChecked('#s-two') !== !!(j % 2)) await p.click('#s-two'); }
      const ms = await p.evaluate(() => new Promise(r => { const t = performance.now(), T = GAME.T; [...document.querySelectorAll('[data-act=wild]')].pop().click(); const i = setInterval(() => { if (GAME.T && GAME.T !== T && document.querySelector('#tick .tag')) { clearInterval(i); r(performance.now() - t); } }, 10); })); max = Math.max(max, ms);
      const x = await p.evaluate(() => ({ id: GAME.T.list.map(f => f.id).join('+'), l: GAME.T.list.map(f => f.lvl), m: GAME.S.docs.me.lvl, two: GAME.S.docs.me.two })); ids.push(x.id); if (ms > 1500) bad(x.id, 'звонок готовился', Math.round(ms), 'мс'); if (x.m && Math.max(...x.l) !== x.m) bad(x.id, 'уровень', x.l, 'вместо', x.m); if (x.two && x.l.length < 2) bad(x.id, 'поломка одна, а просили две');
      if (await p.isVisible('#sheet')) bad(x.id, 'шторка не закрылась'); await check(p); if (await p.isVisible('#sheet .score')) bad(x.id, 'закрылся без ремонта'); await p.click('#sheet [data-act=close]');
      await repair(p, 'paste', x.id); const h = await check(p), st = await p.textContent('#sheet'); if (!/^(Тикет закрыт|Ticket closed)$/.test(h) || !/Аккуратный ремонт|Clean repair/.test(st)) { bad(x.id, h, st.slice(0, 300)); await shot(p, 'bad-' + x.id); return; }
      if (await p.evaluate(id => id.split('+').some(i => GAME.S.docs.me.wild[i]?.[0] < 1 || !GAME.S.docs.me.wild[i]), x.id)) bad(x.id, 'очередь повторов', await p.evaluate(() => JSON.stringify(GAME.S.docs.me.wild))); if (i % 3 === 2) { await p.click('#sheet [data-act=shut]'); await p.waitForSelector('#s-two'); }
    }
    console.log('звонков', n, ', разных', new Set(ids).size, ', самый долгий', Math.round(max), 'мс при CPU/4:', ids.join(' '));
  },
  /* перезагрузка, выход, откат, переигрывание, решение без звёзд, несохранённая конфигурация, чужая рабочая конфигурация */
  async resume() {
    const p = await phone(), eq = (a, b, m) => a === b || bad(m + ': «' + a + '» вместо «' + b + '»'), logs = () => p.textContent('#log'), run = async s => { await paste(p, s + '\n'); };
    await p.click('.next .btn'); await ready(p); await dev(p, 'KASSA'); await p.click('.chips [data-act=adapter]'); await p.fill('#a-gw', '192.168.10.999'); await p.click('#sheet [data-act=apply]'); eq(await p.textContent('#a-er'), 'Проверь адрес шлюза.', 'ошибка адаптера'); await p.fill('#a-gw', '192,168,10,1'); await p.click('#sheet [data-act=apply]');
    await p.click('#tb-ticket'); await p.click('[data-act=hint]'); await p.reload(); await ready(p); eq(await p.evaluate(() => location.hash), '#ticket', 'тикет после перезагрузки');
    eq(await p.evaluate(() => GAME.T.net.d.KASSA.pc.gw), '192.168.10.1', 'шлюз после перезагрузки'); eq(await p.locator('.hint').count(), 1, 'подсказки после перезагрузки');
    await p.click('[data-act=again]'); await p.click('#sheet [data-act=wipe]'); if (await p.evaluate(() => GAME.T.net.d.KASSA.pc.gw) === '192.168.10.1') bad('откат не вернул поломку'); eq(await p.locator('.hint').count(), 1, 'подсказки после отката');
    for (let i = 0; i < 2; i++) await p.click('[data-act=hint]'); await p.click('[data-act=solve]'); await p.waitForTimeout(400); await p.click('[data-act=gave]'); await shot(p, 'solve'); await p.waitForTimeout(400); await p.click('#sheet [data-act=close]'); await repair(p, 'paste', 'coffee-1'); eq(await check(p), 'Разобрались вместе', 'итог после решения'); eq(await p.evaluate(() => GAME.S.docs.c_coffee.st['coffee-1']), 0, 'звёзды после решения'); eq(await p.evaluate(() => GAME.S.docs.me.xp), 0, 'опыт после решения'); await shot(p, 'gave');
    await p.keyboard.press('Escape'); if (!await p.isVisible('#sheet')) bad('Escape прячет итог закрытого тикета'); await p.click('#sheet [data-act^=story]'); await ready(p); eq(await p.locator('.hint').count(), 0, 'подсказки в новом тикете');
    await repair(p, 'paste', 'coffee-2', 0); eq(await check(p), 'Сервис работает', 'без write memory'); await shot(p, 'unsaved'); await p.click('#sheet [data-act=close]'); await p.reload(); await ready(p); eq(await check(p), 'Сервис работает', 'без write memory после перезагрузки'); await p.click('#sheet [data-act=finish]'); eq(await p.evaluate(() => GAME.S.docs.c_coffee.st['coffee-2']), 2, 'звёзды без сохранения');
    /* своя рабочая конфигурация: DNS другой, лишний пул, свой VLAN и описание. Дальше сеть должна жить с ней */
    await p.click('#sheet [data-act^=story]'); await ready(p); await dev(p, 'R1'); await run('conf t\nip dhcp pool OFFICE\ndns-server 8.8.8.8\nip route 10.99.0.0 255.255.0.0 Null0\nint lo77\nip address 10.99.7.7 255.255.255.255\nend\nwr'); await dev(p, 'SW1'); await run('wr'); /* напоминание о прошлом тикете */ eq(await check(p), 'Тикет закрыт', 'своя конфигурация');
    await p.click('#sheet [data-act=shut]'); await p.click('.tk.cur'); await ready(p); if (await p.isVisible('#sheet')) bad('своя конфигурация сброшена:', await p.textContent('#sheet')); if (!/10\.99\.7\.7/.test(await p.evaluate(() => JSON.stringify(NetSim.save(GAME.T.net))))) bad('правка игрока пропала'); await repair(p, 'paste', 'coffee-4'); eq(await check(p), 'Тикет закрыт', 'тикет поверх своей конфигурации'); await p.click('#sheet [data-act=shut]');
    /* назад и вход */
    await p.click('.tk.cur'); await ready(p); await dev(p, 'SW1'); await run('conf t\nhostname TEST'); await p.goBack(); await p.waitForSelector('.tk.cur'); if (!/в работе/.test(await p.textContent('.tk.cur'))) bad('нет отметки «в работе»'); await p.click('.tk.cur'); await ready(p); await dev(p, 'SW1'); if (!/TEST#/.test(await p.textContent('#ln'))) bad('правка пропала после выхода', await p.textContent('#ln')); await p.click('[aria-label=Назад]');
    /* переигрывание решённого */
    const k0 = await p.evaluate(() => GAME.S.docs.c_coffee.k); await p.click('.tk.ok >> nth=0'); await ready(p); await repair(p, 'paste', 'replay'); eq(await check(p), 'Тикет закрыт', 'переигрывание'); eq(await p.evaluate(() => GAME.S.docs.c_coffee.st['coffee-1']), 3, 'звёзды переигрывания'); eq(await p.evaluate(() => GAME.S.docs.c_coffee.k), k0, 'место в сюжете'); await p.click('#sheet [data-act=shut]'); if (!/в работе/.test(await p.textContent('.tk.cur'))) bad('переигрывание стёрло начатый тикет');
    /* сеть игрока, на которой следующий тикет не собрать: возвращается эталон, игрок об этом узнаёт */
    await p.evaluate(() => { const c = GAME.S.docs.c_coffee; c.cur = null; c.net.cfg.R1.t = 'hostname R1'; }); await p.click('.tk.cur'); await ready(p); if (!/эталонной/.test(await p.textContent('#sheet'))) bad('нет сообщения о возврате к эталону'); await p.click('#sheet [data-act=close]'); const k1 = await p.evaluate(() => GAME.T.task.id); await repair(p, 'paste', k1); eq(await check(p), 'Тикет закрыт', 'тикет после возврата к эталону');
    console.log('продолжение: пройдено');
  },
  /* все карточки: вёрстка на 360, верные и неверные ответы */
  async cards(k) {
    const p = await phone(360, 640); let n = 0, cut = 0; const ids = new Set(); await p.evaluate(() => location.hash = 'cards'); await p.waitForSelector('[data-act="quiz:mix"]');
    for (let g = 0, G = Math.ceil(await p.evaluate(k => CARDS[k].length, k) / 4) + 4; g < G && ids.size < await p.evaluate(k => CARDS[k].length, k); g++) {
      if (g) await p.click('[data-act="qout"]'); await p.click(`[data-act="quiz:${k}"]`);
      for (; ;) {
        await p.waitForSelector('[data-l],[data-o],[data-a]'); const id = await p.textContent('#app h2'); ids.add(id); n++;
        const wide = await p.evaluate(() => { const A = document.querySelector('#app'); return [document.documentElement.scrollWidth > innerWidth, A.scrollWidth > A.clientWidth + 1, [...A.querySelectorAll('h2,p,.opt button,.pr button')].some(e => e.scrollWidth > e.clientWidth + 1), [...A.querySelectorAll('button')].filter(e => e.offsetHeight < 38).length]; }); cut += await p.evaluate(() => +[...document.querySelectorAll('.code')].some(e => e.scrollWidth > e.clientWidth + 1)); if (wide.some(Boolean)) bad('карточка вылезла', id, wide);
        const wrong = n % 3 === 0, L = await p.evaluate(() => document.querySelector('.top h1').textContent);
        if (k === 'line') { const c = await p.evaluate(t => CARDS.line.find(c => c.say === t).bad[0].join(':'), id); await p.tap(`[data-l${wrong ? `]:not([data-l="${c}"])` : `="${c}"]`}`); } else if (['read', 'sit', 'cap'].includes(k)) await p.tap(wrong ? '[data-o="1"]' : '[data-o="0"]');
        else { if (wrong) { await p.tap('[data-a="0"]'); await p.tap('[data-b="1"]'); } for (const a of await p.$$eval('[data-a]', e => e.map(x => x.dataset.a))) { await p.tap(`[data-a="${a}"]`); await p.tap(`[data-b="${a}"]`); } }
        await p.waitForSelector('[data-act=qnext]'); const v = await p.textContent('#q-end h3'); if (k !== 'line' && (/Верно|Right/.test(v)) === wrong) bad('карточка', id, 'ответ', v); if (n % 6 === 1) { await p.waitForTimeout(400); await shot(p, `card-${k}-${n}`); }
        await p.tap('[data-act=qnext]'); if (await p.isVisible(`.row [data-act="quiz:${k}"]`)) break; if (await p.textContent('.top h1') === L) bad('счётчик карточек стоит'); }
      if (!g) await shot(p, 'cards-end-' + k);
    }
    const N = await p.evaluate(k => CARDS[k].length, k); if (ids.size !== N) bad('показано', ids.size, 'из', N);
    await p.click('.row [data-act=qout]'); await p.click('[data-act="quiz:mix"]'); await p.waitForSelector('.top'); const xp = await p.evaluate(() => GAME.S.docs.me.xp); await p.click('.top [data-act=qout]'); await p.waitForSelector('.tk'); await p.evaluate(() => location.hash = 'quiz'); await p.waitForTimeout(100); if (await p.locator('.top').count()) bad('выход из разминки не сработал'); console.log('карточки', k, ':', ids.size, 'разных,', n, 'показов, шире экрана', cut, ', опыт', xp);
  },
  /* консоль: экранная и физическая клавиатура, Tab, ?, история, регистр, режимы, длинный вывод, скорость при CPU/4 */
  async con() {
    const p = await phone(390, 760, true, state()), ln = async () => (await p.textContent('#ln')).trim(), is = async (want, m) => { const g = await ln(); if (g !== want) bad(m, '«' + g + '» вместо «' + want + '»'); }, K = async (...k) => { for (const x of k) await p.tap(`[data-k="${x}"]`); }, chip = async t => p.locator('.chips button', { hasText: t }).first().tap();
    await p.evaluate(() => GAME.open('replay', 'dc', 12)); await ready(p); await con(p); await dev(p, 'R1');
    await tapType(p, 'sh ip int', 0); await K('tab'); await is('R1#sh ip interface', 'Tab'); await K('?'); if (!/brief/.test(await p.textContent('#log'))) bad('? не показал brief'); await is('R1#sh ip interface', '? оставляет строку'); await shot(p, 'con-help'); await chip('brief'); await K('enter'); if (!/GigabitEthernet0\/0/.test(await p.textContent('#log'))) bad('нет вывода'); await K('up'); await is('R1#sh ip interface brief', 'стрелка вверх'); for (let i = 0; i < 24; i++) await K('del'); await is('R1#', 'стирание');
    await tapType(p, 'conf t'); await tapType(p, 'router bgp 64496'); await shot(p, 'con-bgp'); await dev(p, 'DSW1'); await is('DSW1#', 'другое устройство'); await dev(p, 'R1'); await is('R1(config-router)#', 'режим после переключения'); await tapType(p, 'hostname Kedr'); await is('Kedr(config)#', 'Shift и глобальная команда из подрежима'); await K('shift'); await shot(p, 'con-shift'); await K('shift');
    await p.keyboard.type('do sh ip bgp'); await p.keyboard.press('Enter'); await p.keyboard.type('int gi0/0'); await p.keyboard.press('Enter'); await is('Kedr(config-if)#', 'физическая клавиатура'); await p.keyboard.type('des'); await p.keyboard.press('Tab'); await is('Kedr(config-if)#description', 'Tab с клавиатуры'); await p.keyboard.press('Control+z'); await is('Kedr#', 'Ctrl+Z'); await p.keyboard.type('abc'); await p.keyboard.press('Control+c'); await is('Kedr#', 'Ctrl+C');
    await p.keyboard.type('sho runn'); await p.keyboard.press('Enter'); const s = await p.evaluate(() => { const l = document.querySelector('#log'); return [l.scrollHeight, l.clientHeight, l.scrollTop]; }); if (s[0] - s[1] - s[2] > 2) bad('вывод не прокручен к концу', s); await p.tap('.kbt[data-act=kb]'); await shot(p, 'con-long'); if (await p.isVisible('.kb')) bad('клавиатура не убралась'); await p.tap('.kbt[data-act=kb]'); if (!await p.isVisible('.kb')) bad('клавиатура не вернулась');
    await tapType(p, 'pign 8.8.8.8'); if (!/Unknown|Invalid|%/.test(await p.locator('#log .bad').last().textContent())) bad('опечатка без ошибки'); await shot(p, 'con-err');
    const c = await p.context().newCDPSession(p); await c.send('Emulation.setCPUThrottlingRate', { rate: 4 }); const ms = await p.evaluate(() => { const r = {}, tap = k => document.querySelector(`[data-k="${k}"]`).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })), run = l => { for (const x of l) tap(x === ' ' ? 'space' : x); const t = performance.now(); tap('enter'); document.body.offsetHeight; return Math.round(performance.now() - t); }; let t = performance.now(); for (const x of 'show ip rou') tap(x === ' ' ? 'space' : x); r['на букву'] = Math.round((performance.now() - t) / 11); tap('enter'); for (const l of ['show running-config', 'ping 8.8.8.8', 'traceroute 8.8.8.8', 'conf t', 'int gi0/2', 'shut', 'no shut', 'end', 'write memory']) r[l] = run(l); t = performance.now(); document.querySelector('.top [data-act=check]').click(); r['Проверить'] = Math.round(performance.now() - t); return r; }); console.log('отклик, мс при CPU/4:', JSON.stringify(ms)); if (Math.max(...Object.values(ms)) > 400) bad('медленно');
  },
  /* вёрстка: схемы всех шагов, цели, горизонтальный скролл */
  async view(id, w = 360) {
    const p = await phone(+w, w === '390' ? 760 : 640, true, state()), N = await p.evaluate(id => CLIENTS.find(c => c.id === id).tasks.length, id); let small = new Set();
    const look = async tag => { const r = await p.evaluate(() => { const o = [], vis = e => e.offsetParent && getComputedStyle(e).visibility !== 'hidden'; if (document.documentElement.scrollWidth > innerWidth) o.push('скролл страницы'); for (const e of document.querySelectorAll('button,summary,input')) { if (!vis(e)) continue; const b = e.getBoundingClientRect(); if (b.height < 38 && e.type !== 'checkbox') o.push(`низкая цель ${Math.round(b.height)}: ${e.textContent.slice(0, 20)}`); if (b.right > innerWidth + 1 && !e.closest('.devs,.chips,.code')) o.push('за краем: ' + e.textContent.slice(0, 20)); } for (const e of document.querySelectorAll('.pane:not([hidden]),#app,.sh')) if (e.scrollWidth > e.clientWidth + 1) o.push('скролл вбок ' + (e.id || e.className)); return o; }); for (const x of r) small.add(x); };
    for (let k = 0; k < N; k++) {
      await p.evaluate(([c, k]) => GAME.open('replay', c, k), [id, k]); await p.waitForFunction(k => GAME.T?.k === k && document.querySelector('#tick .tag'), k); await look(); if (k === N - 1) await shot(p, `tick-${id}`);
      await p.click('#tb-map'); await p.waitForTimeout(60); await look(); await shot(p, `map-${w}-${id}-${k}`);
      const hits = await p.evaluate(() => { const T = [...document.querySelectorAll('#map svg text')].map(e => ({ s: e.textContent, g: e.parentNode, b: e.getBoundingClientRect() })), S = document.querySelector('#map svg').getBoundingClientRect(), I = [...document.querySelectorAll('#map .d')].map(g => ({ s: g.getAttribute('aria-label'), g, b: g.querySelector('rect').nextElementSibling.getBoundingClientRect() })), o = [], x = (a, b, m = 1.5) => a.left < b.right - m && a.right > b.left + m && a.top < b.bottom - m && a.bottom > b.top + m; T.forEach((a, i) => { if (a.b.left < 0 || a.b.right > innerWidth || a.b.bottom > S.bottom + 1) o.push('за краем ' + a.s); for (const c of T.slice(i + 1)) if (a.g !== c.g && x(a.b, c.b, 2)) o.push(a.s + ' × ' + c.s); for (const c of I) if (c.g !== a.g && x(a.b, c.b, 3)) o.push(a.s + ' на ' + c.s); }); return o; }); if (hits.length) bad(id, k + 1, 'схема:', hits.join('; '));
      await con(p); await look();
    }
    await shot(p, `con-${id}`); for (const x of small) bad(id, 'вёрстка', x); console.log('схемы', id, N);
  },
};
const state = () => { try { return fs.readFileSync(OUT + '/state.json', 'utf8'); } catch { return undefined; } };
if (mode) { const t = Date.now(); try { await M[mode](a1, a2); } catch (e) { bad(mode, a1 || '', e.message.split('\n').slice(0, 4).join(' | ')); } console.log(mode, a1 || '', Math.round((Date.now() - t) / 1000) + ' с'); await stop(); }
else {
  /* всё по очереди партиями по четыре; сюжет первым, он оставляет профиль с готовыми объектами */
  const run = a => new Promise(r => { const c = spawn(process.execPath, [fileURLToPath(import.meta.url), ...a.split(' ')]); let o = ''; c.stdout.on('data', d => o += d); c.stderr.on('data', d => o += d); c.on('close', x => { console.log(o.trim() + '\n'); r(x); }); });
  let f = 0; for (const g of [['story'], ['shift 10 0', 'shift 10 1'], ['shift 10 2', 'shift 10 3'], ['resume', 'con', 'cards line', 'cards read'], ['cards pairs', ...IDS.slice(0, 3).map(i => 'view ' + i)], ['view pharma', 'view dc', 'view clinic 390', 'view dc 390']]) f += (await Promise.all(g.map(run))).filter(Boolean).length; console.log(f ? 'разделов с ошибками: ' + f : 'весь прогон без ошибок'); process.exitCode = f ? 1 : 0;
}

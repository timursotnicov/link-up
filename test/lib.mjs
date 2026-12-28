/* Общие шаги для прогонов в настоящем браузере */
import { launch, URL0, OUT } from './env.mjs'; export { URL0, OUT };
export const errs = []; export const bad = (...a) => { errs.push(a.join(' ')); console.log('ОШИБКА', ...a); };
let b; export const stop = async () => { await b?.close(); console.log(errs.length ? errs.length + ' ошибок' : 'ошибок нет'); process.exitCode = errs.length ? 1 : 0; };
export async function phone(w = 390, h = 760, touch = true, state) {
  b ||= await launch();
  const cx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: touch ? 2 : 1, hasTouch: touch, isMobile: touch, ignoreHTTPSErrors: true });
  if (state) await cx.addInitScript(s => localStorage.getItem('net-game-1') || localStorage.setItem('net-game-1', s), state);
  await cx.addInitScript(l => { window.GAME_LANG = l; window.GAME_FAST = 1; }, process.env.GLANG || 'ru');
  const p = await cx.newPage(); p.on('pageerror', e => bad('JS', e.message, (e.stack || '').split('\n')[1])); p.on('console', m => m.type() === 'error' && !/ERR_|Failed to load/.test(m.text()) && bad('консоль', m.text()));
  await p.goto(URL0); await p.waitForFunction(() => window.GAME && document.querySelector('#nav button')); return p;
}
export const ready = p => p.waitForFunction(() => GAME.T && !GAME.T.closed && document.querySelector('#tick .tag'), null, { polling: 20 });
export const shot = (p, n) => p.screenshot({ path: `${OUT}/${n}.png` });
/* экранная клавиатура, палец по кнопкам */
export async function tapType(p, t, enter = 1) { for (const c of t) { if (/[A-Z]/.test(c)) { await p.tap('[data-k=shift]'); await p.tap(`[data-k="${c.toLowerCase()}"]`); } else await p.tap(`[data-k="${c === ' ' ? 'space' : c}"]`); } if (enter) await p.tap('[data-k=enter]'); }
export const paste = (p, t) => p.evaluate(t => { const d = new DataTransfer(); d.setData('text', t); document.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true })); }, t);
export const con = p => p.evaluate(() => document.querySelector('#tb-con')?.click());
const press = (p, q) => process.env.WEBKIT ? p.tap(q) : p.click(q);
export async function dev(p, d) { await con(p); const q = `.devs [data-act="dev:${d}"]`; if (await p.isVisible(q)) { await p.locator(q).evaluate(e => e.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' })); await press(p, q); } else await p.evaluate(q => document.querySelector(q).click(), q); } /* на очень низком экране ряд устройств прячется под клавиатурой */
export async function adapter(p, d, x) {
  await dev(p, d); await press(p, '.chips [data-act=adapter]'); if (await p.isChecked('#a-dhcp') !== !!x.dhcp && 'dhcp' in x) await press(p, '#a-dhcp'); else if (await p.isChecked('#a-dhcp') && x.ip) await press(p, '#a-dhcp');
  if (!await p.isChecked('#a-dhcp')) for (const k of ['ip', 'len', 'gw', 'dns']) if (x[k]) await p.fill('#a-' + (k === 'len' ? 'mask' : k), k === 'len' ? await p.evaluate(l => NetSim.l2m(l), x[k]) : x[k]);
  const m6 = ['ip6', 'gw6', 'dns6'].some(k => x[k]); if (x.v6 || m6) { const m = m6 ? 'manual' : x.v6; await press(p, `#a-v6 [data-v=${m}]`); if (m === 'manual') for (const k of ['ip6', 'gw6', 'dns6']) if (k in x) await p.fill('#a-' + k, x[k]); }
  await press(p, '#sheet [data-act=apply]'); if (await p.isVisible('#sheet')) bad('адаптер не применился', d, await p.textContent('#a-er'));
}
/* строка с вопросами консоли: на [yes/no] отвечаем no, остальное подтверждаем пустой строкой */
export async function answer(p, l) { await paste(p, l + '\n'); for (let q; q = await p.evaluate(() => GAME.T.cli[GAME.T.dev].ask?.q);) await paste(p, (/yes\/no/.test(q) ? 'no' : /^Reset .*OSPF/.test(q) ? 'yes' : '') + '\n'); }
/* сброс OSPF спрашивает [no]: печатаем yes тем же способом, что и команды */
const ospf = async (p, f) => { if (/^Reset .*OSPF/.test(await p.evaluate(() => GAME.T.cli[GAME.T.dev].ask?.q || ''))) await f('yes'); };
/* ремонт линии через лист «Провода»: k = 'SW1|Gi0/1', f = поля med, которые должны получиться */
export async function wires(p, k, f) {
  const [d] = k.split('|'), w = await p.evaluate(([k, d, f]) => { const n = GAME.T.net, l = n.lineOf(k), m = l.m || {}, o = []; if (f.t && f.t !== (m.t || 'cat')) o.push('t:' + f.t); const q = o.length ? { sw: 0, db: 0, x: 0, pr: 0 } : m; for (const s of ['sa', 'sb']) if (f[s] && (f[s] !== m[s] || o.length)) o.push(s + ':' + f[s]); if ('x' in f && !!f.x !== !!q.x || 'pr' in f && q.pr) o.push('x:' + (f.x ? 1 : 0)); if ('sw' in f && !!f.sw !== !!q.sw) o.push('sw'); if ('db' in f && q.db) o.push('db'); return { i: n.lines.indexOf(l), dev: n.d[d].lock || n.d[d].pc ? [l.a, l.b].find(x => !n.d[x].lock && !n.d[x].pc) : d, o }; }, [k, d, f]);
  await dev(p, w.dev); await p.click('.chips [data-act=lines]'); await p.click(`#sheet [data-act="line:${w.i}"]`); for (const a of w.o) await p.click(`#sheet [data-act="linedo:${w.i}:${a}"]`); await p.click('#sheet [data-act=close]');
}
/* меню Wi-Fi у клиента: x = { ssid, psk | user, pass } или { off } */
export async function wifi(p, d, x) {
  await dev(p, d); await p.click('.chips [data-act=wifi]'); const now = await p.evaluate(d => GAME.T.net.d[d].pc, d); if (x.off) { if (await p.isChecked('#w-on')) await p.click('#w-on'); return p.click('#sheet [data-act=close]'); } if (!await p.isChecked('#w-on')) await p.click('#w-on');
  const s = x.ssid || now.ssid; if (['ssid', 'psk', 'user', 'pass'].some(k => k in x)) { await p.click(`#sheet [data-act=wfpick][data-v="${s}"]`); if (await p.isVisible('#w-p')) { const u = x.user ?? now.user; if (u && await p.isVisible('#w-u')) await p.fill('#w-u', u); await p.fill('#w-p', String(x.psk ?? x.pass ?? now.psk ?? now.pass ?? '')); await p.click('#sheet form .btn:not(.alt)'); } } await p.click('#sheet [data-act=close]');
}
/* радио точки ставится командами контроллера */
async function radio(p, a, x) { const w = await p.evaluate(() => Object.keys(GAME.T.net.d).find(d => GAME.T.net.d[d].wlc)), L = []; for (const k in x) { const m = /^(ch|pw|off)(24|5)$/.exec(k); if (m) L.push(`ap name ${a} ${m[1] === 'off' && !x[k] ? 'no ' : ''}dot11 ${m[2]}ghz ${m[1] === 'off' ? 'shutdown' : (m[1] === 'ch' ? 'channel ' : 'txpower ') + (x[k] || 'auto')}`); else if (k === 'prim') L.push(`ap name ${a} controller primary ${w} ${x[k]}`); else if (k === 'mode') L.push(`ap name ${a} mode ${x[k] || 'local'}`); else bad('правка точки не вводится игроком', a, k); } await dev(p, w); await paste(p, L.join('\n') + '\n'); }
/* ввести эталон: how = tap | key | paste */
export async function repair(p, how = 'paste', id = '', wr = 1) {
  const list = await p.evaluate(() => GAME.T.list.slice().reverse().map(f => f.fix)), lines = [], seen = new Set();
  for (const fix of list) for (const [d, x] of Object.entries(fix)) {
    if (d === '_med') { for (const [k, f] of Object.entries(x)) await wires(p, k, f); continue; } if (d[0] === '_') continue; if (typeof x === 'object' && !('cable' in x)) { const D = await p.evaluate(d => ({ w: !!GAME.T.net.d[d].wifi, a: !!GAME.T.net.d[d].lap }), d); if (D.a) { await radio(p, d, x); continue; } if (D.w && ['ssid', 'psk', 'user', 'pass', 'off'].some(k => k in x)) { await wifi(p, d, x); continue; } } if (typeof x === 'object' && ('cable' in x || 'loop' in x)) { await dev(p, d); await p.click('.chips [data-act=wires]'); await p.click('#sheet [data-act=wiresgo]'); continue; } if (typeof x === 'object') { if (Object.keys(x).join() !== 'cache') await adapter(p, d, x); if ('cache' in x) { await dev(p, d); await paste(p, await p.evaluate(d => ({ mac: 'sudo dscacheutil -flushcache', linux: 'sudo resolvectl flush-caches' })[GAME.T.net.b.dev[d].os] || 'ipconfig /flushdns', d) + '\n'); } continue; } await dev(p, d); seen.add(d);
    const L = ['configure terminal', ...x.split('\n').map(s => s.trim()), 'end', ...(wr ? ['write memory'] : [])];
    if (/^ ?do (copy|erase|reload|delete)/m.test(x)) { for (const l of L) { await answer(p, l); if (/^do reload/.test(l)) for (const q of ['enable', 'configure terminal']) await answer(p, q); } }
    else if (how === 'tap') for (const l of L) { await tapType(p, l); await ospf(p, y => tapType(p, y)); } else if (how === 'key') for (const l of L) { const k = async s => { await p.keyboard.type(s); await p.keyboard.press('Enter'); }; await k(l); await ospf(p, k); } else await paste(p, L.flatMap(l => /^(do )?clear (ip|ipv6) ospf (\d+ )?process$/i.test(l) ? [l, 'yes'] : [l]).join('\n') + '\n');
    lines.push(...await p.evaluate(d => GAME.T.logs[d].filter(l => l[0] === 'bad' || /Внутренняя/.test(l[1])).map(l => d + ': ' + l[1]), d));
  }
  for (const l of new Set(lines)) if (!/^\S+: (%(LIN[EK]|OSPF|BGP|PM|SSH)|.*(Warning|portfast|Duplicate entry))/s.test(l)) bad(id, 'ответ консоли', l.replace(/\n/g, ' '));
}
export async function check(p) { await press(p, '.top [data-act=check]'); await p.waitForSelector('#sheet .sh', { timeout: 15000 }); return p.textContent('#sheet h2'); }

export async function review(p, root = '#sheet', min = 4) {
  const box = p.locator(root + ' .reviewSteps').first(), pages = box.locator(':scope > section');
  await box.locator(':scope > summary').tap();
  const count = await pages.count(), xp = () => p.evaluate(() => GAME.S.docs.me.xp), before = await xp();
  if (count < min) bad('короткий разбор', count);
  for (let i = 0; i < count; i++) {
    const page = pages.nth(i);
    if (!await page.isVisible() || await box.locator(':scope > section:visible').count() !== 1) bad('страница разбора', i);
    const text = await page.innerText();
    if (/undefined|\[object Object\]/.test(text) || process.env.GLANG === 'en' && /[а-яё]/i.test(text)) bad('текст разбора', text.slice(0, 240));
    if (await page.evaluate(e => e.scrollWidth > e.clientWidth + 1)) bad('ширина разбора', i);
    if (i === 1) {
      if (await page.locator('details').count()) await page.locator('summary').first().tap();
      await page.locator('[data-turn="-1"]').tap();
      if (!await pages.first().isVisible()) bad('назад');
      await pages.first().locator('[data-turn="1"]').tap();
    }
    await page.locator('[data-turn="1"]').tap();
  }
  if (await box.evaluate(e => e.open) || before !== await xp()) bad('завершение разбора');
}

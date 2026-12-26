/* Тикет с поломкой нельзя закрыть без ремонта, а «Новая касса», закрытая ошибкой до 24.12, проходится заново без потери прогресса */
import { phone, ready, bad, shot, stop, repair, dev, paste, check } from './lib.mjs';
const p = await phone(390, 760), ev = (f, a) => p.evaluate(f, a), next = async () => { await p.click('#sheet [data-act^=story]'); await ready(p); };
await ev(() => GAME.open('story', 'coffee')); await ready(p);
for (const n of [1, 2, 3, 4]) { await p.click('#tb-map'); await shot(p, 'm' + n); if (n === 1 && await p.isVisible('.mh')) bad('подпись на первом тикете'); await repair(p, 'paste', 'c' + n); await check(p); await next(); }
await p.click('#tb-map'); await shot(p, 'm5'); if (!/новая|new/.test(await p.textContent('#map .nw'))) bad('нет отметки кассы');
/* ничего не трогаем: сразу, после выхода, после перезагрузки */
const fails = async w => { const h = await check(p); if (/закрыт|closed|работает|is up/i.test(h)) bad('закрылся без ремонта', w, h); await p.click('#sheet [data-act=close]'); };
await fails('сразу'); await p.click('[data-act=leave]'); await p.click('.tk.cur'); await ready(p); await fails('после выхода'); await p.reload(); await ready(p); await fails('после перезагрузки');
/* сохранение, начатое до исправления: порт выучил второй MAC */
const st5 = await ev(() => { const s = JSON.parse(JSON.stringify(GAME.S.docs)), c = s.c_coffee.cur; c.net.cfg.SW1.t = c.net.cfg.SW1.t.replace(/( switchport port-security mac-address sticky )3c52\.8211\.a001/, '$13c52.8277.b002\n$13c52.8211.a001'); delete c.net.err; delete c.did; return JSON.stringify(s); });
const q = await phone(390, 760, true, st5); await q.waitForSelector('.next .btn'); await q.click('.next .btn'); await ready(q); const h5 = await check(q); if (/закрыт|closed|работает|is up/i.test(h5)) bad('старое сохранение закрылось', h5);
/* уже закрытый ошибкой, игрок на шестом */
await ev(() => { GAME.T.did = 1; }); await repair(p, 'paste', 'c5'); await check(p); await next();
const st6 = await ev(() => { const s = JSON.parse(JSON.stringify(GAME.S.docs)), c = s.c_coffee, two = t => t.replace(/ switchport port-security mac-address sticky\n(?! switchport port-security mac)/, m => m + ' switchport port-security mac-address sticky 3c52.8277.b002\n switchport port-security mac-address sticky 3c52.8211.a001\n'), old = t => two(t).replace(/.*b002\n/, '');
  c.net.cfg.SW1.t = two(c.net.cfg.SW1.t.replace(/.*sticky 3c52.*\n/g, '')); c.sc.SW1 = old(c.net.cfg.SW1.t.replace(/.*sticky 3c52.*\n/g, '')); c.cur.net.cfg.SW1.t = c.net.cfg.SW1.t; c.cur.boot.SW1 = c.cur.sc.SW1 = c.net.cfg.SW1.t; c.log['coffee-5'].ch = ['! SW1', 'interface FastEthernet0/1', ' switchport port-security mac-address sticky 3c52.8277.b002']; return JSON.stringify(s); });
const r = await phone(390, 760, true, st6), d0 = JSON.parse(st6).c_coffee, d1 = await r.evaluate(() => GAME.S.docs.c_coffee);
if (d1.k !== d0.k || d1.redo !== 'coffee-5' || /8211/.test(JSON.stringify(d1)) || /b002\\n switchport port-security mac-address/.test(JSON.stringify(d1)) || d1.t !== d0.t + 1) bad('починка сохранения', d1.k, d1.redo, d1.t - d0.t);
await r.evaluate(() => GAME.go('c-coffee')); await r.waitForSelector('.tag.rp .btn'); await shot(r, 'redo'); await r.click('.tag.rp .btn'); await ready(r); const h0 = await check(r); if (/закрыт|closed/i.test(h0)) bad('повтор закрылся сам'); await r.click('#sheet [data-act=close]');
await repair(r, 'paste', 'redo'); const h1 = await check(r); if (!/закрыт|closed/i.test(h1)) bad('повтор не закрылся', h1); const d2 = await r.evaluate(() => GAME.S.docs.c_coffee); if (d2.redo || d2.st['coffee-5'] !== 3 || d2.k !== 5 || !d2.cur) bad('после повтора', d2.redo, d2.st['coffee-5'], d2.k);
await r.click('#sheet [data-act=shut]'); if (await r.locator('.tag.rp .btn').count()) bad('карточка осталась'); await r.click('.tk.cur'); await ready(r); await r.click('#tb-map'); await shot(r, 'm6'); await repair(r, 'paste', 'c6'); const h6 = await check(r); if (!/закрыт|closed/i.test(h6)) bad('шестой', h6, await r.textContent('#sheet'));
/* страховка: поломка исчезла сама */
await r.click('#sheet [data-act^=story]'); await ready(r); await r.evaluate(() => { GAME.go('c-coffee'); }); await r.click('[data-act="replay:coffee:0"]'); await ready(r); await r.evaluate(() => { const T = GAME.T; NetSim.patch(T.net, T.task.fix); }); await r.click('.top [data-act=check]'); await r.waitForTimeout(1500); if (!/ошибка игры|bug in the game/.test(await r.textContent('#sheet'))) bad('страховка', await r.textContent('#sheet'));
await stop();

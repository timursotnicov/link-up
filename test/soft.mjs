/* Старые сохранения: правила, которые появились позже, не ломают сеть игрока; переставленный компьютер переживает перезагрузку */
import { phone, ready, repair, check, bad, shot, stop, dev } from './lib.mjs';
const p = await phone(390, 700);
await p.evaluate(() => { const S = NetSim, cl = CLIENTS.find(c => c.id === 'coffee'), n = S.make(cl, 3); S.patch(n, cl.tasks[3].fix); S.patch(n, { R1: 'ip access-list extended GUEST-IN\n no deny ip any 192.168.20.0 0.0.0.255\n' }); GAME.S.docs.c_coffee = { k: 4, st: {}, t: 1, net: S.save(n) }; GAME.open('story', 'coffee'); });
await ready(p); let r = await p.evaluate(() => [GAME.T.note, GAME.T.tests.some(t => t.soft), GAME.T.tests.length]); if (r[0] || r[1]) bad('сеть игрока сброшена', JSON.stringify(r)); await repair(p); if (!/закрыт|работает/.test(await check(p))) bad('coffee-5 не закрылся');
await p.evaluate(() => { GAME.S.docs.c_coffee = { k: 1, st: {}, t: 1 }; GAME.open('story', 'coffee'); }); await ready(p); await p.click('#tb-map'); await shot(p, 'desk-map'); if (!/Fa0\/5/.test(await p.textContent('#map'))) bad('нет нового порта на схеме'); await dev(p, 'OFFICE');
await p.waitForTimeout(600); await p.reload(); await p.waitForSelector('.tk.cur'); await p.click('.tk.cur'); await ready(p); if (await p.evaluate(() => GAME.T.net.peer['OFFICE|Ethernet0'].i) !== 'FastEthernet0/5') bad('порт потерян'); await repair(p); if (!/закрыт/.test(await check(p))) bad('coffee-2 не закрылся');
await stop();

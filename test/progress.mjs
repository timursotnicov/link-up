import { phone, ready, bad, stop, dev, paste, review, repair, check } from './lib.mjs';
const p = await phone(390, 700);
await p.evaluate(() => GAME.open('replay', 'campus', 7)); await ready(p); await dev(p, 'MACBOOK');
await paste(p, 'nslookup\n10.50.1.22\n10.50.1.23\nexit\nipconfig\n');
const logs = await p.locator('#log').innerText();
if (!logs.includes('22.1.50.10.in-addr.arpa') || !logs.includes('23.1.50.10.in-addr.arpa') || !logs.includes('usage: ipconfig')) bad('PTR session', logs);
if (await p.locator('#log pre').evaluateAll(a => a.some(e => /NXDOMAIN|usage: ipconfig/.test(e.innerText) && e.scrollWidth > e.clientWidth + 1))) bad('DNS overflow');
const run = async (challenge, hint) => {
  await p.evaluate(c => GAME.open('lesson', 'stp', c), challenge);
  await p.waitForFunction(c => GAME.T?.L?.id === 'stp' && GAME.T.challenge === c && !GAME.T.closed && document.querySelector('#les .lh'), challenge);
  const cmds = await p.evaluate(() => GAME.T.L.steps.map(s => s.c));
  for (const [i, cmd] of cmds.entries()) {
    if (challenge && await p.locator('#les pre').count()) bad('visible answer', i);
    if (!challenge) await p.tap('[data-act=lshow]');
    else { if (hint && !i) await p.tap('[data-act=lpeek]'); await paste(p, cmd + '\n'); }
    await p.tap('[data-act=lnext]');
  }
  await p.waitForSelector('#sheet .score');
  return p.evaluate(() => [GAME.S.docs.les.best.stp || 0, GAME.S.docs.me.xp]);
};
const [a, xp] = await run(false), [b] = await run(true, true), [c] = await run(true), [d, end] = await run(true, true);
if (a || b !== 8 || c !== 9 || d !== 9 || xp !== end) bad('progress', a, b, c, d, xp, end);
await review(p, '#sheet', 9);
await p.evaluate(() => GAME.open('story', 'coffee')); await ready(p);
await repair(p, 'paste', 'coffee-1'); await check(p);
if (!(await p.locator('#sheet .reviewSteps').textContent()).includes('192.168.10.1')) bad('gateway');
await review(p, '#sheet', 5);
await p.tap('#sheet [data-act=shut]'); await p.tap('.jr > details > summary');
await review(p, '.jr', 5);
await stop();

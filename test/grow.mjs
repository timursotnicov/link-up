/* Рост кофейни: каждый тикет добавляет вещь, чехол стоит и снимается, выбор сохраняется, старое сохранение получает всё сразу */
import { phone, ready, bad, shot, stop, repair, check } from './lib.mjs';
const p = await phone(+process.env.W || 390, +process.env.H || 760), txt = s => p.textContent(s);
await p.evaluate(() => GAME.go('c-coffee')); await p.waitForSelector('.gr'); await shot(p, 'g0');
for (let i = 1; i <= 8; i++) {
  await p.evaluate(() => GAME.open('story', 'coffee')); await ready(p); if (await p.locator('#tick .art-nudge').count() !== 1) bad(i, 'нет чехла в тикете'); if (!(await txt('#tick .gh')).trim()) bad('нет намёка'); if (i < 3) await shot(p, 'gt' + i);
  const n = await p.evaluate(() => document.querySelector('#tick .lv svg').innerHTML.length); await repair(p, 'paste', 'c' + i); await check(p); if (await p.isVisible('#sheet [data-act=finish]')) await p.click('#sheet [data-act=finish]');
  if (await p.locator('#sheet .art-lift').count() !== 1) bad(i, 'чехол не снимается'); if (await p.locator('#sheet .art-pop').count() < 1) bad(i, 'обновка не появляется'); if (!await p.locator('#gc').count()) bad(i, 'нет карточки обновки');
  if (i === 1) { await p.waitForTimeout(2050); await shot(p, 'gmid'); } await p.waitForTimeout(i === 1 ? 1200 : 3200); await shot(p, 'gf' + i);
  if (i === 4) { await p.click('#gc [data-act$=":b"]'); if (await p.evaluate(() => GAME.S.docs.c_coffee.pick[4]) !== 'b') bad('выбор не сохранён'); await shot(p, 'gpick'); await p.click('#gc [data-act$=":a"]'); await p.click('#gc [data-act$=":b"]'); }
  if (await p.evaluate(() => GAME.S.docs.c_coffee.k) !== i) bad('счёт', i);
}
await p.click('#sheet [data-act=shut]'); await p.waitForSelector('.gr'); await shot(p, 'g8'); if (await p.locator('.gr .gp').count() !== 1) bad('несделанный выбор вывески не предложен'); await p.click('.gr [data-act$=":b"]'); if (await p.locator('.gr .gp').count()) bad('выбор не закрылся'); await shot(p, 'g8b');
const entries = p.locator('.jr > details');
if (await entries.count() !== 8) bad('в журнале должно быть 8 тикетов');
for (const d of await entries.all()) await d.locator(':scope > summary').click();
const review = entries.first().locator('.reviewSteps').first();
await review.locator(':scope > summary').click();
await review.locator('section:visible [data-turn="1"]').click();
await review.locator('section:visible details summary').click();
if (!await review.locator('section:visible details[open] p').isVisible()) bad('не открылось объяснение');
if (await p.locator('.jr .gp').count() !== 2) bad('в журнале нет смены выбора'); await p.reload(); await p.waitForSelector('.gr'); if (JSON.stringify(await p.evaluate(() => GAME.S.docs.c_coffee.pick)) !== '{"4":"b","6":"b"}') bad('выбор после перезагрузки');
await p.evaluate(() => GAME.go('clients')); await p.waitForSelector('.grid'); await shot(p, 'ghome'); await stop();

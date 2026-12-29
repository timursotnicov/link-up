import { phone, bad, stop } from './lib.mjs';

const p = await phone(390, 700, true, JSON.stringify({
  c_coffee: { k: 5, st: { 'coffee-1': 3 }, t: 1 }
}));
const y = () => p.locator('#app').evaluate(el => el.scrollTop);
async function check(expected, label) {
  const actual = await y();
  if (Math.abs(actual - expected) > 1) bad(label, actual, 'expected', expected);
}
const row = '[data-act="lgo:pagination"]', run = '[data-act="lrun:pagination"]';
await p.tap('#nav [data-go="learn"]');
await p.locator(row).evaluate(el => el.scrollIntoView({block:'center'}));
const list = await y();
if (list < 500) bad('short list', list);
await p.tap(row);
await p.waitForSelector(run);
await check(0, 'new lesson');
await p.tap('.top [data-act="learn"]');
await p.waitForSelector(row);
await check(list, 'lesson back');

await p.tap(row);
await p.waitForSelector(run);
await p.locator(run).scrollIntoViewIfNeeded();
const reading = await y();
if (!reading) bad('lesson did not scroll');
await p.tap(run);
await p.waitForSelector('#les');
await p.goBack();
await p.waitForSelector(run);
await check(reading, 'practice back');
await p.goBack();
await p.waitForSelector(row);
await check(list, 'browser back');
await p.tap('#nav [data-go="clients"]');
await p.waitForSelector('#nav [data-go="clients"][aria-current]');
await check(0, 'independent tabs');
await p.tap('#nav [data-go="learn"]');
await p.waitForSelector(row);
await check(list, 'tab return');
await p.tap('#nav [data-go="me"]');
await p.tap('[data-act="exam:encor"]');
const ccna = p.locator('.wrap details:has(> .dm)').first();
await ccna.locator('> summary').tap();
await ccna.locator('details > summary').first().tap();
const topic = ccna.locator('[data-act^="theme:"]').first();
await topic.evaluate(el => el.scrollIntoView({block:'center'}));
const progress = await y();
await topic.tap();
await p.waitForSelector('[data-act="thback"]');
await p.tap('[data-act="thback"]');
await p.waitForSelector('[data-act="exam:encor"]');
if (!await topic.isVisible()) bad('collapsed exam');
await check(progress, 'nested exam');
await p.evaluate(() => GAME.go('c-coffee'));
const entry = p.locator('.jr details:has(> [data-go^="d-"])').first();
await entry.locator('> summary').tap();
const guide = entry.locator('[data-go^="d-"]');
await guide.evaluate(el => el.scrollIntoView({block:'center'}));
const journal = await y();
await guide.tap();
await p.waitForURL('**/#d-*');
await p.goBack();
await p.waitForSelector('.jr');
if (!await guide.isVisible()) bad('collapsed journal');
await check(journal, 'journal');
await stop();

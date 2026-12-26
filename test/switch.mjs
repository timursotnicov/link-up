/* Старый русский прогресс открывается на английском, темы считаются в одной строке. node test/switch.mjs <state.json> */
import fs from 'fs'; import { launch, URL0, OUT } from './env.mjs';
const b = await launch(), p = await (await b.newContext({ viewport: { width: 390, height: 760 } })).newPage(); p.on('pageerror', e => console.log('JS', e.message));
await p.goto(URL0); await p.evaluate(s => localStorage.setItem('net-game-1', s), fs.readFileSync(process.argv[2], 'utf8')); await p.reload(); await p.waitForSelector('#nav button');
const cyr = async m => { const r = (await p.innerText('body')).split('\n').filter(x => /[а-я]/i.test(x) && x.trim() !== 'Русский'); console.log(m, r.length ? r : 'чисто'); };
await cyr('клиенты'); await p.evaluate(() => location.hash = 'me'); await p.waitForTimeout(200); await cyr('прогресс'); await p.screenshot({ path: OUT + '/sw.png', fullPage: true });
await p.evaluate(() => GAME.open('wild')); await p.waitForSelector('#tick .tag'); await cyr('звонок');
console.log(await p.evaluate(() => Object.keys(GAME.S.docs.me.top).filter(k => !/[а-я]/i.test(k)))); await b.close();

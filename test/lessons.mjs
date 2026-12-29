/* Уроки, план, разборы: каждый урок руками и через «Сделай за меня». GLANG=en для английского */
import { phone, ready, bad, shot, stop, repair, paste, adapter, check } from './lib.mjs';
const p = await phone(390, 700), T = () => p.evaluate(() => ({ i: GAME.T?.i, ok: GAME.T?.ok, closed: GAME.T?.closed })), cyr = async m => { if (process.env.GLANG !== 'en') return; const r = await p.evaluate(() => (document.body.innerText.match(/[^\n]*[а-яё][^\n]*/gi) || []).filter(x => x !== 'Русский')); if (r.length) bad(m, 'кириллица', r[0]); const w = await p.evaluate(() => document.querySelector('#app').scrollWidth > innerWidth + 1); if (w) bad(m, 'шире экрана'); };
await shot(p, 't0'); await cyr('дом'); if (await p.locator('.first button').count() !== 3) bad('нет знакомства'); await p.click('.first [data-go=learn]'); await p.waitForSelector('.tk'); await shot(p, 'tl'); await cyr('уроки');
const ids = process.env.ONLY_LABS?.split(',') || await p.evaluate(() => LESSONS.map(l => l.id));
for (const how of process.env.HOW ? [process.env.HOW] : ['type', 'show']) for (const id of ids) {
  await p.evaluate(() => location.hash = 'learn'); await p.waitForSelector(`[data-act="lgo:${id}"]`); await p.click(`[data-act="lgo:${id}"]`); await p.waitForSelector('[data-act^=lrun]'); await cyr(id);
  if (id === 'dockerReport' && how === 'type') {
    await p.click('.labFree summary');
    const exec = async i => {
      await p.click('[data-docker="'+i+'"]');
      await p.click('#dockerRun');
      return p.textContent('#dockerOut');
    };
    if (!(await exec(0)).includes('link-check:1')) bad('docker build');
    if (!(await exec(2)).includes('Gi0/1')) bad('docker run');
    if (!(await exec(4)).includes('Exited (0)')) bad('docker ps -a');
    if (!(await exec(5)).includes('Gi0/1')) bad('docker logs');
    await p.click('.labFree summary');
  }
  if (id === 'ansible' && how === 'type') {
    await p.click('.labFree summary');
    const yaml = (await p.inputValue('#yaml')).replace('TO-', 'FROM-{{ inventory_hostname }}-TO-');
    await p.fill('#yaml', yaml);
    const run = async flags => {
      await p.fill('#launch', 'ansible-playbook -i hosts.ini links.yml' + flags);
      await p.click('#deploy');
      return p.textContent('#recap');
    };
    if (!(await run(' --check --diff')).includes('FROM-R1-TO-R2')) bad('no preview');
    if (!(await run(' --limit R2')).includes('changed=1')) bad('dry run wrote data');
    if (!/R1 : ok=1 changed=1[\s\S]*R2 : ok=1 changed=0/.test(await run(''))) bad('scope');
    if ((await run('')).includes('changed=1')) bad('not idempotent');
    await p.click('.labFree summary');
  }
  if (how === 'type') await p.screenshot({ path: `/tmp/ui/r-${id}.png`, fullPage: true }); await p.click('[data-act^=lrun]'); await p.waitForFunction(() => GAME.T?.L && document.querySelector('#les .lh'));
  const S = await p.evaluate(id => LESSONS.find(l => l.id === id).steps, id);
  for (let i = 0; i < S.length; i++) {
    const s = S[i]; let t = await T(); if (t.i !== i || t.ok) bad(id, i + 1, 'шаг начался не так', JSON.stringify(t)); await cyr(id + i); if (how === 'type' && i < 3) await shot(p, `s-${id}${i + 1}`);
    if (how === 'show') await p.click('[data-act=lshow]');
    else if (s.work) {
      const answer = await p.evaluate(k => Workshop.files[k][2], s.work);
      await p.fill('#job', s.work === 'patch' ? answer.replace('"r7"', '"r6"') : 'invalid');
      await p.click('#execute');
      if ((await T()).ok || !(await p.textContent('#jobErr'))) bad('accepted invalid',s.work);
      if (s.work === 'patch' && !(await p.textContent('#jobErr')).includes('412')) bad('stale ETag');
      await p.fill('#job', answer);
      await p.click('#execute');
    }
    else if (s.q) { if (await p.locator('.lq .no').count()) bad(id, i + 1, 'вариант зачёркнут до ответа'); await p.click('[data-act="lq:1"]'); if (await p.locator('.lq .no').count() !== 1 || !await p.locator('.lq .no[data-act="lq:1"]').count()) bad(id, i + 1, 'зачёркнут не тот вариант'); if ((await T()).ok) bad(id, 'неверный ответ принят'); await cyr(id + i + 'q'); if (id === 'vlan') await shot(p, 's-q'); await p.click('[data-act="lq:0"]'); }
    else if (s.ev === 'map') await p.click('#tb-map'); else if (s.ev === 'check') await p.click('#les [data-act=check]'); else if (s.ev) await p.click(`#map [data-act="node:${s.ev.slice(4)}"]`);
    else if (s.pc) { const k = Object.keys(s.pc)[0]; await p.click('.chips [data-act=adapter]'); await p.fill('#a-' + k, s.pc[k]); await p.click('#sheet [data-act=apply]'); }
    else { /* по строке: шаг не засчитан раньше последней команды */ const C = s.c.split('\n'); for (const [j, l] of C.entries()) { await paste(p, l + '\n'); if (j < C.length - 1 && (await T()).ok) { bad(id, i + 1, 'засчитан раньше последней команды, после', l); break; } } }
    await p.waitForTimeout(60); t = await T(); if (!t.ok) { bad(id, i + 1, 'не засчитан', await p.evaluate(() => JSON.stringify(GAME.T.logs[GAME.T.dev].slice(-3)))); await p.evaluate(() => { GAME.T.ok = 1; }); break; }
    await cyr(id + i + 'ok'); if (how === 'type' && i < 3) await shot(p, `s-${id}${i + 1}ok`); await p.click('[data-act=lnext]');
  }
  await p.waitForSelector('#sheet .score'); if (how === 'type' && id === 'addr') await shot(p, 's-end');
}
if (process.env.HOW !== 'show') {
/* короткая запись засчитывается */
await p.evaluate(() => GAME.open('lesson', 'vlan')); await p.waitForFunction(() => GAME.T?.L && GAME.T.i === 0 && !GAME.T.closed && document.querySelector('#les .lh')); await paste(p, 'sh mac add\n'); if (!(await T()).ok) bad('сокращение не засчитано');
/* план и разбор в сюжете */
await p.evaluate(() => GAME.open('story', 'coffee')); await ready(p); const N = 8;
for (let n = 1; n <= N; n++) {
  await p.click('#tb-ticket'); await p.click('#tick [data-act=plan]'); await p.waitForSelector('#sheet .how'); await cyr('план ' + n); if (n === 1) { await p.click('#sheet summary'); await shot(p, 'plan'); await p.click('#sheet [data-act^=lgo]'); await p.waitForSelector('[data-act="story:coffee"].btn'); await shot(p, 'pl-les'); await p.click('.rd [data-act="story:coffee"]'); await ready(p); } else await p.click('#sheet [data-act=close]');
  if (await p.evaluate(n => { location.hash; return false; }, n)) bad(); await repair(p, 'paste', 'c' + n); await check(p); if (n === 1) await shot(p, 'fin'); await p.click(`#sheet [data-go="d-coffee-${n}"]`); await p.waitForSelector('.not'); await cyr('разбор ' + n); await p.evaluate(() => { document.querySelector('#app').style.height = 'auto'; }); await p.screenshot({ path: `/tmp/ui/d${n}.png` }); await p.evaluate(() => { document.querySelector('#app').style.height = ''; });
  if (n < N) { await p.click('.rd [data-act="story:coffee"]'); await ready(p); }
}
await p.evaluate(() => location.hash = 'learn'); await p.waitForTimeout(100); await shot(p, 'tl2'); await p.evaluate(() => location.hash = 'd-coffee-3'); await p.waitForSelector('.not');
const w = await phone(1280, 800, false); await w.evaluate(() => GAME.open('lesson', 'start')); await w.waitForFunction(() => document.querySelector('#les .lh')); await w.waitForTimeout(200); await shot(w, 'wide'); if (await w.evaluate(() => { location.hash = 'd-coffee-3'; return 0; })) bad(); await w.waitForTimeout(200); if (await w.locator('.not').count()) bad('разбор открыт до закрытия тикета');
}
await stop();

/* Схемы всех клиентов в настоящем WebKit (движок Safari): значки не заезжают на плашку и подвал, подписи внутри рамки.
   Нужны пакеты Playwright WebKit (npx playwright install webkit). PORT0=8123 LANGS=ru,en SIZES=390x700,375x553,320x480 */

const port = process.env.PORT0 || 8123, Z = ms => new Promise(r => setTimeout(r, ms)); await Z(800);
const { webkit } = await import('playwright');
const browser = await webkit.launch();
const page = await browser.newPage();
const js = (fn, ...args) => page.evaluate(fn, args);
const shot = path => page.screenshot({ path });
let n = 0, all = 0;
try {
for (const lang of (process.env.LANGS || 'ru,en').split(',')) for (const sz of (process.env.SIZES || '390x700,375x553,320x480').split(',')) {
  const [w, h] = sz.split('x').map(Number); await page.goto(process.env.URL0 || `http://127.0.0.1:${port}/#clients`); await Z(700);
  /* окно меньше заданного не сделать, поэтому игра живёт в рамке нужного размера */
  await js(([w, h, l]) => { document.body.innerHTML = ''; const f = document.createElement('iframe'); f.style.cssText = `position:fixed;left:0;top:0;border:0;width:${w}px;height:${h}px`; f.src = '/index.html?x=' + Math.random(); f.id = 'f'; localStorage.clear(); localStorage.setItem('net-game-1', JSON.stringify({ me: { xp: 9, chips: 1, days: {}, top: {}, wild: {}, lvl: 0, two: 0, lang: l, t: 1 } })); document.body.append(f); }, w, h, lang); await Z(1500);
  const list = await js(() => document.querySelector('#f').contentWindow.CLIENTS.map(c => [c.id, c.tasks.length])); let first = 1;
  for (const [id, len] of list) for (let k = 0; k < len; k++) {
    await js(([id, k]) => { const w = document.querySelector('#f').contentWindow; w.GAME.S.docs['c_' + id] = { k, st: {}, notes: id === 'coffee' ? { R1: ['192.168.10.1', '192.168.20.1', '192.168.30.1', '203.0.113.2'] } : {} }; w.GAME.go('clients'); w.GAME.open('story', id); }, id, k);
    let r; for (let i = 0; i < 60; i++) { await Z(40); r = await js(([id, k]) => {
      const f = document.querySelector('#f').contentWindow, d = f.document; if (f.GAME.T?.cl.id !== id || f.GAME.T.k !== k || !d.querySelector('#tb-map')) return null; d.querySelector('#tb-map').click(); const g = q => d.querySelector(q)?.getBoundingClientRect(), v = g('#map svg'), mh = g('#map .mh'), mf = g('#map .mf'), pane = g('#map'), o = []; if (!v?.height) return ['нет схемы'];
      for (const e of d.querySelectorAll('#map .d')) { const b = [...e.children].filter(x => x.getAttribute('fill') !== 'transparent').map(x => x.getBoundingClientRect()), t = Math.min(...b.map(x => x.top)), m = Math.max(...b.map(x => x.bottom)), l = Math.min(...b.map(x => x.left)), q = Math.max(...b.map(x => x.right)), N = e.dataset.act.slice(5); if (mh && t < mh.bottom) o.push(`${N} на плашке ${Math.round(mh.bottom - t)}px`); if (m > mf.top) o.push(`${N} на подвале ${Math.round(m - mf.top)}px`); if (l < -1 || q > pane.right + 1) o.push(N + ' за краем'); }
      if (mf.bottom > pane.bottom + 1) o.push('подвал за экраном'); if (v.height < 150) o.push('схема всего ' + Math.round(v.height)); return o; }, id, k); if (r) break; }
    all++; if (!r) r = ['не открылась']; if (r.length) { n++; if (n < 25) console.log(lang, sz, id, k + 1, r.join('; ')); } if (id === 'coffee' && k === 6 || k === len - 1) await shot(`/tmp/wk-${port}-${lang}-${sz}-${id}${k + 1}.png`);
  }
}
console.log(`схем ${all}, с ошибками ${n}`); process.exitCode = n ? 1 : 0;
} finally { await browser.close(); }

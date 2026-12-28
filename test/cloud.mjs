import assert from 'node:assert/strict';
import { launch, URL0 } from './env.mjs';
const browser = await launch(), key = 'a'.repeat(43), lang = process.env.GLANG || 'ru';
let state = { db: 'b'.repeat(32), version: 0, docs: {} }, writes = 0, race = false, offline = false;
const errors = [];
async function device(docs) {
  const p = await browser.newPage({ viewport: { width: 390, height: 700 }, hasTouch: true, isMobile: true });
  p.setDefaultTimeout(6000);
  p.on('pageerror', e => errors.push(e.message));
  await p.addInitScript(([lang, docs]) => {
    window.GAME_LANG = lang;
    if (!localStorage['net-game-1']) localStorage['net-game-1'] = JSON.stringify(docs);
  }, [lang, docs]);
  await p.route('**/api/progress', async route => {
    const r = route.request();
    if (offline) return route.abort();
    if (r.headers().authorization !== 'Bearer ' + key) return route.fulfill({ status: 401, json: {} });
    if (r.method() === 'GET') return route.fulfill({ json: state });
    if (race) { race = false; state.version++; state.docs.les.m.ospf = '2026-12-26'; return route.fulfill({status:409,json:{}}); }
    const incoming = r.postDataJSON();
    assert.equal(incoming.version, state.version); assert.equal(incoming.db, state.db);
    assert.ok(!r.postData().includes(key));
    state = { ...incoming, version: incoming.version + 1 }; writes++;
    await route.fulfill({ json: { version: state.version, db: state.db } });
  });
  await p.goto(URL0 + '#me'); await p.waitForSelector('#cloudKey');
  return p;
}
const tap = (p, name) => p.tap('[data-cloud=' + name + ']');
const done = p => p.waitForFunction(() => /Synced|Синхронизировано/.test(document.querySelector('#cloud [role=status]')?.textContent));
async function connect(p) { await p.fill('#cloudKey', key); await tap(p,'on'); await done(p); }
try {
  const a = await device({me:{xp:30,t:10},c_coffee:{t:8,k:1,st:{},notes:{R1:['192.168.0.1']}},les:{m:{stp:'2026-12-25'},best:{stp:8},t:12}});
  await a.tap('#cloud summary'); await tap(a,'generate');
  assert.match(await a.inputValue('#cloudKey'), /^[a-f0-9]{64}$/);
  await a.fill('#cloudKey','x'.repeat(43)); await tap(a,'on');
  await a.waitForFunction(() => /Invalid key|Неверный ключ/.test(document.querySelector('#cloud').innerText));
  assert.equal(writes,0); assert.equal(await a.evaluate(()=>localStorage.getItem('link-up:cloud-key')),null);
  await connect(a); assert.equal(state.docs.me.xp,30);
  const b = await device({me:{xp:10,t:15},les:{m:{dns:'2026-12-25',stp:'2026-12-27'},best:{stp:6},t:12}});
  race = true; await connect(b);
  assert.deepEqual(Object.keys(state.docs.les.m).sort(), ['dns','ospf','stp']);
  assert.equal(state.docs.les.best.stp,8); assert.equal(state.docs.me.xp,30);
  const prev = writes; await a.reload(); await done(a);
  assert.equal(await a.evaluate(() => Object.keys(GAME.S.docs.les.m).length),3);
  assert.equal(writes,prev);
  assert.equal(state.docs.les.m.stp,'2026-12-25');
  state.docs.c_coffee = { k:1, st:{}, t:99, notes:{} }; state.version++;
  await tap(a,'now'); await done(a);
  assert.deepEqual(await a.evaluate(()=>GAME.S.docs.c_coffee.notes),{});
  await a.tap('#s-chips');
  await a.waitForResponse(r => r.url().endsWith('/api/progress') && r.request().method() === 'PUT');
  await done(a); assert.equal(state.docs.me.chips,0);
  offline = true; await a.tap('#s-chips');
  await a.waitForFunction(() => /Cloud unavailable|Нет связи/.test(document.querySelector('#cloud').innerText));
  offline = false; await a.evaluate(()=>dispatchEvent(new Event('online'))); await done(a);
  assert.equal(state.docs.me.chips,1);
  await tap(a,'off'); await a.reload(); await a.waitForSelector('#cloudKey');
  assert.equal(await a.evaluate(()=>GAME.S.docs.me.xp),30);
  assert.equal(await a.evaluate(()=>localStorage.getItem('link-up:cloud-key')),null);
  // Две независимые правки открытого тикета. Запрос сразу после Enter, до таймера keep().
  await connect(a);
  const open = async p => {
    await p.evaluate(() => { window.GAME_FAST = 1; GAME.open('story','coffee'); });
    await p.tap('#tb-con'); await p.waitForSelector('.kb');
  };
  const edit = (p, dev, name) => p.evaluate(([dev,name]) => {
    document.querySelector('[data-act="dev:' + dev + '"]').click();
    for (const line of ['conf t','hostname ' + name]) {
      GAME.T.line = line; GAME.T.car = 0;
      document.querySelector('.kb [data-k=enter]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:1}));
    }
    dispatchEvent(new Event('online'));
  }, [dev,name]);
  await open(a); await open(b);
  const sent = b.waitForResponse(r => r.url().endsWith('/api/progress') && r.request().method() === 'PUT' && r.request().postData().includes('PHONE'));
  await edit(b,'SW1','PHONE'); await sent;
  await edit(a,'R1','DESK');
  await a.waitForSelector('#sheet [data-act="alt:coffee:1"]');
  const both = await a.evaluate(()=>JSON.stringify(GAME.S.docs.c_coffee));
  assert.ok(both.includes('PHONE') && both.includes('DESK'));
  const reset = await device({ c_kettle2:{ rs:1, k:0, st:{}, paid:3, gear:{}, cab:[], t:101 } });
  state.docs.c_kettle2 = { k:3, st:{old:3}, net:{cfg:{}}, sc:{R1:'old'}, t:102 }; state.version++;
  await connect(reset);
  assert.equal(state.docs.c_kettle2.k,0);
  assert.equal(state.docs.c_kettle2.net,undefined);
  assert.equal(state.docs.c_kettle2.sc,undefined);
  assert.deepEqual(state.docs.c_kettle2.st,{});
  assert.deepEqual(errors,[]);
} finally { await browser.close(); }

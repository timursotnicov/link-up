/* Экраны игры. Состояние: S.docs (localStorage + облако), T: открытый тикет */
{
'use strict';
const Sim = window.NetSim, CL = window.CLIENTS.slice().sort((a, b) => a.order - b.order), CARDS = window.CARDS, ART = window.ART, PJ = window.PROJECT, EX = window.EXAM, TH = window.THEMES;
const $ = (s, r = document) => r.querySelector(s), app = $('#app'), nav = $('#nav'), sheet = $('#sheet');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
/* Язык: контент лежит по-русски, en/*.js накладывает английский по путям; прогресс от языка не зависит */
const tr = (ru, en) => window.LANG === 'ru' ? ru : en, en = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`, RU = {}, TE = {}, TR = {};
function overlay(root, map, key) {
  const src = RU[key] ||= {};
  for (const p in map) { const w = p.split('|'), last = w.pop(); let o = root; for (const s of w) o = Array.isArray(o) ? o.find(x => x?.id === s) || o[s] : o[s]; src[p] ??= o[last]; if (last === 'topic') { TE[src[p]] = map[p]; TR[map[p]] = src[p]; } o[last] = tr(src[p], map[p]); }
}
function applyLang() { window.LANG = me().lang || window.GAME_LANG || 'en'; for (const c of [...CL, ...window.LABS]) overlay(c, window.EN[c.id], c.id); overlay(CARDS, window.EN.cards, 'cards'); for (const [r, e] of PJ.TOPICS) { TE[r] ??= e; TR[e] ??= r; } document.documentElement.lang = window.LANG; }
const ic = n => `<span class="ic">${ART.mark(n)}</span>`;
const pick = a => a[Math.floor(Math.random() * a.length)], shuf = a => { a = a.slice(); for (let i = a.length; i-- > 1;) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const plur = (n, a, b, c) => n + ' ' + (n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c);
const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayN = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };

/* ---- хранение ---- */
const KEY = 'net-game-1', S = { docs: {} }, KEYS = KEY + ':sync', JP = x => JSON.parse(JSON.stringify(x));
/* недописанное или чужое сохранение не должно ронять игру: недостающие поля берутся по умолчанию */
const MEDEF = { xp: 0, chips: 1, days: {}, top: {}, wild: {}, lvl: 0, two: 0 }, isO = x => !!x && typeof x === 'object' && !Array.isArray(x);
function clean(id, v) {
  v = isO(v) ? { ...v } : {}; const need = (k, d) => { if (typeof v[k] !== typeof d || isO(d) !== isO(v[k])) v[k] = d; };
  if (id === 'me') for (const k in MEDEF) k !== 'chips' && k !== 'two' ? need(k, MEDEF[k]) : v[k] ??= MEDEF[k];
  if (id === 'cards' || id === 'les' || id === 'free') need('m', {}); if (id === 'calc') return window.CALC.clean(v); if (id === 'day') return EX.clean(v);
  if (id.startsWith('c_')) { need('k', 0); need('st', {}); const cl = CL.find(c => 'c_' + c.id === id); v.k = Math.max(0, Math.min(v.k, cl ? cl.tasks.length : 6)); if (v.cur && !(isO(v.cur) && isO(v.cur.net) && isO(v.cur.net.cfg) && isO(v.cur.boot))) v.cur = null; if (v.net && !isO(v.net.cfg)) v.net = null; for (const q of ['alt', 'old']) if (v[q] && !isO(v[q].w)) delete v[q]; if (v.rv && !isO(v.rv)) delete v.rv; if (v.plan !== undefined) v.plan = window.PLAN.clean(v.plan); if (id === 'c_kettle2') { need('gear', {}); need('inj', {}); if (!Array.isArray(v.cab)) v.cab = []; } }
  return v;
}
const disk = () => { try { const d = JSON.parse(localStorage.getItem(KEY)); if (!isO(d)) return {}; for (const id in d) d[id] = clean(id, d[id]); return d; } catch { return {}; } };
S.docs = disk();
/* base[id]: t той версии, что последней совпала с облаком. По ней видно, менялся ли документ только здесь, только там или в двух местах сразу */
const Sync = { dirty: new Set(), note: 0, base: {}, full: 0 };
try { Sync.base = JSON.parse(localStorage.getItem(KEYS)) || {}; } catch { /* пусто */ }
const NOTE = () => Sync.full ? tr('В браузере кончилось место, прогресс держится только в облаке и в этой вкладке.', 'The browser is out of storage. Progress is kept only in the cloud and in this tab.') : [tr('Прогресс хранится в этом браузере.', 'Progress is stored in this browser.'), tr('Облако сейчас недоступно, прогресс сохранён в этом браузере.', 'The cloud is unavailable right now. Progress is saved in this browser.'), tr('Прогресс сохраняется в твоём аккаунте и виден на всех устройствах.', 'Progress is saved to your account and shows on all your devices.')][Sync.note];
const local = () => { try { localStorage.setItem(KEY, JSON.stringify(S.docs)); localStorage.setItem(KEYS, JSON.stringify(Sync.base)); Sync.full = 0; } catch { Sync.full = 1; } };
const doc = id => S.docs[id], tm = v => v?.t || 0, body = v => JSON.stringify({ ...v, t: 0 });
/* Рабочая часть документа клиента: открытый тикет или сеть проекта. rv: { вкладка: время её последней правки }. Версия, у которой все отметки не старше, продолжает другую; если у каждой есть своя новая правка, это две разные работы */
const TAB = Math.random().toString(36).slice(2, 9), HOME = 'c_kettle2', WK = ['net', 'sc', 'gear', 'cab', 'inj', 'loss', 'net0', 'sc0', 'hn', 'gave'], canon = x => JSON.stringify(x, (_, v) => isO(v) ? Object.fromEntries(Object.keys(v).sort().map(k => [k, v[k]])) : v);
const work = (id, v) => id === HOME ? Object.fromEntries(WK.filter(k => v?.[k] !== undefined).map(k => [k, v[k]])) : { cur: v?.cur || null }, sig = (id, w) => canon(id === HOME ? [w.net, w.sc, w.gear, w.cab, w.inj] : w.cur && [w.cur.net, w.cur.sv, w.cur.sc]);
const ahead = (a, b) => Object.keys(a.rv || {}).some(k => a.rv[k] > (b.rv?.[k] || 0)), join = (a = {}, b = {}) => { const o = { ...a }; for (const k in b) o[k] = Math.max(o[k] || 0, b[k]); return Object.fromEntries(Object.entries(o).sort((x, y) => y[1] - x[1]).slice(0, 12)); };
/* пустая работа: тикет только открыли, сеть проекта не трогали */
const idle = (id, v, w) => id === HOME ? canon([v.gear, v.cab, v.inj]) === canon([w.gear, w.cab, w.inj]) && (!v.net || canon(v.net) === canon(v.net0)) : !v.cur || v.cur.did === 0;
const stamp = (id, v, old) => { if (!id.startsWith('c_') || !old && !v.cur && !v.net && !v.gear) return v; if (v.alt && v.alt.k !== v.k) delete v.alt; if (v.old && v.old.k !== v.k) delete v.old; return sig(id, work(id, v)) === sig(id, work(id, old)) && !v.alt === !old?.alt ? v : { ...v, by: phone() ? 'm' : 'd', rv: join(old && old.k === v.k ? v.rv : {}, { [TAB]: Date.now() }) }; };
const phone = () => matchMedia('(pointer:coarse)').matches;
/* Две версии одного документа с разных устройств или вкладок. Заработанное не пропадает, настройки берутся из более новой */
function merge(id, a, b) {
  if (!a || !b) return a || b; const [o, n] = tm(a) < tm(b) ? [a, b] : [b, a], r = { ...o, ...n }, mx = (x = {}, y = {}, f = Math.max) => { const z = { ...x }; for (const k in y) z[k] = k in z ? f(z[k], y[k]) : y[k]; return z; };
  if (id === HOME && (o.rs || 0) !== (n.rs || 0)) {
    const reset = (o.rs || 0) > (n.rs || 0) ? o : n;
    return { ...reset, paid: Math.max(o.paid || 0, n.paid || 0), best: mx(o.best, n.best), t: Math.max(tm(o), tm(n)) };
  }
  if (id === 'me') { r.xp = Math.max(o.xp, n.xp); if (o.calls || n.calls) r.calls = Math.max(o.calls || 0, n.calls || 0); r.days = mx(o.days, n.days); r.top = mx(o.top, n.top, (x, y) => y[1] >= x[1] ? y : x); r.wild = { ...o.wild, ...n.wild }; }
  else if (id === 'les') { r.m = mx(o.m, n.m, (x, y) => x < y ? x : y); r.best = mx(o.best, n.best); }
  else if (id === 'free') r.m = mx(o.m, n.m);
  else if (id === 'calc') Object.assign(r, window.CALC.merge(o, n));
  else if (id === 'day') Object.assign(r, EX.merge(o, n));
  else if (id === 'cards') r.m = mx(o.m, n.m, (x, y) => y[1] >= x[1] ? y : x);
  else if (id.startsWith('c_')) {
    /* сеть, открытый тикет и номер шага берутся целиком из той версии, что ушла дальше. rs: сколько раз проект начат заново */
    const w = (n.rs || 0) !== (o.rs || 0) ? (n.rs || 0) > (o.rs || 0) ? n : o : n.k !== o.k ? n.k > o.k ? n : o : o.rv && n.rv && !ahead(n, o) && ahead(o, n) ? o : n, l = w === n ? o : n; Object.assign(r, l, w); for (const k of ['alt', 'old', 'by']) if (w[k] === undefined) delete r[k];
    /* две разные работы над одним тикетом: на экране остаётся последняя, вторая ждёт в alt, пока игрок не выберет */
    if (o.k === n.k && (o.rs || 0) === (n.rs || 0) && o.rv && n.rv) { if (ahead(l, w) && ahead(w, l) && sig(id, work(id, l)) !== sig(id, work(id, w)) && !idle(id, l, w)) { if (idle(id, w, l)) Object.assign(r, work(id, l), { by: l.by }); else r.alt = { k: l.k, t: tm(l), by: l.by, w: work(id, l) }; } r.rv = join(o.rv, n.rv); }
    r.st = mx(o.st, n.st); if (w.redo) delete r.st[w.redo]; for (const k of ['log', 'notes', 'pick']) if (l[k] || w[k]) r[k] = { ...l[k], ...w[k] }; if (o.paid || n.paid) r.paid = Math.max(o.paid || 0, n.paid || 0); if (o.plan || n.plan) r.plan = window.PLAN.merge(o.plan, n.plan);
    if (l.fin && !w.fin) r.fin = l.fin; if (l.best && !w.best) r.best = l.best;
  }
  r.t = Math.max(tm(o), tm(n)); return r;
}
function put(id, v) {
  const d = disk()[id], old = S.docs[id]; v = { ...stamp(id, v, old), t: Math.max(Date.now(), tm(old) + 1, tm(d) + 1) }; if (d && tm(d) > tm(old)) { const m = merge(id, v, d); if (id.startsWith('c_') && sig(id, work(id, m)) !== sig(id, work(id, v)) || m.alt) setTimeout(() => refresh(new Set([id])), 0); v = { ...m, t: v.t }; } else if (old && body(old) === body(v)) return; /* в другой вкладке успели поиграть */
  S.docs[id] = v; local(); Sync.dirty.add(id); clearTimeout(Sync.tm); Sync.tm = setTimeout(flush, 1200);
}
const ref_ = id => Sync.db.collection('data/users/' + Sync.uid).doc(id);
/* Облако прислало свою версию: true, если здешняя от неё изменилась */
function recv(id, v) {
  v = clean(id, JP(v)); const my = S.docs[id], b = Sync.base[id]; Sync.base[id] = tm(v); if (my && tm(my) === tm(v)) return false;
  if (!my || tm(my) === b && !(id.startsWith('c_') && my.rv && ahead(my, v))) { S.docs[id] = v; return true; } Sync.dirty.add(id); if (tm(v) === b) return false; /* менялось только здесь */
  const m = merge(id, my, v), ch = body(m) !== body(my); S.docs[id] = ch || body(m) !== body(v) ? { ...m, t: Math.max(Date.now(), m.t + 1) } : m; return ch;
}
async function flush() {
  if (cloud) { Sync.dirty.clear(); return cloud.run(); }
  if (!Sync.db || Sync.busy) return; Sync.busy = true; let fresh = new Set();
  while (Sync.dirty.size) {
    const id = [...Sync.dirty][0]; Sync.dirty.delete(id);
    try { const s = await ref_(id).get(); if (s.exists && recv(id, s.data())) fresh.add(id); Sync.dirty.delete(id); const v = JP(S.docs[id]); await ref_(id).set(v); Sync.base[id] = v.t; Sync.note = 2; local(); }
    catch { Sync.dirty.add(id); Sync.note = 1; clearTimeout(Sync.tm); Sync.tm = setTimeout(flush, 20000); break; }
  }
  Sync.busy = false; if (fresh.size) refresh(fresh);
}
/* до 24.12 «Новая касса» могла закрыться сама: порт выучил оба MAC. Такое закрытие не засчитываем, сеть чиним, остальной прогресс цел.
   t растёт на 1, поэтому более новая копия из облака всё равно победит */
function undoPhantom() {
  const d = S.docs.c_coffee, ch = d?.log?.['coffee-5']?.ch?.join('\n'); if (!ch || d.redo || !/\n switchport port-security mac-address sticky 3c52\.8277\.b002/.test(ch) || /no switchport port-security|port-security maximum/.test(ch)) return 0;
  const x = JSON.parse(JSON.stringify(d).replace(/sticky 3c52\.8211\.a001/g, 'sticky 3c52.8277.b002').replace(/(\\n switchport port-security mac-address sticky 3c52\.8277\.b002)\1+/g, '$1'));
  x.redo = 'coffee-5'; delete x.st['coffee-5']; x.t = (d.t || 0) + 1; S.docs.c_coffee = x; local(); return 1;
}
undoPhantom();
/* Pages хранит снимок целиком. Сначала собираем новую копию, затем обновляем экран. */
function rememberPages(db, docs) {
  Sync.base = { db, ...Object.fromEntries(Object.entries(docs).map(([id, v]) => [id, tm(v)])) };
  local();
}
function receivePages(docs, db) {
  keep();
  const base = Sync.base.db === db ? Sync.base : {};
  const next = { ...S.docs }, fresh = new Set();
  for (const [id, raw] of Object.entries(docs)) {
    if (!/^(me|intro|day|cards|les|calc|free|c_[\w-]+)$/.test(id) || !isO(raw)) throw 503;
    const remote = clean(id, JP(raw)), mine = next[id];
    if (canon(mine) === canon(remote)) continue;
    // Только одна сторона редактировала документ. Важно сохранить и удаления.
    if (mine && tm(remote) !== tm(mine) && tm(remote) === base[id]) continue;
    const combined = mine && tm(remote) !== tm(mine) && tm(mine) === base[id] ? remote : merge(id, mine, remote);
    if (mine && canon(combined) !== canon(remote) && canon(combined) !== canon(mine)) {
      combined.t = Math.max(Date.now(), tm(mine) + 1, tm(remote) + 1);
    }
    if (canon(combined) !== canon(mine)) { next[id] = combined; fresh.add(id); }
  }
  if (fresh.size) { S.docs = next; undoPhantom(); local(); }
  return fresh;
}
const cloud = !window.claude?.use && (location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname))
  ? window.linkCloud?.({ tr, snapshot: () => JSON.stringify(S.docs), receive: receivePages, remember: rememberPages, changed: refresh, full: () => Sync.full, canon }) : null;
async function connect() {
  if (cloud) return cloud.run();
  const c = window.claude; if (!c?.use) return;
  const [db, user] = await Promise.all([c.use('db'), c.use('user')]), uid = await user?.id(); if (!db || !uid) return;
  Sync.db0 = db; Sync.uid = uid; await pull();
}
/* Прочитать всё из облака: при запуске и при каждом возвращении в игру. До первого ответа ничего не пишем */
async function pull() {
  if (cloud) { Sync.last = Date.now(); return cloud.run(); }
  const db = Sync.db0; if (!db || Sync.pull) return; keep(); Sync.pull = 1; Sync.last = Date.now(); clearTimeout(Sync.pt);
  try {
    const snap = await db.collection('data/users/' + Sync.uid).get(); if (snap.metadata?.fromCache) { Sync.pt = setTimeout(pull, 8000); return; }
    const seen = new Set(), fresh = new Set(); for (const d of snap.docs) { seen.add(d.id); if (recv(d.id, d.data())) fresh.add(d.id); }
    if (undoPhantom()) Sync.dirty.add('c_coffee'); for (const id in S.docs) if (!seen.has(id)) Sync.dirty.add(id);
    local(); Sync.db = db; Sync.note = 2; Sync.last = Date.now(); if (fresh.size) refresh(fresh); flush();
  } catch (e) { console.warn(e); Sync.note = 1; Sync.pt = setTimeout(pull, 20000); } finally { Sync.pull = 0; }
}
/* Прогресс пришёл с другого устройства или из другой вкладки */
function refresh(ids) {
  if (T) {
    if (ids.has('c_' + T.cl.id) && !T.closed && (T.mode === 'story' || T.mode === 'proj')) {
      const id = T.cl.id, d = cdoc(id), mode = T.mode, quit = () => { T.closed = 1; T = null; applyLang(); };
      if (d.k !== T.k) { quit(); go(mode === 'proj' ? 'p-kettle2' : 'c-' + id); return void setTimeout(() => say(tr('Дальше уже сыграно на другом устройстве. Продолжай с этого места.', 'You already got further on another device. Carry on from here.')), 80); }
      /* сеть другая: переоткрываем, но набранная строка и вывод остаются */
      const net = mode === 'proj' ? d.net : d.cur?.net; if (net && canon(JP(net)) !== canon(JP(Sim.save(T.net)))) { const { dev, tab, line, car, logs, pl, noKb } = T, cl0 = Object.fromEntries(Object.entries(T.cli).map(([n, c]) => [n, [c.priv, c.hist.slice(-20)]])); quit(); RE = { id, k: d.k, dev, tab, line, car, logs, pl, noKb, cl0 }; return open(mode, id); }
      if (d.alt) askAlt(id); else if ($('#alt')) closeSheet();
    }
    if (T?.pl && !T.pd && !T.closed && ids.has('c_' + T.cl.id)) drawMap(); return; /* язык сменится, когда тикет закроется */
  }
  if (Q || window.CALC.R || !sheet.hidden) return; applyLang(); draw(); if (ids.has(HOME) && /kettle2/.test(view) && doc(HOME)?.alt) askAlt('kettle2');
}
let RE = null;
const whose = v => v === 'm' ? tr('телефон', 'phone') : tr('компьютер', 'computer'), clock = t => { const d = new Date(t), h = d.toLocaleTimeString(tr('ru', 'en'), { hour: '2-digit', minute: '2-digit' }); return day(d) === day() ? h : d.toLocaleDateString(tr('ru', 'en'), { day: 'numeric', month: 'short' }) + ', ' + h; };
/* одна сеть правилась в двух местах: молча не выбрасываем ни одну */
function askAlt(id) {
  const d = cdoc(id), a = d.alt, x = Math.max(...Object.values(d.rv || {}), 0); if (!a) return;
  open_(`<div id="alt" hidden></div><h2>${tr('Две версии одной сети', 'Two versions of one network')}</h2><p>${tr('Ты продолжаешь эту работу в двух местах, и настройки разошлись. С какой версией идти дальше?', 'You have been working on this in two places and the settings no longer match. Which version do you want to continue?')}</p><div class="opt lns"><button data-act="alt:${id}:0"><b>${tr('Та, что сейчас открыта', 'The one open now')}</b><span class="sm dim">${whose(d.by)}, ${clock(x || tm(d))}</span></button><button data-act="alt:${id}:1"><b>${tr('Другая', 'The other one')}</b><span class="sm dim">${whose(a.by)}, ${clock(a.t)}</span></button></div><p class="sm dim">${tr('Вторая не пропадёт: она останется под кнопкой возврата к началу, внизу тикета.', 'The other one is kept under the reset button at the bottom of the ticket.')}</p>`);
}
/* поменять местами открытую версию и отложенную */
function swap(id, key) { const d = cdoc(id), a = d[key], T0 = T && T.cl.id === id && !T.closed && (T.mode === 'story' || T.mode === 'proj'), mode = id === 'kettle2' ? 'proj' : 'story'; if (!a) return; const w = { k: d.k, t: Date.now(), by: d.by, w: work('c_' + id, d) }; if (T0) T.closed = 1; put('c_' + id, { ...d, ...Object.fromEntries(id === 'kettle2' ? WK.map(k => [k, undefined]) : []), ...a.w, alt: undefined, old: w }); if (T0) open(mode, id); else draw(); }
addEventListener('storage', e => { if (e.key !== KEY) return; keep(); const d = disk(), f = new Set(); for (const id in d) if (tm(d[id]) > tm(S.docs[id])) { S.docs[id] = d[id]; f.add(id); } try { Sync.base = JSON.parse(localStorage.getItem(KEYS)) || Sync.base; } catch { /* пусто */ } if (f.size) refresh(f); });

/* ---- прогресс ---- */
const RANKS = [0, 150, 450, 1000, 2000, 3500, 5500], RN = i => tr(['Стажёр', 'Дежурный NOC', 'Инженер L1', 'Инженер L2', 'Инженер L3', 'Ведущий инженер', 'Архитектор'], ['Intern', 'NOC operator', 'L1 engineer', 'L2 engineer', 'L3 engineer', 'Lead engineer', 'Architect'])[i];
const me = () => ({ ...MEDEF, ...doc('me') });
const setMe = o => put('me', { ...me(), ...o });
const rank = (xp = me().xp) => RANKS.reduce((r, x, i) => xp >= x ? i : r, 0);
const cdoc = id => doc('c_' + id) || { k: 0, st: {} };
const setC = (id, o) => put('c_' + id, { ...cdoc(id), ...o });
const doneOf = cl => cl.tasks.map((t, i) => i < cdoc(cl.id).k);
function gain(xp, topic, ok) { topic = TR[topic] || topic; const m = me(), top = { ...m.top }, a = top[topic] || [0, 0]; top[topic] = [a[0] + (ok ? 1 : 0), a[1] + 1]; const was = rank(m.xp); setMe({ xp: m.xp + xp, top, days: { ...m.days, [day()]: (m.days[day()] || 0) + 1 } }); return rank() > was; }
/* ---- «Сегодня» и экзамен (exam.js): документ day. Экзамен и свёрнутость помнят время, счёт дня ведёт каждое устройство свой ---- */
const RT = t => TR[t] || t, dayDoc = () => EX.clean(doc('day')), exam = () => { const x = dayDoc().ex; return x?.id ? x : null; }, setExam = o => put('day', { ...dayDoc(), ex: { id: '', d: '', ...dayDoc().ex, ...o, t: Date.now() } });
const bump = i => put('day', EX.add(dayDoc(), window.CALC.dev(), dayN(), i)), today = () => EX.got(dayDoc(), dayN()), left = i => Math.max(0, EX.WANT[i] - today()[i]);
/* насколько тема нужна к экзамену; без экзамена выбор остаётся прежним */
const lean = t => { const x = exam(); return x ? EX.need(x.id, me().top, RT(t)) : 0; };
const daysTo = d => d ? Math.round((new Date(d + 'T12:00') - new Date(day() + 'T12:00')) / 864e5) : NaN;
const HAVE = () => HAVE.l ||= [...new Set(['Подсети', 'ACL', 'IPv6', ...CL.flatMap(c => [...c.tasks, ...(c.wild || [])]), ...Object.values(CARDS).flat()].map(x => RT(x.topic || x)))];
/* Следующий тикет: начатый, потом последний объект. С экзаменом выбираем среди начатых объектов и одного нового; за сессию выбор не прыгает */
let PICK = null;
function nextUp() {
  const act = CL.filter(c => cdoc(c.id).k < c.tasks.length).sort((a, b) => (doc('c_' + b.id)?.t || 0) - (doc('c_' + a.id)?.t || 0) || a.order - b.order), last = act[0], x = exam(); if (!x || !last || cdoc(last.id).cur) return last;
  const key = x.id + dayN(), old = PICK && act.find(c => c.id === PICK.id); if (old && PICK.key === key && PICK.k === cdoc(old.id).k && PICK.last === last.id) return old;
  const n = CL.reduce((s, c) => s + cdoc(c.id).k, 0), able = n < 4 ? 1 : n < 12 ? 2 : 3, fresh = act.filter(c => !cdoc(c.id).k).sort((a, b) => a.order - b.order)[0], sc = c => { const t = c.tasks[cdoc(c.id).k]; return lean(t.topic) + (c === last ? .2 : 0) - .4 * Math.max(0, t.lvl - able); };
  const best = act.filter(c => cdoc(c.id).k || c === fresh).map(c => [sc(c), c]).sort((a, b) => b[0] - a[0])[0][1]; PICK = { id: best.id, k: cdoc(best.id).k, key, last: last.id }; return best;
}
/* всё решено: переиграть тикет, где тема слабее или звёзд меньше */
const oldOne = () => CL.flatMap(c => c.tasks.slice(0, cdoc(c.id).k).map((t, i) => { const a = me().top[RT(t.topic)] || [0, 0]; return { c, i, t, w: lean(t.topic) + (3 - (cdoc(c.id).st[t.id] || 0)) / 3 + 1 - (a[0] + 1) / (a[1] + 2) }; })).sort((a, b) => b.w - a.w)[0];
/* IPv6 примерно каждый третий раз, когда со счётом IPv4 уже освоились */
const dayG = () => { const C = window.CALC, v = C.clean(doc('calc') || {}), n = K => K.reduce((s, k) => s + C.total(v, k)[1], 0), a = n(C.K4), b = n(C.K6); return a >= 20 && b * 2 < a ? 6 : 4; };
const metOf = t => { const a = me().top[RT(t)]; return !a ? tr('ещё не встречалась', 'not met yet') : a[1] > 2 && a[0] / a[1] < .6 ? tr('слабая тема', 'a weak topic') : ''; };
function todayBox() {
  if (!me().xp && !exam() && !CL.some(c => cdoc(c.id).k)) return ''; const g = today(), W = EX.WANT, x = exam(), n = daysTo(x?.d), fold = dayDoc().fold?.v, done = W.filter((w, i) => g[i] >= w).length, up = nextUp(), t = up && up.tasks[cdoc(up.id).k], o = t ? null : oldOne(), met = t && metOf(t.topic), P_ = wildPool(), due = P_.filter(q => me().wild[q.w.id]?.[1] <= dayN()).length, six = dayG() === 6;
  const row = (i, act, name, sub, off) => `<button class="td${g[i] >= W[i] ? ' ok' : ''}" data-act="${act}" ${off ? 'disabled' : ''}><i>${g[i] >= W[i] ? ic('check') : ''}</i><span><b>${name}</b>${sub ? `<span class="sm dim">${sub}</span>` : ''}</span><span class="sm dim">${W[i] > 1 && g[i] < W[i] ? tr(`${g[i]} из ${W[i]}`, `${g[i]} of ${W[i]}`) : ''}</span>${g[i] >= W[i] ? `<span class="vh">${tr('сделано', 'done')}</span>` : ''}</button>`;
  return `<section class="today"><button class="tdh" data-act="dayfold" aria-expanded="${!fold}"><h2>${tr('Сегодня', 'Today')}</h2><span class="sm dim">${done === 4 ? tr('всё готово', 'all done') : done ? tr(`${done} из 4`, `${done} of 4`) : tr('30-40 минут', '30-40 minutes')}${x && n >= 0 ? `, ${n ? tr(`до ${EX.X[x.id].n} ${plur(n, 'день', 'дня', 'дней')}`, `${en(n, 'day')} to ${EX.X[x.id].n}`) : tr(`сегодня ${EX.X[x.id].n}, удачи!`, `${EX.X[x.id].n} is today, good luck!`)}` : ''}</span><svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M4 ${fold ? '7l6 6l6-6' : '13l6-6l6 6'}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
  ${fold ? '' : `<div>${row(0, t ? 'story:' + up.id : o ? `replay:${o.c.id}:${o.i}` : 'home', tr('Один тикет', 'One ticket'), t || o ? `${esc((t || o.t).title)}${t && x ? `. ${esc(t.topic)}${met ? ', ' + met : ''}` : ''}` : '')}${row(1, 'dcall', tr('Один звонок', 'One call'), P_.length ? due ? tr('пора повторить старую поломку', 'an old fault is due for review') : tr('новая поломка', 'a new fault') : tr('начнутся после первого тикета', 'they start after your first ticket'), !P_.length)}${row(2, 'quiz:day', tr('8 карточек', '8 cards'))}${row(3, 'dcalc', six ? tr('10 вопросов по IPv6', '10 IPv6 questions') : tr('10 вопросов на подсети', '10 subnetting questions'))}</div>`}</section>`;
}
const streak = () => { const h = me().days, d = new Date(); let n = 0; if (!h[day(d)]) d.setDate(d.getDate() - 1); while (h[day(d)]) { n++; d.setDate(d.getDate() - 1); } return n; };
const starsOf = n => `<span class="stars" role="img" aria-label="${tr(`${n} из 3 звёзд`, `${n} of 3 stars`)}">${[1, 2, 3].map(i => ic(i <= n ? 'star' : 'starOff')).join('')}</span>`;

/* ---- живой объект (пока кофейня): картинка и журнал берутся из сети игрока ---- */
const rooms = (cl, net) => { if (!cl.live) return; const o = {}; for (const r in cl.live) { const t = cl.live[r]; if (net.d[t.c[1]]) o[r] = net.test(t) ? 1 : 0; } return o; };
const roomsOf = cl => { if (!cl.live) return; const d = cdoc(cl.id); if (d.rm) return d.rm; const o = {}; for (const r in cl.live) if (!(cl.net.dev[cl.live[r].c[1]].at >= d.k)) o[r] = 1; return o; };
/* растущий объект: каждый закрытый тикет с gift добавляет вещь навсегда, следующая стоит на картинке под чехлом. pick: выбор игрока по номеру тикета */
const grow = (cl, k = cdoc(cl.id).k, fresh) => cl.live ? { k, box: k < cl.tasks.length, pick: cdoc(cl.id).pick || {}, fresh } : undefined;
const sceneOf = (cl, uid, st = roomsOf(cl), g = grow(cl)) => ART.scene(cl.id, doneOf(cl), uid, st, g);
const giftOf = (cl, i) => { const g = cl.tasks[i].gift, p = cdoc(cl.id).pick?.[i + 1]; return g?.pick ? g.pick[p === 'b' ? 1 : 0] : g; };
const picker = (cl, i) => { const p = cdoc(cl.id).pick?.[i + 1]; return `<div class="gp" role="group" aria-label="${esc(cl.tasks[i].gift.ask)}">${cl.tasks[i].gift.pick.map((x, j) => `<button data-act="gift:${cl.id}:${i}:${'ab'[j]}" aria-pressed="${p === 'ab'[j]}">${esc(x.n)}</button>`).join('')}</div>`; };
/* под картинкой: сколько обновок уже есть, что обещает клиент, и несделанный выбор */
function growth(cl) {
  if (!cl.live) return ''; const { k, pick } = grow(cl), n = cl.tasks.length, ask = cl.tasks.findIndex((t, i) => i < k && t.gift.pick && !pick[i + 1]);
  return `<div class="gr"><div class="gd" role="img" aria-label="${tr(`Обновок: ${k} из ${n}`, `Upgrades: ${k} of ${n}`)}">${cl.tasks.map((_, i) => `<i class="${i < k ? 'y' : i === k ? 'n' : ''}"></i>`).join('')}</div>${k < n ? `<p><b>${tr('Под чехлом', 'Under the cover')}.</b> ${esc(cl.who.n)}: ${tr('«', '"')}${esc(cl.tasks[k].gift.hint)}${tr('»', '"')}</p>` : `<p>${tr('Все обновки на месте.', 'Every upgrade is in place.')}</p>`}${ask >= 0 ? `<div><p><b>${esc(cl.tasks[ask].gift.ask)}</b></p>${picker(cl, ask)}</div>` : ''}</div>`;
}
const offline = (cl, st) => { const L = Object.keys(st).filter(r => !st[r]).map(r => cl.live[r].n); return L.length ? tr('Без связи: ', 'Offline: ') + L.join(', ') : tr('Всё на связи', 'Everything is online'); };
/* VLAN коммутатор держит в vlan.dat и помнит без write memory, поэтому в сохранённом тексте они всегда нынешние */
const vdat = (old, cur) => { const cutV = t => { const v = [], o = []; let on = 0; for (const l of t.split('\n')) { if (!/^\s/.test(l)) on = /^vlan \d/.test(l); (on ? v : o).push(l); } return [v, o]; }; return [...cutV(cur)[0], ...cutV(old)[1]].join('\n'); };
const same = (a, b) => { const f = t => (t || '').split('\n').filter(l => l.trim() !== '!').sort().join('\n'); return f(a) === f(b); };
/* ---- маршруты ---- */
let view = 'clients', T = null, Q = null;
const NAV = [['clients', ['Клиенты', 'Clients'], 'clients'], ['shift', ['Дежурство', 'On call'], 'shift'], ['learn', ['Уроки', 'Lessons'], 'learn'], ['cards', ['Карточки', 'Cards'], 'cards'], ['me', ['Прогресс', 'Progress'], 'me']];
// Keep the last reading position per screen in this tab. A ticket, quiz or
// timed drill has its own scrolling and must start fresh for each new run.
const positions = new Map();
let rendered = null;
function rememberPosition() {
  if (!rendered) return;
  const expanded = [...app.querySelectorAll('details[data-dm][open]')].map(el => el.dataset.dm);
  positions.set(rendered, { y: app.scrollTop, expanded });
  rendered = null;
}
function restorePosition() {
  if (view === 'ticket' || view === 'quiz' || view === 'calc-run') return;
  rendered = view;
  const pos = positions.get(view);
  if (pos?.expanded.length) {
    for (const el of app.querySelectorAll('details[data-dm]')) {
      if (pos.expanded.includes(el.dataset.dm)) el.open = true;
    }
  }
  app.scrollTop = pos?.y ?? 0;
}
function go(v) { closeSheet(); if (location.hash.slice(1) === v) { view = v; draw(); } else location.hash = v; }
function route() { let h = location.hash.slice(1); if (h === 'ticket' && !T) { h = sessionStorage.getItem('at') || 'clients'; history.replaceState(null, '', '#' + h); } if (h === 'calc-run' && !window.CALC.R) h = 'calc'; if (h !== 'calc-run') window.CALC.stop(); const ok = h === 'calc' || h === 'calc-run' || NAV.some(n => n[0] === h) || h.startsWith('c-') && CL.some(c => c.id === h.slice(2)) || h === 'topics' || h.startsWith('t-') && !!TH.by[h.slice(2)] || h === 'p-kettle2' || h === 'b-kettle2' || h === 'ticket' && T || h === 'quiz' && Q || h.startsWith('l-') && LS.some(l => l.id === h.slice(2)) || h.startsWith('d-') && !!closed(h.slice(2)); view = ok ? h : 'clients'; if (view !== 'ticket' && T) { keep(); conKeep(); T = null; applyLang(); } if (view !== 'quiz') Q = null; closeSheet(); draw(); }
addEventListener('hashchange', route);
function draw() {
  rememberPosition();
  nav.hidden = view === 'ticket' || view === 'quiz' || view === 'topics' || view.startsWith('calc') || /^[cldpbt]-/.test(view);
  nav.innerHTML = NAV.map(n => `<button data-go="${n[0]}" ${view === n[0] ? 'aria-current="page"' : ''}>${ic(n[2])}${tr(...n[1])}</button>`).join('');
  (view.startsWith('c-') ? () => drawClient(CL.find(c => c.id === view.slice(2))) : view === 'topics' ? drawThemes : view.startsWith('t-') ? drawTheme : view === 'p-kettle2' ? drawProj : view === 'b-kettle2' ? drawBuild : view.startsWith('l-') ? drawLesson : view.startsWith('d-') ? drawGuide : { clients: drawHome, learn: drawLearn, shift: drawShift, calc: window.CALC.home, 'calc-run': window.CALC.draw, cards: drawCards, me: drawMe, ticket: drawTicket, quiz: drawQuiz }[view])();
  restorePosition();
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-go],[data-act]'); if (!b || b.disabled) return; if (b.dataset.go) return go(b.dataset.go); const [f, ...a] = b.dataset.act.split(':'); ACT[f]?.(...a, b);
});

/* ---- главный экран ---- */
/* у проваленного запрета название читалось наоборот, поэтому там своя фраза: что происходит и как надо */
/* непрошедшие проверки: название остаётся, причина под ним; если у соседних строк она одна, пишем её один раз, под последней */
const fail = t => t.f?.why ? t.n : t.x || t.n, whyF = t => t?.f?.why || '', failLi = (t, next) => `<li class="f"><i></i><span>${esc(fail(t))}${whyF(t) && whyF(t) !== whyF(next) ? `<small class="wy">${esc(whyF(t))}</small>` : ''}</span></li>`;
const LV = i => tr(['', 'легко', 'средне', 'сложно'], ['', 'easy', 'medium', 'hard'])[i];
function rankBar() { const m = me(), r = rank(), a = RANKS[r], b = RANKS[r + 1], nx = b && RN(r + 1), s = streak(); return `<div class="me"><div class="bd">${ART.rank(r)}</div><div style="flex:1"><h2>${RN(r)}</h2><p class="sm dim">${b ? tr(`${m.xp} из ${b} опыта до «${nx}»`, `${m.xp} of ${b} XP to ${nx}`) : m.xp + tr(' опыта', ' XP')}${s > 1 ? tr(`, ${plur(s, 'день', 'дня', 'дней')} подряд`, `, ${s}-day streak`) : ''}</p><div class="bar" style="margin-top:6px"><i style="width:${b ? Math.round((m.xp - a) / (b - a) * 100) : 100}%"></i></div></div></div>`; }
function drawHome() {
  const last = nextUp(), t = last && last.tasks[cdoc(last.id).k], cur = last && cdoc(last.id).cur, soon = cdoc('coffee').k < 4 && !PD().k && !PD().cab.length && !Object.keys(PD().gear).length;
  app.innerHTML = `<div class="hero">${ART.hero()}</div><div class="wrap">${rankBar()}
  ${!doc('intro') && !me().xp && !doc('les') ? `<div class="hint first"><h2>${tr('Впервые здесь?', 'First time here?')}</h2><button class="btn" data-act="lgo:start">${tr('Показать, как играть, 2 минуты', 'Show me how to play, 2 minutes')}</button><button class="btn alt" data-go="learn">${tr('Я не знаю сетей, начать с уроков', 'I\'m new to networks, start with lessons')}</button><button class="sm dim" data-act="nointro">${tr('Разберусь сам, сразу к тикетам', 'Skip it, straight to the tickets')}</button></div>` : ''}
  ${t ? `<div class="tag next"><p class="sm dim">${esc(last.name)}, ${esc(last.who.n)}</p><h2>${esc(t.title)}</h2><p>${esc(t.ticket.split(/(?<=[.!?])\s/).slice(0, 2).join(' '))}</p><button class="btn" data-act="story:${last.id}">${cur ? tr('Продолжить ремонт', 'Continue the repair') : tr('Взять тикет', 'Take the ticket')}</button></div>` : `<div class="tag next"><h2>${tr('Все объекты сданы', 'Every site is up')}</h2><p>${tr('Сети всё равно ломаются. На дежурстве ждут новые звонки.', 'Networks still break. New calls are waiting on the on-call desk.')}</p><button class="btn" data-go="shift">${tr('На дежурство', 'Go on call')}</button></div>`}
  ${themeCard()}${todayBox()}${soon ? '' : `<h2>${tr('Проекты', 'Projects')}</h2>${projCard()}`}
  <h2 ${soon ? '' : 'style="margin-top:26px"'}>${tr('Клиенты', 'Clients')}</h2><div class="grid" style="margin-top:14px">${CL.map(c => { const k = cdoc(c.id).k, n = c.tasks.length; return `<button class="cl" data-go="c-${c.id}">${sceneOf(c, 'h' + c.id)}<div><span class="row"><h3>${esc(c.name)}</h3><span class="sm dim">${LV(c.lvl)}</span></span><span class="sm dim">${k >= n ? tr('Объект сдан', 'Site is live') : tr(`${esc(c.field)}, решено ${k} из ${n}`, `${esc(c.field)}, ${k} of ${n} solved`)}</span><span class="bar" style="display:block"><i style="width:${k / n * 100}%"></i></span></div></button>`; }).join('')}</div>${soon ? `<h2 style="margin-top:26px">${tr('Проекты', 'Projects')}</h2><p class="sm dim">${tr('Можно открыть сразу, но лучше после гостевой сети в первой кофейне.', 'Open from the start, but it goes better after the guest network at the first shop.')}</p>${projCard()}` : ''}</div>`;
}
const top = (t, back, right = '') => `<div class="top"><button class="sq" data-act="${back}" aria-label="${tr('Назад', 'Back')}">${ic('back')}</button><h1>${esc(t)}</h1>${right}</div>`;
function drawClient(c) {
  const d = cdoc(c.id), n = c.tasks.length;
  app.innerHTML = top(c.name, 'home') + `<div class="scene">${sceneOf(c, 'c')}</div><div class="wrap">${growth(c)}${letter(c)}<div class="intro"><p>${esc(d.k >= n ? c.done : c.about)}</p><p class="sm dim">${tr('На связи', 'Your contact:')} ${esc(c.who.n)}, ${esc(c.who.r)}. ${tr('Сеть одна на все тикеты: что настроишь сейчас, с тем и будешь жить дальше.', 'One network runs through every ticket: you live with whatever you configure now.')}</p></div>
  ${c.tasks.map((t, i) => t.id === d.redo ? `<div class="tag rp"><p>${tr(`Тикет «${esc(t.title)}» закрылся сам, без ремонта. Это была ошибка игры, она исправлена. Сеть приведена в порядок, остальной прогресс на месте, а этот тикет можно пройти по-настоящему.`, `The ticket "${esc(t.title)}" closed itself with no repair. That was a bug in the game, now fixed. The network is in order and the rest of your progress is safe, and you can do this one for real.`)}</p><button class="btn" style="margin-top:10px" data-act="replay:${c.id}:${i}">${tr('Пройти заново', 'Do it for real')}</button></div>` : '').join('')}
  ${c.tasks.map((t, i) => i < d.k ? `<button class="tk ok" data-act="replay:${c.id}:${i}"><span class="n">${i + 1}</span><span><b>${esc(t.title)}</b><span class="sm dim">${esc(t.topic)}</span></span>${starsOf(d.st[t.id] || 0)}</button>` : i === d.k ? `<button class="tk cur" data-act="story:${c.id}"><span class="n">${i + 1}</span><span><b>${esc(t.title)}</b><span class="sm dim">${esc(t.topic)}, ${LV(t.lvl)}${t.kind === 'build' ? tr(', новая настройка', ', new setup') : ''}</span></span><span class="sm" style="color:var(--y)">${d.cur ? tr('в работе', 'in progress') : tr('открыть', 'open')}</span></button>` : '').join('')}
  ${d.k < n - 1 ? `<p class="sm dim" style="padding:14px 0;border-top:1px solid var(--line)">${tr(`Ещё ${plur(n - 1 - d.k, 'тикет придёт', 'тикета придут', 'тикетов придут')} после этого.`, `${n - 1 - d.k} more ${n - 2 - d.k ? 'tickets' : 'ticket'} will come in after this one.`)} <button class="lk" data-act="themes">${tr('Открыть любой сразу, в «Темах»', 'Open any of them now, in Topics')}</button></p>` : ''}${journal(c)}</div>`;
}

/* письмо между тикетами: одна строка last.next, пока следующий тикет не открыт */
function letter(c) { const d = cdoc(c.id), t = d.k && !d.cur && c.tasks[d.k - 1]; return t?.next ? `<div class="tag nx"><p class="sm dim">${esc(c.who.n)}</p><p>${esc(t.next)}</p></div>` : ''; }

/* журнал: что чинилось, что при этом изменилось в сети и что сказал клиент */
function journal(c) {
  const d = cdoc(c.id), L = d.log || {}; if (!d.k) return ''; const dt = s => s ? new Date(s + 'T12:00').toLocaleDateString(tr('ru', 'en-US'), { day: 'numeric', month: 'short' }) : '';
  return `<section class="jr"><h2>${tr('Журнал объекта', 'Site journal')}</h2>${c.tasks.slice(0, d.k).map((t, i) => { const l = L[t.id] || {}, ch = l.ch || [], changeText = ch.map(s => s.includes('|') && c.net.dev[s.split('|')[0]]?.pc ? s.split('|').map((q, j) => j ? q.replace(/^(\w+)=/, (m, k) => (PCF()[k] || k) + (q.endsWith('=') ? tr(' сброшено', ' cleared') : ' ')) : c.net.dev[q].label + ':').join(' ') : s).join('\n'); return `<details data-dm="ticket:${esc(t.id)}"><summary><b>${esc(t.title)}</b><span class="sm dim">${dt(l.d)}</span></summary>${t.gift ? `<p class="sm"><b>${tr('Обновка: ', 'Upgrade: ')}${esc(giftOf(c, i).n)}</b></p>${t.gift.pick && d.pick?.[i + 1] ? picker(c, i) : ''}` : ''}${l.off ? `<p class="sm">${tr('Свет отключали, перезагрузились: ', 'Power cut, restarted: ')}${esc(l.off.join(', '))}. ${l.lost?.length ? tr('Несохранённые настройки пропали на ', 'Unsaved settings were lost on ') + esc(l.lost.join(', ')) + '.' : tr('Всё поднялось с сохранёнными настройками.', 'Everything came up with its saved settings.')}</p>` : ''}${t.reply ? `<p>«${esc(t.reply)}»</p>`.replace(/«|»/g, m => tr(m, '"')) : ''}<p class="sm dim">${esc(t.why)}</p>${ch.length ? `<pre class="fx">${esc(changeText)}</pre>` : ''}${l.un?.length ? `<p class="sm" style="color:var(--y)">${tr('Не сохранено на ', 'Not saved on ')}${esc(l.un.join(', '))}</p>` : ''}${ticketReview([t], [], changeText)}${GD[t.id] ? `<button class="lk" data-go="d-${t.id}">${tr('Полный разбор', 'Full breakdown')}</button>` : ''}</details>`; }).reverse().join('')}</section>`;
}

/* ---- запуск тикета ---- */
/* что поменялось у компьютера или точки с начала тикета, вместе с убранным */
const pcDiff = d => { if (!d.pc || JSON.stringify(d.pc) === d.pc0) return []; const a = JSON.parse(d.pc0); return [...new Set([...Object.keys(a), ...Object.keys(d.pc)])].filter(k => canon(a[k] ?? null) !== canon(d.pc[k] ?? null)).map(k => [k, d.pc[k] ?? '']); };
const size = net => Object.values(Sim.delta(net)).reduce((a, x) => a + x.add.length + x.del.length, 0) + Object.values(net.d).filter(d => d.wifi || d.lap ? pcDiff(d).length : d.pc && JSON.stringify(d.pc) !== d.pc0).length;
const allOk = (net, L) => L.every(t => net.test(t));
/* Проверить, что поломка на сети игрока видна, а эталонный ремонт чинит. Возвращает размер ремонта или 0 */
function probe(mk, L, list) { try { const n = mk(); for (const f of list) Sim.fault(n, f.apply); Sim.mark(n); if (allOk(n, L)) return 0; for (const f of list.slice().reverse()) Sim.patch(n, f.fix); return allOk(n, L) ? Math.max(1, size(n)) : 0; } catch { return 0; } }
/* Эталонная сеть собирается долго (десятки правок подряд), поэтому её слепок запоминается. done: последняя задача тоже решена */
const BASE = {};
function ref(cl, k, done) { if (cl.project) return PJ.make(cl.fin, 4); const key = cl.id + k + (done ? '+' : ''); if (!BASE[key]) { const n = Sim.make(cl, k); if (done) { Sim.patch(n, cl.tasks[k].apply); Sim.patch(n, cl.tasks[k].fix); } BASE[key] = Sim.save(n); } return Sim.make(cl, k, BASE[key]); }
/* пока игрок смотрит на экран дежурства, готовые сети собираются понемногу, чтобы звонок открылся сразу */
function warm() { const c = CL.slice().reverse().find(c => stage(c) >= 0 && !BASE[c.id + stage(c) + '+']); if (c && view === 'shift') { ref(c, stage(c), 1); setTimeout(warm, 60); } }
/* сюжетные поломки, которые на достроенной сети не проявляются: там уже есть второй канал или обход. В звонки не идут */
const DUD = 'clinic-3 clinic-9 coffee-5 dc-1 dc-4 dc-5 dc-10 dc-13 logist-9 pharma-2 pharma-3 pharma-4 pharma-6 pharma-7'.split(' ');
/* разница конфигураций обратно в команды, с заголовками секций */
const back = D => { const o = []; let h = ''; for (const [L, no] of [[D.del, 1], [D.add, 0]]) for (const l of L) { const [s, x] = l.split(' ›'); if (x === undefined) { if (no) { if (!D.del.some(y => y.startsWith(l + ' ›')) || !/^interface/.test(l)) o.push('no ' + l.replace(/^no /, '')); } else o.push(l); h = no ? '' : l; continue; } if (no && !/^interface/.test(s) && D.del.includes(s)) continue; if (h !== s) { o.push(s); h = s; } o.push(no ? ' no ' + x.trim().replace(/^no /, '') : x); } return o.join('\n'); };
/* одна и та же проверка в звонке показывается одной строкой */
const uniq = L => { const m = new Map(); for (const t of L) { const k = t.c ? JSON.stringify(t.c) : t, o = m.get(k); if (!o) m.set(k, t); else if (!o.x && t.x) m.set(k, { ...o, x: t.x }); } return [...m.values()]; };
/* у поломки нет своей фразы: человек называет места, где не работает, а не проверки */
const vague = (net, bad) => { const L = [...new Set(bad.map(t => t.c?.[1]).filter(d => net.d[d]?.pc).map(d => net.d[d].label))].slice(0, 3); return L.length ? tr(`Опять что-то отвалилось. Жалуются тут: ${L.join(', ')}. Вчера всё работало, а что поменялось, никто не помнит.`, `Something is down again. The complaints are about: ${L.join(', ')}. It all worked yesterday, and nobody remembers changing anything.`) : tr('Опять что-то отвалилось, а что именно, я толком не пойму. Вчера всё работало. Посмотришь?', 'Something is down again and I can\'t work out what exactly. It all worked yesterday. Can you take a look?'); };
/* звонят открытые клиенты, сеть у них такая, какой она сейчас по сюжету, темы пройденные или самые простые. Переключатель «любой клиент» снимает всё это */
const parts = t => (TR[t] || t).split(/ и |, /), stage = cl => cl.project ? 4 : me().any ? cl.tasks.length - 1 : cdoc(cl.id).k - 1;
/* темы, которых нет ни в одном тикете, ждать неоткуда: такие звонят, когда закрыта половина объекта. На достроенном объекте звонит всё */
const TAUGHT = new Set(CL.flatMap(c => c.tasks.flatMap(t => parts(t.topic))));
function wildPool() {
  const any = me().any, met = new Set(CL.flatMap(c => c.tasks.slice(0, cdoc(c.id).k).flatMap(t => parts(t.topic))));
  const own = myNet(); return [...(own ? own.wild.map(w => ({ cl: own, w })) : []), ...CL.flatMap(cl => { const k = stage(cl); if (k < 0) return []; const has = w => Object.keys(w.apply).every(n => n[0] === '_' || !(cl.net.dev[n]?.at > k)); return [...(cl.wild || []).filter(w => any || !(w.at > k) && has(w) && (w.lvl === 1 || k === cl.tasks.length - 1 || parts(w.topic).some(p => met.has(p)) || k * 2 >= cl.tasks.length && !parts(w.topic).some(p => TAUGHT.has(p)))), ...cl.tasks.slice(0, cdoc(cl.id).k).filter(t => t.kind === 'fault' && !t.apply._rt && !(k === cl.tasks.length - 1 && DUD.includes(t.id)))].map(w => ({ cl, w })); })];
}
/* после отключения света с потерями тикет, первая подсказка и разбор другие */
const worse = (t, lost) => lost?.length && t.ticketLost ? { ...t, ticket: t.ticketLost, hints: [t.hintLost, ...t.hints.slice(1)], why: t.whyLost + ' ' + t.why } : t;
/* сохранения до 24.12: порт с port security сам выучивал второй MAC при возврате в тикет, и поломка пропадала. Лишнюю строку убираем */
function healed(cur) {
  const re = / switchport port-security mac-address sticky [\da-f.]{14}/; if (cur.net.err) return;
  for (const n in cur.net.cfg) { const x = cur.net.cfg[n], was = cur.boot[n]; if (!re.test(was || '')) continue; x.t = x.t.split(/\n(?=interface )/).map(b => { const L = b.split('\n'), old = L.filter(l => re.test(l)); if (old.length < 2 || /maximum/.test(b)) return b; return L.filter(l => !re.test(l) || was.includes(l)).join('\n'); }).join('\n'); }
}
const revive = (cl, k, cur) => { const net = Sim.make(cl, k, cur.net); for (const n in net.d) { const x = net.d[n]; if (x.pc) x.pc0 = cur.boot[n]; else { x.boot = cur.boot[n]; x.saved = cur.sv?.[n] || ''; x.savedOk = x.saved ? 1 : 0; if (cur.sc?.[n] !== undefined) x.sc = cur.sc[n]; } } return net; };
const START = {
  story(id) {
    const cl = CL.find(c => c.id === id), d = cdoc(id), k = d.k, task = cl.tasks[k]; if (!task) return null; let was; /* soft: правило появилось позже, старую сеть игрока по нему не судим */
    const tests = Sim.checks(cl, k).filter(t => !t.soft || t.own || !d.net || (was ||= Sim.make(cl, k, d.net)).test(t));
    const base = { mode: 'story', cl, k, task, tests, list: [task], hints: 0, tries: 0 };
    if (d.cur && d.cur.k === k) { healed(d.cur); const net = revive(cl, k, d.cur); let t1 = task; if (d.cur.fix) t1 = { ...task, fix: d.cur.fix }; else if (task.fit && d.net) try { t1 = { ...task, ...task.fit(Sim.make(cl, k, d.net), Sim) }; } catch { /* старое сохранение */ } t1 = worse(t1, d.cur.lost); const rm = rooms(cl, net); return { ...base, task: t1, list: [t1], off: d.cur.off, lost: d.cur.lost, r0: d.cur.r0 || rm, rm, net, par: d.cur.par, hints: d.cur.hints, tries: d.cur.tries || 0, gave: d.cur.gave, vain: d.cur.vain || 0, meds: d.cur.meds || 0, look: d.cur.look || 0, seen: isO(d.cur.seen) ? d.cur.seen : {}, did: d.cur.did ?? (size(net) ? 1 : 0) }; }
    let mk = () => d.net ? Sim.make(cl, k, d.net) : ref(cl, k), note = ''; const fit = () => task.fit ? { ...task, ...task.fit(mk(), Sim) } : task;
    let t1 = fit(), par = probe(mk, tests, [t1]);
    if (!par) { mk = () => ref(cl, k); t1 = fit(); par = probe(mk, tests, [t1]) || 6; if (d.net) note = tr('Коллеги между тикетами привели сеть к эталонной документации. Твои отличия убраны.', 'Between tickets, your colleagues brought the network back in line with the documentation. Your own changes are gone.'); }
    let net = mk(); const cfg = Sim.save(net); Sim.fault(net, t1.apply); if (!cl.live) return { ...base, task: t1, list: [t1], net, par, note };
    /* startup-config каждого устройства: то, что игрок последний раз записал. Чужая правка попадает и туда. Старые сохранения без записи считаются сохранёнными */
    const sc = cfg.cfg, old = note ? {} : d.sc || {}; let st = net, off, lost;
    if (Object.keys(sc).some(n => old[n] && !same(vdat(old[n], sc[n].t), sc[n].t))) { const c2 = {}; for (const n in sc) c2[n] = { ...sc[n], t: old[n] ? vdat(old[n], sc[n].t) : sc[n].t }; st = Sim.make(cl, k, { ...cfg, err: null, cfg: c2 }); Sim.fault(st, t1.apply); }
    if (task.power) {
      /* отключали свет: всё поднимается с сохранённого, а пропавшие строки входят в ремонт */
      off = Object.keys(sc).filter(n => !net.d[n].lock); lost = [];
      if (st !== net) { for (const n in sc) net.d[n].boot = st.d[n].boot; const D = Sim.delta(net), fix = { ...t1.fix }; for (const n in D) { lost.push(n); par += D[n].add.length + D[n].del.length; const ps = [...new Set([...D[n].add, ...D[n].del].filter(l => /^interface.* ›.*port-security/.test(l)).map(l => l.split(' ›')[0]))]; fix[n] = back(D[n]) + ps.map(i => `\n${i}\n shutdown\n no shutdown`).join('') + (fix[n] ? '\n' + fix[n] : ''); } /* порт с port security после чужого MAC сам не поднимется */ t1 = { ...t1, fix }; net = st; } t1 = worse(t1, lost);
    }
    for (const n in sc) net.d[n].sc = st.d[n].boot; const r0 = rooms(cl, net); setC(id, { rm: r0 });
    return { ...base, task: t1, list: [t1], net, par, note, off, lost, r0, rm: r0 };
  },
  /* этап проекта: сеть собрана из железа и кабелей игрока, sc: что записано командой write memory */
  proj() {
    const d = PD(), k = d.k; if (k < 1 || k > 5) return null; const cl = PJ.client(d), task = cl.tasks[k], net = PJ.make(d); Sim.mark(net);
    for (const n of mine(net)) { const x = net.d[n]; x.sc = d.sc?.[n] || PJ.NEW(n, d.gear[n]); }
    return { mode: 'proj', cl, k, task, tests: Sim.checks(cl, k), list: [], net, par: 1, hints: d.hn || 0, tries: 0, gave: d.gave, tr: null };
  },
  /* tp: открыт из «Тем». Сюжет клиента не трогаем, незаконченный ремонт ждёт на этом устройстве */
  replay(id, i, tp) { const cl = CL.find(c => c.id === id), k = +i, task = cl.tasks[k], tests = Sim.checks(cl, k), cur = tp && frees()[task.id]; if (cur) try { return { mode: 'replay', tp, cl, k, task, tests, list: [task], net: revive(cl, k, cur), par: cur.par, hints: cur.hints, tries: cur.tries, gave: cur.gave, vain: cur.vain, meds: cur.meds, look: cur.look, seen: cur.seen, notes: cur.notes, did: 1 }; } catch (e) { console.warn(e); freeSet(task.id); }
    const net = ref(cl, k), par = probe(() => ref(cl, k), tests, [task]) || 6; Sim.fault(net, task.apply); return { mode: 'replay', tp, cl, k, task, tests, list: [task], net, par, hints: 0, tries: 0 }; },
  lesson(id, challenge = false) { const L = LS.find(l => l.id === id), cl = L.lab ? window.LABS.find(c => c.id === L.lab) : CL.find(c => c.id === 'coffee'), net = ref(cl, L.k); Sim.fault(net, L.apply); Sim.mark(net); return { mode: 'lesson', L, challenge, assisted: new Set(), i: 0, cl, k: L.k, task: { id, title: P(L.t), hints: [] }, tests: Sim.checks(cl, L.k), list: [], net, par: 1, hints: 0, tries: 0 }; },
  wild(dy, tp) {
    const m = me(), now = dayN(), pool = tp ? callsOf(tp) : wildPool().filter(x => !m.lvl || x.w.lvl === m.lvl);
    const st = x => m.wild[x.w.id], due = pool.filter(x => st(x) && st(x)[1] <= now), neu = pool.filter(x => !st(x)), last = x => x.w.id === m.lastw;
    /* порядок: повторы (чаще) и новые, потом всё остальное; недавний звонок в самом конце. Сюжетная поломка на готовой сети может не проявиться, тогда берётся следующая */
    const q = [...new Set([...(Math.random() < .6 ? [...shuf(due), ...shuf(neu)] : [...shuf(neu), ...shuf(due)]), ...shuf(pool)])]; /* из «Сегодня»: сначала повтор, потом новое, с экзаменом нужные темы раньше */ if (dy) { const by = L => shuf(L).sort((x, y) => lean(y.w.topic) - lean(x.w.topic)); q.splice(0, q.length, ...new Set([...by(due), ...by(neu), ...shuf(pool)])); } q.sort((x, y) => last(x) - last(y));
    let one = null, two = null, n = 0; const t0 = performance.now();
    for (const a of q) {
      const cl = a.cl, k = tp && !cl.project ? cl.tasks.length - 1 : stage(cl), extra = w => w.tests && cl.wild.includes(w) ? w.tests : [], tests = uniq(Sim.checks(cl, k).concat(extra(a.w))), full = () => ref(cl, k, 1), par = probe(full, tests, [a.w]); if (!par) continue;
      one ||= { a, cl, k, tests, full, list: [a.w], par }; if (!m.two || tp) break;
      const mate = pool.filter(x => x.cl === cl && x.w !== a.w && x.w.topic !== a.w.topic && (st(x)?.[1] || 0) <= now); for (const b of shuf(mate)) { const T2 = uniq(tests.concat(extra(b.w))), L = [a.w, b.w], p = probe(full, T2, L); if (p > par) { two = { a, cl, k, tests: T2, full, list: L, par: p }; break; } }
      if (two || ++n > 5 || performance.now() - t0 > 900) break;
    }
    if (!one) { closeSheet(); setTimeout(() => say(tr('С такими настройками звонков пока нет. Закрой ещё пару тикетов или выбери другую сложность.', 'No calls match these settings yet. Close a couple more tickets or pick another difficulty.')), 60); return tp ? 't-' + tp : 'shift'; } const { a, cl, k, tests, full, list, par } = two || one;
    const net = full(); for (const f of list) Sim.fault(net, f.apply); Sim.mark(net); setMe({ lastw: a.w.id });
    return { mode: 'wild', dy, tp, cl, k, task: { id: list[0].id, title: tr('Звонок: ', 'Call: ') + cl.name, lvl: Math.max(...list.map(f => f.lvl)), topic: tp ? tr(TH.by[tp][1], TH.by[tp][2]) : tr('тема неизвестна', 'topic unknown'), ticket: list.length > 1 ? tr('У нас сразу несколько жалоб, и я уже не понимаю, что с чем связано. ', "We've got several complaints at once, and I can't tell what's connected to what anymore. ") + list.map(f => f.say || tr('Часть сервисов отвалилась.', 'Some services are down.')).join(tr(' А ещё: ', ' And also: ')) : list[0].say || vague(net, tests.filter(t => !net.test(t))), hints: null }, tests, list, net, par, hints: 0, tries: 0 };
  },
};
/* консоль тикета переживает F5: до 20 последних команд каждого устройства, лежит только на этом компьютере и в облако не идёт */
const CK = 'net-game-1:con';
function conKeep() {
  if (!T || T.closed || !/^(story|proj)$/.test(T.mode)) return; const logs = {}, cl = { ...T.cl0 };
  for (const d in T.logs) { const L = T.logs[d]; let i = L.length, n = 0, b = 0; while (i && n < 20 && (b += L[i - 1][1].length) < 12000) if (L[--i][0] === 'in') n++; if (n) logs[d] = L.slice(i); if (n && T.cli[d]?.child) logs[d] = [...logs[d], ['sys', tr('Сессия по сети закрылась вместе со страницей.', 'The network session closed together with the page.')]]; }
  for (const d in T.cli) cl[d] = [T.cli[d].priv, T.cli[d].hist.slice(-20)]; try { localStorage.setItem(CK, JSON.stringify({ id: T.cl.id, k: T.k, mode: T.mode, dev: T.dev, tab: T.tab, line: T.cli[T.dev]?.ask || T.cli[T.dev]?.child ? '' : T.line, car: T.car, logs, cl0: cl })); } catch { /* места нет: консоль начнётся чистой */ }
}
const conSaved = () => { try { const c = JSON.parse(localStorage.getItem(CK)), d = c && cdoc(c.id); return d && d.k === c.k && (c.mode === 'proj' || d.cur) && c.logs && c.cl0 ? c : null; } catch { return null; } };
let BOOT = 0;
function open(mode, ...a) { WL.close(); const CS = conSaved(), F5 = BOOT; BOOT = 0; closeSheet(); rememberPosition(); app.innerHTML = `<p class="boot">${tr('Подключаюсь к объекту…', 'Connecting to the site…')}</p>`; setTimeout(() => { let t; try { t = START[mode](...a); } catch (e) { /* испорченное сохранение: пробуем без открытого тикета, потом без своей сети */ console.error(e); if (mode === 'story') { setC(a[0], { cur: null }); try { t = START[mode](...a); } catch { setC(a[0], { net: null, sc: null, rm: null }); t = START[mode](...a); } } else return go(mode === 'proj' ? 'p-kettle2' : 'clients'); } if (!t) return go('clients'); if (typeof t === 'string') return go(t); T = { ...t, tab: t.L ? 'con' : 'ticket', dev: null, cli: {}, logs: {}, line: '', res: {}, hi: 0 }; const R0 = RE; RE = null; if (R0 && R0.id === t.cl.id && R0.k === t.k && t.net.d[R0.dev]) { Object.assign(T, { tab: R0.tab, dev: R0.dev, line: R0.line, car: R0.car || 0, logs: R0.logs, pl: R0.pl, noKb: R0.noKb, cl0: R0.cl0 }); (T.logs[T.dev] ||= []).push(['sys', tr('Сеть обновилась: её правили на другом устройстве.', 'The network was updated: it was changed on another device.')]); } else if (CS && CS.mode === mode && CS.id === t.cl.id && CS.k === t.k && t.net.d[CS.dev] && !t.net.d[CS.dev].lock) Object.assign(T, { dev: CS.dev, logs: CS.logs, cl0: CS.cl0, ...(F5 ? { tab: CS.tab, line: CS.line || '', car: CS.car || 0 } : {}) }); T.hintsList = t.task.hints || hintsFor(t); T.notes = mode === 'story' ? null : t.notes || {}; if (mode === 'story') keep(); sessionStorage.setItem('at', t.tp ? 't-' + t.tp : mode === 'proj' ? 'p-kettle2' : t.L ? 'l-' + t.L.id : mode === 'wild' ? 'shift' : 'c-' + t.cl.id); if (location.hash === '#ticket') { view = 'ticket'; draw(); } else location.hash = 'ticket'; if ((mode === 'story' || mode === 'proj') && cdoc(t.cl.id).alt) setTimeout(() => T?.cl.id === t.cl.id && askAlt(t.cl.id), 120); }, 30); }
function hintsFor(t) { const devs = [...new Set(t.list.flatMap(f => [...Object.keys(f.fix), ...Object.keys(f.fix._med || {}).map(k => k.split('|')[0])]))].filter(x => x[0] !== '_'); return [tr('Тема: ', 'Topic: ') + [...new Set(t.list.map(f => f.topic))].join(tr(' и ', ' and ')) + '.', tr('Смотри на ', 'Look at ') + devs.map(d => t.net.d[d]?.pc ? t.net.d[d].label : d).join(', ') + '.', t.list.map(f => f.why).join('\n')]; }
function keep() { if (T?.mode === 'proj' && !T.closed) return cdoc('kettle2').k === T.k && setP({ net: Sim.save(T.net), sc: scOf(), hn: T.hints, gave: T.gave || 0 }); if (T?.mode === 'replay' && T.tp && !T.closed && (T.did || size(T.net) || T.hints || T.gave)) return freeSet(T.task.id, pack()); if (T?.mode !== 'story' || T.closed || cdoc(T.cl.id).k !== T.k) return; setC(T.cl.id, { cur: pack() }); }
function pack() { const boot = {}, sv = {}, sc = {}; for (const n in T.net.d) { const x = T.net.d[n]; boot[n] = x.pc ? x.pc0 : x.boot; if (x.saved) sv[n] = x.saved; if (x.sc !== undefined) sc[n] = x.sc; } return { k: T.k, net: Sim.save(T.net), boot, sv, ...(T.tp ? { notes: T.notes } : {}), ...(T.cl.live && !T.tp ? { sc, r0: T.r0, off: T.off || null, lost: T.lost || null, fix: T.task.fix } : {}), par: T.par, hints: T.hints, tries: T.tries, did: T.did || 0, vain: T.vain || 0, meds: T.meds || 0, look: T.look || 0, seen: T.seen || {}, gave: T.gave || 0 }; }
/* незаконченные тикеты из «Тем»: до 5, только на этом устройстве, облако и сюжет их не видят */
const FK = 'net-game-1:free', frees = () => { try { const o = JSON.parse(localStorage.getItem(FK)), r = {}; if (isO(o)) for (const id in o) if (isO(o[id]?.net?.cfg) && isO(o[id].boot)) r[id] = o[id]; return r; } catch { return {}; } };
function freeSet(id, v) { const o = frees(); if (!v && !o[id]) return; delete o[id]; if (v) o[id] = v; const K = Object.keys(o); while (K.length > 5) delete o[K.shift()]; try { localStorage.setItem(FK, JSON.stringify(o)); } catch { /* места нет: ремонт живёт, пока открыта вкладка */ } }

/* ---- экран тикета ---- */
function drawTicket() {
  if (!T.dev) T.dev = devs().find(n => !T.net.d[n].lock && !T.net.d[n].pc);
  app.innerHTML = `<div class="inc wide${T.L ? ' ls' : ''}">${T.L ? '<div id="les"></div>' : top(T.task.title, 'leave', `<button class="btn" style="min-height:44px;padding:6px 14px" data-act="check">${tr('Проверить', 'Check')}</button>`)}<div class="tabs" role="tablist">${[['ticket', T.L ? tr('Урок', 'Lesson') : tr('Тикет', 'Ticket'), T.L ? 'learn' : 'cards'], ['map', tr('Схема', 'Map'), 'map'], ['con', tr('Консоль', 'Console'), 'term']].map(t => `<button role="tab" data-act="tab:${t[0]}" id="tb-${t[0]}">${ic(t[2])}${t[1]}</button>`).join('')}</div><div class="left"><div class="pane" id="tick"></div><div class="pane" id="map"></div></div><div class="pane" id="con"><div class="devs"></div><div id="scr"><div id="log" tabindex="0" aria-live="polite"></div><div id="ln"></div></div><div class="chips"></div><div class="kb">${kbd()}</div></div></div>`;
  if (pty()) ptyUp(); $('#con').addEventListener('pointerdown', kbDown); $('#ln').addEventListener('click', e => { if (e.target.closest('div') !== $('#ln')) caret(e); });
  tab(wide() ? 'con' : T.tab); drawTick(); drawMap(); drawCon(); if (T.L) step(); if (T.note) { say(T.note); T.note = ''; }
}
const wide = () => matchMedia('(min-width:940px)').matches, pty = () => matchMedia('(hover:hover) and (pointer:fine)').matches;
/* консоль с мышью и клавиатурой прокручивается целиком, вместе со строкой ввода */
const scr = () => pty() ? $('#scr') : $('#log'), toEnd = () => { const x = scr(); if (x) x.scrollTop = 1e9; };
/* широкий экран: консоль видна всегда. До 1200 px слева либо тикет, либо схема, дальше видно всё сразу */
function tab(t) {
  const w = wide(); if (w) { if (t !== 'con') T.lt = t; T.tab = 'con'; t = T.lt ||= 'ticket'; } else T.tab = t;
  $('#tick').hidden = t !== 'ticket'; $('#map').hidden = t !== 'map'; $('#con').hidden = !w && t !== 'con'; for (const x of ['ticket', 'map', 'con']) $('#tb-' + x).setAttribute('aria-selected', x === t); if (t === 'map' || w) drawMap(); if (T.tab === 'con') toEnd(); if (t === 'map') lesEv('map');
}
{ let w0 = wide(), p0 = pty(), q; addEventListener('resize', () => { clearTimeout(q); q = setTimeout(() => { if (!T || view !== 'ticket' || !$('#con')) return; if (p0 && pty()) line(); if (pty() !== p0) { p0 = pty(); w0 = wide(); return draw(); } if (wide() !== w0) { w0 = wide(); if (w0 && T.tab !== 'con') T.lt = T.tab; tab(T.tab); } else if (w0) drawMap(); }, 160); }); }
function drawTick() {
  if (T.L) return void ($('#tick').innerHTML = `<div class="tick rd">${readOf(T.L)}</div>`);
  const own = T.mode === 'wild' ? T.tests.filter((t, i) => T.res[i] === false) : T.tests.filter(t => t.own), old = T.tests.filter(t => !own.includes(t)), resOf = t => T.res[T.tests.indexOf(t)], row = (t, i, L) => { const r = resOf(t), x = L[i + 1]; return r === false ? failLi(t, x && resOf(x) === false ? x : null) : `<li class="${r ? 'y' : ''}"><i></i>${esc(t.n)}</li>`; }, bad = old.filter(t => T.res[T.tests.indexOf(t)] === false);
  $('#tick').innerHTML = `<div class="tick">${T.rm ? `<div class="lv">${sceneOf(T.cl, 't', T.rm)}<p class="sm">${esc(offline(T.cl, T.rm))}</p>${T.task.gift ? `<p class="sm gh">${tr('Под чехлом: «', 'Under the cover: "')}${esc(T.task.gift.hint)}${tr('»', '"')}</p>` : ''}</div>` : ''}<div class="tag"><p class="sm dim">${esc(T.cl.who.n)}, ${esc(T.cl.name)}</p><p class="say">${esc(T.task.ticket)}</p></div>${T.task.sheet ? sheetOf(T.task.sheet) : ''}
  ${T.off ? `<div class="hint"><h3>${tr('Журнал: отключение света', 'Journal: power cut')}</h3><p>${tr('Ночью перезагрузились ', 'Restarted overnight: ')}${esc(T.off.join(', '))}. ${T.lost?.length ? tr(`${esc(T.lost.join(', '))}: сохранённая конфигурация старее той, что работала вчера.`, `${esc(T.lost.join(', '))}: the saved configuration is older than the one that ran yesterday.`) : tr('Все поднялись с той конфигурацией, которая была сохранена.', 'Everything came up with the configuration that was saved.')}</p></div>` : ''}
  ${T.mode === 'proj' && T.k === 5 ? trials(T.tr) : ''}<div><h3>${T.mode === 'wild' ? tr('Мониторинг', 'Monitoring') : tr('Что должно работать', 'What should work')}</h3><ul class="ck">${own.map(row).join('')}${bad.map(row).join('')}</ul><p class="sm dim" style="margin-top:8px">${T.mode === 'wild' && !Object.keys(T.res).length ? tr('Нажми «Проверить», и мониторинг покажет, что упало.', 'Press Check and monitoring will show what is down.') : old.length - bad.length ? tr(`И ещё ${plur(old.length - bad.length, 'проверка', 'проверки', 'проверок')}: всё, что работало раньше, должно работать дальше.`, `Plus ${en(old.length - bad.length, 'more check')}: everything that worked before has to keep working.`) : ''}</p></div>
  ${T.hintsList.slice(0, T.hints).map(h => `<p class="hint say">${esc(h)}</p>`).join('')}
  ${T.mode !== 'wild' && GD[T.task.id] ? `<button class="btn alt" data-act="plan">${ic('check')}${tr('План поиска', 'Search plan')}</button>` : ''}
  <div class="row">${T.hints < 3 ? `<button class="btn alt" data-act="hint">${ic('hint')}${tr(`Подсказка ${T.hints + 1} из 3`, `Hint ${T.hints + 1} of 3`)}</button>` : T.mode === 'proj' && T.k === 5 ? '' : `<button class="btn alt" data-act="solve">${tr('Показать решение', 'Show the solution')}</button>`}<button class="btn" data-act="tab:map">${tr('К схеме', 'To the map')}</button></div>
  <button class="btn alt" data-act="exp">${ic('cards')}${tr('Экспорт для ИИ', 'Export for an AI')}</button>
  <button class="sm dim" style="min-height:44px" data-act="again">${T.mode === 'proj' ? tr('Вернуть настройки к началу этапа', 'Reset the settings to the start of this stage') : tr('Вернуть сеть к началу тикета', 'Reset the network to the start of this ticket')}</button></div>`;
}
/* схема: положение устройств задаёт клиент, цвет линии берётся из состояния порта.
   Подписи портов ищут свободное место вдоль своего линка; если места нет, подпись не рисуется */
const wrap = (s, m) => s.split(' ').reduce((r, w) => { const l = r[r.length - 1]; if (l !== undefined && (l + ' ' + w).length <= m) r[r.length - 1] = l + ' ' + w; else r.push(w); return r; }, []).slice(0, 3);
/* что нового на объекте с прошлого тикета: появившиеся устройства, то, что видно глазами (task.news), перезагрузки. Правки настроек сюда не входят, это уже ответ */
const newsOf = () => { const o = {}; if (T.L || T.mode === 'wild' || !T.k) return o; for (const d in T.net.d) if (T.cl.net.dev[d]?.at === T.k) o[d] = tr('новое', 'new'); Object.assign(o, T.task.news); for (const d of T.off || []) o[d] = tr('перезапуск', 'restarted'); return o; };
function drawMap() {
  fillPorts(); const hid = me().noip && !T.mn, fold = T.fold ||= {}, pl = !!T.pl; let card = '';
  /* на низком экране схема становится шире, а не мельче */
  const pane = $('#map'); pane.classList.toggle('pln', pl); const W = 360, H = pane.clientHeight ? Math.round(Math.max(440, Math.min(580, (pane.clientHeight - 130) / pane.clientWidth * 360))) : 580, n = T.net.S, ds = Object.keys(n.d), pos = k => Object.values(n.b.dev).map(d => d[k]), fit = (k, lo, hi) => { const v = pos(k), a = Math.min(...v), b = Math.max(...v), q = b > a ? (hi - lo) / (b - a) : 1, o = b > a ? lo : (lo + hi) / 2; return { f: v => o + (v - a) * q, g: p => a + (p - o) / q }; }, N = hid ? {} : notes(), fx = fit('x', 38, W - 38), fy = fit('y', 24, H - (ds.some(d => N[d] && n.b.dev[d].y > 75) ? 92 : 62)), X = d => fx.f(n.b.dev[d].x), Y = d => fy.f(n.b.dev[d].y);
  const nw = newsOf(), box = [], hit = b => box.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]), seen = {}, names = [], L = [], ends = [], LK = [];
  const D = ds.map(d => { const x = n.d[d], own_ = x.pc && !x.lap, nm = own_ ? wrap(x.label, 11) : [d], sub = own_ ? [] : wrap(x.label, 13), x0 = X(d), y0 = Y(d); box.push([x0 - 24, y0 - 18, x0 + 24, y0 + 18, 40]); const T1 = [...nm.map(t => [t, '', own_ ? 7.4 : 10]), ...sub.map(t => [t, 'sub', 6.2])]; /* подпись не выходит за край, а рядом с соседской опускается на строку */
    let y = 16; const mx = (t, w) => { const h = t.length * w / 2 + 2; return h * 2 > W ? 0 : Math.max(h, Math.min(W - h, x0)) - x0; }, rows1 = y1 => { let y = y1; return T1.map(([t, c, w]) => { y += c ? 12.5 : 13.5; const q = x0 + mx(t, w), h = t.length * w / 2; return [q - h, y0 + y - 11, q + h, y0 + y + 3]; }); }; if (rows1(16).some(b => names.some(o => b[0] < o[2] + 3 && b[2] > o[0] - 3 && b[1] < o[3] - 2 && b[3] > o[1] + 2))) y += 13.5; const R1 = rows1(y); names.push(...R1); box.push(...R1);
    const tx = T1.map(([t, c, w]) => { y += c ? 12.5 : 13.5; return `<text class="${c}" x="${mx(t, w)}" y="${y}">${esc(t)}</text>`; }).join(''); return `<g class="d${T.mn ? ' ed' : ''}" data-act="${pl ? 'p_dev' : 'node'}:${d}" role="button" tabindex="0" aria-label="${esc(d + ' ' + x.label + PL.say(d))}" transform="translate(${x0} ${y0})"><rect x="-30" y="-22" width="60" height="${y + 26}" fill="transparent"/>${ART.dev(n.b.dev[d].icon || (x.lap ? 'w' : x.lock ? 'x' : x.t), '')}${x.wlc ? '<g class="sg"><path class="on" d="M-8 -13Q0 -20 8 -13M-13 -17Q0 -28 13 -17"/></g>' : x.wifi ? sigOf(d) : ''}${tx}<!--nw--></g>`; }).map((g, i) => { /* метка изменения: над значком, а если там чужая подпись, то сбоку */
    const d = ds[i], tg = nw[d]; if (!tg) return g; const x0 = X(d), y0 = Y(d), tw = tg.length * 6.4 / 2 + 7, P = [[0, -35], [tw + 26, -16], [-tw - 26, -16], [tw + 26, 0], [-tw - 26, 0], [tw - 8, -35], [8 - tw, -35], [0, 34], [0, 47]].map(([dx, dy]) => { const q = Math.max(tw + 1, Math.min(W - tw - 1, x0 + dx)); return [q - x0, dy, [q - tw, y0 + dy, q + tw, y0 + dy + 16]]; }), over = b => b[3] > H ? 99 : [...names, ...box.filter(o => o[4])].filter(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]).length, S = P.map(q => [over(q[2]), q]).reduce((a, b) => b[0] < a[0] ? b : a)[1];
    box.push(S[2]); return g.replace('<!--nw-->', `<g class="nw"><rect x="${S[0] - tw}" y="${S[1]}" width="${tw * 2}" height="16" rx="8"/><text x="${S[0]}" y="${S[1] + 11.5}">${esc(tg)}</text></g>`); });
  for (const [a, i, b, j0, at] of n.b.links) { const j = n.d[a]?.pc?.port || j0;
    if (!n.d[a] || !n.d[b] || (at || 0) > n.stage) continue; const k = [a, b].sort().join(), m = seen[k] = (seen[k] || 0) + 1, tot = n.b.links.filter(l => [l[0], l[2]].sort().join() === k && (l[4] || 0) <= n.stage).length, off = tot > 1 ? (m - (tot + 1) / 2) * 13 : 0;
    const dx = X(b) - X(a), dy = Y(b) - Y(a), l = Math.hypot(dx, dy) || 1, ox = -dy / l * off, oy = dx / l * off, up = n.up(a, n.d[a].pc ? 'Ethernet0' : Sim.normIf(i));
    L.push(`<line x1="${X(a) + ox}" y1="${Y(a) + oy}" x2="${X(b) + ox}" y2="${Y(b) + oy}" stroke="${up ? 'var(--a)' : 'var(--c)'}" stroke-width="3" ${up ? '' : 'stroke-dasharray="5 6"'}/>`);
    const at2 = q => [X(a) + dx * q + ox, Y(a) + dy * q + oy]; for (let q = 0; q <= 1; q += 6 / l) { const [x, y] = at2(q); box.push([x - 1.5, y - 1.5, x + 1.5, y + 1.5, 0, LK.length]); }
    const sh = t => t ? Sim.shIf(Sim.normIf(t) || t) : ''; LK.push({ a, i: sh(i), b, j: sh(j), at: at2, l });
    const lk = LK[LK.length - 1]; lk.up = up; ends.push([i, q => at2(q / l), l, dx, dy, off, lk], [j, q => at2(1 - q / l), l, dx, dy, off, lk]);
  }
  /* клиент Wi-Fi: кабеля нет, точками показано, к какой точке доступа он подключён. Нажатие показывает сеть и сигнал */
  const AL = !n.air ? [] : ds.filter(d => n.air[d]?.ok && n.d[n.air[d].ap]).map(d => { const a = n.air[d], x1 = X(d), y1 = Y(d), x2 = X(a.ap), y2 = Y(a.ap), l = Math.hypot(x2 - x1, y2 - y1) || 1, id = 'air|' + d; L.push(`<line class="rl${a.slow ? ' lo' : ''}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`); for (let q = 0; q <= 1; q += 6 / l) { const x = x1 + (x2 - x1) * q, y = y1 + (y2 - y1) * q; box.push([x - 1.5, y - 1.5, x + 1.5, y + 1.5, 0, id]); } const R = sigRows(d); return { id, R, x: (x1 + x2) / 2, y: (y1 + y2) / 2, g: `<g class="lh${T.lk === id ? ' on' : ''}" data-act="lk:${esc(id)}" role="button" tabindex="0" aria-label="${esc(R.join(', '))}"><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/></g>` }; });
  /* записи игрока: порт и адрес строками рядом с устройством. Не помещаются или свёрнуты: кнопка с числом, список открывается карточкой поверх схемы */
  const NT = ds.filter(d => N[d]?.length).map(d => {
    const L = byPort(N[d]), pl = n.d[d].pc ? 0 : Math.max(0, ...L.map(q => q[1].length || +isAd(q[0]))), al = Math.max(...L.map(q => brief(q[0]).length)), al2 = Math.max(...L.map(q => q[0].length)), x0 = X(d), y0 = Y(d), own = 16 + 13 * (n.d[d].pc && !n.d[d].lap ? wrap(n.d[d].label, 11).length : 1 + wrap(n.d[d].label, 13).length);
    const place = (w, h) => [[0, own], [w + 26, -h / 2 + 2], [-w - 26, -h / 2 + 2], [w - 10, own], [10 - w, own], [0, -h - 20], [0, own + 14], [w + 26, -h + 12], [-w - 26, -h + 12], [w + 26, -10], [-w - 26, -10]].map(([dx, dy]) => { const cx = Math.max(w + 1, Math.min(W - w - 1, x0 + dx)), b = [cx - w, y0 + dy, cx + w, y0 + dy + h]; return [cx, y0 + dy, b, b[1] < 0 || b[3] > H ? 99 : box.filter(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]).reduce((s, o) => s + (o[4] || (o[2] - o[0] < 5 ? .1 : 5)), 0)]; }).sort((a, b) => a[3] - b[3])[0];
    const rows = (cx, y, w, k, f = x => x) => L.map(([a, p], i) => (pl ? `<text class="pt" x="${cx - w + 4}" y="${y + i * 13 * k}" ${k > 1 ? 'style="font-size:12.5px"' : ''}>${esc(p || (isAd(a) && !/^fe80:/i.test(a) ? '?' : ''))}</text>` : '') + `<text class="ip" x="${pl ? cx + w - 4 : cx}" y="${y + i * 13 * k}" style="text-anchor:${pl ? 'end' : 'middle'}${k > 1 ? `;font-size:${al2 > 30 ? 11 : 12.5}px` : ''}">${esc(f(a))}</text>`).join('');
    const w = (al * 6.5 + (pl ? pl * 6.5 + 10 : 0)) / 2 + 4, h = L.length * 13 + 2, S = place(w, h), cut = L.some(q => brief(q[0]) !== q[0]), many = L.length > 1 || cut, name = tr(`Адреса ${nameOf(d)}`, `${nameOf(d)} addresses`);
    if (fold[d] !== 0 && fold[d] !== 2 && S[3] < 5) { box.push(S[2]); return `<g class="nn" ${many ? `data-act="fold:${d}:${cut ? 2 : 0}" role="button" tabindex="0" aria-label="${esc(name)}: ${cut ? tr('целиком', 'in full') : tr('свернуть', 'collapse')}"` : ''}><rect x="${S[0] - w}" y="${S[1]}" width="${w * 2}" height="${h}" fill="transparent"/>${rows(S[0], S[1] + 11, w, 1, brief)}</g>`; }
    const t = tr(plur(L.length, 'адрес', 'адреса', 'адресов'), en(L.length, 'address', 'addresses')), pw = t.length * 6.4 / 2 + 9, Q = place(pw, 18), open = fold[d] > 0 && !T.mn && !T.pl; box.push(Q[2]);
    if (open) { const cw = (al2 * (al2 > 30 ? 6.7 : 7.6) + (pl ? pl * 7.6 + 16 : 0)) / 2 + 12, ch = L.length * 18.2 + 34, cx = Math.max(cw + 2, Math.min(W - cw - 2, Q[0])), cy = Math.max(2, Math.min(H - ch - 2, Q[1] - ch / 2 + 9)); card = `<g class="nn cd" data-act="fold:${d}:${fold[d] === 2 ? 3 : 0}" role="button" tabindex="0" aria-label="${esc(name)}: ${tr('свернуть', 'collapse')}"><rect x="${cx - cw}" y="${cy}" width="${cw * 2}" height="${ch}" rx="8"/><text class="h" x="${cx - cw + 10}" y="${cy + 18}">${esc(nameOf(d))}</text>${`<path d="M${cx + cw - 20} ${cy + 16}l5 -5l5 5" fill="none" stroke="var(--dim)" stroke-width="2"/>`}${rows(cx, cy + 37, cw - 6, 1.4)}</g>`; }
    return `<g class="nn pl" data-act="fold:${d}:1" role="button" tabindex="0" aria-label="${esc(name)}: ${tr('показать', 'show')}"><rect x="${Q[0] - pw - 6}" y="${Q[1] - 12}" width="${pw * 2 + 12}" height="42" fill="transparent"/><rect class="b" x="${Q[0] - pw}" y="${Q[1]}" width="${pw * 2}" height="18" rx="9"/><text x="${Q[0]}" y="${Q[1] + 13}">${t}</text></g>`; });
  const P = ends.filter(e => e[0]).map(([t, at, l, dx, dy, off, lk]) => { const s = Sim.shIf(Sim.normIf(t) || t), w = s.length * 6.2 / 2 + 1; for (let q = 24; q < l * .56; q += 5) { const [x, y] = at(q), sl = Math.abs(dx) / (Math.abs(dy) || .01), g = sl > 1.5 ? [[0, -9], [0, 10]] : [[w + 4, 0], [-w - 4, 0]]; if (off > 0) g.reverse(); for (const [gx, gy] of g) for (const k of [1, 1.4]) { const b = [x + gx * k - w, y + gy * k - 6, x + gx * k + w, y + gy * k + 6]; if (b[0] > 0 && b[2] < W && !hit(b)) { box.push(b); return `<text class="p" x="${x + gx * k}" y="${y + gy * k + 3.5}">${s}</text>`; } } } lk.miss = 1; return ''; });
  /* нажатие на линию показывает оба порта. Где подписи не поместились, стоит точка */
  const wires = pl || T.mn ? '' : LK.map((k, n) => { const id = [k.a, k.i, k.b, k.j].join('|'), t = [k.a, k.i, k.b, k.j]; let dot = ''; if (k.miss) { const at = [.5, .42, .58, .34, .66, .26, .74].map(k.at), q = at.find(([x, y]) => !box.some(o => o[5] !== n && x + 6 > o[0] && x - 6 < o[2] && y + 6 > o[1] && y - 6 < o[3])) || at[0]; dot = `<circle class="ld" cx="${q[0]}" cy="${q[1]}" r="5"/>`; } const [x1, y1] = k.at(0), [x2, y2] = k.at(1); return `<g class="lh${T.lk === id ? ' on' : ''}" data-act="lk:${esc(id)}" role="button" ${k.miss ? 'tabindex="0"' : ''} aria-label="${esc(`${nameOf(t[0])} ${t[1]}, ${nameOf(t[2])} ${t[3]}`)}"><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>${dot}</g>`; });
  const hot_ = !wires || !T.lk ? '' : LK.filter(k => [k.a, k.i, k.b, k.j].join('|') === T.lk).map(k => { const R = [[k.a, k.i], [k.b, k.j]].map(([d, i]) => nameOf(d) + (i ? ' ' + i : '')), w = Math.max(...R.map(r => r.length)) * 7.6 / 2 + 12, [x, y] = k.at(.5), cx = Math.max(w + 2, Math.min(W - w - 2, x)), cy = Math.max(2, Math.min(H - 50, y - 24)); return `<g class="nn cd lc" data-act="lk:${esc(T.lk)}" role="button" tabindex="0" aria-label="${esc(R.join(', '))}"><rect x="${cx - w}" y="${cy}" width="${w * 2}" height="48" rx="8"/>${R.map((r, i) => `<text class="ip" x="${cx}" y="${cy + 20 + i * 18}">${esc(r)}</text>`).join('')}</g>`; }).join('');
  const air_ = pl || T.mn || !T.lk ? '' : AL.filter(k => k.id === T.lk).map(k => { const w = Math.max(...k.R.map(r => r.length)) * 7.6 / 2 + 12, h = k.R.length * 18 + 12, cx = Math.max(w + 2, Math.min(W - w - 2, k.x)), cy = Math.max(2, Math.min(H - h - 2, k.y - h / 2)); return `<g class="nn cd lc" data-act="lk:${esc(k.id)}" role="button" tabindex="0" aria-label="${esc(k.R.join(', '))}"><rect x="${cx - w}" y="${cy}" width="${w * 2}" height="${h}" rx="8"/>${k.R.map((r, i) => `<text class="ip" x="${cx}" y="${cy + 20 + i * 18}">${esc(r)}</text>`).join('')}</g>`; }).join('');
  const ghost = !pl && !T.mn && !T.L && PL.any(), G = pl || ghost ? PL.layer({ W, H, X, Y, x: fx, y: fy, LK, box, at: n.d }) : { under: '', over: '' }; if (ghost) for (const k of ['under', 'over']) G[k] = `<g class="gh" aria-hidden="true">${G[k]}</g>`; /* закрытый план остаётся бледным */
  const banner = T.mode === 'story' && T.k && !pl, headroom = banner ? 12 : 0;
  $('#map').innerHTML = `${banner ? `<p class="sm mh">${Object.keys(nw).length ? tr('Сеть та же, что в прошлом тикете, вместе с твоими настройками. Что изменилось, помечено.', 'Same network as in the last ticket, your settings included. What changed is marked.') : tr('Сеть та же, что в прошлом тикете, вместе с твоими настройками. Новых устройств нет.', 'Same network as in the last ticket, your settings included. No new devices.')}</p>` : ''}<div class="mv"><svg viewBox="0 ${-headroom} ${W} ${H + headroom}" aria-label="${tr('Схема сети', 'Network map')}">${G.under}${L.join('')}${wires && wires.join('')}${pl || T.mn ? '' : AL.map(k => k.g).join('')}${D.join('')}${P.join('')}${NT.join('')}${card}${G.over}${hot_}${air_}</svg></div>${pl ? PL.bar() : `<div class="mf"><p class="sm dim">${T.mn ? tr('Нажми на устройство и запиши его адрес.', 'Pick a device and write down its address.') : noPort()[0] ? portHint(noPort()[0]) : tr('Устройство: консоль. Линия: порты. Пунктир: линк лежит.', 'Device: console. Line: ports. Dashes: link down.') + (n.air ? tr(' Точки: Wi-Fi.', ' Dots: Wi-Fi.') : '')}</p>${T.mode === 'proj' && !T.mn ? `<button data-go="b-kettle2">${tr('Монтаж', 'Cabling')}</button>` : ''}${T.mn && Object.keys(notes()).length ? `<button data-act="noip">${me().noip ? tr('Показать', 'Show') : tr('Скрыть все', 'Hide all')}</button>` : ''}${hid && Object.keys(notes()).length ? `<button data-act="noip">${tr('Показать адреса', 'Show addresses')}</button>` : `<button data-act="mapn" aria-pressed="${!!T.mn}">${T.mn ? tr('Готово', 'Done') : tr('Адреса', 'Addresses')}</button>`}${T.L || T.mn ? '' : `<button data-act="mapp">${tr('План', 'Plan')}</button>`}</div>`}`; if (pl) PL.bind($('#map .mv'));
}
/* уголок у клиента Wi-Fi: сколько дуг, такой и сигнал; крестик значит, что в сеть он не вошёл */
const sigOf = d => { const w = T.net.wifi(d), up = w.bars > 0 || !!T.net.air?.[d]?.ok, n = Math.max(1, w.bars); return `<g class="sg${up && w.st !== 'ok' ? ' lo' : ''}" transform="translate(0 -19)">${up ? ['M-2.500 0Q0 -2 2.500 0', 'M-6 -3.200Q0 -8 6 -3.200', 'M-9.500 -6.400Q0 -14 9.500 -6.400'].map((p, i) => `<path class="${i < Math.min(3, n) ? 'on' : ''}" d="${p}"/>`).join('') : '<path class="x" d="M-5 -10L5 0M5 -10L-5 0"/>'}</g>`; };
const band = b => b === '24' ? tr('2,4 ГГц', '2.4 GHz') : tr('5 ГГц', '5 GHz'), sigT = s => s >= -60 ? tr('сильный', 'strong') : s >= -67 ? tr('хороший', 'good') : s >= -75 ? tr('слабый', 'weak') : tr('очень слабый', 'very weak');
const sigRows = d => { const a = T.net.air[d]; return [`${nameOf(d)}, ${a.ap}`, `${a.ssid}, ${band(a.band)}, ${tr('канал', 'channel')} ${a.ch}`, `${a.rssi} dBm, ${tr('сигнал', 'signal')} ${sigT(a.rssi)}`]; };
/* окно контроллера: wlc.js */
const WL = window.WLC({ T: () => view === 'ticket' ? T : null, tr, esc, ic, flash: t => flash(t), unsaved: d => unsavedAll().includes(d), applied: (d, what) => { if (what !== 'save') T.did = 1; const c = T.cli[d]; if (c?.sec && !T.net.d[d].s.includes(c.sec)) c.run('end'); keep(); }, closed: () => { if (T && !T.closed && view === 'ticket' && $('#ln')) { drawMap(); line(); dots(); grab(); } } });
/* план: рисунок игрока поверх схемы (plan.js), один на клиента: сюжет, переигрывание, дежурство, проект */
/* захват пакетов: окно живёт в cap.js, а набранное из него ложится в консоль устройства */
const CP = window.CAP.init({ T: () => view === 'ticket' ? T : null, ic, nameOf: d => nameOf(d), flash: t => flash(t), chips: () => { if (T && !T.closed && view === 'ticket' && $('#ln')) line(); }, print: (d, L) => { if (d === T.dev) return L.forEach(l => log(...l)); if (!T.logs[d]) { const was = T.dev; T.dev = d; drawCon(); T.dev = was; drawCon(); } T.logs[d].push(...L); } });
const PL = window.PLAN({ T: () => T, tr, esc, $, open_, closeSheet, drawMap, flash: t => flash(t), get: () => cdoc(T.cl.id).plan || {}, set: plan => setC(T.cl.id, { plan }), nameOf: d => nameOf(d), wrap, portsOf: d => portsOf(d).filter(p => /^(Fa|Gi|Te|Eth)[\d/]+$/.test(p)) });

/* ---- консоль ---- */
/* раскладка повторяет системную: a и l со сдвигом на полклавиши, пробел по центру; цифры сверху, потому что адреса набирают всё время */
const KB = [['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'], [...'qwertyuiop'], [...'asdfghjkl'], ['shift', ...'zxcvbnm', 'del'], ['tab', '-', '/', 'space', '.', ',', 'enter']], ALT = { '-': '_', '/': '|', '.': ':', ',': '"', 1: '!', 2: '@', 3: '#', 4: '$', 5: '%', 6: '^', 7: '&', 8: '*', 9: '(', 0: ')' };
const kbd = () => KB.map((r, i) => i === 4 && T && uses6() ? [...r.slice(0, 4), ':', ...r.slice(4)] : r).map((r, i) => `<div class="r${i}${r.includes(':') ? ' six' : ''}">${r.map(k => { const n = { shift: ic('shiftKey'), del: ic('del'), tab: 'Tab', space: tr('пробел', 'space'), enter: tr('Ввод', 'Enter') }[k], L = { shift: tr('Регистр, дважды: Caps Lock', 'Shift, twice for Caps Lock'), del: tr('Стереть', 'Delete') }[k]; return `<button data-k="${k}" class="k-${n ? k : /[a-z]/.test(k) ? 'l' : 'c'}" ${n ? `aria-label="${L || n}"` : `data-s="${esc(k)}"`}><span>${n || k}</span>${!n && ALT[k] && !/\d/.test(k) ? `<small>${esc(ALT[k])}</small>` : ''}</button>`; }).join('')}</div>`).join('');
/* T.cli[устройство]: консоль вкладки, cli(): та, с которой говорит клавиатура: внутри может быть открыта сессия на другое устройство */
const cli = () => { let c = T.cli[T.dev]; if (!c) { c = T.cli[T.dev] = new Sim.Cli(T.net, T.dev); c.priv = T.L || window.GAME_FAST ? 1 : 0; const z = T.cl0?.[T.dev]; if (z) { c.priv = z[0]; c.hist = [...z[1]]; } c.notes = () => [...new Set([T.clip, ...Object.values(notes()).flat()].filter(Boolean).map(s => /\d+\.\d+\.\d+\.\d+/.exec(s)?.[0] || c.pc && ad6(s)).filter(Boolean))]; } return c.top; };
const osOf = d => T.net.b.dev[d]?.os || '';
const nameOf = d => { const x = T.net.d[d]; return x?.pc && !x.lap ? x.label : d; }; /* точка доступа называется как в контроллере */
/* роутеры, L3, коммутаторы, серверы, потом остальные; внутри группы порядок клиента */
const devs = () => { const o = { r: 0, m: 1, s: 2, v: 3 }, w = d => T.net.d[d].lap ? 2.5 : o[T.net.d[d].t] ?? 4; return Object.keys(T.net.d).sort((a, b) => w(a) - w(b)); };
/* вступление консоли целиком первые три раза для каждого вида устройства, дальше только имя */
function hello() {
  const x = T.net.d[T.dev], os = osOf(T.dev), kd = x.lap ? 'ap' : x.wlc ? 'wlc' : x.phone ? 'ph' : x.pc ? os || 'pc' : 'ios', c = me().cin?.[kd] || 0; if (!T.L) { if (c >= 3) return x.pc && !x.lap ? x.label + (os ? `, ${os === 'mac' ? 'macOS' : 'Ubuntu'}` : '') : `${T.dev}, ${x.label}`; setMe({ cin: { ...me().cin, [kd]: c + 1 } }); }
  if (x.lap) return `${T.dev}, ${x.label}. ` + tr('Это консоль точки доступа, здесь только смотрят: show capwap client configuration, show ip interface brief, show logging. Настройки точки лежат на контроллере.', 'This is the access point console, look only: show capwap client configuration, show ip interface brief, show logging. The AP settings live on the controller.');
  if (x.wlc) return `${T.dev}, ${x.label}. ` + tr('Контроллер Wi-Fi. Его настраивают в окне (кнопка «Web UI») или командами: конфигурация одна. Сохранить: write memory.', 'The Wi-Fi controller. Configure it in the window (the Web UI button) or with commands: it is the same configuration. To save: write memory.');
  return x.phone ? x.label + tr('. Это экран телефона, а не компьютер: команда status покажет VLAN, адрес и регистрацию.', '. This is a phone screen, not a computer: status shows the VLAN, address and registration.') : x.pc && osOf(T.dev) ? x.label + (osOf(T.dev) === 'mac' ? tr('. Это macOS, терминал zsh. Команды: ifconfig en0, ping, traceroute, netstat -rn, dig, curl. help покажет все.', '. This is macOS with the zsh terminal. Commands: ifconfig en0, ping, traceroute, netstat -rn, dig, curl. help lists them all.') : tr('. Это Ubuntu, терминал bash. Команды: ip addr, ip route, ping, traceroute, resolvectl status, dig, curl. help покажет все.', '. This is Ubuntu with the bash terminal. Commands: ip addr, ip route, ping, traceroute, resolvectl status, dig, curl. help lists them all.')) + tr(' Адрес меняется командой или кнопкой «Адаптер».', ' Change the address with a command or the Adapter button.') : x.pc ? x.label + tr('. Команды: ipconfig /all, ping, tracert, nslookup, curl. Адрес меняется кнопкой «Адаптер».', '. Commands: ipconfig /all, ping, tracert, nslookup, curl. Use the Adapter button to change the address.') + (x.wifi ? tr(' Сеть Wi-Fi выбирают кнопкой «Wi-Fi».', ' Pick the wireless network with the Wi-Fi button.') : '') : `${T.dev}, ${x.label}. ` + (cli().priv ? '' : tr('Знак > значит: смотреть можно, менять нельзя. enable откроет полный доступ. ', 'The > sign means you can look but not change. enable gives full access. ')) + tr('Знак ? покажет варианты, Tab допишет слово, сокращения работают. После ремонта: write memory.', '? lists the options, Tab completes a word, abbreviations work. After the repair: write memory.');
}
function drawCon() {
  $('.devs').innerHTML = devs().filter(d => !T.net.d[d].lock).map(d => `<button role="tab" data-act="dev:${d}" aria-selected="${d === T.dev}">${esc(nameOf(d))}</button>`).join(''); $('.devs [aria-selected=true]')?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  const g = $('#log'); g.textContent = ''; const L = T.logs[T.dev] ||= [['sys', hello()]]; T.more = null; for (const l of L) print(l, g); line(); dots(); toEnd(); grab();
}
/* справка по «?»: длинное описание переносится под своим столбцом, а не под словом */
const hlp = (t, W) => { const L = t.split('\n'), m = /^  \S.*?  +(?=\S)/.exec(L.find(l => /^  \S.*?\S  +\S/.test(l)) || ''), n = m ? m[0].length : 0, h = n > W * .7 ? 6 : n; return L.map(l => `<span style="display:block;padding-left:${l[0] === ' ' ? h || 4 : 0}ch;text-indent:-${l[0] === ' ' ? h || 4 : 0}ch">${esc(l) || ' '}</span>`).join(''); };
const colW = () => Math.floor((($('#log')?.clientWidth || innerWidth) - 22) / (pty() ? 8.4 : 7.5));
function print([c, t], g = $('#log')) { const p = document.createElement('pre'); if (c) p.className = c; p.innerHTML = c === 'hlp' ? hlp(t, colW()) : c === 'sys' ? esc(t) : link(t); const prose = /^(usage:|\*\* server can't find|;; connection timed out|\*\*\* )/i.test(t); if (c === 'hlp' || prose) p.style.cssText = 'white-space:pre-wrap;word-break:normal;overflow-wrap:anywhere' + (pty() ? '' : ';font-size:12px'); let q = p; if (!c && !prose && !pty()) { const w = Math.max(...t.split('\n').map(l => l.length)), W = (g.clientWidth || innerWidth) - 22, z = Math.min(12.5, W / w / .601); if (z < 12.5) p.style.fontSize = Math.max(10.5, z) + 'px'; if (z < 10.5) { p.className = 'wd'; q = document.createElement('div'); q.className = 'wx'; q.append(p); } } g.append(q); }
/* у широкого вывода справа стрелки, пока он не докручен до края */
document.addEventListener('scroll', e => { const p = e.target; if (p.className === 'wd') p.parentNode.classList.toggle('end', p.scrollLeft + p.clientWidth > p.scrollWidth - 4); }, true);
/* адрес в выводе можно нажать: вставить в строку, скопировать или записать на схему. Маски не считаются */
const link = t => t.replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';').replace(/(?<![\w:.])([\da-f]*:[\da-f:]*:[\da-f]*)(\/\d{1,3})?(?![\w:])|(?<![\d.])(\d{1,3}(?:\.\d{1,3}){3})(\/\d{1,2})?(?![\d.]*\d)/gi, (m, v6, n6, ip) => v6 ? v6.length > 3 && Sim.isIp6(v6) && !/^ff/i.test(v6) ? `<a data-ip="${m}">${m}</a>` : m : Sim.isIp(ip) && !/^(255|0|224)\./.test(ip) ? `<a data-ip="${m}">${m}</a>` : m);
/* пока читаешь то, что выше, вывод не прыгает вниз: вернёт первая же клавиша */
function log(c, t) { const L = T.logs[T.dev], x = scr(), low = !pty() || x.scrollHeight - x.scrollTop - x.clientHeight < 40; L.push([c, t]); if (L.length > (pty() ? 2000 : 160)) L.splice(0, 40); print([c, t]); if (low) toEnd(); }
/* T.line: вся строка, T.car: сколько символов справа от курсора. Меняют строку через put_, тогда курсор не теряется */
const cut = () => { T.car = Math.min(T.car || 0, T.line.length); const n = T.line.length - T.car; return [T.line.slice(0, n), T.line.slice(n)]; };
const setLine = (l, car = 0) => { T.line = l; T.car = car; };
function line() {
  const c = cli(), [l, r] = cut(), ch = s => c.ask?.secret ? '' : [...s].map(x => `<b>${esc(x)}</b>`).join(''); /* IOS не показывает пароль, пока его набирают */
  $('#ln').innerHTML = T.more ? '<div><span>--More--</span><u></u></div>' : `<div data-act="kbon" data-w="${tr('щёлкни, чтобы печатать', 'click to type')}"><span>${esc(c.prompt())}</span>${ch(l)}<u class="${r ? 'in' : ''}"></u>${ch(r)}</div>${T.line ? `<button class="kbt" data-k="clr" aria-label="${tr('Стереть всю строку', 'Clear the whole line')}">${ic('clr')}</button>` : ''}${[['up', tr('Предыдущая команда', 'Previous command')], ['down', tr('Следующая команда', 'Next command')]].map(x => `<button class="kbt" data-k="${x[0]}" aria-label="${x[1]}" ${x[0] === 'up' ? T.hi < c.hist.length ? '' : 'disabled' : T.hi ? '' : 'disabled'}>${ic(x[0] === 'up' ? 'up' : 'dn')}</button>`).join('')}<button class="kbt" data-act="kb" aria-label="${T.noKb ? tr('Показать клавиатуру', 'Show keyboard') : tr('Убрать клавиатуру', 'Hide keyboard')}">${ic(T.noKb ? 'kbon' : 'kboff')}</button>`;
  const D = c.d; let h = c.via ? '' : D.wlc ? '<button class="go" data-act="wlc">Web UI</button>' : D.wifi && !T.L ? '<button class="go" data-act="wifi">Wi-Fi</button>' : ''; h += c.pc ? `<button class="${h ? 'wb' : 'go'}" data-act="adapter">${tr('Адаптер', 'Adapter')}</button>` + (T.L || c.d.phone || D.lap ? '' : `<button class="wb${CP.count(T.dev) < 0 ? '' : ' rec'}" data-act="cap">${tr('Захват', 'Capture')}${CP.count(T.dev) > 0 ? ' ' + CP.count(T.dev) : ''}</button>`) : ''; const wb = T.L || l || c.ask || c.via || D.wifi || !c.pc && T.mode === 'proj' ? '' : `<button class="wb" data-act="${c.pc ? 'wires' : 'lines'}">${tr('Провода', 'Wires')}</button>`; const stem = l.replace(/\S*$/, '');
  if (pty()) { ttyAt(); if (wb) h += wb; h += `<button class="wb" data-act="dchips" aria-pressed="${!!me().dchips}">${tr('Подсказки', 'Suggestions')}</button>`; if (!me().dchips) h += `<span class="sm dim">${T.more ? tr('Пробел: дальше, Enter: строка, q: хватит', 'Space: next page, Enter: one line, q: quit') : tr('Ctrl+Enter проверить, Alt+цифра устройство', 'Ctrl+Enter check, Alt+digit device')}</span>`; if (FOREIGN) h += `<span class="ru" title="${tr('Раскладка не латинская, клавиши работают как английские', 'Your layout is not Latin, so keys act as English ones')}">${tr('клавиши как в EN', 'keys act as EN')}</span>`; }
  if (pty() ? me().dchips : me().chips) h += (D.lap ? ['show capwap client configuration', 'show ip interface brief', 'show logging'].filter(x => x.startsWith(l)) : c.chips(l)).filter(x => x.trim() !== l.trim()).map(x => `<button data-chip="${esc(x)}">${esc(l && x.startsWith(stem) ? x.slice(stem.length) : x)}</button>`).join('');
  $('.chips').innerHTML = `<div>${h}${pty() ? '' : wb}</div>${c.pc || pty() ? '' : `<button class="q" data-k="?" aria-label="${tr('Справка: что можно ввести дальше', 'Help: what can come next')}">?</button>`}`;
  /* тесно: первой уходит подсказка о клавишах, кнопки и метка раскладки остаются */
  if (pty()) { const b = $('.chips>div'), q = $('.sm', b); if (q && (b.scrollWidth > b.clientWidth + 1 || q.scrollWidth > q.clientWidth + 1 || q.nextElementSibling && q.getBoundingClientRect().right > q.nextElementSibling.getBoundingClientRect().left)) q.remove(); }
}
document.addEventListener('click', e => { const b = e.target.closest('[data-chip]'); if (b && T) { const r = cut()[1]; setLine(b.dataset.chip + r.replace(/^ /, b.dataset.chip.endsWith(' ') ? '' : ' '), 0); T.car = r.replace(/^ /, '').length; line(); } });
function key(k) {
  const sh = T.sh; if (k !== 'shift' && T.sh === 1) { T.sh = 0; shiftUi(); }
  /* первое касание: одна заглавная, второе подряд: Caps Lock, ещё одно: выключить */
  if (k === 'shift') { const t = performance.now(); T.sh = T.sh === 2 ? 0 : T.sh === 1 ? t - T.sht < 400 ? 2 : 0 : 1; T.sht = t; return shiftUi(); }
  const [l, r] = cut(); if (k === 'enter') return enter();
  if (k === 'del') T.line = l.slice(0, -1) + r; else if (k === 'clr') { setLine(''); T.hi = 0; } else if (k === 'word') T.line = l.replace(/\S+\s*$|\s+$/, '') + r; else if (k === 'space') T.line = l + ' ' + r;
  else if (k === 'tab') T.line = cli().tab(l) + r;
  else if (k === 'up' || k === 'down') { const h = cli().hist; if (!T.hi) T.draft = T.line; T.hi = Math.max(0, Math.min(h.length, T.hi + (k === 'up' ? 1 : -1))); setLine(T.hi ? h[h.length - T.hi] : T.draft || ''); }
  else if (k === 'left' || k === 'right') T.car = Math.max(0, Math.min(T.line.length, T.car + (k === 'left' ? 1 : -1)));
  else if (k === '?' && !cli().pc) { log('in', cli().prompt() + l + '?'); const h = cli().help(l); out(h[0] === '%' ? '' : 'hlp', h); } else T.line = l + (sh === 1 ? ALT[k] || k.toUpperCase() : sh ? k.toUpperCase() : k) + r;
  line();
}
/* палец на клавиатуре: нажатие видно сразу, «Стереть» повторяется, по пробелу можно вести курсор */
const REP = {}; const stopRep = () => { clearTimeout(REP.t); REP.t = 0; };
function kbDown(e) {
  const b = e.target.closest('[data-k]'); if (!b || b.disabled) return; e.preventDefault(); stopRep(); const k = b.dataset.k; if (b.closest('.kb')) b.classList.add('dn'); key(k);
  const end = ev => { if (ev.pointerId !== e.pointerId) return; b.classList.remove('dn'); if (REP.id === e.pointerId) stopRep(); for (const n of ['pointerup', 'pointercancel']) removeEventListener(n, end); removeEventListener('pointermove', mv); };
  let x = e.clientX, drag = 0; const mv = ev => { if (ev.pointerId !== e.pointerId || k !== 'space' || !T) return; const d = ev.clientX - x; if (!drag && Math.abs(d) < 14) return; if (!drag) { drag = 1; x = ev.clientX; key('del'); return; } const n = Math.trunc(d / 9); if (n) { x += n * 9; for (let i = Math.abs(n); i--;) key(n > 0 ? 'right' : 'left'); } };
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, end); addEventListener('pointermove', mv);
  if (k === 'del') { let n = 0; REP.id = e.pointerId; const go = () => { if (!T || view !== 'ticket') return stopRep(); key(++n > 18 ? 'word' : 'del'); REP.t = setTimeout(go, n > 18 ? 170 : 55); }; REP.t = setTimeout(go, 400); }
}
/* касание строки ставит курсор между ближайшими буквами */
function caret(e) { const L = [...document.querySelectorAll('#ln b')]; if (!L.length) return; let m = [1e9, 0]; L.forEach((b, i) => { const q = b.getBoundingClientRect(), dy = Math.abs(e.clientY - (q.top + q.bottom) / 2) * 4; for (const s of [0, 1]) { const d = Math.abs(e.clientX - (s ? q.right : q.left)) + dy; if (d < m[0]) m = [d, i + s]; } }); T.car = L.length - m[1]; line(); }
/* клавиатуру можно убрать, чтобы прочитать длинный вывод: кнопка справа в строке ввода, касание строки возвращает */
const kbUi = v => { T.noKb = v; $('#con').classList.toggle('nokb', !!v); line(); toEnd(); };
const shiftUi = () => { const s = T.sh; const q = $('[data-k=shift]'); if (q) { q.className = 'k-shift' + (s ? ' on' : ''); q.innerHTML = `<span>${ic(s === 2 ? 'caps' : 'shiftKey')}</span>`; q.setAttribute('aria-pressed', !!s); } for (const b of document.querySelectorAll('.kb [data-s]')) { const k = b.dataset.k, v = /[a-z]/.test(k) ? s ? k.toUpperCase() : k : s === 1 && ALT[k] || k; b.dataset.s = b.firstChild.textContent = v; } };
/* команда могла что-то поменять: всё, кроме просмотра и переходов между режимами */
const acts = (l, pr) => { l = l.trim(); return !!l && !(/\(config/.test(pr) ? /^(do\s+(sh|pi|tr)|end$|ex)/i : /^(sh|pi|tr|en|dis|ex|end|conf|wr|cop|ter|\?|ns|cu|arp|netstat|route\s+print|hostname|netsh\s.*\bshow\b|ipconfig(\s+\/(all|displaydns))?$)/i).test(l); };
/* z: строку закончили не вводом, а Ctrl+Z (выполнить и выйти из настройки) или Ctrl+C (бросить) */
function enter(z = '') {
  const c = cli(), l = T.line, stop = z === '^C'; setLine(''); T.hi = 0; const pw = c.ask?.secret; log('in', c.prompt() + (pw ? '' : l) + z); if (!z && /^(cls|clear)$/i.test(l.trim())) { T.logs[T.dev] = [['', '']]; $('#log').textContent = ''; return line(); }
  c.did = 0; let o = stop && c.ask?.stop?.() || ''; if (stop) { c.ask = null; cli().pend = null; } const nx = !c.os; if (!stop && (c.ask || nx && acts(l, c.prompt()))) T.did = 1;
  try { if (!stop && (l || !z)) o = c.run(l); if (z && /\(config/.test(c.prompt())) o = [o, c.run('end')].filter(Boolean).join('\n'); } catch (e) { o = tr('% Внутренняя ошибка симулятора: ', '% Internal simulator error: ') + e.message; console.error(e); }
  if (c.did) T.did = 1; const tl = /^(?:do )?ter\S* le\S* (\d+)$/i.exec(l.trim()); if (tl) c.tl = +tl[1]; if (o) out(/^%(?!Warning|[A-Zv\d_]+-\d-)|Invalid input/m.test(o) ? 'bad' : '', o); line(); dots(); if (cli().ask?.secret && !T.pwSaid) { T.pwSaid = 1; log('sys', tr('Пароль при вводе не виден, на настоящем устройстве так же. Набери его и нажми Ввод.', 'The password stays invisible while you type, just like on a real device. Type it and press Enter.')); }
  if (T.L && !pw && !c.via) lesCmd(z ? l || 'end' : l, o || ''); clearTimeout(T.kt); T.kt = setTimeout(() => { keep(); conKeep(); }, 500); if (cli().pend && !cli().ask && !T.busy) feed('');
}
/* ---- компьютер: консоль как терминал ---- */
/* длинный вывод идёт страницами. Пока страница не пролистана, игрок её не видел: в журнал она попадает по мере чтения */
function out(c, o) {
  const L = o.split('\n'), n = cli().tl ?? Math.max(10, Math.floor(($('#scr')?.clientHeight - 24) / 19) - 1); if (!pty() || window.GAME_FAST || T.L || T.busy || c && c !== 'hlp' || cli().pc || !n || L.length <= n) return log(c, o);
  const e = [c, L.splice(0, n).join('\n')]; log(...e); T.more = { L, n, e: T.logs[T.dev].at(-1) };
}
function more(k) {
  const m = T.more, n = k === ' ' ? m.n : k === 'Enter' ? 1 : 0; if (n) { m.e[1] += '\n' + m.L.splice(0, n).join('\n'); $('#log').lastChild.innerHTML = m.e[0] === 'hlp' ? hlp(m.e[1], colW()) : link(m.e[1]); } if (!n || !m.L.length) T.more = null; line(); toEnd();
}
/* сессия оборвалась посреди вставки: остаток уже некому принять, на компьютер он не попадает */
function lostIn(L) { let r = 0; for (let c = T.cli[T.dev]; c; c = c.child) if (c.drop) { c.drop = 0; r = 1; } if (r && L.some(x => x.trim())) log('sys', tr('Связь оборвалась, остаток вставки пропал.', 'The connection dropped, the rest of the paste is lost.')); return r; }
/* вставка: строка за строкой; на вопросе консоли останавливается и продолжается после ответа. Баннер и пароль берут следующую строку сами */
function feed(t) {
  const c = cli(); let L;
  if (t) {
    L = t.replace(/\r/g, '').split('\n');
    if (c.pend && c.ask && L.length > 1) {
      const pend = c.pend; c.pend = null; const ans = L.shift();
      L = L.length === 1 && !L[0] ? [ans, ...pend] : [ans, ...(pend.at(-1) === '' ? pend.slice(0, -1) : pend), ...L];
    }
  } else { L = c.pend || []; c.pend = null; }
  T.busy = 1; let first = !!t; lostIn([]);
  while (L.length > 1) { const a = L.shift(), [x, y] = first ? cut() : [T.line, '']; first = false; setLine(x + a + y); enter(); if (lostIn(L)) L.splice(0, L.length, ''); const q = cli().ask; if (q?.q && !q.secret && !q.lookup) { if (/^Reset .*OSPF/.test(q.q) && L.length > 1 && /^(yes|ye|y|n|no|)$/i.test(L[0].trim())) continue; if (L.some(x => x.trim())) { cli().pend = L; log('sys', tr('Вставка ждёт твоего ответа на вопрос, потом продолжится.', 'The paste is waiting for your answer, then it goes on.')); } T.busy = 0; line(); return toEnd(); } }
  T.busy = 0; const cur = cli(); if (cur.pend && !cur.ask) return feed(''); const [x, y] = cut(); setLine(x + (L[0] || '') + y, y.length); line(); toEnd();
}
/* настоящее невидимое поле ввода у курсора: через него работают вставка, меню браузера и ввод с подсказками системы */
function ptyUp() {
  $('#con').classList.add('pty'); const t = document.createElement('textarea'), S = $('#scr'); t.id = 'tty'; t.rows = 1; t.spellcheck = false; for (const a of ['autocomplete', 'autocorrect', 'autocapitalize']) t.setAttribute(a, 'off'); t.setAttribute('aria-label', tr('Командная строка', 'Command line')); S.append(t);
  t.addEventListener('input', e => { if (e.isComposing) return; const v = t.value; t.value = ''; if (v && T) feed(v); }); t.addEventListener('compositionend', () => { const v = t.value; t.value = ''; if (v) feed(v); });
  S.addEventListener('mousedown', e => { if (e.button === 2 && getSelection().isCollapsed) { const b = S.getBoundingClientRect(); t.classList.add('ctx'); t.style.left = e.clientX - b.left - 12 + 'px'; t.style.top = e.clientY - b.top + S.scrollTop - 12 + 'px'; t.focus({ preventScroll: true }); setTimeout(() => { t.classList.remove('ctx'); ttyAt(); }, 400); } });
  S.addEventListener('mouseup', e => { if (e.button) return; const q = getSelection(); if (q.isCollapsed || !S.contains(q.anchorNode)) return e.target.closest('a,button') ? 0 : grab(); let ok = 0; try { ok = document.execCommand('copy'); } catch { /* запрещено */ } if (ok) flash(tr('Скопировано', 'Copied')); else (navigator.clipboard?.writeText(String(q)) || Promise.reject()).then(() => flash(tr('Скопировано', 'Copied')), () => flash(tr('Выделено. Скопировать: Ctrl+C', 'Selected. Press Ctrl+C to copy'))); });
}
/* план на неширокой схеме закрывает консоль */
const covered = () => T.pl && !$('#con').offsetWidth;
const grab = () => { if (pty() && T && !T.closed && sheet.hidden) $('#tty')?.focus({ preventScroll: true }); };
const ttyAt = () => { const t = $('#tty'), u = $('#ln u'); if (t && u && !t.classList.contains('ctx')) { t.style.left = u.offsetLeft + 'px'; t.style.top = u.offsetTop + 'px'; } };
/* точка на вкладке: настройки ещё не сохранены */
function dots() { if (!pty()) return; let U; try { U = unsavedAll(); } catch { return; } for (const b of document.querySelectorAll('.devs button')) { const d = b.dataset.act.slice(4), u = U.includes(d); b.classList.toggle('uns', u); b.title = u ? tr('Настройки не сохранены: write memory', 'Settings not saved: write memory') : ''; } }
for (const n of ['focus', 'blur']) addEventListener(n, () => document.body.classList.toggle('nof', !document.hasFocus())); document.body.classList.toggle('nof', !document.hasFocus());
/* клавиша по её месту, если раскладка не латинская: русская «с» с Ctrl остаётся Ctrl+C */
let FOREIGN = 0; const PHYS = { Minus: '-_', Equal: '=+', BracketLeft: '[{', BracketRight: ']}', Backslash: '\\|', Semicolon: ';:', Quote: '\'"', Backquote: '`~', Comma: ',<', Period: '.>', Slash: '/?', ...Object.fromEntries([...'1234567890'].map((d, i) => ['Digit' + d, d + '!@#$%^&*()'[i]])) };
function lat(e) {
  const L = /^Key([A-Z])$/.exec(e.code || ''); if (e.key.length !== 1) return e.key; if (L) FOREIGN = /[a-z]/i.test(e.key) ? 0 : 1; if (!FOREIGN) return e.key;
  return L ? e.shiftKey !== e.getModifierState('CapsLock') ? L[1] : L[1].toLowerCase() : PHYS[e.code]?.[+e.shiftKey] || e.key;
}
let side = ''; document.addEventListener('pointerdown', e => { side = e.target.closest?.('#map') ? 'map' : ''; });
addEventListener('keydown', e => {
  if (e.key === 'Escape' && !sheet.hidden) return void (T?.closed || closeSheet());
  /* итог проверки: Enter жмёт главную кнопку */
  if (e.key === 'Enter' && T && !sheet.hidden && !e.repeat && !e.ctrlKey && e.target.matches?.('.sh,body') && (T.closed || $('.ck', sheet)) && performance.now() - opened > 350) { const b = $('.btn:not(.alt)', sheet) || $('.btn', sheet); if (b) { e.preventDefault(); return b.click(); } } if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('g[data-act]')) { e.preventDefault(); const [f, ...a] = e.target.dataset.act.split(':'); return ACT[f](...a); }
  if (view === 'quiz' && sheet.hidden && !e.ctrlKey && !e.metaKey && !e.altKey && !/INPUT|SELECT/.test(e.target.tagName)) return quizKey(e);
  if (view === 'calc-run' && sheet.hidden) return window.CALC.key(e);
  if (view === 'b-kettle2' && sheet.hidden && e.ctrlKey && e.code === 'KeyZ' && UNDO.length) { e.preventDefault(); setP({ cab: UNDO.pop() }); return drawBuild(); }
  if (WL.on()) return; if (!T || view !== 'ticket' || !sheet.hidden || ($('#con').hidden || covered()) && !(T.pl && side) || e.metaKey || /INPUT|SELECT/.test(e.target.tagName) || e.isComposing) return;
  const k = lat(e), stop = f => { e.preventDefault(); f(); }, typed = f => stop(() => { f(); line(); toEnd(); });
  if (T.pl && side) { if (e.key === 'Escape') return stop(ACT.mapp); if (e.ctrlKey && /^z$/i.test(k)) return stop(() => T.pu?.length && ACT.p_undo()); } if ($('#con').hidden || covered()) return;
  if (e.ctrlKey && k === 'Enter') return T.L ? 0 : stop(ACT.check); if (T.more && !/^(Shift|Control|Alt|Page)/.test(k) && !(e.ctrlKey && (/^v$/i.test(k) || k === 'c' && !getSelection().isCollapsed)) && !(e.shiftKey && k === 'Insert')) return stop(() => more(k));
  if (e.altKey && !e.ctrlKey && /^(Digit\d|Arrow(Up|Down))$/.test(e.code)) { const B = [...document.querySelectorAll('.devs button')], i = B.findIndex(b => b.dataset.act.slice(4) === T.dev), b = e.code[0] === 'D' ? B[(+e.code[5] + 9) % 10] : B[(i + (e.code === 'ArrowUp' ? B.length - 1 : 1)) % B.length]; return b ? stop(() => ACT.dev(b.dataset.act.slice(4))) : 0; }
  if ((e.ctrlKey || e.altKey) && k === 'Backspace') return typed(() => key('word'));
  if (e.ctrlKey && !e.altKey) {
    const w = k.toLowerCase(), [l, r] = cut(); if (w === 'c') return getSelection().isCollapsed ? stop(() => { enter('^C'); toEnd(); }) : 0; if (e.shiftKey) return;
    const f = { a: () => { T.car = T.line.length; }, e: () => { T.car = 0; }, b: () => key('left'), f: () => key('right'), u: () => { setLine(r, r.length); T.hi = 0; }, k: () => setLine(l), w: () => key('word'), d: () => { if (r) setLine(l + r.slice(1), r.length - 1); }, p: () => key('up'), n: () => key('down'), l: () => { if (cli().pc) { T.logs[T.dev] = [['', '']]; $('#log').textContent = ''; } }, r: () => { log('in', cli().prompt() + (cli().ask?.secret ? '' : T.line)); }, z: () => { if (cli().pc) return setLine(''); enter('^Z'); } }[w]; return f ? typed(f) : 0;
  }
  if (e.altKey && !e.ctrlKey && !(k.length === 1 && /[!-~]/.test(k))) return;
  if (e.target.tagName === 'BUTTON' && (e.key === 'Enter' || e.key === ' ')) { if (e.target.matches(':focus-visible') && !T.line) return; e.target.blur(); }
  if (/^Page(Up|Down)$/.test(k)) { const x = scr(); return stop(() => { x.scrollTop += (k === 'PageUp' ? -1 : 1) * (x.clientHeight - 40); }); }
  if (k === 'Home' || k === 'End' || k === 'Delete') return typed(() => { const [l, r] = cut(); if (k === 'Delete') setLine(l + r.slice(1), Math.max(0, r.length - 1)); else T.car = k === 'Home' ? T.line.length : 0; });
  const m = { Enter: 'enter', Backspace: 'del', Tab: 'tab', ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', '?': '?' }[k]; if (m === 'tab' && !T.line && (e.shiftKey || e.target.id !== 'tty')) return; if (m) { e.preventDefault(); toEnd(); key(m); if (pty()) toEnd(); return; } if (k.length === 1) typed(() => { const [l, r] = cut(); T.line = l + k + r; });
});
addEventListener('paste', e => {
  if (!T || view !== 'ticket' || !sheet.hidden) return; const t = e.clipboardData?.getData('text') || ''; e.preventDefault(); if (!t) return; if (T.more) more('q'); feed(t);
});

/* ---- адреса на схеме: игрок сам записывает, где какой адрес. В сюжете живут вместе с сетью клиента, на дежурстве до конца звонка ---- */
const notes = () => T.notes || cdoc(T.cl.id).notes || {};
const setNotes = (d, L) => { const n = { ...notes(), [d]: L }; if (!L.length) delete n[d]; if (T.notes) T.notes = n; else setC(T.cl.id, { notes: n }); };
/* запись: «адрес порт», порт всегда последним словом. Адрес без порта тоже годится */
const PORT = /(?:^|\s)((?:Gi|Fa|Te|Se|Eth|Lo|Vl|Tu|Po)[a-z]*\d[\d/.]*)$/i;
const IP4 = /^\d+\.\d+\.\d+\.\d+/;
/* адрес любого вида в начале записи; IPv6 храним коротко и строчными, хотя IOS печатает его заглавными */
const isAd = s => IP4.test(s) || !!ad6(s), ad6 = s => { const m = /(?<![\w:.])[\da-f]*:[\da-f:]*:[\da-f]*(?![\w:])/i.exec(s); return m && m[0] !== '::' && Sim.isIp6(m[0]) ? Sim.can6(m[0]) : ''; };
/* длинный IPv6 на схеме: начало сети и хвост, целиком он в карточке и в листе */
const brief = a => { if (!a.includes(':') || a.length < 20) return a; const x = a.split('/')[0], g = x.split(':'); return x.length < 20 ? x : g.slice(0, x.startsWith('fe80') ? 1 : 4).join(':').replace(/:+$/, '') + '…' + g[g.length - 1]; };
const uses6 = () => !!T.net.S.v6 || /IPv6/.test(T.task?.topic || '') || T.cl.tasks.slice(0, (T.k || 0) + 1).some(t => /IPv6/.test(t.topic));
/* устройства, у чьих адресов порт ещё неизвестен, и откуда его взять */
const noPort = () => T.mn || me().noip ? [] : Object.keys(notes()).filter(d => T.net.d[d] && !T.net.d[d].pc && notes()[d].some(s => isAd(s) && !/^fe80:/i.test(s) && !cutPort(s)[1]));
const portHint = d => T.net.d[d].lock ? tr(`У ${d} не указан порт. Нажми «Адреса», затем ${d}, и выбери порт из списка.`, `${d} has an address with no port. Tap Addresses, then ${d}, and pick the port from the list.`) : tr(`Знак ? у ${d}: порт неизвестен. Введи на ${d} show ip interface brief, и порты встанут сами. Или нажми «Адреса» и выбери порт руками.`, `? next to ${d}: port unknown. Run show ip interface brief on ${d} and the ports fill in. Or tap Addresses and pick a port yourself.`);
const cutPort = s => { const m = PORT.exec(s); return m ? [s.slice(0, m.index).trim(), Sim.shIf(Sim.normIf(m[1]) || m[1])] : [s, '']; };
/* порт берётся только из того, что игрок уже видел в консоли этого устройства */
function portOf(d, ip) {
  if (!T.logs[d] || T.net.d[d].pc) return ''; ip = ipOnly(ip); const V = ip.includes(':'), many = new Set(); let r = '', cur = '', typed = '', own = 0;
  for (const [c, t] of T.logs[d]) { if (c === 'sys' || c === 'bad') continue; cur = c === 'in' ? typed : ''; for (let l of t.split('\n')) {
    if (c === 'in') l = l.replace(/^\S+?[#>]/, ''); const i = c === 'in' ? /^\s*int\S*\s+(.+)$/i.exec(l) : /^(?:interface )?([A-Z][A-Za-z-]*\d[\d/.]*)(?=\s|$)/.exec(l); if (i) { cur = Sim.normIf(i[1].trim()) || cur; if (c === 'in') typed = cur; } else if (c !== 'in' && /^\S/.test(l)) cur = '';
    if (V) { /* L в show ipv6 route: порт стоит строкой ниже */ const nx = own && /^\s+via ([A-Z][\w/.-]*\d), receive/.exec(l); own = 0; if (nx) { r = Sim.normIf(nx[1]) || r; many.add(r); } if (ad6(l) !== ip || /eui-64|\bvia\b|relay|gateway/i.test(l)) continue; if (/^L\s/.test(l)) own = 1; else if (cur && (/^\s*ipv6 add/i.test(l) || /link-local address is|, subnet is|^\s+[\da-f:]+$/i.test(l))) { r = cur; many.add(r); } continue; }
    if (!l.split(/[^\d.]+/).includes(ip) || /^Internet/.test(l) && !/^Internet\s+\S+\s+-/.test(l) || /helper|gateway|\bvia\b/i.test(l)) continue; const e = /^(?:L|Internet)\s.*\s([A-Z][A-Za-z-]*\d[\d/.]*)$/.exec(l.trim()); if (e) r = Sim.normIf(e[1]) || r; else if (cur && (i || /ip(v4)? address|internet address/i.test(l) || /^\s*ip add/i.test(l))) r = cur;
  } }
  return r && many.size < 2 ? Sim.shIf(r) : '';
}
const note = (d, s) => { s = s.trim().slice(0, 60); if (!s) return; let [a, p] = cutPort(s); if (!IP4.test(a) && ad6(a)) a = a.replace(/[\da-f]*:[\da-f:]*:[\da-f]*/i, ad6); if (isAd(a)) p ||= portOf(d, a); s = p ? a + ' ' + p : a; const L = notes()[d] || [], i = L.findIndex(x => cutPort(x)[0] === a); if (i < 0) setNotes(d, [...L, s].slice(-16)); else if (p) setNotes(d, L.map((x, j) => j === i ? s : x)); };
/* порт нашёлся позже: дописать к старым записям */
function fillPorts() { for (const [d, L] of Object.entries(notes())) { if (!T.net.d[d] || T.net.d[d].pc) continue; const M = L.map(s => { const [a, p] = cutPort(s), q = p || !isAd(a) ? '' : portOf(d, a); return q ? a + ' ' + q : s; }); if (M.join() !== L.join()) setNotes(d, M); } }
const portsOf = d => [...new Sim.Cli(T.net, d).text().matchAll(/^interface (\S+)/gm)].map(m => Sim.shIf(m[1]));
const byPort = L => L.map(cutPort).sort((a, b) => (a[1] || '~').localeCompare(b[1] || '~', 'en', { numeric: true }));
const flash = t => { let f = $('#fl'); if (!f) { f = document.createElement('div'); f.id = 'fl'; f.setAttribute('role', 'status'); document.body.append(f); } f.textContent = t; f.hidden = false; clearTimeout(flash.t); flash.t = setTimeout(() => { f.hidden = true; }, 1600); };
async function copy(s) { T.clip = s; let ok = 0; try { await navigator.clipboard.writeText(s); ok = 1; } catch { const t = document.createElement('textarea'); t.value = s; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); try { ok = document.execCommand('copy'); } catch { /* запрещено */ } t.remove(); } flash(ok ? tr('Скопировано: ', 'Copied: ') + s : tr('Адрес появится первым среди подсказок', 'The address is now first among the suggestions')); if (!$('#con').hidden) line(); }
const ipOnly = s => /\d+\.\d+\.\d+\.\d+/.exec(s)?.[0] || ad6(s) || s;
/* свежие адреса из консолей этого тикета, которых ещё нет на схеме */
function found(d) { const have = new Set(Object.values(notes()).flat().map(ipOnly)), o = []; for (const k of [d, ...Object.keys(T.logs).filter(x => x !== d)]) for (const [c, t] of (T.logs[k] || []).slice().reverse()) if (c !== 'sys') for (const m of link(t.replace(/\b(broadcast|brd) [\d.]+/g, '')).matchAll(/data-ip="([^"]+)"/g)) if (!have.has(ipOnly(m[1])) && !/::\/\d/.test(m[1]) && !o.some(x => x === m[1] || m[1].includes(':') && ipOnly(x) === ipOnly(m[1]))) o.push(m[1].includes(':') ? m[1].toLowerCase() : m[1]); return o.slice(0, 8); }
/* свой адрес устройства, если игрок уже видел его в этой консоли: ipconfig, конфигурация, show ip interface */
function ownIp(d) {
  const x = T.net.d[d], have = new Set((notes()[d] || []).map(ipOnly)), o = [], len = m => m ? '/' + m.split('.').reduce((s, x) => s + (+x).toString(2).replace(/0/g, '').length, 0) : '';
  for (const [c, t] of T.logs[d] || []) if (c !== 'sys' && c !== 'bad') for (const m of t.matchAll(x.lap ? /^wired0 +(\d[\d.]+) /gm : osOf(d) ? /\binet (?!127\.)(\d[\d.]+)(?: netmask (0x[\da-f]{8}))?/g : x.pc ? /IPv4 Address[ .]*: (\d[\d.]+)[^\n]*\n\s*Subnet Mask[ .]*: (\d[\d.]+)/g : /ip add\S* (\d[\d.]+) (\d[\d.]+)|Internet address is (\d[\d.]+)(\/\d+)|^\S+ +(\d[\d.]+) +YES/gm)) { const a = m[1] || m[3] || m[5]; if (Sim.isIp(a) && !have.has(a) && (x.pc || portOf(d, a))) o.unshift(a + (m[4] || (/^0x/.test(m[2]) ? '/' + (+m[2]).toString(2).replace(/0/g, '').length : x.os ? /^\/\d+/.exec(t.slice(m.index + m[0].length))?.[0] || '' : len(m[2])))); }
  /* IPv4 уже записан или его нет: свой глобальный адрес IPv6 */
  if (!o.length) for (const [c, t] of T.logs[d] || []) if (c !== 'sys' && c !== 'bad') for (const l of t.split('\n')) { const q = ad6(l); if (!q || Sim.lla(q) || q === '::1' || have.has(q) || (x.pc ? !/^\s*(inet6 |(DHCPv6 )?IPv6 Address)/i.test(l) || /temporary/i.test(l) : !portOf(d, q))) continue; o.unshift(q + (/\/(\d+)/.exec(l)?.[0].replace('/128', '') || '')); }
  const a = o.find(s => s.includes('/')) || o[0]; return a ? a + (x.pc ? '' : ' ' + portOf(d, a)) : '';
}
/* начало адреса из тех, что игрок уже видел или записал в этом тикете: общее для всех частных сетей, для чужого устройства внешних */
function prefix(lock) {
  const S = new Set([...Object.values(notes()).flat(), ...Object.keys(T.logs).flatMap(k => T.logs[k].filter(([c]) => c !== 'sys').flatMap(([, t]) => [...link(t).matchAll(/data-ip="([^"]+)"/g)].map(m => m[1])))].map(ipOnly).filter(Sim.isIp)), pr = a => /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a), P = [...S].filter(a => pr(a) !== !!lock && !/^(8\.8|169\.254|127)\./.test(a)).map(a => a.split('.').slice(0, 3)); if (lock && P.length > 1) return '';
  const o = []; for (let i = 0; i < 3 && P.length && P.every(p => p[i] === P[0][i]); i++) o.push(P[0][i]); if (o.length || lock) return o.length ? o.join('.') + '.' : '';
  /* ничего общего: чаще всего встречавшаяся сеть; ничего не видел: только вид частных адресов этого объекта */
  const n = {}; for (const p of P.length ? P.map(p => p.join('.') + '.') : Object.values(T.net.d).filter(x => x.pc?.ip && pr(x.pc.ip)).map(x => /^(10|172|192\.168)\./.exec(x.pc.ip)[0])) n[p] = (n[p] || 0) + 1; return Object.keys(n).sort((a, b) => n[b] - n[a])[0] || '192.168.';
}
/* недописанный адрес не записываем */
const noteOk = s => { const a = s.trim().split(/[\s/]/)[0]; if (/^[23f][\da-f]{3}:/i.test(a) && !Sim.isIp6(a)) { flash(tr('Проверь адрес: восемь групп, пропуск нулей :: только один', 'Check the address: eight groups, only one :: for zeros')); $('#n-v').focus(); return 0; } if (!/^\d+\./.test(a) || Sim.isIp(a)) return 1; flash(tr('Допиши адрес: в нём четыре числа', 'Finish the address: it has four numbers')); $('#n-v').focus(); return 0; };
function noteSheet(d) {
  const L = notes()[d] || [], F = found(d), x = T.net.d[d], own = ownIp(d), pre = own ? '' : prefix(x.lock), eg = own || pre + (x.pc || x.lock ? '' : x.t === 's' ? ' Vlan1' : ' ' + (portsOf(d)[0] || 'Gi0/0'));
  open_(`<h2>${esc(nameOf(d))}</h2>${x.pc && !x.lap ? '' : `<p class="sm dim">${esc(x.label)}</p>`}${L.length ? `<ul class="nt">${L.map((s, i) => { const [a, p] = cutPort(s); return `<li><span>${esc(a)}</span>${x.pc ? '' : `<select data-n="${i}" aria-label="${tr('Порт для ', 'Port for ')}${esc(a)}"><option value="">${tr('порт?', 'port?')}</option>${[...new Set([...portsOf(d), p])].filter(Boolean).map(o => `<option ${o === p ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`}<button class="sq" data-act="ncopy:${d}:${i}" aria-label="${tr('Копировать', 'Copy')} ${esc(a)}">${ic('cards')}</button><button class="sq" data-act="ndel:${d}:${i}" aria-label="${tr('Убрать', 'Remove')} ${esc(a)}">${ic('del')}</button></li>`; }).join('')}</ul>` : `<p class="dim">${tr('Здесь пока ничего не записано.', 'Nothing written here yet.')}</p>`}
  ${!x.pc && !x.lock && L.some(s => isAd(s) && !cutPort(s)[1]) ? `<p class="sm dim">${tr(`Порт можно выбрать в списке. Или введи на ${d} show ip interface brief, и порты встанут сами.`, `Pick a port from the list, or run show ip interface brief on ${d} and the ports fill in.`)}</p>` : ''}
  ${F.length ? `<p class="sm dim">${tr('Адреса из консоли, нажми, чтобы записать сюда:', 'Addresses from the console, tap to write one here:')}</p><div class="ips">${F.map(s => `<button data-act="nadd:${d}" data-v="${esc(s)}">${esc(s)}</button>`).join('')}</div>` : ''}
  <form class="term nf"><label>${tr('Своя запись', 'Your own note')}<input id="n-v" maxlength="60" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="${esc(eg)}"></label>${eg.trim() ? `<button type="button" class="btn alt" data-act="neg">${tr('Подставить', 'Fill in')}</button>` : ''}</form>
  <p class="sm dim">${own ? tr('Этот адрес уже был в консоли. Подставь его, поправь, если нужно, и нажми «Готово».', 'You have already seen this address in the console. Fill it in, edit if needed and tap Done.') : x.lock ? tr('Это чужое устройство. Его адрес видно из маршрутов и трассировки с нашей стороны.', 'This device isn\'t ours. Its address shows up in routes and traceroutes from our side.') : tr(`Адрес ещё неизвестен. Подставь начало и допиши своё, или посмотри его в консоли: ${x.os ? x.os === 'mac' ? 'ifconfig en0' : 'ip addr' : x.pc && !x.lap ? 'ipconfig' : 'show ip interface brief'}.`, `The address isn't known yet. Fill in the start and finish it, or look it up in the console: ${x.os ? x.os === 'mac' ? 'ifconfig en0' : 'ip addr' : x.pc && !x.lap ? 'ipconfig' : 'show ip interface brief'}.`)}</p>
  <div class="row">${x.lock ? '' : `<button class="btn alt" data-act="dev:${d}">${tr('Консоль', 'Console')}</button>`}<button class="btn" data-act="ndone:${d}">${tr('Готово', 'Done')}</button></div>`);
  if ($('[data-act=neg]')) $('[data-act=neg]').onclick = () => { const i = $('#n-v'), n = own ? eg.length : pre.length; i.value = eg; i.focus(); i.setSelectionRange(n, n); };
  for (const q of document.querySelectorAll('.nt select')) q.onchange = () => { const L2 = (notes()[d] || []).slice(), i = +q.dataset.n; L2[i] = (cutPort(L2[i])[0] + ' ' + q.value).trim(); setNotes(d, L2); drawMap(); };
  $('.nf').onsubmit = e => { e.preventDefault(); if (!noteOk($('#n-v').value)) return; note(d, $('#n-v').value); drawMap(); noteSheet(d); };
}
function ipSheet(s) {
  const ds = Object.keys(T.net.d), cur = T.dev; ds.sort((a, b) => (b === cur) - (a === cur));
  open_(`<h2 class="mono${s.length > 24 ? ' lg' : ''}">${esc(s)}</h2><div class="row"><button class="btn" data-act="ipin" data-v="${esc(s)}">${tr('Вставить', 'Insert')}</button><button class="btn alt" data-act="ipcp" data-v="${esc(s)}">${tr('Копировать', 'Copy')}</button></div><p class="sm dim">${tr('Записать на схему, чей это адрес:', 'Write it on the map, whose address is it:')}</p><div class="ips">${ds.map(d => `<button data-act="ipto:${d}" data-v="${esc(s)}" ${(notes()[d] || []).some(x => ipOnly(x) === ipOnly(s)) ? 'disabled' : ''}>${esc(nameOf(d))}</button>`).join('')}</div><button class="btn alt" data-act="close">${tr('Закрыть', 'Close')}</button>`);
}
document.addEventListener('click', e => { const a = e.target.closest('#log [data-ip]'); if (a && T && !String(getSelection())) ipSheet(a.dataset.ip); });

/* ---- шторка ---- */
let was_ = null;
function open_(h) { if (sheet.hidden) was_ = document.activeElement; sheet.innerHTML = `<div class="sh" role="dialog" aria-modal="true" tabindex="-1">${h}</div>`; sheet.hidden = false; app.inert = nav.inert = true; opened = performance.now(); const b = sheet.firstChild, t = $('h2', b); if (t) { t.id = 'sh-t'; b.setAttribute('aria-labelledby', 'sh-t'); } b.focus({ preventScroll: true }); }
function closeSheet() { if (sheet.hidden) return; sheet.hidden = true; sheet.innerHTML = ''; app.inert = nav.inert = false; if (was_?.isConnected && was_ !== document.body && !(pty() && was_.closest('#con'))) was_.focus({ preventScroll: true }); else grab(); was_ = null; }
/* второе касание двойного нажатия не должно попасть в кнопку листа, который открылся под пальцем */
let opened = -1e9, tapAt = [-1e9, 0, 0];
document.addEventListener('click', e => { const t = performance.now(), [t0, x, y] = tapAt; tapAt = [t, e.clientX, e.clientY]; if (!window.GAME_FAST && e.detail && opened >= t0 && t - t0 < 350 && Math.hypot(e.clientX - x, e.clientY - y) < 30) { e.stopPropagation(); e.preventDefault(); } }, true);
const say = t => open_(`<p>${esc(t)}</p><button class="btn" data-act="close">${tr('Понятно', 'Got it')}</button>`);
sheet.addEventListener('click', e => { if (e.target === sheet && !T?.closed) closeSheet(); });

/* ---- экспорт для ИИ (export.js): текст готовим до нажатия «Скопировать», иначе Safari не пустит в буфер ---- */
let DL = null; window.claude?.use?.('downloads').then(x => { DL = x; if ($('#x-dl')) $('#x-dl').style.display = x ? '' : 'none'; }).catch(() => {});
function expText() {
  /* состояние проверок всегда свежее: после последней «Проверить» конфигурацию могли поменять */
  T.tests.forEach((t, i) => { let r = false; try { r = T.net.test(t); } catch (e) { console.error(e); } T.res[i] = r; }); drawTick();
  const w = T.mode === 'wild', resOf = t => T.res[T.tests.indexOf(t)], own = w ? T.tests.filter(t => !resOf(t)) : T.tests.filter(t => t.own), old = T.tests.filter(t => !own.includes(t));
  return EXPORT.md({ net: T.net, task: T.task, client: T.cl.name, who: T.cl.who.n, mode: T.mode, stage: T.mode === 'proj' ? tr(`этап ${T.k + 1} из 6`, `stage ${T.k + 1} of 6`) : '', own, old: w ? [] : old, rest: w ? old.length : 0, resOf, fail, why: whyF, hints: T.hintsList.slice(0, T.hints), sheet: T.task.sheet, notes: notes(), unsaved: unsavedAll(), off: T.off, lost: T.lost, trials: T.mode === 'proj' && T.k === 5 ? T.tr : null });
}
function expSheet() {
  const t = T.exp = expText(), bad = T.tests.filter((_, i) => !T.res[i]).length;
  open_(`<h2>${tr('Экспорт для ИИ', 'Export for an AI')}</h2><p>${tr('Задание, проверки, схема и show running-config каждого устройства одним текстом. Вставь его в чат с ИИ.', 'The ticket, checks, topology and show running-config of every device in one text. Paste it into a chat with an AI.')}</p><p class="sm dim">${tr(`Зелёных проверок ${T.tests.length - bad}, красных ${bad}.`, `Green checks: ${T.tests.length - bad}, red: ${bad}.`)} ${tr(`Размер ${Math.ceil(t.length / 1000)} тыс. знаков.`, `Size: ${Math.ceil(t.length / 1000)}k characters.`)}</p><textarea id="x-t" class="xt" readonly aria-label="${tr('Текст экспорта', 'Export text')}"></textarea><button class="btn" data-act="expcp">${ic('cards')}${tr('Скопировать всё', 'Copy everything')}</button><div class="row"><button class="btn alt" data-act="close">${tr('Закрыть', 'Close')}</button><button class="btn alt" id="x-dl" data-act="expdl" ${DL ? '' : 'style="display:none"'}>${tr('Скачать .md', 'Download .md')}</button></div>`);
  $('#x-t').value = t;
}
async function expCopy() {
  const x = $('#x-t'); let ok = 0; try { await navigator.clipboard.writeText(x.value); ok = 1; } catch { x.focus({ preventScroll: true }); x.setSelectionRange(0, x.value.length); try { ok = document.execCommand('copy'); } catch { /* запрещено */ } }
  flash(ok ? tr('Скопировано, вставь в чат с ИИ', 'Copied, paste it into your AI chat') : tr('Браузер не дал скопировать. Текст выделен, скопируй его через меню', 'The browser blocked copying. The text is selected, copy it from the menu'));
}
async function expSave() { try { await DL.save({ filename: `linkup-${T.task.id}.md`, data: T.exp }); } catch (e) { console.warn(e); flash(tr('Файл не сохранён', 'The file was not saved')); } }

/* ---- проверка и закрытие ---- */
function unsaved() { const d = Sim.delta(T.net); return Object.keys(d).filter(n => { const t = new Sim.Cli(T.net, n).text(); return !same(vdat(T.net.start(n), t), t); }); }
/* в живом объекте напоминаем и про то, что не сохранено с прошлых тикетов */
const unsavedAll = () => { if (T.mode === 'proj') return mine(T.net).filter(n => { const x = T.net.d[n], t = new Sim.Cli(T.net, n).text(); return !same(vdat(x.savedOk ? x.saved : x.sc, t), t); }); const L = new Set(unsaved()); if (T.rm) for (const n in T.net.d) { const x = T.net.d[n]; if (x.sc !== undefined && !x.lock && !x.pc) { const t = new Sim.Cli(T.net, n).text(); if (!same(vdat(x.saved || x.sc, t), t)) L.add(n); } } return [...L]; };
function check() {
  T.res = {}; T.tests.forEach((t, i) => { let r = false; try { r = T.net.test(t); } catch (e) { console.error(e); } T.res[i] = r; }); T.tries++; if (T.rm) { T.rm = rooms(T.cl, T.net); setC(T.cl.id, { rm: T.rm }); } drawTick(); drawMap(); const bad = T.tests.filter((t, i) => !T.res[i]); keep();
  /* поломка не может пройти сама: если игрок ничего не менял, а всё работает, виновата игра */
  if (!bad.length && !T.did && !T.L && T.mode !== 'wild' && T.task.kind === 'fault') { const a = T.mode === 'story' ? ['story', T.cl.id] : ['replay', T.cl.id, T.k, T.tp]; if (T.tp) { T.closed = 1; freeSet(T.task.id); } console.warn('fault gone', T.task.id); if (T.mode === 'story') { T.closed = 1; setC(T.cl.id, { cur: null }); } open(...a); return void setTimeout(() => say(tr('Поломка пропала без ремонта, это ошибка игры. Тикет начат заново.', 'The fault went away with no repair, which is a bug in the game. The ticket has been restarted.')), 400); }
  if (bad.length) return open_(`<h2>${bad.length === 1 ? tr('Одна проверка не прошла', 'One check failed') : tr(`Не прошло проверок: ${bad.length}`, `${bad.length} checks failed`)}</h2>${bad.some(t => !t.x) ? `<p class="dim">${tr('Должно работать, но не работает:', 'Should work, but doesn\'t:')}</p>` : ''}<ul class="ck">${bad.sort((a, b) => !!a.x - !!b.x).slice(0, 8).map((t, i, L) => failLi(t, L[i + 1])).join('')}</ul>${bad.length > 8 ? `<p class="dim sm">${tr('и ещё', 'and')} ${bad.length - 8}${tr('', ' more')}</p>` : ''}${T.tests.length > bad.length ? `<p class="dim sm">${tr('Остальное работает.', 'Everything else works.')}</p>` : ''}<button class="btn" data-act="close">${tr('Продолжить', 'Continue')}</button>`);
  if (T.mode === 'proj' && T.k === 5) return stress();
  const u = unsavedAll(); if (u.length) return open_(`<h2>${tr('Сервис работает', 'Service is up')}</h2><p>${T.mode === 'proj' ? tr(`Но на ${esc(u.join(', '))} настройки не сохранены. Отключат свет, и они пропадут. Команда: write memory.`, `But the settings on ${esc(u.join(', '))} are not saved. A power cut will wipe them. Command: write memory.`) : tr(`Но на ${esc(u.join(', '))} конфигурация не сохранена. Первое же отключение света вернёт поломку. Команда: write memory.`, `But the configuration on ${esc(u.join(', '))} isn't saved. The next power cut will bring the fault back. Command: write memory.`)}</p><div class="row"><button class="btn" data-act="close">${tr('Вернуться', 'Go back')}</button><button class="btn alt" data-act="finish">${tr('Закрыть так', 'Close anyway')}</button></div>`); finish();
}
function giftCard(cl, i) { const g = cl.tasks[i].gift, p = cdoc(cl.id).pick?.[i + 1], x = giftOf(cl, i); return `<div class="gc" id="gc">${g.pick ? `<h3>${esc(g.ask)}</h3>${picker(cl, i)}<p class="sm">${esc(p ? x.t : g.t)}</p>` : `<h3>${tr('Новое: ', 'New: ')}${esc(x.n)}</h3><p class="sm">${esc(x.t)}</p>`}</div>`; }
/* лишняя работа с проводами: сверх эталонной. Новый кабель стоит дорого, если дело было не в нём */
const refMed = () => T.list.reduce((s, f) => s + Object.values(f.fix._med || {}).reduce((q, x) => q + ['t', 'sa', 'sb', 'sw', 'db'].filter(k => k in x && (k[0] !== 's' || k === 'sw' || x[k])).length + ('x' in x || 'pr' in x ? 1 : 0), 0) + Object.values(f.fix).filter(x => isO(x) && ('cable' in x || 'loop' in x)).length, 0);
const waste = () => (T.look || 0) + Math.max(T.vain || 0, (T.meds || 0) - refMed(), 0);
/* Разбор не запускает команды и не изменяет результат задания. */
function walkthrough(pages) {
  const total = pages.length;
  return `<details class="reviewSteps"><summary>${tr('Разобрать по шагам', 'Review step by step')}</summary>${pages.map(([title, body], i) => `<section ${i ? 'hidden' : ''}><p class="sm dim">${i + 1} / ${total}</p><h3 tabindex="-1">${esc(title)}</h3>${body}<div class="row"><button class="btn alt" data-turn="-1" ${i ? '' : 'disabled'}>← ${tr('Назад', 'Back')}</button><button class="btn" data-turn="1">${i + 1 === total ? tr('Готово', 'Done') : tr('Дальше →', 'Next →')}</button></div></section>`).join('')}</details>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('.reviewSteps [data-turn]'); if (!b || b.disabled) return;
  const page = b.closest('section'), next = b.dataset.turn === '1' ? page.nextElementSibling : page.previousElementSibling;
  if (!next) { const box = page.parentElement; box.open = false; page.hidden = true; box.querySelector('section').hidden = false; box.querySelector('summary').focus(); return; }
  page.hidden = true; next.hidden = false; const h = next.querySelector('h3'); h.focus({ preventScroll: true }); h.scrollIntoView({ block: 'nearest' });
});
const reviewList = rows => '<ul>' + rows.filter(Boolean).map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>';
function reviewChanges(net) {
  const lines = Object.entries(Sim.delta(net)).map(([d, v]) => '! ' + d + '\n' + back(v));
  for (const [d, x] of Object.entries(net.d)) {
    const edits = pcDiff(x).filter(([k, v]) => k in PCF() && typeof v !== 'object');
    if (edits.length) lines.push('! ' + nameOf(d) + '\n' + edits.map(([k, v]) => PCF()[k] + ' ' + (v === '' ? tr('сброшено', 'cleared') : /^(pass|psk)$/.test(k) ? '••••' : v)).join('\n'));
  }
  return lines.join('\n');
}
function reviewQuestion(topic) {
  const groups = [
    ['ip ipv6 dhcp', 'Сравни адрес, префикс и шлюз с планом сети. Где теряется связь, внутри подсети или за её пределами?', 'Compare the address, prefix and gateway with the network plan. Does connectivity fail inside the subnet or beyond it?'],
    ['dns', 'Сравни доступ по адресу и по имени. Какой сервер ответил на nslookup и что именно он вернул?', 'Compare access by address and by name. Which server answered nslookup and what did it return?'],
    ['route ospf bgp fhrp vpn', 'Проследи путь туда и обратно. На каком узле следующий переход отличается от ожидаемого?', 'Trace both directions. Where does the next hop differ from what you expected?'],
    ['vlan trunk stp ec eth l2sec', 'Проследи одну VLAN от порта клиента до шлюза. На каком участке кадры перестают проходить?', 'Follow one VLAN from the client port to the gateway. Where do frames stop getting through?'],
    ['acl nat tcp icmp', 'Запиши источник, назначение, протокол и направление. Какой трафик должен проходить, а какой нет?', 'Identify source, destination, protocol and direction. Which traffic should pass and which should not?'],
    ['aaa ssh pw', 'Раздели доступность устройства, проверку учётной записи и права после входа. На каком этапе отказ?', 'Separate reachability, authentication and permissions after login. Which stage fails?'],
    ['wlan ap radio', 'Проверь по порядку связь точки с контроллером, подключение клиента и получение адреса. Где первый сбой?', 'Check the AP connection to the controller, client association and address assignment in order. Which fails first?']
  ];
  const ids = TH.of(RT(topic)), row = groups.find(([keys]) => keys.split(' ').some(k => ids.includes(k)));
  return row ? tr(row[1], row[2]) : tr('Какую гипотезу ты проверишь первой? Какой результат её опровергнет?', 'What would you check first? What result would rule out your explanation?');
}
function ticketReview(list, tests = [], changes = '', current = false) {
  const pages = [];
  for (const f of list) {
    const hints = f.hints || [], checks = (f.tests?.length ? f.tests : tests).map(t => t.n).filter(Boolean);
    const goal = (current && T.mode === 'wild' && f.say) || f.ticket || f.say || f.title || f.topic;
    const guide = GD[f.id], alt = guide?.not?.[0];
    const fix = current && f.fix ? fixText([f]) : '';
    pages.push([tr('Что должно работать', 'Define success'), `<p>${esc(goal)}</p><strong>${esc(hints[0] || checks[0] || f.topic)}</strong>`],
      [tr('Где искать причину', 'Narrow down the cause'), `<strong>${esc(reviewQuestion(f.topic))}</strong>${hints[1] ? '<p>' + esc(hints[1]) + '</p>' : ''}<details><summary>${tr('Сверить объяснение', 'Check your reasoning')}</summary><p>${esc(f.why)}</p></details>`],
      [tr('Один из рабочих вариантов', 'One working approach'), `<p>${esc(hints[2] || tr('Сравни изменения с исходной задачей. Другой способ тоже подходит, если выполнены все условия.', 'Compare the changes with the original request. Other solutions can meet the same requirements.'))}</p>${fix ? '<pre class="fx">' + esc(fix) + '</pre>' : ''}${alt ? '<strong>' + md(alt[0]) + '</strong><p>' + md(alt[1]) + '</p>' : ''}`],
      [tr('Как проверить результат', 'Verify the result'), `${reviewList([...new Set(checks)])}<strong>${esc(f.life || tr('Повтори исходный тест на устройстве клиента. Проверь также соседние сервисы и ограничения доступа.', 'Repeat the original test on the client device. Check adjacent services and access restrictions too.'))}</strong>`]);
  }
  if (changes) pages.push([tr('Твои изменения', 'Your changes'), `<p>${tr('Сравни с примером. Какие строки устранили причину? Что можно было оставить без изменений?', 'Compare with the example. Which lines fixed the cause? What could you have left unchanged?')}</p><pre class="fx">${esc(changes)}</pre>`]);
  return walkthrough(pages);
}
function lessonReview(L) {
  return walkthrough(L.steps.map((s, i) => [tr('Шаг ', 'Step ') + (i + 1), `<p>${md(s.do)}</p>${s.work ? '<pre class="fx">' + esc(Workshop.files[s.work][2]) + '</pre>' : s.c ? '<pre class="fx">' + esc(s.dev + '\n' + s.c) + '</pre>' : ''}${s.q ? '<p>' + esc(P(s.q[0][0])) + '</p>' : ''}<strong>${md(s.q ? s.q[0][1] : s.ok)}</strong>`]));
}

function finish() {
  if (T.closed) return; if (T.mode === 'proj') return stageDone(); if (T.L) { closeSheet(); return lesEv('check'); }
  const n = size(T.net), idle_ = waste(), max = Math.ceil(T.par * 1.5) + 2, clean = n + 3 * idle_ <= max, sv = !unsaved().length, s = T.gave ? 0 : 1 + (T.hints ? 0 : 1) + (clean && sv ? 1 : 0), lvl = T.task.lvl; T.closed = 1; clearTimeout(T.kt);
  const ahead_ = T.mode === 'replay' && T.k >= cdoc(T.cl.id).k, xp = T.gave ? 0 : T.mode === 'replay' && !(ahead_ && !freeSt(T.task.id)) ? 5 * lvl : 20 * lvl + 10 * s, prev = cdoc(T.cl.id), up = gain(xp, T.list[0].topic, !T.gave && T.hints < 3);
  bump(T.mode === 'wild' ? 1 : 0); if (T.mode === 'story') { const net = Sim.save(T.net), o = {}; { const sc = { ...prev.sc }, un = unsavedAll(), D = Sim.delta(T.net), ch = []; for (const n in T.net.d) { const x = T.net.d[n]; if (x.sc !== undefined) sc[n] = x.saved || x.sc; if (x.wifi || x.lap ? pcDiff(x).length : x.pc && JSON.stringify(x.pc) !== x.pc0) ch.push([n, ...(x.wifi || x.lap ? pcDiff(x) : Object.entries(x.pc).filter(([k, v]) => JSON.parse(x.pc0)[k] !== v))].map(q => [].concat(q).join('=')).join('|')); } for (const n in D) ch.push('! ' + n, ...back(D[n]).split('\n')); if (ch.length > 26) ch.splice(25, 1e3, '…'); if (T.rm) { T.rm = rooms(T.cl, T.net); Object.assign(o, { sc, rm: T.rm }); } Object.assign(o, { log: { ...prev.log, [T.task.id]: { d: day(), ch, un, ...(T.off ? { off: T.off, lost: T.lost } : {}) } } }); } setC(T.cl.id, { k: Math.max(prev.k, T.k + 1), st: { ...prev.st, [T.task.id]: s }, net, cur: null, ...o }); } else if (T.mode === 'replay') { if (T.tp) freeSet(T.task.id); if (ahead_) { const m = doc('free')?.m || {}; put('free', { m: { ...m, [T.task.id]: Math.max(m[T.task.id] || 0, s + 1) } }); } else if (prev.redo === T.task.id) setC(T.cl.id, { redo: null }); if (!ahead_ && s > (prev.st[T.task.id] || 0)) setC(T.cl.id, { st: { ...prev.st, [T.task.id]: s } }); }
  else { const m = me(), w = { ...m.wild }; for (const f of T.list) { const o = w[f.id]?.[0] || 0, b = s > 1 ? Math.min(4, o + 1) : 0; w[f.id] = [b, dayN() + [1, 3, 7, 16, 35][b]]; } setMe({ wild: w, calls: (m.calls || 0) + 1 }); }
  const last = T.mode === 'story' && T.k + 1 >= T.cl.tasks.length, li = (ok, t) => `<li class="${ok ? '' : 'no'}">${ic(ok ? 'star' : 'starOff')}<span>${t}</span></li>`;
  open_(`${T.mode === 'story' ? `<div class="scene${T.rm ? ' ba' : ''}">${T.rm ? sceneOf(T.cl, 'w0', T.r0, grow(T.cl, T.k)) : ''}${sceneOf(T.cl, 'w', T.rm, grow(T.cl, T.k + 1, T.k + 1))}</div>` : ''}<h2>${last ? tr('Объект сдан', 'Site is live') : T.gave ? tr('Разобрались вместе', 'Solved together') : tr('Тикет закрыт', 'Ticket closed')}</h2>${T.rm && T.task.gift ? giftCard(T.cl, T.k) : ''}${(T.mode === 'story' ? [T.task.reply] : T.mode === 'wild' ? T.list.map(f => T.cl.wild?.includes(f) && f.reply) : []).filter(Boolean).map(x => `<div class="tag rp"><p class="sm dim">${esc(T.cl.who.n)}</p><p>${esc(x)}</p></div>`).join('')}${last ? `<p>${esc(T.cl.done)}</p>` : ''}
  <ul class="score">${li(!T.gave, tr('Сервис восстановлен', 'Service restored'))}${li(!T.hints && !T.gave, T.hints ? tr('Подсказок взято: ', 'Hints used: ') + T.hints : tr('Без подсказок', 'No hints'))}${li(clean && sv && !T.gave, !sv ? tr('Конфигурация не сохранена', 'Configuration not saved') : clean ? tr('Аккуратный ремонт', 'Clean repair') : n <= max ? tr('Лишняя работа с проводами', 'Needless cable work') : tr(`Лишние правки: ${plur(n, 'строка', 'строки', 'строк')}, хватило бы ${T.par}`, `Extra changes: ${en(n, 'line')}, ${T.par} would do`))}</ul><p class="dim sm">+${xp} ${tr('опыта', 'XP')}${up ? `. ${tr('Новое звание', 'New rank')}: ${RN(rank())}` : ''}</p>
  ${ticketReview(T.list, T.tests, reviewChanges(T.net), true)}
  ${T.list.map(f => `<div class="hint"><h3>${T.task.kind === 'build' ? tr('Что здесь важно', 'What matters here') : tr('Причина', 'Cause')}</h3><p>${esc(f.why)}</p>${f.life && !GD[f.id] ? `<p class="dim" style="margin-top:8px">${esc(f.life)}</p>` : ''}</div>`).join('')}
  ${T.mode !== 'wild' && GD[T.task.id] && closed(T.task.id) ? `<button class="btn alt" data-go="d-${T.task.id}">${tr('Разбор: почему так, а не иначе', 'Breakdown: why this way and not another')}</button>` : ''}
  <details><summary>${tr('Эталонный ремонт', 'Reference fix')}</summary><pre class="fx">${esc(fixText(T.list))}</pre></details>
  ${T.mode === 'wild' ? `<div class="row"><button class="btn alt" data-act="shut">${T.tp ? tr('К теме', 'To the topic') : tr('Сдать смену', 'End shift')}</button><button class="btn" data-act="${T.tp ? 'tcall:' + T.tp : 'wild'}">${tr('Следующий звонок', 'Next call')}</button></div>` : `<div class="row"><button class="btn alt" data-act="shut">${T.tp ? tr('К теме', 'To the topic') : tr('К объекту', 'To the site')}</button>${T.tp ? nextIn(T.tp, T.task.id) : ''}${T.mode === 'story' && !last ? `<button class="btn" data-act="story:${T.cl.id}">${tr('Следующий тикет', 'Next ticket')}</button>` : ''}</div>`}`);
}
/* режим IPv6 в адаптере: заданный адрес это уже «вручную» */
const v6of = p => p.v6 === 'off' ? 'off' : p.v6 === 'manual' || p.ip6 ? 'manual' : 'auto';
const PCF = () => ({ v6: 'IPv6', ip6: 'IPv6', gw6: tr('шлюз IPv6', 'IPv6 gateway'), dns6: 'DNS IPv6', ip: 'IP', len: tr('маска /', 'mask /'), gw: tr('шлюз', 'gateway'), dns: 'DNS', dhcp: 'DHCP', mac: 'MAC', ssid: 'Wi-Fi', psk: tr('пароль Wi-Fi', 'Wi-Fi password'), user: tr('имя', 'user name'), pass: tr('пароль', 'password'), off: tr('Wi-Fi выключен', 'Wi-Fi off'), prim: 'primary controller', mode: tr('режим', 'mode'), ch24: tr('канал 2,4 ГГц', '2.4 GHz channel'), ch5: tr('канал 5 ГГц', '5 GHz channel'), pw24: tr('мощность 2,4 ГГц', '2.4 GHz power'), pw5: tr('мощность 5 ГГц', '5 GHz power'), off24: tr('2,4 ГГц выключен', '2.4 GHz off'), off5: tr('5 ГГц выключен', '5 GHz off') });
/* как это вводят: настройка между configure terminal и end, а команды с do в конце или в начале уже без него */
const asTyped = x => { const L = x.split('\n'), A = [], Z = [], d = /^ *do /; while (L.length && d.test(L[0])) A.push(L.shift().replace(d, '')); while (L.length && d.test(L[L.length - 1])) Z.unshift(L.pop().replace(d, '')); return [...A, ...(L.length ? ['configure terminal', ...L, 'end'] : []), ...Z].join('\n'); };
const fixText = L => L.map(f => [...Object.entries(f.fix._med || {}).map(([k, x]) => medText(k, x)), Object.entries(f.fix).filter(([d]) => d[0] !== '_').map(([d, x]) => `! ${T ? nameOf(d) : d}\n` + (typeof x === 'string' ? asTyped(x) : 'cable' in x || 'loop' in x ? tr('Попросить проверить провода на месте (кнопка «Провода»)', 'Ask someone on site to check the wires (Wires button)') : Object.keys(x).join() === 'cache' ? ({ mac: 'sudo dscacheutil -flushcache', linux: 'sudo resolvectl flush-caches' }[T && osOf(d)] || 'ipconfig /flushdns') : (T?.net.d[d]?.lap ? tr('Точка: ', 'AP: ') : T?.net.d[d]?.wifi && ['ssid', 'psk', 'user', 'off'].some(k => k in x) ? 'Wi-Fi: ' : tr('Адаптер: ', 'Adapter: ')) + Object.entries(x).filter(([k, v]) => v !== '' && v !== null && k !== 'cache').map(([k, v]) => k === 'v6' ? 'IPv6 ' + ({ auto: tr('сам', 'automatic'), off: tr('выключен', 'off') }[v] || tr('вручную', 'manual')) : `${PCF()[k] || k} ${v}`).join(', '))).join('\n')].filter(Boolean).join('\n')).join('\n');

/* ---- меню Wi-Fi на компьютере клиента, как в системе: список сетей, пароль, что получилось. Пароли, которые подошли, компьютер помнит до конца тикета ---- */
const bars = n => `<span class="brs" aria-hidden="true">${[1, 2, 3, 4].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
const wfSec = (d, s) => { const n = T.net; return n.air && n.airScan(n.placeOf(d)).find(o => o.w.ssid === s)?.w.sec || ''; }, wfMem = d => (T.wk ||= {})[d] ||= {};
const WST = () => ({ ok: tr('Подключено', 'Connected'), slow: tr('Подключено, но медленно: сигнал слабый или в эфире тесно', 'Connected but slow: a weak signal or a crowded channel'), noip: tr('Подключено, без доступа в интернет: адрес не получен', 'Connected, no internet: no address received'), badpass: tr('Не удалось подключиться: пароль не подошёл', 'Can\'t connect: the password is wrong'), auth: tr('Не удалось подключиться: вход не подтверждён', 'Can\'t connect: the sign-in was not accepted'), sec: tr('Не удалось подключиться: сеть требует другой вид защиты или входа', 'Can\'t connect: the network needs a different security or sign-in type'), nonet: tr('Сеть не найдена', 'Network not found'), weak: tr('Сигнал слишком слабый, подключиться не выходит', 'The signal is too weak to connect'), off: tr('Не подключено', 'Not connected') });
function wifiSheet() {
  const d = T.dev, x = T.net.d[d], w = T.net.wifi(d), p = x.pc, on = !p.off, up = !!T.net.air?.[d]?.ok, pl = T.net.rfs?.places[w.place]?.n; if (up) wfMem(d)[p.ssid] = { psk: p.psk, user: p.user, pass: p.pass };
  open_(`<h2>Wi-Fi: ${esc(x.label)}</h2><label class="sw"><input type="checkbox" id="w-on" ${on ? 'checked' : ''}>${tr('Wi-Fi включён', 'Wi-Fi on')}</label>${on ? `${p.ssid ? `<div class="wfn ${up ? 'ok' : 'bad'}" role="status"><b>${esc(p.ssid)}</b><span>${esc(WST()[w.st] || WST().off)}</span>${w.ip ? `<span class="sm dim">${esc(w.ip)}</span>` : ''}</div>` : ''}${pl ? `<p class="sm dim">${tr('Место: ', 'Place: ')}${esc(pl)}</p>` : ''}<div class="wfl">${w.nets.map(s => `<button data-act="wfpick" data-v="${esc(s.ssid)}" ${up && s.ssid === p.ssid ? 'aria-current="true"' : ''} aria-label="${esc(s.ssid + ', ' + tr('сигнал', 'signal') + ' ' + s.bars + tr(' из 4', ' of 4') + (s.lock ? tr(', с паролем', ', secured') : tr(', открытая', ', open')))}">${bars(s.bars)}<b>${esc(s.ssid)}</b>${s.lock ? ic('lock') : `<span class="sm dim">${tr('открытая', 'open')}</span>`}</button>`).join('') || `<p class="dim">${tr('Сетей рядом не слышно.', 'No networks in range.')}</p>`}<button data-act="wfpick" data-v="">${tr('Другая сеть…', 'Other network…')}</button></div>` : ''}<button class="btn" data-act="close">${tr('Готово', 'Done')}</button>`);
  $('#w-on').onchange = e => wifiSet({ off: e.target.checked ? undefined : 1 });
}
function wifiSet(o) { const x = T.net.d[T.dev]; x.pc = { ...x.pc, ...o }; for (const k in o) if (o[k] === undefined) delete x.pc[k]; T.did = 1; T.net.touch(); T.net.S; const w = T.net.wifi(T.dev); log('sys', 'Wi-Fi' + (x.pc.ssid && !x.pc.off ? ` ${x.pc.ssid}: ` + (WST()[w.st] || '') : ': ' + (x.pc.off ? tr('выключен', 'off') : WST().off)) + '.'); drawMap(); line(); keep(); wifiSheet(); }
/* сеть из списка: знакомая подключается сразу, у новой спрашиваем пароль, а у рабочей с 802.1X имя и пароль */
function wifiPick(s, ask) {
  const d = T.dev, m = wfMem(d)[s], sec = wfSec(d, s), lock = !s || T.net.wifi(d).nets.find(q => q.ssid === s)?.lock, ent = /dot1x/.test(sec) && !/psk|sae/.test(sec), go = (s, c) => wifiSet({ off: undefined, ssid: s, psk: undefined, user: undefined, pass: undefined, ...c });
  if (T.net.air?.[d]?.ok && T.net.d[d].pc.ssid === s && !ask) return open_(`<h2>${esc(s)}</h2><p>${esc(WST()[T.net.wifi(d).st])}</p><div class="row"><button class="btn alt" data-act="wifi">${tr('Назад', 'Back')}</button><button class="btn" data-act="wfoff">${tr('Отключиться', 'Disconnect')}</button></div>`);
  if (s && !lock) return go(s, {}); if (s && m && !ask) { go(s, m); if (!T.net.air?.[d]?.ok) wifiPick(s, 1); return; }
  const f = (id, l, a = '') => `<label>${l}<input id="${id}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="63" ${a}></label>`;
  open_(`<h2>${s ? esc(s) : tr('Другая сеть', 'Other network')}</h2><form class="term">${s ? '' : f('w-s', tr('Имя сети', 'Network name'))}${ent || !s ? f('w-u', s ? tr('Имя пользователя', 'User name') : tr('Имя пользователя (если нужно)', 'User name (if needed)')) : ''}${f('w-p', tr('Пароль', 'Password'), 'type="text"')}<p id="w-er" style="color:#ff9d85" role="alert"></p><div class="row"><button type="button" class="btn alt" data-act="wifi">${tr('Назад', 'Back')}</button><button class="btn">${tr('Подключиться', 'Connect')}</button></div></form>`);
  $('#sheet input').focus({ preventScroll: true }); $('#sheet form').onsubmit = e => { e.preventDefault(); const n = s || $('#w-s').value.trim(), u = $('#w-u')?.value.trim(), q = $('#w-p').value, er = t => { $('#w-er').textContent = t; }; if (!n) return er(tr('Введи имя сети.', 'Enter the network name.')); if (ent && !u) return er(tr('Введи имя пользователя.', 'Enter the user name.')); if (s && !ent && q.length < 8) return er(tr('Пароль Wi-Fi не короче 8 знаков.', 'A Wi-Fi password has at least 8 characters.')); go(n, u ? { user: u, pass: q } : q ? { psk: q } : {}); };
}

/* ---- провода коммутатора и роутера: то, что видит человек на месте, и работа руками. Причину здесь не называем, её показывают команды ---- */
const CAB = () => ({ cat: tr('Медь', 'Copper'), mm: tr('Многомод', 'Multimode'), sm: tr('Одномод', 'Single-mode') }), MOD = { SX: '1000BASE-SX, 850 nm', LX: '1000BASE-LX, 1310 nm', T: '1000BASE-T, RJ-45' };
const endOf = (l, s) => s === 'sa' ? [l.a, l.i] : [l.b, l.j], endTx = (l, s) => { const [d, i] = endOf(l, s); return nameOf(d) + (T.net.d[d].pc ? '' : ' ' + Sim.shIf(i)); };
const seen_ = l => T.seen?.[l.a + '|' + l.i], lamp = l => T.net.phy(l.a, l.i).up && T.net.up(l.a, l.i) ? tr('огонёк линка горит', 'link light is on') : tr('огонёк линка не горит', 'link light is off');
/* без осмотра: только тип кабеля и огонёк */
const glance = l => { const t = l.m?.t; return (t === 'mm' ? tr('Оптика в бирюзовой оболочке', 'Fiber in an aqua jacket') : t === 'sm' ? tr('Оптика в жёлтой оболочке', 'Fiber in a yellow jacket') : tr('Медный кабель', 'Copper cable')) + ', ' + lamp(l) + '.'; };
function eye(l) {
  if (!seen_(l)) return [glance(l)]; const m = l.m || {}, f = /m$/.test(m.t), len = m.m ? tr(`, по меткам на оболочке ${m.m} м`, `, ${m.m} m by the marks on the jacket`) : '';
  return [m.t === 'mm' ? tr('Оптика в бирюзовой оболочке, надпись OM3 50/125', 'Fiber in an aqua jacket marked OM3 50/125') + len : m.t === 'sm' ? tr('Оптика в жёлтой оболочке, надпись OS2 9/125', 'Fiber in a yellow jacket marked OS2 9/125') + len : tr('Медный кабель, вилки RJ-45', 'Copper cable, RJ-45 plugs') + len,
    f ? tr(`Волокно A: ${endTx(l, 'sa')} гнездо TX, ${endTx(l, 'sb')} гнездо ${m.sw ? 'TX' : 'RX'}`, `Strand A: ${endTx(l, 'sa')} TX socket, ${endTx(l, 'sb')} ${m.sw ? 'TX' : 'RX'} socket`) : m.x ? tr('Первая жила в вилках: с одной стороны бело-оранжевая, с другой бело-зелёная', 'First wire in the plugs: white-orange at one end, white-green at the other') : tr('Первая жила в обеих вилках бело-оранжевая', 'First wire in both plugs is white-orange'),
    ...['sa', 'sb'].filter(s => m[s] || f).map(s => endTx(l, s) + ': ' + (m[s] ? tr('модуль ', 'module ') + MOD[m[s]] : tr('слот пустой', 'empty slot'))), lamp(l)].map(x => x[0].toUpperCase() + x.slice(1) + '.');
}
const lines = () => T.net.lines.map((l, i) => [l, i]).filter(([l]) => l.a === T.dev || l.b === T.dev);
const lineOk = l => { const q = T.net.phy(l.a, l.i); return q.up && !q.crc && !l.m?.pr && !T.net.d[l.a].pc?.cable && !T.net.d[l.b].pc?.cable; };
function lineSheet(k, done) {
  const l = T.net.lines[k], m = l.m || {}, f = /m$/.test(m.t), pc = T.net.d[l.a].pc || T.net.d[l.b].pc, own = [l.a, l.b].every(d => !T.net.d[d].lock), b = (a, t, on) => `<button data-act="linedo:${k}:${a}" ${on === undefined ? '' : `aria-pressed="${on}"`}>${t}</button>`, sec = (t, x) => `<div><p class="sm dim">${t}</p><div class="seg">${x}</div></div>`;
  open_(`<h2>${esc(endTx(l, l.a === T.dev ? 'sa' : 'sb'))}</h2><p class="dim">${tr('Другой конец: ', 'Other end: ')}${esc(endTx(l, l.a === T.dev ? 'sb' : 'sa'))}</p>${done ? `<p class="hint" role="status">${esc(done)}</p>` : ''}<ul class="eye">${eye(l).map(x => `<li>${esc(x)}</li>`).join('')}</ul>${seen_(l) ? '' : `<button class="btn alt" data-act="lookat:${k}">${tr('Осмотреть', 'Inspect')}</button><p class="sm dim">${tr('Человек на месте прочитает надписи на кабеле и модулях и скажет длину. Осматривать здоровую линию лишнее, это снижает оценку.', 'Someone on site reads the markings on the cable and modules and tells you the length. Inspecting a healthy line is needless and lowers your score.')}</p>`}
  ${f ? sec(tr('Оптический патч-корд', 'Fiber patch cord'), b('sw', tr('Поменять TX и RX', 'Swap TX and RX')) + b('db', tr('Почистить и переложить', 'Clean and re-route'))) : sec(tr('Поставить новый патч-корд', 'Fit a new patch cord'), b('x:0', tr('Прямой', 'Straight')) + b('x:1', tr('Кроссовый', 'Crossover')))}
  ${pc || !f && !m.sa && !m.sb ? '' : ['sa', 'sb'].filter(s => !T.net.d[endOf(l, s)[0]].lock).map(s => sec(tr('Модуль в ', 'Module in ') + esc(endTx(l, s)), ['SX', 'LX', ...(f ? [] : ['T'])].map(x => b(s + ':' + x, x, seen_(l) ? m[s] === x : undefined)).join(''))).join('')}
  ${own ? sec(tr('Проложить новый кабель', 'Run a new cable'), Object.entries(CAB()).filter(([t]) => !pc || t === 'cat').map(([t, n]) => b('t:' + t, n)).join('')) : ''}
  <p class="sm dim">${tr('Каждое лишнее действие снижает оценку за аккуратность.', 'Every needless action lowers your tidiness score.')}</p><div class="row"><button class="btn alt" data-act="lines">${tr('Все линии', 'All lines')}</button><button class="btn" data-act="close">${tr('Готово', 'Done')}</button></div>`);
}
/* работа по линии. Зря: линия и так была здорова или ничего не изменилось */
function lineDo(k, a, v) {
  const n = T.net, l = n.lines[k], c = cli(), was = lineOk(l), key = () => JSON.stringify(Object.entries(l.m || {}).filter(e => e[1] !== 'cat').sort()), k0 = key(), m0 = l.m, S0 = c.pc ? null : c.snap(); let hit = 0;
  if (a === 'x') { n.setMed(l, { x: +v, pr: 0 }); for (const d of [l.a, l.b]) if (n.d[d].pc?.cable) { delete n.d[d].pc.cable; hit = 1; } }
  else if (a === 'sw') n.setMed(l, { sw: l.m.sw ? 0 : 1 }); else if (a === 'db') n.setMed(l, { db: 0 }); else if (a === 't') { const f = /m$/.test(l.m?.t); n.setMed(l, { t: v, x: 0, pr: 0, sw: 0, db: 0, ...(f && v !== 'cat' ? {} : { sa: 0, sb: 0 }) }); for (const d of [l.a, l.b]) if (n.d[d].pc?.cable) { delete n.d[d].pc.cable; hit = 1; } } else n.setMed(l, { [a]: v });
  if (key() === k0) l.m = m0; else hit = 1; if (hit) T.did = 1; if (was || !hit) T.vain = (T.vain || 0) + 1; T.meds = (T.meds || 0) + (a === 't' && !T.list.some(f => Object.values(f.fix._med || {}).some(x => x.t)) ? 3 : 1); n.touch(); n.S;
  const t = { x: v === '1' ? tr('Стоит новый кроссовый патч-корд.', 'A new crossover patch cord is in.') : tr('Стоит новый прямой патч-корд.', 'A new straight patch cord is in.'), sw: tr('Волокна TX и RX поменяли местами на одном конце.', 'TX and RX strands are swapped at one end.'), db: tr('Разъёмы протёрли, патч-корд переложили без изгибов.', 'The connectors are clean and the patch cord runs without bends.'), t: tr('Проложен новый кабель: ', 'New cable is in: ') + CAB()[v]?.toLowerCase() + '.' }[a] || tr('Модуль ', 'Module ') + v + tr(' стоит в ', ' is in ') + endTx(l, a) + '.';
  log('sys', endTx(l, 'sa') + ', ' + endTx(l, 'sb') + '. ' + t); const o = S0 && c.diff(S0); if (o) log('', o); line(); drawMap(); keep(); lineSheet(k, t);
}
/* эталонный ремонт линии словами */
function medText(k, x) {
  const l = T.net.lineOf(k); if (!l) return ''; const o = [...(x.t ? [tr('новый кабель: ', 'new cable: ') + CAB()[x.t].toLowerCase()] : []), ...['sa', 'sb'].filter(s => x[s]).map(s => tr('модуль ', 'module ') + x[s] + tr(' в ', ' in ') + endTx(l, s)), ...('x' in x || 'pr' in x ? [x.x ? tr('новый кроссовый патч-корд', 'new crossover patch cord') : tr('новый прямой патч-корд', 'new straight patch cord')] : []), ...('sw' in x ? [tr('поменять TX и RX на одном конце', 'swap TX and RX at one end')] : []), ...('db' in x ? [tr('почистить и переложить оптику', 'clean and re-route the fiber')] : [])];
  return `! ${tr('Провода', 'Wires')}, ${endTx(l, 'sa')}, ${endTx(l, 'sb')}\n` + o.join('\n');
}

const ACT = {
  home: () => go('clients'), learn: () => go('learn'), site: id => go('c-' + id), story: id => open('story', id), replay: (id, i) => open('replay', id, i), free: (id, i, tp) => open('replay', id, i, tp), tcall: tp => open('wild', 0, tp), themes: () => { THB = view === 'topics' ? THB : view; go('topics'); }, theme: id => { TB = view; go('t-' + id); }, thback: () => go(view === 'topics' ? THB : TB), wild: () => open('wild'), dcall: () => open('wild', 1), dcalc: () => { const g = dayG(); window.CALC.go('', { g, n: left(3) || 10 }); }, dayfold: () => { const v = dayDoc(); put('day', { ...v, fold: { v: v.fold?.v ? 0 : 1, t: Date.now() } }); const y = app.scrollTop; drawHome(); app.scrollTop = y; $('.tdh').focus({ preventScroll: true }); }, exam: id => { setExam({ id }); redo(); }, lk: k => { T.lk = T.lk === k ? '' : k; drawMap(); }, tab, close: closeSheet, check, finish,
  dchips: () => { setMe({ dchips: me().dchips ? 0 : 1 }); line(); grab(); }, kb: () => kbUi(!T.noKb), kbon: () => T.noKb && kbUi(0),
  leave: () => { keep(); go(T.tp ? 't-' + T.tp : T.L ? 'l-' + T.L.id : T.mode === 'wild' ? T.dy ? 'clients' : 'shift' : T.mode === 'proj' ? 'p-kettle2' : 'c-' + T.cl.id); }, shut: () => go(T.tp ? 't-' + T.tp : T.mode === 'proj' ? 'p-kettle2' : T.mode === 'wild' ? T.dy ? 'clients' : 'shift' : 'c-' + T.cl.id),
  exp: expSheet, expcp: expCopy, expdl: expSave,
  hint: () => { T.hints++; drawTick(); keep(); $('.tick .row').scrollIntoView({ block: 'end' }); },
  solve: () => T.gave ? ACT.gave() : open_(`<h2>${tr('Показать решение?', 'Show the solution?')}</h2><p>${T.mode === 'proj' ? tr('За этот этап не будет опыта. Дальше пройти можно.', 'This stage will give no XP. You can still move on.') : tr('Тикет закроется без звёзд, но дальше пройти можно.', 'The ticket will close with no stars, but you can still move on.')}</p><div class="row"><button class="btn alt" data-act="close">${tr('Подумаю ещё', 'Keep thinking')}</button><button class="btn" data-act="gave">${tr('Показать', 'Show it')}</button></div>`),
  gave: () => { if (T.mode === 'proj') return solveP(); T.gave = 1; keep(); open_(`<h2>${tr('Эталонный ремонт', 'Reference fix')}</h2><p class="dim">${tr('Лучше ввести команды самостоятельно: так запомнится.', 'Type the commands yourself, they stick better that way.')}</p><pre class="fx">${esc(fixText(T.list))}</pre><button class="btn" data-act="close">${tr('Введу руками', 'I\'ll type it in')}</button>`); },
  again: () => open_(`<h2>${tr('Вернуть сеть к началу?', 'Reset the network?')}</h2><p>${tr('Все правки в этом тикете пропадут. Взятые подсказки останутся.', 'All your changes in this ticket will be lost. Hints you used still count.')}</p><div class="row"><button class="btn alt" data-act="close">${tr('Оставить', 'Keep')}</button><button class="btn" data-act="wipe">${tr('Вернуть', 'Reset')}</button></div>${(T.mode === 'story' || T.mode === 'proj') && cdoc(T.cl.id).old ? `<button class="btn alt" data-act="oldv">${tr('Открыть отложенную версию', 'Open the version set aside')}, ${clock(cdoc(T.cl.id).old.t)}</button>` : ''}`),
  oldv: () => { keep(); swap(T.cl.id, 'old'); }, alt: (id, n) => { if (+n) return swap(id, 'alt'); const d = cdoc(id); put('c_' + id, { ...d, alt: undefined, old: d.alt }); closeSheet(); },
  wipe: () => { if (T.mode === 'proj') { const d = PD(); T.closed = 1; setP({ net: d.net0 || null, sc: d.sc0 || {} }); return open('proj'); } const { mode, cl, k, hints, tries, gave } = T, L = T.list, task = T.task, hl = T.hintsList, d = cdoc(cl.id), look = waste(), seen = T.seen; closeSheet(); let t; if (mode === 'wild') { const n = ref(cl, k, 1); for (const f of L) Sim.fault(n, f.apply); Sim.mark(n); t = { ...T, net: n }; } else { if (mode === 'story') setC(cl.id, { cur: null }); if (T.tp) freeSet(task.id); t = { ...T, ...START[mode](cl.id, k, T.tp) }; } void d; T = { ...t, task: mode === 'story' ? t.task : task, list: mode === 'story' ? t.list : L, hints, tries, gave, look, seen, vain: 0, meds: 0, hintsList: hl, cli: {}, logs: {}, line: '', car: 0, res: {}, hi: 0, sh: 0, noKb: 0 }; keep(); drawTicket(); },
  dev: d => { closeSheet(); const x = T.net.d[d]; if (x.lock) return say(x.dumb || T.net.b.dev[d].dumb ? tr('Неуправляемый коммутатор: ни консоли, ни настроек. Заменить его можно в монтаже.', 'An unmanaged switch: no console and no settings. You can replace it in Cabling.') : x.label + tr(': чужое оборудование, доступа нет. Проверить его можно только снаружи: ping, traceroute.', ": not our equipment, so there's no access. You can only test it from outside: ping, traceroute.")); T.dev = d; setLine(''); T.hi = 0; tab('con'); drawCon(); lesEv('dev:' + d); },
  cap: () => { CP.open(T.dev); }, wlc: d => { closeSheet(); if (typeof d === 'string' && d !== T.dev) { T.dev = d; setLine(''); drawCon(); } WL.open(T.dev); }, wifi: wifiSheet, wfpick: b => wifiPick(b.dataset.v), wfoff: () => wifiSet({ off: 1 }),
  /* то, чего из консоли не видно: просим человека на месте посмотреть кабель и под стол. Зря гонять людей стоит аккуратности ремонта */
  neg: () => {}, ndone: d => { const v = $('#n-v').value; if (!noteOk(v)) return; note(d, v); closeSheet(); drawMap(); },
  wires: () => open_(`<h2>${tr('Провода', 'Wires')}: ${esc(nameOf(T.dev))}</h2><p>${tr('Попросить человека на месте проверить кабель, розетку и всё, что подключено рядом? Если ты уже знаешь, что причина там, это быстрый ремонт. Вызов наугад снизит оценку за аккуратность.', 'Ask someone on site to check the cable, the socket and whatever is plugged in nearby? If you already know the cause is there, this is a quick repair. A blind guess lowers your tidiness score.')}</p><div class="row"><button class="btn alt" data-act="close">${tr('Пока нет', 'Not yet')}</button><button class="btn" data-act="wiresgo">${tr('Попросить', 'Ask')}</button></div>`),
  lines: () => { const L = lines(); open_(`<h2>${tr('Провода', 'Wires')}: ${esc(nameOf(T.dev))}</h2><p class="dim">${L.length ? tr('Что видно на месте. Выбери линию, чтобы что-то в ней поменять.', 'What someone on site can see. Pick a line to change something on it.') : tr('В это устройство не воткнуто ни одного кабеля.', 'Nothing is plugged into this device.')}</p><div class="opt lns">${L.map(([l, i]) => { const s = l.a === T.dev ? 'sa' : 'sb'; return `<button data-act="line:${i}"><b>${esc(endTx(l, s))}, ${tr('дальше', 'to')} ${esc(endTx(l, s === 'sa' ? 'sb' : 'sa'))}</b><span class="sm dim">${esc(seen_(l) ? eye(l)[0] : glance(l))}</span></button>`; }).join('')}</div><button class="btn" data-act="close">${tr('Готово', 'Done')}</button>`); }, line: k => lineSheet(+k), linedo: (k, a, v) => lineDo(+k, a, v), lookat: k => { const l = T.net.lines[k]; if (lineOk(l)) T.look = (T.look || 0) + 1; T.seen = { ...T.seen, [l.a + '|' + l.i]: 1 }; keep(); lineSheet(+k); },
  wiresgo: () => { const p = T.net.d[T.dev].pc, ln = T.net.lineOf(T.dev + '|'), w = ln?.m?.pr, a = p.cable || w, b = p.loop; delete p.cable; if (w) T.net.setMed(ln, { pr: 0 }); if (b) delete p.loop; T.meds = (T.meds || 0) + 1; if (a || b) T.did = 1; else T.vain = (T.vain || 0) + 1; T.net.touch(); T.net.S; closeSheet(); log('sys', b ? tr('Под столом нашёлся маленький коммутатор, один провод воткнут в него обоими концами. Лишний провод вынули.', 'There was a small switch under the desk with one cable plugged into it at both ends. The extra cable is out.') : w ? tr('В вилке патч-корда обжаты только две пары из четырёх. Поставили новый.', 'Only two of the four pairs are crimped in the patch cord plug. A new one is in.') : a ? tr('Провод передавлен, изоляция лопнула. Поставили новый патч-корд.', 'The cable was crushed and its jacket had split. A new patch cord is in.') : tr('Проверили: провод целый, воткнут до щелчка, лишнего рядом нет.', 'Checked: the cable is fine, clicked in all the way, nothing extra nearby.')); line(); keep(); lesState(); },
  adapter: () => { const p = T.net.d[T.dev].pc, six = !T.net.d[T.dev].phone && (p.v6 || p.ip6 || uses6()) && v6of(p); open_(`<h2>${tr('Адаптер', 'Adapter')}: ${esc(T.net.d[T.dev].label)}</h2><label class="sw"><input type="checkbox" id="a-dhcp" ${p.dhcp ? 'checked' : ''}>${tr('Получать адрес по DHCP', 'Get an address from DHCP')}</label><div id="a-st" class="term" ${p.dhcp ? 'hidden' : ''}>${[['ip', tr('IP-адрес', 'IP address'), p.ip], ['mask', tr('Маска', 'Subnet mask'), p.len ? Sim.l2m(p.len) : ''], ['gw', tr('Шлюз', 'Default gateway'), p.gw], ['dns', 'DNS', p.dns]].map(f => `<label>${f[1]}<input id="a-${f[0]}" inputmode="decimal" autocomplete="off" value="${esc(f[2] || '')}"></label>`).join('')}</div>${six ? `<h3 class="v6h">IPv6</h3><div class="seg" id="a-v6">${[['auto', tr('Сам', 'Automatic')], ['manual', tr('Вручную', 'Manual')], ['off', tr('Выключен', 'Off')]].map(([k, n]) => `<button type="button" data-v="${k}" aria-pressed="${k === six}">${n}</button>`).join('')}</div><p class="sm dim" id="a-6h"></p><div id="a-6" class="term">${[['ip6', tr('Адрес и длина', 'Address and length'), p.ip6, '2001:db8:10::10/64'], ['gw6', tr('Шлюз', 'Default gateway'), p.gw6, 'fe80::1'], ['dns6', 'DNS', p.dns6, '2001:db8:99::53']].map(f => `<label>${f[1]}<input id="a-${f[0]}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="43" placeholder="${f[3]}" value="${esc(f[2] || '')}"></label>`).join('')}</div>` : ''}<p id="a-er" style="color:#ff9d85" role="alert"></p><div class="row"><button class="btn alt" data-act="close">${tr('Отмена', 'Cancel')}</button><button class="btn" data-act="apply">${tr('Применить', 'Apply')}</button></div>`); $('#a-dhcp').onchange = e => { $('#a-st').hidden = e.target.checked; $('#a-st').style.display = e.target.checked ? 'none' : ''; }; if (p.dhcp) $('#a-st').style.display = 'none'; if (six) { const set = k => { for (const b of $('#a-v6').children) b.setAttribute('aria-pressed', b.dataset.v === k); $('#a-6').style.display = k === 'manual' ? '' : 'none'; $('#a-6h').textContent = { auto: tr('Шлюз приходит в объявлениях роутера (RA), адрес компьютер собирает сам или берёт по DHCPv6.', 'The gateway comes in the router\'s RAs. The computer builds its own address or gets it from DHCPv6.'), manual: tr('Объявления роутера компьютер слушать не будет.', 'The computer will ignore the router\'s RAs.'), off: tr('Останется только IPv4.', 'Only IPv4 stays.') }[k]; }; set(six); $('#a-v6').onclick = e => e.target.dataset.v && set(e.target.dataset.v); } },
  apply: () => { const p = T.net.d[T.dev].pc, z = $('#a-v6 [aria-pressed=true]')?.dataset.v, w = k => z === 'manual' ? $('#a-' + k).value.trim().replace(/%.*/, '').toLowerCase() : '', N6 = { ip6: w('ip6'), gw6: w('gw6'), dns6: w('dns6') };
    if (z === 'manual') { const e = !Sim.pfx6(N6.ip6) && (N6.ip6 || p.v6 !== 'manual') ? tr('Проверь адрес IPv6: нужна и длина, например 2001:db8:10::10/64.', 'Check the IPv6 address: it needs a length too, like 2001:db8:10::10/64.') : N6.gw6 && !Sim.isIp6(N6.gw6) ? tr('Проверь шлюз IPv6. Длину /64 у шлюза не пишут.', 'Check the IPv6 gateway. A gateway has no /64.') : N6.dns6 && !Sim.isIp6(N6.dns6) ? tr('Проверь DNS IPv6.', 'Check the IPv6 DNS.') : ''; if (e) return void ($('#a-er').textContent = e); }
    T.did = 1; const v = k => $('#a-' + k).value.trim().replace(/,/g, '.'); if ($('#a-dhcp').checked) { p.dhcp = 1; delete p.con; delete p.dn; } else { const ip = v('ip'), len = Sim.m2l(v('mask')), gw = v('gw'), dns = v('dns'), none = z && !ip && !p.ip && !v('mask') && !gw, er = none ? '' : !Sim.interfaceIp(ip) ? tr('Проверь IP-адрес.', 'Check the IP address.') : len < 1 || len > 30 ? tr('Такой маски не бывает.', 'That mask isn\'t valid.') : gw && !Sim.interfaceIp(gw) ? tr('Проверь адрес шлюза.', 'Check the gateway address.') : dns && !Sim.isIp(dns) ? tr('Проверь адрес DNS.', 'Check the DNS address.') : ''; if (er) return void ($('#a-er').textContent = er); for (const k of ['dhcp', 'con', 'dn']) delete p[k]; if (!none) Object.assign(p, { ip, len, gw, dns }); } if (z && (z !== v6of(p) || z === 'manual' && ['ip6', 'gw6', 'dns6'].some(k => N6[k] !== (p[k] || '')))) Object.assign(p, { v6: z, ...N6 }); T.net.touch(); T.net.S; closeSheet(); log('sys', tr('Настройки адаптера применены.', 'Adapter settings applied.')); line(); keep(); lesState(); },
  site2: () => go('p-kettle2'), p2: () => { closeSheet(); view === 'p-kettle2' ? drawProj() : go('p-kettle2'); }, proj: () => PD().k ? open('proj') : go('b-kettle2'), pstage: () => setTimeout(() => PD().k > 5 ? go('p-kettle2') : open('proj'), 0), slot: devSheet, buy, sell, blank, inj, pt: ptSheet, pto: (n, pp, m) => ptSheet(n, pp, m), wire, cutw, ready: gearCheck, gearok: gearDone, again2, reset2, cp: b => copy(b.dataset.v),
  gift: (id, i, v) => { const c = CL.find(x => x.id === id), d = cdoc(id); setC(id, { pick: { ...d.pick, [+i + 1]: v } }); if ($('#gc')) { $('#gc').outerHTML = giftCard(c, +i); const w = $('.sh .scene'); w.className = 'scene'; w.innerHTML = sceneOf(c, 'w', T.rm); $('.sh').scrollTop = 0; } else { const y = app.scrollTop; drawClient(c); app.scrollTop = y; } $(`[data-act="gift:${id}:${i}:${v}"]`)?.focus({ preventScroll: true }); },
  noip: () => { setMe({ noip: me().noip ? 0 : 1 }); T.mn = 0; drawMap(); }, fold: (d, v) => { const f = T.fold; if (f[d] === 0 && +v) delete f[d]; else f[d] = +v; for (const x in f) if (x !== d && (f[x] === 1 || f[x] === 2)) delete f[x]; drawMap(); if (+v && !f[d] && $(`#map [data-act="fold:${d}:1"]`)) { f[d] = 1; drawMap(); } }, mapn: () => { T.mn = !T.mn; drawMap(); }, mapp: () => { T.pl = !T.pl; T.pa = ''; drawMap(); $('#map [data-act=mapp]').focus({ preventScroll: true }); }, ...PL.act, node: d => T.mn ? noteSheet(d) : T.net.d[d].wlc ? open_(`<h2>${esc(d)}</h2><p class="dim">${esc(T.net.d[d].label)}</p><div class="row"><button class="btn alt" data-act="dev:${d}">${tr('Консоль', 'Console')}</button><button class="btn" data-act="wlc:${d}">Web UI</button></div>`) : ACT.dev(d),
  nadd: (d, b) => { note(d, b.dataset.v); drawMap(); noteSheet(d); }, ndel: (d, i) => { setNotes(d, notes()[d].filter((_, k) => k !== +i)); drawMap(); noteSheet(d); }, ncopy: (d, i) => copy(ipOnly(notes()[d][i])),
  ipin: b => { const s = ipOnly(b.dataset.v), [l, r] = cut(); setLine(l + (l && !/\s$/.test(l) ? ' ' : '') + s + r, r.length); closeSheet(); line(); }, ipcp: b => { copy(ipOnly(b.dataset.v)); closeSheet(); }, ipto: (d, b) => { note(d, b.dataset.v); closeSheet(); flash(tr('Записано на схему: ', 'Written on the map: ') + nameOf(d)); line(); },
  any: () => { setMe({ any: me().any ? 0 : 1 }); drawShift(); }, lvl: n => { setMe({ lvl: +n }); drawShift(); }, two: () => { setMe({ two: me().two ? 0 : 1 }); drawShift(); }, lang: l => { setMe({ lang: l }); applyLang(); draw(); }, chips: () => { setMe({ chips: me().chips ? 0 : 1 }); },
  plan, lgo: (id, b) => { from = b?.dataset?.from || ''; sessionStorage.setItem('from', from); go('l-' + id); }, lrun: id => open('lesson', id), retryLab: id => open('lesson', id, true), lnext, lshow, lpeek: () => { T.peek = 1; T.assisted.add(T.i); drawLes(); }, lq: i => { T.pick = +i; if (T.pick) { T.assisted.add(T.i); drawLes(); } else pass(); }, nointro: () => { put('intro', { x: 1 }); drawHome(); },
  calc: (...a) => window.CALC.act(...a), quiz: (k, tp) => startQuiz(k, typeof tp === 'string' ? tp : ''), qnext: () => { Q.i++; Q.done = 0; Q.i >= Q.list.length ? endQuiz() : drawQuiz(); }, qout: () => go(Q?.tp ? 't-' + Q.tp : Q?.day ? 'clients' : 'cards'),
};

/* ---- уроки, план поиска, разборы (lessons.js) ---- */
const LS = window.LESSONS, GD = window.GUIDE, P = p => Array.isArray(p) ? tr(p[0], p[1]) : p;
const md = s => esc(P(s)).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
const lessonTopic = { start: 'ios', addr: 'ip', gw: 'route', vlan: 'vlan', order: 'route', gre: 'vpn', ipsec: 'vpn', greipsec: 'vpn', vpnfix: 'vpn', lacp: 'ec', portsec: 'l2sec', hsrp: 'fhrp', trunk99: 'trunk', dot1q: 'vlan', svi: 'vlan', prefix: 'route', floating: 'route', snoopDai: 'l2sec', sshLocal: 'ssh', wiredAuth: 'aaa', aaaRadius: 'aaa', vlsm: 'ip', svcMonitor: 'ntp', svcBackup: 'backup', svcQueue: 'qos', svcPublish: 'nat', wires: 'port', air: 'radio', automation: 'api', ansible: 'auto', netconf: 'api', restconf: 'api', yang: 'api', discovery: 'stp', returnPath: 'route', stfix: 'route', ospffix: 'ospf', hsrpfix: 'fhrp', areas: 'ospf', ebgp: 'bgp', pythonJson: 'api', dockerReport: 'auto', gitReview: 'auto', traceMac: 'vlan', slaac: 'ipv6', vrrpTie: 'fhrp', slaTrack: 'route', pagination: 'api', dockerMount: 'auto' };
const bestLab = L => Math.min(L.steps.length, +doc('les')?.best?.[L.id] || 0);
const labRetry = L => `<button class="btn alt" data-act="retryLab:${L.id}">${tr('Повторить по памяти', 'Try from memory')}</button>`;
const learned = id => doc('les')?.m?.[id];
/* разбор открыт только у закрытых тикетов, иначе в нём ответ */
const closed = id => { for (const cl of CL) { const i = cl.tasks.findIndex(t => t.id === id); if (i >= 0) return GD[id] && i < cdoc(cl.id).k ? { cl, i, t: cl.tasks[i] } : 0; } return 0; };
let from = sessionStorage.getItem('from') || '';
const cmd = (d, c) => { const l = d && CL.find(x => x.id === 'coffee').net.dev[d]; return `<pre class="fx">${l ? `<span>${esc(l.pc ? l.label : d)}</span>\n` : ''}${esc(c)}</pre>`; };
const src = (n, u) => `<a class="sm" href="${esc(u)}" target="_blank" rel="noopener">${tr('Источник: ', 'Source: ')}${esc(n)}</a>`;
const figOf = L => L.fig ? `<div class="fig${L.fig.a ? ' ar' : ''}">${L.fig.c.map(c => `<div><b>${esc(c[0])}</b><span>${esc(P(c[1]))}</span></div>`).join('')}</div>` : '';
const readOf = L => {
  const o = L.read.map((p,i) => {
    let html = p[2] ? `<div class="tag"><p>${md(p)}</p>${src(...p[2])}</div>` : `<p>${md(p)}</p>`;
    for (const key of L.samples?.[i] || []) {
      const [name,,body] = Workshop.files[key];
      html += `<h3>${name}</h3><pre class="fx">${esc(body)}</pre><a class="btn alt" download="${name}" href="data:text/plain;charset=utf-8,${encodeURIComponent(body+'\n')}">${tr('Скачать','Download')} ${name}</a>`;
    }
    if (L.id === 'ansible' && (i === 3 || i === 5)) html += '<pre class="fx">'+esc(i === 3 ? L.offline : L.commands)+'</pre>';
    return html;
  });
  o.splice(L.read[0][2] ? 1 : 0, 0, L.example ? '<pre class="fx">' + esc(L.example) + '</pre>' : figOf(L));
  return o.join('');
};
const mins = n => tr(plur(n, 'минута', 'минуты', 'минут'), `${n} min`);
function drawLearn() {
  const completed = LS.filter(l => learned(l.id)).length, independent = LS.filter(l => bestLab(l) === l.steps.length).length;
  const D = Object.keys(GD).map(closed).filter(Boolean), row = (L, i) => `<button class="tk ${learned(L.id) ? 'ok' : ''}" data-act="lgo:${L.id}"><span class="n">${learned(L.id) ? ic('check') : i || ic('term')}</span><span><b>${esc(P(L.t))}</b><span class="sm dim">${esc(P(L.sub))}</span>${bestLab(L) ? `<span class="sm" style="color:var(--a)">${tr('По памяти', 'From memory')} ${bestLab(L)}/${L.steps.length}</span>` : ''}</span><span class="sm dim">${mins(L.min)}</span></button>`;
  app.innerHTML = `<div class="wrap pg"><div><h1>${tr('Уроки', 'Lessons')}</h1><p style="margin:8px 0">${tr('Пройдено', 'Completed')} ${completed}/${LS.length} · ${tr('По памяти', 'From memory')} ${independent}/${LS.length}</p><div class="bar"><i style="width:${completed / LS.length * 100}%"></i></div><p class="sm dim" style="margin-top:8px">${tr('Выбирай любой урок. После первого прохождения попробуй повторить его без команд на экране.', 'Pick any lesson. Once you finish, try it again with the commands hidden.')}</p></div>
  <div>${row(LS[0], 0)}</div><div><h2 style="margin-bottom:8px">${tr('Сети с нуля', 'Networks from zero')}</h2>${LS.map((L, i) => i && !L.g ? row(L, i) : '').join('')}</div>${[...new Set(LS.filter(L => L.g).map(L => L.g[1]))].map(g => `<div><h2 style="margin-bottom:8px">${esc(P(LS.find(L => L.g?.[1] === g).g))}</h2>${LS.map((L, i) => L.g?.[1] === g ? row(L, i) : '').join('')}</div>`).join('')}
  <div><h2 style="margin-bottom:8px">${tr('Разборы тикетов', 'Ticket breakdowns')}</h2>${D.length ? D.map(d => `<button class="tk" data-go="d-${d.t.id}"><span class="n">${d.i + 1}</span><span><b>${esc(d.t.title)}</b><span class="sm dim">${esc(d.cl.name)}</span></span><span></span></button>`).join('') : `<p class="dim">${tr('Разбор откроется, когда закроешь тикет: как решалось, почему так и почему не иначе. Пока они есть для кофейни.', 'A breakdown opens once you close a ticket: how it was solved, why this way and why not another. So far they cover the coffee shop.')}</p>`}</div></div>`;
}
function drawLesson() {
  const L = LS.find(l => l.id === view.slice(2));
  app.innerHTML = top(P(L.t), from ? 'story:' + from : 'learn') + `<div class="wrap rd"><p class="dim">${esc(P(L.sub))}</p>${readOf(L)}<button class="btn" data-act="lrun:${L.id}">${tr('К практике', 'Start the practice')}, ${mins(L.min)}</button>${learned(L.id) ? labRetry(L) : ''}${from ? `<button class="btn alt" data-act="story:${from}">${tr('Вернуться к тикету', 'Back to the ticket')}</button>` : ''}</div>`;
  if (L.id === 'dockerReport') {
    const run = Workshop.docker();
    const cmds = ['docker build -t link-check:1 .','docker image ls','docker run --name link-report link-check:1','docker ps','docker ps -a','docker logs link-report','docker rm link-report'];
    $('.rd').insertAdjacentHTML('afterbegin', `<details class="labFree" data-dm="playground"><summary>${tr('Свободная практика Docker','Docker playground')}</summary>
      <p>${tr('Симулятор с готовыми Dockerfile и report.py. Выбери команду, затем запусти. После сборки измени down на up у Gi0/1. Сравни запуски до и после пересборки. Для нового контейнера выбери новое имя.', 'Simulation with a fixed Dockerfile and report.py. Select a command and run it. After building, change Gi0/1 from down to up. Compare runs before and after rebuilding. Give the new container a fresh name.')}</p>
      <label>ports.json<textarea id="portsData" rows="8" spellcheck="false" autocapitalize="off" autocorrect="off">${esc(Workshop.files.ports[2])}</textarea></label>
      <div class="row">${cmds.map((c,i)=>`<button class="btn alt" data-docker="${i}">${c.split(' ').slice(1,c.startsWith('docker ps')?3:2).join(' ')}</button>`).join('')}</div>
      <label>${tr('Команда','Command')}<textarea id="dockerCmd" rows="2" autocorrect="off" spellcheck="false" autocapitalize="off">${cmds[0]}</textarea></label>
      <button id="dockerRun" class="btn">${tr('Запустить','Run')}</button><pre class="fx" id="dockerOut" hidden aria-live="polite"></pre></details>`);
    for (const b of document.querySelectorAll('[data-docker]')) b.onclick = () => { $('#dockerCmd').value = cmds[b.dataset.docker]; };
    $('#dockerRun').onclick = () => {
      const out = $('#dockerOut'); out.hidden = false;
      try { out.textContent = run($('#dockerCmd').value,$('#portsData').value); }
      catch(e) { out.textContent = e.message; }
      out.scrollIntoView({block:'nearest'});
    };
  }
  if (L.id === 'ansible') {
    const run = Workshop.sandbox();
    $('.rd').insertAdjacentHTML('afterbegin', `<details class="labFree" data-dm="playground"><summary>${tr('Свободный запуск Ansible','Ansible playground')}</summary>
      <p>${tr('Отдельная учебная сеть. Измени description в шаблоне. Попробуй FROM-{{ inventory_hostname }}-TO-{{ peer }}. Сначала посмотри разницу, затем убери --check и повтори запуск. Для одного узла добавь --limit R2.', 'Separate simulated network. Edit description in the template. Try FROM-{{ inventory_hostname }}-TO-{{ peer }}. Preview the diff, remove --check and repeat. Add --limit R2 to target one device.')}</p>
      <label>links.yml<textarea rows="11" id="yaml" spellcheck="false" autocapitalize="off" autocorrect="off">${esc(Workshop.files.play[2])}</textarea></label>
      <label>${tr('Команда','Command')}<textarea id="launch" rows="3" spellcheck="false" autocapitalize="off" autocorrect="off">ansible-playbook -i hosts.ini links.yml --check --diff</textarea></label>
      <button class="btn" id="deploy">${tr('Запустить','Run')}</button><pre class="fx" aria-live="polite" id="recap" hidden></pre></details>`);
    $('#deploy').onclick = () => {
      const out = $('#recap'); out.hidden = false;
      try { out.textContent = run($('#yaml').value,$('#launch').value); }
      catch (e) { out.textContent = e.message; }
      out.scrollIntoView({block:'nearest'});
    };
  }
}
function drawGuide() {
  const { cl, i, t } = closed(view.slice(2)), g = GD[t.id], L = LS.find(l => l.id === g.les), more = i + 1 < cl.tasks.length && cdoc(cl.id).k === i + 1;
  app.innerHTML = top(t.title, 'site:' + cl.id) + `<div class="wrap rd"><p class="dim">«${esc(t.ticket)}»</p>`.replace(/«|»/g, m => tr(m, '"')) + `<h2>${tr('Как решалось', 'How it was solved')}</h2><ol class="how">${g.how.map(h => `<li><p>${md(h[0])}</p>${h[2] ? cmd(h[1], h[2]) : ''}</li>`).join('')}</ol>
  <h2>${tr('Почему так', 'Why this way')}</h2><p>${md(g.why)}</p>
  <h2>${tr('Почему не иначе', 'Why not another way')}</h2><div class="not">${g.not.map(n => `<div><b>${md(n[0])}</b><p>${md(n[1])}</p></div>`).join('')}</div>
  <h2>${tr('Случай из жизни', 'It happened for real')}</h2><div class="tag"><p>${md(g.real[0])}</p>${src(g.real[1], g.real[2])}</div>
  <button class="btn alt" data-act="lgo:${L.id}">${tr('Урок по теме', 'Lesson on this')}: ${esc(P(L.t))}</button>${more ? `<button class="btn" data-act="story:${cl.id}">${tr('Следующий тикет', 'Next ticket')}</button>` : ''}</div>`;
}
function plan() {
  const g = GD[T.task.id], L = LS.find(l => l.id === g.les), S1 = [...(T.lost?.length && g.lost ? [g.lost] : []), ...g.plan];
  open_(`<h2>${tr('План поиска', 'Search plan')}</h2><p class="dim">${tr('Где смотреть и как понимать увиденное. Ответа здесь нет, звёзды не пропадут.', 'Where to look and how to read what you see. The answer isn\'t here, and it costs no stars.')}</p><ol class="how">${S1.map(p => `<li><p>${md(p.do)}</p>${p.c ? cmd(p.dev, p.c) : ''}<details><summary>${tr('Что значит результат', 'What the result means')}</summary><div class="not">${p.see.map(r => `<div><b>${md(r[0])}</b><p>${md(r[1])}</p></div>`).join('')}</div></details></li>`).join('')}</ol>
  ${T.mode === 'story' ? `<button class="btn alt" data-act="lgo:${L.id}" data-from="${T.cl.id}">${tr('Урок, который поможет', 'A lesson that helps')}, ${mins(L.min)}</button>` : ''}<button class="btn" data-act="close">${tr('К поиску', 'Back to the search')}</button>`);
}
/* практика: шаг показан над консолью. T.i номер шага, T.ok пройден, T.pick выбранный ответ, T.typed введённые строки */
const norm = s => s.trim().toLowerCase().replace(/^do /, '').replace(/\s+/g, ' '), abbr = (l, c) => { const a = norm(l).split(' '), b = norm(c).split(' '); return a.length === b.length && a.every((w, i) => b[i].startsWith(w)); }, conf = () => /\(.+\)#/.test(cli().prompt());
function workshopStep(s) {
  const box = $('#les'), [name, start] = Workshop.files[s.work], answer = Workshop.solution(T,s.work), shell = name === 'Terminal';
  const drafts = T.drafts ||= {}, header = box.querySelector('.lh');
  box.replaceChildren(header);
  const output = T.ok ? `<pre class="result">${esc(T.result)}</pre><p>${md(s.ok)}</p><button class="btn" data-act="lnext">${tr('Дальше','Next')}</button>` : '';
  const saved = ['inventory','debug','play'].filter(k => T.controller?.[k]).map(k => `<details><summary>${Workshop.files[k][0]}</summary><pre>${esc(T.controller[k])}</pre></details>`).join('');
  box.insertAdjacentHTML('beforeend', `<div class="sm dim">${tr('Учебный контроллер','Simulated controller')} · ${T.i+1}/${T.L.steps.length}</div>
    <p class="ld">${md(s.do)}</p>${output || `${shell ? saved : ''}
    <label for="job">${esc(name)}</label>
    <textarea id="job" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" rows="${shell ? 2 : Math.min(10,start.split('\n').length+1)}">${esc(drafts[s.work] ?? (T.challenge ? '' : start))}</textarea>
    <div class="row"><button class="btn" id="execute">${shell ? tr('Запустить','Run') : /ini|yml|\.py$|Dockerfile/.test(name) ? tr('Сохранить','Save') : /json/.test(name) ? tr('Проверить','Validate') : tr('Отправить','Send')}</button>
    <button class="btn alt" id="hint">${tr('Пример','Example')}</button></div>
    <p id="jobErr" role="alert"></p><pre hidden id="solution">${esc(answer)}</pre>`}`);
  box.scrollTop = 0;
  if (T.ok) return;
  const field = $('#job');
  field.oninput = () => { drafts[s.work] = field.value; $('#jobErr').textContent = ''; };
  field.onkeydown = e => {
    e.stopPropagation();
    if (e.key === 'Enter' && (shell || e.metaKey || e.ctrlKey)) { e.preventDefault(); $('#execute').click(); }
  };
  field.onpaste = e => e.stopPropagation();
  $('#execute').onclick = () => runJob(s, field.value);
  $('#hint').onclick = () => { T.assisted.add(T.i); const pre = $('#solution'); pre.hidden = !pre.hidden; if (!pre.hidden) pre.scrollIntoView({block:'nearest'}); };
}
function runJob(s, value) {
  try {
    T.result = Workshop.execute(T,s.work,value);
    if (s.test && !T.net.test({f:s.test})) throw Error(tr('Проверь IP и описание на Gi0/1. Восстанови исходный адрес и повтори запуск.', 'Check the Gi0/1 address and label. Restore the original address and retry.'));
  }
  catch (e) { const err = $('#jobErr'); err.textContent = e.message; $('#solution').textContent = Workshop.solution(T,s.work); err.scrollIntoView({block:'nearest'}); return; }
  pass();
}
function drawLes() {
  const L = T.L, s = L.steps[T.i], n = L.steps.length, last = T.i === n - 1;
  $('#les').innerHTML = `<div class="lh"><button class="sq" data-act="leave" aria-label="${tr('Назад', 'Back')}">${ic('back')}</button><span class="bar"><i style="width:${(T.i + (T.ok ? 1 : 0)) / n * 100}%"></i></span>${T.ok ? '' : `<button class="sm dim" data-act="lshow">${tr('Сделай за меня', 'Do it for me')}</button>`}</div>
  ${T.ok ? `<p class="lo">${T.early ? tr('У тебя вывод другой: похоже, эту часть ты уже починил. До ремонта было так. ', 'Your output differs: it looks like you have already fixed this part. Before the fix it was like this. ') : ''}${md(s.q ? s.q[0][1] : s.ok)}</p><button class="btn" data-act="lnext">${last ? tr('Закончить урок', 'Finish the lesson') : tr('Дальше', 'Next')}</button>` : `<p class="ld">${md(s.do)}</p>${s.c && (s.hide || T.challenge) && !T.peek ? `<button class="btn alt" data-act="lpeek">${tr('Показать команды', 'Show the commands')}${(k => k ? tr(`, введено ${k} из ${s.c.split('\n').length}`, `, ${k} of ${s.c.split('\n').length} entered`) : '')(s.c.split('\n').filter(l => T.typed.some(x => abbr(x, l))).length)}</button>` : s.c ? `<pre class="fx">${s.c.split('\n').map(l => `<span class="${T.typed.some(x => abbr(x, l)) ? 'y' : ''}">${esc(l)}</span>`).join('')}</pre>` : ''}${s.q ? `<div class="lq">${T.qo.map(i => `<button data-act="lq:${i}" ${i && T.pick === i ? 'class="no"' : ''}>${esc(P(s.q[i][0]))}</button>`).join('')}</div>${T.pick ? `<p class="lo">${md(s.q[T.pick][1])}</p>` : ''}` : ''}${s.ev === 'check' ? `<button class="btn" data-act="check">${tr('Проверить', 'Check')}</button>` : ''}`}`;
  $('#les').classList.toggle('workshop', !!s.work);
  if (s.work) return workshopStep(s);
  { const e = $('#les pre'), q = e && [...e.children].find(x => !x.classList.contains('y')); if (q) e.scrollTop = q.offsetTop - e.offsetTop - 34; } /* длинный список команд прокручен к следующей строке */
  if (!$('#con').hidden) toEnd();
}
function step() {
  const s = T.L.steps[T.i]; T.ok = 0; T.pick = 0; T.early = 0; T.peek = 0; T.typed = []; T.qo = s.q ? shuf(s.q.map((_, i) => i)) : null;
  if (s.dev && (T.dev !== s.dev || !wide() && T.tab !== 'con')) { T.dev = s.dev; setLine(''); T.hi = 0; tab('con'); drawCon(); }
  kbUi(s.c && !s.work ? 0 : 1); drawLes(); if (s.ev === 'map' && (wide() || T.tab === 'map')) pass(); else lesState();
}
function pass() { if (T.ok) return; T.ok = 1; kbUi(1); drawLes(); }
function lnext() { if (++T.i < T.L.steps.length) step(); else lesDone(); }
const lesEv = e => { if (T?.L && !T.ok && T.L.steps[T.i].ev === e && $('#les')?.innerHTML) pass(); };
function lesState() { if (!T?.L || T.ok) return; const s = T.L.steps[T.i]; if (s.work) return; if (s.saved ? T.net.d[s.saved].saved === new Sim.Cli(T.net, s.saved).text() : s.test && T.net.test(typeof s.test === 'function' ? { f: s.test } : { c: s.test }) && !(/\nend$/.test(s.c || '') && conf())) pass(); }
function lesCmd(l, o) { const s = T.L.steps[T.i]; if (T.ok) return; if (T.dev === s.dev) { T.typed.push(l); const same = s.c && abbr(l, s.c);
    /* верная команда, а поломки уже нет: шаг засчитан, объяснение с оговоркой */
    if (s.out && !/% ?(Invalid|Incomplete|Ambiguous)/.test(o)) { if (new RegExp(s.out, 'i').test(o) && (!s.cmd || same)) return pass(); if (same && !s.strict && !T.challenge) { T.early = 1; return pass(); } } } lesState(); if (!T.ok) drawLes(); }
function lshow() {
  T.assisted.add(T.i);
  const s = T.L.steps[T.i], n = T.i; if (s.work) return runJob(s, Workshop.solution(T,s.work)); if (s.q) { T.pick = 0; return pass(); } if (s.ev === 'map') return tab('map'); if (s.ev === 'check') return check(); if (s.ev) return ACT.dev(s.ev.slice(4));
  if (T.dev !== s.dev || T.tab !== 'con') { T.dev = s.dev; tab('con'); drawCon(); } if (s.pc) { const p = T.net.d[s.dev].pc; delete p.dhcp; Object.assign(p, T.cl.net.dev[s.dev].pc, s.pc); T.net.touch(); T.net.S; log('sys', tr('Настройки адаптера применены.', 'Adapter settings applied.')); return lesState(); }
  if (conf() && /^(show|ping|configure)/.test(s.c)) { setLine('end'); enter(); } for (const l of s.c.split('\n')) if (T.i === n && !T.ok) { setLine(l); enter(); }
  if (T.i !== n || T.ok) return;
  /* правки игрока мешают: сеть собирается заново и пройденные шаги повторяются */
  const net = ref(T.cl, T.L.k); Sim.fault(net, T.L.apply); Sim.mark(net); for (const x of T.L.steps.slice(0, n + 1)) { if (x.pc) { Object.assign(net.d[x.dev].pc, x.pc); net.touch(); } else if (x.c) { const c = new Sim.Cli(net, x.dev); for (const l of x.c.split('\n')) c.run(l); } } net.S; T.net = net; T.cli = {}; log('sys', tr('Лишние правки убраны, шаг выполнен.', 'Stray changes removed, step done.')); drawMap(); line(); pass();
}
function lesDone() {
  const L = T.L, i = LS.indexOf(L), nx = LS[i + 1], first = !learned(L.id); T.closed = 1; clearTimeout(T.kt);
  const total = L.steps.length, own = total - T.assisted.size, best = bestLab(L);
  const topic = lessonTopic[L.id] || L.id, task = TH.by[topic] && ticketsOf(topic).filter(x => !x.done).sort((a, b) => a.t.lvl - b.t.lvl)[0];
  if (first || T.challenge && own > best) {
    const prev = doc('les') || {};
    put('les', { m: { ...prev.m, [L.id]: learned(L.id) || day() }, best: { ...prev.best, ...(T.challenge ? { [L.id]: Math.max(best, own) } : {}) } });
  }
  if (first) { const m = me(); setMe({ xp: m.xp + 15, days: { ...m.days, [day()]: (m.days[day()] || 0) + 1 } }); }
  const tick = from ? ['story:' + from, tr('Вернуться к тикету', 'Back to the ticket')] : L.id === 'start' && !cdoc('coffee').k ? ['story:coffee', tr('Взять первый тикет', 'Take the first ticket')] : nx ? ['lgo:' + nx.id, tr('Дальше: ', 'Next: ') + P(nx.t)] : ['home', tr('К тикетам', 'To the tickets')];
  open_(`<h2>${tr('Урок пройден', 'Lesson complete')}</h2><ul class="score">${L.sum.map(x => `<li>${ic('star')}<span>${md(x)}</span></li>`).join('')}</ul><p>${tr(T.challenge ? 'По памяти' : 'Без дополнительной помощи', T.challenge ? 'From memory' : 'Without extra help')} <b>${own}/${total}</b>${first ? ' · +15 XP' : ''}</p>
  <div class="bar"><i style="width:${100 * own / total}%"></i></div>
  ${T.challenge ? `<p class="sm dim">${tr('Лучший результат', 'Personal best')} ${Math.max(best, own)}/${total}</p>` : ''}
  ${own < total ? `<p class="sm dim">${tr('Повтори шаги', 'Review steps')} ${[...T.assisted].map(i => i + 1).join(', ')}</p>` : ''}
  ${lessonReview(L)}
  ${labRetry(L)}
  ${task ? `<button class="tk" data-act="${tkAct(task, topic)}"><span class="n">${ic('term')}</span><span><b>${esc(task.t.title)}</b><span class="sm dim">${tr('Применить в тикете', 'Apply in a ticket')} · ${esc(task.c.name)}</span></span><span></span></button>` : ''}
  <div class="row"><button class="btn alt" data-go="learn">${tr('Все уроки', 'All lessons')}</button><button class="btn" data-act="${tick[0]}">${esc(tick[1])}</button></div>`);
}

/* ---- проект «Вторая кофейня» (project.js): монтаж, этапы, сдача ----
   Документ c_kettle2. Кабели лежат строками «A|порт|B|порт»: вложенные массивы база не принимает. net и sc живут между этапами, net0 и sc0: начало этапа, fin: сданная сеть для дежурства */
const cabs = L => (L || []).map(s => s.split('|')), PD = () => { const d = doc('c_kettle2'); return { ...PJ.empty(), ...d, cab: cabs(d?.cab) }; };
const setP = o => setC('kettle2', { ...(doc('c_kettle2') ? {} : PJ.empty()), ...o, ...(o.cab ? { cab: o.cab.map(c => c.join('|')) } : {}) });
const mine = net => Object.keys(net.d).filter(n => PJ.SLOT[n] && !net.d[n].lock);
const scOf = () => Object.fromEntries(mine(T.net).map(n => { const x = T.net.d[n]; return [n, x.savedOk ? x.saved : x.sc]; }));
let own_ = null; function myNet() { const f = doc('c_kettle2')?.fin; if (!f) return null; if (own_?.at !== f.d + window.LANG) { const d = { ...PJ.empty(), ...f, k: 4, cab: cabs(f.cab) }; own_ = { ...PJ.client(d), fin: d, at: f.d + window.LANG, wild: PJ.wild(d) }; } return own_; }
const usd = n => tr(n.toLocaleString('ru') + ' $', '$' + n.toLocaleString('en-US')), epn = n => PJ.EP[n] ? PJ.EP[n].n.v : n;
const LINES = () => [['budget', tr(`Уложиться в ${usd(PJ.GOAL)}`, `Stay within ${usd(PJ.GOAL)}`)], ['spare', tr('Запас: 4 свободных порта, из них хотя бы один PoE', 'Room to grow: 4 free ports, at least one with PoE')], ['safe', tr('Сеть пережила отказ провайдера и кабеля', 'The network survived losing the provider and a cable')]];
const P_ = () => ({ n: tr('Вторая кофейня', 'The second coffee shop'), about: tr('Пустое помещение на два этажа. Выбираешь железо, тянешь кабели и настраиваешь всё с нуля, до туннеля в первую кофейню.', 'An empty two-storey space. You pick the hardware, run the cables and configure everything from scratch, down to a tunnel to the first shop.') });
function projCard() { const d = PD(); return `<button class="cl" data-go="p-kettle2" style="margin-top:14px">${ART.shop2(d.k, 'ph')}<div><span class="row"><h3>${P_().n}</h3><span class="sm dim">${tr('с нуля', 'from scratch')}</span></span><span class="sm dim">${d.k > 5 ? tr('Сдан', 'Handed over') : d.k || d.cab.length ? tr(`этап ${d.k + 1} из 6`, `stage ${d.k + 1} of 6`) : tr('железо, VLAN, адреса, безопасность, VPN', 'hardware, VLANs, addresses, security, VPN')}</span><span class="bar" style="display:block"><i style="width:${d.k / 6 * 100}%"></i></span></div></button>`; }
function drawProj() {
  const d = PD(), S6 = PJ.stages(), w = PJ.client(d).who, b = d.best;
  app.innerHTML = top(P_().n, 'home') + `<div class="scene">${ART.shop2(d.k, 'p')}</div><div class="wrap"><div class="intro"><p>${d.k > 5 ? tr('Кофейня открыта. Сеть твоя целиком: и железо, и настройки. На дежурстве теперь звонят и отсюда.', 'The shop is open. The network is yours entirely, hardware and settings alike. On call, they now ring from here too.') : P_().about}</p><p class="sm dim">${tr('Клиент:', 'Client:')} ${w.n}. ${tr('Подходит любая схема, которая выполняет просьбы клиента.', 'Any design that does what the client asks will pass.')}</p></div>
  ${b ? `<ul class="score">${LINES().map(([k, t]) => `<li class="${b[k] ? '' : 'no'}">${ic(b[k] ? 'star' : 'starOff')}<span>${t}</span></li>`).join('')}</ul>` : `<div class="hint" style="margin-bottom:16px"><h3>${tr('Звёзды за проект', 'Stars for the project')}</h3><ul class="score">${LINES().map(([, t]) => `<li class="no">${ic('starOff')}<span>${t}</span></li>`).join('')}</ul></div>`}
  ${S6.map((t, i) => { const st = i < d.k ? 'ok' : i === d.k ? 'cur' : ''; return `<${st === 'cur' ? 'button data-act="proj"' : 'div'} class="tk ${st}"><span class="n">${i + 1}</span><span><b>${esc(t.title)}</b><span class="sm dim">${esc(t.topic)}</span></span>${st === 'ok' ? `<span style="color:var(--a);display:grid">${ic('check')}</span>` : st === 'cur' ? `<span class="sm" style="color:var(--y)">${tr('открыть', 'open')}</span>` : '<span></span>'}</${st === 'cur' ? 'button' : 'div'}>`; }).join('')}
  ${d.k > 5 ? `<div class="row" style="margin-top:18px"><button class="btn alt" data-act="again2">${tr('Построить заново', 'Build it again')}</button><button class="btn" data-go="shift">${tr('На дежурство', 'Go on call')}</button></div>` : `<div class="row" style="margin-top:18px">${d.k ? `<button class="btn alt" data-go="b-kettle2">${tr('Монтаж', 'Cabling')}</button>` : ''}<button class="btn" data-act="proj">${d.k ? tr('Продолжить', 'Continue') : d.cab.length || Object.keys(d.gear).length ? tr('Продолжить монтаж', 'Continue building') : tr('Начать', 'Start')}</button></div>${d.k || Object.keys(d.gear).length ? `<button class="sm dim" style="min-height:44px" data-act="again2">${tr('Начать проект заново', 'Start the project over')}</button>` : ''}`}
  ${d.k ? `<section class="jr"><h2>${tr('Что уже сделано', 'What is done')}</h2>${S6.slice(0, d.k).map((t,i) => `<details data-dm="stage:${i}"><summary><b>${esc(t.title)}</b></summary><p class="sm dim">${esc(t.why)}</p>${ticketReview([t])}</details>`).join('')}</section>` : ''}</div>`;
}
function again2() { open_(`<h2>${tr('Начать с пустого помещения?', 'Start from an empty space?')}</h2><p>${tr('Железо, кабели и настройки проекта пропадут. Полученные звёзды, план на схеме и сданная сеть на дежурстве останутся.', 'The project\'s hardware, cables and settings will be gone. Stars you earned, your plan on the map and the finished network on call stay.')}</p><div class="row"><button class="btn alt" data-act="close">${tr('Оставить', 'Keep')}</button><button class="btn" data-act="reset2">${tr('Начать заново', 'Start over')}</button></div>`); }
function reset2() { const d = doc('c_kettle2') || {}; closeSheet(); put('c_kettle2', { ...PJ.empty(), ...(d.best ? { best: d.best } : {}), ...(d.fin ? { fin: d.fin } : {}), ...(d.plan ? { plan: d.plan } : {}), paid: d.paid || 0, rs: (d.rs || 0) + 1 }); drawProj(); app.scrollTop = 0; }

/* план помещения: места под железо пунктиром, кабели от порта к порту */
function drawBuild() {
  const d = PD(), y0 = app.scrollTop, c = PJ.cost(d), W = 360, H = 560, X = x => 26 + x / 100 * (W - 52), Y = y => 34 + y / 100 * (H - 84), all = { ...PJ.SLOT, ...PJ.EP }, seen = {}, tot = {}; for (const q of d.cab) { const k = [q[0], q[2]].sort().join(); tot[k] = (tot[k] || 0) + 1; }
  const ln = d.cab.map(q => { const k = [q[0], q[2]].sort().join(), m = seen[k] = (seen[k] || 0) + 1, [a, b] = [all[q[0]], all[q[2]]], dx = X(b.x) - X(a.x), dy = Y(b.y) - Y(a.y), l = Math.hypot(dx, dy) || 1, o = (m - (tot[k] + 1) / 2) * 12, bad = [q[0], q[2]].some(e => PJ.EP[e]?.w && !PJ.power(d, e)); return `<line x1="${X(a.x) - dy / l * o}" y1="${Y(a.y) + dx / l * o}" x2="${X(b.x) - dy / l * o}" y2="${Y(b.y) + dx / l * o}" stroke="${bad ? 'var(--c)' : 'var(--y)'}" stroke-width="3.5" stroke-linecap="round" ${bad ? 'stroke-dasharray="5 7"' : ''}/>`; }).join('');
  const nd = Object.keys(all).map(n => { const s = all[n], m = PJ.CAT[d.gear[n]], ep = PJ.EP[n], used = d.cab.filter(q => q[0] === n || q[2] === n).length, lab = ep ? wrap(ep.n.v, 12) : m ? [n] : [s.t === 'r' ? tr('роутер', 'router') : tr('коммутатор', 'switch')], sub = ep ? ep.w && !PJ.power(d, n) && used ? tr('нет питания', 'no power') : '' : m ? tr(`${used} из ${m.ports.length}`, `${used} of ${m.ports.length}`) : '';
    return `<g class="d${ep && !used ? ' un' : ''}" data-act="slot:${n}" role="button" tabindex="0" aria-label="${esc(lab.join(' ') + ' ' + (m ? m.n : '') + ' ' + sub)}" transform="translate(${X(s.x)} ${Y(s.y)})"><rect x="-32" y="-24" width="64" height="66" fill="transparent"/>${ep || m ? ART.dev(ep ? s.t : s.t, '') : `<rect class="sl" x="-26" y="-15" width="52" height="30" rx="7"/><path d="M-7 0H7M0 -7V7" stroke="var(--y)" stroke-width="3" stroke-linecap="round"/>`}${[...lab.map(t => [t, '']), ...(sub ? [[sub, 'sub']] : [])].map(([t, k], i) => `<text class="${k}" y="${29 + i * 13}">${esc(t)}</text>`).join('')}</g>`; }).join('');
  const fl = (a, b, t) => `<rect x="4" y="${Y(a)}" width="${W - 8}" height="${Y(b) - Y(a)}" rx="10" class="fl"/><text class="ft" x="14" y="${Y(a) + 15}">${t}</text>`;
  app.innerHTML = `<div class="bd2">${top(tr('Монтаж', 'Cabling'), 'site2', `<span class="usd ${c > PJ.GOAL ? 'ov' : ''}"><b>${usd(c)}</b><small>${tr('из', 'of')} ${usd(PJ.GOAL)}</small></span>`)}<div class="wrap pl2"><svg class="plan" viewBox="0 0 ${W} ${H}" aria-label="${tr('План помещения', 'Floor plan')}">${fl(-6, 31, tr('2 этаж', 'Floor 2'))}${fl(32.5, 91, tr('1 этаж', 'Floor 1'))}<text class="ft" x="${W - 14}" y="${Y(-6) + 13}" style="text-anchor:end">${tr('кабелей наверх: ', 'cables up: ')}${PJ.riser(d)} ${tr('из', 'of')} ${PJ.RISER}</text>${ln}${nd}</svg>
  <p class="sm dim">${d.k ? tr('Нажми на устройство, чтобы переключить кабель или заменить железо. Возврат стоит 30% цены, а настройки уходят вместе с устройством.', 'Pick a device to move a cable or replace hardware. Returns cost 30% of the price, and the settings leave with the device.') : tr('Нажми на место, чтобы купить устройство, потом на само устройство и выбери порт для кабеля. Все места занимать не обязательно, до сдачи этапа менять можно бесплатно.', 'Pick a spot to buy a device, then pick the device and choose a port for a cable. You don\'t have to fill every spot, and changes are free until you hand in this stage.')}</p>
  ${d.k > 5 ? `<button class="btn" data-act="site2">${tr('К проекту', 'Back to the project')}</button>` : d.k ? `<button class="btn" data-act="proj">${tr('К настройке', 'Back to configuration')}</button>` : `<button class="btn" data-act="ready">${tr('Проверить монтаж', 'Check the cabling')}</button><details open><summary>${tr('Просьба клиента', 'What the client asked')}</summary><div class="tag"><p>${esc(PJ.stages()[0].ticket)}</p></div></details>${PJ.stages()[0].hints.map((h, i) => `<details><summary>${tr('Подсказка', 'Hint')} ${i + 1}</summary><p>${esc(h)}</p></details>`).join('')}`}
  <p class="sm dim">${tr('Цены как у восстановленной техники, примерные. Модуль SFP и инжектор PoE по 35 $.', 'Prices are approximate, as for refurbished gear. An SFP module or a PoE injector is $35.')}</p></div></div>`; app.scrollTop = y0;
}
const afford = (d, o) => { const n = PJ.cost({ ...d, ...o }); if (n <= PJ.CAP) return 1; say(tr(`Получится ${usd(n)}, а у клиента всего ${usd(PJ.CAP)}. Убери что-нибудь или возьми дешевле.`, `That comes to ${usd(n)}, and the client only has ${usd(PJ.CAP)}. Remove something or pick a cheaper one.`)); return 0; };
const sp = p => p.replace(/^Gi1\/0\/|^Gi0\/(?=\d$)/, ''), where = (d, n, p) => { const c = PJ.cabAt(d, n, p); return c && PJ.other(c, n, p); }, pn = p => p ? ' ' + p : '';
/* передняя панель: порт, тип и то, что в него воткнуто */
const panel = (d, n, act, only) => `<div class="fp${PJ.portsOf(d, n).length > 4 ? '' : ' big'}">${PJ.portsOf(d, n).map(([p, k]) => { const o = where(d, n, p); return `<button data-act="${act(p)}" class="${k}${o ? ' on' : ''}" ${only && o ? 'disabled' : ''} aria-label="${p}${o ? ', ' + epn(o[0]) + pn(o[1]) : tr(', свободен', ', free')}"><b>${sp(p)}</b><small>${o ? esc(PJ.EP[o[0]] ? epn(o[0]) : o[0]) : { poe: 'PoE', sfp: 'SFP', combo: tr('аплинк', 'uplink') }[k] || ''}</small></button>`; }).join('')}</div>`;
function devSheet(n) {
  const d = PD(), s = PJ.SLOT[n], m = PJ.CAT[d.gear[n]]; if (!s) return ptSheet(n, PJ.EP[n].port || '');
  if (!m) return shop(n, d); const w = Object.keys(PJ.EP).filter(e => PJ.EP[e].w && !d.inj?.[e] && where(d, e, '')?.[0] === n && PJ.ptype(d, n, where(d, e, '')[1]) === 'poe').reduce((a, e) => a + PJ.EP[e].w, 0);
  open_(`<h2>${n}</h2><p class="sm dim">${esc(m.n)}, ${usd(m.p)}. ${m.d.v}${m.poe ? tr(` Занято ${w} Вт.`, ` ${w} W in use.`) : ''}</p><p>${tr('Выбери порт:', 'Choose a port:')}</p>${panel(d, n, p => `pt:${n}:${p}`)}<div class="row"><button class="btn alt" data-act="sell:${n}">${d.k ? tr(`Вернуть за ${usd(Math.round(m.p * PJ.KEEP))}`, `Return for ${usd(Math.round(m.p * PJ.KEEP))}`) : tr('Убрать', 'Remove')}</button><button class="btn" data-act="close">${tr('Готово', 'Done')}</button></div>`);
}
const shop = (n, d) => open_(`<h2>${n}: ${PJ.SLOT[n].t === 'r' ? tr('роутер', 'router') : tr('коммутатор', 'switch')}</h2><p class="sm dim">${PJ.SLOT[n].z === 2 ? tr('2 этаж', 'Floor 2') : tr('1 этаж', 'Floor 1')}. ${tr('Потрачено ', 'Spent ')}${usd(PJ.cost(d))}.</p><div class="opt" style="margin:0">${Object.entries(PJ.CAT).filter(([, m]) => m.t === PJ.SLOT[n].t).map(([k, m]) => `<button data-act="buy:${n}:${k}"><span class="row" style="justify-content:space-between"><b>${esc(m.n)}</b><b style="color:var(--y)">${usd(m.p)}</b></span><span class="sm dim">${m.d.v}</span></button>`).join('')}</div><p class="sm dim">${PJ.SLOT[n].t === 'r' ? tr('ISR 4321 и 4331 сняты с продажи в ноябре 2023 года, поддержка до конца ноября 2028. С рук они дешёвые, поэтому в небольших сетях их ещё много.', 'ISR 4321 and 4331 went off sale in November 2023, with support until the end of November 2028. Second-hand they are cheap, so small networks still have plenty of them.') : tr('Catalyst 1000 новым уже не продают, цена здесь за восстановленный.', 'The Catalyst 1000 is no longer sold new; the price here is for a refurbished one.')}</p><button class="btn alt" data-act="close">${tr('Не сейчас', 'Not now')}</button>`);
function buy(n, k) { const d = PD(), g = { ...d.gear, [n]: k }; if (!afford(d, { gear: g })) return; UNDO = []; setP({ gear: g }); drawBuild(); devSheet(n); }
/* новая железка приходит пустой: старую настройку места забываем */
function sell(n, yes) { const d = PD(), m = PJ.CAT[d.gear[n]], w = d.cab.filter(c => c[0] === n || c[2] === n).length; if (d.k && yes !== '1') return open_(`<h2>${tr(`Вернуть ${n}?`, `Return ${n}?`)}</h2><p>${tr(`Потеряешь ${usd(m.p - Math.round(m.p * PJ.KEEP))}, все настройки ${n} и кабели: ${w}. Отменить это нельзя.`, `You lose ${usd(m.p - Math.round(m.p * PJ.KEEP))}, all settings on ${n} and its cables (${w}). This can't be undone.`)}</p><div class="row"><button class="btn alt" data-act="slot:${n}">${tr('Оставить', 'Keep')}</button><button class="btn" data-act="sell:${n}:1">${tr('Вернуть', 'Return it')}</button></div>`); const g = { ...d.gear }, dr = x => { if (!x) return x; const y = JSON.parse(JSON.stringify(x)); delete y.cfg[n]; return y; }, ds = x => { const y = { ...x }; delete y[n]; return y; }; delete g[n]; UNDO = []; setP({ gear: g, cab: d.cab.filter(c => c[0] !== n && c[2] !== n), loss: (d.loss || 0) + (d.k ? Math.round(PJ.CAT[d.gear[n]].p * (1 - PJ.KEEP)) : 0), net: dr(d.net) || null, net0: dr(d.net0) || null, sc: ds(d.sc), sc0: ds(d.sc0) }); closeSheet(); drawBuild(); }
function inj(n) { const d = PD(), i = { ...d.inj, [n]: d.inj?.[n] ? 0 : 1 }; if (!afford(d, { inj: i })) return; setP({ inj: i }); drawBuild(); ptSheet(n, ''); }
/* порт: если занят, можно вынуть кабель; если свободен, сначала куда тянуть, потом порт на той стороне. ep: у оконечных устройств один порт */
function ptSheet(n, p, m) {
  const d = PD(), o = where(d, n, p), e = PJ.EP[n], bk = e ? 'close' : `slot:${n}`, back2 = `<button class="btn alt" data-act="${typeof m === 'string' ? `pt:${n}:${p}` : bk}">${e && typeof m !== 'string' ? tr('Закрыть', 'Close') : tr('Назад', 'Back')}</button>`;
  const pw = e?.w ? `<label class="sw"><input type="checkbox" data-act="inj:${n}" ${d.inj?.[n] ? 'checked' : ''}>${tr(`Инжектор PoE, ${usd(PJ.INJ)}`, `PoE injector, ${usd(PJ.INJ)}`)}</label><p class="sm dim">${tr(`Берёт ${e.w} Вт по сетевому кабелю: от порта PoE или от инжектора.`, `Draws ${e.w} W over the network cable, from a PoE port or an injector.`)}</p>` : '';
  if (o) return open_(`<h2>${esc(epn(n))}${pn(p)}</h2><p>${tr('Кабель идёт в ', 'The cable goes to ')}<b>${esc(epn(o[0]))}${pn(o[1])}</b>.</p>${pw}<div class="row">${back2}<button class="btn" data-act="cutw:${n}:${p}">${tr('Вынуть кабель', 'Unplug the cable')}</button></div>`);
  if (typeof m === 'string') return open_(`<h2>${esc(epn(n))}${pn(p)} ${tr('и', 'and')} ${m}</h2><p>${tr(`Выбери порт на ${m}:`, `Choose a port on ${m}:`)}</p>${panel(d, m, q => `wire:${n}:${p}:${m}:${q}`, 1)}${back2}`);
  const L = [...Object.keys(PJ.SLOT).filter(x => d.gear[x] && x !== n), ...(e ? [] : Object.keys(PJ.EP))].filter(x => !PJ.EP[x] || !where(d, x, PJ.EP[x].port || '')), z = PJ.zone(n), full = PJ.riser(d) >= PJ.RISER;
  open_(`<h2>${esc(epn(n))}${pn(p)}</h2>${pw}${L.length ? `<p>${tr('Куда протянуть кабель?', 'Where should the cable go?')}</p><div class="opt two" style="margin:0">${L.map(x => { const no = full && PJ.zone(x) !== z; return `<button ${no ? 'disabled' : ''} data-act="${PJ.EP[x] ? `wire:${n}:${p}:${x}:${PJ.EP[x].port || ''}` : `pto:${n}:${p}:${x}`}"><b>${esc(epn(x))}</b>${PJ.EP[x] ? '' : `<span class="sm dim">${esc(PJ.CAT[d.gear[x]].n)}</span>`}</button>`; }).join('')}</div>${full && L.some(x => PJ.zone(x) !== z) ? `<p class="sm dim">${tr('Оба кабеля между этажами заняты.', 'Both cables between floors are in use.')}</p>` : ''}` : `<p>${tr('Подключать пока не к чему: сначала поставь коммутатор или роутер.', 'Nothing to connect to yet: place a switch or a router first.')}</p>`}${back2}`);
}
/* Ctrl+Z в монтаже возвращает кабели; покупка и возврат техники начинают счёт заново */
let UNDO = [];
function wire(n, p, m, q) { const d = PD(), cab = [...d.cab, [n, p, m, q]]; if (where(d, n, p) || where(d, m, q)) return; if (!afford(d, { cab })) return; UNDO.push(d.cab); setP({ cab }); closeSheet(); drawBuild(); flash(`${epn(n)}${pn(p)} ${tr('и', 'and')} ${epn(m)}${pn(q)}`); if (PJ.SLOT[n] && PJ.EP[m]) devSheet(n); else if (PJ.EP[n]?.w && !PJ.power(PD(), n)) ptSheet(n, ''); }
function cutw(n, p) { const d = PD(); UNDO.push(d.cab); setP({ cab: d.cab.filter(c => c !== PJ.cabAt(d, n, p)) }); drawBuild(); devSheet(n); }
function gearCheck() {
  const d = PD(), L = PJ.phys(d), bad = L.filter(t => !t.ok); if (bad.length) return open_(`<h2>${tr('Ещё не всё подключено', 'Not everything is connected yet')}</h2><ul class="ck">${bad.map(t => `<li class="f"><i></i>${esc(t.n)}</li>`).join('')}</ul><button class="btn" data-act="close">${tr('Продолжить', 'Continue')}</button>`);
  open_(`<h2>${tr('Всё подключено и горит', 'Everything is connected and lit')}</h2><ul class="score">${[[tr('Потрачено', 'Spent'), usd(PJ.cost(d))], [tr('Свободных портов', 'Free ports'), PJ.spare(d)], [tr('Из них с PoE', 'Of those, with PoE'), PJ.poeLeft(d)], [tr('Кабелей между этажами', 'Cables between floors'), PJ.riser(d)]].map(x => `<li><span style="flex:1">${x[0]}</span><b>${x[1]}</b></li>`).join('')}</ul><p class="sm dim">${tr('После сдачи этапа железо можно менять, но возврат будет стоить 30% цены.', 'After you hand in this stage you can still swap hardware, but a return costs 30% of the price.')}</p><div class="row"><button class="btn alt" data-act="close">${tr('Ещё подумаю', 'Let me think')}</button><button class="btn" data-act="gearok">${tr('Сдать этап', 'Hand in the stage')}</button></div>`);
}
const stageCard = (k, xp, up, extra = '') => { const t = PJ.stages()[k]; open_(`<div class="scene ba">${ART.shop2(k, 'w0')}${ART.shop2(k + 1, 'w')}</div><h2>${k === 5 ? tr('Кофейня открыта', 'The shop is open') : tr(`Этап ${k + 1} из 6 сдан`, `Stage ${k + 1} of 6 is done`)}</h2>${extra}${ticketReview([t], [], k && T?.mode === 'proj' ? reviewChanges(T.net) : '')}<p>${esc(t.why)}</p>${xp ? `<p class="dim sm">+${xp} ${tr('опыта', 'XP')}${up ? `. ${tr('Новое звание', 'New rank')}: ${RN(rank())}` : ''}</p>` : ''}<div class="row"><button class="btn alt" data-act="p2">${tr('К проекту', 'To the project')}</button>${k < 5 ? `<button class="btn" data-act="pstage">${esc(PJ.stages()[k + 1].title)}</button>` : ''}</div>`); };
/* опыт за каждый этап один раз, даже если проект начат заново */
const pay2 = (k, topic, xp) => { const m = doc('c_kettle2')?.paid || 0; if (k < m) return [0, 0]; const up = gain(xp, topic, xp > 0); setP({ paid: k + 1 }); return [xp, up]; };
function gearDone() { bump(0); const d = PD(), net = PJ.make(d, 0, null), s = Sim.save(net); setP({ k: 1, net: s, net0: s, sc: {}, sc0: {}, hn: 0, gave: 0 }); const [xp, up] = pay2(0, tr('Проектирование', 'Design'), 40); drawBuild(); stageCard(0, xp, up); }
function stageDone() {
  const d = PD(), k = T.k, net = Sim.save(T.net), sc = scOf(), un = k < 5 ? unsavedAll() : []; T.closed = 1; clearTimeout(T.kt); bump(0); setP({ k: k + 1, net, net0: net, sc, sc0: sc, hn: 0, gave: 0 });
  const [xp, up] = pay2(k, T.task.topic, T.gave ? 0 : 60 - 10 * T.hints); let x = un.length ? `<p class="hint">${tr(`На ${un.join(', ')} настройки не сохранены. При сдаче будет отключение света.`, `Settings on ${un.join(', ')} are not saved. There will be a power cut at handover.`)}</p>` : '';
  if (k === 5) { const st = PJ.stars(d, T.tr), b = { ...d.best }; for (const q in st) b[q] = b[q] || st[q] ? 1 : 0; setP({ best: b, fin: { gear: d.gear, cab: d.cab.map(c => c.join('|')), inj: d.inj || {}, net, d: String(Date.now()) } }); x = `<ul class="score">${LINES().map(([q, t]) => `<li class="${st[q] ? '' : 'no'}">${ic(st[q] ? 'star' : 'starOff')}<span>${t}${q === 'budget' ? ` (${usd(PJ.cost(d))})` : ''}</span></li>`).join('')}</ul><div class="tag rp"><p class="sm dim">${T.cl.who.n}</p><p>${st.safe ? tr('Я дёрнула рубильник, выдернула провайдера, а касса просто продолжила работать. Приходи завтра, первый кофе за мной!', 'I flipped the breaker, switched off the provider, and the register just kept going. Come by tomorrow, the first coffee is on me!') : tr('Открываемся! Но если интернет пропадёт в субботу утром, я позвоню тебе первому.', 'We are opening! But if the internet dies on a Saturday morning, you are my first call.')}</p></div><p class="sm dim">${tr('Теперь эта сеть будет ломаться на дежурстве.', 'From now on this network will break on your on-call shifts.')}</p>`; }
  stageCard(k, xp, up, x);
}
/* сдача: рубильник обязателен, остальное даёт звезду */
const trials = R => `<div><h3>${tr('Испытания', 'Stress tests')}</h3><ul class="ck">${(R || [{ n: tr('Отключить свет', 'Cut the power') }, { n: tr('Выдернуть кабель основного провайдера', 'Pull the main provider\'s cable') }, { n: tr('Перебить кабель между этажами', 'Cut a cable between floors') }]).map(r => `<li class="${r.bad ? r.bad.length ? 'f' : 'y' : ''}"><i></i>${esc(r.n)}</li>`).join('')}</ul></div>`;
function stress() {
  const d = PD(), sc = scOf(); for (const n in sc) sc[n] = vdat(sc[n], new Sim.Cli(T.net, n).text()); T.tr = PJ.trial(d, T.net, sc); drawTick(); const pw = T.tr[0].bad, soft = T.tr.slice(1).some(r => r.bad.length); if (!pw.length && !soft) return finish(); const u = unsavedAll();
  open_(`<h2>${pw.length ? tr('После отключения света поднялось не всё', 'Not everything came back after the power cut') : tr('Свет пережили, но есть слабое место', 'The power cut is fine, but there is a weak spot')}</h2><ul class="ck">${T.tr.map(r => `<li class="${r.bad.length ? 'f' : 'y'}"><i></i><span>${esc(r.n)}${r.bad.length ? `<span class="sm dim" style="display:block">${tr('Не прошло: ', 'Failed: ')}${esc([...new Set(r.bad.map(fail))].slice(0, 3).join('; '))}${new Set(r.bad.map(fail)).size > 3 ? tr(` и ещё ${new Set(r.bad.map(fail)).size - 3}`, ` and ${new Set(r.bad.map(fail)).size - 3} more`) : ''}</span>` : ''}</span></li>`).join('')}</ul>${u.length ? `<p>${tr('Не сохранено: ', 'Not saved: ')}${u.join(', ')}. ${tr('Команда: write memory.', 'Command: write memory.')}</p>` : ''}<div class="row"><button class="btn${pw.length ? '' : ' alt'}" data-act="close">${tr('Доработать', 'Improve it')}</button>${pw.length ? '' : `<button class="btn" data-act="finish">${tr('Сдать так', 'Hand over as is')}</button>`}</div>`);
}
const sheetOf = L => `<div class="ps"><h3>${tr('Листок с параметрами', 'Parameter sheet')}</h3>${L.map(([a, b]) => `<button data-act="cp" data-v="${esc(b)}"><span>${esc(a)}</span><b>${esc(b)}</b></button>`).join('')}</div>`;
function solveP() {
  const d = PD(), r = PJ.answer(d, T.k, T.net); T.list = r ? [{ fix: r.F }] : []; const dumb = Object.values(d.gear).some(m => PJ.CAT[m].dumb); if (r) { T.gave = 1; keep(); }
  open_(r ? `<h2>${tr('Один из вариантов', 'One way to do it')}</h2><p class="dim">${tr('Собрано под твою схему. Лучше ввести команды самостоятельно: так запомнится.', 'Built for your own design. Type the commands yourself, they stick better that way.')}</p>${r.what > 1 ? `<p class="hint">${r.what === 2 ? tr('Здесь есть и строки прошлых этапов: на новом железе или в новом порту их ещё нет.', 'This includes lines from earlier stages: the new hardware or the new port does not have them yet.') : tr('Текущие настройки спорят с этим решением. Сначала сбрось устройства, потом вводи с первой строки.', 'Your current settings conflict with this solution. Reset the devices first, then enter it from the first line.')}</p>` : ''}<pre class="fx">${esc(fixText(T.list))}</pre>${r.what === 3 ? `<button class="btn alt" data-act="blank">${tr('Сбросить все устройства', 'Reset all devices')}</button>` : ''}<button class="btn" data-act="close">${tr('Введу руками', 'I\'ll type it in')}</button>`
    : `<h2>${tr('Сначала монтаж', 'Cabling first')}</h2><p>${dumb ? tr('Готовое решение есть только для управляемых коммутаторов. За неуправляемым может жить лишь одна сеть, а закрыть пустые порты на нём нельзя, поэтому этап безопасности с ним не пройти.', 'The ready solution only covers managed switches. An unmanaged one can hold a single network, and its empty ports cannot be closed, so the security stage will not pass with it.') : tr('Проверь железо: провайдер в роутере, роутер в коммутаторе, вся техника в коммутаторах и с питанием.', 'Check the hardware: the provider in a router, the router in a switch, all equipment plugged into switches and powered.')}</p><div class="row"><button class="btn alt" data-act="close">${tr('Закрыть', 'Close')}</button><button class="btn" data-go="b-kettle2">${tr('В монтаж', 'To Cabling')}</button></div>`);
}
/* все устройства как из коробки, этап тот же */
function blank() { T.closed = 1; setP({ net: null, sc: {}, gave: 1 }); open('proj'); }

/* ---- дежурство ---- */
function drawShift() {
  const m = me(), all = [...new Set([...wildPool().map(x => x.w)])], seen = all.filter(w => m.wild[w.id]?.[0] > 0).length, due = Object.values(m.wild).filter(w => w[1] <= dayN()).length;
  app.innerHTML = `<div class="hero low">${ART.hero()}</div><div class="wrap pg"><div><h1>${tr('Дежурство', 'On call')}</h1><p style="margin-top:8px">${tr('Звонят твои клиенты с поломками по пройденным темам. Что сломалось, неизвестно, тему не покажу. Настройки сюжета от этого не меняются.', 'Your own clients call with faults on topics you have met. You don\'t get told the topic or what broke. Your story networks stay as you left them.')}</p></div>
  <div class="seg" role="group" aria-label="${tr('Сложность', 'Difficulty')}">${tr(['любые', 'лёгкие', 'средние', 'сложные'], ['any', 'easy', 'medium', 'hard']).map((t, i) => `<button data-act="lvl:${i}" aria-pressed="${m.lvl === i}">${t}</button>`).join('')}</div>
  <label class="sw"><input type="checkbox" id="s-two" data-act="two" ${m.two ? 'checked' : ''}>${tr('Две поломки сразу', 'Two faults at once')}</label>
  <label class="sw"><input type="checkbox" id="s-any" data-act="any" ${m.any ? 'checked' : ''}>${tr('Любой клиент и любая тема, даже незнакомые', 'Any client and any topic, even ones you haven\'t met')}</label>
  ${wildPool().length ? `<button class="btn" data-act="wild">${tr('Принять звонок', 'Take a call')}</button>` : `<p>${tr('Пока никто не звонит: закрой первый тикет, и клиент запомнит твой номер.', 'Nobody is calling yet. Close your first ticket and the client will save your number.')}</p>`}<p class="sm dim">${tr(`Уверенно решено ${seen} из ${all.length} дежурных поломок${due ? `, пора повторить ${due}` : ''}. Нерешённые вернутся завтра, решённые реже.`, `Solved with confidence: ${seen} of ${all.length} on-call faults${due ? `, ${due} due for review` : ''}. Missed ones come back tomorrow, solved ones less often.`)}</p></div>`; setTimeout(warm, 80);
}

/* ---- карточки ---- */
const KIND = { line: ['Найди строку', 'Find the line'], read: ['Прочитай вывод', 'Read the output'], pairs: ['Соедини', 'Match them'], sit: ['Случай', 'Situation'], cap: ['Захват', 'Capture'] }, KTXT = { line: ['В конфигурации одна ошибка. Ткни в неё.', 'One mistake in the config. Tap it.'], read: ['Вывод команды и четыре версии.', 'Command output and four theories.'], pairs: ['Симптом слева, причина справа.', 'Symptom on the left, cause on the right.'], sit: ['Короткий случай с работы и четыре решения.', 'A short case from work and four ways to act.'], cap: ['Несколько кадров с провода и вопрос к ним.', 'A few frames off the wire and a question about them.'] }, KS = () => Object.keys(KIND).filter(k => CARDS[k]?.length);
const cst = () => doc('cards')?.m || {};
function drawCards() {
  const m = cst(), now = dayN(), cnt = k => { const L = CARDS[k]; const z = L.filter(c => m[c.id]?.[0] > 0).length; return tr(`изучено ${z} из ${L.length}`, `${z} of ${L.length} learned`); }, due = Object.values(m).filter(c => c[1] <= now).length;
  app.innerHTML = `<div class="wrap pg"><div><h1>${tr('Карточки', 'Cards')}</h1><p style="margin-top:8px">${tr('Пара минут в автобусе: восемь карточек вперемешку.', 'A couple of minutes on the bus: eight mixed cards.')}${due ? tr(` На повторение ждут ${due}.`, ` ${due} due for review.`) : ''}</p></div><button class="btn" data-act="quiz:mix">${tr('Начать разминку', 'Start a warm-up')}</button>
  <div><button class="tk" data-act="themes"><span class="n">${ic('learn')}</span><span><b>${tr('По темам', 'By topic')}</b><span class="sm dim">${tr('ACL, OSPF, Wi-Fi, QoS и остальные. Там же тикеты и звонки.', 'ACLs, OSPF, Wi-Fi, QoS and the rest. Tickets and calls too.')}</span></span><span class="sm dim">${tr(plur(TH.L.length, 'тема', 'темы', 'тем'), en(TH.L.length, 'topic'))}</span></button>${KS().map(k => `<button class="tk" data-act="quiz:${k}"><span class="n">${ic({ line: 'term', read: 'check', pairs: 'cards', sit: 'hint', cap: 'dn' }[k])}</span><span><b>${tr(...KIND[k])}</b><span class="sm dim">${tr(...KTXT[k])}</span></span><span class="sm dim">${cnt(k)}</span></button>`).join('')}<button class="tk" data-go="calc"><span class="n"><span class="ic">${window.CALC.icon}</span></span><span><b>${tr('Подсети и IPv6', 'Subnetting and IPv6')}</b><span class="sm dim">${tr('Адреса и маски на скорость. Вопросы не кончаются.', 'Addresses and masks against the clock. Endless questions.')}</span></span><span></span></button></div></div>`;
}
function take(k, n, tp) { const seen = {}, nd = t => seen[t] ??= lean(t), m = cst(), now = dayN(), L = shuf(tp ? cardsOf(tp, k) : (CARDS[k] || []).map(c => ({ ...c, k }))), w = c => m[c.id] ? m[c.id][1] <= now ? 0 : 9 + m[c.id][0] : c.lvl - 1.5 * nd(c.topic); return L.sort((a, b) => w(a) - w(b)).slice(0, n); }
function startQuiz(k, tp) { const dy = k === 'day', mix = dy || k === 'mix'; if (dy) k = 'mix'; Q = { day: dy, tp, list: tp ? shuf(take(mix ? '' : k, 8, tp)) : mix ? shuf([...take('line', CARDS.cap?.length ? 2 : 3), ...take('read', CARDS.sit?.length ? 2 : 3), ...take('sit', 1), ...take('cap', 1), ...take('pairs', 2)]).slice(0, dy && left(2) || 8) : take(k, k === 'pairs' ? 4 : 8), i: 0, ok: 0, xp: 0, kind: k }; if (view === 'quiz') drawQuiz(); else location.hash = 'quiz'; }
/* ширина вывода в знаках: на узком экране шрифт уменьшается, чтобы конец строки был виден */
const cols = a => `--n:${Math.max(...a.map(l => l.length))}`, low = t => /^([А-ЯЁ][а-яё ]|[A-Z][a-z]|A )/.test(t) ? t[0].toLowerCase() + t.slice(1) : t;
function drawQuiz() {
  const c = Q.list[Q.i], head = top(`${Q.i + 1} ${tr('из', 'of')} ${Q.list.length}`, 'qout') + `<div class="bar" style="border-radius:0"><i style="width:${Q.i / Q.list.length * 100}%"></i></div>`; let b = '';
  if (c.k === 'line') b = `<h2>${esc(c.say)}</h2><p class="dim sm" style="margin-top:6px">${tr('Ткни в неверную строку', 'Tap the wrong line')}</p>${c.blocks.map((x, i) => `<div class="code" style="${cols(x.t)}"><b>${esc(x.h)}</b>${x.t.map((l, j) => `<button data-l="${i}:${j}">${esc(l)}</button>`).join('')}</div>`).join('')}`;
  else if (c.k === 'read') { Q.op = shuf([0, 1, 2, 3]); b = `<h2>${esc(c.q)}</h2><div class="code" style="${cols(c.out.split('\n'))}"><b>${esc(c.dev)} ${esc(c.cmd)}</b><pre style="margin:0;padding:4px 12px 10px;font-family:var(--mono);line-height:1.42">${esc(c.out)}</pre></div><div class="opt">${Q.op.map(i => `<button data-o="${i}">${esc(c.a[i])}</button>`).join('')}</div>`; }
  else if (c.k === 'cap') { Q.op = shuf([0, 1, 2, 3]); b = `<h2>${esc(c.q)}</h2><p class="dim sm" style="margin-top:6px">${esc(c.at)}. ${tr('Кадр можно раскрыть.', 'Tap a frame to open it.')}</p>${CAP.card(c)}<div class="opt">${Q.op.map(i => `<button data-o="${i}">${esc(c.a[i])}</button>`).join('')}</div>`; }
  else if (c.k === 'sit') { Q.op = shuf([0, 1, 2, 3]); b = `<h2 class="sit">${esc(c.say)}</h2><div class="opt">${Q.op.map(i => `<button data-o="${i}">${esc(c.a[i])}</button>`).join('')}</div>`; }
  else { const n = c.p.map((_, i) => i), r = shuf(n), l = shuf(n); b = `<h2>${esc(c.title)}</h2><p class="dim sm" style="margin-top:6px">${tr('Слева', 'Left')}: ${esc(low(c.l))}. ${tr('Справа', 'Right')}: ${esc(low(c.r))}.</p><div class="pr">${n.map(i => `<button data-a="${l[i]}">${esc(c.p[l[i]][0]).replace(/:(?=[\da-f])/g, ':<wbr>')}</button><button data-b="${r[i]}">${esc(c.p[r[i]][1]).replace(/:(?=[\da-f])/g, ':<wbr>')}</button>`).join('')}</div>`; Q.sel = null; Q.left = c.p.length; Q.miss = 0; }
  app.innerHTML = head + `<div class="wrap" style="padding-top:18px">${b}<div id="q-end"></div></div>`; app.scrollTop = 0;
}
app.addEventListener('click', e => {
  if (!Q || Q.done) return; const b = e.target.closest('[data-l],[data-o],[data-a],[data-b]'); if (!b) return; const c = Q.list[Q.i], d = b.dataset;
  if (d.l) { const bad = c.bad.map(x => x.join(':')), ok = bad.includes(d.l); if (!ok) b.className = 'w'; for (const x of bad) app.querySelector(`[data-l="${x}"]`).className = 'r'; return judge(ok, `<p class="sm dim">${tr('Верно так:', 'It should be:')}</p><pre class="fx">${esc(c.fix)}</pre><p>${esc(c.why)}</p>`); }
  if (d.o) { const ok = d.o === '0'; if (!ok) b.className = 'w'; app.querySelector('[data-o="0"]').className = 'r'; return judge(ok, `${!ok && c.no ? `<p><b>${tr('Почему не это: ', 'Why not this: ')}</b>${esc(c.no[d.o - 1])}</p>` : ''}<p>${esc(c.why)}</p>`); }
  if (b.classList.contains('r')) return; const side = d.a ? 'a' : 'b', v = d.a || d.b; if (!Q.sel || Q.sel.side === side) { app.querySelector('.pr .s')?.classList.remove('s'); b.classList.add('s'); Q.sel = { side, v, b }; return; }
  const s = Q.sel; Q.sel = null; s.b.classList.remove('s'); if (s.v === v) { s.b.className = b.className = 'r'; if (!--Q.left) /* пары встают в одну строку, чтобы их можно было перечитать */ { const G = $('.pr', app); for (const i of c.p.keys()) G.append($(`[data-a="${i}"]`, G), $(`[data-b="${i}"]`, G)); G.classList.add('ok'); } if (!Q.left) judge(!Q.miss, `<p>${Q.miss ? tr('Ошибок: ' + Q.miss + '. Набор вернётся завтра.', en(Q.miss, 'mistake') + '. This set comes back tomorrow.') : tr('Все пары с первого раза.', 'Every pair on the first try.')}</p>`); } else { Q.miss++; for (const x of [s.b, b]) { x.classList.add('w'); setTimeout(() => x.classList.remove('w'), 500); } }
});
/* карточки с клавиатуры: цифры выбирают ответ, пробел или Enter ведёт дальше */
function quizKey(e) { const n = app.querySelector('[data-act=qnext]'); if (n && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); return n.click(); } const b = /^[1-9]$/.test(e.key) && app.querySelectorAll('.opt [data-o]')[e.key - 1]; if (b) b.click(); }
function judge(ok, h) {
  const c = Q.list[Q.i], m = { ...cst() }, o = m[c.id]?.[0] || 0, b = ok ? Math.min(4, o + 1) : 0, xp = ok ? 3 * c.lvl : 0; m[c.id] = [b, dayN() + [1, 3, 7, 16, 35][b]]; put('cards', { m }); bump(2); gain(xp, c.topic, ok); Q.done = 1; Q.ok += ok; Q.xp += xp;
  $('#q-end').innerHTML = `<div class="hint" style="margin-top:16px;display:grid;gap:8px"><h3>${ok ? tr('Верно', 'Right') : tr('Мимо', 'Missed')}</h3>${h}</div><button class="btn" style="margin-top:14px;width:100%" data-act="qnext">${tr('Дальше', 'Next')}</button>`; $('#q-end').scrollIntoView({ block: 'end', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
}
function endQuiz() { app.innerHTML = top(Q.tp ? thn(Q.tp) : tr('Разминка', 'Warm-up'), 'qout') + `<div class="wrap pg"><h1>${Q.ok} ${tr('из', 'of')} ${Q.list.length}</h1><p>+${Q.xp} ${tr('опыта. Ошибки вернутся завтра.', 'XP. Missed cards come back tomorrow.')}</p>${rankBar()}<div class="row"><button class="btn alt" data-act="qout">${tr('Хватит', 'Enough')}</button><button class="btn" data-act="quiz:${Q.kind}${Q.tp ? ':' + Q.tp : ''}">${tr('Ещё раз', 'Again')}</button></div></div>`; Q.done = 1; }

/* ---- темы ---- */
/* Всё по одной теме в одном месте и без очереди. Списки тем: themes.js. Пройденное вне сюжета лежит в документе free: { тикет: звёзды + 1 } */
let THB = 'clients', TB = 'topics';
const thn = id => tr(TH.by[id][1], TH.by[id][2]), freeSt = id => doc('free')?.m?.[id] || 0, pillN = t => `<span class="new">${t}</span>`;
const ticketsOf = id => CL.flatMap(c => c.tasks.map((t, i) => ({ c, i, t })).filter(x => TH.has(id, RT(x.t.topic)))).map(x => { const d = cdoc(x.c.id), past = x.i < d.k && d.redo !== x.t.id, f = freeSt(x.t.id); return { ...x, now: x.i === d.k, done: past || f > 0, st: Math.max(past ? d.st[x.t.id] || 0 : 0, f - 1), fresh: TH.newT(x.t.id) && !past && !f }; });
const callsOf = id => { const own = myNet(); return [...(own ? own.wild.map(w => ({ cl: own, w })) : []), ...CL.flatMap(cl => (cl.wild || []).map(w => ({ cl, w })))].filter(x => TH.has(id, RT(x.w.topic))); };
const cardsOf = (id, k) => (k ? [k] : KS()).flatMap(q => CARDS[q].filter(c => TH.has(id, RT(c.topic))).map(c => ({ ...c, k: q })));
/* сколько ответов по теме и сколько верных */
const scoreOf = id => Object.entries(me().top).reduce((s, [t, a]) => TH.has(id, RT(t)) ? [s[0] + a[0], s[1] + a[1]] : s, [0, 0]), weakT = a => a[1] > 2 && a[0] / a[1] < .6;
const newIn = id => ticketsOf(id).filter(x => x.fresh).length, allNew = () => CL.flatMap(c => c.tasks.filter((t, i) => i >= cdoc(c.id).k && TH.newT(t.id) && !freeSt(t.id))).length;
const themeCard = () => { const n = allNew(); return `<button class="thc" data-act="themes"><span><b>${tr('Темы', 'Topics')}</b><span class="sm dim">${tr('Любой тикет, звонок или карточка сразу, без очереди', 'Any ticket, call or card right away, in any order')}</span></span>${n ? pillN(tr(plur(n, 'новый тикет', 'новых тикета', 'новых тикетов'), en(n, 'new ticket'))) : ''}</button>`; };
function drawThemes() {
  const m = cst(), row = id => { const T_ = ticketsOf(id), W = callsOf(id).length, C = cardsOf(id), n = newIn(id), z = C.filter(c => m[c.id]?.[0] > 0).length, w = weakT(scoreOf(id)); return `<button class="th" data-act="theme:${id}"><span><b>${esc(thn(id))}</b><span class="sm dim">${[T_.length ? tr(`тикеты ${T_.filter(x => x.done).length} из ${T_.length}`, `tickets ${T_.filter(x => x.done).length} of ${T_.length}`) : '', W ? tr(`звонки ${W}`, `calls ${W}`) : '', C.length ? tr(`карточки ${z} из ${C.length}`, `cards ${z} of ${C.length}`) : ''].filter(Boolean).map(q => q.replace(/ /g, '\u00a0')).join(', ')}</span></span><span class="pl">${w ? `<span class="weak">${tr('слабая', 'weak')}</span>` : ''}${n ? pillN(tr(`${n} ${plur(n, 'новый', 'новых', 'новых').split(' ')[1]}`, `${n} new`)) : C.length && C.every(c => TH.newC(c.id) && !m[c.id]) ? pillN(tr('новая', 'new')) : ''}</span></button>`; };
  app.innerHTML = top(tr('Темы', 'Topics'), 'thback') + `<div class="wrap" style="padding-top:18px"><p>${tr('Выбери тему: внутри все её тикеты, звонки и карточки. Замков нет, сюжет клиентов от этого не сдвигается.', 'Pick a topic to see all its tickets, calls and cards. Nothing is locked, and the client stories stay where you left them.')}</p>${TH.S.map(s => `<section class="ths"><h2>${tr(s[0], s[1])}</h2>${s[2].map(t => row(t[0])).join('')}</section>`).join('')}</div>`;
}
/* из сюжета клиента очередной тикет открывается как в сюжете, остальные отдельно */
const tkAct = (x, id) => x.now ? 'story:' + x.c.id : `free:${x.c.id}:${x.i}:${id}`;
function drawTheme() {
  const id = view.slice(2), m = cst(), M = me(), F = frees(), a = scoreOf(id), L = ticketsOf(id).sort((x, y) => x.done - y.done || x.t.lvl - y.t.lvl || x.c.order - y.c.order || x.i - y.i), W = callsOf(id), ok = W.filter(x => M.wild[x.w.id]?.[0] > 0).length, C = cardsOf(id), ln = C.filter(c => m[c.id]?.[0] > 0).length;
  app.innerHTML = top(thn(id), 'thback') + `<div class="wrap" style="padding-top:18px">${a[1] ? `<p class="sm dim">${tr(`Верных ответов по теме: ${a[0]} из ${a[1]}`, `Right answers on this topic: ${a[0]} of ${a[1]}`)}${weakT(a) ? tr('. Тема слабая, порешай ещё.', '. This is a weak topic, keep at it.') : '.'}</p>` : ''}
  ${L.length ? `<section class="ths"><h2>${tr('Тикеты', 'Tickets')}</h2>${L.map(x => `<button class="tk${x.done ? ' ok' : ''}" data-act="${tkAct(x, id)}"><span class="n">${x.i + 1}</span><span><b>${esc(x.t.title)}</b><span class="sm dim">${esc(x.c.name)}, ${LV(x.t.lvl)}${x.now ? tr(', следующий в сюжете', ', next in the story') : ''}</span></span>${(x.now ? cdoc(x.c.id).cur : F[x.t.id]) ? `<span class="sm" style="color:var(--y)">${tr('в работе', 'in progress')}</span>` : x.done ? starsOf(x.st) : x.fresh ? pillN(tr('новый', 'new')) : '<span></span>'}</button>`).join('')}</section>` : ''}
  ${W.length ? `<section class="ths"><h2>${tr('Звонки', 'Calls')}</h2><p class="sm dim">${tr(`Случайная поломка по теме у любого клиента. Уверенно решено ${ok} из ${W.length}.`, `A random fault on this topic at any client. Solved with confidence: ${ok} of ${W.length}.`)}</p><button class="btn alt" data-act="tcall:${id}">${tr('Принять звонок', 'Take a call')}</button></section>` : ''}
  ${C.length ? `<section class="ths"><h2>${tr('Карточки', 'Cards')}</h2><p class="sm dim">${tr(`Изучено ${ln} из ${C.length}.`, `${ln} of ${C.length} learned.`)}</p><button class="btn alt" data-act="quiz:mix:${id}">${C.length > 1 ? tr(`Решать вперемешку, ${Math.min(8, C.length)}`, `Mixed set of ${Math.min(8, C.length)}`) : tr('Решать', 'Start')}</button><div class="kd">${KS().map(k => [k, C.filter(c => c.k === k)]).filter(q => q[1].length).map(([k, q]) => { const n = q.filter(c => TH.newC(c.id) && !m[c.id]).length; return `<button class="th" data-act="quiz:${k}:${id}"><span><b>${tr(...KIND[k])}</b><span class="sm dim">${tr(`изучено ${q.filter(c => m[c.id]?.[0] > 0).length} из ${q.length}`, `${q.filter(c => m[c.id]?.[0] > 0).length} of ${q.length} learned`)}</span></span>${n ? pillN(tr(`${n} ${plur(n, 'новая', 'новые', 'новых').split(' ')[1]}`, `${n} new`)) : ''}</button>`; }).join('')}</div></section>` : ''}
  ${id === 'ip' || id === 'ipv6' ? `<button class="th" data-go="calc"><span><b>${tr('Подсети и IPv6', 'Subnetting and IPv6')}</b><span class="sm dim">${tr('Адреса и маски на скорость', 'Addresses and masks against the clock')}</span></span></button>` : ''}</div>`;
}
/* после тикета из «Тем»: следующий нерешённый в той же теме */
const nextIn = (id, was) => { const x = ticketsOf(id).filter(x => !x.done && !x.now && x.t.id !== was).sort((a, b) => a.t.lvl - b.t.lvl || a.c.order - b.c.order)[0]; return x ? `<button class="btn" data-act="${tkAct(x, id)}">${tr('Следующий тикет', 'Next ticket')}</button>` : ''; };

/* ---- прогресс ---- */
function examDate() {
  const x = exam(); if (!x) return ''; const n = daysTo(x.d), late = x.id === 'ccna' && x.d > '2027-02-02';
  return `<label class="exd">${tr('Дата', 'Date')}<input type="date" id="ex-d" value="${esc(x.d)}"></label>${n < 0 ? `<p class="sm dim">${tr('Эта дата уже прошла. Впиши новую или выбери другой экзамен.', 'That date has passed. Enter a new one or pick another exam.')}</p>` : late ? `<p class="sm dim">${tr('В феврале 2027 CCNA переходит на версию 2.0. Список ниже для версии 1.1, сверь темы на сайте Cisco.', 'CCNA moves to version 2.0 in February 2027. The list below is for 1.1, so check the topics on the Cisco site.')}</p>` : n >= 0 ? `<p class="sm dim">${n ? tr(`Осталось ${plur(n, 'день', 'дня', 'дней')}.`, `${en(n, 'day')} to go.`) : tr('Экзамен сегодня. Удачи!', 'The exam is today. Good luck!')}</p>` : ''}`;
}
/* все темы экзамена, и нетронутые тоже: честная картина, а не только то, что уже решалось */
function domains(id) {
  const S = EX.stat(id, me().top, HAVE()); S.forEach((d, i) => d.subs.forEach((q, j) => { q.to = TH.near(EX.X[id].D[i][3][j][2], HAVE()); })); const all = S.flatMap(d => d.subs), met = all.filter(q => q.met).length, weak = q => q.all > 2 && q.ok / q.all < .6;
  return `<section class="dm"><h2>${EX.X[id].n} ${EX.X[id].v.split(' ')[1]}</h2><p class="sm dim">${tr(`Встречалось ${met} из ${plur(all.length, 'темы', 'тем', 'тем')}. Проценты: доля раздела на экзамене.`, `${met} of ${all.length} topics met so far. Percentages are each domain's share of the exam.`)}</p>${S.map(d => { const m = d.subs.filter(q => q.met).length; return `<details data-dm="${id}:${esc(d.n[1])}"><summary><span><b>${esc(tr(...d.n))}</b><span class="sm dim">${m ? tr(`встречалось ${m} из ${d.subs.length}`, `${m} of ${d.subs.length} met`) : tr('ещё не встречалось', 'not met yet')}${d.subs.some(weak) ? tr(`, слабых ${d.subs.filter(weak).length}`, `, ${d.subs.filter(weak).length} weak`) : ''}</span><span class="bar"><i style="width:${m / d.subs.length * 100}%"></i></span></span><span class="pc">${d.w}%</span></summary><ul>${d.subs.map(q => `<li class="${q.met ? weak(q) ? 'w' : 'y' : ''}"><i></i>${q.to ? `<button class="lk" data-act="theme:${q.to}">${esc(tr(...q.n))}</button>` : `<span>${esc(tr(...q.n))}</span>`}<span class="sm dim">${q.met ? tr(`${q.ok} из ${q.all}`, `${q.ok} of ${q.all}`) : q.has ? tr('ещё не встречалась', 'not met yet') : tr('ещё не встречалась, в игре пока нет', 'not met yet, not in the game so far')}</span></li>`).join('')}</ul></details>`; }).join('')}</section>`;
}
/* перерисовать, не закрывая раскрытое и не прыгая */
function redo() { const y = app.scrollTop, o = new Set([...app.querySelectorAll('[data-dm][open]')].map(e => e.dataset.dm)), a = document.activeElement?.dataset?.act; drawMe(); for (const e of app.querySelectorAll('[data-dm]')) e.open = o.has(e.dataset.dm); app.scrollTop = y; if (a) app.querySelector(`[data-act="${a}"]`)?.focus({ preventScroll: true }); }
app.addEventListener('change', e => { if (e.target.id === 'ex-d') { setExam({ d: e.target.value }); redo(); } });
function drawMe() {
  const fr = CL.reduce((a, c) => a + c.tasks.filter((t, i) => i >= cdoc(c.id).k && freeSt(t.id)).length, 0), m = me(), tp = Object.entries(m.top).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]), st = CL.reduce((a, c) => a + Object.values(cdoc(c.id).st).reduce((x, y) => x + y, 0), 0), tot = CL.reduce((a, c) => a + c.tasks.length, 0), done = CL.reduce((a, c) => a + cdoc(c.id).k, 0), D = [...Array(14)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 13 + i); return day(d); });
  app.innerHTML = `<div class="wrap pg"><h1>${tr('Прогресс', 'Progress')}</h1>${rankBar()}<p>${tr(`Закрыто ${done} из ${tot} тикетов, звёзд ${st} из ${tot * 3}, звонков на дежурстве ${m.calls || 0}.`, `${done} of ${tot} tickets closed, ${st} of ${tot * 3} stars, ${en(m.calls || 0, 'on-call ticket')}.`)}${fr ? tr(` Вне сюжета, из «Тем»: ${plur(fr, 'тикет', 'тикета', 'тикетов')}.`, ` Outside the story, from Topics: ${en(fr, 'ticket')}.`) : ''}</p><div><p class="sm dim" style="margin-bottom:6px">${tr('Последние две недели', 'Last two weeks')}</p><div class="day">${D.map(d => `<i class="${m.days[d] ? 'y' : ''}" title="${d}"></i>`).join('')}</div></div>
  <section class="ex"><h2>${tr('Экзамен', 'Exam')}</h2><p class="sm dim">${tr('Дата не обязательна. С ней «Сегодня» чаще берёт новые и слабые темы экзамена.', 'The date is optional. With an exam set, Today leans to its new and weak topics.')}</p><div class="seg" role="group" aria-label="${tr('Экзамен', 'Exam')}">${[['', tr('Нет', 'None')], ...Object.entries(EX.X).map(([k, x]) => [k, x.n])].map(([k, n]) => `<button data-act="exam:${k}" aria-pressed="${(exam()?.id || '') === k}">${n}</button>`).join('')}</div>${examDate()}</section>
  ${domains(exam()?.id || 'ccna')}${exam() && exam().id !== 'ccna' ? `<details data-dm="ccna-topics"><summary>${tr('Темы CCNA v1.1', 'CCNA v1.1 topics')}</summary>${domains('ccna')}</details>` : ''}
  ${tp.length ? `<details class="all" data-dm="all-topics"><summary>${tr(`Все темы, что встречались: ${tp.length}, слабые сверху`, `All topics met so far: ${tp.length}, weakest first`)}</summary><div class="top3">${tp.map(([t, a]) => `<div><span>${esc(tr(t, TE[t] || t))}</span><span class="bar"><i style="width:${a[0] / a[1] * 100}%"></i></span><span>${a[0]} ${tr('из', 'of')} ${a[1]}</span></div>`).join('')}</div></details>` : ''}
  <div class="seg" role="group" aria-label="Language">${[['en', 'English'], ['ru', 'Русский']].map(l => `<button data-act="lang:${l[0]}" aria-pressed="${window.LANG === l[0]}">${l[1]}</button>`).join('')}</div>
  <label class="sw"><input type="checkbox" id="s-chips" data-act="chips" ${m.chips ? 'checked' : ''}>${tr('Кнопки с вариантами команд в консоли', 'Command suggestion buttons in the console')}</label>${cloud ? cloud.panel() : '<p class="sm dim">' + esc(NOTE()) + '</p>'}</div>`;
}

const hot = window.claude?.hot; hot?.snapshot?.(() => { keep(); return { h: T ? T.mode === 'story' ? 'c-' + T.cl.id : T.mode === 'proj' ? 'p-kettle2' : T.tp ? 't-' + T.tp : T.L ? 'learn' : 'shift' : view }; });
window.CALC.init({ app, top, ic, doc, put, gain: (...a) => { bump(3); return gain(...a); }, go, rankBar }); const start = d => { if (d?.h && d.h !== 'quiz' && !location.hash) history.replaceState(null, '', '#' + d.h); const back = location.hash === '#ticket' && conSaved(); applyLang(); route(); if (back) { BOOT = 1; open(back.mode, ...(back.mode === 'story' ? [back.id] : [])); } connect().catch(() => {}); };
/* свежую версию берём при возвращении, после паузы с первым касанием или клавишей и раз в 45 секунд, пока играют */
const again = ms => { if (!document.hidden && Date.now() - (Sync.last || 0) > ms) pull(); }; let hand = Date.now();
addEventListener('pagehide', () => { keep(); conKeep(); flush(); }); /* Ctrl+W в консоли стирает слово, а в браузере закрывает вкладку: переспросим */ addEventListener('beforeunload', e => { if (T && !T.closed && pty()) { e.preventDefault(); e.returnValue = ''; } }); document.addEventListener('visibilitychange', () => { if (document.hidden) { keep(); conKeep(); flush(); } else again(5000); }); addEventListener('focus', () => again(5000));
for (const e of ['keydown', 'pointerdown']) addEventListener(e, () => { const d = Date.now() - hand; hand = Date.now(); if (d > 30000) again(5000); }, true);
setInterval(() => { if (Date.now() - hand < 6e5) again(45000); }, 15000);
if (hot?.ready) hot.ready(start); else start(hot?.data);
window.GAME = { get T() { return T; }, S, open, go, pool: () => wildPool() };
}

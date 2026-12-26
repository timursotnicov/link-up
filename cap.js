/* Захват пакетов. Кадры не заготовлены: действие проходит через Net.fwd, и каждый переход пакета через this.tap
   становится кадрами на линиях, с ARP, метками 802.1Q и рассылкой незнакомых MAC. Внизу окно «Захват» и карточки. */
(function (G) {
'use strict';
const S = G.NetSim, { ip2n, n2ip, isIp, inNet, shIf, base, is6, isIp6, can6, lla } = S, tr = (ru, en) => G.LANG === 'ru' ? ru : en;
const ALL = 'ffff.ffff.ffff', ZERO = '0000.0000.0000', hx = (n, l = 4) => '0x' + (n >>> 0).toString(16).padStart(l, '0'), v6 = f => !!f.ip && is6(f.ip.src), M6 = ip => { const h = (ip2n(ip) & 0xffffffffn).toString(16).padStart(8, '0'); return '3333.' + h.slice(0, 4) + '.' + h.slice(4); }, SNM = ip => can6('ff02::1:ff' + (ip2n(ip) & 0xffffffn).toString(16).padStart(6, '0').replace(/^(..)/, '$1:')), rv6 = x => ip2n(x).toString(16).padStart(32, '0').split('').reverse().join('.') + '.ip6.arpa', colon = m => m.replace(/\./g, '').match(/../g).join(':');

/* ---------- провод: что проходит по линиям ---------- */
class Wire {
  constructor(net) { this.net = net; this.t = 0; this.arp = {}; this.cnt = {}; this.ses = new Set(); this.cold = {}; }
  num(k, from = 1) { return this.cnt[k] = (this.cnt[k] ?? from - 1) + 1; }
  id(n) { return this.num('id' + n, this.net.d[n].idx * 1807 % 40000 + 257) % 65536; }
  pc(n) { return !!this.net.d[n].pc; }
  os(n) { return !this.pc(n) ? 'ios' : this.net.b.dev[n].os || (this.net.d[n].t === 'p' ? 'win' : 'linux'); }
  mac(f) { return this.net.mac(f.dev, f.par || f.n); }
  get busy() { for (const s of this.ses) if (s.on) return true; for (const n in this.cold) if (this.isCold(n)) return true; return false; }
  /* pt: «PC1|Ethernet0» или «R1|GigabitEthernet0/0.10»; ip: только IPv4, как Embedded Packet Capture */
  open(pt, o = {}) {
    const m = /^(.+?)(?:\.(\d+))?$/.exec(pt.split('|')[1]), s = { pt: pt.split('|')[0] + '|' + (m[2] ? m[1] : pt.split('|')[1]), sub: m[2] ? this.net.S.iface(pt.split('|')[0], pt.split('|')[1])?.vlan : 0, ev: [], on: 1, ...o };
    if (!Object.keys(this.cold).some(n => this.isCold(n))) this.arp = {}; this.ses.add(s); return s;
  }
  close(s) { s.on = 0; this.ses.delete(s); }

  /* ----- L2 ----- */
  isCold(n) { const c = this.cold[n]; if (c && Date.now() - c.at > 6e4) delete this.cold[n]; return !!this.cold[n]; }
  clear(n) { this.cold[n] = { at: Date.now(), s: new Set() }; }
  /* видит ли таблица MAC этот адрес: после очистки он появляется, только когда устройство само что-то отправит */
  knows(n, v, mac, infra) { return !this.isCold(n) || infra || this.cold[n].s.has(v + mac); }
  blocked(n, i, v) { const c = this.net.cg(n, i), k = v + n; return (this.alt[k] ||= new Set(this.net.stp(v, n).E.filter(e => e.n === n && e.st !== 'FWD').map(e => e.i))).has(c && this.net.chan(n, i) === 'P' ? 'Port-channel' + c.g : i); }
  /* дерево рассылки от интерфейса f: по каким линиям и с какой меткой кадр разойдётся */
  tree(f, stp = true) {
    const N = this.net, E = [], q = [], seen = new Set();
    /* по воздуху: от точки или контроллера к клиенту. В захвате клиента это обычный Ethernet, как показывает карта Wi-Fi */
    const air = (n, c, v, par) => { if (c === f.dev || f.air && N.air[f.dev]?.p2p && N.air[c].p2p) return; const own = N.l3[c][0]; E.push({ n, i: 'Radio0', d: c, j: 'Ethernet0', tag: null, v, par, ...(own?.up ? { own } : {}) }); };
    const tx = (n, i, tag, v, par) => {
      if (!N.up(n, i) || N.sus(n, i) || N.psDrop(n, i)) return; const p = N.peer[n + '|' + i], e = { n, i, d: p.d, j: p.i, tag, v, par }; E.push(e); if (N.psDrop(p.d, p.i)) return; if (N.d[p.d].lap && N.air) N.airTag(p.d, tag, c => air(p.d, c, v, e));
      if (N.isSwp(p.d, p.i)) { const w = N.vlanIn(p.d, p.i, tag); if (!w) return; e.w = w; if (stp && !N.d[p.d].dumb && this.blocked(p.d, p.i, w) || seen.has(p.d + '|' + w)) return; seen.add(p.d + '|' + w); q.push([p.d, w, p.i, e]); const x = N.l3[p.d].find(x => x.kind === 'svi' && x.vlan === w && x.up); if (x) e.svi = x; return; }
      if (N.sw(n) && N.d[p.d].behind) for (const b of N.ends(n, i)) if (b !== p.d && !N.psDrop(n, i, b)) { const o = N.l3[b][0]; if (o?.up && tag == null) E.push({ ...e, d: b, j: 'Ethernet0', own: o }); }
      const own = N.l3[p.d].find(x => tag == null ? x.kind === 'sub' && x.par === p.i && x.natv : x.kind === 'sub' && x.par === p.i && x.vlan === tag && !x.natv) || (tag == null ? N.l3[p.d].find(x => x.n === p.i && x.kind === 'phys') : null); if (own?.up && !(own.kind === 'phys' && N.d[p.d].phone && tag != null)) e.own = own;
    };
    const aw = N.d[f.dev].wifi && N.air?.[f.dev];
    if (N.d[f.dev].wifi) {
      if (!aw?.ok) return E; f = { ...f, air: 1 }; const e = { n: f.dev, i: 'Ethernet0', d: aw.local ? aw.ap : aw.wlc, j: 'Radio0', tag: null, v: null, par: null, w: aw.local ? undefined : aw.vlan }; E.push(e);
      if (aw.local) { N.airTag(aw.ap, aw.tag, c => air(aw.ap, c, null, e)); tx(aw.ap, 'Ethernet0', aw.tag, null, e); } else { seen.add(aw.wlc + '|' + aw.vlan); const x = N.l3[aw.wlc].find(x => x.kind === 'svi' && x.vlan === aw.vlan && x.up); if (x) e.svi = x; q.push([aw.wlc, aw.vlan, null, e]); }
    } else if (f.kind === 'svi') { seen.add(f.dev + '|' + f.vlan); q.push([f.dev, f.vlan, null, null]); } else tx(f.dev, f.par || f.n, f.kind === 'sub' && !f.natv ? f.vlan : null, null, null);
    while (q.length) { const [n, v, from, par] = q.shift(), po = new Set(from && N.cg(n, from) ? [N.cg(n, from).g] : []); if (N.d[n].wlc && N.air) N.airCen(n, v, c => air(n, c, v, par)); for (const i of N.swPorts(n)) { if (i === from || stp && !N.d[n].dumb && this.blocked(n, i, v)) continue; const c = N.cg(n, i); if (c && po.has(c.g)) continue; const t = N.tagOut(n, i, v); if (t === undefined || !N.up(n, i)) continue; if (c) po.add(c.g); tx(n, i, t, v, par); } }
    return E;
  }
  /* кадр pay от интерфейса f. to: интерфейс получателя или null для широковещательного. Возвращает интерфейсы, до которых он дошёл */
  send(f, dst, to, pay, src = this.mac(f), guard) {
    const N = this.net, k = f.dev + '|' + f.n; let E = this.trees[k] ||= this.tree(f); const at = e => e.own === to || e.svi === to;
    if (to && !E.some(at)) { E = this.trees[k + '!'] ||= this.tree(f, false); }
    const way = new Set(); for (let e = to && E.find(at); e; e = e.par) way.add(e); const got = [], fr = { src, dst, ...pay }, infra = !to || !this.pc(to.dev), ok = new Set([null]), learn = (n, v) => { if (v && this.isCold(n)) this.cold[n].s.add(v + src); };
    if (f.kind === 'svi') learn(f.dev, f.vlan);
    for (const e of E) {
      if (!ok.has(e.par)) continue; if (e.v && to && way.size && !way.has(e) && this.knows(e.n, e.v, dst, infra)) continue; /* адрес известен: кадр идёт только в его порт */
      this.put(e, fr); if (e.own) got.push(e.own); if (e.svi) got.push(e.svi); if (guard?.(e)) continue; learn(e.d, e.w); ok.add(e);
    }
    return got;
  }
  /* кадр на линии: его видят оба конца и порт назначения SPAN */
  put(e, fr) {
    const N = this.net; this.t += .00004 + (this.num('j') * 37 % 23) / 1e6; const base = flen(fr), F = { ...fr }, list = [];
    const see = (pt, tag, len, dir) => list.push([pt, tag, len, dir]);
    see(e.n + '|' + e.i, e.tag, this.pc(e.n) ? base + (e.tag ? 4 : 0) : Math.max(60, base) + (e.tag ? 4 : 0), 'out'); see(e.d + '|' + e.j, e.tag, Math.max(60, base) + (e.tag ? 4 : 0), 'in');
    for (const [n, i, dir, v] of [[e.n, e.i, 'tx', e.v], [e.d, e.j, 'rx', e.w]]) if (N.sw(n)) for (const s of Object.values(N.spans(n))) {
      const p = s.dst && N.peer[n + '|' + s.dst]; if (!p || !N.up(n, s.dst)) continue; const c = N.cg(n, i);
      for (const x of s.src) if ((x.dir === 'both' || x.dir === dir) && (x.v ? x.v === v : x.i === i || c && x.i === 'Port-channel' + c.g)) { const tag = s.rep ? e.tag : null; see(p.d + '|' + p.i, tag, Math.max(60, base) + (tag ? 4 : 0), 'span'); break; }
    }
    for (const s of this.ses) if (s.on) for (const [pt, tag, len, dir] of list) if (pt === s.pt && (!s.ip || F.ip && !v6(F)) && (!s.dir || s.dir === 'both' || s.dir === dir) && (!s.sub || s.sub === tag) && (!s.hit || s.hit(F))) { if (s.ev.length < 3000) s.ev.push({ t: +this.t.toFixed(6), len, ...(tag != null ? { tag } : {}), ...F }); s.got?.(); }
  }

  /* ----- ARP ----- */
  nd6(src, dst, icmp6, size) { return { ip: { v: 6, src, dst, ttl: 255, size, pr: 'icmp' }, icmp6: { code: 0, ...icmp6 } }; }
  ask(f, to) { const m = this.mac(f); if (is6(to)) return this.send(f, M6(SNM(to)), null, this.nd6(this.net.ll(f) || '::', SNM(to), { type: 135, tgt: to, mac: m }, 72)); return this.send(f, ALL, null, { arp: { op: 1, sip: f.ip || '0.0.0.0', smac: m, tip: to, tmac: ZERO } }); }
  vmac(f, ip) { const h = this.net.vip[f.dev]?.[ip]; return h && h.f === f ? '0000.0c07.ac' + (+h.g).toString(16).padStart(2, '0') : null; }
  /* хозяева адреса отвечают все; запоминается последний ответ, а в Linux первый */
  resolve(n, f, to, owners, win) {
    const k = n + '|' + f.n, C = this.arp[k] ||= {}; if (C[to]) return; C[to] = 1; if (this.pc(n) ? n !== this.ini : !this.iosCold) return; this.iosCold = 0;
    if (is6(to)) { const me = this.net.ll(f) || '::'; this.ask(f, to); const w = win; this.t += .0002; (this.arp[w.dev + '|' + w.n] ||= {})[me] = 1; this.send(w, this.mac(f), f, this.nd6(to, me, { type: 136, tgt: to, mac: this.mac(w), rtr: !this.pc(w.dev) && this.net.routes6(w.dev) ? 1 : 0 }, 72)); return; }
    this.ask(f, to); const L = owners.map(x => x.f).filter(x => x !== win); this.os(n) === 'linux' ? L.unshift(win) : L.push(win);
    for (const o of L) { this.t += .0002; const m = this.vmac(o, to) || this.mac(o); (this.arp[o.dev + '|' + o.n] ||= {})[f.ip] = 1; this.send(o, this.mac(f), f, { arp: { op: 2, sip: to, smac: m, tip: f.ip, tmac: this.mac(f) } }, m); }
  }

  /* ----- IP: вызывает Net.fwd ----- */
  hop(n, out, nx, to, owners, p) {
    this.resolve(n, out, to, owners, nx); this.t += .0001; const dst = this.vmac(nx, to) || this.mac(nx);
    for (const x of frag(p)) this.send(out, dst, nx, x);
  }
  tun(n, p, o, depth) {
    const ts = o.ts && (this.net.tset(n, o.ts) || ''), T = ts && ts.endsWith('|transport'), gre = o.gre ? 24 + (o.key ? 4 : 0) : 0; let size = p.size + gre;
    if (o.ts) { const gcm = /gcm/.test(ts), b = gcm ? 4 : /3des|esp-des/.test(ts) ? 8 : 16, inner = size - (gre && T ? 20 : 0); size = 20 + 8 + (gcm ? 8 : b) + Math.ceil((inner + 2) / b) * b + (gcm || /sha256/.test(ts) ? 16 : 12); }
    this.net.fwd(n, { src: o.src, dst: o.dst, proto: o.ts ? 'esp' : 'gre', size, ttl: 255, id: this.id(n), cap: 1, l4: o.ts ? { spi: 0x1a000000 + ip2n(o.dst) % 0xffffff, seq: this.num('esp' + n + o.dst) } : { in: ipf(p) } }, [], null, depth + 1);
  }
  run(n, p, sess = []) {
    const N = this.net; N.tap = this; p.id ??= this.id(n); p.ttl ??= N.ttl0(n); const r = N.fwd(n, { ...p, cap: 1 }, sess); if (!r.ok) this.fail(n, r, sess); return r;
  }
  /* пакет не прошёл: кто и что об этом скажет отправителю */
  fail(n, r, sess) {
    const p = r.p; this.ptb = 0; if (is6(p.dst)) {
      if (r.why === 'arp') for (let i = 3; i--;) { this.ask(r.out, r.to); this.t += 1; } if (r.why === 'arp' && r.at === n && !r.inF) return;
      const c = { acl: [1, 1], noroute: [1, 0], null: [1, 0], scope: [1, 2], arp: [1, 3], mtu: [2, 0], ttl: [3, 0] }[r.why], src = r.inF && (this.net.gua(r.inF)[0]?.ip || this.net.src6(r.at, r.inF, p.src)); if (!c || !src || this.mum || r.mute || p.l4?.type < 128 || /^(ff|::$)/.test(p.src)) return; const x = this.err6(r.at, src, c[0], c[1], p, sess, r.mtu); if (x.ok && c[0] === 2) this.ptb = r.mtu; return;
    } if (r.why === 'arp') { const own = r.at === n && !r.inF; for (let i = own ? this.tries ?? 3 : 1; i--;) { this.ask(r.out, r.to); if (own) this.t += 1; } return; }
    const code = { acl: 13, noroute: 1, null: 1, mtu: 4, ttl: 0 }[r.why]; if (code === undefined || !r.inF?.ip || r.why !== 'ttl' && r.mute || p.l4?.type === 3 || p.l4?.type === 11 || this.mum || p.dst === '255.255.255.255') return;
    this.err(r.at, r.inF.ip, r.why === 'ttl' ? 11 : 3, code, p, sess, r.mtu);
  }
  err6(at, src, type, code, p, sess, mtu) {
    return this.run(at, { src, dst: p.src, proto: 'icmp', est: 1, size: Math.min(p.size, 1232) + 48, it: { 2: ['packet-too-big'], 3: ['time-exceeded', 'hop-limit'] }[type] || ['unreachable', 'destination-unreachable', ['no-route', 'no-admin', '', '', 'port-unreachable'][code]].filter(Boolean),
      l4: { type, code, ...(mtu ? { mtu } : {}), q: { src: p.src, dst: p.dst, pr: p.proto, ...(p.proto === 'icmp' ? { type: p.l4.type, id: p.l4.id, seq: p.l4.seq } : { sp: p.sport, dp: p.dport }) } } }, sess);
  }
  err(at, src, type, code, p, sess, mtu) {
    if (is6(src)) return this.err6(at, src, 1, code === 3 ? 4 : code, p, sess, mtu);
    const host = this.pc(at); this.run(at, { src, dst: p.src, proto: 'icmp', est: 1, size: host ? Math.min(p.size, 548) + 28 : 56, it: type === 11 ? ['time-exceeded', 'ttl-exceeded'] : ['unreachable', ...(code === 13 ? ['administratively-prohibited'] : code === 4 ? ['packet-too-big'] : [])],
      l4: { type, code, ...(mtu ? { mtu } : {}), q: { src: p.src, dst: p.dst, pr: p.proto, ...(p.proto === 'icmp' ? { type: p.l4.type, id: p.l4.id, seq: p.l4.seq } : { sp: p.sport, dp: p.dport }) } } }, sess);
  }
  back(r, l4, size, sess, x = {}) { const p = r.p; if (is6(p.src) && lla(p.src)) x = { oif: r.inF?.n, ...x }; return this.run(r.dev, { src: p.dst, dst: p.src, sport: p.dport, dport: p.sport, proto: p.proto, est: 1, l4, size, ...x }, sess); }

  /* ----- действия ----- */
  act(n, f) { if (this.net.S.l3 !== this.seen) { this.seen = this.net.l3; this.arp = {}; } this.trees = {}; this.alt = {}; this.ini = n; this.t += 1.3; f(); this.net.live = 0; this.net.tap = null; }
  ready(n, to) { const f = this.net.S.l3[n]?.[0]; return !this.pc(n) || !!(f?.up && (to ? is6(to) ? f.v6?.length : f.ip : f.ip || f.v6?.length)); }
  me(n, ip) { return this.net.local(n, ip) || /^(127\.|::1$)/.test(ip); }
  ping(n, dst, o = {}) { this.act(n, () => this.ping_(n, dst, o)); }
  ping_(n, dst, { count, size, df, src, oif, cold: ic } = {}) { const V = is6(dst), H = V ? 48 : 28;
    this.iosCold = ic;
    if (!this.ready(n, dst) || this.me(n, dst)) return; const os = this.os(n), ios = os === 'ios', tot = ios ? size || 100 : (size ?? (os === 'win' ? 32 : 56)) + H, N = Math.min(count || (ios ? 5 : 4), os === 'win' ? 20 : 10), id = os === 'win' ? 1 : this.num('ping' + n, this.net.d[n].idx * 311);
    if (df && !ios && tot > 1500) return; this.tries = os === 'win' ? 3 : 1;
    for (let i = 0; i < N; i++) {
      const seq = os === 'win' ? this.num('seq' + n) : os === 'linux' ? i + 1 : i, sess = [], q = { type: V ? 128 : 8, code: 0, id, seq, n: tot - H }, cold = ios && !i && this.iosCold;
      this.mum = ios && i % 2; const t = this.t, k = this.t, r = this.run(n, { src, dst, proto: 'icmp', ...(oif ? { oif } : {}), it: V ? ['echo-request'] : ['echo'], size: tot, df: V ? 0 : df || os === 'linux' && tot <= 1400 ? 1 : 0, l4: q }, sess); this.mum = 0;
      const lost = cold && !this.iosCold; if (cold) this.iosCold = 0; if (lost) { /* пока IOS ждёт ответ на ARP, первый эхо-запрос он выбрасывает */ for (const s of this.ses) s.ev = s.ev.filter(e => !(e.t > k && (e.icmp || e.icmp6)?.type === q.type)); this.t += 2; continue; }
      if (r.ok && !((r.crc) && i === 2)) { this.t += .0005; this.back(r, { ...q, type: V ? 129 : 0 }, tot, sess, { it: ['echo-reply'] }); }
      this.t = ios ? r.ok ? this.t + .001 : t + 2 : Math.max(this.t + .2, t + 1);
    }
    this.tries = undefined;
  }
  port(n) { return this.num('port' + n, 49152 + this.net.d[n].idx * 137); }
  /* TCP: рукопожатие, немного данных своего протокола и закрытие. Повторы SYN на 1, 3 и 7 секунде */
  tcp(n, dst, port, o = {}) { this.act(n, () => this.tcp_(n, dst, port, o)); }
  tcp_(n, dst, port, { app, name, src, quick } = {}) { const V = is6(dst), I6 = V ? 20 : 0;
    if (!this.ready(n, dst) || this.me(n, dst)) return; const N = this.net, os = this.os(n), ios = os === 'ios', sess = [], sp = this.port(n), W = ios ? 4128 : os === 'mac' ? 65535 : 64240, W2 = ios ? 4128 : os === 'win' ? 262656 : os === 'mac' ? 131712 : 64256, c = { s: 0, a: 0 }, OPT = ios ? {} : { ws: os === 'win' ? 256 : os === 'mac' ? 64 : 128, sack: 1 }, big = !ios, adv = (ios ? 536 : 1460) - (ios ? 0 : I6);
    const up = (fl, l4 = {}, mss) => this.run(n, { src, dst, proto: 'tcp', sport: sp, dport: port, est: fl === 'S' ? 0 : 1, df: big && !V ? 1 : 0, mss, size: 40 + I6 + (l4.n || 0) + (fl === 'S' ? ios ? 4 : 12 : 0), l4: { fl, seq: c.s, ...(fl === 'S' ? {} : { ack: c.a }), win: fl === 'S' ? W : W2, ...l4 } }, sess);
    let r, b, y; this.tries = 1; for (const w of quick ? [0] : [0, 1, 2, 4]) {
      this.t += w; r = up('S', OPT, adv); if (!r.ok) continue;
      if (!N.listens(r.dev, r.p, n, r) && N.vty(r.dev, r.p).why !== 'nopass') { this.t += .0003; this.back(r, { fl: 'RA', seq: 1, ack: 1, win: 0 }, 40 + I6, sess); if (os !== 'win' || w === 2 || quick) { this.tries = undefined; return; } this.t -= w === 0 ? .5 : 1.5; continue; }
      const sios = !this.pc(r.dev) && !(N.svc[r.p.dst] || N.svc[r.dev])?.includes(r.p.dport); /* роутер с адресом сервера в интернете отвечает как сервер */ y = { sios, W: sios ? 4128 : 65535, W2: sios ? 4128 : 64256 }; this.t += .0004;
      b = this.back(r, { fl: 'SA', seq: 0, ack: 1, win: y.W, ...(sios || ios ? {} : { ws: 128, sack: 1 }) }, (sios || ios ? 44 : 52) + I6, sess, { mss: sios && r.hops.length > 1 ? 536 : 1460 - I6, df: sios || V ? 0 : 1 }); if (b.ok) break;
    }
    this.tries = undefined; if (!b?.ok) { if (quick) this.t += .25; return; } let mss = Math.min(r.p.mss || 1460, y.sios ? 536 : 1460), mc = Math.min(b.p.mss || 1460, adv), sv = { s: 1, a: 1 }; c.s = c.a = 1; up('A');
    const C = (n, app, fl = 'PA') => { this.t += .0006; const L = Math.min(n, mc), x = up(fl, { n: L, app }); c.s += L; sv.a = c.s; return x; };
    const D = (fl, n = 0, app) => { this.t += .0005; const x = this.back(r, { fl, seq: sv.s, ack: sv.a, win: y.W2, n, app }, 40 + I6 + n, sess, { df: y.sios || V ? 0 : 1 }); if (x.ok) { sv.s += n; c.a = sv.s; } return x; };
    /* полный сегмент не пролез в туннель: сервер повторяет его, а страница висит */
    const B = (n, app) => { this.ptb = 0; let x = D(app ? 'PA' : 'A', n, app); for (const w of [.3, .6, 1.2]) { if (x.ok) return x; if (this.ptb) { n = mss = Math.min(n, this.ptb - 60); this.ptb = 0; } this.t += w; x = D(app ? 'PA' : 'A', n, app); } return x; };
    const bye = () => { this.t += .002; up('FA'); c.s++; sv.a++; D('FA'); sv.s++; c.a++; up('A'); };
    app ||= { 443: 'tls', 80: 'http', 22: 'ssh', 23: 'telnet' }[port];
    if (app === 'tls') { C(517, ['TLSv1.3', `Client Hello (SNI=${name || dst})`]); D('A'); if (!B(mss, ['TLSv1.3', 'Server Hello, Change Cipher Spec']).ok) return 1; B(mss); B(812, ['TLSv1.3', 'Application Data']); up('A'); C(80, ['TLSv1.3', 'Change Cipher Spec, Application Data']); C(198, ['TLSv1.3', 'Application Data']); D('A'); if (!B(mss, ['TLSv1.3', 'Application Data']).ok) return 1; B(640, ['TLSv1.3', 'Application Data']); up('A'); bye(); }
    else if (app === 'http') { C(78, ['HTTP', 'GET / HTTP/1.1']); D('A'); if (!B(mss).ok) return 1; B(512, ['HTTP', 'HTTP/1.1 200 OK  (text/html)']); up('A'); bye(); }
    else if (app === 'ssh') { const v = (x, i) => i || x === 'ios' ? i ? 'SSH-2.0-Cisco-1.25' : 'SSH-2.0-OpenSSH_9.6p1' : { win: 'SSH-2.0-OpenSSH_for_Windows_9.5', mac: 'SSH-2.0-OpenSSH_9.9', linux: 'SSH-2.0-OpenSSH_9.6p1' }[x]; const a = v(this.os(r.dev), y.sios), z = v(os, ios); D('PA', a.length + 2, ['SSHv2', `Server: Protocol (${a})`]); C(z.length + 2, ['SSHv2', `Client: Protocol (${z})`]); D('PA', Math.min(mss, 392), ['SSHv2', 'Server: Key Exchange Init']); C(Math.min(mc, 1432), ['SSHv2', 'Client: Key Exchange Init']); C(48, ['SSHv2', 'Client: Elliptic Curve Diffie-Hellman Key Exchange Init']); D('PA', 452, ['SSHv2', 'Server: Elliptic Curve Diffie-Hellman Key Exchange Reply, New Keys']); C(16, ['SSHv2', 'Client: New Keys']); C(44, ['SSHv2', 'Client: Encrypted packet (len=44)']); D('PA', 44, ['SSHv2', 'Server: Encrypted packet (len=44)']); up('A'); }
    else if (app === 'telnet') { D('PA', 12, ['TELNET', 'Telnet Data ...']); C(12, ['TELNET', 'Telnet Data ...']); D('PA', 42, ['TELNET', 'Telnet Data ...']); up('A'); if (N.vty(r.dev, r.p).why === 'nopass') { D('FA'); sv.s++; c.a++; up('A'); } }
    else bye(); return 1;
  }
  udp(n, dst, sport, dport, x, len, sess, o = {}) { return this.run(n, { dst, proto: 'udp', sport, dport, size: (is6(dst) ? 48 : 28) + len, l4: x, ...o }, sess); }
  /* запрос к DNS по списку серверов; возвращает список адресов, если имя нашлось. fresh: мимо кэша, как nslookup и dig */
  dns_(n, name, servers, fresh, ty) {
    const N = this.net, lit = isIp(name) || isIp6(name); if (lit && !fresh) return [is6(name) ? can6(name) : name]; if (!this.ready(n)) return null; name = lit ? is6(name) ? can6(name) : name : name.toLowerCase();
    const cc = !fresh && N.d[n].pc?.cache?.[name]; if (cc) return [cc].flat(); if (!this.pc(n)) { const h = !fresh && N.dnsRec(N.hosts(n), name); if (h) return N.sort6(n, h); }
    const two = !lit && !ty && this.pc(n) && N.v6 && N.gua(N.l3[n][0]).length, qn = !lit ? name : is6(name) ? rv6(name) : name.split('.').reverse().join('.') + '.in-addr.arpa'; this.depth = (this.depth || 0) + 1; try {
      for (const s of servers || (this.pc(n) ? N.dnsOf(n) : N.nsL(n))) {
        if (this.me(n, s)) { const r = N.ask(n, s, name); return r ? N.sort6(n, r) : null; } let got; this.tries = 1; /* ПК с IPv6 спрашивает и A, и AAAA */
        for (const t of ty ? [ty] : lit ? ['PTR'] : two ? ['A', 'AAAA'] : ['A']) { const sp = this.port(n), id = (name.length * 4657 + this.num('dns', 3) * 7919) % 65536;
          for (const w of [0, 1, 1, 2]) {
            this.t += w; const sess = [], T = t === 'A' ? {} : { ty: t }, r = this.udp(n, s, sp, 53, { dns: { id, q: qn, ...T } }, 18 + qn.length, sess); if (!r.ok) { if (r.why === 'arp') break; continue; } this.t += .008;
            const Z = N.zone(s), fw = !Z && !this.pc(r.dev) && N.d[r.dev].g.includes('ip dns server'); if (!Z && !fw || !N.local(r.dev, s)) { this.err(r.dev, s, 3, 3, r.p, sess); break; }
            let a = Z ? N.dnsRec(Z, name) : N.dnsRec(N.hosts(r.dev), name); if (fw && !a && this.depth < 4) { const tr1 = this.tries; this.dns_(r.dev, name, N.nsL(r.dev), 1, t); this.tries = tr1; a = N.ios(r.dev, name); if (a === undefined) continue; }
            const an = !a ? [] : lit ? [['PTR', a.ptr]] : [...a.cn.map(x => ['CNAME', x]), ...(t === 'AAAA' ? a.aaaa : a.a).map(x => [t, x])], b = this.back(r, { dns: { id, q: qn, qr: 1, ...T, ...(!a ? { nx: 1 } : an.length === 1 && t === 'A' ? { a: an[0][1] } : an.length ? { an } : {}) } }, (is6(s) ? 66 : 46) + qn.length + an.reduce((z, x) => z + (x[0] === 'AAAA' ? 28 : x[0] === 'A' ? 16 : 14 + x[1].length), 0), sess); if (b.ok) { got = a; break; }
          } if (got === undefined) break; }
        if (got === null && !fresh && !name.includes('.') && this.pc(n)) {
          const dom = N.pcc(n).dom || N.v6 && N.pcc6(n).dom;
          if (dom) return this.dns_(n, name + '.' + dom, [s], false, ty);
        }
        if (got !== undefined) { this.tries = undefined; return got && !lit ? N.sort6(n, got) : null; }
      } this.tries = undefined; return null;
    } finally { this.depth--; }
  }
  dns(n, name, servers, ty) { this.act(n, () => this.dns_(n, name, servers, 1, ty)); }
  /* сайт или служба: сначала имя, потом соединение. Не ответил IPv6, клиент через четверть секунды пробует IPv4 */
  web(n, url, o = {}) { this.act(n, () => { const m = /^(?:(https?):\/\/)?(?:[^@/]*@)?(\[[^\]]+\]|[^/:]*:[^/]*:[^/]*|[^/:]+)(?::(\d+))?/.exec(url); if (!m) return; const h = m[2].replace(/^\[|\]$/g, ''), L = this.dns_(n, h) || [], lit = isIp(h) || isIp6(h); for (let i = 0; i < L.length; i++) if (this.tcp_(n, L[i], o.port || +m[3] || (m[1] === 'http' ? 80 : 443), { name: lit ? '' : h, ...(i < L.length - 1 ? { quick: 1 } : {}), ...o })) break; }); }
  pick(L, fam) { return (L || []).find(x => !fam || is6(x) === (fam === 6)); }
  trace(n, dst, o = {}) { this.act(n, () => { const ip = this.pick(this.dns_(n, dst), o.fam); if (ip) this.trace_(n, ip, o); }); }
  trace_(n, dst, { src } = {}) { const V = is6(dst), I6 = V ? 20 : 0;
    if (!this.ready(n, dst) || this.me(n, dst)) return; const win = this.os(n) === 'win', ios = this.os(n) === 'ios'; let lost = 0, up = 33434, sp = this.port(n); this.tries = 1;
    for (let h = 1; h <= (this.os(n) === 'mac' ? 64 : 30) && lost < 4; h++) { let end = 0, any = 0; for (let k = 0; k < 3; k++) {
      const sess = [], id = 1, seq = win ? this.num('seq' + n) : 0, was = this.t, r = this.run(n, { src, dst, ttl: h, proto: win ? 'icmp' : 'udp', it: win ? [V ? 'echo-request' : 'echo'] : undefined, sport: win ? undefined : sp + (ios ? h * 3 + k : 0), dport: win ? undefined : up++, size: I6 + (win ? 92 : ios ? 28 : this.os(n) === 'mac' ? 40 : 60), l4: win ? { type: V ? 128 : 8, code: 0, id, seq, n: 64 } : { n: 1 } }, sess);
      if (r.why === 'arp' && r.at === n) { this.tries = undefined; return; }
      if (r.ok) { if (win) this.back(r, { type: V ? 129 : 0, code: 0, id, seq, n: 64 }, 92 + I6, sess, { it: ['echo-reply'] }); else this.err(r.dev, r.p.dst, 3, 3, r.p, sess); end = any = 1; } else if (r.why === 'ttl') any = 1; else if (['acl', 'noroute', 'null'].includes(r.why) && !r.mute) end = any = 1; if (!any) this.t = was + (win ? 4 : ios ? 3 : 5);
    } if (end) break; lost = any ? 0 : lost + 1; } this.tries = undefined;
  }
  /* DHCP. renew: клиент продлевает аренду напрямую у своего сервера */
  dhcp(n, renew) {
    const N = this.net; if (!this.pc(n) || !N.S.pcc || !N.d[n].pc.dhcp || !N.S.l3[n][0].up) return; const f = N.l3[n][0], L = N.lease[n];
    this.act(n, () => {
      const xid = (N.d[n].idx * 0x1f3a5 + this.num('xid') * 0x2c7b1) >>> 0, m = this.mac(f), len = N.ttl0(n);
      if (renew && L) { const s = N.look(n, L.sip) && this.udp(n, L.sip, 68, 67, { dhcp: { type: 'Request', xid, ci: L.ip } }, 300, []); if (s?.ok) this.back(s, { dhcp: { type: 'ACK', xid, ci: L.ip, ip: L.ip, srv: L.sip, gw: L.gw, dns: L.dns, len: L.len } }, 328, []); return; }
      const bc = d => this.send(f, ALL, null, { ip: { src: '0.0.0.0', dst: '255.255.255.255', ttl: len, df: 0, id: this.id(n), size: 328, pr: 'udp' }, udp: { sp: 68, dp: 67 }, dhcp: d });
      const snoop = e => e.w && N.gl(e.d, /^ip dhcp snooping$/) && N.d[e.d].g.some(l => { const q = /^ip dhcp snooping vlan (\S+)/.exec(l); return q && S.vlist(q[1]).has(e.w); }) && !N.L(N.pcfg(e.d, e.j), /^ip dhcp snooping trust$/);
      const used = new Set(Object.values(N.l3).flat().map(x => x.ip).filter(Boolean)), pool = (s, g) => N.pools(s).find(p => p.len === g.len && inNet(ip2n(g.ip), p.p, p.len));
      /* один обмен «запрос, ответ» для всех, кто услышал: сервер в сегменте или relay */
      const round = (type, ans, only) => { const heard = bc({ type, xid, ...(only ? { req: only.ip, srv: only.srv } : {}) }), O = [];
        for (const g of heard) {
          if (!g.ip || this.pc(g.dev) || g.in && !N.pass(g.dev, g.in, { src: '0.0.0.0', dst: '255.255.255.255', proto: 'udp', sport: 68, dport: 67 })) continue;
          const give = (srv, sid, gi) => { const p = pool(srv, g); if (!p || only && only.srv !== sid) return null; const mine = L && L.sip === sid && L.srv === srv, hp = N.mine(srv, n, p), ip = only ? only.ip : mine ? L.ip : hp ? hp.ip : N.dcrowd(srv, p, used) ? null : N.freeIp(srv, p, used); return ip && { type: ans, xid, ip, srv: sid, gw: hp?.gw || p.gw, dns: hp?.dns || p.dns, len: p.len, ...(Object.keys({ ...p.opt, ...hp?.opt }).length ? { opt: { ...p.opt, ...hp?.opt } } : {}), ...(gi ? { gi } : {}) }; };
          const out = d => { this.t += .0006; const got = this.send(g, m, f, { ip: { src: g.ip, dst: d.ip, ttl: 255, df: 0, id: this.id(g.dev), size: 328, pr: 'udp' }, udp: { sp: 67, dp: 68 }, dhcp: d }, undefined, snoop); if (got.includes(f)) O.push(d); };
          if (pool(g.dev, g)) { const d = give(g.dev, g.ip); if (d) out(d); continue; }
          for (const l of g.s.l) { const h = /^ip helper-address (\S+)/.exec(l)?.[1]; if (!h) continue; const a = this.run(g.dev, { src: g.ip, dst: h, proto: 'udp', sport: 67, dport: 67, size: 328, l4: { dhcp: { type, xid, gi: g.ip, ...(only ? { req: only.ip, srv: only.srv } : {}) } } }); if (!a.ok) continue; const d = give(a.dev, h, g.ip); if (!d) { if (!N.pools(a.dev).length) this.err(a.dev, h, 3, 3, a.p, []); continue; } const b = this.run(a.dev, { src: h, dst: g.ip, proto: 'udp', sport: 67, dport: 67, size: 328, l4: { dhcp: d } }); if (b.ok) out(d); }
        } return O; };
      this.arp[n + '|' + f.n] = {}; for (const w of [0, 4, 8, 16]) { this.t += w; const O = round('Discover', 'Offer'); if (O.length) { const b = O.find(x => L && x.ip === L.ip) || O[0]; this.t += .001; round('Request', 'ACK', b); return; } }
    });
  }

  /* IPv6: Router Solicitation, ответы роутеров, и если флаги велят, DHCPv6 */
  boot6(n) {
    const N = this.net, f = N.S.l3[n]?.[0]; if (!this.pc(n) || !N.v6 || !f?.up || !f.v6?.length || N.d[n].pc.ip6 || N.d[n].pc.v6 === 'manual') return;
    this.act(n, () => {
      const me = N.ll(f), m = this.mac(f), R = N.ras(f); this.arp[n + '|' + f.n] = {}; this.send(f, '3333.0000.0002', null, this.nd6(me, 'ff02::2', { type: 133, mac: m }, 56));
      for (const r of R) { this.t += .002; this.send(r.f, '3333.0000.0001', null, this.nd6(N.ll(r.f), 'ff02::1', { type: 134, mac: this.mac(r.f), M: +r.M, O: +r.O, life: r.life, pref: r.pref, P: r.P.map(p => ({ pfx: n2ip(p.p) + '/' + p.len, A: +p.A, L: +p.L })) }, 64 + 32 * r.P.length)); }
      const M = R.some(r => r.M); if (!M && !R.some(r => r.O)) return; const L = N.l6[n], xid = (N.d[n].idx * 0x35a7 + this.num('xid6') * 0x1b31) & 0xffffff, cid = '00030001' + m.replace(/\./g, '');
      const g = (L ? N.bcast(f).map(x => x.f).find(x => N.ll(x) === L.sip || L.rel && x.s.l.some(l => l.startsWith('ipv6 dhcp relay destination ') && can6(l.split(' ')[4]) === L.rel)) : null), up = d => this.send(f, '3333.0001.0002', null, { ip: { v: 6, src: me, dst: 'ff02::1:2', ttl: 1, size: d.type === 'Information-request' ? 80 : 104, pr: 'udp' }, udp: { sp: 546, dp: 547 }, dhcp6: { xid, cid, ...d } });
      const down = d => this.send(g, m, f, { ip: { v: 6, src: N.ll(g), dst: me, ttl: 64, size: 140, pr: 'udp' }, udp: { sp: 547, dp: 546 }, dhcp6: { xid, cid, ...d } });
      const ex = (q, a) => { this.t += .001; up({ type: q }); if (!g) return; const x = { type: a, ...(L.ip ? { ip: L.ip } : {}), dns: L.dns, dom: L.dom }; if (L.rel) { const w = this.run(g.dev, { src: null, dst: L.rel, proto: 'udp', sport: 547, dport: 547, size: 160, l4: { dhcp6: { type: 'Relay-forw', in: q, xid, cid } } }); if (w.ok) this.back(w, { dhcp6: { type: 'Relay-reply', in: a, xid, cid } }, 190, []); } this.t += .0006; down(x); };
      if (!L) { for (const w of [0, 1, 2, 4]) { this.t += w; up({ type: M ? 'Solicit' : 'Information-request' }); } return; } if (L.ip) { ex('Solicit', 'Advertise'); ex('Request', 'Reply'); } else ex('Information-request', 'Reply');
    });
  }

  /* команда, которую набрали на компьютере. Для IOS то же делает cli.js: ping, traceroute, telnet, ssh */
  cmd(n, line) {
    const N = this.net, w = line.trim().replace(/^sudo\s+/, '').replace(/^(ipconfig|ping|tracert)(?=[/-])/i, '$1 ').split(/\s+/), k = w.shift().toLowerCase().replace(/\.exe$/, ''), val = this.os(n) === 'win' ? /^[-\/][nlwihcsWMtIqm]$/i : /^-[nlwihcsWMtIqm]$/, fam = /6$/.test(k) || w.includes('-6') ? 6 : w.includes('-4') || k === 'ping' && this.os(n) === 'mac' ? 4 : 0, a = w.filter((x, i) => !/^[-/@+]/.test(x) && !(val.test(w[i - 1] || '') && /^(ping|trace|nc)/.test(k))), opt = o => { const i = w.indexOf(o); return i < 0 ? undefined : w[i + 1]; };
    if (k === 'ipconfig' && /^\/renew6/i.test(w[0] || '') || k === 'networksetup' && /^-setv6auto/i.test(w[0] || '')) return this.boot6(n);
    if (k === 'ipconfig' && /^\/renew/i.test(w[0] || '')) return this.dhcp(n, !!N.S.lease[n]);
    if (k === 'networksetup' && /^-setdhcp$/i.test(w[0] || '') || k === 'nmcli' && /\bup\b/.test(line)) { this.dhcp(n); return this.boot6(n); } if (!a.length) return;
    if (k === 'ping' && this.os(n) === 'win') {
      const i = w.findIndex(x => /^[-\/]n$/i.test(x));
      if (i >= 0) {
        if (!Number.isInteger(+w[i + 1]) || +w[i + 1] < 1 || +w[i + 1] > 20) return;
        w[i] = '-n';
      }
    }
    if (k === 'ping' || k === 'ping6') return this.act(n, () => { const ip = this.pick(this.dns_(n, a[0].replace(/%\w+$/, '')), fam); if (ip) this.ping_(n, ip, { count: +(opt('-n') || opt('-c')) || 0, size: +(opt('-l') || opt('-s')) || undefined, df: w.some(x => /^[-/]f$/i.test(x)) || w.includes('-D') || opt('-M') === 'do' }); });
    if (/^trace/.test(k) || k === 'tracert') return this.trace(n, a[0], { fam });
    if (k === 'nslookup' || k === 'dig') { const s = k === 'dig' ? w.find(x => x[0] === '@')?.slice(1) : a[1], T = /^(a|aaaa|cname|ptr)$/i, ty = (k === 'dig' ? a.find(x => T.test(x)) : /=(\w+)$/.exec(w.find(x => /^-(q|t)\w*=/i.test(x)) || '')?.[1])?.toUpperCase(), h = a.find(x => !/^(A|AAAA|CNAME|PTR|IN)$/i.test(x)); return h && this.dns(n, h, s && (isIp(s) || isIp6(s)) ? [is6(s) ? can6(s) : s] : undefined, ty); }
    if (k === 'curl') { const u = a.filter(x => x[0] !== '-')[0] || ''; return this.web(n, isIp6(u) ? u : u.replace(/^(https?:\/\/(?:\[[^\]]+\]|[^\/:]+)|\[[^\]]+\]|[^\/:]+):\d+/, '$1'), { port: +(!isIp6(u) && /^(?:https?:\/\/)?(?:\[[^\]]*\]|[^\/:\[]+):(\d+)(?=[/?#]|$)/.exec(u)?.[1] || (/^https:/.test(u) ? 443 : 80)) }); } if (k === 'ssh') return this.web(n, a.at(-1), { port: 22 }); if (k === 'telnet') return this.web(n, a[0], { port: +(a[1] || 23) }); if (k === 'nc' && +a[1]) return this.web(n, a[0], { port: +a[1] });
  }
}
/* пакет → поля кадра */
const ipf = p => { const l = p.l4 || {}, V = is6(p.dst), o = V ? { ip: { v: 6, src: p.src, dst: p.dst, ttl: p.ttl, size: p.size, pr: p.proto } } : { ip: { src: p.src, dst: p.dst, ttl: p.ttl, df: p.df ? 1 : 0, id: p.id, size: p.size, pr: p.proto } }; if (V && p.proto === 'icmp') o.icmp6 = l; else if (p.proto === 'icmp') { o.icmp = l.q && l.q.src !== p.dst ? { ...l, q: { ...l.q, src: p.dst } } : l; } else if (p.proto === 'tcp') o.tcp = { sp: p.sport, dp: p.dport, ...l, ...(/S/.test(l.fl) && p.mss ? { mss: p.mss } : {}) }; else if (p.proto === 'udp') { o.udp = { sp: p.sport, dp: p.dport }; if (l.dns) o.dns = l.dns; if (l.dhcp) o.dhcp = l.dhcp; if (l.dhcp6) o.dhcp6 = l.dhcp6; } else o[p.proto] = l; return o; };
const frag = p => { const f = ipf(p); if (!p.frag || p.size <= p.frag) return [f]; const L = Math.floor((p.frag - 20) / 8) * 8, o = []; for (let k = 0; k < p.size - 20; k += L) { const mf = k + L < p.size - 20; o.push({ ...f, ip: { ...f.ip, size: Math.min(L, p.size - 20 - k) + 20, off: k, ...(mf ? { mf: 1 } : {}) } }); } return o; };
const flen = f => f.arp ? 42 : 14 + f.ip.size;

/* ---------- вид: как в Wireshark ---------- */
const IPP = { icmp: 1, tcp: 6, udp: 17, gre: 47, esp: 50 }, SVC = { 22: 'ssh', 23: 'telnet', 53: 'domain', 67: 'bootps', 68: 'bootpc', 80: 'http', 443: 'https' };
const FL = [['S', 'SYN', 2], ['F', 'FIN', 1], ['R', 'RST', 4], ['P', 'PSH', 8], ['A', 'ACK', 16]], flags = t => FL.filter(x => t.fl.includes(x[0])).map(x => x[1]).join(', '), fnum = t => FL.reduce((a, x) => a + (t.fl.includes(x[0]) ? x[2] : 0), 0);
const UNR = { 0: 'Network unreachable', 1: 'Host unreachable', 3: 'Port unreachable', 4: 'Fragmentation needed', 13: 'Communication administratively filtered' }, icmpT = c => c.type === 3 ? `Destination unreachable (${UNR[c.code] || 'code ' + c.code})` : c.type === 11 ? 'Time-to-live exceeded (Time to live exceeded in transit)' : `Echo (ping) ${c.type ? 'request' : 'reply'}`;
const tail = f => !!f.ip && (f.ip.off > 0), piece = f => !!f.ip && !!(f.ip.mf || f.ip.off), swap = v => (v & 255) << 8 | v >> 8;
/* верхний протокол кадра. У фрагментов верхние слои видны только там, где пакет собран (f.whole) */
const proto = f => f.arp ? 'ARP' : piece(f) && !f.whole ? 'IPv4' : f.dhcp ? 'DHCP' : f.dns ? 'DNS' : f.tcp ? f.tcp.app?.[0] || 'TCP' : f.dhcp6 ? 'DHCPv6' : f.udp ? 'UDP' : f.icmp6 ? 'ICMPv6' : f.icmp ? 'ICMP' : f.gre?.in ? proto(f.gre.in) : f.gre ? 'GRE' : f.esp ? 'ESP' : v6(f) ? 'IPv6' : 'IPv4';
/* колонки Source и Destination: у GRE Wireshark показывает внутренний пакет */
const ends = f => f.arp ? [f.src, f.dst].map(m => m === ALL ? 'Broadcast' : colon(m)) : f.gre?.in ? ends(f.gre.in) : [f.ip.src, f.ip.dst];
const U6 = { 0: 'no route to destination', 1: 'Administratively prohibited', 2: 'Beyond scope of source address', 3: 'Address unreachable', 4: 'Port unreachable' }, T6 = { 1: 'Destination Unreachable', 2: 'Packet Too Big', 3: 'Time Exceeded', 128: 'Echo (ping) request', 129: 'Echo (ping) reply', 133: 'Router Solicitation', 134: 'Router Advertisement', 135: 'Neighbor Solicitation', 136: 'Neighbor Advertisement' };
const info6 = f => { const c = f.icmp6, t = c.type, m = c.mac && colon(c.mac); return T6[t] + (t === 1 ? ` (${U6[c.code]})` : t === 3 ? ' (hop limit exceeded in transit)' : t === 133 || t === 134 ? ` from ${m}` : t === 135 ? ` for ${c.tgt} from ${m}` : t === 136 ? ` ${c.tgt} (${c.rtr ? 'rtr, ' : ''}sol, ovr) is at ${m}` : t >= 128 ? ` id=${hx(c.id ?? 1)}, seq=${c.seq ?? 1}, hop limit=${f.ip.ttl}` + (f.re ? ` (reply in ${f.re})` : f.rq ? ` (request in ${f.rq})` : f.lone ? ' (no response found!)' : '') : ''); };
const d6i = d => (d.in ? `${d.type} L: :: ${d.in}` : d.type) + ` XID: 0x${d.xid.toString(16)} CID: ${d.cid}` + (d.ip ? ` IAA: ${d.ip}` : '');
function info(f) {
  if (f.arp) { const a = f.arp, g = a.sip === a.tip; return a.op === 1 ? g ? `ARP Announcement for ${a.tip}` : `Who has ${a.tip}? Tell ${a.sip}` : `${a.sip} is at ${colon(a.smac || f.src)}` + (f.dup ? ` (duplicate use of ${a.sip} detected!)` : ''); }
  if (piece(f) && !f.whole) return `Fragmented IP protocol (proto=${f.ip.pr.toUpperCase()} ${IPP[f.ip.pr]}, off=${f.ip.off || 0}, ID=${hx(f.ip.id).slice(2)})` + (f.inNo ? ` [Reassembled in #${f.inNo}]` : '');
  if (f.dhcp) return `DHCP ${f.dhcp.type.padEnd(8)} - Transaction ID ${hx(f.dhcp.xid || 0x1c2d3e4f, 8).replace(/^0x0+(?=.)/, '0x')}`;
  if (f.dhcp6) return d6i(f.dhcp6); if (f.icmp6) return info6(f);
  if (f.dns) { const d = f.dns; return `Standard query${d.a || d.nx || d.qr ? ' response' : ''} ${hx(d.id ?? 0x1a2b)} ${d.nx ? 'No such name ' : ''}${d.ty || 'A'} ${d.q}` + (d.a ? ` A ${d.a}` : '') + (d.an || []).map(x => ` ${x[0]} ${x[1]}`).join(''); }
  if (f.icmp) { const c = f.icmp; return icmpT(c) + (c.type === 8 || c.type === 0 ? `  id=${hx(c.id ?? 1)}, seq=${c.seq ?? 1}/${swap(c.seq ?? 1)}, ttl=${f.ip.ttl}` + (f.re ? ` (reply in ${f.re})` : f.rq ? ` (request in ${f.rq})` : f.lone ? ' (no response found!)' : '') : ''); }
  if (f.tcp) { const t = f.tcp, h = f.again ? '[TCP Retransmission] ' : ''; if (t.app && !f.again) return t.app[1]; return `${h}${t.sp} → ${t.dp} [${flags(t)}] Seq=${t.seq}${t.fl.includes('A') ? ` Ack=${t.ack}` : ''} Win=${t.win} Len=${t.n || 0}` + (t.fl.includes('S') ? ` MSS=${t.mss || 1460}${t.ws ? ` WS=${t.ws}` : ''}${t.sack ? ' SACK_PERM' : ''}` : ''); }
  if (f.udp) return `${f.udp.sp} → ${f.udp.dp} Len=${f.ip.size - (v6(f) ? 48 : 28)}`; if (f.gre?.in) return info(f.gre.in); if (f.esp) return `ESP (SPI=${hx(f.esp.spi, 8)})`; return `IPv${v6(f) ? 6 : 4} ${f.ip.pr}`;
}
/* короткая запись кадра из карточки → полный кадр */
function norm(L) {
  const M = {}, mc = m => !m || m === '*' ? ALL : /^[\da-f]{4}\.[\da-f]{4}\.[\da-f]{4}$/i.test(m) ? m.toLowerCase() : M[m] ||= '3c52.82' + (0x1a + Object.keys(M).length * 0x17).toString(16).padStart(2, '0') + '.' + (0xa041 + Object.keys(M).length * 0x31b).toString(16);
  return L.map((c, k) => {
    const f = JSON.parse(JSON.stringify(c)); f.src = mc(f.src); f.dst = mc(f.dst);
    if (f.arp) f.arp = { smac: f.src, ...f.arp, ...(f.arp.smac ? { smac: mc(f.arp.smac) } : {}), tmac: f.arp.tmac ? mc(f.arp.tmac) : f.arp.op === 1 ? ZERO : f.dst };
    else { const t = f.tcp, i = f.icmp; if (t) { Object.assign(t, { seq: t.seq ?? (t.fl.includes('S') ? 0 : 1), win: t.win ?? (t.fl.includes('R') ? 0 : 64240) }); if (t.fl.includes('A')) t.ack ??= 1; } if (i) { i.code ??= 0; if (i.type !== 3 && i.type !== 11) { i.id ??= 1; i.seq ??= 1; } } if (f.dns) f.udp ||= f.dns.a || f.dns.nx ? { sp: 53, dp: 51344 } : { sp: 51344, dp: 53 }; if (f.dhcp) f.udp ||= /Off|ACK|NAK/.test(f.dhcp.type) ? { sp: 67, dp: 68 } : { sp: 68, dp: 67 };
      const pr = t ? 'tcp' : f.udp ? 'udp' : i ? 'icmp' : f.gre ? 'gre' : f.esp ? 'esp' : 'ip', x = f.ip; f.ip = { ttl: 128, df: t ? 1 : 0, id: 0x3a10 + k, pr, size: t ? 40 + (t.n || 0) + (t.fl.includes('S') ? 12 : 0) : f.dhcp ? 328 : f.dns ? 46 + f.dns.q.length + (f.dns.a ? 16 : 0) : i ? i.type === 3 || i.type === 11 ? 56 : 60 : 60, ...x }; }
    f.len ??= flen(f) + (f.tag != null ? 4 : 0); return f;
  });
}
/* номера и то, что Wireshark замечает сам: пары запрос-ответ, повторы, чужой MAC у знакомого адреса, сборка фрагментов */
function mark(L) {
  const t0 = L[0]?.t || 0, who = {}, seg = new Set(), parts = {}, echo = {}; const R = L.map((f, i) => ({ ...f, no: i + 1, t: f.t - t0 }));
  for (const f of R) {
    if (f.arp) { const a = f.arp, m = a.smac || f.src; if (a.sip !== '0.0.0.0') { if (who[a.sip] && who[a.sip] !== m) f.dup = 1; else who[a.sip] = m; } continue; }
    if (piece(f)) { const k = [f.ip.src, f.ip.dst, f.ip.id, f.ip.pr].join(), P = parts[k] ||= []; P.push(f); const end = P.find(x => !x.ip.mf); if (end && P.reduce((a, x) => a + x.ip.size - 20, 0) >= end.ip.off + end.ip.size - 20) { f.whole = 1; f.parts = P.map(x => x.no); for (const x of P) if (x !== f) x.inNo = f.no; delete parts[k]; } else continue; }
    if (f.tcp) { const t = f.tcp, k = [f.ip.src, f.ip.dst, t.sp, t.dp, t.seq, t.n || 0].join(); if ((t.n || /[SF]/.test(t.fl)) && !t.fl.includes('R')) { if (seg.has(k)) f.again = 1; seg.add(k); } }
    const c = f.icmp || f.icmp6; if (c?.type === 8 || c?.type === 128) { f.lone = 1; (echo[[f.ip.src, f.ip.dst, c.id, c.seq]] ||= []).push(f); } else if (c?.type === 0 || c?.type === 129) { const q = echo[[f.ip.dst, f.ip.src, c.id, c.seq]]?.find(x => !x.re); if (q) { q.lone = 0; q.re = f.no; f.rq = q.no; } }
  }
  for (const f of R) Object.assign(f, { proto: proto(f), info: info(f), ends: ends(f), cls: cls(f) }); return R;
}
const cls = f => f.arp ? f.dup ? 'bad' : 'arp' : f.icmp && (f.icmp.type === 3 || f.icmp.type === 11) || f.icmp6?.type < 128 || f.tcp?.fl.includes('R') || f.again ? 'bad' : f.icmp6?.type > 132 ? 'arp' : f.icmp || f.icmp6 ? 'icmp' : f.dhcp || f.dhcp6 || f.dns ? 'app' : f.tcp ? /[SF]/.test(f.tcp.fl) ? 'syn' : 'tcp' : 'ip';
/* контрольная сумма заголовка IPv4, посчитанная по полям */
function csum(i) { const a = ip2n(i.src), b = ip2n(i.dst), w = [0x4500, i.size, i.id, (i.df ? 0x4000 : 0) | (i.mf ? 0x2000 : 0) | (i.off || 0) / 8, i.ttl << 8 | (IPP[i.pr] || 0), Math.floor(a / 65536), a % 65536, Math.floor(b / 65536), b % 65536]; let s = w.reduce((x, y) => x + y, 0); while (s > 65535) s = (s & 65535) + (s >>> 16); return 65535 - s; }
/* слои кадра: [заголовок, [[поле, значение, пояснение]]]. Поля по-английски, как в Wireshark */
function layers(f, inner) {
  const o = [], add = (h, ...r) => o.push([h, r.filter(Boolean)]), mm = m => m === ALL ? 'Broadcast (ff:ff:ff:ff:ff:ff)' : colon(m);
  if (!inner) {
    add(`Ethernet II, Src: ${mm(f.src)}, Dst: ${mm(f.dst)}`, ['Destination', mm(f.dst), f.dst === ALL ? tr('кадр для всех в этой VLAN', 'a frame for everyone in this VLAN') : tr('следующее устройство на этом участке, не обязательно конечная цель', 'the next device on this segment, not always the final target')], ['Source', mm(f.src), tr('кто отправил кадр на этом участке; за роутером здесь уже его MAC', 'who sent the frame on this segment; past a router this is the router\'s MAC')], ['Type', f.tag != null ? '802.1Q Virtual LAN (0x8100)' : f.arp ? 'ARP (0x0806)' : v6(f) ? 'IPv6 (0x86dd)' : 'IPv4 (0x0800)'], ['Frame Length', `${f.len} bytes`]);
    if (f.tag != null) add(`802.1Q Virtual LAN, PRI: 0, DEI: 0, ID: ${f.tag}`, ['ID', f.tag, tr('номер VLAN, метка есть только на транке', 'the VLAN number, the tag exists only on a trunk')], ['Type', f.arp ? 'ARP (0x0806)' : v6(f) ? 'IPv6 (0x86dd)' : 'IPv4 (0x0800)']);
  }
  if (f.arp) { const a = f.arp; add(`Address Resolution Protocol (${a.op === 1 ? 'request' : 'reply'})`, ['Opcode', a.op === 1 ? 'request (1)' : 'reply (2)'], ['Sender MAC address', colon(a.smac || f.src)], ['Sender IP address', a.sip], ['Target MAC address', colon(a.tmac), a.op === 1 ? tr('пока неизвестен, его и спрашивают', 'not known yet, that is the question') : ''], ['Target IP address', a.tip], f.dup && ['[Duplicate IP address detected]', a.sip, tr('этим адресом уже назвался другой MAC', 'another MAC has already claimed this address')]); return o; }
  const i = f.ip, V = v6(f), H = V ? 40 : 20, fl = (i.df ? 2 : 0) | (i.mf ? 1 : 0); if (V) add(`Internet Protocol Version 6, Src: ${i.src}, Dst: ${i.dst}`, ['Payload Length', i.size - 40, tr('без самого заголовка: в нём всегда 40 байт', 'without the header itself, which is always 40 bytes')], ['Next Header', `${i.pr === 'icmp' ? 'ICMPv6 (58)' : `${i.pr.toUpperCase()} (${IPP[i.pr] || 0})`}`], ['Hop Limit', i.ttl, i.ttl === 255 && f.icmp6 ? tr('255 доказывает, что пакет не прошёл через роутер', '255 proves that no router has forwarded the packet') : tr('каждый роутер отнимает единицу', 'every router takes one off')], ['Source Address', i.src, lla(i.src) ? tr('link-local: живёт только на этом участке', 'link-local: valid only on this segment') : ''], ['Destination Address', i.dst, /^ff02::1:ff/.test(i.dst) ? tr('solicited-node: слышит только тот, у кого такой конец адреса', 'solicited-node: only the host with this address ending listens') : i.dst === 'ff02::1' ? tr('все узлы сегмента', 'all nodes on the segment') : i.dst === 'ff02::2' ? tr('все роутеры сегмента', 'all routers on the segment') : i.dst === 'ff02::1:2' ? tr('все серверы и relay DHCPv6', 'all DHCPv6 servers and relays') : '']); else add(`Internet Protocol Version 4, Src: ${i.src}, Dst: ${i.dst}`, ['Total Length', i.size, i.size > 1500 ? tr('больше обычного MTU 1500', 'larger than the usual MTU of 1500') : ''], ['Identification', `${hx(i.id)} (${i.id})`, piece(f) ? tr('у всех фрагментов одного пакета он общий', 'shared by all fragments of one packet') : ''], ['Flags', `${hx(fl, 1)}${i.df ? ", Don't fragment" : ''}${i.mf ? ', More fragments' : ''}`, i.df ? tr('DF: дробить нельзя, не пролезет в MTU, значит будет выброшен', 'DF: routers must not split it, so if it exceeds the MTU it gets dropped') : i.mf ? tr('это не последний кусок', 'this is not the last piece') : ''], ['Fragment Offset', i.off || 0], ['Time to Live', i.ttl, tr('каждый роутер отнимает единицу', 'every router takes one off')], ['Protocol', `${i.pr.toUpperCase()} (${IPP[i.pr] || 0})`], ['Header Checksum', `${hx(csum(i))} [correct]`], ['Source Address', i.src], ['Destination Address', i.dst], f.parts && [`[${f.parts.length} IPv4 Fragments]`, f.parts.map(n => '#' + n).join(', ')]);
  if (piece(f) && !f.whole) { add(`Data (${i.size - 20} bytes)`); return o; }
  if (f.icmp6) { const c = f.icmp6, t = c.type, w = { 1: { 0: tr('у роутера нет маршрута туда', 'the router has no route there'), 1: tr('пакет запрещён фильтром', 'a filter rejected the packet'), 3: tr('на последнем участке никто не ответил на Neighbor Solicitation', 'nobody on the last segment answered the Neighbor Solicitation'), 4: tr('хост на месте, но порт никто не слушает', 'the host is there, but nothing listens on the port') }[c.code], 2: tr('роутер IPv6 не дробит: он просит отправителя взять пакет поменьше', 'an IPv6 router never fragments: it asks the sender for a smaller packet'), 134: tr('роутер рассказывает про сеть: префикс, шлюз и откуда брать адрес', 'the router describes the network: prefix, gateway and where to get an address'), 135: tr('замена ARP: у кого этот адрес?', 'replaces ARP: who has this address?'), 136: tr('ответ на Solicitation', 'the answer to a Solicitation') }[t];
    add('Internet Control Message Protocol v6', ['Type', `${T6[t]} (${t})`, w], ['Code', c.code || 0], t === 2 && ['MTU', c.mtu], (t === 128 || t === 129) && ['Identifier', hx(c.id)], (t === 128 || t === 129) && ['Sequence', c.seq], c.tgt && ['Target Address', c.tgt], t === 134 && ['Flags', `${hx((c.M ? 128 : 0) | (c.O ? 64 : 0), 2)}${c.M ? ', Managed address configuration' : ''}${c.O ? ', Other configuration' : ''}, Prf (Default Router Preference): ${['Low', 'Medium', 'High'][c.pref]}`, c.M ? tr('M: адрес выдаст DHCPv6', 'M: DHCPv6 hands out the address') : c.O ? tr('O: адрес свой, а DNS спроси у DHCPv6', 'O: make your own address, ask DHCPv6 for DNS') : ''], t === 134 && ['Router lifetime (s)', c.life, c.life ? '' : tr('0: этот роутер не шлюз', '0: this router is not a gateway')], ...(t === 134 ? c.P.map(p => ['Prefix information', `${p.pfx}${p.L ? ', On-link' : ''}${p.A ? ', Autonomous' : ''}`, p.A ? tr('можно собрать адрес самому (SLAAC)', 'hosts may build their own address (SLAAC)') : tr('флага A нет: SLAAC с этим префиксом запрещён', 'no A flag: SLAAC is off for this prefix')]) : []), c.mac && [`ICMPv6 Option (${t === 136 ? 'Target' : 'Source'} link-layer address)`, colon(c.mac)]);
    if (c.q) { const q = c.q; add(tr('Внутри: начало пакета, который не прошёл', 'Inside: the start of the packet that failed'), ['Source Address', q.src], ['Destination Address', q.dst], ['Next Header', q.pr === 'icmp' ? 'ICMPv6 (58)' : `${q.pr.toUpperCase()} (${IPP[q.pr]})`], q.dp && ['Ports', `${q.sp} → ${q.dp}`]); } }
  if (f.icmp) { const c = f.icmp, e = c.type === 3 || c.type === 11, w = c.type === 11 ? tr('TTL кончился на этом роутере', 'the TTL ran out at this router') : { 1: tr('у роутера нет маршрута туда', 'the router has no route there'), 3: tr('хост на месте, но порт никто не слушает', 'the host is there, but nothing listens on the port'), 4: tr('пакет больше MTU, а дробить запрещено', 'the packet exceeds the MTU and must not be split'), 13: tr('пакет запрещён фильтром (ACL)', 'a filter (ACL) rejected the packet') }[c.code];
    add('Internet Control Message Protocol', ['Type', `${c.type} (${c.type === 3 ? 'Destination unreachable' : c.type === 11 ? 'Time-to-live exceeded' : c.type ? 'Echo (ping) request' : 'Echo (ping) reply'})`], ['Code', e ? `${c.code} (${c.type === 11 ? 'Time to live exceeded in transit' : UNR[c.code]})` : 0, e ? w : ''], c.mtu && ['MTU of next hop', c.mtu], !e && ['Identifier', `${c.id} (${hx(c.id)})`], !e && ['Sequence Number', c.seq], !e && ['Data', `${c.n ?? Math.max(0, i.size - 28)} bytes`]);
    if (c.q) { const q = c.q; add(tr('Внутри: начало пакета, который не прошёл', 'Inside: the start of the packet that failed'), ['Source Address', q.src], ['Destination Address', q.dst], ['Protocol', `${q.pr.toUpperCase()} (${IPP[q.pr]})`], q.dp && ['Ports', `${q.sp} → ${q.dp}`], q.pr === 'icmp' && ['Type', q.type ? 'Echo (ping) request' : 'Echo (ping) reply']); } }
  if (f.tcp) { const t = f.tcp, s = t.fl.includes('S'), n = { S: tr('просьба открыть соединение', 'a request to open a connection'), SA: tr('согласие открыть соединение', 'agreement to open the connection') }[t.fl] || (t.fl.includes('R') ? tr('соединение оборвано: порт закрыт или его закрыли силой', 'the connection is reset: the port is closed or was shut by force') : t.fl.includes('F') ? tr('эта сторона всё отправила и закрывается', 'this side is done sending and is closing') : '');
    add(`Transmission Control Protocol, Src Port: ${t.sp}, Dst Port: ${t.dp}, Seq: ${t.seq}${t.fl.includes('A') ? `, Ack: ${t.ack}` : ''}, Len: ${t.n || 0}`, ['Source Port', t.sp], ['Destination Port', t.dp + (SVC[t.dp] ? ` (${SVC[t.dp]})` : '')], ['Sequence Number', `${t.seq} (relative)`], t.fl.includes('A') && ['Acknowledgment Number', `${t.ack} (relative)`, tr('какой байт эта сторона ждёт следующим', 'the next byte this side expects')], ['Flags', `${hx(fnum(t), 3)} (${flags(t)})`, n], ['Window', t.win], s && ['Maximum segment size', `${t.mss || 1460} bytes`, tr('сколько данных влезет в один сегмент', 'how much data fits in one segment')], s && t.ws && ['Window scale', `multiply by ${t.ws}`], s && t.sack && ['SACK permitted', 'yes'], f.again && ['[TCP Analysis]', 'This frame is a (suspected) retransmission', tr('ответа не было, отправлено ещё раз', 'no answer came, so it was sent again')]);
    if (t.app) add({ TLSv1: 'Transport Layer Security', HTTP: 'Hypertext Transfer Protocol', SSHv2: 'SSH Protocol', TELNET: 'Telnet' }[t.app[0].split('.')[0]] || t.app[0], [t.app[0], t.app[1]]); }
  if (f.udp) add(`User Datagram Protocol, Src Port: ${f.udp.sp}, Dst Port: ${f.udp.dp}`, ['Source Port', f.udp.sp], ['Destination Port', f.udp.dp + (SVC[f.udp.dp] ? ` (${SVC[f.udp.dp]})` : '')], ['Length', i.size - H]);
  if (f.dns) { const d = f.dns, r = d.a || d.nx || d.qr; add(`Domain Name System (${r ? 'response' : 'query'})`, ['Transaction ID', hx(d.id ?? 0x1a2b)], r && ['Reply code', d.nx ? 'No such name (3)' : 'No error (0)', d.nx ? tr('сервер ответил, но такого имени не знает', 'the server answered but does not know this name') : ''], ['Query', `${d.q}: type ${d.ty || 'A'}, class IN`], d.a && ['Answer', `${d.q}: type A, class IN, addr ${d.a}`], ...(d.an || []).map((x, k, L) => ['Answer', `${L[k - 1]?.[0] === 'CNAME' ? L[k - 1][1] : k ? L.findLast((y, j) => j < k && y[0] === 'CNAME')?.[1] || d.q : d.q}: type ${x[0]}, class IN, ${{ CNAME: 'cname', PTR: 'ptr' }[x[0]] || 'addr'} ${x[1]}`])); }
  if (f.dhcp6) { const d = f.dhcp6; add('DHCPv6', ['Message type', d.type, d.in ? tr('внутри лежит ' + d.in, d.in + ' is inside') : ''], ['Transaction ID', '0x' + d.xid.toString(16)], ['Client Identifier', d.cid], d.ip && ['IA Address', d.ip], d.dns && ['DNS recursive name server', d.dns.split(' ').join(', '), tr('шлюза в DHCPv6 нет: его даёт только RA', 'DHCPv6 has no gateway: only the RA provides one')], d.dom && ['Domain Search List', d.dom]); }
  if (f.dhcp) { const d = f.dhcp; add(`Dynamic Host Configuration Protocol (${d.type})`, ['Transaction ID', hx(d.xid || 0x1c2d3e4f, 8)], d.ci && ['Client IP address', d.ci], d.ip && ['Your (client) IP address', d.ip], d.gi && ['Relay agent IP address', d.gi, tr('запрос переслал роутер из другой сети', 'a router from another network relayed it')], ['Option 53: DHCP Message Type', d.type], d.req && ['Option 50: Requested IP Address', d.req], d.srv && ['Option 54: DHCP Server Identifier', d.srv, tr('кто из серверов отвечает или выбран', 'which server answers or was chosen')], d.len && ['Option 1: Subnet Mask', S.l2m(d.len)], d.gw && ['Option 3: Router', d.gw], d.dns && ['Option 6: Domain Name Server', String(d.dns).split(' ').join(', ')], ...Object.entries(d.opt || {}).map(([k, v]) => [`Option ${k}: ${{ 43: 'Vendor-Specific Information', 66: 'TFTP Server Name', 150: 'TFTP Server Address' }[k] || 'Option'}`, v])); }
  if (f.gre) { add(`Generic Routing Encapsulation (${f.gre.in && v6(f.gre.in) ? 'IPv6' : 'IP'})`, ['Protocol Type', f.gre.in && v6(f.gre.in) ? 'IPv6 (0x86dd)' : 'IP (0x0800)']); if (f.gre.in) o.push(...layers(f.gre.in, 1)); }
  if (f.esp) add('Encapsulating Security Payload', ['ESP SPI', hx(f.esp.spi, 8)], ['ESP Sequence', f.esp.seq], ['', tr('дальше зашифровано', 'the rest is encrypted')]);
  return o;
}

/* ---------- фильтры ---------- */
/* общий разбор and, or, not и скобок; atom(слова) забирает своё условие и возвращает функцию */
function boolean(t, atom) {
  const or = () => { let a = and(); while (a && /^(\|\||or)$/.test(t[0])) { t.shift(); const l = a, r = and(); if (!r) return null; a = f => l(f) || r(f); } return a; }, and = () => { let a = not(); while (a && /^(&&|and)$/.test(t[0])) { t.shift(); const l = a, r = not(); if (!r) return null; a = f => l(f) && r(f); } return a; };
  const not = () => { if (/^(!|not)$/.test(t[0])) { t.shift(); const a = not(); return a && (f => !a(f)); } if (t[0] === '(') { t.shift(); const a = or(); return a && t.shift() === ')' ? a : null; } return t.length ? atom(t) : null; };
  const f = or(); return f && !t.length ? f : null;
}
const ins = f => f.gre?.in ? [f, f.gre.in] : [f], tcpf = (f, c) => f.tcp ? [+f.tcp.fl.includes(c)] : [];
const v4 = f => !!f.ip && !v6(f);
const FLD = {
  'ip.src': f => v4(f) ? [f.ip.src, ...(f.icmp?.q ? [f.icmp.q.src] : [])] : [], 'ip.dst': f => v4(f) ? [f.ip.dst, ...(f.icmp?.q ? [f.icmp.q.dst] : [])] : [], 'ip.addr': f => [...FLD['ip.src'](f), ...FLD['ip.dst'](f)], 'ip.ttl': f => v4(f) ? [f.ip.ttl] : [], 'ip.id': f => v4(f) ? [f.ip.id] : [], 'ip.len': f => v4(f) ? [f.ip.size] : [], 'ip.proto': f => v4(f) ? [IPP[f.ip.pr]] : [], 'ip.flags.df': f => v4(f) ? [f.ip.df ? 1 : 0] : [], 'ip.flags.mf': f => v4(f) ? [f.ip.mf ? 1 : 0] : [], 'ip.frag_offset': f => v4(f) ? [f.ip.off || 0] : [],
  'ipv6.src': f => v6(f) ? [f.ip.src] : [], 'ipv6.dst': f => v6(f) ? [f.ip.dst] : [], 'ipv6.addr': f => v6(f) ? [f.ip.src, f.ip.dst] : [], 'ipv6.hlim': f => v6(f) ? [f.ip.ttl] : [], 'ipv6.nxt': f => v6(f) ? [f.ip.pr === 'icmp' ? 58 : IPP[f.ip.pr]] : [], 'icmpv6.type': f => f.icmp6 ? [f.icmp6.type] : [], 'icmpv6.code': f => f.icmp6 ? [f.icmp6.code || 0] : [], ipv6: f => v6(f) ? [1] : [], icmpv6: f => f.icmp6 ? [1] : [], dhcpv6: f => f.dhcp6 ? [1] : [],
  'eth.src': f => [colon(f.src)], 'eth.dst': f => [colon(f.dst)], 'eth.addr': f => [colon(f.src), colon(f.dst)], 'vlan.id': f => f.tag != null ? [f.tag] : [], 'frame.len': f => [f.len], 'frame.number': f => [f.no],
  'arp.opcode': f => f.arp ? [f.arp.op] : [], 'arp.src.proto_ipv4': f => f.arp ? [f.arp.sip] : [], 'arp.dst.proto_ipv4': f => f.arp ? [f.arp.tip] : [], 'arp.duplicate-address-detected': f => f.dup ? [1] : [],
  'tcp.srcport': f => f.tcp ? [f.tcp.sp] : [], 'tcp.dstport': f => f.tcp ? [f.tcp.dp] : [], 'tcp.port': f => f.tcp ? [f.tcp.sp, f.tcp.dp] : f.icmp?.q?.pr === 'tcp' ? [f.icmp.q.sp, f.icmp.q.dp] : [], 'tcp.len': f => f.tcp ? [f.tcp.n || 0] : [], 'tcp.seq': f => f.tcp ? [f.tcp.seq] : [], 'tcp.flags.syn': f => tcpf(f, 'S'), 'tcp.flags.ack': f => tcpf(f, 'A'), 'tcp.flags.reset': f => tcpf(f, 'R'), 'tcp.flags.fin': f => tcpf(f, 'F'), 'tcp.flags.push': f => tcpf(f, 'P'), 'tcp.analysis.retransmission': f => f.again ? [1] : [],
  'udp.srcport': f => f.udp ? [f.udp.sp] : [], 'udp.dstport': f => f.udp ? [f.udp.dp] : [], 'udp.port': f => f.udp ? [f.udp.sp, f.udp.dp] : f.icmp?.q?.pr === 'udp' ? [f.icmp.q.sp, f.icmp.q.dp] : [], 'icmp.type': f => f.icmp ? [f.icmp.type] : [], 'icmp.code': f => f.icmp ? [f.icmp.code] : [], 'dns.qry.name': f => f.dns ? [f.dns.q] : [],
  arp: f => f.arp ? [1] : [], ip: f => v4(f) ? [1] : [], icmp: f => f.icmp ? [1] : [], tcp: f => f.tcp ? [1] : [], udp: f => f.udp ? [1] : [], dns: f => f.dns ? [1] : [], dhcp: f => f.dhcp ? [1] : [], bootp: f => f.dhcp ? [1] : [], vlan: f => f.tag != null ? [1] : [], gre: f => f.gre ? [1] : [], esp: f => f.esp ? [1] : [], eth: () => [1], frame: () => [1], http: f => f.tcp?.app?.[0] === 'HTTP' ? [1] : [], tls: f => /^TLS/.test(f.tcp?.app?.[0]) ? [1] : [], ssh: f => f.tcp?.app?.[0] === 'SSHv2' ? [1] : [], telnet: f => f.tcp?.app?.[0] === 'TELNET' ? [1] : [],
};
const CMP = { '==': (a, b) => a === b, '!=': (a, b) => a !== b, '>': (a, b) => a > b, '<': (a, b) => a < b, '>=': (a, b) => a >= b, '<=': (a, b) => a <= b, contains: (a, b) => String(a).includes(b) }, OPW = { eq: '==', ne: '!=', gt: '>', lt: '<', ge: '>=', le: '<=', '=': '==' };
/* фильтр отображения Wireshark; null, если запись неверная */
function filter(s) {
  if (!s.trim()) return () => true; const t = s.toLowerCase().match(/&&|\|\||[=!<>]=|[()!<>=]|"[^"]*"|[^\s()!<>=&|]+/g) || [];
  return boolean(t, t => {
    const g = FLD[t.shift()]; if (!g) return null; const o = OPW[t[0]] || t[0]; if (!CMP[o]) return f => ins(f).some(x => g(x).length); t.shift(); let v = t.shift(); if (v === undefined || /^[()=!<>&|]/.test(v)) return null; v = v.replace(/"/g, ''); if (isIp6(v)) v = can6(v); v = v === 'true' ? '1' : v === 'false' ? '0' : v;
    const p6 = /^([\da-f:]+)\/(\d+)$/.exec(v), net = p6 && isIp6(p6[1]) ? p6 : /^([\d.]+)\/(\d+)$/.exec(v), n = /^(0x[\da-f]+|\d+)$/.test(v) ? +v : v; if (net && !(net === p6 ? +net[2] <= 128 : isIp(net[1]) && +net[2] <= 32)) return null; const eq = net ? x => (net === p6 ? isIp6 : isIp)(String(x)) && inNet(ip2n(x), ip2n(net[1]), +net[2]) : x => CMP['=='](x, n);
    return f => ins(f).some(x => { const V = g(x); return !!V.length && (o === '==' ? V.some(eq) : o === '!=' ? !V.some(eq) : V.some(y => CMP[o](y, n))); });
  });
}
/* фильтр захвата tcpdump: host, net, port, src, dst, arp, icmp, tcp, udp */
function bpf(t) {
  if (!t.length) return () => true; t = t.join(' ').replace(/['"]/g, '').replace(/([()])/g, ' $1 ').trim().split(/\s+/);
  return boolean(t, t => {
    let w = t.shift(), pr = null, d = ''; const has = f => pr === 'ip' ? v4(f) : pr === 'ip6' ? v6(f) : !!f[pr]; if (/^(arp|icmp6?|tcp|udp|ip6?|vlan)$/.test(w)) { pr = w; if (!/^(src|dst|host|net|port)$/.test(t[0] || '')) return f => pr === 'vlan' ? f.tag != null : has(f); w = t.shift(); }
    if (w === 'src' || w === 'dst') { d = w; w = /^(host|net|port)$/.test(t[0] || '') ? t.shift() : 'host'; } if (!/^(host|net|port)$/.test(w)) { if (!isIp(w) && !isIp6(w)) return null; t.unshift(w); w = 'host'; }
    const v = t.shift(); if (!v) return null; const ends = f => { const L = f.ip ? [f.ip.src, f.ip.dst] : f.arp ? [f.arp.sip, f.arp.tip] : []; return d === 'src' ? L.slice(0, 1) : d === 'dst' ? L.slice(1) : L; }, on = f => !pr || has(f);
    if (w === 'port') { const n = S.PORTS[v] || +Object.keys(SVC).find(k => SVC[k] === v) || +v; if (!n) return null; return f => { const u = f.tcp || f.udp; return on(f) && !!u && !f.ip.off && (d === 'src' ? u.sp === n : d === 'dst' ? u.dp === n : u.sp === n || u.dp === n); }; }
    const [a, l] = v.split('/'); if (isIp6(a)) return f => on(f) && ends(f).some(x => is6(x) && inNet(ip2n(x), ip2n(a), w === 'net' ? +(l ?? 64) : 128)); if (!isIp(a)) return null; return f => on(f) && ends(f).some(x => !is6(x) && inNet(ip2n(x), ip2n(a), w === 'net' ? +(l ?? 24) : 32));
  });
}
/* строка tcpdump -n */
const clock = t => { const s = 34867.218431 + t, p = x => String(Math.floor(x)).padStart(2, '0'); return `${p(s / 3600 % 24)}:${p(s / 60 % 60)}:${(s % 60).toFixed(6).padStart(9, '0')}`; };
function dump(f, t = f.t) {
  const h = clock(t) + ' '; if (f.arp) { const a = f.arp; return h + (a.op === 1 ? `ARP, Request who-has ${a.tip} tell ${a.sip}` : `ARP, Reply ${a.sip} is-at ${colon(a.smac || f.src)}`) + `, length ${f.len - 14}`; }
  return h + (v6(f) ? 'IP6 ' : 'IP ') + ipd(f);
}
function ipd(f) {
  const i = f.ip, V = v6(f), l = i.size - (V ? 40 : 20), p = (a, b) => `${a}${b ? '.' + b : ''}`, u = f.tcp || f.udp || {}; if (i.off) return `${i.src} > ${i.dst}: ip-proto-${IPP[i.pr]}`; const e = `${p(i.src, u.sp)} > ${p(i.dst, u.dp)}: `;
  if (f.icmp6) { const c = f.icmp6, t = c.type, q = c.q; return e + 'ICMP6, ' + (t === 128 || t === 129 ? `echo ${t === 128 ? 'request' : 'reply'}, id ${c.id}, seq ${c.seq}` : t === 135 ? `neighbor solicitation, who has ${c.tgt}` : t === 136 ? `neighbor advertisement, tgt is ${c.tgt}` : t === 133 ? 'router solicitation' : t === 134 ? 'router advertisement' : t === 2 ? `packet too big, mtu ${c.mtu}` : t === 3 ? `time exceeded in-transit for ${q.dst}` : `destination unreachable, unreachable ${c.code === 4 ? `port, ${q.dst} ${q.pr} port ${q.dp}` : c.code === 1 ? `prohibited ${q.dst}` : c.code === 3 ? `address ${q.dst}` : `route ${q.dst}`}`) + `, length ${l}`; }
  if (f.dhcp6) return e + `dhcp6 ${{ Solicit: 'solicit', Advertise: 'advertise', Request: 'request', Reply: 'reply', 'Information-request': 'inf-req', 'Relay-forw': 'relay-fwd', 'Relay-reply': 'relay-reply' }[f.dhcp6.type]}`;
  if (f.icmp) { const c = f.icmp, q = c.q; return e + 'ICMP ' + (c.type === 8 || c.type === 0 ? `echo ${c.type ? 'request' : 'reply'}, id ${c.id}, seq ${c.seq}` : c.type === 11 ? 'time exceeded in-transit' : c.code === 3 && q ? `${q.dst} ${q.pr} port ${q.dp} unreachable` : c.code === 4 ? `${q?.dst || ''} unreachable - need to frag (mtu ${c.mtu})` : c.code === 13 ? `host ${q?.dst || ''} unreachable - admin prohibited filter` : `host ${q?.dst || ''} unreachable`) + `, length ${l}`; }
  if (f.tcp) { const t = f.tcp, x = FL.filter(y => y[0] !== 'A' && t.fl.includes(y[0])).map(y => y[0]).join('') + (t.fl.includes('A') ? '.' : ''); return e + `Flags [${x}]` + (t.n || /[SFR]/.test(t.fl) ? `, seq ${t.seq}${t.n ? ':' + (t.seq + t.n) : ''}` : '') + (t.fl.includes('A') ? `, ack ${t.ack}` : '') + `, win ${t.win}` + (t.fl.includes('S') ? `, options [mss ${t.mss || 1460}${t.sack ? ',nop,wscale ' + Math.log2(t.ws) + ',nop,nop,sackOK' : ''}]` : '') + `, length ${t.n || 0}` + (t.app?.[0] === 'HTTP' ? ': HTTP: ' + t.app[1] : ''); }
  if (f.dns) { const d = f.dns; return e + (d.a ? `${d.id} 1/0/0 A ${d.a}` : d.an ? `${d.id} ${d.an.length}/0/0 ${d.an.map(x => x[0] + ' ' + x[1]).join(', ')}` : d.nx ? `${d.id} NXDomain 0/1/0` : d.qr ? `${d.id} 0/1/0` : `${d.id}+ ${d.ty || 'A'}? ${d.q}.`) + ` (${l - 8})`; } if (f.dhcp) return e + `BOOTP/DHCP, ${/Off|ACK|NAK/.test(f.dhcp.type) ? 'Reply' : 'Request from ' + colon(f.src)}, length ${l - 8}`;
  if (f.udp) return e + `UDP, length ${l - 8}`; if (f.gre?.in) return e + `GREv0, length ${l}: ${v6(f.gre.in) ? 'IP6' : 'IP'} ${ipd(f.gre.in)}`; if (f.esp) return e + `ESP(spi=${hx(f.esp.spi, 8)},seq=${hx(f.esp.seq, 1)}), length ${l}`; return e + `ip-proto-${IPP[i.pr] || 0} ${l}`;
}
/* один провод на сеть: в сохранение он не попадает */
const WR = new WeakMap(), wire = net => { let w = WR.get(net); if (!w) WR.set(net, w = new Wire(net)); return w; };
G.CAP = { wire, IFN: { linux: 'enp3s0', mac: 'en0' }, live: net => { const w = WR.get(net); return w?.busy ? w : null; }, Wire, norm, mark, layers, filter, bpf, dump, colon, FLD };

/* ---------- окно «Захват» ---------- */
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), MAX = 400;
const layHtml = (f, all) => { const L = layers(f); return L.map(([h, R], i) => `<details ${all || i === L.length - 1 ? 'open' : ''}><summary>${esc(h)}</summary>${R.length ? `<dl>${R.map(([k, v, w]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}${w ? `<i>${esc(w)}</i>` : ''}</dd></div>`).join('')}</dl>` : ''}</details>`).join(''); };
const sec = t => t.toFixed(t < 100 ? 4 : 2), rowHtml = f => `<span class="n">${f.no}</span><span class="t">${sec(f.t)}</span><span class="s">${esc(f.ends[0])}</span><span class="d">${esc(f.ends[1])}</span><span class="p">${esc(f.proto)}</span><span class="l">${f.len}</span><span class="i">${f.tag != null ? `<b>VLAN ${f.tag}</b> ` : ''}${esc(f.info)}</span>`;
G.CAP.card = c => `<div class="cpf">${mark(norm(c.f)).map(f => `<details class="cf c-${f.cls}"><summary class="cr">${rowHtml(f)}</summary><div class="cl2">${layHtml(f)}</div></details>`).join('')}</div>`;
G.CAP.init = ({ T, ic, nameOf, chips, print, flash }) => {
  /* язык к этой минуте ещё не выбран, поэтому тексты берутся при открытии окна */
  const QUICK = () => [['arp', 'arp'], ['icmp', 'icmp'], ['tcp', 'tcp'], ['dns', 'dns'], ['dhcp', 'dhcp'], ['IPv6', 'ipv6'], ['SYN', 'tcp.flags.syn == 1'], ['RST', 'tcp.flags.reset == 1'], [tr('повторы', 'retransmissions'), 'tcp.analysis.retransmission'], [tr('отказы ICMP', 'ICMP errors'), 'icmp.type == 3 || icmp.type == 11']], KIND = () => [['ping', tr('пинг', 'ping')], ['web', tr('открыть сайт', 'open a site')], ['dhcp', tr('получить адрес', 'get an address')], ['ssh', tr('зайти по SSH', 'log in over SSH')], ['trace', tr('трассировка', 'traceroute')]];
  const HOW = () => [tr('Одна строка это один кадр. Сверху видно, кто кому его отправил, снизу, что внутри.', 'One row is one frame. It shows who sent it to whom and what is inside.'), tr('Читай сверху вниз парами: вопрос и ответ. ARP request ждёт reply, SYN ждёт SYN, ACK, ping request ждёт reply.', 'Read from the top in pairs, question and answer. An ARP request waits for a reply, a SYN for a SYN, ACK, a ping request for a reply.'), tr('Нет ответа, повтор или красная строка: здесь и ищи, что сломалось.', 'A missing answer, a repeat or a red row is where to look for the fault.'), tr('Нажми на кадр, и откроются его слои. Лишнее убирают фильтры сверху.', 'Tap a frame to open its layers. The filters above hide the rest.')];
  /* сообщения IOS на консоли соседей; вставляют ли сейчас текст */
  G.CAP.say = (net, d, t) => { if (T()?.net === net) print(d, [['', t]]); }; let pst = 0; addEventListener('paste', () => { pst = 1; setTimeout(() => { pst = 0; }); }, true); /* на телефоне вставка идёт мимо T.busy */ G.CAP.pasting = () => !!pst || !!T()?.busy;
  let el = null, dev = '', L = [], tm = 0; const wide = () => matchMedia('(min-width:940px)').matches, $ = q => el.querySelector(q);
  /* захваты живут вместе с сетью тикета: у новой сети список пустой */
  const store = () => { const t = T(); if (t.cap?.net !== t.net) t.cap = { net: t.net, by: {}, who: '', kind: 'ping', to: '', q: '' }; return t.cap; }, st = () => store().by[dev] ||= { ses: null, sel: 0 };
  const watch = () => { if (tm) return; tm = setTimeout(() => { tm = 0; draw(); }, 60); };
  const start = () => { const s = st(), w = wire(T().net); if (s.ses) w.close(s.ses); s.ses = w.open(dev + '|Ethernet0'); s.ses.got = () => { s.no = ''; watch(); }; s.sel = 0; s.no = ''; draw(); chips(); }, stop = () => { const s = st(); if (s.ses) wire(T().net).close(s.ses); draw(); chips(); };
  const span = () => { const n = T().net, p = n.peer[dev + '|Ethernet0']; return p && n.sw(p.d) && n.up(p.d, p.i) && n.spanTo(p.d, p.i) ? p.d : ''; };
  const targets = n => new S.Cli(T().net, n).addrs().slice(0, 40);
  const who = () => { const n = T().net; return Object.keys(n.d).filter(d => !n.d[d].lock && (n.d[d].pc || n.d[d].t === 'r')); };
  function open(d) {
    const t = T(); dev = d; el?.remove(); el = document.createElement('section'); el.id = 'cap'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', tr('Захват пакетов', 'Packet capture')); const c = store(), W = who(); if (!W.includes(c.who)) c.who = span() ? W.find(x => x !== d) || d : d;
    el.innerHTML = `<div class="ch"><button class="sq" data-c="close" aria-label="${tr('Свернуть окно, захват продолжится', 'Close the window, the capture keeps running')}">${ic(wide() ? 'close' : 'back')}</button><h1>${tr('Захват', 'Capture')}: ${esc(nameOf(d))}</h1><button class="btn cg" data-c="run"></button></div>
    <form class="ca"><select name="who" aria-label="${tr('Кто отправляет', 'Who sends')}">${W.map(x => `<option value="${esc(x)}">${esc(nameOf(x))}</option>`).join('')}</select><select name="kind" aria-label="${tr('Что сделать', 'What to do')}">${KIND().map(k => `<option value="${k[0]}">${k[1]}</option>`).join('')}</select><input name="to" list="c-to" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="${tr('Куда', 'Where to')}" placeholder="${tr('адрес или имя', 'address or name')}"><datalist id="c-to"></datalist><button class="btn alt">${tr('Отправить', 'Send')}</button></form>
    <div class="cq"><input id="c-q" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="${tr('Фильтр', 'Filter')}" placeholder="${tr('Фильтр: ', 'Filter: ')}ip.addr == 10.0.0.1"><button class="sq" data-c="clr" aria-label="${tr('Очистить фильтр', 'Clear the filter')}">${ic('clr')}</button></div><div class="cb">${QUICK().map(q => `<button data-q="${esc(q[1])}">${esc(q[0])}</button>`).join('')}</div>
    <p class="cs sm" role="status"></p><div class="cv"><div class="ct"><div class="cr chd">${['№', tr('Время', 'Time'), 'Source', 'Destination', 'Protocol', 'Length', 'Info'].map((x, i) => `<span class="${'ntsdpli'[i]}">${x}</span>`).join('')}</div><div class="chow"><h2>${tr('Как читать захват', 'How to read a capture')}</h2><ul>${HOW().map(x => `<li>${x}</li>`).join('')}</ul></div><div class="cr0" tabindex="0" role="listbox" aria-label="${tr('Кадры', 'Frames')}"></div></div><div class="cd"></div></div>`;
    document.body.append(el); const f = $('form'); f.who.value = c.who; f.kind.value = c.kind; $('#c-q').value = c.q; fill(); place(); draw();
    f.addEventListener('change', e => { c[e.target.name] = e.target.value; if (e.target.name !== 'to') fill(e.target.name === 'who'); }); f.addEventListener('submit', e => { e.preventDefault(); send(); }); $('#c-q').addEventListener('input', e => { c.q = e.target.value; draw(); });
    el.addEventListener('click', click); $('.cr0').addEventListener('keydown', e => { const k = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!k) return; e.preventDefault(); e.stopPropagation(); const V = shown(), i = V.findIndex(x => x.no === st().sel), n = V[Math.max(0, Math.min(V.length - 1, i + k))]; if (n) { st().sel = n.no; draw(); $('.cr0 .on')?.scrollIntoView({ block: 'nearest' }); } });
    if (!st().ses) start();
  }
  function fill(fresh) { const c = store(), f = $('form'), A = targets(c.who), ios = !T().net.d[c.who].pc; if (ios && !['ping', 'ssh', 'trace'].includes(c.kind)) f.kind.value = c.kind = 'ping'; for (const o of f.kind.options) o.disabled = ios && ['web', 'dhcp'].includes(o.value); $('#c-to').innerHTML = A.map(a => `<option value="${esc(a)}">`).join(''); if (fresh || !c.to) c.to = (c.kind === 'web' && A.find(a => /[a-z]/i.test(a))) || A.find(a => !ios || isIp(a) || isIp6(a)) || ''; f.to.value = c.to; f.to.hidden = c.kind === 'dhcp'; f.classList.toggle('nd', c.kind === 'dhcp'); }
  /* действие это обычная команда на том устройстве: она останется и в его консоли */
  function send() {
    const c = store(), t = T(), n = c.who, d = t.net.d[n], to = $('form').to.value.trim().replace(/^https?:\/\//, ''), os = t.net.b.dev[n].os, ios = !d.pc; if (!st().ses?.on) start(); document.activeElement?.blur(); let cmd = '';
    if (c.kind === 'dhcp') { if (!d.pc.dhcp) return flash(tr(`${nameOf(n)}: адрес задан вручную, DHCP не спрашивает`, `${nameOf(n)} has a manual address and does not ask DHCP`)); wire(t.net).dhcp(n); t.net.touch(); t.net.S; return watch(); }
    if (!to) return $('form').to.focus(); if (ios && !isIp(to) && !isIp6(to)) return flash(tr('С роутера нужен IP-адрес', 'A router needs an IP address'));
    cmd = { ping: ios || !os ? `ping ${to}` : isIp6(to) ? `${os === 'mac' ? 'ping6' : 'ping'} -c 4 ${to}` : `ping -c 4 ${to}`, web: `curl https://${isIp6(to) ? `[${to}]` : to}`, ssh: ios ? `ssh -l admin ${to}` : `ssh admin@${to}`, trace: ios || os ? `traceroute ${to}` : `tracert ${to}` }[c.kind];
    const q = new S.Cli(t.net, n); q.priv = q.bot = 1; const was = st().ses.ev.length, o = q.run(cmd); print(n, [['in', q.prompt() + cmd], ['', o]]); st().no = st().ses.ev.length > was ? '' : tr(`${nameOf(n)} ничего сюда не отправил. Консоль: `, `${nameOf(n)} sent nothing here. Console: `) + (o.trim().split('\n').filter(l => l.trim() && !/^(Pinging|Type esc|Sending|Tracing)/i.test(l.trim()))[0] || '').trim(); watch();
  }
  const shown = () => { const f = filter(store().q); return f ? L.filter(f) : L; };
  function click(e) {
    const b = e.target.closest('[data-c],[data-q],[data-no]'); if (!b) return; const c = store(), s = st();
    if (b.dataset.c === 'close') return close(); if (b.dataset.c === 'run') return s.ses?.on ? stop() : start(); if (b.dataset.c === 'clr') { c.q = $('#c-q').value = ''; return draw(); }
    if (b.dataset.q) { c.q = $('#c-q').value = c.q === b.dataset.q ? '' : b.dataset.q; return draw(); } if (b.dataset.no) { s.sel = s.sel === +b.dataset.no && !wide() ? 0 : +b.dataset.no; draw(); if (wide()) $('.cr0').focus({ preventScroll: true }); }
  }
  function draw() {
    chips(); if (!el) return; const t = T(); if (!t || t.closed || !t.net.d[dev]) return close(); const c = store(), s = st(), F = filter(c.q), on = !!s.ses?.on, list = $('.cr0'), low = list.scrollHeight - list.scrollTop - list.clientHeight < 60 && (wide() || list.scrollTop > 0); /* на телефоне список начинается с первых кадров */ L = mark(s.ses?.ev || []); const V = F ? L.filter(F) : [], cut = V.slice(0, MAX), sp = span();
    $('[data-c=run]').textContent = on ? tr('Стоп', 'Stop') : tr('Начать заново', 'Start again'); $('[data-c=run]').classList.toggle('alt', on); $('.cq').className = 'cq' + (c.q ? F ? ' y' : ' f' : ''); for (const b of el.querySelectorAll('[data-q]')) b.setAttribute('aria-pressed', b.dataset.q === c.q);
    $('.cs').textContent = s.no && on ? s.no : (on ? tr('Идёт захват', 'Capturing') : tr('Захват остановлен', 'Capture stopped')) + (sp ? tr(`, сюда копирует кадры ${sp} (SPAN)`, `, ${sp} mirrors frames here (SPAN)`) : '') + '. ' + (!L.length ? tr('Кадров пока нет: отправь что-нибудь отсюда или набери команду в консоли любого устройства.', 'No frames yet: send something from here or type a command in any console.') : !F ? tr('Такого фильтра Wireshark не поймёт.', 'Wireshark would not accept this filter.') : c.q ? tr(`Показано ${V.length} из ${L.length}.`, `Showing ${V.length} of ${L.length}.`) : tr(`Кадров: ${L.length}.`, `Frames: ${L.length}.`)) + (V.length > MAX ? tr(` На экране первые ${MAX}, сузь фильтром.`, ` The first ${MAX} are on screen, narrow it with a filter.`) : '');
    const w = wide(), sel = cut.find(f => f.no === s.sel); list.innerHTML = cut.map(f => `<button class="cr c-${f.cls}${f === sel ? ' on' : ''}" role="option" aria-selected="${f === sel}" data-no="${f.no}">${rowHtml(f)}</button>${f === sel && !w ? `<div class="cl2">${layHtml(f)}</div>` : ''}`).join('');
    $('.chow').hidden = L.length > 0; list.hidden = !L.length; $('.cd').hidden = !w; $('.cd').innerHTML = !w ? '' : sel ? `<div class="cl2">${layHtml(sel, 1)}</div>` : `<p class="dim sm">${tr('Выбери кадр, и здесь откроются его слои.', 'Pick a frame to see its layers here.')}</p>`; if (low && on && !s.sel) list.scrollTop = 1e9;
  }
  /* на компьютере окно закрывает тикет и схему, а консоль остаётся видна */
  function place() { if (!el) return; const c = document.querySelector('#con'), t = document.querySelector('.inc .top'); if (!wide() || !c || !t) { el.style.cssText = ''; return; } const x = c.getBoundingClientRect().left; el.style.cssText = `top:${t.getBoundingClientRect().bottom}px;width:${Math.max(x, Math.min(innerWidth * .62, 640))}px`; }
  function close() { el?.remove(); el = null; }
  addEventListener('hashchange', close); addEventListener('resize', () => { if (el) { place(); draw(); } }); addEventListener('keydown', e => { if (e.key === 'Escape' && el && document.querySelector('#sheet').hidden) { e.stopImmediatePropagation(); e.preventDefault(); close(); } }, true);
  return { open, close, count: d => { const t = T(); const s = t?.cap?.net === t?.net && t.cap.by[d]?.ses; return s?.on ? s.ev.length : -1; } };
};
})(typeof window === 'undefined' ? globalThis : window);

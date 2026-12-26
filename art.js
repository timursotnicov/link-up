/* Вся графика игры: сцены клиентов, железо, нашивки, иконки. Только SVG-строки.
   Свет один: закат слева. Поэтому левые кромки теплее, тени плоские и падают вправо.
   Каждый предмет рисуется один раз палитрой q: ON (свет горит) или OFF (темно). */
(root => {
  // ---------- палитра ----------
  const INK = '#12282a', PAPER = '#f4efe2', YEL = '#ffc928', AQUA = '#3fd0c9', CORAL = '#ff6b4a';
  const N = ['#061f22', '#082a2d', '#0c3b3f', '#13494e', '#1c5d62', '#2f7779', '#5b9a94'];
  const ON = {
    on: 1, wall: '#f3d58c', wall2: '#e3b75f', glow: '#fde9b0', floor: '#9a6a3c', wood: '#8b5a35', wood2: '#c08a50',
    ink: INK, metal: '#2c6a6d', metal2: '#5b9a94', paper: PAPER, paper2: '#d8cdb0', red: CORAL, red2: '#c9482d',
    aqua: AQUA, aqua2: '#1f8f8c', yel: YEL, yel2: '#dd9f16', scr: '#c9f3ee', leaf: '#2f7a5c',
  };
  const OFF = {
    on: 0, wall: '#0f4146', wall2: '#0c363a', glow: '#124a4f', floor: '#09292c', wood: '#1a5559', wood2: '#20646a',
    ink: '#072528', metal: '#17494d', metal2: '#23666a', paper: '#2f7376', paper2: '#25646a', red: '#1f5d61', red2: '#174c50',
    aqua: '#20636a', aqua2: '#174c50', yel: '#28696a', yel2: '#1b5559', scr: '#0a2f33', leaf: '#164d4c',
  };

  // ---------- примитивы ----------
  const R = (x, y, w, h, f, r = 0, a = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"${r ? ` rx="${r}"` : ''} ${a}/>`;
  const P = (d, f, a = '') => `<path d="${d}" fill="${f}" ${a}/>`;
  const L = (d, c, w = 1, a = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${a}/>`;
  const C = (x, y, r, f, a = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${a}/>`;
  const SIGN = { 'СДАЁТСЯ': 'FOR RENT', 'СКОРО': 'SOON', 'МОЛОКО': 'MILK', 'КЛИНИКА': 'CLINIC', 'Ш': 'H', 'СКЛАД 1': 'DEPOT 1', 'СКЛАД 2': 'DEPOT 2', 'КАРГО': 'CARGO', 'ЦОД 1': 'DC 1', 'ТП-07': 'TP-07', 'ТИКЕТ': 'TICKET', 'Нет сети': 'No link' };
  const T = (x, y, s, f, t, a = '') => `<text x="${x}" y="${y}" font-size="${s}" fill="${f}" font-weight="800" text-anchor="middle" ${a}>${window.LANG === 'ru' ? t : SIGN[t] || t}</text>`;
  const G = (x, y, s, body, a = '') => `<g transform="translate(${x} ${y})${s === 1 ? '' : ` scale(${s})`}" ${a}>${body}</g>`;
  const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  const cls = (c, delay = 0) => `class="art-${c}"${delay ? ` style="animation-delay:${-delay}s"` : ''}`;
  let counter = 0;

  const CSS = `
.art text{font-family:inherit;letter-spacing:.06em}
@media (prefers-reduced-motion:no-preference){
.art-blink{animation:art-blink 2.4s steps(1) infinite}
.art-alarm{animation:art-alarm 1.2s ease-in-out infinite}
.art-flow{animation:art-flow 2.6s linear infinite}
.art-rise{animation:art-rise 5s ease-out infinite}
.art-spin{animation:art-spin 3s linear infinite;transform-box:fill-box;transform-origin:center}
.art-bob{animation:art-bob 5s ease-in-out infinite}
.art-go{animation:art-go 7s ease-in-out infinite}
.art-nudge{animation:art-nudge 3.6s ease-in-out infinite;transform-box:fill-box;transform-origin:50% 100%}
.art-pop{animation:art-pop .7s 2.3s cubic-bezier(.3,1.5,.5,1) both;transform-box:fill-box;transform-origin:50% 100%}}
.art-lift{opacity:0}
@media (prefers-reduced-motion:no-preference){.art-lift{animation:art-lift 1.3s 1.5s ease-in both}}
@keyframes art-nudge{0%,78%,100%{transform:none}82%,90%{transform:rotate(-2.5deg)}86%,94%{transform:rotate(2.5deg)}}
@keyframes art-pop{from{opacity:0;transform:scale(.5)}}
@keyframes art-lift{0%{opacity:1;transform:none}20%{transform:translate(-2px,0)}30%{transform:translate(2px,0)}45%{opacity:1;transform:translateY(-6px)}100%{opacity:0;transform:translateY(-70px)}}
@keyframes art-blink{0%,70%{opacity:1}75%,85%{opacity:.25}}
@keyframes art-alarm{50%{opacity:.25}}
@keyframes art-flow{to{stroke-dashoffset:-36}}
@keyframes art-rise{0%{opacity:0;transform:translateY(5px)}30%{opacity:.75}100%{opacity:0;transform:translateY(-9px)}}
@keyframes art-spin{to{transform:rotate(360deg)}}
@keyframes art-bob{50%{transform:translateY(1.6px)}}
@keyframes art-go{50%{transform:translateX(5px)}}`;

  // ---------- город и улица ----------
  const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

  // Полоса домов одним контуром; win: цвет редких окон
  function skyline(seed, base, lo, hi, fill, win, sunX) {
    const r = rng(seed); let x = -6, d = `M-6 ${base}`, w = '';
    while (x < 366) {
      const bw = 16 + r() * 22 | 0, h = (Math.abs(x + bw / 2 - sunX) < 34 ? lo * .45 : lo + r() * (hi - lo)) | 0, y = base - h, k = r();
      d += k < .2 ? `V${y}l${bw / 2} -7l${bw / 2} 7` : k < .4 ? `V${y}h${bw / 2}v-9h1.6v9H${x + bw}` : k < .6 ? `V${y}h4v-5h8v5H${x + bw}` : `V${y}H${x + bw}`;
      if (win) for (let j = y + 6; j < base - 8; j += 8) for (let i = x + 4; i < x + bw - 4; i += 6) if (r() < .16) w += `M${i} ${j}h2.6v3.6h-2.6z`;
      x += bw;
    }
    return P(`${d}V${base}z`, fill) + (win ? P(w, win) : '');
  }

  function sky(seed, sunX, night) {
    if (night) return R(0, 0, 360, 210, '#071a2b') + P('M0 70Q180 54 360 78V210H0z', '#0b2a3c') + P('M0 122Q140 112 360 130V210H0z', '#134452') + P(rep(34, i => { const x = (i * 137) % 360, y = (i * 53) % 104 + 5, r = i % 5 ? .9 : 1.5; return `M${x - r} ${y}l${r} ${-r}l${r} ${r}l${-r} ${r}z`; }), '#dcefe6') + C(338, 26, 13, '#f8ecc4') + C(344, 22, 11, '#071a2b')
      + skyline(seed, 172, 34, 78, '#123a4a', '#8d7a45', sunX) + skyline(seed + 7, 172, 18, 52, '#0c2b38', '#f0c765', sunX);
    return R(0, 0, 360, 210, '#114a4f') + P('M0 44Q180 30 360 52V210H0z', '#1b5d60') + P('M0 78Q160 62 360 88V210H0z', '#33756f')
      + P('M0 106Q150 92 360 116V210H0z', '#6d9577') + P('M0 128Q140 118 360 136V210H0z', '#b9a868')
      + C(sunX, 130, 25, '#f0c765') + C(sunX, 130, 17, '#f8dc92')
      + skyline(seed, 172, 34, 78, '#2a6a6a', '', sunX) + skyline(seed + 7, 172, 18, 52, '#175156', '#c9a95c', sunX);
  }

  // Улица в разрезе: тротуар, грунт и жёлтая оптика, которая приходит к объекту
  function ground(route, live) {
    const cable = `M-4 194H${route.map(([x, y], i) => `${x - 7}q7 0 7 -7V${y}${i < route.length - 1 ? `M${x} 194H` : ''}`).join('')}`;
    const main = `M-4 194H${route[route.length - 1][0] - 7}`;
    const d = route.map(([x, y]) => `M${x - 7} 194q7 0 7 -7V${y}`).join('') + main;
    return R(0, 170, 360, 40, N[1]) + R(0, 170, 360, 4, '#3b7f7c') + R(0, 174, 360, 3, N[3])
      + P('M0 186Q60 181 120 185T240 184T360 187V210H0z', N[0])
      + P('M28 203h9l2 3H26zM150 204h12l3 3h-17zM246 201h8l3 4h-14zM322 205h10l2 3h-14zM206 180h6l1 2h-8z', N[2])
      + L(d, '#041719', 6.4) + L(d, YEL, 2.8) + (live ? L(main, '#fff6d6', 2.8, `stroke-dasharray="7 29" ${cls('flow')}`) : '');
  }

  const tree = (x, y, s = 1) => G(x, y, s, R(-1.5, -14, 3, 14, N[0]) + C(0, -22, 11, N[2]) + C(-7, -16, 8, N[2]) + C(7, -15, 8, N[1]) + P('M-9 -28A11 11 0 0 1 0 -33A13 13 0 0 0 -15 -17A8 8 0 0 1 -9 -28z', N[4]));
  const lampPost = (x, y, h, q, dir = 1) => (q.on ? P(`M${x + dir * 9} ${y - h + 3}l-13 ${h - 3}h26z`, YEL, 'opacity=".2"') : '')
    + L(`M${x} ${y}V${y - h + 4}q0 -4 ${dir * 4} -4h${dir * 4}`, N[0], 2) + R(x + dir * 9 - 4, y - h - 1, 8, 3.4, q.on ? '#ffe9a0' : N[4], 1.2);
  const spill = (x, w, q) => q.on ? P(`M${x} 170H${x + w}l7 7H${x - 3}z`, YEL, 'opacity=".55"') : '';

  // ---------- интерьер ----------
  // Комната: стена, тень от левой перегородки, пятно лампы, пол
  const room = (x, y, w, h, q, lamp = x + w / 2) => R(x, y, w, h, q.wall) + P(`M${x} ${y}h${Math.min(w * .3, 14)}L${x} ${y + h * .8}z`, q.wall2)
    + (lamp ? P(`M${lamp - 4} ${y + 9}h8L${Math.min(lamp + 17, x + w)} ${y + h}H${Math.max(lamp - 17, x)}z`, q.glow) : '')
    + R(x, y, w, 2.5, q.wall2) + R(x, y + h - 3, w, 3, q.floor)
    + (lamp ? L(`M${lamp} ${y}v6`, q.ink, 1) + P(`M${lamp - 5} ${y + 10}q0 -5 5 -5t5 5z`, q.red) + R(lamp - 2.5, y + 10, 5, 1.6, q.on ? '#fffbe6' : q.metal) : '');

  // Человек (только при свете). pose: '' стоит, 'sit' сидит; arm: куда тянется рука
  const man = (x, y, q, c, o = {}) => !q.on ? '' : G(x, y, o.s || 1,
    `<g ${o.flip ? 'transform="scale(-1 1)"' : ''}>` + (o.sit ? P('M-4 -11h9q3 0 3 3V0H5V-6H-4z', INK) : P('M-4 -11H4L4.4 0H.9L0 -7L-.9 0H-4.4z', INK))
    + P('M-5 -10V-16.5q0 -4.5 5 -4.5t5 4.5V-10z', c) + (o.apron ? P('M-1 -18H5V-7H-1z', PAPER) : '')
    + C(.6, -24.4, 3.7, o.dark ? '#a8683f' : '#e9ad7d') + P(o.cap ? 'M-3.4 -25.4q-1.6 -5 4 -5.4t4.4 5.4z' : 'M-3.4 -23q-1 -6 4 -5.8q4 .2 3.9 3.4q-4 .8 -5 -.4q-.4 2 -1.4 3.6z', o.cap || '#4a2c1e')
    + L(`M1 -17q1 5 ${o.arm || '6 5'}`, c, 2.8) + '</g>');

  const monitor = (x, y, q, w = 13) => R(x - w / 2, y - 11, w, 8.5, q.ink, 1) + R(x - w / 2 + 1, y - 10, w - 2, 6.5, q.scr) + L(`M${x - w / 2 + 3} ${y - 8}h${w * .45}M${x - w / 2 + 3} ${y - 5.8}h${w * .3}`, q.aqua2, 1) + R(x - 1, y - 3, 2, 2, q.ink) + R(x - 3.5, y - 1, 7, 1, q.ink);
  const desk = (x, y, w, q) => R(x, y - 13, w, 2.6, q.wood2) + R(x + 1.5, y - 10.4, 2, 10.4, q.wood) + R(x + w - 9, y - 10.4, 8, 10.4, q.wood) + R(x + w - 7, y - 7, 4, 1, q.wood2);
  const box = (x, y, w, h, q, c = 'wood2') => R(x, y - h, w, h, q[c]) + R(x + w * .72, y - h, w * .28, h, q.ink, 0, 'opacity=".18"') + R(x + w * .38, y - h, w * .2, h * .32, q.paper);
  const plant = (x, y, q) => P(`M${x} ${y - 6}q-8 -3 -7 -12q6 1 7 8q-1 -9 3 -13q5 5 0 13q3 -5 7 -4q0 6 -7 8z`, q.leaf) + P(`M${x - 4} ${y - 7}h8l-1.4 7h-5.2z`, q.red);
  const shelf = (x, y, w, h, n, q, goods) => R(x, y - h, w, h, q.wood) + rep(n, i => { const r = h / n, t = y - h + i * r; return R(x + 1.4, t + 1.4, w - 2.8, r - 1.6, q.wall2) + goods(x + 2, t + r - .2, w - 4, i); });
  const win = (x, y, w, h, q) => R(x - 1, y - 1, w + 2, h + 2, q.wood) + R(x, y, w, h, '#2b6f73') + P(`M${x} ${y + h}l${w * .7} ${-h}h${w * .3}v${h * .3}l${-w * .5} ${h * .7}z`, '#4a8e88') + R(x + w / 2 - .6, y, 1.2, h, q.wood);

  // Стойка: юниты, порты, лампочки
  const LED = [AQUA, AQUA, YEL];
  function rack(x, y, w, h, q, seed = 1) {
    const n = Math.floor((h - 5) / 6), u = w - 5;
    return R(x, y - h, w, h, N[0], 1.4) + R(x, y - h, 1.4, h, q.on ? '#7fbdb2' : N[5]) + rep(n, i => {
      const t = y - h + 3 + i * 6, k = (i + seed) % 4;
      return R(x + 2.8, t, u, 4.8, k === 2 ? q.metal2 : q.metal, .6)
        + (k === 0 ? P(rep(Math.floor((u - 6) / 3), j => `M${x + 4 + j * 3} ${t + 1.4}h1.9v2h-1.9z`), N[0]) : k === 1 ? L(`M${x + 4.6} ${t + 1.7}h${u - 9}M${x + 4.6} ${t + 3.2}h${u - 9}`, N[0], .7) : R(x + 4, t + 1.2, u - 9, 2.4, N[1], .4))
        + (q.on ? C(x + w - 4.6, t + 2.4, 1.15, LED[(i * 2 + seed) % 3], i % 2 ? cls('blink', i * .7 + seed) : '') : C(x + w - 4.6, t + 2.4, .8, N[4]));
    });
  }

  // ---------- техника на улице ----------
  const wheel = (x, y, r) => C(x, y - r, r, N[0]) + C(x, y - r, r * .45, '#6f9d95');
  const lights = (x, y, q, len) => q.on ? P(`M${x} ${y - 2}l${len} -3v11h${-len * .8}z`, '#ffe28a', 'opacity=".38"') + R(x - 2, y - 2, 3, 4, '#fff3c4', 1) : R(x - 2, y - 2, 3, 4, N[5], 1);
  // Фургон/скорая: нос вправо, 0,0 низ посередине
  const van = (q, body, stripe, extra = '') => P('M-24 -4V-24q0 -3 3 -3H10q3 0 5 3l6 9q3 1 3 4v7z', q[body]) + P('M8 -23h3q2 0 3 2l4 7H8z', q.scr) + P('M-24 -13H24v4H-24z', q[stripe]) + R(4, -23, 1, 18, q.ink, 0, 'opacity=".4"')
    + P('M-24 -6H24v3H-24z', q.ink, 'opacity=".35"') + wheel(-14, 0, 5) + wheel(14, 0, 5) + extra + lights(24, -9, q, 26);
  const truck = (q, c, c2, label = '') => R(-40, -33, 52, 27, q[c]) + rep(8, i => R(-36 + i * 6, -31, 1.4, 23, q[c2])) + (label ? R(-29, -26, 30, 12, q.paper, 1) + T(-14, -17, 8, q.ink, label) : '')
    + R(-40, -6, 76, 3, N[0]) + P('M15 -5V-27h11q3 0 4 3l3 9l3 2v8z', q.paper) + P('M22 -24h4q1.5 0 2 1.6l2.5 7.4H22z', q.scr) + R(15, -12, 21, 3, q[c]) + wheel(-31, 0, 5) + wheel(-20, 0, 5) + wheel(26, 0, 5) + lights(36, -9, q, 22);
  const container = (x, y, w, h, q, c) => R(x, y, w, h, q[c]) + P(rep(Math.floor(w / 4), i => `M${x + 2 + i * 4} ${y + 1.5}h1.3v${h - 3}h-1.3z`), q.ink, 'opacity=".28"') + R(x, y, w, 1.2, q.paper, 0, 'opacity=".35"');
  const cross = (x, y, s, f) => P(`M${x - s / 6} ${y - s / 2}h${s / 3}v${s / 3}h${s / 3}v${s / 3}h${-s / 3}v${s / 3}h${-s / 3}v${-s / 3}h${-s / 3}v${-s / 3}h${s / 3}z`, f);
  const board = (x, y, w, h, q, t, s, bg = 'yel', fg = 'ink') => R(x + 2, y + 2, w, h, N[0], 2, 'opacity=".45"') + R(x, y, w, h, q[bg], 2) + T(x + w / 2, y + h / 2 + s * .36, s, q.on ? q[fg] : '#0b3236', t);
  const legs = (x1, x2, y, h) => R(x1, y, 3, h, N[1]) + R(x2, y, 3, h, N[1]);
  const smoke = (x, y, f) => rep(3, i => C(x + i * 3, y - i * 9, 3.5 + i * 1.6, f, cls('rise', i * 1.6)));
  const shade = (x, w, len = 40) => P(`M${x} 170h${w}l${len} 7H${x + 14}z`, N[0], 'opacity=".4"');

  // Кофейня растёт: k закрытых тикетов, каждый добавляет вещь навсегда. pick: выбор игрока, fresh: номер вещи, которая появляется прямо сейчас
  function cafe(E, s, g) {
    const k = g.k, books = g.pick?.[4] === 'b', neon = g.pick?.[6] === 'b', has = n => k >= n;
    /* новая вещь; в момент открытия она выпрыгивает из-под чехла */
    const N1 = (n, svg) => !has(n) ? '' : g.fresh === n ? `<g ${cls('pop')}>${svg}</g>` : svg;
    const flakes = q => rep(3, i => `<ellipse cx="${194 + i * 8}" cy="143" rx="3" ry="2" fill="${[q.yel2, q.wood2, q.yel2][i]}"/>`) + rep(3, i => C(194 + i * 8, 152.4, 2.5, [q.red, q.yel, q.aqua][i]) + C(194 + i * 8, 152.4, .9, q.wood));
    const sign = q => legs(96, 104, 48, 7) + legs(184, 192, 48, 7) + (!has(6)
      ? R(86, 27, 118, 22, N[0], 1, 'opacity=".45"') + R(84, 25, 118, 22, '#8a6a4a', 1) + L('M88 31h108M88 41h96', '#765838', 1) + T(143, 41.5, 15, '#e9dcc0', 'KETTLE')
      : neon ? R(84, 22, 120, 29, N[0], 4) + R(84, 22, 120, 29, 'none', 4, `stroke="${AQUA}" stroke-width="2"`) + `<text x="154" y="43" font-size="19" fill="none" stroke="${CORAL}" stroke-width="1.6" font-weight="800" text-anchor="middle">KETTLE</text>` + L('M95 33h12v5q0 5 -5 5h-2q-5 0 -5 -5zM107 34q5 0 4 3q-1 2 -4 2', AQUA, 1.6) + L('M99 30q-2 -2 0 -4M103 30q-2 -2 0 -4', PAPER, 1.1, cls('blink'))
        : board(84, 22, 120, 29, q, '', 18) + T(155, 43, 18, INK, 'KETTLE') + G(103, 36.5, 1, `<g transform="rotate(35)"><ellipse rx="6" ry="8.5" fill="${q.wood}"/>${L('M0 -8q-4 4 0 8t0 8', q.yel, 1.6)}</g>`) + rep(15, i => C(88 + i * 8, 22, 1.7, '#fff6d6', i % 2 ? cls('blink', i) : '') + C(88 + i * 8, 51, 1.7, '#fff6d6', i % 2 ? '' : cls('blink', i * .6))));
    const street = q => books
      ? R(14, 158, 34, 3, q.wood2) + R(14, 149, 34, 3, q.wood2) + R(17, 152, 2, 18, N[0]) + R(43, 152, 2, 18, N[0]) + man(26, 168, q, q.red, { sit: 1, arm: '7 1' }) + P('M31 148l6 -2v7l-6 2zM31 148l-5 -2v7l5 2z', PAPER) + R(56, 140, 2.4, 30, q.wood) + P('M48 128l9 -6l9 6z', q.red2) + R(50, 128, 15, 13, q.wood) + rep(5, i => R(51.6 + i * 2.5, 130 + i % 2, 2, 10 - i % 2, [q.red, q.yel, q.aqua, PAPER, q.leaf][i]))
      : P('M66 100H34l-8 14H66z', q.paper) + rep(4, i => P(`M${66 - i * 8} 100h-4L${61 - i * 10} 114h5z`, q.red)) + P('M26 114h40v3H26z', q.red2) + L('M66 124Q40 142 12 126', '#8a6a3a', 1) + rep(5, i => C(58 - i * 10, 129.5 + [0, 3.4, 4.4, 3.4, .4][i], 2.3, '#ffe58f')) + R(11, 122, 2, 48, N[0]) + R(24, 154, 22, 2.4, q.paper) + R(34, 156, 2, 14, N[0]) + man(20, 170, q, q.yel, { sit: 1 }) + man(51, 170, q, q.metal2, { sit: 1, flip: 1 }) + R(14, 159, 8, 2, N[0]) + R(48, 159, 8, 2, N[0]);
    const SPOT = [[203, 167, 24, 24], [106, 107, 34, 26], [200, 107, 26, 24], [38, 170, 40, 30], [155, 134, 18, 13], [144, 52, 126, 31], [246, 167, 32, 30], [246, 181, 34, 26]];
    const cover = (i, c) => SPOT[i] ? (i === 4 && c === 'nudge' ? R(145, 134, 20, 2, s.pos ? ON.wood : OFF.wood) : '') + `<g ${cls(c)}>${tarp(...SPOT[i])}</g>` : '';
    return shade(66, 256)
      + R(66, 58, 156, 112, '#7d4636') + R(66, 58, 4, 112, '#c17a55') + R(62, 54, 164, 6, '#a35a42') + R(62, 54, 164, 2, '#d59a6c')
      + P('M218 118L270 88L322 118z', '#5c3830') + P('M218 118L270 88L273 90L226 118z', '#b06a4b') + R(222, 116, 96, 54, '#6b4034') + R(290, 72, 13, 34, '#7d4636') + R(290, 72, 3, 34, '#c17a55') + R(287, 69, 19, 5, '#a35a42')
      + (g.fresh === 6 ? `<g ${cls('pop')}>${sign(ON)}</g>` : sign(ON))
      // кабинет: сначала ноутбук на коробках
      + E(s.office, q => room(72, 64, 78, 46, q, 96) + (has(2) ? N1(2, win(126, 72, 16, 18, q) + desk(84, 107, 40, q) + monitor(112, 94, q, 15) + man(94, 107, q, q.yel, { arm: '8 5' }) + plant(140, 107, q) + R(76, 74, 11, 9, q.wood) + R(77, 75, 9, 7, q.aqua2))
        : box(120, 107, 14, 11, q) + box(134, 107, 12, 9, q) + box(124, 96, 12, 9, q) + man(84, 107, q, q.yel, { arm: '7 3' })))
      // шкаф: роутер и коммутатор на полке, позже ИБП
      + E(1, q => room(153, 64, 26, 46, q, 0) + (has(6) ? rack(156, 107, 20, 38, q, 2) : R(156, 84, 20, 2, q.wood) + R(158, 78, 16, 6, q.metal, 1) + R(156, 97, 20, 2, q.wood) + R(157, 91, 18, 6, q.metal2, 1) + rep(4, i => C(160 + i * 4, 94, 1, AQUA, i % 2 ? cls('blink', i) : '')) + L('M160 84q-4 6 2 8M170 84q6 4 0 8M164 99q-6 6 4 8', YEL, 1.2)) + N1(6, R(156, 98, 20, 9, q.yel, 1) + R(158, 100, 8, 5, q.ink, .6) + L('M172 99.6l-2.4 3h3l-2 3', q.ink, 1.1)))
      // склад: пустая полка, после поставщика полная
      + E(1, q => room(182, 64, 36, 46, q, 0) + shelf(185, 107, 30, 36, 2, q, (x, y, w, i) => has(3) ? N1(3, rep(3, j => P(`M${x + j * 9} ${y - 1}q-1 -10 2 -11h4q3 1 2 11z`, j === i ? q.red : q.wood2))) : i ? P(`M${x} ${y - 1}q-1 -8 2 -9h4q3 1 2 9z`, q.wood2) : ''))
      // зал
      + E(s.pos || s.office || s.guest ? 1 : 0, q => spill(72, 66, q) + room(72, 118, 68, 52, q, 106) + win(78, 128, 15, 22, q)
        + (has(4) ? N1(4, (books ? shelf(75, 153, 20, 28, 3, q, (x, y) => rep(6, j => R(x + j * 2.6, y - 6.5 + j % 2, 2, 6 - j % 2, [q.red, q.aqua, q.yel, q.paper, q.leaf, q.wood2][j]))) : '') + R(99, 154, 24, 2.4, q.wood2) + R(110, 156, 2.4, 11, q.wood) + P('M107 154l-2 -8h11l2 8z', q.metal) + R(90, 156, 9, 2, q.wood) + R(91, 157, 2, 10, q.wood) + man(95, 167, q, q.red, { sit: 1, arm: '9 4' }) + man(130, 167, q, q.metal, { flip: 1, dark: 1, arm: '8 4' }))
          : R(96, 155, 16, 2, q.wood2) + R(103, 157, 2, 10, q.wood) + (has(1) ? N1(1, man(120, 167, q, q.red, { arm: '7 5' }) + man(133, 167, q, q.metal2, { dark: 1, arm: '8 2' })) : '')))
      // стойка: вначале одна касса
      + E(s.pos, q => spill(142, 76, q) + room(142, 118, 76, 52, q, 160) + man(173, 160, q, q.aqua2, { apron: 1, flip: 1, arm: '8 2' }) + N1(5, man(186, 160, q, q.red2, { apron: 1, dark: 1, arm: '7 1' }) + R(145, 132, 20, 2, q.wood) + R(146, 121, 18, 11, q.on ? '#8fe0dc' : q.scr, 1) + R(146, 129.5, 18, 2.5, q.yel2) + G(153, 125.5, 1, `<g ${cls('bob')}>${P('M-3 0q3 -3 5 0l2 -1.6v3.4L2 0q-2 3 -5 0z', q.red)}</g>`) + G(159, 128, 1, `<g ${cls('bob', 2)}>${P('M-2 0q2 -2 3.4 0l1.4 -1v2.2L1.4 0q-1.4 2 -3.4 0z', q.yel)}</g>`) + L('M149 129.6q-1 -3 0 -5', q.leaf, 1.2))
        + R(148, 151, 40, 16, q.wood) + R(146, 149, 44, 3, q.wood2) + rep(4, i => R(151 + i * 9, 154, 6, 11, q.wood2)) + R(154, 141, 11, 8, q.ink, 1) + P('M153 142l3 -8h10l-2 8z', q.metal) + P('M157 140.5l1.8 -5h5l-1.2 5z', q.scr)
        + N1(1, R(190, 137, 26, 30, q.wood, 1) + R(191.5, 138.5, 23, 17, q.on ? '#fff3c9' : q.scr, 1) + R(191.5, 145.5, 23, 1, q.metal2) + flakes(q) + R(196, 121, 17, 13, q.ink, 1) + L('M199 125h10M199 128h7M199 131h9', q.paper, 1.2)))
      // соседнее помещение
      + (has(7) ? N1(7, E(s.bakery ? 1 : 0, q => room(226, 120, 40, 50, q, 0) + R(231, 130, 30, 37, q.red2, 2) + R(231, 130, 30, 5, q.red) + R(235, 139, 22, 11, N[0], 5) + (q.on ? P('M238 150q0 -8 4 -9q0 3 3 4q1 -5 5 -6q-1 5 3 11z', '#ffb02e') + P('M243 150q1 -5 3 -5t3 5z', '#fff0b8') : '') + R(235, 154, 22, 9, q.ink, 2) + (q.on ? smoke(296, 62, '#cfe0d2') : ''))
        + E(s.bakery ? 1 : 0, q => spill(268, 46, q) + room(266, 120, 48, 50, q, 288) + shelf(297, 153, 16, 26, 2, q, (x, y) => rep(2, j => `<ellipse cx="${x + 3 + j * 6}" cy="${y - 3}" rx="3" ry="2.6" fill="${q.yel2}"/>`)) + man(281, 167, q, q.paper, { cap: PAPER, arm: '8 4' }) + R(286, 154, 27, 3, q.wood2) + R(288, 157, 3, 10, q.wood) + R(308, 157, 3, 10, q.wood) + rep(3, i => P(`M${288 + i * 8} 154q0 -5 3.5 -5t3.5 5z`, q.yel2))))
        : room(226, 120, 88, 50, OFF, 0) + L('M232 166l14 -34M240 166l14 -34M236 158h8M239 150h8M242 142h8', N[4], 2) + box(290, 167, 14, 10, OFF) + (s.bakery === undefined ? G(270, 143, 1, R(-31, -11, 62, 22, N[0], 2, 'opacity=".45"') + R(-32, -12, 62, 22, PAPER, 2) + T(-1, 3.6, 10.5, INK, 'СДАЁТСЯ')) : G(284, 136, 1, R(-24, -9, 48, 18, PAPER, 2) + T(0, 3.8, 10.5, INK, 'СКОРО'))))
      + (has(4) ? N1(4, street(ON)) : '') + (has(3) ? N1(3, G(338, 170, .84, van(ON, 'paper', 'aqua', T(-8, -16, 5.6, INK, 'МОЛОКО')))) : '')
      // камеры, ночная смена, курьер
      + N1(8, rep(2, i => G([224, 64][i], [96, 74][i], 1, `<g ${i ? 'transform="scale(-1 1)"' : ''}>` + L('M0 0h5', PAPER, 2) + R(4, -3, 11, 5.6, PAPER, 1.4) + C(14.5, -.2, 1.5, INK) + C(6.4, -1.4, .9, CORAL, cls('blink', i)) + '</g>'))
        + G(246, 181, 1, C(-11, -6, 6, 'none', `stroke="${INK}" stroke-width="2.2"`) + C(12, -6, 6, 'none', `stroke="${INK}" stroke-width="2.2"`) + L('M-11 -6L-3 -15H8L12 -6L2 -6L-3 -15M8 -15l2 -5h4', CORAL, 2) + man(-1, -7, ON, ON.leaf, { sit: 1, cap: YEL, arm: '8 1' }) + R(-23, -27, 16, 14, YEL, 1.5) + R(-23, -27, 4, 14, ON.yel2, 1.5)))
      // что сломано
      + (s.pos === 0 ? [[120, ON.yel], [135, ON.metal2, 1], [151, ON.aqua2], [167, ON.red, 1]].slice(0, k ? 4 : 3).map(([x, c, d]) => man(x, 181, ON, c, { s: 1.12, arm: d ? '8 4' : '9 1', dark: d })).join('') + G(181, 146, 1, C(0, 0, 8, CORAL) + L('M0 -4V1M0 4V4.2', '#fff', 2.4)) : '')
      + (s.guest === undefined ? '' : G(106, 134, 1, R(-11, -10, 22, 17, N[0], 3, 'opacity=".75"') + L('M-7 -3Q0 -9 7 -3M-4 .5Q0 -3 4 .5', s.guest ? YEL : '#7fa3a3', 1.8) + C(0, 4, 1.5, s.guest ? YEL : '#7fa3a3') + (s.guest ? '' : L('M-8 5L8 -9', CORAL, 2.2))))
      + (g.fresh ? cover(g.fresh - 1, 'lift') : g.box ? cover(k, 'nudge') : '');
  }

  // ---------- сцены: n элементов, рисует draw(E), E(i, q => svg) ----------
  const SCENES = {
    coffee: { n: 12, seed: 41, sun: 34, cable: [[164, 108]] },

    /* школа: слева библиотека (0-3), посередине главный корпус (4, 5, 10, 11), справа спортзал (6-9). Пары элементов идут в порядке тикетов */
    campus: { n: 25, seed: 119, sun: 326, cable: [[54, 160], [180, 164], [300, 160]], draw: (E, done, fresh) => {
      /* обновки по мере закрытых тикетов: табло 10, экран 12, клумба 13, медпункт 14; под чехлом ждёт следующая */
      const has = n => done[n - 1], wait = [10, 12, 13, 14].find(n => !has(n)), now = done.some(Boolean);
      const up = (n, x, y, w, h, svg) => has(n) ? (fresh === n ? `<g ${cls('pop')}>${svg}</g><g ${cls('lift')}>${tarp(x, y, w, h)}</g>` : svg) : now && wait === n && n !== 13 ? `<g ${cls('nudge')}>${tarp(x, y, w, h)}</g>` : '';
      return shade(12, 88, 30) + R(12, 104, 88, 66, '#2a6c6e') + R(12, 104, 4, 66, '#a9c9b2') + P('M6 104L56 82L106 104z', '#4b8f8b') + P('M6 104L56 82L58 83L14 104z', '#c4d6b8') + R(6, 103, 100, 3, '#205d61')
      + shade(116, 132, 30) + R(116, 66, 132, 104, '#a9bfae') + R(116, 66, 132, 4, '#d9ddc6') + R(243, 66, 5, 104, '#6f9489') + R(110, 62, 144, 5, '#5f867d') + R(166, 34, 32, 28, '#a9bfae') + R(166, 34, 3, 28, '#d9ddc6') + P('M162 34L182 19L202 34z', '#4d736c')
      // новое крыло: 14 и 15 кабинеты, 16 и 17 папка на экранах
      + R(248, 50, 104, 74, '#8fae9f') + R(248, 46, 108, 5, '#5f867d') + R(347, 51, 5, 60, '#6f9489')
      + E(14, q => room(252, 56, 40, 32, q, 0) + rep(2, i => G(254 + i * 19, 86, .62, desk(6, 0, 22, q) + monitor(18, -13, q) + man(4, 0, q, [q.aqua2, q.yel][i], { sit: 1, arm: '8 3', dark: !i }))))
      + E(15, q => room(294, 56, 27, 32, q, 0) + R(297, 79, 20, 2.5, q.paper) + R(299, 81.5, 16, 5, q.metal2) + P('M301 79l2 -5v-3h3v3l2 5z', q.aqua) + P('M311 79v-6h3v6z', q.red) + man(317, 86, q, PAPER, { flip: 1, s: .62, arm: '7 3' }))
      + E(17, q => room(323, 56, 22, 32, q, 0) + R(325, 79, 18, 2.5, q.wood2) + R(326, 81.5, 2, 5, q.wood) + R(340, 81.5, 2, 5, q.wood) + R(327, 60, 14, 8, q.scr, 1) + P('M330 62.500h3l1 1h4v3.500h-8z', q.yel) + man(332, 86, q, q.red, { sit: 1, s: .62, arm: '7 2' }))
      + E(16, q => R(262, 59, 20, 10, q.scr, 1) + P('M268 61.500h3l1 1h5v4.500h-9z', q.yel))
      + shade(262, 90, 30) + P('M262 170V116Q307 84 352 116V170z', '#256a6d') + P('M258 118Q307 78 356 118L352 121Q307 88 262 121z', '#7da094') + R(262, 118, 4, 52, '#8cbcab')
      + E(2, q => spill(20, 70, q) + room(20, 134, 76, 36, q, 0) + R(26, 154, 36, 3, q.wood2) + R(29, 157, 3, 10, q.wood) + R(56, 157, 3, 10, q.wood) + P('M37 154l5 -2l5 2v-3l-5 -2l-5 2z', q.paper) + man(27, 167, q, q.yel, { sit: 1, s: .85, arm: '8 3' }) + man(62, 167, q, q.red, { sit: 1, s: .85, flip: 1, dark: 1, arm: '8 3' }) + R(72, 154, 22, 13, q.aqua2) + R(70, 152, 26, 3, q.wood2) + monitor(78, 152, q, 11))
      + E(3, q => room(20, 109, 36, 22, q, 0) + shelf(22, 129, 32, 18, 2, q, (x, y, w, i) => rep(7, j => R(x + j * 4.1, y - 5 - (i + j) % 3, 2.8, 5 + (i + j) % 3, [q.aqua2, q.red, q.paper, q.yel][(i * 2 + j) % 4]))))
      + E(5, q => room(60, 109, 36, 22, q, 0) + shelf(62, 129, 18, 18, 2, q, (x, y, w, i) => rep(4, j => R(x + j * 3.7, y - 5 - (i + j) % 2, 2.6, 5 + (i + j) % 2, [q.red, q.aqua, q.yel, q.paper][(i + j) % 4]))) + man(88, 129, q, q.aqua2, { s: .7, flip: 1, arm: '8 -1' }))
      + E(3, q => C(56, 95, 6.5, q.on ? PAPER : N[3]) + P('M51.5 92.5q2.5 -1 4.5 .7q2 -1.7 4.500 -.7v5q-2.500 -1 -4.500 .7q-2 -1.700 -4.500 -.7z', q.on ? q.aqua2 : N[5]))
      + E(10, q => room(122, 74, 56, 40, q, 134) + R(144, 79, 28, 16, q.leaf, 1) + L('M148 85h12M148 89h18', q.paper, 1.2) + man(140, 111, q, q.aqua2, { arm: '8 -3', s: .85 }) + man(156, 111, q, q.yel, { sit: 1, flip: 1, s: .72 }) + man(170, 111, q, q.red, { sit: 1, flip: 1, dark: 1, s: .72 }))
      + E(11, q => room(184, 74, 56, 40, q, 0) + R(190, 79, 22, 14, q.scr, 1) + P('M193 90l5 -7l4 4l3 -3l5 6z', q.aqua2) + rep(2, i => G(194 + i * 22, 111, .72, desk(6, 0, 24, q) + monitor(20, -13, q) + man(4, 0, q, [q.red, q.yel][i], { sit: 1, arm: '8 3', dark: i }))))
      + E(0, q => room(122, 120, 34, 50, q, 0) + rack(126, 167, 17, 40, q, 1) + (q.on ? man(150, 167, q, q.metal, { cap: YEL, flip: 1, arm: '7 2', s: .9 }) : ''))
      + E(1, q => spill(160, 42, q) + R(160, 120, 42, 50, q.wall) + R(164, 126, 16, 44, q.metal2) + R(182, 126, 16, 44, q.metal2) + R(166, 129, 12, 22, q.scr) + R(184, 129, 12, 22, q.scr) + R(177, 150, 1.6, 7, q.yel) + R(183.4, 150, 1.6, 7, q.yel) + board(140, 50, 84, 17, q, 'OAK HILL', 11.5, 'paper') + C(182, 42, 7.2, q.on ? PAPER : N[3]) + L('M182 42V37.5M182 42l3 2', q.on ? INK : N[5], 1.3))
      + E(4, q => room(206, 120, 34, 50, q, 0) + R(210, 153, 28, 14, q.wood) + R(208, 151, 32, 3, q.wood2) + monitor(218, 151, q, 12) + man(233, 163, q, q.red, { flip: 1, s: .9, arm: '7 4' }) + R(222, 126, 13, 10, q.paper) + L('M224 129h9M224 132h6', q.aqua2, 1))
      + E(6, q => spill(268, 78, q) + room(270, 122, 76, 48, q, 0) + R(270, 165, 76, 5, q.wood2) + L('M308 165v5M286 165v5M330 165v5', q.paper, 1) + R(338, 128, 3, 16, q.paper) + L('M331 142h7M332 142l1 7M337 142l-1 7', q.red, 1.6) + man(290, 166, q, q.yel, { arm: '7 -3' }) + man(312, 166, q, q.aqua2, { flip: 1, dark: 1, arm: '6 2' }) + (q.on ? C(325, 146, 3.8, '#e07b34') + L('M321.400 146h7.200M325 142.400v7.200', '#8a4318', .7) : ''))
      + up(10, 306, 167, 26, 22, R(292, 120.5, 35, 14.5, INK, 2) + R(292, 120.5, 35, 14.5, 'none', 2, `stroke="${YEL}" stroke-width=".9"`) + T(301, 130.5, 9, YEL, '24') + T(318, 130.5, 9, CORAL, '21') + C(309.5, 125.5, .9, PAPER, cls('blink')) + C(309.5, 129, .9, PAPER, cls('blink')) + rep(8, i => R(295 + i * 3.8, 132.2, 2, 1.2, i % 3 ? N[4] : AQUA)))
      + E(7, q => G(274, 126, 1, L('M0 0h4', q.paper, 1.6) + R(3, -2.5, 10, 5, q.paper, 1.2) + C(12, 0, 1.4, INK) + (q.on ? C(5, -1, .9, CORAL, cls('blink')) : '')))
      + E(8, q => C(307, 107, 6, q.on ? YEL : N[3]) + L('M301 107h12M307 101v12', q.on ? '#a8691a' : N[1], .9))
      + up(12, 90, 151.500, 10, 13, P('M89 137.5L64 137v13z', '#fffbe6', 'opacity=".55"') + R(39, 136, 26, 15.5, PAPER, .8) + R(40.5, 137.5, 23, 12.5, '#1f6f86') + C(57, 141, 2.2, YEL) + P('M40.5 150l6 -6l4 3.500l4 -2.500l9 5z', '#0e3f4a') + R(38, 134.6, 28, 1.8, INK, .8) + L('M91 134v2', INK, 1.2) + R(87, 136, 7, 4, INK, 1) + C(87, 138, 1.2, '#fffbe6'))
      + E(12, q => R(43, 146, 11, 7.500, q.scr, 1) + R(41, 153, 14, 1.600, q.metal) + C(48.500, 149.700, 1.200, q.on ? PAPER : N[5]))
      + E(19, q => L('M266 119q41 -26 82 0', q.paper, .8) + rep(7, i => P(`M${271 + i * 11} ${[116, 111, 108, 107, 108, 111, 116][i]}h6l-3 6z`, [q.red, q.yel, q.aqua2][i % 3])))
      // клумба на месте раскопа, медпункт у приёмной с телефоном, птицы над двором
      + (has(13) || wait !== 13 || !now ? '' : P('M120 172q4 -8 11 -7q5 -5 11 0q9 0 13 7z', '#4a3527') + P('M124 171q8 -5 14 -3l-4 3z', '#6b4d38') + G(152, 171, 1, P('M-4 0L0 -12L4 0z', CORAL) + R(-2.6, -5.5, 5.2, 2.2, PAPER) + R(-6, -1, 12, 1.8, '#c9482d', .6)) + L('M133 166l9 -20', '#c08a50', 1.8) + P('M130 165l5 2l-2 7q-4 -1 -5 -5z', '#a4cbbd'))
      + up(13, 138, 172, 30, 14, R(119, 165, 38, 7.5, '#a35a42', 1) + R(119, 165, 38, 2, '#d59a6c', 1) + rep(9, i => L(`M${122.5 + i * 3.9} 165v${-5 - i % 3 * 1.8}`, '#2f7a5c', 1.2) + C(122.5 + i * 3.9, 158.5 - i % 3 * 1.8, 2.3, [CORAL, YEL, PAPER][i % 3]) + C(122.5 + i * 3.9, 158.5 - i % 3 * 1.8, .8, '#a8691a')))
      + up(14, 255, 171, 16, 26, R(247.5, 126, 16, 44, PAPER) + R(247.5, 126, 16, 2.5, '#d8cdb0') + R(250, 143, 11, 27, ON.wall) + R(250, 143, 11, 27, 'none', 0, `stroke="${ON.aqua2}" stroke-width="1.2"`) + man(255.5, 169, ON, PAPER, { s: .8, dark: 1, arm: '5 -7' }) + R(257.6, 151, 2, 5, CORAL, .8) + C(255.5, 135, 6, '#fff') + cross(255.5, 135, 8.5, '#e0412a'))
      + E(24, q => L('M214 40q2.500 -3 5 0q2.500 -3 5 0M230 32q2 -2.500 4 0q2 -2.500 4 0', q.on ? PAPER : N[4], 1.1))
      + tree(109, 170, .62) + (has(14) || wait === 14 ? '' : tree(256, 170, .66)); } },

    clinic: { n: 12, seed: 97, sun: 322, cable: [[173, 104]], draw: E => shade(34, 262)
      + R(30, 56, 268, 114, '#a9bfae') + R(30, 56, 268, 5, '#d9ddc6') + R(293, 56, 5, 114, '#6f9489') + R(34, 107, 260, 7, '#8dab9e') + R(30, 107, 264, 2, '#d9ddc6')
      + P('M44 56V46H92V56z', '#7da094') + R(48, 42, 14, 4, '#5f867d') + R(262, 46, 24, 10, '#7da094') + L('M266 50h16M266 53h16', '#4d736c', 1.2)
      + E(9, q => legs(128, 134, 48, 8) + legs(200, 206, 48, 8) + board(104, 22, 124, 26, q, '', 13.5, 'paper') + T(179, 40, 14, q.on ? INK : '#0b3236', 'КЛИНИКА') + R(104, 22, 27, 26, q.aqua, 2) + cross(117.5, 35, 17, q.on ? PAPER : N[2]))
      + E(4, q => room(36, 62, 56, 45, q, 58) + desk(48, 104, 34, q) + monitor(72, 91, q) + man(54, 104, q, PAPER, { arm: '8 5' }) + R(78, 70, 9, 12, q.paper) + L('M80 73h5M80 76h5M80 79h3', q.aqua2, 1))
      + E(5, q => room(95, 62, 66, 45, q, 112) + R(102, 92, 40, 4, q.paper) + P('M112 92q6 -6 14 -4l16 1v3z', q.aqua) + R(100, 84, 3, 20, q.metal) + R(141, 88, 3, 16, q.metal) + (q.on ? C(108, 88, 3.6, '#e9ad7d') + P('M104.5 87q1 -4 5 -3l1 1.4z', '#4a2c1e') : R(103, 88, 9, 4, q.paper2, 2)) + R(134, 68, 22, 15, q.ink, 1.5) + L('M137 76h4l2 -5l3 9l2 -4h5', q.on ? AQUA : q.metal2, 1.5) + L('M150 83v21', q.metal, 1.5) + man(153, 104, q, q.aqua2, { flip: 1, arm: '7 3' }))
      + E(6, q => room(164, 62, 22, 45, q, 0) + rack(166, 104, 18, 38, q, 1))
      + E(7, q => room(189, 62, 54, 45, q, 0) + (q.on ? P('M207 76h16l9 18h-34z', '#fffbe6') : '') + L('M215 62v5q0 4 0 4', q.metal, 2) + P('M205 77q0 -7 10 -7t10 7z', q.metal2) + rep(3, i => C(209 + i * 6, 77, 2, q.on ? '#fff' : q.metal)) + R(199, 92, 32, 4, q.aqua) + R(212, 96, 6, 8, q.metal) + man(197, 104, q, q.aqua2, { cap: AQUA, arm: '8 1' }) + man(234, 104, q, q.aqua2, { cap: AQUA, flip: 1, arm: '8 1', dark: 1 }) + P('M203 92q3 -4 10 -4l15 2v2z', q.paper) + (q.on ? C(226, 89.5, 3, '#e9ad7d') : ''))
      + E(8, q => room(246, 62, 46, 45, q, 0) + shelf(250, 84, 38, 17, 1, q, (x, y, w) => rep(5, j => P(`M${x + 1 + j * 7} ${y - 1.4}v-9h3v9z`, [q.aqua, q.red, q.yel][j % 3]) + R(x + .5 + j * 7, y - 12, 4, 2, q.paper))) + R(250, 92, 40, 2.5, q.paper) + R(252, 94.5, 36, 9.5, q.metal2) + P('M260 92v-2h3v-7l-2 -2l3 -3l4 4q4 5 0 8h2v2z', q.ink) + man(278, 104, q, PAPER, { flip: 1, arm: '7 3' }))
      + E(1, q => spill(36, 50, q) + room(36, 115, 52, 55, q, 0) + R(42, 156, 40, 8, q.red, 2) + R(42, 147, 40, 10, q.red2, 3) + R(45, 164, 2, 3, q.ink) + R(77, 164, 2, 3, q.ink) + man(52, 167, q, q.yel, { sit: 1, arm: '5 1' }) + man(71, 167, q, q.metal, { sit: 1, dark: 1, arm: '5 1' }) + L('M52 126a14 14 0 0 1 20 0M56 130a8.5 8.5 0 0 1 12 0', q.aqua2, 2, q.on ? '' : 'opacity=".4"') + C(62, 133.5, 1.8, q.aqua2))
      + E(0, q => spill(92, 54, q) + room(91, 115, 58, 55, q, 137) + R(97, 119, 18, 12, q.aqua2, 1) + cross(106, 125, 8, q.paper) + man(112, 162, q, PAPER, { arm: '7 4' }) + P('M100 150h36v17h-32q-4 0 -4 -4z', q.aqua) + R(97, 148, 42, 3, q.paper) + monitor(128, 148.5, q, 12) + man(145, 167, q, q.red, { flip: 1, arm: '7 4', s: .95 }))
      + E(2, q => spill(154, 48, q) + room(152, 115, 52, 55, q, 166) + R(184, 121, 16, 24, q.paper) + T(192, 129, 7, q.ink, 'Ш') + L('M188 133h8M189 137h6M190 141h4', q.ink, 1.3) + R(160, 153, 36, 4, q.aqua) + R(163, 157, 3, 10, q.metal) + R(190, 157, 3, 10, q.metal) + man(178, 163, q, q.yel, { sit: 1, flip: 1, s: .95 }) + man(158, 167, q, PAPER, { arm: '9 0' }))
      + E(3, q => spill(208, 82, q) + room(207, 115, 86, 55, q, 0) + R(228, 121, 36, 46, q.paper, 8) + R(228, 121, 6, 46, q.paper2, 3) + C(247, 143, 12.5, q.paper2) + C(247, 143, 9.5, N[1]) + (q.on ? L('M238 139a10 10 0 0 1 9 -6.5', AQUA, 2) : '') + R(247, 146, 40, 4, q.aqua) + R(276, 150, 7, 17, q.metal2) + (q.on ? P('M250 146q8 -7 18 -5l8 2v3z', '#8ad8d0') + C(279, 142.5, 3.6, '#e9ad7d') : '') + man(218, 167, q, PAPER, { arm: '7 2' }))
      + E(11, q => P('M34 128H8v5h26z', q.aqua) + P('M34 128H8v1.6h26z', q.paper) + R(11, 133, 2.5, 37, N[1]) + (q.on ? P('M14 133h18l4 37H10z', YEL, 'opacity=".22"') : '') + man(24, 170, q, q.red2, { arm: '6 5' })) + tree(-1, 170, .75)
      + E(10, q => G(327, 170, 1, van(q, 'paper', 'red', cross(-9, -19, 9, q.red) + R(-3, -31, 9, 4, q.on ? CORAL : N[4], 1.5, q.on ? cls('alarm') : '')))) },

    /* колледж: слева главный корпус (класс, учебная часть, портал, вход), справа мастерские с роботом, сверху облако. Пары элементов идут в порядке тикетов. Крыша корпуса свободна под точки Wi-Fi */
    college: { n: 22, seed: 71, sun: 28, cable: [[62, 164], [296, 166]], draw: E =>
      // облако студентов и линия к башне
      E(1, q => (q.on ? L('M264 52Q208 26 147 46', AQUA, 2, `stroke-dasharray="4 5" ${cls('flow')}`) : L('M264 52Q208 26 147 46', N[4], 1.4, 'stroke-dasharray="2 5"')) + P('M270 68a13 13 0 0 1 -1 -26a18 18 0 0 1 33 -6a15 15 0 0 1 20 9a12 12 0 0 1 2 23z', q.on ? '#d9ebe2' : N[3]) + P('M270 68a13 13 0 0 1 -1 -26a18 18 0 0 1 33 -6q-20 -2 -22 14q-12 2 -10 18z', q.on ? PAPER : N[4]) + rep(3, i => R(277 + i * 13, 48, 10, 13, q.on ? '#2a686b' : N[2], 1) + R(278.5 + i * 13, 50, 7, 2, q.scr) + R(278.5 + i * 13, 54, 7, 2, q.scr) + C(279.6 + i * 13, 58.8, .9, q.on ? YEL : N[4], q.on ? cls('blink', i) : '')))
      // главный корпус
      + shade(28, 204, 30) + R(28, 78, 204, 92, '#8a4a3a') + R(28, 78, 4, 92, '#c98662') + R(228, 78, 4, 92, '#5c3028') + R(22, 73, 216, 6, '#d8cdb0') + R(22, 73, 216, 2, PAPER) + P('M34 73L44 60H112V73zM146 73V60H216L226 73z', '#3f6f6c') + P('M34 73L44 60H49L39 73z', '#a9c9b2')
      + R(112, 38, 34, 36, '#d8cdb0') + R(112, 38, 4, 36, PAPER) + R(142, 38, 4, 36, '#a89c7c') + P('M108 38L129 20L150 38z', '#3f6f6c') + P('M108 38L129 20L131 22L115 38z', '#a9c9b2') + L('M129 20V11', N[1], 1.6)
      + R(32, 122, 196, 6, '#c9bd9c') + R(32, 122, 196, 1.6, PAPER)
      + E(9, q => C(129, 53, 8.5, q.on ? PAPER : N[3]) + C(129, 53, 8.5, 'none', `stroke="${q.on ? '#8a6a3a' : N[1]}" stroke-width="1.4"`) + L('M129 53V47M129 53l4 2.5', q.on ? INK : N[5], 1.4) + P('M129 11l9 2.500l-9 3z', q.on ? CORAL : N[4]))
      // класс: три стола, преподаватель у экрана
      + E(0, q => room(36, 82, 76, 40, q, 0) + R(41, 86, 22, 14, q.scr, 1) + T(52, 96, 9, q.on ? INK : N[4], '::') + man(68, 119, q, q.red, { s: .85, flip: 1, dark: 1, arm: '8 -3' }) + rep(2, i => G(76 + i * 17, 119, .68, desk(6, 0, 20, q) + monitor(17, -13, q, 11) + man(4, 0, q, [q.yel, q.aqua2][i], { sit: 1, arm: '8 3', dark: i }))))
      // Дерек у окна со своим роутером
      + E(8, q => room(116, 82, 44, 40, q, 0) + win(121, 88, 13, 17, q) + R(136, 106, 21, 2.4, q.wood2) + R(138, 108.4, 2, 11, q.wood) + R(153, 108.4, 2, 11, q.wood) + R(138, 100.5, 17, 5.5, q.metal2, 1) + rep(4, i => R(140 + i * 3, 102.5, 2, 2, q.ink)) + C(153, 103.5, 1, q.on ? YEL : N[4], q.on ? cls('blink') : '') + man(131, 119, q, q.aqua2, { s: .9, arm: '8 1' }))
      // учебная часть: Гейл и список
      + E(2, q => room(164, 82, 60, 40, q, 0) + shelf(200, 119, 21, 32, 3, q, (x, y, w, i) => rep(5, j => R(x + j * 3.4, y - 6.5 + (i + j) % 2, 2.6, 6 - (i + j) % 2, [q.aqua2, q.red, q.paper, q.yel][(i + j) % 4]))) + G(170, 119, .82, desk(8, 0, 26, q) + monitor(23, -13, q) + man(5, 0, q, q.yel, { sit: 1, arm: '8 3' })) + R(181, 86, 12, 14, q.paper) + L('M183.5 89.500h7M183.5 92.500h7M183.5 95.500h5', q.aqua2, 1))
      // сервер портала
      + E(3, q => room(36, 128, 44, 42, q, 0) + rack(41, 167, 17, 36, q, 1) + rack(60, 167, 17, 36, q, 2) + (q.on ? R(43, 131, 32, 2, '#d9fff9', 1) : ''))
      // вход с колоннами: снаружи открыт только портал
      + E(4, q => spill(98, 62, q) + R(84, 128, 90, 42, q.wall) + R(116, 138, 26, 32, q.metal2) + R(118, 140, 10.5, 30, q.scr) + R(129.5, 140, 10.5, 30, q.scr) + R(126, 154, 1.4, 6, q.yel) + R(130.6, 154, 1.4, 6, q.yel) + rep(4, i => R([90, 105, 148, 163][i], 132, 6, 38, q.paper) + R([90, 105, 148, 163][i] + 4.4, 132, 1.6, 38, q.paper2) + R([88.5, 103.5, 146.5, 161.5][i], 130, 9, 2.5, q.paper)))
      + P('M80 128L129 113L178 128z', '#d8cdb0') + P('M80 128L129 113L131 114L88 128z', PAPER) + R(80, 126, 98, 3, '#a89c7c')
      + E(4, q => R(87, 116, 84, 11, q.on ? INK : N[1], 1.5) + T(129, 124.6, 8.5, q.on ? YEL : N[4], 'MILL RIVER'))
      // приём документов
      + E(5, q => room(178, 128, 46, 42, q, 0) + R(200, 154, 22, 13, q.aqua2) + R(198, 151.5, 26, 3, q.wood2) + R(204, 146, 9, 5.5, q.paper) + man(215, 160, q, q.aqua, { s: .9, flip: 1, dark: 1, arm: '7 3' }) + man(190, 167, q, q.red, { s: .95, arm: '9 0' }) + R(183, 132, 14, 9, q.paper) + L('M185.5 135h9M185.5 138h6', q.red, 1))
      // мастерские
      + shade(246, 104, 30) + R(246, 112, 104, 58, '#2a6c6e') + R(246, 112, 4, 58, '#a9c9b2') + rep(4, i => P(`M${244 + i * 27} 112V94L${271 + i * 27} 112z`, i % 2 ? '#3f807d' : '#4b8f8b') + P(`M${244 + i * 27} 112V94l3 2V112z`, '#f0c765', 'opacity=".75"')) + R(243, 110, 110, 3.5, '#205d61')
      + E(6, q => spill(252, 90, q) + room(252, 117, 92, 53, q, 0) + R(256, 122, 20, 12, q.ink, 1) + L('M259 126h8M259 129h13', q.aqua, 1.2) + R(279, 122, 14, 16, q.wood) + L('M283 125v9M288 125v6', q.metal, 1.8) + man(264, 167, q, q.metal, { cap: YEL, arm: '8 1' }))
      + E(7, q => R(302, 160, 38, 3, q.metal2) + R(305, 163, 3, 5, q.metal) + R(334, 163, 3, 5, q.metal) + R(284, 163, 14, 5, q.ink, 1) + L('M291 163V148L304 136L317 146', q.on ? '#a87406' : N[2], 6.5) + L('M291 163V148L304 136L317 146', q.on ? YEL : N[4], 4.5) + C(291, 148, 3, q.ink) + C(304, 136, 3, q.ink) + L('M317 146V154', q.ink, 2.4) + (q.on ? C(317, 158, 5.5, '#fff6d6', 'opacity=".7"') + C(317, 158, 2.6, '#ffffff') + L('M317 158l-8 -6M317 158l9 -5M317 158l-10 1M317 158l10 2M317 158l5 -9', '#ffe58f', 1.2, cls('blink')) : ''))
      // кабель в мастерские
      + E(10, q => L('M232 108Q240 116 246 116', q.on ? AQUA : N[4], 1.8, q.on ? cls('flow') : ''))
      // Wi-Fi: точки на крыше, сеть преподавателей, точка над роботом, читальный зал
      + E(12, q => rep(2, i => G([66, 194][i], 60, 1, R(-7, -5, 14, 5, q.paper, 2) + C(0, -2.5, 1.2, q.on ? AQUA : N[4]) + (q.on ? L('M-6 -9Q0 -15 6 -9M-10 -13Q0 -23 10 -13', AQUA, 1.8, cls('blink', i)) : ''))))
      + E(14, q => q.on ? L('M178 88Q182 83 186 88M174 85Q182 76 190 85', YEL, 1.6) : '')
      + E(16, q => R(297, 116, 14, 4, q.paper, 2) + C(304, 118, 1, q.on ? AQUA : N[4]))
      + E(18, q => q.on ? L('M298 124Q304 130 310 124M294 127Q304 138 314 127', AQUA, 1.6, cls('blink')) : '')
      + tree(8, 170, .8) + tree(238, 170, .5)
      + E(20, q => G(20, 167, .8, R(-10, -8, 20, 2.4, q.wood2) + R(-8, -6, 2, 7, q.wood) + R(6, -6, 2, 7, q.wood) + monitor(0, -8, q, 11)) + (q.on ? L('M14 146Q20 140 26 146', AQUA, 1.6) : '')) },

    logist: { n: 12, seed: 23, sun: 300, cable: [[152, 118]], draw: E =>
      // море и судно на дальнем плане
      P('M0 146H118V172H0z', '#2c7173') + P('M4 152h30M44 156h26M12 162h22M62 163h30', 'none', `stroke="${N[6]}" stroke-width="1.4" stroke-linecap="round"`)
      + `<g ${cls('bob')}>` + E(6, q => R(4, 112, 18, 26, q.paper) + R(1, 109, 24, 6, q.paper2) + R(3, 116, 20, 5, q.on ? '#ffe28a' : N[1]) + rep(3, i => C(7 + i * 5, 128, 1.6, q.on ? '#ffe28a' : N[1])) + R(9, 99, 8, 10, q.red) + R(9, 99, 8, 3, q.ink) + container(27, 126, 22, 11, q, 'aqua') + container(50, 126, 22, 11, q, 'yel2') + container(38, 115, 22, 11, q, 'red')) + P('M-8 137H92l-9 23H-8z', '#8f3f30') + P('M-8 137H92l-1.5 4H-8z', '#c26a4b') + P('M-8 152H86l-3 8H-8z', N[1]) + '</g>'
      + R(0, 164, 360, 7, N[3])
      // второй склад вдали
      + E(8, q => P('M286 118L322 104L362 118V164H286z', '#2b6a6c') + P('M286 118L322 104l4 1.5L292 119V164h-6z', '#5b9a94') + R(296, 126, 66, 34, q.wall) + R(296, 126, 66, 3, q.wall2) + rep(3, i => shelf(298 + i * 12, 160, 10, 28, 3, q, (x, y, w, j) => R(x, y - 6, 5, 5, [q.wood2, q.red, q.aqua][(i + j) % 3]))) + R(303, 109, 42, 10.5, q.yel, 1) + T(324, 116.8, 6.8, q.on ? INK : N[2], 'СКЛАД 2'))
      + E(10, q => G(339, 164, .52, truck(q, 'aqua', 'aqua2')))
      // главный склад
      + shade(128, 134, 60) + R(126, 78, 138, 92, '#1f5f63') + P('M122 80L195 60L268 80V84H122z', '#377f7f') + P('M122 80L195 60L200 61.4L134 80z', '#8cbcab') + R(126, 84, 4, 86, '#5b9a94') + P(rep(16, i => `M${134 + i * 8} 80h1.2v8h-1.2z`), N[2])
      + E(11, q => legs(166, 172, 58, 10) + legs(224, 230, 58, 10) + board(156, 38, 84, 22, q, 'СКЛАД 1', 13))
      + E(1, q => room(132, 125, 44, 45, q, 0) + shelf(134, 167, 40, 38, 3, q, (x, y, w, i) => rep(3, j => box(x + 1 + j * 12, y - 1, 9, [8, 10, 7][(i + j) % 3], q, ['wood2', 'yel2', 'red'][(i * 2 + j) % 3]))))
      + E(0, q => room(132, 88, 44, 34, q, 0) + R(150, 91, 24, 14, q.ink, 1) + P('M152 93h9v5h-9zM163 93h9v5h-9zM152 99.5h9v4h-9z', q.scr) + R(163, 99.5, 9, 4, q.aqua) + R(150, 110, 22, 2, q.wood2) + R(168, 112, 2, 7, q.wood) + man(146, 119, q, q.red, { sit: 1, arm: '7 4', s: .92 }) + R(132, 119, 44, 4, q.metal))
      + E(2, q => spill(180, 40, q) + room(179, 88, 44, 82, q, 0) + shelf(196, 167, 26, 76, 5, q, (x, y, w, i) => rep(2, j => box(x + j * 11.5, y - 1, 9.5, [11, 8][(i + j) % 2], q, ['wood2', 'aqua2', 'red', 'yel2'][(i + j * 2) % 4]))) + (q.on ? P('M184 91h8l5 76h-17z', '#fde9b0', 'opacity=".8"') : '') + G(187, 167, 1, R(6, -34, 1.8, 34, q.ink) + R(3, -23, 9, 1.6, q.ink) + box(4, -23, 9, 8, q) + P('M-6 -4V-11H-1V-19H4V-4z', q.yel) + L('M-1 -11V-19H4', q.ink, 1.2) + (q.on ? C(1.5, -13.5, 2.4, '#e9ad7d') : '') + wheel(-3, 1, 2.8) + wheel(3.5, 1, 2.8)))
      + E(4, q => spill(226, 34, q) + R(226, 116, 34, 54, q.wall) + P('M226 116h34v13h-34z', q.metal2) + L('M226 120.5h34M226 124.5h34', q.metal, 1.2) + R(224, 112, 38, 4, q.yel) + P(rep(5, i => `M${226 + i * 8} 112h4l-3 4h-4z`), q.ink) + R(228, 88, 30, 16, q.wall) + R(242, 88, 1.5, 16, '#1f5f63') + man(235, 170, q, q.yel, { cap: CORAL, arm: '9 0' }) + box(243, 170, 13, 12, q) + box(245, 158, 10, 9, q, 'red'))
      // кран: главный силуэт
      + E(5, q => P('M12 48H124v5H12z', q.on ? YEL : N[2]) + P('M12 48H124v1.6H12z', q.on ? '#ffe59a' : N[4]) + L('M92 48V26L20 48M92 26L124 48', q.on ? YEL : N[2], 2.2) + L('M80 170V53M110 170V53M80 118H110M80 118L110 78M110 118L80 78M80 78h30', q.on ? YEL : N[2], 3.2) + L('M111.6 168V54', q.on ? '#c98a10' : N[1], 1.4) + R(76, 166, 9, 5, N[0], 1) + R(106, 166, 9, 5, N[0], 1) + P('M84 53h14v11H84z', q.paper) + R(86, 55, 10, 5, q.scr) + `<g ${q.on ? cls('go') : ''}>` + R(38, 50, 12, 5, N[0]) + L('M41 55V84M47 55V84', N[0], 1) + container(30, 86, 28, 13, q, 'red') + R(36, 83, 16, 3, N[0]) + '</g>' + C(92, 25, 2.4, q.on ? CORAL : N[4], q.on ? cls('alarm') : ''))
      + E(9, q => L('M274 170V74M284 170V74M274 164L284 146L274 128L284 110L274 92L284 76', N[1], 2) + L('M279 74V60', N[1], 2) + C(279, 60, 2.4, q.on ? CORAL : N[4], q.on ? cls('alarm', .5) : '') + P('M284 88q9 -3 9 -10q6 9 -3 14z', q.paper) + (q.on ? L('M296 84Q312 84 322 102', AQUA, 2, `stroke-dasharray="4 5" ${cls('flow')}`) : ''))
      + E(7, q => container(92, 158, 34, 13, q, 'aqua') + container(96, 145, 28, 13, q, 'yel2'))
      + E(3, q => G(292, 173, 1.050, truck(q, 'red', 'red2', 'КАРГО'))) },

    pharma: { n: 12, seed: 61, sun: 206, cable: [[96, 142], [174, 168], [262, 168]], draw(E) {
      const hq = [66, 34];
      // аптека с собственным каналом до штаба
      const shop = (x, y, s, far) => q => {
        const k = 34 * s, top = y - 40 * s, a = `M${hq[0]} ${hq[1]}Q${(hq[0] + x) / 2 + 10} ${Math.min(top, hq[1]) - 26} ${x} ${top - 10 * s}`;
        return (far ? (q.on ? L(a, AQUA, 2) + L(a, '#e6fffb', 2, `stroke-dasharray="4 14" ${cls('flow', x / 40)}`) : L(a, N[2], 1.4, 'stroke-dasharray="2 5"')) : '')
          + G(x, y, s, R(-30, -38, 60, 38, '#2f7779') + R(-30, -38, 3.5, 38, '#8cbcab') + R(-33, -41, 66, 5, '#5b9a94') + R(-1, -50, 2, 10, N[1]) + C(0, -50, 2.6, q.on ? AQUA : N[1])
            + R(-24, -23, 32, 20, q.wall) + rep(2, i => R(-22, -14 + i * 9, 28, 1.2, q.wood) + rep(5, j => R(-21 + j * 5.5, -18.5 + i * 9, 3.4, 4.5, [q.aqua2, q.paper, q.red][(i + j) % 3])))
            + R(12, -23, 13, 23, q.wall) + R(18, -23, 1.2, 23, '#2f7779') + P('M-27 -31H28l3 8H-30z', q.aqua) + rep(5, i => P(`M${-20 + i * 11} -31h5l.6 8h-5.5z`, q.paper))
            + R(17, -55, 16, 16, q.on ? PAPER : N[3], 3) + cross(25, -47, 11, q.on ? '#17a59f' : N[5]) + (q.on ? P('M12 0h13l5 5H8z', YEL, 'opacity=".5"') : ''));
      };
      return P('M118 172V128Q170 92 232 108T362 96V172z', '#1d5a5d') + P('M118 172V128Q170 92 232 108T362 96V99Q290 118 232 111T118 131z', '#5c9484')
        + E(7, shop(152, 112, .62, 1)) + E(8, shop(226, 108, .66, 1)) + E(9, shop(312, 104, .74, 1))
        + P('M118 172V152Q200 122 362 138V172z', N[3]) + tree(208, 142, .55) + tree(280, 138, .6) + tree(124, 152, .7) + tree(350, 142, .7)
        // штаб
        + shade(16, 104, 30) + R(14, 44, 106, 126, '#256a6d') + R(14, 44, 4, 126, '#a9c9b2') + R(115, 44, 5, 126, '#174c50') + R(10, 40, 114, 6, '#4b8f8b') + R(10, 40, 114, 1.8, '#c4d6b8') + L('M66 40V26', N[1], 2.4) + L('M60 30l6 -4l6 4', N[1], 2)
        + E(4, q => C(66, 26, 3.4, q.on ? AQUA : N[4], q.on ? cls('blink') : '') + board(20, 18, 34, 20, q, '', 10, 'paper') + cross(37, 28, 14, q.on ? '#17a59f' : N[2]))
        + E(3, q => room(20, 48, 93, 26, q, 0) + R(84, 51, 26, 13, q.paper, 1) + L('M88 61l5 -4l5 2l8 -6', q.red, 1.6) + R(37, 62, 22, 2.4, q.wood2) + R(47, 64, 2, 7, q.wood) + man(30, 71, q, q.red, { sit: 1, s: .78 }) + man(47, 70, q, q.yel, { s: .78 }) + man(66, 71, q, q.aqua2, { sit: 1, flip: 1, s: .78, dark: 1 }) + R(37, 62, 22, 2.4, q.wood2) + man(79, 71, q, q.metal, { s: .78, arm: '9 -2' }))
        + E(2, q => room(20, 78, 93, 26, q, 0) + shelf(22, 101, 32, 20, 2, q, (x, y, w, i) => rep(5, j => R(x + j * 5.6, y - 6.5, 4, 5.5, [q.aqua, q.paper, q.red, q.yel][(i + j) % 4]))) + R(62, 91, 46, 2, q.paper) + R(64, 93, 42, 8, q.metal2) + P('M70 91v-8h4v8zM78 91l3 -5v-4h3v4l3 5z', q.aqua) + monitor(97, 91.5, q, 11) + man(60, 101, q, PAPER, { s: .78, arm: '8 3' }))
        + E(1, q => room(20, 108, 93, 26, q, 0) + rep(3, i => G(24 + i * 30, 131, .8, desk(6, 0, 26, q) + monitor(24, -13, q, 13) + man(7, 0, q, [q.yel, q.red, q.aqua2][i], { sit: 1, arm: '8 3', dark: i === 1 }))))
        + E(0, q => room(72, 138, 41, 32, q, 0) + rack(76, 167, 16, 27, q, 1) + rack(94, 167, 16, 27, q, 3))
        + E(11, q => spill(22, 44, q) + room(20, 138, 49, 32, q, 0) + R(24, 144, 18, 26, q.glow) + R(32.5, 144, 1.2, 26, q.metal) + man(58, 165, q, PAPER, { s: .85, flip: 1 }) + R(48, 156, 18, 11, q.aqua) + R(46, 154, 22, 2.4, q.paper))
        + E(5, shop(166, 170, 1)) + E(6, shop(250, 170, 1.080))
        + E(10, q => G(320, 171, 1, van(q, 'paper', 'aqua', cross(-9, -19, 9, q.aqua2))));
    } },

    dc: { n: 12, seed: 77, sun: 28, cable: [[84, 166]], draw: E => shade(24, 312, 24)
      + R(22, 64, 316, 106, '#245f63') + R(22, 64, 5, 106, '#8cbcab') + R(333, 64, 5, 106, N[2]) + R(18, 58, 324, 8, '#3d8583') + R(18, 58, 324, 2, '#b9d0b4')
      + E(9, q => rep(3, i => G(176 + i * 42, 58, 1, R(-17, -20, 36, 20, q.metal2, 2) + R(-17, -20, 4, 20, '#8cbcab', 2) + C(2, -10, 8, N[0]) + `<g ${q.on ? cls('spin', i) : ''}>` + C(2, -10, 7.5, N[0]) + P('M2 -10q-5 -3 -2 -7q4 1 2 7q5 -3 7 1q-3 3 -7 -1q3 5 -1 7q-4 -2 1 -7q-5 2 -7 -2q3 -3 7 2z', q.on ? '#c9e8dc' : N[4]) + '</g>')))
      + E(10, q => legs(50, 56, 48, 10) + legs(104, 110, 48, 10) + board(36, 26, 88, 24, q, 'ЦОД 1', 15, 'paper') + R(36, 26, 5, 24, q.yel, 1))
      + E(11, q => L('M310 58V24M322 58V24M310 52l12 -10l-12 -10l12 -8', N[1], 1.8) + C(316, 20, 2.6, q.on ? CORAL : N[4], q.on ? cls('alarm') : '') + P('M322 38q10 -2 11 -11q6 11 -5 15z', q.paper))
      // центр управления и питание
      + E(6, q => room(30, 70, 56, 50, q, 0) + R(34, 75, 48, 23, q.ink, 1.5) + R(36, 77, 26, 12, q.scr) + L('M38 86l5 -5l5 3l6 -5l6 3', q.on ? '#c9482d' : q.metal, 1.5) + R(64, 77, 16, 5.5, q.aqua) + R(64, 84, 16, 5, q.yel) + R(36, 91, 44, 5, q.aqua2) + R(36, 108, 46, 2.4, q.wood2) + R(38, 110, 2, 7, q.wood) + R(78, 110, 2, 7, q.wood) + man(48, 117, q, q.red, { sit: 1, s: .9, arm: '7 3' }) + man(68, 117, q, q.aqua2, { sit: 1, s: .9, dark: 1, arm: '7 3' }) + R(36, 108, 46, 2.4, q.wood2))
      + E(7, q => room(30, 124, 56, 46, q, 0) + rep(3, i => R(34 + i * 14, 132, 12, 35, q.metal, 1) + R(36 + i * 14, 135, 8, 5, q.scr) + rep(3, j => R(36 + i * 14, 143 + j * 7, 8, 4.5, q.on && j <= i + 1 ? YEL : q.ink))) + P('M80 134l-5 9h4l-2 8l7 -11h-4z', q.on ? '#c9482d' : q.metal2))
      // машинный зал: шесть стоек, фальшпол, лоток с оптикой
      + R(90, 70, 188, 100, N[1]) + R(90, 70, 188, 3, N[0]) + R(90, 155, 188, 3, '#5b9a94') + P(rep(13, i => `M${96 + i * 14.6} 158h2v12h-2z`), N[4]) + L('M84 166H262', YEL, 2.6) + L('M92 80H276', N[4], 3) + L('M92 77.5H276', AQUA, 1.6, 'opacity=".7"')
      + rep(6, i => E(i, q => { const x = 95 + i * 30.5; return (q.on ? P(`M${x - 2} 155h31l3 -72h-37z`, '#3fa7a2', 'opacity=".8"') : '') + L(`M${x + 9} 155V166`, q.on ? YEL : N[4], 2.2) + L(`M${x + 18} 90V79`, q.on ? AQUA : N[4], 1.8) + rack(x, 155, 26, 67, q, i + 1) + (q.on ? R(x + 3, 85, 20, 2, '#d9fff9', 1) : '') + (i === 4 ? man(x - 3, 155, q, YEL, { cap: PAPER, arm: '9 -1', s: 1.1 }) : ''); }))
      // холод
      + E(8, q => room(282, 70, 48, 100, q, 0) + rep(2, i => R(287, 76 + i * 34, 38, 29, q.metal2, 2) + C(306, 90.5 + i * 34, 11, q.ink) + `<g ${q.on ? cls('spin', i) : ''}>` + C(306, 90.5 + i * 34, 10, q.ink) + rep(4, j => `<ellipse cx="306" cy="${85 + i * 34}" rx="2.8" ry="5" fill="${q.aqua}" transform="rotate(${j * 90} 306 ${90.5 + i * 34})"/>`) + '</g>') + man(296, 167, q, q.yel, { cap: PAPER, arm: '8 0' }) + R(307, 146, 18, 21, q.metal, 1) + R(310, 149, 12, 6, q.scr) + C(313, 160, 1.6, q.red) + C(319, 160, 1.6, q.aqua))
      + tree(8, 170, .8) + tree(350, 170, .85) },

    other: { n: 12, seed: 55, sun: 300, cable: [[180, 150]], draw: E => shade(96, 168)
      + R(96, 38, 168, 132, '#2a6c6e') + R(96, 38, 5, 132, '#a9c9b2') + R(258, 38, 6, 132, '#174c50') + R(91, 33, 178, 7, '#4b8f8b') + R(91, 33, 178, 2, '#c4d6b8') + R(214, 20, 30, 13, '#205d61') + L('M130 33V14', N[1], 2)
      + rep(9, i => E(i, q => { const x = 107 + (i % 3) * 50, y = 46 + (i / 3 | 0) * 31; return room(x, y, 46, 26, q, 0) + G(x + 6, y + 23, .78, desk(6, 0, 28, q) + monitor(25, -13, q) + (i % 2 ? man(8, 0, q, [q.red, q.aqua2, q.yel][i % 3], { sit: 1, arm: '8 3' }) : plant(42, 0, q))); }))
      + E(9, q => spill(152, 56, q) + room(152, 140, 56, 30, q, 0) + R(179, 140, 2, 30, '#205d61') + P('M146 136h68l4 6h-76z', q.yel) + man(168, 170, q, q.red, { s: .85 }))
      + E(10, q => lampPost(56, 170, 56, q)) + E(11, q => G(312, 171, 1, van(q, 'yel', 'yel2'))) + tree(26, 170) + tree(80, 170, .8) },
  };

  // Доля решённых задач на элемент e из n: элементов больше задач, один включается вместе с соседями; меньше, горит долей
  function share(done, e, n) {
    const d = done.length; if (!d) return 0;
    if (n >= d) return done[Math.floor(e * d / n)] ? 1 : 0;
    const a = Math.ceil(e * d / n), b = Math.ceil((e + 1) * d / n);
    let k = 0; for (let t = a; t < b; t++) k += !!done[t];
    return k / (b - a);
  }

  /* накрытая коробка на месте следующей вещи */
  const tarp = (x, y, w, h) => G(x, y, 1, P(`M${-w / 2 - 3} 0L${-w / 2 + 1} ${-h + 3}Q0 ${-h - 4} ${w / 2 - 1} ${-h + 3}L${w / 2 + 3} 0q${-w / 8} -3 ${-w / 4 - 1.5} 0q${-w / 8} -3 ${-w / 4 - 1.5} 0q${-w / 8} -3 ${-w / 4 - 1.5} 0q${-w / 8} -3 ${-w / 4 - 1.5} 0z`, '#d8cdb0') + P(`M${w / 2 - 1} ${-h + 3}L${w / 2 + 3} 0q${-w / 8} -3 ${-w / 4 - 1.5} 0L${w * .22} ${-h + 1}z`, '#a89c7c')
    + L(`M${-w / 2 - 1} ${-h * .42}Q0 ${-h * .42 + 3} ${w / 2 + 1} ${-h * .42}`, CORAL, 2.2) + T(0, -h * .5 + Math.min(h, 24) * .22, Math.min(h * .62, 17), INK, '?'));

  /* живая кофейня: st = {pos, office, guest, bakery}, 1 работает, 0 без связи, undefined ещё нет. Горит то, что на связи */
  /* Вторая кофейня: k пройденных этапов проекта, от пустых стен до открытия */
  function shop2(k, uid) {
    const id = 'art-' + (uid ?? ++counter), q = k ? ON : OFF, has = n => k >= n;
    const cable = L('M84 150H150V104H252V88', YEL, 2) + L('M150 104H128V88M252 104V140', YEL, 2);
    return `<svg class="art" viewBox="0 0 360 210" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><clipPath id="${id}"><path d="M0 0H360V210H0z"/></clipPath><g clip-path="url(#${id})">` + sky(63, 300) + ground([[84, 160]], has(1)) + shade(58, 236)
      + R(58, 42, 236, 128, '#2f5d62') + R(58, 42, 4, 128, '#5b9a94') + R(54, 38, 244, 6, '#1c4448') + R(54, 38, 244, 2, '#7fb8ac')
      + room(66, 50, 220, 44, q, 176) + win(74, 58, 18, 20, q) + win(262, 58, 18, 20, q)
      + room(66, 102, 34, 68, q, 0) + (has(1) ? rack(70, 166, 26, 50, q, 1) : box(72, 167, 14, 12, q) + box(82, 167, 13, 9, q)) + room(104, 102, 182, 68, q, 196)
      + (has(1) ? cable : L('M112 167l18 -48M122 167l18 -48M115 158h10M119 148h10M123 138h10M127 128h10', N[5], 2) + box(210, 167, 22, 16, q) + box(226, 151, 14, 10, q))
      + (has(2) ? R(200, 146, 62, 21, q.wood) + R(197, 143, 68, 4, q.wood2) + rep(6, i => R(204 + i * 9.6, 150, 7, 14, q.wood2)) + rep(2, i => R(208 + i * 30, 133, 13, 10, q.ink, 1) + P(`M${207 + i * 30} 134l3 -8h11l-1 8z`, q.metal)) + desk(108, 91, 42, q) + monitor(134, 78, q, 15) : has(1) ? box(214, 167, 20, 15, q) + box(110, 91, 16, 12, q) : '')
      + (has(3) ? man(118, 91, q, q.yel, { arm: '8 4' }) + R(222, 76, 24, 12, q.paper, 2) + R(226, 71, 16, 6, q.paper2, 1) + R(219, 88, 30, 3, q.wood2) + G(172, 128, 1, R(-12, -10, 24, 17, N[0], 3, 'opacity=".75"') + L('M-7 -3Q0 -9 7 -3M-4 .5Q0 -3 4 .5', YEL, 1.8) + C(0, 4, 1.5, YEL)) + R(140, 152, 24, 2.4, q.wood2) + R(151, 154, 2.4, 13, q.wood) : '')
      + (has(4) ? G(296, 112, 1, L('M0 0h5', PAPER, 2) + R(4, -3, 12, 6, PAPER, 1.4) + C(15, 0, 1.6, INK) + C(6.4, -1.2, .9, CORAL, cls('blink'))) + shelf(268, 167, 16, 44, 3, q, (x, y, w, i) => rep(2, j => P(`M${x + j * 6} ${y - 1}q-1 -7 1.5 -8h2.5q2 1 1.5 8z`, (i + j) % 2 ? q.red : q.wood2))) : '')
      + (has(5) ? G(24, 170, .8, van(ON, 'yel', 'red')) + man(238, 164, q, q.aqua2, { apron: 1, flip: 1, arm: '8 2' }) : '')
      + (has(6) ? R(116, 14, 120, 24, N[0], 3) + R(114, 12, 120, 24, YEL, 3) + T(174, 30, 17, INK, 'KETTLE 2') + rep(15, i => C(118 + i * 8, 12, 1.7, '#fff6d6', i % 2 ? cls('blink', i) : '')) + man(150, 167, q, q.red, { arm: '7 5' }) + man(178, 167, q, q.metal, { dark: 1, arm: '9 3' }) + man(192, 167, q, q.yel, { arm: '8 2' }) + man(312, 170, ON, ON.red, { flip: 1 }) + man(326, 170, ON, ON.aqua2, { flip: 1, dark: 1 }) + L('M58 104Q180 116 294 104', N[1], .8) + rep(12, i => P(`M${66 + i * 19} ${105.5 + Math.sin((i + 1) / 13 * 3.14) * 5}h8l-4 7z`, [CORAL, YEL, AQUA][i % 3]))
        : R(132, 18, 88, 20, PAPER, 2) + T(176, 32, 12, INK, 'СКОРО'))
      + '</g></svg>';
  }
  /* g: состояние растущего объекта, см. cafe */
  function scene(clientId, done = [], uid, st, g) {
    const s = Object.hasOwn(SCENES, clientId) ? SCENES[clientId] : SCENES.other, id = 'art-' + (uid ?? ++counter);
    const lit = (k, f, i = '') => (k < 1 ? f(OFF) : '') + (k ? `<g class="art-on" data-el="${i}"${k < 1 ? ` opacity="${k.toFixed(2)}"` : ''}>${f(ON)}</g>` : '');
    return `<svg class="art" viewBox="0 0 360 210" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><clipPath id="${id}"><path d="M0 0H360V210H0z"/></clipPath><g clip-path="url(#${id})">`
      + sky(s.seed, s.sun, clientId === 'coffee' && g?.k >= 8) + ground(s.cable, clientId === 'coffee' && g ? 1 : done.some(Boolean)) + (g && clientId === 'coffee' ? cafe((k, f) => lit(k ? 1 : 0, f), st, g) : s.draw((i, f) => lit(share(done, i, s.n), f, i), done, g?.fresh)) + '</g></svg>';
  }

  // ---------- железо на схеме ----------
  const CASE = { top: '#fbf8ee', front: '#dcdfcf', low: '#a7b5a8', hole: '#0a2c2f' };
  const chassis = (y, h, w = 22, c = CASE) => P(`M${-w + 3} ${y - 6}H${w - 3}L${w} ${y}H${-w}z`, c.top) + R(-w, y, w * 2, h, c.front, 1.5) + P(`M${-w} ${y + h - 3}H${w}v1.5q0 1.5 -1.5 1.5H${-w + 1.5}q-1.5 0 -1.5 -1.5z`, c.low);
  const ports = (x, y, n, w, h, step, f = CASE.hole) => P(rep(n, i => `M${x + i * step} ${y}h${w}v${h}h${-w}z`), f);
  const DARKCASE = { top: '#5b9a94', front: '#2a686b', low: '#174a4e' };
  const DEV = {
    r: [17, 3, () => L('M-14 -9V-15M14 -9V-15', CASE.low, 3) + chassis(-4, 16) + R(-19.5, -.5, 10, 8.5, CASE.hole, 1) + L('M-17 2.5h5M-17 5h5', '#3d7a7a', 1.2) + ports(-7, 0, 2, 7, 7.5, 9) + R(-5.5, 3, 4, 4.5, YEL) + R(3.5, 3, 4, 4.5, AQUA)],
    s: [17.8, 2.6, () => chassis(-3, 13) + ports(-19.5, -.6, 8, 3, 3, 4.2) + ports(-19.5, 3.6, 8, 3, 3, 4.2) + rep(3, i => R(-19.5 + [0, 12.6, 21][i], [-.6, 3.6, -.6][i], 3, 3, AQUA))],
    m: [17.8, -2, () => chassis(-8, 22, 22, DARKCASE) + ports(-19.5, -5, 8, 3, 3, 4.2, '#062023') + ports(-19.5, -.8, 8, 3, 3, 4.2, '#062023') + R(-22, 4.5, 44, 7, YEL) + ports(-19, 6, 4, 6, 4, 8, INK) + R(14, 6, 5, 4, PAPER) + rep(3, i => R(-19.5 + i * 8.4, -5, 3, 3, AQUA))],
    p: [15, 4, () => R(-17, -16, 34, 22, CASE.front, 2) + R(-15, -14, 30, 17, N[1], 1) + R(-12.5, -11.5, 16, 11.5, AQUA, 1) + R(-12.5, -11.5, 16, 3, PAPER, 1) + L('M7 -9.5h5M7 -5.5h5M7 -1.5h3', YEL, 1.6) + R(-3, 6, 6, 4, CASE.low) + P('M-13 10H9l3 6H-16z', CASE.top) + L('M-11 12h18M-12 14h19', CASE.low, 1)],
    v: [9.5, 12, () => P('M-12 -16H12L15 -11H-15z', CASE.top) + R(-15, -11, 30, 27, CASE.front, 1.5) + rep(3, i => R(-13, -9 + i * 6.2, 26, 4.8, N[2], .8) + rep(4, j => R(-12 + j * 6, -8.2 + i * 6.2, 4.8, 3.2, '#5b9a94', .5)) + C(-10.5, -6.6 + i * 6.2, .9, YEL)) + L('M-12 12h12', CASE.low, 1.8)],
    n: [14, 0, () => P('M-10 -5L-8 -16H10L11 -5z', PAPER) + L('M-5 -12h11M-5.5 -9h8', '#9fb0a4', 1.3) + P('M-16 -7H16L20 -2H-20z', CASE.top) + R(-20, -3, 40, 13, CASE.front, 2) + R(-14, 3, 28, 3, N[1], 1) + P('M-11 5H11L13 15H-13z', '#fffdf4') + L('M-7 8.5H7M-8 11.5H3', YEL, 1.5)],
    h: [15, 3, () => P('M-17 -6H17L20 15H-20z', CASE.front) + P('M-15 -8H15L17 -4H-17z', CASE.top) + R(-15, -14, 7, 27, CASE.hole, 3) + R(-15, -14, 7, 7, CASE.low, 2.5) + R(-15, 6, 7, 7, CASE.low, 2.5) + R(-4, -4, 18, 7, AQUA, 1) + rep(3, r => rep(3, k => R(-3 + k * 6, 5.5 + r * 3, 4, 2, CASE.hole, .6)))],
    c: [13, 4, () => L('M-14 10V-2h8', CASE.low, 3) + R(-17, 6, 6, 9, CASE.low, 1) + `<g transform="rotate(12)">${R(-10, -12, 27, 13, CASE.top, 3)}${R(-10, -3, 27, 4, CASE.front, 2)}${R(12, -10, 7, 9, N[1], 1.5)}</g>` + C(14, -2.5, 2.4, AQUA) + C(-3, -7, 1.4, CORAL)],
    w: [15, 2, () => L('M-13 -9Q0 -19 13 -9M-7.5 -5Q0 -10.5 7.5 -5', YEL, 2.6) + P('M-19 4q0 -5 5 -5H14q5 0 5 5z', CASE.top) + R(-19, 4, 38, 7, CASE.front, 2) + R(-19, 8.5, 38, 2.5, CASE.low, 1) + C(-13, 6.4, 1.3, AQUA) + C(-8.5, 6.4, 1.3, YEL)],
    x: [16.5, 10, () => P('M-15 9a8.5 8.5 0 0 1 -1 -17a11 11 0 0 1 20 -4a9.5 9.5 0 0 1 12 6.5A7.6 7.6 0 0 1 15 9z', '#5b9a94') + P('M-22 -2a8.5 8.5 0 0 1 6 -6a11 11 0 0 1 20 -4q2 0 4 1a12 12 0 0 0 -20 6a9 9 0 0 0 -10 3z', '#a4cbbd') + R(-13, 0, 34, 14, N[1], 2) + R(-13, 0, 34, 3, '#2f7779', 1.5) + ports(-9.5, 6, 3, 5, 5, 7, '#5b9a94') + R(-8, 8, 2.5, 3, YEL)],
  };
  function lamp(x, y, state) {
    if (!state) return '';
    const f = { ok: AQUA, bad: CORAL, off: '#58706d' }[state] || '#58706d';
    return (state === 'bad' ? C(x, y, 7, 'none', `stroke="${CORAL}" stroke-width="2" ${cls('alarm')}`) : '') + C(x, y, 4.2, '#062023') + C(x, y, 2.9, f) + (state === 'off' ? '' : C(x - .9, y - .9, .9, '#fff'));
  }
  const dev = (type, state = '') => { const [x, y, f] = DEV[type] || DEV.x; return `<g class="art art-dev">${f()}${lamp(x, y, state)}</g>`; };

  // ---------- главный экран ----------
  function hero() {
    const id = 'art-h' + (++counter), cx = 118, cw = 176;
    const dark = { '#ffc928': '#a87406', '#3fd0c9': '#14716f', '#ff6b4a': '#93301b' };
    // патч-корд: обводка, цвет, блик
    const cord = (d, c, w = 5) => L(d, dark[c], w + 2) + L(d, c, w) + L(d, '#fff', w * .24, `opacity=".5" transform="translate(-1 -1)"`);
    const plug = (x, y, c, up = 0) => R(x - 3.5, up ? y - 9 : y, 7, 9, c, 1.2) + R(x - 2.5, up ? y - 1 : y - 3, 5, 4, '#dff3ea', .6);
    const px = i => cx + 17 + i * 12.2;
    const panel = (y, h, body, top) => R(cx + 8, y, cw - 16, h, body, 1.5) + R(cx + 8, y, cw - 16, 2, top, 1) + C(cx + 12, y + h / 2, 1.3, N[0]) + C(cx + cw - 12, y + h / 2, 1.3, N[0]);
    const jacks = y => rep(12, i => R(px(i) - 4.2, y, 8.4, 8, N[0], 1) + R(px(i) - 2, y - 1.6, 4, 2, N[0]));
    const sw = (y, off) => panel(y, 25, '#2a686b', '#7fb8ac') + jacks(y + 11) + rep(12, i => C(px(i), y + 6, 1.7, i === off ? CORAL : i % 5 === 4 ? N[1] : AQUA, i === off ? cls('alarm') : i % 3 === 0 ? cls('blink', i * .4) : ''));
    const tag = (x, y, r, t) => `<g transform="translate(${x} ${y}) rotate(${r})">` + P('M2 5L7 1H38V17H7L2 13z', N[0], 'opacity=".45" transform="translate(1.5 2)"') + P('M0 5L6 0H37V17H6L0 12z', PAPER) + C(5.5, 8.5, 1.8, N[2]) + T(23, 11.6, 7.4, INK, t) + '</g>';
    const link = (a, ya, b, yb, sag, c) => cord(`M${px(a)} ${ya + 7}C${px(a)} ${ya + sag} ${px(b)} ${yb + sag} ${px(b)} ${yb + 7}`, c) + plug(px(a), ya, c) + plug(px(b), yb, c);
    return `<svg class="art" viewBox="0 0 360 230" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c3b3f" stop-opacity="0"/><stop offset="1" stop-color="#0c3b3f"/></linearGradient><clipPath id="${id}w"><path d="M14 12H98V116H14z"/></clipPath></defs>`
      // стена и окно с вечерним городом
      + R(0, 0, 360, 230, '#164f54') + P('M0 0H360V24L0 60z', '#13494e') + P('M98 40L230 230H60L14 130z', '#1e6064')
      + R(8, 6, 96, 116, N[1], 2) + `<g clip-path="url(#${id}w)"><g transform="translate(14 -52)">${sky(41, 40)}</g></g>` + L('M56 12V116M14 58H98', N[1], 4) + R(4, 118, 104, 6, '#4b8f8b') + R(4, 118, 104, 2, '#b9d0b4')
      // шкаф: бок, рама, тёмное нутро
      + P(`M${cx + cw} 10L352 26V230H${cx + cw}z`, '#0a3034') + P(`M${cx + cw + 7} 21L345 34V230H${cx + cw + 7}z`, '#1c5d62') + P(`M${cx + cw + 7} 21L345 34V74L${cx + cw + 7} 116z`, '#2f7779') + P(rep(9, i => `M${cx + cw + 16} ${128 + i * 9}l28 3v3l-28 -3z`), N[1]) + R(336, 112, 5, 22, '#c9d6c6', 2)
      + R(cx - 6, 4, cw + 12, 226, '#3d8583', 3) + R(cx - 6, 4, 4, 226, '#b9d0b4', 2) + R(cx, 10, cw, 220, N[0]) + R(cx + 2, 10, 6, 220, N[3]) + R(cx + cw - 8, 10, 6, 220, N[3]) + P(rep(22, i => `M${cx + 4} ${14 + i * 9}h2v4h-2zM${cx + cw - 6} ${14 + i * 9}h2v4h-2z`), N[0])
      // начинка
      + panel(16, 27, '#d8dccb', '#fffdf2') + jacks(29) + rep(4, i => R(px(i * 3) - 5, 20, 34, 5, PAPER, 1) + L(`M${px(i * 3) - 2} 22.5h${[18, 24, 14, 20][i]}`, INK, 1.3))
      + sw(66, 6) + R(px(6) - 5.2, 76, 10.4, 10, 'none', 1.5, `stroke="${CORAL}" stroke-width="1.8" ${cls('alarm')}`) + panel(116, 25, '#174a4e', '#3d8583') + rep(3, i => R(cx + 20 + i * 48, 121, 42, 15, N[0], 1.5) + L(`M${cx + 25 + i * 48} 126h22M${cx + 25 + i * 48} 131h22`, '#3d8583', 1.5) + C(cx + 55 + i * 48, 128.5, 2, i === 1 ? YEL : AQUA)) + sw(160, -1)
      // патч-корды: пучок и один выпавший
      + link(0, 32, 1, 80, 34, AQUA) + link(3, 32, 2, 80, 40, YEL) + link(5, 32, 5, 80, 30, AQUA) + link(10, 32, 9, 80, 34, AQUA) + link(8, 32, 11, 80, 46, YEL)
      + cord(`M${px(3)} 87C${px(3)} 130 ${px(0) - 6} 120 ${px(0) - 5} 150S${px(2)} 214 ${px(2)} 181`, YEL) + plug(px(3), 80, YEL) + plug(px(2), 174, YEL)
      + cord(`M${px(10)} 87C${px(10)} 140 ${px(5)} 150 ${px(5)} 181`, AQUA) + plug(px(10), 80, AQUA) + plug(px(5), 174, AQUA)
      + cord(`M${px(7)} 39C${px(7)} 74 ${px(8) + 3} 90 ${px(7) + 2} 112`, YEL, 6) + plug(px(7), 32, YEL) + G(px(7) + 2, 112, 1.250, `<g transform="rotate(12)">${R(-4, -2, 8, 10, YEL, 1.5) + R(-3, 8, 6, 7, '#e6f6ee', .8) + L('M-1.5 11v3M0 11v3M1.5 11v3', '#a87406', .7)}</g>`)
      + tag(px(9) + 2, 112, 9, 'SW-2') + tag(px(1) - 10, 134, -7, 'ТП-07')
      + R(0, 150, 360, 80, `url(#${id})`)
      // стол, телефон с тикетом, инструмент
      + P('M0 206H360V230H0z', '#0c3b3f') + P('M0 200H360V207H0z', '#5a7d5f') + P('M0 200H360V202H0z', '#d3bd77')
      + P('M34 206L100 206L122 200H60z', N[0], 'opacity=".5"')
      + `<g transform="translate(62 148) rotate(-7)">` + R(-33, -58, 66, 116, N[0], 9) + P('M-32 -48V48q0 5 2 7V-55q-2 2 -2 7z', '#5b9a94') + R(-28, -52, 56, 104, PAPER, 5) + P('M-28 -47q0 -5 5 -5H23q5 0 5 5V-28H-28z', CORAL) + C(-18, -40, 5, PAPER, cls('alarm')) + T(7, -36.8, 8.6, PAPER, 'ТИКЕТ')
      + T(0, -14, 9.4, INK, 'Нет сети') + L('M-20 -4H20M-20 3H14M-20 10H18', '#8fa198', 2.6) + R(-21, 19, 42, 14, YEL, 4) + L('M-4 26l3 3l6 -6', INK, 2.4) + R(-21, 38, 42, 7, '#d9d2bd', 3) + '</g>'
      // кримпер
      + `<g transform="translate(296 182) rotate(-14)">` + P('M-14 12Q24 20 62 14L62 20Q24 28 -14 20z', N[0], 'opacity=".4"') + L('M-2 3Q26 14 54 11', '#93301b', 9) + L('M-2 -3Q26 -16 54 -12', '#93301b', 9) + L('M8 -5.5Q28 -15 54 -13', CORAL, 7) + L('M8 5.5Q28 13 54 11', CORAL, 7) + P('M-30 2H-4L10 -3V7L-4 14H-24q-6 0 -6 -6z', '#a7b5a8') + P('M-30 -2V-7q0 -6 6 -6H-4L10 -5V4L-4 2z', PAPER) + P('M-25 -2v-6h9v6zM-13 0v-5h6v5z', N[1]) + P('M-25 6h9v4h-9z', N[1]) + C(3, .5, 4, '#5b9a94') + C(3, .5, 1.6, N[1]) + '</g>'
      + '</svg>';
  }

  // ---------- нашивки ----------
  const RANKS = [
    [PAPER, INK, 0, (a, b) => R(-6, -6, 12, 11, a, 1.5) + R(-3, -9, 6, 4, a) + L('M-3.5 1v3M0 1v3M3.5 1v3', b, 1.5)],
    [PAPER, '#14716f', 1, (a, b) => L('M-7 -7v5q0 6 7 6t7 -6v-5', a, 3) + R(-10, -11, 6, 6, a, 1) + R(4, -11, 6, 6, a, 1)],
    [AQUA, INK, 1, (a, b) => R(-11, -7, 22, 12, a, 2) + P('M-8 -4h3v3h-3zM-3.5 -4h3v3h-3zM1 -4h3v3H1zM-8 1h3v2h-3zM-3.5 1h3v2h-3zM1 1h3v2H1z', b) + C(7.5, -1, 1.7, CORAL)],
    [AQUA, INK, 2, a => L('M-8 4L0 -8L8 4z', a, 2.2) + C(0, -8, 3.6, a) + C(-8, 3.5, 3.6, a) + C(8, 3.5, 3.6, a)],
    [CORAL, PAPER, 2, (a, b) => P('M0 -12L10 -8.5V-2Q10 4.5 0 8Q-10 4.5 -10 -2V-8.5z', a) + L('M-4.5 -2.5l3.5 3.5l6 -6.5', b, 2.8)],
    [YEL, INK, 3, (a, b) => L('M0 -10V6M-8 -6L8 2M8 -6L-8 2', a, 2.2) + C(0, -2, 4.5, a) + C(0, -2, 1.8, b) + rep(6, i => C([0, 0, -8, 8, 8, -8][i], [-10, 6, -6, 2, -6, 2][i], 2.4, a))],
    [INK, YEL, 3, (a, b) => P('M-11 6V-4h5V-9h4V6zM2 6V-12h5V-6h4V6z', a) + P('M-1 6V-2h2V6z', a) + P('M-9 -1h2v2h-2zM4 -8h2v2H4zM4 -3h2v2H4zM8 -3h1.5v2H8z', b) + L('M-13 6H13', a, 2)],
  ];
  function rank(i) {
    const [bg, fg, bars, pic] = RANKS[Math.max(0, Math.min(6, i | 0))], tag = 'M24 2L42 11V42Q42 45 39 45H9Q6 45 6 42V11z';
    return `<svg class="art" viewBox="0 0 48 48" aria-hidden="true">` + P(tag, N[0], 'opacity=".45" transform="translate(1.5 1.8)"') + P(tag, bg) + P('M24 2L6 11V42Q6 45 9 45H11V13.5L26 3z', '#fff', `opacity="${bg === INK ? .1 : .25}"`)
      + L('M24 5.4L39 13V41.5H9V13z', fg, 1, 'stroke-dasharray="2.2 2.2" opacity=".55"') + C(24, 9.5, 2.7, N[2]) + G(24, 25, .92, pic(fg, bg)) + rep(bars, k => R(24 - bars * 4.5 + k * 9 + .8, 35.5, 7.4, 3, fg, 1)) + '</svg>';
  }

  // ---------- иконки 24x24 ----------
  const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="1.3" fill="currentColor" stroke="none"/>`;
  const star = 'M12 3.5l2.7 5.5l6 .9l-4.4 4.2l1.1 6L12 17.2l-5.4 2.9l1.1 -6L3.3 9.9l6 -.9z';
  const MARK = {
    back: '<path d="M14.5 5L7.5 12l7 7"/>', check: '<path d="M4.5 12.5l5 5l10 -11"/>',
    hint: '<path d="M9 17.5h6M10 21h4M8.5 14.5a6.5 6.5 0 1 1 7 0L15 17.5H9z"/>',
    map: '<rect x="9" y="3" width="6" height="5" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/><path d="M12 8v4M6 16v-4h12v4"/>',
    term: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9l3 3l-3 3M12.5 15.5H17"/>',
    cards: '<rect x="3" y="7" width="11" height="14" rx="2"/><path d="M8 3.5h10.5a2 2 0 0 1 2 2V17M6.5 12h4M6.5 16h4"/>',
    shift: '<path d="M4 17v-3a8 8 0 0 1 16 0v3M3 14h3.5v6H5a2 2 0 0 1 -2 -2zM21 14h-3.5v6H19a2 2 0 0 0 2 -2zM18 20q0 2 -5 2"/>',
    learn: '<path d="M12 6.5C10 4.8 7 4.3 3 4.5V18.5c4 -.2 7 .3 9 2c2 -1.7 5 -2.2 9 -2V4.5c-4 -.2 -7 .3 -9 2zM12 6.5V20.5"/>',
    clients: '<path d="M4 21V5a1 1 0 0 1 1 -1h8a1 1 0 0 1 1 1v16M14 10h5a1 1 0 0 1 1 1v10M2.5 21h19M7.5 8.5h3M7.5 12.5h3M7.5 16.5h3M17 14v3"/>',
    me: '<path d="M12 2.5L19 6.5V19a2 2 0 0 1 -2 2H7a2 2 0 0 1 -2 -2V6.5z"/><circle cx="12" cy="11.5" r="2.3"/><path d="M8.5 17.5q0 -2.8 3.5 -2.8t3.5 2.8"/>' ,
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11M12 15v2"/>',
    star: `<path d="${star}" fill="currentColor"/>`, starOff: `<path d="${star}"/>`,
    save: '<path d="M4 5a1 1 0 0 1 1 -1h11l4 4v11a1 1 0 0 1 -1 1H5a1 1 0 0 1 -1 -1zM8 4v5h7V4M8 20v-6h8v6"/>',
    reset: '<path d="M4 4.5V9.5H9M4.5 9.5A8 8 0 1 1 4 13.5"/>',
    send: '<path d="M4 12L20.5 4L14.5 20.5L11.5 13z"/><path d="M11.5 13L20.5 4"/>',
    tab: '<path d="M3 12H16M11 7l5 5l-5 5M20.5 5.5v13"/>', up: '<path d="M12 20V5M5.5 11L12 4.5L18.5 11"/>',
    dn: '<path d="M12 4V19M5.5 13L12 19.5L18.5 13"/>', shiftKey: '<path d="M12 4L3.8 12.5H8V19H16V12.5H20.2Z"/>', caps: '<path d="M12 2.5L3.8 11H8V16H16V11H20.2Z" fill="currentColor"/><path d="M8 20.5H16"/>', kboff: '<path d="M3 4H21V14H3ZM7 8H7.1M12 8H12.1M17 8H17.1M8 11H16M9 18l3 3l3 -3"/>', kbon: '<path d="M3 10H21V20H3ZM7 14H7.1M12 14H12.1M17 14H17.1M8 17H16M9 6l3 -3l3 3"/>',
    down: '<path d="M5 9l7 7l7 -7"/>', open: '<path d="M5 15.5l7 -7l7 7"/>',
    clr: '<path d="M6 6l12 12M18 6L6 18"/>',
    del: '<path d="M8.5 5H20a1 1 0 0 1 1 1v12a1 1 0 0 1 -1 1H8.5L2.5 12zM11.5 9.5l5 5M16.5 9.5l-5 5"/>',
    close: '<path d="M5.5 5.5l13 13M18.5 5.5l-13 13"/>',
    adapter: '<path d="M4 20V9h3.5V5h9v4H20v11zM8.5 20v-4M12 20v-4M15.5 20v-4"/>',
    fire: '<path d="M12 21.5c-4 0 -7 -2.7 -7 -6.7c0 -3.3 2 -5.3 3.5 -7.3c.5 2 1.5 2.8 2.5 3c0 -3.5 .5 -6 3 -8c0 4 5 6.5 5 12.3c0 4 -3 6.7 -7 6.7z"/><path d="M12 21.5c-1.7 0 -2.8 -1.2 -2.8 -2.7c0 -1.7 1.5 -2.5 2.8 -4.3c1.3 1.8 2.8 2.6 2.8 4.3c0 1.5 -1.1 2.7 -2.8 2.7z"/>',
  };
  const mark = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${MARK[name] || dot(6, 12) + dot(12, 12) + dot(18, 12)}</svg>`;

  if (root.document) { const el = document.createElement('style'); el.textContent = CSS; document.head.append(el); }
  root.ART = { scene, shop2, dev, hero, rank, mark, css: CSS };
})(typeof window === 'undefined' ? globalThis : window);

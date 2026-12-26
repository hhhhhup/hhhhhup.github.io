{
const $ = id => document.getElementById(id), cv = $('cv'), C = cv.getContext('2d'), EN = document.documentElement.lang === 'en';
const L = (en, zh) => EN ? en : zh, INK = '#f1f0ec';
const rand = n => Math.floor(Math.random() * n), rr = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sgn = Math.sign;
const store = { get(k) { try { return localStorage.getItem('sneeze-' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('sneeze-' + k, v); } catch {} } };

/* ---------- Sound ---------- */
const note = (n, o) => 440 * 2 ** ((o * 12 + n - 57) / 12), run = (ns, ms, gap = 0) => ns.map((n, i) => [i * (ms + gap), i === ns.length - 1 ? ms * 2.6 : ms, 2, n, n, .8, .28]);
const c5 = note(0, 5), e5 = note(4, 5), g5n = note(7, 5), c6 = note(0, 6), e6 = note(4, 6);
const SND = {
  pick: [[0, 50, 3, note(11, 5), note(11, 5), .7, .6], [50, 150, 3, e6, e6, .8, .05]],
  sneeze: [[0, 60, 4, 6000, 6000, 1, 1], [60, 420, 4, 4000, 900, .9, .02], [0, 260, 1, 700, 90, .6, .02]],
  over: run([c5, note(7, 4), c5], 100, 20), best: [...run([g5n, g5n, g5n, c6], 90, 30), [480, 420, 3, e6, note(0, 7), .7, .02]],
  pollen: [[0, 40, 4, 9000, 9000, .8, .1], [0, 45, 2, 1400, 500, .6, .05]], feather: [[0, 180, 4, 2500, 7000, .15, .5], [180, 90, 4, 7000, 7000, .5, .02]], pepper: [[0, 60, 1, 2200, 1200, .6, .1], [0, 90, 4, 12000, 5000, .6, .05]],
  itch: [[0, 60, 3, 220, 220, .6, .3]], fake: [[0, 50, 1, 880, 880, .5, .2]], quick: [[0, 120, 2, 800, 2400, .7, .6], [120, 80, 3, note(0, 7), note(0, 7), .6, .05]], okay: [[0, 70, 2, g5n, g5n, .6, .4], [80, 110, 2, c6, c6, .6, .05]], early: [[0, 240, 2, 260, 70, .8, .05], [0, 120, 4, 600, 300, .5, .02]],
  hit: [[0, 50, 3, note(7, 6), note(7, 6), .7, .6], [50, 140, 3, note(0, 7), note(0, 7), .7, .02]], burst: [[0, 90, 2, 700, 1400, .6, .8], [90, 700, 4, 7000, 500, 1, .02], [90, 600, 1, 400, 60, .7, .02]],
  f0: [[0, 200, 2, c5, c5, .8, .2]], f1: [[0, 200, 2, e5, e5, .8, .2]], f2: [[0, 200, 2, g5n * .94, g5n, .8, .2]], f3: [[0, 200, 2, c6, c6, .8, .2], [0, 140, 4, 5000, 1500, .6, .02]],
  wrong: [[0, 380, 1, 150, 140, .8, .1], [0, 380, 3, 75, 70, .4, .05]], pass: run([c5, e5, g5n, c6, g5n, c6], 80), catch: [[0, 70, 2, 420, 1000, .8, .1]], miss: [[0, 280, 2, 700, 180, .7, .05]], blow: [[0, 120, 4, 3000, 8000, .4, .6], [120, 80, 4, 8000, 8000, .6, .02], ...run([c5, e5, g5n, c6, e6, note(7, 6)], 70).map(([t, ...r]) => [t + 220, ...r])] };
let A = null, on = store.get('game-sound') !== 'off'; const bufs = {};
function snd(k) {
  if (!on) return;
  try {
    A ||= new (window.AudioContext || window.webkitAudioContext)(); if (A.state === 'suspended') A.resume();
    if (!bufs[k]) { const p = render(SND[k], 16000); bufs[k] = A.createBuffer(1, p.length, 16000); bufs[k].copyToChannel(p, 0); }
    const s = A.createBufferSource(), g = A.createGain(); s.buffer = bufs[k]; g.gain.value = .45; s.connect(g).connect(A.destination); s.start();
  } catch {}
}
$('snd').setAttribute('aria-pressed', on);
$('snd').onclick = () => { on = !on; store.set('game-sound', on ? 'on' : 'off'); $('snd').setAttribute('aria-pressed', on); snd('pick'); };

/* ---------- Faces and small pixel things, on a 480 x 480 stage ---------- */
const O = E.OPEN, N = E.LINE, BIG = { x: 20, y: 20, c: 22 };
const itchy = x => f(E.SQ, E.SQ, M.SMALLO, 0, { x }), sneezing = (i = 0) => f(E.X, E.X, M.BIGO, 600, { spray: i, quiet: true }), happy = m => f(E.HAPPY, E.HAPPY, m);
const watch = (x, y, m = M.SMILE, e) => f(O, O, m, 0, { x, y, e });
let k = 1;
const face = (a, g) => drawFace(C, a, { x: g.x * k, y: g.y * k, c: g.c * k }, INK);
function pix(rows, x, y, p, pal) { rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (pal[r[i]]) { C.fillStyle = pal[r[i]]; C.fillRect(Math.round((x + i * p) * k), Math.round((y + j * p) * k), Math.ceil(p * k), Math.ceil(p * k)); } }); }
const box = (x, y, w, h, c) => { C.fillStyle = c; C.fillRect(x * k, y * k, w * k, h * k); };
const THING = [[['.a.', 'aba', '.a.'], 6, { a: '#f2b82e', b: '#fff0a0' }], [['...a', '..ab', '.ab.', 'ab..', 'b...'], 5, { a: '#e8f1ff', b: '#8fb0d6' }], [['ab', 'bb'], 6, { a: '#e0795f', b: '#a8402c' }]];
const TISSUE = ['aaaaaa', 'abbbba', 'aaaaaa', 'aaaaaa'], WHITE = { a: '#f2f2ec', b: '#c9c9c0' };
const FLY = ['cc.cc', 'cbabc', '.aaa.', '..a..'], MOSQ = ['c...c', '.cac.', '..a..', '.a.a.'];
const sec = v => v.toFixed(1) + L(' s', ' 秒');
let T = 0, say = '', tone = '', hud = '', aim = { x: 240, y: 240 }, keys = {};
const tell = (s = '', c = '') => { say = s; tone = c; };

/* 1. Hold it in */
const NX = 240, NY = 272;
const hold = {
  name: L('Hold It In', '忍住乞嗤'), rule: L('Flick away whatever drifts toward the nose. Each touch lasts one second.', '撥走飄向鼻子的東西，每次只可以碰一秒。'), icon: itchy(0), fmt: sec,
  start() { this.t0 = T; this.el = 0; this.parts = []; this.spawn = .8; this.warn = 0; this.tick2 = 0; this.end = 0; this.cur = watch(0, 0); },
  flick(q, dx, dy) { const ax = q.x - NX, ay = q.y - NY, al = Math.hypot(ax, ay) || 1; let l = Math.hypot(dx, dy); if (l < 2) { dx = ax; dy = ay; l = al; } dx = dx / l + ax / al * .6; dy = dy / l + ay / al * .6; l = Math.hypot(dx, dy) || 1; Object.assign(q, { fl: true, vx: dx / l * 900, vy: dy / l * 900 }); snd(['pollen', 'feather', 'pepper'][q.ty]); },
  down(x, y) { this.downT = T; if (!this.end) for (const q of this.parts) if (!q.fl && Math.hypot(q.x - x, q.y - y) < 42) this.flick(q, 0, 0); },
  move(x, y, px, py, held) {
    if (this.end || !held) return; if (T - this.downT > 1000) { this.warn = T + 1200; return; }
    const sx = x - px, sy = y - py, l = sx * sx + sy * sy;
    for (const q of this.parts) if (!q.fl) { const u = l ? clamp(((q.x - px) * sx + (q.y - py) * sy) / l, 0, 1) : 0; if (Math.hypot(px + sx * u - q.x, py + sy * u - q.y) < 36) this.flick(q, sx, sy); }
  },
  tick(dt) {
    for (const q of this.parts) if (q.fl) { q.x += q.vx * dt; q.y += q.vy * dt; }
    if (this.end) { this.cur = T < this.end - 1300 ? itchy(1) : sneezing(Math.floor(T / 300) % 2); if (!this.blew && T >= this.end - 1300) { this.blew = true; snd('sneeze'); } if (T > this.end) finish(this, +this.el.toFixed(1), sneezing()); return; }
    this.el = (T - this.t0) / 1000; const lv = Math.min(1, this.el / 120);
    if ((this.spawn -= dt) <= 0) {
      for (let n = 1 + (this.el > 45) + (this.el > 90); n--;) { const a = rr(0, 6.283), ty = rand(this.el > 20 ? 3 : 2), [s0, s1, wa, wf] = [[25, 75, 26, 3], [18, 55, 60, 2], [40, 90, 10, 6]][ty]; this.parts.push({ x: clamp(NX + Math.cos(a) * 340, -20, 500), y: clamp(NY + Math.sin(a) * 340, -20, 500), ty, ph: rr(0, 6), sp: s0 + s1 * lv, wa, wf }); }
      this.spawn = 2.4 - 1.7 * lv + rr(0, .4);
    }
    let md = 1e9, near = null;
    for (const q of this.parts) if (!q.fl) {
      const dx = NX - q.x, dy = NY - q.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d; q.ph += dt * q.wf; const w = Math.sin(q.ph) * q.wa * Math.min(1, d / 120);
      q.x += (ux * q.sp - uy * w) * dt; q.y += (uy * q.sp + ux * w) * dt; if (d < md) { md = d; near = q; }
      if (d < 30) { this.end = T + 1650; this.blew = false; for (const p of this.parts) { const l = Math.hypot(p.x - NX, p.y - NY) || 1; Object.assign(p, { fl: true, vx: (p.x - NX) / l * 700, vy: (p.y - NY) / l * 700 }); } return; }
    }
    this.parts = this.parts.filter(q => q.x > -80 && q.x < 560 && q.y > -80 && q.y < 560);
    const gx = near && Math.abs(near.x - NX) > 40 ? sgn(near.x - NX) : 0, gy = near && Math.abs(near.y - NY) > 40 ? sgn(near.y - NY) : 0;
    this.cur = md < 110 ? itchy(Math.floor(T / 250) % 2) : md < 190 ? watch(gx, gy, M.FLAT, 'sweat') : watch(gx, gy);
    if (md < 110 && T > this.tick2) { this.tick2 = T + 300; snd('itch'); }
    hud = Math.floor(this.el); T < this.warn ? tell(L('Lift your finger first', '手指要先離開畫面'), 'bad') : tell(this.el < 5 ? this.rule : '');
  },
  draw() { face(this.cur, BIG); for (const q of this.parts) { const [r, p, c] = THING[q.ty]; pix(r, q.x - r[0].length * p / 2, q.y - r.length * p / 2, p, c); } }
};

/* 2. Quick */
const quick = {
  name: L('Bless You', '反應王'), rule: L('Tap the moment it sneezes. Five rounds.', '一打乞嗤就點畫面，共五次。'), icon: sneezing(), low: true, fmt: v => v + L(' ms', ' 毫秒'),
  start() { this.res = []; this.round(); },
  round() { this.ph = 'calm'; this.until = T + rr(900, 1700); this.fakes = 0; this.cur = watch(rand(3) - 1, rand(3) - 1); tell(this.res.length ? '' : this.rule); },
  tick() {
    const p = this.ph;
    if (p === 'calm' && T >= this.until) { this.ph = 'wind'; this.wt = T; this.until = T + rr(1300, 3400); }
    else if (p === 'wind') {
      this.cur = itchy(Math.floor((T - this.wt) / 320) % 2); tell(L('Ah', '啊') + '…'.repeat(1 + Math.floor((T - this.wt) / 400) % 3));
      if (T >= this.until) { if (this.fakes < 2 && Math.random() < .28) { this.fakes++; this.ph = 'fake'; this.until = T + 1000; this.cur = f(E.HALF, E.HALF, M.FLAT, 0, { e: 'quest' }); snd('fake'); tell(L('Hm?', '咦？')); } else { this.ph = 'go'; this.goT = performance.now(); this.cur = f(E.X, E.X, M.BIGO, 0, { spray: 0 }); tell(); snd('sneeze'); } }
    } else if (p === 'fake' && T >= this.until) { this.ph = 'calm'; this.until = T + rr(500, 1100); this.cur = watch(0, 0); tell(); }
    else if (p === 'go' && performance.now() - this.goT > 1500) this.mark(null, L('Too late', '太慢了'));
    else if (p === 'show' && T >= this.until) {
      if (this.res.length < 5) return this.round();
      const ok = this.res.filter(v => v !== null), avg = ok.length ? Math.round(ok.reduce((a, b) => a + b) / ok.length) : null;
      finish(this, ok.length === 5 ? avg : null, ok.length === 5 ? happy(M.GRIN) : f(E.HALF, E.HALF, M.FLAT, 0, { e: 'sweat' }), avg === null ? '–' : this.fmt(avg), L(`${ok.length} of 5 in time`, `五次中有 ${ok.length} 次及時`));
    }
  },
  mark(v, s) { this.res.push(v); this.ph = 'show'; this.until = T + 1300; this.cur = v === null ? f(E.ANGRY, E.ANGRY, M.FROWN) : happy(M.GRIN); tell(s, v === null ? 'bad' : 'hot'); snd(v === null ? 'early' : v < 250 ? 'quick' : 'okay'); },
  down() { if (this.ph === 'go') { const v = Math.round(performance.now() - this.goT); this.mark(v, this.fmt(v)); } else if (this.ph !== 'show') this.mark(null, L('Too early', '太早了')); },
  key(c) { if (c === ' ' || c === 'Enter') this.down(); },
  draw() { face(this.cur, BIG); for (let i = 0; i < 5; i++) box(168 + i * 30, 6, 18, 18, i < this.res.length ? this.res[i] === null ? '#b0492f' : '#3fae66' : i === this.res.length ? '#77736b' : '#2e2e2e'); }
};

/* 3. Sneeze cannon */
const NO = { x: 240, y: 410 };
const cannon = {
  name: L('Sneeze Cannon', '乞嗤炮'), rule: L('Point, hold to build up, let go. But not too long.', '指住蟲子，按住儲力，放手發射，不要忍太久。'), icon: f(E.ANGRY, E.ANGRY, M.GRIMACE), fmt: v => L(v === 1 ? '1 bug' : v + ' bugs', v + ' 隻'),
  start() { this.t0 = T; this.bugs = []; this.spr = []; this.dead = []; this.hits = 0; this.ang = 0; this.chg = 0; this.stun = 0; this.snz = 0; this.spawn = .2; this.end = 0; tell(this.rule); },
  fire(pw) { const range = 120 + pw * 380; for (let i = 0; i < 14; i++) { const a = this.ang + rr(-.12, .12), s = 760 * rr(.85, 1.1); this.spr.push({ x: NO.x, y: NO.y, vx: Math.sin(a) * s, vy: -Math.cos(a) * s, life: range / 760 * rr(.8, 1.05) }); } this.snz = T + 450; this.chg = 0; },
  down() { if (!this.end && T >= this.stun && !this.chg) this.chg = T; }, up() { if (this.chg) { this.fire(Math.min(1, (T - this.chg) / 1500)); snd('sneeze'); } },
  key(c) { if (c === ' ') this.down(); }, keyup(c) { if (c === ' ') this.up(); },
  tick(dt) {
    if (keys.ArrowLeft || keys.ArrowRight) { this.ang = clamp(this.ang + ((keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0)) * 1.8 * dt, -1.2, 1.2); }
    else if (aim.fresh) this.ang = clamp(Math.atan2(aim.x - NO.x, Math.max(30, NO.y - aim.y)), -1.2, 1.2);
    const left = Math.max(0, 45 - (T - this.t0) / 1000); hud = Math.ceil(left);
    if (!left && !this.end) { this.end = T + 900; this.chg = 0; } if (this.end && T > this.end) return finish(this, this.hits, happy(M.GRIN));
    if (!this.end && (this.spawn -= dt) <= 0) { const s = Math.random() < .5; this.bugs.push({ x: s ? -24 : 504, by: rr(50, 250), vx: (s ? 1 : -1) * rr(60, 150), ph: rr(0, 6), ty: rand(2) }); this.spawn = rr(.6, 1.3); }
    for (const b of this.bugs) { b.x += b.vx * dt; b.ph += dt * (b.ty ? 6 : 3); b.y = b.by + Math.sin(b.ph) * (b.ty ? 26 : 14); }
    for (const s of this.spr) { s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; for (const b of this.bugs) if (!b.hit && Math.hypot(b.x - s.x, b.y - s.y) < 24) { b.hit = true; this.dead.push({ x: b.x, y: b.y, vy: -80, ty: b.ty }); this.hits++; snd('hit'); } }
    this.bugs = this.bugs.filter(b => !b.hit && b.x > -40 && b.x < 520); this.spr = this.spr.filter(s => s.life > 0);
    for (const d of this.dead) { d.vy += 700 * dt; d.y += d.vy * dt; } this.dead = this.dead.filter(d => d.y < 520);
    if (this.chg && T - this.chg > 2300) { this.fire(.05); snd('burst'); this.stun = T + 1000; }
    T < this.stun ? tell(L('Couldn’t hold it', '忍不住了！'), 'bad') : tell(left > 40 ? this.rule : this.fmt(this.hits), left > 40 ? '' : 'hot');
  },
  draw() {
    const fl = Math.floor(T / 90) % 2;
    for (const b of this.bugs) pix(b.ty ? MOSQ : FLY, b.x - 10, b.y - 8, 4, b.ty ? { a: '#d9935f', c: fl && '#bcd4ec' } : { a: '#8fbf4f', b: '#d24a3a', c: fl && '#cfe6ff' });
    for (const d of this.dead) pix(d.ty ? MOSQ : FLY, d.x - 10, d.y - 8, 4, { a: '#6a6a6a', b: '#6a6a6a' });
    for (const s of this.spr) { C.globalAlpha = clamp(s.life * 4, 0, 1); box(s.x - 3, s.y - 3, 6, 6, '#d8ecff'); } C.globalAlpha = 1;
    if (!this.end) for (let i = 0; i < 7; i++) { const r = 44 + i * 20; box(NO.x + Math.sin(this.ang) * r - 2, NO.y - Math.cos(this.ang) * r - 2, 5, 5, '#6a6a6a'); }
    const lx = this.ang < -.25 ? -1 : this.ang > .25 ? 1 : 0;
    face(T < this.snz ? sneezing() : T < this.stun ? f(E.X, E.X, M.FLAT, 0, { e: 'sweat' }) : this.chg ? itchy(Math.floor(T / 200) % 2) : watch(lx, -1), { x: 170, y: 330, c: 7 });
    if (this.chg) { const c = (T - this.chg) / 1000; box(140, 316, 200, 10, '#2a2a2a'); box(140, 316, 200 * Math.min(1, c / 1.5), 10, c > 1.5 ? Math.floor(T / 100) % 2 ? '#e8604c' : '#7a2a20' : '#3fae66'); }
  }
};

/* 4. Copy my face */
const MOVES = [[L('Left wink', '眨左眼'), f(N, O, M.SMILE)], [L('Right wink', '眨右眼'), f(O, N, M.SMILE)], [L('Tongue out', '伸舌頭'), f(O, O, M.TONGUE, 0, { y: -1 })], [L('Sneeze', '乞嗤'), sneezing()]];
const copy = {
  name: L('Copy My Face', '學表情'), rule: L('Remember the faces, then do them back.', '記住表情的次序，再做一次。'), icon: f(N, O, M.TONGUE, 0, { y: -1 }), fmt: v => L(v === 1 ? '1 face' : v + ' faces', v + ' 個'),
  start() { this.seq = [rand(4), rand(4), rand(4)]; this.done = 0; this.ph = 'wait'; this.until = T + 1700; this.cur = watch(0, 0); this.last = -1; tell(this.rule); },
  tick() {
    hud = this.seq.length;
    if (this.ph === 'wait' && T >= this.until) { this.ph = 'show'; this.st = T; this.last = -1; }
    else if (this.ph === 'show') {
      const d = Math.max(450, 850 - this.seq.length * 30), e = T - this.st, i = Math.floor(e / (d + 260));
      if (i >= this.seq.length) { this.ph = 'input'; this.i = 0; this.flash = 0; this.cur = watch(0, 0); tell(L('Your turn. Tap left or right to wink, swipe down for tongue, hold to sneeze.', '到你了。點左邊或右邊眨眼，向下掃伸舌頭，按住打乞嗤。')); }
      else if (e % (d + 260) < d) { const m = MOVES[this.seq[i]]; this.cur = m[1]; tell(m[0], 'hot'); if (this.last !== i) { this.last = i; snd('f' + this.seq[i]); } }
      else { this.cur = watch(0, 0); tell(); }
    } else if (this.ph === 'input' && this.flash && T >= this.flash) { this.flash = 0; this.cur = watch(0, 0); }
    else if (this.ph === 'ok' && T >= this.until) { this.seq.push(rand(4)); this.ph = 'show'; this.st = T; this.last = -1; }
    else if (this.ph === 'fail' && T >= this.until) finish(this, this.done, happy(M.SMILE));
  },
  put(n) {
    if (this.ph !== 'input') return;
    if (n !== this.seq[this.i]) { this.ph = 'fail'; this.until = T + 2000; this.cur = f(E.CRY, E.CRY, M.FROWN); snd('wrong'); return tell(L('It was: ', '應該是：') + MOVES[this.seq[this.i]][0], 'bad'); }
    this.cur = MOVES[n][1]; this.flash = T + 350; snd('f' + n);
    if (++this.i === this.seq.length) { this.done = this.i; this.ph = 'ok'; this.until = T + 1200; this.flash = 0; this.cur = happy(M.GRIN); tell(L('Got it', '做得好'), 'hot'); snd('pass'); }
  },
  tap(x) { this.put(x < 240 ? 0 : 1); }, swipe(dx, dy) { if (dy > 40 && dy > Math.abs(dx)) this.put(2); }, long() { this.put(3); },
  key(c) { const n = { ArrowLeft: 0, ArrowRight: 1, ArrowDown: 2, ArrowUp: 3, ' ': 3 }[c]; if (n !== undefined) this.put(n); },
  draw() { face(this.cur, BIG); }
};

/* 5. Catch the tissues */
const tissue = {
  name: L('Catch the Tissues', '接紙巾'), rule: L('Slide to catch tissues. Miss three and it’s over.', '左右移動，用臉接住紙巾，漏三次就完。'), icon: happy(M.GRIN), fmt: v => L(v === 1 ? '1 tissue' : v + ' tissues', v + ' 張'),
  start() { this.cx = 240; this.items = []; this.got = 0; this.total = 0; this.lives = 3; this.lv = 1; this.spawn = .4; this.rt = 0; this.end = 0; this.blow = 0; aim.x = 240; tell(this.rule); },
  hurt() { this.lives--; this.rf = sneezing(rand(2)); this.rt = T + 700; snd('sneeze'); if (this.lives <= 0) this.end = T + 1300; },
  tick(dt) {
    hud = this.total; if (this.end) { if (T > this.end) finish(this, this.total, f(E.HALF, E.HALF, M.FLAT)); return; }
    if (T < this.blow) return tell(L(`Blow! Round ${this.lv}. Watch out for pepper.`, `擤鼻！第 ${this.lv} 關，小心胡椒。`), 'hot');
    tell(this.total + (3 - this.lives) < 2 ? this.rule : '');
    const key = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0); if (key) aim.x = clamp(this.cx + key * 60, 60, 420);
    this.cx += clamp(clamp(aim.x, 60, 420) - this.cx, -620 * dt, 620 * dt);
    if ((this.spawn -= dt) <= 0) { this.items.push({ sx: rr(50, 430), y: -30, vy: 80 + this.lv * 18 + rr(0, 30), ph: rr(0, 6), p: this.lv > 1 && Math.random() < .22 }); this.spawn = Math.max(.55, 1.35 - .12 * (this.lv - 1)) * rr(.8, 1.2); }
    for (const q of this.items) {
      q.y += q.vy * dt; q.ph += dt * 2; q.x = q.sx + Math.sin(q.ph) * (q.p ? 6 : 22);
      if (q.y >= 344 && q.y <= 380 && Math.abs(q.x - this.cx) < 64) {
        q.done = true; if (q.p) this.hurt();
        else { this.total++; snd('catch'); this.rf = happy(M.SMILE); this.rt = T + 350; if (++this.got >= 10) { this.got = 0; this.lv++; this.blow = T + 1800; this.items = []; snd('blow'); return; } }
      } else if (q.y > 490) { q.done = true; if (!q.p) this.hurt(); }
      if (this.end) break;
    }
    this.items = this.items.filter(q => !q.done);
  },
  draw() {
    for (const q of this.items) q.p ? pix(THING[2][0], q.x - 7, q.y - 7, 7, THING[2][2]) : pix(TISSUE, q.x - 18, q.y - 12, 6, WHITE);
    const lx = aim.x < this.cx - 12 ? -1 : aim.x > this.cx + 12 ? 1 : 0;
    face(this.end ? f(E.X, E.X, M.FROWN) : T < this.blow ? happy(M.FLAT) : T < this.rt ? this.rf : watch(lx, -1), { x: this.cx - 60, y: 352, c: 6 });
    if (T < this.blow) pix(TISSUE, this.cx - 36, 424, 12, WHITE);
    for (let i = 0; i < 3; i++) pix(TISSUE, 12 + i * 34, 10, 4, i < this.lives ? WHITE : { a: '#333', b: '#2a2a2a' });
  }
};

/* ---------- Menu, stage, result ---------- */
const GAMES = { hold, quick, cannon, copy, tissue };
let game = null, live = false;
const best = id => { const v = parseFloat(store.get('best-' + id)); return Number.isFinite(v) ? v : null; };
function icon(c, a) { const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); drawFace(x, { ...a, quiet: true }, { x: 0, y: 0, c: c.width / 20 }, INK); }
function menu() {
  game = null; live = false; $('play').hidden = true; $('menu').hidden = false; $('list').textContent = '';
  for (const [id, g] of Object.entries(GAMES)) {
    const b = document.createElement('button'), c = document.createElement('canvas'), s = document.createElement('span'); c.width = c.height = 240; icon(c, g.icon);
    const add = (tag, text, cls) => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; s.append(e); };
    add('b', g.name); add('span', g.rule); if (best(id) !== null) add('span', L('Best ', '最佳 ') + g.fmt(best(id)), 'best');
    b.append(c, s); b.onclick = () => { snd('pick'); play(id); }; $('list').append(b);
  }
}
function play(id) {
  game = GAMES[id]; game.id = id; live = true; keys = {}; ptr = null; aim = { x: 240, y: 240 }; hud = ''; tell(); $('menu').hidden = true; $('play').hidden = false; $('over').hidden = true; cv.setAttribute('aria-label', game.name + L('. ', '。') + game.rule); fit(); game.start(); cv.focus({ preventScroll: true });
}
function finish(g, v, a, text, sub) {
  live = false; const b = best(g.id), rec = v !== null && v > 0 && (b === null || (g.low ? v < b : v > b)); if (rec) store.set('best-' + g.id, v);
  snd(rec ? 'best' : 'over'); hud = ''; tell(); icon($('oc'), a); $('oname').textContent = g.name; $('oscore').textContent = text || g.fmt(v);
  $('obest').textContent = [sub, rec ? L('New best', '新紀錄') : b !== null && L('Best ', '最佳 ') + g.fmt(b)].filter(Boolean).join(L(' · ', '　')); $('over').hidden = false; $('again').focus({ preventScroll: true });
}
$('again').onclick = () => play(game.id); $('others').onclick = menu;
$('back').onclick = e => { if (game) { e.preventDefault(); menu(); } };

function fit() { const w = Math.round($('stage').clientWidth * Math.min(devicePixelRatio || 1, 2)); if (w && cv.width !== w) { cv.width = cv.height = w; } k = cv.width / 480; }
addEventListener('resize', () => { if (game) fit(); });
let ptr = null;
const pos = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * 480 / r.width, y: (e.clientY - r.top) * 480 / r.height }; };
cv.addEventListener('pointerdown', e => { if (!live || ptr) return; const p = pos(e); try { cv.setPointerCapture(e.pointerId); } catch {} ptr = { id: e.pointerId, x0: p.x, y0: p.y, ...p, t: T }; aim = { ...p, fresh: true }; game.down?.(p.x, p.y); });
$('play').addEventListener('pointermove', e => { if (!live || (ptr && e.pointerId !== ptr.id)) return; const p = pos(e), q = ptr || p; aim = { ...p, fresh: true }; game.move?.(p.x, p.y, q.x, q.y, !!ptr); if (ptr) { ptr.x = p.x; ptr.y = p.y; if (Math.hypot(p.x - ptr.x0, p.y - ptr.y0) > 16) ptr.moved = true; } });
const up = (e, off) => { if (!ptr || e.pointerId !== ptr.id) return; const q = ptr; ptr = null; if (!live) return; game.up?.(); if (off || q.long) return; q.moved ? game.swipe?.(q.x - q.x0, q.y - q.y0) : game.tap?.(q.x, q.y); };
cv.addEventListener('pointerup', e => up(e)); cv.addEventListener('pointercancel', e => up(e, true));
$('play').addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { if (e.key === 'Escape' && game) return menu(); if (!live || (document.activeElement !== cv && document.activeElement !== document.body)) return; if (e.key.startsWith('Arrow') || e.key === ' ') { e.preventDefault(); aim.fresh = false; keys[e.key] = true; } if (!e.repeat) game.key?.(e.key); });
addEventListener('keyup', e => { keys[e.key] = false; if (live) game.keyup?.(e.key); });
addEventListener('blur', () => { keys = {}; });

let was = 0, shown = '';
function frame(n) {
  requestAnimationFrame(frame); const dt = Math.min(50, n - was); was = n; if (!live) { if (shown) { shown = ''; $('hud').textContent = $('cap').textContent = ''; } return; }
  T += dt; if (ptr && !ptr.moved && !ptr.long && T - ptr.t > 600 && game.long) { ptr.long = true; game.long(); }
  game.tick(dt / 1000); if (!live) return;
  C.clearRect(0, 0, cv.width, cv.height); game.draw();
  const s = hud + '|' + say + tone; if (s !== shown) { shown = s; $('hud').textContent = hud; $('cap').textContent = say; $('cap').className = tone; }
}
menu(); requestAnimationFrame(frame);
window.__games = { GAMES, state: () => ({ T, live, id: game?.id }) };
}

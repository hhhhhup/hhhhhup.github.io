/* 狐爾摩斯：畫面文字、對話、選擇、流程工具 */
let gen = 0, waits = [], mode = 'title', R = null, C = null, paused = false, air = 600, playT = 0;
const until = f => new Promise(res => waits.push({ f, res })), wait = s => { let t = 0; return until(dt => (t += dt) > s); };
const PANES = ['#title', '#log', '#cal', '#card', '#hud', '#ask', '#brief', '#rest', '#lost', '#panel', '#cap', '#duo', '#cards', '#idc', '#ev'];
const show = (...a) => { for (const q of PANES) $(q).hidden = !a.includes(q); };
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
/* 角色名字和代表色 */
const WHO = { fox: ['狐爾摩斯', '#ff9a52'], wat: ['華生', '#9db4e8'], sqr: ['阿蓬', '#ffb46a'], owl: ['咕咕教授', '#c9b4ff'], cat: ['咪咪夫人', '#ff8fc0'], goo: ['白大廚', '#ffffff'], rav: ['？？？', '#d98cf0'], bat: ['蝙蝠', '#b8a2e0'], nar: ['', '#fff'] };

/* ---------- 火柴人示範圖：U＝手向上，S＝手平舉，D＝手放下；K＝蹲，J＝跳，P＝拍手 ---------- */
function fig(c, o = {}) {
  const K = c === 'K', J = c === 'J', y = K ? 22 : J ? -8 : 0, col = o.col || '#e8692a', A = { U: [15, -34], S: [35, -2], D: [17, 27] }, arm = (s, k) => { const [x, h] = c === 'P' ? [2, -6] : J ? [27, -24] : K ? [20, 14] : A[k]; const e = c === 'P' ? [22, 14] : [x * .62 + 4, h * .5]; return `<path d="M${50 + s * 12} ${46 + y}Q${50 + s * (12 + e[0] * .7)} ${46 + y + e[1]} ${50 + s * (12 + x)} ${46 + y + h}"/><circle cx="${50 + s * (12 + x)}" cy="${46 + y + h}" r="6.500" fill="#fff" stroke="none"/>`; };
  const leg = s => K ? `<path d="M${50 + s * 7} ${74 + y - 6}Q${50 + s * 27} ${78 + y - 8} ${50 + s * 15} 112"/>` : `<path d="M${50 + s * 7} ${74 + y}L${50 + s * (J ? 14 : 10)} ${J ? 98 : 112}"/>`;
  const L = K || J || c === 'P' ? 'D' : c[0], Rr = K || J || c === 'P' ? 'D' : c[1];
  return `<svg viewBox="0 0 100 120" class="fg"><g fill="none" stroke="${col}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round">${leg(-1)}${leg(1)}<path d="M50 ${48 + y}V${72 + y - (K ? 6 : 0)}" stroke-width="25"/>${arm(-1, L)}${arm(1, Rr)}</g><path d="M37 ${17 + y}l-3-17 14 8zM63 ${17 + y}l3-17-14 8z" fill="${col}"/><circle cx="50" cy="${22 + y}" r="14" fill="${col}"/><g fill="#2a1420"><circle cx="45" cy="${21 + y}" r="2.300"/><circle cx="55" cy="${21 + y}" r="2.300"/></g><path d="M45 ${27 + y}q5 4.500 10 0" stroke="#2a1420" stroke-width="2.200" fill="none" stroke-linecap="round"/>${J ? '<path d="M36 116h28" stroke="#ffd65a" stroke-width="5" stroke-linecap="round"/>' : ''}</svg>`;
}
const POSN = { UU: '雙手向上', SS: '雙手平舉', DD: '雙手放下', K: '蹲下', J: '跳！', P: '拍手', US: '左上右平', SU: '左平右上', UD: '左手向上', DU: '右手向上', SD: '左手平舉', DS: '右手平舉' };
/* 手臂角度 → 高、平、低 */
const armAng = (p, i) => { const h = p.hand[i]; return [Math.atan2(h.ry, h.rx * (i ? 1 : -1) - .5) * 180 / Math.PI, h.rx * (i ? 1 : -1) - .5]; };
const armIs = (i, c, p = P) => { const [a, x] = armAng(p, i); return c === 'U' ? a > 40 : c === 'S' ? a > -36 && a < 44 && x > .5 : a < -30; };
let jumpAt = -9, clapAt = -9, clock = 0;
const poseHit = (c, p = P) => p.seen && (c === 'K' ? p.duck > .42 : c === 'J' ? clock - jumpAt < .5 : c === 'P' ? clock - clapAt < .45 || p.gap < .5 : armIs(0, c[0], p) && armIs(1, c[1], p));

/* ---------- 文字 ---------- */
const setT = (e, t) => { if (e.textContent !== t) e.textContent = t; };
function hint(t, hot) { const e = $('#hint'); if (!t) { e.hidden = true; return; } e.hidden = false; setT(e, t); e.classList.toggle('hot', !!hot); }
/* 只在標點後換行，不會拆開詞語 */
const phrH = t => (t.match(/[^，。！？：；]+[，。！？：；」]*/g) || [t]).map(q => `<span class="ph">${esc(q)}</span>`).join(''); const phr = (e, t) => { if (e.k !== t) { e.k = t; e.innerHTML = phrH(t); } };
function big(t, k = '') { document.querySelectorAll('.bigtxt').forEach(q => q.remove()); const e = document.createElement('div'); e.className = 'bigtxt ' + k; e.textContent = t; $('#pops').append(e); setTimeout(() => e.remove(), 1300); }
function pop(t, x, y, z, k = '') { const [a, b, v] = project(x, y, z); if (!v) return; const e = document.createElement('div'); e.className = 'pop ' + k; e.textContent = t; e.style.left = clamp(a, W * .1, W * .9) + 'px'; e.style.top = clamp(b, VH * .16, VH * .8) + 'px'; $('#pops').append(e); setTimeout(() => e.remove(), 1200); }
function meter(a, k, b) { const e = $('#meter'); if (a === undefined) { e.hidden = true; return; } e.hidden = false; setT(e.children[0], a); e.querySelector('i b').style.width = clamp(k) * 100 + '%'; setT(e.children[2], b ?? ''); }
const flash = (c, a = .6) => { const q = new T.Color(c); Post.U2.uF.value.set(q.r, q.g, q.b, a); };
let shake = 0; const thud = (k = .4) => { shake = Math.max(shake, k); };

/* ---------- 對話 ---------- */
let talker = null, skipQ = false, capN = 0;
function cap(who, line, small) { const e = $('#cap'), [n, c] = WHO[who]; e.hidden = false; e.classList.toggle('small', !!small); e.style.setProperty('--c', c); setT(e.children[0], n); e.children[0].hidden = !n; phr(e.children[1], line[0]); capN++; }
/* 說一句：畫面書面語，聲音按選擇。不等人 */
function shout(who, line, sec = 0) { cap(who, line, 1); const s = Math.max(Voice.say(who, line), 1.6, sec), n = capN, a = A[who]; if (a) a.talk = s; let t = 0; until(dt => { t += dt; return t > s + .4 && !Voice.on || t > s + 3 || n !== capN; }).then(() => { if (n === capN) $('#cap').hidden = true; }); return s; }
/* 說一句，等說完 */
async function line(who, l, o = {}) {
  cap(who, l); const a = A[who]; if (a && o.m) a.mood(o.m); if (o.on) o.on(); talker = who; if (C) C.focus = who; const s = Math.max(1.5, Voice.say(who, l)); skipQ = false; let t = 0, h = 0; $('#skip').hidden = false; await until(dt => { t += dt; if (a) a.talk = (Voice.on || t < s * .85) ? 1 : 0; h = P.up[1] && !P.up[0] && t > .8 ? h + dt : 0; $('#skip b').style.width = clamp(h / .55) * 100 + '%'; return t > s + .15 && (!Voice.on || t > s + 2.6) || skipQ && t > .3 || h > .55; }); if (a) a.talk = 0; talker = null; Voice.stop(); $('#skip').hidden = true;
}
async function lines(L) { for (const [w, l, o] of L) await line(w, l, o); $('#cap').hidden = true; }

const LR = o => [0, 1].map(j => { const q = i => (o[i][j] || o[i][0]).replace(/[。！？]$/, ''); return `左邊：${q(0)}。右邊：${q(1)}。`; });
/* ---------- 選擇：舉起那一邊的手 ---------- */
async function choose(who, q, opt, o = {}) {
  $('#cap').hidden = true; const e = $('#duo'); e.hidden = false; e.innerHTML = `<h2>${phrH(q[0])}</h2><div class="two">${opt.map((a, i) => `<button class="op o${i}"><i></i>${a[2] ? `<img src="${a[2]}" alt="">` : ''}<b>${esc(a[0])}</b><small>${i ? '舉右手' : '舉左手'}</small></button>`).join('')}</div>`;
  const bs = [...e.querySelectorAll('.op')], k = [0, 0]; let pick_ = -1; bs.forEach((b, i) => b.onclick = () => { pick_ = i; }); const s = Voice.say(who, q); if (A[who]) A[who].talk = s; let t = 0, said = 0; if (R) R.want = {}; WANT = { up: o.ok ?? (Math.random() < .5 ? 0 : 1), choice: 1 };
  await until(dt => { t += dt; if (!said && t > s && !Voice.on) { said = 1; Voice.say(who, LR(opt)); } if (t > .9) for (const i of [0, 1]) { const on = P.up[i] && !P.up[1 - i]; k[i] = clamp(k[i] + (on ? dt / .85 : -dt * 2)); bs[i].querySelector('i').style.height = k[i] * 100 + '%'; if (k[i] >= 1) pick_ = i; } return pick_ >= 0; });
  WANT = {}; Voice.stop(); if (A[who]) A[who].talk = 0; bs[pick_].classList.add('hit'); bs[1 - pick_].classList.add('off'); snd.give(); if (o.ok !== undefined) { QA.n++; if (pick_ === o.ok) QA.ok++; await wait(.35); bs[o.ok].classList.add('yes'); if (pick_ === o.ok) snd.win(); else snd.nope(); } await wait(.9); e.hidden = true; return pick_;
}
const QA = { n: 0, ok: 0 }; let WANT = {}; const want = () => R && Object.keys(R.want || {}).length ? R.want : WANT;

/* ---------- 一段遊戲：說明 → 玩 → 評語 ---------- */
const STAMP = ['好！', '妙！', '神！'];
async function play(S) {
  if (playT > air + 45) { show(); await rest(120); air = playT + 300; } /* 慢慢玩的孩子：氧氣用完，中途先休息 */
  mode = 'play'; C = null; clearWorld(); tipT = 0; tipN = 0; $('#cards').className = ''; R = { S, t: 0, ok: 0, bad: 0, best: 0, combo: 0, over: 0, want: {}, lock: 1 }; show('#hud'); hint(); meter(); $('#mini').hidden = false; S.init(); if (S.song) playSong(S.song); else playSong(null);
  const b = $('#brief'); b.hidden = false; b.innerHTML = `<div class="figs">${S.fig.map(f => `<div>${fig(f)}</div>`).join('')}</div><div>${S.tool ? `<span class="tool">道具：${S.tool}</span>` : ''}<h2>${S.name}</h2><p>${phrH(S.brief[0])}</p></div>`; const s = Voice.say(S.by || 'wat', S.brief); let t = 0; await until(dt => { t += dt; return t > Math.max(2.6, s) && (!Voice.on || t > s + 2.5) || skipQ && t > .6; }); skipQ = false; b.hidden = true; P.setBase(); R.lock = 0; R.t = 0; R.idle = 0; $('#tip').hidden = !S.tip; if (S.begin) S.begin();
  await until(dt => R.over > (S.tail || 1.6)); $('#tip').hidden = true; if (S.end) S.end(); hint(); meter(); cards(); R.want = {}; $('#cap').hidden = true; const n = R.ok + R.bad, r = n ? R.ok / n : 1, st = r > .88 ? 2 : r > .6 ? 1 : 0; save.sk = clamp(save.sk + (r > .88 ? .1 : r < .55 ? -.14 : 0)); persist();
  document.querySelectorAll('.bigtxt').forEach(q => q.remove()); const e = $('#card'); if (S.quiet) { $('#mini').hidden = true; log.push([S.name, Math.round(R.t), +r.toFixed(2)]); return { r, st }; } e.hidden = false; e.innerHTML = `<b class="stamp s${st}">${STAMP[st]}</b><p>${R.best > 3 ? '最長連擊 ' + R.best : '完成'}</p>`; snd.star(st); snd.win(); await wait(1.5); e.hidden = true; $('#mini').hidden = true; const q = { r, st, best: R.best, t: R.t }; log.push([S.name, Math.round(R.t), +r.toFixed(2)]); return q;
}
const log = window.LOG = [];
const good = (n = 1) => { R.ok += n; R.combo++; R.best = Math.max(R.best, R.combo); R.idle = 0; snd.pick(R.combo); if (R.combo && R.combo % 6 === 0) { big(R.combo + ' 連擊！', 'gold'); snd.jump(); } };
const bad = () => { R.bad++; R.combo = 0; snd.hurt(); };
const done = t => { if (R.over) return; R.over = .01; R.want = {}; hint(); snd.win(); big(t || '完成！', 'gold'); };
/* 一排動作卡 */
function cards(L, at = -1, st = []) { const e = $('#cards'); if (!L) { e.hidden = true; e.k = ''; return; } e.hidden = false; const k = JSON.stringify([L, at, st]); if (k === e.k) return; e.k = k; e.innerHTML = L.map((c, i) => `<div class="cd ${i === at ? 'on' : ''} ${st[i] || ''}">${c === '?' ? '<b class="q">？</b>' : c.startsWith('<') ? c : fig(c, { col: st[i] === 'no' ? '#a89a94' : '#e8692a' })}</div>`).join(''); }


/* ---------- 提示：雙手抱頭，或者停太久，華生就會幫忙 ---------- */
let tipT = 0, tipN = 0;
function giveTip(auto) { if (!R || !R.S.tip || R.over || R.lock) return; tipN++; R.idle = -3; R.tips = (R.tips || 0) + 1; snd.tag(); const l = R.S.tip(tipN); if (l) shout('wat', l, 2.4); if (!auto) { big('華生，救我！'); const f = A.fox; if (f) { f.mood('dizzy'); setTimeout(() => f.mood('ok'), 1200); } } }
function tipStep(dt) { if (!R || !R.S.tip || R.over || R.lock) { tipT = 0; return; } R.idle = (R.idle || 0) + dt; tipT = P.ears && P.hand[0].ry > .5 && P.hand[1].ry > .5 ? tipT + dt : Math.max(0, tipT - dt * 2); $('#tip i').style.width = clamp(tipT / .8) * 100 + '%'; if (tipT > .8) { tipT = -2.5; giveTip(); } else if (R.idle > lerp(9, 14, save.sk)) giveTip(1); }

/* ---------- 指向：舉得較高的那隻手。回傳畫面位置（0 至 1，y 向上） ---------- */
const PT = { x: .5, y: .5, on: 0 };
const pointTo = (sx, sy) => [(sx - .5) / .205, (sy - .40) / .30];
function pointer(dt) { const [a, b] = P.hand, h = a.ry > b.ry ? a : b; PT.on = P.seen && h.ry > -1.05; if (PT.on) { PT.x = damp(PT.x, clamp(.5 + h.rx * .205, .04, .96), 13, dt); PT.y = damp(PT.y, clamp(.40 + h.ry * .30, .05, .95), 13, dt); } return PT; }
/* 畫面點和 3D 點的距離（以畫面高度為 1） */
const scr = (x, y, z) => { const [a, b, v] = project(x, y, z); return [a / W, 1 - b / VH, v]; };
const sdist = (p, q) => Math.hypot((p[0] - q[0]) * W / VH, p[1] - q[1]);

/* ---------- 3D 舞台 ---------- */
const A = {}, world = new T.Group(); sceneRun.add(world); let ticks = [];
const add3 = (o, f) => { world.add(o); if (f) ticks.push(f); return o; };
function clearWorld() { world.clear(); ticks = []; Post.U2.uSpot.value.w = 0; Post.U2.uLens.value.w = 0; SU.uScr.value = 0; Env.snow.visible = false; for (const k in A) { const a = A[k]; a.talk = 0; a.yaw = a.YAW = 0; a.lean = a.roll = a.duck = a.run = a.hop = a.nod = a.tilt = 0; a.idle = 1; a.g.visible = true; a.g.rotation.set(0, 0, 0); a.look(0, .1); a.mood('ok'); a.hatG.visible = true; a.hatG.position.set(0, 0, 0); a.hatG.rotation.set(0, 0, 0); } camT.roll = 0; }
const actor = (k, x, y, z, s = 1, ry = 0) => { const a = A[k]; a.at(x, y, z, s, ry); a.x = x; a.y = y; a.z = z; add3(a.g, dt => a.tick(dt)); for (let i = 0; i < 3; i++) a.tick(.2); return a; };
const camT = { x: 0, y: 2.3, z: 9, lx: 0, ly: 2, lz: 0, k: 3 }, camN = { x: 0, y: 2.3, z: 9, lx: 0, ly: 2, lz: 0 };
const camTo = (x, y, z, lx = 0, ly = 2, lz = 0, k = 3) => Object.assign(camT, { x, y, z, lx, ly, lz, k }), camCut = () => { for (const q in camN) camN[q] = camT[q]; };
/* 四個場景：光影由 Blender 計好，這裏只調霧和人物的燈 */
const SETS = {
  room: { fog: [0x3a2030, .004], h: [0xffe2c0, 0x7a4030, 1.45], d: [0xffd0a0, 2.2, -5, 5, 6], rim: 0xffa050, cool: 0x6a86d0 },
  tower: { fog: [0x2a2450, .008], h: [0xcfd4ff, 0x6a4030, 1.25], d: [0xffe0b0, 2.0, 2, 5, 6], rim: 0xffc878, cool: 0x7a94f0 },
  street: { fog: [0x2a3a72, .021], h: [0xb8c8ff, 0x5a5a88, 1.35], d: [0xffcf90, 2.0, -3, 6, 6], rim: 0xffb450, cool: 0x6a90f0, tile: ['x', 24], snow: 1 },
  roofs: { fog: [0x4a4a86, .0165], h: [0xb8c8ff, 0x6a6a98, 1.5], d: [0xffd8b0, 1.9, -4, 7, 6], rim: 0xffb058, cool: 0x86a4ff, gain: .92, tile: ['z', 40], snow: 1 }
};
const setG = {}; let curSet = '';
function useSet(n) {
  const q = SETS[n]; curSet = n; if (!setG[n]) { const g = setG[n] = new T.Group(), m = mesh('set_' + n, setMat('set_' + n, q.gain || 1.55)); g.add(m); if (q.tile) for (const k of q.tile[0] === 'z' ? [-1, -2] : [-1, 1]) { const c = m.clone(); c.position[q.tile[0]] = k * q.tile[1]; g.add(c); } g.scroll = s => { const k = q.tile; if (k[0] === 'z') { g.position.z = (s % k[1]); SU.uScr.value = s; } else g.position.x = -(s % k[1]); }; }
  world.add(setG[n]); setG[n].position.set(0, 0, 0); SU.uFogC.value.set(q.fog[0]); SU.uFogD.value = q.fog[1]; sun.h.color.set(q.h[0]); sun.h.groundColor.set(q.h[1]); sun.h.intensity = q.h[2]; sun.d.color.set(q.d[0]); sun.d.intensity = q.d[1]; sun.d.position.set(q.d[2], q.d[3], q.d[4]); SU.uRimC.value.set(q.rim); SU.uCool.value.set(q.cool); Env.snow.visible = !!q.snow; if (n === 'room') { const wl = new T.Mesh(new T.PlaneGeometry(20, 6), glowMat(0x1c1218)); wl.position.set(0, 10.1, -3.8); const co = new T.Mesh(new T.BoxGeometry(16, .5, .6), felt({ vc: 0, color: 0x7a4526 })); co.position.set(0, 7.05, -3.7); world.add(wl, co); skyline(2, -30, .9, 9); flicker(-4, 1.1, -3.1); } if (n === 'tower') belfry(); return setG[n];
}
function skyline(x, z, s = 1, tx = 9) { const g = new T.Group(), b = mesh('sky_b', mat('sky', { fuzz: 0, hard: 1, em: .75 })), w = mesh('sky_w', mat('skyw', { fuzz: 0, hard: 1, em: 1 })), t = mesh('tower', mat('twr', { fuzz: .4, hard: 1, em: .28 })); t.position.set(tx, -4, 1); g.add(b, w, t); for (const [a, r] of [[0, 0], [2.33, 0]]) { const f = new T.Mesh(new T.CircleGeometry(1.75, 40), glowMat(0xffe9b0, 1.5)); f.position.set(tx + (a ? 0 : 0), 13.2, 1 + 2.34); g.add(f); break; } const hd = (l, a, w2) => { const h = new T.Mesh(new T.PlaneGeometry(w2, l), glowMat(0x1a1430)); h.geometry.translate(0, l / 2 - .1, 0); h.position.set(tx, 13.2, 3.38); h.rotation.z = a; g.add(h); return h; }; g.hm = hd(1.5, 0, .13); g.hh = hd(1.0, 0, .18); g.position.set(x, -3, z); g.scale.setScalar(s); add3(g, () => { const [H, M] = clockHM(); g.hm.rotation.z = -M / 60 * TAU; g.hh.rotation.z = -(H + M / 60) / 12 * TAU; }); g.tw = t; return g; }
const flicker = (x, y, z) => { const h = halo(0xff8a30, 5, .55); h.position.set(x, y, z); add3(h, () => { h.material.opacity = .75 + .25 * Math.sin(clock * 9) * Math.sin(clock * 13.7); if (Math.random() < .12) puff(x + rnd(-.4, .4), y - .3, z + .2, 0xff9a3c, 1, .5, .12, 1); }); };
/* 鐘樓：會轉的齒輪、大鐘、毛帽、時針 */
function belfry() {
  const G = [['gearA', -5.4, 4.7, -3.9, 1, .5], ['gearB', -3.6, 6.3, -3.9, 1, -.77], ['gearB', 5.1, 5.6, -3.9, 1.15, .6], ['gearA', 6.8, 3.9, -4.2, .8, -.6]].map(([n, x, y, z, s, v]) => { const m = mesh(n, mat('gear', { shine: 40, spec: 0x443322 })); m.position.set(x, y, z); m.scale.setScalar(s); return add3(m, dt => { m.rotation.z += v * dt; }); }); G;
  const b = new T.Group(), sw = new T.Group(); b.position.set(0, 6.55, -2.2); sw.add(b); const m = mesh('bell', mat('bell', { shine: 90, spec: 0x886633, side: T.DoubleSide, fuzz: .5 })), c = mesh('crown', mat('plain', {})), k = mesh('clapper'); const g = new T.Group(); g.add(m, k); m.position.y = -2.85; k.position.y = -2.55; g.scale.setScalar(.92); c.position.y = -2.85 * .92; c.scale.setScalar(.92); b.add(g, c); const kn = mesh('knit', felt({})); kn.position.y = -2.98; g.add(kn); BL.g = g; BL.k = k; BL.kn = kn; BL.a = 0; BL.v = 0; BL.b = b; kn.visible = true; add3(b, dt => { BL.v += (-BL.a * 16 - BL.v * 1.1) * dt; BL.a += BL.v * dt; g.rotation.z = BL.a; k.rotation.z = -BL.a * 1.6; });
  const hands = [[2.9, .16, 'M'], [1.95, .24, 'H']].map(([l, w, t]) => { const h = new T.Mesh(new T.PlaneGeometry(w, l), glowMat(0x241a30)); h.geometry.translate(0, l / 2 - .25, 0); h.position.set(0, 4.1, -5.86); return add3(h, () => { const [H, M] = clockHM(); h.rotation.z = (t === 'M' ? M / 60 : (H + M / 60) / 12) * TAU; }); }); hands;
}
const BL = {};
/* 對話場景：鏡頭會望向說話的人 */
function stage3(o) { clearWorld(); mode = 'tale'; R = null; show(); hint(); meter(); useSet(o.set); C = { focus: null, o }; for (const [k, x, y, z, s, ry] of o.cast) actor(k, x, y, z, s, ry); camTo(...(o.cam || [0, 2.3, 9, 0, 1.95, 0])); camCut(); playSong(o.song || 'case'); if (o.init) o.init(); }
/* 物件快照：用在選項卡和證據 */
function shot(build, bg = 0x5a3c66, size = 300, o = {}) {
  const s = new T.Scene(), g = new T.Group(), d0 = SU.uFogD.value; SU.uFogD.value = 0; s.background = new T.Color(bg).convertLinearToSRGB(); s.add(g, new T.HemisphereLight(0xffffff, 0x8a7088, 2.7)); const d = new T.DirectionalLight(0xfff0dd, 3); d.position.set(-2, 4, 5); s.add(d); build(g); g.updateMatrixWorld(true); const bx = o.box || new T.Box3().setFromObject(g), c = bx.getCenter(new T.Vector3()), r = bx.getSize(new T.Vector3()); const k = new T.PerspectiveCamera(30, 1, .1, 100), m = Math.max(r.x, r.y) * .6; k.position.set(c.x, c.y + m * .2, c.z + r.z * .2 + m / Math.tan(.26)); k.lookAt(c); renderer.setRenderTarget(null); renderer.setPixelRatio(1); renderer.setSize(size, size, false); renderer.outputColorSpace = T.SRGBColorSpace; renderer.render(s, k); const u = renderer.domElement.toDataURL('image/jpeg', .88); renderer.setPixelRatio(dpr); renderer.setSize(W, VH, false); SU.uFogD.value = d0; return u;
}
/* 故事時鐘：由晚上十點走到十二點 */
let clkT = 0, clkN = 0; const clockHM = () => { const m = clkN * 120; return [10 + Math.floor(m / 60), m % 60]; };
/* ---------- 腳印圖：蹼、貓（沒有爪痕）、狗（有爪痕）、貓頭鷹（前二後二）、烏鴉（前三後一） ---------- */
const TRK = {};
function track(k) { if (TRK[k]) return TRK[k]; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#fdf3da'; g.fillRect(0, 0, 256, 256); g.fillStyle = g.strokeStyle = '#4a2a1c'; g.lineCap = g.lineJoin = 'round'; const el = (x, y, a, b, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, TAU); g.fill(); }, toe = (a, l, w = 20, x = 128, y = 158) => { const X = d => x + Math.sin(a) * d, Y = d => y - Math.cos(a) * d; g.lineWidth = w; g.beginPath(); g.moveTo(X(w * .5), Y(w * .5)); g.lineTo(X(l), Y(l)); g.stroke(); const d = l + w * .5 + 9, u = Math.cos(a), v = Math.sin(a), q = Math.max(6, w * .28); g.beginPath(); g.moveTo(X(d) - u * q, Y(d) - v * q); g.lineTo(X(d + 26), Y(d + 26)); g.lineTo(X(d) + u * q, Y(d) + v * q); g.closePath(); g.fill(); };
  if (k === 'web') { g.globalAlpha = .55; g.beginPath(); g.moveTo(128, 214); g.lineTo(38, 74); g.quadraticCurveTo(84, 82, 128, 38); g.quadraticCurveTo(172, 82, 218, 74); g.closePath(); g.fill(); g.globalAlpha = 1; g.lineWidth = 17; for (const x of [38, 128, 218]) { g.beginPath(); g.moveTo(128, 212); g.lineTo(x, x === 128 ? 38 : 74); g.stroke(); } }
  if (k === 'cat' || k === 'dog') { const d = k === 'dog'; if (d) { g.beginPath(); g.moveTo(128, 138); g.quadraticCurveTo(200, 196, 172, 214); g.quadraticCurveTo(128, 196, 84, 214); g.quadraticCurveTo(56, 196, 128, 138); g.fill(); } else { el(128, 178, 50, 36); el(94, 196, 22, 20); el(162, 196, 22, 20); } for (const [x, y, r] of [[56, 122, -.35], [98, 78, -.1], [158, 78, .1], [200, 122, .35]]) { el(x, y, 21, 29, r); if (d) { g.lineWidth = 9; g.beginPath(); g.moveTo(x + r * 26, y - 38); g.lineTo(x + r * 44, y - 60); g.stroke(); } } }
  if (k === 'owl') { for (const a of [-.5, .5, Math.PI - .62, Math.PI + .62]) toe(a, 62, 34, 128, 128); el(128, 128, 26, 26); }
  if (k === 'crow') { for (const a of [-.62, 0, .62, Math.PI]) toe(a, a > 3 ? 66 : 92, 16, 128, 140); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.url = c.toDataURL(); return TRK[k] = t; }

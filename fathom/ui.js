/* 千噚號：畫面文字、對話、選擇、流程工具 */
let gen = 0, waits = [], mode = 'title', R = null, C = null, paused = false, air = 600, playT = 0;
const until = f => new Promise(res => waits.push({ f, res })), wait = s => { let t = 0; return until(dt => (t += dt) > s); };
const PANES = ['#title', '#log', '#cal', '#card', '#hud', '#ask', '#brief', '#rest', '#lost', '#panel', '#cap', '#duo', '#cards', '#idc', '#ev'];
const show = (...a) => { for (const q of PANES) $(q).hidden = !a.includes(q); };
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
/* 角色名字和代表色 */
const WHO = { mo: ['阿墨', '#ff7f5c'], fugu: ['吹水', '#ffc63a'], gran: ['龜船長', '#7fd08a'], tooth: ['大鋼牙', '#9cc4d8'], sand: ['沙沙', '#35d4c6'], cup: ['小杯', '#ffa0c8'], nar: ['', '#fff'] };

/* ---------- 火柴人示範圖：U＝手向上，S＝手平舉，D＝手放下；K＝蹲，J＝跳，P＝拍手 ---------- */
function fig(c, o = {}) {
  const K = c === 'K', J = c === 'J', y = K ? 22 : J ? -8 : 0, col = o.col || '#ff7f5c', A = { U: [15, -34], S: [35, -2], D: [17, 27] }, arm = (s, k) => { const [x, h] = c === 'P' ? [2, -6] : J ? [27, -24] : K ? [20, 14] : A[k]; const e = c === 'P' ? [22, 14] : [x * .62 + 4, h * .5]; return `<path d="M${50 + s * 12} ${46 + y}Q${50 + s * (12 + e[0] * .7)} ${46 + y + e[1]} ${50 + s * (12 + x)} ${46 + y + h}"/><circle cx="${50 + s * (12 + x)}" cy="${46 + y + h}" r="6.500" fill="#fff" stroke="none"/>`; };
  const leg = s => K ? `<path d="M${50 + s * 7} ${74 + y - 6}Q${50 + s * 27} ${78 + y - 8} ${50 + s * 15} 112"/>` : `<path d="M${50 + s * 7} ${74 + y}L${50 + s * (J ? 14 : 10)} ${J ? 98 : 112}"/>`;
  const L = K || J || c === 'P' ? 'D' : c[0], Rr = K || J || c === 'P' ? 'D' : c[1];
  return `<svg viewBox="0 0 100 120" class="fg"><g fill="none" stroke="${col}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round">${leg(-1)}${leg(1)}<path d="M50 ${48 + y}V${72 + y - (K ? 6 : 0)}" stroke-width="25"/>${arm(-1, L)}${arm(1, Rr)}</g><circle cx="50" cy="${22 + y}" r="14" fill="${col}"/><g fill="#0b2a3c"><circle cx="45" cy="${21 + y}" r="2.300"/><circle cx="55" cy="${21 + y}" r="2.300"/></g><path d="M45 ${27 + y}q5 4.500 10 0" stroke="#0b2a3c" stroke-width="2.200" fill="none" stroke-linecap="round"/>${J ? '<path d="M36 116h28" stroke="#ffd65a" stroke-width="5" stroke-linecap="round"/>' : ''}</svg>`;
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

/* ---------- 選擇：舉起那一邊的手 ---------- */
async function choose(who, q, opt, o = {}) {
  $('#cap').hidden = true; const e = $('#duo'); e.hidden = false; e.innerHTML = `<h2>${phrH(q[0])}</h2><div class="two">${opt.map((a, i) => `<button class="op o${i}"><i></i>${a[2] ? `<img src="${a[2]}" alt="">` : ''}<b>${esc(a[0])}</b><small>${i ? '舉右手' : '舉左手'}</small></button>`).join('')}</div>`;
  const bs = [...e.querySelectorAll('.op')], k = [0, 0]; let pick_ = -1; bs.forEach((b, i) => b.onclick = () => { pick_ = i; }); const s = Voice.say(who, q); if (A[who]) A[who].talk = s; let t = 0, said = 0; if (R) R.want = {}; WANT = { up: o.ok ?? (Math.random() < .5 ? 0 : 1), choice: 1 };
  await until(dt => { t += dt; if (!said && t > s && !Voice.on) { said = 1; Voice.say(who, [`左邊：${opt[0][0]}。右邊：${opt[1][0]}。`, `左邊：${opt[0][1] || opt[0][0]}。右邊：${opt[1][1] || opt[1][0]}。`]); } if (t > .9) for (const i of [0, 1]) { const on = P.up[i] && !P.up[1 - i]; k[i] = clamp(k[i] + (on ? dt / .85 : -dt * 2)); bs[i].querySelector('i').style.height = k[i] * 100 + '%'; if (k[i] >= 1) pick_ = i; } return pick_ >= 0; });
  WANT = {}; Voice.stop(); if (A[who]) A[who].talk = 0; bs[pick_].classList.add('hit'); bs[1 - pick_].classList.add('off'); snd.give(); if (o.ok !== undefined) { await wait(.35); bs[o.ok].classList.add('yes'); if (pick_ === o.ok) snd.win(); else snd.nope(); } await wait(.9); e.hidden = true; return pick_;
}
let WANT = {}; const want = () => R && Object.keys(R.want || {}).length ? R.want : WANT;

/* ---------- 一段遊戲：說明 → 玩 → 評語 ---------- */
const STAMP = ['好！', '勁！', '神！'];
async function play(S) {
  if (playT > air + 45) { show(); await rest(120); air = playT + 300; } /* 慢慢玩的孩子：氧氣用完，中途先休息 */
  mode = 'play'; C = null; clearWorld(); $('#cards').className = ''; R = { S, t: 0, ok: 0, bad: 0, best: 0, combo: 0, over: 0, want: {}, lock: 1 }; show('#hud'); hint(); meter(); $('#mini').hidden = false; S.init(); if (S.song) playSong(S.song); else playSong(null);
  const b = $('#brief'); b.hidden = false; b.innerHTML = `<div class="figs">${S.fig.map(f => `<div>${fig(f)}</div>`).join('')}</div><div><h2>${S.name}</h2><p>${phrH(S.brief[0])}</p></div>`; const s = Voice.say(S.by || 'gran', S.brief); let t = 0; await until(dt => { t += dt; return t > Math.max(2.6, s) && (!Voice.on || t > s + 2.5) || skipQ && t > .6; }); skipQ = false; b.hidden = true; P.setBase(); R.lock = 0; R.t = 0; if (S.begin) S.begin();
  await until(dt => R.over > (S.tail || 1.6)); hint(); meter(); cards(); R.want = {}; $('#cap').hidden = true; const n = R.ok + R.bad, r = n ? R.ok / n : 1, st = r > .88 ? 2 : r > .6 ? 1 : 0; save.sk = clamp(save.sk + (r > .88 ? .1 : r < .55 ? -.14 : 0)); persist();
  document.querySelectorAll('.bigtxt').forEach(q => q.remove()); const e = $('#card'); if (S.quiet) { $('#mini').hidden = true; log.push([S.name, Math.round(R.t), +r.toFixed(2)]); return { r, st }; } e.hidden = false; e.innerHTML = `<b class="stamp s${st}">${STAMP[st]}</b><p>${R.best > 3 ? '最長連擊 ' + R.best : '完成'}</p>`; snd.star(st); snd.win(); await wait(1.5); e.hidden = true; $('#mini').hidden = true; const q = { r, st, best: R.best, t: R.t }; log.push([S.name, Math.round(R.t), +r.toFixed(2)]); return q;
}
const log = window.LOG = [];
const good = (n = 1) => { R.ok += n; R.combo++; R.best = Math.max(R.best, R.combo); R.idle = 0; snd.pick(R.combo); if (R.combo && R.combo % 6 === 0) { big(R.combo + ' 連擊！', 'gold'); snd.jump(); } };
const bad = () => { R.bad++; R.combo = 0; snd.hurt(); };
const done = t => { if (R.over) return; R.over = .01; R.want = {}; hint(); snd.win(); big(t || '完成！', 'gold'); };
/* 一排動作卡 */
function cards(L, at = -1, st = []) { const e = $('#cards'); if (!L) { e.hidden = true; e.k = ''; return; } e.hidden = false; const k = JSON.stringify([L, at, st]); if (k === e.k) return; e.k = k; e.innerHTML = L.map((c, i) => `<div class="cd ${i === at ? 'on' : ''} ${st[i] || ''}">${c === '?' ? '<b class="q">？</b>' : c.startsWith('<') ? c : fig(c, { col: st[i] === 'no' ? '#8aa' : '#ff7f5c' })}</div>`).join(''); }

/* ---------- 3D 舞台 ---------- */
const A = {}, world = new T.Group(); sceneRun.add(world); let ticks = [];
const add3 = (o, f) => { world.add(o); if (f) ticks.push(f); return o; };
function clearWorld() { world.clear(); ticks = []; Bub.clear(); for (const k in A) { const a = A[k]; a.talk = 0; a.lx = undefined; if (a.skin) { a.skin(); a.yaw = 0; a.tr = 0; a.lean = 0; a.roll = 0; a.duck = 0; } a.g.rotation.set(0, 0, 0); a.g.visible = true; a.look && a.look(0, .1); if (a.up) a.up.forEach(t => t.visible = true); if (a.jaw) { a.eyes.forEach((e, i) => { e.position.set(i ? .56 : -.56, .45, 1.32); e.scale.setScalar(1); e.rotation.set(-.08, (i ? 1 : -1) * .62, 0); }); a.open = .1; a.bm.userData.u.uEm.value = 0; } if (a.skin) a.arms.forEach((q, i) => { q.u.uFat.value = i < 2 ? 1.5 : 1.35; }); a.mood && a.eyes.length && a.mood('ok'); } camT.roll = 0; }
const actor = (k, x, y, z, s = 1, ry = 0) => { const a = A[k]; a.at(x, y, z, s, ry); a.x = x; a.y = y; a.z = z; add3(a.g, dt => a.tick(dt)); return a; };
const camT = { x: 0, y: 1.5, z: 10, lx: 0, ly: .8, lz: -4, k: 3, roll: 0 }, camN = { x: 0, y: 1.5, z: 10, lx: 0, ly: .8, lz: -4 };
const camTo = (x, y, z, lx = 0, ly = .8, lz = -4, k = 3) => Object.assign(camT, { x, y, z, lx, ly, lz, k }), camCut = () => { for (const q in camN) camN[q] = camT[q]; };
let reefG, reefMats = [];
const useReef = (s = 0, w = 0) => { world.add(reefG); reefG.scroll(s); whiten(w); }; const whiten = w => { for (const m of reefMats) m.userData.u.uWh.value = w; };
/* 對話場景：鏡頭會望向說話的人 */
function stage3(o) { clearWorld(); mode = 'tale'; R = null; show(); hint(); meter(); setWater(o.water || 'reef'); if (o.reef !== 0) useReef(o.at || 0, o.white || 0); C = { focus: null, o }; for (const [k, x, y, z, s, ry] of o.cast) actor(k, x, y, z, s, ry); camTo(...(o.cam || [0, 1.4, 10.5, 0, .7, -3])); camCut(); playSong(o.song || 'tale'); if (o.init) o.init(); }
/* 物件快照：用在選項卡和證據 */
function shot(build, bg = 0x0e5273, size = 300) {
  const s = new T.Scene(), g = new T.Group(); s.background = new T.Color(bg).convertLinearToSRGB(); s.add(g, new T.HemisphereLight(0xffffff, 0x4a7f98, 2.6)); const d = new T.DirectionalLight(0xffffff, 3); d.position.set(-2, 4, 5); s.add(d); build(g); const bx = new T.Box3().setFromObject(g), c = bx.getCenter(new T.Vector3()), r = bx.getSize(new T.Vector3()); const k = new T.PerspectiveCamera(30, 1, .1, 100), m = Math.max(r.x, r.y) * .6; k.position.set(c.x, c.y + m * .5, c.z + r.z * .2 + m / Math.tan(.26)); k.lookAt(c); renderer.setRenderTarget(null); renderer.setPixelRatio(1); renderer.setSize(size, size, false); renderer.outputColorSpace = T.SRGBColorSpace; renderer.render(s, k); const u = renderer.domElement.toDataURL('image/jpeg', .86); renderer.setPixelRatio(dpr); renderer.setSize(W, VH, false); return u;
}
const snapMesh = (n, col = 0xffffff, ry = .5, rx = .1) => { const m = new T.Mesh(GEO[n], new T.MeshPhongMaterial({ vertexColors: true, color: col, shininess: 30, side: T.DoubleSide })); m.rotation.set(rx, ry, 0); return m; };
const recolor = (n, f) => { const g = GEO[n].clone(), p = g.attributes.position, c = g.attributes.color.clone(), k = new T.Color(); for (let i = 0; i < p.count; i++) { const L = Math.max(c.getX(i), c.getY(i), c.getZ(i)); k.set(f(p.getX(i), p.getY(i), p.getZ(i))).multiplyScalar(L); c.setXYZ(i, k.r, k.g, k.b); } g.setAttribute('color', c); return g; };

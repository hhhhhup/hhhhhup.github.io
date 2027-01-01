/* 流程：封面 → 設定 → 課表 → 站位 → 逐個動作 → 完成 */
const $ = q => document.querySelector(q), el = (t, h, c) => { const e = document.createElement(t); if (h != null) e.innerHTML = h; if (c) e.className = c; return e; }, esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])), Q = new URLSearchParams(location.search), FAST = +Q.get('fast') || 1;
const NEWU = name => ({ name, age: 'a', goal: 'str', min: 10, lvl: 0, seat: 0, pain: [], coach: 0, voice: 'yue', course: 4, days: 2, n: 0, mv: {}, total: 0, hist: [], fresh: 1 });
let DB = { users: [NEWU('我')], cur: 0, z: 1, music: 1 }; try { const o = JSON.parse(localStorage.getItem('lift-light')); if (o && o.users && o.users.length) DB = { ...DB, ...o }; } catch { }
DB.users.forEach(u => { if (u.voice === 'cmn') u.voice = 'yue'; }); /* v0.13 起只有廣東話 */
if (!DB.m2) { DB.m2 = 1; DB.users.forEach(u => { u.rom = {}; }); } /* 弓步換了量度方法，舊的幅度作廢 */
const save = () => { try { localStorage.setItem('lift-light', JSON.stringify(DB)); } catch { } }, U = () => DB.users[DB.cur] || DB.users[DB.cur = 0];
const ZS = [1, 1.18, 1.36], setZ = z => { DB.z = z; document.documentElement.style.setProperty('--z', ZS[z]); save(); }; setZ(DB.z || 0);
const show = id => { document.querySelectorAll('.scr').forEach(s => s.hidden = s.id !== id); G.scr = id; }, toast = (t, s = 4) => { $('#toast').textContent = t; $('#toast').hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => $('#toast').hidden = true, s * 1000); };
const G = { scr: 'cover', body: [], T: 0, wait: [], token: 0, paused: false };

/* ---------- 聲音 ---------- */
let AC = null; const audio = () => { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume(); } catch { } };
function tone(f, d = .15, v = .2, ty = 'triangle', at = 0, f2) { if (!AC) return; const t = AC.currentTime + at, o = AC.createOscillator(), g = AC.createGain(); o.type = ty; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d); }
const SND = { rep: () => tone(520, .12, .25, 'triangle', 0, 780), nice: () => { tone(784, .14, .2); tone(1175, .22, .2, 'triangle', .08); }, bad: () => tone(300, .2, .2, 'sine', 0, 220), beep: () => tone(660, .12, .22, 'square'), go: () => tone(990, .4, .22, 'square'), pick: () => { tone(620, .1, .2); tone(930, .16, .2, 'triangle', .07); }, win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .35, .2, 'triangle', i * .11)) };
/* 輕快節拍：訓練時才播，說話時自動變細聲 */
const beat = { n: 0, at: 0, on: false, step() { if (!AC || !DB.music || !this.on || G.paused) { this.at = 0; return; } const now = AC.currentTime, q = 60 / 100 / 2; if (!this.at || this.at < now - 1) this.at = now + .05; const v = now < G.talk ? .35 : 1; while (this.at < now + .15) { const i = this.n++ % 16, a = this.at - now; if (i % 4 === 0) tone(110, .16, .2 * v, 'sine', a, 48); if (i % 4 === 2) tone(1900, .03, .035 * v, 'square', a); if ([0, 3, 6, 10, 12].includes(i)) tone([131, 131, 156, 175][Math.floor(this.n / 16) % 4], .2, .07 * v, 'triangle', a); this.at += q; } } };
G.talk = 0;
/* p：2 立即打斷，1 排隊，0 正在說話就不說 */
function speak(t, p = 1) { if (!G.paused) Voice.say(t, p); }
const hush = () => Voice.stop();
function say(t, p = 1, sec) { const s = $('#say'); s.textContent = t[0]; s.hidden = t[0] === $('#cue').textContent; G.sayT = sec || 2.2 + t[0].length * .13; speak(t, p); }
const cue = (t, k = '') => { const c = $('#cue'); if (c.textContent !== t || c.className !== k) { c.textContent = t; c.className = k; } };

/* ---------- 教練說話 ---------- */
const NAMES = ['阿晴', '力伯'], LN = {
  hi: [[['我是阿晴。今天做得好看，比做得多重要', '我係阿晴。今日做得靚，緊要過做得多'], ['準備好了嗎？我們一起來', '準備好未？我哋一齊嚟']], [['我是力伯，今年七十二歲。膝蓋比你的手機舊，一樣開得着', '我係力伯，今年七十二歲。膝頭舊過你部手機，一樣開得着'], ['慢慢來，我這把年紀也不趕時間', '慢慢嚟，我呢把年紀都唔趕時間']]],
  nice: [[['漂亮！', '靚！'], ['很好！', '好好！'], ['就是這樣！', '就係敢！']], [['好樣的！', '好嘢！'], ['比我年輕時還好！', '好過我後生嗰陣！'], ['很穩！', '好穩陣！']]],
  last: [['最後三下！', '最後三下！'], ['還有三下，你可以的', '仲有三下，你得嘅']], fix: [['對，改好了！', '啱喇，改好咗！'], ['這下好多了！', '呢下好好多！']],
  fin: [[['這組完成，做得好！', '呢組搞掂，做得好！'], ['完成！喝口水', '搞掂！飲啖水']], [['完成！晚飯可以多吃一口', '搞掂！今晚可以食多啖飯'], ['收工一組！我也出了點汗', '收工一組！我都出咗啲汗']]]
}, any = a => a[Math.floor(Math.random() * a.length)], coachL = k => any(LN[k][U().coach]);

/* ---------- 時間：所有等待都跟遊戲時鐘走，暫停和離開時一起停 ---------- */
const until = (f, max = 1e9) => { const k = G.token; let t = 0; return new Promise((ok, no) => G.wait.push(dt => { if (k !== G.token) { no('stop'); return true; } t += dt; if (f && f(dt, t)) { ok(true); return true; } if (t >= max) { ok(false); return true; } return false; })); }, sleep = s => until(null, s);
/* 示範和倒數時可以隨時跳過 */
const nap = s => until((dt, t) => G.sk || t >= s && !(s > 1 && t < s + 4 && Voice.busy())).then(() => { if (G.sk) throw 'skip'; });
const skipNow = () => { if (G.scr === 'work' && G.skOn) G.sk = 1; };

/* ---------- 教練的動作 ---------- */
const A = { m: null, mode: 'idle', c: 0, side: 0, s: 0, seated: false, load: '0', n: 0, slow: 0 };
function setMove(m, load = '0', seated = false) { A.m = m; A.load = load; A.seated = seated && (m.seat || m.id === 'march'); A.c = 0; A.side = 0; A.s = 0; A.n = 0; const [k, n] = KG(load); G.H.setLoad(k, n); G.H.glow(m.mus); G.st.prop(m, A.seated); G.st.tyaw = m.view; }
const curve = q => q < .36 ? ease(q / .36) : q < .46 ? 1 : q < .9 ? 1 - ease((q - .46) / .44) : 0, tempo = m => (m.tempo || 3) * (U().age === 's' ? 1.15 : 1) + (A.slow ? 1.4 : 0);
function coachStep(dt) {
  const m = A.m; if (!m) return; if (A.mode === 'idle') A.s = Math.max(0, A.s - dt * 1.5); else if (m.kind === 'hold') A.s = Math.min(1, A.s + dt * .9);
  else { const T0 = tempo(m); let hold = false; if (A.mode === 'go' && G.run && A.c >= T0 * .9 && G.run.reps < A.n + 1 && A.late < 1.4) { hold = true; A.late += dt; } if (!hold) A.c += dt; if (A.c >= T0) { A.c -= T0; A.n++; A.late = 0; if (m.kind === 'alt' || m.alt) A.side ^= 1; if (A.mode === 'go' && G.run) A.n = Math.max(A.n, G.run.reps); } A.s = curve(A.c / T0); }
  const p = { ...poseOf(m, A.s, 0, A.side, A.seated, A.load === '0'), g1: m.g1 }; G.H.pose(p, dt); G.H.uG.value = (A.mode === 'idle' ? .5 : .35 + .55 * A.s);
}
/* 用教練自己的示範校準：起點和終點的讀數 */
function calib(m, load, seated) { const R = [0, 1].map(side => [0, 1].map(s => { const J = G.H.pose({ ...poseOf(m, s, 0, side, seated, load === '0'), g1: m.g1 }, 0), lm = toLM(J), F = feat(lm.map(p => ({ x: p.x, y: -p.y, z: -p.z })), LMAP.map(k => ({ x: J[k].x, y: -J[k].y })), 1.305); return [m.q(F, side), F.leanS]; })); return { q: R.map(r => [r[0][0], r[1][0]]), lean0: R[0][0][1] }; }

/* ---------- 數次數和看姿勢 ---------- */
class Run {
  constructor(it, o = {}) { const m = this.m = MV[it.id], u = U(); this.it = it; this.cal = calib(m, it.load, it.seated && (m.seat || m.id === 'march')); this.alt = m.kind === 'alt'; this.reps = 0; this.nice = 0; this.streak = 0; this.best = 0; this.t = 0; this.idle = 0; this.held = 0; this.sd = [0, 1].map(() => ({ up: false, pk: 0, t: 0, base: 0, rest: 0, arm: true })); this.hi = { k: .7, a: .74, m: .66, s: .56 }[u.age] - (u.pain.length ? .06 : 0); this.hi *= m.hi || 1; const ro = (u.rom || {})[it.id]; if (ro) this.hi = Math.min(this.hi, ro); this.buf = []; this.bt = 0; this.shal = []; this.bad = []; this.ft = {}; this.faults = {}; this.flag = null; this.s = 0; this.ev = []; this.pks = []; this.n0 = 0; }
  val(F, i) { const [a, b] = this.cal.q[i], d = this.sd[i], v = this.m.q(F, i); if (this.m.rel) { if (d.r0 === undefined) d.r0 = v; return clamp((v - d.r0) / (b - a) * (this.m.gain || 1) - d.base, -.5, 1.5); } return clamp((v - a) / (b - a) - d.base, -.5, 1.5); }
  /* 倒數時先記住站定的讀數，開始後就不會把已經抬起的腳當成站立 */
  calm(F) { if (this.m.rel) for (const i of this.alt ? [0, 1] : [0]) { const d = this.sd[i], v = this.m.q(F, i); d.r0 = d.r0 === undefined ? v : lerp(d.r0, v, .1); } if (F.tors) this.tor0 = this.tor0 === undefined ? F.tors : lerp(this.tor0, F.tors, .1); }
  tick(F, dt) {
    this.t += dt; this.idle += dt; this.ev.length = 0; const m = this.m;
    if (m.kind === 'hold') { this.val(F, 0); if (m.hold(F, this)) this.off = 0; else this.off = (this.off || 0) + dt; const on = this.off < .35 && (this.on || !this.off); if (on) { this.held += dt; this.idle = 0; } this.s = clamp(this.val(F, 0)); this.on = on; return this.ev; }
    /* 站直時的讀數因人而異，開始前和每下之間慢慢修正 */
    if (this.tor0 === undefined) this.tor0 = F.tors; if (this.s < .12) this.tor0 = lerp(this.tor0, F.tors, .08);
    let top = -1; for (const i of this.alt ? [0, 1] : [0]) {
      const d = this.sd[i], s = this.val(F, i); top = Math.max(top, s); if (s < .25) { d.rest += dt; if (!this.alt || Math.abs(s) < .2) d.base = clamp(d.base + s * dt * .8, -.3, .24); if (d.rest > .1) d.t = 0; } else d.t += dt;
      if (s > .3) d.rest = 0; if (d.mn !== undefined) { d.mn = Math.min(d.mn, s); if (s > d.mn + .15) d.mn = undefined; else continue; } d.pk = Math.max(d.pk, s); if (d.pk > .24) this.idle = Math.min(this.idle, 3);
      if (!d.up && s > this.hi) d.up = true;
      if (s < Math.max(.25, d.pk * .34) && d.pk > .24) { if (d.up) this.rep(d); else if (d.pk > .28) this.shallow(d); d.up = false; d.pk = 0; d.mn = s; }
    }
    this.s = clamp(top);
    this.bad = []; for (const c of m.chk || []) { const on = c.t(F, this.s, this); this.ft[c.id] = clamp((this.ft[c.id] || 0) + (on ? dt : -dt * 1.5), 0, .5); if (this.ft[c.id] > .2) { this.bad.push(...c.pts); if (!this.flag) { this.flag = c; this.faults[c.id] = (this.faults[c.id] || 0) + 1; this.ev.push({ k: 'fault', c }); } } }
    return this.ev;
  }
  rep(d) { this.reps++; this.idle = 0; this.pks.push(d.pk); const fast = d.t < tempo(this.m) * (this.alt ? .28 : .36); if (fast && !this.flag) { this.fastN = (this.fastN || 0) + 1; } const good = !this.flag && !(fast && this.fastN > 1); this.row = this.flag ? (this.row || 0) + 1 : 0; if (good) { this.nice++; this.streak++; this.best = Math.max(this.best, this.streak); } else this.streak = 0; this.ev.push({ k: 'rep', w: this.flag, pk: d.pk, good, fixed: good && this.was, fast: fast && this.fastN > 1 }); this.was = !!this.flag; this.flag = null; this.shal = []; }
  /* 記下每一下的骨架（只有關節位置，沒有影像），休息時重播 */
  cap(lm, dt) {
    this.bt += dt; if (this.bt > .06) { this.bt = 0; this.buf.push({ l: lm.map(p => [p.x, p.y, p.v]), bad: this.bad.slice() }); if (this.buf.length > 110) this.buf.shift(); }
    for (const e of this.ev) { if (e.k === 'rep') { this.t1 = this.t; if (this.t0 === undefined) this.t0 = this.t; const o = { f: this.buf, c: e.w, pk: e.pk }; if (e.w) this.worst = this.worst || o; else if (e.good && (!this.top || e.pk > this.top.pk)) this.top = o; } if (e.k === 'rep' || e.k === 'shallow' || e.k === 'adapt') this.buf = this.buf.slice(-2); }
  }
  shallow(d) { if (this.flag) { this.flag = null; this.was = true; this.streak = 0; return; } this.shal.push(d.pk); this.streak = 0; if (this.shal.length >= 2) { this.hi = clamp(Math.min(...this.shal) * .93, Math.min(.26, this.hi), this.hi); if (!Cam.sim) (U().rom = U().rom || {})[this.it.id] = this.hi; this.shal = []; this.ev.push({ k: 'adapt' }); } else this.ev.push({ k: 'shallow' }); }
}

/* ---------- 選擇：舉左手、舉右手，或者按畫面 ---------- */
function choose(opts, sec, def, box) {
  const w = el('div', '', 'pick'), bs = opts.map((o, i) => { const b = el('button', o.h, o.c || ''); b.onclick = () => got = i; w.append(b); return b; }); box.append(w); let got = -1; const hold = [0, 0], last = opts.length - 1, ok = [false, false]; if (Cam.sim && !G.follow) { const pick = def === 0 || Math.random() < .5 ? 0 : 1; setTimeout(() => { if (Cam.sim) Cam.sim.up = pick; }, 1500 / FAST); }
  return until((dt) => { for (const i of [0, 1]) { const up = !G.follow && handUp(i) && !handUp(1 - i); if (!handUp(i)) ok[i] = true; hold[i] = up && ok[i] ? hold[i] + dt : Math.max(0, hold[i] - dt * 2); bs[i ? last : 0].style.setProperty('--p', clamp(hold[i] / 1)); if (hold[i] > 1) got = i ? last : 0; } return got >= 0; }, sec).then(() => { if (Cam.sim) Cam.sim.up = -1; const g = got < 0 ? def : got; if (got >= 0) SND.pick(); bs.forEach((b, i) => { b.disabled = true; b.style.setProperty('--p', 0); if (i === g) b.classList.add('yes'); }); return g; });
}
const over = (h, c = '') => { const o = $('#over'); o.className = c; o.innerHTML = h || ''; o.hidden = h == null; return o; };

/* ---------- 站位 ---------- */
async function place() {
  const o = over('<div class="box"><h2></h2></div>', 'see full'); G.bare = false; let ok = 0, last = '', lt = 0; $('#cnt').dataset.on = $('#gauge').dataset.on = 0; cue('');
  if (G.follow) return; setMove(MV.march); A.mode = 'idle';
  await until(dt => { const l = Cam.lm; let t; if (!Cam.seen) t = ['站到鏡頭前面', '企喺鏡頭前面']; else if (l[27].v < .45 || l[28].v < .45 || Math.max(l[27].y, l[28].y) > .985) t = ['退後一點，要看到雙腳', '退後少少，要見到對腳']; else if (l[0].y < .04) t = ['鏡頭向上一點，或者退後', '鏡頭向上少少，或者退後']; else if (l[27].y - l[0].y < .42) t = ['走近一點', '行近少少']; else t = ['很好，站着不動', '好，企定唔好郁']; const good = t[0][0] === '很'; ok = good ? ok + dt : 0; lt += dt; if (t[0] !== last && (lt > 1 || !last)) { last = t[0]; lt = 0; o.querySelector('h2').textContent = t[0]; speak(t, 2); } return ok > 1.6; });
  if (!DB.sized) { for (let i = 0; i < 3; i++) { o.innerHTML = '<div class="box"><h2>這些字看得清楚嗎？</h2></div>'; speak(['這些字看得清楚嗎？看不清楚，舉左手放大', '呢啲字睇唔睇到？睇唔清楚，舉左手放大'], 2); const g = await choose([{ h: '放大字<small>舉左手</small>' }, { h: '看得清楚<small>舉右手</small>' }], 12, 1, o.firstChild); if (g === 0 && DB.z < 2) { setZ(DB.z + 1); await sleep(.6); } else break; } DB.sized = 1; save(); }
}

/* ---------- 一個動作 ---------- */
async function doStep(st, i, all) {
  G.sk = 0; G.skOn = 1; G.both = 0; $('#bK').hidden = false; $('#bK small').hidden = !!G.follow; const m = MV[st.id], u = U(), timed = st.type === 'timed', hold = m.kind === 'hold', [kg, two] = KG(st.load), first = !G.met[st.id]; G.met[st.id] = 1; over(null); $('#cnt').dataset.on = $('#gauge').dataset.on = 0; $('#combo').hidden = true;
  setMove(m, st.load, st.seated); A.slow = st.slow; A.mode = 'demo'; $('#nm').textContent = m.n[0]; $('#ld').textContent = kg ? loadTxt(st.load) : ''; dots(i, all); G.st.yaw = m.view + .9;
  if (Cam.sim) { Cam.sim.set(m, { kg, two, seated: st.seated && (m.seat || m.id === 'march') }); Cam.sim.go = false; Cam.sim.up = -1; }
  /* 示範：第一次詳細講，之後只提一句 */
  if (first) {
    cue(m.why[0]); say([`${m.n[0]}。${m.why[0]}`, `${m.n[1]}。${m.why[1]}`], 2); await nap(timed ? 2.5 : 3.6);
    if (m.chair && !st.seated) { cue('椅子貼着牆放，不要用有輪的椅子'); say(['椅子靠牆放穩，不要用有輪子的', '張凳貼住牆放穩，唔好用有轆嘅']); await nap(3.4); }
    if (m.rail) { const t = m.rail === 2 ? ['站到椅子旁邊，一隻手扶椅背', '企喺張凳隔籬，一隻手扶住凳背'] : ['站到椅背後面，手扶椅背', '企喺凳背後面，手扶住凳背']; cue(t[0]); say(t); await nap(2.8); }
    if (kg && !timed) { cue(`拿起 ${loadTxt(st.load)}`); say([`拿起${kg}公斤啞鈴，${two === 1 ? '一個' : '兩個'}`, `拎起${kg}公斤啞鈴，${two === 1 ? '一個' : '兩個'}`]); await nap(3); }
    if (m.turn && !G.follow) { cue('身體向側面轉一點，我看得更清楚'); say(['身體斜斜地站，我看得更清楚', '個身斜斜企，我睇得清楚啲']); await nap(2.6); }
    for (const c of timed ? m.cue.slice(0, 1) : m.cue) { cue(c[0]); say(c); await nap(2.8); }
  } else { cue(kg ? `拿起 ${loadTxt(st.load)}` : m.cue[0][0]); say([`${m.n[0]}${kg ? `，${kg}公斤` : ''}`, `${m.n[1]}${kg ? `，${kg}公斤` : ''}`], 2); await nap(2.4); }
  const run = G.run = new Run(st); A.c = 0; A.n = 0; A.late = 0; A.side = 0; setMove(m, st.load, st.seated); G.H.pose({ ...poseOf(m, 0, 0, 0, A.seated, st.load === '0'), g1: m.g1 }, 0);
  /* 倒數 */
  A.mode = 'idle'; for (const n of [3, 2, 1]) { cue(String(n)); SND.beep(); if (n === 3) speak(['', '三，二，一，開始'], 2); await nap(.8); } SND.go();
  const goal = st.reps || 0; $('#cnt').dataset.on = 1; $('#gauge').dataset.on = timed || hold || G.follow ? 0 : 1; const show = () => { $('#cnt b').textContent = timed || hold ? Math.max(0, Math.ceil(st.sec - (hold ? run.held : run.t))) : run.reps; $('#cnt span').textContent = timed || hold ? '秒' : '/' + goal; }; show(); cue(m.cue[0][0]);
  A.mode = 'go'; G.live = true; if (Cam.sim) { Cam.sim.go = true; Cam.sim.rate = 1 / (u.age === 's' ? 1.15 : 1); Cam.sim.rom = timed ? 1 : .97; Cam.sim.pick = G.follow ? null : s => { const c = m.chk || []; s.fault = !timed && c.length && (s.n === 2 || s.n === 3) && st.set === 1 ? c[0] : !timed && m.deep && s.n === 5 && st.set === 1 ? 'shallow' : c[1] && s.n === 6 && st.set === 1 ? c[1] : null; }; }
  let cueT = 0, low = 0, nag = 0, half = 0, lost = 0, breath = 0, foot = 0, eased = 0; const setCue = (t, k, sec) => { cue(t, k); cueT = sec; };
  $('#bK small').hidden = true; G.both = -1; await until(dt => {
    if (G.sk) return true;
    if (!Cam.seen) { lost += dt; run.t += 0; if (lost > 1.4 && !G.lost) { G.lost = true; A.mode = 'idle'; over('<h2>看不見你</h2><p>回到鏡頭前面就會繼續</p>'); say(['我等你回來', '我等你返嚟'], 2); } return false; }
    if (G.lost) { G.lost = false; over(null); A.mode = 'go'; } lost = 0; cueT -= dt; const F = Cam.F, ev = run.tick(F, dt); if (!timed && !hold && !G.follow) run.cap(Cam.lm, dt);
    /* 倒下或者突然坐低：先問安 */
    const l = Cam.lm, tall = Math.max(l[27].y, l[28].y) - l[0].y; G.tall = Math.max((G.tall || 0) * (1 - dt * .01), tall); low = tall < G.tall * .38 ? low + dt : 0; if (low > 2.5 && !Cam.sim) { low = 0; setTimeout(() => pause('fall')); }
    for (const e of ev) {
      if (e.k === 'fault' && !timed) { setCue(e.c.say[0], 'bad', 3.6); SND.bad(); say(e.c.say, 2); G.fix = true; }
      if (e.k === 'shallow' && !timed) { setCue((m.deep || ['動作再大一點'])[0], 'bad', 3); SND.bad(); speak(m.deep || ['動作再大一點', '動作大啲'], 2); }
      if (e.k === 'adapt' && !timed) { setCue('這個幅度適合你，照這樣做', 'ok', 3.4); say(['這個幅度適合你，照這樣做', '呢個幅度啱你，照敢做'], 2); }
      if (e.k === 'rep') {
        const c = $('#cnt'); c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); e.good && !G.follow ? SND.nice() : SND.rep(); const left = goal - run.reps;
        if (!timed) { G.kg += repKg(st.id, st.load); G.reps++; if (e.good) G.nice++; if (e.fast) { setCue('慢一點，放下時數兩秒', 'bad', 3); speak(['慢一點', '慢啲'], 2); } else if (e.fixed && !G.follow) { const t = any(LN.fix); setCue(t[0], 'ok', 2.4); say(t, 2); } else if (left === 3 && goal > 6) { const t = any(LN.last); setCue(t[0], 'ok', 2.4); speak(t, 2); } else if (left > 0 && (m.kind !== 'alt' || run.reps % 5 === 0 || left < 3)) speak([num(run.reps), num(run.reps)], 0);
          if (run.streak >= 5 && !G.follow) { $('#combo').hidden = false; $('#combo').innerHTML = `連續 ${run.streak} 下漂亮`; if (run.streak === 5) say(coachL('nice'), 1); } else $('#combo').hidden = true; }
      }
    }
    if (cueT <= 0) { const k = Math.floor(run.t / 7) % m.cue.length; cue(m.cue[k][0]); }
    if (hold) { if (run.on && cueT <= 0) cue('很好，保持', 'ok'); if (!run.on && run.t > 2 && cueT <= 0) { setCue(m.id === 'balance' ? '提起一隻腳' : m.cue[0][0], 'bad', 2); if (run.t - nag > 5) { nag = run.t; speak(m.cue[0], 1); } } if (!half && run.held > st.sec / 2) { half = 1; if (m.id === 'balance') { const t = ['換另一隻腳', '轉另一隻腳']; setCue(t[0], 'ok', 3); say(t, 2); } } show(); return run.held >= st.sec || run.t > st.sec * 2.2; }
    if (timed) { show(); return run.t >= st.sec; }
    /* 看不到腳就提醒；一直數不到就自動放寬 */
    foot = l[27].v < .4 || l[28].v < .4 ? foot + dt : 0; if (foot > 3 && m.big && cueT <= 0 && !st.seated) { foot = -6; setCue('退後一點，要看到雙腳', 'bad', 3); speak(['退後一點，要看到雙腳', '退後少少，要見到對腳'], 2); }
    if (!run.reps && !eased && run.t > 12) { eased = 1; run.hi *= .65; }
    show(); if (run.idle > 9 && run.idle - dt <= 9) { say(run.reps ? ['休息一下可以，再來', '休息一陣都得，再嚟'] : ['跟着我做，開始', '跟住我做，開始'], 2); }
    if (run.row >= 4 && run.reps >= 5) { st.broke = 1; return true; } if (!breath && run.reps === 4 && cueT <= 0 && !timed) { breath = 1; setCue('用力時呼氣，不要憋氣', '', 3); say(['用力時呼氣，不要憋氣', '用力嗰陣呼氣，唔好忍氣'], 1); } return run.reps >= goal || run.idle > 24;
  });
  if (G.sk) throw 'skip';
  G.skOn = 0; $('#bK').hidden = true; G.live = false; if (Cam.sim) Cam.sim.go = false; A.mode = 'idle'; $('#combo').hidden = true; $('#gauge').dataset.on = 0; st.done = hold ? Math.round(run.held) : run.reps;
  if (!timed) { G.log.push({ id: st.id, load: st.load, done: st.done, nice: run.nice, hold, best: run.best, f: run.faults }); st.run = run; G.sets++; const t = st.broke ? ['姿勢開始散了，這組先停，做得對比做得多重要', '姿勢開始散喇，呢組停先，做得啱緊要過做得多'] : st.done >= goal || hold ? coachL('fin') : [`做到${num(st.done)}下也算數`, `做到${num(st.done)}下都計數`]; cue(t[0], 'ok'); say(t, 2); SND.win(); await sleep(1.8); } G.run = null;
}

/* ---------- 教練點評：重播剛才最值得看的一下，附上數字和上次比較 ---------- */
async function review(st) {
  const run = st.run, R = run.worst || run.top, c = R.c, m = MV[st.id], old = (G.prev || {})[st.id], sec = run.reps > 1 ? (run.t1 - run.t0) / (run.reps - 1) : 0, kg = l => { const [k, n] = KG(l); return k * n; };
  const cmp = !old ? '' : kg(st.load) > kg(old.load) ? '比上次重了' : kg(st.load) === kg(old.load) && st.done > old.done ? `比上次多 ${st.done - old.done} 下` : '', t = c ? c.say : ['幅度夠，速度穩，保持這樣', '幅度夠，速度穩，保持住'];
  const o = over(`<h2>${c ? '這一下可以更好' : '這一下最漂亮'}</h2><canvas class="rp"></canvas><p class="rs">${st.done} 下，漂亮 ${run.nice} 下${sec ? `<br>每下 ${sec.toFixed(1)} 秒` : ''}${cmp ? `，${cmp}` : ''}</p>`); cue(t[0], c ? 'bad' : 'ok'); speak(c ? [`看看這一下。${c.say[0]}`, `睇吓呢一下。${c.say[1]}`] : [`這一下最漂亮。${cmp || t[0]}`, `呢一下最靚。${cmp || t[1]}`], 2);
  const cv = o.querySelector('canvas'), pts = R.f.flatMap(f => DOTS.map(i => f.l[i])).filter(p => p[2] > .35), A = Cam.vw / Cam.vh, X = pts.map(p => p[0] * A), Y = pts.map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y) - .13 * (Math.max(...Y) - Math.min(...Y)) - .02, y1 = Math.max(...Y);
  let q = 0; await until(dt => { const now = R.f[Math.floor(q) % R.f.length]; q += dt * (c && now.bad.length ? 9 : 17); const f = R.f[Math.floor(q) % R.f.length], pr = Math.min(devicePixelRatio || 1, 2), w = cv.width = cv.clientWidth * pr, h = cv.height = cv.clientHeight * pr, k = Math.min(w / (x1 - x0 + .16), h / (y1 - y0 + .05)), g = cv.getContext('2d'), px = i => [(f.l[i][0] * A - (x0 + x1) / 2) * k + w / 2, (f.l[i][1] - (y0 + y1) / 2) * k + h / 2], u = h * .026; g.lineCap = 'round';
    for (const [a, b] of BONES) if (f.l[a][2] > .35 && f.l[b][2] > .35) { const e = c && f.bad.includes(a) && f.bad.includes(b); g.strokeStyle = e ? '#ffc62b' : c ? '#fff0d2' : '#6ff2dc'; g.lineWidth = u * (e ? 1.5 : 1.1); g.beginPath(); g.moveTo(...px(a)); g.lineTo(...px(b)); g.stroke(); }
    for (const i of [0, ...DOTS]) if (f.l[i][2] > .35) { const e = c && f.bad.includes(i); g.fillStyle = e ? '#ffc62b' : '#fff0d2'; g.beginPath(); g.arc(...px(i), i ? u * (e ? 1.7 : .9) : u * 2.6, 0, 7); g.fill(); } return false; }, 5.5);
}

/* ---------- 休息：先問感覺，再看點評，最後預告下一個動作 ---------- */
async function rest(st, nextOf, all, i) {
  const u = U(), end = G.T + st.rest, left = () => Math.max(0, end - G.T); $('#cnt').dataset.on = 0; $('#ld').textContent = ''; $('#nm').textContent = '休息'; beat.on = false;
  if (MV[st.id].kind !== 'hold') {
    const o = over('<h2>感覺怎樣？</h2><p>放下啞鈴，舉手選擇</p>'); cue('舉左手或者右手'); speak(['放下啞鈴。太吃力舉左手，很輕鬆舉右手', '放低啞鈴。太攰舉左手，好輕鬆舉右手'], 2);
    const g = await choose([{ h: '太吃力<small>舉左手</small>' }, { h: '剛剛好<small>不用動</small>', c: 'mid' }, { h: '很輕鬆<small>舉右手</small>' }], 9, 1, o), msg = adapt(u, st, st.broke ? -1 : g - 1, st.done); save();
    if (msg) { cue(msg[0], 'ok'); say(msg, 2); for (const x of all.slice(i + 1)) if (x.id === st.id && x.type === 'set') { const s = u.mv[st.id]; x.i = s.i; x.reps = fin(x.id, s.reps); x.slow = s.slow; x.load = x.lad[s.i]; } await sleep(1.6); } else await sleep(.5);
  }
  if (left() > 9 && st.run && (st.run.worst || st.run.top)) await review(st);
  for (let next, turn = 0; (next = nextOf(i)); turn++) {
  const n = MV[next.id], chg = next.load !== st.load, [nk, n2] = KG(next.load); setMove(n, next.load, next.seated); A.slow = next.slow; A.mode = 'demo'; const o = over(`<h2><small>下一個</small>${n.n[0]}</h2>${nk && chg ? `<p>換成 ${loadTxt(next.load)}</p>` : nk ? `<p>${loadTxt(next.load)}</p>` : '<p>不用啞鈴</p>'}<div class="clock">${Math.ceil(Math.max(left(), turn ? 8 : 6))}</div><div class="row"></div>`); cue('慢慢呼吸，喝口水');
  speak([`下一個，${n.n[0]}${nk && chg ? `，換${nk}公斤，${n2 === 1 ? '一個' : '兩個'}` : ''}`, `下一個，${n.n[1]}${nk && chg ? `，轉${nk}公斤，${n2 === 1 ? '一個' : '兩個'}` : ''}`], 1);
  let ext = 0, lastS = 99; const c = o.querySelector('.clock'), t1 = Math.max(left(), turn ? 8 : 6); let t0 = 0, h = [0, 0], tap = -1; const pk = el('div', '', 'pick'); let bt = 0, gone = false; ['多休息<small>舉左手</small>', `跳過<small>${G.follow ? '這個動作' : '舉起雙手'}</small>`, '開始<small>舉右手</small>'].forEach((x, k) => { const b = el('button', x, k === 1 ? 'mid' : ''); b.onclick = () => { if (k === 1) gone = true; else tap = k ? 1 : 0; }; pk.append(b); }); o.lastChild.replaceWith(pk);
  await until(dt => { t0 += dt; const r = Math.ceil(t1 + ext - t0); c.textContent = Math.max(0, r); if (r !== lastS && r <= 3 && r > 0) SND.beep(); lastS = r; if (!G.follow && !Cam.sim) for (const k of [0, 1]) { h[k] = handUp(k) && !handUp(1 - k) ? h[k] + dt : 0; pk.children[k * 2].style.setProperty('--p', clamp(h[k])); if (h[k] > 1) { tap = k; h[k] = -2; } } if (!G.follow && !Cam.sim) { bt = handUp(0) && handUp(1) ? bt + dt : 0; pk.children[1].style.setProperty('--p', clamp(bt / 1.2)); if (bt > 1.2) gone = true; } if (gone) return true; if (tap === 0) { ext += 15; tap = -1; SND.pick(); } return tap === 1 || r <= 0; }); over(null); if (!gone) return; SND.pick(); G.skip.add(next.id); speak(['跳過這個動作', '跳過呢個動作'], 2);
  }
}
const dots = (i, all) => { $('#dots').innerHTML = all.length > 16 ? '' : all.map((_, k) => `<i class="${k < i ? 'on' : k === i ? 'now' : ''}"></i>`).join(''); };

async function session() {
  const u = U(), P = (G.custom = G.nextCustom || null) || build(u, u.n, u.course), S = P.steps; G.token++; G.wait.length = 0; Object.assign(G, { kg: 0, reps: 0, nice: 0, sets: 0, prev: { ...(u.last || {}) }, log: [], met: {}, skip: new Set(G.custom ? [] : G.pre || []), t0: G.T, paused: false, lost: false, tall: 0 }); show('work'); $('#work').classList.toggle('solo', !!G.follow); $('#simtag').hidden = !(Cam.sim && !G.follow); $('#nm').textContent = '準備'; $('#ld').textContent = ''; $('#say').hidden = true; dots(0, S);
  try { G.lock = await navigator.wakeLock.request('screen'); } catch { }
  try {
    setMove(MV.march); A.mode = 'idle'; Voice.onDead = () => toast(DEADMSG, 9); say(coachL('hi'), 2); await place(); over(null);
    const nextOf = i => S.find((s, k) => k > i && !G.skip.has(s.id));
    for (let i = 0; i < S.length; i++) {
      if (G.skip.has(S[i].id)) continue; beat.on = true;
      try { await doStep(S[i], i, S); } catch (e) { if (e !== 'skip') throw e; /* 跳過：這個動作今天餘下的組也不做 */ if (G.run && G.run.reps && S[i].type === 'set') { G.log.push({ id: S[i].id, load: S[i].load, done: G.run.reps, nice: G.run.nice, best: G.run.best, f: G.run.faults }); G.sets++; } G.skip.add(S[i].id); G.run = null; G.live = false; G.lost = false; G.skOn = 0; $('#bK').hidden = true; A.mode = 'idle'; if (Cam.sim) Cam.sim.go = false; over(null); cue(`跳過${MV[S[i].id].n[0]}`); speak(['跳過這個動作', '跳過呢個動作'], 2); await sleep(1.4); continue; }
      const nx = nextOf(i); if (S[i].rest && nx) await rest(S[i], nextOf, S, i); else if (nx) await sleep(.6);
    }
    beat.on = false; finish(P);
  } catch (e) { beat.on = false; if (e !== 'stop') { console.error(e); toast('出現問題，請重新開始'); leave(); } }
}
function leave() { G.token++; hush(); beat.on = false; G.paused = false; $('#modal').hidden = true; Cam.stop(); Cam.sim = null; try { G.lock && G.lock.release(); } catch { } home(); }

/* ---------- 完成 ---------- */
const equal = kg => { const i = [...ITEMS].reverse().find(x => x.kg <= kg) || ITEMS[0]; return [i, Math.max(1, Math.floor(kg / i.kg))]; };
const stamps = (u, n) => { const W = u.course || 0; let h = ''; for (let w = 0; w < W; w++) { let s = ''; for (let d = 0; d < u.days; d++) { const k = w * u.days + d; s += `<i class="${k < n ? 'on' : k === n ? 'now' : ''}">${k + 1}</i>`; } h += `<div class="wk"><span>第 ${w + 1} 週${w === 0 ? '<br>學姿勢' : w === W - 1 ? '<br>驗成果' : ''}</span><div class="st">${s}</div></div>`; } return h; };
function finish(P) {
  const u = U(), demo = !!Cam.sim && !G.follow, kg = Math.round(G.kg), [it, n] = equal(kg), pct = G.reps ? Math.round(G.nice / G.reps * 100) : 0, mins = Math.max(1, Math.round((G.T - G.t0) / 60)); if (!demo) { u.last = u.last || {}; G.log.forEach(l => { if (!l.hold) u.last[l.id] = { load: l.load, done: l.done }; }); u.total += kg; u.hist.push({ d: new Date().toLocaleDateString('sv'), h: new Date().toTimeString().slice(0, 5), log: sumLog(), kg, reps: G.reps, nice: G.follow ? null : pct, min: mins }); u.hist = u.hist.slice(-200); if (u.course && !P.custom) u.n++; } const nx = ITEMS.find(x => x.kg > u.total), fin = u.course && !P.custom && u.n >= u.course * u.days;
  const fs = {}; G.log.forEach(l => Object.entries(l.f).forEach(([k, v]) => fs[k] = (fs[k] || 0) + v)); const top = Object.entries(fs).sort((a, b) => b[1] - a[1])[0], tip = top && Object.values(C).find(c => c.id === top[0]) || (top && top[0] === 'lean' ? C.lean(0) : null), best = Math.max(0, ...G.log.map(l => l.best));
  $('#done').innerHTML = `<div class="in"><div class="lift"><img src="${THUMB[it.id]}" alt="${it.n[0]}"></div><div><h2>今天你舉起了</h2><div class="kg">${kg.toLocaleString()}<small>公斤</small></div><h2>等於${it.n[0]}${n > 1 ? `，舉 ${n} 次` : ''}</h2>
  <ul><li>${mins} 分鐘，完成 ${G.sets} 組，共 ${G.reps} 下</li>${G.follow ? '' : `<li>姿勢漂亮的有 ${pct}%，最長連續 ${best} 下</li>`}${tip ? `<li>下次留意：${tip.say[0]}</li>` : ''}${demo ? '<li>這是模擬學員的成績，不會計入你的紀錄</li>' : nx ? `<li>累積 ${u.total.toLocaleString()} 公斤，下一個目標是${nx.n[0]}</li>` : ''}</ul>
  ${u.course && !P.custom ? `<div class="weeks"><h3>${fin ? '課程完成，恭喜！' : '課程印章'}</h3>${stamps(u, u.n)}</div>` : ''}</div></div>${recap(u)}<div class="bar"><button class="big" id="dH">完成</button></div>`; $('#done').scrollTop = 0;
  if (fin) { u.n = 0; Object.values(u.mv).forEach(s => s.slow = 0); } save(); show('done'); SND.win(); speak([`今天練完了，你舉起的重量，等於${it.n[0]}。休息一天，再來`, `今日你一共舉起咗${kg}公斤，等於${it.n[1]}。休息一日，再嚟過`], 2); $('#dH').onclick = leave; Cam.stop(); Cam.sim = null;
}

/* ---------- 暫停和彈窗 ---------- */
function modal(h) { $('#sheet').innerHTML = h; $('#modal').hidden = false; $('#sheet').scrollTop = 0; const f = $('#sheet button'); f && f.focus({ preventScroll: true }); }
function pause(why) {
  if (G.scr !== 'work' || G.paused) return; const fall = why === 'fall'; if (fall) speak(['你還好嗎？不舒服就停下來，找人幫忙', '你冇事吖嘛？唔舒服就停低，搵人幫手'], 2); else hush(); G.paused = true;
  modal(`<h2>${fall ? '你還好嗎？' : '暫停'}</h2><p>${fall ? '看見你突然蹲低或者坐下。胸口痛、頭暈或者氣喘得很，請立即停止，找人幫忙，嚴重時打急救電話（香港 999，台灣和日本 119）。' : '胸口痛、頭暈、氣喘得說不出話，就不要再做，找人幫忙。'}</p><div class="chips"><button class="big" id="mC">繼續</button><button class="ghost" id="mS">跳過這個動作</button><button class="ghost" id="mQ">結束訓練</button></div><h3>文字大小</h3><div class="chips" id="mZ"></div><h3>聲音</h3><div class="chips" id="mV"></div>${Cam.list.length > 1 && !Cam.sim ? '<h3>鏡頭</h3><div class="chips" id="mL"></div>' : ''}`);
  chips($('#mZ'), [[0, '大'], [1, '特大'], [2, '超大']], () => DB.z, setZ); voiceChips($('#mV')); if ($('#mL')) chips($('#mL'), Cam.list.map((d, i) => [d.deviceId, esc(d.label || '鏡頭 ' + (i + 1))]), () => Cam.id, id => Cam.start(id).catch(() => toast('用不到這個鏡頭')));
  $('#mC').onclick = () => { $('#modal').hidden = true; G.paused = false; }; $('#mQ').onclick = leave; $('#mS').onclick = () => { $('#modal').hidden = true; G.paused = false; skipNow(); };
}
function chips(box, list, get, set, multi) { const dr = () => { box.innerHTML = ''; for (const [v, t] of list) { const b = el('button', t, 'chip'), on = multi ? get().includes(v) : get() === v; b.setAttribute('aria-pressed', on); b.onclick = () => { set(v); dr(); }; box.append(b); } }; dr(); }
const HELLO = ['', '你好，我哋開始喇'], DEADMSG = '廣東話語音沒有反應。請關閉整個瀏覽器或 Claude app 再打開。畫面文字會照常顯示。';
function voiceChips(box) {
  const u = U(), extra = el('div', '', 'chips vx'), msg = el('p', '', 'note');
  const test = () => { audio(); Voice.retry(); msg.textContent = '準備發聲……'; Voice.onOk = v => { msg.textContent = `正在用：${v.name}`; }; Voice.onDead = () => { msg.textContent = `${DEADMSG}（${Voice.info()}）`; }; Voice.stop(); Voice.say(HELLO, 2); };
  const draw = () => { extra.innerHTML = ''; extra.hidden = u.voice === 'off'; if (extra.hidden) return; const l = Voice.all(), now = Voice.find(); if (!l.length) { msg.textContent = '這部裝置沒有廣東話聲線。請在系統設定下載「中文（香港）」語音，再重新整理。'; extra.append(msg); return; } l.slice(0, 5).forEach((v, i) => { const b = el('button', `廣東話聲 ${i + 1}`, 'chip'); b.setAttribute('aria-pressed', v === now); b.onclick = () => { DB.vn = v.name; save(); draw(); test(); }; extra.append(b); }); const t = el('button', '試聽', 'chip'); t.onclick = test; extra.append(t, msg); };
  chips(box, [['yue', '廣東話'], ['off', '不要語音']], () => u.voice, v => { u.voice = v; save(); draw(); if (v !== 'off') test(); else Voice.stop(); }); box.after(extra); draw(); setTimeout(() => extra.isConnected && !msg.textContent && draw(), 900);
}
/* ---------- 封面、設定、課表 ---------- */
function home() { show('cover'); chips($('#who'), [...DB.users.map((u, i) => [i, esc(u.name)]), [-1, '＋ 加一位']], () => DB.cur, v => { if (v < 0) addUser(); else { DB.cur = v; save(); coverCoach(); vbtn(); $('#go').textContent = U().fresh ? '開始設定' : '今天的訓練'; } }); coverCoach(); $('#go').textContent = U().fresh ? '開始設定' : '今天的訓練'; vbtn(); }
const vbtn = () => { $('#bV').textContent = U().voice === 'off' ? '聲音：關' : '聲音：開'; };
function addUser() { modal('<h2>加一位學員</h2><p>每個人有自己的重量、進度和印章。</p><p style="margin-top:14px"><input type="text" id="nn" maxlength="8" placeholder="名字，例如媽媽" aria-label="名字"></p><div class="chips"><button class="big" id="nO">加入</button><button class="ghost" id="nX">取消</button></div>'); $('#nn').focus(); $('#nX').onclick = () => $('#modal').hidden = true; $('#nO').onclick = () => { const n = $('#nn').value.trim(); if (!n) return $('#nn').focus(); DB.users.push(NEWU(n)); DB.cur = DB.users.length - 1; save(); $('#modal').hidden = true; setup(); }; $('#nn').onkeydown = e => e.key === 'Enter' && $('#nO').click(); }
function setup() {
  const u = U(); show('setup'); $('#setup').innerHTML = `<div class="in"><h2>${esc(u.name === '我' ? '你' : u.name)}想怎樣練？</h2><div class="who2"><label>名字 <input type="text" id="sName" maxlength="8" value="${esc(u.name)}"></label>${DB.users.length > 1 ? '<button class="ghost" id="sDel">刪除這位學員</button>' : ''}</div><div class="grid">${[['age', '年齡'], ['goal', '健身目的'], ['min', '今次的時間'], ['lvl', '難度'], ['seat', '站着還是坐着'], ['pain', '要保護的部位（可以多選）'], ['course', '課程'], ['coach', '教練'], ['voice', '語音'], ['z', '訓練時的文字大小'], ['music', '節拍音樂']].map(([k, t]) => `<div><h3>${t}</h3><div class="chips" id="s_${k}"></div>${k === 'min' ? '<p class="note">包括熱身、休息和收操。</p>' : k === 'course' ? '<p class="note">每週練兩至三天，中間休息一天。</p>' : k === 'z' ? '<p class="note">站到平時的位置看看，看不清楚就加大。</p>' : k === 'age' ? '<p class="note">8–12 歲只用 1 至 2 公斤，要有大人陪同。</p>' : ''}</div>`).join('')}</div></div><div class="bar"><button class="ghost" id="sB">返回</button><button class="big" id="sN">看教練的安排</button></div>`;
  const f = (k, l, multi) => chips($('#s_' + k), l, () => u[k], v => { if (multi) u[k] = u[k].includes(v) ? u[k].filter(x => x !== v) : [...u[k], v]; else { if (u[k] !== v && ['age', 'lvl', 'goal', 'seat'].includes(k)) u.mv = {}; u[k] = v; if (k === 'age' && (v === 's' || v === 'm') && u.fresh) { u.goal = 'func'; u.coach = 1; setZ(Math.max(DB.z, 1)); setup(); } if (k === 'course') u.n = 0; } save(); }, multi);
  f('age', AGES); f('goal', GOALS); f('min', MINS.map(m => [m, m + ' 分鐘'])); f('lvl', LVL.map((l, i) => [i, l])); f('seat', [[0, '站着'], [1, '全程坐椅子']]); f('pain', PAIN, true); f('course', [[0, '只練今天'], [4, '四星期'], [8, '八星期']]); f('coach', [[0, '阿晴，節奏明快'], [1, '力伯，七十二歲']]); voiceChips($('#s_voice')); chips($('#s_z'), [[0, '大'], [1, '特大'], [2, '超大']], () => DB.z, setZ); chips($('#s_music'), [[1, '開'], [0, '關']], () => DB.music, v => { DB.music = v; save(); });
  $('#sName').onchange = e => { const n = e.target.value.trim(); if (n) { u.name = n; save(); } else e.target.value = u.name; };
  if ($('#sDel')) $('#sDel').onclick = () => { modal(`<h2>刪除「${esc(u.name)}」？</h2><p>這位學員的設定、課程印章和訓練紀錄會一起刪除，不能還原。</p><div class="chips"><button class="big" id="dN">保留</button><button class="ghost" id="dY">確定刪除</button></div>`); $('#dN').onclick = () => $('#modal').hidden = true; $('#dY').onclick = () => { DB.users.splice(DB.cur, 1); DB.cur = 0; save(); $('#modal').hidden = true; home(); toast('已刪除'); }; };
  $('#sB').onclick = home; $('#sN').onclick = () => { u.fresh = 0; save(); plan(); };
}
/* 用教練的模型拍下每個動作的示範照 */
const SHOT = {}; function shot(id, coach, seated) { const k = id + coach + seated; if (SHOT[k]) return SHOT[k]; const S = G.ps || (G.ps = new Stage(document.createElement('canvas'), { keep: 1 })); S.size(200, 200, 1); S.r.setClearColor('#dc3d22', 1); const H = G.ph && G.ph[coach] || ((G.ph = G.ph || [])[coach] = new Human(G.body[coach])); G.ph.forEach((h, i) => { h && (h.g.visible = i === coach); }); if (!H.g.parent) S.s.add(H.g); const m = MV[id], st = seated && (m.seat || id === 'march'), it = (START[id] || [0, 0])[1] ? 2 : 0; H.setLoad(it, it ? 2 : 0); H.pose({ ...poseOf(m, .92, 0, 0, st, !it), g1: m.g1 }); S.prop(m, st); S.yaw = S.tyaw = m.view; S.dist = id === 'press' || id === 'lateral' ? 3.6 : 3.1; S.cy = id === 'press' ? 1.05 : .82; S.wide = 1; S.render(); return SHOT[k] = S.cv.toDataURL('image/jpeg', .85); }
function plan(keep) {
  if (!keep) G.pre = new Set(); G.nextCustom = null; const u = U(), P = build(u, u.n, u.course), W = u.course; show('plan'); const g = GOALS.find(x => x[0] === u.goal)[1];
  $('#plan').innerHTML = `<div class="in"><h2>${W ? `第 ${u.n + 1} 課，共 ${W * u.days} 課` : '今天的訓練'}</h2><p class="lead">${g}，約 ${Math.round(P.sec / 60)} 分鐘。${P.steps.filter(s => s.part === '熱身').length ? '先熱身，' : ''}主課做 ${P.mains.length} 個動作，最後伸展。${P.mains.length > 1 ? '兩個動作輪流做，一個練的時候另一個休息，省時間。' : ''}</p>
  <div class="hero"><div>${P.mains.map(m => `<div class="mv${G.pre.has(m.id) ? ' no' : ''}"><img src="${shot(m.id, u.coach, m.seated)}" alt=""><div><b>${MV[m.id].n[0]}</b><span>${MV[m.id].why[0]}</span><button class="sk" data-id="${m.id}">${G.pre.has(m.id) ? '加回來' : '今天跳過'}</button></div><em>${MV[m.id].kind === 'hold' ? '20' : m.reps}<small>${MV[m.id].kind === 'hold' ? '秒' : MV[m.id].kind === 'alt' || MV[m.id].alt ? '下，左右共' : '下'} × ${m.sets} 組<br>${loadTxt(m.load)}</small></em></div>`).join('')}</div>
  <div>${W ? `<div class="weeks"><h3>${W === 4 ? '四' : '八'}星期課程</h3><div class="chips" id="pD"></div>${stamps(u, u.n)}</div>` : ''}<h3 style="margin-top:22px">開始前</h3><p>${P.steps.some(s => MV[s.id].chair || MV[s.id].rail) || u.seat ? '準備一張穩固、沒有輪的椅子，貼着牆放。' : ''}穿鞋，清走地上雜物，放一杯水。鏡頭放到腰的高度，離你約兩米。${u.age === 'k' ? '要有大人在旁邊看着。' : ''}</p>${u.hist.length && u.hist[u.hist.length - 1].d === new Date().toLocaleDateString('sv') ? '<p style="margin-top:8px"><b>今天已經練過一次。肌肉要休息才會變強，明天或後天再練更好。</b></p>' : ''}<p style="margin-top:8px">有心臟病、近期做過手術或跌倒過，先問醫生。胸口痛、頭暈就停。</p></div></div></div>
  <div class="bar"><button class="ghost" id="pB">改設定</button><button class="big" id="pG">開啟鏡頭，開始</button><button class="ghost" id="pM">看示範</button></div>`;
  document.querySelectorAll('#plan .sk').forEach(b => b.onclick = () => { const id = b.dataset.id; if (G.pre.has(id)) G.pre.delete(id); else if (G.pre.size < P.mains.length - 1) G.pre.add(id); else return toast('最少留一個動作'); const y = $('#plan').scrollTop; plan(1); $('#plan').scrollTop = y; });
  if (W) chips($('#pD'), [[2, '每週兩天'], [3, '每週三天']], () => u.days, v => { u.days = v; u.n = Math.min(u.n, W * v - 1); save(); plan(); }); $('#pB').onclick = setup; $('#pG').onclick = () => begin('cam'); $('#pM').onclick = () => begin('sim');
}
async function begin(mode) {
  audio(); G.follow = mode === 'follow'; const u = U(); setCoach(u.coach);
  if (mode === 'cam') {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return noCam(); modal('<h2>正在開啟鏡頭</h2><p id="ld1">請在瀏覽器按「允許」。影像只在這部裝置處理，不會上傳或儲存。</p>');
    try { Cam.sim = null; await Cam.start(); } catch (e) { return noCam(); } try { await Cam.load(p => { const q = $('#ld1'); if (q) q.textContent = `正在載入姿勢模型 ${Math.round(p * 100)}%`; }); } catch (e) { console.warn(e); Cam.stop(); modal('<h2>載入不到姿勢模型</h2><p>請檢查網絡，再試一次。</p><div class="chips"><button class="big" id="x">知道了</button></div>'); $('#x').onclick = () => $('#modal').hidden = true; return; } $('#modal').hidden = true;
  } else { Cam.stop(); Cam.sim = new Sim(G.body[1 - u.coach]); if (G.follow) Cam.sim.blind = true; if (Q.get('detect')) { await Cam.load(() => { }); Cam.sim.detect = true; } if (+Q.get('noise')) Cam.sim.noise = +Q.get('noise'); }
  if (mode !== 'sim') try { await document.documentElement.requestFullscreen(); } catch { } session();
}
function noCam() { Cam.stop(); modal('<h2>這裡用不到鏡頭</h2><p>請檢查鏡頭有沒有接好，並在瀏覽器允許使用鏡頭。如果是在 Claude 手機 app 內開啟，請改用 Chrome、Edge 或 Safari。</p><p style="margin-top:10px">沒有鏡頭也可以跟着教練做，但教練看不到你，次數按節拍計算。</p><div class="chips"><button class="big" id="fA">不用鏡頭跟做</button><button class="ghost" id="fB">看示範</button><button class="ghost" id="fC">返回</button></div>'); const c = f => () => { $('#modal').hidden = true; f && f(); }; $('#fA').onclick = c(() => begin('follow')); $('#fB').onclick = c(() => begin('sim')); $('#fC').onclick = c(); }
const A_ = (t, u) => `<li><a href="${u}" target="_blank" rel="noopener">${t}</a></li>`;
function sources() {
  modal(`<h2>安全和資料來源</h2><h3>什麼時候要停</h3><p>胸口痛、頭暈、氣喘得很厲害，立即停止並求助。關節痛就停下，檢查姿勢再試；仍然痛就不要做。</p><h3>教練看得到什麼</h3><p>看得到：全身骨架、關節角度、次數、快慢、左右是否平均。看不到：背部有沒有彎曲、有沒有憋氣、啞鈴有多重。重量由教練指定，請拿對應的啞鈴。這是健身輔助工具，不能代替醫生或物理治療師。</p><h3>公斤怎樣計算</h3><p>啞鈴重量乘以次數。大動作每下另加 10 公斤，徒手小動作每下算 3 公斤，代表你自己的體重。動物和物件的重量是約數。</p><h3>私隱</h3><p>鏡頭影像只在這部裝置處理，不上傳、不儲存。紀錄存在這個瀏覽器，清除瀏覽資料就會消失。</p><h3>編課參考</h3><ul>${A_('美國運動醫學會（ACSM）2026 阻力訓練指引：持續最重要，每週至少兩次練到主要肌群', 'https://acsm.org/resistance-training-guidelines-update-2026/')}${A_('美國國家肌力與體能協會（NSCA）長者阻力訓練立場聲明', 'https://pubmed.ncbi.nlm.nih.gov/31343601/')}${A_('Otago 長者肌力和平衡練習（牛津大學醫院）', 'https://www.ouh.nhs.uk/media/5xydterh/85619otago.pdf')}${A_('美國兒科學會：兒童肌力訓練', 'https://www.healthychildren.org/English/healthy-living/sports/Pages/strength-training.aspx')}${A_('手機鏡頭位置和姿勢辨識準確度研究（JMIR mHealth 2026）', 'https://mhealth.jmir.org/2026/1/e82412/PDF')}</ul><h3>工具</h3><p>MediaPipe Pose（Google，Apache 2.0）、three.js（MIT）、語音用裝置內置的香港聲線。教練和物件的立體模型是自製的。</p><div class="chips"><button class="big" id="x">關閉</button></div>`); $('#x').onclick = () => $('#modal').hidden = true;
}

/* ---------- 啟動和每格更新 ---------- */
function setCoach(i) { if (!G.st) G.st = new Stage($('#cvT')); G.hs = G.hs || []; if (!G.hs[i]) { G.hs[i] = new Human(G.body[i]); G.st.s.add(G.hs[i].g); } G.hs.forEach((h, k) => { if (h) h.g.visible = k === i; }); G.H = G.hs[i]; }
function coverCoach() { if (!G.body.length) return; const i = U().coach; if (!G.cs) { G.cs = new Stage($('#cvC')); G.cs.dist = 6.7; G.cs.cy = 1.42; G.cs.wide = .95; G.cs.yaw = G.cs.tyaw = .3; G.el = makeItem('elephant'); G.el.scale.multiplyScalar(.92); G.el.rotation.y = -.45; G.cs.s.add(G.el); G.ch = []; } if (!G.ch[i]) { G.ch[i] = new Human(G.body[i]); G.cs.s.add(G.ch[i].g); } G.ch.forEach((h, k) => { if (h) h.g.visible = k === i; }); }
let lastT = 0; function frame(now) {
  requestAnimationFrame(frame); const raw = Math.min(.05, (now - lastT) / 1000 || .016); lastT = now; const pr = Math.min(devicePixelRatio || 1, 2), fit = (c, k = pr) => { const w = c.clientWidth, h = c.clientHeight; return [Math.max(2, w), Math.max(2, h), k]; };
  if (G.scr === 'cover' && G.cs) { G.cs.size(...fit($('#cvC'))); const t = now / 1000, b = Math.sin(t * 1.6) * .5 + .5, H = G.ch[U().coach], J = H.pose({ ...STAND, y: .88 + b * .014, lean: -2, head: -6, ft: WIDE, kp: [[.4, 0, 1], [-.4, 0, 1]], u: [.42, .95, .05], f: [.02, 1, 0], g: [-1, 0, .1] }, raw); H.g.position.y = 0; G.el.position.set(0, (J.haL.y + J.haR.y) / 2 + .035, 0); G.el.rotation.z = Math.sin(t * .8) * .025; G.cs.render(raw); }
  if (G.scr !== 'work' || !G.H) return; beat.step(); const N = FAST; for (let k = 0; k < N; k++) {
    const dt = raw; if (G.paused) break; G.T += dt; if (Cam.sim) Cam.sim.skip = k < N - 1; Cam.tick(now + k, dt); if (G.sayT > 0 && (G.sayT -= dt) <= 0) $('#say').hidden = true;
    if (G.skOn && G.both >= 0 && !G.follow && !Cam.sim) { G.both = handUp(0) && handUp(1) ? G.both + dt : 0; $('#bK').style.setProperty('--p', clamp(G.both / 1.2)); if (G.both > 1.2) { G.both = -1; SND.pick(); skipNow(); } } if (G.run && !G.live && A.mode === 'idle' && Cam.seen) G.run.calm(Cam.F); coachStep(dt); const ws = G.wait; G.wait = []; const keep = ws.filter(f => !f(dt)); G.wait.push(...keep); if (N > 1 && k % 4 === 3) { /* 測試加速時讓等待鏈前進 */ }
  }
  if (Q.get('nr')) return; const cv = $('#cvV'), w = Math.round(cv.clientWidth * Math.min(pr, 1.5)), h = Math.round(cv.clientHeight * Math.min(pr, 1.5)); if (!G.follow && w > 2) { if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } drawCam(cv, { bad: G.live && G.run ? G.run.bad : [], good: G.live && G.run && !G.run.bad.length && G.run.s > G.run.hi }); }
  if (G.run) { const g = $('#gauge'); g.children[1].style.bottom = 8 + clamp(G.run.s) * 82 + '%'; g.children[2].style.bottom = 8 + A.s * 82 + '%'; g.children[0].style.height = (1 - G.run.hi) * 82 + 12 + '%'; }
  G.st.size(...fit($('#cvT'))); G.st.dist = 4.5; G.st.cy = A.m && ['press', 'reach'].includes(A.m.id) ? 1.0 : .88; G.st.render(raw);
}
$('#go').onclick = () => { audio(); U().fresh ? setup() : plan(); }; $('#bSet').onclick = () => { audio(); setup(); }; $('#bSrc').onclick = sources; $('#bPick').onclick = () => { audio(); picker(); }; $('#bRec').onclick = records; $('#bP').onclick = () => pause(); $('#bK').onclick = skipNow; $('#bV').onclick = () => { const u = U(); audio(); u.voice = u.voice === 'off' ? 'yue' : 'off'; save(); vbtn(); if (u.voice === 'off') { Voice.stop(); return; } Voice.retry(); Voice.onOk = null; Voice.onDead = () => toast(DEADMSG, 9); Voice.say(HELLO, 2); };
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; if (G.scr === 'work' && (e.key === ' ' || e.key === 'Escape')) { e.preventDefault(); G.paused ? $('#mC') && $('#mC').click() : pause(); } else if (e.key === 'Escape' && !$('#modal').hidden && G.scr !== 'work') { const x = $('#x,#nX,#fC'); x && x.click(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden && G.scr === 'work') pause(); });
(async () => {
  requestAnimationFrame(frame); try { let n = 0; const b = $('#go i'); G.body = await Promise.all([0, 1].map(i => getBody(i, () => { b.style.width = ++n * 45 + '%'; }))); await new Promise(r => setTimeout(r, 20)); thumbs(); setCoach(U().coach); home(); $('#go').disabled = $('#bPick').disabled = false; window.ready = 1; } catch (e) { console.error(e); $('#go').textContent = '載入失敗，請重新整理'; }
})();

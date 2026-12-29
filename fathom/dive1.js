/* 第一潛：珊瑚褪色案。每句台詞＝[書面語, 廣東話口語] */
const IMG = {};
const makeImgs = () => {
  const one = (n, c, ry, rx) => shot(g => g.add(snapMesh(n, c, ry, rx)));
  IMG.table = one('table', 0xb06ae8, .3, .25); IMG.sponge = one('sponge', 0xffa23c); IMG.brain = one('brain', 0x5ac8a0, .4, .3); IMG.stag = one('stag', 0xff6fae); IMG.parrot = one('parrot', 0xffffff, 1.1); IMG.cots = one('cots', 0xffffff, .3, .75);
  const geoM = (g, o = {}) => new T.Mesh(g, new T.MeshPhongMaterial({ vertexColors: true, shininess: 24, ...o }));
  IMG.evA = shot(g => { const m = geoM(recolor('finger', (x, y, z) => Math.sin(x * 11 + 1) * Math.sin(y * 13) * Math.sin(z * 9 + 2) > .34 ? 0xffffff : 0xe87a4a)); g.add(m); });
  IMG.evB = shot(g => { const m = geoM(recolor('table', (x, y, z) => x + .25 * Math.sin(z * 4) > -.1 ? 0xffffff : 0xa85ad8)); m.rotation.set(.55, .2, 0); const s = snapMesh('cots', 0xffffff, .4, .55); s.scale.setScalar(.42); s.position.set(-.5, .8, .5); g.add(m, s); });
  IMG.evC = shot(g => { g.add(geoM(recolor('stag', () => 0xffffff))); for (let i = 0; i < 90; i++) { const p = GEO.stag.attributes.position, n = GEO.stag.attributes.normal, k = Math.floor(i * 37.7) % p.count, m = new T.Mesh(SPH, new T.MeshPhongMaterial({ color: 0xffc8dc, transparent: true, opacity: .55, shininess: 120 })); m.position.set(p.getX(k) + n.getX(k) * .03, p.getY(k) + n.getY(k) * .03, p.getZ(k) + n.getZ(k) * .03); m.scale.setScalar(.055); g.add(m); } });
  const c = document.createElement('canvas'); c.width = c.height = 300; const x = c.getContext('2d'); x.fillStyle = '#0e5273'; x.fillRect(0, 0, 300, 300); x.lineCap = 'round'; const ln = (w, s, y) => { x.lineWidth = w; x.strokeStyle = s; x.beginPath(); x.moveTo(150, 215); x.lineTo(150, y); x.stroke(); }; ln(74, '#fff', 60); ln(52, '#0e3a52', 60); ln(30, '#ff5a3c', 92); x.fillStyle = '#fff'; x.beginPath(); x.arc(150, 222, 56, 0, TAU); x.fill(); x.fillStyle = '#ff5a3c'; x.beginPath(); x.arc(150, 222, 43, 0, TAU); x.fill(); x.lineWidth = 9; x.strokeStyle = '#fff'; for (const y of [80, 116, 152]) { x.beginPath(); x.moveTo(204, y); x.lineTo(232, y); x.stroke(); } IMG.heat = c.toDataURL();
};
const imgc = n => `<img src="${IMG[n]}" alt="">`;

/* ========== 一、下潛節拍：跟拍子，再記次序 ========== */
const S_BEAT = {
  name: '下潛節拍', fig: ['SS', 'K', 'UU'], brief: ['跟着拍子做動作。做對一個，就下潛一噚！', '跟住個拍子做動作。做啱一個，就落深一噚！'],
  init() { setWater('shallow'); const o = R.o = actor('mo', 0, 0, 0, 1.15); actor('gran', 5.6, 1.2, -2.4, 1.15, -.75); const s = R.sub = actor('sub', -6.8, .8, -7, 1.6, .9); s.sp = 5; R.sc = add3(school('sardine', 170, { at: [0, 2, -17], R: [9, 3.4, 6], size: .55, sp: .7 }), dt => R.sc.tick(dt)); camTo(0, 1.0, 9.6, 0, .75, 0); camCut(); R.dep = 0; R.D = 0; R.B = lerp(1.3, 1.08, save.sk); R.q = [{ m: 'go', p: ['SS', 'UU', 'SS', 'K'] }, { m: 'go', p: ['US', 'SU', 'K', 'P'] }, { m: 'me', p: ['UU', 'K', 'SS'] }, { m: 'me', p: ['SU', 'US', 'P', 'K'] }]; if (save.sk > .45) R.q.push({ m: 'rev', p: ['UU', 'SS', 'K'] }); R.N = R.q.reduce((a, b) => a + b.p.length, 0); R.i = -1; },
  begin() { this.next(1.2); },
  next(d = 1) { R.i++; if (R.i >= R.q.length) { done('十噚到了！'); return; } const q = R.q[R.i]; R.ph = q.m === 'go' ? 'do' : 'show'; R.tb = R.t + d + R.B; R.k = 0; R.st = []; R.got = 0; R.lb = -1; if (q.m === 'me') { if (R.i === 2) shout('gran', ['看我做一次，然後你做！', '睇我做一次，然後到你！']); } if (q.m === 'rev') shout('gran', ['海流倒轉了！次序也要倒轉做！', '海流反轉咗！次序都要倒轉做！'], 2.4), R.tb += 1.6; },
  step(dt) {
    const o = R.o; o.follow(P); R.D = damp(R.D, R.dep, 2, dt); setWater(R.D > 5 ? 'reef' : 'shallow', dt * .8); SU.uSurf.value = 9 + R.D * 1.6; R.sc.position.y = R.D * .35; if (R.over) return; const q = R.q[R.i], n = q.p.length, B = R.B, b = Math.floor((R.t - R.tb) / B * 2 + 1e-4);
    /* 節拍聲 */
    if (b !== R.lb && b >= -2) { R.lb = b; if (b % 2 === 0) { Pad.buzz(150, 45, 30, 1); tone(95, .16, 'sine', .4, .45); tone(hz((b >> 1) % 5, 262), B * .8, 'triangle', .12); } else noise(.05, 5200, .12); R.o.sq = Math.max(R.o.sq, b % 2 ? 0 : .12); }
    const seq = q.m === 'rev' && R.ph === 'do' ? [...q.p].reverse() : q.p, k = R.k, T0 = R.tb + k * B;
    if (R.ph === 'show') { const j = Math.floor((R.t - R.tb) / B); cards(q.p.map((c, i) => i <= j ? c : '?'), j); hint('看清楚，記住次序'); R.want = {}; if (j !== R.j0 && j >= 0 && j < n) { R.j0 = j; snd.note(j * 2 + 2); A.gran.sq = .5; } if (j >= n) { R.ph = 'do'; R.tb += (n + 1) * B; R.k = 0; R.lb = -9; R.j0 = -1; big('到你！', 'gold'); } return; }
    const c = seq[k], hid = q.m !== 'go'; cards(seq.map((c2, i) => !hid || R.st[i] ? c2 : '?'), k, R.st); hint(hid ? q.m === 'rev' ? '倒轉次序！' : '憑記憶做' : POSN[c], 1); const ez = lerp(.2, 0, save.sk), a = R.t - T0; if (R.t > T0 - B * .7) R.want = { pose: c }; else R.want = {};
    if (a > -.3 && a < .42 + ez && !R.got && poseHit(c)) { R.got = 1; R.st[k] = Math.abs(a) < .2 ? 'ok best' : 'ok'; good(); R.dep += 10 / R.N; o.sq = .5; Bub.add(0, 1, 0, 14, .16, 1.2); pop(Math.abs(a) < .2 ? '準！' : '好！', 2.6, 1.9, 0, 'good'); }
    if (a > .42 + ez) { if (!R.got) { R.st[k] = 'no'; R.combo = 0; R.bad++; snd.weak(); R.dep += 10 / R.N * .6; } R.got = 0; if (++R.k >= n) this.next(hid ? 1 : .6); }
  },
  hud: () => ['深度', R.D / 10, `${R.D.toFixed(1)} 噚`]
};

/* ========== 二、急流採樣：避障，同時跟規則採樣，最後自己找出規則 ========== */
const S_RUN = {
  name: '急流採樣', fig: ['K', 'J', 'SS'], song: 'run', brief: ['左右避開障礙，蹲下、跳起。樣本要按規則收！', '左右避開啲障礙，要踎低同跳。樣本要跟規則收！'],
  init() {
    setWater('reef'); useReef(0, 0); const o = R.o = actor('mo', 0, 0, 0, .92); o.yaw = Math.PI; o.tr = 1; o.lean = 0; camTo(0, 2.5, 9.2, 0, .7, -9); camCut(); R.s = 0; R.v = 0; R.vy = 0; R.hy = 0; R.hx = 0; R.E = []; R.rule = 0; R.sc = add3(school('tang', 70, { at: [-13, 5, -34], R: [6, 2, 9], cols: [0x3f8cf0, 0xffd23e, 0xff8a5a], size: .5 }), dt => R.sc.tick(dt)); R.mt = add3(mesh('manta', sea({ swim: [.05, 1, 2, .5] })), dt => { R.mt.position.set(8 - R.t * .55, 8.5 + Math.sin(R.t * .8), -30 + Math.sin(R.t * .2) * 6); R.mt.rotation.set(0, -1.6, Math.sin(R.t * 1.4) * .16); }); R.mt.scale.setScalar(1.7);
    /* w＝白色，r＝圓形。規則：0 收白色，1 收彩色，2 不說（收圓形） */
    const Wb = [1, 1], Ws = [1, 0], Cb = [0, 1], Cs = [0, 0], L = [['C'], ['p', Wb, Cb], ['L'], ['p', Cs, Ws], ['T'], ['p', Ws, Cb], ['rule', 1], ['p', Wb, Cb], ['J'], ['p', Cs, Ws], ['R'], ['p', Cb, Ws], ['rule', 2], ['p', Wb, Ws], ['T'], ['p', Cs, Cb], ['J'], ['p', Cs, Wb], ['C'], ['p', Cb, Ws], ['L'], ['p', Wb, Cs]];
    let s = 46; for (const q of L) { if (q[0] === 'rule') { s += 26; R.E.push({ s: s - 20, k: 'rule', n: q[1] }); s += 8; continue; } this.ent(q, s); s += q[0] === 'p' ? 30 : 33; } R.ch0 = s + 4; R.end = R.ch0 + 210; R.brk = 0; R.gap = 1;
  },
  ent(q, s) {
    const k = q[0], g = new T.Group(), e = { s, k, g, q }; g.visible = false; const M = (n, x, y, z, c, ry = 0, col) => { const m = mesh(n, col ? sea({ color: col }) : 0); m.position.set(x, y, z); m.scale.setScalar(c); m.rotation.y = ry; g.add(m); return m; };
    if (k === 'p') { e.it = [q[1], q[2]].map((a, i) => { const h = new T.Group(); h.position.set(i ? 3 : -3, .3, 0); const m = mesh(a[1] ? 'brain' : 'stag', sea({ color: a[0] ? 0xf6fbf4 : pick([0xff5f7a, 0xff9a2e, 0xb060f0]) })); m.scale.setScalar(a[1] ? .82 : 1.0); m.position.y = a[1] ? -.15 : -.55; const b = new T.Mesh(SPH, bubbleMat()); b.scale.setScalar(1.45); b.renderOrder = 2; m.renderOrder = 3; m.material.transparent = true; m.material.userData.u.uEm.value = .4; h.add(m, b); g.add(h); e.tick = (e.tick || []).concat(dt => { m.rotation.y += dt * 1.6; h.position.y = .3 + Math.sin(clock * 2.4 + i) * .16; }); return { a, h }; }); }
    if (k === 'L' || k === 'R') { const d = k === 'L' ? -1 : 1; M('rock1', d * 6, -1, 0, 2.3); M('stag', d * 4.4, -1.4, .8, 1.5, 0, 0xff7a6a); const l = mkLion(); l.g.position.set(d * 2.6, .5, .4); l.g.rotation.y = d * -.7; l.g.scale.setScalar(1.35); g.add(l.g); e.tick = [dt => { l.tick(dt); l.g.position.y = .5 + Math.sin(clock * 2) * .35; }]; }
    if (k === 'C') { M('rock0', 0, -1.4, 0, 1.25); const m = mkMoray(); m.g.position.set(0, .1, .6); m.g.scale.setScalar(1.5); m.mood('angry'); g.add(m.g); e.tick = [dt => { m.tick(dt); const n = clamp(1 - (-e.z - 4) / 16); m.g.position.z = lerp(-1.5, 1.6, n); m.g.position.y = .1 + Math.sin(clock * 4) * .14; }]; }
    if (k === 'T') { const J = [-5.6, -2.8, 0, 2.8, 5.6].map((x, i) => { const m = M('jelly', x, 3.2, 0, 1.15); m.material = jellyMat(); m.userData.p = i; return m; }); e.tick = [dt => J.forEach((m, i) => { const u = Math.sin(clock * 3 + i * 1.3); m.scale.set(1.15 + u * .1, 1.15 - u * .12, 1.15 + u * .1); m.position.y = 3.15 + u * .16; })]; }
    if (k === 'J') { for (const x of [-6, -3.6, -1.2, 1.2, 3.6, 6]) { const m = M('urchin', x, -1.95, rnd(-.4, .4), 1.25); m.rotation.y = rnd(6); } }
    world.add(g); R.E.push(e);
  },
  RT: [['只收白色的！', '淨係收白色嘅！'], ['換規則！只收彩色的！', '轉規則！淨係收有顏色嘅！'], ['這次不說規則。自己找出來！', '今次唔話你知規則。自己搵出嚟！']], RH: ['收：白色', '收：彩色', '規則：？？？'],
  begin() { shout('mo', this.RT[0]); },
  step(dt) {
    const o = R.o, k = R.t; R.v = damp(R.v, (R.brk > 0 ? 7 : lerp(14, 19, save.sk) + k * .07) * (R.over ? .5 : 1) * (R.s > R.ch0 ? .75 + P.run * .75 : 1), 2.5, dt); R.brk -= dt; R.s += R.v * dt; reefG.scroll(R.s); whiten(smooth(R.end * .3, R.end * .85, R.s) * .92); R.hx = damp(R.hx, P.move * 4.3, 10, dt); if (P.jump && R.hy <= .01) { R.vy = 9.2; snd.jump(); } R.vy -= 21 * dt; R.hy = Math.max(0, R.hy + R.vy * dt); if (R.hy <= 0) R.vy = Math.max(0, R.vy); o.follow(P); o.duck = P.duck; o.roll = damp(o.roll || 0, P.move * .4, 6, dt); o.g.position.set(R.hx, R.hy - P.duck * .3, 0); R.s > R.ch0 && !R.over ? camTo(R.hx * .3, 3.3, 12.8, R.hx * .35, .9, -6, 2) : camTo(R.hx * .3, 2.5 + R.hy * .2, 9.2, R.hx * .35, .7, -9, 8); if (Math.random() < dt * 9) Bub.add(R.hx, .4, 1, 1, .12, .5);
    R.hurt = Math.max(0, (R.hurt || 0) - dt); o.g.visible = !(R.hurt > 0 && Math.sin(R.t * 40) > .4); R.want = {}; let nx = null; const round = a => a[1], okItem = a => R.rule === 0 ? a[0] : R.rule === 1 ? !a[0] : a[1];
    for (const e of R.E) { const z = e.z = -(e.s - R.s); if (e.dead) { if (z > 2 && e.k === 'p') e.g.visible = false; if (z > 12 && e.g) e.g.visible = false; if (z < 12 && e.g) { e.g.position.z = z; e.tick && e.tick.forEach(f => f(dt)); } continue; } if (z > 12) { e.dead = 1; continue; }
      if (e.k === 'rule') { if (z > 0) { e.dead = 1; R.rule = e.n; big(e.n === 2 ? '秘密規則！' : '換規則！', 'gold'); snd.gong(.2); shout('mo', this.RT[e.n]); R.combo0 = 0; } continue; }
      if (z < -95) continue; e.g.visible = true; e.g.position.z = z; e.tick && e.tick.forEach(f => f(dt)); if (!nx && z < 0) nx = e;
      if (z > -.7 && !e.hit) { if (e.k === 'p') { const i = R.hx > 0 ? 1 : 0, it = e.it[i]; if (Math.abs(R.hx - it.h.position.x) < 2.15) { e.hit = 1; e.dead = 1; it.h.visible = false; const y = okItem(it.a); puff(it.h.position.x, .6, 0, y ? 0xffe27a : 0x5a6a7a, 34, 9, .7); if (y) { good(); pop(R.rule === 2 ? '叮！對了' : '收到！', R.hx, 2.4, 0, 'good'); snd.give(); } else { R.bad++; R.combo = 0; snd.nope(); snd.fart(.3); pop(R.rule === 2 ? '噗！不是這種' : '收錯了！', R.hx, 2.4, 0, 'bad'); o.mood('dizzy'); } } else if (z > .8) { e.hit = 1; e.dead = 1; R.combo = 0; } }
        else { const free = e.k === 'L' ? R.hx > .3 : e.k === 'R' ? R.hx < -.3 : e.k === 'C' ? Math.abs(R.hx) > 1.5 : e.k === 'T' ? P.duck > .35 : R.hy > .55; if (!free) { e.hit = e.dead = 1; bad(); R.hurt = 1.1; thud(.6); flash(0xff5a4a, .35); R.v *= .45; o.mood('scared'); o.sq = 1; pop(pick(['哎喲！', '好痛！', '撞到了！']), R.hx, 2.6, 0, 'bad'); } else if (z > .7 || e.k !== 'J' && e.k !== 'T') { if (z > .5) { e.hit = e.dead = 1; R.ok++; R.combo++; R.best = Math.max(R.best, R.combo); snd.whoosh(); if (e.k === 'C') pop('好險！', R.hx, 2.4, 0, 'good'); } } } } }
    if (o.m !== 'ok' && Math.random() < dt * .8) o.mood('ok');
    if (R.s > R.ch0) 0; else if (nx) { const d = -nx.z, H = { L: '向右閃！', R: '向左閃！', C: '走兩邊！', T: '蹲下！', J: '跳！' }; if (nx.k === 'p') { const g = okItem(nx.it[0].a) ? -1 : 1; R.want = { move: g * .72 }; hint(this.RH[R.rule], R.rule < 2); } else { const h = d < 30; if (h) hint(nx.k === 'J' && d > R.v * .62 ? '準備跳……' : H[nx.k], 1); else hint(this.RH[R.rule]); R.want = nx.k === 'L' ? { move: .6 } : nx.k === 'R' ? { move: -.6 } : nx.k === 'C' ? { move: .7 } : nx.k === 'T' ? d < 20 ? { duck: 1 } : {} : d < R.v * .42 ? { jump: 1 } : {}; if (nx.k === 'J' && d < R.v * .62 && !nx.said) { nx.said = 1; snd.tang(); } } } else hint();
    /* 追逐：背後有一片鰭，原地跑才甩得掉 */
    if (R.s > R.ch0) { const k = R.k9; if (!k) { const q = R.k9 = actor('tooth', 0, -9, 7, 1.15, Math.PI); q.mood('angry'); R.cs = R.t; shout('mo', ['後面有東西！快跑！', '後面有嘢呀！快跑！']); playSong(null); thud(.5); } else if (!R.over) { hint('原地跑！跑！跑！', 1); R.want = { run: 1 }; R.gap = clamp(R.gap + (P.run > .3 ? dt * .22 : -dt * .3)); k.g.position.set(Math.sin(R.t * 1.7) * 2.6 + R.hx * .4, -.75 + Math.sin(R.t * 3) * .1, lerp(4.4, 7.4, R.gap)); k.g.rotation.y = Math.PI + Math.cos(R.t * 1.7) * .3; const b = Math.floor((R.t - R.cs) * lerp(5.5, 3.2, R.gap)); if (b !== R.b9) { R.b9 = b; Pad.buzz(b % 2 ? 150 : 255, 55, 30, 1); tone(b % 2 ? 87 : 82, .17, 'sawtooth', .2, .95); tone(b % 2 ? 43 : 41, .2, 'triangle', .3, .95); if (P.run > .3 && b % 4 === 0) good(); } if (R.gap < .03 && !R.bit) { R.bit = 1; bad(); thud(1); flash(0xff5a4a, .3); snd.chomp(); pop('差點咬到！', R.hx, 2.6, 0, 'bad'); R.gap = .5; } if (R.gap > .2) R.bit = 0; if (Math.random() < dt * 20) Bub.add(R.hx, .2, 1.5, 1, .14, .8); } else k.g.position.y -= dt * 3; }
    if (R.s > R.end && !R.over) { done('甩掉了！'); }
  },
  hud: () => ['路程', R.s / R.end, `樣本 ${R.ok}`]
};
/* 畫面上一點 → 深度 z 的平面 */
const plane = (x, y, z) => { const v = new T.Vector3(x / W * 2 - 1, 1 - y / VH * 2, .5).unproject(cam).sub(cam.position), k = (z - cam.position.z) / v.z; return [cam.position.x + v.x * k, cam.position.y + v.y * k]; };
const bubbleMat = () => MATS.bub || (MATS.bub = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: SU, vertexShader: 'varying vec3 n, v; void main() { vec4 e = modelViewMatrix * vec4(position, 1.); n = normalize(normalMatrix * normal); v = normalize(-e.xyz); gl_Position = projectionMatrix * e; }', fragmentShader: 'varying vec3 n, v; uniform vec3 uTop, uGlow; uniform float uT; void main() { float f = clamp(1. - abs(dot(n, v)), 0., 1.); float h = pow(max(0., dot(reflect(-normalize(vec3(-.4, .8, .5)), n), v)), 40.); vec3 ir = .5 + .5 * cos(6.283 * (f * 1.4 + vec3(0., .33, .67)) + uT); vec3 c = mix(vec3(.004, .05, .11), mix(uTop, ir, .35) * (.6 + f), smoothstep(.45, .8, f)); gl_FragColor = vec4(c + h * 2.5, clamp(.6 + pow(f, 3.) * .4 + h, 0., 1.)); }' }));
const jellyMat = () => mat('jelly', { alpha: .8, side: T.DoubleSide, em: .35, shine: 90, spec: 0xaaaacc });

/* ========== 三、變裝密碼：看形狀想動作 → 記次序 → 倒轉 ========== */
const DISG = [{ n: 'table', t: '桌珊瑚', p: ['SS'], c: [0xb06ae8, 0x7a48b8, 0], col: 0xb06ae8, s: 1.5, h: ['像一張桌子，又平又闊', '好似張枱，又平又闊'] }, { n: 'sponge', t: '管海綿', p: ['UU'], c: [0xffa23c, 0xd06a1a, 2], col: 0xffa23c, s: 1.75, h: ['像兩支向上的煙囪', '好似兩支向上嘅煙囪'] }, { n: 'brain', t: '腦珊瑚', p: ['K'], c: [0x5ac8a0, 0x2c7f68, 1], col: 0x5ac8a0, s: 1.7, h: ['又圓又矮，像一個球', '又圓又矮，好似個波'] }, { n: 'stag', t: '鹿角珊瑚', p: ['US', 'SU'], c: [0xff6fae, 0xffc0d8, 3], col: 0xff6fae, s: 1.9, h: ['樹枝一高一低', '啲樹枝一高一低'] }];
const S_HIDE = {
  name: '變裝密碼', fig: ['SS', 'UU', 'K', 'US'], song: 'sneak', by: 'mo', brief: ['鯊魚來了！扮成珊瑚，騙過牠的眼睛。', '鯊魚嚟喇！扮珊瑚，呃過佢對眼。'],
  init() { setWater('cut'); useReef(30, .5); const o = R.o = actor('mo', 0, -.2, 0, 1.15); o.mood('scared'); const s = R.k = actor('tooth', 0, 3, -60, 1.7, 0); s.mood('angry'); s.open = .25; camTo(0, 1.3, 9.8, 0, .9, 0); camCut(); R.pr = DISG.map((d, i) => { const m = mesh(d.n, sea({ color: d.col })); m.userData.s = d.s; m.visible = false; world.add(m); return m; }); R.ph = 'learn'; R.i = 0; R.k0 = 0; R.pt = 0; R.dark = 0; R.idx = 0; const mix4 = () => [0, 1, 2, 3].sort(() => Math.random() - .5); R.rounds = [mix4().slice(0, 3), mix4()]; const l = mix4(); R.rounds.push(l.slice(0, save.sk > .5 ? 4 : 3)); R.rd = 0; R.tot = 4 + R.rounds.flat().length; R.dn = 0; },
  begin() { shout('mo', ['先練習。看珊瑚的形狀，想想怎樣扮！', '練習先。睇下珊瑚個形狀，諗下點樣扮！']); },
  ok(d) { return d.p.some(c => poseHit(c)); },
  lay(vis, hot) { R.pr.forEach((m, i) => { const v = vis(i); m.visible = !!v; if (!v) return; const [x, y, z, k] = v; m.position.set(x, y, z); m.scale.setScalar(m.userData.s * k * (i === hot ? 1.25 + .06 * Math.sin(R.t * 9) : 1)); m.rotation.y = R.t * .5; m.material.userData.u.uEm.value = i === hot ? .55 : 0; }); },
  step(dt) {
    const o = R.o, s = R.k; o.follow(P); R.pt += dt; const dk = R.ph === 'do' || R.ph === 'show' && R.pt > 0 ? 1 : 0; R.dark = damp(R.dark, dk, 1.5, dt); setWater(R.ph === 'do' ? 'dusk' : 'cut', dt * 1.6); if (R.over) { R.want = {}; s.g.position.z -= dt * 9; return; }
    let d = null; const disguise = q => o.skin(...q.c);
    if (R.ph === 'learn') { d = DISG[R.i]; this.lay(i => i === R.i && [4.7, -.6, -.6, 1.05], -1); hint(`${d.t}：${d.h[0]}`); R.want = { pose: d.p[0] }; if (R.got) { if (R.pt > 1.1) { R.got = 0; o.skin(); if (++R.i > 3) { this.lay(() => 0); R.ph = 'show'; R.pt = -2.6; shout('mo', ['我收到消息，牠會照這個次序檢查！記住！', '我收到料，佢會照呢個次序檢查！記住！'], 2.4); } R.pt = Math.min(R.pt, 0); if (R.ph === 'learn') Voice.on || 0; } } else { R.k0 = this.ok(d) ? R.k0 + dt : 0; if (R.k0 > .3 || R.pt > 12) { R.got = 1; R.pt = 0; R.k0 = 0; R.dn++; good(); disguise(d); o.sq = .7; puff(0, .8, .8, d.col, 60, 10, .9); snd.pop(); big(d.t + '！', 'gold'); } if (R.pt > 5) cards([d.p[0]], 0); } if (R.got || R.pt < 5) cards(); s.g.position.set(-16 + Math.sin(R.t * .3) * 6, 5, -34); s.g.rotation.y = 1.4; return; }
    const seq = R.rounds[R.rd], rev = R.rd === 2;
    if (R.ph === 'show') { const Tm = 1.15, j = Math.floor(R.pt / Tm); const xs = i => (i - (seq.length - 1) / 2) * 3.4; this.lay(i => { const q = seq.indexOf(i); return q >= 0 && q <= j && [xs(q), 3.0, -2.5, .72]; }, R.pt >= 0 ? seq[Math.min(j, seq.length - 1)] : -1); cards(seq.map((q, i) => i <= j && R.pt >= 0 ? imgc(DISG[q].n) : '?'), R.pt >= 0 ? j : -1); hint('記住次序！', 1); if (j !== R.j0 && j >= 0 && j < seq.length) { R.j0 = j; snd.note(seq[j] * 2); big(DISG[seq[j]].t, 'gold'); } if (R.pt > Tm * seq.length + .5) { R.ph = 'do'; R.pt = -1.2; R.i = 0; R.st = []; R.hold = 0; R.j0 = -1; this.lay(() => 0); if (rev) { big('倒轉次序！', 'gold'); shout('mo', ['牠轉身了！次序要倒轉！', '佢擰轉身喇！次序要倒轉！']); R.pt = -2.6; } snd.gong(.18); } return; }
    /* 鯊魚一次一次游近，每次轉頭看你 */
    const ord = rev ? [...seq].reverse() : seq, Tm = lerp(3.3, 2.6, save.sk); d = DISG[ord[R.i]]; const u = clamp(R.pt / Tm), side = R.i % 2 ? 1 : -1; if (R.pt < 0) { s.g.position.lerp(t1.set(side * -13, 2.4, -17), 1 - Math.exp(-dt * 2)); } else { s.g.position.set(side * lerp(-13, 13, u), 2.6 - Math.sin(u * Math.PI) * 1.1 + 0, lerp(-16, -16, u) + Math.sin(u * Math.PI) * 9.5); } s.g.rotation.y = side * (Math.PI / 2) - side * Math.sin(u * Math.PI) * 1.35; s.look(-side * Math.sin(u * Math.PI) * .6, -.4); s.open = .15 + Math.sin(u * Math.PI) * .35; if (R.pt > 0 && R.i !== R.sn0) { R.sn0 = R.i; Pad.buzz(140, 180, 120, 3); for (const w of [0, .3]) tone(55 + (w ? 6 : 0), .3, 'sawtooth', .16, .8, w); }
    cards(ord.map((q, i) => R.st[i] ? imgc(DISG[q].n) : '?'), R.i, R.st); hint(R.pt < 0 ? '牠來了……' : `第 ${R.i + 1} 個是什麼？`, R.pt >= 0); if (R.pt > .2) R.want = { pose: d.p[0] };
    const wr = DISG.find(q => q !== d && this.ok(q)); if (R.pt > 0 && !R.got) { if (this.ok(d)) { R.hold += dt; if (R.hold > .22) { R.got = 1; disguise(d); snd.pop(); puff(0, .8, .8, d.col, 40, 9, .8); o.mood('ok'); } } else { R.hold = 0; if (wr && u > .3) disguise(wr); else o.skin(); } }
    if (u >= .72 && !R.jd) { R.jd = 1; if (R.got) { good(); R.st[R.i] = 'ok'; pop(pick(['看不見你！', '只是珊瑚嘛。', '騙過了！']), 0, 3.3, 0, 'good'); } else { bad(); R.st[R.i] = 'no'; thud(.5); flash(0xff5a4a, .25); o.mood('scared'); pop(pick(['這塊珊瑚在流汗？', '咦？珊瑚有眼睛？', '珊瑚打噴嚏了？']), 0, 3.3, 0, 'bad'); } }
    if (u >= 1) { R.pt = 0; R.got = R.jd = 0; R.hold = 0; o.skin(); R.dn++; if (++R.i >= ord.length) { cards(); if (++R.rd >= R.rounds.length) done('全部騙過！'); else { R.ph = 'show'; R.pt = -.7; R.j0 = -1; } } }
  },
  hud: () => ['變裝', R.dn / R.tot, R.ph === 'learn' ? '練習' : `第 ${Math.min(3, R.rd + 1)} 輪`]
};

/* ========== 四、鯊魚牙醫：用線索推理，留意噴嚏 ========== */
const S_TOOTH = {
  name: '鯊魚牙醫', fig: ['UU', 'DD'], song: 'silly', by: 'mo', brief: ['聽線索，找出痛的牙，用手按住它。牠打噴嚏，就快點放下雙手！', '聽線索，搵出邊隻牙痛，用手撳住佢。佢打乞嗤，就快啲放低雙手！'],
  Q: [{ t: ['n', 'y', 'n', 'w', 'n'], a: 2, c: [['不是最外面的兩隻牙。', '唔係最出面嗰兩隻牙。'], ['痛牙的左邊，是一隻黃色的牙。', '痛嗰隻嘅左邊，係一隻黃色牙。']] }, { t: ['y', 'b', 'w', 'n', 'y'], a: 3, c: [['痛的牙不是黃色。', '痛嗰隻牙唔係黃色。'], ['它就在海藻牙的旁邊。', '佢就喺海藻牙隔籬。'], ['它不是最大的那隻。', '佢唔係最大嗰隻。']] }],
  init() { setWater('reef'); useReef(60, .6); const s = R.k = actor('tooth', 0, -1.2, -7.4, 4.3, 0); s.g.rotation.x = -.34; s.bm.userData.u.uEm.value = .42;  s.open = .8; s.O = .8; s.mood('scared'); s.eyes.forEach((e, i) => { e.position.set(i ? .4 : -.4, .72, 1.86); e.scale.setScalar(1.35); e.rotation.set(.3, (i ? 1 : -1) * .16, 0); }); s.up.forEach((t, i) => { t.visible = i < 2 || i > 8; }); const o = R.o = actor('mo', 0, -4.5, 3.2, .85); o.yaw = Math.PI; o.arms.forEach((a, i) => { a.u.uFat.value = i < 2 ? 3 : 1.35; }); camTo(0, .3, 11, 0, .9, 0); camCut(); R.big = [0, 1, 2, 3, 4].map(i => { const h = new T.Group(), m = mesh('tooth', sea({ shine: 100, spec: 0x777777 })), a = (i - 2) / 2; h.position.set(a * .5, -.06, 2.1 - a * a * .42); h.add(m); m.rotation.x = Math.PI; m.scale.set(.2, .3, .2); const w = mesh('stag', sea({ color: 0x4fd06a, sway: .02 })); w.scale.setScalar(.13); w.position.set(.02, -.1, .05); h.add(w); s.g.add(h); return { h, m, w }; }); R.q = -1; R.lb = [...Array(5)].map((_, i) => { const e = document.createElement('div'); e.className = 'num'; e.textContent = i + 1; $('#pops').append(e); return e; }); R.h = [{ x: 0, y: 0 }, { x: 0, y: 0 }]; R.sz = 0; },
  begin() { this.next(); },
  next() { R.q++; if (R.q >= this.Q.length) { done('不痛了！'); return; } const q = this.Q[R.q]; R.big.forEach((b, i) => { const k = q.t[i]; b.h.visible = true; const a_ = (i - 2) / 2; b.h.position.set(a_ * .5, -.06, 2.1 - a_ * a_ * .42); b.h.rotation.set(0, 0, 0); b.m.material.color.set(k === 'y' ? 0xffc21a : 0xffffff); b.w.visible = k === 'w'; const s = k === 'b' ? 1.45 : 1; b.m.scale.set(.2 * s, .3 * s, .2); b.out = 0; }); R.ph = 'clue'; R.n = 0; R.pt = 0; R.sel = [0, 0, 0, 0, 0]; R.no = []; this.say(); },
  say() { const c = this.Q[R.q].c[R.n]; R.cw = shout('tooth', c, 2); R.pt = 0; },
  clues() { const q = this.Q[R.q]; $('#ev').hidden = false; const h = '<b>線索</b>' + q.c.slice(0, R.n + 1).map(c => `<p>${esc(c[0])}</p>`).join(''); if (R.eh !== h) { R.eh = h; $('#ev').innerHTML = h; } },
  step(dt) {
    const s = R.k, o = R.o; R.pt += dt; o.follow(P); /* 觸手會伸長 */ [0, 1].forEach(i => { const h = P.hand[i], w = R.h[i]; w.x = damp(w.x, clamp(h.rx * 1.75, -5, 5), 14, dt); w.y = damp(w.y, clamp(h.ry * 1.9 + .35, -3.4, 4), 14, dt); o.hand[i].set(w.x / .85, (w.y + 4.5) / .85, -2.3); o.elb[i].set((i ? 1 : -1) * 2.2 + w.x * .3, (w.y + 4.5) / .85 * .45, -.6); }); s.eyes.forEach(e => { e.s.lx = clamp(R.h[0].x * .15 + R.h[1].x * .15, -1, 1); e.s.ly = -.4; });
    R.big.forEach((b, i) => { b.h.getWorldPosition(t1); const [x, y] = project(t1.x, t1.y - (b.m.scale.y * 4.3) * .9 - .5, t1.z + .5), [x2, y2] = project(t1.x, t1.y - .5, t1.z + .3), q3 = plane(x2, y2, 1.2); b.sx = q3[0]; b.sy = q3[1]; const e = R.lb[i]; e.style.left = x + 'px'; e.style.top = y + 'px'; e.style.opacity = b.out || R.over ? 0 : 1; e.classList.toggle('x', R.no.includes(i)); e.style.setProperty('--k', (R.sel ? R.sel[i] : 0) * 360 + 'deg'); if (b.out) { b.out += dt; b.h.position.y -= dt * .5; b.h.position.z += dt * .3; b.h.rotation.x += dt * 5; if (b.out > 1) b.h.visible = false; } });
    if (R.over) { $('#ev').hidden = true; R.lb.forEach(e => e.remove()); s.mood('happy'); s.open = .3 + .1 * Math.sin(R.t * 12); return; } const q = this.Q[R.q]; this.clues(); R.want = {};
    /* 噴嚏 */
    if (R.sz) { const a = R.sz; R.sz += dt; hint(a < 1.7 ? '哈……哈……放下雙手！' : '乞嗤！', 1); R.want = { pose: 'DD' }; s.open = .8 + Math.min(.3, a * .2); s.g.position.y = -1.2 + Math.sin(a * 30) * .03 * a; if (a > 1.7 && !R.szd) { R.szd = 1; s.open = 0; s.O = .02; s.mood('dizzy'); snd.bang(); snd.chomp(); thud(1); Bub.add(0, .3, 3, 60, .3, 3); const hurt = R.h.some(h => h.y > -.5); if (hurt) { bad(); flash(0xff5a4a, .35); o.sq = 1; pop('夾到手了！', 0, 1, 2, 'bad'); } else { good(); pop('避開了！', 0, 1, 2, 'good'); } } if (a > 2.9) { R.sz = R.szd = 0; s.open = .8; s.mood('scared'); R.pt = 0; R.sel = [0, 0, 0, 0, 0]; } return; }
    if (R.ph === 'clue') { hint('聽線索……'); if (R.pt > R.cw + .3) { if (R.n < q.c.length - 1) { R.n++; this.say(); } else { R.ph = 'pick'; R.pt = 0; if (!R.sd || R.q) { R.sd = 1; R.sz = .01; shout('tooth', ['哈……哈……', '哈……哈……']); } } } return; }
    if (R.ph === 'pick') { hint('哪一隻牙在痛？按住它！', 1); const b0 = R.big[q.a]; R.want = { hand: [b0.sx / 1.75, (b0.sy - .35) / 1.9] }; let near = -1, bd = .62; R.h.forEach(h => { if (h.y < -1.4) return; R.big.forEach((b, i) => { const d = Math.hypot(h.x - b.sx, (h.y - b.sy) * .5); if (d < bd && !R.no.includes(i)) { bd = d; near = i; } }); }); R.big.forEach((b, i) => { R.sel[i] = clamp(R.sel[i] + (i === near ? dt / 1.15 : -dt * 2)); b.h.rotation.z = i === near ? Math.sin(R.t * 30) * .06 : 0; if (R.sel[i] >= 1) { R.sel = [0, 0, 0, 0, 0]; if (i === q.a) { good(2); snd.give(); R.ph = 'pull'; R.pl = 0; R.pt = 0; shout('tooth', ['就是它！快拔！', '就係佢喇！快啲拔！']); s.mood('sad'); } else { bad(); R.no.push(i); s.sq = 1; thud(.4); s.mood('wow'); shout('tooth', ['哎喲！不是這隻！再看線索！', '哎喲！唔係呢隻呀！睇多次啲線索！']); } } }); if (R.pt > 12) { R.pt = 6; const w = R.big.findIndex((b, i) => i !== q.a && !R.no.includes(i)); if (w >= 0 && R.no.length < 3) { R.no.push(w); shout('mo', ['讓我刪掉一隻。再看線索！', '等我刪走一隻。睇多次啲線索！']); } else R.sel[q.a] = 1; } return; }
    if (R.ph === 'pull') { hint('雙手舉高，用力向下拉！', 1); R.want = { flap: 1 }; const b = R.big[q.a]; b.h.position.y = -.06 - R.pl * .05 + Math.sin(R.t * 22) * .008; if (P.flap || R.pt > 7) { R.pl++; R.pt = Math.min(R.pt, 4); snd.boing(); s.sq = .6; thud(.25); big(['一！', '二！', '三！'][R.pl - 1] || '', 'gold'); if (R.pl >= 3) { b.out = .01; good(2); snd.pop(); snd.win(); s.mood('happy'); puff(b.sx, b.sy, 1, 0xffffff, 50, 10, .9); R.ph = 'new'; R.pt = 0; if (!R.q) shout('mo', ['拔掉了！後面那排會有新牙補上來！', '拔咗喇！後面嗰排會有新牙補上嚟！']); } } return; }
    if (R.ph === 'new') { hint(); if (R.pt > (R.q ? 1.2 : 3)) this.next(); }
  },
  hud: () => ['病人', (R.q + (R.ph === 'pull' || R.ph === 'new' ? .8 : R.ph === 'pick' ? .5 : .2)) / 2, `第 ${Math.min(2, R.q + 1)} 隻`]
};

/* ========== 五、小杯的派對：左右手做不同的事；水越來越熱 ========== */
const S_POLYP = {
  name: '小杯的派對', fig: ['US', 'UU', 'DS'], by: 'cup', brief: ['你就是珊瑚蟲！陽光來了舉高手，浮游生物來了伸平手。', '你就係珊瑚蟲！陽光嚟就舉高手，浮游生物嚟就伸平手。'],
  init() { setWater('reef'); useReef(90, .1); const c = R.c = actor('cup', 0, -1.15, 0, 1.55); R.H0 = lin(0xff8a6a); R.H1 = lin(0xf4f8f4); c.tint(R.H0); c.pm.opacity = .82; camTo(0, 1.6, 10.8, 0, .95, 0); camCut(); $('#cards').className = 'side'; R.al = [...Array(16)].map((_, i) => { const g = new T.Group(), b = new T.Mesh(SPH, sea({ vc: 0, color: 0xc8b030, shine: 80, em: .15 })); b.scale.setScalar(.21); g.add(b); for (const s of [-1, 1]) { const e = new T.Mesh(SPH, plain(0x1a1408)); e.position.set(s * .075, .04, .185); e.scale.setScalar(.034); g.add(e); } world.add(g); return { g, b, a: i / 16 * TAU, r: rnd(.35, .95), y: rnd(-.7, .4), out: 0 }; }); R.heat = 0; R.left = 0;
    /* 每拍一張：左手、右手分別是 U（陽光）、S（食物）、D（休息） */
    const P1_ = ['UD', 'DU', 'SD', 'DS', 'UU', 'SS'], P2_ = ['US', 'SU', 'UU', 'US', 'SU', 'SS', 'DS'], P3_ = ['US', 'SU', 'SS', 'UU', 'SU', 'US', 'SS', 'UU']; const b1 = lerp(1.65, 1.4, save.sk), b2 = b1 * .86, b3 = b1 * .72; let t = 2.2; R.N = []; for (const [L, b] of [[P1_, b1], [P2_, b2], [P3_, b3]]) { for (const c2 of L) { R.N.push({ t, c: c2, b, o: [] }); t += b; } t += 1; } R.end = t; R.j = 0; const sunM = glowMat(0xffd84a, 1.9), foodM = plain(0xff6f9a, { em: .3 }); for (const n of R.N) [0, 1].forEach(i => { const k = n.c[i]; if (k === 'D') return; const g = k === 'U' ? new T.Mesh(SPH, sunM) : mesh('sardine', foodM); g.scale.setScalar(k === 'U' ? .42 : .72); if (k === 'S') g.rotation.y = i ? -1.57 : 1.57; g.visible = false; world.add(g); n.o.push([g, i, k]); }); },
  begin() { shout('cup', ['左手和右手可以做不同的事啊！', '左手同右手可以做唔同嘢㗎！']); },
  at(i, k) { return k === 'U' ? [(i ? 1 : -1) * 1.75, 3.7] : [(i ? 1 : -1) * 3.5, .75]; },
  step(dt) {
    const c = R.c; for (const i of [0, 1]) (i ? c.R : c.L).set(P.hand[i].rx * 1.12, P.hand[i].ry * .95 + 1.15, .7); R.heat = damp(R.heat, smooth(R.end * .28, R.end * .9, R.t), 2, dt); setWater(R.heat > .3 ? 'hot' : 'reef', dt * .35 * (R.heat > .3 ? 1 : 1)); const gone = R.al.filter(a => a.out).length; c.tint(t3.copy(R.H0).lerp(R.H1, smooth(.1, .95, gone / 16))); c.mood(R.over ? 'sad' : R.heat > .75 ? 'sad' : R.heat > .4 ? 'scared' : 'happy'); whiten(.1 + R.heat * .8);
    /* 藻類：熱了就變紅、放出刺激物，一粒一粒離開 */
    R.al.forEach((a, i) => { a.a += dt * (.35 + R.heat * 1.2); const th = .42 + i / 16 * .55; if (!a.out && R.heat > th) { a.out = .01; snd.pop(); a.vx = Math.cos(a.a) * rnd(1, 2.4); a.vz = rnd(.5, 2); if (i === 0) shout('cup', ['太熱了！藻藻變得很刺激，我留不住它們！', '好熱呀！藻藻變到好刺激，我留唔住佢哋呀！']); } a.b.material.color.set(0xc8b030).lerp(t4.set(0xff5a2a), R.heat); if (a.out) { a.out += dt; a.g.position.x += a.vx * dt; a.g.position.y += 1.7 * dt; a.g.position.z += a.vz * dt; a.g.scale.setScalar(Math.max(0, 1 - a.out / 4)); } else a.g.position.set(Math.cos(a.a) * a.r * 1.18, .1 + a.y + Math.sin(R.t * 2 + i) * .1, Math.abs(Math.sin(a.a)) * .5 + .98); });
    if (R.t > R.nb) 0; const nb = Math.floor(R.t / .7); if (nb !== R.nb0) { R.nb0 = nb; tone(90, .12, 'sine', .22, .5); }
    for (const n of R.N) { const a = R.t - n.t; if (a < -1.25 || n.gone || n.ok) { if (n.ok) n.gone = 1; continue; } for (const [g, i, k] of n.o) { const [x, y] = this.at(i, k), u = clamp((a + 1.25) / 1.25); g.visible = true; if (k === 'U') g.position.set(x * lerp(2.1, 1, u), lerp(10, y, u), lerp(-3, .8, u)); else { g.position.set(x * lerp(3.6, 1, u), y + Math.sin(R.t * 5) * .15, lerp(-2, .8, u)); } } if (a > .45) { if (!n.ok) { R.bad++; R.combo = 0; for (const [g] of n.o) g.visible = false; } n.gone = 1; } }
    if (R.over) return; const n = R.N[R.j]; if (n) { const a = R.t - n.t; hint(POSN[n.c] || '', 1); cards([n.c, ...(R.N[R.j + 1] ? [R.N[R.j + 1].c] : [])], 0); if (a > -.9) R.want = { pose: n.c }; else R.want = {}; if (a > -.32 && !n.ok && poseHit(n.c)) { n.ok = 1; good(); snd.note(R.j % 7); for (const [g, i, k] of n.o) { const [x, y] = this.at(i, k); puff(x, y, 1, k === 'U' ? 0xffe27a : 0xff8fb0, 26, 7, .7); g.visible = false; if (!R.heat || R.heat < .35) pop(k === 'U' ? '陽光！' : '好吃！', x, y + .5, 1, 'good'); } } if (a > .45) R.j++; } else { R.want = {}; cards(); hint(); }
    if (R.t > R.end + 1.5) done('……');
  }, tail: 2.2, quiet: 1,
  hud: () => ['水溫', .15 + R.heat * .85, `${(28.5 + R.heat * 2.5).toFixed(1)}°C`]
};
const t3 = new T.Color(), t4 = new T.Color();

/* ========== 六、海底法庭：證據配對疑犯 ========== */
const S_COURT = {
  name: '海底法庭', fig: ['SD', 'UU', 'DS'], song: 'think', brief: ['每張放大照片，是誰留下的？用手臂指出來！', '每張放大相，係邊個留低㗎？用手臂指出嚟！'],
  E: [{ i: 'evA', c: ['一個一個小咬痕，旁邊的珊瑚肉還好好的。', '一啖一啖嘅細咬痕，隔籬啲珊瑚肉仲好好哋。'], a: 0, y: ['硬嘴巴一啄，就是一個印。是沙沙！', '硬嘴一啄，就一個印。係沙沙！'] }, { i: 'evC', c: ['整株都白了。但珊瑚蟲還在，只是變透明。', '成株都白晒。但啲珊瑚蟲仲喺度，只係變咗透明。'], a: 2, y: ['肉還在，藻類走了。是太熱的海水！', '啲肉仲喺度，藻類走咗。係太熱嘅海水！'] }, { i: 'evB', c: ['有一大片只剩骨頭，邊界很清楚。', '有一大片淨係得返骨，條界線好清楚。'], a: 1, y: ['肉被吃光了，兇手還在旁邊。是棘冠海星！', '啲肉俾佢食晒，兇手仲喺隔籬。係棘冠海星！'] }],
  init() { setWater('reef'); useReef(120, .75); actor('gran', -7.4, 1.5, -5, 1.3, .7); const s = actor('sand', -5.6, 2.9, -6.5, 1.1, .8); actor('fugu', 7.2, 2.6, -6, 1.1, -.6); camTo(0, 1.5, 10, 0, 1.2, 0); camCut(); R.i = -1; $('#mini').hidden = true; const e = $('#ask'); e.hidden = false; e.innerHTML = `<div class="evid"><img alt=""><p></p></div><div class="sus">${[['parrot', '鸚哥魚', '左手平舉'], ['cots', '棘冠海星', '雙手向上'], ['heat', '太熱的海水', '右手平舉']].map(([n, t, h], i) => `<div class="su"><i></i><img src="${IMG[n]}" alt=""><b>${t}</b><small>${h}</small></div>`).join('')}</div>`; R.el = e; R.su = [...e.querySelectorAll('.su')]; R.k = [0, 0, 0]; },
  begin() { this.next(); },
  next() { if (++R.i >= 3) { done('破案有望！'); return; } const q = this.E[R.i]; R.k = [0, 0, 0]; R.pt = 0; R.w = 0; R.el.querySelector('.evid img').src = IMG[q.i]; phr(R.el.querySelector('.evid p'), q.c[0]); R.su.forEach(s => s.className = 'su'); R.ph = 'go'; R.cs = Voice.say('gran', q.c); snd.whoosh(); },
  step(dt) { if (R.over) { R.el.hidden = true; return; } R.pt += dt; const q = this.E[R.i], C3 = ['SD', 'UU', 'DS']; if (R.ph === 'go') { hint('是誰留下的？', 1); R.want = R.pt > 1.5 ? { pose: C3[q.a] } : {}; if (R.pt > 1.4) C3.forEach((c, i) => { const on = poseHit(c) && !R.su[i].classList.contains('no'); R.k[i] = clamp(R.k[i] + (on ? dt / 1.0 : -dt * 2)); R.su[i].querySelector('i').style.height = R.k[i] * 100 + '%'; if (R.k[i] >= 1) { R.k = [0, 0, 0]; if (i === q.a) { good(2); snd.win(); R.su[i].classList.add('yes'); R.ph = 'ok'; R.pt = 0; phr(R.el.querySelector('.evid p'), q.y[0]); R.ys = Voice.say('gran', q.y); } else { bad(); R.su[i].classList.add('no'); R.w++; Voice.say('gran', ['再看清楚照片。', '睇清楚啲張相先。']); } } }); } else { hint(); R.want = {}; if (R.pt > Math.max(2.4, R.ys) && (!Voice.on || R.pt > R.ys + 2)) this.next(); } },
  hud: () => ['證據', (R.i + (R.ph === 'ok' ? 1 : 0)) / 3, `${Math.min(3, R.i + 1)}／3`]
};

/* ========== 故事 ========== */
const DIVE1 = async () => {
  const c = k => A[k]; log.length = 0; air = 600; playT = 0;
  stage3({ water: 'shallow', reef: 0, cast: [['sub', 0, .4, -7, 2.2, .5], ['gran', -3.6, .2, 0, 1.25, .6], ['mo', 0, -.4, .6, 1.05], ['fugu', 4, 1, -.5, .95, -.5]], song: 'hub', init() { C.sc = add3(school('sardine', 140, { at: [3, 4, -20], R: [10, 3, 6], size: .5 }), dt => C.sc.tick(dt)); } });
  await title('第一潛', '珊瑚褪色案');
  await lines([
    ['fugu', ['家人們！突發直播！珊瑚礁被鬼嚇到臉都白了！', '各位家人！突發直播！珊瑚礁俾鬼嚇到塊面都白晒！'], { m: 'wow', on() { c('fugu').puff = 1; snd.boing(); } }],
    ['gran', ['吹水，你怎麼知道是鬼？', '吹水，你點知係鬼呀？'], { m: 'sly' }],
    ['fugu', ['嗯……我朋友的表弟的朋友說的！', '嗯……我朋友嘅表弟嘅朋友講㗎！'], { m: 'scared', on() { c('fugu').puff = 0; snd.fart(.5); } }],
    ['gran', ['那不是證據。阿墨，我們自己去看看。', '噉唔係證據。阿墨，我哋自己落去睇下。'], { m: 'ok' }],
    ['gran', ['張開雙手的長度，叫做一噚。潛下去十噚吧！', '打開對手咁長，就叫做一噚。潛落去十噚啦！'], { on() { c('mo').pose([-2, .1], [2, .1]); } }]
  ]);
  await play(S_BEAT);
  stage3({ cast: [['mo', -1.7, -.3, 0, 1.2, .2], ['gran', 2.9, .3, -.5, 1.25, -.5]], at: 10, init() { c('mo').skin(0x6f7466, 0x4c5a5a, 3); } });
  await lines([
    ['mo', ['啊！我的紅色呢？誰偷了我的紅色？', '呀！我嘅紅色呢？邊個偷咗我嘅紅色呀？'], { m: 'wow' }],
    ['gran', ['沒有人偷。紅光最先被海水吸收，所以越深越看不到紅色。', '冇人偷。紅光最先俾海水吸走，所以越深就越睇唔到紅色。'], { m: 'ok' }],
    ['gran', ['開燈就看得見。眼睛看到的，不一定是全部。', '開燈就見返喇。對眼見到嘅，未必係全部。'], { on() { flash(0xfff2c8, .5); c('mo').skin(); snd.give(); c('mo').mood('happy'); } }]
  ]);
  await play(S_RUN);
  { const k = await choose('mo', ['最後的秘密規則，是什麼？', '最後嗰個秘密規則，係咩呀？'], [['收圓形的', '收圓形嘅', IMG.brain], ['收白色的', '收白色嘅', IMG.stag]], { ok: 0 }); stage3({ cast: [['mo', -1.2, -.3, 0, 1.2, 0], ['sand', 3.2, .8, -1.5, 1.25, -.9]], at: 30, white: .8 }); await lines([['mo', k === 0 ? ['對！猜一猜，試一試，錯了就改。科學家也是這樣做的。', '啱！估下、試下，錯咗就改。科學家都係噉做㗎。'] : ['是圓形！有幾次白色的也會「噗」，那就是線索。', '係圓形！有幾次白色都會「噗」，嗰個就係線索喇。'], { m: 'happy' }]]); }
  await lines([
    ['fugu', ['看！鸚哥魚沙沙在咬珊瑚！兇手就是她！', '睇！鸚哥魚沙沙喺度咬珊瑚！兇手就係佢！'], { on() { const f = actor('fugu', -6, 2.4, -2, .85, .8); f.puff = 1; f.mood('angry'); C.focus = 'sand'; } }],
    ['sand', ['我在刮海藻，順便吞了些石頭，然後……', '我喺度刮海藻，順便吞埋啲石，跟住……'], { m: 'sly' }],
    ['sand', ['變成雪白的細沙！你玩的沙灘，可能是我的便便。', '就變成雪白嘅幼沙！你玩開嘅沙灘，可能係我啲便便嚟㗎。'], { m: 'happy', on() { snd.fart(1); poop(); } }],
    ['mo', ['嘔……等等，剛才那片鰭……又來了！', '嘔……等陣，頭先嗰塊鰭……又嚟喇！'], { m: 'scared', on() { shadow(); c('sand').mood('scared'); } }]
  ]);
  await play(S_HIDE);
  stage3({ water: 'cut', cast: [['mo', -4.1, -.6, 1.6, .9, .6], ['tooth', 1.5, .9, -5.5, 2.3, -.2]], at: 60, white: .6, song: 'sneak', init() { c('tooth').mood('angry'); c('tooth').open = .5; } });
  await lines([
    ['tooth', ['別躲了。我找你們，找了很久……', '唔使匿喇。我搵你哋，搵咗好耐喇……'], { on() { snd.roar(); thud(.6); } }],
    ['tooth', ['嗚……我牙痛！這裏是不是清潔站？', '嗚……我牙痛呀！呢度係咪清潔站呀？'], { m: 'sad', on() { c('tooth').open = .2; playSong('silly'); } }],
    ['mo', ['原來牠真的會排隊等小魚清潔口腔。樣子兇，不等於壞。', '原來佢真係會等啲細魚幫佢清潔個口。個樣惡，唔等於壞。'], { m: 'happy' }]
  ]);
  await play(S_TOOTH);
  { const k = await choose('tooth', ['平均每年，鯊魚令大約六個人死亡。人類每年捕殺多少條鯊魚？', '平均每年，鯊魚令大約六個人死亡。噉人類每年捕殺幾多條鯊魚？'], [['約八千條'], ['約八千萬條']], { ok: 1 }); stage3({ cast: [['mo', -3.6, -.4, 1, 1, .5], ['tooth', 1.6, .8, -5, 2.2, -.2]], at: 60, white: .7, init() { c('tooth').mood('happy'); } }); await lines([['tooth', [k ? '對，大約八千萬條。到底誰應該怕誰？' : '是八千萬條，大約是你猜的一萬倍。誰應該怕誰？', k ? '啱，大約八千萬條。到底邊個應該怕邊個呀？' : '係八千萬條，大約係你估嘅一萬倍。邊個應該怕邊個呀？'], { m: 'sad' }], ['tooth', ['作為診金，我告訴你：那邊的水，熱得不正常。', '當係診金，我話你知：嗰邊啲水，熱得好唔正常。'], { m: 'sly' }]]); }
  stage3({ cast: [['cup', 0, -.9, 0, 1.45, 0], ['mo', -4.9, .3, -1.4, .8, .7]], at: 90, white: .1, cam: [0, 1.5, 9.6, 0, .8, 0], song: 'play', init() { c('cup').tint(lin(0xff8a6a)); } });
  await lines([
    ['cup', ['嗨！把你縮小了一千倍！我是珊瑚蟲小杯。', '嗨！縮細咗你一千倍喇！我係珊瑚蟲小杯。'], { m: 'happy' }],
    ['cup', ['珊瑚不是石頭，也不是植物。我們是動物！', '珊瑚唔係石頭，亦唔係植物。我哋係動物嚟㗎！'], { m: 'wow' }],
    ['cup', ['我身體裏住了藻藻。它們曬太陽煮飯給我吃，還給我顏色！', '我個身入面住咗啲藻藻。佢哋曬太陽煮飯俾我食，仲俾埋顏色我！'], { m: 'happy' }]
  ]);
  await play(S_POLYP);
  stage3({ water: 'hot', cast: [['cup', 0, -.9, 0, 1.45, 0], ['mo', -4.9, .3, -1.4, .8, .7]], at: 90, white: .9, cam: [0, 1.5, 9.6, 0, .8, 0], song: 'think', init() { c('cup').tint(lin(0xf4f8f4)); c('cup').pm.opacity = .6; c('cup').mood('sad'); c('mo').mood('sad'); } });
  await lines([
    ['cup', ['藻藻走了，我就變白了。我還沒有死，只是很餓。', '藻藻走咗，我就變白喇。我未死㗎，只係好肚餓。'], { m: 'sleepy' }],
    ['cup', ['你已經做得很好。只是，熱的是整個海。', '你已經做得好好㗎喇。只不過，熱嘅係成個海。'], { m: 'sad' }],
    ['cup', ['如果水快點涼回來，藻藻就有機會回家。', '如果啲水快啲涼返，藻藻就有機會返屋企。'], { m: 'ok', on() { snd.give(); } }]
  ]);
  await play(S_COURT);
  stage3({ cast: [['gran', -3.7, .5, 0, 1.25, .55], ['mo', 0, -.4, .6, 1], ['fugu', 3.8, .9, -.4, 1, -.5]], at: 120, white: .75, song: 'think' });
  await lines([['fugu', ['兇手只有一個！十株白珊瑚，都是同一個人做的！', '兇手得一個！十株白珊瑚，都係同一個人做㗎！'], { m: 'angry', on() { c('fugu').puff = 1; } }]]);
  { const k = await choose('gran', ['紀錄：1 株有咬痕，2 株被吃光，7 株熱到褪色。吹水說得對嗎？', '紀錄：一株有咬痕，兩株俾人食晒，七株熱到褪色。吹水講得啱唔啱？'], [['對，兇手只有一個', '啱，兇手得一個'], ['不對，不止一個原因', '唔啱，唔止一個原因']], { ok: 1 }); $('#cap').hidden = true; await lines([['gran', k ? ['對。一件事可以有幾個原因，而最大的原因是太熱。', '啱。一件事可以有幾個原因，而最大嘅原因係太熱。'] : ['數一數：三種痕跡，三個原因。最大的原因是太熱。', '數下先：三種痕跡，三個原因。最大嘅原因係太熱。'], { m: 'ok', on() { c('fugu').puff = 0; c('fugu').mood('sad'); snd.fart(.4); } }]]); }
  { const k = await choose('gran', ['想更肯定是水太熱，下一步應該查什麼？', '想更加肯定係啲水太熱，下一步應該查咩？'], [['問更多魚的意見', '問多啲魚嘅意見'], ['看這幾個月的水溫', '睇呢幾個月嘅水溫']], { ok: 1 }); await lines([['gran', k ? ['沒錯！很多人這樣說，不等於是真的。要看紀錄。', '冇錯！好多人噉講，唔等於係真。要睇紀錄。'] : ['可是，很多人這樣說，也可能一起說錯。要看紀錄。', '不過，好多人噉講，都可能一齊講錯㗎。要睇紀錄。']], ['mo', ['水溫比平時夏天最熱還高一度，已經六個星期！', '水溫比平時夏天最熱仲高一度，已經六個禮拜喇！'], { m: 'wow' }]]); }
  { const k = await choose('gran', ['最後一題，沒有標準答案。應該把耐熱的珊瑚搬來這裏種嗎？', '最後一題，冇標準答案。應唔應該將啲耐熱嘅珊瑚搬嚟呢度種？'], [['應該，救急要緊', '應該，救急緊要'], ['不應該，先想清楚', '唔應該，諗清楚先']]); save.votes.d1 = k; persist(); await lines([['gran', k === 0 ? ['有道理。但也有人擔心，新來的會搶走原居民的家。你怎麼看？', '有道理。但係都有人擔心，新嚟嘅會搶咗原居民個屋企。你點睇？'] : ['有道理。但也有人擔心，想得太久，就來不及救了。你怎麼看？', '有道理。但係都有人擔心，諗得太耐，就趕唔切救喇。你點睇？'], { m: 'ok' }], ['fugu', ['家人們，更正一下。不是鬼，是太熱。對不起，我沒有查證。', '各位家人，更正返。唔係鬼，係太熱。對唔住，我冇查證。'], { m: 'sad' }]]); }
  await wait(.3); playSong(null); snd.bloop(); thud(.9); await wait(2.2);
  await lines([['mo', ['那是什麼聲音？從很深、很深的地方傳來……', '嗰個係咩聲？喺好深、好深嘅地方傳嚟……'], { m: 'scared' }], ['fugu', ['一定是……海怪！', '一定係……海怪！'], { m: 'wow', on() { c('fugu').puff = 1; snd.boing(); } }], ['gran', ['你怎麼知道？', '你點知呀？'], { m: 'sly' }]]);
  save.done.d1 = 1; persist(); await idCard(); await rest(180);
};
async function title(a, b) { const e = $('#card'); e.hidden = false; e.innerHTML = `<p>${a}</p><h2>${b}</h2>`; snd.gong(.25); await wait(2.1); e.hidden = true; }
function poop() { const s = A.sand.g.position; for (let i = 0; i < 90; i++) { puff(s.x + 1.7, s.y + .1, s.z - .6, 0xfff2d0, 1, 2.5, .55, 2.4); const k = pt.i * 3; pt.v[k] += 1.4 + rnd(1.5); pt.v[k + 1] -= rnd(1.6); } }
function shadow() { const s = actor('tooth', 16, 4.2, -17, 2.4, -1.57); s.mood('angry'); tone(55, .5, 'sawtooth', .2, .9); tone(58, .5, 'sawtooth', .2, .9, .5); ticks.push(dt => { s.g.position.x -= dt * 5; }); setWaterSoon = 'dusk'; }
let setWaterSoon = '';
Object.assign(snd, { bloop() { if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(34, t); o.frequency.exponentialRampToValueAtTime(130, t + 1.7); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.9, t + .5); g.gain.exponentialRampToValueAtTime(.0001, t + 2.1); o.connect(g).connect(master); o.start(t); o.stop(t + 2.2); noise(1.8, 90, .5, .6, 2.5); } });

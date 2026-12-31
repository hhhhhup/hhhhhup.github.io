/* 第一案：大鐘失聲案。每句台詞＝[書面語, 廣東話口語] */
const IMG = {}, icon = n => `<img src="${IMG[n]}" alt="">`;
const makeImgs = () => {
  const one = (n, o = {}) => shot(g => { const m = mesh(n, felt({})); m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); g.add(m); if (n === 'lamp') g.add(mesh('lampglow', felt({ em: 1 }))); }, o.bg || 0x3c4a86, 300, o.box ? { box: o.box } : {}); const V3 = (x, y, z) => new T.Vector3(x, y, z); IMG.lamp = one('lamp', { box: new T.Box3(V3(-.5, 2.2, -.3), V3(.5, 4.1, .3)) }); IMG.post = one('post', { ry: .3 }); IMG.sign = one('sign', { box: new T.Box3(V3(-1.4, 1.2, -.2), V3(1.4, 3.3, .2)) }); IMG.shades = one('shades', { rx: .25, ry: .35, bg: 0xf3dfb4 }); IMG.feather = one('feather', { rz: -.5, bg: 0xf3dfb4 });
  for (const [k, bg] of [['cat', 0x8a4a86], ['goo', 0x3a7ca8], ['owl', 0x5a4a9c], ['wat', 0x4a5c94], ['fox', 0x2c7a78]]) { const f = new Folk(k); f.sh.visible = false; if (k === 'owl') f.mood('sly'); if (k === 'cat') f.mood('angry'); for (let i = 0; i < 40; i++) f.tick(.05); IMG[k] = shot(g => g.add(f.g), bg, 300, { box: new T.Box3(new T.Vector3(-.7, 1.25, -.4), new T.Vector3(.7, 3.0, .5)) }); }
  IMG.foot = track('owl').url;
};
/* 玩家的狐狸：跟着骨架 */
const me = (x, y, z, s, ry) => { const f = actor('fox', x, y, z, s, ry); return f; };

/* ========== 一、看穿來客：手就是放大鏡 ========== */
const S_LOOK = {
  name: '看穿來客', tool: '放大鏡', fig: ['UD', 'DU'], song: 'think', brief: ['伸出一隻手，就是放大鏡。找出三個線索！', '伸一隻手出嚟，就係放大鏡。搵出三個線索！'],
  C: [{ k: 'cuff', t: ['袖口磨得發亮！手臂常常擦着桌子。', '衫袖磨到發光！手臂成日擦住張枱。'], n: '袖口發亮', h: ['看看他的袖口！', '望下佢個衫袖口！'] }, { k: 'ink', t: ['手指有藍色的墨水。', '手指有藍色嘅墨水。'], n: '手指有墨水', h: ['看看他的手指！', '望下佢啲手指！'] }, { k: 'quill', t: ['耳朵旁邊夾着一支羽毛筆！', '耳仔側邊夾住支羽毛筆！'], n: '耳邊有筆', h: ['看看他的耳朵！', '望下佢隻耳仔！'] }],
  init() {
    useSet('room'); const s = R.o = actor('sqr', 0, 0, 1.2, 1.12, 0); s.mood('scared'); s.pose([-1.25, 1.55, .55], [1.3, 1.25, .55]); camTo(0, 2.35, 6.7, 0, 2.05, 0); camCut(); Post.U2.uLens.value.set(.5, .5, .205, 1); PT.x = .5; PT.y = .42; R.found = []; R.k = [0, 0, 0, 0]; R.done = [];
    /* 線索模型 */
    const ink = new T.Group(); for (const [x, y, z, r] of [[0, .30, .08, .055], [-.07, .24, .09, .045], [.05, .2, .11, .035], [.075, .32, .05, .03]]) { const m = new T.Mesh(SPH, plain(0x1c4fd8, { shine: 60 })); m.position.set(x, y, z); m.scale.setScalar(r); ink.add(m); } s.arms[0].hg.add(ink); R.ink = ink; const cuff = halo(0xffffff, .5, .9); s.arms[1].hg.add(cuff); cuff.position.set(0, -.12, .12); R.cuff = cuff;
    const q = R.quill = mesh('feather', felt({ vc: 0, color: 0xf6f2ff })); q.scale.setScalar(.52); q.position.set(.62, .98, .16); q.rotation.set(0, -.2, -.45); s.hd.add(q); const cr = R.crumb = new T.Group(); for (let i = 0; i < 9; i++) { const m = new T.Mesh(SPH, plain(i % 3 ? 0xf0c070 : 0x9a5a2a, { hard: 0 })); m.position.set(rnd(-.22, .22), rnd(.62, 1.05), .62 + rnd(-.02, .03)); m.scale.setScalar(rnd(.02, .045)); cr.add(m); } s.b.add(cr);
    R.pos = [() => { cuff.getWorldPosition(t1); return t1; }, () => { ink.getWorldPosition(t1); t1.y += .1; return t1; }, () => { q.getWorldPosition(t1); return t1; }, () => { t1.set(0, .95, 1.95); return t1; }];
    $('#ev').hidden = false; this.list();
  },
  list() { $('#ev').innerHTML = `<b>線索 ${R.found.length}／3</b>` + R.found.map(i => `<p>${this.C[i].n}</p>`).join(''); },
  tip(n) { const i = [0, 1, 2].find(i => !R.done[i]); if (i === undefined) return; if (n > 2) R.k[i] = 1; R.glow = i; R.gt = 3.5; return this.C[i].h; },
  step(dt) {
    const p = pointer(dt), L = Post.U2.uLens.value, s = R.o; L.x = p.x; L.y = p.y; s.look(clamp((p.x - .5) * 3, -1, 1), clamp((p.y - .55) * 2.4, -1, 1)); s.sq = Math.max(s.sq, 0); R.want = {}; if (R.over) { L.w = 0; return; } hint('用手移動放大鏡'); R.gt = Math.max(0, (R.gt || 0) - dt); R.cuff.material.opacity = .35 + .35 * Math.sin(clock * 5); if (R.gt && Math.random() < dt * 14) { const q = R.pos[R.glow](); puff(q.x, q.y, q.z + .3, 0xffe27a, 1, .8, .16, .8); }
    let near = 9; R.pos.forEach((f, i) => { if (R.done[i]) return; const q = f(), c = scr(q.x, q.y, q.z), d = sdist(c, [p.x, p.y]); const on = d < .085; R.k[i] = clamp(R.k[i] >= 1 ? 1 : R.k[i] + (on ? dt / .8 : -dt)); if (i < 3) near = Math.min(near, d); if (!R.want.hand && i < 3) R.want = { hand: pointTo(c[0], c[1]) };
      if (R.k[i] >= 1) { R.done[i] = 1; puff(q.x, q.y, q.z + .3, i < 3 ? 0xffe27a : 0xffa060, 26, 3, .3, .8); if (i < 3) { good(2); snd.glass(); R.found.push(i); this.list(); pop('線索！', q.x, q.y + .5, q.z, 'good'); shout('wat', this.C[i].t, 1.6); s.mood('wow'); if (R.found.length === 3) { R.fin = 1; } } else { snd.fart(.3); s.mood('happy'); shout('wat', ['餅乾碎。這只證明他嘴饞！', '餅乾碎。呢個只係證明佢為食！'], 1.6); } } });
    R.bp = (R.bp || 0) - dt; if (R.bp < 0 && near < .5) { R.bp = clamp(near * 1.6, .16, .8); snd.tick(clamp(1 - near * 1.6, .15, 1)); } if (R.fin) { R.fin += dt; if (R.fin > 2.6) done('看穿了！'); }
  },
  end() { Post.U2.uLens.value.w = 0; $('#ev').hidden = true; },
  hud: () => ['線索', R.found.length / 3, `${R.found.length}／3`]
};

/* ========== 二、屋頂飛奔：跟着對的腳印 ========== */
const S_ROOF = {
  name: '屋頂飛奔', tool: '腳印圖鑑', fig: ['K', 'J', 'SS'], song: 'run', brief: ['左右避開，蹲下、跳起。跟着對的腳印走！', '左右避開，踎低同跳起。跟住啱嘅腳印走！'],
  init() {
    useSet('roofs'); const o = R.o = me(0, 0, 0, .95); o.yaw = o.YAW = Math.PI; o.run = 1; R.sky = skyline(0, -92, 1.5, 12); R.sky.position.y = -9; camTo(0, 3.5, 8.4, 0, 1.9, -8); camCut(); R.s = 0; R.v = 0; R.hx = 0; R.hy = 0; R.vy = 0; R.E = []; R.rule = 0; R.pow = 0; R.moon = 0;
    const L = [['C'], ['p', 'web', 'dog'], ['T'], ['p', 'crow', 'web'], ['L'], ['rule', 1], ['p', 'dog', 'cat'], ['J'], ['p', 'cat', 'dog'], ['T'], ['R'], ['rule', 2], ['p', 'owl', 'crow'], ['J'], ['p', 'web', 'owl'], ['C'], ['p', 'crow', 'owl']];
    let s = 44; for (const q of L) { if (q[0] === 'rule') { R.E.push({ s: s - 14, k: 'rule', n: q[1] }); s += q[1] === 2 ? 46 : 26; continue; } this.ent(q, s); s += q[0] === 'p' ? 33 : 31; } R.gap = s + 6; R.end = R.gap;
  },
  ent(q, s) {
    const k = q[0], g = new T.Group(), e = { s, k, g, q, tick: [] }; g.visible = false; const M = (n, x, y, z, c = 1, ry = 0, m) => { const o = mesh(n, m || mat('plain', {})); o.position.set(x, y, z); o.scale.setScalar(c); o.rotation.y = ry; g.add(o); return o; };
    if (k === 'p') { e.it = [q[1], q[2]].map((a, i) => { const h = new T.Group(); h.position.set(i ? 2.75 : -2.75, 1.7, 0); const m = mesh('panel', mat('plain', {})); h.add(m); const t = new T.Mesh(new T.PlaneGeometry(2.05, 2.05), new T.MeshBasicMaterial({ map: track(a), color: 0xffffff })); t.position.set(0, .45, .12); h.add(t); const l = halo(0xffc070, 5, .22); l.position.set(0, .4, -.3); h.add(l); g.add(h); return { a, h }; }); }
    if (k === 'L' || k === 'R') { const d = k === 'L' ? -1 : 1; M('chimney', d * 3.6, -.05, 0, 1.15); M('chimney', d * 1.5, -.05, -.3, 1.25, .1); this.bird(g, e, d * 1.5, 2.95, .3); }
    if (k === 'C') { M('chimney', 0, -.05, 0, 1.35, .05); this.bird(g, e, -.5, 3.2, .4); this.bird(g, e, .55, 3.2, .4); }
    if (k === 'T') { M('laundry', 0, .1, 0, 1); for (const [n, x, c] of [['shirt', -3.6, 0x5fb8d8], ['undies', -1.55, 0], ['shirt', .5, 0xf2b84a], ['undies', 2.4, 0], ['shirt', 4.1, 0xe87a8a]]) { const m = M(n, x, 3.12, 0, 1.12, 0, c ? felt({ color: c }) : felt({})); e.tick.push(() => { m.rotation.x = Math.sin(clock * 3 + x) * .22; }); } }
    if (k === 'J') M('snowpile', 0, 0, 0, 1);
    world.add(g); R.E.push(e);
  },
  bird(g, e, x, y, z) { const b = new T.Group(), m = mesh('pigeon', mat('plain', {})); b.add(m); const w = [1, -1].map(s => { const q = mesh('pwing', mat('plain', {})); q.position.set(s * .12, .42, 0); q.scale.x = s; q.material = mat('pw', { side: T.DoubleSide }); b.add(q); return q; }); b.position.set(x, y, z); b.scale.setScalar(1.2); b.rotation.y = rnd(-1, 1); g.add(b); let f = 0; e.tick.push(dt => { if (e.z > -16) f += dt; if (f) { b.position.y += dt * 4.5; b.position.x += dt * (x < 0 ? -3 : 3) * (.5 + f); } w.forEach((q, i) => { q.rotation.z = (i ? -1 : 1) * (f ? Math.sin(clock * 28) * .9 : -1.35); q.scale.setScalar(f ? 1 : .8); q.scale.x *= i ? -1 : 1; }); }); },
  RT: [['跟着鵝的腳印！腳趾之間有皮膜。', '跟住鵝嘅腳印！腳趾之間有塊皮膜。'], ['現在跟着貓！貓走路時會收起爪。', '而家跟住隻貓！貓行路嗰陣會收埋啲爪。'], ['鐘樓的神秘腳印！記住它！', '鐘樓嘅神秘腳印！記住佢！']], RH: ['跟：有皮膜的', '跟：沒有爪痕的', '跟：神秘腳印'], OK: ['web', 'cat', 'owl'],
  begin() { shout('wat', this.RT[0], 2); this.card('web', 2.6); },
  card(k, t) { const e = $('#look'); e.hidden = false; e.innerHTML = `<img src="${track(k).url}" alt="">`; R.ct = t; },
  tip() { R.show = 4; this.card(this.OK[R.rule], 2); return [['看清楚：趾間要有皮膜！', '睇清楚：腳趾之間要有皮膜！'], ['看清楚：腳趾前面不可以有爪痕！', '睇清楚：腳趾前面唔可以有爪痕！'], ['兩趾向前，兩趾向後！', '兩隻腳趾向前，兩隻向後！']][R.rule]; },
  step(dt) {
    const o = R.o; if (R.ct > 0) { R.ct -= dt; if (R.ct <= 0) $('#look').hidden = true; } if (R.leap) return this.leap(dt); const run = R.s > R.gap; R.v = damp(R.v, run ? 5 + P.run * 6 : lerp(13.5, 18, save.sk) + R.t * .05, 2.5, dt); R.s += R.v * dt; setG.roofs.scroll(R.s); R.hx = damp(R.hx, P.move * 3.7, 10, dt); if (P.jump && R.hy <= .01 && !run) { R.vy = 9.4; snd.jump(); } R.vy -= 21 * dt; R.hy = Math.max(0, R.hy + R.vy * dt); if (R.hy <= 0) R.vy = Math.max(0, R.vy); o.follow(P); if (!P.up[0] && !P.up[1]) o.rest(); o.duck = P.duck; o.hop = R.hy; o.roll = damp(o.roll, P.move * .28, 6, dt); o.g.position.set(R.hx, 0, 0); o.run = R.hy > .1 || P.duck > .4 ? 0 : 1; camTo(R.hx * .35, 3.5 + R.hy * .15, 8.4, R.hx * .4, 1.9, -8, 8); const sb = Math.floor(clock * 7); if (sb !== R.sb && o.run) { R.sb = sb; snd.step(sb); if (Math.random() < .5) puff(R.hx, .1, .4, 0xdfe8ff, 2, 1.4, .3, .5); }
    R.sky.position.z = lerp(-92, -58, clamp(R.s / R.gap)); R.hurt = Math.max(0, (R.hurt || 0) - dt); o.g.visible = !(R.hurt > 0 && Math.sin(R.t * 40) > .4); R.want = {}; let nx = null; const okI = a => a === this.OK[R.rule];
    for (const e of R.E) { const z = e.z = -(e.s - R.s); if (e.g && z > 13) e.g.visible = false; if (e.dead) { if (e.g && z < 13) { e.g.position.z = z; e.tick.forEach(f => f(dt)); } continue; }
      if (e.k === 'rule') { if (z > 0) { e.dead = 1; R.rule = e.n; snd.gong(.18); shout('wat', this.RT[e.n], 2); this.card(this.OK[e.n], e.n === 2 ? 2.6 : 2); R.idle = 0; } continue; }
      if (z < -88) continue; e.g.visible = true; e.g.position.z = z; e.tick.forEach(f => f(dt)); if (!nx && z < 0) nx = e;
      if (z > -.6) { if (e.k === 'p') { const i = R.hx > 0 ? 1 : 0, it = e.it[i]; if (Math.abs(R.hx - it.h.position.x) < 2.2) { e.dead = 1; it.h.visible = false; const y = okI(it.a); puff(it.h.position.x, 2, 0, y ? 0xffe27a : 0x8a7aa0, 34, 9, .6, .7); if (y) { good(); snd.give(); pop('跟對了！', R.hx, 3.4, 0, 'good'); } else { R.bad++; R.combo = 0; snd.nope(); pop({ dog: '這是狗！', crow: '這是烏鴉！', cat: '這是貓！', web: '這是鵝！', owl: '不是這個！' }[it.a], R.hx, 3.4, 0, 'bad'); o.mood('dizzy'); } } else if (z > .8) { e.dead = 1; R.combo = 0; } }
        else { const free = e.k === 'L' ? R.hx > .4 : e.k === 'R' ? R.hx < -.4 : e.k === 'C' ? Math.abs(R.hx) > 1.45 : e.k === 'T' ? P.duck > .35 : R.hy > .5; if (!free) { e.dead = 1; bad(); R.hurt = 1.1; thud(.6); flash(0xffd0a0, .3); R.v *= .45; o.mood('dizzy'); o.sq = 1; if (e.k === 'T') { const u = mesh('undies', felt({})); u.scale.setScalar(.95); u.position.set(0, 1.35, .15); u.rotation.x = -.35; o.hd.add(u); setTimeout(() => o.hd.remove(u), 2600); pop('內褲蓋頭！', R.hx, 3.6, 0, 'bad'); snd.fart(.4); } else pop(pick(['哎喲！', '好痛！', '撞到了！']), R.hx, 3.4, 0, 'bad'); } else if (z > .5) { e.dead = 1; R.ok++; R.combo++; R.best = Math.max(R.best, R.combo); R.idle = 0; snd.whoosh(); if (e.k === 'C') pop('好險！', R.hx, 3.2, 0, 'good'); } } } }
    if (o.m !== 'ok' && Math.random() < dt) o.mood('ok');
    if (nx && !run) { const d = -nx.z, H = { L: '向右閃！', R: '向左閃！', C: '走兩邊！', T: '蹲下！', J: '跳！' }; if (nx.k === 'p') { R.want = { move: (okI(nx.it[0].a) ? -1 : 1) * .75 }; hint(this.RH[R.rule]); } else { if (d < 30) hint(nx.k === 'J' && d > R.v * .62 ? '準備跳……' : H[nx.k], 1); else hint(this.RH[R.rule]); R.want = nx.k === 'L' ? { move: .65 } : nx.k === 'R' ? { move: -.65 } : nx.k === 'C' ? { move: .75 } : nx.k === 'T' ? d < 20 ? { duck: 1 } : {} : d < R.v * .42 ? { jump: 1 } : {}; if (nx.k === 'J' && d < R.v * .62 && !nx.said) { nx.said = 1; snd.tang(); } } }
    /* 最後一跳：先原地跑儲力，再跳過大街 */
    if (run) { R.idle = 0; if (!R.rs) { R.rs = R.t; shout('wat', ['前面沒有路了！原地跑，儲夠力就跳！', '前面冇路喇！原地跑，儲夠力就跳！'], 2); } R.pow = clamp(R.pow + (P.run > .3 ? dt * .3 : -dt * .06)); const full = R.pow >= 1 || R.t - R.rs > 13; hint(full ? '跳呀！' : '原地跑！儲力！', 1); R.want = full ? { jump: 1 } : { run: 1 }; if (P.run > .3 && Math.random() < dt * 8) puff(R.hx, .2, .5, 0xffe27a, 2, 3, .3, .5); if (full && (P.jump || R.t - R.rs > 17)) { good(3); R.leap = .01; R.x0 = R.hx; o.rest(); o.run = 0; snd.jump(); snd.boost(); big('飛呀！', 'gold'); playSong(null); } }
  },
  leap(dt) { const o = R.o; R.leap += dt * .62; const k = clamp(R.leap / 1.5); o.hop = Math.sin(k * Math.PI) * 6.2 + k * 3; o.follow(P); o.g.position.set(lerp(R.x0, 2.5, k), 0, -k * 26); o.roll = Math.sin(k * 5) * .3; o.lean = -.35; setG.roofs.position.y = -k * 6; camTo(-3 + k * 4, 5.4 + k * 2.5, 6 - k * 17, 1 + k * 1.5, 4.5 + k * 3, -16 - k * 26, 4); R.sky.position.z = -58 + k * 8; hint('張開雙手飛！', 1); R.want = { pose: 'SS' }; if (Math.random() < dt * 30) puff(o.g.position.x, o.hop + 1, o.g.position.z, 0xdfe8ff, 2, 2, .3, .8); if (k >= 1 && !R.over) { snd.bang(); thud(.8); flash(0x15102a, 1); done('到鐘樓了！'); } },
  end() { $('#look').hidden = true; },
  hud: () => R.s > R.gap ? ['力量', R.pow, `${Math.round(R.pow * 100)}%`] : ['路程', R.s / R.end, `連對 ${R.combo}`]
};

/* ========== 三、黑暗鐘樓：提燈搜證 ========== */
const S_TOWER = {
  name: '黑暗鐘樓', tool: '提燈', fig: ['UD', 'DU', 'K'], song: 'sneak', brief: ['用手移動燈光，找出四件證物。鐘錘來了就蹲下！', '用手移動燈光，搵出四件證物。鐘錘嚟到就踎低！'],
  C: [{ k: 'foot', p: [-2.9, .25, -.6], n: '神秘腳印', t: ['腳印！兩趾向前，兩趾向後，還有爪痕。', '腳印！兩隻腳趾向前，兩隻向後，仲有爪痕。'], h: ['看看左邊的地板！', '望下左邊嘅地板！'] }, { k: 'shades', p: [-5.35, 2.05, -2.9], n: '太陽眼鏡', t: ['太陽眼鏡？冬天大霧，誰會戴這個？', '太陽眼鏡？冬天大霧，邊個會戴呢樣嘢？'], h: ['看看木箱上面！', '望下木箱上面！'] }, { k: 'feather', p: [4.3, 5.35, -2.9], n: '黑色羽毛', t: ['一根黑色的羽毛，卡在齒輪上。', '一條黑色嘅羽毛，卡咗喺齒輪上面。'], h: ['看看右邊的齒輪！', '望下右邊嘅齒輪！'] }, { k: 'paper', p: [3.6, 1.3, -1.2], n: '跳舞小人紙條', t: ['紙條上畫了很多跳舞小人！是密碼！', '張紙條畫咗好多跳舞公仔！係密碼嚟㗎！'], h: ['看看右邊的地上！', '望下右邊嘅地下！'] }],
  D: [{ k: 'bat', p: [-1.9, 5.5, -.6], w: 'bat', t: ['關燈呀！我正在睡覺！', '熄燈呀！我瞓緊覺呀！'] }, { k: 'cheese', p: [1.0, .35, .9], w: 'wat', t: ['芝士！這是重要證物……我先吃掉它。', '芝士！呢個係重要證物……等我食咗佢先。'] }],
  init() {
    useSet('tower'); const f = R.o = me(0, -.2, 4.6, .72); f.yaw = f.YAW = Math.PI; camTo(0, 2.9, 9.6, 0, 3.0, 0); camCut(); const U = Post.U2.uSpot.value; U.set(.5, .4, .30, 1); R.dk = 1; R.lan = mesh('lantern', mat('plain', {})); R.lan.scale.setScalar(.9); f.arms[1].hg.add(R.lan); R.lan.position.y = .1; const gl = halo(0xffc060, 1.6, .9); gl.position.y = -.12; R.lan.add(gl);
    R.k = []; R.done = []; R.n = 0; R.it = [...this.C, ...this.D].map((c, i) => { const g = new T.Group(); g.position.set(...c.p); let m; if (c.k === 'foot') { m = new T.Group(); for (const [x, z, r] of [[0, 0, 0], [1.15, -1.3, .1], [.1, -2.5, -.1]]) { const q = new T.Mesh(new T.PlaneGeometry(1.25, 1.9), new T.MeshBasicMaterial({ map: track('owl'), transparent: true, blending: T.MultiplyBlending, premultipliedAlpha: true, depthWrite: false })); q.rotation.set(-Math.PI / 2, 0, r); q.position.set(x, -.22, z); m.add(q); } } else { m = mesh(c.k, felt({ side: T.DoubleSide })); m.scale.setScalar({ shades: 1.5, feather: 1.25, paper: 1.35, bat: 1.25, cheese: 1.1 }[c.k]); if (c.k === 'paper') { m.rotation.set(-.35, -.15, .1); const q = new T.Mesh(new T.PlaneGeometry(.96, .62), new T.MeshBasicMaterial({ map: this.note(), transparent: true })); q.position.z = .02; m.add(q); } if (c.k === 'shades') m.rotation.set(.2, .3, 0); if (c.k === 'feather') m.rotation.z = .6; } g.add(m); add3(g, () => { if (c.k === 'bat') m.rotation.z = Math.sin(clock * 1.4) * .12; }); return { c, g, m }; });
    R.ham = new T.Group(); const hm = mesh('hammer', mat('plain', {})); hm.scale.setScalar(1.35); R.ham.add(hm); R.ham.position.set(0, 7.9, 3.2); world.add(R.ham); R.ham.rotation.z = -1.5; R.sw = 0; R.nsw = 5; $('#ev').hidden = false; this.list();
  },
  note() { const c = document.createElement('canvas'); c.width = 384; c.height = 248; const g = c.getContext('2d'); g.strokeStyle = g.fillStyle = '#4a2430'; g.lineWidth = 8; g.lineCap = 'round'; ['UU', 'K', 'P', 'SS', 'US'].forEach((p, i) => { const x = 60 + (i % 3) * 130 + (i > 2 ? 60 : 0), y = i > 2 ? 160 : 40, H = { U: [22, -24], S: [30, 2], D: [18, 24] }; g.beginPath(); g.arc(x, y, 12, 0, TAU); g.fill(); g.beginPath(); g.moveTo(x, y + 12); g.lineTo(x, y + 46); for (const s of [-1, 1]) { const q = p === 'K' ? [22, 14] : p === 'P' ? [4, -10] : H[p[s < 0 ? 0 : 1]]; g.moveTo(x, y + 22); g.lineTo(x + s * q[0], y + 22 + q[1]); g.moveTo(x, y + 46); g.lineTo(x + s * (p === 'K' ? 24 : 12), y + (p === 'K' ? 58 : 76)); } g.stroke(); }); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; },
  list() { const f = this.C.filter((c, i) => R.done[i]); $('#ev').innerHTML = `<b>證物 ${f.length}／4</b>` + f.map(c => `<p>${c.n}</p>`).join(''); },
  tip(n) { const i = this.C.findIndex((c, i) => !R.done[i]); if (i < 0) return; if (n > 2) R.k[i] = 1; R.glow = i; R.gt = 4; return this.C[i].h; },
  step(dt) {
    const p = pointer(dt), U = Post.U2.uSpot.value, f = R.o; f.follow(P); f.duck = P.duck; U.x = p.x; U.y = p.y; U.w = damp(U.w, R.over ? 0 : 1, R.over ? 1.6 : 6, dt); U.z = lerp(.33, .23, save.sk) + .012 * Math.sin(clock * 9); f.look(0, 0); R.want = {}; if (R.over) return; R.gt = Math.max(0, (R.gt || 0) - dt);
    /* 鐘錘：先吱吱聲，再掃過來 */
    if (R.sw) { const a = R.sw; R.sw += dt; const warn = 1.35 + (1 - save.sk) * .3; hint(a < warn ? '鐘錘來了！蹲下！' : a < warn + .5 ? '蹲低！' : '', 1); R.want = { duck: 1 }; const k = clamp((a - warn) / .75); R.ham.rotation.z = R.dir * (-1.5 + 3 * smooth(0, 1, k)); if (a < warn) { const b = Math.floor(a * 5); if (b !== R.sb) { R.sb = b; tone(120 + b * 18, .1, 'sawtooth', .12, 1.3); } } if (k > .4 && !R.swd) { R.swd = 1; snd.whoosh(); if (P.duck > .3) { good(); pop('避開了！', 0, 3.2, 4, 'good'); } else { bad(); thud(.9); flash(0xffe0a0, .4); f.mood('dizzy'); f.sq = 1; pop('咚！', 0, 3.2, 4, 'bad'); snd.boom(.4); } } if (a > warn + 1.1) { R.sw = R.swd = 0; R.sb = -1; R.nsw = R.t + lerp(11, 7.5, save.sk); hint(); } return; }
    if (R.t > R.nsw && R.n < 4) { R.sw = .01; R.dir = Math.random() < .5 ? 1 : -1; R.ham.rotation.z = -1.5 * R.dir; snd.gong(.12); return; }
    hint('用手移動燈光'); let near = 9; R.it.forEach((q, i) => { if (R.done[i]) return; const c = scr(q.c.p[0], q.c.p[1], q.c.p[2]), d = sdist(c, [p.x, p.y]), real = i < 4; if (real) near = Math.min(near, d); R.k[i] = R.k[i] >= 1 ? 1 : clamp((R.k[i] || 0) + (d < .115 ? dt / .85 : -dt)); q.m.scale.setScalar((q.s0 || (q.s0 = q.m.scale.x)) * (1 + .12 * R.k[i])); if (real && !R.want.hand) R.want = { hand: pointTo(c[0], c[1]) }; if (R.gt && R.glow === i && Math.random() < dt * 16) puff(q.c.p[0], q.c.p[1], q.c.p[2] + .4, 0xfff0a0, 1, 1, .5, .8);
      if (R.k[i] >= 1) { R.done[i] = 1; const [x, y, z] = q.c.p; puff(x, y, z + .4, real ? 0xffe27a : 0xb090e0, 30, 4, .45, .9); if (real) { R.n++; good(2); snd.glass(); this.list(); pop(q.c.n + '！', x, y + 1, z, 'good'); shout('wat', q.c.t, 2); if (R.n === 4) R.fin = .01; } else { snd.boing(); shout(q.c.w, q.c.t, 2); if (q.c.k === 'bat') { flash(0x9070c0, .15); add3(new T.Group(), dt => { q.g.position.y += dt * 2.4; q.g.position.x -= dt * 2; q.g.rotation.z = Math.sin(clock * 24) * .3; }); } else { q.g.visible = false; snd.chomp(); } } } });
    R.bp = (R.bp || 0) - dt; if (R.bp < 0 && near < .7) { R.bp = clamp(near * 1.3, .15, .9); snd.tick(clamp(1 - near * 1.3, .12, 1)); } if (R.fin) { R.fin += dt; if (R.fin > 2.8) done('證物齊了！'); }
  },
  end() { $('#ev').hidden = true; A.fox.arms[1].hg.remove(R.lan); },
  hud: () => ['證物', R.n / 4, `${R.n}／4`]
};

/* ========== 四、跳舞密碼：用身體解碼，再憑記憶寫密碼 ========== */
const CODE = { '鐘': 'UU', '不': 'K', '響': 'P', '銀': 'SS', '行': 'US' };
const S_DANCE = {
  name: '跳舞密碼', tool: '密碼表', fig: ['UU', 'K', 'P', 'US'], song: 'silly', brief: ['做出每個小人的動作，字就會出現。要記住！', '做出每個公仔嘅動作，啲字就會出現。要記住呀！'],
  init() { useSet('tower'); BL.b.visible = true; const f = R.o = me(0, 0, 2.6, 1.05); const w = actor('wat', -4.6, 0, .6, 1, .5); w.hold = 1; camTo(0, 2.4, 9.4, 0, 1.15, 0); camCut(); Post.U2.uSpot.value.set(.5, .42, .55, .72); R.msg = ['鐘', '不', '響', '銀', '行']; R.got = [0, 0, 0, 0, 0]; R.ph = 'dec'; R.i = 0; R.B = lerp(1.55, 1.25, save.sk); R.tb = 1.4; R.q = [{ w: ['不', '行'], see: 1 }, { w: ['響', '鐘'], see: 0 }]; if (save.sk > .5) R.q.push({ w: ['行', '不', '行'], see: 0 }); R.h = 0; },
  tip(n) { if (n > 2) R.h = 9; if (R.ph === 'dec') return ['看着大卡，做一樣的動作！', '望住張大卡，做一樣嘅動作！']; R.peek = 3.5; return ['偷看一眼密碼表吧！', '偷睇一眼個密碼表啦！']; },
  card(L, at, st, face) { cards(L.map((c, i) => `${fig(CODE[c], { col: st[i] ? '#2f9d58' : '#e8692a' }).replace('<svg', st[i] || face ? '<svg' : '<svg')}<b class="ch">${st[i] ? c : '？'}</b>`), at, st.map(v => v ? 'ok' : '')); },
  book(see) { const e = $('#ev'); e.hidden = false; const k = 'b' + see; if (R.bk === k) return; R.bk = k; e.className = 'book'; e.innerHTML = `<b>密碼表</b><div>${Object.keys(CODE).map(c => `<span>${see ? fig(CODE[c]) : '<b class="q">？</b>'}<em>${c}</em></span>`).join('')}</div>`; },
  step(dt) {
    const f = R.o; f.follow(P); R.want = {}; if (R.over) return; A.wat.sq = Math.max(A.wat.sq, 0); const b = Math.floor((R.t - R.tb) / R.B * 2 + 1e-4); if (b !== R.lb && b >= 0) { R.lb = b; if (b % 2 === 0) { tone(95, .16, 'sine', .4, .45); f.sq = Math.max(f.sq, .1); A.wat.sq = .3; } else noise(.05, 5200, .12); }
    if (R.ph === 'dec') { const n = R.msg.length; hint(POSN[CODE[R.msg[R.i]]], 1); this.card(R.msg, R.i, R.got, 1); const c = CODE[R.msg[R.i]]; R.want = { pose: c }; if (R.t < .9) return; R.h = poseHit(c) ? R.h + dt : Math.max(0, R.h - dt); if (R.h > (c === 'P' ? .02 : .22)) { R.h = 0; R.got[R.i] = 1; good(); snd.note(R.i * 2); f.sq = .6; pop(R.msg[R.i] + '！', 0, 4.2, 2.6, 'good'); puff(0, 2.4, 2.8, 0xffe27a, 24, 5, .4, .8); R.i++; this.card(R.msg, R.i, R.got, 1); if (R.i >= n) { R.ph = 'gap'; R.gt = R.t; snd.win(); shout('wat', ['「鐘不響，銀行……」後面撕掉了！', '「鐘不響，銀行……」後面俾人撕咗！'], 2.6); } } return; }
    if (R.ph === 'gap') { hint(); if (R.t - R.gt > 3.4) { R.ph = 'enc'; R.i = 0; R.k = 0; R.st = []; this.ask(); } return; }
    const q = R.q[R.i]; R.peek = Math.max(0, (R.peek || 0) - dt); const see = q.see || R.peek > 0; this.book(see); if (R.wait > 0) { R.wait -= dt; return; } const c = CODE[q.w[R.k]]; hint(`寫「${q.w[R.k]}」`, 1); this.enc(q); R.want = { pose: c }; const oth = Object.values(CODE).find(x => x !== c && x !== 'P' && poseHit(x)); if (poseHit(c)) { R.h += dt; R.wr = 0; } else { R.h = Math.max(0, R.h - dt * 2); if (oth && P.duck < .3) { R.wr = (R.wr || 0) + dt; if (R.wr > 1.3) { R.wr = -1.5; bad(); pop('不是這個！', 0, 4.2, 2.6, 'bad'); } } }
    if (R.h > (c === 'P' ? .02 : .3)) { R.h = 0; R.wr = -.5; R.st[R.k] = 1; good(); snd.note(R.k * 2 + 3); f.sq = .6; puff(0, 2.4, 2.8, 0x9fe8ff, 24, 5, .4, .8); R.k++; this.enc(q); if (R.k >= q.w.length) { big('寄出！', 'gold'); snd.whoosh(); this.fly(); R.i++; R.k = 0; R.st = []; R.wait = 1.5; if (R.i >= R.q.length) { done('密碼高手！'); return; } this.ask(); } }
  },
  enc(q) { cards(q.w.map((c, i) => `${R.st[i] ? fig(CODE[c], { col: '#2f9d58' }) : '<b class="q">？</b>'}<b class="ch">${c}</b>`), R.k, q.w.map((c, i) => R.st[i] ? 'ok' : '')); },
  ask() { shout('wat', [['用密碼回信，騙一騙他！先寫「不行」。', '用密碼回信，呃下佢！先寫「不行」。'], ['密碼表合上了！憑記憶寫「響鐘」！', '密碼表閂埋咗喇！靠記性寫「響鐘」！'], ['最後寫：「行不行」！', '最後寫：「行不行」！']][R.i], 2); if (R.i) R.wait = 1.5; },
  fly() { const b = mesh('pigeon', mat('plain', {})); b.position.set(0, 3.2, 3); b.rotation.y = -1.2; b.scale.setScalar(1.6); const p = mesh('paper', mat('plain', {})); p.scale.setScalar(.35); p.position.y = -.05; b.add(p); add3(b, dt => { b.position.x += dt * 4; b.position.y += dt * 2.6; b.position.z -= dt; b.rotation.z = Math.sin(clock * 20) * .2; }); },
  end() { $('#ev').hidden = true; $('#ev').className = ''; Post.U2.uSpot.value.w = 0; },
  hud: () => { const n = R.msg.length + R.q.reduce((a, q) => a + q.w.length, 0), k = R.ph === 'dec' ? R.i : R.msg.length + (R.ph === 'gap' ? 0 : R.q.slice(0, R.i).reduce((a, q) => a + q.w.length, 0) + R.k); return ['密碼', k / n, `${k}／${n}`]; }
};

/* ========== 五、推理板：排除不可能 ========== */
const S_BOARD = {
  name: '推理板', tool: '推理板和證物', fig: ['SD', 'UU', 'DS', 'K'], song: 'think', brief: ['每個人都有動機，所以要看證據。用手臂指出來！', '個個都有動機，所以要睇證據。用手臂指出嚟！'],
  E: [{ i: 'foot', c: ['腳印的趾間沒有皮膜。誰可以剔除？', '腳印嘅腳趾之間冇皮膜。邊個可以剔走？'], a: 1, h: ['誰的腳趾之間有皮膜？想想屋頂的腳印！', '邊個嘅腳趾之間有皮膜？諗下屋頂啲腳印！'], y: ['鵝的腳有皮膜。不是白大廚！', '鵝嘅腳有皮膜。唔係白大廚！'] }, { i: 'foot', c: ['腳印有爪痕，兩趾向前，兩趾向後。再剔除一個！', '腳印有爪痕，兩隻腳趾向前，兩隻向後。剔走多一個！'], a: 0, h: ['誰走路時會收起爪？', '邊個行路嗰陣會收埋啲爪？'], y: ['貓走路會收起爪，四趾都向前。不是咪咪夫人！', '貓行路會收埋啲爪，四隻腳趾都向前。唔係咪咪夫人！'] }, { i: 'feather', c: ['黑色的羽毛，是誰的？', '黑色嘅羽毛，係邊個㗎？'], a: 3, all: 1, h: ['看清楚他們的顏色。也可以「都不是」！', '睇清楚佢哋嘅顏色。都可以係「全部都唔係」！'], y: ['都不是！背後還有第四個人！', '全部都唔係！背後仲有第四個人！'] }],
  init() { useSet('room'); camTo(0, 2.6, 8, 0, 2.5, 0); camCut(); actor('wat', -5.6, 0, -.6, 1, .5); R.i = -1; $('#mini').hidden = true; const e = $('#ask'); e.hidden = false; e.innerHTML = `<div class="evid"><img alt=""><p></p></div><div class="sus">${[['cat', '咪咪夫人', '鐘聲蓋過歌聲', '左手平舉'], ['goo', '白大廚', '鐘聲震塌蛋糕', '雙手向上'], ['owl', '咕咕教授', '鐘聲吵醒他', '右手平舉']].map(([n, t, m, h]) => `<div class="su"><i></i>${icon(n)}<b>${t}</b><em>${m}</em><small>${h}</small></div>`).join('')}</div><div class="su none"><i></i><b>都不是</b><small>蹲下</small></div>`; R.el = e; R.su = [...e.querySelectorAll('.su')]; R.k = [0, 0, 0, 0]; R.out = []; },
  begin() { this.next(); },
  tip(n) { if (n > 2) R.k[this.E[R.i].a] = 2; return this.E[R.i].h; },
  next() { if (++R.i >= 3) { done('排除了！'); return; } const q = this.E[R.i]; R.k = [0, 0, 0, 0]; R.pt = 0; R.w = 0; R.el.querySelector('.evid img').src = IMG[q.i]; phr(R.el.querySelector('.evid p'), q.c[0]); R.su.forEach((s, i) => { s.classList.remove('yes', 'no'); s.classList.toggle('out', !q.all && R.out.includes(i)); }); R.ph = 'go'; R.cs = Voice.say('wat', q.c); snd.whoosh(); },
  step(dt) {
    if (R.over) { R.el.hidden = true; return; } R.pt += dt; const q = this.E[R.i], C4 = ['SD', 'UU', 'DS', 'K'];
    if (R.ph === 'go') { R.want = R.pt > 1.5 ? { pose: C4[q.a] } : {}; if (R.pt > 1.6) C4.forEach((c, i) => { const s = R.su[i], on = poseHit(c) && !s.classList.contains('no') && !s.classList.contains('out'); R.k[i] = clamp(R.k[i] + (on ? dt / 1.0 : -dt * 2)); s.querySelector('i').style.height = R.k[i] * 100 + '%'; if (R.k[i] >= 1) { R.k = [0, 0, 0, 0]; if (i === q.a) { good(2); snd.win(); s.classList.add('yes'); if (i < 3) { R.out.push(i); setTimeout(() => { s.classList.add('out'); snd.wood(); }, 700); } R.ph = 'ok'; R.pt = 0; phr(R.el.querySelector('.evid p'), q.y[0]); R.ys = Voice.say('wat', q.y); } else { bad(); s.classList.add('no'); R.w++; const l = R.w > 1 ? q.h : ['證據不是這樣說。再想一想！', '證據唔係噉講。諗多次！']; Voice.say('wat', l); phr(R.el.querySelector('.evid p'), R.w > 1 ? q.h[0] : q.c[0]); } } }); }
    else { R.want = {}; R.idle = 0; if (R.pt > Math.max(2.4, R.ys) && (!Voice.on || R.pt > R.ys + 2)) this.next(); }
  },
  hud: () => ['推理', (R.i + (R.ph === 'ok' ? 1 : 0)) / 3, `${Math.min(3, R.i + 1)}／3`]
};

/* ========== 六、木頭人跟蹤：一回頭，就要扮成街上的東西 ========== */
const HIDE = { lamp: ['UU', '街燈'], post: ['K', '郵筒'], sign: ['SS', '路牌'] };
const S_TAIL = {
  name: '木頭人跟蹤', tool: '偽裝術', fig: ['UU', 'K', 'SS'], song: 'sneak', brief: ['原地踏步跟着他。他一回頭，馬上扮東西，不准動！', '原地踏步跟住佢。佢一轉頭，即刻扮嘢，唔准郁！'],
  init() { useSet('street'); const f = R.f = me(-2.5, 0, .9, 1.0, .35), o = R.o = actor('owl', 3.4, 0, -.6, 1.0, 0); o.yaw = o.YAW = 1.35; camTo(0, 2.5, 9.0, 0, 2.15, 0); camCut(); R.s = 0; R.v = 0; R.ph = 'go'; R.pt = 0; R.i = 0; R.Q = [{ a: 'lamp', r: ['lamp', '?', 'lamp'], c: 1 }, { a: 'post', r: ['post', '?', 'post'], c: 1 }, { a: 'sign', r: ['sign', '?', 'sign'], c: 1 }, { a: 'post', r: ['lamp', 'post', 'lamp', '?'] }, { a: 'lamp', r: ['sign', 'sign', 'lamp', 'sign', 'sign', '?'] }]; if (save.sk > .5) R.Q.push({ a: 'sign', r: ['post', 'lamp', 'sign', 'post', 'lamp', '?'] }); R.next = 5.5; R.pr = [];
    for (let i = 0; i < 9; i++) { const n = ['lamp', 'post', 'lamp', 'sign'][i % 4]; this.prop(n, i * 7.4 - 8, -1.5); } },
  prop(n, x, z, s = 1) { const g = new T.Group(); g.add(mesh(n, mat('plain', {})), shadowOf(.7, .4)); if (n === 'lamp') { g.add(mesh('lampglow', mat('glowm', { em: 1, vc: 0, color: 0xffd890 }))); const h = halo(0xffb450, 5.2, .55); h.position.y = 3.5; g.add(h); } g.scale.setScalar(s); g.x = x; add3(g, () => { g.position.set(((g.x - R.s + 33) % 66.6 + 66.6) % 66.6 - 33, 0, z); }); return g; },
  tip() { const q = R.Q[Math.min(R.i, R.Q.length - 1)]; R.tp = 1; return { lamp: ['扮街燈：雙手向上！', '扮街燈：雙手向上！'], post: ['扮郵筒：蹲下！', '扮郵筒：踎低！'], sign: ['扮路牌：雙手平舉！', '扮路牌：雙手打橫舉起！'] }[q.a]; },
  row(q, show) { cards(q.r.map(n => n === '?' ? (show ? `${icon(q.a)}` : q.c || R.tp ? fig(HIDE[q.a][0]) : '<b class="q">？</b>') : icon(n)), q.r.indexOf('?'), q.r.map(n => n === '?' && show ? 'ok' : '')); },
  step(dt) {
    const f = R.f, o = R.o; f.follow(P); f.duck = P.duck; R.want = {}; const sp = R.ph === 'go' && !R.over ? Math.max(clamp(P.run * 1.5) * 4.6, R.pt > 9 ? 1.6 : 0) : 0; R.v = damp(R.v, sp, 7, dt); R.s += R.v * dt; setG.street.scroll(R.s); f.run = R.v > .5 ? clamp(R.v / 4) : 0; o.run = R.ph === 'go' ? f.run * .8 : 0; if (R.over) { o.yaw = -.2; return; } R.pt += dt; const sb = Math.floor(clock * 5); if (R.v > .6 && sb !== R.sb) { R.sb = sb; snd.step(sb); } const q = R.Q[R.i], ez = lerp(.9, .2, save.sk);
    if (R.ph === 'go') { R.idle = Math.min(R.idle, 6); cards(); o.yaw = 1.35; f.mood('sly'); hint('原地踏步！'); R.want = { run: 1 }; if (R.s > R.next) { R.ph = 'warn'; R.pt = 0; R.tp = 0; snd.hoot(); o.mood('sly'); pop('咕？', 3.4, 4, -.6); this.row(q); } }
    else if (R.ph === 'warn') { this.row(q); hint(q.c ? `扮${HIDE[q.a][1]}！` : '接下來是什麼？', 1); o.yaw = .9; o.tilt = Math.sin(R.pt * 20) * .1; R.want = { pose: HIDE[q.a][0] }; if (R.pt > (q.c ? 1.0 : 1.9) + ez) { R.ph = 'look'; R.pt = 0; R.h = 0; o.yaw = -.95; o.tilt = 0; o.mood('angry'); snd.tang(); thud(.2); } }
    else if (R.ph === 'look') { this.row(q); hint('不准動！', 1); R.want = { pose: HIDE[q.a][0] }; o.look(-.6, 0); const okp = poseHit(HIDE[q.a][0]); f.mood(okp ? 'shut' : 'scared'); if (okp) { R.h += dt; } const tk = Math.floor(R.pt * 5); if (tk !== R.tk) { R.tk = tk; snd.tick(.6); } if (R.h > 1.15) { good(2); snd.give(); this.row(q, 1); pop(q.a === 'lamp' ? '好亮的燈！' : '沒有發現！', -2.5, 4.1, .9, 'good'); R.ph = 'ok'; R.pt = 0; if (R.i === 2) { const b = R.bird = mesh('pigeon', mat('plain', {})); b.scale.setScalar(.9); b.position.set(0, 3.6, 0); f.hd.add(b); add3(new T.Group(), dt => { b.position.y = damp(b.position.y, 1.28, 6, dt); b.rotation.y = Math.sin(clock * 2); }); snd.boing(); shout('wat', ['有隻鴿子把你當成真的路牌！', '有隻白鴿以為你係路牌！'], 1.6); } else if (R.i === 1) shout('owl', ['奇怪，這裏本來有郵筒嗎？', '奇怪，呢度本身有郵筒㗎咩？'], 1.6); } else if (R.pt > 2.5 + ez + (q.c ? 0 : .6)) { bad(); o.mood('wow'); pop('咕！有人！', 3.4, 4, -.6, 'bad'); flash(0xffe0a0, .25); R.ph = 'ok'; R.pt = 0; R.miss = 1; if (!R.ms) { R.ms = 1; shout('wat', ['我們只是……兩隻迷路的郵筒！', '我哋只係……兩個蕩失路嘅郵筒！'], 1.6); } } }
    else { o.mood('ok'); hint(); if (R.pt > .9) o.yaw = 1.35; if (R.pt > 1.5) { cards(); if (++R.i >= R.Q.length) { snd.bang(); snd.boom(.3); o.mood('dizzy'); pop('撞到街燈！', 3.4, 4.2, -.6); o.sq = 1; done('跟到了！'); return; } R.ph = 'go'; R.pt = 0; R.next = R.s + lerp(6, 8.5, Math.random()); } }
  },
  end() { if (R.bird) A.fox.hd.remove(R.bird); },
  hud: () => ['跟蹤', R.i / R.Q.length, `${R.i}／${R.Q.length}`]
};

/* ========== 七、十二下鐘聲：脫毛帽、拉繩、避雪球 ========== */
const S_BELL = {
  name: '十二下鐘聲', tool: '大鐘繩', fig: ['UU', 'DD', 'K'], song: 'fight', brief: ['雙手舉高，再用力拉下來！先脫帽，再敲鐘十二下！', '雙手舉高，再用力拉落嚟！除帽先，再敲鐘十二下！'],
  init() { useSet('tower'); const f = R.f = me(0, 0, 1.6, .95); f.yaw = f.YAW = Math.PI; const r = R.r = actor('rav', -5.6, 4.6, -2.3, .85, .5); r.mood('sly'); r.sh.visible = false; actor('owl', 4.9, 0, .2, .85, -.6); actor('sqr', 6.3, 0, -.6, .85, -.7); actor('wat', -5.4, 0, .4, .9, .6); camTo(0, 3.1, 9.7, 0, 3.35, 0); camCut(); BL.b.position.y = 7.0; const rp = R.rope = mesh('rope', mat('plain', {})); rp.position.set(0, .9, .9); rp.scale.setScalar(.95); world.add(rp); R.ph = 'hat'; R.n = 0; R.hat = 0; R.throw = 0; R.at = { 3: 1, 6: 1, 9: 1 }; R.sb = []; R.py = 0; },
  tip(n) { if (n > 2) R.auto = 1; return ['雙手舉過頭，再一起拉下來！', '雙手舉過頭，再一齊拉落嚟！']; },
  end() { R.r.sh.visible = true; },
  step(dt) {
    const f = R.f; f.follow(P); f.duck = P.duck; f.hd.rotation.x -= .2; R.want = {}; R.cd = (R.cd || 0) - dt; if (R.auto && R.cd < -2) P.flap = true; const up = clamp((Math.min(P.hand[0].ry, P.hand[1].ry) + .2) / 1.4); R.py = damp(R.py, up, 14, dt); R.rope.position.y = .55 + R.py * .85; R.rope.position.x = f.g.position.x;
    for (const b of R.sb) { b.t += dt; const k = b.t / .9; b.m.position.set(lerp(b.x, 0, k), lerp(5.4, 2.3, k) + Math.sin(k * 3.1) * 1.2, lerp(-2, 1.8, k)); b.m.rotation.x += dt * 9; if (k >= 1 && !b.d) { b.d = 1; b.m.visible = false; if (P.duck > .28) { good(); pop('避開！', 0, 3.6, 1.6, 'good'); puff(0, 3, 3, 0xffffff, 20, 5, .4, .6); snd.whoosh(); } else { bad(); snd.splat(); flash(0xffffff, .55); thud(.6); f.mood('dizzy'); f.sq = 1; puff(0, 2.6, 2.4, 0xffffff, 60, 6, .5, .9); pop('雪球中頭！', 0, 3.6, 1.6, 'bad'); } } }
    if (R.over) { if (Math.random() < dt * 5) fireworks(); return; } R.want = { flap: 1 };
    if (R.ph === 'hat') { hint(R.hat ? '再拉！' : '雙手舉高，拉下來！', 1); if (P.flap && R.cd < 0) { R.cd = .45; R.hat++; good(); snd.boing(); BL.v += (R.hat % 2 ? 1 : -1) * .9; BL.kn.position.y -= .42; BL.kn.rotation.z = (R.hat % 2 ? .12 : -.12); thud(.25); pop(['脫！', '再脫！', '好緊！', '呼！'][R.hat - 1] || '脫！', 0, 5, 0, 'good'); if (R.hat >= 4) { R.ph = 'fly'; R.pt = 0; snd.pop(); snd.whoosh(); shout('rav', ['喂！我的計劃……怎麼這麼黑？', '喂！我個計劃……點解咁黑㗎？'], 1.8); const k = BL.kn; k.getWorldPosition(t1); BL.g.remove(k); k.position.copy(t1); k.scale.setScalar(.92); add3(k); R.kp = t1.clone(); } } return; }
    if (R.ph === 'fly') { R.idle = 0; R.pt += dt; const k = clamp(R.pt / .9), q = BL.kn; q.position.set(lerp(R.kp.x, -5.6, k), lerp(R.kp.y, 5.7, k) + Math.sin(k * Math.PI) * 1.2, lerp(R.kp.z, -2.1, k)); q.scale.setScalar(lerp(.92, .5, k)); q.rotation.z = k * TAU; hint('毛帽飛走了！'); R.want = {}; if (k >= 1 && !R.kd) { R.kd = 1; snd.pok(); snd.caw(); R.r.mood('angry'); } if (R.pt > 2.6) { q.visible = false; R.ph = 'ring'; R.cd = 0; big('敲鐘！', 'gold'); } return; }
    if (R.throw > 0) { R.idle = 0; R.throw -= dt; hint('雪球！蹲下！', 1); R.want = { duck: 1 }; if (R.throw < .95 && !R.tw) { R.tw = 1; snd.caw(); const m = new T.Mesh(SPH, felt({ vc: 0, color: 0xf6f9ff })); m.scale.setScalar(.34); world.add(m); R.sb.push({ m, t: 0, x: -5.4 }); R.r.pose([-1.2, 2.2], [1.4, 1.9]); } if (R.throw <= 0) { R.tw = 0; R.r.rest(); } return; }
    hint(P.both ? '拉下來！' : '雙手舉高！', 1); if (P.flap && R.cd < 0) { R.cd = .62; R.n++; good(); snd.boom(1); BL.v += (R.n % 2 ? 1 : -1) * 2.6; thud(.35); flash(0xffe6a0, .18); big(R.n, 'gold'); fireworks(); puff(0, 5, -1, 0xffe27a, 40, 9, .6, 1); for (const k of ['owl', 'sqr', 'wat']) A[k].sq = .6; clkN = clkT = 1; if (R.n >= 12) { done('新年快樂！'); return; } if (R.at[R.n]) { R.at[R.n] = 0; R.throw = 2.4; } }
  },
  hud: () => R.ph === 'ring' ? ['鐘聲', R.n / 12, `${R.n}／12`] : ['毛帽', R.hat / 4, `${R.hat}／4`]
};
function fireworks() { snd.fire(); const x = rnd(-3, 3), y = rnd(3, 6.4), c = pick([0xff6a8a, 0xffd34d, 0x6ae0ff, 0x9aff8a, 0xd890ff]); puff(x, y, -5.2, c, 46, 7, .55, 1.1); puff(x, y, -5.2, 0xffffff, 10, 3, .5, .6); }

/* ---------- 劇本 ---------- */
const at = k => { clkT = k; };
const CASE1 = async () => {
  const c = k => A[k]; log.length = 0; QA.n = QA.ok = 0; clkN = clkT = 0;
  stage3({ set: 'room', cast: [['fox', -1.7, 0, 1.6, 1.05, .15], ['wat', 1.7, 0, 1.3, 1.05, -.2]] });
  await title('第一案', '大鐘失聲案');
  await lines([['wat', ['除夕夜，晚上十點。你好，狐爾摩斯！我是華生。', '除夕夜，夜晚十點。你好呀，狐爾摩斯！我係華生。'], { m: 'happy' }]]);
  snd.pok(); thud(.3); await wait(1.0);
  await lines([['wat', ['咦？大鐘敲十下，怎麼變成了「噗」？', '咦？大鐘敲十下，點解變咗「噗」一聲嘅？'], { m: 'wow' }]]);
  snd.wood(); setTimeout(() => snd.wood(), 180); { const s = actor('sqr', 7.2, 0, 1.8, 1, -.9); s.mood('scared'); s.run = 1; s.yaw = -.6; ticks.push(dt => { s.g.position.x = damp(s.g.position.x, 4.0, 3, dt); if (s.g.position.x < 4.3) { s.run = 0; s.yaw = 0; } }); }
  await lines([['sqr', ['救命呀！我是敲鐘人阿蓬。大鐘失聲了！', '救命呀！我係敲鐘人阿蓬。大鐘失聲喇！'], { m: 'scared' }], ['sqr', ['十二點前修不好，全城就沒有新年鐘聲！', '十二點之前整唔好，全城就冇新年鐘聲喇！'], { m: 'sad' }], ['wat', ['先別問他。你能看出他最近做過什麼嗎？', '你先唔好問佢。你睇唔睇得出佢最近做過啲咩？'], { m: 'sly' }]]);
  at(.1); await play(S_LOOK);
  stage3({ set: 'room', cast: [['fox', -2.4, 0, 1.6, 1.05, .2], ['wat', .4, 0, 1.0, 1.05, 0], ['sqr', 3.1, 0, 1.5, 1.05, -.3]] });
  c('sqr').yaw = Math.PI; { const k = await choose('wat', ['不准看！他手上的墨水，是什麼顏色？', '唔准望！佢手上面嘅墨水，係咩顏色？'], [['藍色', '藍色'], ['紅色', '紅色']], { ok: 0 }); c('sqr').yaw = 0; await lines([['wat', k === 0 ? ['觀察力真好！', '觀察力真係好！'] : ['是藍色。看見了，不等於看清楚！', '係藍色。望到，唔等於睇清楚！'], { m: k ? 'sly' : 'happy' }]]); }
  { const k = await choose('wat', ['袖口發亮，手指有墨水，耳邊有筆。他最近常常……', '衫袖發光，手指有墨水，耳仔邊有支筆。佢最近成日……'], [['寫字', '寫字'], ['煮飯', '煮飯']], { ok: 0 }); await lines([['sqr', k ? ['我不會煮飯，我是去抄字典！蓬尾會請我，每天抄四小時！', '我唔識煮飯，我係去抄字典！蓬尾會請我，日日抄四個鐘！'] : ['你怎麼知道？蓬尾會請我抄字典，每天抄四小時！', '你點知㗎？蓬尾會請我抄字典，日日抄四個鐘！'], { m: 'wow' }], ['sqr', ['只要尾巴夠蓬鬆就請你，工錢還特別高！', '只要條尾夠蓬鬆就請你，人工仲特別高！'], { m: 'happy', on() { c('sqr').sq = 1; } }]]); }
  { const k = await choose('wat', ['工作這麼輕鬆，工錢卻這麼高。你覺得……', '份工咁輕鬆，人工又咁高。你覺得……'], [['真幸運！', '真係好彩！'], ['很可疑！', '好可疑！']], { ok: 1 }); await lines([['wat', k ? ['對！事情太好的時候，要問：誰得到好處？', '啱！啲嘢太好嘅時候，要問：邊個有好處？'] : ['想一想：誰會白白給錢？有人想他離開鐘樓！', '諗下先：邊個會無端端俾錢？有人想佢離開鐘樓！'], { m: 'sly' }], ['sqr', ['糟了！我抄字典的時候，鐘樓沒有人！', '弊喇！我抄字典嘅時候，鐘樓冇人！'], { m: 'scared' }], ['wat', ['走屋頂最快！貝格街小隊會留下腳印帶路！', '行屋頂最快！貝格街小隊會留低腳印帶路！'], { m: 'ok' }]]); }
  at(.3); await play(S_ROOF);
  stage3({ set: 'tower', cast: [['fox', -1.4, 0, 2.2, 1, .2], ['wat', 1.6, 0, 2, 1, -.2]], song: 'sneak', init() { Post.U2.uSpot.value.set(.5, .45, .5, .85); } });
  await lines([['wat', ['好黑呀！你負責拿燈，我負責……害怕。', '好黑呀！你負責拎燈，我負責……驚。'], { m: 'scared' }]]);
  at(.45); await play(S_TOWER);
  stage3({ set: 'tower', cast: [['fox', -2.9, 0, 2.2, 1, .2], ['wat', 3.0, 0, 2, 1, -.3]], cam: [0, 2.9, 9.6, 0, 2.7, 0], init() { BL.b.position.y = 6.9; } });
  await lines([['wat', ['原來大鐘戴了一頂大毛帽！難怪只會「噗」！', '原來大鐘戴咗頂大冷帽！唔怪得淨係識得「噗」啦！'], { m: 'wow', on() { snd.pok(); BL.v = 1.2; } }], ['wat', ['帽子卡得很緊。我們先解開這張密碼！', '頂帽卡到實。我哋解咗呢張密碼先！'], { m: 'ok' }]]);
  at(.58); await play(S_DANCE);
  stage3({ set: 'tower', cast: [['fox', -2.4, 0, 2.2, 1, .2], ['wat', 2.4, 0, 2, 1, -.2]], cam: [0, 2.7, 9.4, 0, 2.4, 0] });
  { const k = await choose('wat', ['「鐘不響，銀行……」最後一個字是什麼？', '「鐘不響，銀行……」最後一個字係咩？'], [['鴨', '鴨'], ['空', '空']], { ok: 1 }); await lines([['wat', k ? ['對！我剛才還猜是「銀行鴨」。', '啱！我頭先仲估係「銀行鴨」。'] : ['哈哈！「銀行鴨」？連我也不會這樣猜！是「空」！', '哈哈！「銀行鴨」？連我都唔會噉估！係「空」！'], { m: k ? 'happy' : 'wow' }], ['wat', ['我明白了！銀行守衛聽着十二下鐘聲換班。', '我明喇！銀行守衛係聽住十二下鐘聲換班㗎。'], { m: 'wow' }], ['wat', ['鐘不響，就沒有人換班，銀行就空了！', '個鐘唔響，就冇人換班，銀行就空晒！'], { m: 'scared' }]]); }
  await lines([['wat', ['犯人一定是咪咪夫人！她上星期罵過大鐘！', '犯人一定係咪咪夫人！佢上個禮拜鬧過大鐘！'], { m: 'angry' }], ['wat', ['什麼？罵過，不等於做過？好吧，看證據。', '咩話？鬧過，唔等於做過？好啦，睇證據。'], { m: 'sad' }]]);
  at(.7); await play(S_BOARD);
  stage3({ set: 'room', cast: [['fox', -1.7, 0, 1.6, 1.05, .15], ['wat', 1.7, 0, 1.3, 1.05, -.2]], song: 'think' });
  { const k = await choose('wat', ['剩下貓頭鷹。他為什麼要戴太陽眼鏡？', '淨低貓頭鷹。佢點解要戴太陽眼鏡？'], [['想扮明星', '想扮明星'], ['怕白天的光', '怕日頭啲光']], { ok: 1 }); await lines([['wat', k ? ['對！他晚上才出來，白天的光太刺眼。', '啱！佢夜晚先出嚟，日頭啲光太刺眼。'] : ['他晚上才出來，白天的光太刺眼。不過明星也不錯！', '佢夜晚先出嚟，日頭啲光太刺眼。不過做明星都幾好！'], { m: 'happy' }], ['wat', ['排除了不可能，剩下的就算奇怪，也是真相！', '排除咗唔可能，淨低嘅就算幾奇怪，都係真相！'], { m: 'sly' }], ['wat', ['他就在街上。跟蹤他，別讓他發現！', '佢就喺條街度。跟住佢，唔好俾佢發現！'], { m: 'ok' }]]); }
  at(.82); await play(S_TAIL);
  stage3({ set: 'street', cast: [['fox', -3.2, 0, 1.6, 1.05, .3], ['wat', -.6, 0, .9, 1.05, .15], ['owl', 2.9, 0, 1.4, 1.05, -.3]], cam: [0, 2.4, 9.2, 0, 2.05, 0], song: 'think' });
  await lines([['owl', ['咕！被你發現了。白天我睡覺，鐘聲每小時吵醒我一次。', '咕！俾你發現咗。日頭我瞓覺，啲鐘聲個個鐘頭都嘈醒我。'], { m: 'sad', on: () => snd.hoot() }], ['owl', ['有位黑衣教授教我給大鐘戴帽，還幫我引開阿蓬。', '有位黑衫教授教我同大鐘戴帽，仲幫我引開阿蓬。'], { m: 'sad' }], ['owl', ['我只想睡一覺，真的不知道銀行的事！', '我只係想瞓個覺，真係唔知銀行嘅事！'], { m: 'scared' }]]);
  { const k = await choose('wat', ['沒有標準答案：他被人騙，也做錯了事。應該……', '冇標準答案：佢俾人呃，但都做錯咗事。應該……'], [['原諒他', '原諒佢'], ['要他補救', '要佢補救']]); save.votes.c1 = k; persist(); await lines([['wat', k ? ['有道理，做錯就要補救。但也有人說，騙他的人錯得更多。', '有道理，做錯就要補救。但都有人話，呃佢嗰個人錯得更加多。'] : ['有道理，他不知道後果。但也有人說，做錯了就要幫忙修好。', '有道理，佢唔知後果。但都有人話，做錯咗就要幫手整返好。']], ['owl', ['我來幫忙！抓緊我，飛上鐘樓！', '等我幫手！捉實我，飛上鐘樓！'], { m: 'happy' }], ['wat', ['只剩一分鐘了！', '淨返一分鐘咋！'], { m: 'scared' }]]); }
  at(.985); await play(S_BELL);
  clkN = clkT = 1; stage3({ set: 'tower', cast: [['fox', -3.9, 0, 2.2, 1, .3], ['wat', -1.4, 0, 1.6, 1, .1], ['sqr', 1.4, 0, 1.7, 1, -.1], ['owl', 4.0, 0, 2.0, 1, -.3]], cam: [0, 2.9, 9.8, 0, 2.65, 0], song: 'hub', init() { BL.b.position.y = 7; const k = BL.kn; BL.g.remove(k); k.position.set(0, .82, -.05); k.scale.setScalar(.40); k.rotation.set(0, 0, .06); const o = c('owl'); o.hatG.visible = false; o.hd.add(k); R0kn = k; let t = 0; ticks.push(dt => { t += dt; if (t > .55) { t = -rnd(.6); fireworks(); } }); } });
  await lines([['wat', ['十二下，一下也沒有少！守衛準時換班，壞人什麼都偷不到！', '十二下，一下都冇少！守衛準時換班，壞人乜都偷唔到！'], { m: 'happy' }], ['sqr', ['毛帽應該給怕吵的人戴，不是給大鐘戴！', '冷帽應該俾怕嘈嘅人戴，唔係俾大鐘戴！'], { m: 'happy' }], ['owl', ['咕……好安靜。晚安……', '咕……好靜呀。我瞓喇……'], { m: 'sleepy' }]]);
  { const r = actor('rav', 9, 3.6, -2.4, 1, -.6); r.mood('sly'); r.sh.visible = false; ticks.push(dt => { r.g.position.x = damp(r.g.position.x, R0gone ? 16 : 5.6, 2.4, dt); r.g.position.y = 4.4 + Math.sin(clock * 3) * .25 + (R0gone ? (R0gone += dt) * 2 : 0); const w = Math.sin(clock * 9); r.pose([-1.5, 1.5 + w * .8], [1.5, 1.5 + w * .8]); }); snd.caw(); playSong('sneak'); }
  R0gone = 0; await lines([['rav', ['狐爾摩斯，這次算你贏。哈哈哈……咳咳！', '狐爾摩斯，今次算你贏。哈哈哈……咳咳！'], { m: 'sly' }], ['rav', ['我還有很多計劃。新年見！', '我仲有好多計劃。新年見！'], { m: 'angry', on: () => snd.caw() }]]); R0gone = .01; snd.whoosh();
  await lines([['wat', ['莫里鴉蒂教授！下一案，我們一定捉到他！', '莫里鴉蒂教授！下一案，我哋一定捉到佢！'], { m: 'angry' }]]); A.owl.hd.remove(R0kn); A.rav.sh.visible = true;
  save.done.c1 = 1; persist(); await idCard(); await rest(180);
};
let R0kn = null, R0gone = 0;
async function title(a, b) { const e = $('#card'); e.hidden = false; e.innerHTML = `<p>${a}</p><h2>${b}</h2>`; snd.boom(.5); await wait(2.1); e.hidden = true; }

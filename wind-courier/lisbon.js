/* lisbon.js：第一站里斯本。每句＝[書面語字幕, 廣東話旁白]。 */
const INTRO = [
  { map: 1, t: '里斯本在哪裏？', e: 'Lisbon, Portugal', s: ['這裏是歐洲大陸的最西邊，葡萄牙。首都里斯本，就在特茹河快要流入大西洋的地方。', '呢度係歐洲大陸嘅最西邊，葡萄牙。首都里斯本，就喺特茹河就快流入大西洋嘅地方。'] },
  { map: 2, t: '今天的飛行路線', e: 'From São Jorge Castle', s: ['里斯本建在高高低低的山丘上。我們會由聖喬治城堡起飛，飛過老城、廣場和升降機，最後飛去大橋。', '里斯本起喺高高低低嘅山丘上面。我哋會由聖喬治城堡起飛，飛過舊城、廣場同升降機，最後飛去大橋。'] },
  { img: 'card_quake.jpg', t: '1755 年的大地震', e: 'The Lisbon earthquake', s: ['一七五五年十一月一日，大地震、大火和海嘯，毀壞了大半個里斯本。山坡上的阿爾法瑪老區，大致逃過一劫，所以今天仍然是彎彎曲曲的窄巷。', '一七五五年十一月一號，大地震、大火同海嘯，毀壞咗大半個里斯本。山坡上面嘅阿爾法瑪舊區，大致逃過一劫，所以今日仲係彎彎曲曲嘅窄巷。'] },
  { img: 'card_tram.jpg', t: '28 號電車', e: 'Tram 28', s: ['這些小小的黃色電車，是一九三〇年代的款式。為什麼不換新的？因為這裏的路又斜、又窄、彎又急，現代的大電車走不到！', '呢啲細細架嘅黃色電車，係一九三零年代嘅款式。點解唔換新嘅？因為呢度啲路又斜、又窄、彎又急，現代嘅大電車行唔到！'] },
  { img: 'card_nata.jpg', t: '蛋撻的秘密', e: 'Pastel de nata', pt: 1, s: ['相傳從前的修道院，用蛋白來漿硬衣服，剩下很多蛋黃，修士就拿來做甜點。葡式蛋撻，就是這樣來的。', '相傳以前嘅修道院，用蛋白嚟漿硬啲衫，剩低好多蛋黃，修士就攞嚟做甜品。葡式蛋撻，就係噉樣嚟㗎。'] },
  { img: 'card_raven.jpg', t: '市徽上的兩隻渡鴉', e: 'The two ravens of Lisbon', s: ['里斯本的市徽，是一艘船和兩隻渡鴉。傳說牠們一直守護着聖文森的船，直到船來到里斯本。', '里斯本嘅市徽，係一隻船同兩隻渡鴉。傳說佢哋一直守護住聖文森隻船，直到隻船嚟到里斯本。'], after: ['cock', '唔準：「兩隻鳥都認得路？我也認得，只是剛好相反。」', '兩隻雀仔都識路？我都識㗎，只不過啱啱相反。'] },
  { img: null, t: '沒有聲音的城市', s: ['可是今天，里斯本靜得奇怪。電車沒有叮叮聲，鐘樓沒有鐘聲，也沒有人唱歌。帶聲音的風，被封在三封信裏。', '但係今日，里斯本靜得好奇怪。電車冇咗叮叮聲，鐘樓冇咗鐘聲，亦都冇人唱歌。帶聲音嘅風，俾人封咗喺三封信入面。'] }];
const MARKS = [ // 沿路地標：[航線, x, z, 名稱, 葡文, 字幕, 旁白]
  [1, 565, -412, '太陽門觀景台', 'Portas do Sol Viewpoint', '看，他們在跟你揮手！', '你睇，佢哋同你揮手呀！'], [1, 660, -338, '阿爾法瑪老區', 'Alfama', '阿爾法瑪，里斯本最古老的一區。名字來自阿拉伯文，意思是溫泉。', '阿爾法瑪，里斯本最古老嘅一區。個名嚟自阿拉伯文，意思係溫泉。'],
  [1, 700, 24, '特茹河', 'Tagus River', '特茹河，伊比利亞半島最長的河。它看起來像海，其實是河口。', '特茹河，伊比利亞半島最長嘅河。睇落似個海，其實係河口。'], [1, 0, 205, '商業廣場', 'Commerce Square', '從前的王宮就在這裏，地震之後才變成廣場。', '以前個王宮就喺呢度，地震之後先變成廣場。'],
  [1, 0, -60, '奧古斯塔街', 'Augusta Street', '地震後重建的街道，又直又整齊，好像棋盤。', '地震之後重建嘅街道，又直又整齊，好似棋盤。'], [1, -130, -380, '聖胡斯塔升降機', 'Santa Justa Lift', '這座鐵造升降機有四十五米高，一九〇二年已經開始接人上山。', '呢座鐵造升降機有四十五米高，一九零二年已經開始接人上山。'],
  [2, 290, -148, '里斯本主教座堂', 'Lisbon Cathedral', '這座教堂又高又厚，像一座城堡。', '呢座教堂又高又厚，好似一座城堡。'], [2, 418, -272, '28 號電車', 'Tram 28', '追上它！', '追過佢！'],
  [3, -1300, 680, '四月二十五日大橋', '25th of April Bridge', '大橋全長超過兩公里，下層還有火車。', '呢座大橋全長超過兩公里，下層仲有火車行。']];
const PTN = {'Portas do Sol Viewpoint': 'Portas do Sol', 'Alfama': 'Alfama', 'Tagus River': 'Rio Tejo', 'Commerce Square': 'Praça do Comércio', 'Augusta Street': 'Rua Augusta', 'Santa Justa Lift': 'Elevador de Santa Justa', 'Lisbon Cathedral': 'Sé de Lisboa', 'Tram 28': 'Elétrico 28', '25th of April Bridge': 'Ponte 25 de Abril'}; // 葡文名
const JOBS = { // 三封信
  p_fado: { n: '法朵歌手', hint: ['收信人是彈葡萄牙結他的歌手。她住在白色大圓頂旁邊，上空浮着一個大結他。', '收信人係彈葡萄牙結他嘅歌手。佢住喺白色大圓頂隔籬，上空浮住一個大結他。'], done: ['歌手：「Obrigada！」法朵是里斯本的民歌，葡萄牙結他有十二條弦。', '多謝你！法朵係里斯本嘅民歌，葡萄牙結他係十二弦㗎。'], back: '歌聲回來了', cap: '法朵歌手收到信' },
  p_bell: { n: '敲鐘伯伯', hint: ['收信人是敲鐘的伯伯。他守着一座像城堡的教堂，上空浮着一個大銅鐘。', '收信人係敲鐘嘅伯伯。佢守住一座好似城堡噉嘅教堂，上空浮住一個大銅鐘。'], done: ['伯伯：「Obrigado！」男生說多謝，結尾是 o；女生說，結尾是 a。', '多謝你呀！男仔講多謝，同女仔講嘅尾音，係唔同㗎。'], back: '鐘聲回來了', cap: '敲鐘伯伯收到信' },
  p_nata: { n: '蛋撻姨姨', hint: ['收信人是賣蛋撻的姨姨。她的屋鋪滿藍白色瓷磚，在鐵造升降機附近，上空浮着一個大蛋撻。', '收信人係賣蛋撻嘅姨姨。佢間屋鋪滿藍白色瓷磚，喺鐵造升降機附近，上空浮住一個大蛋撻。'], done: ['姨姨：「Obrigada！」吃一個剛出爐的蛋撻吧，上面可以撒肉桂粉！', '多謝！食個啱啱出爐嘅蛋撻啦，上面可以灑啲肉桂粉㗎！'], back: '電車的叮叮聲回來了', cap: '蛋撻姨姨收到信' } };
const DIR = a => Math.abs(a) < .785 ? '前面' : Math.abs(a) > 2.356 ? '後面' : a > 0 ? '左邊' : '右邊';
const ORDER = ['p_fado', 'p_bell', 'p_nata'];
const QUIZ = [
  { q: ['里斯本為什麼還在用細小的舊電車？', '里斯本點解仲用緊細細架嘅舊電車？'], a: ['路太斜太窄', '大電車走不到'], b: ['大家都喜歡', '慢慢坐車'], ok: 0, why: ['對！山路又斜又窄，彎又急，只有小電車才走得到。', '啱喇！山路又斜又窄，彎又急，得細架嘅電車先行到。'] },
  { q: ['葡式蛋撻為什麼會用那麼多蛋黃？', '葡式蛋撻點解會用咁多蛋黃？'], a: ['因為黃色', '看起來更好吃'], b: ['蛋白用來漿衣服', '剩下很多蛋黃'], ok: 1, why: ['對！相傳修道院用蛋白漿衣服，蛋黃就拿來做甜點，一點也不浪費。', '啱喇！相傳修道院用蛋白漿衫，蛋黃就攞嚟做甜品，一啲都冇嘥到。'] },
  { q: ['大地震之後，哪裏的街道仍然彎彎曲曲？', '大地震之後，邊度嘅街道仲係彎彎曲曲？'], a: ['阿爾法瑪老區', '有晾衣繩的窄巷'], b: ['奧古斯塔街', '凱旋門後面的大街'], ok: 0, why: ['對！阿爾法瑪大致逃過一劫；奧古斯塔街是重建的，所以又直又整齊。', '啱喇！阿爾法瑪大致逃過一劫；奧古斯塔街係重建嘅，所以又直又整齊。'] }];

let LW = null, LS = null; // 世界、場景
const Lis = {
  INTRO, MARKS, PTN, JOBS, ORDER, QUIZ, zone: [380, -460, 760, 980],
  ready: false, prog: 0, shots: [], path: [], snd: {}, want: null,
  async load(onP) {
    const [mj, bj, a, b, ij] = await grab([['models.json', 9.9e6], ['birds.json', .39e6], ['facade.jpg', 1.9e6], ['facade_n.jpg', .13e6], ['isla.json', .43e6]], p => onP(p * .9));
    readModels(JSON.parse(await mj.text())); readModels(JSON.parse(await bj.text())); readModels(JSON.parse(await ij.text())); const tx = async (bl, srgb) => { const im = await createImageBitmap(bl, { imageOrientation: 'flipY' }), t = new THREE.Texture(im); t.flipY = false; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; }; const tex = [await tx(a, 1), await tx(b, 0)]; onP(.93); await new Promise(r => setTimeout(r, 30));
    LS = this.sc = new THREE.Scene(); LW = this.w = new City(LS, tex); addPads(LW, [{ n: '商業廣場', x: -34, z: 130 }, { n: '羅西烏廣場', x: PL.rossio[0], z: PL.rossio[1] + 22 }, { n: '廣場東邊', x: 48, z: 150 }, { n: '太陽門', x: PL.portas[0], z: PL.portas[1] + 9 }]); this.gulls = new Mates(LS, 'g', GSLOT, 1.05, 10); this.ravens = new Mates(LS, 'r', RSLOT, .92, 9); H.skin(); Cock.skin(); this.ready = true; onP(1);
    for (const c of this.INTRO) if (c.img) { const i = new Image(); i.src = c.img; c.el = i; }
  },
  reset(cover) {
    const w = LW; this.gulls.reset(); this.ravens.reset(); MM.reset(); Object.assign(S, { t: S.t || 0, pitch: 0, roll: 0, yaw: w.yaw0, spd: 0, vy: 0, n: 0, max: 0, alt: 0, skim: 0, cl: 0, tod: 0, stand: 1, shake: 0, white: 0, wind: 0, hold: 0, ex: 0, ld: null, tk: 0, dist: 4.6, said: {}, pull: 0, dv: 0, mail: 0 }); S.pos.copy(w.p0); S.camQ.setFromEuler(new THREE.Euler(0, w.yaw0, 0)); S.camP.copy(S.pos);
    for (const n of w.note) { n.got = 0; n.m.visible = true; n.m.position.copy(n.base); n.m.scale.setScalar(1.15); } for (const l of w.lines) l.done = false; for (const n of w.npc) n.done = 0; w.c1.i = w.c2.i = 0; w.c3 = null; S.hi = S.pies = 0; for (const f of w.folk) { f.hi = 0; f.up = -1; f.z = f.z0; } w.toss = null; this.opp = null; this.pieN = 0; w.tramAt(40); this.tp = 40; for (const s of w.spot) s.t = -1;
    this.shots = []; this.path = []; this.snd = {}; this.pt = 0; this.capQ = null; this.want = null; this.spin = 0; this.qi = 0; go(cover ? 'cover' : 'intro'); this.ci = -1;
  },
  say(id, a, b, who = 'nar', sec, o) { if (id && S.said[id]) return 0; if (id) S.said[id] = 1; const d = Voice.say(who, b, o); $('say').textContent = a; $('say').style.opacity = 1; sayT = sec || Math.max(4, d + .8); return d; },
  cap(t) { this.capQ = t; },
  shot() { // 畫完一格後立即截圖
    if (!this.capQ) return; const c = document.createElement('canvas'), s = R3.domElement; c.width = 480; c.height = 300; const k = Math.max(480 / s.width, 300 / s.height), w = s.width * k, h = s.height * k; c.getContext('2d').drawImage(s, (480 - w) / 2, (300 - h) / 2, w, h); this.shots.push({ c, t: this.capQ, x: S.pos.x, z: S.pos.z, ch: AC.ch }); this.capQ = null; S.white = Math.max(S.white, .22); Snd.tone(1900, .05, .12, 'square');
  },
  /* 飛行：沿航線（course）或自由（free） */
  lids: [[-1500, 690, 150, 52]], // 橋底：固定航線時不可以高過橋面
  fly(dt, o) {
    const p = S.pos, b = P.bank, free = o.free; let ey = 0, lat = 0, gyy = o.gy ?? p.y, w = 60;
    if (o.c) { let rm = Math.min(o.c.room[o.c.i], o.c.room[Math.min(o.c.n - 1, o.c.i + 8)]); for (const [x, z, r, y] of this.lids) rm = Math.min(rm, lerp(Math.max(0, y - o.T.a.y), 999, sst(r * .5, r * 2.2, Math.hypot(x - p.x, z - p.z)))); S.ex = clamp((S.ex || 0) + (P.lift > .12 ? P.lift * 30 : P.tuck ? -30 : -5) * dt, 0, rm); if (P.lift > .12 && S.ex > 1) S.vy += P.lift * 14 * dt; } else S.ex = 0;
    if (o.c) { const T = o.T, c = o.c, L = Math.round((26 + S.spd * .5) / c.ds), q = c.at(c.i + L); lat = T.lat; w = T.w; const off = clamp(lat, -w, w) * .55, k = c.at(c.i + L), k2 = c.at(c.i + L + 2), l = Math.hypot(k2.x - k.x, k2.z - k.z) || 1, tx = q.x - (k2.z - k.z) / l * off, tz = q.z + (k2.x - k.x) / l * off; ey = wrap(Math.atan2(-(tx - p.x), -(tz - p.z)) - S.yaw); gyy = c.at(c.i + Math.round((8 + S.spd * .55) / c.ds)).y + S.ex; }
    if (o.to) ey = wrap(Math.atan2(-(o.to.x - p.x), -(o.to.z - p.z)) - S.yaw);
    const edge = o.c ? sst(w * .45, w, Math.abs(lat)) : (o.edge || 0), as = free ? edge : lerp(.95, .4, sst(.15, .6, Math.abs(b)) * (1 - edge)), away = o.c && Math.sign(b) === Math.sign(lat) ? 1 - edge * .9 : 1;
    const rt = clamp(b * (free ? 1.05 : .8) * away + clamp(-ey * 2.7, -1.08, 1.08) * Math.min(1, as), -1.2, 1.2); S.roll += (rt - S.roll) * (1 - Math.exp(-dt * 4)); S.yaw = wrap(S.yaw - 9.8 * Math.tan(S.roll * .95) / Math.max(S.spd, 15) * 1.75 * dt);
    const floor = free || o.to ? Math.max(LW.roof(p.x, p.z), LW.roof(p.x - Math.sin(S.yaw) * 30, p.z - Math.cos(S.yaw) * 30)) + 5.5 : 0;
    let pt; if (free) pt = P.lift * .26 - (P.tuck ? .75 : 0) - sst(300, 340, p.y) * .7 + (p.y < floor ? clamp((floor - p.y) * .07, 0, .7) : p.y < floor + 10 && P.tuck ? .35 : 0); if (free && o.aim == null) S.vy += (Math.max(0, P.lift - .08) * 48 * (1 - sst(275, 325, p.y)) - (P.tuck ? 14 * sst(floor + 25, floor + 90, p.y) : 0)) * dt;
    if (free && o.aim != null && p.y > floor) pt = clamp((o.aim - p.y) / 60, -.45, .4);
    if (!free) { const va = clamp(Math.atan2(gyy - p.y, 24 + S.spd * .55), -.9, .7), tight = sst(16, 6, w); pt = va * lerp(.9, 1.05, tight) + (P.lift * .32 - (P.tuck ? .38 : 0)) * (1 - tight * .8) + (o.up || 0); if (o.to && p.y < floor) pt = Math.max(pt, .3); }
    if (p.y < 4.6 && pt < 0) pt *= clamp((p.y - 1.5) / 3, 0, 1); S.pitch += (pt - S.pitch) * (1 - Math.exp(-dt * (free ? 2.6 : 4))); S.spd += (-12 * Math.sin(S.pitch) - (S.spd - (o.cruise || 30)) * .28) * dt; S.spd = clamp(S.spd, 15, 92);
    if (P.flap) { S.vy += (free ? 11 : 6) * P.flap * (w < 9 ? .3 : 1); S.spd += 5 * P.flap; Snd.whoosh(.35, 180, 700, .45); S.flapK = 1; P.flap = 0; } S.vy *= Math.exp(-dt * 1.8); move(dt);
    if (o.c) { const T = o.c.track(p), m = Math.abs(T.lat) - T.w; if (m > 0) { const s = Math.sign(T.lat), k = T.w < 9 ? 1 : Math.min(1, dt * 2); p.x -= T.nx * s * m * k; p.z -= T.nz * s * m * k; if (T.w < 9 && m > .25 && !(S.bump > 0)) { S.bump = .7; S.shake = .35; Snd.whoosh(.4, 90, 240, .25); } } const top = T.a.y + (T.w < 9 ? 4.5 : 30) + S.ex, bot = T.a.y - (T.w < 9 ? 3 : 20); if (p.y > top) p.y += (top - p.y) * Math.min(1, dt * 5); if (p.y < bot) p.y += (bot - p.y) * Math.min(1, dt * 6); } else if (p.y < floor - 2.5) p.y += (floor - 2.5 - p.y) * Math.min(1, dt * 7);
    S.bump = Math.max(0, (S.bump || 0) - dt);
  },
  passMarks(n) { const p = S.pos; for (const m of this.MARKS) if (m[0] === n && !S.said[m[3]] && Math.hypot(m[1] - p.x, m[2] - p.z) < 34) { S.said[m[3]] = 1; this.place(m[3], m[4], this.PTN[m[4]]); this.say(null, m[5], m[3] + '。' + m[6], 'nar', 0, { post: ['en', m[4]] }); } },
  place(a, e, p) { const q = $('place'); q.innerHTML = ''; for (const [t, x] of [['b', a], ['i', e], ['small', p && p !== e ? p : '']]) if (x) { const o = document.createElement(t); o.textContent = x; q.append(o); } q.style.opacity = 1; this.plT = 7; },
  step(dt) {
    const p = S.pos, w = LW; S.t += dt; S.pt += dt; S.shake *= Math.exp(-dt * 2.5); S.flapK = Math.max(0, (S.flapK || 0) - dt * 2.5); S.white *= Math.exp(-dt * 1.6); let mode = this.snd.p_fado ? 'fado' : 'hush', tod = S.tod;
    switch (S.ph) {
      case 'cover': mode = ''; tod = .55; break;
      case 'intro': mode = 'calm'; tod = .1; this.intro(dt); break;
      case 'ready': tod = .1; if (!S.said.cas) { S.said.cas = 1; this.place('聖喬治城堡', 'São Jorge Castle', 'Castelo de São Jorge'); } this.say('a', '小滿：「三封信，三種聲音。出發吧！」', '三封信，三種聲音。出發啦！', 'man', 4.4); if (S.pt > 1.2) cue('spread', '張開雙臂'); if (S.pt > 1.2 && ARM_OK() && P.seen) S.hold += dt; if (S.hold > 1.4 && S.pt > 4) { P.jump = false; P.flap = 0; go('edge'); } break;
      case 'edge': cue('jump', '跳！'); if ((P.jump || P.flap || S.pt > 9) && S.pt > .4) { P.jump = false; P.flap = 0; cue(''); go('fall'); S.spd = 8; Snd.whoosh(.8, 120, 900, 1.4); } break;
      case 'fall': S.stand = Math.max(0, S.stand - dt * 1.9); S.pitch += ((S.pt < .3 ? .15 : -.72) - S.pitch) * (1 - Math.exp(-dt * 3.4)); S.spd += 20 * dt; move(dt); S.shake = Math.max(S.shake, S.spd / 300); if (S.pt > .7) cue('spread', '張開雙臂！'); if (S.pt > .9 && !S.said.c0) { S.said.c0 = 1; this.cap('由聖喬治城堡躍下'); } if ((S.pt > 1.2 && ARM_OK()) || S.pt > 1.9) { cue(''); go('run1'); w.c1.i = w.c1.near(p.x, p.z); S.pull = .4; Snd.whoosh(1, 200, 1400, 1.2); } break;
      case 'run1': { S.stand = 0; const c = w.c1, T = c.track(p); S.pull = Math.max(0, S.pull - dt * .7); const nar = T.w < 9; this.fly(dt, { c, T, cruise: nar ? 24 : p.y < 7 && p.z > -100 ? 36 : 29, up: S.pull * .6 }); tod = .1 + .35 * T.k; this.passMarks(1); cue(S.pt < 5 ? 'bank' : T.w < 7 && p.x > 600 ? 'bank' : p.z < -330 && p.x < 20 && T.k > .8 ? 'flap' : '', S.pt < 5 ? '傾側轉彎' : T.w < 7 && p.x > 600 ? '跟着窄巷，傾側！' : '拍翼，飛高一點！');
        if (!S.said.c1 && p.x > 690 && p.z < -296) { S.said.c1 = 1; this.cap('鑽過阿爾法瑪窄巷'); } if (!S.said.c2 && Math.abs(p.x) < 14 && p.z < 62 && p.z > 20) { S.said.c2 = 1; this.cap('直飛奧古斯塔街凱旋門'); } if (!S.said.c20 && p.z > 40 && p.x < 600 && p.x > 300) { S.said.c20 = 1; this.cap('貼着特茹河飛行'); }
        this.river(p); this.lines(c); if (c.i >= c.n - 9) { cue(''); go('lift'); this.spin = 0; this.a0 = Math.atan2(p.z - PL.lift[1], p.x - PL.lift[0]); } break; }
      case 'lift': { const a = Math.atan2(p.z - PL.lift[1], p.x - PL.lift[0]); this.spin += Math.max(0, wrap(a - this.a0)); this.a0 = a; const good = clamp(P.bank * 1.3 + P.lift * .5, 0, 1), R = 37; tmp.set(PL.lift[0] + Math.cos(a + .6) * R, 0, PL.lift[1] + Math.sin(a + .6) * R); const bk = P.bank; P.bank = clamp(bk, -.2, .3); this.fly(dt, { to: tmp, cruise: 24, gy: Math.min(p.y + 7 + good * 7, 99) }); P.bank = bk; S.vy += (3 + good * 7) * dt * sst(104, 88, p.y); cue(p.y < 84 ? 'right' : '', '向右傾，乘香氣上升'); if (p.y > 62 && !S.said.c3) { S.said.c3 = 1; this.cap('繞着聖胡斯塔升降機上升'); }
        if (p.y > 84 && p.z < PL.lift[1] - 22 && Math.abs(wrap(S.yaw + 1.57)) < .8) { go('run2'); w.c2.i = w.c2.near(p.x, p.z); cue(''); } break; }
      case 'run2': { const c = w.c2, T = c.track(p), sT = p.x > 150; if (sT) { const k = w.tp.reduce((b, q, i) => { const d = (q.x - p.x) ** 2 + (q.z - p.z) ** 2; return d < b[0] ? [d, i] : b; }, [1e9, 0])[1] / 260 * w.tl, gap = 44 - 66 * sst(435, 545, p.x), want = k + gap; this.tp = clamp(p.x < 215 ? want : Math.max(this.tp + dt * 5, Math.min(want, this.tp + dt * 60)), 40, w.tl - 12); w.tramAt(this.tp); } this.fly(dt, { c, T, cruise: T.w < 9 ? 23 : 29 }); tod = .45 + .4 * T.k; this.passMarks(2); this.lines(c); cue(p.x > 400 && p.x < 540 && p.z > -400 ? 'flap' : '', '拍翼，追過電車！'); if (p.x > 430 && !S.said.c4) { S.said.c4 = 1; this.cap('追過 28 號電車'); } if (c.i >= c.n - 8) { cue(''); go('free'); this.nextJob(); } break; }
      case 'free': this.free(dt); tod = 1; break;
      case 'joy': tod = 1.1; this.fly(dt, { free: 1, cruise: 24 }); mode = 'fado'; if (S.pt > 1) this.say('joy', '三種聲音都回來了。你聽，整個里斯本都在唱歌！', '三種聲音都返晒嚟喇。你聽吓，成個里斯本都唱緊歌！', 'nar', 7); if (S.pt > 6.5) { const f = [p.x - Math.sin(S.yaw) * 20, p.z - Math.cos(S.yaw) * 20, 'a', Math.max(p.y, 60), 50]; const wy = WAY3.slice(); w.c3 = new Course(p.z > -150 ? wy : [[-380, -130, 'a', 104, 40], ...wy], f); w.c3.i = 0; go('run3'); } break;
      case 'run3': { const c = w.c3, T = c.track(p); mode = 'fado'; if (p.x > -2000) cue(''); this.escort(p); this.fly(dt, { c, T, cruise: p.x < -700 && p.x > -1900 ? 46 : 36 }); tod = lerp(1.1, 2, T.k); if (S.pt < 5) this.say('sun', '向着夕陽飛，那邊就是大西洋。', '向住夕陽飛，嗰邊就係大西洋喇。', 'man', 5); this.passMarks(3); if (p.x < -1400 && !S.said.c5) { S.said.c5 = 1; this.cap('穿過四月二十五日大橋'); } if (p.x < -2100) cue('up', '舉高雙手，減速'); if (c.i >= c.n - 6) { go('land'); this.l0 = p.clone(); } break; }
      case 'land': { mode = 'fado'; tod = 2; if (!S.said.perch) { S.said.perch = 1; const e = this.land0(); this.ravens.land([[e.x + 1.15, e.y - .62, e.z + .9, -.5], [e.x - .9, e.y - .62, e.z - 1.3, 2.4]]); } const k = sst(0, 2.6, S.pt), e = this.land0(); S.spd += (4 - S.spd) * dt * 2; p.x = lerp(this.l0.x, e.x, k); p.z = lerp(this.l0.z, e.z, k); p.y = lerp(this.l0.y, e.y, k ** 1.6) + Math.sin(k * 3.14) * 2; S.yaw += wrap(1.45 - S.yaw) * dt * 2.5; S.roll += (P.bank * .25 - S.roll) * dt * 3; S.pitch += (.3 * (1 - k) - S.pitch) * dt * 3; S.stand = sst(.55, 1, k); if (S.pt > 2.7) { cue(''); S.spd = 0; S.pitch = S.roll = 0; go('done'); this.cap('降落貝倫塔'); this.place('貝倫塔', 'Belém Tower', 'Torre de Belém'); this.say('bel', '這裏是貝倫塔，守護河口五百多年。蛋撻的故鄉，就在附近！', '呢度係貝倫塔，守護河口五百幾年喇。蛋撻嘅故鄉，就喺附近！', 'nar', 8, { post: ['en', 'Belém Tower'] }); this.w8 = 0; } break; }
      case 'done': mode = 'fado'; tod = 2; S.stand = 1; if (!S.said.bye && S.pt > .3) { S.said.bye = 1; w.cheer(p, 60); } if ((S.pt > 4 && !Voice.on) || S.pt > 15) { go('quiz'); this.qi = 0; this.qs = 0; this.quizShow(); } break;
      case 'quiz': mode = 'calm'; tod = 2; S.stand = 1; this.quiz(dt); break;
      case 'report': mode = 'fado'; tod = 2; S.stand = 1; drawRoute(S.pt); break;
    }
    this.gulls.update(S.t, dt); this.ravens.update(S.t, dt);
    S.tod += (tod - S.tod) * (1 - Math.exp(-dt * 1.2)); const fl = /fall|run|lift|free|joy|land/.test(S.ph);
    if (fl) { const up = P.lift > .75 || S.flapK > .6; if (up && !this.wv) w.cheer(p); this.wv = up; if (S.ph === 'run1' && p.z < 190 && p.z > 60 && Math.abs(p.x) < 20 && !S.said.wave) { S.said.wave = 1; w.cheer(p, 200); this.cap('商業廣場的人浪'); }
      if (S.ph === 'run1' && p.x < 20 && Math.abs(p.x) < 20 && p.z < 175 && p.z > 70) cue('up', '舉手，跟大家打招呼！'); const PT = [[1, 0, -95], [1, 0, -250], [2, 420, -272]]; PT.forEach(([n, x, z], i) => { if (S.ph === 'run' + n && !S.said['pie' + i] && Math.hypot(p.x - x, p.z - z) < 14) { S.said['pie' + i] = 1; w.throwPie(p); if (!this.pieN++) this.say(null, '街坊：「送你一個蛋撻，接住！」', '送個蛋撻畀你，接住呀！', 'npc', 3.5); } }); }
    if (fl) { S.max = Math.max(S.max, S.spd); S.alt = Math.max(S.alt, p.y); this.pt = (this.pt || 0) + dt; if (this.pt > .3) { this.pt = 0; this.path.push([p.x, p.z, p.y]); }
      if (p.y < 7 && LW.roof(p.x, p.z) < 1) { S.skim += S.spd * dt; for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const cx1 = Math.cos(S.yaw), sz = -Math.sin(S.yaw); emit(tmp.set(p.x + cx1 * s * rr(.2, 1.3), .2, p.z + sz * s * rr(.2, 1.3)), X.set(cx1 * s * rr(1, 5) - Math.sin(S.yaw) * S.spd * .5, rr(2, 6), sz * s * rr(1, 5) - Math.cos(S.yaw) * S.spd * .5)); } }
      for (const l of w.note) { if (!l.got) { l.m.rotation.y = S.t * 2 + l.base.x; l.m.position.y = l.base.y + Math.sin(S.t * 2.4 + l.base.x) * .35; if (l.m.position.distanceToSquared(p) < 42) { l.got = .001; S.n++; Snd.chime(S.n); } } else if (l.m.visible) { l.got += dt * 3; l.m.position.lerp(p, Math.min(1, dt * 14)); l.m.scale.setScalar(Math.max(.01, 1 - l.got)); if (l.got >= 1) l.m.visible = false; } } }
    if (P.cam && !P.seen && fl) cue('spread', '請站回鏡頭前'); if (sayT > 0 && (sayT -= dt) <= 0) { if (Voice.on && sayT > -6) sayT = .1; else $('say').style.opacity = 0; } if (this.plT > 0 && (this.plT -= dt) <= 0) $('place').style.opacity = 0;
    Snd.wind(fl ? S.spd : 9, S.roll, 0, S.t); if (S.ph !== 'cover' && mode) Band.play({ slow: mode === 'calm' || (/ready|edge/.test(S.ph)), viola: !!this.snd.p_fado || S.ph === 'report', reed: !!this.snd.p_nata, party: !!this.snd.p_nata && /joy|run3|land|done|report/.test(S.ph) }); this.amb(dt); P.jump = S.ph === 'edge' && P.jump; if (!fl && S.ph !== 'edge') P.flap = 0;
  },
  /* 特茹河：海鷗一隻、三隻、八隻，最後成群 */
  river(p) {
    const g = this.gulls, s = S.said; if (p.z < -40 || p.x > 790) return;
    if (p.x > 175 && p.z < 300) { const n = p.x > 745 ? 0 : p.x > 655 ? 1 : p.x > 560 ? 3 : p.x > 440 ? 8 : 18; if (n > g.n) { const big = n === 18; Snd.gull(big ? 1.5 : .8, rr(-.6, .6)); Snd.wings(big ? 9 : 4, big ? .5 : .22); if (big) { setTimeout(() => Snd.gull(1.2, -.7), 420); setTimeout(() => Snd.gull(1.2, .7), 800); S.shake = Math.max(S.shake, .22); } g.call(n); } }
    if (!s.gu1 && p.x < 470 && p.x > 200 && (!Voice.on || p.x < 400)) { s.gu1 = 1; this.say(null, '海鷗來陪你了！牠們借着海風滑翔，不用常常拍翼。', '海鷗嚟陪你喇！佢哋借住海風滑翔，唔使成日拍翼㗎。', 'nar', 5); }
    if (p.x < 440 && p.x > 250) cue('flap', '拍翼，一起飛！');
    if (g.here >= 8 && S.flapK > .9 && S.t > (this.gw || 0)) { this.gw = S.t + 1.2; Snd.wings(5, .32); Snd.gull(1); }
    if (!s.gu2 && g.here >= 12 && p.x < 380) { s.gu2 = 1; this.cap('和海鷗一起貼水飛'); }
    if (!s.gu3 && p.x < 172) { s.gu3 = 1; g.leave(); Snd.wings(8, .4); Snd.gull(1, .5); cue(''); }
  },
  /* 大橋到貝倫塔：兩隻渡鴉 */
  escort(p) {
    const r = this.ravens, s = S.said; if (p.x < -640 && r.n < 1) { r.call(1); Snd.raven(.6); Snd.wings(4, .25); } if (p.x < -800 && r.n < 2) { r.call(2); Snd.raven(-.6); Snd.wings(4, .25); }
    if (!s.rv1 && p.x < -1540 && (!Voice.on || p.x < -1750)) { s.rv1 = 1; this.say(null, '看，市徽上的兩隻渡鴉！傳說牠們守護過聖文森的船，今天來守護你。', '你睇，市徽上面嗰兩隻渡鴉呀！傳說佢哋守護過聖文森隻船，今日嚟守護你。', 'nar', 7); }
    if (!s.rv2 && p.x < -1700 && r.here > 1) { s.rv2 = 1; this.cap('兩隻渡鴉護送'); }
  },
  introMap(k, t) { drawIntroMap(k, t); },
  land0() { return tmp.set(PL.belem[0], .6 + 34.3 + .86, PL.belem[1] - 2).clone(); },
  lines(c) { const w = LW; for (const l of w.lines) if (!l.done && l.c === c && c.i >= l.i - 1) { l.done = true; const n = Math.abs(S.pos.y - l.y); l.u.kick.value = clamp(1.25 - n / 10, .3, 1); Snd.whoosh(.5, 500, 1800, .32); if (n < 1.9) { S.cl++; S.shake = .2; if (S.cl === 1) this.say('sock', '唔準：「這是誰的襪子？」', '呢隻係邊個嘅襪嚟㗎？', 'cock', 3); } } },
  /* ---- 自由派信 ---- */
  deliver(q) { const p = S.pos; q.done = 1; S.mail++; const J = this.JOBS[q.k]; this.snd[q.k] = S.t; this.cap(J.cap); $('clue').style.opacity = 0; for (let i = 0; i < 6; i++) setTimeout(() => Snd.chime(i), i * 90); if (q.k === 'p_bell') Snd.bell(0); if (q.k === 'p_nata') Snd.ding(); this.say(null, J.done[0], J.done[1], q.k === 'p_bell' ? 'cock' : 'npc', 8, { pre: ['pt', q.k === 'p_bell' ? 'Obrigado!' : 'Obrigada!'] }); this.place(J.back); this.plT = 5; this.opp = null; LW.cheer(p, 130); q.pop = 0; this.gap = 7.5; this.ft = -99; cue('');  },
  nextJob() { this.want = this.ORDER.find(k => !LW.npc.find(n => n.k === k).done); this.ft = 0; this.hinted = 0; this.nh = 0; if (!this.want) { cue(''); go('joy'); return; } const j = this.JOBS[this.want]; $('clueT').textContent = j.hint[0]; this.opp = null; $('clue').style.opacity = 1; this.say(null, '自由飛行：找出收信人！', j.hint[1], 'nar', 5); },
  free(dt) {
    const p = S.pos, j = this.JOBS[this.want], n = LW.npc.find(q => q.k === this.want), Z = this.zone, R = Math.hypot(p.x - Z[0], p.z - Z[1]), edge = sst(Z[2], Z[3], R), out = edge > .02; this.ft += dt;
    for (const q of LW.npc) if (!q.done && (Math.hypot(q.x - p.x, q.z - p.z) < 27 && Math.abs(p.y - q.y) < 26 || S.ld?.on && Math.hypot(q.x - p.x, q.z - p.z) < 48)) this.deliver(q);
    if (S.ld) { this.opp = null; if (this.ft < -1) this.ft = -99; this.rest(dt); return; } S.stand = Math.max(0, S.stand - dt * 1.9);
    const help = this.ft > 95 && P.lift < .2 && !P.tuck; this.fly(dt, { free: 1, cruise: P.tuck ? 30 : P.lift > .2 ? 32 : 26, edge: help ? .8 : edge, to: help ? n : out ? { x: Z[0], z: Z[1] } : null, aim: help ? n.y + 8 : null }); // 找太久就由風帶路
    const dx = n.x - p.x, dz = n.z - p.z, d = Math.hypot(dx, dz), side = wrap(Math.atan2(-dx, -dz) - S.yaw), opp = wrap(side + Math.PI);
    this.opp = this.ft > -1 ? Math.atan2(dz, -dx) : null; // 唔準的箭嘴：和目標剛好相反
    if (this.ft > 8 && d > 120 && this.ft > (this.nh || 0) && !Voice.on) { const w = DIR(opp), c = this.hinted++ % 2 === 0; this.nh = this.ft + 13; if (c) this.say(null, `唔準：「在${w}！一定是${w}！」`, `喺${w}！一定係${w}！`, 'cock', 5); else this.say(null, `小滿：「牠指${w}，那麼信就在${DIR(side)}！」`, `佢指${w}，噉封信就喺${DIR(side)}！`, 'man', 5); }
    const high = d < 260 && p.y > n.y + 70 && !out && !help, rise = this.ft > 6 && this.ft < 14 && S.mail === 0 && p.y < 240;
    cue(high ? 'tuck' : rise ? 'up' : this.ft < 6 && S.mail === 0 ? 'bank' : out ? 'right' : this.ft > 40 && d > 60 && Math.abs(side) > .5 ? (side > 0 ? 'left' : 'right') : '', high ? '收翼，俯衝！' : rise ? '舉高雙手，飛上高空！' : out ? '風把你吹回城裏' : this.ft > 40 ? (side > 0 ? '向左傾' : '向右傾') : '自由飛！傾側轉彎');
    // 低飛時收翼就可以降落
    if (S.t > (this.spT || 0)) { this.spT = S.t + .25; const pd = S.t > (S.up || 0) ? padNear(p) : null; this.pad = pd; this.sp = pd ? pd.at() : p.y - Math.max(0, LW.th(p.x, p.z)) < 60 ? this.spot(p) : null; } S.tk = P.tuck ? (S.tk || 0) + dt : 0;
    if (this.pad && this.ft > -90) cue('tuck', '收翼，降落' + this.pad.n); else if (this.pad) cue('tuck', '收翼，可以降落');
    if (this.sp && S.tk > (this.pad ? .3 : .5)) { S.ld = { t: 0, a: p.clone(), b: this.sp, h: 0, pad: this.pad }; this.sp = this.pad = null; cue(''); Snd.whoosh(.5, 500, 160, 1); } else if (this.sp && !S.said.ld && !cueK && (this.ft > 15 || this.ft < -1)) cue('tuck', '收翼，可以降落');
    if (this.ft < -1) { this.gap -= dt; if (this.gap <= 0 && !(Voice.on && this.gap > -6)) this.nextJob(); else this.ft = -99; }
  },
  /* ---- 降落：街道、廣場、碼頭、沙灘都可以，屋頂和水面不可以 ---- */
  okSpot(x, z) { const w = LW, g = w.th(x, z); if (g < 1 || w.roof(x, z) > g + 1 || w.wet?.(x, z)) return 0; for (let k = 0; k < 8; k++) { const a = k * .785, u = x + Math.cos(a) * 7, v = z + Math.sin(a) * 7, h = w.th(u, v); if (h < .5 || Math.abs(h - g) > 2.4 || w.roof(u, v) > h + 1) return 0; } return 1; },
  spot(p) { const far = clamp(p.y - LW.th(p.x, p.z), 14, 60); for (let r = far * .7; r < far * .7 + 60; r += 7) for (const a of [0, .25, -.25, .5, -.5, .8, -.8, 1.15, -1.15]) { const x = p.x - Math.sin(S.yaw + a) * r, z = p.z - Math.cos(S.yaw + a) * r; if (this.okSpot(x, z)) return new V3(x, LW.th(x, z) + .97, z); } return null; },
  rest(dt) {
    const L = S.ld, p = S.pos; L.t += dt; if (L.pad) L.b = L.pad.at(); const k = sst(0, 2.4, L.t);
    if (k < 1) { S.spd += (5 - S.spd) * dt * 2; p.lerpVectors(L.a, L.b, k); p.y = lerp(L.a.y, L.b.y, k ** 1.5) + Math.sin(k * 3.14) * 1.5; S.vy = 0; const y = Math.atan2(-(L.b.x - L.a.x), -(L.b.z - L.a.z)); S.yaw += wrap(y - S.yaw) * Math.min(1, dt * 3); S.roll *= Math.exp(-dt * 3); S.pitch += (.3 * (1 - k) - S.pitch) * dt * 4; S.stand = sst(.5, 1, k); P.flap = 0; P.jump = false; return; }
    p.copy(L.b); S.spd = S.pitch = S.roll = S.vy = 0; S.stand = 1; S.yaw = wrap(S.yaw - P.bank * 1.3 * dt);
    if (!L.on) { L.on = 1; LW.cheer(p, 75); Snd.chime(2); if (L.pad) { this.place(L.pad.n, L.pad.e || ''); if (!S.said['p' + L.pad.n] && (S.padN = (S.padN || 0) + 1) < 3) this.cap('降落' + L.pad.n); S.said['p' + L.pad.n] = 1; } if (!S.said.ld) { S.said.ld = 1; if (!L.pad) this.cap('降落地面歇一歇'); this.say(null, '小滿：「歇一歇。想走的時候，拍一拍翼就可以了。」', '唞一唞先。想走嗰陣，拍下翼就得㗎喇。', 'man', 5); } }
    cue(L.t > 3.4 ? 'flap' : '', '拍翼，再起飛'); L.h = P.lift > .7 ? L.h + dt : 0; if (L.t > 3 && (P.flap || P.jump || L.h > .7)) { S.ld = null; S.up = S.t + 7; S.tk = 0; P.flap = 0; P.jump = false; S.spd = 20; S.vy = 20; S.flapK = 1; cue(''); LW.cheer(p, 75); Snd.whoosh(.8, 160, 1100, .9); }
  },
  amb(dt) { const s = this.snd; if (s.p_bell && S.t > (this.nb || 0)) { this.nb = S.t + rr(7, 11); Snd.bell(rr(0, .2)); } if (s.p_nata && S.t > (this.nt || 0)) { this.nt = S.t + rr(5, 9); Snd.ding(); } },
  /* ---- 介紹：滑鼠按小按鈕可以跳過 ---- */
  skip(all) { if (S.ph !== 'intro') return; Voice.stop(); if (all) this.ci = this.INTRO.length - 1; this.nextCard(); },
  intro(dt) {
    this.ct = (this.ct || 0) + dt; const c = this.INTRO[this.ci]; if (c) { if (c.map) this.introMap(c.map, this.ct); if (c.after && !this.aft && this.ct > this.cs && !Voice.on) { this.aft = 1; this.cs = this.ct + Voice.say(c.after[0], c.after[2]); $('cardS').textContent = c.after[1]; return; } const hold = c.map === 1 ? 9 : 5; if (this.ct < Math.max(this.cs, hold) || (Voice.on && this.ct < this.cs + 14)) return; }
    this.nextCard();
  },
  nextCard() { this.ci++; this.ct = 0; this.aft = 0; const n = this.INTRO[this.ci]; if (!n) { $('card').hidden = true; $('hud').hidden = $('tool').hidden = false; $('hud').className = ''; go('ready'); return; }
    $('card').hidden = false; $('cardT').textContent = n.t; $('cardE').textContent = n.e || ''; $('cardS').textContent = n.s[0]; $('cardI').hidden = !n.img; $('cardM').hidden = !n.map; $('card').className = n.img || n.map ? '' : 'live'; if (n.img) { $('cardI').src = n.img; $('cardI').style.animation = 'none'; void $('cardI').offsetWidth; $('cardI').style.animation = ''; } $('dots').innerHTML = this.INTRO.map((_, i) => `<i class="${i <= this.ci ? 'on' : ''}"></i>`).join(''); this.cs = Voice.say('nar', n.s[1], n.post ? { post: ['en', n.post] } : n.e ? { post: [n.pt ? 'pt' : 'en', n.e] } : {}) + .6; if (!n.img && !n.map) Voice.on || 0;
  },
  /* ---- 問答：舉左手或右手 ---- */
  quizShow() { const q = this.QUIZ[this.qi]; $('quiz').hidden = false; $('hud').hidden = $('tool').hidden = true; $('qT').textContent = q.q[0]; for (const [e, t] of [['qA', q.a], ['qB', q.b]]) { const o = $(e); o.className = ''; o.querySelector('b').textContent = t[0]; o.querySelector('span').textContent = t[1]; o.style.setProperty('--f', 0); } for (const [e, z, key] of [['lA', '左腳', '← 鍵'], ['lB', '右腳', '→ 鍵']]) $(e).textContent = P.cam ? z : z + ' ' + key; $('qN').textContent = `第 ${this.qi + 1} 題，共 ${this.QUIZ.length} 題`; $('qW').textContent = this.ask = P.cam ? '學紅鸛單腳站！提起左腳或右腳，停一停來選' : '按左鍵或右鍵來選（也可以點選）'; this.qf = [0, 0]; this.nl = 0; this.qd = 0; this.qt = 0; Voice.say('nar', q.q[1] + `提起左腳，${q.a[0]}。提起右腳，${q.b[0]}。`); },
  pick(i) { const q = this.QUIZ[this.qi]; if (this.qd) return; if (i === q.ok) { this.qd = 1; this.qt = 0; $(i ? 'qB' : 'qA').className = 'ok'; $('qW').textContent = q.why[0]; this.qs2 = Voice.say('nar', q.why[1]) + 1; for (let k = 0; k < 5; k++) setTimeout(() => Snd.chime(k), k * 80); if (!this.miss) this.qs++; } else { this.miss = 1; $(i ? 'qB' : 'qA').className = 'no'; $('qW').textContent = '唔準：「我也是選這個！」……那麼，應該是另一個。'; Voice.say('cock', '我都係揀呢個㗎！噉即係，應該係另外嗰個。'); this.qf = [0, 0]; } },
  quiz(dt) { this.qt += dt; flamPic($('hA'), 0, S.t, this.qf[0]); flamPic($('hB'), 1, S.t, this.qf[1]); if (this.qd) { if (this.qt > this.qs2 && !(Voice.on && this.qt < this.qs2 + 10)) { this.qi++; this.miss = 0; if (this.qi < this.QUIZ.length) this.quizShow(); else { $('quiz').hidden = true; go('report'); reportShow(); } } return; } if (this.qt < 1.5) return; let L = Keys.ArrowLeft, R = Keys.ArrowRight;
    if (P.cam) { // 看不到腿就請玩家站後；地方不夠就改用舉手
      this.nl = P.legs ? Math.max(0, this.nl - dt * 2) : this.nl + dt; const arm = this.nl > 7; L ||= P.kl > .9 || arm && P.l > .55 && P.r < .2; R ||= P.kr > .9 || arm && P.r > .55 && P.l < .2; const m = arm ? '看不到你的腿。可以改為舉起左手或右手' : this.nl > 1.5 ? '請站後一點，讓鏡頭看到你的膝蓋和腳' : this.ask; if (!this.miss && $('qW').textContent !== m) $('qW').textContent = m; }
    [L, R].forEach((v, i) => { this.qf[i] = clamp(this.qf[i] + (v ? dt / 1.1 : -dt * .9), 0, 1); $(i ? 'qB' : 'qA').style.setProperty('--f', this.qf[i]); if (this.qf[i] >= 1) { this.qf[i] = 0; this.pick(i); } }); },
  cam(dt) { // 封面、介紹和結尾的鏡頭
    const p = S.pos, t = S.t; cam.up.set(0, 1, 0);
    if (S.ph === 'cover') { const y = S.yaw, f = [-Math.sin(y), -Math.cos(y)], l = [Math.cos(y) * -1, Math.sin(y)], k = Math.sin(t * .22) * .25, A = 1.75, B = 2.15 + k; cam.position.set(p.x + f[0] * A + l[0] * B, p.y + .42, p.z + f[1] * A + l[1] * B); const rx = -l[0] * 0 + f[0] * 1.15, rz = f[1] * 1.15; cam.lookAt(p.x + rx - l[0] * .2, p.y + .24, p.z + rz - l[1] * .2); H.look(-.72 + Math.sin(t * .5) * .1); return 50; }
    if (S.ph === 'intro') { const a = .6 + t * .035; cam.position.set(230 + Math.sin(a) * 620, 205, -300 + Math.cos(a) * 620); cam.lookAt(250, 30, -420); return 46; }
    if (/done|quiz|report/.test(S.ph)) { const a = -.5 + S.t * .03 % 6.28, c = S.ph === 'done' ? 1 : 1.5; tmp.set(p.x + Math.cos(a) * 7 * c, p.y + 1.8 * c, p.z + Math.sin(a) * 7 * c); cam.position.lerp(tmp, 1 - Math.exp(-dt * 1.8)); tq.copy(cam.quaternion); cam.lookAt(p.x - 1, p.y + .4, p.z - .5); const q = cam.quaternion.clone(); cam.quaternion.copy(tq).slerp(q, 1 - Math.exp(-dt * 3)); return 56; }
    return 0;
  }
};

/* 答題圖示：一隻紅鸛單腳站，提起左邊或右邊的腳（跟照鏡一樣的左右） */
function flamPic(c, right, t, f) {
  const x = c.getContext('2d'), W = c.width, k = Math.max(f, Math.min(1, Math.max(0, .5 - Math.cos(t * 2.4) * .8))); x.clearRect(0, 0, W, W); x.save(); x.lineCap = x.lineJoin = 'round'; if (right) { x.translate(W, 0); x.scale(-1, 1); }
  const L = (col, w, q) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); q.forEach(([u, v], i) => i ? x.lineTo(u, v) : x.moveTo(u, v)); x.stroke(); }, lean = k * 5; x.translate(lean, 0);
  L('#ff9db4', 9, [[130, 122], [130 - lean * .6, 166], [131 - lean, 205]]); L('#ff9db4', 9, [[119 - lean, 207], [145 - lean, 207]]); // 站着的腳
  const kx = lerp(96, 66, k), ky = lerp(166, 142, k), fx = lerp(94, 78, k), fy = lerp(205, 176, k); L('#ffd34d', 13, [[98, 120], [kx, ky], [fx, fy]]); L('#ffd34d', 13, [[fx - 13, fy + 2 + k * 7], [fx + 11, fy + 2]]); // 提起的腳
  x.strokeStyle = '#ff86a3'; x.lineWidth = 15; x.beginPath(); x.moveTo(126, 88); x.bezierCurveTo(160, 62, 88, 58, 110, 28); x.stroke(); x.fillStyle = '#ff86a3'; x.beginPath(); x.ellipse(113, 27, 16, 13, 0, 0, 7); x.fill(); x.fillStyle = '#fff5e0'; x.beginPath(); x.moveTo(102, 20); x.quadraticCurveTo(78, 24, 80, 44); x.quadraticCurveTo(94, 42, 103, 34); x.fill(); x.fillStyle = '#16324a'; x.beginPath(); x.moveTo(83, 33); x.lineTo(80, 45); x.lineTo(91, 40); x.fill(); x.beginPath(); x.arc(110, 23, 3, 0, 7); x.fill();
  x.fillStyle = '#ff9db4'; x.beginPath(); x.ellipse(114, 104, 45, 29, 0, 0, 7); x.fill(); x.fillStyle = '#ff6f92'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(114 + s * 27, 107, 17, 22, s * .35, 0, 7); x.fill(); } x.fillStyle = '#ffc4d1'; x.beginPath(); x.ellipse(114, 118, 13, 10, 0, 0, 7); x.fill();
  x.globalAlpha = .35 + .65 * k; L('#ffd34d', 9, [[28, 176], [28, 128]]); L('#ffd34d', 9, [[13, 145], [28, 126], [43, 145]]); x.restore();
}
/* ---------- 降落墊：自由飛行時可以降落的清楚位置（沒有金光，只有帆布、小旗和字牌） ---------- */
function addPads(w, list) {
  const sc = w.scene, mk = t => { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d'); x.font = '900 58px "Chiron GoRound TC","PingFang HK","Noto Sans TC",sans-serif'; const n = Math.min(500, x.measureText(t).width + 64); x.fillStyle = '#fff5e0'; x.beginPath(); x.roundRect(256 - n / 2, 8, n, 90, 40); x.fill(); x.beginPath(); x.moveTo(236, 96); x.lineTo(256, 124); x.lineTo(276, 96); x.fill(); x.fillStyle = '#16324a'; x.textAlign = 'center'; x.fillText(t, 256, 74); const q = new THREE.CanvasTexture(c); q.colorSpace = THREE.SRGBColorSpace; return q; };
  w.pads = list.map(q => {
    const g = new THREE.Group(), s = q.s || 1.2; g.add(mdl('pad', 0, 0, 0, 0, s)); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: mk('降落 ' + q.n), transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false })); sp.renderOrder = 19; sp.center.set(.5, 0); g.add(sp); q.g = g; q.sp = sp;
    if (q.on) { g.position.set(q.u, q.y, 0); q.on.add(g); } else { let y = 0; for (let i = 0; i < 9; i++) y = Math.max(y, w.th(q.x + (i ? Math.cos(i * .785) * 3.6 * s : 0), q.z + (i ? Math.sin(i * .785) * 3.6 * s : 0))); g.position.set(q.x, y + .02, q.z); sc.add(g); w.folk = w.folk.filter(f => Math.hypot(f.x - q.x, f.z - q.z) > 6.5); }
    q.at = () => { g.updateWorldMatrix(true, false); const v = new V3().setFromMatrixPosition(g.matrixWorld); v.y += .19 * s + .97; return v; }; return q;
  });
}
function padNear(p) { let b = null, m = 1e9; for (const q of LW.pads || []) { const a = q.at(), d = Math.hypot(a.x - p.x, a.z - p.z); if (d > 125 || p.y - a.y > 95) continue; const t = Math.abs(wrap(Math.atan2(-(a.x - p.x), -(a.z - p.z)) - S.yaw)); if (t > 1.5 && d > 45) continue; const c = d + t * 30; if (c < m) { m = c; b = q; } } return b; }
function padsView() { for (const q of LW.pads || []) { const on = S.ph === 'free'; q.g.visible = on; if (!on) continue; const a = q.at(), d = cam.position.distanceTo(a), h = Math.max(6, d * .34); q.sp.visible = d > 24 && d < 620 && !S.ld; q.sp.scale.set(h, h / 4, 1); q.sp.position.y = 4 + d * .035; q.sp.material.opacity = sst(620, 480, d) * sst(24, 40, d); } }
/* ---------- 地圖 ---------- */
const LANDC = '#f3e3bd', SEA = '#2b7d9c', INK = '#16324a', CORAL = '#e4573b';
function fitC(c, W = 1600, Hh = 900) { if (c.width !== W) { c.width = W; c.height = Hh; } return c.getContext('2d'); }
function label(x, t, px, py, s = 34, col = '#fff', al = 'left') { x.font = `900 ${s}px "Chiron GoRound TC","PingFang HK","Noto Sans TC",sans-serif`; x.textAlign = al; x.lineJoin = 'round'; x.strokeStyle = 'rgba(12,44,68,.85)'; x.lineWidth = s * .28; x.strokeText(t, px, py); x.fillStyle = col; x.fillText(t, px, py); }
function pin(x, px, py, r = 13) { x.fillStyle = CORAL; x.strokeStyle = '#fff'; x.lineWidth = r * .42; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); x.stroke(); }

function cityMap() { // 由遊戲地勢畫出立體陰影，地標位置按真實經緯度
  const A = AC.M; if (A.base) return A.base; const W = 800, Hh = 450, c = document.createElement('canvas'); c.width = W; c.height = Hh; const x = c.getContext('2d'), im = x.createImageData(W, Hh); const [X0, Z0, X1, Z1] = A.box; for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) { const a = lerp(X0, X1, i / W), b = lerp(Z0, Z1, j / Hh), h = A.th(a, b), k = (j * W + i) * 4; let r = 43, g = 125, bl = 156; if (h > 0) { const s = clamp(.93 + (A.th(a + 8, b + 8) - h) * .035 * -1, .6, 1.25), e = clamp(h / 120, 0, 1); r = lerp(246, 222, e) * s; g = lerp(232, 190, e) * s; bl = lerp(200, 132, e) * s; } else { const d = clamp(A.dw(a, b) / 160, 0, 1); r = lerp(96, 43, d); g = lerp(176, 125, d); bl = lerp(190, 156, d); } im.data[k] = r; im.data[k + 1] = g; im.data[k + 2] = bl; im.data[k + 3] = 255; } x.putImageData(im, 0, 0); if (A.deco) A.deco(x, (u, v) => [(u - X0) / (X1 - X0) * W, (v - Z0) / (Z1 - Z0) * Hh]); return A.base = c;
}
const CMAP = [-2560, -1180, 1620, 1171]; const mp = (a, b) => { const C = AC.M.box; return [(a - C[0]) / (C[2] - C[0]) * 1600, (b - C[1]) / (C[3] - C[1]) * 900]; };
function drawIntroMap(k, t) {
  const x = fitC($('cardM'), 1600, 640); x.setTransform(1, 0, 0, 1, 0, k === 1 ? -130 : -121);
  if (k === 1) { // 歐洲 → 葡萄牙 → 特茹河口
    const e = v => v * v * (3 - 2 * v), z = e(clamp((t - 2) / 3.4, 0, 1)), y = e(clamp((t - 7) / 2.6, 0, 1)), lon = lerp(lerp(4, -7.9, z), -9.16, y), lat = lerp(lerp(46.5, 39.6, z), 38.72, y), sp = Math.exp(lerp(lerp(Math.log(34), Math.log(9), z), Math.log(1.5), y)), sc = 1600 / sp, kx = sc * Math.cos(lat * Math.PI / 180) / Math.cos(.7), P2 = q => [800 + (q[0] - lon) * kx, 450 - (q[1] - lat) * kx / Math.cos(lat * Math.PI / 180)];
    x.fillStyle = SEA; x.fillRect(0, 0, 1600, 900); const poly = (L, f, s, w) => { x.beginPath(); for (const r of L) r.forEach((q, i) => { const a = P2(q); i ? x.lineTo(a[0], a[1]) : x.moveTo(a[0], a[1]); }); if (f) { x.fillStyle = f; x.fill(); } if (s) { x.strokeStyle = s; x.lineWidth = w; x.stroke(); } };
    if (y < .55) { poly(GEO.eu, LANDC, '#fff8e4', 3); poly(GEO.bd, null, 'rgba(120,90,50,.45)', 2); poly(GEO.pt, CORAL, '#fff', 3); } else { const r = GEO.near[0], cl = [[...r, [-6, 39.6], [-6, 37.8]]]; poly(cl, LANDC, '#fff8e4', 5); }
    if (z < .6) { const a = P2([-8, 39.6]); label(x, '葡萄牙 Portugal', a[0] - 26, a[1] + 10, 42, '#fff', 'right'); const b = P2([8, 47.5]); label(x, '歐洲 Europe', b[0], b[1], 56, '#fff', 'center'); } else if (y < .5) { const a = P2([-9.137, 38.71]); pin(x, ...a, 16); label(x, '里斯本', a[0] - 30, a[1] + 4, 54, '#fff', 'right'); label(x, 'Lisbon', a[0] - 30, a[1] + 42, 32, '#ffe2a6', 'right'); const b = P2([-11.3, 41]); label(x, '大西洋', ...b, 46, '#cfeaf0', 'center'); const c = P2([-5, 40.6]); label(x, '西班牙', ...c, 46, '#fff', 'center'); } else { const a = P2([-9.137, 38.71]); pin(x, ...a, 18); label(x, '里斯本 Lisbon', a[0] + 6, a[1] - 34, 56, '#fff', 'center'); const b = P2([-9.62, 38.55]); label(x, '大西洋', ...b, 50, '#cfeaf0', 'center'); const c = P2([-8.93, 38.79]); label(x, '特茹河 Tagus', ...c, 40, '#cfeaf0', 'left'); }
  } else { x.imageSmoothingEnabled = true; x.drawImage(cityMap(), 0, 0, 1600, 900); const n = t / .9; routeDash(x, clamp((t - 1) / 9, 0, 1)); names(x, n); }
}
const NAMES = [['castle', '聖喬治城堡', 10, -44], ['portas', '太陽門', 26, 34], [[0, 92], '商業廣場', -14, 58, 'center'], ['lift', '升降機', -26, -22, 'right'], ['se', '主教座堂', 4, 44, 'center'], ['dome', '先賢祠', -18, 46], ['bridge', '四月二十五日大橋', 0, -44, 'center'], ['belem', '貝倫塔', 18, 62]];
const ENG = { castle: 'São Jorge Castle', portas: 'Portas do Sol', lift: 'Santa Justa Lift', se: 'Lisbon Cathedral', dome: 'National Pantheon', bridge: '25th of April Bridge', belem: 'Belém Tower' };
function names(x, n = 99) { const M = AC.M; M.names.forEach(([k, t, dx, dy, al], i) => { if (i > n) return; const a = mp(...(typeof k === 'string' ? M.pl[k] : k)); pin(x, a[0], a[1], 9); label(x, t, a[0] + dx, a[1] + dy, 29, '#fff', al || 'left'); label(x, M.eng[k] || M.eng[0], a[0] + dx, a[1] + dy + 22, 19, '#ffe2a6', al || 'left'); }); M.sea(x); x.save(); x.translate(1545, 70); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, -42); x.lineTo(16, 8); x.lineTo(0, 0); x.lineTo(-16, 8); x.fill(); x.restore(); label(x, '北', 1545, 112, 30, '#fff', 'center'); }
Lis.M = { box: CMAP, th: TH, dw: (a, b) => b - shoreZ(a), names: NAMES, eng: Object.assign(ENG, { 0: 'Commerce Square' }), pl: PL, c: [420, -270, 880], cx: [-1670, 420], cz: [-270, 285], spots: [['castle', '聖喬治城堡', 'São Jorge Castle', 'castle'], ['portas', '太陽門', 'Portas do Sol', 'star'], [[0, 120], '商業廣場', 'Commerce Square', 'arch'], [[0, -170], '奧古斯塔街', 'Augusta Street', ''], ['lift', '升降機', 'Santa Justa Lift', 'lift'], ['se', '主教座堂', 'Lisbon Cathedral', 'church'], ['dome', '先賢祠', 'National Pantheon', 'dome'], ['rossio', '羅西烏廣場', 'Rossio Square', 'star'], ['bridge', '四月二十五日大橋', '25th of April Bridge', 'bridge'], ['belem', '貝倫塔', 'Belém Tower', 'tower']], off: { p_fado: [70, 60], p_bell: [-75, 45], p_nata: [60, -70] }, lines: () => [[[PL.bridge[0], shoreZ(PL.bridge[0]) - 60], [PL.bridge[0], southZ(PL.bridge[0]) + 60]]],
  sea(x) { label(x, '特茹河', ...mp(300, 520), 46, '#cfeaf0', 'center'); label(x, 'Tagus River', mp(300, 520)[0], mp(300, 520)[1] + 34, 27, '#cfeaf0', 'center'); label(x, '← 大西洋', ...mp(-2540, 500), 36, '#cfeaf0'); } };
let AC = Lis; // 目前的城市
function routeDash(x, k) { const pts = [...LW.c1.p, ...LW.c2.p]; x.setLineDash([16, 14]); x.strokeStyle = '#fff'; x.lineWidth = 7; x.beginPath(); for (let i = 0; i < pts.length * k; i += 3) { const a = mp(pts[i].x, pts[i].z); i ? x.lineTo(...a) : x.moveTo(...a); } x.stroke(); x.setLineDash([]); }
function reportShow() {
  $('rep').hidden = false; $('rN').textContent = `${S.mail}／3`; $('rS').textContent = Math.round(S.max * 3.6); $('rK').textContent = Math.round(S.skim); $('rH').textContent = S.hi || 0; $('rP').textContent = S.pies || 0; $('rM').textContent = `${S.n}／${AC.noteN?.() || LW.note.length}`; $('rQ').textContent = `${AC.qs}／${AC.QUIZ.length}`;
  const g = $('pics'); g.innerHTML = ''; AC.shots.forEach((s, i) => { const f = document.createElement('figure'), c = document.createElement('figcaption'); c.textContent = `${i + 1} ${s.t}`; f.append(s.c, c); f.style.animationDelay = (.8 + i * (AC.shots.length > 12 ? .4 : .55)) + 's'; g.append(f); }); AC.drawn = 0; $('rep').className = AC.shots.length > 12 ? 'many' : '';
  AC.say(null, '', AC.bye || '里斯本嘅聲音，全部返嚟喇。呢個就係你今日飛過嘅路線。今日你同好多街坊打過招呼呀！', 'nar');
}
function drawRoute(t) { if (t > 9 && AC.drawn) return; const x = fitC($('rMap')), k = clamp((t - .5) / 6.5, 0, 1), a = AC.path, n = Math.floor(a.length * k); x.drawImage(cityMap(), 0, 0, 1600, 900); x.lineJoin = x.lineCap = 'round'; for (const [w, c] of [[16, 'rgba(12,44,68,.55)'], [9, '#ffd34d']]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); for (let i = 0; i < n; i++) { const q = mp(a[i][0], a[i][1]); i ? x.lineTo(...q) : x.moveTo(...q); } x.stroke(); } names(x); AC.shots.forEach((s, i) => { if (i > t / .55) return; const q = mp(s.x, s.z); x.fillStyle = CORAL; x.strokeStyle = '#fff'; x.lineWidth = 4; x.beginPath(); x.arc(...q, 21, 0, 7); x.fill(); x.stroke(); x.font = '900 27px "Chiron GoRound TC",sans-serif'; x.textAlign = 'center'; x.fillStyle = '#fff'; x.fillText(i + 1, q[0], q[1] + 10); }); if (n && k < 1) { const q = mp(a[n - 1][0], a[n - 1][1]); x.fillStyle = '#fff'; x.beginPath(); x.arc(...q, 12, 0, 7); x.fill(); } if (t > 9) AC.drawn = 1; }

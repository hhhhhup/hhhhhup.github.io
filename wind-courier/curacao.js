/* curacao.js：第二站庫拉索。三章：環島（isla.js）→ 岩洞 → 市區派信，最後飛去小庫拉索島。每句＝[字幕, 廣東話旁白]。 */
const Cur = Object.create(Lis);
Object.assign(Cur, {
  ready: false, full: true, ch: 'city', snd: {}, shots: [], path: [], zone: [470, -130, 860, 1060], bye: '庫拉索嘅顏色，全部返嚟喇。呢個就係你今日飛過嘅路線。今日你同好多街坊打過招呼呀！',
  INTRO: [
    { map: 1, t: '庫拉索在哪裏？', e: 'Curaçao', s: ['這裏是加勒比海，在南美洲的北面。庫拉索是一個長長的小島，首府叫威廉斯塔德。', '呢度係加勒比海，喺南美洲嘅北面。庫拉索係一個長長嘅細島，首府叫威廉斯塔德。'] },
    { map: 2, full: 1, t: '今天的飛行路線', e: 'Around the island', s: ['我們由全島最高的基督山跳下去，繞過西邊的海灣和紅鸛鹽田，鑽過岩洞，再飛入市區派信，最後飛去海上的燈塔小島。', '我哋由全島最高嘅基督山跳落去，繞過西邊嘅海灣同紅鸛鹽田，鑽過岩洞，再飛入市區派信，最後飛去海上嘅燈塔小島。'] },
    { map: 2, full: 0, t: '今天的飛行路線', e: 'From Fort Nassau', s: ['我們會由山頂的納索堡起飛，穿過大橋底，貼着海灣飛過浮橋，再鑽進市區的街道。', '我哋會由山頂嘅納索堡起飛，穿過大橋底，貼住海灣飛過浮橋，再鑽入市區嘅街道。'] },
    { img: 'cu_white.jpg', t: '不准再用白色！', e: 'Willemstad', s: ['從前這裏的屋都塗上白石灰，太陽一照，刺眼得叫人頭痛。一八一七年，島上規定不可以再用白色外牆，城市就變成一盒顏色筆。', '以前呢度啲屋全部塗白石灰，太陽一照，刺眼到頭都痛埋。一八一七年，島上規定唔可以再用白色外牆，成個城市就變成一盒顏色筆。'] },
    { img: 'cu_town.jpg', t: '會搖擺的老太太', e: 'Queen Emma Bridge', s: ['這條浮橋浮在十六隻船上，一八八八年已經有了。有大船要進來，整條橋就會慢慢搖開，所以大家叫它「搖擺的老太太」。', '呢座浮橋浮喺十六隻船上面，一八八八年已經有喇。有大船要入嚟，成座橋就會慢慢搖開，所以大家叫佢做搖擺嘅老太太。'] },
    { img: 'cu_cast.jpg', t: '學一句當地話', e: 'Papiamentu', s: ['這裏的人說帕皮亞門托語。早晨，叫做 Bon dia。有人跟你說，你就揮揮手吧！', '呢度嘅人講帕皮亞門托語。早晨，就噉講。有人同你講，你就揮下手啦！'], post: 'Bon dia', after: ['cock', '唔準：「我識講十種語言，每一種都講錯。」', '我識講十種語言㗎，每一種都講錯。'] },
    { img: null, t: '顏色給風吹走了', s: ['可是今天早上，島上的屋全部變回白色。帶顏色的風，被封在三封信裏。信在你的袋子裏，飛過的地方，會漏出一點點顏色。', '但係今朝，島上啲屋全部變返白色。帶顏色嘅風，俾人封咗喺三封信入面。封信喺你個袋度，飛過嘅地方，會漏少少顏色出嚟。'] }],
  IMARKS: [ // 環島：[x, z, 名, 英文, 字幕, 旁白]
    [660, -700, '七灣國家公園', 'Shete Boka', '海浪衝進岩縫，可以噴到幾層樓高！三種海龜都會來這裏生蛋。', '海浪衝入岩罅，可以噴到幾層樓咁高！三種海龜都會嚟呢度生蛋。'],
    [-1110, -830, '西角灣', 'Westpunt', '島的西邊風平浪靜。看，水面有海龜！', '島嘅西邊風平浪靜。你睇，水面有海龜呀！'],
    [-1128, -345, '大克尼普海灘', 'Grote Knip', '白色的沙，藍綠色的水。低頭看看，大家在沙灘跟你揮手！', '白色嘅沙，藍綠色嘅水。望下下面，大家喺沙灘同你揮手呀！'],
    [-480, 810, '紅鸛鹽田', 'Sint Willibrordus', '從前這裏曬海水取鹽，現在住滿了紅鸛。可是……牠們都變成白色了！', '以前呢度曬海水攞鹽，而家住滿紅鸛。但係，佢哋全部變咗白色呀！'],
    [1150, 140, '哈托石崖', 'Hato', '前面這幅石牆，從前是海底的珊瑚。裏面有一個岩洞！', '前面呢幅石牆，以前係海底嘅珊瑚。入面有個岩洞㗎！']],
  MARKS: [
    [1, 364, -553, '朱麗安娜女王大橋', 'Queen Juliana Bridge', '橋底離水面有五十六米，大貨船都可以穿過！', '座橋離水面有五十六米，大貨船都穿得過！'], [1, 210, -215, '漢德爾碼頭', 'Handelskade', '岸邊這排尖頂屋，學足荷蘭的樣子。你看，它們在變回有顏色！', '岸邊呢排尖頂屋，學足荷蘭嘅款。你睇，佢哋變返有顏色喇！'],
    [1, 44, 30, '艾瑪女王浮橋', 'Queen Emma Bridge', '由橋上飛過去，跟大家揮揮手！', '喺橋上面飛過去，同大家揮下手！'], [1, 110, 392, '阿姆斯特丹堡', 'Fort Amsterdam', '左邊的黃色堡壘，差不多有四百歲了。', '左邊嗰座黃色堡壘，差唔多有四百歲喇。'], [1, 356, 205, '彭達區', 'Punda', '這裏是彭達區，城市最古老的一角。', '呢度係彭達區，成個城市最古老嘅一角。'],
    [3, 364, -553, '朱麗安娜女王大橋', 'Queen Juliana Bridge', '', '']],
  PTN: { 'Queen Juliana Bridge': 'Koningin Julianabrug', 'Queen Emma Bridge': 'Koningin Emmabrug', 'Handelskade': '', 'Fort Amsterdam': '', 'Punda': '' },
  ORDER: ['c_keep', 'c_gran', 'c_rang'],
  JOBS: {
    c_keep: { n: '浮橋船長', hint: ['收信人是浮橋船長。他在浮橋的一邊橋頭，上空浮着一個大船舵。', '收信人係浮橋船長。佢喺浮橋嘅一邊橋頭，上空浮住一個大船舵。'], done: ['船長：「Masha danki!」我去開橋，讓大船過。等一會，你也可以由中間穿過去！', '多謝晒！我去開橋，俾隻大船過。一陣你都可以由中間穿過去㗎！'], back: '藍色回來了', cap: '浮橋船長收到信' },
    c_gran: { n: '拉拉哈婆婆', hint: ['收信人是拉拉哈婆婆。她在水邊的生果市場，上空浮着一個大橙。', '收信人係拉拉哈婆婆。佢喺水邊嘅生果市場，上空浮住一個大橙。'], done: ['婆婆：「Masha danki!」拉拉哈橙又苦又酸，但是曬乾的橙皮很香，可以用來做糖！', '多謝晒！拉拉哈橙又苦又酸，但係曬乾咗啲橙皮好香，可以攞嚟整糖㗎！'], back: '黃色回來了', cap: '拉拉哈婆婆收到信' },
    c_rang: { n: '紅鸛保育員', hint: ['收信人是紅鸛保育員。她在東邊的白色鹽田，上空浮着一隻大紅鸛。', '收信人係紅鸛保育員。佢喺東邊嘅白色鹽田，上空浮住一隻大紅鸛。'], done: ['保育員：「Masha danki!」紅鸛吃了小蝦，羽毛才會變成粉紅色。牠們想陪你飛一段！', '多謝晒！紅鸛食咗啲細蝦，羽毛先會變粉紅色㗎。佢哋想陪你飛一段呀！'], back: '粉紅色回來了', cap: '紅鸛保育員收到信' } },
  QUIZ: [
    { q: ['威廉斯塔德的屋為什麼不再用白色？', '威廉斯塔德啲屋點解唔再用白色？'], a: ['白色太貴', '買不起油漆'], b: ['太刺眼', '看得人頭痛'], ok: 1, why: ['對！太陽照着白牆太刺眼，所以一八一七年起，外牆不可以再用白色。', '啱喇！太陽照住白牆太刺眼，所以一八一七年起，外牆唔可以再用白色。'] },
    { q: ['有大船要過，浮橋會怎樣？', '有大船要過，浮橋會點？'], a: ['慢慢搖開', '像打開一道門'], b: ['沉到水底', '等船過去'], ok: 0, why: ['對！浮橋下面有十六隻船，可以整條搖到岸邊，讓大船過。', '啱喇！浮橋下面有十六隻船，可以成座搖埋岸邊，俾大船過。'] },
    { q: ['紅鸛為什麼是粉紅色的？', '紅鸛點解係粉紅色嘅？'], a: ['因為吃小蝦', '食物裏有顏色'], b: ['曬太陽曬成', '曬得太久'], ok: 0, why: ['對！小蝦和水藻裏有橙紅色素，紅鸛吃得多，羽毛就變粉紅。', '啱喇！細蝦同水藻入面有橙紅色素，紅鸛食得多，羽毛就變粉紅。'] }],
  async load(onP) {
    const [mj] = await grab([['wil.json', 3.6e6]], p => onP(p * .8)); readModels(JSON.parse(await mj.text())); onP(.85); await new Promise(r => setTimeout(r, 30)); const keep = [LS, LW, AC]; AC = this; this.sc = new THREE.Scene(); this.w = new Will(this.sc); { const E = this.w.emma, u = (x, z, n, e, s) => ({ x, z, n, e, s }), J = PC.juli, at = (q, v) => [J[0] + CN[0] * q + CD[0] * v, J[1] + CN[1] * q + CD[1] * v]; addPads(this.w, [{ n: '浮橋', e: 'Queen Emma Bridge', on: E, u: 75, y: 2.5, s: 1.05 }, u(...this.w.padE, '浮橋東邊橋頭', 'Punda'), u(...this.w.padW, '浮橋西邊橋頭', 'Otrobanda'), u(...at(-352, 27), '大橋西邊', 'Queen Juliana Bridge', 1.5), u(...at(352, 27), '大橋東邊', 'Queen Juliana Bridge', 1.5), u(384, -74, '生果市場', 'Fruit market'), u(PC.lag[0] - 140, PC.lag[1] + 34, '紅鸛鹽田', 'Flamingo salt pan')]); }
    onP(.9); await new Promise(r => setTimeout(r, 30)); this.isl = new Isla(new THREE.Scene()); onP(.96); await new Promise(r => setTimeout(r, 30)); this.cav = new Cave(new THREE.Scene()); [LS, LW, AC] = keep; this.flam = new Mates(this.isl.scene, 'f', GSLOT, 1.35, 8); this.bats = new Mates(this.cav.scene, 'b', GSLOT.slice(0, 10).map(q => [q[0] * .8, q[1] * .8, q[2] - 2]), 1.5, 17); this.pl1 = new Plane(this.isl.scene, MMAT); this.pl2 = new Plane(this.sc, MMAT); this.II = this.IMARKS.map(m => this.isl.c1.near(m[0], m[1])); this.ia = IGEO.map(a => this.isl.c1.near(a[0], a[1]));
    this.gulls = new Mates(this.sc, 'f', GSLOT.slice(0, 12), 1.35, 8); this.ravens = new Mates(this.sc, 'g', GSLOT.slice(0, 6), 1.05, 10); this.ready = true; onP(1); for (const c of this.INTRO) if (c.img) { const i = new Image(); i.src = c.img; c.el = i; }
  },
  reset(cover) { this.INTRO = this.INTRO0 ||= this.INTRO; this.INTRO = this.INTRO0.filter(c => c.full === undefined || !!c.full === !!this.full); this.ch = 'city'; this.M = this.MC; this.lids = this.LID; for (const q of [this.pl1, this.pl2]) q.stop(); this.flam.reset(); this.bats.reset(); LW = this.w; LS = this.sc; this.w.clearColour(); this.mask = null; Lis.reset.call(this, cover); this.cool = 0; if (cover) this.w.wv = [1, 1, 1], CU.wave.value.forEach(w => w.z = 4000); this.paths = { isle: [], cave: [], city: this.path }; },
  /* 換章：環島 → 岩洞 → 市區 */
  enter(ch) {
    const w = { isle: this.isl, cave: this.cav, city: this.w }[ch]; this.ch = ch; LW = w; LS = w.scene; mount(LS); this.M = ch === 'isle' ? this.MI : this.MC; this.lids = ch === 'city' ? this.LID : []; this.path = this.paths[ch]; this.pt = 0; w.c1.i = 0;
    if (ch !== 'city') { w.clearColour(); for (const n of w.note) { n.got = 0; n.m.visible = true; n.m.position.copy(n.base); n.m.scale.setScalar(1.15); } for (const f of w.folk) { f.hi = 0; f.up = -1; } w.toss = null; }
    S.pos.copy(w.p0); Object.assign(S, { yaw: w.yaw0, pitch: 0, roll: 0, vy: 0, ex: 0 }); S.camQ.setFromEuler(new THREE.Euler(0, w.yaw0, 0)); S.camP.copy(S.pos); Cock.o = null; MM.reset(); cue(''); if (sayT > 2) sayT = 2;
  },
  nextCard() { Lis.nextCard.call(this); if (S.ph === 'ready' && this.full && this.ch === 'city') { this.enter('isle'); S.white = .8; } },
  noteN() { return this.w.note.length + (this.full ? this.isl.note.length + this.cav.note.length : 0); },
  land0() { const x = KLE[0] - 36, z = KLE[1] - 42; return tmp.set(x, CTH(x, z) + .97, z).clone(); },
  introMap(k, t) { curMap(k, t); },
  deliver(q) {
    const p = S.pos, J = this.JOBS[q.k], i = this.ORDER.indexOf(q.k), w = LW; q.done = 1; S.mail++; this.snd[q.k] = S.t; this.cap(J.cap); $('clue').style.opacity = 0; for (let n = 0; n < 6; n++) setTimeout(() => Snd.chime(n), n * 90); w.wv[i] = 1; CU.wave.value[i].z = 0; S.white = Math.max(S.white, .3);
    if (i === 0) { w.openTo = 1; w.shipT = 0; setTimeout(() => Snd.horn(1), 1200); setTimeout(() => Snd.horn(1), 4600); } if (i === 2) { this.gulls.call(12); Snd.wings(8, .35); }
    this.say(null, J.done[0], J.done[1], 'npc', 8, { pre: ['en', 'Masha danki!'] }); this.place(J.back); this.plT = 5; this.opp = null; w.cheer(p, 130); q.pop = 0; this.gap = i === 0 ? 11 : 8; this.ft = -99; cue('');
  },
  step(dt) {
    const p = S.pos, w = LW, s = S.said; S.t += dt; S.pt += dt; S.shake *= Math.exp(-dt * 2.5); S.flapK = Math.max(0, (S.flapK || 0) - dt * 2.5); S.white *= Math.exp(-dt * 1.6); let tod = S.tod, mode = 1;
    switch (S.ph) {
      case 'cover': mode = 0; tod = .2; break;
      case 'intro': tod = .05; this.intro(dt); break;
      case 'ready': tod = .05; if (!s.cas) { s.cas = 1; this.ch === 'isle' ? this.place('基督山', 'Christoffelberg') : this.place('納索堡', 'Fort Nassau', ''); } if (this.ch === 'isle') this.say('a', '基督山，全島最高，有三百七十二米。下面的樹和紅鸛都變白了，我們去把顏色找回來！', '呢度係基督山，全島最高，有三百七十二米。下面啲樹同紅鸛都變白咗，我哋去搵返啲顏色返嚟！', 'nar', 7); else this.say('a', '小滿：「全部都是白色……好吧，我們去把顏色找回來！」', '全部都係白色。好啦，我哋去搵返啲顏色返嚟！', 'man', 4.6); if (S.pt > 1.2) cue('spread', '張開雙臂'); if (S.pt > 1.2 && ARM_OK() && P.seen) S.hold += dt; if (S.hold > 1.4 && S.pt > 4.2) { P.jump = false; P.flap = 0; go('edge'); } break;
      case 'edge': cue('jump', '跳！'); if ((P.jump || P.flap || S.pt > 9) && S.pt > .4) { P.jump = false; P.flap = 0; cue(''); go('fall'); S.spd = 10; Snd.whoosh(.8, 120, 900, 1.4); } break;
      case 'fall': S.stand = Math.max(0, S.stand - dt * 1.9); S.pitch += ((S.pt < .3 ? .1 : -.3) - S.pitch) * (1 - Math.exp(-dt * 3)); S.spd += 17 * dt; move(dt); if (S.pt > .5) cue('spread', '張開雙臂！'); if (S.pt > .7 && !s.c0) { s.c0 = 1; this.cap(this.ch === 'isle' ? '由基督山躍下' : '由納索堡起飛'); } if ((S.pt > .9 && ARM_OK()) || S.pt > 1.5) { cue(''); go(this.ch === 'isle' ? 'isle' : 'run1'); w.c1.i = w.c1.near(p.x, p.z); S.pull = .2; Snd.whoosh(1, 200, 1400, 1.2); } break;
      case 'isle': this.isle(dt); tod = .02 + .3 * w.c1.i / w.c1.n; break;
      case 'cave': this.cave(dt); tod = .5; break;
      case 'run1': { S.stand = 0; const c = w.c1, T = c.track(p); S.pull = Math.max(0, S.pull - dt * .7); const nar = T.w < 9; this.fly(dt, { c, T, cruise: nar ? 24 : p.y < 9 && p.z < 420 ? 34 : 30, up: S.pull * .5 }); tod = .05 + .3 * T.k; this.passMarks(1); const climb = c.i > c.n - 62 && c.i > 200;
        cue(S.pt < 5 ? 'bank' : nar && p.z > 90 ? 'bank' : climb ? 'flap' : '', S.pt < 5 ? '傾側轉彎' : nar ? '跟着街道，傾側！' : '拍翼，衝上天空！');
        for (const [k, t, f] of [['k1', '穿過大橋底', p.z > -575 && p.z < -500], ['k2', '貼着漢德爾碼頭', p.z > -215 && p.z < -120], ['k3', '飛過浮橋', p.z > 16 && p.x < 70 && p.z < 60 && p.x > 10], ['k4', '鑽進彭達區街道', nar && p.z < 190]]) if (f && !s[k]) { s[k] = 1; this.cap(t); }
        if (!s.hn && Math.hypot(p.x - w.ship.position.x, p.z - w.ship.position.z) < 200) { s.hn = 1; Snd.horn(.8); }
        if (!s.g1 && p.z > 150 && p.x < 0) { s.g1 = 1; this.ravens.call(6); Snd.gull(1); Snd.wings(5, .3); } if (!s.g2 && p.z < 420 && p.x > 265 && s.g1) { s.g2 = 1; this.ravens.leave(); Snd.gull(.8); }
        if (!s.pi && nar && p.z < 110) { s.pi = 1; w.throwPie(p); this.say(null, '街坊：「請你吃一個橙，接住！」', '請你食個橙，接住呀！', 'npc', 3.5); } if (!s.out && p.x < 92 && s.k4) { s.out = 1; Snd.whoosh(.9, 200, 1500, 1.1); this.say(null, '衝出海灣了！', '衝返出嚟海灣喇！', 'man', 3); }
        if (c.i >= c.n - 9) { cue(''); go('free'); this.nextJob(); } break; }
      case 'free': this.free(dt); tod = .35 + S.mail * .28; this.bridge(p); break;
      case 'joy': tod = 1.2; this.fly(dt, { free: 1, cruise: 24 }); if (S.pt > 1) this.say('joy', '三種顏色都回來了！你看，整個城市又變回一盒顏色筆！', '三種顏色都返晒嚟喇！你睇下，成個城市又變返一盒顏色筆！', 'nar', 7); if (S.pt > 1.6 && !s.jy) { s.jy = 1; this.cap('顏色全部回來'); } if (S.pt > 6.5) { const f = [p.x - Math.sin(S.yaw) * 20, p.z - Math.cos(S.yaw) * 20, 'a', Math.max(p.y, 50), 60]; w.c3 = new Course(WAYK3, f, CTH); w.c3.i = 0; go('run3'); } break;
      case 'run3': { const c = w.c3, T = c.track(p), fin = c.i > c.n - 34; this.fly(dt, { c, T, cruise: fin ? 24 : Math.hypot(p.x, p.z) < 420 ? 36 : 46 }); tod = lerp(1.2, 1.68, T.k); if (S.pt < 5) this.say('sun', '最後一程：穿過海港，飛去海上的燈塔小島！', '最後一程，穿過海港，飛去海上嘅燈塔小島！', 'man', 5);
        if (!s.ju && Math.hypot(p.x - 364, p.z + 553) < 60) { s.ju = 1; this.place('朱麗安娜女王大橋', 'Queen Juliana Bridge', ''); } if (!s.gate && Math.hypot(p.x, p.z) < 60) { s.gate = 1; this.say(null, '浮橋打開了，由中間穿過去！', '浮橋打開咗，由中間穿過去！', 'nar', 4); this.cap('穿過打開的浮橋'); Snd.horn(.8); }
        if (!s.p2 && p.z > 300 && p.z < 700 && s.gate) { s.p2 = 1; this.gulls.leave(); this.pl2.start(0); } if (!s.p3 && this.pl2.t > 8) { s.p3 = 1; this.say(null, '小飛機又來了！它帶你飛去小庫拉索島。', '小飛機又嚟喇！佢帶你飛去小庫拉索島。', 'nar', 5); } if (c.i > c.n - 62 && s.p2) this.pl2.leave(); if (fin) this.gulls.leave();
        cue(fin ? 'up' : '', '舉高雙手，減速'); if (c.i >= c.n - 6) { go('land'); this.l0 = p.clone(); this.gulls.leave(); } break; }
      case 'land': { tod = 1.68; const k = sst(0, 2.6, S.pt), e = this.land0(); S.spd += (4 - S.spd) * dt * 2; p.x = lerp(this.l0.x, e.x, k); p.z = lerp(this.l0.z, e.z, k); p.y = lerp(this.l0.y, e.y, k ** 1.6) + Math.sin(k * 3.14) * 3; S.yaw += wrap(Math.atan2(-(KLE[0] - p.x), -(KLE[1] - p.z)) - S.yaw) * dt * 2.5; S.roll += (P.bank * .25 - S.roll) * dt * 3; S.pitch += (.3 * (1 - k) - S.pitch) * dt * 3; S.stand = sst(.55, 1, k); if (S.pt > 2.7) { cue(''); S.spd = 0; S.pitch = S.roll = 0; go('done'); this.cap('降落小庫拉索島'); this.place('小庫拉索島', 'Klein Curaçao', ''); this.say('bel', '小庫拉索島，沒有人在這裏長住。從前的燈塔給颶風吹倒了，現在這座有二十二米高。', '小庫拉索島，冇人喺度長住㗎。以前嗰座燈塔俾颶風吹冧咗，而家呢座有二十二米高。', 'nar', 8, { post: ['en', 'Klein Curaçao'] }); } break; }
      case 'done': tod = 1.68; S.stand = 1; if (!s.bye && S.pt > .3) { s.bye = 1; w.cheer(p, 60); } if ((S.pt > 4 && !Voice.on) || S.pt > 15) { go('quiz'); this.qi = 0; this.qs = 0; this.quizShow(); } break;
      case 'quiz': tod = 1.68; S.stand = 1; this.quiz(dt); break;
      case 'report': tod = 1.68; S.stand = 1; isleRoute(S.pt); break;
    }
    if (this.ch === 'city') { this.gulls.update(S.t, dt); this.ravens.update(S.t, dt); } else if (this.ch === 'isle') this.flam.update(S.t, dt); else this.bats.update(S.t, dt);
    const ask = (this.ch === 'isle' ? this.pl1 : this.pl2).update(dt); if (S.ph === 'isle' && this.pl1.t >= 0) cue(ask ? (ask < 0 ? 'left' : 'right') : '', ask < 0 ? '跟飛機，向左傾！' : '跟飛機，向右傾！');
    S.tod += (tod - S.tod) * (1 - Math.exp(-dt * 1.2)); const fl = /fall|run|isle|cave|free|joy|land/.test(S.ph);
    if (fl) { const ah = S.ph === 'run1' ? 42 : S.ph === 'isle' ? 30 : 12; w.paint(p.x - Math.sin(S.yaw) * ah, p.z - Math.cos(S.yaw) * ah, S.ph === 'run1' ? (p.y < 40 ? 66 : 50) : S.ph === 'isle' ? 95 : p.y < 45 ? 70 : 40, p.y < 130 ? 255 : 110); const up = P.lift > .75 || S.flapK > .6; if (up && !this.wv) w.cheer(p); this.wv = up; S.max = Math.max(S.max, S.spd); S.alt = Math.max(S.alt, p.y); this.pt = (this.pt || 0) + dt; if (this.pt > .3) { this.pt = 0; this.path.push([p.x, p.z, p.y]); }
      if (p.y < 7 && LW.roof(p.x, p.z) < 1) { S.skim += S.spd * dt; for (let i = 0; i < 3; i++) for (const q of [-1, 1]) { const a = Math.cos(S.yaw), b = -Math.sin(S.yaw); emit(tmp.set(p.x + a * q * rr(.2, 1.3), .2, p.z + b * q * rr(.2, 1.3)), X.set(a * q * rr(1, 5) - Math.sin(S.yaw) * S.spd * .5, rr(2, 6), b * q * rr(1, 5) - Math.cos(S.yaw) * S.spd * .5)); } }
      for (const l of w.note) { if (!l.got) { l.m.rotation.y = S.t * 2 + l.base.x; l.m.position.y = l.base.y + Math.sin(S.t * 2.4 + l.base.x) * .35; if (l.m.position.distanceToSquared(p) < 42) { l.got = .001; S.n++; Snd.chime(S.n); w.paint(p.x, p.z, 95); } } else if (l.m.visible) { l.got += dt * 3; l.m.position.lerp(p, Math.min(1, dt * 14)); l.m.scale.setScalar(Math.max(.01, 1 - l.got)); if (l.got >= 1) l.m.visible = false; } } }
    if (P.cam && !P.seen && fl) cue('spread', '請站回鏡頭前'); if (sayT > 0 && (sayT -= dt) <= 0) { if (Voice.on && sayT > -6) sayT = .1; else $('say').style.opacity = 0; } if (this.plT > 0 && (this.plT -= dt) <= 0) $('place').style.opacity = 0;
    Snd.wind(fl ? S.spd : 9, S.roll, 0, S.t); if (S.ph !== 'cover' && mode) Band.playC({ slow: /intro|ready|edge|quiz/.test(S.ph), drum: !/intro|ready|edge|quiz/.test(S.ph), loud: !!this.snd.c_keep, scrape: !!this.snd.c_gran, organ: !!this.snd.c_rang, party: !!this.snd.c_rang && /joy|run3|land|done|report/.test(S.ph) }); P.jump = S.ph === 'edge' && P.jump; if (!fl && S.ph !== 'edge') P.flap = 0;
  },
  LID: [[364, -553, 150, 46]],
  /* ---------- 第一章：環島 ---------- */
  isle(dt) {
    const p = S.pos, w = LW, s = S.said, c = w.c1, T = c.track(p), f = this.flam, P1 = this.pl1; S.stand = 0; S.pull = Math.max(0, S.pull - dt * .7); this.fly(dt, { c, T, cruise: P1.t >= 0 ? 34 : p.y < 16 ? 36 : 40, up: S.pull * .5 });
    { const g = w.roof(p.x, p.z) + 4; if (p.y < g && T.w > 13) p.y += (g - p.y) * Math.min(1, dt * 6); } cue(S.pt < 5 ? 'bank' : '', '傾側轉彎');
    this.IMARKS.forEach((m, i) => { if (c.i >= this.II[i] && !s[m[2]]) { s[m[2]] = 1; this.place(m[2], m[3]); this.say(null, m[4], m[2] + '。' + m[5], 'nar', 0, { post: ['en', m[3]] }); } });
    if (!s.bk && c.i > this.II[0] + 24 && !Voice.on) { s.bk = 1; this.say(null, '小滿：「飛近浪花，它會把你托上去！」', '飛近啲浪花，佢會托你上去㗎！', 'man', 4); }
    for (const b of w.blow) if (b.t > .1 && b.t < 2.6 && Math.hypot(b.x - p.x, b.z - p.z) < 30 && p.y < 34) { S.vy += 34 * dt; if (!b.hit) { b.hit = 1; S.shake = .4; Snd.whoosh(.8, 200, 1300, .9); Snd.chime(3); if (!s.bw) { s.bw = 1; this.cap('七灣的浪花'); } } } else if (b.t < 0) b.hit = 0;
    if (!s.tt && c.i > this.II[1] + 50) { s.tt = 1; this.cap('海龜海灣'); } if (!s.kn && c.i > this.II[2] + 34) { s.kn = 1; w.cheer(p, 130); this.cap('大克尼普海灘'); }
    const J = Math.hypot(p.x - PI_.jan[0], p.z - PI_.jan[1]); if (J < 190 && P1.t < 0 && !s.f3) cue('flap', '拍翼，叫紅鸛一起飛！'); if (!s.f1 && J < 150) { s.f1 = 1; f.call(6); Snd.wings(8, .4); S.shake = .25; } if (s.f1 && f.n < 18 && (S.flapK > .8 || P.lift > .7 || J < 60) && S.t > (this.fw || 0)) { this.fw = S.t + .7; f.call(Math.min(18, f.n + 6)); Snd.wings(8, .4); Snd.chime(f.n % 5); }
    if (!s.f2 && f.here > 9) { s.f2 = 1; this.cap('和紅鸛一起飛'); this.say(null, '你看，牠們又變回粉紅色了！紅鸛吃小蝦和藻類，羽毛才會有顏色。', '你睇，佢哋又變返粉紅色喇！紅鸛食細蝦同藻類，啲羽毛先會有顏色㗎。', 'nar', 6); }
    if (!s.f3 && p.x > 300 && p.z > 560 && p.z < 860) { s.f3 = 1; f.leave(); cue(''); P1.start(1); } if (s.f3 && !s.q1 && P1.t > 3.2) { s.q1 = 1; this.say(null, '機師：「早晨！你飛得真好。跟我一起左右搖吧！」', '早晨！你飛得好叻呀。跟我一齊左右搖啦！', 'npc', 5, { post: ['en', 'Bon dia'] }); this.cap('和小飛機並排飛'); }
    if (P1.t > 27.6 && !s.q2) { s.q2 = 1; P1.leave(); const ok = P1.hit > 3; this.say(null, ok ? '機師：「合作得很好！再見！」真的飛機要離得遠遠地看啊。' : '機師：「再見！」真的飛機要離得遠遠地看啊。', ok ? '合作得好好呀，拜拜！記住，真嘅飛機要離得遠遠噉睇呀。' : '拜拜！記住，真嘅飛機要離得遠遠噉睇呀。', 'npc', 6); if (ok) { for (let i = 0; i < 4; i++) setTimeout(() => Snd.chime(i), i * 90); } }
    if (c.i > c.n - 90) P1.leave(); if (c.i > c.n - 40) cue('bank', '對準洞口！'); if (c.i >= c.n - 7 || c.i > c.n - 60 && Math.hypot(p.x - w.mouth[0], p.z - w.mouth[1]) < 11) { P1.stop(); this.enter('cave'); go('cave'); S.spd = 22; S.white = 1; Snd.whoosh(.9, 900, 160, 1.4); }
  },
  /* ---------- 第二章：岩洞 ---------- */
  cave(dt) {
    const p = S.pos, s = S.said, c = LW.c1, T = c.track(p); S.stand = 0; this.fly(dt, { c, T, cruise: 20 }); cue(S.pt > 3 && S.pt < 9 ? 'bank' : '', '避開石柱，傾側！');
    if (S.pt > .6 && !s.hc) { s.hc = 1; this.place('哈托岩洞', 'Hato Caves'); this.say(null, '哈托岩洞。洞頂的水一滴一滴落下來，要很多很多年，才長成這些石柱。', '哈托岩洞。洞頂啲水一滴一滴噉跌落嚟，要好多好多年，先生成呢啲石柱。', 'nar', 7, { post: ['en', 'Hato Caves'] }); }
    if (T.k > .3 && !s.h1) { s.h1 = 1; this.cap('鑽過哈托岩洞'); } if (T.k > .46 && !s.bt) { s.bt = 1; this.bats.call(10); Snd.flutter(); } if (T.k > .52 && !s.b2 && !Voice.on) { s.b2 = 1; this.say(null, '不用怕，這些是長鼻蝙蝠，牠們最愛吃花蜜。', '唔使驚，呢啲係長鼻蝙蝠，佢哋最鍾意食花蜜㗎。', 'nar', 5); }
    if (!s.dp || S.t > s.dp) { s.dp = S.t + rr(.5, 1.6); Snd.tone(rr(900, 1900), .35, .05, 'sine'); } if (T.k > .86) { this.bats.leave(); cue('spread', '衝出去！'); }
    if (c.i >= c.n - 6) { this.enter('city'); go('run1'); S.spd = 30; S.stand = 0; S.white = 1; p.x += CF[0] * 6; p.z += CF[1] * 6; LW.c1.i = LW.c1.near(p.x, p.z); this.cool = 0; Snd.whoosh(1, 200, 1700, 1.4); this.place('威廉斯塔德', 'Willemstad'); this.say(null, '飛出來了！下面就是威廉斯塔德，海港兩邊的屋全部變了白色。', '飛返出嚟喇！下面就係威廉斯塔德，海港兩邊啲屋全部變咗白色。', 'nar', 5); }
  },
  bridge(p) { // 大橋橋面不會穿過去；浮橋打開後可以穿
    const J = PC.juli, dx = p.x - J[0], dz = p.z - J[1], u = dx * CN[0] + dz * CN[1], v = dx * CD[0] + dz * CD[1]; if (Math.abs(u) < 290 && Math.abs(v) < 13 && p.y > 47 && p.y < 64) p.y += (p.y > 55 ? 64 - p.y : 47 - p.y) * .12;
    if (S.mail > 0 && LW.open > .8 && !S.said.gt && Math.hypot(p.x, p.z) < 46 && p.y < 26) { S.said.gt = 1; this.cap('穿過打開的浮橋'); this.say(null, '穿過浮橋了！', '穿過浮橋喇！', 'man', 3); Snd.chime(4); }
  },
  amb() { },
  cam(dt) {
    const t = S.t; if (S.ph === 'intro') { cam.up.set(0, 1, 0); const a = -2.1 + t * .03; cam.position.set(60 + Math.sin(a) * 330, 92, -40 + Math.cos(a) * 330); cam.lookAt(70, 8, -50); return 48; } if (/done|quiz|report/.test(S.ph)) { const p = S.pos, a = Math.atan2(p.z - KLE[1], p.x - KLE[0]) + .42 + Math.sin(t * .07) * .12, q = S.ph === 'done' ? 7.5 : 9.5; cam.up.set(0, 1, 0); tmp.set(p.x + Math.cos(a) * q, p.y + 1.1, p.z + Math.sin(a) * q); cam.position.lerp(tmp, 1 - Math.exp(-dt * 1.8)); tq.copy(cam.quaternion); cam.lookAt(p.x + (KLE[0] - p.x) * .2, p.y + 2.6, p.z + (KLE[1] - p.z) * .2); const g = cam.quaternion.clone(); cam.quaternion.copy(tq).slerp(g, 1 - Math.exp(-dt * 3)); return 58; } return Lis.cam.call(this, dt);
  }
});

/* ---------- 地圖 ---------- */
const WAYK3 = [[640, -830, 'a', 82, 60], [500, -735, 'a', 40, 34], [364, -553, 'a', 20, 30], [240, -375, 'a', 14, 32], [105, -180, 'a', 11, 30], [2, -6, 'a', 9, 18], [-50, 120, 'a', 9, 24], [-52, 250, 'a', 10, 30], [40, 430, 'a', 15, 40], [260, 660, 'a', 30, 50], [520, 930, 'a', 40, 60], [770, 1230, 'a', 36, 60], [920, 1500, 'a', 24, 46], [985, 1640, 'a', 13, 30], [1008, 1695, 'a', 8, 14]]; // 穿過海港，出海去小島
Cur.MC = {
  box: [-1000, -1160, 1960, 505], th: CTH, dw: (a, b) => CW(a, b), pl: PC, c: [330, -290, 860], still: 0, cx: [-200, 1100], cz: [-330, 1560], over(x, q, k) { const a = q(...KLE); x.fillStyle = LANDC; x.strokeStyle = '#fff8e4'; x.lineWidth = 3; x.beginPath(); x.ellipse(a[0], a[1], 156 * k, 92 * k, 0, 0, 7); x.fill(); x.stroke(); x.save(); x.translate(...a); MM.icon(x, 'tower', 17); x.restore(); },
  names: [['fort', '納索堡', 22, 6], ['juli', '朱麗安娜女王大橋', -116, -22, 'right'], ['emma', '艾瑪女王浮橋', -110, 0, 'right'], ['amst', '阿姆斯特丹堡', -20, 62, 'right'], ['street', '彭達區', 44, 30], ['market', '生果市場', 40, -18], ['lag', '紅鸛鹽田', 0, -66, 'center']],
  eng: { 0: '', fort: 'Fort Nassau', juli: 'Queen Juliana Bridge', emma: 'Queen Emma Bridge', amst: 'Fort Amsterdam', street: 'Punda', market: 'Fruit market', lag: 'Flamingo salt pan' },
  spots: [['fort', '納索堡', 'Fort Nassau', 'castle'], ['juli', '朱麗安娜女王大橋', 'Queen Juliana Bridge', 'bridge'], ['emma', '艾瑪女王浮橋', 'Queen Emma Bridge', 'bridge'], ['amst', '阿姆斯特丹堡', 'Fort Amsterdam', 'tower'], ['street', '彭達區', 'Punda', 'star'], ['market', '生果市場', 'Fruit market', 'arch'], ['otro', '奧特拉班達區', 'Otrobanda', 'star'], ['lag', '紅鸛鹽田', 'Flamingo salt pan', 'dome']],
  off: { c_keep: [-60, 40], c_gran: [70, 50], c_rang: [60, -60] },
  lines: () => { const J = PC.juli, a = LW.emma.rotation.y, E = LW.emma.position; return [[[J[0] - CN[0] * 280, J[1] - CN[1] * 280], [J[0] + CN[0] * 280, J[1] + CN[1] * 280]], [[E.x, E.z], [E.x + Math.cos(a) * 167, E.z - Math.sin(a) * 167]]]; },
  sea(x) { label(x, '加勒比海 Caribbean Sea', ...mp(-420, 440), 36, '#cfeaf0', 'center'); label(x, '斯霍特加特灣', ...mp(420, -1090), 30, '#cfeaf0', 'center'); label(x, '聖安娜灣', ...mp(150, -400), 26, '#cfeaf0', 'right'); },
  deco(x, q, grey) { for (const [a, b, c] of Cur.w.dots) { const u = q(a, b); x.fillStyle = grey ? '#ffffff' : c; x.fillRect(u[0] - 1.7, u[1] - 1.7, 3.4, 3.4); } const l = q(...PC.lag); x.fillStyle = grey ? '#f4f1ec' : '#f29ab0'; x.beginPath(); x.arc(l[0], l[1], 122 / 2960 * 800, 0, 7); x.fill(); },
  /* 小地圖：飛過或送到信的地方才有顏色 */
  live() {
    const M = this, W = 800, H = 450, full = cityMap(), mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }, q = (a, b) => [(a - M.box[0]) / 2960 * W, (b - M.box[1]) / 1665 * H];
    if (!M.white) { const c = M.white = mk(), x = c.getContext('2d'); x.drawImage(full, 0, 0); const im = x.getImageData(0, 0, W, H), d = im.data; for (let i = 0; i < d.length; i += 4) if (d[i] > d[i + 2] + 2 || d[i] > 150) { const g = Math.min(238, 120 + .5 * (d[i] * .4 + d[i + 1] * .45 + d[i + 2] * .15)); d[i] = g; d[i + 1] = g; d[i + 2] = g * .97; } x.putImageData(im, 0, 0); M.deco(x, q, 1); M.mix = mk(); M.out = mk(); }
    if (!Cur.mask) { Cur.mask = mk(); Cur.mk = 0; } const m = Cur.mask.getContext('2d'), p = q(S.pos.x, S.pos.z); m.fillStyle = '#fff'; if (/fall|run|free|joy|land/.test(S.ph)) { m.beginPath(); m.arc(p[0], p[1], 13, 0, 7); m.fill(); } CU.wave.value.forEach((w, i) => { if (LW.wv[i] && w.z > 0) { m.globalAlpha = .05; m.beginPath(); m.arc(...q(w.x, w.y), Math.min(900, w.z * .27), 0, 7); m.fill(); m.globalAlpha = 1; } });
    const a = M.mix.getContext('2d'); a.globalCompositeOperation = 'source-over'; a.clearRect(0, 0, W, H); a.drawImage(full, 0, 0); a.globalCompositeOperation = 'destination-in'; a.drawImage(Cur.mask, 0, 0); const o = M.out.getContext('2d'); o.drawImage(M.white, 0, 0); o.drawImage(M.mix, 0, 0); return M.out;
  }
};
Cur.M = Cur.MC;
Cur.MI = { box: [-1800, -1270, 3000, 1430], th: ITH, dw: (a, b) => Math.max(0, IW(a, b)), pl: {}, c: [-60, 60, 640], still: 1, fol: 1, cx: [0, 0], cz: [0, 0], names: [], eng: {}, off: {}, lines: () => [], sea() { }, spots: [[PI_.chris, '基督山', 'Christoffelberg', 'castle'], [PI_.boka, '七灣國家公園', 'Shete Boka', 'star'], [PI_.west, '西角灣', 'Westpunt', 'star'], [PI_.knip, '大克尼普海灘', 'Grote Knip', 'star'], [PI_.jan, '紅鸛鹽田', 'Sint Willibrordus', 'dome'], [PI_.hato, '哈托岩洞', 'Hato Caves', 'arch']] };
/* ---------- 全島真實海岸線地圖：把三章的路線放回真實位置 ---------- */
const isP = ([lo, la]) => [800 + (lo + 68.93) * 1613, 450 - (la - 12.17) * 1650];
const ISN = [[-69.123, 12.337, '基督山', 'Christoffelberg', 24, 34, 'left'], [-69.085, 12.362, '七灣', 'Shete Boka', 22, -16, 'left'], [-69.158, 12.372, '西角灣', 'Westpunt', -22, -12, 'right'], [-69.158, 12.345, '大克尼普海灘', 'Grote Knip', -22, 24, 'right'], [-69.06, 12.222, '紅鸛鹽田', 'Sint Willibrordus', -24, 20, 'right'], [-68.948, 12.1793, '哈托岩洞', 'Hato Caves', 20, -28, 'left'], [-68.935, 12.106, '威廉斯塔德', 'Willemstad', -24, 22, 'right'], [-68.643, 11.99, '小庫拉索島', 'Klein Curaçao', -24, 4, 'right']];
function isleBase(x) { x.fillStyle = SEA; x.fillRect(0, 0, 1600, 900); x.beginPath(); GEOC.cur.forEach((q, i) => { const a = isP(q); i ? x.lineTo(...a) : x.moveTo(...a); }); x.closePath(); x.fillStyle = LANDC; x.fill(); x.strokeStyle = '#fff8e4'; x.lineWidth = 5; x.stroke(); const k = isP([-68.643, 11.99]); x.beginPath(); x.ellipse(k[0], k[1], 15, 8, -.7, 0, 7); x.fill(); x.stroke(); }
function isleNames(x, n = 99) { ISN.forEach(([lo, la, t, e, dx, dy, al], i) => { if (i > n) return; const a = isP([lo, la]); pin(x, ...a, 9); label(x, t, a[0] + dx, a[1] + dy, 30, '#fff', al); label(x, e, a[0] + dx, a[1] + dy + 23, 20, '#ffe2a6', al); }); label(x, '加勒比海 Caribbean Sea', 190, 690, 38, '#cfeaf0'); }
const ILL = [...IGEO.map(g => [g[3], g[2]]), [-68.944, 12.17], [-68.9268, 12.1148], [-68.935, 12.106], [-68.88, 12.07], [-68.76, 12.03], [-68.65, 11.995]];
const toLL = (ch, a) => { // 遊戲座標 → 經緯度
  if (ch === 'city') { const t = clamp((a[1] - 480) / 1230, 0, 1), lo = -68.93528 + a[0] / 108850, la = 12.10611 - a[1] / 110600; return [lerp(lo, -68.643, t), lerp(la, 11.99, t)]; } if (ch === 'cave') return [-68.948, 12.1793]; const c = Cur.isl.c1, i = c.near(a[0], a[1]), A = Cur.ia; let k = 0; while (k < A.length - 2 && A[k + 1] < i) k++; const t = clamp((i - A[k]) / Math.max(1, A[k + 1] - A[k]), 0, 1); return [lerp(IGEO[k][3], IGEO[k + 1][3], t), lerp(IGEO[k][2], IGEO[k + 1][2], t)]; };
function isleRoute(t) {
  const C = Cur; if (!C.full) { drawRoute(t); return; } if (t > 9 && C.drawn) return; C.M = C.MC; const x = fitC($('rMap')); if (!C.rp || t < .1) { C.rp = []; for (const ch of ['isle', 'cave', 'city']) for (const a of C.paths[ch]) { const q = toLL(ch, a), l = C.rp.at(-1); if (!l || Math.hypot(l[0] - q[0], l[1] - q[1]) > .0008) C.rp.push(q); } }
  isleBase(x); x.lineJoin = x.lineCap = 'round'; const k = clamp((t - .5) / 6.5, 0, 1), n = Math.floor(C.rp.length * k); for (const [w, c] of [[14, 'rgba(12,44,68,.55)'], [8, '#ffd34d']]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); C.rp.slice(0, n).forEach((q, i) => { const a = isP(q); i ? x.lineTo(...a) : x.moveTo(...a); }); x.stroke(); } isleNames(x);
  const B = C.MC.box, X = 985, Y = 28, Wd = 587, Hh = 330, q = (a, b) => [X + (a - B[0]) / (B[2] - B[0]) * Wd, Y + (b - B[1]) / (B[3] - B[1]) * Hh]; x.save(); x.beginPath(); x.roundRect(X, Y, Wd, Hh, 18); x.clip(); x.drawImage(cityMap(), X, Y, Wd, Hh); const P2 = C.paths.city, m = Math.floor(P2.length * k); x.strokeStyle = '#e4573b'; x.lineWidth = 5; x.beginPath(); for (let i = 0; i < m; i++) { const a = q(P2[i][0], P2[i][1]); i ? x.lineTo(...a) : x.moveTo(...a); } x.stroke(); x.restore(); x.strokeStyle = '#fff5e0'; x.lineWidth = 6; x.beginPath(); x.roundRect(X, Y, Wd, Hh, 18); x.stroke(); label(x, '市區放大 Willemstad', X + 18, Y + Hh - 20, 27);
  const used = []; C.shots.forEach((s, i) => { if (i > t / .55) return; let a = s.ch === 'city' && s.z < 500 ? q(s.x, s.z) : isP(toLL(s.ch, [s.x, s.z])); a = [...a]; for (let g = 0; g < 8 && used.some(u => Math.hypot(u[0] - a[0], u[1] - a[1]) < 34); g++) { a[0] += 24; a[1] -= 26; } used.push(a); x.fillStyle = CORAL; x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.arc(...a, 17, 0, 7); x.fill(); x.stroke(); x.font = '900 21px "Chiron GoRound TC",sans-serif'; x.textAlign = 'center'; x.fillStyle = '#fff'; x.fillText(i + 1, a[0], a[1] + 8); }); if (t > 9) C.drawn = 1;
}
function curMap(k, t) {
  if (k === 2 && Cur.full) { const x = fitC($('cardM'), 1600, 640); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = SEA; x.fillRect(0, 0, 1600, 640); x.setTransform(.74, 0, 0, .74, 208, -8); isleBase(x); const u = clamp((t - .8) / 8, 0, 1) * (ILL.length - 1); x.setLineDash([16, 14]); x.strokeStyle = CORAL; x.lineWidth = 8; x.lineJoin = 'round'; x.beginPath(); for (let i = 0; i <= Math.ceil(u); i++) { const a = isP(ILL[i]), b = isP(ILL[Math.max(0, i - 1)]), f = i > u ? u - Math.floor(u) : 1, z = [lerp(b[0], a[0], f), lerp(b[1], a[1], f)]; i ? x.lineTo(...z) : x.moveTo(...z); } x.stroke(); x.setLineDash([]); isleNames(x, t / .9); return; }
  const x = fitC($('cardM'), 1600, 640); x.setTransform(1, 0, 0, 1, 0, k === 1 ? -130 : -121); if (k === 2) { x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#123b57'; x.fillRect(0, 0, 1600, 640); x.setTransform(.84, 0, 0, .84, 128, -58); x.imageSmoothingEnabled = true; x.drawImage(cityMap(), 0, 0, 1600, 900); const L = [LW.c1, LW.c2]; routeDash(x, clamp((t - 1) / 9, 0, 1)); names(x, t / .9); return; }
  const e = v => v * v * (3 - 2 * v), z = e(clamp((t - 2.5) / 4.5, 0, 1)), lon = lerp(-72, -68.95, z), lat = lerp(15.5, 12.21, z), sp = Math.exp(lerp(Math.log(38), Math.log(1.25), z)), sc = 1600 / sp, ky = sc / Math.cos(lat * Math.PI / 180), P2 = q => [800 + (q[0] - lon) * sc, 450 - (q[1] - lat) * ky];
  x.fillStyle = SEA; x.fillRect(0, 0, 1600, 900); const poly = (L, f, s, w) => { x.beginPath(); L.forEach((q, i) => { const a = P2(q); i ? x.lineTo(a[0], a[1]) : x.moveTo(a[0], a[1]); }); x.closePath(); x.fillStyle = f; x.fill(); x.strokeStyle = s; x.lineWidth = w; x.stroke(); };
  if (z < .8) for (const r of GEOC.car) poly(r, LANDC, '#fff8e4', 3); poly(GEOC.cur, z < .5 ? CORAL : LANDC, '#fff8e4', 5);
  if (z < .25) { label(x, '南美洲 South America', ...P2([-63, 5.5]), 46, '#fff', 'center'); label(x, '加勒比海 Caribbean Sea', ...P2([-74, 15.2]), 46, '#cfeaf0', 'center'); const a = P2([-68.97, 12.2]); pin(x, ...a, 15); label(x, '庫拉索 Curaçao', a[0] + 30, a[1] - 24, 46); } else if (z > .85) { const a = P2([-68.935, 12.106]); pin(x, ...a, 17); label(x, '威廉斯塔德 Willemstad', a[0] - 20, a[1] + 74, 48, '#fff', 'center'); label(x, '庫拉索 Curaçao', ...P2([-68.72, 12.36]), 60, '#fff', 'center'); label(x, '加勒比海', ...P2([-69.35, 12.1]), 44, '#cfeaf0', 'center'); }
}

/* ---------- 配樂：原創旋律，參考庫拉索 tumba 和 tambú 的節奏 ----------
   小結他（cuarta）打底；每送一封信多一種：鼓 → 刮板 wiri 和鐵片 agan → 手搖風琴箱 */
Object.assign(Band, {
  cn: 0, cnext: 0, CC: { I: [3, 7, 10], IV: [8, 12, 15], V: [-2, 2, 5], vi: [0, 3, 7] }, CP: 'I I IV V I vi IV V'.split(' '),
  CMel: [[15, , 19, , 22, 19, 20, , 19, , 15, ,], [14, , 17, , 19, , 15, , , , , ,], [20, , 24, , 22, 20, 19, , 20, , 15, ,], [17, , 14, , 17, 19, 17, , , , , ,], [22, , 19, , 15, 19, 22, , 24, , 22, ,], [19, , 15, , 12, 15, 19, , , , , ,], [20, 19, 15, , 20, , 24, , 22, , 20, ,], [17, , 19, , 17, 14, 15, , , , , ,]],
  noise(t, d, v, f, q = 1.5) { const c = Snd.c, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = Snd.nb; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * .25); g.gain.linearRampToValueAtTime(0, t + d); s.connect(b).connect(g).connect(this.vol); s.start(t, Math.random() * 2, d + .02); },
  skin(t, f, v, d = .22) { const c = Snd.c, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f * 1.5, t); o.frequency.exponentialRampToValueAtTime(f, t + .05); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(this.warm); o.start(t); o.stop(t + d + .02); this.noise(t, .035, v * .4, 1500, .7); { const h = c.createOscillator(), k = c.createGain(); h.type = 'triangle'; h.frequency.setValueAtTime(f * 3.2, t); h.frequency.exponentialRampToValueAtTime(f * 2.3, t + .04); k.gain.setValueAtTime(v * .3, t); k.gain.exponentialRampToValueAtTime(.001, t + d * .5); h.connect(k).connect(this.vol); h.start(t); h.stop(t + d); } },
  playC(L) {
    if (!Snd.c) return; if (!this.ok) this.setup(); const c = Snd.c, now = c.currentTime; this.vol.gain.setTargetAtTime(this.level * (Voice.on ? .35 : 1) * (L.party ? .48 : .42), now, .5); if (this.cnext < now - .5) this.cnext = now + .1;
    while (this.cnext < now + .25) {
      const st = L.slow ? .26 : L.party ? .165 : .185, q = this.cn % 12, bar = Math.floor(this.cn / 12), t = this.cnext, rest = !L.party && Math.floor(bar / 8) % 2; if (rest) { if (L.drum && (q === 0 || q === 8)) this.skin(t, q ? 196 : 128, .32); this.cn++; this.cnext += st * .8; continue; }
      const C = this.CC[this.CP[bar % 8]], m = this.CMel[bar % 8][q]; if (m !== undefined) { if (L.organ && (L.party || bar % 16 < 8)) this.reed(m, t, st * 1.7, .06); this.pluck('v', m, t, L.slow ? .3 : .36); }
      if (L.slow) { if (q % 6 === 0) this.pluck('v', C[0] - 12, t, .24); } else { if (q === 0 || q === 6) this.pluck('b', C[q ? 2 : 0] - 24, t, .46); if ([2, 3, 5, 8, 9, 11].includes(q)) C.forEach((k, j) => this.pluck('v', k, t + j * .009, q % 3 === 2 ? .15 : .1)); }
      if (L.drum && !L.slow) { const d = { 0: [118, .95], 3: [212, .42], 5: [212, .55], 6: [128, .75], 8: [212, .42], 10: [250, .5], 11: [250, .36] }[q]; if (d) this.skin(t, d[0], d[1] * (L.loud ? 1 : .8)); }
      if (L.scrape && !L.slow) { if (q % 3 === 0) this.noise(t, .11, .05, 4200); else if (q % 3 === 2) this.noise(t, .05, .03, 5200); if ([0, 4, 7, 10].includes(q)) { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = q % 2 ? 1480 : 1180; g.gain.setValueAtTime(.014, t); g.gain.exponentialRampToValueAtTime(.0004, t + .12); o.connect(g).connect(this.vol); o.start(t); o.stop(t + .13); } }
      this.cn++; this.cnext += st;
    }
  }
});
Cur.sounds = () => { Snd.horn = function (k = 1) { if (!this.c) return; const c = this.c, n = c.currentTime + .02, l = c.createBiquadFilter(), g = c.createGain(); l.type = 'lowpass'; l.frequency.value = 1500; for (const [f, v] of [[147, .5], [185, .4], [220, .3], [294, .22]]) for (const d of [-5, 5]) { const o = c.createOscillator(), q = c.createGain(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; q.gain.value = v * .5; o.connect(q).connect(l); o.start(n); o.stop(n + 2.5); } g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(.48 * k, n + .18); g.gain.setValueAtTime(.48 * k, n + 1.7); g.gain.linearRampToValueAtTime(0, n + 2.4); l.connect(g).connect(this.out); };
  /* 螺旋槳：低沉的嗡聲，飛近時大聲並略為升調 */
  Snd.engine = function (on) { if (!this.c) return; const c = this.c; if (on && !this.eg) { const g = c.createGain(), lp = c.createBiquadFilter(), am = c.createGain(), lfo = c.createOscillator(), ld = c.createGain(), ns = c.createBufferSource(), nf = c.createBiquadFilter(), ng = c.createGain(); g.gain.value = 0; lp.type = 'lowpass'; lp.frequency.value = 950; am.gain.value = .72; lfo.frequency.value = 23; ld.gain.value = .28; lfo.connect(ld).connect(am.gain); const os = [[78, .5], [79.3, .45], [156.5, .36], [235, .22], [392, .12]].map(([f, v]) => { const o = c.createOscillator(), q = c.createGain(); o.type = 'sawtooth'; o.frequency.value = f; o.f0 = f; q.gain.value = v; o.connect(q).connect(am); o.start(); return o; }); ns.buffer = this.nb; ns.loop = true; nf.type = 'bandpass'; nf.frequency.value = 620; nf.Q.value = .8; ng.gain.value = .5; ns.connect(nf).connect(ng).connect(am); ns.start(); lfo.start(); am.connect(lp).connect(g).connect(this.out); this.eg = { g, os, all: [...os, ns, lfo] }; } else if (!on && this.eg) { const e = this.eg; this.eg = null; e.g.gain.setTargetAtTime(0, c.currentTime, .2); e.all.forEach(o => o.stop(c.currentTime + 1.2)); } };
  Snd.engineSet = function (d, dop, k) { const e = this.eg; if (!e) return; const n = this.c.currentTime; e.g.gain.setTargetAtTime(.42 * k / (1 + (d / 24) ** 1.6) * (Voice.on ? .5 : 1), n, .09); for (const o of e.os) o.frequency.setTargetAtTime(o.f0 * (1 + dop), n, .1); };
};


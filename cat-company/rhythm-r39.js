// 作息：跟真實時間。真貓一日瞓 12–18 小時、每覺平均大約 78 分鐘；朝早同黃昏最活躍；一日食十幾次小餐、小便 2–4 次、大便 1–2 次
(() => {
const N = window.Neko, T = THREE, { clamp, lerp, sstep } = N, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), R = Math.random, rr = (a, b) => a + R() * (b - a), pick = a => a[R() * a.length | 0], S = N.sound, B = N.Brain.prototype;
const H = 3600, RY = N.rhythm = { on: true, k: 1 };
const g = (h, m, s) => { let d = Math.abs(h - m); d = Math.min(d, 24 - d); return Math.exp(-d * d / (2 * s * s)); };
// 0–1：呢個鐘數有幾活躍
RY.act = h => clamp(.10 + .80 * g(h, 6.4, 1.3) + .85 * g(h, 18.8, 1.8) + .12 * g(h, 12.5, 2), 0, 1);
const M = {
  ry() { return this.rt || (this.rt = { up: 1, left: rr(300, 600), pot: 0 }); },
  aNow() { return RY.act(this.room.hour ?? 12); },
  awakeNow() { return !RY.on || !!this.ry().up; },
  // 一段活動／一段休息有幾耐（秒）
  upLen() { const p = this.persona; return lerp(8, 24, this.aNow()) * 60 * rr(.6, 1.4) * lerp(1.15, .7, p.lazy) * (this.B.kit ? 1.25 : 1); },
  restLen() { const p = this.persona; return lerp(80, 32, this.aNow()) * 60 * rr(.55, 1.35) * lerp(.85, 1.25, p.lazy) * (this.B.kit ? .75 : 1); },
  turn(up) { const t = this.ry(); t.up = up ?? (t.up ? 0 : 1); t.left = t.up ? this.upLen() : this.restLen(); this.idN = 0; if (t.up) this.need.energy = Math.max(this.need.energy, .45); const m = this.mate; if (m && m.rt && m.rt.up !== t.up && R() < .55) m.rt.left = Math.min(m.rt.left, rr(40, 420)); },
  // 你搵佢：起身陪你一陣，之後先再休息
  stir(min) { if (!RY.on) return; const t = this.ry(), s = min * 60 * rr(.8, 1.25); if (!t.up) { t.up = 1; t.left = s; this.idN = 0; } else t.left = Math.max(t.left, s); },
  // 每秒加幾多（食、飲、大小便都用真實鐘數計）
  rates() { const p = this.persona, s = this.asleep, k = this.B.kit ? 1.45 : 1, a = this.act && this.act.name; return { hunger: (s ? .55 : 1) * k * (.75 + p.food * .5) / (4.2 * H), thirst: (s ? .6 : 1) / (4.5 * H), pee: (s ? .8 : 1.1) * k / (9.5 * H), poo: k * (s ? .9 : 1.1) / (24 * H), energy: s ? 1 / (55 * 60) : this.lying ? 0 : -(1 + this.rig.speed * .10) * (.8 + p.lazy * .4) / (140 * 60), fun: s ? 0 : (.5 + p.play) / (80 * 60), social: s ? 0 : (.5 + p.soc) / (110 * 60), groom: (s ? .5 : 1) / (55 * 60) }; },
  potted() { this.ry().pot = rr(75, 130) * 60 * (this.B.kit ? .7 : 1); if (this.need.pee < .01) this.need.pee = rr(0, .10); if (this.need.poo < .01) this.need.poo = rr(0, .12); },
  // 瞓覺
  napLen(d) { return RY.on ? 1e9 : d; }, slept() { return RY.on ? !!this.ry().up : this.need.energy >= .985; }, napGap() { return RY.on ? (this.rem() ? rr(5, 14) : rr(18, 55)) : rr(5, 11); },
  rem() { return (this.t + (this.seedT ?? (this.seedT = rr(0, 1300)))) % 1380 > 1150; }, dreamy(p = .3) { return R() < (RY.on ? (this.rem() ? .6 : .03) : p); },
  // 個鐘過咗 s 秒（閂咗頁、或者切咗去第二個分頁）
  lapse(s) { const n = this.need, t = this.ry(), h = s / H, R0 = this.room, k = this.B.kit ? 1.45 : 1; const o = { meals: 0, pots: 0, sleep: 0 }; t.pot -= s; for (let i = 0, q = s; q > 0 && i < 400; i++) { const d = Math.min(q, t.left); if (!t.up) o.sleep += d; q -= d; t.left -= d; if (t.left <= 0) { t.up = t.up ? 0 : 1; t.left = t.up ? this.upLen() : this.restLen(); } }
    n.energy = clamp(t.up ? rr(.55, .95) : rr(.3, .8), 0, 1); n.fun = clamp(n.fun + h * .12, 0, .8); n.social = clamp(n.social + h * .10, 0, .85); n.groom = rr(.1, .7);
    let hg = n.hunger + h * .17 * k; while (hg > .42 && R0.foodL > .06 && o.meals < 60) { const e = rr(.30, .45); hg -= e; R0.setFood(Math.max(0, R0.foodL - e * .24)); o.meals++; } n.hunger = clamp(hg, 0, 1); let th = n.thirst + h * .17; while (th > .55 && R0.waterL > .05) { th -= rr(.4, .55); R0.setWater(R0.waterL - .045); } n.thirst = clamp(th, 0, 1);
    n.pee = (n.pee ?? .4) + h * k / 10.2; n.poo = (n.poo ?? .4) + h * k / 25; const L = R0.lit, A = []; if (L && !this.desk) { while (n.pee > .85 && L.items.length + A.length < 12) { n.pee -= rr(.72, .9); A.push('pee'); } while (n.poo > .85 && L.items.length + A.length < 12) { n.poo -= rr(.75, .9); A.push('poo'); } if (A.length) L.fill([...L.save(), ...A.map(k => ({ k, x: R() * 2.8 - 1.4, z: R() * 1.7 - .85, y: R() * 6 }))]); } else { n.pee %= .8; n.poo %= .8; } n.pee = clamp(n.pee, 0, 1); n.poo = clamp(n.poo, 0, 1); o.pots = A.length; if (A.length && !(t.pot > 0)) t.pot = rr(0, 50) * 60; return o; },
  // 開頁嗰陣佢可能瞓緊：直接喺貓窩、窗台瞓緊，唔會特登行出嚟
  laySleep() { const r = this.rig, R0 = this.room, m = this.mate, bed = !(m && Math.hypot(m.rig.pos.x - R0.bed.x, m.rig.pos.z - R0.bed.z) < 3.4); this.stopAct(); this.cleanAdd(); this.level = 0; const P = bed ? ['curl', 'curl', 'side', 'loaf'] : ['curl', 'loaf', 'side'], ps = pick(P), where = bed ? '貓窩' : '地氈'; if (bed) r.pos.set(R0.bed.x, 0, R0.bed.z); else r.pos.set(rr(-4, 4), 0, rr(1, 5)); r.floor = this.floorAt(r.pos.x, r.pos.z); r.yaw = rr(-.7, .7); r.feetInit = false; this.pose(ps, 30); this.face('asleep'); const me = this; this.run('aSleep', (function* () { me.look(null); me.face('asleep'); me.say(`喺${where}瞓緊覺`, me.sleepHint(ps)); yield* me.sleepOn(where, P, ps); yield* me.wake(); if (R() < .85) yield* me.aStretch(); })(), 1); this.face('asleep'); },

  // ---------- 乜都唔做：真貓醒咗之後大部分時間就係咁
  *aIdle(D) { const r = this.rig, p = this.persona, up = this.awakeNow(), A = this.aNow(); D = D || this.holdT(); const end = this.t + D, cam = this.inp.cam; this.face('relaxed'); let ps = r.poseName;
    if (!this.lying && !this.level && !this.perched) { const L = this.room.lit; if (R() < .45 || this.dist(cam) < 7) { const sp = this.room.sunSpot(), C = [[V(rr(-6, 7), 0, rr(0, 6)), 1], [this.camSpot(rr(9, 12)), p.soc * (.4 + this.bond)], [sp, sp ? .8 : 0]].filter(c => c[0] && c[1] > 0); let q = R() * C.reduce((a, c) => a + c[1], 0), t = C[0][0]; for (const c of C) if ((q -= c[1]) <= 0) { t = c[0]; break; } this.look('path'); this.say('慢慢行去另一個位', ''); yield* this.goto(t, { speed: rr(3.8, 5), stop: .6 }); } if (R() < .6) yield* this.turnTo(R() < .55 ? cam : rr(-1.2, 1.2), .3); }
    const set = function* (me, q) { ps = q; if (q === 'sit' || q === 'slouch') { if (me.lying) yield* me.up(); me.pose(q, 4.2); yield .8; } else if (me.level && q !== 'loaf' && q !== 'sphinx') { ps = 'loaf'; me.pose('loaf', 3); yield 1; } else yield* me.settle(q); me.say(...SAY[ps] || SAY.sit); };
    if (!this.lying) yield* set(this, D < 40 || R() < .5 ? pick(['sit', 'sit', 'slouch']) : pick(['loaf', 'sphinx', 'sidesit', 'loaf'])); else this.say(...SAY[ps] || SAY.sphinx); this.look('idle'); let chg = rr(50, 170), dz = 0;
    while (this.t < end) { const d = Math.min(rr(4, 15), Math.max(.5, end - this.t)); yield d; if (this.t >= end) break; const k = R();
      if ((chg -= d) < 0) { chg = rr(70, 260); const q = /sit|slouch/.test(ps) && ps !== 'sidesit' ? pick(['loaf', 'sphinx', 'loaf']) : this.level ? (ps === 'loaf' ? 'sphinx' : 'loaf') : pick(['loaf', 'sphinx', 'sidesit', 'side', 'sploot'].filter(x => x !== ps)); if (!dz) { yield* set(this, q); this.look('idle'); continue; } }
      if (!dz && /loaf|sphinx|side|sploot/.test(ps) && !this.moved() && R() < (up ? .05 : .16) + p.lazy * .08) { dz = 1; this.face('sleepy'); this.look(null); this.lidMax = rr(.25, .5); this.say('半瞓半醒', '眼仔瞇埋、耳仔仲會轉：淺睡，隨時可以醒'); }
      if (dz) { if (k < .22) { this.earFlick = 1; } else if (k < .30) yield* this.breathe(); else if (k < .42) { this.lidMax = rr(.05, .5); } else if (k < .48) { dz = 0; this.lidMax = null; this.face('relaxed'); this.look('idle'); } continue; }
      if (k < .30) { const a = r.yaw + rr(.4, 1.3) * (R() < .5 ? -1 : 1); this.look(V(r.pos.x + Math.sin(a) * 11, rr(.3, 6), r.pos.z + Math.cos(a) * 11)); if (R() < .5) this.earFlick = 1; yield rr(2, 7); this.look('idle'); } else if (k < .46) this.earFlick = 1; else if (k < .56) { this.look('cam'); yield rr(1.5, 4); if (R() < .3 + this.bond * .3) yield* this.slowBlink(1); this.look('idle'); } else if (k < .62) this.tailTip = 1; else if (k < .67) yield* this.breathe(); else if (k < .70) yield* this.noseLick(); else if (k < .72) yield* this.yawn(); else if (k < .75 && ps === 'sit') yield* this.lickChest(2); }
    this.lidMax = null; this.look('idle'); },
  holdT() { const p = this.persona, A = this.aNow(); return rr(50, 240) * lerp(1.35, .65, A) * lerp(1.3, .65, p.play) * (this.B.kit ? .75 : 1) * ((this.joy || 0) > .3 ? .7 : 1); },
  moved() { return this.t - this.inp.ptrT < 3; },
  *aLitLeave() { const L = this.room.lit; this.face('relaxed'); this.look('path'); this.say('行出嚟', ''); yield* this.up(); this.noAvoid = 1; yield* this.litOut(); L.spill(6); if (R() < .6) yield* this.flick(pick(['HL', 'HR'])); yield .4; },
  // 廁所俾人搞：唔會唔記得自己做緊咩
  potty() { const a = this.act, L = this.room.lit; return !!(a && a.name === 'aToilet' && L && !this.level && L.inside(this.rig.pos.x, this.rig.pos.z, -.5)); },
  priv(k) { if (k === 'photo' || k === 'sniff') return; if (this.t < (this.prvT || 0)) return; this.prvT = this.t + (k === 'pet' ? 5 : 2.5); const n = this.prvN = this.t - (this.prvL ?? -99) > 40 ? 1 : (this.prvN || 0) + 1; this.prvL = this.t; this.prv = { t: this.t + rr(1.3, 2.2), lm: this.prv ? this.prv.lm : this.lookMode }; this.look(k === 'pet' || k === 'call' || k === 'blink' || k === 'clap' || k === 'hold' ? 'cam' : k === 'treat' ? 'treat' : null); this.earBias = { s: R() < .5 ? 'L' : 'R', v: -1.2 };
    if (k === 'clap' || k === 'vac') { this.lidMax = 1.1; this.say('嚇咗一嚇，但係停唔到', '上緊廁所冇得走：等佢搞掂先'); } else if (k === 'pet' || k === 'hold') { if (n < 3) this.say('望住你：可唔可以俾啲私隱', '上廁所嗰陣最冇防備，等佢用完先摸'); else { this.say('不如你出去先', '畀人搞住搞住，下次可能會揀第二度解決'); this.vex && this.vex(.03); if (!(this.act && this.act.lock)) this.voice('grumble', .6); } } else this.say('聽到，但係而家唔得閒', '用緊砂盆：辦完正經事先'); },
};
const SAY = { sit: ['坐喺度望下周圍', '冇特別嘢做：貓醒咗之後大部分時間都係咁'], slouch: ['坐喺度發吽哣', '唔係悶，係放鬆'], loaf: ['縮埋手手做麵包', '四隻手腳收埋：覺得好安全，但又未想瞓'], sphinx: ['趴低抖下', '前腳伸直趴低：舒服，隨時可以郁'], sidesit: ['側住身坐低', '重心放一邊：放鬆咗'], side: ['攤低抖下', '肯攤側身：好放心呢個環境'], sploot: ['青蛙趴', '個肚貼地散熱'], curl: ['捲埋一嚿', '保暖，塊面收埋'], belly: ['反肚攤住', '完全信任呢個屋企'] };
Object.defineProperties(B, Object.fromEntries(Object.entries(Object.getOwnPropertyDescriptors(M)).map(([k, d]) => [k, { ...d, enumerable: false }])));
const W = (k, f) => { const o = B[k]; Object.defineProperty(B, k, { value: f(o), writable: true, configurable: true, enumerable: false }); };
// 同一樣嘢，隔幾耐先會再做（秒）
const GAP = { aPost: 1900, aBeg: 420, aCome: 600, aScreen: 900, aRubCam: 600, aCup: 1800, aZoom: 900, aBored: 1500, aGift: 1500, aWindow: 420, aToilet: 0, aEat: 0, aDrink: 0, aGlow: 200, aSulk: 0, aHideOut: 0 };
const CALM = new Set(['aIdle', 'aSit', 'aLoaf', 'aSphinx', 'aBask', 'aSleep', 'aWindow', 'aPerchOn', 'x_nap', 'x_sleep', 'x_beside', 'x_view']);
// 冇事做嗰陣做咩
W('choose', o => function () { const L = this.room.lit, n = this.need; if (L && !this.desk && !this.level && L.inside(this.rig.pos.x, this.rig.pos.z, -.3)) return 'aLitLeave'; if (!RY.on || N.oopsRapid) return o.call(this); const t = this.ry(); if ((this.mad || 0) > .42 || this.fear > .5) return o.call(this); if (this.perched) return 'aPerchOn';
  if (L && !this.desk && !(t.pot > 0) && Math.max(n.pee || 0, n.poo || 0) > .74 && this.t > (this.potWait || 0)) return 'aToilet';
  const last = this.ranK || this.lastK, set = k => (this.lastK = k);
  if (!t.up) { // 休息時間：洗個面、攤一陣，就瞓
    this.idN = (this.idN || 0) + 1; if (this.idN === 1 && n.hunger > .5 && this.room.foodL > .05) return set('aEat'); if (this.idN < 3 && n.groom > .35 && last !== 'aGroom' && R() < .6) return set(R() < .7 ? 'aGroom' : 'aCello'); if (this.idN < 4 && last !== 'aIdle' && last !== 'aBask' && R() < .35) { this.restI = 1; return set(this.room.sunSpot() && R() < .5 ? 'aBask' : 'aIdle'); } return set('aSleep'); }
  // 活動時間：做完一樣嘢，就停低好耐
  if (last && !CALM.has(last) && R() < .92) return set('aIdle');
  if (n.hunger > .34 && this.room.foodL > .03 && R() < .55) return set('aEat'); if (n.thirst > .42 && this.room.waterL > .03 && R() < .45) return set('aDrink');
  const ago = k => this.t - (this.recent[k] ?? -1e5); for (let i = 0; i < 14; i++) { const k = o.call(this); if (/^x_/.test(k)) return set(k); if (ago(k) < (GAP[k] || 240) && i < 12) continue; if (k === 'aSleep' || k === 'aEat' && n.hunger < .3 || k === 'aDrink' && n.thirst < .3 || (k === 'aSit' || k === 'aLoaf' || k === 'aSphinx') && R() < .8) continue; return set(k); } return set('aIdle'); });
W('run', o => function (name, gen, prio) { o.call(this, name, gen, prio); this.ranK = name; });
W('aBask', o => function* () { yield* o.call(this); if (!RY.on || !this.lying) return; let t = 0; const D = this.awakeNow() ? rr(40, 200) : rr(120, 420); while (t < D) { const d = rr(6, 22); yield d; t += d; if (R() < .15) yield* this.breathe(); else if (R() < .12) this.earFlick = 1; } });
W('aSleep', o => function* () { if (RY.on && this.awakeNow()) this.turn(0); yield* o.call(this); });
W('update', o => function (dt) { if (RY.on) { const t = this.ry(), d = dt * RY.k; t.left -= d; if (t.pot > 0) t.pot -= d; if (t.left <= 0 || t.up && this.need.energy < .08 && !(this.act && this.act.prio > 1)) { if (t.up && this.act && this.act.prio > 1) t.left = 20; else this.turn(); } } if (this.prv && this.t > this.prv.t) { if (this.potty()) { this.look(this.prv.lm); this.lidMax = null; } this.prv = null; } o.call(this, dt); });
const STIR = { wand: 7, laser: 7, ball: 6, nip: 5, treat: 4, food: 3, call: 2, clap: 1.5, hold: 2, vac: 3 };
W('event', o => function (k, a) { if (this.potty()) return this.priv(k); const q = this.act; o.call(this, k, a); if (STIR[k] && this.act && this.act !== q && !(this.asleep && k === 'call')) this.stir(STIR[k]); });
for (const k of ['ready', 'bubSee']) W(k, o => function (...a) { const q = this.act; o.apply(this, a); if (this.act !== q) this.stir(6); });
W('tossed', o => function (i) { o.call(this, i); this.stir(6); });
W('canToss', o => function () { return !this.potty() && o.call(this); });
})();

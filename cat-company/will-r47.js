// 玩唔玩由佢話事：可以一開始就唔想玩，可以玩幾次就收手，隔一陣先再有興致
(() => {
const N = window.Neko, T = THREE, { clamp, lerp } = N, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), R = Math.random, rr = (a, b) => a + R() * (b - a), pick = a => a[R() * a.length | 0], B = N.Brain.prototype;
const M = {
  // n：仲肯玩幾多次（未決定＝null）；off：仲有幾多秒冇興趣。跟作息一齊儲存
  wl(k) { const t = this.ry(), w = t.w || (t.w = {}); return w[k] || (w[k] = { n: null, off: 0 }); },
  keen(k) { const n = this.need, p = this.persona; return clamp(.30 + p.play * .52 + (n.fun - .4) * .35 + this.aNow() * .16 + (this.B.kit ? .16 : 0) + (k === 'bub' ? .08 : 0) - (this.asleep ? .38 : 0) - (n.energy < .25 ? .3 : 0) - (n.hunger > .75 ? .25 : 0) - (this.mad || 0) * .6, .06, .95); },
  want(k) { if (N.willOff) return true; const w = this.wl(k), q = this.tk0(); if (w.off > 0) return false; if (w.n === null || w.n === undefined) { const first = k === 'ball' ? !q.n : !q.b; if (!first && R() > this.keen(k)) { w.off = rr(120, 380); this.why = 'no'; return false; } const p = this.persona.play; w.n = k === 'ball' ? Math.max(1, Math.round(lerp(2.2, 8, p) * rr(.4, 1.45) + (this.B.kit ? 2 : 0))) : Math.max(2, Math.round(lerp(4, 15, p) * rr(.4, 1.45) + (this.B.kit ? 3 : 0))); if (first) w.n = Math.max(w.n, k === 'ball' ? 3 : 6); } if (w.n <= 0) { this.fed(k); return false; } return true; },
  use(k, c = 1) { const w = this.wl(k); if (w.n !== null) w.n -= c; }, spent(k) { if (N.willOff) return false; const w = this.wl(k); return w.off > 0 || w.n !== null && w.n <= 0; },
  // 玩夠：呢樣嘢隔幾分鐘先再有癮，之後好快會去休息
  fed(k) { const w = this.wl(k), t = this.ry(); w.n = null; w.off = rr(240, 840) * lerp(1.35, .6, this.persona.play) * (this.B.kit ? .6 : 1); this.why = 'done'; if (t.up) t.left = Math.min(t.left, rr(70, 260)); },
  // 唔想玩嘅反應：做緊正經事或者瞓緊，最多郁下隻耳
  nah(k, how) { const a = this.act; if (this.t < (this.nahT || 0)) return; this.nahT = this.t + rr(14, 40); this.earFlick = 1; if (this.asleep || !this.canToss() || a && (a.prio > 1 || !/^(aIdle|aSit|aLoaf|aSphinx|aGroom|aWander|aStare|aBask|aPerchOn|aWindow)$/.test(a.name))) return; this.cleanAdd(); this.run('rnah', this.rNah(k, how), 1); },
  *rNah(k, how) { const r = this.rig, b = this.room.ball, U = this.room.bub, hi = this.level > 0; const at = () => k === 'ball' ? b.p : U && U.L.length ? U.L[U.L.length - 1].p : N.hand.p; this.toy = at;
    if (how === 'done') { this.look('cam'); this.face('relaxed'); if (!this.lying) this.pose('sit', 5); yield rr(.5, 1); this.say(pick(['玩夠喇', '唔玩喇']), '貓玩一陣就會收手：隔一陣先再有癮'); this.toy = null; const q = R(); if (hi || q < .3) { this.look(null); if (!this.lying) yield* this.lickChest(3); else yield* this.yawn(); yield rr(.6, 1.4); } else if (q < .65) { this.look('path'); yield* this.goto(this.away(rr(5, 9)), { speed: rr(4, 5.5), stop: .7 }); yield* this.settle(pick(['loaf', 'sphinx', 'side'])); this.look('idle'); yield rr(2, 5); } else if (q < .85) { yield* this.turnTo(this.yawTo(this.inp.cam) + Math.PI + rr(-.6, .6), .2); this.pose('sit', 4.5); this.look(null); this.tailTip = 1; yield rr(1.5, 3); } else { yield* this.settle('side'); this.look('cam'); yield rr(1.5, 3); } this.note(k === 'ball' ? '玩夠咗波，自己收手' : '玩夠咗泡泡，自己收手'); this.look('idle'); return; }
    // 開頭就冇興趣：望一眼，擰返轉面
    this.look('toy'); yield rr(.7, 1.6); if (how === 'pass') { yield rr(.4, .9); this.toy = null; this.look('idle'); this.say('望住佢跌落地', '冇心情玩：唔使勉強，過一陣再試'); yield rr(1, 2.4); return; }
    this.face('relaxed'); this.say(pick(['望咗一眼，冇興趣', '而家唔想玩']), '冇心情玩：唔使勉強，過一陣再試'); this.toy = null; const q = R(); if (q < .3) { this.look(null); this.lidMax = .45; yield rr(1.2, 2.6); this.lidMax = null; } else if (q < .5) yield* this.yawn(); else if (q < .7 && !this.lying) yield* this.lickChest(2); else if (q < .88 && !hi && !this.lying) { yield* this.turnTo(this.yawTo(this.inp.cam) + Math.PI + rr(-.7, .7), .2); this.look(null); yield rr(1.2, 2.5); } else { const y = r.yaw + rr(.7, 1.3) * (R() < .5 ? -1 : 1); this.look(V(r.pos.x + Math.sin(y) * 10, rr(.5, 4), r.pos.z + Math.cos(y) * 10)); yield rr(1.5, 3); } this.look('idle'); yield rr(.5, 1.5); },
};
Object.defineProperties(B, Object.fromEntries(Object.entries(Object.getOwnPropertyDescriptors(M)).map(([k, d]) => [k, { ...d, enumerable: false }])));
const W = (k, f) => { const o = B[k]; Object.defineProperty(B, k, { value: f(o), writable: true, configurable: true, enumerable: false }); };
W('ready', o => function () { if (!this.canToss()) return; if (this.want('ball')) return o.call(this); this.nah('ball', this.why || 'no'); this.why = 'no'; });
W('bubSee', o => function () { if (this.act && this.act.name === 'rbub' || !this.canToss()) return; if (this.want('bub')) return o.call(this); this.nah('bub', this.why || 'no'); this.why = 'no'; });
W('tossed', o => function (i) { this.use('ball', i ? .5 : 1); o.call(this, i); });
const end = k => function* (me) { if (me.spent(k)) { if (me.wl(k).n !== null) me.fed(k); me.why = 'no'; if (me.act) { me.act.prio = 1; me.act.name = 'rnah'; } yield* me.rNah(k, 'done'); } };
W('rToss', o => function* (i) { yield* o.call(this, i); yield* end('ball')(this); });
// 你攞住個波唔掟：等得耐會冇晒耐性
W('rReady', o => function* () { yield* o.call(this); if (this.room.ball.hand) { this.use('ball'); yield* end('ball')(this); } });
W('rBub', o => function* () { this.tk0().b = 1; yield* o.call(this); if (this.spent('bub')) yield* end('bub')(this); });
W('update', o => function (dt) { const w = this.rt && this.rt.w; if (w) for (const k in w) if (w[k].off > 0) w[k].off -= dt; o.call(this, dt); });
W('lapse', o => function (s) { const w = this.ry().w; if (w) for (const k in w) { w[k].off -= s; if (s > 600) w[k].n = null; } return o.call(this, s); });
// 瞓著咗：玩具一律冇反應，要摸醒、叫醒或者嚇醒先會玩。轉身嗰幾秒都當瞓緊
W('sleepOn', o => function* (...a) { const q = this.act; this.zzA = q; yield* o.apply(this, a); if (this.zzA === q) this.zzA = null; });
Object.defineProperty(B, 'deep', { value: function () { return !!(this.asleep || this.zzA && this.zzA === this.act); }, writable: true, configurable: true, enumerable: false });
W('event', o => function (k, a) { if (this.deep()) { if (/^(wand|laser|ball)$/.test(k)) return; if (k === 'call') { this.log1('callz'); if (this.act && this.act.name === 'rcall') this.stopAct(), this.act = null; } } return o.call(this, k, a); });
for (const k of ['ready', 'bubSee', 'tossed']) W(k, o => function (...a) { if (this.deep()) return; return o.apply(this, a); });
})();

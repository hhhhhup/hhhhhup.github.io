// 細緻度：鼻翼、毛髮慣性、肚腩輕擺、吞嚥、眼皮避手、鼻尖肉泥、羽毛碎、鏡頭微震；同時將動作接去聲音同震動，另外計「一齊玩、餵食」嘅親密
(() => {
const N = window.Neko, T = THREE, { clamp, lerp, sstep } = N, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), R = Math.random, rr = (a, b) => a + R() * (b - a), S = N.sound, B = N.Brain.prototype;
let X = null, t = 0, sn = 0, snA = 0, gulp = -1, cheek = 0, strokeD = 0, hold0 = null, lv = V(), lag = V(), lagV = V(), sway = V(), swayV = V(), p0 = null, blob = null, blobA = 0, heartT = 0, near = 0, pb = 0, g0 = false, still = true;
const D = N.detail = {};
// 兩隻貓各自嘅鼻、毛、肚腩狀態
const bags = new Map(); D.use = x => { if (x === X || !x) return; if (X) bags.set(X, { sn, snA, gulp, cheek, lv, lag, lagV, sway, swayV, p0, blobA, near, eL: D.eL, eR: D.eR, lk: D.lk }); X = x; const g = bags.get(x) || { sn: 0, snA: 0, gulp: -1, cheek: 0, lv: V(), lag: V(), lagV: V(), sway: V(), swayV: V(), p0: null, blobA: 0, near: 0, eL: 1, eR: 1, lk: 0 }; ({ sn, snA, gulp, cheek, lv, lag, lagV, sway, swayV, p0, blobA, near } = g); D.eL = g.eL; D.eR = g.eR; D.lk = g.lk; N.hapOff = !x.main; };
// ---------- 羽毛碎
const FN = 14; let fluff = null, fp = [];
const mkFluff = sc => { const s = new T.Shape(); s.moveTo(0, -.10); s.quadraticCurveTo(.045, 0, 0, .12); s.quadraticCurveTo(-.045, 0, 0, -.10); fluff = new T.InstancedMesh(new T.ShapeGeometry(s, 5), new T.MeshStandardMaterial({ color: '#f2e6cf', side: T.DoubleSide, roughness: 1 }), FN); fluff.frustumCulled = false; fluff.visible = false; sc.add(fluff); fp = Array.from({ length: FN }, () => ({ l: 0, p: V(), v: V(), a: 0, w: 0, k: 0 })); };
D.puff = (p, n) => { for (const f of fp) { if (n <= 0) break; if (f.l > 0) continue; n--; f.l = rr(2.6, 4.2); f.p.copy(p).add(V(rr(-.15, .15), rr(-.1, .2), rr(-.15, .15))); f.v.set(rr(-3, 3), rr(1.5, 4.5), rr(-3, 3)); f.a = R() * 6; f.w = rr(-5, 5); f.k = R() * 6; f.s = rr(.6, 1.15); } };
const M4 = new T.Matrix4(), QQ = new T.Quaternion(), EE = new T.Euler(), SC = V();
const stepFluff = dt => { let live = 0; fp.forEach((f, i) => { if (f.l > 0) { f.l -= dt; const gy = X.room.isDesk ? .04 : Math.hypot(f.p.x, f.p.z) < 8.9 ? .15 : .03; if (f.p.y > gy) { f.v.multiplyScalar(Math.exp(-dt * 3.2)); f.v.y -= dt * 3.4; f.p.addScaledVector(f.v, dt); f.p.x += Math.sin(t * 3 + f.k) * dt * .7; f.a += f.w * dt; } else { f.p.y = gy; f.a *= .9; } live++; } const s = f.l > 0 ? f.s * Math.min(1, f.l * 1.6) : 0; EE.set(f.p.y > .2 ? Math.sin(t * 2.6 + f.k) * .9 : 1.5, f.a, Math.sin(t * 3.1 + f.k) * .6); M4.compose(f.p, QQ.setFromEuler(EE), SC.setScalar(s || 1e-4)); fluff.setMatrixAt(i, M4); }); fluff.visible = live > 0; if (live) fluff.instanceMatrix.needsUpdate = true; };

D.init = x => { x.main = true; X = x; mkFluff(x.scene); blob = new T.Mesh(new T.SphereGeometry(.042, 14, 10), new T.MeshStandardMaterial({ color: '#c98b62', roughness: .28 })); blob.scale.set(1, .55, .8); blob.visible = false; x.scene.add(blob); x.br.ba = Object.assign({ play: 0, food: 0, t: Date.now() }, x.S.ba); S.hand = matchMedia('(pointer:coarse)').matches; N.haptic && N.haptic.set(x.S.vib !== false); };
// 鼻尖位置（跟住個頭）
const noseW = () => { const J = X.rig.J; return V(...J.hp(.045, -.165, J.mz + .10)).applyMatrix4(X.cat.bones[N.BI.head]); };

D.step = dt => { if (!X || dt <= 0) return; t += dt; D.body(dt); D.hand(dt); };
D.body = dt => { const { br, rig: r, cat, room, C, cam } = X, u = cat.u, ptr = X.ptr(), sz = br.B.size, pet = br.inp.pet, tool = X.tool();
  if (r.J && r.J.hp) { const q = r.J.hp(0, -.13, r.J.mz + .02); u.uNoseP.value.set(q[0], q[1], q[2]); }
  // 鼻：聞嘢快郁、平時跟呼吸微微張合
  sn = Math.max(0, sn - dt); const e = br.expr, act = br.act && br.act.name; const want = sn > 0 ? 1 : e === 'curious' && !br.asleep ? .32 : 0; snA += (want - snA) * (1 - Math.exp(-dt * 9)); const bc = Math.cos(r.breath) * r.breathRate, br0 = Math.sin(r.breath) * .5 + .5; const nw = br.asleep ? .25 : .4;
  if (gulp >= 0) { gulp += dt * 3.2; if (gulp > 1) gulp = -1; } cheek += ((/aEat|rtreat/.test(act || '') && r.poseName === 'eat' || br.jawT > .2 && /rtreat/.test(act || '') ? .5 + .5 * Math.sin(t * 17) : 0) - cheek) * (1 - Math.exp(-dt * 14));
  u.uNose.value.set(Math.sin(t * 27) * .8 * snA + (br.tongueT > .3 ? .25 : 0), clamp(bc * nw * r.breathAmp, -.3, 1) + snA * (.5 + .5 * Math.sin(t * 27 + 1.2)), 0, cheek);
  // 毛同肚腩：身體加速減速時慢半拍
  { const p = r.chestW || (r.headW ? r.pos.clone().add(V(0, r.floor + r.pos.y * 0, 0)) : r.pos), c = V(p.x, r.floor + r.pos.y + (r.bob || 0), p.z); if (!p0) p0 = c.clone(); const v = c.clone().sub(p0).multiplyScalar(1 / Math.max(dt, .004)); p0.copy(c); if (v.length() > 60) v.set(0, 0, 0); const sp = Math.sin(r.yaw), cp = Math.cos(r.yaw); v.y += Math.sin(r.phase * Math.PI * 4) * Math.min(5, r.speed * .5); v.x += cp * Math.sin(r.phase * Math.PI * 2) * Math.min(1.4, r.speed * .16); v.z -= sp * Math.sin(r.phase * Math.PI * 2) * Math.min(1.4, r.speed * .16); lv.lerp(v, 1 - Math.exp(-dt * 20)); const yv = clamp(br.yv || 0, -6, 6);
    const tg = lv.clone().multiplyScalar(-.045); tg.x += -cp * yv * .05; tg.z += sp * yv * .05; tg.clampLength(0, .75); const n = dt > .02 ? 2 : 1, h = dt / n; for (let i = 0; i < n; i++) { lagV.addScaledVector(tg.clone().sub(lag), h * 190).multiplyScalar(Math.exp(-h * 13)); lag.addScaledVector(lagV, h); const sg = lv.clone().multiplyScalar(-.012).clampLength(0, .10); swayV.addScaledVector(sg.sub(sway), h * 150).multiplyScalar(Math.exp(-h * 7)); sway.addScaledVector(swayV, h); } lag.clampLength(0, .9); sway.clampLength(0, .13); u.uLag.value.copy(lag); if (br.shake) { u.uLag.value.x += cp * Math.sin(t * 46) * .8; u.uLag.value.z -= sp * Math.sin(t * 46) * .8; } u.uSway.value.copy(sway).multiplyScalar(br.lying || br.asleep ? .2 : (br.B.bald ? .6 : 1)); }
  // 手指埋到面邊，嗰邊眼會避一避
  { const f = cat.face; let L = 1, Rr = 1; if (pet && /head|cheek|nose|ear/.test(pet.zone || '') && r.headW && pet.speed > .3) { const q = pet.p.clone().applyMatrix4(cat.bones[N.BI.head].clone().invert()), hx = q.x - r.J.hp(0, 0, 0)[0]; const k = clamp(1 - .75 * sstep(.05, .22, Math.abs(hx)), .2, 1); hx > 0 ? L = k : Rr = k; } D.eL = lerp(D.eL ?? 1, L, 1 - Math.exp(-dt * 13)); D.eR = lerp(D.eR ?? 1, Rr, 1 - Math.exp(-dt * 13)); const l0 = f.lidU; if (D.eL < .985 || D.eR < .985) { f.lidUR = l0 * D.eR; f.lidU = l0 * D.eL; } else f.lidUR = null; }
  // 瞳孔本身會微微收放
  cat.face.pupil = clamp(cat.face.pupil + Math.sin(t * 2.3) * .0016 + Math.sin(t * 5.1) * .0008, .05, 1);
};
D.hand = dt => { const { br, rig: r, cat, room, C, cam } = X, ptr = X.ptr(), sz = br.B.size, pet = br.inp.pet, tool = X.tool(), act = br.act && br.act.name;
  // 鼻尖黐住少少肉泥，舔走先冇
  if (blobA > 0) { blob.visible = true; const p = noseW(); blob.position.copy(p); blob.quaternion.setFromRotationMatrix(cat.bones[N.BI.head]); blob.scale.set(1, .55, .8).multiplyScalar(sz * clamp(blobA, 0, 1)); if (act !== 'rtreat' || !room.treat.on) { if (br.tongueT > .6 && !D.lk) { D.lk = 1; blobA -= .36; S.slurp && S.slurp(); N.hap('nibble'); } if (br.tongueT < .3) D.lk = 0; if (act !== 'rtreat') blobA -= dt * .25; } } else blob.visible = false;
  // ---------- 摸：掃毛聲、掃過毛嘅觸感、呼嚕
  const pv = pet ? pet.speed || 0 : 0; if (pet && !X.desk()) { strokeD += pv * dt; if (strokeD > .55) { strokeD = 0; N.hap('stroke'); } } else strokeD = 0;
  const touch = !!pet || !!br.held; if (N.haptic) { if (touch && br.purr > .25 && pv < 7) { N.haptic.purr(br.purr, t); still = false; } else if (!still) { still = true; N.haptic.still(); } }
  // ---------- 逗貓棒
  const w = room.wand; if (w.on) { const a = w.pts[w.n - 1], b = D.wl || (D.wl = a.clone()), v = a.distanceTo(b) / Math.max(dt, .004); b.copy(a); D.ws = lerp(D.ws || 0, v > 90 ? 0 : v, 1 - Math.exp(-dt * 14)); if (w.hold && !hold0) { D.caught(a); D.tg = 0; } if (w.hold) { D.tg = (D.tg || 0) + v * dt; if (D.tg > 1.1) { D.tg = 0; N.hap('tug'); if (R() < .2) D.puff(a, 1); } } hold0 = w.hold; } else { hold0 = null; D.wl = null; D.ws = 0; }
  // 老鼠仔、波：一咬實／撳實
  // 波唔會穿過隻貓
  { const b = room.ball, sp = N.sph; if (!b.grip && !b.toss && !b.hand && !b.vol && sp) for (let i = 0; i < 22; i++) { if (i === 6) { if (N.sphN.value < 17) break; i = 16; } const s = sp[i], dx = b.p.x - s.x, dz = b.p.z - s.z, d = Math.hypot(dx, dz), m = s.w * .85 + b.r; if (d < m && d > .01 && Math.abs(b.p.y - s.y) < m) { const h = Math.sqrt(Math.max(0, m * m - (b.p.y - s.y) ** 2)); if (d < h) { const nx = dx / d, nz = dz / d, q = Math.min(h - d, 5 * dt); b.p.x += nx * q; b.p.z += nz * q; const vn = b.v.x * nx + b.v.z * nz; if (vn < 0) { b.v.x -= 1.3 * vn * nx; b.v.z -= 1.3 * vn * nz; } } } } }
  const g = !!(room.ball.grip || room.mouse.grip || room.mouse.held); if (g && !g0 && D.close() > .25) { N.hap('hit'); S.thwap(.4); } g0 = g;
  // ---------- 埋近：聽到呼吸；抱住：感覺到心跳
  const dc = r.headW ? cam.position.distanceTo(r.headW) : 20; near = lerp(near, clamp(1 - (dc - 4.5) / 9, 0, 1) * (br.held ? 1.3 : 1), 1 - Math.exp(-dt * 3));
  S.tick({ swish: w.on && !w.hold ? D.ws : 0, fur: pet ? pv : 0, long: (br.B.fur || 0) > .26, breath: r.breathRate ? clamp(Math.cos(r.breath), -1, 1) * Math.min(1.6, r.breathAmp) * (br.asleep ? 1.3 : 1) : 0, near: near * (br.purr > .3 ? .5 : 1) });
  if (br.held) { if ((heartT -= dt) < 0) { heartT = br.fear > .3 || (br.mad || 0) > .3 ? .34 : .46; S.heart(.5); if (br.purr < .25) N.hap('heart'); } }
  stepFluff(dt); };
D.close = () => X.rig.headW ? clamp(1.3 - X.cam.position.distanceTo(X.rig.headW) / 26, 0, 1) : .5;
D.caught = p => { N.hap('catch'); S.thwap(1, 1); D.puff(p, 6 + (R() * 4 | 0)); X.C.kick = Math.max(X.C.kick || 0, .8); };

// ---------- 動作鈎
const M = {
  lickFx() { S.slurp(); N.hap('lick'); if (gulp < 0 && R() < .16) gulp = 0; if (R() < .22) blobA = Math.min(1, Math.max(blobA, .55) + .15); },
  hitFx() { if (!X) return; const w = X.room.wand, p = w.pts[w.n - 1]; if (p.distanceTo(X.rig.pos) > 6 * this.B.size + 2) return; N.hap('hit'); S.thwap(rr(.6, .9)); if (R() < .4) D.puff(p, 1 + (R() * 2 | 0)); X.C.kick = Math.max(X.C.kick || 0, .35); },
  // 親密額度：玩同餵食都會加，但有上限，要隔一陣先再儲到
  earn(k, v) { const a = this.ba || (this.ba = { play: 0, food: 0, t: Date.now() }), n = Date.now(), h = Math.max(0, n - a.t) / 36e5; a.t = n; a.play = Math.max(0, a.play - h * .10); a.food = Math.max(0, a.food - h * .008); const cap = k === 'play' ? .06 : .024, x = clamp(cap - a[k], 0, v); a[k] += x; this.bond = Math.min(1, this.bond + x); return x; },
};
Object.defineProperties(B, Object.fromEntries(Object.entries(Object.getOwnPropertyDescriptors(M)).map(([k, d]) => [k, { ...d, enumerable: false }])));
const W = (k, f) => { const o = B[k]; Object.defineProperty(B, k, { value: f(o), writable: true, configurable: true, enumerable: false }); };
W('bat', o => function (b, sp) { o.call(this, b, sp); if (X && D.close() > .15) { N.hap('hit'); S.thwap(.45); } });
W('event', o => function (k, a) { if (k === 'food' && this.room.foodL < .6 && !this.desk) { const x = this.earn('food', .012); this.fedT = this.t; this.fedX = x; } if (k === 'clap') N.hap('clap'); if (k === 'ball') this.playT = this.t; o.call(this, k, a); });
W('aEat', o => function* () { const a = this.room.foodL; yield* o.call(this); if (this.fedT !== undefined && this.t - this.fedT < 150 && this.room.foodL < a - .02) { this.fedT = undefined; if (this.earn('food', .006) + (this.fedX || 0) > .008) this.note('食咗你倒嘅糧，親近咗少少'); } });
// 有份一齊玩先計：你揸住逗貓棒、雷射筆，或者掟波俾佢追
for (const k of ['rToy', 'rBall']) W(k, o => function* (a) { let got = 0, said = 0; const g = o.call(this, a), self = this; const t0 = this.t; try { yield* (function* () { yield* wrapGen(g, dt => { const on = k === 'rBall' ? self.t - (self.playT || 0) < 45 : a === 'wand' ? self.room.wand.on : self.room.laser.on; if (on && (self.goal || self.rig.over || self.rig.air)) got += self.earn('play', dt * .0022); }); })(); } finally { if (got > .008 && !said) { said = 1; this.note('同你玩得好開心，親近咗'); } } });
function* wrapGen(g, f) { let v; for (;;) { const r = g.next(v); if (r.done) return r.value; const y = r.value; if (typeof y === 'function') { v = yield dt => { f(dt); return y(dt); }; } else { let left = y || 0; if (left <= 0) { v = yield y; } else { let q = 0; v = yield dt => { q += dt; f(dt); return q >= left; }; } } } }
// 聲音鈎：聞嘢＝鼻郁；落地、鏟砂、出手打你＝震
{ const s0 = S.sniff; S.sniff = (...a) => { sn = .75; return s0 && s0(...a); }; const th = S.thud; S.thud = (g, w) => { if (X && D.close() > .3) N.hap('land'); return th(g, w); }; const sd = S.sand; S.sand = g => { if (X && X.room.lit && X.room.lit.scooping) N.hap('scoop'); return sd(g); }; const hs = S.hiss; S.hiss = () => { N.hap('hiss'); return hs(); }; }
D.swat = () => { N.hap('swat'); X.C.kick = 1; };
})();

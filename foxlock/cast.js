/* 狐爾摩斯：羊毛氈演員。眼睛會轉、會眨、會擺表情；手跟着玩家的骨架 */
const SPH = new T.SphereGeometry(1, 26, 18), HALF = new T.SphereGeometry(1, 26, 12, 0, TAU, 0, Math.PI / 2);
const plain = (c, o = {}) => felt({ vc: 0, color: c, hard: 1, fuzz: .3, ...o });
function eye(r, o = {}) {
  const g = new T.Group(), k = new T.Group(), add = (m, x, y, z, s) => { const q = new T.Mesh(SPH, m); q.position.set(x, y, z); q.scale.set(...s); k.add(q); return q; };
  const ball = new T.Mesh(SPH, plain(o.white ?? 0xfffbf0, { shine: 110, spec: 0x666666 })); ball.scale.setScalar(r); g.add(ball); g.add(k);
  if (o.iris) add(plain(o.iris, { shine: 90 }), 0, 0, r * .52, [r * .62, r * .62, r * .5]); const p = o.pup || [.42, .42]; add(plain(0x140d12, { shine: 200, spec: 0x222222 }), 0, 0, r * .68, [r * p[0], r * p[1], r * .4]);
  const hi = new T.MeshBasicMaterial({ color: new T.Color(1.7, 1.7, 1.7) }); for (const [x, y, s] of [[-.2, .24, .16], [.16, -.16, .07]]) { const h = new T.Mesh(SPH, hi); h.position.set(r * x, r * y, r * 1.0); h.scale.setScalar(r * s); g.add(h); }
  const lm = plain(o.lid ?? 0xf0772a, { hard: 0 }), up = new T.Mesh(HALF, lm), dn = new T.Mesh(HALF, lm); up.scale.setScalar(r * 1.1); dn.scale.setScalar(r * 1.08); const U1 = new T.Group(), D1 = new T.Group(); U1.add(up); D1.add(dn); g.add(U1, D1); const s = { bl: rnd(1, 4), c: .15, d: 0, tilt: 0, lx: 0, ly: 0, C: .15, D: 0, TI: 0, LX: 0, LY: 0 };
  if (o.lash) for (const a of [-.5, 0, .5]) { const q = new T.Mesh(SPH, plain(0x2a1838)); q.position.set(Math.sin(a) * r * .9 + (o.side || 1) * r * .25, r * .98, r * .3); q.scale.set(r * .09, r * .34, r * .09); q.rotation.z = -a - (o.side || 1) * .4; up.parent.add(q); }
  g.s = s; g.tick = dt => { s.bl -= dt; if (s.bl < -.16) s.bl = rnd(1.6, 5); const q = s.bl < 0 ? 1 : 0; s.C = damp(s.C, q ? 1 : s.c, q ? 40 : 14, dt); s.D = damp(s.D, q ? .5 : s.d, 14, dt); s.TI = damp(s.TI, s.tilt, 10, dt); s.LX = damp(s.LX, s.lx, 9, dt); s.LY = damp(s.LY, s.ly, 9, dt); up.rotation.x = lerp(-1.3, .62, s.C); U1.rotation.z = s.TI * (o.side || 1); dn.rotation.x = Math.PI + lerp(.95, -.1, s.D); k.rotation.set(-s.LY * .55, s.LX * .6, 0); }; return g;
}
const MOODS = { ok: [.04, 0, 0], happy: [.02, .5, .1], sad: [.42, .1, -.42], angry: [.4, .15, .45], wow: [-.1, 0, 0], sly: [.52, .3, .12], sleepy: [.72, .2, 0], scared: [-.08, 0, -.3], dizzy: [.45, .45, 0], shut: [1, .6, 0] };
/* e＝[半徑, x, y, z, 外轉] ；hand＝paw／wing */
const LOOK = {
  fox: { fur: [.05, .03], sleeve: 0xb98552, cuff: 0x5a3422, hand: 'paw', hc: 0x4a2a1c, e: [.155, .23, .56, .44, .28], eo: { iris: 0x4fa84a, lid: 0xe06a22 }, mouth: [0, .19, .72], tail: [0, .55, -.35] },
  wat: { fur: [.045, .03], sleeve: 0x4d5a78, cuff: 0xf7f3ea, hand: 'paw', hc: 0x6a6c76, e: [.135, .235, .54, .44, .3], eo: { iris: 0x8a5a30, lid: 0x3c3a44 }, mouth: [0, .13, .74], tail: [0, .5, -.45] },
  sqr: { fur: [.05, .07], sleeve: 0x2f7fb8, cuff: 0xf7f3ea, hand: 'paw', hc: 0x9c4a26, e: [.17, .245, .57, .40, .36], eo: { iris: 0x5a3018, pup: [.5, .5], lid: 0xa04a26 }, mouth: [0, .20, .60], tail: [0, .4, -.3], teeth: 1 },
  owl: { fur: [.04, .03], sleeve: 0x7d6bb8, cuff: 0xfff0cf, hand: 'wing', hc: 0x8a5e3a, e: [.235, .29, .50, .46, .2], eo: { iris: 0xffb52c, pup: [.4, .4], lid: 0xb98a58 }, mouth: [0, .22, .68], body: 1 },
  cat: { fur: [.045, .02], sleeve: 0xd8407f, cuff: 0xfff0a8, hand: 'paw', hc: 0x9d97c0, e: [.16, .25, .55, .41, .32], eo: { iris: 0x5fd0b8, pup: [.24, .46], lid: 0x8f6fc4, lash: 1 }, mouth: [0, .25, .60], tail: [0, .45, -.35] },
  goo: { fur: [.035, .02], sleeve: 0xf6f4ee, cuff: 0x4aa3d8, hand: 'wing', hc: 0xffffff, e: [.12, .27, .66, .36, .5], eo: { iris: 0x3a78c0, lid: 0xe8e2d4 }, mouth: [0, .30, .84], tail: [0, .6, -.5] },
  rav: { fur: [.035, .02], sleeve: 0x2c3050, cuff: 0xb03cc8, hand: 'wing', hc: 0x2c3050, e: [.15, .24, .60, .38, .35], eo: { white: 0xfff0b8, iris: 0xff9a2e, pup: [.28, .28], lid: 0x1e2038 }, mouth: [0, .22, .74], tail: [0, .5, -.4] }
};
const YA = new T.Vector3(0, 1, 0), t1 = new T.Vector3(), t2 = new T.Vector3(), t3 = new T.Vector3(), qH = new T.Quaternion();
class Folk {
  constructor(k) {
    const L = this.L = LOOK[k]; this.k = k; this.g = new T.Group(); this.b = new T.Group(); this.g.add(this.b); this.t = rnd(9); this.talk = 0; this.sq = 0; this.x = this.y = this.z = 0; this.yaw = this.YAW = 0; this.lean = 0; this.LEAN = 0; this.duck = 0; this.roll = 0; this.run = 0; this.hop = 0; this.sh = shadowOf(1.15, .55); this.g.add(this.sh);
    this.body = mesh(k + '_body', felt({})); this.b.add(this.body); this.hd = new T.Group(); this.hd.position.y = 1.52; this.b.add(this.hd); this.head = furry(k + '_head', L.fur[0]); this.hd.add(this.head); this.hat = mesh(k + '_hat', felt({})); this.hatG = new T.Group(); this.hatG.add(this.hat); this.hd.add(this.hatG);
    if (L.tail) { this.tail = new T.Group(); this.tail.position.set(...L.tail); this.tail.add(furry(k + '_tail', L.fur[1] + .04, { sway: k === 'sqr' ? .05 : .16 })); this.b.add(this.tail); }
    this.eyes = [-1, 1].map(s => { const [r, x, y, z, ry] = L.e, e = eye(r, { ...L.eo, side: s }); e.position.set(s * x, y, z); e.rotation.y = s * ry; e.rotation.x = -.06; this.hd.add(e); return e; });
    this.mo = new T.Mesh(SPH, plain(0x5a1626)); this.mo.position.set(...L.mouth); this.mo.scale.set(.09, .02, .05); this.hd.add(this.mo);
    this.arms = [0, 1].map(i => { const m = felt({ arm: 1, color: L.sleeve, cuff: L.cuff, fat: 1 }), q = mesh('sleeve', m), h = mesh(L.hand, felt({ vc: 1, color: L.hc })), hg = new T.Group(); if (i) h.scale.x = -1; h.material.side = T.DoubleSide; hg.add(h); this.b.add(q, hg); return { q, u: m.userData.u, h, hg, H: new T.Vector3(), E: new T.Vector3() }; });
    this.hand = [new T.Vector3(-.75, .75, .25), new T.Vector3(.75, .75, .25)]; this.elb = [new T.Vector3(-.7, 1, .05), new T.Vector3(.7, 1, .05)]; this.idle = 1; this.mood('ok');
  }
  mood(m) { const q = MOODS[m] || MOODS.ok; this.m = m; for (const e of this.eyes) { e.s.c = q[0]; e.s.d = q[1]; e.s.tilt = q[2]; } return this; }
  look(x, y) { for (const e of this.eyes) { e.s.lx = x; e.s.ly = y; } this.lx = x; this.ly = y; return this; }
  at(x, y, z, s = 1, ry = 0) { this.g.position.set(x, y, z); this.g.scale.setScalar(s); this.g.rotation.set(0, ry, 0); return this; }
  /* 跟玩家：骨架 → 手袖。手離胸口多遠以肩膀闊度計 */
  follow(p) { this.idle = 0; const f = this.yaw > 2 ? -1 : 1; for (const i of [0, 1]) { const h = p.hand[i], a = p.asp, S = p.sw, ex = (p.x[13 + i] - p.cx) * a / S, ey = (p.sy - p.y[13 + i]) / S; this.hand[i].set(clamp(h.rx, -2.5, 2.5) * .72, 1.36 + clamp(h.ry, -1.6, 2.3) * .72, .34); this.elb[i].set(ex * .72, 1.36 + ey * .7, .12); } this.duck = p.duck; }
  pose(L, Rr) { this.idle = 0;[L, Rr].forEach((q, i) => { this.hand[i].set(q[0], q[1], q[2] ?? .35); this.elb[i].set(q[0] * .62 + (i ? .12 : -.12), 1.3 + (q[1] - 1.36) * .4, (q[2] ?? .35) * .3); }); }
  rest() { this.idle = 1; }
  tick(dt) {
    this.t += dt; const t = this.t; this.sq = damp(this.sq, 0, 5, dt); this.eyes.forEach((e, i) => { if (i) e.s.bl = this.eyes[0].s.bl + dt; e.tick(dt); }); this.YAW = damp(this.YAW, this.yaw, 9, dt); this.LEAN = damp(this.LEAN, this.lean, 8, dt); const br = Math.sin(t * 2.2) * .012, dk = this.duck, rn = this.run, st = Math.sin(t * 13);
    this.b.rotation.set(this.LEAN * Math.cos(this.YAW), this.YAW, -(this.roll || 0)); this.b.position.y = Math.abs(st) * .16 * rn - dk * .12 + this.hop; this.b.scale.set(1 + this.sq * .16 + dk * .12, 1 + br - this.sq * .2 - dk * .27, 1 + this.sq * .16 + dk * .12); this.sh.scale.set(1.15 - this.hop * .2, (1.15 - this.hop * .2) * .75, 1);
    const tk = this.talk > 0 ? Math.abs(Math.sin(t * 14)) : 0; this.mo.scale.set(.085 + tk * .03, .016 + tk * .075, .05); this.hd.rotation.set(-tk * .05 - (this.ly || 0) * .12 + (this.nod || 0), (this.lx || 0) * .28, Math.sin(t * 1.3) * .025 + (this.talk > 0 ? Math.sin(t * 5) * .04 : 0) + (this.tilt || 0)); this.hd.position.y = 1.52 + Math.sin(t * 2.2 + .6) * .012; if (this.tail) this.tail.rotation.y = Math.sin(t * 1.4) * .16;
    if (this.idle) for (const i of [0, 1]) { const s = i ? 1 : -1, w = this.talk > 0 ? Math.sin(t * 4 + i * 1.6) : 0; this.hand[i].set(s * (.72 - Math.max(0, w) * .05), .82 + Math.sin(t * 1.7 + i) * .02 + Math.max(0, w) * .42, .22 + Math.max(0, w) * .35); this.elb[i].set(s * .74, 1.12, .0); }
    if (rn > .1 && this.idle !== 0) for (const i of [0, 1]) { this.hand[i].z = Math.sin(t * 13 + i * Math.PI) * .5; this.hand[i].y = 1.15; }
    const inv = -this.YAW, back = Math.cos(this.YAW) < 0 ? -1 : 1; this.arms.forEach((A, i) => { const s = i ? 1 : -1, u = A.u.uA.value; A.H.lerp(this.hand[i], 1 - Math.exp(-dt * 22)); A.E.lerp(this.elb[i], 1 - Math.exp(-dt * 22)); u[0].set(s * .30, 1.36, .02); u[3].copy(A.H); u[1].copy(A.E); u[2].copy(A.E).lerp(A.H, .55); if (!this.idle) for (const q of [u[0], u[1], u[2], u[3]]) q.applyAxisAngle(YA, inv); u[1].lerp(u[0], .15); A.u.uRef.value.set(0, 0, 1).applyAxisAngle(YA, this.idle ? 0 : inv); t1.copy(u[3]).sub(u[2]).normalize(); qH.setFromUnitVectors(YA, t1); A.hg.position.copy(u[3]); A.hg.quaternion.copy(qH); });
  }
}

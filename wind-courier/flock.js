/* flock.js：一齊飛的伴。海鷗（特茹河）、兩隻渡鴉（大橋到貝倫塔）。之後的城市可以照用。 */
class Mates {
  constructor(sc, pre, slots, scale, rate) {
    this.n = 0; this.rate = rate; this.scale = scale; this.ex = 0; const N = slots.length;
    const mir = g => { const m = g.clone(), p = m.attributes.position, q = m.attributes.normal; for (let i = 0; i < p.count; i++) { p.setX(i, -p.getX(i)); q.setX(i, -q.getX(i)); } const d = m.index.array.slice(); for (let i = 0; i < d.length; i += 3) { const t = d[i]; d[i] = d[i + 1]; d[i + 1] = t; } m.setIndex(new THREE.BufferAttribute(d, 1)); return m; };
    const mk = g => { const m = new THREE.InstancedMesh(g, MMAT, N); m.frustumCulled = false; m.castShadow = true; m.count = 0; sc.add(m); return m; };
    this.m = [mk(MOD[pre + '_body']), mk(MOD[pre + '_in']), mk(MOD[pre + '_out']), mk(mir(MOD[pre + '_in'])), mk(mir(MOD[pre + '_out']))];
    const O = () => { const o = new THREE.Object3D(); o.rotation.order = 'YXZ'; return o; }; this.r = [O(), O(), O(), O(), O()]; const [b, a, c, d, e] = this.r; b.add(a, d); a.add(c); d.add(e);
    this.b = slots.map((s, i) => ({ s, i, k: 0, out: 0, yaw: 0, roll: 0, ph: i * 1.7, g: 1, x: 0, y: -99, z: 0, perch: 0 })); this.reset();
  }
  reset() { this.n = 0; this.ex = 0; for (const b of this.b) { b.k = b.out = b.perch = b.on = 0; b.g = 1; b.to = null; } for (const m of this.m) m.count = 0; }
  get here() { return this.b.filter(b => b.k > .6 && !b.out).length; }
  call(n) { for (let i = this.n; i < n && i < this.b.length; i++) { const b = this.b[i]; b.k = -(i - this.n) * .16; b.out = 0; b.on = 1; b.yaw = S.yaw; } this.n = Math.max(this.n, n); }
  leave() { this.b.forEach((b, i) => { if (b.k > 0 && !b.out) b.out = .001 + i * .0005; b.on = 0; }); this.n = 0; }
  land(L) { L.forEach((q, i) => { const b = this.b[i]; if (b && b.k > 0) b.to = q; }); }
  update(t, dt) {
    const p = S.pos, up = S.flapK > .5 || P.lift > .75; this.ex += ((up ? 1 : 0) - this.ex) * Math.min(1, dt * (up ? 9 : 1.6)); const [B, A, C, D, E] = this.r; let n = 0;
    for (const b of this.b) {
      if (!b.on && !b.out) continue; if (b.out) { b.out += dt * .42; if (b.out >= 1) { b.out = b.k = 0; continue; } } else b.k = Math.min(1, b.k + dt * .42); if (b.k <= 0) continue;
      const s = Math.sign(b.s[0]), q = 1 - b.k, e = q * q * (1 + q), o = b.out * b.out, lag = 1 - Math.exp(-dt * (2.6 + b.i % 3 * .5)); b.yaw = wrap(b.yaw + wrap(S.yaw - b.yaw) * lag); b.roll += (S.roll - b.roll) * lag;
      let x = b.s[0] + s * (e * 15 + o * 34) + Math.sin(t * .7 + b.i * 2.1) * .35, y = b.s[1] + e * 6 + o * 30 + Math.sin(t * 1.1 + b.i * 1.3) * .28 - b.roll * b.s[0] * .22, z = b.s[2] + e * 20 - o * 46 + Math.sin(t * .5 + b.i) * .5;
      const c = Math.cos(b.yaw), w = Math.sin(b.yaw); let X1 = p.x + x * c + z * w, Y1 = p.y + y, Z1 = p.z - x * w + z * c; if (Y1 < 1.1) Y1 = 1.1 + (b.i % 3) * .12;
      let yaw = b.yaw + Math.PI - s * o * .7, roll = b.roll - s * o * .5 + Math.sin(t * .8 + b.i * 2.6) * .2, pit = -(S.pitch * .8) - o * .5; if (b.to) { b.perch = Math.min(1, b.perch + dt / 2.4); const k = b.perch * b.perch * (3 - 2 * b.perch); X1 = lerp(X1, b.to[0], k); Y1 = lerp(Y1, b.to[1], k) + Math.sin(k * 3.14) * 1.2; Z1 = lerp(Z1, b.to[2], k); yaw = yaw + wrap(b.to[3] - yaw) * k; roll *= 1 - k; pit = lerp(pit, -.55, k); }
      const fold = sst(.82, 1, b.perch), busy = Math.max(q * 1.2, b.out ? 1 : 0, this.ex, b.perch > 0 && b.perch < .9 ? 1 : 0, sst(.35, .8, Math.sin(t * .8 + b.i * 2.4)) * .8); b.g += (Math.min(1, busy) - b.g) * Math.min(1, dt * 4); b.ph += dt * this.rate * (.55 + .6 * b.g); const a1 = .13 + Math.sin(b.ph) * .62 * b.g, a2 = -.2 + Math.sin(b.ph - 1) * .58 * b.g;
      B.position.set(X1, Y1 + Math.cos(b.ph) * -.05 * b.g, Z1); B.rotation.set(pit, yaw, roll); B.scale.setScalar(this.scale * clamp(b.k * 5, .01, 1)); b.x = X1; b.y = Y1; b.z = Z1;
      for (const [I, T2, v] of [[A, C, 1], [D, E, -1]]) { I.position.set(v * .07, .05, .05); I.rotation.set(0, v * fold * 1.42, v * lerp(a1, -.5, fold)); I.scale.set(1 - fold * .42, 1, 1); T2.position.set(v * .5, 0, 0); T2.rotation.set(0, v * (fold * .1 + (1 - fold) * .1), v * lerp(a2, 0, fold)); T2.scale.set(1 - fold * .25, 1, 1); }
      B.updateMatrixWorld(true); this.m[0].setMatrixAt(n, B.matrixWorld); this.m[1].setMatrixAt(n, A.matrixWorld); this.m[2].setMatrixAt(n, C.matrixWorld); this.m[3].setMatrixAt(n, D.matrixWorld); this.m[4].setMatrixAt(n, E.matrixWorld); n++;
    }
    for (const m of this.m) { m.count = n; m.instanceMatrix.needsUpdate = true; }
  }
}
/* 海鷗由近到遠兩邊排開，留空中間不擋視線 */
const GSLOT = Array.from({ length: 18 }, (_, i) => { const r = Math.floor(i / 2), s = i % 2 ? -1 : 1; return [s * (2.5 + r * 1.05), 1.35 + [0, 1.15, .45, 1.9, .9][r % 5] + (i % 2) * .4, -(1.7 + r * 1.25)]; });
const RSLOT = [[3.5, 1.5, -2.4], [-2.8, 1.1, -2.4]];

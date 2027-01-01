/* 教練的身體：讀入雕好的網格，用姿勢參數推算每塊骨的位置。教練和模擬學員共用 */
const T = THREE, V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t), RAD = Math.PI / 180;
T.ColorManagement.enabled = true;
const LOOK = [
  { skin: '#e8b48c', shirt: '#fff3dc', shorts: '#23403f', shoe: '#ffc62b', sole: '#fff8ea', sock: '#fff3dc', hair: '#2b1b17', lip: '#b4463c' },
  { skin: '#d69b72', shirt: '#2f6f6a', shorts: '#fff0d2', shoe: '#33241f', sole: '#fff8ea', sock: '#fff0d2', hair: '#f3efe8', mus: '#f3efe8', lip: '#8d3f33' }
];
/* 肌肉位置（休息姿勢，左右對稱）：[中心, 半徑] */
const MUS = {
  quad: [[.1, .7, .06], [.085, .19, .075]], glute: [[.08, .9, -.09], [.1, .1, .08]], ham: [[.1, .7, -.055], [.08, .19, .06]], calf: [[.1, .35, -.04], [.065, .14, .06]],
  delt: [[.2, 1.385, 0], [.075, .08, .085]], bi: [[.28, 1.29, .03], [.07, .1, .04]], tri: [[.28, 1.28, -.035], [.07, .1, .04]], chest: [[.075, 1.3, .1], [.1, .08, .07]],
  back: [[.08, 1.27, -.1], [.12, .16, .07]], core: [[.04, 1.09, .09], [.11, .14, .07]], side: [[.12, 1.08, 0], [.04, .13, .09]]
};
async function getBody(i, onP) {
  const r = await fetch(`coach${i + 1}.bin`); if (!r.ok) throw new Error('coach ' + r.status);
  const buf = await r.arrayBuffer(); onP && onP(); const n = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))); let o = 4 + n; const parts = [];
  for (const p of h.parts) {
    const g = new T.BufferGeometry(), pos = new Float32Array(p.v * 3), a = new DataView(buf, o); for (let k = 0; k < p.v * 3; k++) pos[k] = a.getInt16(k * 2, true) / 1e4; o += p.v * 6;
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(buf.slice(o, o + p.v * 3)), 3, true)); o += p.v * 3;
    g.setAttribute('skinIndex', new T.BufferAttribute(new Uint8Array(buf.slice(o, o + p.v * 4)), 4)); o += p.v * 4; g.setAttribute('skinWeight', new T.BufferAttribute(new Uint8Array(buf.slice(o, o + p.v * 4)), 4, true)); o += p.v * 4 + p.pad;
    g.setIndex(new T.BufferAttribute(new Uint32Array(buf.slice(o, o + p.t * 12)), 1)); o += p.t * 12; parts.push([p.n, g]);
  }
  return { bones: h.bones, S: h.S, parts, i };
}
const basis = (d, p) => { const x = V3().crossVectors(d, p).normalize(), z = V3().crossVectors(x, d).normalize(); return new T.Matrix4().makeBasis(x, d.clone(), z); };
const AD = V3(Math.sin(40 * RAD), -Math.cos(40 * RAD), 0);
const LEN = { ua: .275, fa: .245, ha: .065 };

class Human {
  constructor(B) {
    this.B = B; this.look = LOOK[B.i]; this.g = new T.Group(); this.bone = {}; this.sk = [];
    const bones = B.bones.map(n => { const b = new T.Bone(); b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; this.bone[n] = b; return b; });
    this.skel = new T.Skeleton(bones, bones.map(() => new T.Matrix4())); this.uG = { value: 0 };
    for (const [n, g] of B.parts) {
      const m = new T.MeshStandardMaterial({ color: this.look[n], roughness: n === 'skin' ? .62 : .82, metalness: 0 });
      if (n === 'skin' || n === 'shirt' || n === 'shorts') {
        g.setAttribute('aG', new T.BufferAttribute(new Float32Array(g.attributes.position.count), 1));
        m.onBeforeCompile = s => { s.uniforms.uG = this.uG; s.vertexShader = 'attribute float aG; varying float vG;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvG = aG;'); s.fragmentShader = 'varying float vG; uniform float uG;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nfloat gg = smoothstep(.15, .75, vG) * uG; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .3, .02), gg);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(.75, .16, .0) * gg;'); };
      }
      const k = new T.SkinnedMesh(g, m); k.bindMode = 'detached'; k.bind(this.skel, new T.Matrix4()); k.castShadow = k.receiveShadow = true; k.frustumCulled = false; this.g.add(k); this.sk.push([n, k]);
    }
    /* 面 */
    const H = this.head = new T.Group(); H.matrixAutoUpdate = false; this.g.add(H);
    const mk = (geo, c, x, y, z) => { const o = new T.Mesh(geo, new T.MeshStandardMaterial({ color: c, roughness: .4 })); o.position.set(x, y, z); H.add(o); return o; };
    this.eyes = [1, -1].map(s => { const e = mk(new T.SphereGeometry(1, 14, 12), '#251510', s * .029, 1.6, .0905); e.scale.set(.0095, .0135, .006); const w = mk(new T.SphereGeometry(.0028, 8, 6), '#ffffff', s * .029 + .003, 1.605, .0965); w.material.emissive.set('#ffffff'); return e; });
    this.brow = [1, -1].map(s => { const b = mk(new T.CapsuleGeometry(.0034, .02, 4, 8), B.i ? '#e9e4db' : this.look.hair, s * .031, 1.63, .0875); b.rotation.z = Math.PI / 2 - s * .16; b.rotation.y = s * .3; return b; });
    const mo = mk(new T.TorusGeometry(.02, .0033, 8, 16, 2.0), this.look.lip, 0, 1.562, .0885); mo.rotation.set(-.12, 0, -Math.PI / 2 - 1.0); mo.scale.set(1, .8, 1); this.mouth = mo; if (B.i) { mo.position.set(0, 1.557, .088); }
    if (B.i) { /* 力伯的眼鏡 */ const gm = '#33241f'; [1, -1].forEach(s => { const r = mk(new T.TorusGeometry(.0205, .0026, 8, 24), gm, s * .029, 1.6, .1); r.rotation.y = s * .15; const a = mk(new T.BoxGeometry(.0035, .004, .085), gm, s * .068, 1.604, .045); a.rotation.y = s * -.14; }); mk(new T.BoxGeometry(.018, .0035, .0035), gm, 0, 1.604, .103); }
    /* 啞鈴 */
    this.dbs = [0, 1].map(() => { const o = new T.Group(); this.g.add(o); o.visible = false; return o; }); this.load = null; this.J = {}; this.t = 1;
  }
  setLoad(kg, two) { /* kg 每個重量；two：0 沒有，1 雙手捧一個，2 左右各一 */
    const key = kg + '|' + two; if (key === this.load) return; this.load = key; this.two = two;
    this.dbs.forEach((o, i) => { o.clear(); o.visible = !!kg && i < two; if (o.visible) o.add(dumbbell(kg)); });
  }
  glow(list) { /* 名單，或者 {肌肉: 強弱 0 至 1} */
    const W = Array.isArray(list) ? null : list; if (W) list = Object.keys(W);
    for (const [n, k] of this.sk) { const a = k.geometry.attributes.aG; if (!a) continue; const p = k.geometry.attributes.position; for (let i = 0; i < p.count; i++) { let m = 0; for (const u of list) { const [c, r] = MUS[u]; const d = Math.hypot((Math.abs(p.getX(i)) - c[0]) / r[0], (p.getY(i) - c[1]) / r[1], (p.getZ(i) - c[2]) / r[2]); m = Math.max(m, W ? (1.25 - d > .15 ? clamp((1.25 - d) * 1.9) * (.3 + .5 * W[u]) : 0) : 1.25 - d); } a.array[i] = Math.max(0, m); } a.needsUpdate = true; }
  }
  put(n, pos, rot, rest, restRot) { const b = this.bone[n], m = new T.Matrix4().copy(rot); if (restRot) m.multiply(restRot.clone().transpose()); m.setPosition(0, 0, 0); m.setPosition(pos.clone().sub(rest.clone().applyMatrix4(m))); b.matrixWorld.copy(m); return m; }
  pose(p, dt = .016) {
    this.t += dt; const E = (l, r = 0) => new T.Matrix4().makeRotationFromEuler(new T.Euler(l * RAD, (p.yaw || 0) * RAD, -r * RAD, 'YXZ')), J = this.J, br = Math.sin(this.t * 1.7) * .0025;
    const hipR = V3(0, .9, -.005), hip = V3(p.x || 0, p.y, (p.z || 0) - .005), I = new T.Matrix4(), ro = p.roll || 0;
    const Mp = this.put('pelvis', hip, E(p.lean * (p.pel ?? .85), ro * .3), hipR), at = (m, x, y, z) => V3(x, y, z).applyMatrix4(m);
    const Ms = this.put('spine', at(Mp, 0, 1.0, -.005), E(p.lean * .95, ro * .7), V3(0, 1.0, -.005)), Mc = this.put('chest', at(Ms, 0, 1.17, -.005), E(p.lean + (p.ch || 0), ro), V3(0, 1.17, -.005)); Mc.setPosition(Mc.elements[12], Mc.elements[13] + br, Mc.elements[14]); this.bone.chest.matrixWorld.copy(Mc);
    const hl = p.head ?? p.lean * .3, Mn = this.put('neck', at(Mc, 0, 1.41, -.02), E((p.lean + hl) / 2, ro * .7), V3(0, 1.41, -.02)), Mh = this.put('head', at(Mn, 0, 1.5, -.005), E(hl, ro * .4), V3(0, 1.5, -.005)); this.head.matrix.copy(Mh); this.head.matrixWorldNeedsUpdate = true;
    J.nose = at(Mh, 0, 1.578, .1); J.earL = at(Mh, .076, 1.585, 0); J.earR = at(Mh, -.076, 1.585, 0); J.eyeL = at(Mh, .029, 1.6, .086); J.eyeR = at(Mh, -.029, 1.6, .086); J.mL = at(Mh, .02, 1.548, .085); J.mR = at(Mh, -.02, 1.548, .085);
    const blink = this.t % 3.7 < .12 ? .12 : 1; this.eyes.forEach(e => e.scale.y = .0135 * blink);
    const tr = new T.Matrix4().extractRotation(Mc);
    for (const [k, s] of [['L', 1], ['R', -1]]) {
      /* 腿：由髖和腳踝倒推膝的位置 */
      const H = at(Mp, s * .088, .9, -.005), f = p.ft[s > 0 ? 0 : 1], pit = (p.toe ? p.toe[s > 0 ? 0 : 1] : 0) * RAD, A = V3(f[0], f[1], f[2]);
      const rh = V3(s * .088, .9, -.005), rk = V3(s * .1, .49, .012), ra = V3(s * .106, .085, -.018), l1 = rh.distanceTo(rk), l2 = rk.distanceTo(ra), d = A.clone().sub(H); let D = d.length(); const mx = l1 + l2 - .0015; if (D > mx) { D = mx; } d.normalize(); const Ak = H.clone().addScaledVector(d, D);
      const kp = p.kp ? p.kp[s > 0 ? 0 : 1] : [s * .16, 0, 1], pole = V3(...kp); pole.addScaledVector(d, -pole.dot(d)).normalize(); const c = (l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), Kn = H.clone().addScaledVector(d, l1 * c).addScaledVector(pole, l1 * Math.sqrt(Math.max(0, 1 - c * c)));
      const u1 = Kn.clone().sub(H).normalize(), u2 = Ak.clone().sub(Kn).normalize(), r1 = basis(rk.clone().sub(rh).normalize(), V3(0, 0, 1)), r2 = basis(ra.clone().sub(rk).normalize(), V3(0, 0, 1)), pp = pole.clone().add(V3(0, 0, .0));
      this.put('th' + k, H, basis(u1, pp.clone().addScaledVector(d, -.01)), rh, r1); this.put('sh' + k, Kn, basis(u2, pp), rk, r2);
      const Mf = this.put('fo' + k, Ak, new T.Matrix4().makeRotationFromEuler(new T.Euler(pit, (p.fy ?? 9) * s * RAD, 0, 'YXZ')), ra);
      J['hip' + k] = H; J['knee' + k] = Kn; J['ank' + k] = Ak; J['heel' + k] = at(Mf, s * .106, .03, -.07); J['toe' + k] = at(Mf, s * .118, .03, .12);
      /* 臂：直接用上臂和前臂的方向，或者指定手的位置 */
      const pick = (a, b) => { const q = s > 0 ? p[a] : p[b] || p[a]; return V3(q[0] * (s > 0 || p[b] ? 1 : -1), q[1], q[2]); };
      const S0 = V3(s * this.B.S[0], this.B.S[1], this.B.S[2]), Sh = at(Mc, S0.x, S0.y, S0.z); let u, fo;
      if (p.hand) { const q = p.hand[s > 0 ? 0 : 1], a = V3(...q).sub(Sh); let D = Math.min(a.length(), LEN.ua + LEN.fa - .002); a.normalize(); const ep = V3(s * (p.ep ? p.ep[0] : 1), p.ep ? p.ep[1] : -.8, p.ep ? p.ep[2] : 0); ep.addScaledVector(a, -ep.dot(a)).normalize(); const c = (LEN.ua ** 2 + D * D - LEN.fa ** 2) / (2 * LEN.ua * D), El = Sh.clone().addScaledVector(a, LEN.ua * c).addScaledVector(ep, LEN.ua * Math.sqrt(Math.max(0, 1 - c * c))); u = El.clone().sub(Sh).normalize(); fo = Sh.clone().addScaledVector(a, D).sub(El).normalize(); }
      else { u = pick('u', 'ur').normalize(); fo = pick('f', 'fr').normalize(); if (p.tf) { u.applyMatrix4(tr); fo.applyMatrix4(tr); } }
      const rd = V3(s * AD.x, AD.y, 0), rb = basis(rd, V3(0, 0, -1)), rx = V3().setFromMatrixColumn(rb, 0), sw = rx.applyQuaternion(new T.Quaternion().setFromUnitVectors(rd, u)), hx = V3().crossVectors(fo, u).addScaledVector(sw, .12), ax = d => { const x = hx.clone().addScaledVector(d, -hx.dot(d)).normalize(); return new T.Matrix4().makeBasis(x, d.clone(), V3().crossVectors(x, d)); };
      const Ma = this.put('ua' + k, Sh, ax(u), S0, rb), re = S0.clone().addScaledVector(rd, LEN.ua), El = Sh.clone().addScaledVector(u, LEN.ua), rw = re.clone().addScaledVector(rd, LEN.fa), Wr = El.clone().addScaledVector(fo, LEN.fa);
      const g = V3(p.g[0] * s, p.g[1], p.g[2]); if (p.tf) g.applyMatrix4(tr); g.addScaledVector(fo, -g.dot(fo)).normalize();
      const gb = (d, q) => new T.Matrix4().makeBasis(V3().crossVectors(d, q).normalize(), d.clone(), q.clone()), hr = gb(rd, V3(0, 0, 1)), hc = gb(fo, g);
      /* 前臂分擔一半扭轉 */
      const qa = new T.Quaternion().setFromRotationMatrix(ax(fo).multiply(rb.clone().transpose())), qh = new T.Quaternion().setFromRotationMatrix(hc.clone().multiply(hr.clone().transpose())); if (qa.dot(qh) < 0) qh.set(-qh.x, -qh.y, -qh.z, -qh.w);
      this.put('fa' + k, El, new T.Matrix4().makeRotationFromQuaternion(qa.slerp(qh, .5)), re); const Mw = this.put('ha' + k, Wr, hc, rw, hr);
      J['sh' + k] = Sh; J['el' + k] = El; J['wr' + k] = Wr; const hd = J['ha' + k] = at(Mw, rw.x + rd.x * LEN.ha, rw.y + rd.y * LEN.ha, 0 + S0.z);
      const o = this.dbs[s > 0 ? 0 : 1]; if (this.two === 2) { o.position.copy(hd); o.quaternion.setFromUnitVectors(V3(1, 0, 0), g); }
    }
    if (this.two === 1) { const o = this.dbs[0]; o.position.copy(J.haL).add(J.haR).multiplyScalar(.5); if (p.g1) { o.position.y -= .03; o.quaternion.setFromUnitVectors(V3(1, 0, 0), V3(1, 0, 0)); } else { o.position.y -= .07; o.quaternion.setFromUnitVectors(V3(1, 0, 0), V3(0, 1, .12).normalize()); } }
    return J;
  }
}
const DBC = { 1: '#ffc62b', 2: '#2f8f88', 5: '#3a2a26' };
function dumbbell(kg) {
  const o = new T.Group(), r = { 1: .034, 2: .043, 5: .06 }[kg], w = { 1: .042, 2: .05, 5: .068 }[kg], M = (c, ro, me = 0) => new T.MeshStandardMaterial({ color: c, roughness: ro, metalness: me }), add = (g, m, x) => { const q = new T.Mesh(g, m); q.rotation.z = Math.PI / 2; q.position.x = x; q.castShadow = true; o.add(q); };
  add(new T.CylinderGeometry(.0125, .0125, .13, 14), M('#c9c4bb', .35, .6), 0);
  for (const s of [1, -1]) { add(new T.CylinderGeometry(r, r, w, 6), M(DBC[kg], .55), s * (.058 + w / 2)); add(new T.CylinderGeometry(r * .8, r, .01, 6), M(DBC[kg], .55), s * (.058 + w + .004) ); add(new T.CylinderGeometry(r * .45, r * .45, .012, 20), M('#fff3dc', .6), s * (.058 + w + .006)); }
  o.children.filter((_, i) => i % 3 === 2).forEach((q, i) => { if (i) q.rotation.z = -Math.PI / 2; });
  return o;
}
/* 舞台：一個畫布、一盞主燈、地板、椅子和牆 */
class Stage {
  constructor(cv, o = {}) {
    this.cv = cv; this.o = o; const r = this.r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: !!o.keep }); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.outputColorSpace = T.SRGBColorSpace;
    const s = this.s = new T.Scene(), c = this.c = new T.PerspectiveCamera(30, 1, .1, 60); s.add(new T.HemisphereLight('#fff6e6', o.gnd || '#c4543c', 1.75));
    const k = this.key = new T.DirectionalLight('#fff1da', 2.5); k.position.set(1.8, 4.2, 3); k.castShadow = true; k.shadow.mapSize.set(1024, 1024); Object.assign(k.shadow.camera, { left: -1.6, right: 1.6, top: 2.4, bottom: -1.2, near: .5, far: 9 }); k.shadow.radius = 5; k.shadow.bias = -.0006; k.shadow.normalBias = .02; s.add(k, k.target); k.target.position.set(0, .8, 0);
    const rim = new T.DirectionalLight('#ffd9a0', 1.6); rim.position.set(-2.5, 2.5, -2.5); s.add(rim);
    const fl = this.fl = new T.Mesh(new T.CircleGeometry(1.15, 64), new T.MeshStandardMaterial({ color: o.floor || '#b92c1b', roughness: 1 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; s.add(fl);
    const W = (w, h, d, x, y, z, m, g) => { const q = new T.Mesh(new T.BoxGeometry(w, h, d), m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; g.add(q); }, wd = new T.MeshStandardMaterial({ color: '#f0b429', roughness: .7 }), ch = this.chair = new T.Group();
    W(.46, .045, .44, 0, .43, -.4, wd, ch); W(.46, .3, .035, 0, .82, -.63, wd, ch); for (const x of [-.2, .2]) { W(.04, .97, .04, x, .485, -.63, wd, ch); W(.04, .42, .04, x, .21, -.21, wd, ch); } ch.visible = false; s.add(ch);
    const wl = this.wall = new T.Group(); W(.9, 1.9, .06, 0, .95, 0, new T.MeshStandardMaterial({ color: '#fff0d2', roughness: .95 }), wl); wl.visible = false; s.add(wl);
    this.yaw = .35; this.tyaw = .35; this.dist = 4.6; this.cy = .86;
  }
  prop(m, seated) { /* 椅子：坐的在身後，扶的在身前 */
    const ch = this.chair, rail = m && m.rail; ch.visible = !!(m && (m.chair || rail || seated)); ch.position.set(rail === 2 ? .52 : 0, 0, rail === 2 ? .64 : rail ? 1 : 0); this.wall.visible = !!(m && m.wallp); this.wall.position.set(0, 0, .585);
  }
  size(w, h, pr) { const k = w + '|' + h + '|' + pr; if (k === this.k) return; this.k = k; this.r.setPixelRatio(pr); this.r.setSize(w, h, false); this.c.aspect = w / h; this.c.updateProjectionMatrix(); }
  render(dt = .016) { this.yaw = lerp(this.yaw, this.tyaw, 1 - Math.exp(-3 * dt)); const a = this.c.aspect, d = Math.max(this.dist, this.dist * (this.wide || .62) / a); this.c.position.set(Math.sin(this.yaw) * d, this.cy + .16 * d / 4, Math.cos(this.yaw) * d); this.c.lookAt(0, this.cy, 0); this.r.render(this.s, this.c); }
}
/* 關節 → 鏡頭模型用的三十三個點 */
const LMAP = ['nose', 'eyeL', 'eyeL', 'eyeL', 'eyeR', 'eyeR', 'eyeR', 'earL', 'earR', 'mL', 'mR', 'shL', 'shR', 'elL', 'elR', 'wrL', 'wrR', 'haL', 'haR', 'haL', 'haR', 'haL', 'haR', 'hipL', 'hipR', 'kneeL', 'kneeR', 'ankL', 'ankR', 'heelL', 'heelR', 'toeL', 'toeR'];
function toLM(J, yaw = 0) { const c = J.hipL.clone().add(J.hipR).multiplyScalar(.5), q = new T.Matrix4().makeRotationY(yaw); return LMAP.map(k => { const v = J[k].clone().sub(c).applyMatrix4(q); return { x: v.x, y: -v.y, z: -v.z, visibility: .95 }; }); }

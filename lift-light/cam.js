/* 鏡頭：讀取全身骨架。影像只在瀏覽器內處理，不會上傳或儲存 */
const BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32]], DOTS = [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];
const Cam = {
  src: null, vw: 1280, vh: 720, live: false, pose: null, lm: null, W: null, gone: 9, seen: false, whole: false, ts: 0, last: -1, list: [], id: '', sim: null,
  async load(on) {
    if (this.pose) return; const U = ['mp/pose_landmarker_lite.task', 'mp/vision_wasm_internal.wasm'], Z = [5777746, 9423986], got = [0, 0];
    const [pb] = await Promise.all(U.map(async (u, i) => { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); const rd = r.body.getReader(), out = []; for (;;) { const { done, value } = await rd.read(); if (done) break; out.push(value); got[i] += value.length; on(Math.min(.95, (got[0] + got[1]) / (Z[0] + Z[1]))); } const b = new Uint8Array(got[i]); let n = 0; for (const c of out) { b.set(c, n); n += c.length; } return b; }));
    const M = await import('./mp/vision_bundle.mjs'), base = new URL('mp/', document.baseURI).href, fs = { wasmLoaderPath: base + 'vision_wasm_internal.js', wasmBinaryPath: base + 'vision_wasm_internal.wasm' };
    const go = d => M.PoseLandmarker.createFromOptions(fs, { baseOptions: { modelAssetBuffer: pb.slice(), delegate: d }, runningMode: 'VIDEO', numPoses: 1, minPoseDetectionConfidence: .5, minTrackingConfidence: .5 });
    try { this.pose = await go(window.CPU ? 'CPU' : 'GPU'); } catch { this.pose = await go('CPU'); } on(1);
  },
  async start(id) {
    this.stop(); const v = document.createElement('video'); v.playsInline = v.muted = true; const size = { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } };
    v.srcObject = await navigator.mediaDevices.getUserMedia({ audio: false, video: id ? { deviceId: { exact: id }, ...size } : { facingMode: 'user', ...size } }); await v.play(); this.src = v; this.vw = v.videoWidth; this.vh = v.videoHeight; this.live = true; this.id = v.srcObject.getVideoTracks()[0].getSettings().deviceId || '';
    try { this.list = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput'); } catch { this.list = []; }
  },
  stop() { if (this.src && this.src.srcObject) this.src.srcObject.getTracks().forEach(t => t.stop()); this.src = null; this.live = false; this.lm = this.W = null; this.gone = 9; },
  tick(now, dt) {
    this.gone += dt;
    if (this.sim) { this.sim.step(dt); this.vw = this.sim.w; this.vh = this.sim.h; this.src = this.sim.cv; this.live = true; if (!this.sim.detect) { this.take(this.sim.lm, this.sim.wl); } else if (this.pose) { this.ts = Math.max(this.ts + 1, now); const r = this.pose.detectForVideo(this.sim.cv, this.ts); this.take(r.landmarks[0], r.worldLandmarks[0]); } }
    else { const v = this.src; if (this.live && v.readyState > 1 && v.currentTime !== this.last && this.pose) { this.last = v.currentTime; this.vw = v.videoWidth; this.vh = v.videoHeight; this.ts = Math.max(this.ts + 1, now); try { const r = this.pose.detectForVideo(v, this.ts); this.take(r.landmarks[0], r.worldLandmarks[0]); } catch (e) { console.warn(e); } } }
    const l = this.lm; this.seen = this.gone < .5 && !!l && l[11].v > .4 && l[12].v > .4;
    this.whole = this.seen && [0, 15, 16, 27, 28].every(i => l[i].v > .45 && l[i].y > -.01 && l[i].y < 1.0 && l[i].x > 0 && l[i].x < 1);
    if (this.seen) this.F = feat(this.W, l, this.unit(dt));
  },
  /* 畫面上的長度單位：站直時肩膀到腳踝的高度（坐着就由軀幹推算），慢慢跟隨遠近 */
  unit(dt) { const l = this.lm, y = i => (l[i].y + l[i + 1].y) / 2, e = Math.max(l[27].v > .4 ? Math.max(l[27].y, l[28].y) - y(11) : 0, (y(23) - y(11)) / .385); if (this.gone0) { this.H = e; this.gone0 = 0; } return this.H = Math.max(e, (this.H || e) * (1 - dt * .004)); },
  take(l, w) { if (!l || !w) return; const snap = this.gone > .6 || !this.lm; this.gone = 0; if (snap) { this.gone0 = 1; this.lm = l.map(p => ({ x: 1 - p.x, y: p.y, v: p.visibility ?? 1 })); this.W = w.map(p => ({ x: p.x, y: -p.y, z: -p.z })); return; }
    const A = this.vw / this.vh; l.forEach((p, i) => { const q = this.lm[i], x = 1 - p.x, d = Math.hypot((x - q.x) * A, p.y - q.y), a = clamp(.3 + d * 14, .3, .95); q.x += (x - q.x) * a; q.y += (p.y - q.y) * a; q.v += ((p.visibility ?? 1) - q.v) * .5; const o = this.W[i], e = Math.hypot(w[i].x - o.x, -w[i].y - o.y), b = clamp(.3 + e * 5, .3, .9); o.x += (w[i].x - o.x) * b; o.y += (-w[i].y - o.y) * b; o.z += (-w[i].z - o.z) * b * .7; }); }
};
/* 由骨架計出角度和高度比例。全部是比例或角度，所以高矮、遠近都一樣 */
function feat(W, L, U) {
  const s = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }), d = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z, n = a => Math.hypot(a.x, a.y, a.z) || 1e-6, m = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 }), ang = (a, b, c) => { const u = s(a, b), v = s(c, b); return Math.acos(clamp(d(u, v) / n(u) / n(v), -1, 1)) / RAD; };
  const F = { th: [], kn: [], el: [], uaV: [], foV: [], wrH: [] };
  for (const i of [0, 1]) { const S = W[11 + i], E = W[13 + i], H = W[15 + i], h = W[23 + i], k = W[25 + i], a = W[27 + i]; F.th[i] = (h.y - k.y) / n(s(h, k)); F.kn[i] = ang(h, k, a); F.el[i] = ang(S, E, H); F.uaV[i] = (E.y - S.y) / n(s(E, S)); F.foV[i] = (H.y - E.y) / n(s(H, E)); F.wrH[i] = (H.y - S.y) / (n(s(E, S)) + n(s(H, E))); }
  const sh = m(W[11], W[12]), hp = m(W[23], W[24]), ak = m(W[27], W[28]), t = s(sh, hp), TL = n(t); let ax = { x: W[23].x - W[24].x + W[11].x - W[12].x, y: 0, z: W[23].z - W[24].z + W[11].z - W[12].z }; const al = n(ax); ax = { x: ax.x / al, y: 0, z: ax.z / al }; const fw = { x: -ax.z, y: 0, z: ax.x };
  F.tv = t.y / TL; F.leanS = Math.atan2(d(t, fw), Math.max(.01, t.y)) / RAD; F.lean = Math.max(0, F.leanS); F.roll = Math.atan2(d(t, ax), Math.max(.01, t.y)) / RAD;
  const leg = [0, 1].map(i => n(s(W[23 + i], W[25 + i])) + n(s(W[25 + i], W[27 + i]))), lg = (leg[0] + leg[1]) / 2; F.kneeGap = Math.abs(d(s(W[25], W[26]), ax)) / Math.max(.14, Math.abs(d(s(W[27], W[28]), ax))); F.hipH = (hp.y - Math.min(W[27].y, W[28].y)) / lg; 
  /* 2D 讀數（畫面上的高低）比深度準確得多，所以上下移動的動作都用它 */
  const Y = i => (L[i].y + L[i + 1].y) / 2; F.hip2 = (Math.max(L[27].y, L[28].y) - Y(23)) / U; F.foot = [(L[28].y - L[27].y) / U, (L[27].y - L[28].y) / U]; F.tors = (Y(23) - Y(11)) / U; F.rise = (.3 - Y(11)) / U; F.down = -(Y(11) + Y(23)) / 2 / U + .5 / U; F.fore = (Y(13) - Y(15)) / U; /* 彎舉：手腕高過手肘多少，或者手肘屈了多少，取較清楚的一個；啞鈴遮住手腕時仍然讀得到 */ F.curl = [0, 1].map(i => Math.max(((L[13 + i].y - L[15 + i].y) / U + .19) / .35, (150 - F.el[i]) / 105)); F.kneeUp = (L[26].y - L[25].y) / U; F.elb = (Y(11) - Y(13)) / U; F.gap = n(s(W[15], W[16])) / Math.max(.2, n(s(W[11], W[12]))); F.body = Math.min(ang(W[11], W[23], W[27]), ang(W[12], W[24], W[28])); return F;
}
/* 舉手選擇：手腕高過耳朵 */
const handUp = i => Cam.seen && Cam.lm[15 + i].v > .3 && Cam.lm[15 + i].y < Cam.lm[7 + i].y - .01;
/* 畫影像和骨架。bad＝要改善的關節；zoom 把人放大置中 */
const view = { x: .5, y: .5, k: 1 };
function drawCam(c, o = {}) {
  const g = c.getContext('2d'), w = c.width, h = c.height; g.fillStyle = '#2b1b17'; g.fillRect(0, 0, w, h); if (!Cam.live || !Cam.src) return; const A = Cam.vw / Cam.vh;
  /* 自動取景：只裁走左右，直向畫面也看得清 */
  let k0 = Math.max(w / A, h), tx = .5; if (w / h < A && Cam.seen) tx = (Cam.lm[11].x + Cam.lm[12].x + Cam.lm[23].x + Cam.lm[24].x) / 4; view.x += (tx - view.x) * .06;
  const dw = k0 * A, dh = k0, ox = clamp(w / 2 - view.x * dw, w - dw, 0), oy = (h - dh) / 2; g.save(); g.translate(ox + dw, oy); g.scale(-1, 1); g.drawImage(Cam.src, 0, 0, dw, dh); g.restore(); if (o.dim) { g.fillStyle = `rgba(43,27,23,${o.dim})`; g.fillRect(0, 0, w, h); }
  if (!Cam.seen || o.bare) return; const l = Cam.lm, X = i => ox + l[i].x * dw, Y = i => oy + l[i].y * dh, u = Math.max(5, Math.hypot(X(11) - X(12), Y(11) - Y(12), (Y(23) - Y(11)) * .55) * .085), bad = o.bad || [], pu = .5 + .5 * Math.sin(performance.now() / 110), line = (a, b, col, wd) => { g.strokeStyle = col; g.lineWidth = wd; g.beginPath(); g.moveTo(X(a), Y(a)); g.lineTo(X(b), Y(b)); g.stroke(); };
  g.lineCap = 'round'; const ok = BONES.filter(([a, b]) => l[a].v > .35 && l[b].v > .35); for (const [a, b] of ok) line(a, b, 'rgba(43,27,23,.55)', u * 1.9);
  for (const [a, b] of ok) { const e = bad.includes(a) && bad.includes(b); line(a, b, e ? '#ffc62b' : o.good ? '#6ff2dc' : '#fff6e6', e ? u * 1.5 : u); }
  for (const i of DOTS) if (l[i].v > .35) { const e = bad.includes(i); g.beginPath(); g.arc(X(i), Y(i), e ? u * (1.7 + pu * .7) : u * .95, 0, 7); g.fillStyle = e ? '#ffc62b' : '#fff6e6'; g.fill(); g.lineWidth = u * .4; g.strokeStyle = e ? '#dc3d22' : '#2f8f88'; g.stroke(); }
}
/* 模擬學員：沒有鏡頭時示範用，也用來測試計數和姿勢檢查 */
class Sim {
  constructor(body, w = 960, h = 720) { this.w = w; this.h = h; this.cv = document.createElement('canvas'); this.st = new Stage(this.cv, { floor: '#c9b48e', gnd: '#b7a27c', keep: 1 }); this.st.r.setClearColor('#dccba8', 1); this.st.size(w, h, 1); this.b = new Human(body); this.st.s.add(this.b.g); this.st.dist = 4.5; this.st.wide = .9; this.t = 0; this.s = 0; this.side = 0; this.cur = null; this.up = -1; this.rate = 1; this.rom = 1; this.fault = null; this.n = 0; this.noise = 0; }
  set(m, o = {}) { this.cur = m; this.o = o; this.t = 0; this.n = 0; this.s = 0; this.side = 0; this.fault = null; this.b.setLoad(o.kg || 0, o.two || 0); this.st.prop(m, o.seated); this.st.tyaw = m.wallp || (o.yaw ?? (m.ang ? .55 : .12)); if (m.wallp) this.st.tyaw = 1.2; }
  step(dt) {
    const m = this.cur, S = this.st; let p;
    if (m && this.go) { this.t += dt * this.rate; const T0 = m.tempo || 3; if (m.kind === 'hold') this.s = Math.min(1, this.s + dt); else { const c = this.t / T0; if (c >= 1) { this.t -= T0; this.n++; if (m.kind === 'alt' || m.alt) this.side ^= 1; this.pick && this.pick(this); } const q = clamp(this.t / T0), a = q < .38 ? ease(q / .38) : q < .46 ? 1 : q < .92 ? 1 - ease((q - .46) / .46) : 0; this.s = a * (this.fault === 'shallow' ? .55 : this.rom); } }
    else this.s = Math.max(0, this.s - dt);
    p = poseOf(m || MV.march, m ? this.s : 0, 0, this.side, this.o && this.o.seated, !(this.o && this.o.kg)); p = { ...p, g1: m && m.g1 }; if (this.fault && this.fault.x) this.fault.x(p, this.s);
    if (this.up >= 0) { p.hand = undefined; p.tf = 0; const u = [.3, 1, .05], f = [-.05, 1, 0]; if (this.up === 0) { p.ur = [-.13, -1, .02]; p.fr = [-.06, -1, .1]; p.u = u; p.f = f; } else { p.ur = [-.3, 1, .05]; p.fr = [.05, 1, 0]; p.u = HANG.u; p.f = HANG.f; } }
    const J = this.b.pose(p, dt); if (!(this.blind || this.skip || Q.get('nr')) || this.detect) S.render(dt); else { S.yaw = S.tyaw; const a = S.c.aspect, d = Math.max(S.dist, S.dist * S.wide / a); S.c.position.set(Math.sin(S.yaw) * d, S.cy + .16 * d / 4, Math.cos(S.yaw) * d); S.c.lookAt(0, S.cy, 0); S.c.updateMatrixWorld(); }
    const q = V3(), N = () => (Math.random() - .5) * this.noise; this.lm = LMAP.map(k => { q.copy(J[k]).project(S.c); return { x: q.x / 2 + .5, y: .5 - q.y / 2, visibility: .95 }; }); this.wl = toLM(J, -S.yaw); if (this.noise) this.wl.forEach(v => { v.x += N(); v.y += N(); v.z += N() * 2; });
  }
}

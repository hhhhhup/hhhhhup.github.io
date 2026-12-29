/* 鏡頭：讀取全身骨架、面部和人像輪廓。所有影像只在瀏覽器內處理，不會上傳 */
/* P 是「玩家」：全部座標已經左右反轉（像照鏡子），x、y 都是 0 至 1，y 由上而下。索引 0＝畫面左邊的手，1＝右邊的手 */
const newP = () => ({
  x: new Float32Array(33).fill(.5), y: new Float32Array(33).fill(.5), v: new Float32Array(33),
  seen: false, gone: 9, asp: 16 / 9, sw: .3, cx: .5, sy: .4, torso: .45, base: null,
  move: 0, duck: 0, up: [false, false], both: false, high: false, hand: [{ x: .3, y: .8, v: 0 }, { x: .7, y: .8, v: 0 }],
  ax: .5, ay: .4, gap: 1, clap: false, tear: false, jump: false, run: 0, spin: 0, turns: 0, energy: 0, ears: false, elbow: false, palm: false, pose: '',
  face: { seen: false, gone: 9, x: .5, y: .3, w: .15, open: 0, isOpen: false, blow: false, yaw: 0, pitch: 0, shut: false, blink: false, smile: 0, nod: false, shake: false },
  GS: { gap: [], cd: {}, nod: {}, shk: {}, t: 0 }, cl: -1, fu: 0, climb: false, flap: false, shot: [0, 0]
});
/* P 是「現在要讀的那個人」。一個人玩時永遠是 P1；兩個人玩時，P1＝站在左邊的人，P2＝右邊的人（或者電腦崩崩） */
let P = newP(); const P1 = P, P2 = newP(), asP = (p, f) => { const o = P; P = p; try { return f(); } finally { P = o; } };
const EDGES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];

const Cam = {
  src: null, vw: 16, vh: 9, pose: null, face: null, want: { pose: true, mask: false, face: false }, ts: 0, lastVT: -1, n: 0, live: false,
  inp: document.createElement('canvas'), fc: document.createElement('canvas'), crop: null, dead: 0, mask: null, maskTex: null, tex: null, list: [], id: '',

  /* 下載模型，回報真實進度 */
  async load(onProg) {
    if (window.CAM_SIM) { onProg(1); return; }
    const files = ['mp/pose_landmarker_lite.task', 'mp/face_landmarker.task', 'mp/vision_wasm_internal.wasm'], size = [5777746, 3758596, 9423986], got = [0, 0, 0], all = size.reduce((a, b) => a + b);
    const grab = async (u, i) => {
      const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status);
      const rd = r.body.getReader(), out = new Uint8Array(size[i]); let n = 0;
      for (;;) { const { done, value } = await rd.read(); if (done) break; if (n + value.length <= size[i]) out.set(value, n); n += value.length; got[i] = Math.min(n, size[i]); onProg(got.reduce((a, b) => a + b) / all * .96); }
      return out;
    };
    const [pb, fb] = await Promise.all(files.map(grab));
    const V = await import('./mp/vision_bundle.mjs'), base = new URL('mp/', document.baseURI).href;
    const fs = { wasmLoaderPath: base + 'vision_wasm_internal.js', wasmBinaryPath: base + 'vision_wasm_internal.wasm' };
    const make = async (C, buf, o, d = 'GPU') => {
      const go = delegate => C.createFromOptions(fs, { baseOptions: { modelAssetBuffer: buf.slice(), delegate }, runningMode: 'VIDEO', ...o });
      try { return await go(d); } catch { return go('CPU'); }
    };
    const poseBy = d => make(V.PoseLandmarker, pb, { numPoses: 1, outputSegmentationMasks: true, minPoseDetectionConfidence: .5, minTrackingConfidence: .5 }, d);
    this.pose = await poseBy('GPU');
    /* 有些顯示卡交不出人像輪廓，就改用處理器計算 */
    this.toCPU = async () => { this.toCPU = null; const p = await poseBy('CPU'), old = this.pose; this.pose = p; old.close(); };
    this.face = await make(V.FaceLandmarker, fb, { numFaces: 1, outputFaceBlendshapes: true });
    onProg(1);
  },

  async start(id) {
    if (window.CAM_SIM) { this.src = window.CAM_SIM.canvas; this.vw = this.src.width; this.vh = this.src.height; this.tex = new T.CanvasTexture(this.src); this.after(); return; }
    const old = this.src && this.src.srcObject; if (old) old.getTracks().forEach(t => t.stop());
    const v = this.src || Object.assign(document.createElement('video'), { playsInline: true, muted: true });
    const size = { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } };
    v.srcObject = await navigator.mediaDevices.getUserMedia({ audio: false, video: id ? { deviceId: { exact: id }, ...size } : { facingMode: 'user', ...size } });
    await v.play(); this.src = v; this.vw = v.videoWidth; this.vh = v.videoHeight;
    if (this.tex) this.tex.dispose(); this.tex = new T.VideoTexture(v); this.after();
    this.id = v.srcObject.getVideoTracks()[0].getSettings().deviceId || '';
    try { this.list = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput'); } catch { this.list = []; }
  },
  after() { this.tex.colorSpace = T.NoColorSpace; this.tex.minFilter = this.tex.magFilter = T.LinearFilter; this.tex.generateMipmaps = false; this.live = true; vidU.tV.value = this.tex; },

  /* 每格：有新影像才計算 */
  tick(now) {
    if (!this.live) return;
    if (window.CAM_SIM) { window.CAM_SIM.step(now, this); this.tex.needsUpdate = true; return; }
    const v = this.src; if (v.readyState < 2 || v.currentTime === this.lastVT) return;
    this.lastVT = v.currentTime; this.n++;
    if (v.videoWidth && v.videoWidth !== this.vw) { this.vw = v.videoWidth; this.vh = v.videoHeight; }
    P.asp = this.vw / this.vh; this.ts = Math.max(this.ts + 1, now);
    const both = this.want.face && this.want.pose;
    if (this.want.face) try { const q = this.cropFace(v); this.onFace(this.face.detectForVideo(this.fc, this.ts), q); } catch (e) { console.warn(e); }
    if (this.want.pose && (!both || this.n % 2)) {
      const c = this.inp, k = 400 / Math.max(this.vw, this.vh); c.width = Math.round(this.vw * k); c.height = Math.round(this.vh * k);
      c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
      try { this.pose.detectForVideo(c, this.ts, r => { this.onPoses(r.landmarks); if (this.want.mask) this.onMask(r.segmentationMasks && r.segmentationMasks[0]); }); } catch (e) { console.warn(e); }
    }
  },

  /* 站遠了面部會很小，所以先按骨架剪出頭部再放大給面部模型看；剪裁框不會每格都動，追蹤才穩定 */
  cropFace(v) {
    const a = P.asp, on = P.gone < .5, s = on ? clamp(P.sw * 1.9, .2, 1) : 1, cx = on ? 1 - P.x[0] : .5, cy = on ? P.y[0] : .5; let q = this.crop;
    if (!q || Math.abs(cx - q.cx) * a > q.s * .13 || Math.abs(cy - q.cy) > q.s * .13 || Math.abs(s - q.s) > q.s * .25) q = this.crop = { cx, cy, s };
    const c = this.fc, n = 320; c.width = c.height = n; const h = this.vh, x = (q.cx * a - q.s / 2) * h, y = (q.cy - q.s / 2) * h; c.getContext('2d').drawImage(v, x, y, q.s * h, q.s * h, 0, 0, n, n);
    return { x: q.cx - q.s / 2 / a, y: q.cy - q.s / 2, s: q.s };
  },
  /* 兩個人玩：第一次見到按左右分，之後跟着最近的人走，交換位置也不會認錯 */
  onPoses(L) {
    if (!this.two) { let l = L[0]; if (L.length > 1 && P1.gone < 1) l = [...L].sort((a, b) => Math.abs(1 - (a[11].x + a[12].x) / 2 - P1.cx) - Math.abs(1 - (b[11].x + b[12].x) / 2 - P1.cx))[0]; asP(P1, () => this.onPose(l)); return; }
    let q = L.map(l => ({ l, x: 1 - (l[11].x + l[12].x) / 2, w: Math.abs(l[11].x - l[12].x) })); q = q.filter((a, i) => !q.some((b, j) => j < i && Math.abs(a.x - b.x) < Math.max(.05, Math.min(a.w, b.w) * .5))).slice(0, 2).sort((a, b) => a.x - b.x); let a = null, b = null; const k1 = P1.gone < 1.2, k2 = P2.gone < 1.2 && !P2.bot, d = (p, r) => Math.abs(p.cx - r.x);
    if (q.length === 2) { [a, b] = q; if (k1 && k2 && d(P1, q[1]) + d(P2, q[0]) < d(P1, q[0]) + d(P2, q[1])) [b, a] = q; }
    else if (q.length) { const r = q[0]; if (k1 && k2 ? d(P1, r) <= d(P2, r) : k1 ? d(P1, r) < .22 : k2 ? d(P2, r) >= .22 : r.x < .6) a = r; else b = r; }
    asP(P1, () => this.onPose(a && a.l)); asP(P2, () => this.onPose(b && b.l));
  },
  async setTwo(v) { v = !!v; if (this.two === v) return; this.two = v; P2.gone = 9; P2.hit = false; try { if (this.pose && this.pose.setOptions) await this.pose.setOptions({ numPoses: v ? 2 : 1 }); } catch (e) { console.warn(e); } },
  onPose(l) {
    P.hit = !!l; if (!l) return;
    const snap = P.gone > .6;
    for (let i = 0; i < 33; i++) {
      const x = 1 - l[i].x, y = l[i].y, d = Math.hypot(x - P.x[i], y - P.y[i]), a = snap ? 1 : clamp(.38 + d * 9, .38, .92);
      P.x[i] = lerp(P.x[i], x, a); P.y[i] = lerp(P.y[i], y, a); P.v[i] = lerp(P.v[i], l[i].visibility ?? 1, .5);
    }
  },
  onMask(m, w, h) {
    if (!m) return; const f = m.getAsFloat32Array ? m.getAsFloat32Array() : m; w = w || m.width; h = h || m.height;
    if (!this.mask || this.mask.length !== w * h) {
      this.mask = new Uint8Array(w * h); if (this.maskTex) this.maskTex.dispose();
      this.maskTex = new T.DataTexture(this.mask, w, h, T.RedFormat); this.maskTex.minFilter = this.maskTex.magFilter = T.LinearFilter; vidU.tM.value = this.maskTex; vidU.uMs.value.set(w, h);
    }
    const o = this.mask; let mx = 0; for (let i = 0; i < o.length; i++) { o[i] = o[i] * .35 + f[i] * 165.7; if (f[i] > mx) mx = f[i]; }
    this.dead = mx < .2 && P.gone < .3 ? this.dead + 1 : 0; if (this.dead > 5 && this.toCPU) this.toCPU();
    this.maskTex.needsUpdate = true;
  },
  onFace(r, q) {
    const l = r && r.faceLandmarks && r.faceLandmarks[0], F = P.face; F.hit = !!l; if (!l) return;
    const D = (i, j) => Math.hypot(l[i].x - l[j].x, l[i].y - l[j].y), b = {};
    ((r.faceBlendshapes && r.faceBlendshapes[0] && r.faceBlendshapes[0].categories) || []).forEach(c => b[c.categoryName] = c.score);
    const wide = D(234, 454), tall = D(10, 152);
    this.setFace(1 - (q.x + (l[13].x + l[14].x) / 2 * q.s / P.asp), q.y + (l[13].y + l[14].y) / 2 * q.s, wide * q.s, D(13, 14) / tall, b.mouthPucker || 0, b.mouthFunnel || 0, D(61, 291) / wide,
      ((1 - l[1].x) * 2 - (1 - l[234].x) - (1 - l[454].x)) / Math.max(.02, Math.abs(l[234].x - l[454].x)),
      (l[1].y - (l[234].y + l[454].y) / 2) / tall, Math.min(b.eyeBlinkLeft || 0, b.eyeBlinkRight || 0), ((b.mouthSmileLeft || 0) + (b.mouthSmileRight || 0)) / 2);
  },
  setFace(x, y, w, open, pucker, funnel, mouthW, yaw, pitch = 0, blink = 0, smile = 0) {
    const F = P.face; F.hit = true; F.pitch = lerp(F.pitch, pitch, .5); F.smile = lerp(F.smile, smile, .4);
    if (!F.shut && blink > .5) { F.shut = true; F.blinkQ = 1; } else if (F.shut && blink < .3) F.shut = false; F.x = lerp(F.x, x, .6); F.y = lerp(F.y, y, .6); F.w = lerp(F.w, w, .4); F.open = lerp(F.open, open, .6); F.yaw = lerp(F.yaw, yaw, .5);
    F.isOpen = F.open > (F.isOpen ? .07 : .1);
    /* 平時的嘴巴大小因人而異，所以記住放鬆時的數值再比較 */
    if (F.mw === undefined) { F.mw = mouthW; F.pk = pucker; }
    const idle = !F.isOpen && pucker < F.pk + .2 && mouthW > F.mw * .92; if (idle) { F.mw = lerp(F.mw, mouthW, .03); F.pk = lerp(F.pk, pucker, .03); }
    F.blow = pucker > Math.max(.45, F.pk + .3) || funnel > .35 || (mouthW < F.mw * .82 && Math.abs(F.yaw) < .35) || F.isOpen;
  }
};

/* 由骨架計出遊戲用的動作 */
P.update = dt => {
  P.gone = P.hit ? 0 : P.gone + dt; P.seen = P.gone < .5 && P.v[11] > .4 && P.v[12] > .4;
  const F = P.face; F.gone = F.hit ? 0 : F.gone + dt; F.seen = F.gone < .5;
  const { x, y, v } = P, a = P.asp;
  P.sw = damp(P.sw, clamp(Math.hypot((x[12] - x[11]) * a, y[12] - y[11]), .06, .8), 3, dt);
  P.cx = (x[11] + x[12]) / 2; P.sy = (y[11] + y[12]) / 2; const hy = (y[23] + y[24]) / 2;
  P.torso = damp(P.torso, v[23] > .4 ? clamp(hy - P.sy, P.sw * .9, P.sw * 2) : P.sw * 1.45, 4, dt);
  if (!P.base) P.setBase();
  const B = P.base, m = (P.cx - B.cx) * a / P.sw, d = (P.sy - B.sy) / P.sw;
  P.move = damp(P.move, clamp(m, -1.15, 1.15), 12, dt); P.duck = damp(P.duck, clamp((d - .2) / .4), 12, dt);
  if (P.seen && Math.abs(m) < .3 && Math.abs(d) < .2) { B.cx = damp(B.cx, P.cx, .12, dt); B.sy = damp(B.sy, P.sy, .2, dt); }
  for (const i of [0, 1]) {
    const w = 15 + i, k = 19 + i, e = 13 + i, s = 11 + i, VH = P.hand[i];
    VH.x = lerp(x[w], x[k], .8); VH.y = lerp(y[w], y[k], .8); VH.v = v[w];
    const on = P.up[i]; P.up[i] = P.seen && ((v[w] > .2 && y[w] < y[s] - P.sw * (on ? .15 : .4)) || y[e] < y[s] - P.sw * .15);
  }
  P.both = P.up[0] && P.up[1];
  P.high = P.both && y[15] < y[0] - P.sw * .35 && y[16] < y[0] - P.sw * .35;
  P.gestures(dt); P.extra(dt);
};
/* 較複雜的動作：全部以肩膀闊度為單位，所以高矮遠近都一樣 */
const swing = (o, v, th, now) => { /* 來回擺動偵測：1.8 秒內改變方向三次 */
  o.m = o.m === undefined ? v : lerp(o.m, v, .02); const s = v - o.m > th ? 1 : v - o.m < -th ? -1 : 0; o.q = (o.q || []).filter(t => now - t < 1.8);
  if (s && s !== o.s) { o.s = s; o.q.push(now); } if (o.q.length >= 3) { o.q = []; return true; } return false;
};
P.gestures = dt => {
  const GS = P.GS, { x, y, v } = P, a = P.asp, S = P.sw, F = P.face, d2 = Math.max(dt, .008), T0 = GS.t += dt, cd = (k, s) => { if (GS.cd[k] > T0) return false; GS.cd[k] = T0 + s; return true; };
  const D = (ax, ay, bx, by) => Math.hypot((ax - bx) * a, ay - by) / S;
  P.ax = damp(P.ax, P.cx, 2.2, dt); P.ay = damp(P.ay, P.duck > .3 ? P.base.sy : P.sy, 2.2, dt);
  /* 手的速度 */
  P.hand.forEach((h, i) => { if (h.px === undefined) { h.px = h.x; h.py = h.y; h.vx = h.vy = 0; } h.vx = lerp(h.vx, clamp((h.x - h.px) * a / S / d2, -14, 14), .45); h.vy = lerp(h.vy, clamp((h.py - h.y) / S / d2, -14, 14), .45); h.px = h.x; h.py = h.y; h.sp = Math.hypot(h.vx, h.vy); });
  const [L, Rr] = P.hand, sv = GS.sy === undefined ? 0 : (GS.sy - P.sy) / S / d2; GS.sy = P.sy; GS.sv = lerp(GS.sv || 0, clamp(sv, -9, 9), .5);
  P.gap = lerp(P.gap, D(L.x, L.y, Rr.x, Rr.y), .6); GS.gap.push([T0, P.gap]); while (GS.gap[0][0] < T0 - .5) GS.gap.shift();
  let mx = 0, mn = 9; for (const g of GS.gap) { mx = Math.max(mx, g[1]); mn = Math.min(mn, g[1]); }
  P.clap = P.seen && P.gap < .5 && mx > .85 && cd('clap', .32); P.tear = P.seen && P.gap > 1.35 && mn < .7 && cd('tear', .6);
  /* 跳：肩膀和腰一起快速升高 */
  const hv = v[23] > .5 && v[24] > .5, hy = (y[23] + y[24]) / 2, up = (P.base.sy - P.sy) / S; if (hv) { GS.hy = GS.hy === undefined ? hy : Math.abs(up) < .15 ? damp(GS.hy, hy, 1.5, dt) : GS.hy; }
  P.jump = P.seen && up > .17 && GS.sv > .7 && (!hv || (GS.hy - hy) / S > .1) && cd('jump', .5);
  /* 原地跑：身體上下＋兩手輪流擺 */
  P.run = damp(P.run, clamp((Math.abs(GS.sv) * .8 + Math.abs(L.vy - Rr.vy) * .22) / 1.7), 3, dt);
  P.energy = damp(P.energy, clamp((L.sp + Rr.sp) / 9 + Math.abs(GS.sv) * .1), 5, dt);
  /* 轉手臂 */
  let w = 0; for (const i of [0, 1]) { const dx = (x[15 + i] - x[11 + i]) * a / S, dy = (y[11 + i] - y[15 + i]) / S, h = P.hand[i], an = Math.atan2(dy, dx); if (h.an !== undefined && Math.hypot(dx, dy) > .55) { let q = an - h.an; if (q > Math.PI) q -= TAU; if (q < -Math.PI) q += TAU; h.om = lerp(h.om || 0, clamp(q / d2 / TAU, -4, 4), .25); } else h.om = (h.om || 0) * .9; h.an = an; w = Math.max(w, Math.abs(h.om)); }
  P.spin = damp(P.spin, w > .25 ? w : 0, 4, dt); P.turns += P.spin * dt;
  /* 掩耳、手肘掩口、手掌掩口 */
  P.ears = P.seen && D(L.x, L.y, x[7], y[7]) < .62 && D(Rr.x, Rr.y, x[8], y[8]) < .62;
  const mxx = (x[9] + x[10]) / 2, myy = (y[9] + y[10]) / 2, far = i => { const ex = x[13 + i], ey = y[13 + i], wx = x[15 + i], wy = y[15 + i], ux = (wx - ex) * a, uy = wy - ey, t = clamp(((mxx - ex) * a * ux + (myy - ey) * uy) / (ux * ux + uy * uy + 1e-6), 0, .75); return Math.min(D(mxx, myy, ex + ux * t / a, ey + uy * t), D(mxx, myy, ex, ey) * .85); };
  P.elbow = P.seen && [0, 1].some(i => y[13 + i] < y[11 + i] + S * .35 && far(i) < .5 && D(P.hand[i].x, P.hand[i].y, mxx, myy) > .38); P.palm = P.seen && !P.elbow && P.hand.some(h => D(h.x, h.y, mxx, myy) < .5);
  /* 姿勢：O 頭頂圍圈、W 秀肌肉（方框）、T 平舉、Y 斜上、A 斜下（三角） */
  const an = i => { const s = i ? 1 : -1, f = (p, q) => Math.atan2(y[p] - y[q], (x[q] - x[p]) * a * s) * 180 / Math.PI; return [f(11 + i, 13 + i), f(13 + i, 15 + i)]; }, A = an(0), Q = an(1), all = (u, U, l, M) => [A, Q].every(k => k[0] > u && k[0] < U && k[1] > l && k[1] < M);
  P.pose = !P.seen ? '' : P.gap < .95 && P.high ? 'O' : all(-42, 48, 52, 150) ? 'W' : all(-24, 24, -28, 30) ? 'T' : all(22, 85, 22, 88) ? 'Y' : all(-70, -20, -72, -14) ? 'A' : '';
  F.nod = F.seen && swing(GS.nod, F.pitch, .022, T0); F.shake = F.seen && swing(GS.shk, F.yaw, .11, T0); if (F.nod) GS.shk.q = []; if (F.shake) GS.nod.q = []; F.blink = !!F.blinkQ; F.blinkQ = 0;
};
/* 攀爬：左右手輪流一高一低，每換一次手算一下 */
const Keys = {}; addEventListener('keydown', e => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (!e.repeat) Keys['+' + k] = 1; Keys[k] = true; }); addEventListener('keyup', e => { Keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = false; }); addEventListener('blur', () => { for (const k in Keys) Keys[k] = false; });
P.extra = dt => {
  const a = P.asp, S = P.sw, hy = i => (P.sy - P.hand[i].y) / S, d = hy(0) - hy(1), s = d > .55 ? 0 : d < -.55 ? 1 : P.cl; P.climb = P.seen && s !== P.cl && P.cl >= 0; if (P.seen) P.cl = s;
  const lo = hy(0) < -.1 && hy(1) < -.1, hi = hy(0) > .25 && hy(1) > .25; P.flap = false; if (hi) P.fu = 1; else if (lo && P.fu) { P.fu = 0; P.flap = P.seen; }
  P.still = damp(P.still ?? 0, clamp(P.energy * 1.5 + Math.abs(P.GS.sv || 0) * .16 + P.run * .35), 7, dt);
  for (const i of [0, 1]) { const h = P.hand[i]; h.rx = (h.x - P.cx) * a / S; h.ry = (P.sy - h.y) / S; }
  P.wide = clamp((P.gap - .6) / 2);
  const K = Keys; if (P === P2) { keys2(dt); return; } let any = 0; const on = (k, f) => { if (K[k]) { any = 1; f(); } }, hit = (k, f) => { if (K['+' + k]) { K['+' + k] = 0; any = 1; f(); } };
  on('ArrowLeft', () => P.move = damp(P.move, -1, 20, dt)); on('ArrowRight', () => P.move = damp(P.move, 1, 20, dt)); on('ArrowDown', () => P.duck = 1); hit('ArrowUp', () => { P.jump = true; }); on('q', () => P.up[0] = true); on('e', () => P.up[1] = true); on('w', () => { P.up = [true, true]; P.both = P.high = true; });
  on(' ', () => { P.run = 1; P.spin = 1; P.turns += dt; K.kt = (K.kt || 0) + dt; if (K.kt > .32) { K.kt = 0; P.climb = P.flap = P.clap = P.tear = true; } }); if (any) P.seen = true;
};
/* 第二個人的鍵盤（沒有鏡頭時試玩）：J L 左右、I 跳、K 蹲、U O 舉手、H 做動作 */
const keys2 = dt => { const K = Keys; let any = 0; const on = (k, f) => { if (K[k]) { any = 1; f(); } }; on('j', () => P.move = damp(P.move, -1, 20, dt)); on('l', () => P.move = damp(P.move, 1, 20, dt)); on('k', () => P.duck = 1); on('u', () => P.up[0] = true); on('o', () => P.up[1] = true); if (K.u && K.o) P.both = P.high = true; if (K['+i']) { K['+i'] = 0; any = 1; P.jump = true; } on('h', () => { P.run = 1; P.spin = 1; P.k2 = (P.k2 || 0) + dt; if (P.k2 > .32) { P.k2 = 0; P.climb = P.flap = P.clap = P.tear = true; } }); if (any) { P.seen = true; P.gone = 0; } };
P.setBase = () => { P.base = { cx: P.cx, sy: P.sy }; };

/* 影像鋪滿畫面時的縮放 */
Cam.fit = () => { const A = W / VH, a = Cam.vw / Cam.vh; return A > a ? [1, A / a] : [a / A, 1]; };
/* 鏡頭座標 → 畫面像素 */
Cam.px = (x, y) => { const [kx, ky] = Cam.fit(); return [((x - .5) * kx + .5) * W, ((y - .5) * ky + .5) * VH]; };
/* 鏡頭座標 → 3D 世界（指定深度 z；鏡頭必須正對） */
Cam.world = (x, y, z = 0) => { const [px, py] = Cam.px(x, y), h = Math.tan(cam.fov * Math.PI / 360) * (cam.position.z - z); return [cam.position.x + (px / W * 2 - 1) * h * cam.aspect, cam.position.y - (py / VH * 2 - 1) * h]; };
/* 影像上一段長度（以影像高度為 1）→ 3D 世界長度 */
Cam.len = (l, z = 0) => l * Cam.fit()[1] * 2 * Math.tan(cam.fov * Math.PI / 360) * (cam.position.z - z);

/* 影像平面：可以鋪滿背景，也可以剪走背景只留下人，加上貼紙白邊 */
const vidU = { tV: { value: null }, tM: { value: null }, uK: { value: new T.Vector2(1, 1) }, uMs: { value: new T.Vector2(400, 225) }, uCut: { value: 0 }, uZ: { value: .999 }, uPx: { value: new T.Vector2() }, uFlip: { value: 0 }, uFat: { value: new T.Vector2(1, 1) }, uC: { value: new T.Vector2(.5, .4) }, uBlur: { value: 0 }, uDim: { value: 1 } };
const vid = (() => {
  const m = new T.ShaderMaterial({
    uniforms: vidU, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 q; uniform float uZ; void main() { q = uv; gl_Position = vec4(position.xy, uZ, 1.); }',
    fragmentShader: `varying vec2 q; uniform sampler2D tV, tM; uniform vec2 uK, uMs, uPx, uFat, uC; uniform float uCut, uFlip, uBlur, uDim;
    vec2 at(vec2 s) { if (uFlip > .5) s.y = 1. - s.y; float g = exp(-pow((s.y - uC.y) * 3.2, 2.)); s.x = (s.x - uC.x) / mix(1., uFat.x, g) + uC.x; s.y = (s.y - uC.y) / uFat.y + uC.y; return vec2(1. - ((s.x - .5) / uK.x + .5), ((1. - s.y) - .5) / uK.y + .5); }
    float mk(vec2 s) { vec2 p = at(s), h = .7 / uMs; return .25 * (texture2D(tM, p + h).r + texture2D(tM, p - h).r + texture2D(tM, p + vec2(h.x, -h.y)).r + texture2D(tM, p + vec2(-h.x, h.y)).r); }
    void main() {
      vec2 p = at(q); vec3 c = texture2D(tV, vec2(p.x, 1. - p.y)).rgb; if (uBlur > .001) { for (int i = 0; i < 10; i++) { float t = float(i) * .628; c += texture2D(tV, vec2(p.x, 1. - p.y) + vec2(cos(t) * .56, sin(t)) * uBlur * (mod(float(i), 2.) < .5 ? 1. : .5)).rgb; } c /= 11.; } c *= uDim;
      if (uCut < .5) { float g = smoothstep(.35, .95, length((q - .5) * vec2(1.25, 1.1))); gl_FragColor = vec4(mix(c * vec3(1.03, 1., .98), vec3(.36, .16, .08), g * .6), 1.); return; }
      float a = mk(q), o = a; for (int i = 0; i < 12; i++) { float t = float(i) * .5236; o = max(o, mk(q + vec2(cos(t), sin(t)) * uPx)); }
      float ia = smoothstep(.45, .7, a), oa = smoothstep(.4, .62, o); if (oa < .01) discard;
      c = mix(vec3(dot(c, vec3(.3, .59, .11))), c, 1.15) * vec3(1.05, 1., .98) + .02;
      c = mix(c, vec3(1., .72, .66), (1. - smoothstep(.62, .95, a)) * .5);
      gl_FragColor = vec4(mix(vec3(1., .965, .92), c, ia), oa);
    }`
  });
  const o = new T.Mesh(new T.PlaneGeometry(2, 2), m); o.frustumCulled = false; o.visible = false; sceneRun.add(o); return o;
})();
/* 把玩家的真臉貼在卡通主角身上（只在本機即時顯示） */
const faceU = { tV: vidU.tV, uF: { value: new T.Vector4(.5, .3, .1, 1.78) } };
const faceMat = new T.ShaderMaterial({ uniforms: faceU, transparent: true, depthWrite: false,
  vertexShader: 'varying vec2 q; void main() { q = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: 'varying vec2 q; uniform sampler2D tV; uniform vec4 uF; void main() { float l = length(q); if (l > 1.) discard; vec3 c = texture2D(tV, vec2(uF.x - q.x * uF.z / uF.w, 1. - uF.y + q.y * uF.z)).rgb * vec3(1.06, 1., .97); gl_FragColor = vec4(c, 1. - smoothstep(.8, 1., l)); }' });
const faceStep = () => { const ey = (P.y[7] + P.y[8]) / 2; faceU.uF.value.set(1 - (P.x[0] * .6 + (P.x[7] + P.x[8]) / 2 * .4), ey * .75 + P.y[0] * .25, clamp(P.sw * .47, .03, .4), P.asp); };
/* mode：0 不顯示，1 整個畫面做背景，2 只留下人，放在深度 z */
function showVid(mode, z = -1) {
  vid.visible = !!mode && Cam.live && !(mode === 2 && !Cam.maskTex); if (!vid.visible) return;
  const [a, b] = Cam.fit(); vidU.uK.value.set(a, b); vidU.uCut.value = mode === 2 ? 1 : 0; vidU.uPx.value.set(VH * .009 / W, .009);
  vid.renderOrder = mode === 2 ? 1 : -10; vid.material.transparent = mode === 2; vid.material.depthTest = mode === 2; vidU.uZ.value = mode === 2 ? new T.Vector3(0, 0, z).project(cam).z : .999;
}

/* 右下角小畫面：讓小朋友知道自己有沒有入鏡 */
function drawMini(c) {
  if (!Cam.live) return; const g = c.getContext('2d'), w = c.width, h = c.height, k = Math.max(w / Cam.vw, h / Cam.vh), dw = Cam.vw * k, dh = Cam.vh * k, ox = (w - dw) / 2, oy = (h - dh) / 2;
  g.save(); g.translate(w, 0); g.scale(-1, 1); g.drawImage(Cam.src, ox, oy, dw, dh); g.restore();
  const all = this_two() ? [P1, P2] : [P]; if (!all.some(p => p.seen)) { g.fillStyle = '#3a1d12aa'; g.fillRect(0, 0, w, h); return; }
  all.forEach((p, i) => { if (p.seen && !p.bot) asP(p, () => bones(g, w, ox, oy, dw, dh, i ? '#5ab8ff' : '#ffd23e')); });
}
const this_two = () => !!Cam.two;
function bones(g, w, ox, oy, dw, dh, col) {
  const X = i => ox + P.x[i] * dw, Y = i => oy + P.y[i] * dh; g.lineCap = 'round'; g.lineWidth = w * .02; g.strokeStyle = col;
  for (const [a, b] of EDGES) if (P.v[a] > .4 && P.v[b] > .4) { g.beginPath(); g.moveTo(X(a), Y(a)); g.lineTo(X(b), Y(b)); g.stroke(); }
  g.fillStyle = '#ff5a36'; for (const i of [15, 16]) if (P.v[i] > .3) { g.beginPath(); g.arc(X(i), Y(i), w * .03, 0, TAU); g.fill(); }
}

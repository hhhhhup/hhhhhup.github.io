/* 鏡頭：讀取全身骨架，換算成遊戲動作。影像只在瀏覽器內處理，不會上傳或儲存 */
/* 全部座標已左右反轉（像照鏡子）。索引 0＝畫面左邊的手，1＝右邊的手。長度以肩寬 sw 為單位，所以高矮遠近都一樣 */
const P = {
  x: new Float32Array(33).fill(.5), y: new Float32Array(33).fill(.5), v: new Float32Array(33), hit: false, seen: false, gone: 9, asp: 16 / 9,
  sw: .2, cx: .5, sy: .4, base: null, move: 0, duck: 0, tilt: 0, spread: false, up: [false, false], both: false, wasBoth: false, hop: 0,
  run: 0, steps: 0, climb: 0, spin: 0, flap: 0, hand: [{ x: -1, y: 1, v: 0 }, { x: 1, y: 1, v: 0 }], e: 0, side: -1, ang: [0, 0], pv: null
};
const EDGES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];
const Keys = {}; addEventListener('keydown', e => { Keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = true; }); addEventListener('keyup', e => { Keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = false; }); addEventListener('blur', () => { for (const k in Keys) Keys[k] = false; });

const Cam = {
  v: null, vw: 16, vh: 9, model: null, live: false, ts: 0, last: -1, inp: document.createElement('canvas'), list: [], id: '',
  async load() {
    const b = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/', V = await import(b + 'vision_bundle.mjs'), fs = await V.FilesetResolver.forVisionTasks(b + 'wasm');
    const go = delegate => V.PoseLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task', delegate }, runningMode: 'VIDEO', numPoses: 1 });
    try { this.model = await go('GPU'); } catch { this.model = await go('CPU'); }
  },
  async start(id) {
    if (this.v && this.v.srcObject) this.v.srcObject.getTracks().forEach(t => t.stop());
    const v = this.v || Object.assign(document.createElement('video'), { playsInline: true, muted: true }), size = { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } };
    v.srcObject = await navigator.mediaDevices.getUserMedia({ audio: false, video: id ? { deviceId: { exact: id }, ...size } : { facingMode: 'user', ...size } });
    await v.play(); this.v = v; this.live = true; this.id = v.srcObject.getVideoTracks()[0].getSettings().deviceId || '';
    try { this.list = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput'); } catch { this.list = []; }
  },
  tick(now) {
    const v = this.v; if (!this.live || v.readyState < 2 || v.currentTime === this.last) return; this.last = v.currentTime;
    this.vw = v.videoWidth; this.vh = v.videoHeight; P.asp = this.vw / this.vh; this.ts = Math.max(this.ts + 1, now);
    const c = this.inp, k = 480 / Math.max(this.vw, this.vh); c.width = Math.round(this.vw * k); c.height = Math.round(this.vh * k); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
    try { const r = this.model.detectForVideo(c, this.ts); this.on(r && r.landmarks && r.landmarks[0], now); } catch (e) { console.warn(e); }
  },
  on(l, now) {
    P.hit = !!l; if (!l) return; const snap = P.gone > .6;
    for (let i = 0; i < 33; i++) { const x = 1 - l[i].x, y = l[i].y, d = Math.hypot(x - P.x[i], y - P.y[i]), a = snap ? 1 : clamp(.42 + d * 9, .42, .94); P.x[i] = lerp(P.x[i], x, a); P.y[i] = lerp(P.y[i], y, a); P.v[i] = lerp(P.v[i], l[i].visibility ?? 1, .5); }
    P.motion(now);
  }
};
/* 每有一格新影像：由關節的上下擺動計出「跑得多快」和「拍翼多大力」 */
P.motion = now => {
  const q = P.pv, sw = P.sw, y = P.y, cur = { t: now, s: (y[11] + y[12]) / 2, a: y[15], b: y[16], k: y[25] - y[26], kv: Math.min(P.v[25], P.v[26]) }; P.pv = cur; if (!q || P.gone > .4) return;
  const dt = clamp((now - q.t) / 1000, .008, .2), f = v => Math.abs(v) / sw / dt;
  const bob = f(cur.s - q.s), arms = f((cur.a - q.a) - (cur.b - q.b)), knee = cur.kv > .5 ? f(cur.k - q.k) : 0, e = Math.max(0, bob * .62 + arms * .13 + knee * .32 - .22);
  P.mo = lerp(P.mo || 0, bob * .6 + arms * .12 + knee * .25, 1 - Math.exp(-dt * 9)); P.e = lerp(P.e, clamp(e, 0, 2.2), 1 - Math.exp(-dt * 3.2)); P.ref = clamp(P.ref === undefined ? .6 : P.e > P.ref ? lerp(P.ref, P.e, dt * .5) : P.ref - dt * .012, .55, 1.15); P.flapE = lerp(P.flapE || 0, clamp(f((cur.a - q.a) + (cur.b - q.b)) * .14 - .1, 0, 2), 1 - Math.exp(-dt * 4));
};
P.setBase = () => { P.base = { cx: P.cx, sy: P.sy }; };
P.update = dt => {
  P.gone = P.hit ? 0 : P.gone + dt; P.seen = P.gone < .5 && P.v[11] > .4 && P.v[12] > .4; const { x, y, v } = P, a = P.asp;
  P.sw = damp(P.sw, clamp(Math.hypot((x[12] - x[11]) * a, y[12] - y[11]), .05, .8), 3, dt); P.cx = (x[11] + x[12]) / 2; P.sy = (y[11] + y[12]) / 2; if (!P.base) P.setBase();
  const B = P.base, m = (P.cx - B.cx) * a / P.sw, d = (P.sy - B.sy) / P.sw; let mv = clamp(m * .95, -1.15, 1.15), dk = clamp((d - .28) / .45), ru = P.seen ? P.e / (P.ref || .6) : 0;
  if (P.seen && Math.abs(m) < .35 && Math.abs(d) < .25) { B.cx = damp(B.cx, P.cx, .15, dt); B.sy = damp(B.sy, P.sy, .35, dt); }
  if (Keys.ArrowLeft || Keys.a) mv = -1; if (Keys.ArrowRight || Keys.d) mv = 1; if (Keys.ArrowDown || Keys.s) dk = 1; if (Keys[' ']) ru = 1;
  P.move = damp(P.move, mv, 10, dt); P.duck = damp(P.duck, dk, 13, dt); P.run = damp(P.run, clamp(ru, 0, 1.25), 6, dt);
  const rel = i => ({ x: (x[i] - P.cx) * a / P.sw, y: (y[i] - P.sy) / P.sw });
  for (const i of [0, 1]) {
    const w = 15 + i, H = P.hand[i], r = rel(w), on = P.up[i]; H.x = r.x; H.y = r.y; H.v = v[w];
    P.up[i] = (P.seen && v[w] > .2 && r.y < (on ? -.15 : -.45)) || !!(Keys.ArrowUp || Keys.w) || !!(i ? Keys.e : Keys.q);
    /* 轉手：手繞着肩膀轉的角速度，兩隻手取較快的一隻 */
    const ex = r.x - (i ? .5 : -.5), an = Math.atan2(r.y, ex); let da = ((an - P.ang[i] + Math.PI * 3) % TAU) - Math.PI; P.ang[i] = an; H.w = damp(H.w || 0, P.seen && Math.hypot(ex, r.y) > .55 && Math.abs(da) < 1.4 ? da / Math.max(dt, .001) : 0, 3.5, dt);
  }
  P.spin = Math.max(Math.abs(P.hand[0].w || 0), Math.abs(P.hand[1].w || 0)) / TAU; if (Keys[' ']) P.spin = 1.1;
  { const q = Math.hypot(P.hand[0].x - P.hand[1].x, P.hand[0].y - P.hand[1].y), ok = P.seen && P.hand[0].v > .3 && P.hand[1].v > .3; if (q > .95) P.apart = 1; P.clapT = Math.max(0, (P.clapT || 0) - dt); if ((ok && q < .62 && P.apart) || Keys.c) { P.apart = 0; if (!P.clapT) { P.claps = (P.claps || 0) + 1; P.clapT = .22; } } }
  if (Keys.f) P.mo = 1; else if (!Cam.live) P.mo = damp(P.mo || 0, P.run, 9, dt);
  P.both = P.up[0] && P.up[1]; P.hop = Math.max(0, P.hop - dt); if ((P.both && !P.wasBoth) || (d < -.34 && P.seen && !P.inAir)) P.hop = .25; P.wasBoth = P.both; P.inAir = d < -.2;
  P.spread = P.seen && P.hand[1].x - P.hand[0].x > 2; const t = Math.atan2(y[16] - y[15], (x[16] - x[15]) * a) * 57.3; let tl = P.spread ? clamp((Math.abs(t) < 4 ? 0 : t - Math.sign(t) * 4) / 30, -1, 1) : 0; if (Keys.ArrowLeft) tl = -1; if (Keys.ArrowRight) tl = 1; P.tilt = damp(P.tilt, tl, 9, dt); if (tl) P.spread = true;
  /* 攀爬：左右手輪流一高一低，每換一次手就是爬一下 */
  const df = P.hand[0].y - P.hand[1].y, s = df > .62 ? 1 : df < -.62 ? 0 : P.side; if (s !== P.side) { if (P.side >= 0 && P.seen) P.climb++; P.side = s; } if (Keys[' '] && (P.kc = (P.kc || 0) + dt) > .42) { P.kc = 0; P.climb++; P.side = 1 - Math.max(0, P.side); }
  P.flap = damp(P.flap, Math.max(P.seen ? P.flapE || 0 : 0, Keys.ArrowUp ? 1 : 0), 6, dt);
};
/* 右下角的小鏡子：知道自己有沒有入鏡 */
function drawMini(c) {
  if (!Cam.live) return; const g = c.getContext('2d'), w = c.width, h = c.height, k = Math.max(w / Cam.vw, h / Cam.vh), dw = Cam.vw * k, dh = Cam.vh * k, ox = (w - dw) / 2, oy = (h - dh) / 2;
  g.save(); g.translate(w, 0); g.scale(-1, 1); g.drawImage(Cam.v, ox, oy, dw, dh); g.restore(); if (!P.seen) { g.fillStyle = '#16324faa'; g.fillRect(0, 0, w, h); return; }
  const X = i => ox + P.x[i] * dw, Y = i => oy + P.y[i] * dh; g.lineCap = 'round'; g.lineWidth = w * .022; g.strokeStyle = '#ffd23e';
  for (const [a, b] of EDGES) if (P.v[a] > .4 && P.v[b] > .4) { g.beginPath(); g.moveTo(X(a), Y(a)); g.lineTo(X(b), Y(b)); g.stroke(); }
  g.fillStyle = '#ff6b4a'; for (const i of [15, 16]) if (P.v[i] > .3) { g.beginPath(); g.arc(X(i), Y(i), w * .032, 0, TAU); g.fill(); }
}

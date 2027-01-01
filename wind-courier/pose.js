/* pose.js：玩家動作。鏡頭或鍵盤都轉成同一組數值 P。影像只在這部電腦上處理，不會上載。 */
const P = { l: 0, r: 0, spread: 1, bank: 0, lift: 0, tuck: false, flap: 0, jump: false, seen: true, cam: false, pts: null, tilt: 0, kl: 0, kr: 0, legs: false };
const Keys = {};
addEventListener('keydown', e => { if (/^(Arrow|Space| )/.test(e.key) || e.code === 'Space') e.preventDefault(); if (!e.repeat && e.code === 'Space') { P.flap = 1; P.jump = true; Keys.fl = .35; } Keys[e.code] = 1; });
addEventListener('keyup', e => { Keys[e.code] = 0; });
const Drag = { on: false, x: 0, y: 0, b: 0, l: 0 };
addEventListener('pointerdown', e => { if (e.target.closest('button')) return; Drag.on = true; Drag.x = e.clientX; Drag.y = e.clientY; P.jump = true; });
addEventListener('pointermove', e => { if (Drag.on) { Drag.b = clamp((e.clientX - Drag.x) / 160, -1, 1); Drag.l = clamp((Drag.y - e.clientY) / 140, -1, 1); } });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { Drag.on = false; Drag.b = Drag.l = 0; });

function poseKeys(dt) {
  const k = (a, b) => (Keys[a] || Keys[b]) ? 1 : 0, e = 1 - Math.exp(-dt * 7);
  const b = clamp(k('ArrowRight', 'KeyD') - k('ArrowLeft', 'KeyA') + Drag.b, -1, 1), up = clamp(k('ArrowUp', 'KeyW') + Math.max(0, Drag.l), 0, 1), dn = (k('ArrowDown', 'KeyS') || Drag.l < -.6) ? 1 : 0;
  Keys.fl = Math.max(0, (Keys.fl || 0) - dt); const w = Keys.fl > 0 ? -Math.sin(Keys.fl / .35 * Math.PI) * .7 : 0;
  let L = up * .55 + b * .5 + w, R = up * .55 - b * .5 + w, S = 1; if (dn) { L = R = -.92; S = .2; }
  P.l += (L - P.l) * e; P.r += (R - P.r) * e; P.spread += (S - P.spread) * e; P.bank += (b - P.bank) * e; P.lift += ((dn ? 0 : up) - P.lift) * e; P.tuck = !!dn; P.seen = true;
}

const Cam = {
  v: null, det: null, last: -1, hist: [], miss: 0,
  async start(v) {
    this.v = v;
    const s = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' }, audio: false });
    v.srcObject = s; await v.play(); await this.load(); P.cam = true;
  },
  async load() {
    const m = await import('./mp/vision_bundle.mjs'), base = new URL('mp/', document.baseURI).href;
    const files = { wasmLoaderPath: base + 'vision_wasm_internal.js', wasmBinaryPath: base + 'vision_wasm_internal.wasm' };
    const rs = await fetch('mp/pose_landmarker_lite.task'); if (!rs.ok) throw new Error('model ' + rs.status); const buf = new Uint8Array(await rs.arrayBuffer());
    const mk = d => m.PoseLandmarker.createFromOptions(files, { baseOptions: { modelAssetBuffer: buf.slice(), delegate: d }, runningMode: 'VIDEO', numPoses: 1 });
    try { this.det = await mk('GPU'); } catch (e) { this.det = await mk('CPU'); }
  },
  tick(dt, now) {
    const v = this.v; if (!this.det || !v || v.readyState < 2) return;
    if (v.currentTime !== this.last) {
      this.last = v.currentTime; let r; try { r = this.det.detectForVideo(v, now); } catch (e) { return; }
      const q = r.landmarks && r.landmarks[0]; if (q && q[11].visibility > .5 && q[12].visibility > .5) { this.miss = 0; this.read(q, v.videoWidth / v.videoHeight, now / 1000); } else this.miss += .05;
    }
    P.seen = this.miss < .8; if (!P.seen) { P.kl = P.kr = 0; P.legs = false; }
    if (!P.seen) { const e = 1 - Math.exp(-dt * 3); P.bank -= P.bank * e; P.lift -= P.lift * e; P.tuck = false; P.l -= P.l * e; P.r -= P.r * e; P.spread += (1 - P.spread) * e; }
  },
  read(q, asp, t) {
    const pt = i => [(1 - q[i].x) * asp, q[i].y], A = pt(11), B = pt(12), a = pt(15), b = pt(16), hp = [(q[23].x + q[24].x) / 2, (q[23].y + q[24].y) / 2], mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
    const sw = Math.hypot(A[0] - B[0], A[1] - B[1]), torso = q[23].visibility > .4 ? Math.hypot((1 - hp[0]) * asp - mid[0], hp[1] - mid[1]) : sw * 1.5, arm = Math.max(sw * 1.35, torso * .98, .05);
    // 手腕看不到（出了畫面）就保持上一刻
    const hL = q[15].visibility > .3 ? clamp((A[1] - a[1]) / arm, -1.1, 1.1) : P.l, hR = q[16].visibility > .3 ? clamp((B[1] - b[1]) / arm, -1.1, 1.1) : P.r;
    const sp = clamp((Math.abs(a[0] - A[0]) + Math.abs(b[0] - B[0])) / 2 / arm, 0, 1);
    const raw = (hL + hR) / 2, body = (A[1] - B[1]) / Math.max(sw, .02); // 身體側傾也算
    const k = .45; P.l = lerp(P.l, hL, k); P.r = lerp(P.r, hR, k); P.spread = lerp(P.spread, sp, k);
    const bk = (hL - hR) / 2 - body * .5, dz = x => Math.sign(x) * Math.max(0, Math.abs(x) - .07) * 1.5;
    P.bank = lerp(P.bank, clamp(dz(bk), -1, 1), .4); P.tuck = P.spread < .5 && P.l < -.5 && P.r < -.5;
    P.lift = lerp(P.lift, P.tuck ? 0 : clamp((raw - .12) * 2.3, 0, 1), .35);
    this.hist.push([t, raw, hp[1], torso]); while (this.hist.length && t - this.hist[0][0] > .45) this.hist.shift();
    const hi = Math.max(...this.hist.map(h => h[1])); if (P.spread > .6 && hi - raw > .62 && raw < .15 && t - (this.fl || 0) > .5) { P.flap = clamp((hi - raw), .6, 1.2); this.fl = t; }
    const low = Math.max(...this.hist.map(h => h[2])); if (low - hp[1] > .13 * torso && t - (this.jt || 0) > .7) { P.jump = true; this.jt = t; }
    // 提腳：比較左右膝頭和腳踝的高度（屈膝向前或向後都算）
    const vk = Math.min(q[25].visibility, q[26].visibility), va = Math.min(q[27].visibility, q[28].visibility), inn = i => q[i].y < 1.02; P.legs = vk > .5 && inn(25) && inn(26);
    let d = P.legs ? (q[26].y - q[25].y) / torso / .2 : 0; if (P.legs && va > .5 && inn(27) && inn(28)) { const e = (q[28].y - q[27].y) / torso / .3; if (Math.abs(e) > Math.abs(d)) d = e; } P.kl = lerp(P.kl, clamp(d, 0, 1.6), .4); P.kr = lerp(P.kr, clamp(-d, 0, 1.6), .4);
    P.pts = q;
  }
};

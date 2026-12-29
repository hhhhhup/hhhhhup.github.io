/* Light-Year Voyage: engine. Toy materials, shape tools, particles and sound come from the Micron Voyage series. */
let R = null;
const T = THREE, TAU = Math.PI * 2;
const $ = q => document.querySelector(q);
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const KEY = 'light-year-1', save = { mute: false, lang: 'en', stars: {}, best: {}, seen: 0 };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { }
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { } };

/* 世界會向遠處彎下去，像站在一個小小的地球上 */
const U = { uB: { value: new T.Vector2(0, 0) }, uTime: { value: 0 }, uRim: { value: new T.Color(0x9fb8ff) } };
const BEND = `{ float d_ = max(0., -mvPosition.z); mvPosition.x += uB.x * d_ * d_; mvPosition.y += uB.y * d_ * d_; }`;
T.ShaderChunk.common += '\nuniform vec2 uB;\n';
T.ShaderChunk.project_vertex = `vec4 mvPosition = vec4(transformed, 1.);
#ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelMatrix * mvPosition;
${BEND}
mvPosition = viewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`;
const bend = d => d <= 0 ? [0, 0] : [U.uB.value.x * d * d, U.uB.value.y * d * d];

/* 軟糖材質：頂點上色＋邊緣透光。邊緣光顏色跟着場景轉 */
function gum(o = {}) {
  const m = new T.MeshPhongMaterial({ vertexColors: true, color: o.color ?? 0xffffff, shininess: o.shine ?? 46, specular: o.spec ?? 0x4a4a4a, emissive: o.emissive ?? 0, side: o.side ?? T.FrontSide, transparent: o.opacity !== undefined, opacity: o.opacity ?? 1, depthWrite: o.depthWrite ?? true });
  const rim = o.rim === undefined ? U.uRim : { value: new T.Color(o.rim) }, pw = { value: o.rimP ?? 2.6 };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uB: U.uB, uRim: rim, uRimP: pw });
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uRim; uniform float uRimP;')
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
      { float fr = pow(1. - clamp(abs(dot(normalize(vViewPosition), normal)), 0., 1.), uRimP);
        gl_FragColor.rgb += uRim * fr * .55; ${o.opacity !== undefined ? 'gl_FragColor.a = mix(gl_FragColor.a, 1., fr);' : ''} }`);
  };
  m.customProgramCacheKey = () => 'gum' + (o.opacity !== undefined ? 1 : 0); return m;
}
function flat(o) { const m = new T.MeshBasicMaterial(o); m.onBeforeCompile = sh => Object.assign(sh.uniforms, { uB: U.uB }); return m; }
let renderer;
try { renderer = new T.WebGLRenderer({ canvas: $('#view'), antialias: false, powerPreference: 'high-performance' }); } catch (e) { $('#nogl').hidden = false; throw e; }
let dpr = 1;
const cam = new T.PerspectiveCamera(50, 1, .1, 600), sceneHub = new T.Scene(), sceneRun = new T.Scene();
let W = 1, H = 1;
let dprK = 1;
function resize() { W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 1.75, Math.sqrt(3.6e6 / (W * H))) * dprK; renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); cam.aspect = W / H; document.body.classList.toggle('tall', W < H * .95); FX.size(Math.max(2, Math.round(W * dpr)), Math.max(2, Math.round(H * dpr))); }
const lights = (sc, sky, ground, key) => { const h = new T.HemisphereLight(sky, ground, 2.2), d = new T.DirectionalLight(key, 2.3); d.position.set(-4, 8, 7); sc.add(h, d); return { h, d }; };
const runLight = lights(sceneRun, 0xe4ecff, 0x5a4a78, 0xfff4e0); lights(sceneHub, 0xe4ecff, 0x5a4a78, 0xfff4e0);
sceneRun.fog = new T.Fog(0x0b0a24, 60, 170);

/* ===== 造型：全部用數學形狀砌成 ===== */
/* 表面網（surface nets）：將「距離函數」變成圓滑嘅軟糖形狀 */
function blob(f, min, max, n, col) {
  const sz = max.map((v, i) => v - min[i]), h = Math.max(...sz) / n;
  const [X, Y, Z] = sz.map(v => Math.ceil(v / h) + 2), F = new Float32Array(X * Y * Z);
  const id = (x, y, z) => x + X * (y + Y * z);
  for (let z = 0; z < Z; z++) for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++)
    F[id(x, y, z)] = f(min[0] + (x - .5) * h, min[1] + (y - .5) * h, min[2] + (z - .5) * h);
  const cell = new Int32Array(X * Y * Z).fill(-1), P = [], N = [], C = [], I = [], c = new T.Color();
  const E = [[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
  for (let z = 0; z < Z - 1; z++) for (let y = 0; y < Y - 1; y++) for (let x = 0; x < X - 1; x++) {
    const v = []; let m = 0;
    for (let k = 0; k < 8; k++) { v[k] = F[id(x + (k & 1), y + (k >> 1 & 1), z + (k >> 2))]; if (v[k] < 0) m |= 1 << k; }
    if (!m || m === 255) continue;
    let px = 0, py = 0, pz = 0, cnt = 0;
    for (const [a, b] of E) if ((v[a] < 0) !== (v[b] < 0)) {
      const t = v[a] / (v[a] - v[b]);
      px += lerp(a & 1, b & 1, t); py += lerp(a >> 1 & 1, b >> 1 & 1, t); pz += lerp(a >> 2, b >> 2, t); cnt++;
    }
    px = min[0] + (x - .5 + px / cnt) * h; py = min[1] + (y - .5 + py / cnt) * h; pz = min[2] + (z - .5 + pz / cnt) * h;
    const e = h * .5, nx = f(px + e, py, pz) - f(px - e, py, pz), ny = f(px, py + e, pz) - f(px, py - e, pz), nz = f(px, py, pz + e) - f(px, py, pz - e), l = Math.hypot(nx, ny, nz) || 1;
    cell[id(x, y, z)] = P.length / 3; P.push(px, py, pz); N.push(nx / l, ny / l, nz / l);
    c.set(typeof col === 'function' ? col(px, py, pz) : col); C.push(c.r, c.g, c.b);
  }
  const quad = (a, b, d, e, flip) => { if (a < 0 || b < 0 || d < 0 || e < 0) return; flip ? I.push(a, d, b, a, e, d) : I.push(a, b, d, a, d, e); };
  for (let z = 1; z < Z - 1; z++) for (let y = 1; y < Y - 1; y++) for (let x = 1; x < X - 1; x++) {
    const a = F[id(x, y, z)] < 0;
    if (a !== F[id(x + 1, y, z)] < 0) quad(cell[id(x, y - 1, z - 1)], cell[id(x, y, z - 1)], cell[id(x, y, z)], cell[id(x, y - 1, z)], !a);
    if (a !== F[id(x, y + 1, z)] < 0) quad(cell[id(x - 1, y, z - 1)], cell[id(x - 1, y, z)], cell[id(x, y, z)], cell[id(x, y, z - 1)], !a);
    if (a !== F[id(x, y, z + 1)] < 0) quad(cell[id(x - 1, y - 1, z)], cell[id(x, y - 1, z)], cell[id(x, y, z)], cell[id(x - 1, y, z)], !a);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I);
  return g;
}
const sdS = (x, y, z, a, b, c, r) => Math.hypot(x - a, y - b, z - c) - r;
const sdE = (x, y, z, a, b, c, rx, ry, rz) => { const p = (x - a) / rx, q = (y - b) / ry, s = (z - c) / rz, k = Math.hypot(p, q, s); return (k - 1) * Math.min(rx, ry, rz); };
const sdC = (x, y, z, a, b, ra, rb) => {
  const ax = b[0] - a[0], ay = b[1] - a[1], az = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
  const t = clamp((px * ax + py * ay + pz * az) / (ax * ax + ay * ay + az * az));
  return Math.hypot(px - ax * t, py - ay * t, pz - az * t) - lerp(ra, rb, t);
};
const smin = (a, b, k) => { const h = clamp(.5 + .5 * (b - a) / k); return lerp(b, a, h) - k * h * (1 - h); };
/* 將多件幾何合成一件，每件有自己顏色 */
function merge(parts) {
  const P = [], N = [], C = [], I = [], M = new T.Matrix4(), NM = new T.Matrix3(), v = new T.Vector3(), c = new T.Color();
  for (const p of parts.flat(9)) {
    const g = p.g, base = P.length / 3, s = p.s ?? 1, sc = Array.isArray(s) ? s : [s, s, s];
    M.compose(new T.Vector3(...(p.p || [0, 0, 0])), new T.Quaternion().setFromEuler(new T.Euler(...(p.r || [0, 0, 0]))), new T.Vector3(...sc));
    NM.getNormalMatrix(M); c.set(p.c ?? 0xffffff);
    const a = g.attributes.position, n = g.attributes.normal, gc = g.attributes.color;
    for (let i = 0; i < a.count; i++) {
      v.fromBufferAttribute(a, i).applyMatrix4(M); P.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).applyMatrix3(NM).normalize(); N.push(v.x, v.y, v.z);
      gc && p.c === undefined ? C.push(gc.getX(i), gc.getY(i), gc.getZ(i)) : C.push(c.r, c.g, c.b);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) I.push(base + g.index.getX(i));
    else for (let i = 0; i < a.count; i++) I.push(base + i);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I);
  return g;
}
const ball = (d = 18) => new T.SphereGeometry(1, d, Math.round(d * .7));
const B = ball(), BS = ball(10);
const tube = (pts, r, seg = 40, closed = false) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), closed), seg, r, 10, closed);
const cyl = (a, b, h, n = 18) => new T.CylinderGeometry(a, b, h, n);
const cone = (r, h, n = 14) => new T.ConeGeometry(r, h, n);
/* 面仔：z＝貼喺邊個深度，s＝大細 */
function face(z, s = 1, mood = 'smile', y = 0) {
  const ink = 0x1f2440, out = [];
  for (const k of [-1, 1]) {
    out.push({ g: BS, c: ink, p: [k * .27 * s, y + .07 * s, z], s: [.095 * s, .135 * s, .06 * s] });
    out.push({ g: BS, c: 0xffffff, p: [k * .27 * s + .03 * s, y + .12 * s, z + .05 * s], s: .035 * s });
    if (mood !== 'mean') out.push({ g: BS, c: 0xff8fa0, p: [k * .46 * s, y - .09 * s, z - .02 * s], s: [.1 * s, .06 * s, .04 * s] });
    else out.push({ g: new T.BoxGeometry(.26, .06, .06), c: ink, p: [k * .27 * s, y + .27 * s, z + .02 * s], r: [0, 0, k * .5], s });
  }
  const arc = new T.TorusGeometry(.13, .032, 6, 14, Math.PI);
  if (mood === 'wow') out.push({ g: BS, c: ink, p: [0, y - .14 * s, z], s: [.07 * s, .09 * s, .05 * s] });
  else out.push({ g: arc, c: ink, p: [0, y - (mood === 'smile' ? .07 : .2) * s, z + .01 * s], r: [0, 0, mood === 'smile' ? Math.PI : 0], s });
  return out;
}
/* 粒子 */
const PN = 900, pt = { x: new Float32Array(PN * 3), c: new Float32Array(PN * 3), z: new Float32Array(PN), v: new Float32Array(PN * 3), l: new Float32Array(PN), m: new Float32Array(PN), i: 0 };
const pts = (() => {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pt.x, 3)); g.setAttribute('col', new T.BufferAttribute(pt.c, 3)); g.setAttribute('sz', new T.BufferAttribute(pt.z, 1));
  const m = new T.ShaderMaterial({
    uniforms: { uB: U.uB, uH: { value: 800 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `uniform vec2 uB; uniform float uH; attribute vec3 col; attribute float sz; varying vec3 vC;
      void main() { vec3 mvPosition = position; ${BEND} vec4 v = viewMatrix * vec4(mvPosition, 1.); vC = col; float n = -v.z; vC *= smoothstep(1.5, 7., n); gl_PointSize = min(sz * uH / max(.5, n), uH * .16); gl_Position = projectionMatrix * v; }`,
    fragmentShader: `varying vec3 vC; void main() { float d = length(gl_PointCoord - .5) * 2.; float a = smoothstep(1., .0, d); gl_FragColor = vec4(vC * a * a, a); }`
  });
  const o = new T.Points(g, m); o.frustumCulled = false; sceneRun.add(o); return o;
})();
const pc = new T.Color();
function puff(x, y, z, c, n = 10, spd = 6, size = .5, life = .7) {
  pc.set(c);
  for (let k = 0; k < n; k++) {
    const i = pt.i = (pt.i + 1) % PN, a = rnd(TAU), b = Math.acos(rnd(-1, 1)), q = spd * rnd(.4, 1);
    pt.x.set([x, y, z], i * 3); pt.v.set([Math.sin(b) * Math.cos(a) * q, Math.sin(b) * Math.sin(a) * q, Math.cos(b) * q], i * 3);
    pt.c.set([pc.r, pc.g, pc.b], i * 3); pt.l[i] = pt.m[i] = life * rnd(.6, 1.2); pt.z[i] = size * rnd(.6, 1.3);
  }
}
function stepParticles(dt, flow) {
  for (let i = 0; i < PN; i++) {
    if (pt.l[i] <= 0) { pt.z[i] = 0; continue; }
    pt.l[i] -= dt; const q = Math.max(0, pt.l[i] / pt.m[i]);
    for (let k = 0; k < 3; k++) { pt.x[i * 3 + k] += pt.v[i * 3 + k] * dt; pt.v[i * 3 + k] *= 1 - 1.8 * dt; }
    pt.x[i * 3 + 2] += flow * dt * .8;
    if (q < .5) { pt.c[i * 3] *= .93; pt.c[i * 3 + 1] *= .93; pt.c[i * 3 + 2] *= .93; }
    if (pt.l[i] <= 0) pt.z[i] = 0;
  }
  for (const k of ['position', 'col', 'sz']) pts.geometry.attributes[k].needsUpdate = true;
}

/* 3D 位置 → 螢幕位置 */
const pv = new T.Vector3();
function project(x, y, z) { const b = bend(-z); pv.set(x + b[0], y + b[1], z).project(cam); return [(pv.x * .5 + .5) * W, (-pv.y * .5 + .5) * H, pv.z < 1]; }
/* ===== 4. 聲音：全部即場合成 ===== */
let ac = null, master, musicBus, voiceBus;
function audioOn() {
  if (ac) { ac.state === 'suspended' && ac.resume(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = save.mute ? 0 : .8;
    const cp = ac.createDynamicsCompressor(); master.connect(cp); cp.connect(ac.destination);
    musicBus = ac.createGain(); musicBus.gain.value = .42; musicBus.connect(master); voiceBus = ac.createGain(); voiceBus.gain.value = 1.5; voiceBus.connect(master);
  } catch { ac = null; }
}
const setMute = m => { save.mute = m; persist(); if (master) master.gain.value = m ? 0 : .8; };
function tone(f, d = .15, type = 'sine', v = .2, slide = 1, when = 0, bus) {
  if (!ac) return; const t = ac.currentTime + when, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide !== 1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + d);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g); g.connect(bus || master); o.start(t); o.stop(t + d + .02);
}
let nbuf;
function noise(d = .2, f = 900, v = .2, q = 1, slide = 1) {
  if (!ac) return; if (!nbuf) { nbuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const a = nbuf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
  const t = ac.currentTime, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nbuf; b.type = 'bandpass'; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(Math.max(40, f * slide), t + d); b.Q.value = q;
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(b); b.connect(g); g.connect(master); s.start(t, Math.random() * .5); s.stop(t + d);
}
const PENTA = [0, 2, 4, 7, 9], hz = (n, root = 261.6) => root * 2 ** ((PENTA[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5)) / 12);
const snd = {
  thump() { tone(62, .22, 'sine', .55, .6); tone(52, .2, 'sine', .38, .6, .2); },
  pick(n = 0) { tone(hz(n % 12, 392), .16, 'triangle', .16); tone(hz(n % 12, 784), .1, 'sine', .07); },
  give() { tone(523, .12, 'triangle', .18); tone(784, .2, 'triangle', .16, 1, .07); },
  boost() { noise(.45, 400, .28, .8, 5); tone(180, .35, 'sawtooth', .06, 3); },
  weak() { noise(.15, 300, .12, 1, 1.5); },
  hurt() { noise(.3, 500, .4, .7, .3); tone(200, .3, 'square', .1, .4); },
  shoot() { tone(880, .09, 'square', .045, .5); },
  nope() { tone(190, .12, 'square', .07, .8); },
  tag() { tone(660, .08, 'triangle', .16); tone(990, .12, 'triangle', .14, 1, .05); },
  chomp() { noise(.12, 700, .3, 1, .5); noise(.1, 350, .22, 1, .5); tone(140, .18, 'sine', .3, .6, .05); },
  smash() { noise(.25, 240, .45, .7, .5); tone(110, .2, 'sine', .35, .5); },
  pop() { tone(420, .12, 'sine', .2, 2.2); },
  open() { tone(90, .4, 'sine', .4, 1.8); noise(.5, 200, .2, .7, 4); },
  jump() { tone(440, .25, 'sawtooth', .07, 4); tone(880, .2, 'triangle', .14, 1.5); },
  note(n) { tone(hz(n, 330), .35, 'triangle', .22); tone(hz(n, 660), .2, 'sine', .08); },
  blip() { tone(rnd(420, 560), .04, 'triangle', .05); },
  ui() { tone(600, .07, 'triangle', .1); },
  win() { [0, 2, 4, 5, 7, 9].forEach((n, i) => tone(hz(n, 392), .4, 'triangle', .18, 1, i * .1)); },
  lose() { [4, 2, 0, -2].forEach((n, i) => tone(hz(n, 220), .4, 'triangle', .18, 1, i * .16)); },
  honk() { tone(rnd(330, 380), .13, 'sawtooth', .1, .8); tone(rnd(420, 470), .16, 'sawtooth', .09, .7, .15); }, splat() { noise(.12, 900, .4, .6, .3); tone(300, .12, 'square', .12, .4); }, boing() { tone(180, .3, 'sine', .3, 2.6); tone(360, .25, 'triangle', .12, .5, .12); }, gulp() { tone(260, .16, 'sine', .4, .4); tone(140, .3, 'sine', .4, .5, .18); }, sneeze() { noise(.5, 700, .1, .6, 2.6); noise(.5, 2400, .6, .5, .15); tone(220, .4, 'sawtooth', .12, .3, .45); },
  star(i) { tone(hz(5 + i * 2, 392), .5, 'triangle', .22); tone(hz(7 + i * 2, 784), .4, 'sine', .08); }
};
/* 每關一段循環旋律 */
const song = { on: false, next: 0, i: 0, c: null };
const SCALE = { major: [0, 2, 4, 7, 9], minor: [0, 3, 5, 7, 10], desert: [0, 1, 4, 5, 7, 8, 11], dream: [0, 2, 4, 6, 7, 9, 11] };
/* drum：k 低音鼓、b 手鼓、h 沙鎚、s 響鼓 */
const SONGS = {
  hub: { bpm: 88, root: 196, sc: 'dream', bass: [0, 3, 1, 4], arp: [0, 2, 4, 7, 6, 4, 2, 4], v: .055, drum: 'k...h...k...h.h.' },
  launch: { bpm: 132, root: 165, bass: [0, 0, 2, 3], arp: [0, 0, 3, 2, 0, 4, 3, 5], v: .06, drum: 'k.h.s.hhk.hks.hh' },
  fly: { bpm: 128, root: 208, bass: [0, 3, 2, 4], arp: [0, 4, 2, 5, 3, 5, 4, 7], v: .055, drum: 'k.h.s.h.k.hks.h.' },
  moon: { bpm: 74, root: 233, sc: 'dream', bass: [0, 2, 1, 3], arp: [7, 4, 6, 2, 5, 3, 7, 9], v: .045, drum: 'k.......s.......' },
  hot: { bpm: 142, root: 175, sc: 'minor', bass: [0, 0, 2, -1], arp: [0, 3, 1, 4, 2, 4, 1, 5], v: .06, drum: 'k.hks.hhk.kks.hh' },
  desert: { bpm: 126, root: 185, sc: 'desert', bass: [0, 0, 1, 0], arp: [0, 1, 2, 1, 4, 3, 2, 1], v: .06, drum: 'k.hbk.b.k.hbk.bb' },
  goal: { bpm: 138, root: 196, bass: [0, 0, 3, 2], arp: [0, 0, 5, 3, 4, 2, 3, 5], v: .055, drum: 'k.h.s.hbk.kbs.hb' },
  surf: { bpm: 150, root: 220, bass: [0, -1, 3, 2], arp: [0, 5, 2, 7, 4, 5, 7, 9], v: .055, drum: 'k.hhs.hhk.hks.hh' },
  silly: { bpm: 116, root: 174, bass: [0, 3, 0, 2], arp: [4, 2, 3, 2, 5, 4, 3, 2], v: .06, drum: 'k.b.s.b.k.b.s.bb' },
  ice: { bpm: 92, root: 262, sc: 'dream', bass: [0, 2, 1, 3], arp: [7, 4, 6, 2, 5, 3, 7, 9], v: .045, drum: 'k..h..h.k..h..h.' },
  baby: { bpm: 80, root: 262, bass: [0, 3, 2, 3], arp: [4, 5, 7, 5, 4, 2, 3, 2], v: .05 },
  dark: { bpm: 108, root: 131, sc: 'minor', bass: [0, 0, -1, 2], arp: [0, 2, 0, 3, 0, 4, 3, 2], v: .06, drum: 'k..bk...k..bs...' },
  final: { bpm: 100, root: 196, sc: 'dream', bass: [0, 3, 4, 2], arp: [0, 2, 4, 7, 9, 7, 4, 2], v: .055, drum: 'k...s...k.h.s.hh' },
  party: { bpm: 134, root: 196, bass: [0, 3, 4, 3], arp: [0, 2, 4, 5, 7, 5, 4, 2], v: .06, drum: 'k.h.s.h.k.k.s.hh' }
};
function playSong(k) { song.c = SONGS[k]; song.i = 0; song.on = !!k; if (ac) song.next = ac.currentTime + .1; }
const drumHit = (d, w) => { if (d === 'k') tone(95, .16, 'sine', .3, .45, w, musicBus); else if (d === 'b') tone(210, .11, 'sine', .17, .7, w, musicBus); else if (d === 's') { tone(180, .09, 'triangle', .12, .6, w, musicBus); hiss(.09, 1900, .1, w); } else if (d === 'h') hiss(.04, 6500, .05, w); };
function hiss(d, f, v, when) { if (!nbuf) { noise(.01, 900, .0001); if (!nbuf) return; } const t = ac.currentTime + when, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nbuf; b.type = 'highpass'; b.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(b); b.connect(g); g.connect(musicBus); s.start(t, Math.random() * .5); s.stop(t + d); }
setInterval(() => {
  if (!ac || !song.on || !song.c || ac.state !== 'running' || document.hidden) return; const c = song.c, S = SCALE[c.sc || 'major'], n = S.length, nz = (q, r) => r * 2 ** ((S[((q % n) + n) % n] + 12 * Math.floor(q / n)) / 12), st = 30 / c.bpm; if (song.next < ac.currentTime - 1) song.next = ac.currentTime;
  while (song.next < ac.currentTime + .15) { const w = Math.max(0, song.next - ac.currentTime), i = song.i++, bar = Math.floor(i / 16) % 4; if (i % 4 === 0) tone(nz(c.bass[bar], c.root / 2), st * 3.4, 'triangle', .2, 1, w, musicBus); if (i % 8 === 0) for (const k of [0, 2, 4]) tone(nz(c.bass[bar] + k, c.root), st * 8, 'sine', .032, 1, w, musicBus); if (i % 2 === 0 || Math.floor(i / 32) % 2) tone(nz(c.arp[i % 8] + c.bass[bar], c.root * 2), st * 1.4, 'triangle', c.v, 1, w, musicBus); const d = c.drum && c.drum[i % 16]; if (d && d !== '.') drumHit(d, w); song.next += st; }
}, 40);

/* funny sounds */
const osc = (type, f, d, v, mod) => { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = type; o.frequency.setValueAtTime(f, t); mod(o.frequency, t); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .015); g.gain.setValueAtTime(v, t + d * .8); g.gain.linearRampToValueAtTime(0, t + d); o.connect(g).connect(master); o.start(t); o.stop(t + d + .05); };
Object.assign(snd, {
  fart(d = .7) { osc('sawtooth', 95, d, .3, (f, t) => { for (let i = 0; i < d * 34; i++) f.linearRampToValueAtTime(70 + Math.random() * 55 - i * .6, t + i / 34); }); noise(d * .7, 300, .12, .7); },
  whistle(up = 1) { osc('sine', up ? 400 : 1300, .5, .2, (f, t) => f.exponentialRampToValueAtTime(up ? 1500 : 260, t + .48)); },
  clap() { noise(.07, 1900, .4, .7); }, whoosh() { noise(.22, 900, .2, .6, 2.2); }, squish() { noise(.16, 500, .28, 1.5, .5); osc('sine', 260, .16, .2, (f, t) => f.exponentialRampToValueAtTime(90, t + .15)); },
  bang() { noise(.7, 200, .6, .5, .5); osc('square', 80, .5, .22, (f, t) => f.exponentialRampToValueAtTime(35, t + .45)); },
  boom() { noise(2.6, 160, .8, .4, .35); noise(1.2, 700, .3, .4, .2); osc('sine', 90, 2.2, .5, (f, t) => f.exponentialRampToValueAtTime(24, t + 2)); },
  rocket(d = 3) { noise(d, 240, .5, .4, 1.6); noise(d, 90, .5, .5, 1.4); },
  zap() { osc('square', 900, .18, .1, (f, t) => f.exponentialRampToValueAtTime(120, t + .17)); },
  splash() { noise(.5, 900, .35, .5, .4); noise(.8, 400, .3, .5, .5); }, plop() { osc('sine', 500, .16, .3, (f, t) => f.exponentialRampToValueAtTime(160, t + .14)); },
  vac(d = .9) { osc('sawtooth', 110, d, .1, (f, t) => f.linearRampToValueAtTime(260, t + d * .8)); noise(d, 1500, .12, .5, 1.6); },
  cry() { osc('triangle', 700, .9, .16, (f, t) => { for (let i = 0; i < 14; i++) f.linearRampToValueAtTime(620 + 160 * Math.sin(i * 1.5) - i * 8, t + i * .064); }); },
  giggle() { for (let i = 0; i < 5; i++) tone(700 + (i % 2) * 180, .07, 'triangle', .12, 1.3, i * .09); },
  drum() { for (let i = 0; i < 14; i++) tone(150, .05, 'triangle', .1 + i * .012, .7, i * .07); },
  beep(hi) { tone(hi ? 880 : 440, hi ? .5 : .16, 'square', .09); tone(hi ? 1320 : 660, hi ? .5 : .16, 'sine', .1); },
  noodle() { osc('sine', 200, 1.4, .2, (f, t) => { for (let i = 0; i < 24; i++) f.linearRampToValueAtTime(200 + i * 40 + (i % 2) * 90, t + i * .058); }); }
});
const starSvg = y => `<svg viewBox="0 0 24 24" class="${y ? 'y' : ''}" aria-hidden="true"><path d="M12 1.8l3 6.6 7.200.8-5.400 4.900 1.500 7.100L12 17.600l-6.300 3.600 1.500-7.100L1.800 9.200 9 8.400z"/></svg>`;
const ICON = { on: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zM16.500 9a4 4 0 010 6M19 6.500a8 8 0 010 11"/></svg>', off: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zM17 9.500l5 5M22 9.500l-5 5"/></svg>', pause: '<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>', globe: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></svg>' };

/* things that live in the running scene */
const geos = {}, GEO = {}, geo = n => geos[n] || (geos[n] = GEO[n]());
const SOLID = gum(), JELLY = gum({ opacity: .45, rim: 0xffffff, depthWrite: false });
const mesh = (n, m = SOLID) => new T.Mesh(geo(n), m);
const dc = new T.Color(), dm = new T.Object3D();
function add(name, o) {
  const e = Object.assign({ s: 0, x: 0, y: 0, r: 1.2, spin: 0, t: 0, live: true, scale: 1 }, o);
  e.m = o.obj || mesh(name, o.mat || SOLID); e.m.scale.setScalar(e.scale); e.name = name; if (o.rot) e.m.rotation.set(...o.rot);
  e.m.position.set(e.x, e.y, -(e.s - R.s)); sceneRun.add(e.m); R.ents.push(e); return e;
}
function kill(e) { if (!e.live) return; e.live = false; sceneRun.remove(e.m); }
const at = (s, fn) => R.q.push([s, fn]);
/* small floating things in the background */
let drift = null;
function setDrift(name, n, o = {}) {
  if (drift) { sceneRun.remove(drift.mesh); drift.mesh.dispose(); drift = null; } if (!name) return;
  const im = new T.InstancedMesh(geo(name), o.mat || SOLID, n); im.frustumCulled = false; sceneRun.add(im); const [r0, r1] = o.r || [9, 26], sc = o.sc || [.3, 1];
  drift = { mesh: im, r0, r1, flat: o.flat, list: [...Array(n)].map(() => ({ rel: rnd(-5, 150), a: o.flat ? rnd(Math.PI) : rnd(TAU), r: Math.random(), rx: rnd(TAU), ry: rnd(TAU), w: rnd(.2, 1), s: rnd(...sc) })) };
  drift.list.forEach((d, i) => im.setColorAt(i, o.cols ? dc.set(pick(o.cols)) : dc.setHSL(0, 0, rnd(.6, 1))));
}
function stepDrift(dt) {
  if (!drift) return;
  drift.list.forEach((d, i) => { d.rel -= (R.speed + 1.5) * dt; if (d.rel < -14) { d.rel += 160; d.a = drift.flat ? rnd(Math.PI) : rnd(TAU); d.r = Math.random(); } const rr = lerp(drift.r0, drift.r1, d.r); d.rx += d.w * dt; d.ry += d.w * .7 * dt; dm.position.set(Math.cos(d.a) * rr, Math.sin(d.a) * rr, -d.rel); dm.rotation.set(d.rx, d.ry, 0); dm.scale.setScalar(d.s); dm.updateMatrix(); drift.mesh.setMatrixAt(i, dm.matrix); });
  drift.mesh.instanceMatrix.needsUpdate = true;
}

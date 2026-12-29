/* 十萬八千里：畫面引擎。黏土材質、造型工具、粒子和聲音沿用《微米號》系列 */
const T = THREE, TAU = Math.PI * 2;
const $ = q => document.querySelector(q);
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const KEY = 'xiyou-10w8k', save = { mute: false, lang: 'yue', big: 0, own: 0, done: {}, votes: {}, ep: 0, seen: 0, cap: 0, best: {} };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { }
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { } };

/* 世界會向遠處彎下去，像站在一個小小的地球上 */
const U = { uB: { value: new T.Vector2(0, 0) }, uTime: { value: 0 }, uRim: { value: new T.Color(0xffd9b0) } };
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
try { renderer = new T.WebGLRenderer({ canvas: $('#view'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { $('#nogl').hidden = false; throw e; }
let dpr = Math.min(devicePixelRatio || 1, 1.75); renderer.setPixelRatio(dpr);
const cam = new T.PerspectiveCamera(50, 1, .1, 500), sceneRun = new T.Scene();
let W = 1, VH = 1;
function resize() { W = innerWidth; VH = innerHeight; renderer.setSize(W, VH, false); cam.aspect = W / VH; document.body.classList.toggle('tall', W < VH * .95); }
const lights = (sc, sky, ground, key) => { const h = new T.HemisphereLight(sky, ground, 2.2), d = new T.DirectionalLight(key, 2.3); d.position.set(-4, 8, 7); sc.add(h, d); return { h, d }; };
const sun = lights(sceneRun, 0xffffff, 0xa08060, 0xfff2e0);
sceneRun.fog = new T.Fog(0x9fdcf0, 30, 120);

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
/* 粒子 */
const PN = 520, pt = { x: new Float32Array(PN * 3), c: new Float32Array(PN * 3), z: new Float32Array(PN), v: new Float32Array(PN * 3), l: new Float32Array(PN), m: new Float32Array(PN), i: 0 };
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
function project(x, y, z) { const b = bend(-z); pv.set(x + b[0], y + b[1], z).project(cam); return [(pv.x * .5 + .5) * W, (-pv.y * .5 + .5) * VH, pv.z < 1]; }
/* ===== 4. 聲音：全部即場合成 ===== */
let ac = null, master, musicBus;
function audioOn() {
  if (ac) { ac.state === 'suspended' && ac.resume(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = save.mute ? 0 : .7;
    const cp = ac.createDynamicsCompressor(); master.connect(cp); cp.connect(ac.destination);
    musicBus = ac.createGain(); musicBus.gain.value = .5; musicBus.connect(master);
  } catch { ac = null; }
}
const duckMusic = on => { if (musicBus) musicBus.gain.setTargetAtTime(on ? .2 : .5, ac.currentTime, .15); };
const setMute = m => { save.mute = m; persist(); if (master) master.gain.value = m ? 0 : .7; };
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
const PENTA = [0, 2, 4, 7, 9], hz = (n, root = 261.6) => (n = Math.floor(n) || 0, root * 2 ** ((PENTA[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5)) / 12));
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
  splat() { noise(.12, 900, .4, .6, .3); tone(300, .12, 'square', .12, .4); }, boing() { tone(180, .3, 'sine', .3, 2.6); tone(360, .25, 'triangle', .12, .5, .12); }, gulp() { tone(260, .16, 'sine', .4, .4); tone(140, .3, 'sine', .4, .5, .18); },
  whoosh() { noise(.25, 900, .2, .6, 2.4); }, clap() { noise(.07, 1900, .4, .7); }, bang() { noise(.6, 220, .6, .5, .5); tone(80, .5, 'square', .2, .4); }, roar() { for (let i = 0; i < 6; i++) tone(rnd(70, 110), .5, 'sawtooth', .07, .6, i * .05); noise(.7, 260, .35, .6, .6); },
  /* 戲曲鑼鼓：驚堂木、大鑼、小鑼、鼓、木魚 */
  wood() { noise(.05, 1500, .7, 2); tone(420, .07, 'square', .22, .5); tone(170, .12, 'sine', .5, .6); },
  gong(v = .3) { [[196, 1], [293, .6], [411, .5], [523, .35], [689, .3]].forEach(([f, k]) => { tone(f, 1.9, 'triangle', v * k, .93); }); noise(.35, 1400, v * .5, .4, .5); },
  tang(w = 0) { [[880, 1], [1320, .5], [1790, .35]].forEach(([f, k]) => tone(f, .32, 'triangle', .13 * k, 1.09, w)); }, muyu(w = 0) { tone(640, .08, 'sine', .3, .7, w); },
  roll() { for (let i = 0; i < 12; i++) tone(150, .08, 'sine', .1 + i * .02, .6, i * .05); this.tang(.62); this.tang(.78); setTimeout(() => this.gong(.26), 950); },
  fart(d = .6) { for (let i = 0; i < d * 30; i++) tone(rnd(65, 125), .05, 'sawtooth', .16, .9, i / 30); noise(d * .6, 300, .1, .7); }, burp() { for (let i = 0; i < 24; i++) tone(i % 2 ? 100 + i : 145 - i, .05, 'sawtooth', .16, .95, i * .03); }, snore() { noise(.9, 160, .3, 1.2, 1.6); tone(75, .8, 'sawtooth', .07, 1.3); },
  star(i) { tone(hz(5 + i * 2, 392), .5, 'triangle', .22); tone(hz(7 + i * 2, 784), .4, 'sine', .08); }
};
/* 每關一段循環旋律 */
const song = { on: false, next: 0, i: 0, c: null };
const SCALE = { major: [0, 2, 4, 7, 9], minor: [0, 3, 5, 7, 10], desert: [0, 1, 4, 5, 7, 8, 11], dream: [0, 2, 4, 6, 7, 9, 11] };
/* drum：k 低音鼓、b 手鼓、h 沙鎚、s 響鼓 */
const SONGS = {
  hub: { bpm: 88, root: 196, bass: [0, -1, 0, 2], arp: [0, 2, 4, 5, 4, 2, 3, 2], v: .06, drum: 'k...w...k..bw...' },
  tale: { bpm: 72, root: 233, bass: [0, 1, 3, 2], arp: [0, 2, 5, 7, 5, 4, 2, 4], v: .035 }, think: { bpm: 66, root: 196, sc: 'minor', bass: [0, 2, 1, 0], arp: [0, 2, 4, 2, 5, 4, 2, 0], v: .03, drum: 'w.......w.......' },
  run: { bpm: 132, root: 220, bass: [0, 0, 3, 2], arp: [0, 4, 2, 5, 3, 5, 4, 2], v: .06, drum: 'k.wts.w.k.wkt.wt' }, play: { bpm: 112, root: 208, bass: [0, 2, 3, 1], arp: [0, 2, 3, 2, 5, 3, 2, 4], v: .055, drum: 'k.w.b.w.k.wbt.w.' },
  fight: { bpm: 144, root: 165, sc: 'minor', bass: [0, 0, -1, 2], arp: [0, 3, 1, 4, 2, 4, 1, 3], v: .06, drum: 'k.tkt.k.kktktkgk' }, sneak: { bpm: 84, root: 147, sc: 'minor', bass: [0, 1, 0, -1], arp: [0, 0, 2, 0, 1, 0, 3, 0], v: .05, drum: 'w.....w.b.......' },
  sea: { bpm: 90, root: 175, sc: 'dream', bass: [0, 3, 1, 4], arp: [0, 2, 4, 6, 7, 6, 4, 2], v: .05, drum: 'k.....w...k...w.' }, desert: { bpm: 112, root: 196, sc: 'desert', bass: [0, 0, 1, 0], arp: [0, 1, 2, 1, 4, 3, 2, 1], v: .06, drum: 'k..bk.b.k.bbk.b.' },
  silly: { bpm: 126, root: 185, bass: [0, 3, 0, 2], arp: [4, 2, 3, 2, 5, 4, 3, 2], v: .06, drum: 'k.w.t.w.k.w.t.tt' }, holy: { bpm: 60, root: 262, sc: 'dream', bass: [0, 2, 1, 3], arp: [7, 4, 6, 2, 5, 3, 7, 9], v: .045, drum: 'w...............' }
};
function playSong(k) { song.c = SONGS[k]; song.i = 0; song.on = !!k; if (ac) song.next = ac.currentTime + .1; }
const drumHit = (d, w) => { if (d === 'k') tone(95, .16, 'sine', .3, .45, w, musicBus); else if (d === 'b') tone(210, .11, 'sine', .17, .7, w, musicBus); else if (d === 's') { tone(180, .09, 'triangle', .12, .6, w, musicBus); hiss(.09, 1900, .1, w); } else if (d === 'h') hiss(.04, 6500, .05, w); else if (d === 'w') tone(640, .07, 'sine', .13, .7, w, musicBus); else if (d === 't') { tone(880, .22, 'triangle', .06, 1.08, w, musicBus); tone(1320, .16, 'triangle', .03, 1.08, w, musicBus); } else if (d === 'g') { tone(196, 1.1, 'triangle', .11, .94, w, musicBus); tone(293, .9, 'triangle', .06, .94, w, musicBus); } };
function hiss(d, f, v, when) { if (!nbuf) { noise(.01, 900, .0001); if (!nbuf) return; } const t = ac.currentTime + when, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nbuf; b.type = 'highpass'; b.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(b); b.connect(g); g.connect(musicBus); s.start(t, Math.random() * .5); s.stop(t + d); }
setInterval(() => {
  if (!ac || !song.on || !song.c || ac.state !== 'running' || document.hidden) return; const c = song.c, S = SCALE[c.sc || 'major'], n = S.length, nz = (q, r) => r * 2 ** ((S[((q % n) + n) % n] + 12 * Math.floor(q / n)) / 12), st = 30 / c.bpm; if (song.next < ac.currentTime - 1) song.next = ac.currentTime;
  while (song.next < ac.currentTime + .15) { const w = Math.max(0, song.next - ac.currentTime), i = song.i++, bar = Math.floor(i / 16) % 4; if (i % 4 === 0) tone(nz(c.bass[bar], c.root / 2), st * 3.4, 'triangle', .2, 1, w, musicBus); if (i % 8 === 0) for (const k of [0, 2, 4]) tone(nz(c.bass[bar] + k, c.root), st * 8, 'sine', .032, 1, w, musicBus); if (i % 2 === 0 || Math.floor(i / 32) % 2) tone(nz(c.arp[i % 8] + c.bass[bar], c.root * 2), st * 1.4, 'triangle', c.v, 1, w, musicBus); const d = c.drum && c.drum[i % 16]; if (d && d !== '.') drumHit(d, w); song.next += st; }
}, 40);
const starSvg = y => `<svg viewBox="0 0 24 24" class="${y ? 'y' : ''}" aria-hidden="true"><path d="M12 1.8l3 6.6 7.200.8-5.400 4.900 1.500 7.100L12 17.600l-6.300 3.600 1.500-7.100L1.800 9.200 9 8.400z"/></svg>`;
const ICON = { on: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zM16.500 9a4 4 0 010 6M19 6.500a8 8 0 010 11"/></svg>', off: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zM17 9.500l5 5M22 9.500l-5 5"/></svg>', pause: '<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>' };

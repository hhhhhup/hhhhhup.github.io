/* 狐爾摩斯：工具、粒子和聲音（沿用《微米號》系列） */
const T = THREE, TAU = Math.PI * 2;
const $ = q => document.querySelector(q);
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const KEY = 'foxlock-221b', save = { mute: false, lang: 'yue', big: 0, own: 0, done: {}, votes: {}, sk: .35 };
/* 同一網站的千噚號已經揀過廣東話聲，就沿用 */
try { const o = JSON.parse(localStorage.getItem('fathom-1000') || '{}'); if (o.vn) save.vn = o.vn; } catch { }
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { }
if (!save.v11) { save.mute = false; delete save.vn; save.v11 = 1; } /* 舊版封面沒有聲音掣，誤關了就開不回，所以重設一次 */
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { } };

const U = { uB: { value: new T.Vector2(0, 0) }, uTime: { value: 0 }, uRim: { value: new T.Color(0xffd9b0) } };
const BEND = '';
const bend = d => d <= 0 ? [0, 0] : [U.uB.value.x * d * d, U.uB.value.y * d * d];

let renderer;
try { renderer = new T.WebGLRenderer({ canvas: $('#view'), antialias: false, powerPreference: 'high-performance' }); } catch (e) { $('#nogl').hidden = false; throw e; }
let dpr = Math.min(devicePixelRatio || 1, 1.75); renderer.setPixelRatio(dpr);
const cam = new T.PerspectiveCamera(50, 1, .1, 500), sceneRun = new T.Scene();
let W = 1, VH = 1;
function resize() { W = innerWidth; VH = innerHeight; renderer.setSize(W, VH, false); if (window.Post) Post.size(); cam.aspect = W / VH; document.body.classList.toggle('tall', W < VH * .95); }
const lights = (sc, sky, ground, key) => { const h = new T.HemisphereLight(sky, ground, 2.2), d = new T.DirectionalLight(key, 2.3); d.position.set(-4, 8, 7); sc.add(h, d); return { h, d }; };
const sun = lights(sceneRun, 0xcfeeff, 0x2f6f8a, 0xfff4dc); sun.h.intensity = 1.5; sun.d.intensity = 2.4; sun.d.position.set(-3, 9, 5);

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
  boom(k = 1) { for (const [f, v, d] of [[82, .5, 3.4], [164, .32, 3], [197, .22, 2.4], [330, .16, 2], [494, .08, 1.3]]) tone(f, d, 'sine', v * k, .995); tone(1180, .25, 'triangle', .1 * k, .7); noise(.12, 1600, .25 * k, .6, .4); }, pok() { tone(150, .16, 'sine', .5, .5); noise(.12, 260, .4, .8, .5); this.fart(.35); }, tick(k = 1) { noise(.03, 3200, .25 * k, 3); tone(1500, .03, 'square', .03 * k); }, step(i = 0) { noise(.05, i % 2 ? 700 : 900, .16, 1.2, .6); }, caw() { for (let i = 0; i < 3; i++) { tone(520 - i * 30, .2, 'sawtooth', .1, .6, i * .26); tone(260, .2, 'square', .05, .6, i * .26); } }, hoot() { tone(330, .22, 'sine', .3, .9); tone(290, .5, 'sine', .32, .92, .32); }, glass() { [0, 1, 2].forEach(i => tone([1760, 2217, 2637][i], .35, 'sine', .08, 1, i * .05)); }, fire() { const w = rnd(.3); noise(.5, 180, .35, .5, .6); for (let i = 0; i < 6; i++) tone(rnd(900, 2400), .12, 'triangle', .03, .6, .15 + w + i * .04); },
  star(i) { tone(hz(5 + i * 2, 392), .5, 'triangle', .22); tone(hz(7 + i * 2, 784), .4, 'sine', .08); }
};
/* 每關一段循環旋律 */
const song = { on: false, next: 0, i: 0, c: null };
const SCALE = { major: [0, 2, 4, 7, 9], minor: [0, 3, 5, 7, 10], desert: [0, 1, 4, 5, 7, 8, 11], dream: [0, 2, 4, 6, 7, 9, 11] };
/* drum：k 低音鼓、b 手鼓、h 沙鎚、s 響鼓 */
const SONGS = {
  case: { bpm: 92, root: 175, sc: 'minor', bass: [0, -1, -2, 1], arp: [0, 2, 4, 1, 3, 5, 4, 2], v: .042, drum: 'k..hw..hk.khw.h.' }, cocoa: { bpm: 70, root: 220, bass: [0, 2, 3, 1], arp: [0, 2, 4, 6, 5, 4, 2, 1], v: .04 },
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

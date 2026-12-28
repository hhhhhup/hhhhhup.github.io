/* 畫面引擎：由《微米號：人體大冒險》電腦版抽出（材質、模型、血管、粒子、聲音），風格與原版相同 */
let R = null;
/* ===== 1. 基本工具同渲染器 ===== */
const T = THREE, TAU = Math.PI * 2;
const $ = q => document.querySelector(q);
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const save = { mute: false }, persist = () => {};
const Tz_ = () => '';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;


/* 全部材質共用嘅彎曲參數：令直嘅管道睇落好似彎彎曲曲嘅血管 */
const U = { uBx: { value: new T.Vector3() }, uBy: { value: new T.Vector3() }, uTime: { value: 0 } };
const BEND = `{ float d_ = max(0., -mvPosition.z);
  mvPosition.x += uBx.x * (sin(uBx.z + uBx.y * d_) - sin(uBx.z) - uBx.y * d_ * cos(uBx.z));
  mvPosition.y += uBy.x * (sin(uBy.z + uBy.y * d_) - sin(uBy.z) - uBy.y * d_ * cos(uBy.z)); }`;
T.ShaderChunk.common += '\nuniform vec3 uBx, uBy;\n';
T.ShaderChunk.project_vertex = `vec4 mvPosition = vec4(transformed, 1.);
#ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelMatrix * mvPosition;
${BEND}
mvPosition = viewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`;
const bend = d => {
  if (d <= 0) return [0, 0];
  const f = v => v.x * (Math.sin(v.z + v.y * d) - Math.sin(v.z) - v.y * d * Math.cos(v.z));
  return [f(U.uBx.value), f(U.uBy.value)];
};

/* 軟糖材質：頂點上色＋邊緣透光 */
function gum(o = {}) {
  const m = new T.MeshPhongMaterial({
    vertexColors: true, color: o.color ?? 0xffffff, shininess: o.shine ?? 60, specular: o.spec ?? 0x666666,
    emissive: o.emissive ?? 0, side: o.side ?? T.FrontSide, transparent: o.opacity !== undefined, opacity: o.opacity ?? 1,
    depthWrite: o.depthWrite ?? true
  });
  const rim = { value: new T.Color(o.rim ?? 0xff8a70) }, pw = { value: o.rimP ?? 2.4 };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uBx: U.uBx, uBy: U.uBy, uRim: rim, uRimP: pw });
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uRim; uniform float uRimP;')
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
      { float fr = pow(1. - clamp(abs(dot(normalize(vViewPosition), normal)), 0., 1.), uRimP);
        gl_FragColor.rgb += uRim * fr * .8;
        ${o.opacity !== undefined ? 'gl_FragColor.a = mix(gl_FragColor.a, 1., fr);' : ''} }`);
  };
  m.customProgramCacheKey = () => 'gum' + (o.opacity !== undefined ? 1 : 0);
  return m;
}
const mats = {};
const mat = (key, o) => mats[key] || (mats[key] = gum(o));
function flat(o) {
  const m = new T.MeshBasicMaterial(o);
  m.onBeforeCompile = sh => Object.assign(sh.uniforms, { uBx: U.uBx, uBy: U.uBy });
  return m;
}

let renderer;
try {
  renderer = new T.WebGLRenderer({ canvas: $('#view'), antialias: true, powerPreference: 'high-performance' });
} catch (e) { $('#nogl').hidden = false; throw e; }
let dpr = Math.min(devicePixelRatio || 1, 1.75);
renderer.setPixelRatio(dpr);
const cam = new T.PerspectiveCamera(60, 1, .1, 400);
const sceneHub = new T.Scene(), sceneRun = new T.Scene();
let W = 1, H = 1;
function resize() {
  W = innerWidth; H = innerHeight;
  renderer.setSize(W, H, false);
  cam.aspect = W / H;
  document.body.classList.toggle('tall', W < H * .95);
}
const lights = (sc, sky, ground, key) => {
  const h = new T.HemisphereLight(sky, ground, 2.3), d = new T.DirectionalLight(key, 2.6);
  d.position.set(-4, 7, 9); sc.add(h, d); return { h, d };
};
const runLight = lights(sceneRun, 0xffe6dc, 0x8a2c3c, 0xfff2e0);
lights(sceneHub, 0xfff4ea, 0xe88a78, 0xffffff);
sceneRun.fog = new T.Fog(0x7d0f1f, 24, 118);
sceneRun.background = new T.Color(0x7d0f1f);
/* ===== 2. 模型：全部用數學形狀砌，冇外部檔案 ===== */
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
  const ink = 0x3a0d1c, out = [];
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
/* 紅血球：真實比例嘅雙凹圓盤（稍為加厚） */
const discProfile = (() => {
  const up = [], k = 1.5;
  for (let i = 0; i <= 22; i++) { const x = Math.sin(i / 22 * Math.PI / 2); up.push([x, k * Math.sqrt(Math.max(0, 1 - x * x)) * (.104 + x * x - .561 * x ** 4)]); }
  return [...up.map(([x, z]) => [x, -z]), ...up.slice(0, -1).reverse()].map(([x, z]) => new T.Vector2(x, z));
})();
const disc = () => new T.LatheGeometry(discProfile, 32).rotateX(Math.PI / 2);

const cap2 = (a, b, r, c) => ({ g: tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], b], r, 6), c });
const SHAPE = { circle: { c: 0xffd23e, get n() { return Tz_(24); } }, tri: { c: 0x41e0b2, get n() { return Tz_(25); } }, square: { c: 0x6db8ff, get n() { return Tz_(26); } } };
const tip = (k, s = 1) => k === 'circle' ? { g: B, s: .3 * s } : k === 'tri' ? { g: cone(.4, .62, 3), s } : { g: new T.BoxGeometry(.5, .5, .5), s };
/* 細菌表面嘅抗原標記 */
const studs = (k, pts) => pts.map(p => ({ ...tip(k, .8), c: SHAPE[k].c, p }));

const GEO = {
  rbc: () => merge([{ g: disc(), c: 0xf02a40 }, face(.3, 1.05)]),
  rbcPlain: () => merge([{ g: disc(), c: 0xe02238 }]),
  rbcBaby: () => merge([{ g: B, c: 0xff5a5f, s: [.95, .92, .8] }, face(.76, 1.15, 'smile')]),
  o2: () => merge([{ g: B, c: 0xbdfcff, p: [-.34, 0, 0], s: .5 }, { g: B, c: 0xe8ffff, p: [.34, 0, 0], s: .5 }]),
  co2: () => merge([{ g: B, c: 0x5b4a63, s: .46 }, { g: B, c: 0xb9a3c4, p: [-.62, 0, 0], s: .4 }, { g: B, c: 0xb9a3c4, p: [.62, 0, 0], s: .4 }]),
  muscle: () => {
    const g = blob((x, y, z) => { const r = Math.hypot(y, z); return (Math.hypot(Math.max(Math.abs(x) - 1.3, 0), r * (1 + x * x * .06)) - 1.15) + .06 * Math.sin(x * 9); }, [-2.7, -1.5, -1.5], [2.7, 1.5, 1.5], 40, x => Math.sin(x * 9) > .2 ? 0xffc2b8 : 0xffa093);
    return merge([{ g }, face(1.12, 1.7)]);
  },
  muscleSad: () => {
    const g = blob((x, y, z) => { const r = Math.hypot(y, z); return (Math.hypot(Math.max(Math.abs(x) - 1.3, 0), r * (1 + x * x * .06)) - 1.15) + .06 * Math.sin(x * 9); }, [-2.7, -1.5, -1.5], [2.7, 1.5, 1.5], 40, x => Math.sin(x * 9) > .2 ? 0x9c86c4 : 0x7f69ad);
    return merge([{ g }, face(1.12, 1.7, 'sad')]);
  },
  plaque: () => blob((x, y, z) => smin(smin(sdE(x, y, z, 0, 0, 0, 3.6, 2.6, 3.4), sdS(x, y, z, 1.7, 1.5, .8, 1.5), .9), smin(sdS(x, y, z, -1.6, 1.4, -.6, 1.6), sdS(x, y, z, .2, 2.1, .9, 1.2), .8), .8) + .1 * Math.sin(x * 3) * Math.sin(y * 3 + 1) * Math.sin(z * 3), [-4, -3, -4], [4, 4, 4], 38, (x, y) => y > 1.4 ? 0xffe08a : 0xf2b84b),
  platelet: () => merge([{ g: blob((x, y, z) => { const a = Math.atan2(y, x), r = Math.hypot(x, y); return Math.hypot(Math.max(r - .62 - .16 * Math.cos(a * 7), 0), z * 1.6) - .26; }, [-1.2, -1.2, -.5], [1.2, 1.2, .5], 34, 0xffe9a8) }, face(.2, .85)]),
  coccus: () => merge([{ g: blob((x, y, z) => smin(sdS(x, y, z, 0, 0, 0, 1.05), Math.min(sdS(x, y, z, .95, .75, -.3, .72), sdS(x, y, z, -1, .5, -.3, .66), sdS(x, y, z, .15, -1.1, -.3, .66)), .25), [-2, -2, -1.4], [2, 1.8, 1.3], 40, 0xa86bff) }, face(1.02, 1.35, 'mean'), studs('circle', [[1.35, 1.2, .3], [-1.45, .95, .2], [.35, -1.65, .2], [0, 1.25, .35], [-1.05, -.55, .55]])]),
  rod: () => merge([{ g: blob((x, y, z) => sdC(x, y, z, [-1.05, 0, 0], [1.05, 0, 0], .9, .9), [-2.2, -1.1, -1.1], [2.2, 1.1, 1.1], 36, 0xff7b3d) }, face(.88, 1.35, 'mean'), studs('tri', [[-1.55, .95, .2], [1.55, .95, .2], [0, 1.15, .1], [-1.7, -.65, .4], [1.7, -.65, .4]]),
    [-1, 0, 1].map(k => ({ g: tube([[k * .8, -.6, -.5], [k * 1.1, -1.3, -.9], [k * .8, -1.8, -1.4], [k * 1.3, -2.4, -1.8]], .07, 20), c: 0xffc49b }))]),
  spiral: () => merge([{ g: tube([...Array(9)].map((_, i) => [(i - 4) * .52, Math.sin(i * 1.55) * .55, Math.cos(i * 1.55) * .3]), .55, 60), c: 0x2fae9b }, { g: B, c: 0x2fae9b, p: [-2.08, 0, .3], s: .55 }, { g: B, c: 0x2fae9b, p: [2.08, -.05, .3], s: .55 }, { g: B, c: 0x2fae9b, p: [0, 0, .12], s: [.95, .9, .8] }, face(.86, 1.25, 'mean', .05), studs('square', [[-1.6, .95, .2], [1.6, .95, .2], [0, 1.2, .1], [-1, -.95, .4], [1, -.95, .4]])]),
  boss: () => merge([{ g: blob((x, y, z) => { let d = sdS(x, y, z, 0, 0, 0, 2.5); for (let i = 0; i < 9; i++) { const a = i * 2.4, b = Math.cos(i * 1.7) * 1.1; d = smin(d, sdS(x, y, z, Math.cos(a) * 2.35, b * 1.6, Math.sin(a) * 1.6 - .5, 1.05), .4); } return d; }, [-4, -4, -3.6], [4, 4, 3.4], 46, (x, y) => (Math.sin(x * 2.2) + Math.cos(y * 2.5)) > .4 ? 0x8bc34a : 0x6a9b2e) }, face(2.62, 3.2, 'mean')]),
  ...Object.fromEntries(['circle', 'tri', 'square'].map(k => ['ab_' + k, () => merge([cap2([0, -1, 0], [0, 0, 0], .15, 0xfff2dc), cap2([0, 0, 0], [-.62, .75, 0], .15, 0xfff2dc), cap2([0, 0, 0], [.62, .75, 0], .15, 0xfff2dc), ...[-1, 1].map(s => ({ ...tip(k, .9), c: SHAPE[k].c, p: [s * .75, .95, 0] }))])])),
  toxin: () => merge([{ g: B, c: 0x9be04a, s: .7 }, { g: BS, c: 0xdcff9a, p: [.25, .25, .45], s: .2 }]),
  macro: () => merge([{ g: blob((x, y, z) => { let d = sdS(x, y, z, 0, 0, 0, 1.7); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + .2; d = smin(d, sdC(x, y, z, [Math.cos(a) * 1.2, Math.sin(a) * 1.2, 0], [Math.cos(a) * (2.1 + .35 * Math.sin(i * 2.3)), Math.sin(a) * (2.1 + .35 * Math.sin(i * 2.3)), .2], .5, .3), .5); } return d; }, [-3, -3, -2], [3, 3, 2], 46, 0xfff3e6) }, { g: B, c: 0xb18be8, p: [.75, .75, 1.1], s: [.6, .5, .45] }, { g: B, c: 0xb18be8, p: [.2, 1.05, 1.05], s: [.5, .42, .4] }, face(1.66, 2.2, 'smile', -.2)]),
  bread: () => merge([{ g: blob((x, y, z) => { const q = Math.max(Math.abs(x) - 1.15, Math.abs(y + .2) - .95, 0); const box = Math.hypot(Math.max(Math.abs(x) - 1.1, 0), Math.max(Math.abs(y + .2) - .9, 0), Math.max(Math.abs(z) - .45, 0)) - .3; return smin(box, sdE(x, y, z, 0, .85, 0, 1.55, .75, .75), .3) + q * 0; }, [-2, -1.8, -1.1], [2, 2, 1.1], 40, (x, y, z) => Math.abs(z) > .62 ? 0xffe3a8 : 0xc9772e) }, face(.78, 1.4, 'wow')]),
  meat: () => merge([{ g: blob((x, y, z) => smin(sdE(x, y, z, .25, .2, 0, 1.6, 1.2, .8), sdS(x, y, z, -.8, -.5, 0, .8), .5), [-2.2, -1.8, -1.2], [2.2, 1.8, 1.2], 38, (x, y) => Math.abs(Math.sin(x * 2 + y * 3)) > .88 ? 0xffe0d0 : 0xc8443a) }, { g: cyl(.16, .16, 1.6), c: 0xfff3df, p: [-1.45, -1.15, 0], r: [0, 0, -.9] }, { g: B, c: 0xfff3df, p: [-2.1, -1.45, 0], s: .32 }, { g: B, c: 0xfff3df, p: [-1.95, -1.8, 0], s: .32 }, face(.82, 1.3, 'wow', .15)]),
  broccoli: () => merge([{ g: blob((x, y, z) => { let d = 9; for (const [a, b, c, r] of [[0, .9, 0, .85], [-.85, .5, .1, .7], [.85, .5, .1, .7], [0, .5, .55, .75], [-.45, 1.1, -.2, .6], [.5, 1.1, -.2, .6]]) d = smin(d, sdS(x, y, z, a, b, c, r), .12); return d + .05 * Math.sin(x * 9) * Math.sin(y * 9) * Math.sin(z * 9); }, [-1.8, -.6, -1.2], [1.8, 2, 1.5], 40, 0x4caf50) }, { g: cyl(.42, .55, 1.5), c: 0xbfe38a, p: [0, -.6, 0] }, face(.5, 1.2, 'wow', -.62)]),
  corn: () => merge([{ g: blob((x, y, z) => smin(sdE(x, y, z, 0, .2, 0, 1, 1.05, .75), sdS(x, y, z, 0, -.85, 0, .42), .55), [-1.3, -1.5, -1], [1.3, 1.5, 1], 32, (x, y) => y < -.75 ? 0xfff6cf : 0xffc928) }, face(.76, 1.45, 'smile', .12)]),
  acid: () => merge([{ g: blob((x, y, z) => smin(sdS(x, y, z, 0, -.2, 0, .85), sdC(x, y, z, [0, .2, 0], [0, 1.4, 0], .5, .08), .3), [-1.1, -1.3, -1.1], [1.1, 1.7, 1.1], 30, 0xb6e021) }, face(.9, .95, 'mean', -.12)]),
  mucus: () => merge([{ g: B, c: 0xd6fff4, s: 1.05 }, { g: B, c: 0xffffff, p: [-.35, .45, .8], s: .22 }]),
  glucose: () => merge([{ g: new T.CylinderGeometry(.75, .75, .38, 6), c: 0xffd23e, r: [Math.PI / 2, 0, 0] }, { g: new T.CylinderGeometry(.42, .42, .42, 6), c: 0xfff0b0, r: [Math.PI / 2, 0, 0] }]),
  amino: () => merge([{ g: B, c: 0x4aa8ff, s: .55 }, { g: B, c: 0x9bd2ff, p: [.55, .3, 0], s: .32 }, { g: B, c: 0xffffff, p: [-.55, .25, 0], s: .28 }, { g: B, c: 0x9bd2ff, p: [0, -.62, 0], s: .3 }]),
  fat: () => merge([{ g: B, c: 0xff9a3d, s: [.6, .6, .6] }, { g: B, c: 0xffd9a8, p: [.2, .25, .45], s: .16 }]),
  villus: () => { const g = blob((x, y, z) => sdC(x, y, z, [0, 0, 0], [0, 3.6, 0], .75, .55) + .04 * Math.sin(y * 7), [-1, -.9, -1], [1, 4.4, 1], 34, (x, y) => y > 3 ? 0xffd0bd : 0xff9b8a); return g; },
  iris: () => { /* 胃部蠕動收縮環 */
    const P = [], N = [], C = [], I = [], A = 56, V = 14, c = new T.Color();
    for (let i = 0; i <= A; i++) for (let j = 0; j <= V; j++) {
      const a = i / A * TAU, v = j / V, rO = 17, rI = 3.9 + .28 * Math.sin(a * 6), r = rO - (rO - rI) * Math.sin(v * Math.PI) ** .55, z = Math.cos(v * Math.PI) * 2.6;
      P.push(Math.cos(a) * r, Math.sin(a) * r, z); const n = new T.Vector3(-Math.cos(a) * Math.sin(v * Math.PI), -Math.sin(a) * Math.sin(v * Math.PI), Math.cos(v * Math.PI)); N.push(n.x, n.y, n.z);
      c.set(0xc9552f).lerp(new T.Color(0xffc09a), smooth(9, 4, r)); C.push(c.r, c.g, c.b);
      if (i < A && j < V) { const k = i * (V + 1) + j, m = k + V + 1; I.push(k, m, k + 1, m, m + 1, k + 1); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
  },
  leaflet: () => { /* 心瓣：三塊其中一塊，樞軸喺外圍 */
    const g = blob((x, y, z) => { const r = Math.hypot(x, y), a = Math.abs(Math.atan2(x, y)); const wedge = (a - Math.PI / 3 + .035) * r * .85; const bow = z + 1.1 * Math.sin(clamp(r / 10) * Math.PI); return Math.max(wedge, r - 10.6, Math.abs(bow) - .34 - .25 * smooth(2, 0, r)) - .12; }, [-9.8, -.4, -1.9], [9.8, 11, .9], 58, (x, y) => Math.hypot(x, y) < 1.6 ? 0xfff0dd : 0xffb7a0);
    g.translate(0, -10, 0); return g;
  },
  ring: () => merge([{ g: new T.TorusGeometry(1, .07, 10, 48), c: 0xffffff }]),
  sparkRing: () => merge([{ g: new T.TorusGeometry(6.2, .34, 10, 60), c: 0xffe45c }]),
  ion: () => merge([{ g: B, c: 0xffe45c, s: .5 }, { g: new T.BoxGeometry(.5, .13, .1), c: 0x5a3a00, p: [0, 0, .48] }, { g: new T.BoxGeometry(.13, .5, .1), c: 0x5a3a00, p: [0, 0, .48] }]),
  myelinBad: () => merge([{ g: blob((x, y, z) => { const r = Math.hypot(x, y), a = Math.atan2(y, x); return Math.max(Math.abs(r - 7.2) - 2.9, Math.abs(z) - 1.4, (Math.abs(a - Math.PI / 2) - 1.02) * r * .7) - .5 + .18 * Math.sin(x * 1.7) * Math.sin(y * 1.9) * Math.sin(z * 2); }, [-11, -1, -2.6], [11, 11, 2.6], 54, (x, y) => (Math.sin(x * 1.4) * Math.cos(y * 1.6)) > .2 ? 0x8d8fa8 : 0x6c6e8c) }]),
  receptor: () => merge([...Array(5)].map((_, i) => { const a = i / 5 * TAU; return { g: blob((x, y, z) => sdC(x, y, z, [0, 0, -1.3], [0, 0, 1.3], .95, 1.15), [-1.3, -1.3, -2.6], [1.3, 1.3, 2.6], 22, 0x41e0b2), p: [Math.cos(a) * 3.3, Math.sin(a) * 3.3, 0], s: [1, 1, 1] }; })),
  vesicle: () => merge([{ g: B, c: 0xffb3d1, s: 1 }, ...[[.3, .3, .7], [-.4, .1, .75], [.1, -.4, .75], [-.1, .55, .65]].map(p => ({ g: BS, c: 0xffe45c, p, s: .24 }))]),
  transmitter: () => merge([{ g: B, c: 0xffe45c, s: .42 }, { g: B, c: 0xff9a3d, p: [.42, .1, 0], s: .24 }]),
  sub: () => merge([ /* 微米號，船頭向 -z */
    { g: blob((x, y, z) => smin(sdE(x, y, z, 0, 0, 0, .92, .84, 1.45), sdE(x, y, z, 0, .55, -.15, .5, .55, .62), .25), [-1.1, -1, -1.6], [1.1, 1.3, 1.6], 44, (x, y, z) => y > .78 ? 0x0c5d5a : (Math.abs(y + .12) < .13 ? 0xfff3dd : 0x18b7a6)) },
    { g: new T.TorusGeometry(.62, .13, 10, 28), c: 0xfff3dd, p: [0, 0, 1.5] },
    ...[0, 1, 2, 3].map(i => ({ g: new T.BoxGeometry(.12, .62, .5), c: 0xffd23e, p: [Math.cos(i * Math.PI / 2 + .785) * .72, Math.sin(i * Math.PI / 2 + .785) * .72, 1.12], r: [0, 0, i * Math.PI / 2 + .785 - Math.PI / 2] })),
    ...[-1, 1].map(k => ({ g: blob((x, y, z) => sdC(x, y, z, [0, 0, -.45], [0, 0, .5], .24, .2), [-.4, -.4, -.9], [.4, .4, .9], 18, 0xffd23e), p: [k * 1.08, -.28, .15] })),
    ...[-1, 1].map(k => ({ g: B, c: 0xfffbe0, p: [k * .45, -.1, -1.32], s: .2 })),
    { g: cyl(.05, .05, .5), c: 0xfff3dd, p: [.2, 1.2, .1] }, { g: B, c: 0xff5a5f, p: [.2, 1.48, .1], s: .11 },
    ...[-1, 1].map(k => ({ g: B, c: 0xffffff, p: [k * .24, .78, .36], s: [.1, .12, .08] }))]),
  prop: () => merge([{ g: B, c: 0xffd23e, s: .16 }, ...[0, 1, 2].map(i => ({ g: B, c: 0xffe88a, p: [Math.cos(i * TAU / 3) * .3, Math.sin(i * TAU / 3) * .3, 0], s: [.3, .12, .04], r: [0, .4, i * TAU / 3] }))]),
  alveoli: () => merge([{ g: blob((x, y, z) => { let d = sdC(x, y, z, [0, 2.4, 0], [0, .6, 0], .42, .5); for (const [a, b, c, r] of [[0, 0, 0, 1], [-1, .2, .2, .8], [1, .2, .1, .82], [-.55, -.85, .3, .78], [.6, -.85, .3, .8], [0, -.3, .9, .75], [0, -1.35, -.1, .65]]) d = smin(d, sdS(x, y, z, a, b, c, r), .1); return d; }, [-2.1, -2.2, -1.4], [2.1, 2.9, 1.9], 46, (x, y) => y > 1 ? 0xffe0d3 : 0xffa7a4) }, { g: tube([[-1.7, .9, .8], [-.8, .4, 1.25], [0, .5, 1.6], [.7, -.3, 1.45], [1.5, -.4, .9]], .1), c: 0xe8263c }, { g: tube([[-1.4, -1, .9], [-.5, -.4, 1.5], [.1, -1, 1.3], [.8, -1.5, 1]], .09), c: 0xb0204a }]),
  heart: () => heartGeo(),
  mito: () => merge([{ g: blob((x, y, z) => Math.max(sdC(x, y, z, [-1.2, 0, 0], [1.2, 0, 0], 1, 1), z - .15), [-2.4, -1.2, -1.2], [2.4, 1.2, .6], 44, 0xff7a45) }, { g: tube([...Array(15)].map((_, i) => [(i - 7) * .25, (i % 2 ? .62 : -.62), .2]), .12, 90), c: 0xffd9a0 }]),
  dna: () => { const p = []; for (let i = 0; i < 17; i++) { const y = (i - 8) * .36, a = i * .55, x = Math.cos(a), z = Math.sin(a); p.push({ g: BS, c: 0xfff3dd, p: [x, y, z], s: .24 }, { g: BS, c: 0x9be8dd, p: [-x, y, -z], s: .24 }, { g: cyl(.1, .1, 1), c: [0xff7a59, 0x41c9a2, 0xffd23e, 0x4aa8ff][i % 4], p: [x * .5, y, z * .5], r: [0, -a, Math.PI / 2] }, { g: cyl(.1, .1, 1), c: [0xffd23e, 0x4aa8ff, 0xff7a59, 0x41c9a2][i % 4], p: [-x * .5, y, -z * .5], r: [0, -a, Math.PI / 2] }); } return merge(p); },
  insulin: () => merge([{ g: tube([[-1.6, .3, 0], [-1.1, 1.1, .4], [-.4, .2, .7], [.2, 1, .1], [.9, .5, .6], [1.5, 1.1, 0], [1.4, .1, -.4]], .24, 80), c: 0x4aa8ff }, { g: tube([[-1.3, -.6, .1], [-.6, -1.1, .5], [.1, -.4, .3], [.6, -1.1, 0], [1.3, -.7, .3]], .24, 70), c: 0xff7a59 }, cap2([-.4, .2, .7], [-.6, -1.1, .5], .1, 0xffd23e), cap2([1.4, .1, -.4], [1.3, -.7, .3], .1, 0xffd23e)]),
  neuron: () => merge([{ g: blob((x, y, z) => { let d = sdS(x, y, z, -1.7, .4, 0, .75); for (let i = 0; i < 6; i++) { const a = .7 + i * .85; d = smin(d, sdC(x, y, z, [-1.7, .4, 0], [-1.7 + Math.cos(a) * 1.7, .4 + Math.sin(a) * 1.6, Math.sin(i * 2) * .5], .3, .08), .25); } return d; }, [-3.6, -1.6, -1], [.2, 2.4, 1], 46, 0x8fb4ff) }, { g: tube([[-1.4, .2, 0], [0, -.1, 0], [1.2, -.5, 0], [2.8, -.6, 0]], .12), c: 0x8fb4ff }, ...[0, 1, 2, 3].map(i => ({ g: B, c: 0xfff0c2, p: [-.35 + i * .78, -.02 - i * .17, 0], s: [.34, .27, .27], r: [0, 0, -.22] })), ...[-.4, 0, .4].map(k => ({ g: B, c: 0xffe45c, p: [3, -.6 + k, 0], s: .17 })), { g: B, c: 0x3a57a8, p: [-1.55, .5, .55], s: .3 }]),
  synapse: () => merge([{ g: blob((x, y, z) => smin(sdC(x, y, z, [0, 3, 0], [0, 1.6, 0], .45, .5), sdE(x, y, z, 0, .95, 0, 1.5, .75, 1), .4), [-1.8, -.1, -1.2], [1.8, 3, 1.2], 38, 0x8fb4ff) }, { g: blob((x, y, z) => sdE(x, y, z, 0, -1.7, 0, 2, .8, 1.2), [-2.2, -2.7, -1.4], [2.2, -.7, 1.4], 34, 0xffa093) }, ...[-.7, 0, .7].map(x => ({ g: BS, c: 0xffb3d1, p: [x, .9, .85], s: .26 })), ...[-.9, -.4, .1, .6, 1].map((x, i) => ({ g: BS, c: 0xffe45c, p: [x, -.3 - (i % 2) * .28, .4], s: .13 })), ...[-1, 0, 1].map(x => ({ g: cyl(.18, .18, .5), c: 0x41e0b2, p: [x, -.95, .4] }))]),
  bcell: () => merge([{ g: B, c: 0xffd6e4, s: 1.5 }, { g: B, c: 0xc792e8, p: [.15, .5, .7], s: [.95, .7, .85] }, face(1.48, 1.7, 'smile', -.35), ...[0, 1, 2, 3, 4, 5].map(i => { const a = i / 6 * TAU + .3; return { ...tip(['circle', 'tri', 'square'][i % 3], .8), c: SHAPE[['circle', 'tri', 'square'][i % 3]].c, p: [Math.cos(a) * 1.7, Math.sin(a) * 1.7, 0] }; })]),
  ribo: () => merge([{ g: blob((x, y, z) => smin(sdE(x, y, z, 0, .7, 0, 1.4, 1, 1), sdS(x, y, z, .7, 1.4, 0, .5), .3), [-1.8, -.5, -1.3], [1.8, 2.2, 1.3], 32, 0x9b7be0) }, { g: B, c: 0xc9b3ff, p: [0, -.7, 0], s: [1.25, .55, .9] }, { g: tube([[-3, -.05, .5], [-1, .02, .8], [1, -.05, .8], [3, .1, .5]], .1), c: 0xffd23e }, ...[0, 1, 2, 3].map(i => ({ g: BS, c: [0xff7a59, 0x4aa8ff, 0x41c9a2, 0xffd23e][i], p: [.2 + i * .38, 2 + Math.sin(i) * .25, .3], s: .24 }))]),
  nuc: () => merge([{ g: blob((x, y, z) => smin(Math.hypot(Math.max(Math.abs(x) - .55, 0), Math.max(Math.abs(y) - .45, 0), Math.max(Math.abs(z) - .15, 0)) - .22, sdS(x, y, z, .85, 0, 0, .3), .1), [-1, -.9, -.6], [1.3, .9, .6], 24, 0xffffff) }]),
  water: () => merge([{ g: blob((x, y, z) => smin(sdS(x, y, z, 0, -.2, 0, .85), sdC(x, y, z, [0, .2, 0], [0, 1.3, 0], .5, .08), .3), [-1.1, -1.3, -1.1], [1.1, 1.6, 1.1], 30, 0x58c4ff) }, face(.84, 1.05, 'smile', -.12)]),
  urea: () => merge([{ g: blob((x, y, z) => { let d = sdS(x, y, z, 0, 0, 0, .8); for (const [a, b, c] of [[-.75, -.35, 0], [.75, -.35, 0], [0, .85, 0]]) d = smin(d, sdS(x, y, z, a, b, c, .42), .16); return d; }, [-1.4, -1.1, -1], [1.4, 1.5, 1], 32, (x, y) => y > .75 ? 0xf0e08a : Math.abs(x) > .7 ? 0x6f7a2a : 0xa7a83a) }, face(.78, 1.05, 'mean')]),
  kidney: () => merge([{ g: blob((x, y, z) => { let d = sdE(x, y, z, 0, 0, 0, 1.05, 1.6, .75); d = smin(d, sdS(x, y, z, .35, .95, 0, .62), .3); d = smin(d, sdS(x, y, z, .35, -.95, 0, .62), .3); return Math.max(d, -sdS(x, y, z, 1.25, 0, 0, .62)); }, [-1.4, -1.9, -1], [1.4, 1.9, 1], 44, 0xb8433f) }, { g: tube([[.5, 0, 0], [1.1, -.15, 0], [1.25, -1.2, 0], [1.1, -2.5, 0]], .16), c: 0xffd23e }, { g: tube([[.45, .2, .1], [1.2, .35, .1], [2, .4, .1]], .13), c: 0xe8263c }, { g: tube([[.45, .05, -.15], [1.2, .1, -.15], [2, .05, -.15]], .13), c: 0x8a3a6a }, face(.76, 1.5, 'smile', .1)]),
  soma: () => merge([{ g: blob((x, y, z) => { let d = sdS(x, y, z, 0, 0, 0, .95); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + .3, r = 1.65 + .3 * Math.sin(i * 2.7); d = smin(d, sdC(x, y, z, [0, 0, 0], [Math.cos(a) * r, Math.sin(a) * r, Math.sin(i * 1.9) * .35], .42, .07), .22); } return d; }, [-2.2, -2.2, -1.1], [2.2, 2.2, 1.1], 46, (x, y) => Math.hypot(x, y) > 1.25 ? 0xb9a8f0 : 0xe6dcff) }, face(.93, 1.35)]),
  ...Object.fromEntries(['circle', 'tri', 'square'].flatMap(k => [
    ['virus_' + k, () => { const p = [{ g: B, c: 0x5140b8, s: 1.05 }]; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .17; p.push({ g: cyl(.09, .13, .55, 8), c: 0x8f7cf0, p: [Math.cos(a) * 1.25, Math.sin(a) * 1.25, 0], r: [0, 0, a - Math.PI / 2] }, { ...tip(k, .72), c: SHAPE[k].c, p: [Math.cos(a) * 1.62, Math.sin(a) * 1.62, 0], r: [0, 0, a - Math.PI / 2] }); } return merge([p, face(1.02, 1.5, 'mean')]); }],
    ['spike_' + k, () => merge([{ g: cyl(.2, .34, 1.5, 12), c: 0x8f7cf0, p: [0, .2, 0] }, { ...tip(k, 1.7), c: SHAPE[k].c, p: [0, 1.25, 0] }])]])),
  king: () => merge([{ g: blob((x, y, z) => sdS(x, y, z, 0, 0, 0, 2.9) + .14 * Math.sin(x * 2.4) * Math.sin(y * 2.4) * Math.sin(z * 2.4 + 1), [-3.3, -3.3, -3.3], [3.3, 3.3, 3.3], 40, (x, y) => (Math.sin(x * 2.1 + 1) * Math.cos(y * 2.3)) > .35 ? 0x6c4fd6 : 0x43309c) }, { g: cyl(1.75, 1.6, .75, 24), c: 0xffc928, p: [0, 2.85, .5] }, ...[-1.3, -.65, 0, .65, 1.3].map(x => ({ g: cone(.36, 1), c: 0xffc928, p: [x, 3.6, .5 + Math.sqrt(Math.max(0, 2.6 - x * x)) * .8] })), ...[-1, 0, 1].map(x => ({ g: B, c: [0xff5a5f, 0x41e0b2, 0xff5a5f][x + 1], p: [x, 2.85, .5 + Math.sqrt(3 - x * x)], s: .2 })), face(2.85, 3.6, 'mean', -.2)]),
  epi: () => merge([epiBody(0xffc4ae, 0xff9f8c), epiHair(0xfff0e0), face(1.02, 1.6)]),
  epiSick: () => merge([epiBody(0x9a86d8, 0x6f58b8), epiHair(0x7d6cc0), face(1.02, 1.6, 'sad'), ...[[-.8, -.75, .95], [.75, -.8, .95], [.95, .75, .85]].map(p => ({ g: BS, c: 0x3a2a90, p, s: .24 }))]),
  tcell: () => merge([{ g: blob((x, y, z) => { let d = sdS(x, y, z, 0, 0, 0, 1.45); for (let i = 0; i < 16; i++) { const a = i * 2.4, b = 1 - 2 * (i + .5) / 16, q = Math.sqrt(1 - b * b); d = smin(d, sdS(x, y, z, Math.cos(a) * q * 1.5, b * 1.5, Math.sin(a) * q * 1.5, .2), .15); } return d; }, [-1.9, -1.9, -1.9], [1.9, 1.9, 1.9], 40, 0x5aa9ff) }, { g: new T.TorusGeometry(1.38, .17, 8, 36), c: 0xff4a4a, p: [0, .62, 0], r: [Math.PI / 2, 0, 0], s: [1, 1, 1.3] }, { g: BS, c: 0xff4a4a, p: [1.5, .75, .2], s: .28 }, { g: tube([[1.5, .75, .2], [1.95, .5, .2], [2.2, .75, .2]], .1, 10), c: 0xff4a4a }, face(1.46, 1.8, 'smile', -.25)]),
  thermo: () => merge([{ g: blob((x, y, z) => smin(sdC(x, y, z, [0, -1, 0], [0, 1.7, 0], .42, .42), sdS(x, y, z, 0, -1.4, 0, .78), .2), [-1, -2.4, -1], [1, 2.4, 1], 40, 0xfff6ea) }, { g: B, c: 0xff4a4a, p: [0, -1.4, .3], s: .6 }, { g: cyl(.17, .17, 2.2), c: 0xff4a4a, p: [0, -.1, .34] }, ...[0, .5, 1, 1.5].map(y => ({ g: new T.BoxGeometry(.24, .06, .05), c: 0x4b1024, p: [.24, y, .36] })), face(.88, .8, 'wow', -1.35)]),
  bead: () => merge([{ g: BS, c: 0xffffff }])
};
const epiBody = (a, b) => ({ g: blob((x, y, z) => Math.hypot(Math.max(Math.abs(x) - .85, 0), Math.max(Math.abs(y) - .7, 0), Math.max(Math.abs(z) - .45, 0)) - .5, [-1.6, -1.4, -1.1], [1.6, 1.4, 1.1], 34, (x, y) => y < -.6 ? b : a) });
const epiHair = c => [...Array(7)].map((_, i) => ({ g: tube([[(i - 3) * .3, 1.05, .1], [(i - 3) * .33, 1.45, .1], [(i - 3) * .33 + .16, 1.8, .1]], .07, 8), c }));
function heartGeo() {
  const f = (x, y, z) => {
    let d = smin(sdE(x, y, z, .1, -.35, 0, 1.15, 1.35, .95), sdS(x, y, z, -.65, .55, 0, .75), .4);
    d = smin(d, sdS(x, y, z, .65, .6, -.05, .68), .4);
    const v = smin(sdC(x, y, z, [.05, .6, .1], [.05, 1.9, 0], .36, .33), sdC(x, y, z, [.05, 1.9, 0], [.95, 1.75, -.4], .33, .28), .25);
    return smin(d, Math.min(v, sdC(x, y, z, [-.75, .7, 0], [-.8, 2, 0], .27, .25)), .14);
  };
  return blob(f, [-1.8, -2, -1.3], [1.8, 2.5, 1.3], 46, (x, y) => y > 1.05 ? (x < -.45 ? 0x9c3b78 : 0xff6b5e) : 0xe0243b);
}
const geos = {};
const geo = n => geos[n] || (geos[n] = GEO[n]());
const SOLID = gum(), JELLY = gum({ opacity: .45, rim: 0xffffff, depthWrite: false });
const mesh = (n, m = SOLID) => new T.Mesh(geo(n), m);
/* ===== 2b. 第三至五章模型 ===== */
const lerpC = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t).getHex();
const taper = (pts, r0, r1, c, n = 70) => { /* 由粗變幼嘅軟管 */
  const cv = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), out = [];
  for (let i = 0; i <= n; i++) { const p = cv.getPoint(i / n); out.push({ g: BS, c: Array.isArray(c) ? lerpC(c[0], c[1], i / n) : c, p: [p.x, p.y, p.z], s: lerp(r0, r1, i / n) }); } return out;
};
const helmet = (y = .7, s = 1) => [{ g: new T.SphereGeometry(1, 22, 12, 0, TAU, 0, Math.PI / 2), c: 0xffd23e, p: [0, y, 0], s: [1.12 * s, .8 * s, 1.12 * s] }, { g: cyl(1.35 * s, 1.35 * s, .12, 26), c: 0xe0a800, p: [0, y, .1] }];
const capsule = (a, b, f) => merge([{ g: blob((x, y, z) => sdC(x, y, z, [-.75, 0, 0], [.75, 0, 0], .8, .8), [-1.8, -1, -1], [1.8, 1, 1], 34, x => x < 0 ? a : b) }, f]);
Object.assign(GEO, {
  eyeball: () => merge([{ g: B, c: 0xfff8f0, s: 1.6 }, { g: B, c: 0x2f9ec4, p: [0, 0, 1.3], s: [.86, .86, .36] }, { g: B, c: 0x1c0a14, p: [0, 0, 1.5], s: [.44, .44, .22] }, { g: BS, c: 0xffffff, p: [.24, .28, 1.66], s: .14 }, { g: tube([[0, -.2, -1.4], [.1, -.4, -2.2], [.4, -.6, -3]], .32, 20), c: 0xffd9a0 }, ...[[.9, .9, .9], [-1, .7, .95], [-.8, -1, .85]].map(p => ({ g: tube([p, [p[0] * 1.2, p[1] * 1.05, p[2] * .4], [p[0] * 1.1, p[1] * 1.1, -.2]], .035, 12), c: 0xff7a7a }))]),
  lensm: () => merge([{ g: B, c: 0x9be8ff, s: [1.5, 1.5, .8] }, face(.78, 1.5)]),
  irism: () => merge([{ g: new T.TorusGeometry(1.15, .5, 16, 40), c: 0x2f9ec4 }, ...[...Array(20)].map((_, i) => ({ g: B, c: i % 2 ? 0x57c4e6 : 0x1d7ea3, p: [Math.cos(i / 20 * TAU) * 1.15, Math.sin(i / 20 * TAU) * 1.15, .4], s: [.4, .07, .1], r: [0, 0, i / 20 * TAU] })), { g: cyl(.72, .72, .1, 30), c: 0x1c0a14, r: [Math.PI / 2, 0, 0] }]),
  hair: () => merge([{ g: blob((x, y, z) => smin(sdC(x, y, z, [0, -1.1, 0], [0, .5, 0], .62, .78), sdE(x, y, z, 0, .8, 0, .82, .22, .62), .2), [-1, -1.9, -1], [1, 1.2, 1], 34, (x, y) => y > .6 ? 0xffe2b0 : 0xffb08a) }, face(.72, 1.05, 'smile', -.05), ...[...Array(7)].map((_, i) => ({ g: cyl(.07, .08, .5 + .5 * Math.sin((i + .5) / 7 * Math.PI)), c: 0xfff6e0, p: [(i - 3) * .19, 1.15 + .22 * Math.sin((i + .5) / 7 * Math.PI), .18 * Math.abs(i - 3) * .5] }))]),
  cochlea: () => { const p = []; for (let i = 0; i <= 60; i++) { const t = i / 60, a = t * TAU * 2.6, r = lerp(1.9, .25, t); p.push([Math.cos(a) * r, Math.sin(a) * r, t * .9]); } return merge([taper([[3, -.6, -.1], [2.3, -.3, 0], ...p.filter((_, i) => i % 3 === 0)], .55, .2, [0xffd0b0, 0xff8fa8], 130), face(.75, .01)]); },
  turbine: () => merge([...[...Array(10)].map((_, i) => { const a = i / 10 * TAU; return { g: B, c: i % 2 ? 0xffc93e : 0xffa52e, p: [Math.cos(a) * 1.25, Math.sin(a) * 1.25, 0], s: [.62, .26, .3], r: [0, 0, a + .5] }; }), { g: new T.TorusGeometry(1.75, .16, 12, 48), c: 0xfff0c8 }, { g: B, c: 0xff7a45, s: [.72, .72, .6] }, face(.6, .95)]),
  synthase: () => merge([{ g: cyl(1.2, 1.2, .8, 24), c: 0xffa52e, p: [0, -1.5, 0] }, ...[...Array(8)].map((_, i) => ({ g: cyl(.2, .2, .95, 10), c: 0xffd98a, p: [Math.cos(i / 8 * TAU) * 1.15, -1.5, Math.sin(i / 8 * TAU) * 1.15] })), { g: cyl(.22, .22, 1.8), c: 0xfff3dd, p: [0, -.3, 0] }, ...[...Array(6)].map((_, i) => ({ g: B, c: i % 2 ? 0xff7a45 : 0xffb08a, p: [Math.cos(i / 6 * TAU) * .72, 1.1, Math.sin(i / 6 * TAU) * .72], s: [.62, .95, .62] })), { g: new T.BoxGeometry(7, .5, 2.4), c: 0xc9a2e8, p: [0, -1.5, 0], s: [.65, 1, 1] }]),
  atp: () => merge([{ g: B, c: 0xffe45c, s: .62 }, ...[.75, 1.3, 1.8].map((x, i) => ({ g: B, c: [0xff9a3d, 0xff7a45, 0xff5a4a][i], p: [x, .1 * i, 0], s: .34 })), face(.58, .8)]),
  lactate: () => merge([{ g: blob((x, y, z) => smin(sdS(x, y, z, 0, 0, 0, .85), Math.min(sdS(x, y, z, .75, .5, 0, .4), sdS(x, y, z, -.7, -.5, 0, .42)), .2), [-1.3, -1.1, -1], [1.3, 1.1, 1], 28, 0x9b6ad0) }, face(.82, 1.05, 'mean')]),
  bone: () => merge([{ g: blob((x, y, z) => { let d = sdC(x, y, z, [-1.7, 0, 0], [1.7, 0, 0], .48, .48); for (const k of [-1, 1]) d = smin(d, Math.min(sdS(x, y, z, k * 2, .45, 0, .62), sdS(x, y, z, k * 2, -.45, 0, .62)), .35); return d; }, [-2.9, -1.3, -.9], [2.9, 1.3, .9], 54, 0xfff3dc) }, face(.46, .9)]),
  boneEnd: () => blob((x, y, z) => { let d = sdE(x, y, z, 2.2, -1.5, 0, 4.2, 4.9, 2); d = smin(d, sdC(x, y, z, [2.5, -1.5, 0], [12, -1.5, 0], 3.3, 3), 1.2); return d + .07 * Math.sin(x * 1.7) * Math.sin(y * 1.9); }, [-2.6, -7, -3.7], [12, 4, 3.7], 62, (x, y, z) => (Math.sin(x * 2.4 + y) * Math.sin(y * 2.6)) > .55 ? 0xf0cfae : 0xfff0d8),
  trab: () => { const p = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [a, b] of [[[i, j, -1.2], [i + .15, j, 1.2]], [[-1.2, i, j], [1.2, i + .15, j]], [[i, -1.2, j], [i, 1.2, j + .15]]]) p.push(cap2(a, b, .17, 0xfff3dc)); return merge(p); },
  osteoblast: () => merge([{ g: blob((x, y, z) => Math.hypot(Math.max(Math.abs(x) - .7, 0), Math.max(Math.abs(y) - .6, 0), Math.max(Math.abs(z) - .5, 0)) - .6, [-1.5, -1.4, -1.3], [1.5, 1.4, 1.3], 30, 0x7fd0c4) }, face(1.08, 1.6, 'smile', -.2), helmet(.75, 1.05), { g: new T.BoxGeometry(.5, .35, .35), c: 0xfff3dc, p: [1.5, -.4, .5] }]),
  osteoclast: () => merge([{ g: blob((x, y, z) => { let d = sdE(x, y, z, 0, .2, 0, 1.9, 1.5, 1.2); for (let i = 0; i < 6; i++) d = smin(d, sdC(x, y, z, [(i - 2.5) * .6, -1, .1], [(i - 2.5) * .66, -1.7, .2], .26, .16), .15); return d; }, [-2.2, -2.1, -1.5], [2.2, 1.9, 1.5], 44, 0xe59ac0) }, ...[[-.9, .9], [0, 1.15], [.9, .9]].map(([x, y]) => ({ g: B, c: 0x9b5fc0, p: [x, y, .75], s: [.36, .32, .3] })), face(1.2, 1.9, 'wow', 0)]),
  stem: () => merge([{ g: B, c: 0xffd7e8, s: 1.2 }, { g: B, c: 0xf2a6cf, p: [0, .35, .62], s: [.7, .55, .5] }, face(1.2, 1.4, 'smile', -.3)]),
  wbc: () => merge([{ g: blob((x, y, z) => sdS(x, y, z, 0, 0, 0, 1.2) + .05 * Math.sin(x * 6) * Math.sin(y * 6) * Math.sin(z * 6), [-1.4, -1.4, -1.4], [1.4, 1.4, 1.4], 32, 0xfff3e6) }, ...[[-.5, .5], [.05, .72], [.55, .45]].map(([x, y]) => ({ g: B, c: 0xb18be8, p: [x, y, .85], s: [.34, .3, .28] })), face(1.17, 1.4, 'smile', -.25)]),
  nucleus: () => merge([{ g: B, c: 0x8a4fc0, s: .6 }, face(.56, .8, 'wow')]),
  rbcNuc: () => merge([{ g: B, c: 0xff6a6a, s: [1.1, 1.05, .9] }, { g: B, c: 0x8a4fc0, p: [.35, .45, .7], s: .42 }, face(.9, 1.25, 'smile', -.25)]),
  iron: () => merge([{ g: new T.DodecahedronGeometry(1), c: 0x9aa3b8 }, { g: B, c: 0xd2622e, p: [.55, .55, .3], s: .35 }, { g: B, c: 0xd2622e, p: [-.6, -.45, .4], s: .28 }, face(.86, 1.05)]),
  nest: () => merge([{ g: new T.TorusGeometry(1.75, .42, 14, 40), c: 0xfff0d8 }, ...[...Array(10)].map((_, i) => ({ g: B, c: 0xf0cfae, p: [Math.cos(i / 10 * TAU) * 1.75, Math.sin(i / 10 * TAU) * 1.75, .3], s: .22 }))]),
  hepa: () => blob((x, y, z) => Math.hypot(Math.max(Math.abs(x) - .72, 0), Math.max(Math.abs(y) - .72, 0), Math.max(Math.abs(z) - .5, 0)) - .5, [-1.35, -1.35, -1.1], [1.35, 1.35, 1.1], 24, 0xffffff),
  hepaf: () => merge([{ g: geo('hepa'), c: 0xc9604f }, face(1.02, 1.6)]),
  enz: () => merge([{ g: blob((x, y, z) => { const a = Math.atan2(y, x), r = Math.hypot(x, y); return Math.hypot(Math.max(r - .62 - .26 * Math.cos(a * 5 - Math.PI / 2 * 5), 0), z * 1.3) - .3; }, [-1.3, -1.3, -.5], [1.3, 1.3, .5], 34, 0x46d68a) }, face(.26, .95)]),
  drug: () => capsule(0xff5a5f, 0xfff3ee, face(.8, 1.25, 'mean')),
  abx: () => capsule(0x3f9be8, 0xffe45c, face(.8, 1.25, 'smile')),
  ammonia: () => merge([{ g: B, c: 0x2f9e8f, s: .95 }, ...[[-.85, -.5, .1], [.85, -.5, .1], [0, 1, 0]].map(p => ({ g: B, c: 0xd9fff6, p, s: .42 })), face(.92, 1.2, 'mean')]),
  endo: () => merge([{ g: blob((x, y, z) => { let d = sdS(x, y, z, 0, 0, 0, .9); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; d = smin(d, sdS(x, y, z, Math.cos(a) * 1.05, Math.sin(a) * 1.05, 0, .26), .12); } return d; }, [-1.5, -1.5, -1], [1.5, 1.5, 1], 34, 0x8a5fd0) }, face(.88, 1.2, 'mean')]),
  tdot: () => merge([{ g: BS, c: 0xc9a2ff, s: .3 }]),
  bifido: () => merge([{ g: blob((x, y, z) => smin(sdC(x, y, z, [0, -.9, 0], [0, .1, 0], .55, .6), Math.min(sdC(x, y, z, [0, .1, 0], [-.8, 1, 0], .55, .48), sdC(x, y, z, [0, .1, 0], [.8, 1, 0], .55, .48)), .2), [-1.5, -1.7, -.8], [1.5, 1.7, .8], 36, 0x4fdc9f) }, face(.6, 1.1, 'smile', -.05)]),
  fibre: () => merge([{ g: tube([[-.7, -.3, 0], [-.3, .2, .1], [.2, -.15, 0], [.7, .3, .1]], .16, 18), c: 0x9bd13a }]),
  fart: () => merge([{ g: blob((x, y, z) => { let d = 9; for (const [a, b, r] of [[0, 0, 1], [-.95, -.2, .75], [.95, -.15, .78], [-.45, .65, .7], [.5, .7, .68]]) d = smin(d, sdS(x, y, z, a, b, 0, r), .15); return d; }, [-1.9, -1.2, -1.2], [1.9, 1.6, 1.2], 38, 0xc9d86a) }, face(.98, 1.4, 'wow')]),
  epig: () => merge([{ g: tube([[-.75, 2.4, 0], [-.75, .6, 0], [-.75, -2.2, 0]], .62, 30), c: 0x9bdcd6 }, { g: tube([[.75, 2.4, 0], [.75, .3, 0], [.75, -2.2, 0]], .62, 30), c: 0xff9f8c }, { g: B, c: 0xffd23e, p: [-.35, 1.35, .65], s: [1.05, .2, .6], r: [0, 0, .35] }, face(.72, .9, 'smile', .4)]),
  sweat: () => merge([{ g: blob((x, y, z) => Math.hypot(Math.max(Math.abs(x) - 1.5, 0), Math.max(Math.abs(y + 1) - .35, 0), Math.max(Math.abs(z) - .7, 0)) - .35, [-2.1, -2, -1.3], [2.1, 0, 1.3], 40, 0xffc4a3) }, { g: geo('water'), p: [-.8, .7, 0], s: .7 }, { g: geo('water'), p: [.85, 1.05, 0], s: .55 }]),
  shoe: () => merge([{ g: blob((x, y, z) => smin(sdE(x, y, z, .5, -.1, 0, 2, .85, .95), sdC(x, y, z, [-.8, .1, 0], [-.85, 1.7, 0], .85, .78), .5), [-2.2, -1.2, -1.3], [2.8, 2.8, 1.3], 48, (x, y) => y > 1.9 ? 0xffffff : x > 1.6 ? 0xffffff : 0x3f9be8) }, { g: blob((x, y, z) => Math.max(sdE(x, y, z, .45, -.45, 0, 2.2, .75, 1.1), y + .35), [-2, -1.4, -1.3], [2.9, 0, 1.3], 40, 0xfff3ee) }, ...[0, .45, .9].map(x => ({ g: new T.BoxGeometry(.12, .1, .9), c: 0xffd23e, p: [x, .62 - x * .2, 0] })), face(.98, 1.1, 'smile', .1)]),
  cake: () => merge([{ g: cyl(3, 3.05, 1.5, 44), c: 0xfff0d8, p: [0, -.2, 0] }, { g: cyl(3.08, 3.08, .34, 44), c: 0xff8fb0, p: [0, .55, 0] }, ...[...Array(18)].map((_, i) => ({ g: B, c: 0xff8fb0, p: [Math.cos(i / 18 * TAU) * 3, .35 - (i % 3) * .14, Math.sin(i / 18 * TAU) * 3], s: [.34, .42, .2], r: [0, -i / 18 * TAU + Math.PI / 2, 0] })), { g: cyl(3.7, 3.7, .18, 44), c: 0x3f9be8, p: [0, -1.05, 0] }, face(3.06, 2.1, 'smile', -.25)]),
  candle: () => merge([{ g: cyl(.13, .13, 1.1, 12), c: 0x6db8ff }, ...[-.3, 0, .3].map(y => ({ g: new T.TorusGeometry(.13, .035, 6, 14), c: 0xffffff, p: [0, y, 0], r: [Math.PI / 2, .3, 0] }))]),
  flame: () => merge([{ g: blob((x, y, z) => smin(sdS(x, y, z, 0, 0, 0, .26), sdC(x, y, z, [0, .1, 0], [0, .65, 0], .16, .02), .1), [-.4, -.4, -.4], [.4, .8, .4], 20, (x, y) => y > .2 ? 0xff9a2e : 0xffe45c) }]),
  blast: () => merge([{ g: blob((x, y, z) => { const a = Math.atan2(y, x), r = Math.hypot(x, y); return Math.hypot(Math.max(r - .7 - .32 * Math.cos(a * 9), 0), z * 1.2) - .22; }, [-1.4, -1.4, -.5], [1.4, 1.4, .5], 40, 0xff3b3b) }, face(.2, 1.1, 'mean')]),
  noisewall: () => merge([...Array(9)].map((_, i) => ({ g: geo('blast'), c: i % 2 ? 0xff3b3b : 0xff7a2e, p: [(i - 4) * 2, Math.sin(i * 2) * .3, 0], s: 1.25, r: [0, 0, i] }))),
  muffs: () => merge([{ g: tube([[-1.5, 0, 0], [-1.3, 1.3, 0], [0, 1.95, 0], [1.3, 1.3, 0], [1.5, 0, 0]], .15, 40), c: 0xfff3dd }, ...[-1, 1].map(k => ({ g: B, c: 0xff5a5f, p: [k * 1.45, -.2, 0], s: [.42, .72, .62] }))]),
  glasses: () => merge([{ g: new T.LatheGeometry([...[0, .5, 1, 1.5, 2, 2.6].map(r => new T.Vector2(r + .001, -.16 - .07 * r * r)), ...[2.6, 2, 1.5, 1, .5, 0].map(r => new T.Vector2(r + .001, .16 + .07 * r * r))], 44).rotateZ(Math.PI / 2), c: 0xbfefff }, { g: new T.TorusGeometry(2.62, .16, 10, 44), c: 0x3a57a8, r: [0, Math.PI / 2, 0] }]),
  ...Object.fromEntries([...Array(8)].map((_, i) => ['note_' + i, () => { const cyc = lerp(1.2, 5.2, i / 7), h = new T.Color().setHSL(lerp(.62, .02, i / 7), .85, .6).getHex(); return merge([{ g: tube([...Array(61)].map((_, k) => [(k / 60 - .5) * 1.9, Math.sin(k / 60 * cyc * TAU) * .42, Math.cos(k / 60 * cyc * TAU) * .16]), .11, 150), c: h }]); }]))
});
/* ===== 3. 身體管道、粒子、實體 ===== */
/* t：0 血管 1 肺泡 2 胃 3 小腸 4 神經軸突 5 細胞核 */
const WALL = {
  lung:   { R: 10.5, amp: .5, t: 1, c1: 0xff9f97, c2: 0xc2183a, fog: 0xffa892 },
  artery: { R: 9.2, amp: .55, t: 0, c1: 0xe0364a, c2: 0x9a1230, fog: 0xa01530 },
  valve:  { R: 9.6, amp: .7, t: 0, c1: 0xc92640, c2: 0x7c0c2a, fog: 0x8a1029 },
  muscle: { R: 10, amp: .6, t: 0, c1: 0xb93350, c2: 0x7a1838, fog: 0x7d1a3a },
  vein:   { R: 9.8, amp: .9, t: 0, c1: 0x9a2648, c2: 0x5c1236, fog: 0x64143a },
  wound:  { R: 11.5, amp: 1.1, t: 0, c1: 0xe8604c, c2: 0xa82a34, fog: 0xe0705a },
  gullet: { R: 8.6, amp: .6, t: 3, c1: 0xf08a78, c2: 0xb8484a, fog: 0xb0444a },
  stomach:{ R: 12, amp: 1, t: 2, c1: 0xf0986a, c2: 0xa8432c, fog: 0xc9672f },
  gut:    { R: 11, amp: .7, t: 3, c1: 0xffab8f, c2: 0xd8604f, fog: 0xe58068 },
  nucleus:{ R: 26, amp: 1.5, t: 5, c1: 0x1d8f8a, c2: 0x0a4a55, fog: 0x0d5560 },
  axon:   { R: 8.6, amp: .3, t: 4, c1: 0x3f6fd6, c2: 0x1b2f7a, fog: 0x1c3a94 },
  tubule: { R: 11.5, amp: .6, t: 3, c1: 0xe59a4c, c2: 0xa85a22, fog: 0xc27a34 },
  cortex: { R: 27, amp: 2.4, t: 0, c1: 0xb05a86, c2: 0x6e2f5c, fog: 0x8a4272 },
  airway: { R: 14.5, amp: .8, t: 3, c1: 0xffa3ae, c2: 0xd0607c, fog: 0xdd7f96 },
  cochlea:{ R: 12.5, amp: .7, t: 3, c1: 0x6fd0bd, c2: 0x26807c, fog: 0x43a398 },
  synapse:{ R: 24, amp: 2, t: 5, c1: 0x5a4fb0, c2: 0x2a2468, fog: 0x3a3a90 }
};
const NODE = 120;                       /* 神經「蘭氏結」之間嘅距離 */
const lin = h => new T.Color(h);
const wallU = {
  uBx: U.uBx, uBy: U.uBy, uTime: U.uTime, uS: { value: 0 }, uPulse: { value: 0 }, uSB: { value: -999 }, uK: { value: 0 },
  uGA: { value: new T.Vector3(9, .5, 0) }, uGB: { value: new T.Vector3(9, .5, 0) },
  c1A: { value: lin(0) }, c2A: { value: lin(0) }, c1B: { value: lin(0) }, c2B: { value: lin(0) },
  fogColor: { value: lin(0) }, fogNear: { value: 1 }, fogFar: { value: 2 }
};
const RINGS = 120, SIDES = 88, DS = 1.25, BACK = 16;
const wall = (() => {
  const P = [], I = [];
  for (let j = 0; j <= RINGS; j++) for (let i = 0; i <= SIDES; i++) {
    P.push(i / SIDES * TAU, j, 0);
    if (i < SIDES && j < RINGS) { const k = j * (SIDES + 1) + i, m = k + SIDES + 1; I.push(k, k + 1, m, k + 1, m + 1, m); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const m = new T.ShaderMaterial({
    uniforms: wallU, side: T.DoubleSide, fog: true,
    vertexShader: `uniform float uS, uTime, uPulse, uSB; uniform vec3 uGA, uGB, uBx, uBy;
    varying vec2 vQ; varying vec3 vN, vW; varying float vT, vH; varying float vFogDepth;
    float shape(float ty, float th, float s) {
      if (ty < .5) return 0.;
      if (ty < 1.5) return .9 * abs(sin(th * 3.5 + sin(s * .09))) * abs(sin(s * .17));
      if (ty < 2.5) { float w = abs(sin(th * 5. + sin(s * .07) * 1.6 + sin(s * .031) * 2.)); return -1.9 * pow(1. - w, 1.6) + .5 * sin(uTime * 1.1 + s * .06); }
      if (ty < 3.5) return -1.1 * pow(abs(sin(s * .13)), 8.) + .3 * sin(uTime * 1.6 - s * .15);
      if (ty < 4.5) { float d = abs(mod(s + ${NODE / 2}., ${NODE}.) - ${NODE / 2}.); return -1.7 * exp(-d * d * .03); }
      return 1.4 * sin(th * 4. + s * .05) * sin(s * .06);
    }
    float rad(float th, float s) {
      float t = smoothstep(uSB - 10., uSB + 10., s);
      float w = sin(th * 3. + s * .11) * .5 + sin(th * 2. - s * .07 + 1.7) * .5;
      return mix(uGA.x, uGB.x, t) + mix(uGA.y, uGB.y, t) * w + mix(shape(uGA.z, th, s), shape(uGB.z, th, s), t) + uPulse * .45 * exp(-pow(fract((s - uS) * .012 - uTime * .0) , 2.) * 3.);
    }
    void main() {
      float th = position.x, s = floor(uS / ${DS}) * ${DS} - ${BACK}. + position.y * ${DS};
      float r = rad(th, s), e = .05, rt = (rad(th + e, s) - r) / e, rs = (rad(th, s + e * 4.) - r) / (e * 4.);
      vec3 er = vec3(cos(th), sin(th), 0.), et = vec3(-sin(th), cos(th), 0.);
      vN = normalize(-er + et * rt / r - vec3(0., 0., 1.) * rs);
      vQ = vec2(th, s); vT = smoothstep(uSB - 10., uSB + 10., s); vH = r - mix(uGA.x, uGB.x, vT);
      vec3 mvPosition = er * r + vec3(0., 0., uS - s);
      ${BEND}
      vW = mvPosition;
      vec4 v = viewMatrix * vec4(mvPosition, 1.); vFogDepth = -v.z;
      gl_Position = projectionMatrix * v;
    }`,
    fragmentShader: `uniform vec3 c1A, c2A, c1B, c2B, fogColor; uniform float fogNear, fogFar, uTime, uS, uPulse, uK; uniform vec3 uGA, uGB;
    varying vec2 vQ; varying vec3 vN, vW; varying float vT, vH, vFogDepth;
    vec2 hash(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
    vec2 vor(vec2 p, float n) {
      vec2 i = floor(p), f = fract(p); float a = 9., b = 9.;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
        vec2 g = vec2(x, y), c = i + g; c.x = mod(c.x, n); c.y = mod(c.y, 997.);
        vec2 o = .5 + .36 * sin(uTime * .35 + 6.2831 * hash(c)); float d = length(g + o - f);
        if (d < a) { b = a; a = d; } else if (d < b) b = d;
      }
      return vec2(a, b);
    }
    void tex(float ty, vec3 c1, vec3 c2, out vec3 col, out float h, out vec3 emi) {
      float th = vQ.x / 6.28318, s = vQ.y; emi = vec3(0.); h = 0.; col = c1;
      if (ty < .5) { vec2 v = vor(vec2(th * 15., s * .2), 15.); float e = smoothstep(.0, .2, v.y - v.x), n = smoothstep(.24, .06, v.x);
        h = e * .35 + n * .3; col = mix(c2, c1, e); col = mix(col, c2, n * .55); }
      else if (ty < 1.5) { vec2 v = vor(vec2(th * 9., s * .12), 9.); float e = smoothstep(.02, .22, v.y - v.x);
        h = (1. - v.x) * 1.5; col = mix(c2, c1, e); col += .16 * smoothstep(.5, .0, v.x); emi = c1 * .12 * e; }
      else if (ty < 2.5) { vec2 v = vor(vec2(th * 44., s * .7), 44.); float p = smoothstep(.22, .1, v.x);
        col = mix(c2, c1, smoothstep(-1.8, .9, vH)); col = mix(col, c2 * .7, p * .7); h = -p * .12; }
      else if (ty < 3.5) { vec2 v = vor(vec2(th * 34., s * .55), 34.); h = (1. - v.x) * .5; col = mix(c1, c2, smoothstep(.25, .75, v.x)); }
      else if (ty < 4.5) { float d = abs(mod(s + ${NODE / 2}., ${NODE}.) - ${NODE / 2}.), nd = exp(-d * d * .02);
        float l = abs(sin(vQ.x * 9.)); h = l * .3; col = mix(c2, c1, .35 + .65 * l);
        float z = fract(s * .012 + uTime * 1.3); emi = vec3(.35, .75, 1.) * (pow(z, 9.) * (.25 + .75 * smoothstep(.75, 1., l)) + .5 * pow(fract(s * .03 + uTime * 2.1 + floor(vQ.x * 2.8648) * .37), 12.) * smoothstep(.9, 1., l)) + vec3(1., .72, .12) * nd * (.55 + .3 * sin(uTime * 9.));
        float seg = step(.5, fract(s * .1)); col *= .92 + .08 * seg; }
      else { vec2 v = vor(vec2(th * 12., s * .07), 12.); float p = smoothstep(.3, .22, v.x), q = smoothstep(.2, .1, v.x);
        col = mix(c1, c2, .3 * vH + .3); col = mix(col, c1 * 1.5, p); col = mix(col, c2 * .35, q); h = p * .4 - q * .8; }
    }
    void main() {
      vec3 ca, cb, ea, eb, col, emi; float ha, hb, h;
      if (vT < .001) { tex(uGA.z, c1A, c2A, col, h, emi); }
      else if (vT > .999) { tex(uGB.z, c1B, c2B, col, h, emi); }
      else { tex(uGA.z, c1A, c2A, ca, ha, ea); tex(uGB.z, c1B, c2B, cb, hb, eb); col = mix(ca, cb, vT); h = mix(ha, hb, vT); emi = mix(ea, eb, vT); }
      vec3 N = normalize(vN), dx = dFdx(vW), dy = dFdy(vW), r1 = cross(dy, N), r2 = cross(N, dx);
      float det = dot(dx, r1), fade = smoothstep(75., 18., vFogDepth);
      vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2) * fade; N = normalize(abs(det) * N - g * 1.1 + 1e-6 * N);
      vec3 V = normalize(cameraPosition - vW), L = normalize(cameraPosition + vec3(-2., 5., -6.) - vW);
      float df = .42 + .75 * max(dot(N, L), 0.), sp = pow(max(dot(reflect(-L, N), V), 0.), 26.), fr = pow(1. - max(dot(N, V), 0.), 3.);
      vec3 c = col * df * (1. + uPulse * .18) + vec3(1., .85, .78) * sp * .38 * (1. - uK) * fade + col * fr * .35 + emi;
      gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
      gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, smoothstep(fogNear, fogFar, vFogDepth));
    }`
  });
  m.uniforms = wallU;
  const o = new T.Mesh(g, m); o.frustumCulled = false; sceneRun.add(o); return o;
})();
let wallA = WALL.artery, wallB = WALL.artery;
function setWall(k, s, now) {
  wallA = now ? WALL[k] : wallB; wallB = WALL[k];
  wallU.uGA.value.set(wallA.R, wallA.amp, wallA.t); wallU.uGB.value.set(wallB.R, wallB.amp, wallB.t);
  wallU.c1A.value.set(wallA.c1); wallU.c2A.value.set(wallA.c2); wallU.c1B.value.set(wallB.c1); wallU.c2B.value.set(wallB.c2);
  wallU.uSB.value = now ? s - 999 : s;
  if (now) sceneRun.fog.color.set(WALL[k].fog);
}
const tubeR = s => lerp(wallA.R, wallB.R, smooth(wallU.uSB.value - 10, wallU.uSB.value + 10, s));

/* 粒子 */
const PN = 520, pt = { x: new Float32Array(PN * 3), c: new Float32Array(PN * 3), z: new Float32Array(PN), v: new Float32Array(PN * 3), l: new Float32Array(PN), m: new Float32Array(PN), i: 0 };
const pts = (() => {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pt.x, 3)); g.setAttribute('col', new T.BufferAttribute(pt.c, 3)); g.setAttribute('sz', new T.BufferAttribute(pt.z, 1));
  const m = new T.ShaderMaterial({
    uniforms: { uBx: U.uBx, uBy: U.uBy, uH: { value: 800 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `uniform vec3 uBx, uBy; uniform float uH; attribute vec3 col; attribute float sz; varying vec3 vC;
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

/* 背景漂浮細胞（會俾潛艇撞開） */
let drift = null;
const dm = new T.Object3D(), dc = new T.Color();
function setDrift(name, n, o = {}) {
  if (drift) { sceneRun.remove(drift.mesh); drift.mesh.dispose(); drift = null; }
  if (!name) return;
  const im = new T.InstancedMesh(geo(name), o.mat || SOLID, n); im.frustumCulled = false; sceneRun.add(im);
  drift = { mesh: im, min: o.min ?? 4.5, sc: o.sc ?? [.7, 1], sp: o.sp ?? .45, flow: o.flow || 0, list: [...Array(n)].map(() => ({ rel: rnd(-5, 120), a: rnd(TAU), r: rnd(0, 1), rx: rnd(TAU), ry: rnd(TAU), w: rnd(.3, 1.2), s: rnd(...(o.sc ?? [.7, 1])), px: 0, py: 0, v: rnd(.7, 1.2) })) };
  drift.list.forEach((d, i) => im.setColorAt(i, o.cols ? dc.set(pick(o.cols)) : dc.setHSL(0, 0, rnd(.62, 1))));
}
function stepDrift(dt) {
  if (!drift) return;
  drift.list.forEach((d, i) => {
    d.rel -= (R.speed * (1 - drift.sp * d.v * .8) + drift.flow * d.v) * dt;
    if (d.rel < -14) { d.rel += rnd(125, 135); d.a = rnd(TAU); d.r = Math.random(); d.px = d.py = 0; }
    const rr = lerp(drift.min, tubeR(R.s + d.rel) - 1.4, d.r);
    let x = Math.cos(d.a) * rr + d.px, y = Math.sin(d.a) * rr + d.py;
    if (Math.abs(d.rel) < 2.4) { const dx = x - R.x, dy = y - R.y, q = Math.hypot(dx, dy); if (q < 2.3) { d.px += dx / (q || 1) * dt * 26; d.py += dy / (q || 1) * dt * 26; d.w += dt * 4; } }
    d.rx += d.w * dt; d.ry += d.w * .7 * dt; d.w = damp(d.w, .7, .5, dt);
    const near = d.rel < 0 ? smooth(3, 7, Math.hypot(x - cam.position.x, y - cam.position.y) + (d.rel < -8 ? 4 : 0)) : 1;
    dm.position.set(x, y, -d.rel); dm.rotation.set(d.rx, d.ry, 0); dm.scale.setScalar(d.s * Math.max(.001, near)); dm.updateMatrix(); drift.mesh.setMatrixAt(i, dm.matrix);
  });
  drift.mesh.instanceMatrix.needsUpdate = true;
}

function add(name, o) {
  const e = Object.assign({ s: 0, x: 0, y: 0, r: 1.2, spin: 0, t: 0, live: true, scale: 1 }, o);
  e.m = o.obj || mesh(name, o.mat || SOLID); e.m.scale.setScalar(e.scale); e.name = name;
  if (o.rot) e.m.rotation.set(...o.rot);
  e.m.position.set(e.x, e.y, -(e.s - R.s)); sceneRun.add(e.m); R.ents.push(e); return e;
}
function kill(e) { if (!e.live) return; e.live = false; sceneRun.remove(e.m); }
const at = (s, fn) => R.q.push([s, fn]);
const onWall = (s, a, inset = 0) => { const r = tubeR(s) - inset; return [Math.cos(a) * r, Math.sin(a) * r]; };

/* 3D 位置 → 螢幕位置 */
const pv = new T.Vector3();
function project(x, y, z) { const b = bend(-z); pv.set(x + b[0], y + b[1], z).project(cam); return [(pv.x * .5 + .5) * W, (-pv.y * .5 + .5) * H, pv.z < 1]; }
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
  star(i) { tone(hz(5 + i * 2, 392), .5, 'triangle', .22); tone(hz(7 + i * 2, 784), .4, 'sine', .08); }
};
/* 每關一段循環旋律 */
const song = { on: false, next: 0, i: 0, c: null };
const SONGS = {
  hub: { bpm: 84, root: 196, bass: [0, -1, 0, 2], arp: [0, 2, 4, 5, 4, 2, 3, 2], v: .06 }, flow: { bpm: 118, root: 220, bass: [0, 0, 3, 2], arp: [0, 4, 2, 5, 3, 5, 4, 2], v: .06 },
  fight: { bpm: 136, root: 185, bass: [0, 0, -2, -1], arp: [0, 0, 5, 3, 0, 4, 3, 2], v: .06 }, belly: { bpm: 104, root: 174, bass: [0, 2, -1, 1], arp: [0, 3, 1, 4, 2, 5, 3, 1], v: .06 },
  sort: { bpm: 122, root: 196, bass: [0, 3, 1, 2], arp: [0, 3, 5, 3, 1, 4, 5, 4], v: .055 }, mind: { bpm: 76, root: 233, bass: [0, 1, 3, 2], arp: [0, 2, 5, 7, 5, 4, 2, 4], v: .045 }, final: { bpm: 148, root: 165, bass: [0, -1, -2, 1], arp: [0, 5, 0, 4, 0, 3, 5, 7], v: .06 },
  dna: { bpm: 96, root: 165, bass: [0, 2, 3, 1], arp: [], v: .05 }, zap: { bpm: 158, root: 208, bass: [0, 0, 2, 3], arp: [0, 5, 2, 7, 4, 5, 7, 9], v: .055 }
};
function playSong(k) { song.c = SONGS[k]; song.i = 0; song.on = !!k; if (ac) song.next = ac.currentTime + .1; }
setInterval(() => {
  if (!ac || !song.on || !song.c || ac.state !== 'running' || document.hidden) return;
  const c = song.c, st = 30 / c.bpm; if (song.next < ac.currentTime - 1) song.next = ac.currentTime;
  while (song.next < ac.currentTime + .15) {
    const w = song.next - ac.currentTime, i = song.i++, bar = Math.floor(i / 16) % 4;
    if (i % 4 === 0) tone(hz(c.bass[bar], c.root / 2), st * 3.4, 'triangle', .2, 1, w, musicBus);
    if (i % 8 === 0) for (const k of [0, 2, 4]) tone(hz(c.bass[bar] + k, c.root), st * 8, 'sine', .035, 1, w, musicBus);
    if (c.arp.length && (i % 2 === 0 || Math.floor(i / 32) % 2)) tone(hz(c.arp[i % 8] + c.bass[bar], c.root * 2), st * 1.4, 'triangle', c.v, 1, w, musicBus);
    song.next += st;
  }
}, 40);
const starSvg = y => `<svg viewBox="0 0 24 24" class="${y ? 'y' : ''}" aria-hidden="true"><path d="M12 1.8l3 6.6 7.200.8-5.400 4.900 1.500 7.100L12 17.600l-6.300 3.600 1.500-7.100L1.800 9.200 9 8.400z"/></svg>`;
const ICON = { on: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zM16.500 9a4 4 0 010 6M19 6.500a8 8 0 010 11"/></svg>', off: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zM17 9.500l5 5M22 9.500l-5 5"/></svg>', pause: '<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>' };
const bloodSvg = m => `<svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true"><ellipse cx="50" cy="53" rx="46" ry="44" fill="#a3142c"/><ellipse cx="50" cy="49" rx="46" ry="44" fill="#ee3247"/><ellipse cx="50" cy="51" rx="31" ry="29" fill="#cf1f38"/><path d="M12 38Q22 14 48 11" stroke="#ff8d8d" stroke-width="6" fill="none" stroke-linecap="round"/><g fill="#3a0d1c"><ellipse cx="38" cy="47" rx="5.500" ry="${m === 'wow' ? 8.5 : 7}"/><ellipse cx="62" cy="47" rx="5.500" ry="${m === 'wow' ? 8.5 : 7}"/></g><circle cx="40" cy="44" r="2.200" fill="#fff"/><circle cx="64" cy="44" r="2.200" fill="#fff"/><ellipse cx="29" cy="58" rx="5" ry="3" fill="#ff8fa0"/><ellipse cx="71" cy="58" rx="5" ry="3" fill="#ff8fa0"/>${m === 'wow' ? '<ellipse cx="50" cy="63" rx="5.500" ry="7" fill="#3a0d1c"/>' : m === 'worry' ? '<path d="M42 66q8-8 16 0M30 36l10-3M70 36l-10-3" stroke="#3a0d1c" stroke-width="3.500" fill="none" stroke-linecap="round"/>' : '<path d="M41 60q9 10 18 0" stroke="#3a0d1c" stroke-width="3.500" fill="none" stroke-linecap="round"/>'}</svg>`;

const hubG = new T.Group(), organs = {}; sceneHub.background = new T.Color(0xffc3a8); sceneHub.add(hubG);
function buildBody() {
  const f = (x, y, z) => {
    const X = Math.abs(x); let d = sdE(x, y, z, 0, 7.35, 0, 1.95, 1.9, 1.7); d = smin(d, sdC(x, y, z, [0, 5.9, 0], [0, 5, 0], .7, .8), .4);
    let t = sdE(x, y, z, 0, 3.7, 0, 2.15, 2, 1.35); t = smin(t, sdE(x, y, z, 0, 1.4, .05, 1.9, 1.9, 1.35), .7); t = smin(t, sdE(x, y, z, 0, -.5, 0, 1.95, 1.3, 1.25), .6); d = smin(d, t, .45);
    let a = sdC(X, y, z, [1.85, 4.8, 0], [3.2, 2.5, .1], .72, .56); a = smin(a, sdC(X, y, z, [3.2, 2.5, .1], [4.25, .4, .4], .54, .44), .2); a = smin(a, sdE(X, y, z, 4.42, -.1, .45, .55, .68, .45), .2); d = smin(d, a, .4);
    let l = sdC(X, y, z, [.98, -1, 0], [1.12, -4.6, .1], .98, .74); l = smin(l, sdC(X, y, z, [1.12, -4.6, .1], [1.18, -7.9, 0], .72, .56), .25); l = smin(l, sdE(X, y, z, 1.25, -8.35, .45, .72, .5, 1.1), .3); return smin(d, l, .35);
  };
  const g = blob(f, [-5.3, -9.2, -2], [5.3, 9.6, 2], 104, 0xff8a76);
  const pre = new T.Mesh(g, new T.MeshBasicMaterial({ colorWrite: false })); pre.renderOrder = 5;
  const skin = new T.Mesh(g, gum({ opacity: .26, rim: 0xffb9a6, rimP: 1.7, shine: 90, spec: 0xffffff })); skin.material.depthFunc = T.LessEqualDepth; skin.renderOrder = 6;
  hubG.add(pre, skin);
  const org = (k, g, col, p = [0, 0, 0], s = 1) => { const m = new T.Mesh(g, gum({ rim: 0xffc0b0, emissive: 0x000000 })); m.position.set(...p); m.scale.setScalar(s); m.userData.s = s; hubG.add(m); (organs[k] ||= []).push(m); return m; };
  org('lung', blob((x, y, z) => { const X = Math.abs(x); return sdE(X, y, z, .98, 3.95, 0, .78, 1.5, .72) + .03 * Math.sin(y * 6); }, [-2, 2.3, -.9], [2, 5.6, .9], 50, 0xff8f9a));
  org('lung', heartGeo(), 0, [.12, 3.7, .72], .52);
  org('liver', blob((x, y, z) => smin(sdE(x, y, z, -.75, 2.25, .2, 1, .6, .6), sdE(x, y, z, .1, 2.45, .25, .7, .35, .45), .4), [-2, 1.4, -.6], [1, 3.1, 1], 34, 0xa8404a));
  org('stomach', blob((x, y, z) => { let d = sdC(x, y, z, [.15, 2.75, .45], [.8, 2.35, .5], .16, .55); d = smin(d, sdC(x, y, z, [.8, 2.35, .5], [.85, 1.75, .55], .58, .5), .25); return smin(d, sdC(x, y, z, [.85, 1.75, .55], [.1, 1.45, .55], .46, .2), .25); }, [-.4, .9, -.3], [1.7, 3.1, 1.3], 40, 0xffb04a));
  org('pancreas', blob((x, y, z) => sdC(x, y, z, [-.75, 1.15, .75], [.75, 1.25, .6], .3, .13) + .05 * Math.sin(x * 11) * Math.sin(y * 9), [-1.3, .6, .2], [1.1, 1.7, 1.3], 40, 0xffe04a));
  const gutPts = []; for (let r = 0; r < 4; r++) for (let i = 0; i <= 4; i++) { const u = r % 2 ? 4 - i : i; gutPts.push([(u / 4 - .5) * 1.7, .45 - r * .42 + Math.sin(u * 2 + r) * .1, .62 + Math.sin(u * 1.7 + r * 2) * .12]); }
  org('gut', merge([{ g: tube(gutPts, .2, 140), c: 0xff9ab0 }]));
  org('gut', merge([{ g: tube([[-1.15, -.95, .5], [-1.25, 0, .5], [-1.15, .8, .5], [0, .82, .45], [1.15, .8, .5], [1.25, 0, .5], [1.05, -.9, .5], [.2, -1.2, .4]], .25, 80), c: 0xd9688a }]));
  org('brain', blob((x, y, z) => sdE(x, y, z, 0, 7.75, -.1, 1.45, 1.05, 1.15) + .07 * Math.sin(x * 7 + Math.sin(y * 5) * 1.5) * Math.sin(y * 7 + Math.sin(z * 4) * 2) + .12 * Math.exp(-x * x * 60), [-1.7, 6.4, -1.5], [1.7, 9, 1.3], 56, 0xffb3c8));
  org('hand', merge([{ g: tube([[0, 6.6, -.5], [0, 4.5, -.75], [0, 2, -.8], [0, -.6, -.7]], .16, 40), c: 0xffe45c }, { g: tube([[0, 4.9, -.7], [1.6, 4.7, 0], [3.1, 2.6, .15], [4.1, .7, .45], [4.45, -.3, .6]], .11, 50), c: 0xffe45c }, { g: tube([[0, 4.9, -.7], [-1.6, 4.7, 0], [-3.1, 2.6, .15], [-4.1, .7, .45]], .08, 50), c: 0xffe45c }, { g: tube([[0, -.6, -.7], [.9, -1.6, 0], [1.1, -4.6, .1], [1.15, -7.6, 0]], .08, 40), c: 0xffe45c }, { g: tube([[0, -.6, -.7], [-.9, -1.6, 0], [-1.1, -4.6, .1], [-1.15, -7.6, 0]], .08, 40), c: 0xffe45c }]));
  org('knee', merge([{ g: tube([[.1, 3, .1], [.4, -.2, -.1], [1, -2, .1], [1.25, -4.5, .3], [1.25, -7.5, .1]], .13, 60), c: 0xe8263c }, { g: tube([[.1, 3, .1], [-.4, -.2, -.1], [-1, -2, .1], [-1.2, -4.5, .3], [-1.2, -7.5, .1]], .1, 60), c: 0xe8263c }]));
  const sc = new T.Mesh(blob((x, y, z) => sdE(x, y, z, 0, 0, 0, .46, .36, .2) + .05 * Math.sin(x * 14) * Math.sin(y * 13), [-.7, -.6, -.35], [.7, .6, .35], 28, 0xd2203a), gum({ rim: 0xffd0a0 })); sc.position.set(1.18, -4.5, .8); sc.renderOrder = 8; hubG.add(sc); organs.knee.push(sc);
  const fc = new T.Mesh(merge([face(1.62, 1.9, 'smile', 6.75), { g: blob((x, y, z) => Math.max(sdE(x, y, z, 0, 7.5, -.05, 2.12, 2.02, 1.98), 8.3 + .13 * Math.sin(x * 5 + 1) - y + .22 * smooth(.2, 1.6, z) - .5 * smooth(1.2, 2, Math.abs(x))) , [-2.3, 7.4, -2.2], [2.3, 9.9, 2.1], 46, 0x5a2030) }]), gum({ rim: 0xb0506a })); fc.renderOrder = 8; hubG.add(fc);
  org('ear', blob((x, y, z) => { const X = Math.abs(x); return Math.max(sdE(X, y, z, 2, 7.15, -.1, .42, .62, .3), -sdE(X, y, z, 2.12, 7.18, .22, .2, .34, .2)); }, [-2.6, 6.3, -.6], [2.6, 8, .4], 60, 0xffa48c));
  org('muscle', blob((x, y, z) => sdE(Math.abs(x), y, z, 1.06, -2.7, .05, .46, 1.35, .46) + .03 * Math.sin(x * 16), [-1.8, -4.3, -.6], [1.8, -1.1, .7], 50, x => Math.sin(x * 16) > .3 ? 0xffb0a0 : 0xe8705c));
  const kn = (x, y, z, a, b, r) => smin(sdC(x, y, z, a, b, r, r), Math.min(sdS(x, y, z, ...a, r * 1.7), sdS(x, y, z, ...b, r * 1.7)), .12);
  org('bone', blob((x, y, z) => { const X = Math.abs(x); return Math.min(kn(X, y, z, [1.12, -4.95, -.1], [1.18, -7.6, -.1], .15), kn(X, y, z, [1, -1.5, -.25], [1.1, -4.4, -.2], .17), kn(X, y, z, [2, 4.5, -.15], [3.1, 2.75, 0], .14), kn(X, y, z, [3.3, 2.35, 0], [4.15, .75, .25], .12)); }, [-4.6, -8.1, -.7], [4.6, 5, .7], 120, 0xfff3dc));
  org('marrow', blob((x, y, z) => { const X = Math.abs(x); return Math.max(smin(sdE(X, y, z, .85, -.75, -.3, .8, .62, .3), sdE(X, y, z, .5, -1.35, -.2, .4, .3, .25), .2), -sdE(X, y, z, .45, -1.3, -.2, .16, .14, .5)); }, [-1.9, -1.9, -.8], [1.9, 0, .3], 56, (x, y) => Math.hypot(Math.abs(x) - .95, y + .7) < .32 ? 0xff9aa0 : 0xfff0d8));
  org('kidney', blob((x, y, z) => { const X = Math.abs(x); return Math.max(sdE(X, y, z, 1.28, .85, .3, .34, .6, .3), -sdS(X, y, z, .86, .85, .3, .2)); }, [-1.8, .1, -.2], [1.8, 1.6, .8], 50, 0xb03038));
  org('throat', merge([{ g: tube([[0, 6.35, .35], [0, 5.6, .4], [0, 4.7, .35]], .24, 24), c: 0xd8f0ee }, ...[0, 1, 2, 3, 4].map(i => ({ g: new T.TorusGeometry(.25, .06, 8, 20), c: 0x8fd6d0, p: [0, 5.95 - i * .28, .39], r: [Math.PI / 2, 0, 0] }))]));
}

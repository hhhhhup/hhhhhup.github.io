/* world.js：群島、海、雲、天空。全部由程式即時產生，沒有外來圖片。 */
const V3 = THREE.Vector3;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const sst = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
let _seed = 7;
const rnd = () => { _seed = (_seed * 16807) % 2147483647; return _seed / 2147483647; };
const rr = (a, b) => a + rnd() * (b - a);
const pick = a => a[Math.floor(rnd() * a.length)];
function n2(x, y) { // 平滑雜訊 0..1
  const h = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return lerp(lerp(h(i, j), h(i + 1, j), u), lerp(h(i, j + 1), h(i + 1, j + 1), u), v);
}

/* ---------- 航線 ---------- */
const CAN0 = -1080, CAN1 = -1760, THZ = -2050, DIVEZ = -2950, LAND = -4330;
function cx(z) {
  const sea = sst(-60, -260, z) * sst(-1080, -900, z);
  const can = sst(-1080, -1160, z) * sst(-1790, -1700, z);
  const sky = sst(-2150, -2350, z) * sst(-2980, -2800, z);
  const har = sst(-3300, -3450, z) * sst(-4150, -4000, z);
  return sea * 34 * Math.sin(z / 165) + can * 22 * Math.sin((z - CAN0) * 0.0196) + sky * 60 * Math.sin(z / 190) + har * 24 * Math.sin(z / 105);
}
const GY = [[0, 132], [-120, 30], [-230, 4], [-600, 3.4], [-800, 5], [-1080, 22], [-1250, 25], [-1400, 36], [-1600, 22], [-1760, 30], [-2050, 48], [-2130, 478], [-2950, 488], [-3200, 30], [-3500, 13], [-3800, 18], [-4050, 42], [-4250, 74], [-4400, 74]];
function gy(z) {
  if (z >= 0) return 132;
  for (let i = 1; i < GY.length; i++) if (z >= GY[i][0]) { const a = GY[i - 1], b = GY[i]; return lerp(a[1], b[1], sst(0, 1, (z - a[0]) / (b[0] - a[0]))); }
  return 74;
}
const canHW = z => 20 + 4 * Math.sin(z / 47) + 70 * (1 - sst(CAN0 + 20, CAN0 - 60, z) * sst(CAN1 - 20, CAN1 + 60, z));

/* ---------- 合併幾何 ---------- */
function facet(g, grass, rock, jit = .05) { // 平的長草，斜的是石
  g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); const P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, c = new THREE.Color();
  for (let i = 0; i < P.count; i += 3) { const y = (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3, x = P.getX(i), z = P.getZ(i), n = Math.abs(N.getY(i)); if (n > .62 && y > 3) c.set(grass).offsetHSL((n2(x / 31, z / 31) - .5) * .05, 0, (n2(x / 9, z / 9) - .5) * .12); else c.set(y < 5 ? '#8f7a66' : rock[Math.floor(y / 11 + n2(x / 14, z / 14) * 1.2) % rock.length]).offsetHSL(0, 0, (rnd() - .5) * jit); for (let k = 0; k < 3; k++) C.setXYZ(i + k, c.r, c.g, c.b); }
  return g;
}
class Bag {
  constructor() { this.p = []; this.n = []; this.c = []; }
  add(geo, m, col) {
    const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, N = g.attributes.normal;
    const nm = new THREE.Matrix3().getNormalMatrix(m), v = new V3(), c = new THREE.Color(col);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m); this.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z);
      this.c.push(c.r, c.g, c.b);
    }
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    return g;
  }
}
const M4 = (x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) =>
  new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new V3(sx, sy, sz));

const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.5+vn(p*2.1+7.)*.27+vn(p*4.3+3.)*.15+vn(p*8.7)*.08;}`;

/* 共用的天色 */
const SKY = {
  top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, glow: { value: new THREE.Color() },
  sun: { value: new V3(0, 0.5, -1) }, t: { value: 0 }, cloudL: { value: new THREE.Color() }, cloudD: { value: new THREE.Color() }, star: { value: 0 }
};
const TOD = [ // 下午、金色黃昏、入夜
  { top: '#1f78c8', hor: '#bfe3ea', glow: '#fff0c4', sun: [.35, .62, -.72], sc: '#fff1d6', si: 3.3, hs: '#bfe2ff', hg: '#b9b089', hi: 1.75, cl: '#ffffff', cd: '#a9c6dc', st: 0 },
  { top: '#3f6fb5', hor: '#ffc98a', glow: '#ffe29a', sun: [.28, .17, -.95], sc: '#ffc27d', si: 3.6, hs: '#c9c8f0', hg: '#c78f78', hi: 1.55, cl: '#ffd9a8', cd: '#7d6aa6', st: 0 },
  { top: '#1c2a63', hor: '#f08a6b', glow: '#ffb072', sun: [.2, .035, -.98], sc: '#ff9a68', si: 1.5, hs: '#8f95dd', hg: '#5a4a72', hi: 1.45, cl: '#f3b3a0', cd: '#6b5a95', st: 1 }
];

function clothMat(u) { const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: '#ffffff', emissiveIntensity: .06 });
      m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = 'uniform float t,kick;attribute float hang,ph;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position;float a=.18+.12*sin(t*2.+ph)+kick*(1.35+.25*sin(t*16.+ph+hang*2.));transformed.z-=sin(a)*hang;transformed.y+=(1.-cos(a))*hang;transformed.x+=sin(t*2.6+ph+hang)*.08*hang;'); };
  return m; }
class World {
  constructor(scene, full = true) {
    this.scene = scene; this.T = TOD; this.islands = []; this.mills = []; this.lines = [];
    scene.fog = new THREE.Fog(0xffffff, 250, 2600);
    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = true;
    const sh = this.sun.shadow; sh.mapSize.set(2048, 2048); sh.bias = -.0006; sh.normalBias = .5;
    Object.assign(sh.camera, { left: -95, right: 95, top: 95, bottom: -95, near: 1, far: 420 });
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1.5);
    scene.add(this.sun, this.sun.target, this.hemi);
    this.mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    this.win = new THREE.MeshBasicMaterial({ color: '#38506b' });
    if (full) { this.sky(); this.islandsAll(); this.canyon(); this.arch(); this.harbour(); this.sea(); this.clouds(); this.seeds(); this.fish(); }
  }
  mesh(bag, mat = this.mat, shadow = true) { const m = new THREE.Mesh(bag.geo(), mat); m.castShadow = m.receiveShadow = shadow; this.scene.add(m); return m; }

  sky() {
    const m = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: SKY,
      vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
      fragmentShader: `uniform vec3 top,hor,glow,sun,cloudL;uniform float t,star;varying vec3 d;${NOISE}
      void main(){vec3 v=normalize(d);float h=max(v.y,0.);vec3 c=mix(hor,top,pow(smoothstep(0.,.62,h),.62));
      float s=max(dot(v,normalize(sun)),0.);c+=glow*(pow(s,7.)*.32+pow(s,60.)*.45);c=mix(c,vec3(1.,.95,.82)*2.4,smoothstep(.99925,.9996,s));
      vec2 q=v.xz/(v.y+.12);float ci=smoothstep(.5,.86,fbm(q*vec2(1.1,3.2)+t*.004))*smoothstep(.04,.28,v.y);c=mix(c,cloudL,ci*.42);
      vec2 g=floor(v.xz/(v.y+.4)*110.);vec2 sg=v.xz/(v.y+.4)*110.;float st=step(.9925,h21(g))*(1.-smoothstep(.04,.2,length(fract(sg)-.5)))*star*smoothstep(.15,.5,v.y);c+=st*.8;
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`
    });
    const s = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 24), m); s.frustumCulled = false; s.renderOrder = -10; this.scene.add(s);
  }

  /* ---------- 島 ---------- */
  hill(x, z, H) { return H + (n2(x / 26, z / 26) - .5) * 7; }
  island(x, z, R, H, o = {}) {
    const A = 54, T = [0, .2, .4, .58, .72, .82, .86, .89, .94, .97, 1.03, 1.1], pos = [], col = [], idx = [], c = new THREE.Color();
    const sd = x * .13 + z * .07, edge = a => 1 + (n2(Math.cos(a) * 2.2 + sd + 50, Math.sin(a) * 2.2 + 50) - .5) * .42;
    const grass = o.grass || pick(['#7fae4c', '#8cb552', '#6fa35a']), rock = ['#c9ad8a', '#b59273', '#d8c2a0'];
    for (let i = 0; i < T.length; i++) for (let j = 0; j < A; j++) {
      const a = j / A * 6.2832, t = T[i], r = R * t * (t > .5 ? lerp(1, edge(a), sst(.5, .8, t)) : 1), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      const top = this.hill(px, pz, H), k = i < 6 ? 1 : [.93, .7, .46, .22, .03, -.08][i - 6], jit = i >= 6 ? (n2(a * 9 + sd, i * 3) - .5) * R * .09 : 0;
      pos.push(px + Math.cos(a) * jit, i < 6 ? top : top * k, pz + Math.sin(a) * jit);
      if (i < 6) c.set(grass).offsetHSL(0, 0, (n2(px / 9, pz / 9) - .5) * .1); else if (i === 6) c.set('#94a55a'); else c.set(rock[i % 3]).offsetHSL(0, 0, (rnd() - .5) * .05);
      col.push(c.r, c.g, c.b);
    }
    for (let i = 0; i < T.length - 1; i++) for (let j = 0; j < A; j++) { const a = i * A + j, b = i * A + (j + 1) % A, d = a + A, e = b + A; idx.push(a, b, d, b, e, d); }
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx); g = facet(g, grass, ['#d9bd97', '#c7a37c', '#e3ccaa', '#bd9672']);
    const m = new THREE.Mesh(g, this.mat); m.castShadow = m.receiveShadow = true; this.scene.add(m);
    this.islands.push({ x, z, R, H });
    const B = new Bag(), W = new Bag();
    for (let k = 0; k < (o.houses ?? 9); k++) { const a = rnd() * 6.28, r = R * rr(.15, .68), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (o.keep && Math.hypot(px - o.keep[0], pz - o.keep[1]) < o.keep[2]) continue; this.house(B, W, px, this.hill(px, pz, H) - 1, pz, rnd() * 6.28, rr(.8, 1.25)); }
    for (let k = 0; k < (o.trees ?? 16); k++) { const a = rnd() * 6.28, r = R * rr(.1, .74), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (o.keep && Math.hypot(px - o.keep[0], pz - o.keep[1]) < o.keep[2]) continue; this.tree(B, px, this.hill(px, pz, H) - .5, pz); }
    if (B.p.length) this.mesh(B); if (W.p.length) this.mesh(W, this.win, false);
    if (o.mill) this.mill(x + (o.mx || 0), this.hill(x + (o.mx || 0), z + (o.mz || 0), H), z + (o.mz || 0), o.mill);
  }
  house(B, W, x, y, z, ry, s) {
    const w = rr(6, 9) * s, d = rr(5.5, 8) * s, h = rr(4.5, 9) * s, wall = pick(['#f4ead6', '#efe0c4', '#f7f1e4', '#e9d3b8', '#dfe7e2']), roof = pick(['#d2603f', '#c24f38', '#2f8b8a', '#3a7f9a', '#e08a4a']);
    const m = M4(x, y, z, ry), at = (a, b, c, sx, sy, sz, g, col, bag = B) => bag.add(g, m.clone().multiply(M4(a, b, c, 0, sx, sy, sz)), col);
    at(0, h / 2, 0, w, h, d, G.box, wall); at(0, h + 1.5 * s, 0, w * .82, 3 * s, d * .82, G.pyr, roof); at(w * .3, h + 1.7 * s, d * .1, .9, 3, .9, G.box, '#b98a6a');
    for (const sz of [-1, 1]) for (let f = 0; f < (h > 6.5 ? 2 : 1); f++) for (const k of [-.25, .25]) at(w * k, 2.6 + f * 3.1, sz * (d / 2 + .06), 1.1, 1.4, .1, G.box, '#fff', W);
    for (const sx of [-1, 1]) at(sx * (w / 2 + .06), h * .55, 0, .1, 1.4, 1.1, G.box, '#fff', W);
  }
  tree(B, x, y, z, s = rr(.8, 1.7)) {
    B.add(G.box, M4(x, y + 1.6 * s, z, 0, .5 * s, 3.4 * s, .5 * s), '#8a6547');
    const c = pick(['#4f8a4a', '#5f9a48', '#3f7d55', '#7aa648']);
    B.add(G.ico, M4(x, y + 4.4 * s, z, rnd() * 6, 2.3 * s, 2.1 * s, 2.3 * s), c); B.add(G.ico, M4(x + 1.2 * s, y + 3.5 * s, z + .6 * s, rnd() * 6, 1.6 * s, 1.4 * s, 1.6 * s), c);
  }
  mill(x, y, z, s = 1) {
    const B = new Bag();
    B.add(G.cone8, M4(x, y + 7 * s, z, 0, 3.4 * s, 16 * s, 3.4 * s), '#f5ead2'); B.add(G.pyr, M4(x, y + 16 * s, z, .4, 5 * s, 4 * s, 5 * s), '#c9553c'); this.mesh(B);
    const F = new Bag(), sail = new THREE.PlaneGeometry(1, 1);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, R = new THREE.Matrix4().makeRotationZ(a); F.add(G.box, R.clone().multiply(M4(0, 4.6 * s, 0, 0, .22 * s, 9.2 * s, .22 * s)), '#7b573d'); F.add(sail, R.clone().multiply(M4(1.15 * s, 5.6 * s, .1, .3, 2.2 * s, 6.4 * s, 1)), i % 2 ? '#fff3d9' : '#ef8059'); }
    const m = new THREE.Mesh(F.geo(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.castShadow = true;
    m.position.set(x, y + 14.5 * s, z + 4.2 * s); this.scene.add(m); this.mills.push(m);
  }
  islandsAll() {
    this.island(0, 48, 62, 130, { houses: 5, trees: 14, mill: 1.1, mx: 26, mz: 6, keep: [0, 14, 22] });
    // 出發平台
    const B = new Bag(); B.add(G.box, M4(0, 131.2, -6, 0, 3.4, .5, 26), '#a8754b'); for (let i = 0; i < 12; i++) B.add(G.box, M4(0, 131.5, 5 - i * 2, 0, 3.5, .12, 1.7), i % 2 ? '#c08a58' : '#b57f50');
    for (const s of [-1, 1]) B.add(G.box, M4(s * 1.5, 126, -9, 0, .4, 14, .4, .5), '#8a5d3b');
    B.add(G.box, M4(-2.4, 134, 4, 0, .25, 6, .25), '#8a5d3b'); B.add(G.box, M4(-2.4, 136.2, 4, .4, 2.6, .9, .1), '#ef8059'); this.mesh(B);
    const L = [[-150, -170, 46, 62], [165, -300, 60, 88, .9], [-175, -470, 70, 46, 1], [150, -610, 44, 70], [-130, -860, 52, 82, 1], [175, -900, 66, 54], [-420, -260, 120, 110], [440, -560, 130, 130, 1.6], [-460, -900, 130, 90],
      [-170, -1990, 55, 40, 1], [230, -1960, 60, 64], [-360, -2350, 110, 80], [330, -2500, 120, 95], [-300, -2900, 100, 60], [340, -3050, 90, 85, 1.2]];
    for (const [x, z, R, H, m] of L) this.island(x + cx(z), z, R, H, { mill: m, houses: Math.round(R / 7), trees: Math.round(R / 3) });
  }
  canyon() {
    const prof = [[0, -6], [1.2, 15], [9.5, 16.5], [11, 37], [20, 38.5], [22, 61], [48, 69], [105, 64], [150, 40], [165, -6]], cols = ['#a98767', '#c7a782', '#86a955', '#cdb08b', '#7fa650', '#d5bc97', '#82b052', '#74a24b', '#8fae5e', '#a98767'], c = new THREE.Color();
    for (const s of [-1, 1]) {
      const pos = [], col = [], idx = [], n = 78, m = prof.length;
      for (let i = 0; i <= n; i++) {
        const z = lerp(CAN0 + 45, CAN1 - 45, i / n), e = sst(CAN0 + 45, CAN0 - 45, z) * sst(CAN1 - 45, CAN1 + 45, z);
        for (let j = 0; j < m; j++) {
          const [o, y] = prof[j], nn = (n2(z / 17 + j * 9, s * 5 + j) - .5);
          pos.push(cx(z) + s * (canHW(z) + o + nn * (j > 5 ? 16 : 3.4)), lerp(-6, y + nn * (j > 5 ? 14 : 2), e), z + (n2(z, j) - .5) * 4);
          c.set(cols[j]).offsetHSL(0, 0, (rnd() - .5) * .07); col.push(c.r, c.g, c.b);
        }
      }
      for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + 1, d = a + m, e = d + 1; s > 0 ? idx.push(a, d, b, b, d, e) : idx.push(a, b, d, b, e, d); }
      let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g = facet(g, '#86b04f', ['#dcc09a', '#caa67f', '#e6d0ae', '#c09a76']);
      const ms = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); ms.castShadow = ms.receiveShadow = true; this.scene.add(ms);
      const B = new Bag(), W = new Bag();
      for (let z = CAN0 - 70; z > CAN1 + 60; z -= 11.5) for (const [o, y] of [[5.4, 15], [15.5, 37], [30, 62]]) {
        if (rnd() < .2) { this.tree(B, cx(z) + s * (canHW(z) + o), y, z, rr(.6, 1)); continue; }
        this.house(B, W, cx(z) + s * (canHW(z) + o + 1.3), y, z + rr(-1.5, 1.5), Math.PI / 2 + rr(-.12, .12), rr(.82, 1.05));
      }
      this.mesh(B); this.mesh(W, this.win, false);
    }
    // 晾衫繩：飛過會揚起
    const pal = ['#ef6f53', '#fff6e2', '#2f9c97', '#f3b63f', '#e58fa0', '#5b8fc9', '#fffdf5'];
    let k = 0;
    for (let z = CAN0 - 90; z > CAN1 + 70; z -= 33, k++) {
      const w = canHW(z) + 5, y0 = gy(z) + [9, -7, 4, 12, -5, 7][k % 6] + 3, x0 = cx(z), pos = [], cl = [], hang = [], ph = [], rope = [], c = new THREE.Color();
      const yAt = u => y0 - (1 - (2 * u - 1) ** 2) * 3.2;
      for (let i = 0; i <= 24; i++) rope.push(new V3(x0 - w + 2 * w * i / 24, yAt(i / 24), z));
      this.scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(rope), new THREE.LineBasicMaterial({ color: '#6d5a4a' })));
      for (let u = .1; u < .92;) {
        const cw = rr(1.4, 3) / (2 * w), h = rr(1.6, 3.2), kind = Math.floor(rnd() * 3), hx = x0 - w + 2 * w * u, W2 = cw * 2 * w; c.set(pick(pal));
        const quad = (a, b, t0, t1) => { const S = 4; for (let i = 0; i < S; i++) { const h0 = lerp(t0, t1, i / S), h1 = lerp(t0, t1, (i + 1) / S); for (const [px, hh] of [[a, h0], [a, h1], [b, h0], [b, h0], [a, h1], [b, h1]]) { pos.push(hx + px * W2, yAt(u) - hh * h, z); cl.push(c.r, c.g, c.b); hang.push(hh * h); ph.push(u * 40 + px); } } };
        if (kind === 0) quad(0, 1, 0, 1); else if (kind === 1) { quad(.2, .8, 0, 1); quad(0, .2, 0, .4); quad(.8, 1, 0, .4); } else { quad(.1, .9, 0, .3); quad(.1, .45, .3, 1); quad(.55, .9, .3, 1); }
        u += cw + rr(.012, .05);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setAttribute('hang', new THREE.Float32BufferAttribute(hang, 1)); g.setAttribute('ph', new THREE.Float32BufferAttribute(ph, 1));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 2 ? 1 : 0), 3));
      const u = { kick: { value: 0 }, t: SKY.t }, m = clothMat(u);
      const ms = new THREE.Mesh(g, m); ms.castShadow = true; this.scene.add(ms); this.lines.push({ z, y: y0 - 4, u, done: false });
    }
  }
  arch() {
    const g = new THREE.TorusGeometry(27, 8, 9, 26, Math.PI).toNonIndexed(), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 + (n2(x / 5 + 40, y / 5 + z / 6 + 40) - .5) * .3; P.setXYZ(i, x * k, y * k * 1.25 - 3, z * (1 + (k - 1) * 2) * 1.3); }
    g.computeVertexNormals(); const B = new Bag(); B.add(g, M4(cx(-760), 0, -760, .1), '#c9ab86');
    for (let i = 0; i < 9; i++) this.tree(B, cx(-760) + rr(-13, 13), 38 + rr(-1, 0), -760 + rr(-4, 4), rr(.5, .9)); this.mesh(B);
  }
  harbour() {
    const L = [[-125, -3420, 62, 34], [130, -3480, 68, 42, 1], [-118, -3640, 60, 30, .8], [120, -3710, 58, 26], [-125, -3880, 66, 44, 1], [118, -3950, 60, 52], [-150, -4110, 62, 50], [150, -4170, 66, 60, 1], [-330, -3700, 110, 90], [340, -3850, 120, 100, 1.5]];
    for (const [x, z, R, H, m] of L) this.island(x, z, R, H, { houses: Math.round(R / 2.6), trees: 10, mill: m });
    this.island(cx(LAND), LAND - 20, 72, 62, { houses: 3, trees: 10, keep: [-12, LAND - 6, 44], grass: '#7fa552', mill: 1.15, mx: -26, mz: 0 });
    // 燈塔
    const B = new Bag(), x = 0, z = LAND - 42, y = 60;
    for (let i = 0; i < 5; i++) B.add(G.cyl, M4(x, y + 5 + i * 8, z, 0, 5.2 - i * .55, 8, 5.2 - i * .55), i % 2 ? '#ef7a55' : '#fff4de');
    B.add(G.cyl, M4(x, y + 41.6, z, 0, 4.4, 1, 4.4), '#7b573d'); B.add(G.pyr, M4(x, y + 49.5, z, 0, 6.4, 4, 6.4), '#2f8b8a'); this.mesh(B);
    this.lamp = new THREE.Mesh(new THREE.SphereGeometry(2.3, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffe3a0' })); this.lamp.position.set(x, y + 45, z); this.scene.add(this.lamp); this.lampL = new THREE.PointLight('#ffbe78', 0, 160, 2); this.lampL.position.set(x - 8, y + 26, z + 34); this.scene.add(this.lampL);
    // 燈籠船
    const S = new Bag(), W = new Bag(); this.lan = [];
    for (let i = 0; i < 46; i++) {
      const bz = rr(-3330, -4180), s = rnd() < .5 ? -1 : 1, bx = cx(bz) + s * rr(9, 52), a = rnd() * 6;
      S.add(G.hull, M4(bx, .4, bz, a, 1.5, 1.2, 4), pick(['#7b4b36', '#2f6f78', '#a5523c'])); S.add(G.box, M4(bx, 5, bz, a, .22, 10, .22), '#6b4a35');
      W.add(G.ico, M4(bx, 9.4, bz, 0, .75, .95, .75), '#fff'); W.add(G.ico, M4(bx, 2.6, bz, 0, .5, .6, .5), '#fff');
      this.lan.push(bx, 9.4, bz);
    }
    this.mesh(S); this.lanMat = new THREE.MeshBasicMaterial({ color: '#ffcf8a' }); this.mesh(W, this.lanMat, false);
    const pg = new THREE.BufferGeometry(); this.lan.push(0, y + 45, z); pg.setAttribute('position', new THREE.Float32BufferAttribute(this.lan, 3));
    this.glow = new THREE.Points(pg, new THREE.PointsMaterial({ map: blob(), size: 13, color: '#ff9c4a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); this.scene.add(this.glow);
  }

  sea(land, box) { // land：離岸距離圖（里斯本用）
    const isl = this.islands.slice(0, 40).map(i => new V3(i.x, i.z, i.R * 1.06)); while (isl.length < 40) isl.push(new V3(1e6, 1e6, 1));
    this.seaU = { ...SKY, isl: { value: isl }, sc: { value: new THREE.Color() }, land: { value: land || null }, box: { value: new THREE.Vector4(...(box || [0, 0, 1, 1])) }, pil: { value: [new V3(), new V3()] }, me: { value: new V3() }, dim: { value: 1 } };
    const m = new THREE.ShaderMaterial({
      defines: land ? { LAND: 1 } : {}, uniforms: this.seaU, vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: `uniform vec3 top,hor,glow,sun,sc,me;uniform float t,dim;uniform vec3 isl[40];uniform sampler2D land;uniform vec4 box;uniform vec3 pil[2];varying vec3 w;${NOISE}
      float H(vec2 p){return vn(p*.09+t*vec2(.12,.16))*1.6+vn(p*.23-t*vec2(.25,.1))*.7+vn(p*.71+t*vec2(.3,.5))*.24;}
      void main(){vec2 p=w.xz;vec3 V=cameraPosition-w;float D=length(V);V/=D;float e=.35+D*.004,k=1./(1.+D*.0032);
      float h=H(p);vec3 n=normalize(vec3((h-H(p+vec2(e,0)))*k/e,1.,(h-H(p+vec2(0,e)))*k/e));
      float near=0.,fo=0.;
      #ifdef LAND
      float ld=(texture2D(land,(p-box.xy)/(box.zw-box.xy)).r*255.-20.)*.5;if(ld<-6.)discard;near=1.-smoothstep(0.,70.,ld);fo=1.-smoothstep(0.,6.,abs(ld-2.5-2.*sin(t*.8+p.x*.05)));for(int i=0;i<2;i++){float d=distance(p,pil[i].xy)-pil[i].z;fo=max(fo,1.-smoothstep(0.,9.,abs(d-1.)));}
      #else
      for(int i=0;i<40;i++){float d=distance(p,isl[i].xy)-isl[i].z;near=max(near,1.-smoothstep(0.,60.,d));fo=max(fo,1.-smoothstep(0.,9.,abs(d-2.-3.*sin(t*.8+float(i)))));}
      float can=smoothstep(-1040.,-1120.,p.y)*smoothstep(-1800.,-1730.,p.y)*(1.-smoothstep(40.,80.,abs(p.x)));near=max(near,can*.8);
      #endif
      vec3 deep=mix(vec3(.004,.10,.22),top*.32,.35),sh=vec3(.03,.42,.45)*dim;vec3 c=mix(deep,sh,near*.8+.12+h*.07);
      float F=.03+.97*pow(1.-max(dot(n,V),0.),5.);vec3 R=reflect(-V,n);R.y=abs(R.y);vec3 rc=mix(hor,top,pow(smoothstep(0.,.62,R.y),.62));
      c=mix(c,rc,clamp(F,0.,.86));float s=max(dot(R,normalize(sun)),0.);c+=sc*(pow(s,180.)*1.6+pow(s,18.)*.12);
      float fn=vn(p*.32+t*.25)*.6+vn(p*1.3-t*.4)*.3+vn(p*3.7)*.16;c=mix(c,vec3(.95,.98,1.)*(.4+.6*sc),clamp(fo*smoothstep(.44,.66,fn),0.,1.)*.8*(.3+.7*dim));
      c=mix(c,vec3(1.)*(.5+.5*sc),smoothstep(1.92,2.25,h)*smoothstep(.45,.7,fn)*.6*k*dim);
      float sd=length((p-me.xz)*vec2(1.,1.4));c*=1.-.45*exp(-sd*sd*.35)*exp(-me.y*.06);
      c=mix(c,hor,smoothstep(500.,3400.,D));gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`
    });
    this.seaM = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2), m); this.seaM.frustumCulled = false; this.scene.add(this.seaM);
  }

  clouds(list) { // list：只放指定的積雲（里斯本用）
    const P = []; // x,y,z,大小,種子
    const cum = (x, y, z, s) => { for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, r = rnd() * s; P.push([x + Math.cos(a) * r * 1.5, y + rr(-.12, .5) * s * (1 - r / s), z + Math.sin(a) * r, s * rr(.7, 1.15), rnd()]); } };
    if (list) for (const q of list) cum(...q); else {
    for (let i = 0; i < 11; i++) { const s = i % 2 ? 1 : -1; cum(s * rr(170, 620), rr(190, 290), -150 - i * 170, rr(45, 85)); }
    for (let i = 0; i < 330; i++) { const z = rr(-1880, -3250), x = rr(-430, 430); P.push([x, 385 + rr(-14, 14) + 34 * n2(x / 70, z / 70), z, rr(60, 112), rnd()]); }
    for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1; cum(cx(-2200 - i * 95) + s * rr(80, 230), rr(445, 480), -2200 - i * 95, rr(45, 95)); }
    for (let i = 0; i < 5; i++) cum((i % 2 ? 1 : -1) * rr(250, 600), rr(170, 260), -3400 - i * 190, rr(60, 90));
    }
    this.P = P; const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.attributes.position = q.attributes.position; g.attributes.uv = q.attributes.uv;
    this.cA = new THREE.InstancedBufferAttribute(new Float32Array(P.length * 4), 4); this.cB = new THREE.InstancedBufferAttribute(new Float32Array(P.length), 1);
    g.setAttribute('of', this.cA); g.setAttribute('sd', this.cB); g.instanceCount = P.length;
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { ...SKY, map: { value: puffTex() } },
      vertexShader: `attribute vec4 of;attribute float sd;varying vec2 u;varying float f,dd,s;varying vec3 vd;void main(){float a=(sd-.5)*1.1;vec2 q=position.xy*of.w*2.;q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;vec4 c=viewMatrix*vec4(of.xyz,1.);dd=-c.z;c.xy+=q*vec2(1.,.72);u=uv;s=sd;f=position.y;vd=of.xyz-cameraPosition;gl_Position=projectionMatrix*c;}`,
      fragmentShader: `uniform sampler2D map;uniform vec3 cloudL,cloudD,hor,sun,glow;varying vec2 u;varying float f,dd,s;varying vec3 vd;void main(){vec4 x=texture2D(map,s>.5?u:vec2(1.-u.x,u.y));float a=x.a*smoothstep(12.,75.,dd);if(a<.01)discard;
      vec3 c=mix(cloudD,cloudL,smoothstep(-.3,.34,f+(x.r-.5)*1.1));float b=pow(max(dot(normalize(vd),normalize(sun)),0.),6.);c+=glow*b*.22*(1.-x.a*.6);c=mix(c,hor,smoothstep(500.,2400.,dd)*.85);gl_FragColor=vec4(c,a*.93);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`
    });
    const ms = new THREE.Mesh(g, m); ms.frustumCulled = false; ms.renderOrder = 5; this.scene.add(ms);
    // 雲海底層
    const fm = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { ...SKY, o: { value: 0 } }, vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: `uniform vec3 cloudL,cloudD,hor,glow,sun;uniform float o;varying vec3 w;${NOISE}void main(){float D=distance(cameraPosition,w),n=fbm(w.xz*.006),m=fbm(w.xz*.006+normalize(sun).xz*.12);vec3 c=mix(cloudD,cloudL,smoothstep(-.12,.16,n-m+.05));c+=glow*pow(max(dot(normalize(w-cameraPosition),normalize(sun)),0.),8.)*.3;c=mix(c,hor,smoothstep(300.,2600.,D));gl_FragColor=vec4(c,o);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`
    });
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2), fm); this.floor.position.y = 372; this.floor.frustumCulled = false; this.floor.renderOrder = 4; this.floor.visible = false; this.scene.add(this.floor);
    this.sortClouds(new V3());
  }
  sortClouds(c) {
    const P = this.P; for (const p of P) p[5] = (p[0] - c.x) ** 2 + (p[1] - c.y) ** 2 + (p[2] - c.z) ** 2; P.sort((a, b) => b[5] - a[5]);
    P.forEach((p, i) => { this.cA.setXYZW(i, p[0], p[1], p[2], p[3]); this.cB.setX(i, p[4]); }); this.cA.needsUpdate = this.cB.needsUpdate = true;
  }
  seeds() { // 熱氣流裏的蒲公英
    const p = [], s = []; for (let i = 0; i < 520; i++) { const a = rnd() * 6.28, r = 12 + Math.sqrt(rnd()) * 46; p.push(Math.cos(a) * r, rnd() * 420, Math.sin(a) * r); s.push(rnd()); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('s', new THREE.Float32BufferAttribute(s, 1));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { t: SKY.t, map: { value: blob() } }, vertexShader: `uniform float t;attribute float s;varying float a;void main(){vec3 p=position;float g=t*(.25+s*.2);p.xz=mat2(cos(g),-sin(g),sin(g),cos(g))*p.xz;p.y=mod(p.y+t*(12.+s*14.),420.);a=smoothstep(0.,30.,p.y)*smoothstep(420.,350.,p.y);vec4 v=modelViewMatrix*vec4(p,1.);gl_PointSize=min(60.,(500.+s*500.)/-v.z);gl_Position=projectionMatrix*v;}`,
      fragmentShader: 'uniform sampler2D map;varying float a;void main(){gl_FragColor=vec4(1.,.97,.85,texture2D(map,gl_PointCoord).a*a*.95);}'
    });
    const o = new THREE.Points(g, m); o.position.set(cx(THZ) + 38, 0, THZ); o.frustumCulled = false; this.scene.add(o);
  }
  fish() {
    const g = new THREE.SphereGeometry(.5, 8, 6).scale(.35, .5, 1.6); this.fishM = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color: '#9fd8e6', emissive: '#2a5a70' }), 16); this.fishM.frustumCulled = false; this.scene.add(this.fishM);
  }

  /* 每格更新：k＝時間（0 下午、1 黃昏、2 入夜） */
  update(t, dt, pos, cam, k, wind) {
    SKY.t.value = t; const i = Math.min(1, Math.floor(k)), f = k - i, a = this.T[i], b = this.T[i + 1], c = new THREE.Color(), mix = (o, p, q) => o.set(p).lerp(c.set(q), f);
    mix(SKY.top.value, a.top, b.top); mix(SKY.hor.value, a.hor, b.hor); mix(SKY.glow.value, a.glow, b.glow); mix(SKY.cloudL.value, a.cl, b.cl); mix(SKY.cloudD.value, a.cd, b.cd); SKY.star.value = lerp(a.st, b.st, f);
    SKY.sun.value.set(...a.sun).lerp(new V3(...b.sun), f).normalize(); mix(this.sun.color, a.sc, b.sc); this.seaU.sc.value.copy(this.sun.color); this.sun.intensity = lerp(a.si, b.si, f);
    mix(this.hemi.color, a.hs, b.hs); mix(this.hemi.groundColor, a.hg, b.hg); this.hemi.intensity = lerp(a.hi, b.hi, f); this.scene.fog.color.copy(SKY.hor.value);
    const sd = SKY.sun.value.clone(); sd.y = Math.max(sd.y, .3); this.sun.target.position.set(pos.x, pos.y - 10, pos.z - 45); this.sun.position.copy(this.sun.target.position).addScaledVector(sd.normalize(), 210);
    const dusk = clamp(k - 1, 0, 1); this.seaU.dim.value = 1 - dusk * .72; if (this.lampL) this.lampL.intensity = dusk * 3200; this.win.color.set('#38506b').lerp(c.set('#ffc65c'), dusk); if (this.glow) this.glow.material.opacity = dusk * .8;
    this.seaM.position.set(cam.x, 0, cam.z); this.seaU.me.value.copy(pos);
    const fo = sst(385, 412, cam.y); this.floor.visible = fo > .01; this.floor.material.uniforms.o.value = fo; this.floor.position.x = cam.x; this.floor.position.z = cam.z;
    for (const m of this.mills) m.rotation.z -= dt * wind; for (const l of this.lines) l.u.kick.value *= Math.exp(-dt * .9);
    if ((this.fr = (this.fr || 0) + 1) % 15 === 0) this.sortClouds(cam);
    if (!this.fishM) return; const o = new THREE.Object3D(), show = pos.y < 40 && pos.z < -200 && pos.z > -960;
    this.fishM.visible = show; if (show) for (let j = 0; j < 16; j++) { const T = t * .55 + j * .37, q = T % 1, n = Math.floor(T), s = j % 2 ? 1 : -1; o.position.set(pos.x + s * (4 + (j * 7 + n * 5) % 13), Math.sin(q * Math.PI) * 4.4 - .8, pos.z - 16 - (j * 5) % 34 - q * 12 + 4); o.rotation.set(Math.cos(q * Math.PI) * .9, 0, 0); o.updateMatrix(); this.fishM.setMatrixAt(j, o.matrix); } this.fishM.instanceMatrix.needsUpdate = true;
  }
}
const G = {
  box: new THREE.BoxGeometry(1, 1, 1), pyr: new THREE.ConeGeometry(.86, 1, 4).rotateY(Math.PI / 4), ico: new THREE.IcosahedronGeometry(1, 1), cone8: new THREE.CylinderGeometry(.62, 1, 1, 10), cyl: new THREE.CylinderGeometry(.93, 1, 1, 16),
  hull: new THREE.SphereGeometry(1, 10, 6, 0, 6.2832, Math.PI / 2, Math.PI / 2)
};
function cvTex(s, fn) { const c = document.createElement('canvas'); c.width = c.height = s; fn(c.getContext('2d'), s); return new THREE.CanvasTexture(c); }
let _blob; function blob() { return _blob ||= cvTex(64, (x, s) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s); }); }
function puffTex() {
  return cvTex(256, (x, s) => {
    for (let i = 0; i < 150; i++) {
      const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 74, px = 128 + Math.cos(a) * r * 1.05, py = 134 + Math.sin(a) * r * .8, q = rr(16, 44) * (1 - r / 130), v = Math.round(lerp(235, 90, (py - 60) / 140) + rr(-28, 28));
      const g = x.createRadialGradient(px, py - q * .2, 0, px, py, q); g.addColorStop(0, `rgba(${v},${v},${v},.62)`); g.addColorStop(.6, `rgba(${v},${v},${v},.34)`); g.addColorStop(1, `rgba(${v},${v},${v},0)`); x.fillStyle = g; x.beginPath(); x.arc(px, py, q, 0, 7); x.fill();
    }
  });
}

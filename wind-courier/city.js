/* city.js：里斯本。1 單位＝1 米，x 向東、z 向南，原點是奧古斯塔街凱旋門（北緯 38.7084，西經 9.1368）。
   市中心地標按真實經緯度擺放；大橋和貝倫塔拉近了（見 toReal）。模型和立面貼圖由 Blender 製作。 */
const LON0 = -9.1368, LAT0 = 38.7084, MX = 86900, MY = 111000;
const LL = (lat, lon) => [(lon - LON0) * MX, (LAT0 - lat) * MY];
const toReal = (x, z) => { const k = clamp((-900 - x) / 600, 0, 1); const X = x < -900 ? -900 + (x + 900) * 4.28 : x; return [LON0 + X / MX, LAT0 - (z + k * 1440) / MY]; };
const PL = { // 真實座標
  castle: LL(38.7139, -9.1335), se: LL(38.7098, -9.1325), lift: LL(38.7121, -9.1394), carmo: LL(38.7120, -9.1408), dome: LL(38.7150, -9.1247), vicente: LL(38.7148, -9.1277), portas: LL(38.7120, -9.1300), rossio: LL(38.7139, -9.1394),
  bridge: [-1500, 690], belem: [-2300, 478]
};
const SHORE = [[-3600, 560], [-2600, 470], [-2300, 452], [-1900, 430], [-1100, 385], [-670, 330], [-300, 215], [-110, 190], [110, 190], [260, 130], [420, 40], [600, -90], [790, -235], [1000, -370], [1250, -520], [1700, -800], [2600, -1250]];
const shoreZ = x => { for (let i = 1; i < SHORE.length; i++) if (x <= SHORE[i][0]) { const a = SHORE[i - 1], b = SHORE[i]; return lerp(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]), 0, 1)); } return -1250; };
const southZ = x => lerp(1120, 1900, sst(-900, 100, x));
const HILL = [[287, -610, 108, 170, 180], [460, -980, 92, 230, 220], [-440, -380, 44, 170, 250], [-660, -660, 62, 250, 290], [800, -730, 50, 190, 170], [1055, -760, 36, 160, 150], [600, -430, 58, 160, 150], [374, -165, 30, 110, 110], [-1650, -560, 62, 380, 330], [-1120, -480, 42, 250, 250], [1400, -1100, 70, 300, 260], [-2300, -500, 80, 500, 380]];
const rawH = (x, z) => {
  const sh = shoreZ(x) - z; if (sh < 0) { const s = z - southZ(x); return s > 0 ? Math.min(95, s * .5) * (.55 + .6 * n2(x / 210, z / 260)) : -9; }
  let h = 0; for (const [a, b, H, sx, sz] of HILL) h += H * Math.exp(-(((x - a) / sx) ** 2) - ((z - b) / sz) ** 2);
  const flat = sst(-205, -150, x) * sst(165, 105, x) * sst(-760, -690, z); return 3.3 + (h * (1 - flat * .96) + flat * sst(-50, -650, z) * 5) * sst(6, 95, sh) + (n2(x / 40, z / 40) - .5) * 2 * sst(40, 160, sh) * (1 - flat);
};
const PADS = [['castle', 50], ['se', 36], ['dome', 36], ['vicente', 40], ['carmo', 26]].map(([k, r]) => [PL[k][0], PL[k][1], r, rawH(...PL[k])]); PADS.push([PL.portas[0] - 6, PL.portas[1] + 6, 20, rawH(...PL.portas)]);
const TH = (x, z) => { let h = rawH(x, z); if (h < 0) return h; for (const [a, b, r, H] of PADS) { const d = Math.hypot(x - a, z - b); if (d < r * 1.7) h = lerp(H, h, sst(r * .8, r * 1.7, d)); } return h; };

/* ---------- 航線：x, z, 高度（相對地面 r 或絕對 a）, 半寬 ---------- */
const WAY1 = [[PL.castle[0] + 30, PL.castle[1] + 34, 'a', TH(...PL.castle) + 15.4, 20], [395, -515, 'r', 27, 24], [480, -462, 'r', 20, 20], [565, -412, 'r', 11, 13], [622, -378, 'r', 8.5, 7], [660, -338, 'r', 8, 6], [706, -322, 'r', 8, 6], [738, -284, 'r', 8, 6], [772, -250, 'r', 8, 7], [826, -172, 'a', 9, 18], [820, -80, 'a', 6, 26], [735, 0, 'a', 4, 30], [590, 84, 'a', 3.4, 30], [420, 176, 'a', 3.4, 30], [250, 262, 'a', 3.6, 26], [110, 306, 'a', 4, 20], [26, 282, 'a', 4.6, 10], [0, 232, 'a', 5.4, 5], [0, 190, 'a', 6.6, 4.4], [0, 130, 'a', 8, 14], [0, 60, 'a', 9.4, 9], [0, 14, 'a', 9.3, 2.6], [0, -20, 'a', 9.6, 3], [0, -90, 'r', 7, 5], [0, -230, 'r', 8.5, 5], [-6, -330, 'r', 17, 7], [-50, -378, 'a', 31, 14], [-130, -380, 'a', 37, 14], [PL.lift[0] + 30, PL.lift[1] + 37, 'a', 41, 14]];
const WAY2 = [[PL.lift[0] + 20, PL.lift[1] - 38, 'a', 92, 30], [-90, -430, 'a', 88, 30], [40, -330, 'a', 74, 26], [130, -210, 'a', 52, 20], [218, -146, 'r', 20, 12], [290, -148, 'r', 11, 8], [334, -188, 'r', 9, 7], [352, -226, 'r', 9, 6.5], [418, -272, 'r', 9, 6.5], [492, -322, 'r', 9, 6.5], [548, -384, 'r', 11, 10], [592, -470, 'r', 30, 24], [650, -580, 'a', 128, 40], [700, -650, 'a', 140, 50]];
const WAY3 = [[-420, 30, 'a', 92, 40], [-560, 300, 'a', 46, 40], [-760, 520, 'a', 20, 40], [-1020, 640, 'a', 11, 40], [-1300, 680, 'a', 12, 34], [-1500, 684, 'a', 16, 30], [-1760, 650, 'a', 22, 36], [-2010, 566, 'a', 42, 24], [-2150, 515, 'a', 50, 14], [-2235, 484, 'a', 49, 8]];
class Course {
  constructor(w, first, H = TH) {
    const pts = (first ? [first] : []).concat(w).map(q => new V3(q[0], q[2] === 'a' ? q[3] : H(q[0], q[1]) + q[3], q[1])), W = (first ? [first] : []).concat(w).map(q => q[4]);
    const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), n = Math.round(c.getLength() / 4); this.p = c.getSpacedPoints(n); this.n = this.p.length; this.ds = c.getLength() / n;
    // 每點的半寬：按最近的控制點內插
    let j = 0; this.w = this.p.map(p => { while (j < pts.length - 2 && p.distanceTo(pts[j + 1]) < 5) j++; while (j < pts.length - 2 && p.distanceTo(pts[j + 1]) > p.distanceTo(pts[Math.min(j + 2, pts.length - 1)])) j++; const a = p.distanceTo(pts[j]), b = p.distanceTo(pts[j + 1]); return lerp(W[j], W[j + 1], a / (a + b + .01)); });
    const nar = this.w.map((q, i) => q < 14 ? i : -1).filter(i => i >= 0); this.room = this.w.map((q, i) => { let d = 1e9; for (const k of nar) d = Math.min(d, Math.abs(k - i) * this.ds); return clamp(d * .34 - 10, 0, 120); }); this.i = 0;
  }
  at(i) { return this.p[clamp(Math.round(i), 0, this.n - 1)]; }
  near(x, z) { let b = 1e9, k = 0; for (let i = 0; i < this.n; i += 2) { const d = (this.p[i].x - x) ** 2 + (this.p[i].z - z) ** 2; if (d < b) { b = d; k = i; } } return k; }
  track(p) { let b = 1e9, k = this.i; for (let i = this.i; i < Math.min(this.n, this.i + 30); i++) { const d = this.p[i].distanceToSquared(p); if (d < b) { b = d; k = i; } } this.i = k; const a = this.at(k), c = this.at(k + 2), dx = c.x - a.x, dz = c.z - a.z, L = Math.hypot(dx, dz) || 1; return { a, nx: -dz / L, nz: dx / L, lat: (p.x - a.x) * -dz / L + (p.z - a.z) * dx / L, w: this.w[k], k: k / (this.n - 1), s: k * this.ds }; }
}

/* ---------- 模型讀取 ---------- */
const MOD = {};
async function grab(list, onP) {
  const got = list.map(() => 0), all = list.reduce((a, b) => a + b[1], 0);
  return Promise.all(list.map(async ([u, sz], i) => { const r = await fetch(u + '?v=0.60'); if (!r.ok) throw new Error(u + ' ' + r.status); const rd = r.body.getReader(), ch = []; for (;;) { const { done, value } = await rd.read(); if (done) break; ch.push(value); got[i] += value.length; onP(Math.min(1, got.reduce((a, b) => a + b) / all)); } return new Blob(ch); }));
}
const glowMat = (o = {}) => { const m = new THREE.MeshLambertMaterial({ vertexColors: true, ...o }); m.onBeforeCompile = s => { s.vertexShader = 'attribute float glow;varying float vG;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=glow;'); s.fragmentShader = 'varying float vG;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vG*1.5;'); }; return m; };
let MMAT;
function readModels(j) {
  const un = (b, T) => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new T(u.buffer); }; MMAT ||= glowMat();
  for (const [k, o] of Object.entries(j)) { const g = new THREE.BufferGeometry(), p = un(o.p, Int16Array), c = un(o.c, Uint8Array), n = p.length / 3, P = new Float32Array(p.length), C = new Float32Array(p.length), E = new Float32Array(n); for (let i = 0; i < p.length; i++) P[i] = p[i] * o.s; for (let i = 0; i < n; i++) { for (let a = 0; a < 3; a++) C[i * 3 + a] = (c[i * 4 + a] / 255) ** 2; E[i] = c[i * 4 + 3] / 255; } g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(un(o.n, Int8Array), 3, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('glow', new THREE.BufferAttribute(E, 1)); g.setIndex(new THREE.BufferAttribute(un(o.i, Uint32Array), 1)); g.computeBoundingSphere(); MOD[k] = g; }
}
const mdl = (k, x, y, z, ry = 0, s = 1) => { const m = new THREE.Mesh(MOD[k], MMAT); m.position.set(x, y, z); m.rotation.y = ry; m.scale.setScalar(s); m.castShadow = m.receiveShadow = true; return m; };

const TOD_L = [
  { top: '#2f7fd0', hor: '#ffe3b8', glow: '#ffe2a0', sun: [-.8, .5, .42], sc: '#ffe2b4', si: 3.5, hs: '#bcd8ff', hg: '#cfa078', hi: 1.6, cl: '#fff6e6', cd: '#b9bfd6', st: 0 },
  { top: '#3c6fb8', hor: '#ffc487', glow: '#ffd583', sun: [-.9, .25, .4], sc: '#ffbe78', si: 3.8, hs: '#c3c8f2', hg: '#c98c6c', hi: 1.5, cl: '#ffdcae', cd: '#9a80ac', st: 0 },
  { top: '#2a3a80', hor: '#ff9d68', glow: '#ffb45e', sun: [-.985, .085, .14], sc: '#ff9a58', si: 2.9, hs: '#a7a4e4', hg: '#9a6a70', hi: 1.45, cl: '#ffb795', cd: '#74609a', st: .7 }];

class City extends World {
  constructor(sc, tex, o = {}) { super(sc, false); this.T = o.T || TOD_L; this.th = o.th || TH; this.tex = tex; this.npc = []; this.R = new Float32Array(580 * 280).fill(-9); sc.fog.near = 320; sc.fog.far = 3600; this.c1 = new Course(o.way1 || WAY1, null, this.th); this.c2 = new Course(o.way2 || WAY2, null, this.th); this.build(); }
  ri(x, z) { const i = Math.round((x + 2800) / 8), j = Math.round((z + 1500) / 8); return i < 0 || j < 0 || i >= 580 || j >= 280 ? -1 : j * 580 + i; }
  roof(x, z) { const i = this.ri(x, z); return Math.max(0, this.th(x, z), i < 0 ? 0 : this.R[i]); }
  mark(x, z, r, h) { for (let a = -r; a <= r; a += 7) for (let b = -r; b <= r; b += 7) { const i = this.ri(x + a, z + b); if (i >= 0) this.R[i] = Math.max(this.R[i], h); } }
  build() {
    _seed = 4242; this.sky(); this.ground(); this.marks(); this.houses(); this.river(); this.extras(); this.cloudsL(); this.birds();
  }
  put(k, x, z, ry = 0, y = null, s = 1) { const m = mdl(k, x, y ?? TH(x, z), z, ry, s); this.scene.add(m); return m; }
  inst(k, list, mat = MMAT) { if (!list.length) return null; const m = new THREE.InstancedMesh(MOD[k], mat, list.length), o = new THREE.Object3D(); list.forEach((q, i) => { o.position.set(q[0], q[1], q[2]); o.rotation.set(0, q[3] || 0, 0); o.scale.setScalar(q[4] || 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); this.scene.add(m); return m; }

  ground() {
    const mk = (x0, x1, z0, z1, st) => {
      const nx = Math.round((x1 - x0) / st), nz = Math.round((z1 - z0) / st), pos = [], idx = [];
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = lerp(x0, x1, i / nx), z = lerp(z0, z1, j / nz); pos.push(x, TH(x, z), z); }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; if (Math.max(pos[a * 3 + 1], pos[b * 3 + 1], pos[c * 3 + 1], pos[d * 3 + 1]) < 0) continue; idx.push(a, c, b, b, c, d); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; this.scene.add(m);
    };
    const mat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
    mat.onBeforeCompile = s => {
      s.vertexShader = 'varying vec3 wp;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nwp=position;');
      s.fragmentShader = 'varying vec3 wp;' + NOISE + '\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        vec2 p=wp.xz;float D=length(vViewPosition);float fine=(h21(floor(p*3.5))-.5)*smoothstep(90.,15.,D);
        vec3 st=vec3(.60,.52,.41)*(1.+fine*.28+(vn(p*.08)-.5)*.16);
        float sl=1.-normalize(vNormal).y*0.;vec3 gr=mix(vec3(.20,.30,.09),vec3(.33,.38,.13),vn(p*.11));
        float far=smoothstep(900.,1300.,p.y)+smoothstep(-700.,-1000.,p.x)*.0;float gk=smoothstep(.50,.72,vn(p*.012+4.))*smoothstep(1150.,1500.,abs(p.x-250.))+far;
        vec3 c=mix(st,gr,clamp(gk,0.,1.));
        float cs=length(p-vec2(${PL.castle[0].toFixed(1)},${PL.castle[1].toFixed(1)}));c=mix(c,gr,smoothstep(105.,70.,cs)*.85);
        // 羅西烏廣場：黑白波浪石板路
        vec2 q=p-vec2(${PL.rossio[0].toFixed(1)},${PL.rossio[1].toFixed(1)});float in1=step(abs(q.x),42.)*step(abs(q.y),74.);float wv=smoothstep(-.12,.12,sin((q.y+sin(q.x*.42)*2.3)*1.15));c=mix(c,mix(vec3(.05,.055,.06),vec3(.78,.74,.66),wv)*(1.+fine*.2),in1);
        // 奧古斯塔街和商業廣場
        float au=step(abs(p.x),7.5)*step(p.y,-6.)*step(-560.,p.y);float dia=step(.5,fract((abs(p.x)+abs(mod(p.y,9.)-4.5))/4.5));c=mix(c,mix(vec3(.72,.68,.6),vec3(.16,.16,.17),dia*step(1.4,abs(p.x))*step(abs(p.x),5.)),au);
        float pc=step(abs(p.x),88.)*step(6.,p.y)*step(p.y,186.);vec2 gq=abs(fract(p/12.)-.5);c=mix(c,mix(vec3(.74,.67,.55),vec3(.58,.5,.4),smoothstep(.47,.485,max(gq.x,gq.y)))*(1.+fine*.15),pc);
        diffuseColor.rgb=c;`);
    };
    mk(-760, 1420, -1180, 320, 9); mk(-3400, -760, -900, 620, 22); mk(1420, 2400, -1500, -500, 24); mk(-760, 1420, -1900, -1180, 36); mk(-3400, 2600, 1050, 2700, 60);
    // 河堤
    const P = [], I = []; let n = 0; for (let x = -3400; x <= 2400; x += 14) { const z = shoreZ(x); for (const [o, y] of [[-7, 3.45], [1.2, 3.45], [1.2, 4.1], [2.2, 4.1], [2.6, -3]]) P.push(x, y, z + o); if (n) for (let k = 0; k < 4; k++) { const a = (n - 1) * 5 + k, b = n * 5 + k; I.push(a, a + 1, b, b, a + 1, b + 1); } n++; }
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g = g.toNonIndexed(); g.computeVertexNormals(); const q = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: '#d9cbb0', side: THREE.DoubleSide })); q.receiveShadow = true; this.scene.add(q);
  }
  marks() {
    const p = this.put.bind(this), H = -Math.PI / 2;
    p('castle', ...PL.castle); this.mark(...PL.castle, 40, TH(...PL.castle) + 22); p('se', PL.se[0], PL.se[1], H); this.mark(PL.se[0] + 22, PL.se[1], 24, TH(...PL.se) + 30);
    p('dome', ...PL.dome, H); this.mark(...PL.dome, 24, TH(...PL.dome) + 54); p('vicente', ...PL.vicente, H); this.mark(...PL.vicente, 26, TH(...PL.vicente) + 34);
    p('carmo', PL.carmo[0], PL.carmo[1], H); this.mark(...PL.carmo, 24, TH(...PL.carmo) + 20); p('lift', ...PL.lift, 0, 4.4); this.mark(...PL.lift, 7, 52);
    p('arch', 0, 0, 0, 3.3); this.mark(0, 0, 16, 36); p('horse', 0, 92, 0, 3.3); this.mark(0, 92, 6, 20); for (const s of [-1, 1]) p('column', s * 8.4, 204, 0, 2.6);
    const A = []; for (const s of [-1, 1]) { for (let k = 0; k < 11; k++) A.push([s * 92, 3.3, 22 + k * 12, -s * Math.PI / 2, 1]); for (let k = 0; k < 6; k++) A.push([s * (22 + k * 12), 3.3, 0, 0, 1]); p('tower', s * 97, 161, 0, 3.3); this.mark(s * 97, 90, 9, 20); this.mark(s * 97, 130, 9, 22); this.mark(s * 97, 50, 9, 20); this.mark(s * 50, -4, 22, 20); } this.inst('arcade', A);
    // 河邊石階
    const B = new Bag(); for (let i = 0; i < 6; i++) B.add(G.box, M4(0, 2.9 - i * .6, 193 + i * 2.6, 0, 46, .7, 3), i % 2 ? '#e2d5ba' : '#d3c4a6'); this.mesh(B);
    p('bridge', ...PL.bridge, 0, 0); p('belem', PL.belem[0], PL.belem[1], Math.PI, .6); this.mark(...PL.belem, 12, 42);
  }

  houses() {
    /* 一款幾何，靠每間屋自己的格號選立面 */
    const pos = [], uv = [], cell = [], nor = [], tri = (a, b, c, ua, ub, uc, k) => { const A = new V3(...a), B = new V3(...b), C = new V3(...c), n = B.clone().sub(A).cross(C.clone().sub(A)).normalize(); for (const [q, u] of [[a, ua], [b, ub], [c, uc]]) { pos.push(...q); uv.push(...u); nor.push(n.x, n.y, n.z); cell.push(k); } };
    const quad = (a, b, c, d, k, r = [0, 0, 1, 1]) => { tri(a, b, c, [r[0], r[1]], [r[2], r[1]], [r[2], r[3]], k); tri(a, c, d, [r[0], r[1]], [r[2], r[3]], [r[0], r[3]], k); };
    const h = .5; quad([-h, 0, h], [h, 0, h], [h, 1, h], [-h, 1, h], -1); quad([h, 0, -h], [-h, 0, -h], [-h, 1, -h], [h, 1, -h], -1); quad([h, 0, h], [h, 0, -h], [h, 1, -h], [h, 1, h], 10); quad([-h, 0, -h], [-h, 0, h], [-h, 1, h], [-h, 1, -h], 10);
    const o = .545, e = .56, t = 1.19; quad([-o, .985, e], [o, .985, e], [o, t, 0], [-o, t, 0], 11, [0, .02, 1, .55]); quad([o, .985, -e], [-o, .985, -e], [-o, t, 0], [o, t, 0], 11, [0, .02, 1, .55]); tri([h, 1, h], [h, 1, -h], [h, t - .012, 0], [.05, .8], [.95, .8], [.5, .98], 10); tri([-h, 1, -h], [-h, 1, h], [-h, t - .012, 0], [.05, .8], [.95, .8], [.5, .98], 10); quad([-o, .985, -e], [o, .985, -e], [o, .985, e], [-o, .985, e], 10, [.4, .96, .6, .99]);
    const bx = (x, y, z, sx, sy, sz, k, r) => { const a = x - sx, b = x + sx, c = z - sz, d = z + sz, f = y + sy; quad([a, y, d], [b, y, d], [b, f, d], [a, f, d], k, r); quad([b, y, c], [a, y, c], [a, f, c], [b, f, c], k, r); quad([b, y, d], [b, y, c], [b, f, c], [b, f, d], k, r); quad([a, y, c], [a, y, d], [a, f, d], [a, f, c], k, r); quad([a, f, d], [b, f, d], [b, f, c], [a, f, c], 11, [.1, .1, .2, .2]); };
    bx(.26, 1.02, -.16, .05, .24, .05, 10, [.4, .4, .5, .55]); bx(-.18, 1.0, .3, .1, .15, .17, 10, [.17, .33, .35, .5]);
    const mat = new THREE.MeshLambertMaterial({ map: this.tex[0], normalMap: this.tex[1], normalScale: new THREE.Vector2(.9, .9) });
    mat.onBeforeCompile = s => { s.vertexShader = 'attribute float cell,fac;attribute vec3 tint;varying vec3 vT;\n' + s.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
        {float k=cell<0.?fac:cell;vec2 q=uv*vec2(.985,.99)+vec2(.0075,.005);vec2 u=vec2((mod(k,4.)+q.x)/4.,1.-(floor(k/4.+.01)+1.-q.y)/3.);vMapUv=u;vNormalMapUv=u;vT=tint;}`); s.fragmentShader = 'varying vec3 vT;uniform float uLit;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb*=vT*1.12;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        {vec3 m=diffuseColor.rgb;totalEmissiveRadiance+=m*smoothstep(.55,.95,m.r)*smoothstep(.5,.2,m.b)*smoothstep(.34,.5,m.g)*.55*uLit;}`); s.uniforms.uLit = this.lit; };
    this.lit = { value: 0 };
    this.fronts = []; const L = [], c1 = this.c1, c2 = this.c2, no = []; // 保留空地：x,z,r
    this.shop = [-292, -338]; this.fadoH = [985, -668]; no.push([...PL.castle, 62], [PL.se[0] + 14, PL.se[1], 40], [...PL.dome, 42], [PL.vicente[0], PL.vicente[1], 30], [PL.vicente[0] + 14, PL.vicente[1] - 26, 26], [PL.carmo[0] + 18, PL.carmo[1], 27], [PL.lift[0], PL.lift[1], 15], [PL.lift[0] - 18, PL.lift[1], 9], [...this.shop, 15], [...this.fadoH, 16], [PL.portas[0] - 6, PL.portas[1] + 6, 21], [PL.se[0] - 26, PL.se[1], 20]);
    const clear = (x, z, g = 7) => { if (x > -112 && x < 112 && z > -12) return false; if (Math.abs(x - PL.rossio[0]) < 52 && Math.abs(z - PL.rossio[1]) < 84) return false; if (shoreZ(x) - z < 16) return false; for (const [a, b, r] of no) if (Math.hypot(x - a, z - b) < r) return false; for (const c of [c1, c2]) { const k = c.near(x, z), q = c.p[k]; if (q.y < TH(x, z) + 24 && Math.hypot(q.x - x, q.z - z) < c.w[k] + g) return false; } return true; };
    const add = (x, z, ry, w, d, H, f) => { const c = Math.cos(ry) * w * .4, s = Math.sin(ry) * w * .4, y = Math.min(TH(x, z), TH(x + c, z - s), TH(x - c, z + s)) - .4; if (y < 1) return; L.push([x, y, z, ry, w, H + Math.max(0, TH(x, z) - y) * .6, d, f]); this.mark(x, z, 4, y + H * 1.2); };
    // 沿飛行窄街兩旁排屋
    const line = (c, a, b, step) => { for (let i = a; i < b; i += step) { const p = c.at(i), q = c.at(i + 2), dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz); for (const s of [-1, 1]) { const o = c.w[Math.round(i)] + 5.6 + rnd() * .8, x = p.x - dz / l * o * s, z = p.z + dx / l * o * s; if (no.some(([a1, b1, r]) => Math.hypot(x - a1, z - b1) < r - 3) || shoreZ(x) - z < 9) continue; { const ry = Math.atan2(-s * (-dz / l), -s * (dx / l)); add(x, z, ry, rr(9, 10), 9, rr(10.5, 15), pick([0, 1, 2, 3, 4, 5, 6, 7, 8, 9])); const e = L[L.length - 1]; if (e && e[0] === x) this.fronts.push({ x, y: e[1], z, ry, H: e[5], d: 9 }); } } } };
    const near1 = (x, z) => c1.near(x, z); line(c1, near1(600, -392), near1(778, -240), 2.35); line(c2, c2.near(212, -150), c2.near(548, -384), 2.35);
    // 下城區：地震後重建的棋盤街
    for (let bz = -34; bz > -545; bz -= 66) for (const x0 of [-161, -121, -81, -41, 9, 49, 89]) for (const sd of [0, 1]) for (let k = 0; k < 6; k++) { const x = x0 + (sd ? 24 : 8), z = bz - 5 - k * 9.6; if (x0 === -161 && z < -395 && z > -440) continue; if (clear(x, z, 2)) { if (Math.abs(x) < 20 && z > -380) this.fronts.push({ x, y: TH(x, z) - .4, z, ry: sd ? Math.PI / 2 : -Math.PI / 2, H: 16.5, d: 15.5 }); add(x, z, sd ? Math.PI / 2 : -Math.PI / 2, 9.6, 15.5, 16.5, [0, 3, 8, 0, 5, 3, 9, 1][(Math.floor(-bz / 66) * 3 + k + (x0 > 0 ? 2 : 0)) % 8]); } }
    const baixa = (x, z) => x > -172 && x < 134 && z < 0 && z > -560;
    // 山坡舊區：順着斜坡排列
    const fill = (x0, x1, z0, z1, st, den) => { for (let x = x0; x < x1; x += st) for (let z = z0; z < z1; z += st) { const X0 = x + rr(-2.4, 2.4), Z0 = z + rr(-2.4, 2.4); if (rnd() > den || baixa(X0, Z0)) continue; if (!clear(X0, Z0, 13)) continue; const gx = TH(X0 + 9, Z0) - TH(X0 - 9, Z0), gz = TH(X0, Z0 + 9) - TH(X0, Z0 - 9), s = Math.hypot(gx, gz); if (s > 15) continue; const ry = s > 1 ? Math.atan2(-gx, -gz) : Math.floor(rnd() * 4) * 1.571; add(X0, Z0, ry + rr(-.1, .1), rr(9, 11.5), rr(8.5, 11), rr(8.5, 15.5), Math.floor(rnd() * 10)); } };
    fill(-750, 1400, -1160, 330, 13.6, .9); fill(-2700, -760, 60, 460, 21, .82); fill(-2700, -760, -500, 60, 34, .8); fill(-500, 1300, -1700, -1160, 30, .8);
    // 分區，讓看不見的不用畫
    const B = {}; for (const q of L) (B[Math.floor(q[0] / 260) + ',' + Math.floor(q[2] / 260)] ||= []).push(q); const O = new THREE.Object3D(); this.count = L.length;
    for (const l of Object.values(B)) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('cell', new THREE.Float32BufferAttribute(cell, 1));
      g.setAttribute('fac', new THREE.InstancedBufferAttribute(new Float32Array(l.map(q => q[7])), 1)); g.setAttribute('tint', new THREE.InstancedBufferAttribute(new Float32Array(l.flatMap(() => { const v = rr(.84, 1.08); return [v * rr(.97, 1.03), v, v * rr(.95, 1.02)]; })), 3));
      const m = new THREE.InstancedMesh(g, mat, l.length); l.forEach((q, i) => { O.position.set(q[0], q[1], q[2]); O.rotation.set(0, q[3], 0); O.scale.set(q[4], q[5], q[6]); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); this.scene.add(m);
    }
    this.hgeo = { pos, nor, uv, cell, mat }; this.clearAt = clear;
  }
  single(x, y, z, ry, w, H, d, f) { const q = this.hgeo, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(q.uv, 2)); g.setAttribute('cell', new THREE.Float32BufferAttribute(q.cell, 1)); g.setAttribute('fac', new THREE.InstancedBufferAttribute(new Float32Array([f]), 1)); g.setAttribute('tint', new THREE.InstancedBufferAttribute(new Float32Array([1.05, 1.05, 1.05]), 3)); const m = new THREE.InstancedMesh(g, q.mat, 1); m.setMatrixAt(0, M4(x, y, z, ry, w, H, d)); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); this.scene.add(m); }

  extras() {
    const sc = this.scene, box = (B, x, y, z, a, b, c, col, ry = 0) => B.add(G.box, M4(x, y + b / 2, z, ry, a, b, c), col);
    // 三位收信人和他們的屋頂露台
    const terr = (x, z, ry, H, f, k, extra) => { const y = TH(x, z) - .4; if (f !== null) this.single(x, y, z, ry, 12, H, 11, f); const top = y + H; const B = new Bag(); if (f !== null) { box(B, x, top * 1 + H * .19 + .1, z, 9, .5, 8, '#c8a070', ry); const c = Math.cos(ry), s = Math.sin(ry); for (let i = -4; i <= 4; i++) for (const q of [-4, 4]) box(B, x + c * i + s * q, top + H * .19 + .6, z - s * i + c * q, .12, 1, .12, '#33413f', ry); for (const q of [-4, 4]) box(B, x + s * q, top + H * .19 + 1.6, z + c * q, 9, .12, .12, '#33413f', ry); this.mesh(B); } const Y = f !== null ? top + H * .19 + .6 : extra; const m = mdl(k, x, Y, z, ry, 2.1); sc.add(m); const arm = mdl('arm_r', .2, 1.12, 0); m.add(arm); this.npc.push({ k, x, y: Y, z, m, arm, done: 0, ry }); return Y; };
    const Y1 = terr(...this.shop, 0, 13, 1, 'p_nata'); 
    terr(PL.se[0] - .5, PL.se[1], -Math.PI / 2, 0, null, 'p_bell', TH(...PL.se) + 19.2); terr(...this.fadoH, 0, 12, 5, 'p_fado');
    // 收信人上空的巨型標記
    const GM = glowMat({ fog: false, emissive: '#ffffff', emissiveIntensity: .05 }); this.goal = {}; for (const [k, mo, s, dy] of [['p_nata', 'nata', 3.1, 17], ['p_bell', 'o_bell', 13, 15], ['p_fado', 'o_guitar', 10.5, 15]]) { const n = this.npc.find(q => q.k === k), g = new THREE.Group(), m = new THREE.Mesh(MOD[mo], GM); m.scale.setScalar(s); if (mo === 'o_guitar') m.position.y = -3; if (mo === 'o_bell') m.position.y = -3; g.add(m); g.position.set(n.x, n.y + dy, n.z); g.m = m; g.y0 = n.y + dy; this.goal[k] = g; sc.add(g); }
    const V = PL.portas, base = TH(V[0] - 6, V[1] + 6), c = this.c1; this.people(c, V, base);
    // 太陽門觀景台欄杆
    const B = new Bag(); for (let i = 0; i < 22; i++) box(B, V[0] - 20 + i * 1.7, base, V[1] + 15.5, .14, 1.2, .14, '#33413f'); box(B, V[0] - 2, base + 1.2, V[1] + 15.5, 37, .14, .2, '#33413f');
    // 城堡起飛木台
    const C = PL.castle, cy = TH(...C) + 14.1, d = Math.atan2(-(480 - C[0] - 22), -(-462 - C[1] - 27)); this.yaw0 = d; const dx = -Math.sin(d), dz = -Math.cos(d); this.p0 = new V3(C[0] + 22 + dx * 9.5, cy + 1.25, C[1] + 27 + dz * 9.5); for (let i = 0; i < 9; i++) B.add(G.box, M4(C[0] + 22 + dx * (i * 1.6 - 2), cy + .1, C[1] + 27 + dz * (i * 1.6 - 2), d, 3.4, .26, 1.5), i % 2 ? '#c08a58' : '#ae7a4c');
    // 煙囪和蛋撻香熱氣
    box(B, PL.lift[0] + 24, 20, PL.lift[1] + 6, 2, 8, 2, '#c9a27e'); this.mesh(B);
    // 電車軌和電車
    const tp = [[40, -128], [130, -128], [225, -140], [292, -150], [332, -186], [352, -226], [418, -272], [492, -322], [548, -384], [575, -440], [600, -520]].map(([x, z]) => new V3(x, 0, z)), cv = new THREE.CatmullRomCurve3(tp, false, 'centripetal'); this.tp = cv.getSpacedPoints(260); this.tl = cv.getLength(); for (const p of this.tp) p.y = TH(p.x, p.z);
    const rp = [], ri = []; this.tp.forEach((p, i) => { const q = this.tp[Math.min(i + 1, 260)], o = this.tp[Math.max(0, i - 1)], X = q.x - o.x, Z = q.z - o.z, l = Math.hypot(X, Z); for (const w of [-.76, -.66, .66, .76]) rp.push(p.x - Z / l * w, p.y + .16, p.z + X / l * w); if (i) for (const k of [0, 2]) { const a = (i - 1) * 4 + k, b = i * 4 + k; ri.push(a, a + 1, b, b, a + 1, b + 1); } }); const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rg.setIndex(ri); rg.computeVertexNormals(); sc.add(new THREE.Mesh(rg, new THREE.MeshLambertMaterial({ color: '#8f8a82', side: THREE.DoubleSide })));
    this.tram = mdl('tram', 0, 0, 0, 0, 1.18); sc.add(this.tram); this.tramAt(40); this.tram2 = mdl('tram', 0, 0, 0, 0, 1.18); sc.add(this.tram2); this.tramAt(190, this.tram2, -1);
    // 觀景台和羅西烏廣場的咖啡座
    const um = []; for (let i = 0; i < 13; i++) { const a = i * 2.4, r = 5 + i * 1.05; um.push([V[0] - 13 + Math.cos(a) * r * 1.3, TH(V[0] - 13 + Math.cos(a) * r * 1.3, V[1] - 6 + Math.sin(a) * r * .8), V[1] - 6 + Math.sin(a) * r * .8, i, 1.5]); } for (const s of [-1, 1]) for (let i = 0; i < 9; i++) um.push([PL.rossio[0] + s * 36, TH(...PL.rossio), PL.rossio[1] - 56 + i * 13, i, 1.5]); for (const s of [-1, 1]) for (let i = 0; i < 12; i++) um.push([s * 80, 3.35, 24 + i * 11, i, 1.5]); this.inst('sun', um);
    // 樹
    const t = { tree: [], pine: [], jac: [] }; for (let i = 0; i < 46; i++) { const a = rnd() * 6.28, r = rr(44, 66), x = C[0] + Math.cos(a) * r, z = C[1] + Math.sin(a) * r; if (c.p.some(q => q.y < TH(x, z) + 20 && Math.hypot(q.x - x, q.z - z) < 14)) continue; t.pine.push([x, TH(x, z), z, a, rr(.9, 1.5)]); }
    for (let i = 0; i < 260; i++) { const x = rr(-700, 1300), z = rr(-1100, 250); if (TH(x, z) < 2 || !this.clearAt(x, z, 9) || (x > -172 && x < 134)) continue; (i % 4 ? t.tree : t.jac).push([x, TH(x, z), z, i, rr(1, 1.9)]); } for (let x = -650; x < 1100; x += 24) if (Math.abs(x) > 115) t.tree.push([x, 3.4, shoreZ(x) - 10, x, 1.2]); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) t.jac.push([PL.rossio[0] + s * 46, TH(...PL.rossio), PL.rossio[1] - 60 + i * 24, i, 1.3]); for (let i = 0; i < 90; i++) { const x = rr(-2650, -800), z = shoreZ(x) - rr(12, 380); t.tree.push([x, TH(x, z), z, i, rr(1.4, 2.4)]); } for (const k in t) this.inst(k, t[k]);
    // 晾衫繩
    const pal = ['#ef6f53', '#fff6e2', '#2f9c97', '#f3b63f', '#e58fa0', '#5b8fc9', '#fffdf5']; let n = 0;
    for (let i = c.near(628, -374); i < c.near(766, -254); i += 5, n++) this.cloth(c, i, [3.6, -3.6, 5, .4, -2.6][n % 5], pal); for (let i = this.c2.near(360, -232); i < this.c2.near(530, -360); i += 11, n++) this.cloth(this.c2, i, 5.5, pal);
    // 船
    this.boats = []; for (const [k, x, z, v, s] of [['ferry', 420, 560, -7, 1.9], ['ferry', -420, 900, 8, 1.9], ['sail', 620, 210, -2, 1.3], ['sail', 360, 330, -2.4, 1.5], ['sail', 930, 30, -1.6, 1.3], ['sail', -240, 420, 1.8, 1.4], ['sail', -900, 800, 2, 1.6], ['sail', -1250, 560, 1.6, 1.4], ['sail', -1900, 760, 2, 1.6], ['ferry', -1700, 860, -6, 1.9]]) { const m = mdl(k, x, 0, z, v > 0 ? Math.PI / 2 : -Math.PI / 2, s); sc.add(m); this.boats.push([m, v, x]); }
    this.smoke(); this.notes();
  }
  /* ---------- 居民：近的才畫，會揮手、跳、跳舞、跑 ---------- */
  people(c, V, base) {
    const F = this.folk = [], T = ['p_a', 'p_b', 'p_c', 'p_d', 'p_f', 'p_g'], add = (x, y, z, ry, m = 'wave', k = pick(T), s = rr(1.35, 1.6)) => F.push({ x, y, z, ry, m, k, s, hi: 0, up: -1, j: rnd() * 6, x0: x, z0: z }); this.ftype = [...T, 'p_e', 'p_nata', 'p_fado'];
    for (let i = 0; i < 20; i++) add(V[0] - 16 + i * 1.75, base + .1, V[1] + 12.6 + Math.sin(i * 1.7) * 1.3, Math.PI + rr(-.4, .4)); for (let i = 0; i < 9; i++) add(V[0] - 22 + rr(0, 26), TH(V[0] - 10, V[1]) + .05, V[1] - 9 + rr(-5, 6), rnd() * 6.3); add(V[0] - 24, TH(V[0] - 24, V[1] + 2), V[1] + 2, 1.4, 'play', 'p_e', 1.6); add(V[0] - 24, TH(V[0] - 24, V[1] + 5), V[1] + 5, 1.5, 'play', 'p_fado', 1.5);
    for (let i = 0; i < 34; i++) for (const s of [-1, 1]) add(s * (11.5 + (i % 3) * 1.5), 3.35, 26 + i * 4.5, -s * 1.57, 'wave'); for (let i = 0; i < 8; i++) add((i % 2 ? 1 : -1) * (5.5 + i * .5), 3.35, 168 - i * 3.5, Math.PI, 'run', i % 3 ? 'p_f' : 'p_b', rr(1, 1.2)); add(-20, 3.35, 60, 1.2, 'play', 'p_e', 1.7);
    for (let i = 0; i < 46; i++) { const z = -26 - i * 7.4, s = i % 2 ? 1 : -1; add(s * rr(5.4, 7.2), TH(0, z) + .08, z, -s * 1.57 + rr(-.3, .3), i % 9 === 4 ? 'play' : 'wave', i % 9 === 4 ? (i % 2 ? 'p_e' : 'p_fado') : pick(T)); }
    const side = (cv, a, b, st, off) => { for (let i = a, n = 0; i < b; i += st, n++) { const p = cv.at(i), q = cv.at(i + 2), l = Math.hypot(q.x - p.x, q.z - p.z) || 1, s = n % 2 ? 1 : -1, x = p.x - (q.z - p.z) / l * off * s, z = p.z + (q.x - p.x) / l * off * s; add(x, TH(x, z) + .05, z, Math.atan2(p.x - x, p.z - z)); } }; side(c, c.near(626, -376), c.near(774, -246), 2, 5); const d = this.c2; side(d, d.near(300, -150), d.near(545, -380), 3, 5.4);
    for (let x = 160; x < 790; x += 13) { const z = shoreZ(x) - rr(2.5, 6); add(x, 3.5, z, rr(-.5, .5), 'wave'); } const R = PL.rossio, ry = TH(...R) + .1; for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283; F.push({ x: R[0], y: ry, z: R[1] + 24, ry: 0, m: 'dance', k: T[i % 6], s: 1.5, a, hi: 0, up: -1, j: i, x0: R[0], z0: R[1] + 24 }); } add(R[0], ry, R[1] + 24, 0, 'play', 'p_e', 1.8); for (let i = 0; i < 14; i++) add(R[0] + rr(-34, 34), ry, R[1] + rr(-66, 66), rnd() * 6.3);
    const C = PL.castle, cy = TH(...C) + .5; for (let i = 0; i < 9; i++) add(C[0] - 20 + i * 5, cy, C[1] + 15 + Math.sin(i) * 3, rr(-.4, .9)); for (let i = 0; i < 7; i++) add(C[0] + 14 + i * 1.6, cy + 8.1, C[1] + 24.2 - Math.abs(i - 3) * .1, .5, 'wave', pick(T), 1.45);
    for (let i = 0; i < 9; i++) add(PL.belem[0] - 4.2 + (i % 3) * 1.1 - 1, 34.95, PL.belem[1] - 6.4 + Math.floor(i / 3) * 1.25, 1.2, 'wave', T[i % 6], 1.25);
    // 陽台上的人
    const B = []; this.fronts.forEach((f, i) => { if (i % 2) return; const u = i % 4 ? .5 : .262, X = f.x + Math.sin(f.ry) * f.d / 2, Z = f.z + Math.cos(f.ry) * f.d / 2, Y = f.y + f.H * u; B.push([X, Y, Z, f.ry, 1.25]); add(X + Math.sin(f.ry) * .62, Y + .02, Z + Math.cos(f.ry) * .62, f.ry, i % 14 === 4 ? 'play' : 'wave', i % 14 === 4 ? 'p_fado' : pick(T), 1.2); }); this.inst('balc', B);
    this.fm = {}; for (const k of this.ftype) { const m = new THREE.InstancedMesh(MOD[k], MMAT, 60); m.frustumCulled = false; m.castShadow = true; m.count = 0; this.scene.add(m); this.fm[k] = m; } this.arms = new THREE.InstancedMesh(MOD.arm_r, MMAT, 540); this.arms.frustumCulled = false; this.arms.count = 0; this.scene.add(this.arms);
    // 風箏
    this.kites = []; for (let i = 0; i < 9; i++) { const x = i < 5 ? 200 + i * 130 : -60 + (i - 5) * 40, z = i < 5 ? shoreZ(x) - 5 : 40 + (i % 2) * 70, m = mdl('kite', x, 24, z, 0, 2.2); this.scene.add(m); const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V3(), new V3()]), new THREE.LineBasicMaterial({ color: '#fff6e0', transparent: true, opacity: .6 })); ln.frustumCulled = false; this.scene.add(ln); this.kites.push({ m, ln, x, z }); add(x, 3.5, z, 0, 'wave', i % 2 ? 'p_b' : 'p_f', 1.15); }
    // 對話泡
    const tx = t => cvTex(256, (x, s) => { x.font = '900 46px "Chiron GoRound TC","PingFang HK",sans-serif'; x.textAlign = 'center'; x.fillStyle = '#fff8e6'; x.beginPath(); x.roundRect(8, 70, 240, 92, 40); x.fill(); x.beginPath(); x.moveTo(108, 156); x.lineTo(128, 196); x.lineTo(150, 156); x.fill(); x.fillStyle = '#16324a'; x.fillText(t, 128, 132); }); this.words = ['Olá！', '你好呀！', 'Bom dia!', 'Bravo!', 'Uau!', '一路順風！', 'Adeus!'].map(w => { const t = tx(w); t.colorSpace = THREE.SRGBColorSpace; return t; }); this.bub = Array.from({ length: 8 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, depthTest: false, opacity: 0, toneMapped: false })); s.renderOrder = 20; s.visible = false; s.scale.setScalar(4); s.t = 9; this.scene.add(s); return s; });
    // 拋過來的蛋撻
    this.pie = mdl('nata', 0, -99, 0, 0, .34); this.scene.add(this.pie); this.toss = null;
  }
  cheer(pos, r = 95) { for (const f of this.folk) { const d = Math.hypot(f.x - pos.x, f.z - pos.z); if (d < r && f.up < -.5) f.up = d / 42; } }
  throwPie(pos) { const f = this.folk.reduce((b, q) => { const d = Math.hypot(q.x - pos.x + Math.sin(S.yaw) * 24, q.z - pos.z + Math.cos(S.yaw) * 24); return d < b[0] ? [d, q] : b; }, [1e9, null])[1]; this.toss = { a: new V3(f.x, f.y + 2, f.z), t: 0 }; f.up = 0; }
  crowd(t, dt, pos) {
    const o = new THREE.Object3D(); o.rotation.order = 'YXZ'; const n = {}; for (const k of this.ftype) n[k] = 0; let na = 0, said = 0;
    for (const f of this.folk) { const dx = pos.x - f.x, dz = pos.z - f.z, d = Math.hypot(dx, dz); if (f.up > -1) { f.up -= dt; if (f.up < -2.6) f.up = -1; } if (d > 210 || n[f.k] >= 60) continue; if (S.ld && Math.hypot(f.x - cam.position.x, f.z - cam.position.z) < 6.5) continue;
      const flying = S.spd > 6, close = d < 21 && Math.abs(pos.y - f.y) < 17; if (close && flying && !f.hi) { f.hi = 1; f.up = 0; S.hi = (S.hi || 0) + 1; if (!said && t - (this.bt || 0) > .32) { said = 1; this.bt = t; const b = this.bub.reduce((a, q) => q.t > a.t ? q : a); b.t = 0; b.visible = true; b.material.map = this.words[Math.floor(Math.random() * this.words.length)]; b.f = f; Snd.tone(620 + Math.random() * 420, .16, .06, 'sine'); } }
      const act = f.up <= 0 && f.up > -2.6 && f.up !== -1; let y = f.y, ry = d < 70 && f.m !== 'dance' && f.m !== 'run' ? Math.atan2(dx, dz) : f.ry, x = f.x, z = f.z, rz = 0;
      if (f.m === 'dance') { const a = f.a + t * .55; x = f.x0 + Math.cos(a) * 8.5; z = f.z0 + Math.sin(a) * 8.5; ry = -a - Math.PI / 2 + Math.sin(t * 3 + f.j) * .5; y += Math.abs(Math.sin(t * 5 + f.j)) * .35; } else if (f.m === 'run') { if (flying && pos.z < 235 && pos.z > -10) f.z = Math.max(18, f.z - 11 * dt); else if (!flying) f.z = f.z0; z = f.z; ry = Math.PI; y += Math.abs(Math.sin(t * 13 + f.j)) * (flying ? .3 : 0); rz = Math.sin(t * 13 + f.j) * .09; } else if (f.m === 'play') { ry = f.ry + Math.sin(t * 1.3 + f.j) * .25; rz = Math.sin(t * 4 + f.j) * .05; }
      if (act) y += Math.abs(Math.sin(f.up * 6.5)) * .75; f.cx = x; f.cy = y; f.cz = z; o.position.set(x, y, z); o.rotation.set(0, ry, rz); o.scale.setScalar(f.s); o.updateMatrix(); this.fm[f.k].setMatrixAt(n[f.k]++, o.matrix);
      const w = act ? Math.sin(t * 17 + f.j) * .5 + .15 : f.m === 'play' || f.m === 'run' ? -2.1 + Math.sin(t * 12 + f.j) * .25 : d < 150 ? Math.sin(t * 6.5 + f.j) * .42 - .15 : -2.5; o.position.set(x + Math.cos(ry) * .17 * f.s, y + 1.1 * f.s, z - Math.sin(ry) * .17 * f.s); o.rotation.set(0, ry, w); o.updateMatrix(); if (na < 540) this.arms.setMatrixAt(na++, o.matrix); }
    for (const k of this.ftype) { this.fm[k].count = n[k]; this.fm[k].instanceMatrix.needsUpdate = true; } this.arms.count = na; this.arms.instanceMatrix.needsUpdate = true;
    for (const b of this.bub) { b.t += dt; if (!b.f || b.t > 1.9) { b.visible = false; continue; } const k = sst(0, .18, b.t); b.position.set(b.f.cx, b.f.cy + 3.4 * b.f.s * .8 + b.t * .5, b.f.cz); b.scale.setScalar(4.2 * k); b.material.opacity = sst(1.9, 1.5, b.t); }
    this.kites.forEach((k, i) => { const x = k.x - 9 + Math.sin(t * .6 + i * 2) * 5, y = 25 + Math.sin(t * .9 + i) * 3.5 + i % 3 * 3, z = k.z + 5 + Math.cos(t * .5 + i) * 3; k.m.position.set(x, y, z); k.m.rotation.set(.35, .4 + Math.sin(t * .7 + i) * .4, Math.sin(t * 1.4 + i) * .25); const a = k.ln.geometry.attributes.position; a.setXYZ(0, x, y, z); a.setXYZ(1, k.x, 5.4, k.z); a.needsUpdate = true; });
    if (this.toss) { const q = this.toss; q.t += dt / .95; this.pie.position.lerpVectors(q.a, pos, Math.min(1, q.t)); this.pie.position.y += Math.sin(Math.min(1, q.t) * Math.PI) * 2.6; this.pie.rotation.set(t * 9, t * 5, 0); if (q.t >= 1) { this.toss = null; this.pie.position.y = -99; S.pies = (S.pies || 0) + 1; S.spd += 5; Snd.crunch(); } }
  }
  tramAt(s, m = this.tram, dir = 1) { const i = clamp(s / this.tl * 260, 0, 259), a = this.tp[Math.floor(i)], b = this.tp[Math.floor(i) + 1], f = i % 1, q = this.tp[Math.min(260, Math.floor(i) + 2)]; m.position.lerpVectors(a, b, f); m.position.y += .14; m.rotation.set(0, 0, 0); m.rotation.order = 'YXZ'; m.rotation.y = Math.atan2(q.x - a.x, q.z - a.z) + (dir < 0 ? Math.PI : 0); m.rotation.x = -Math.atan2(q.y - a.y, Math.hypot(q.x - a.x, q.z - a.z)) * dir; }
  cloth(cv, i, dy, pal) {
    const p = cv.at(i), q = cv.at(i + 2), yaw = Math.atan2(-(q.x - p.x), -(q.z - p.z)), w = cv.w[i] + 2.4, pos = [], cl = [], hang = [], ph = [], c = new THREE.Color(), yAt = u => -(1 - (2 * u - 1) ** 2) * 1;
    for (let u = .07; u < .93;) { const cw = rr(.9, 1.7) / (2 * w), h = rr(1, 1.9), kind = Math.floor(rnd() * 3), W2 = cw * 2 * w, hx = -w + 2 * w * u; c.set(pick(pal)); const quad = (a, b, t0, t1) => { const Sg = 4; for (let k = 0; k < Sg; k++) { const h0 = lerp(t0, t1, k / Sg), h1 = lerp(t0, t1, (k + 1) / Sg); for (const [px, hh] of [[a, h0], [a, h1], [b, h0], [b, h0], [a, h1], [b, h1]]) { pos.push(hx + px * W2, yAt(u) - hh * h, 0); cl.push(c.r, c.g, c.b); hang.push(hh * h); ph.push(u * 40 + px); } } }; if (kind === 0) quad(0, 1, 0, 1); else if (kind === 1) { quad(.2, .8, 0, 1); quad(0, .2, 0, .4); quad(.8, 1, 0, .4); } else { quad(.1, .9, 0, .3); quad(.1, .45, .3, 1); quad(.55, .9, .3, 1); } u += cw + rr(.02, .05); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setAttribute('hang', new THREE.Float32BufferAttribute(hang, 1)); g.setAttribute('ph', new THREE.Float32BufferAttribute(ph, 1)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, k) => k % 3 === 2 ? 1 : 0), 3));
    const u = { kick: { value: 0 }, t: SKY.t }, m = clothMat(u), ms = new THREE.Mesh(g, m); ms.position.set(p.x, p.y + dy + 1, p.z); ms.rotation.y = yaw; ms.castShadow = true; this.scene.add(ms); const rope = new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 17 }, (_, k) => new V3(-w + 2 * w * k / 16, yAt(k / 16), 0))), new THREE.LineBasicMaterial({ color: '#5d4c3e' })); ms.add(rope); this.lines.push({ c: cv, i, y: p.y + dy, u, done: false });
  }
  smoke() { const n = 130, p = [], s = []; for (let i = 0; i < n; i++) { p.push(rr(-1, 1), rnd() * 74, rr(-1, 1)); s.push(rnd()); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('s', new THREE.Float32BufferAttribute(s, 1));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: SKY.t, map: { value: blob() }, c: { value: new THREE.Color('#fff0cf') } }, vertexShader: 'uniform float t;attribute float s;varying float a;void main(){vec3 p=position;p.y=mod(p.y+t*(6.+s*5.),74.);float k=p.y/74.;p.xz*=1.+k*9.;p.x+=sin(t*.7+s*9.+p.y*.1)*k*5.;a=smoothstep(0.,.06,k)*(1.-k)*.4;vec4 v=modelViewMatrix*vec4(p,1.);gl_PointSize=min(240.,(900.+k*3800.)/-v.z);gl_Position=projectionMatrix*v;}', fragmentShader: 'uniform sampler2D map;uniform vec3 c;varying float a;void main(){gl_FragColor=vec4(c,texture2D(map,gl_PointCoord).a*a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    for (const [x, y, z] of [[PL.lift[0] + 24, 28, PL.lift[1] + 6], [this.shop[0] - 3, this.npc[0].y - 2, this.shop[1] - 3]]) { const o = new THREE.Points(g, m); o.position.set(x, y, z); o.frustumCulled = false; o.renderOrder = 6; this.scene.add(o); } }
  /* 聲音的風：沿路的金色音符 */
  notes() {
    this.note = []; const B = new Bag(); B.add(G.ico, M4(-.35, 0, 0, 0, .46, .36, .3, 0, .35), '#ffd34d'); B.add(G.box, M4(.04, .85, 0, 0, .12, 1.8, .12), '#ffd34d'); B.add(G.box, M4(.36, 1.55, 0, 0, .7, .26, .12, 0, -.5), '#ffd34d'); const g = B.geo(), m = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#ffae2c', emissiveIntensity: .8 }), halo = new THREE.SpriteMaterial({ map: blob(), color: '#ffcf6a', opacity: .55, transparent: true, depthWrite: false });
    const put = (x, y, z) => { const o = new THREE.Mesh(g, m), h = new THREE.Sprite(halo); h.scale.setScalar(4.4); h.position.y = .6; o.add(h); o.position.set(x, y, z); o.scale.setScalar(1.15); this.scene.add(o); this.note.push({ m: o, base: o.position.clone(), got: 0 }); };
    for (const [c, a, st] of [[this.c1, 34, 11], [this.c2, 12, 12]]) for (let i = a; i < c.n - 6; i += st) { const p = c.at(i), q = c.at(i + 2), l = Math.hypot(q.x - p.x, q.z - p.z) || 1, o = Math.sin(i * .9) * Math.min(7, c.w[i] * .5); put(p.x - (q.z - p.z) / l * o, p.y + .6, p.z + (q.x - p.x) / l * o); }
    for (let i = 0; i < 7; i++) { const a = 2 + i * 1.05; put(PL.lift[0] + Math.cos(a) * 37, 45 + i * 7, PL.lift[1] + Math.sin(a) * 37); }
  }
  river() {
    const N = 256, d = new Uint8Array(N * N); this.box = [-3600, -1600, 2800, 2800]; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = lerp(this.box[0], this.box[2], i / (N - 1)), z = lerp(this.box[1], this.box[3], j / (N - 1)); d[j * N + i] = clamp(Math.min(z - shoreZ(x), southZ(x) - z) * 2 + 20, 0, 255); }
    const t = new THREE.DataTexture(d, N, N, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; this.sea(t, this.box); const mi = this.seaU;
    mi.pil = { value: [new V3(...[PL.bridge[0], PL.bridge[1] - 240, 26]), new V3(PL.bridge[0], PL.bridge[1] + 240, 26)] };
  }
  cloudsL() { const cum = []; for (let i = 0; i < 20; i++) { const a = i / 20 * 6.28 + rr(-.1, .1), r = rr(900, 1900); cum.push([300 + Math.cos(a) * r, rr(330, 560), -200 + Math.sin(a) * r, rr(70, 130)]); } for (let i = 0; i < 9; i++) cum.push([-2900 - rr(0, 900), rr(230, 420), -300 + i * 260, rr(90, 150)]); this.clouds(cum); }

  birds() {
    const sp = [[PL.portas[0] - 14, TH(PL.portas[0] - 6, PL.portas[1] + 6) + .25, PL.portas[1] - 2, 11, 34], [0, 3.6, 52, 26, 70], [PL.rossio[0], TH(...PL.rossio) + .3, PL.rossio[1] + 20, 26, 40]]; this.pg = []; sp.forEach(([x, y, z, r, n], k) => { for (let i = 0; i < n; i++) { const a = rnd() * 6.28, q = Math.sqrt(rnd()) * r; this.pg.push({ k, x: x + Math.cos(a) * q, y, z: z + Math.sin(a) * q * .8, a: rnd() * 6.28, s: rr(1.3, 1.8), v: rr(5, 9), u: rr(4.5, 8), d: rnd() * .5 }); } }); this.spot = sp.map(q => ({ x: q[0], y: q[1], z: q[2], t: -1 }));
    const mk = k => { const m = new THREE.InstancedMesh(MOD[k], MMAT, this.pg.length); m.frustumCulled = false; this.scene.add(m); return m; }; this.pb = mk('pig'); this.pl = mk('wing'); this.pr = mk('wing');
  }
  flock(t, dt, pos) {
    for (const s of this.spot) if (s.t < 0 && Math.hypot(s.x - pos.x, s.z - pos.z) < 62 && pos.y - s.y < 45) { s.t = 0; Snd.flutter(); } else if (s.t >= 0) { s.t += dt; if (s.t > 30) s.t = -1; }
    const o = new THREE.Object3D(), w = new THREE.Object3D(); o.rotation.order = w.rotation.order = 'YXZ'; o.add(w);
    this.pg.forEach((g, i) => { const T = this.spot[g.k].t - g.d, f = T > 0; let x = g.x, y = g.y, z = g.z, a = g.a; if (f) { const c = g.a + T * .5, r = g.v * T * 1.3; x += Math.cos(g.a) * r + Math.sin(c) * 6; z += Math.sin(g.a) * r + Math.cos(c) * 6; y += g.u * T * Math.exp(-T * .05); a = Math.atan2(-Math.cos(g.a), -Math.sin(g.a)) + Math.PI + .3; } else y += Math.max(0, Math.sin(t * 5 + i)) * .03; o.position.set(x, y, z); o.rotation.set(f ? -.35 : Math.sin(t * 6 + i * 2) > .6 ? .35 : 0, a, 0); o.scale.setScalar(g.s); w.position.set(0, .03, 0); w.scale.setScalar(1); w.rotation.set(0, 0, 0); o.updateMatrixWorld(); this.pb.setMatrixAt(i, o.matrixWorld); const q = f ? Math.sin(t * 26 + i) * 1.05 : -1.35; w.position.x = .05; w.rotation.z = q; w.scale.set(f ? 1 : .5, 1, 1); o.updateMatrixWorld(); this.pl.setMatrixAt(i, w.matrixWorld); w.position.x = -.05; w.rotation.set(0, Math.PI, 0); w.rotation.z = q; o.updateMatrixWorld(); this.pr.setMatrixAt(i, w.matrixWorld); });
    for (const m of [this.pb, this.pl, this.pr]) m.instanceMatrix.needsUpdate = true;
  }
  update(t, dt, pos, cam, k, wind) {
    super.update(t, dt, pos, cam, k, 0); this.lit.value = sst(.5, 1.7, k); if (Snd) this.flock(t, dt, pos);
    this.crowd(t, dt, pos);
    for (const n of this.npc) { const d = Math.hypot(n.x - pos.x, n.z - pos.z); n.m.rotation.y = d < 220 ? Math.atan2(pos.x - n.x, pos.z - n.z) : n.ry; n.arm.rotation.z = Math.sin(t * (n.done ? 11 : 5)) * .5 - .1; n.m.position.y = n.y + (n.done ? Math.abs(Math.sin(t * 6)) * .5 : 0); }
    for (const k in this.goal) { const g = this.goal[k], n = this.npc.find(q => q.k === k), on = AC.want === k; g.m.rotation.y = t * .8; g.m.rotation.z = Math.sin(t * 1.7) * .1; g.position.y = g.y0 + Math.sin(t * 1.4) * 1.1 + (n.done ? n.pop * 30 : 0); if (n.done) n.pop = Math.min(1, (n.pop || 0) + dt * .8); else n.pop = 0; const q = (on ? 1.18 + Math.sin(t * 3) * .05 : .8) * (1 - n.pop) * clamp(Math.hypot(n.x - pos.x, n.z - pos.z, (pos.y - n.y) * .8) / 150, 1, on ? 4.6 : 2.6); g.position.y += Math.max(0, q - 1) * 9; g.scale.setScalar(Math.max(.001, q)); g.visible = q > .01; } for (const [m, v, x] of this.boats) { m.position.x = x + ((v * t + 700) % 1400) - 700; m.position.y = Math.sin(t * .9 + x) * .22; m.rotation.z = Math.sin(t * .8 + x) * .03; } this.tramAt(215 - (t * 6) % 200, this.tram2, -1);
  }
}

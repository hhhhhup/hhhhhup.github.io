/* isla.js：庫拉索環島（基督山、七灣、西角海灣、紅鸛鹽田）、哈托岩洞和小飛機。
   地點的次序和方向照真，距離壓縮了。島形按真實海岸簡化。 */
const IPOLY = [[-950, -950], [-750, -1050], [-350, -1080], [100, -1000], [450, -800], [800, -480], [1150, -120], [1500, 220], [1900, 620], [2300, 1100], [1900, 1500], [1300, 1500], [700, 1420], [200, 1330], [-250, 1300], [-560, 1130], [-700, 850], [-830, 500], [-930, 150], [-1000, -150], [-1050, -420], [-1080, -720]];
const IBOKA = [[-330, -1090, -322, -1012, 15], [-180, -1062, -166, -985, 17], [40, -1022, 26, -925, 21], [210, -945, 184, -858, 15], [370, -852, 334, -770, 23], [560, -708, 520, -640, 16], [700, -582, 652, -508, 19]]; // 七個小灣
const ICUT = [...IBOKA, [-1120, -215, -1012, -215, 88], [-1110, -560, -1050, -560, 62]];
const IHILL = [[-420, -420, 95, 150], [260, -330, 120, 140], [-480, 300, 110, 165], [330, 330, 90, 190], [720, 100, 62, 210], [150, 640, 44, 170], [1000, 640, 48, 290], [1700, 900, 60, 320], [-620, -700, 50, 150]];
const PI_ = { chris: [0, 0], boka: [330, -830], west: [-1060, -640], knip: [-1020, -215], jan: [-120, 985], landh: [150, 1130], hato: [1262, 114] };
const segD = (x, z, a, b, c, d) => { const u = c - a, v = d - b, t = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v), 0, 1); return Math.hypot(x - a - u * t, z - b - v * t); };
const iEdge = (x, z) => { let m = 1e9, k = 0, ins = false; const n = IPOLY.length; for (let i = 0, j = n - 1; i < n; j = i++) { const a = IPOLY[j], b = IPOLY[i], d = segD(x, z, a[0], a[1], b[0], b[1]); if (d < m) { m = d; k = j; } if ((b[1] > z) !== (a[1] > z) && x < (a[0] - b[0]) * (z - b[1]) / (a[1] - b[1]) + b[0]) ins = !ins; } return [ins ? -m : m, k]; };
const IW = (x, z) => { let w = iEdge(x, z)[0]; if (w < 0 && w > -140) for (const [a, b, c, d, r] of ICUT) { const q = r + (n2(x / 9, z / 9) - .5) * 5 - segD(x, z, a, b, c, d); if (q > w) w = q; } return w; };
const IPK = 352;
const IFD = [.64, -.768]; // 山頂起飛方向
const ITH = (x, z) => {
  const [e, k] = iEdge(x, z); if (e > 0) return -9; let w = e; if (w > -140) for (const [a, b, c, d, r] of ICUT) { const q = r + (n2(x / 9, z / 9) - .5) * 5 - segD(x, z, a, b, c, d); if (q > w) w = q; } if (w > 0) return -9; const d = -w, north = k >= 1 && k <= 8;
  let h = north ? 8.5 * sst(0, 3, d) + n2(x / 14, z / 14) * 2.2 : lerp(.5, 3.2, sst(0, 46, d)); let H = 0; for (const [a, b, q, s] of IHILL) H += q * Math.exp(-((x - a) ** 2 + (z - b) ** 2) / s / s); const r = Math.hypot(x, z * 1.08), rg = 1 + (n2(Math.atan2(z, x) * 2.4 + 9, r / 90) - .5) * .5 * sst(20, 120, r); H += IPK * Math.exp(-((r / 185) ** 1.22)) * rg; h += H * sst(8, 150, d) + (n2(x / 45, z / 45) - .5) * 4 * sst(30, 120, d);
  const J = Math.hypot(x - PI_.jan[0], z - PI_.jan[1]); if (J < 260) h = lerp(1.1, h, sst(188, 260, J)); // 鹽田
  if (north && x > 1020 && x < 1900) { const t = 56 * sst(66, 90, d) * sst(430, 300, d) * sst(1030, 1180, x) * sst(1890, 1700, x); h = lerp(h, 9, sst(74, 60, d) * sst(1030, 1180, x) * sst(1890, 1700, x)); h = Math.max(h, t); } // 哈托石崖
  if (r < 46) { const f = x * IFD[0] + z * IFD[1]; h = Math.min(h, IPK * .955 - Math.max(0, f - 4) * 1.5 - Math.max(0, r - 14) * .35); } return h;
};
const coastPt = (x, z, d) => { for (let n = 0; n < 24; n++) { const e = iEdge(x, z)[0] - d, gx = iEdge(x + 2, z)[0] - iEdge(x - 2, z)[0], gz = iEdge(x, z + 2)[0] - iEdge(x, z - 2)[0], l = Math.hypot(gx, gz) || 1; x -= gx / l * e * .8; z -= gz / l * e * .8; } return [x, z]; };
const WAYI = [[26, -32, 'a', 346, 26], [120, -150, 'a', 285, 40], [290, -330, 'a', 190, 42], [520, -470, 'a', 92, 38], [705, -600, 'a', 30, 30], [742, -664, 'a', 15, 24], [640, -718, 'a', 11, 20], [500, -838, 'a', 10.5, 20], [318, -946, 'a', 10.5, 20], [110, -1052, 'a', 10.5, 20], [-110, -1090, 'a', 10.5, 20], [-340, -1126, 'a', 12, 24], [-620, -1112, 'a', 14, 28], [-860, -1050, 'a', 12, 30], [-1050, -910, 'a', 9, 30], [-1142, -720, 'a', 6, 30], [-1140, -540, 'a', 4.6, 30], [-1130, -390, 'a', 4, 28], [-1075, -295, 'a', 4, 22], [-992, -243, 'a', 4.6, 18], [-948, -190, 'a', 6.6, 16], [-950, -110, 'a', 14, 20], [-975, 60, 'a', 28, 30], [-850, 340, 'a', 66, 40], [-650, 620, 'a', 60, 40], [-440, 850, 'a', 22, 34], [-250, 960, 'a', 8, 30], [-80, 990, 'a', 6.5, 30], [80, 950, 'a', 13, 30], [290, 850, 'a', 52, 44], [560, 700, 'a', 95, 50], [840, 520, 'a', 112, 50], [1060, 300, 'a', 116, 50], [1190, 60, 'a', 106, 50], [1290, -120, 'a', 84, 46], [1410, -205, 'a', 54, 40], [1520, -185, 'a', 36, 32], [1535, -110, 'a', 27, 24], [1445, -62, 'a', 22, 18], [1352, 26, 'a', 20, 11], [1284, 92, 'a', 19, 7]];
for (const q of WAYI) if (q[1] < -700 && q[0] < 660 && q[0] > -400) { const c = coastPt(q[0], q[1], 31); q[0] = c[0]; q[1] = c[1]; }
const BLOW = IBOKA.map(b => { for (let t = 0; t <= 1; t += .02) { const x = lerp(b[0], b[2], t), z = lerp(b[1], b[3], t); if (iEdge(x, z)[0] < 3) return [x, z, b[4]]; } return [b[0], b[1], b[4]]; });
const IGEO = [[26, -32, 12.337, -69.123], [520, -470, 12.348, -69.088], [742, -664, 12.352, -69.078], [110, -1052, 12.368, -69.118], [-620, -1112, 12.394, -69.15], [-1142, -720, 12.383, -69.172], [-992, -243, 12.352, -69.153], [-975, 60, 12.325, -69.15], [-650, 620, 12.27, -69.115], [-80, 990, 12.222, -69.062], [840, 520, 12.208, -69], [1410, -205, 12.196, -68.95], [1284, 92, 12.18, -68.948]];
const newCU = (B) => ({ wave: { value: [new V3(0, 0, -99), new V3(0, 0, -99), new V3(0, 0, -99)] }, cMap: { value: null }, cBox: { value: new THREE.Vector4(...B) }, lit: { value: 0 } });

class Isla extends Will {
  constructor(sc) { super(sc, { th: ITH, way1: WAYI }); }
  build() {
    _seed = 1634; this.cu = newCU([-1250, -1250, 2400, 1600]); this.sky(); this.mat2 = bleachMat(false, { side: THREE.DoubleSide }, this.cu); this.hmat = bleachMat(true, {}, this.cu); this.paintInit(); this.dots = []; this.fronts = []; this.npc = []; this.goal = {}; this.boats = []; this.onEmma = [];
    this.ground(); this.sea3(); this.stuff(); this.people(); { const c = []; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.28, r = rr(1300, 2900); c.push([300 + Math.cos(a) * r, rr(460, 640), Math.sin(a) * r, rr(80, 150)]); } this.clouds(c); } this.notes(); this.pg = []; this.spot = [];
  }
  clearColour() { this.pd.fill(0); this.pg2.fill(0); this.pb2 = null; this.ptex.needsUpdate = true; this.wv = [0, 0, 0]; for (const w of this.cu.wave.value) w.z = -99; for (const b of this.blow) b.t = -rr(0, 4); }
  ground() {
    const mat = new THREE.MeshLambertMaterial({ color: '#ffffff' }), J = PI_.jan;
    mat.onBeforeCompile = s => {
      s.vertexShader = 'varying vec3 wp;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nwp=position;');
      s.fragmentShader = 'varying vec3 wp;' + NOISE + '\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        vec2 p=wp.xz;float D=length(vViewPosition),fine=(vn(p*3.1)+vn(p*9.)*.6-.8)*.8*smoothstep(110.,15.,D);vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));float sl=1.-abs(n.y);
        vec3 grass=mix(vec3(.46,.44,.19),vec3(.26,.34,.12),vn(p*.02)*.6+vn(p*.14)*.4)*(1.+fine*.3),soil=mix(vec3(.62,.50,.33),vec3(.52,.38,.24),vn(p*.05)),rock=mix(vec3(.42,.34,.28),vec3(.60,.47,.36),vn(vec2(p.x*.05,wp.y*.16+p.y*.05)));
        vec3 c=mix(soil,grass,smoothstep(.34,.62,vn(p*.013+3.)+min(wp.y,120.)*.002));c=mix(c,rock,smoothstep(.22,.5,sl)*smoothstep(8.,24.,wp.y));
        float coast=smoothstep(13.,7.,wp.y)*smoothstep(3.6,5.5,wp.y);c=mix(c,mix(vec3(.20,.19,.19),vec3(.42,.39,.36),vn(p*.12)+fine),max(coast*.85*step(p.y,500.),smoothstep(.3,.6,sl)*smoothstep(14.,6.,wp.y)));
        c=mix(c,vec3(.92,.82,.62)*(1.+fine*.1),smoothstep(3.,1.7,wp.y));float l=distance(p,vec2(${J[0].toFixed(1)},${J[1].toFixed(1)}));c=mix(c,mix(vec3(.95,.92,.89),vec3(.9,.8,.73),vn(p*.08)),smoothstep(258.,200.,l));diffuseColor.rgb=c;`);
    };
    const mk = (x0, x1, z0, z1, st) => { const nx = Math.round((x1 - x0) / st), nz = Math.round((z1 - z0) / st), pos = [], idx = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = lerp(x0, x1, i / nx), z = lerp(z0, z1, j / nz); pos.push(x, ITH(x, z), z); } for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; if (Math.max(pos[a * 3 + 1], pos[b * 3 + 1], pos[c * 3 + 1], pos[d * 3 + 1]) < 0) continue; idx.push(a, c, b, b, c, d); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; this.scene.add(m); };
    mk(-420, 860, -1120, -430, 6.5); mk(-1140, -420, -1120, -430, 9); mk(-1140, 380, -430, 1400, 11); mk(860, 1060, -480, -430, 10); mk(380, 1060, -430, 1480, 13); mk(1060, 1760, -260, 700, 5); mk(1060, 2360, 700, 1560, 22); mk(1760, 2360, 380, 700, 20);
  }
  sea3() {
    const N = 512, d = new Uint8Array(N * N); this.box = [-1700, -1700, 2900, 2100]; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) d[j * N + i] = clamp(IW(lerp(this.box[0], this.box[2], i / (N - 1)), lerp(this.box[1], this.box[3], j / (N - 1))) * 2 + 20, 0, 255);
    const t = new THREE.DataTexture(d, N, N, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; this.sea(t, this.box); this.seaU.pil = { value: [new V3(1e6, 0, 1), new V3(1e6, 0, 1)] };
  }
  wet(x, z) { return Math.hypot(x - PI_.jan[0], z - PI_.jan[1]) < 190; }
  road() { return false; }
  stuff() {
    const sc = this.scene, B = new Bag(), c1 = this.c1, clear = (x, z, r) => { const y = ITH(x, z), k = c1.near(x, z); for (let i = Math.max(0, k - 2); i < k + 4; i += 2) { const q = c1.at(i); if (q.y < y + 18 && Math.hypot(q.x - x, q.z - z) < c1.w[Math.min(i, c1.n - 1)] * .6 + r) return 0; } return 1; };
    // 山頂木台
    const ry = Math.atan2(IFD[0], IFD[1]), py = ITH(0, 0); for (let i = 0; i < 11; i++) B.add(G.box, M4(IFD[0] * (i * 1.5 + 1), py + .35, IFD[1] * (i * 1.5 + 1), ry, 3.6, .28, 1.4), i % 2 ? '#c08a58' : '#ae7a4c'); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) B.add(G.box, M4(IFD[0] * (i * 4.5 + 2) + IFD[1] * 1.5 * s, py - 4, IFD[1] * (i * 4.5 + 2) - IFD[0] * 1.5 * s, ry, .35, 9, .35), '#8a5d3b');
    this.yaw0 = Math.atan2(-IFD[0], -IFD[1]); this.p0 = new V3(IFD[0] * 15, py + .5 + .99, IFD[1] * 15);
    // 植物：山下多仙人掌，信風把樹吹彎
    const t = { cac: [], divi: [], palm: [] }; for (let i = 0; i < 2600; i++) { const x = rr(-1100, 1750), z = rr(-1080, 1450), y = ITH(x, z); if (y < 4 || y > 190 || IW(x, z) > -16 || Math.hypot(x - PI_.jan[0], z - PI_.jan[1]) < 235 || !clear(x, z, 7)) continue; (rnd() < .78 ? t.cac : t.divi).push([x, y - .3, z, 0, rr(.8, 1.5)]); } for (const q of t.cac) q[3] = rnd() * 6; for (const q of t.divi) q[3] = Math.PI + rr(-.25, .25);
    const K = PI_.knip; for (let i = 0; i < 26; i++) { const a = -1.25 + i * .1, r = 98 + (i % 3) * 7, x = -1012 + Math.cos(a) * r, z = -215 + Math.sin(a) * r; if (IW(x, z) < -6 && clear(x, z, 5)) t.palm.push([x, ITH(x, z) - .2, z, rnd() * 6, rr(.95, 1.3)]); } for (let i = 0; i < 14; i++) { const a = -1.3 + i * .2, x = -1050 + Math.cos(a) * 74, z = -560 + Math.sin(a) * 74; if (IW(x, z) < -5) t.palm.push([x, ITH(x, z) - .2, z, i, rr(.9, 1.2)]); } for (const k in t) for (const L of this.chunk(t[k])) this.inst(k, L, this.mat2);
    const um = []; for (let i = 0; i < 13; i++) { const a = -1.15 + i * .19, x = -1012 + Math.cos(a) * 94, z = -215 + Math.sin(a) * 94; if (IW(x, z) < -3) um.push([x, ITH(x, z), z, i, 1.4]); } this.inst('sun', um);
    // 鹽田、紅鸛、莊園大屋
    { const [lx, lz] = PI_.jan, g = new THREE.CircleGeometry(186, 70).rotateX(-Math.PI / 2), n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { c[i * 3] = .93; c[i * 3 + 1] = .46; c[i * 3 + 2] = .56; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('glow', new THREE.BufferAttribute(new Float32Array(n), 1)); const m = new THREE.Mesh(g, this.mat2); m.position.set(lx, 1.75, lz); m.receiveShadow = true; sc.add(m); const a = [[], []]; for (let i = 0; i < 260; i++) { const t = rnd() * 6.28, r = Math.sqrt(rnd()) * 176; a[i % 2].push([lx + Math.cos(t) * r, 1.6, lz + Math.sin(t) * r, rnd() * 6.3, rr(1.15, 1.6)]); } this.inst('flam0', a[0], this.mat2); this.inst('flam1', a[1], this.mat2); for (let i = 0; i < 22; i++) { const t = i * .2856, r = 200 + (i % 3) * 9; if (clear(lx + Math.cos(t) * r, lz + Math.sin(t) * r, 6)) B.add(G.cone8, M4(lx + Math.cos(t) * r, 3.4, lz + Math.sin(t) * r, 0, 5.5, 6, 5.5), '#fffaf4'); } const L = PI_.landh; this.b('landh', L[0] + 60, ITH(L[0] + 60, L[1] - 20) + 1, L[1] - 20, Math.PI + .5, 1.5); }
    // 海龜
    this.tur = Array.from({ length: 10 }, (_, i) => ({ x: [-1138, -1120, -1146, -1112, -1095, -1076, -1100, -1060, -1085, -1126][i], z: -480 + i * 32, a: i * 1.3 })); this.tm = new THREE.InstancedMesh(MOD.turtle, MMAT, 10); this.tm.frustumCulled = false; sc.add(this.tm);
    // 七灣的浪花柱
    this.blow = BLOW.map((b, i) => ({ x: b[0], z: b[1], r: b[2], t: -i * 1.1 })); const sg = new THREE.IcosahedronGeometry(1, 1); this.bn = 90; this.bm = new THREE.InstancedMesh(sg, new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#9fc4cf', emissiveIntensity: .35, transparent: true, opacity: .82 }), 7 * this.bn); this.bm.frustumCulled = false; sc.add(this.bm); this.bs = Array.from({ length: 7 * this.bn }, () => [rr(-1, 1), rr(.45, 1), rr(-1, 1), rr(.4, 1.5), rr(0, .5)]);
    // 岩洞口：石崖上的拱形洞口
    { let [hx, hz] = PI_.hato; { let t = 110; while (t > -40 && ITH(hx + .697 * t, hz - .717 * t) < 12) t -= 1; hx += .697 * (t - 2); hz -= .717 * (t - 2); } this.mouth = [hx + .697 * 9, hz - .717 * 9]; const yaw = Math.atan2(.697, -.717), dk = new THREE.Mesh(new THREE.CircleGeometry(13.5, 28), new THREE.MeshBasicMaterial({ color: '#1a1512', fog: false })); dk.position.set(hx + .697 * 9, 20, hz - .717 * 9); dk.rotation.y = yaw; dk.scale.set(1.15, .95, 1); sc.add(dk); const R = new Bag(); for (let i = 0; i < 34; i++) { const a = i / 34 * 6.283, r = 15.6 + rnd() * 3, o = 8 + rnd() * 5, s = rr(3.2, 5.4); R.add(new THREE.DodecahedronGeometry(1, 0), M4(hx + .697 * o + .717 * Math.cos(a) * r * 1.15, 20 + Math.sin(a) * r * .95, hz - .717 * o + .697 * Math.cos(a) * r * 1.15, rnd() * 6, s, s, s), pick(['#a98a6c', '#c2a380', '#8f745c', '#b8987a'])); } for (let i = 0; i < 11; i++) R.add(new THREE.ConeGeometry(1, 1, 7).rotateX(Math.PI), M4(hx + .697 * 11 + .717 * (i - 5) * 2.5, 31.5 - Math.abs(i - 5) * .5 - (i % 3), hz - .717 * 11 + .697 * (i - 5) * 2.5, 0, .9, 5 + (i * 7) % 4, .9), '#c9ab88'); this.mesh(R); }
    this.sloops = []; for (const [x, z, v, s] of [[-1260, -300, 1, 1.6], [-1230, 120, .8, 1.5], [1620, -260, 1, 1.6], [300, -1230, 1, 1.5]]) { const m = mdl('sail', x, 0, z, rnd() * 6, s); sc.add(m); this.sloops.push([m, x, z, v]); }
    this.mesh(B);
  }
  chunk(L) { const o = {}; for (const q of L) (o[Math.floor(q[0] / 600) + ',' + Math.floor(q[2] / 600)] ||= []).push(q); return Object.values(o); }
  people() {
    const F = this.folk = [], T = ['c_a', 'c_b', 'c_c', 'c_d', 'p_b', 'p_g'], add = (x, y, z, ry, m = 'wave', k = pick(T), s = rr(1.3, 1.55)) => F.push({ x, y, z, ry, m, k, s, hi: 0, up: -1, j: rnd() * 6, x0: x, z0: z }); this.ftype = [...T, 'c_org'];
    for (let i = 0; i < 5; i++) { const a = 2.2 + i * .5; add(Math.cos(a) * 5.5, ITH(0, 0) - .1, Math.sin(a) * 5.5, a + 3, 'wave', T[i], 1.3); } for (let i = 0; i < 34; i++) { const a = -1.2 + i * .07, r = 91 + (i * 5) % 9, x = -1012 + Math.cos(a) * r, z = -215 + Math.sin(a) * r; if (IW(x, z) < -2) add(x, ITH(x, z), z, 0); } for (let i = 0; i < 12; i++) { const a = -1.2 + i * .2, x = -1050 + Math.cos(a) * 69, z = -560 + Math.sin(a) * 69; if (IW(x, z) < -2) add(x, ITH(x, z), z, 0); }
    for (let i = 0; i < 20; i++) { const a = 3.6 + i * .12, x = PI_.jan[0] + Math.cos(a) * 196, z = PI_.jan[1] + Math.sin(a) * 196; add(x, ITH(x, z) + .1, z, 0); } for (const b of IBOKA) for (let i = 0; i < 4; i++) { const x = b[2] + 30 + i * 2.4, z = b[3] + 4 + i * 2; if (IW(x, z) < -5) add(x, ITH(x, z), z, 0); } this.crowdInit([]);
  }
  notes() { super.notes(); }
  update(t, dt, pos, cam, k) {
    World.prototype.update.call(this, t, dt, pos, cam, k, 0); this.cu.lit.value = 0; this.paintStep(dt); this.crowd(t, dt, pos); const o = this.O2 ||= new THREE.Object3D(); o.rotation.order = 'YXZ';
    this.tur.forEach((q, i) => { const a = q.a + t * .16, x = q.x + Math.cos(a) * 9, z = q.z + Math.sin(a) * 9; o.position.set(x, -.02 + Math.sin(t * 1.1 + i) * .09, z); o.rotation.set(Math.sin(t * 1.3 + i) * .06, -a, Math.sin(t * 2 + i) * .05); o.scale.setScalar(1.35); o.updateMatrix(); this.tm.setMatrixAt(i, o.matrix); }); this.tm.instanceMatrix.needsUpdate = true;
    this.blow.forEach((b, i) => { b.t += dt; if (b.t > 5.2) b.t = -rr(0, 1.4); const near = Math.hypot(b.x - pos.x, b.z - pos.z); if (b.t >= 0 && !b.on) { b.on = 1; if (near < 190 && S.ph === 'isle') Snd.whoosh(clamp(70 / near, .15, .9), 90, 520, 1.5); } if (b.t < 0) b.on = 0; for (let j = 0; j < this.bn; j++) { const q = this.bs[i * this.bn + j], T = b.t - q[4]; let s = 0; if (T > 0 && T < 3.4) { const y = 1 + q[1] * 27 * T - 7.6 * T * T; if (y > -1) { o.position.set(b.x + q[0] * (2.5 + T * 4.2), y, b.z + q[2] * (2.5 + T * 4.2)); s = q[3] * sst(0, .25, T) * sst(3.4, 2.2, T) * .85; } } o.rotation.set(0, 0, 0); o.scale.setScalar(Math.max(.0001, s)); o.updateMatrix(); this.bm.setMatrixAt(i * this.bn + j, o.matrix); } }); this.bm.instanceMatrix.needsUpdate = true;
    for (const [m, x, z, v] of this.sloops) { m.position.set(x + Math.sin(t * .05 * v + x) * 16, Math.sin(t * .9 + x) * .16, z + Math.cos(t * .05 * v + x) * 12); m.rotation.z = Math.sin(t * .8 + x) * .04; }
  }
}

/* ---------- 哈托岩洞 ---------- */
const WAYK = [[0, 20, 'a', 16, 9], [2, -40, 'a', 15.5, 8], [16, -100, 'a', 14, 7.4], [-14, -165, 'a', 12.5, 7], [-34, -225, 'a', 11, 7.4], [-4, -290, 'a', 11, 6.6], [30, -350, 'a', 13, 7], [22, -420, 'a', 17, 7.6], [0, -490, 'a', 20, 8.4], [0, -540, 'a', 21, 9]];
const TOD_K = [0, 1, 2].map(() => ({ top: '#16343a', hor: '#3f6a66', glow: '#ffdf9c', sun: [.1, .9, -.3], sc: '#ffe3b0', si: .9, hs: '#a7c8c4', hg: '#a06a44', hi: 1.55, cl: '#ffffff', cd: '#aaaaaa', st: 0 }));
class Cave extends World {
  constructor(sc) {
    super(sc, false); this.T = TOD_K; sc.fog.near = 60; sc.fog.far = 420; _seed = 99; const c = this.c1 = new Course(WAYK, null, () => 0); this.npc = []; this.folk = []; this.lines = []; this.spot = []; this.wv = [0, 0, 0]; this.sky(); this.clouds([[0, 5000, 0, 1]]);
    const P = [], C = [], I = [], M = 34, n = c.n, col = new THREE.Color(), t2 = new THREE.Color(); this.sec = [];
    for (let i = 0; i < n; i++) { const p = c.at(i), q = c.at(Math.min(n - 1, i + 1)), o = c.at(Math.max(0, i - 1)), l = Math.hypot(q.x - o.x, q.z - o.z) || 1, sx = -(q.z - o.z) / l, sz = (q.x - o.x) / l, k = i / (n - 1), R = 15 + 7 * Math.sin(k * 9.4) ** 2 + 3 * sst(.8, 1, k); this.sec.push([p.x, p.y, p.z, sx, sz, R]); for (let j = 0; j < M; j++) { const a = j / M * 6.2832, nn = (n2(Math.cos(a) * 2.2 + i * .33 + 20, Math.sin(a) * 2.2 + i * .17 + 20) - .5) * 9 + (n2(j * .9 + 5, i * .8) - .5) * 3.4, r = R + nn, x = Math.cos(a) * r * 1.2; let y = p.y + Math.sin(a) * r * .95; if (y < -1.5) y = -1.5 + (n2(j, i) - .5) * 1.2; P.push(p.x + sx * x, y, p.z + sz * x); const h = n2(j * .35 + 3, i * .22); col.set('#c98d55').lerp(t2.set('#7d5138'), h); col.lerp(t2.set('#5fa39a'), sst(.25, .5, k) * sst(.85, .6, k) * n2(i * .2, j * .3 + 7) * .9); col.lerp(t2.set('#ffe9c0'), Math.max(sst(.1, 0, k), sst(.88, 1, k)) * .75); C.push(col.r, col.g, col.b); } if (i) for (let j = 0; j < M; j++) { const a = (i - 1) * M + j, b = (i - 1) * M + (j + 1) % M, d = a + M, e = b + M; I.push(a, d, b, b, d, e); } }
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g = g.toNonIndexed(); g.computeVertexNormals(); sc.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide })));
    const B = new Bag(), cone = new THREE.ConeGeometry(1, 1, 8), cl = ['#d9ab78', '#c08a5c', '#e6c79c', '#8fc0b4', '#b07a50']; for (let i = 5; i < n - 5; i += 1) for (let u = 0; u < 3; u++) { const [x, y, z, sx, sz, R] = this.sec[i], o = rr(-1, 1) * R * 1.02, top = y + Math.sqrt(Math.max(0, 1 - (o / (R * 1.2)) ** 2)) * R * .95 + 1.5, c0 = pick(cl), far = Math.abs(o) > c.w[i] + 3; const L = far ? rr(6, 19) : rr(3, Math.max(3.5, top - y - 6)); B.add(cone, M4(x + sx * o, top - L / 2, z + sz * o, rnd() * 6, rr(.5, 1.5), -L, rr(.5, 1.5)), c0); if (far && u < 2) { const H = rr(3, 12); B.add(cone, M4(x + sx * o * 1.02, -1.5 + H / 2, z + sz * o * 1.02, rnd() * 6, rr(.8, 2), H, rr(.8, 2)), c0); } if (far && i % 9 === 0 && !u) B.add(new THREE.CylinderGeometry(1, 1.5, 1, 9), M4(x + sx * o * 1.05, y, z + sz * o * 1.05, 0, 1.6, R * 2, 1.6), c0); } this.mesh(B);
    this.sea(null); this.seaM.position.y = .2; this.seaU.dim.value = .7; // 洞底水池
    const sh = new THREE.MeshBasicMaterial({ color: '#ffeebc', transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }); for (const k of [.2, .46, .7]) { const [x, y, z, , , R] = this.sec[Math.floor(k * n)], m = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 8, R * 2.2, 18, 1, true), sh), L = new THREE.PointLight('#ffe2a0', 900, 75, 1.8); m.position.set(x + 3, y + 1, z); m.rotation.z = .14; L.position.set(x, y + 6, z); sc.add(m, L); }
    this.lamp2 = new THREE.PointLight('#ffc98a', 260, 60, 1.7); sc.add(this.lamp2); const e = new THREE.MeshBasicMaterial({ color: '#fffdf2', fog: false }); for (const i of [0, n - 1]) { const q = this.sec[i], m = new THREE.Mesh(new THREE.CircleGeometry(34, 24), e); m.position.set(q[0], q[1], q[2] + (i ? -3 : 3)); if (!i) m.rotation.y = Math.PI; sc.add(m); }
    this.p0 = c.at(2).clone(); this.yaw0 = 0; this.note = []; Will.prototype.notes.call(this); this.cheer = this.paint = this.throwPie = () => { };
  }
  clearColour() { }
  tramAt() { }
  th() { return -1.5; }
  roof() { return 0; }
  update(t, dt, pos, cam, k) { super.update(t, dt, pos, cam, 0, 0); this.seaM.position.y = .2; this.floor.visible = false; this.lamp2.position.set(pos.x, pos.y + 2.5, pos.z - 4); if (rnd() < .5) { const q = this.sec[clamp(Math.floor(this.c1.i) + 8, 0, this.sec.length - 1)]; emit(tmp.set(q[0] + rr(-9, 9), q[1] + 12, q[2]), X.set(0, -2, 0)); } }
}

/* ---------- 小飛機 ---------- */
class Plane {
  constructor(sc, mat) { const g = this.g = new THREE.Group(), m = k => { const q = new THREE.Mesh(MOD[k], mat); q.castShadow = true; return q; }; g.rotation.order = 'YXZ'; g.add(m('plane')); this.pr = [-1, 1].map(s => { const q = m('prop'); q.position.set(s * 2.7, .98, 2.56); g.add(q); return q; }); g.visible = false; sc.add(g); this.t = -1; }
  start(game) { this.t = 0; this.game = game; this.hit = 0; this.g.visible = true; this.yaw = S.yaw; this.roll = 0; this.side = 14; this.out = 0; this.pd = 99; this.ask = 0; Snd.engine(1); }
  stop() { this.t = -1; this.g.visible = false; Snd.engine(0); }
  leave() { if (this.t >= 0 && !this.out) { this.out = .001; } }
  /* 傳回現在要玩家做的動作：-1 左、1 右 */
  update(dt) {
    if (this.t < 0) return 0; this.t += dt; const T = this.t, p = S.pos; this.yaw = wrap(this.yaw + wrap(S.yaw - this.yaw) * (1 - Math.exp(-dt * 2.2)));
    let f = T < 3.6 ? lerp(-130, 72, T / 3.6) : lerp(72, 24, sst(3.6, 7.6, T)), y = 2.6 + Math.sin(T * .8) * .7, want = 0, r = 0; if (T > 7.6 && T < 10) r = Math.sin((T - 7.6) * 5.2) * .42; this.ask = 0;
    if (this.game && T > 11 && T < 27) { const n = Math.floor((T - 11) / 4), u = (T - 11) % 4; want = [-1, 1, -1, 1][n]; if (u < 3.4) { r = want * .62 * sst(0, .7, u) * sst(3.4, 2.7, u); this.ask = want; if (P.bank * want > .2) { this.hit += dt; this.side = Math.max(10, this.side - dt * 1.2); } else this.side = Math.min(15, this.side + dt * .6); } }
    let sd = this.side; if (this.out) { this.out += dt; const o = this.out; f += o * o * 9; y += o * o * 5.5; sd += o * o * 2.2; r = .5 * sst(0, 1.2, o); if (o > 5.5) { this.stop(); return 0; } }
    this.roll += (r + S.roll * .35 - this.roll) * Math.min(1, dt * 4); const c = Math.cos(this.yaw), w = Math.sin(this.yaw), x = sd, z = -f; this.g.position.set(p.x + x * c + z * w, p.y + y, p.z - x * w + z * c); this.g.rotation.set(-S.pitch * .7 - (this.out ? .35 * sst(0, 1, this.out) : 0), this.yaw + Math.PI, this.roll); this.pr.forEach((q, i) => q.rotation.z += dt * 31);
    const d = this.g.position.distanceTo(cam.position), v = (this.pd - d) / Math.max(dt, .001); this.pd = d; if (d < 26 && T < 4) { S.shake = Math.max(S.shake, .75 * (1 - d / 30)); S.roll -= dt * .9; } Snd.engineSet(d, clamp(v / 340, -.25, .25), T < 4 || this.out > 0 ? 1 : .42); return this.ask;
  }
}

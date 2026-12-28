/* ===== 場景：天空、大地、路邊景物、實體 ===== */
let R = null;
const raw = h => new T.Color().setHex(h, T.LinearSRGBColorSpace);
const skyU = { a: { value: raw(0x58bdf0) }, b: { value: raw(0xd8f4fb) }, uH: { value: .42 }, uS: { value: new T.Vector3(.75, .8, 0) }, c: { value: raw(0xfff3b8) }, uA: { value: 1 } };
const sky = (() => { const m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: skyU, depthWrite: false, depthTest: false, vertexShader: 'varying vec2 q; void main(){ q = uv; gl_Position = vec4(position.xy, .9999, 1.); }',
  fragmentShader: `varying vec2 q; uniform vec3 a, b, c, uS; uniform float uH, uA; void main(){ vec3 k = mix(b, a, smoothstep(uH, 1.05, q.y)); float d = length((q - uS.xy) * vec2(uA, 1.)); k = mix(k, c, smoothstep(uS.z + .006, uS.z, d) + .35 * uS.z / (d + .001) * smoothstep(.6, 0., d) * step(.001, uS.z)); gl_FragColor = vec4(k, 1.); }` })); m.frustumCulled = false; m.renderOrder = -100; sceneRun.add(m); return m; })();
const HILL = `float hill(float x, float g, float f, float h) { return smoothstep(f, f + 26., abs(x)) * h * (.55 + .45 * sin(x * .09 + g * .045) + .35 * sin(g * .11 - x * .05)); }`;
const hillH = (x, g) => { const f = gU.uF.value, h = gU.uHi.value; return smooth(f, f + 26, Math.abs(x)) * h * (.55 + .45 * Math.sin(x * .09 + g * .045) + .35 * Math.sin(g * .11 - x * .05)); };
const gU = { uB: U.uB, uY: { value: 0 }, uS: { value: 0 }, c1: { value: new T.Color(0xe9c35a) }, c2: { value: new T.Color(0xd9a944) }, c3: { value: new T.Color(0xf4dc94) }, uF: { value: 10 }, uHi: { value: 5 }, uP: { value: 6.5 }, uSt: { value: 0 }, fogC: { value: raw(0xffffff) }, fN: { value: 30 }, fF: { value: 120 } };
const ground = (() => {
  const g = new T.PlaneGeometry(200, 176, 70, 92).rotateX(-Math.PI / 2).translate(0, 0, -72);
  const m = new T.ShaderMaterial({ uniforms: gU, vertexShader: `uniform vec2 uB; uniform float uS, uF, uHi, uY; varying vec3 vW; varying float vG, vD; ${HILL}
    void main() { vec3 mvPosition = position; vG = uS - position.z; mvPosition.y += uY + hill(position.x, vG, uF, uHi); vW = mvPosition; vW.z = -vG; ${BEND} vec4 v = viewMatrix * vec4(mvPosition, 1.); vD = -v.z; gl_Position = projectionMatrix * v; }`,
    fragmentShader: `uniform vec3 c1, c2, c3, fogC; uniform float uP, fN, fF, uSt; varying vec3 vW; varying float vG, vD;
    void main() { float x = vW.x, n = sin(x * .31 + sin(vG * .17) * 1.7) * sin(vG * .23 + sin(x * .21) * 1.3), e = sin(x * 1.1 + vG * .4) * sin(vG * .9 - x * .3);
      vec3 c = mix(c1, c2, smoothstep(-.1, .25, n + e * .12)); float w = uP + .5 * sin(vG * .35) + .3 * sin(vG * .8 + 1.); c = mix(c, c3, smoothstep(w + .25, w - .25, abs(x)));
      c = mix(c, c * .88, step(.5, uSt) * smoothstep(.45, .5, abs(fract(vG * .125) - .5)) * .7);
      vec3 N = normalize(cross(dFdx(vW), dFdy(vW))); if (N.y < 0.) N = -N; c *= .72 + .42 * max(dot(N, normalize(vec3(-.4, .8, .45))), 0.); gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
      gl_FragColor.rgb = mix(gl_FragColor.rgb, fogC, smoothstep(fN, fF, vD)); }` });
  const o = new T.Mesh(g, m); o.frustumCulled = false; sceneRun.add(o); return o;
})();
/* 換景：k 越大越快，-1 即時 */
let goal = null;
const SC = {
  egypt: { a: 0x2a1a12, b: 0x3a2414, fog: 0x3a2414, f: [10, 66], rim: 0xc87a3a, h: .7, d: .35, g: null },
  savanna: { a: 0x4fb4ea, b: 0xffe9b8, fog: 0xffe2a8, f: [38, 150], rim: 0xfff0c0, sun: [.8, .72, .055, 0xfff6c8], g: [0xe6bd54, 0xd49f3f, 0xf0d58a], hi: 5, fl: 11, p: 6.5 },
  jungle0: { a: 0x123f38, b: 0x1f5a48, fog: 0x1d5544, f: [14, 60], rim: 0xa0ffcf, h: 1.5, d: 1.1, g: null }, jungle1: { a: 0x1f7a5a, b: 0x4aa877, fog: 0x46a274, f: [16, 70], rim: 0xc8ffd0, h: 1.9, d: 1.7, g: null },
  jungle2: { a: 0x4fbf7f, b: 0xb5eaa0, fog: 0xa5e29a, f: [18, 80], rim: 0xf4ffc0, h: 2.2, d: 2.2, g: null }, jungle3: { a: 0x3fb2f0, b: 0xdff6ff, fog: 0xd2f1fb, f: [24, 120], rim: 0xffffff, sun: [.78, .78, .06, 0xfff6c8], g: null },
  snow0: { a: 0x1b3f8f, b: 0x9fd0f5, fog: 0xb4dcf6, f: [30, 130], rim: 0xffffff, sun: [.8, .8, .035, 0xffffff], g: [0xffffff, 0xe2f0fb, 0xf4faff], hi: 13, fl: 9, p: 6 }, snow1: { a: 0x3b86d8, b: 0xd5eefa, fog: 0xd3ecf8, f: [32, 135], rim: 0xffffff, sun: [.8, .78, .045, 0xfffbe0], g: [0xb7cf78, 0x9dbb62, 0xe3e8c4], hi: 10, fl: 10, p: 6 },
  snow2: { a: 0x46a5e6, b: 0xe3f6e6, fog: 0xd3efdb, f: [32, 135], rim: 0xfaffd8, sun: [.8, .75, .05, 0xfff6c8], g: [0x58a860, 0x489653, 0xa9cf7c], hi: 9, fl: 10, p: 6 }, snow3: { a: 0x58b8ea, b: 0xfff2cf, fog: 0xfbeecb, f: [34, 140], rim: 0xfff6d0, sun: [.8, .72, .06, 0xfff0b0], g: [0x9bd45c, 0x7cc04c, 0xdfeb9a], hi: 8, fl: 10, p: 6 },
  reef: { a: 0x37c4e8, b: 0x0d5f9c, fog: 0x1a7ab4, f: [16, 70], rim: 0xbaf6ff, h: 2.2, d: 2, up: 1, g: [0xf2ddb0, 0xe3c890, 0xf2ddb0], hi: 3, fl: 6, p: 0 }, reefN: { a: 0x1d3f8a, b: 0x0a1c4c, fog: 0x10285f, f: [16, 66], rim: 0x9fb8ff, h: 1.3, d: 1.2, sun: [.72, .84, .07, 0xeaf2ff], g: [0x6f7fb8, 0x5a69a6, 0x6f7fb8], hi: 3, fl: 6, p: 0 },
  polder: { a: 0x55698c, b: 0xaebccb, fog: 0xa3b3c4, f: [40, 130], rim: 0xe8f2ff, h: 2, d: 1.7, g: [0x83c65c, 0x6db44e, 0x83c65c], hi: 0, fl: 60, p: 0 }, polderS: { a: 0x55bdf0, b: 0xe8f8ff, fog: 0xdff3fa, f: [40, 130], rim: 0xffffff, sun: [.2, .8, .05, 0xfff6c8], g: [0x8fd35f, 0x78c050, 0x8fd35f], hi: 0, fl: 60, p: 0 },
  fall: { a: 0x6fb7ea, b: 0xffe2c0, fog: 0xffdfbd, f: [36, 150], rim: 0xffe6c0, g: [0xe39a4a, 0xcf7a3a, 0x5fb4e0], hi: 8, fl: 12, p: 7 }, prairie: { a: 0x59b8ee, b: 0xfff0c4, fog: 0xfbecc2, f: [38, 155], rim: 0xfff2c8, g: [0xc7cf66, 0xb0bd54, 0xd9a35a], hi: 3, fl: 14, p: 2 }, desert: { a: 0x55b4e6, b: 0xffd9a8, fog: 0xffd7a6, f: [38, 150], rim: 0xffdcae, g: [0xe8a467, 0xd88c50, 0xe9bd8a], hi: 7, fl: 12, p: 3 }, fir: { a: 0x4aa6dc, b: 0xdff0d0, fog: 0xd2e8c6, f: [30, 130], rim: 0xf4ffd6, g: [0x5a9f64, 0x488b55, 0x8fbf6d], hi: 14, fl: 10, p: 5 },
  polar: { a: 0x24386f, b: 0xb58fc4, fog: 0xa58bc0, f: [22, 90], rim: 0xe8dcff, h: 2, d: 1.7, sun: [.2, .5, .05, 0xffd9c0], g: [0xeaf2ff, 0xd3e0f6, 0xeaf2ff], hi: 4, fl: 26, p: 0 }, pole: { a: 0x2f7fd0, b: 0xe6f6ff, fog: 0xdcf0fb, f: [30, 120], rim: 0xffffff, sun: [.75, .6, .05, 0xfff8dc], g: [0xffffff, 0xe6f1fc, 0xffffff], hi: 3, fl: 26, p: 0 }
};
const lk = (u, h, t) => { const c = raw(h); u.lerp(c, t); }, lc = (u, h, t) => u.lerp(new T.Color(h), t);
function setScene(k, now) { goal = SC[k]; ground.visible = !!goal.g; if (now) { sky.visible = true; stepScene(0, 1); } }
function stepScene(dt, t = 1 - Math.exp(-1.3 * dt)) {
  const s = goal; if (!s) return; lk(skyU.a.value, s.a, t); lk(skyU.b.value, s.b, t); lk(gU.fogC.value, s.fog, t); lc(sceneRun.fog.color, s.fog, t); const f = sceneRun.fog; f.near = lerp(f.near, s.f[0], t); f.far = lerp(f.far, s.f[1], t); gU.fN.value = f.near; gU.fF.value = f.far; lc(U.uRim.value, s.rim, t);
  sun.h.intensity = lerp(sun.h.intensity, s.h ?? 2.2, t); sun.d.intensity = lerp(sun.d.intensity, s.d ?? 2.3, t); skyU.uH.value = s.up ? 0 : .42; const q = s.sun || [.8, .7, 0, 0xffffff], S = skyU.uS.value; S.x = lerp(S.x, q[0], t); S.y = lerp(S.y, q[1], t); S.z = lerp(S.z, q[2], t); lk(skyU.c.value, q[3], t); skyU.uA.value = cam.aspect;
  if (s.g) { lc(gU.c1.value, s.g[0], t); lc(gU.c2.value, s.g[1], t); lc(gU.c3.value, s.g[2], t); gU.uHi.value = lerp(gU.uHi.value, s.hi, t); gU.uF.value = lerp(gU.uF.value, s.fl, t); gU.uP.value = lerp(gU.uP.value, s.p, t); }
}
/* 實體：free＝固定在畫面空間，否則跟着路程 s 靠近 */
function add(name, o = {}) { const e = Object.assign({ s: 0, x: 0, y: 0, z: 0, spin: 0, t: 0, live: true, scale: 1, name }, o); e.m = o.obj || mesh(name, o.mat || SOLID); e.m.scale.setScalar(e.scale); if (o.rot) e.m.rotation.set(...o.rot); e.m.position.set(e.x, e.y, e.free ? e.z : -(e.s - R.s)); if (o.shade) e.m.add(shade(o.shade)); sceneRun.add(e.m); R.ents.push(e); return e; }
function kill(e) { if (e.live) { e.live = false; sceneRun.remove(e.m); if (e.sg) dropSign(e.sg); } }
const at = (s, fn, lead = 0) => R.q.push([s - lead, fn]), put = m => { sceneRun.add(m); R.junk.push(m); return m; };
function stepEnts(dt) {
  for (let i = R.q.length - 1; i >= 0; i--) if (R.s > R.q[i][0]) { const f = R.q[i][1]; R.q.splice(i, 1); f(); }
  for (let i = R.ents.length - 1; i >= 0; i--) { const e = R.ents[i]; if (!e.live) { R.ents.splice(i, 1); continue; } e.t += dt; const z = e.free ? e.z : -(e.s - R.s); if (e.up) e.up(e, dt, z); if (!e.live) continue; e.m.position.set(e.x, e.y, e.free ? e.z : z); if (e.spin) e.m.rotation.y += e.spin * dt; if (!e.free && !e.stay && z > 16) kill(e); }
  if (R.decor) for (const d of R.decor) { d.n = d.n ?? R.s - 6; while (d.n < R.s + (d.far || 125)) { d.n += d.gap * rnd(.6, 1.4); const k = pick([-1, 1]), x = k * rnd(...d.x), n = pick(d.m); add(n, { s: d.n, x, y: (d.y || 0) + (d.fly ? rnd(...d.fly) : hillH(x, d.n) - .15), scale: rnd(...d.sc), rot: [0, d.face ? 0 : rnd(TAU), 0], obj: d.tint ? new T.Mesh(geo(n), gum({ color: pick(d.tint) })) : undefined }); } }
}
/* 障礙：jump 跳、duck 蹲、side 避開 */
const OB = { log: ['jump', .45], pit: ['jump', 0], crack: ['jump', 0], branch: ['duck', 4.4], beam: ['duck', 4.7], arch: ['duck', 5.1], flags: ['duck', 4.9], croc: ['jump', -.1], mound: ['side', 0, 1.9], rock: ['side', 0, 1.9], snowrock: ['side', 0, 1.9], yak: ['side', 0, 2] };
const OK = { jump: '跳！', duck: '蹲下！' };
function obst(n, s, x = 0, o = {}) {
  const [k, y, r] = OB[n]; return add(n, { s, x: k === 'side' ? x : 0, y, scale: o.scale || 1, shade: k === 'side' ? 1.9 : 0, up(e, dt, z) {
    if (k !== 'side' && !e.sg && z > -52 && z < -6) e.sg = sign(OK[k], () => [0, k === 'jump' ? 2.4 : 5.6, -(e.s - R.s)], k); if (e.sg && z > -2) { dropSign(e.sg); e.sg = null; }
    if (o.up) o.up(e, dt, z); if (e.done || z < -1.1 || z > 1.6) return; const bad = k === 'jump' ? hero.jy < .9 : k === 'duck' ? P.duck < .4 : Math.abs(hero.x - e.x) < r && hero.jy < 2.2;
    if (bad) { e.done = 1; if (hurt(pick(['哎呀！', '碰！', '好痛！', '誰放在這裏的！']))) { R.neat = 0; R.bump = (R.bump || 0) + 1; R.slow = 1; o.hit && o.hit(e); } } else if (z > .9) { e.done = 1; if (k !== 'side') { R.neat = (R.neat || 0) + 1; snd.tag(); if (R.neat === 1) pop('漂亮！', hero.x, 5.5, 0, 'good'); else if (R.neat % 3 === 0) { snd.star(1); pop(R.neat + ' 連過！', hero.x, 5.5, 0, 'good'); } } }
  } });
}
/* 空中飄下的東西：伸手或走過去就拿到 */
function fallen(n, x, y, o = {}) { return add(n, { free: 1, x, y, z: o.z ?? .6, scale: o.scale || .8, up(e, dt) { e.m.rotation.y += dt * 2; e.y = Math.max(o.floor ?? -9, e.y - dt * (o.v ?? 2.4)); e.x += Math.sin(e.t * 2.4) * dt * (o.sway ?? 1); const near1 = hero.hand.some(h => P.seen && Math.hypot(h.x - e.x, h.y - e.y) < 1.7) || (Math.abs(hero.x - e.x) < 1.5 && Math.abs(hero.y + 2.6 - e.y) < 3); if (e.t > .5 && near1) { puff(e.x, e.y, 1, o.c || 0xffe27a, 16, 7, .6, .6); kill(e); o.get(); } else if (e.t > (o.life || 14)) kill(e); } }); }
/* 收集物：碰到就拿 */
function loot(n, s, x, y, o = {}) { return add(n, { s, x, y, spin: o.spin ?? 2.2, scale: o.scale || .7, stay: 0, up(e, dt, z) { e.y = y + Math.sin(e.t * 3 + s) * .12; if (z > -1.4 && z < 1.4 && Math.abs(hero.x - e.x) < (o.r || 1.7) && Math.abs(hero.y + hero.jy + 2.4 - e.y) < (o.ry || 2.6)) { puff(e.x, e.y, 0, o.c || 0xffe27a, 10, 5, .5, .5); snd.pick(R.combo = (R.combo || 0) + 1); kill(e); o.get && o.get(e); } } }); }
let signs = []; const sign = (t, f, cls = '') => { const el = document.createElement('div'); el.className = 'sign ' + cls; el.innerHTML = '<span></span>'; el.firstChild.textContent = t; $('#pops').append(el); const o = { el, f, big: cls === 'big' }; signs.push(o); return o; }, dropSign = o => { o.el.remove(); signs = signs.filter(q => q !== o); };
function stepSigns() { for (const o of signs) { const [x, y, z] = o.f(), [a, b, ok] = project(x, y, z), k = clamp(24 / Math.max(2, cam.position.z - z), o.big ? .72 : .4, 1.1); o.el.style.transform = `translate(${a}px,${b}px) translate(-50%,-50%) scale(${k})`; o.el.style.opacity = ok ? 1 : 0; } }
function pop(txt, x, y, z, cls = '') { const [a, b, ok] = project(x, y, z); if (!ok) return; const L = $('#pops').querySelectorAll('.pop'); if (L.length > 2) L[0].remove(); L.forEach(q => { if (Math.abs(parseFloat(q.style.top) - clamp(b, 90, H - 90)) < 44) q.style.top = parseFloat(q.style.top) - 46 + 'px'; }); const el = document.createElement('b'); el.className = 'pop ' + cls; el.textContent = txt; el.style.left = clamp(a, 90, W - 90) + 'px'; el.style.top = clamp(b, 90, H - 90) + 'px'; $('#pops').append(el); setTimeout(() => el.remove(), 1100); }

/* ===== 軟糖地球：封面、選關和飛行共用 ===== */
const HUE = { AS: 0xf7c843, EU: 0xf0705a, AF: 0x5fb85f, NA: 0xf7964a, SA: 0xf59ac0, OC: 0xc58a5c, AN: 0xffffff };
const GR = 10, ll = (lon, lat, r = GR) => { const a = lon * Math.PI / 180, b = lat * Math.PI / 180; return new T.Vector3(r * Math.cos(b) * Math.cos(a), r * Math.sin(b), -r * Math.cos(b) * Math.sin(a)); };
const globe = new T.Group(); sceneHub.add(globe); let mapGrid = null, geoLib = null;
async function buildGlobe() {
  const M = geoLib = await import('./map.js'), w = 2048, h = 1024, c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d'), pr = M.geoEquirectangular().translate([w / 2, h / 2]).scale(w / TAU), pa = M.geoPath(pr, x);
  x.fillStyle = '#48b4e8'; x.fillRect(0, 0, w, h); x.strokeStyle = '#7fd0f4'; x.lineWidth = 26; x.lineJoin = 'round'; for (const k in M.LAND) { x.beginPath(); pa(M.LAND[k]); x.stroke(); }
  for (const k in M.LAND) { x.beginPath(); pa(M.LAND[k]); x.fillStyle = '#' + HUE[k].toString(16).padStart(6, '0'); x.fill(); } x.fillStyle = '#fff'; x.fillRect(0, h * .985, w, h * .015); x.fillStyle = '#ffffff70'; x.beginPath(); pa({ type: 'LineString', coordinates: Array.from({ length: 73 }, (_, i) => [-180 + i * 5, 0]) }); x.setLineDash([14, 12]); x.lineWidth = 5; x.strokeStyle = '#fff'; x.stroke();
  const gc = Object.assign(document.createElement('canvas'), { width: 720, height: 360 }), y = gc.getContext('2d', { willReadFrequently: true }), pb = M.geoPath(M.geoEquirectangular().translate([360, 180]).scale(720 / TAU), y), IDS = Object.keys(M.LAND); IDS.forEach((k, i) => { y.beginPath(); pb(M.LAND[k]); y.fillStyle = `rgb(${(i + 1) * 30},0,0)`; y.fill(); }); const D = y.getImageData(0, 0, 720, 360).data;
  mapGrid = (lon, lat) => { const i = (clamp((90 - lat) * 2 | 0, 0, 359) * 720 + clamp(((lon + 540) % 360) * 2 | 0, 0, 719)) * 4; return D[i + 3] > 128 ? IDS[Math.round(D[i] / 30) - 1] : null; };
  const g = new T.SphereGeometry(GR, 260, 130), p = g.attributes.position, uv = g.attributes.uv, col = new Float32Array(p.count * 3).fill(1); const land = (lo, la) => mapGrid(lo, clamp(la, -89.9, 89.9)) ? 1 : 0;
  for (let i = 0; i < p.count; i++) { const lo = (uv.getX(i) - .5) * 360, la = (uv.getY(i) - .5) * 180; let q = 0; for (const [a, b] of [[0, 0], [1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4]]) q += land(lo + a, la + b); if (la < -86) q = 5; const k = 1 + q / 5 * .028; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
  g.setAttribute('color', new T.BufferAttribute(col, 3)); g.computeVertexNormals(); const m = gum({ rim: 0xcdf3ff, rimP: 2, shine: 26, spec: 0x2a2a2a }), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; m.map = t; globe.add(new T.Mesh(g, m));
  const halo = new T.Mesh(new T.SphereGeometry(GR * 1.09, 48, 32), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .16, side: T.BackSide, depthWrite: false })); globe.add(halo);
}
/* 把模型插在地球表面 */
function plant(m, [lon, lat], sc, lift = .1) { m.position.copy(ll(lon, lat, GR * 1.02 + lift)); m.quaternion.setFromUnitVectors(UP, m.position.clone().normalize()); m.scale.setScalar(sc); globe.add(m); return m; }
const bearing = (a, b) => { const r = Math.PI / 180, p = a[1] * r, q = b[1] * r, d = (b[0] - a[0]) * r; return (Math.atan2(Math.sin(d) * Math.cos(q), Math.cos(p) * Math.sin(q) - Math.sin(p) * Math.cos(q) * Math.cos(d)) / r + 360) % 360; };
const moveOn = (a, brg, deg) => { const r = Math.PI / 180, p = a[1] * r, t = brg * r, d = deg * r, q = Math.asin(Math.sin(p) * Math.cos(d) + Math.cos(p) * Math.sin(d) * Math.cos(t)); return [((a[0] + Math.atan2(Math.sin(t) * Math.sin(d) * Math.cos(p), Math.cos(d) - Math.sin(p) * Math.sin(q)) / r + 540) % 360) - 180, q / r]; };
const gdist = (a, b) => ll(...a, 1).angleTo(ll(...b, 1)) * 180 / Math.PI;
const LANDN = { AS: '亞洲', EU: '歐洲', AF: '非洲', NA: '北美洲', SA: '南美洲', OC: '大洋洲', AN: '南極洲' };
function oceanAt([lon, lat]) {
  if (lat >= 68) return '北冰洋'; if (lat <= -60) return '南冰洋'; if (lat > 40.8 && lat < 47.5 && lon > 27 && lon < 42) return '黑海'; if (lat > 30 && lat < 46 && lon > -5.5 && lon < 36.5) return '地中海';
  if (lat < 31 && lon > (lat > 12 ? 32 : 20) && lon < (lat > -8 ? 99 : lat > -11 ? 125 : lat > -30 ? 141 : 147)) return '印度洋'; const pac = lat < 8.5 ? -70 : lat < 18 ? -78 - (lat - 8.5) * 1.8 : -98; return (lon > pac && lon < 20.5) || (lon >= 20.5 && lon < 60 && lat > 47) ? '大西洋' : '太平洋';
}
const over = p => { const k = mapGrid && mapGrid(...p); return k ? LANDN[k] : oceanAt(p); };
/* 令地球上某點朝上、某方向朝前 */
const orient = (p, hd) => { const u = ll(...p, 1), n = ll(...moveOn(p, hd, 1), 1), f = n.sub(u.clone().multiplyScalar(n.dot(u))).normalize(), r = new T.Vector3().crossVectors(f, u), m = new T.Matrix4().makeBasis(r, u, f.clone().negate()); return new T.Quaternion().setFromRotationMatrix(m).invert(); };

/* 場景：會動的青綠山水。整個背景由一段着色程式即時畫出來，不用圖片 */
const hex = h => new T.Color(h).convertLinearToSRGB(), HOT = new T.Color(1, .3, .1);
const bgU = { t: { value: 0 }, A: { value: 1.7 }, hz: { value: .42 }, px: { value: 0 }, mt: { value: 1 }, wav: { value: 0 }, star: { value: 0 }, flam: { value: 0 }, cave: { value: 0 }, sun: { value: new T.Vector4(.6, .8, .08, 1) } };
for (const k of ['s0', 's1', 'a0', 'a1', 'a2', 'ln', 'wc', 'su', 'mi']) bgU[k] = { value: new T.Color() };
const bgQ = (() => {
  const m = new T.ShaderMaterial({ uniforms: bgU, depthWrite: false, depthTest: false, vertexShader: 'varying vec2 q; void main() { q = uv; gl_Position = vec4(position.xy, .9999, 1.); }', fragmentShader: `precision highp float; varying vec2 q; uniform float t, A, hz, px, mt, wav, star, flam, cave; uniform vec3 s0, s1, a0, a1, a2, ln, wc, su, mi; uniform vec4 sun;
  float h1(float n) { return fract(sin(n * 127.1 + 3.7) * 43758.5453); } float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + 1.), f.x), f.y); }
  float fb(vec2 p) { return ns(p) * .5 + ns(p * 2.03) * .25 + ns(p * 4.1) * .125 + ns(p * 8.3) * .0625; }
  void peak(inout vec3 c, vec2 p, float x, float id, float f, float base, float amp, float far, float sd) {
    float r = h1(id + sd), r2 = h1(id * 1.7 + sd + 3.), r3 = h1(id * 2.3 + sd + 9.), cx = (id + .5 + (r - .5) * .5) / f, w = (.6 + .34 * r2) / f, H = amp * (.42 + .75 * r3), d = (x - cx) / w; if (abs(d) >= 1. || p.y < base - .004) return;
    float e = pow(1. - d * d, mix(.6, 1.35, r)) + .035 * sin(x * f * 13. + r * 6.) * (1. - abs(d)), v = (p.y - base) / max(H * e, .001), y1 = base + H * e; if (p.y > y1 + .004) return;
    vec3 k = mix(a2, a1, smoothstep(.05, .5, v)); k = mix(k, a0, smoothstep(.42, .92, v)); k *= .94 + .1 * r2; float s = abs(fract(v * 4.5 + .35 * sin(d * 4. + r * 6.)) - .5); k = mix(k * .84, k, smoothstep(.03, .11, s + (1. - smoothstep(.2, .7, v)) * .2)); k += .06 * smoothstep(.2, .9, -d) * v;
    k = mix(ln, k, smoothstep(.0015, .0055, y1 - p.y)); k = mix(k, mi, far); c = mix(c, k, smoothstep(.003, -.003, p.y - y1)); }
  void ridge(inout vec3 c, vec2 p, float L, float f, float base, float amp, float far, float sd) { float x = p.x + px * L, i = floor(x * f); peak(c, p, x, i - 1., f, base, amp, far, sd); peak(c, p, x, i + 1., f, base, amp, far, sd); peak(c, p, x, i, f, base, amp, far, sd);
    float m = fb(vec2(x * 2.2 + t * .015, p.y * 5. + sd)); c = mix(c, mi, smoothstep(base + amp * (.22 + .4 * m), base + .02, p.y) * .8); }
  void waves(inout vec3 c, vec2 p) { for (int i = 0; i < 7; i++) { float fi = float(i), R = .085 + fi * .021, y0 = hz - .03 - fi * .045 - fi * fi * .006, sg = mod(fi, 2.) * 2. - 1., x = p.x + px * (.6 + fi * .35) + t * .018 * sg + fi * .41 * R, st = R * 1.45, k = floor(x / st);
      for (int j = -1; j <= 1; j++) { float n = k + float(j), cy = y0 + .012 * sin(t * 1.4 + n * 1.9 + fi * 2.), d = length(vec2(x - (n + .5) * st, p.y - cy)) / R; if (d < 1. && p.y > cy - R * .9) { float b = abs(fract(d * 3.) - .5); vec3 k2 = mix(wc * (.7 + fi * .05), wc * (1.02 + .05 * fi), d); k2 = mix(vec3(.97, .98, .95), k2, smoothstep(.06, .13, b)); k2 = mix(ln, k2, smoothstep(.0, .035, 1. - d)); c = mix(c, k2, wav); } }
      if (p.y < y0 - R * .5) c = mix(c, wc * .72, wav); } }
  void main() {
    vec2 p = vec2((q.x - .5) * A, q.y); vec3 c = mix(s1, s0, smoothstep(hz - .05, 1.02, q.y + .05 * fb(vec2(p.x * 1.5, p.y * 6.)))); c *= .965 + .07 * fb(p * 90.);
    if (star > 0.) { vec2 g = floor(p * 46.), f = fract(p * 46.) - .5; float s = h2(g); c += star * step(.93, s) * smoothstep(.32, 0., length(f)) * (.6 + .4 * sin(t * 2. + s * 90.)); }
    vec2 sp = p - vec2(sun.x, sun.y); float sd = length(sp); c = mix(c, su, sun.w * smoothstep(sun.z + .004, sun.z - .004, sd)); c = mix(ln, c, 1. - sun.w * smoothstep(.006, .002, abs(sd - sun.z * 1.16))); c += su * sun.w * .16 * exp(-sd * 5.);
    if (mt > 0.) { ridge(c, p, .25, 2.4, hz - .03, .5 * mt, .5, 1.); ridge(c, p, .5, 1.9, hz - .04, .36 * mt, .2, 17.); ridge(c, p, 1., 2.3, hz - .05, .2 * mt, .0, 41.); }
    { float cl = smoothstep(hz - .03, hz - .1, p.y + .05 * fb(vec2(p.x * 2.4 + px * 1.6 + t * .02, p.y * 7.))); vec3 k = mix(mi, vec3(1.), .35 * smoothstep(.38, .62, fb(vec2(p.x * 3. + px * 2.4 + t * .03, p.y * 9. + 4.)))); c = mix(c, k, cl * step(.01, mt)); }
    if (wav > 0.) waves(c, p);
    if (flam > 0.) { float n = fb(vec2(p.x * 3.4, p.y * 2.2 - t * 1.1)) + .5 * fb(vec2(p.x * 7. + 4., p.y * 4. - t * 1.9)), f = smoothstep(.0, 1., n * 1.55 - (q.y - hz * .35) * 1.35); vec3 k = mix(vec3(.75, .1, .05), vec3(1., .45, .08), smoothstep(.1, .55, f)); k = mix(k, vec3(1., .86, .34), smoothstep(.55, .95, f)); c = mix(c, k, smoothstep(.04, .2, f) * flam); }
    if (cave > 0.) { vec2 z = vec2(p.x / A * 2., (q.y - .52) * 2.); float a = atan(z.y, z.x), r = length(z * vec2(.92, 1.)) + .16 * ns(vec2(a * 3. + 9., 2.)) + .08 * ns(vec2(a * 9., 5.)), e = smoothstep(.86, .9, r); vec3 k = mix(a1, a2, smoothstep(.9, 1.5, r)) * (.72 + .5 * fb(vec2(a * 7., r * 5.))); k = mix(ln, k, smoothstep(.0, .025, abs(r - .875))); c = mix(c, k, e * cave); }
    c *= 1. - .16 * smoothstep(.45, 1.05, length((q - .5) * vec2(1.15, 1.))); gl_FragColor = vec4(c, 1.); }` });
  const o = new T.Mesh(new T.PlaneGeometry(2, 2), m); o.frustumCulled = false; o.renderOrder = -100; sceneRun.add(o); return o;
})();
/* 地面：0 草地 1 石板 2 冰 3 沙 4 木板 5 雲 6 熔岩 7 泥濘 8 水 */
const gU = { uS: { value: 0 }, uK: { value: 0 }, uW: { value: 0 }, uT: bgU.t, uB: U.uB, uF: { value: new T.Vector2(26, 95) }, c0: { value: new T.Color() }, c1: { value: new T.Color() }, cr: { value: new T.Color() }, cf: { value: new T.Color() }, ln: bgU.ln };
const ground = (() => {
  const m = new T.ShaderMaterial({ uniforms: gU, vertexShader: `uniform vec2 uB; varying vec2 w; varying float d; void main() { vec4 mvPosition = modelMatrix * vec4(position, 1.); w = mvPosition.xz; d = -mvPosition.z; ${BEND.replace('mvPosition.z', 'mvPosition.z')} gl_Position = projectionMatrix * viewMatrix * mvPosition; }`,
    fragmentShader: `precision highp float; varying vec2 w; varying float d; uniform float uS, uK, uW, uT; uniform vec2 uF; uniform vec3 c0, c1, cr, cf, ln; float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + 1.), f.x), f.y); }
    void main() { vec2 p = vec2(w.x, w.y - uS); float n = ns(p * .35) * .6 + ns(p * 1.3) * .4, k = uK; vec3 c = mix(c0, c1, smoothstep(.35, .65, n)); float road = uW > 0. ? smoothstep(uW + .25, uW - .05, abs(w.x) + .35 * ns(vec2(1., p.y * .5))) : 0.;
      if (k < .5) { vec2 g = floor(p * 1.1), f = fract(p * 1.1) - .5; float s = h2(g); f -= vec2(s - .5, h2(g + 7.) - .5) * .5; c = mix(c, c * 1.22, step(.55, s) * smoothstep(.11, .05, length(f * vec2(1.7, 1.))) * (1. - road)); }
      vec3 r = cr * (.93 + .12 * n); r = mix(ln * .9, r, smoothstep(.0, .13, abs(abs(w.x) - uW + .12))); c = mix(c, r, road);
      if (k > .5 && k < 1.5) { vec2 g = vec2(p.x * .42 + .5 * mod(floor(p.y * .42), 2.), p.y * .42), f = abs(fract(g) - .5); c = mix(c0, c1, h2(floor(g))); c = mix(c * .72, c, smoothstep(.5, .455, max(f.x, f.y))); c = mix(c, c * 1.1, smoothstep(.3, .1, max(f.x, f.y))); }
      if (k > 1.5 && k < 2.5) { float v = abs(ns(p * .7) - .5); c = mix(vec3(1.), c, smoothstep(.0, .035, v)); c += .12 * smoothstep(.6, .8, ns(p * vec2(.3, 1.6))); }
      if (k > 2.5 && k < 3.5) c *= .92 + .13 * smoothstep(-.4, .9, sin(p.y * 2.4 + 2.2 * ns(p * .5) * 3.));
      if (k > 3.5 && k < 4.5) { float g = p.x * .8; c = mix(c0, c1, h2(vec2(floor(g), floor(p.y * .12 + h2(vec2(floor(g), 1.)))))); c *= .93 + .1 * ns(vec2(p.x * 9., p.y * .7)); c = mix(c * .62, c, smoothstep(.5, .465, abs(fract(g) - .5))); }
      if (k > 4.5 && k < 5.5) { float v = ns(p * .5 + uT * .05) * .6 + ns(p * 1.2 - uT * .04) * .4; c = mix(c0, c1, smoothstep(.3, .7, v)); c = mix(ln, c, smoothstep(.0, .02, abs(v - .52))); }
      if (k > 5.5 && k < 6.5) { float v = abs(ns(p * .6 + uT * .03) - .5) + .25 * abs(ns(p * 1.7) - .5); c = mix(vec3(1., .72, .2), mix(vec3(.95, .25, .06), c, smoothstep(.05, .14, v)), smoothstep(.0, .06, v)); }
      if (k > 6.5 && k < 7.5) { float v = ns(p * .9) * .6 + ns(p * 2.4 + 3.) * .4; c = mix(c0, c1, smoothstep(.35, .7, v)); c += .16 * smoothstep(.68, .74, v); }
      if (k > 7.5) { float v = ns(p * vec2(.4, 1.1) + vec2(uT * .1, uT * .5)) * .6 + ns(p * vec2(1.1, 2.4) - uT * .3) * .4; c = mix(c0, c1, v); c = mix(vec3(.96, .98, .96), c, smoothstep(.0, .025, abs(v - .56))); }
      c = mix(c, cf, smoothstep(uF.x, uF.y, d)); gl_FragColor = vec4(c, 1.); }` });
  const o = new T.Mesh(new T.PlaneGeometry(160, 150, 40, 60).rotateX(-Math.PI / 2).translate(0, 0, -50), m); o.frustumCulled = false; sceneRun.add(o); return o;
})();
/* 二十多個地方的配色。a＝山的頂、中、底；g＝[地面種類, 色一, 色二, 路色, 路闊] */
const G0 = 0xe2b04a, SC = {
  spring: { s: [0x8fcbd0, 0xf6ecc8], a: [0x1f6f86, 0x3f9f86, 0xc9c78a], sun: [.52, .82, .075, 0xf07a4a], g: [0, 0x7fbf6a, 0x67ab5c, 0xe3cf94, 0] },
  heaven: { s: [0x6fa8d8, 0xfbe9cf], a: [0x3f7fb8, 0x7fc0c8, 0xf7efe0], mt: .55, sun: [.5, .8, .1, 0xffd86a], g: [5, 0xffffff, 0xf4ddd0, 0, 0] },
  sea: { s: [0x0d4a73, 0x2f93a8], a: [0x0f5f7c, 0x1f8a92, 0x7fd0c0], sun: [0, 1.4, .1, 0xffffff], g: [3, 0xe8cf94, 0xd9b97a, 0, 0], k: [0x9fe0ff, 0x2f6a7a, 0xd8f4ff] },
  furnace: { s: [0x4a0f12, 0xb3301a], a: [0x6a1a14, 0x8a2a16, 0x3a0c0c], mt: 0, flam: 1, cave: .0, sun: [0, 1.5, .1, 0], g: [6, 0x5a1c16, 0x3f1210, 0, 0], k: [0xffc08a, 0x8a2a10, 0xffd8a0], ln: 0xffb03a },
  autumn: { s: [0xe9b37a, 0xfbeccb], a: [0xb4532f, 0xd98a45, 0xe8cf9a], sun: [-.5, .8, .08, 0xe5512f], g: [0, 0xd9b566, 0xc99a4e, 0xe9d6a4, 0] },
  river: { s: [0x7fb8b4, 0xf3e8c4], a: [0x2b6d74, 0x5fa08a, 0xd9cd96], sun: [.5, .84, .06, 0xf2925a], g: [8, 0x3f93a0, 0x6fb8b4, 0, 0] },
  temple: { s: [0xd98f5a, 0xfbe4b8], a: [0x7f4a5a, 0xb87a5a, 0xeac98f], mt: .8, sun: [0, .84, .1, 0xffe08a], g: [1, 0xd8b98a, 0xc7a372, 0, 0] },
  night: { s: [0x14224e, 0x4a5f9a], a: [0x1d3a66, 0x2f5a80, 0x7f93b8], star: 1, sun: [.52, .8, .085, 0xfff3c4], g: [1, 0x5f6f9a, 0x50608a, 0, 0], k: [0xaab8f0, 0x2a3058, 0xd8e0ff], ln: 0xc9b66a },
  village: { s: [0x9fd0e0, 0xfbf0d0], a: [0x3f8f7a, 0x7fb87a, 0xe0d79a], mt: .7, sun: [.5, .84, .06, 0xf58a5a], g: [0, 0x9fca6e, 0x86b85e, 0xe6d3a0, 3.4] },
  desert: { s: [0xe0a24a, 0xf9dfa0], a: [0xc27a33, 0xdea04e, 0xf0cf8a], mt: .8, sun: [-.4, .84, .09, 0xfff0b0], g: [3, 0xeec27a, 0xdfac62, 0, 0], k: [0xfff0d0, 0xb0702a, 0xffe8c0] },
  sandriver: { s: [0x9f8a6a, 0xe9d9ae], a: [0x6f5a48, 0x9f8458, 0xd9c48f], mt: .5, sun: [.4, .82, .06, 0xf7d79a], g: [8, 0xb39257, 0xc9ab6f, 0, 0] },
  manor: { s: [0x7a3f5a, 0xf2b48a], a: [0x5a2f55, 0x8f4a5f, 0xd98f78], mt: .6, sun: [.5, .8, .07, 0xffe6b0], g: [4, 0xb8743f, 0xa5652f, 0, 0] },
  orchard: { s: [0x8fd0b8, 0xf8f0cc], a: [0x1f7a6a, 0x4fae7a, 0xd3d08f], sun: [-.5, .84, .07, 0xffb05a], g: [0, 0x86c46a, 0x6db05a, 0xeadfb0, 0] },
  bone: { s: [0x6f6a92, 0xd8cfd8], a: [0x4f4a72, 0x7f7a9a, 0xc4bcc8], sun: [.4, .82, .07, 0xf2e6f2], g: [0, 0x9a94a8, 0x837d95, 0xcfc6cf, 0], k: [0xe0dcff, 0x5a5470, 0xfff0f8] },
  forest: { s: [0x3f7a6a, 0xcfe0b0], a: [0x16504e, 0x2f7a5f, 0x9fb878], sun: [.5, .84, .05, 0xfff0b0], g: [0, 0x5a9a56, 0x4a8449, 0xcdbf86, 0] },
  cave: { s: [0x2a1d33, 0x7a4a55], a: [0x5a3a50, 0x6f4a55, 0x2f1c2a], mt: 0, cave: 1, sun: [0, 1.5, .1, 0], g: [1, 0x8a6a72, 0x765861, 0, 0], k: [0xffd8c0, 0x4a3040, 0xffe6c8], ln: 0xd9a24a },
  palace: { s: [0xb8402f, 0xf0b36a], a: [0x8a2a26, 0xc0503a, 0xf0c07a], mt: .5, sun: [0, .84, .11, 0xffe08a], g: [1, 0xe6c48f, 0xd8b076, 0, 0], k: [0xfff0dc, 0xa05a3a, 0xfff0d0] },
  snow: { s: [0x7fa9d0, 0xeef4f8], a: [0xffffff, 0x9fc0dc, 0x5f8ab4], sun: [.5, .82, .06, 0xfff6e0], g: [2, 0xbfe2f2, 0xa6d2ea, 0, 0], k: [0xe6f4ff, 0x7f9ac0, 0xffffff] },
  women: { s: [0xf0a0b0, 0xfdeedd], a: [0xb0588a, 0xd98aa0, 0xf3cdbd], mt: .8, sun: [.45, .84, .08, 0xfff0c0], g: [1, 0xf4dccb, 0xeccdb8, 0, 0] },
  fire: { s: [0xa8331a, 0xf5a44a], a: [0x7a1f14, 0xb83a1c, 0xef7a33], flam: .62, sun: [-.45, .84, .09, 0xffe08a], g: [6, 0x9a4a30, 0x7f3a26, 0, 0], k: [0xffd0a0, 0x9a3a1a, 0xffe0b0], ln: 0xffc04a },
  persimmon: { s: [0xb5a24a, 0xf0dc9a], a: [0x7a5a2a, 0xa8743a, 0xd99a4a], mt: .9, sun: [.5, .84, .06, 0xf0a04a], g: [7, 0xb85a22, 0x8f4218, 0, 0], k: [0xfff0c0, 0x8a5a2a, 0xffe8b0] },
  web: { s: [0x3f3a5a, 0xb0a0c0], a: [0x4a3f6a, 0x6f5f8a, 0x2f2640], mt: 0, cave: 1, sun: [0, 1.5, .1, 0], g: [1, 0x857a9a, 0x70668a, 0, 0], k: [0xe8dcff, 0x4a406a, 0xffffff], ln: 0xe8dcff },
  lion: { s: [0x4a2f3a, 0xe08a5a], a: [0x3a2230, 0x7a3f3a, 0xc97a50], sun: [.45, .78, .1, 0xffb05a], g: [0, 0xa8744f, 0x8f5f40, 0xd9b080, 0], k: [0xffe0c8, 0x6a3a30, 0xffd8b0] },
  sky: { s: [0x4f9fd0, 0xe8f4e8], a: [0x2f7f98, 0x6fb8a8, 0xe0e8c8], mt: .4, sun: [.5, .84, .07, 0xffe28a], g: null },
  abyss: { s: [0x140f26, 0x4a3560], a: [0x3a2a55, 0x5a4270, 0x1a1230], mt: 0, cave: 1, sun: [0, 1.5, .1, 0], g: null, k: [0xd0c0ff, 0x2a2040, 0xe8dcff], ln: 0xb08ad0 },
  drought: { s: [0xe8b05a, 0xfbe6b4], a: [0xb07a3f, 0xcf9f5a, 0xecd29a], sun: [0, .82, .12, 0xff8a3a], g: [3, 0xd9ab6a, 0xc79654, 0, 0] },
  lantern: { s: [0x1a1a48, 0x8a4a6a], a: [0x2a2a5a, 0x5a3f6f, 0xb06a6a], star: .8, mt: .6, sun: [-.4, .82, .1, 0xfff0c0], g: [1, 0x8a6a80, 0x785a72, 0, 0], k: [0xe0c8ff, 0x4a3050, 0xffe0c0] },
  west: { s: [0xe9a84a, 0xfff2cc], a: [0xc98a2f, 0xe8bf5a, 0xfff0c8], sun: [0, .78, .17, 0xfff6d0], g: [5, 0xfffaf0, 0xf8e2b4, 0, 0], ln: 0xc78a2a }
};
let scK = '';
function setScene(k, o = {}) {
  const c = SC[scK = k], S = (u, h) => bgU[u].value.copy(hex(h)); S('s0', c.s[0]); S('s1', c.s[1]); S('a0', c.a[0]); S('a1', c.a[1]); S('a2', c.a[2]); S('ln', c.ln ?? G0); S('mi', c.s[1]); S('wc', o.wc ?? 0x2f7f96); S('su', c.sun[3] || 0xffffff);
  bgU.mt.value = c.mt ?? 1; bgU.wav.value = o.wav ?? c.wav ?? 0; bgU.star.value = c.star || 0; bgU.flam.value = o.flam ?? c.flam ?? 0; bgU.cave.value = c.cave || 0; bgU.sun.value.set(c.sun[0], c.sun[1], c.sun[2], c.sun[1] < 1.3 ? 1 : 0); bgU.hz.value = o.hz ?? .42;
  const G = o.g === null ? null : o.g ?? c.g; ground.visible = !!G; if (G) { gU.uK.value = G[0]; gU.c0.value.copy(hex(G[1])); gU.c1.value.copy(hex(G[2])); gU.cr.value.copy(hex(G[3] || G[1])); gU.uW.value = o.road ?? G[4] ?? 0; gU.cf.value.copy(hex(c.s[1])); }
  const L = c.k || [0xffffff, 0xb09070, 0xfff2e0]; sun.h.color.setHex(L[0]); sun.h.groundColor.setHex(L[1]); sun.d.color.setHex(L[2]); U.uRim.value.setHex(L[2]); sceneRun.fog.color.setHex(c.s[1]); sceneRun.fog.near = 34; sceneRun.fog.far = 100; gU.uS.value = 0; bgU.px.value = 0; U.uB.value.set(0, 0);
}

/* 狐爾摩斯：舞台。羊毛氈材質、短毛、霧、雪、煤氣燈、放大鏡和提燈後期。模型由 Blender 造好 */
const lin = h => new T.Color(h);
const SU = { uT: { value: 0 }, uFogC: { value: lin(0x1c2c52) }, uFogD: { value: .02 }, uRimC: { value: lin(0xffb868) }, uCool: { value: lin(0x5f8fe0) }, uAmb: { value: 1 }, uScr: { value: 0 } };
const FOG = `uniform vec3 uFogC; uniform float uFogD; vec3 inFog(vec3 c, vec3 w) { vec3 v = w - cameraPosition; float d = length(v); float k = 1. - exp(-pow(d * uFogD, 1.6)); return mix(c, uFogC * (1. + .35 * smoothstep(-.1, .3, v.y / d)), k); }`;
const N3 = `float h3(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
/* felt＝羊毛氈。arm＝跟着曲線彎的手袖；fur＝短毛層 */
function felt(o = {}) {
  const m = new T.MeshPhongMaterial({ vertexColors: o.vc !== 0, color: o.color ?? 0xffffff, shininess: o.shine ?? 10, specular: o.spec ?? 0x0c0c0c, side: o.side ?? T.FrontSide, transparent: !!o.alpha, opacity: o.alpha ?? 1 });
  const u = m.userData.u = { uA: { value: [0, 1, 2, 3].map(i => new T.Vector3(0, i / 3, 0)) }, uRef: { value: new T.Vector3(0, 0, 1) }, uFat: { value: o.fat ?? 1 }, uLen: { value: o.len ?? .05 }, uN: { value: o.n ?? 6 }, uEm: { value: o.em ?? 0 }, uCuff: { value: lin(o.cuff ?? 0xffffff) }, uSw: { value: o.sway ?? 0 }, uFz: { value: o.fuzz ?? 1 }, uFlash: { value: 0 } };
  const D = {}; if (o.arm) D.ARM = 1; if (o.fur) D.FUR = 1; if (o.sway) D.SWAY = 1; if (o.hard) D.HARD = 1; m.defines = D;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, SU, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      varying vec3 vW, vO; varying float vH, vY, vF; attribute float fm; uniform float uT, uFat, uLen, uN, uSw; uniform vec3 uA[4], uRef;
      vec3 bz(float t) { float k = 1. - t; return k*k*k*uA[0] + 3.*k*k*t*uA[1] + 3.*k*t*t*uA[2] + t*t*t*uA[3]; }
      void arm(float t, out vec3 c, out vec3 Tn, out vec3 N, out vec3 Bn) { c = bz(t); Tn = normalize(bz(min(1., t + .02)) - bz(max(0., t - .02))); N = normalize(uRef - Tn * dot(uRef, Tn)); Bn = cross(Tn, N); }`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      #ifdef ARM
      vec3 aC, aT, aN, aB; arm(clamp(position.y, 0., 1.), aC, aT, aN, aB); objectNormal = normalize(aB * normal.x + aT * normal.y + aN * normal.z);
      #endif`)
      .replace('#include <begin_vertex>', `vec3 transformed = vec3(position); vO = position; vY = position.y; vH = 0.; vF = fm;
      #ifdef ARM
        transformed = aC + (aB * position.x + aN * position.z) * uFat;
      #endif
      #ifdef SWAY
        { float q = max(0., -position.z); transformed.x += sin(uT * 2.1 - q * 2.) * q * uSw; transformed.y += sin(uT * 1.7 - q * 1.6) * q * uSw * .3; }
      #endif
      #ifdef FUR
        { vH = (float(gl_InstanceID) + 1.) / uN; transformed += objectNormal * uLen * vH; transformed.y -= uLen * vH * vH * .35; }
      #endif`)
      .replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 w_ = vec4(transformed, 1.);
      #if defined(USE_INSTANCING) && !defined(FUR)
        w_ = instanceMatrix * w_;
      #endif
      vW = (modelMatrix * w_).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW, vO; varying float vH, vY, vF; ${FOG} ${N3} uniform float uEm, uAmb, uFz, uFlash; uniform vec3 uRimC, uCool, uCuff;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      #ifdef FUR
        { vec3 q = vO * 62.; float s = h3(floor(q)); vec3 c = fract(q) - .5; if (vF < .5 || s < vH * .92 + .06 || dot(c, c) > .30 * (1.15 - vH)) discard; diffuseColor.rgb *= .72 + .5 * vH; }
      #endif
      #ifdef ARM
        if (vY > .9) diffuseColor.rgb = uCuff;
      #endif`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      #ifndef HARD
        { vec3 q = vO * 34.; float a = n3(q); normal = normalize(normal + .34 * (vec3(n3(q + 7.1), n3(q + 13.7), a) - .5)); }
      #endif`)
      .replace('#include <opaque_fragment>', `
      { float f = 1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.); vec3 wn = inverseTransformDirection(normal, viewMatrix);
        #ifndef HARD
          outgoingLight += diffuseColor.rgb * pow(f, 2.2) * .55 * uFz * uAmb;
        #endif
        outgoingLight += uRimC * pow(f, 3.) * smoothstep(-.2, .9, wn.x + wn.y * .5) * .5 * uFz + uCool * pow(f, 2.6) * smoothstep(-.1, .9, -wn.x + wn.y * .3) * .42 * uFz;
        outgoingLight = mix(outgoingLight, diffuseColor.rgb * 1.7, uEm) + uFlash; outgoingLight = inFog(outgoingLight, vW); }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'felt' + JSON.stringify(D); return m;
}
const glowMat = (c, k = 1, o = {}) => new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), ...o });

/* ---------- 模型包 ---------- */
const GEO = {}, TEX = {};
async function loadModels(url) {
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); const b = await r.arrayBuffer(); const jl = new DataView(b).getUint32(0, true), idx = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, jl))), base = 4 + jl, c = new T.Color();
  const L = Float32Array.from({ length: 256 }, (_, i) => c.setRGB(i / 255, 0, 0, T.SRGBColorSpace).r);
  for (const k in idx) { const q = idx[k]; let o = base + q.o; const p = new Int16Array(b, o, q.n * 4); o += q.n * 8; const g = new T.BufferGeometry(), P = new Float32Array(q.n * 3); for (let i = 0; i < q.n; i++) for (let j = 0; j < 3; j++) P[i * 3 + j] = p[i * 4 + j] / 32767 * q.s + q.c[j]; g.setAttribute('position', new T.BufferAttribute(P, 3));
    if (q.uv) { const u = new Uint16Array(b, o, q.n * 2), w = new Float32Array(q.n * 2); o += q.n * 4; for (let i = 0; i < w.length; i++) w[i] = u[i] / 65535; g.setAttribute('uv', new T.BufferAttribute(w, 2)); }
    else { const n = new Int8Array(b, o, q.n * 4); o += q.n * 4; const cc = new Uint8Array(b, o, q.n * 4); o += q.n * 4; const N = new Float32Array(q.n * 3), C = new Float32Array(q.n * 3); for (let i = 0; i < q.n; i++) for (let j = 0; j < 3; j++) { N[i * 3 + j] = n[i * 4 + j] / 127; C[i * 3 + j] = L[cc[i * 4 + j]]; } const fm = new Float32Array(q.n); for (let i = 0; i < q.n; i++) fm[i] = cc[i * 4 + 3] / 255; g.setAttribute('fm', new T.BufferAttribute(fm, 1)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3)); }
    g.setIndex(new T.BufferAttribute(q.b ? new Uint32Array(b, o, q.i) : new Uint16Array(b, o, q.i), 1)); GEO[k] = g; }
}
const loadTex = u => new Promise((res, rej) => new T.TextureLoader().load(u, t => { t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; TEX[u.replace(/.*\/|\..*/g, '')] = t; res(t); }, undefined, rej));
/* 場景：光影已經在 Blender 計好，貼圖直接用 */
const setMat = (t, gain = 1.6) => { const m = new T.MeshBasicMaterial({ map: TEX[t], color: new T.Color(gain, gain, gain) }); m.onBeforeCompile = s => { Object.assign(s.uniforms, SU); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 w_ = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nw_ = instanceMatrix * w_;\n#endif\nvW = (modelMatrix * w_).xyz; }'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; ${FOG}`).replace('#include <opaque_fragment>', 'outgoingLight = inFog(outgoingLight, vW);\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'set'; return m; };
const MATS = {}; const mat = (k, o) => MATS[k] || (MATS[k] = felt(o));
const mesh = (n, m) => { if (!GEO[n]) throw new Error('no geo ' + n); const o = new T.Mesh(GEO[n], m || mat('plain', {})); o.frustumCulled = false; return o; };
let FURN = 6; const furs = [];
/* 有毛的零件：底層加幾層短毛 */
function furry(n, len = .05, o = {}) { const g = new T.Group(), m = mesh(n, felt(o)); g.add(m); const N = FURN, im = new T.InstancedMesh(GEO[n], felt({ ...o, fur: 1, len, n: N }), N), M = new T.Matrix4(); for (let i = 0; i < N; i++) im.setMatrixAt(i, M); im.frustumCulled = false; g.add(im); g.fur = im; g.base = m; furs.push(im); return g; }

/* ---------- 後期用的小工具 ---------- */
const fsq = new T.Mesh(new T.PlaneGeometry(2, 2)), fsc = new T.Scene(), fcam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); fsq.frustumCulled = false; fsc.add(fsq);
const FV = 'varying vec2 q; void main() { q = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const blit = (m, t) => { fsq.material = m; renderer.setRenderTarget(t); renderer.render(fsc, fcam); };
const softTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.45, '#fff9'); r.addColorStop(1, '#fff0'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
const shadowOf = (r = .8, a = .5) => { const m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial({ map: softTex, color: 0x0a0818, transparent: true, opacity: a, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = .015; m.scale.set(r, r * .75, 1); m.renderOrder = 1; return m; };
const halo = (c, s, k = .5) => { const m = new T.Sprite(new T.SpriteMaterial({ map: softTex, color: new T.Color(c).multiplyScalar(k), transparent: true, blending: T.AdditiveBlending, depthWrite: false })); m.scale.setScalar(s); return m; };

/* ---------- 夜空、月亮、星、雪 ---------- */
const Env = (() => {
  const g = new T.Group(); sceneRun.add(g); const uS = { uTop: { value: lin(0x0a1238) }, uMid: { value: lin(0x3a4f92) }, uLow: { value: lin(0xe08a5a) }, uMoon: { value: new T.Vector3(-.42, .42, -.8).normalize() }, uK: { value: 1 }, uT: SU.uT };
  const dome = new T.Mesh(new T.SphereGeometry(200, 32, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: uS, vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 uTop, uMid, uLow, uMoon; uniform float uK, uT; ${N3} void main() { vec3 v = normalize(d); float h = v.y; vec3 c = mix(uMid, uTop, smoothstep(.02, .6, h)); c = mix(uLow, c, smoothstep(-.12, .22, h)); float m = dot(v, uMoon); c += vec3(1., .93, .75) * (smoothstep(.9968, .9974, m) * (1.1 + .25 * n3(v * 40.)) + pow(max(0., m), 60.) * .30) * uK; vec3 q = v * 90.; float s = h3(floor(q)); if (s > .994 && h > .1) c += smoothstep(.35, .0, length(fract(q) - .5)) * (.6 + .5 * sin(uT * 2. + s * 900.)) * uK; float cl = smoothstep(.45, .8, n3(v * vec3(4., 11., 4.) + vec3(uT * .02, 0., 0.))); c = mix(c, uMid * 1.25, cl * .4 * smoothstep(.7, .1, h)); gl_FragColor = vec4(c, 1.); }` })); dome.renderOrder = -20; g.add(dome);
  const n = 620, p = new Float32Array(n * 3), z = new Float32Array(n); for (let i = 0; i < n; i++) { p.set([rnd(36), rnd(20), rnd(34)], i * 3); z[i] = rnd(.5, 1.5); } const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(p, 3)); sg.setAttribute('z', new T.BufferAttribute(z, 1));
  const snowM = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...SU, uH: { value: 800 }, uK: { value: 1 } }, vertexShader: 'attribute float z; uniform float uT, uScr, uH; varying float a; void main() { vec3 b = vec3(36., 20., 34.); vec3 q = position + vec3(sin(uT * .7 + position.y) * .8 + uT * .5, -uT * (1.2 + z * .8), uScr); vec3 o = cameraPosition - b * vec3(.5, .45, .97); q = o + mod(q - o, b); vec4 e = viewMatrix * vec4(q, 1.); a = smoothstep(1., 4., -e.z) * smoothstep(33., 16., -e.z); gl_PointSize = clamp(z * uH * .055 / max(.5, -e.z), 1.5, 26.); gl_Position = projectionMatrix * e; }', fragmentShader: 'varying float a; uniform float uK; void main() { float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(.95, .97, 1.05), smoothstep(1., .2, d) * a * uK * .85); }' });
  const snow = new T.Points(sg, snowM); snow.frustumCulled = false; snow.renderOrder = 8; g.add(snow);
  return { g, dome, snow, uS, tick() { dome.position.copy(cam.position); snowM.uniforms.uH.value = VH * dpr; } };
})();

/* ---------- 後期：泛光、放大鏡、提燈、暗角 ---------- */
const Post = window.Post = (() => {
  const mk = (w, h, s = 0) => new T.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), { type: T.HalfFloatType, samples: s, depthBuffer: s > 0 }); let A = mk(4, 4, 4), b1 = mk(4, 4), b2 = mk(4, 4), c1 = mk(4, 4), c2 = mk(4, 4);
  const U1 = { t: { value: null }, d: { value: new T.Vector2() } }, br = new T.ShaderMaterial({ uniforms: U1, depthTest: false, vertexShader: FV, fragmentShader: 'varying vec2 q; uniform sampler2D t; uniform vec2 d; void main() { vec3 c = min(vec3(6.), .25 * (texture2D(t, q + d).rgb + texture2D(t, q - d).rgb + texture2D(t, q + vec2(d.x, -d.y)).rgb + texture2D(t, q + vec2(-d.x, d.y)).rgb)); if (!(c.r + c.g + c.b < 99.)) c = vec3(0.); float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(.8, 1.5, l), 1.); }' });
  const bl = new T.ShaderMaterial({ uniforms: U1, depthTest: false, vertexShader: FV, fragmentShader: 'varying vec2 q; uniform sampler2D t; uniform vec2 d; void main() { vec3 c = texture2D(t, q).rgb * .227; c += (texture2D(t, q + d * 1.385).rgb + texture2D(t, q - d * 1.385).rgb) * .316; c += (texture2D(t, q + d * 3.231).rgb + texture2D(t, q - d * 3.231).rgb) * .0703; gl_FragColor = vec4(c, 1.); }' });
  /* uLens：放大鏡 x、y、半徑、開關。uSpot：提燈 x、y、半徑、黑暗程度 */
  const U2 = { t: { value: null }, b: { value: null }, c: { value: null }, uF: { value: new T.Vector4(1, 1, 1, 0) }, uV: { value: .75 }, uSat: { value: 1.18 }, uAs: { value: 1.78 }, uLens: { value: new T.Vector4(.5, .5, .2, 0) }, uSpot: { value: new T.Vector4(.5, .5, .25, 0) }, uT: SU.uT, uZoom: { value: 1.75 } };
  const fin = new T.ShaderMaterial({ uniforms: U2, depthTest: false, vertexShader: FV, fragmentShader: `varying vec2 q; uniform sampler2D t, b, c; uniform vec4 uF, uLens, uSpot; uniform float uV, uSat, uAs, uT, uZoom;
    vec3 S(vec2 p) { return texture2D(t, p).rgb + texture2D(b, p).rgb * .45 + texture2D(c, p).rgb * .6; }
    float sg(vec2 p, vec2 a, vec2 b2) { vec2 u = p - a, v = b2 - a; float h = clamp(dot(u, v) / dot(v, v), 0., 1.); return length(u - v * h); }
    void main() { vec2 e = q - .5; float r2 = dot(e, e); vec2 p = q; vec2 L = (q - uLens.xy) * vec2(uAs, 1.); float lr = uLens.z, ld = length(L) / lr; float on = uLens.w; float inl = on * step(ld, 1.);
      if (inl > .5) { float z = mix(1. / uZoom, 1. / uZoom * 1.25, pow(ld, 4.)); p = uLens.xy + (q - uLens.xy) * z; }
      vec2 k = e * r2 * .005 + (inl > .5 ? (q - uLens.xy) * pow(ld, 5.) * .03 : vec2(0.)); vec3 x = vec3(S(p + k).r, S(p).g, S(p - k).b);
      if (uSpot.w > .001) { vec2 s = (p - uSpot.xy) * vec2(uAs, 1.); float d = length(s) / uSpot.z; float fl = 1. + .05 * sin(uT * 13.) + .04 * sin(uT * 23.); float g = exp(-d * d * 1.5 / fl); vec3 dk = x * vec3(.075, .11, .23); x = mix(x, dk + x * g * vec3(1.6, 1.22, .74) + vec3(.10, .055, .015) * g, uSpot.w); }
      if (on > .5) { /* 黃銅框和木柄 */ vec2 a = vec2(.707, -.707); float hd = sg(L, a * lr * 1.06, a * lr * 2.1) / lr; vec3 brass = mix(vec3(.45, .22, .05), vec3(1.5, 1., .38), .5 + .5 * dot(normalize(L + 1e-5), vec2(-.6, .8))); float ring = smoothstep(.02, .0, abs(ld - 1.06) - .07);
        if (ld > 1.) { float hw = smoothstep(.03, .0, hd - .115); float hc = dot(L, vec2(.707, .707)) / lr; vec3 wood = mix(vec3(.30, .10, .04), vec3(.85, .38, .16), smoothstep(-.12, .08, hc)); float cp = step(dot(L, a) / lr, 1.32); x = mix(x, mix(wood, brass, cp), hw); x *= 1. - .35 * smoothstep(1.32, 1.1, ld) * (1. - ring) * (1. - hw); }
        else { x = mix(x, x * 1.08 + .03, 1.); x += vec3(.9, .95, 1.) * smoothstep(.09, .0, abs(length(L / lr - vec2(.05, -.05)) - .82)) * smoothstep(.35, .95, dot(normalize(L + 1e-5), vec2(-.6, .8))) * .35; x *= 1. - .3 * smoothstep(.8, 1., ld); }
        x = mix(x, brass, ring); }
      float l = dot(x, vec3(.25, .6, .15)); x = mix(vec3(l), x, uSat); x = x * (1. + x * .06) / (1. + x * .42) * 1.14; x *= 1. - uV * r2 * 1.1; x = mix(x, uF.rgb, uF.a); x = mix(x * 12.92, 1.055 * pow(max(x, 0.), vec3(1. / 2.4)) - .055, step(.0031308, x)); gl_FragColor = vec4(x, 1.); }` });
  return { U2, size() { const w = W * dpr, h = VH * dpr; U2.uAs.value = W / VH; A.setSize(w, h); b1.setSize(w / 4, h / 4); b2.setSize(w / 4, h / 4); c1.setSize(w / 12, h / 12); c2.setSize(w / 12, h / 12); },
    render() { renderer.setRenderTarget(A); renderer.render(sceneRun, cam); const go = (m, s, x, y, t) => { U1.t.value = s.texture; U1.d.value.set(x, y); blit(m, t); }; go(br, A, 1 / A.width, 1 / A.height, b1); for (let i = 0; i < 2; i++) { go(bl, b1, (i + 1) / b1.width, 0, b2); go(bl, b2, 0, (i + 1) / b1.height, b1); } go(bl, b1, 1 / b1.width, 1 / b1.height, c1); for (let i = 0; i < 2; i++) { go(bl, c1, (i + 1) / c1.width, 0, c2); go(bl, c2, 0, (i + 1) / c1.height, c1); } U2.t.value = A.texture; U2.b.value = b1.texture; U2.c.value = c1.texture; blit(fin, null); } };
})();

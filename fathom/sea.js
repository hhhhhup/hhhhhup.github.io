/* 千噚號：海。水的顏色、焦散光紋、光柱、海面、泛光後期，以及由 Blender 造好的模型 */
const lin = h => new T.Color(h);
const SU = { uT: { value: 0 }, tCau: { value: null }, uSunD: { value: new T.Vector3(-.25, .92, -.3).normalize() }, uDeep: { value: lin(0x04304f) }, uMid: { value: lin(0x1583a8) }, uTop: { value: lin(0x7fe3ea) }, uGlow: { value: lin(0xfff2c8) }, uDen: { value: .02 }, uAbs: { value: new T.Vector3(.03, .008, .004) }, uCau: { value: 1 }, uScr: { value: 0 }, uSurf: { value: 14 }, uAmb: { value: 1 } };
const SEAFN = `uniform float uT, uDen, uCau, uScr, uSurf, uAmb; uniform sampler2D tCau; uniform vec3 uSunD, uDeep, uMid, uTop, uGlow, uAbs;
vec3 seaCol(vec3 d) { vec3 c = mix(uMid, uTop, smoothstep(-.02, .8, d.y)); c = mix(c, uDeep, smoothstep(.04, -.45, d.y)); float s = max(0., dot(d, uSunD)); return c + uGlow * (pow(s, 5.) * .22 + pow(s, 30.) * .35); }
vec3 inSea(vec3 c, vec3 w) { vec3 v = w - cameraPosition; float d = length(v); c *= exp(-d * uAbs); return mix(c, seaCol(v / d), 1. - exp(-pow(d * uDen, 1.35))); }`;
/* 六十種景色只差幾個數字：每一段深度有自己的水色 */
const WATER = {
  shallow: { deep: 0x0a5a86, mid: 0x22a7c4, top: 0xa6f3ee, glow: 0xfff2c8, den: .017, abs: [.022, .005, .003], cau: 1.15, amb: 1.05, surf: 13 },
  reef: { deep: 0x064a78, mid: 0x1590b8, top: 0x7fe4ea, glow: 0xfff0c0, den: .0165, abs: [.03, .007, .004], cau: 1, amb: 1, surf: 22 },
  dusk: { deep: 0x06183f, mid: 0x123c74, top: 0x3a7fb4, glow: 0xffc890, den: .024, abs: [.04, .013, .006], cau: .45, amb: .62, surf: 26 },
  hot: { deep: 0x6a5f7c, mid: 0xd79a7e, top: 0xffe0b4, glow: 0xffb060, den: .022, abs: [.01, .014, .022], cau: 1.1, amb: 1.05, surf: 20 },
  cut: { deep: 0x052a4a, mid: 0x0d5a80, top: 0x3fb4cc, glow: 0xfff0c0, den: .028, abs: [.03, .009, .005], cau: .7, amb: .92, surf: 24 }
};
const waterTo = { a: null, k: 1 }; const wv = w => ({ deep: lin(w.deep), mid: lin(w.mid), top: lin(w.top), glow: lin(w.glow), den: w.den, abs: new T.Vector3(...w.abs), cau: w.cau, amb: w.amb, surf: w.surf });
const setWater = (n, k = 1) => { const w = wv(WATER[n]); SU.uDeep.value.lerp(w.deep, k); SU.uMid.value.lerp(w.mid, k); SU.uTop.value.lerp(w.top, k); SU.uGlow.value.lerp(w.glow, k); SU.uAbs.value.lerp(w.abs, k); for (const [u, q] of [['uDen', 'den'], ['uCau', 'cau'], ['uAmb', 'amb'], ['uSurf', 'surf']]) SU[u].value = lerp(SU[u].value, w[q], k); sun.h.intensity = 1.5 * SU.uAmb.value; sun.d.intensity = 2.3 * SU.uAmb.value; };

/* 一種材質行全程：swim＝魚身擺動、sway＝海流搖曳、arm＝跟着曲線彎的觸手、octo＝會變色的皮膚 */
function sea(o = {}) {
  const m = new T.MeshPhongMaterial({ vertexColors: o.vc !== 0, color: o.color ?? 0xffffff, shininess: o.shine ?? 34, specular: o.spec ?? 0x2c3a40, side: o.side ?? T.FrontSide, transparent: !!o.alpha, opacity: o.alpha ?? 1, depthWrite: !o.alpha });
  const u = m.userData.u = { uSwim: { value: new T.Vector4(...(o.swim || [0, 1, 1, 0])) }, uPh: { value: rnd(9) }, uA: { value: [0, 1, 2, 3].map(i => new T.Vector3(0, i / 3, 0)) }, uRef: { value: new T.Vector3(0, 0, 1) }, uFat: { value: o.fat ?? 1 }, uWig: { value: o.wig ?? 0 }, uCa: { value: lin(o.ca ?? 0xffffff) }, uCb: { value: lin(o.cb ?? 0xffffff) }, uCam: { value: 0 }, uPat: { value: 0 }, uEm: { value: o.em ?? 0 }, uWh: { value: 0 } };
  const D = {}; if (o.swim) D.SWIM = 1; if (o.sway) D.SWAY = o.sway.toFixed(3); if (o.arm) D.ARM = 1; if (o.octo) D.OCTO = 1; if (o.white) D.WHITE = 1; m.defines = D;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, SU, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      varying vec3 vW; varying vec3 vO; uniform float uT, uPh, uFat, uWig; uniform vec4 uSwim; uniform vec3 uA[4], uRef;
      #ifdef ARM
      vec3 bz(float t) { float k = 1. - t; return k*k*k*uA[0] + 3.*k*k*t*uA[1] + 3.*k*t*t*uA[2] + t*t*t*uA[3]; }
      void arm(float t, out vec3 c, out vec3 Tn, out vec3 N, out vec3 Bn) { c = bz(t); Tn = normalize(bz(min(1., t + .02)) - bz(max(0., t - .02))); N = normalize(uRef - Tn * dot(uRef, Tn)); Bn = cross(Tn, N); float w = sin(t * 7. - uT * 3.4 + uPh) * uWig * t; float w2 = cos(t * 6. - uT * 2.6 + uPh * 2.) * uWig * t; c += N * w * .7 + Bn * w2; }
      #endif`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      #ifdef ARM
      vec3 aC, aT, aN, aB; arm(clamp(position.y, 0., 1.), aC, aT, aN, aB); objectNormal = normalize(aB * normal.x + aT * normal.y + aN * normal.z);
      #endif`)
      .replace('#include <begin_vertex>', `vec3 transformed = vec3(position); vO = position; float ph = uPh;
      #ifdef USE_INSTANCING
        ph += instanceMatrix[3][0] * 1.7 + instanceMatrix[3][2] * .9;
      #endif
      #ifdef ARM
        transformed = aC + (aB * position.x + aN * position.z) * uFat;
      #endif
      #ifdef SWIM
        { float q = uSwim.w - position.z; float a = uSwim.x * smoothstep(0., 3., q) * q; transformed.x += sin(q * uSwim.y - uT * uSwim.z + ph) * a; }
      #endif
      #ifdef SWAY
        { float q = max(0., position.y); transformed.x += (sin(uT * 1.3 + ph) + .5 * sin(uT * 2.3 + ph * 2. + position.y * 2.)) * q * q * float(SWAY); transformed.z += cos(uT * 1.1 + ph) * q * q * float(SWAY) * .7; }
      #endif`)
      .replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 w_ = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        w_ = instanceMatrix * w_;
      #endif
      vW = (modelMatrix * w_).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW; varying vec3 vO; ${SEAFN} uniform float uCam, uPat, uEm, uWh; uniform vec3 uCa, uCb;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      #ifdef OCTO
        { float L = clamp(dot(diffuseColor.rgb, vec3(.4, .45, .15)) * 2.6 + .15, 0., 1.25); vec3 q = vO * 5.; float n1 = sin(q.x * 1.7 + sin(q.y * 1.3)) * sin(q.y * 1.9 + sin(q.z * 1.7)) * sin(q.z * 1.5 + 1.); float pt = uPat < .5 ? smoothstep(-.1, .1, n1) : uPat < 1.5 ? smoothstep(-.15, .15, sin(vO.y * 24. + 2. * sin(vO.x * 5.))) : uPat < 2.5 ? smoothstep(-.2, .2, sin(vO.x * 13. + 3. * sin(vO.y * 6.)) ) : smoothstep(.1, .25, n1);
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(uCa, uCb, pt) * L, uCam); }
      #endif
      #ifdef WHITE
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.05, 1.03, .96) * (.62 + .55 * max(vColor.r, max(vColor.g, vColor.b))), uWh);
      #endif`)
      .replace('#include <opaque_fragment>', `
      { vec3 wn = inverseTransformDirection(normal, viewMatrix); vec2 cu = vec2(vW.x, vW.z - uScr) * .085 + vW.y * .03; float cs = texture2D(tCau, cu).r * texture2D(tCau, cu * .63 + .37).g * 3.2; float up = clamp(wn.y * .75 + .35, 0., 1.);
        outgoingLight += diffuseColor.rgb * uGlow * cs * up * uCau; float fr = pow(1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.), 2.6); outgoingLight += (uTop * .5 + .05) * fr * .55 * (.4 + .6 * uAmb); outgoingLight = mix(outgoingLight, diffuseColor.rgb * 1.6, uEm); outgoingLight = inSea(outgoingLight, vW); }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'sea' + JSON.stringify(D); return m;
}
const glowMat = (c, k = 1, o = {}) => { const m = new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), transparent: true, ...o }); return m; };

/* ---------- 模型包 ---------- */
const GEO = {};
async function loadModels(prog, url = 'models.bin') {
  const r = await fetch(url); if (!r.ok) throw new Error('models ' + r.status); const b = await r.arrayBuffer(); const jl = new DataView(b).getUint32(0, true), idx = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, jl))), base = 4 + jl, c = new T.Color();
  const L = Float32Array.from({ length: 256 }, (_, i) => c.setRGB(i / 255, 0, 0, T.SRGBColorSpace).r);
  for (const k in idx) { const q = idx[k]; let o = base + q.o; const p = new Int16Array(b, o, q.n * 4); o += q.n * 8; const n = new Int8Array(b, o, q.n * 4); o += q.n * 4; const cc = new Uint8Array(b, o, q.n * 4); o += q.n * 4; const I = q.b ? new Uint32Array(b, o, q.i) : new Uint16Array(b, o, q.i), P = new Float32Array(q.n * 3), N = new Float32Array(q.n * 3), C = new Float32Array(q.n * 3);
    for (let i = 0; i < q.n; i++) for (let j = 0; j < 3; j++) { P[i * 3 + j] = p[i * 4 + j] / 32767 * q.s + q.c[j]; N[i * 3 + j] = n[i * 4 + j] / 127; C[i * 3 + j] = L[cc[i * 4 + j]]; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setIndex(new T.BufferAttribute(I, 1)); GEO[k] = g; }
  if (prog) prog();
}
const MATS = {}; const mat = (k, o) => MATS[k] || (MATS[k] = sea(o));
const mesh = (n, m) => { const o = new T.Mesh(GEO[n], m || mat('plain', {})); o.frustumCulled = false; return o; };

/* ---------- 焦散：每格先畫一張會流動的光網，所有東西共用 ---------- */
const fsq = new T.Mesh(new T.PlaneGeometry(2, 2)), fsc = new T.Scene(), fcam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); fsq.frustumCulled = false; fsc.add(fsq);
const FV = 'varying vec2 q; void main() { q = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const blit = (m, t) => { fsq.material = m; renderer.setRenderTarget(t); renderer.render(fsc, fcam); };
const cauRT = new T.WebGLRenderTarget(256, 256, { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, depthBuffer: false }); SU.tCau.value = cauRT.texture;
const cauM = new T.ShaderMaterial({ uniforms: { t: SU.uT }, vertexShader: FV, depthTest: false, fragmentShader: `varying vec2 q; uniform float t;
  float ca(vec2 uv, float tm) { vec2 p = mod(uv * 6.28318, 6.28318) - 250.; vec2 i = p; float c = 1.; for (int n = 0; n < 4; n++) { float k = tm * (1. - 3.5 / float(n + 1)); i = p + vec2(cos(k - i.x) + sin(k + i.y), sin(k - i.y) + cos(k + i.x)); c += 1. / length(vec2(p.x / (sin(i.x + k) / .005), p.y / (cos(i.y + k) / .005))); } c /= 4.; c = 1.17 - pow(c, 1.4); return pow(abs(c), 7.); }
  void main() { gl_FragColor = vec4(clamp(ca(q, t * .5 + 23.), 0., 1.), clamp(ca(q + .31, t * .42 + 7.) * .8 + .28, 0., 1.), 0., 1.); }` });

/* ---------- 四周的海水、海面、光柱、浮游物 ---------- */
const Env = (() => {
  const g = new T.Group(); sceneRun.add(g);
  const dome = new T.Mesh(new T.SphereGeometry(180, 32, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: SU, vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 d; ${SEAFN} void main() { vec3 v = normalize(d), c = seaCol(v); if (v.y > .03) { float h = max(.5, uSurf - cameraPosition.y); vec2 p = cameraPosition.xz + v.xz / v.y * h; p.y -= uScr; float w = texture2D(tCau, p * .045).r * .8 + texture2D(tCau, p * .017 + .2).g * .7; float sn = smoothstep(.45, .75, v.y); float k = smoothstep(.05, .5, v.y); c += uGlow * w * w * k * (.35 + sn * .9) * exp(-h * .02); } gl_FragColor = vec4(c, 1.); }` })); dome.renderOrder = -20; g.add(dome);
  const rayM = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { ...SU, uR: { value: .5 } }, vertexShader: 'varying vec2 q; varying float s; varying vec3 w; void main() { q = uv; vec4 p = instanceMatrix * vec4(position, 1.); s = instanceMatrix[3][0] * 3.1 + instanceMatrix[3][2]; w = (modelMatrix * p).xyz; gl_Position = projectionMatrix * modelViewMatrix * p; }',
    fragmentShader: 'varying vec2 q; varying float s; varying vec3 w; uniform float uT, uR; uniform vec3 uTop, uGlow; void main() { float x = q.x - .5; float a = exp(-x * x * 26.) * smoothstep(0., .55, q.y) * smoothstep(1., .8, q.y); a *= .55 + .45 * sin(uT * .45 + s) + .25 * sin(q.x * 21. + uT * .8 + s); float d = distance(w, cameraPosition); a *= smoothstep(4., 16., d) * uR; gl_FragColor = vec4(mix(uTop, uGlow, .45) * max(0., a) * .34, 1.); }' });
  const rays = new T.InstancedMesh(new T.PlaneGeometry(1, 1), rayM, 16), M = new T.Matrix4(), Q = new T.Quaternion(); rays.frustumCulled = false; rays.renderOrder = 4; for (let i = 0; i < 16; i++) { Q.setFromEuler(new T.Euler(0, rnd(-.3, .3), .24 + rnd(-.07, .07))); M.compose(new T.Vector3(rnd(-46, 46), 9, -rnd(8, 62)), Q, new T.Vector3(rnd(4, 11), 46, 1)); rays.setMatrixAt(i, M); } g.add(rays);
  const n = 460, p = new Float32Array(n * 3), z = new Float32Array(n); for (let i = 0; i < n; i++) { p.set([rnd(40), rnd(26), rnd(44)], i * 3); z[i] = rnd(.4, 1.5); } const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(p, 3)); sg.setAttribute('z', new T.BufferAttribute(z, 1));
  const snowM = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { ...SU, uH: { value: 800 }, uK: { value: 1 } }, vertexShader: 'attribute float z; uniform float uT, uScr, uH; varying float a; void main() { vec3 b = vec3(40., 26., 44.); vec3 o = cameraPosition - b * vec3(.5, .5, .95); vec3 p = position + vec3(sin(uT * .3 + z * 9.) * .8, -uT * .14, uScr); p = o + mod(p - o, b); vec4 v = viewMatrix * vec4(p, 1.); float d = -v.z; a = smoothstep(.6, 3., d) * smoothstep(42., 16., d); gl_PointSize = clamp(z * uH * .035 / max(.5, d), 1., 13.); gl_Position = projectionMatrix * v; }', fragmentShader: 'varying float a; uniform vec3 uTop; uniform float uK; void main() { float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4((uTop * .6 + .25) * a * smoothstep(1., 0., d) * .5 * uK, 1.); }' });
  const snow = new T.Points(sg, snowM); snow.frustumCulled = false; snow.renderOrder = 5; g.add(snow);
  return { g, dome, rays, rayM, snow, snowM, tick() { dome.position.copy(cam.position); rays.position.set(cam.position.x * .8, 0, cam.position.z - 6); snowM.uniforms.uH.value = VH * dpr; } };
})();

/* ---------- 氣泡 ---------- */
const Bub = (() => {
  const N = 150, m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: SU, vertexShader: 'varying vec3 n, v; varying vec3 w; void main() { vec4 p = modelMatrix * instanceMatrix * vec4(position, 1.); w = p.xyz; vec4 e = viewMatrix * p; n = normalize(mat3(viewMatrix) * normal); v = normalize(-e.xyz); gl_Position = projectionMatrix * e; }',
    fragmentShader: 'varying vec3 n, v, w; uniform vec3 uTop, uGlow; void main() { vec3 N = normalize(n + 1e-5), V = normalize(v); float f = clamp(1. - abs(dot(N, V)), 0., 1.); float h = pow(clamp(dot(reflect(-normalize(vec3(-.4, .8, .5)), N), V), 0., 1.), 30.); float h2 = pow(clamp(dot(reflect(-normalize(vec3(.4, -.7, .4)), N), V), 0., 1.), 12.); gl_FragColor = vec4(uTop * (.35 + f) + uGlow * h * 2. + uTop * h2 * .5, clamp(.1 + pow(f, 2.2) * .85 + h + h2 * .35, 0., 1.)); }' });
  const im = new T.InstancedMesh(new T.SphereGeometry(1, 14, 10), m, N); im.frustumCulled = false; im.renderOrder = 6; sceneRun.add(im); const b = [...Array(N)].map(() => ({ l: 0, x: 0, y: 0, z: 0, s: 0, v: 1, p: 0 })); let i = 0; const M = new T.Matrix4(), Q = new T.Quaternion(), V1 = new T.Vector3(), V2 = new T.Vector3();
  return { im, add(x, y, z, n = 6, s = .16, sp = .5, l = 2.6) { for (let k = 0; k < n; k++) { const q = b[i = (i + 1) % N]; q.x = x + rnd(-sp, sp); q.y = y + rnd(-sp, sp); q.z = z + rnd(-sp, sp); q.s = s * rnd(.4, 1.5); q.v = rnd(1.6, 3.6); q.l = q.m = l * rnd(.6, 1.3); q.p = rnd(9); } }, clear() { b.forEach(q => q.l = 0); },
    tick(dt, flow = 0) { for (let k = 0; k < N; k++) { const q = b[k]; if (q.l > 0) { q.l -= dt; q.y += q.v * dt; q.x += Math.sin(q.l * 6 + q.p) * dt * .7; q.z += flow * dt; } const s = q.l > 0 ? q.s * Math.min(1, (q.m - q.l) * 6, q.l * 5) : 0; V1.set(q.x, q.y, q.z); V2.set(s * (1 + .12 * Math.sin(q.l * 11 + q.p)), s * (1 - .12 * Math.sin(q.l * 11 + q.p)), s); M.compose(V1, Q, V2); im.setMatrixAt(k, M); } im.instanceMatrix.needsUpdate = true; } };
})();

/* ---------- 後期：泛光、色調、暗角 ---------- */
const Post = window.Post = (() => {
  const mk = (w, h, s = 0) => new T.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), { type: T.HalfFloatType, samples: s, depthBuffer: s > 0 }); let A = mk(4, 4, 4), b1 = mk(4, 4), b2 = mk(4, 4), c1 = mk(4, 4), c2 = mk(4, 4);
  const U1 = { t: { value: null }, d: { value: new T.Vector2() } }, br = new T.ShaderMaterial({ uniforms: U1, depthTest: false, vertexShader: FV, fragmentShader: 'varying vec2 q; uniform sampler2D t; uniform vec2 d; void main() { vec3 c = min(vec3(6.), .25 * (texture2D(t, q + d).rgb + texture2D(t, q - d).rgb + texture2D(t, q + vec2(d.x, -d.y)).rgb + texture2D(t, q + vec2(-d.x, d.y)).rgb)); if (!(c.r + c.g + c.b < 99.)) c = vec3(0.); float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(.75, 1.5, l), 1.); }' });
  const bl = new T.ShaderMaterial({ uniforms: U1, depthTest: false, vertexShader: FV, fragmentShader: 'varying vec2 q; uniform sampler2D t; uniform vec2 d; void main() { vec3 c = texture2D(t, q).rgb * .227; c += (texture2D(t, q + d * 1.385).rgb + texture2D(t, q - d * 1.385).rgb) * .316; c += (texture2D(t, q + d * 3.231).rgb + texture2D(t, q - d * 3.231).rgb) * .0703; gl_FragColor = vec4(c, 1.); }' });
  const U2 = { t: { value: null }, b: { value: null }, c: { value: null }, uF: { value: new T.Vector4(1, 1, 1, 0) }, uV: { value: .5 }, uSat: { value: 1.26 }, uDk: { value: 1 } }, fin = new T.ShaderMaterial({ uniforms: U2, depthTest: false, vertexShader: FV, fragmentShader: `varying vec2 q; uniform sampler2D t, b, c; uniform vec4 uF; uniform float uV, uSat, uDk;
    void main() { vec2 e = q - .5; float r = dot(e, e); vec2 k = e * r * .006; vec3 x = vec3(texture2D(t, q + k).r, texture2D(t, q).g, texture2D(t, q - k).b); x += texture2D(b, q).rgb * .5 + texture2D(c, q).rgb * .6; x *= uDk * 1.18; float l = dot(x, vec3(.25, .6, .15)); x = mix(vec3(l), x, uSat); x = x * (1. + x * .06) / (1. + x * .42); x *= 1. - uV * r * 1.1; x = mix(x, uF.rgb, uF.a); x = mix(x * 12.92, 1.055 * pow(max(x, 0.), vec3(1. / 2.4)) - .055, step(.0031308, x)); gl_FragColor = vec4(x, 1.); }` });
  return { U2, size() { const w = W * dpr, h = VH * dpr; A.setSize(w, h); b1.setSize(w / 4, h / 4); b2.setSize(w / 4, h / 4); c1.setSize(w / 12, h / 12); c2.setSize(w / 12, h / 12); }, msaa(n) { A.dispose(); A = mk(W * dpr, VH * dpr, n); if (!n) { A.depthBuffer = true; } },
    render() { blit(cauM, cauRT); renderer.setRenderTarget(A); renderer.render(sceneRun, cam); const go = (m, s, x, y, t) => { U1.t.value = s.texture; U1.d.value.set(x, y); blit(m, t); }; go(br, A, 1 / A.width, 1 / A.height, b1); for (let i = 0; i < 2; i++) { go(bl, b1, (i + 1) / b1.width, 0, b2); go(bl, b2, 0, (i + 1) / b1.height, b1); } go(bl, b1, 1 / b1.width, 1 / b1.height, c1); for (let i = 0; i < 2; i++) { go(bl, c1, (i + 1) / c1.width, 0, c2); go(bl, c2, 0, (i + 1) / c1.height, c1); } U2.t.value = A.texture; U2.b.value = b1.texture; U2.c.value = c1.texture; blit(fin, null); } };
})();

/* ---------- 海床和珊瑚：一段可以首尾相接的路 ---------- */
const CORAL = [['stag', .02], ['finger', .02], ['table', 0], ['brain', 0], ['sponge', .02], ['fan', .05], ['anem', .16]], HUES = [0xff7a6a, 0xffa23c, 0xb06ae8, 0xff6fae, 0x5ac8a0, 0xf4d24a, 0x6a8cf0, 0xe8506a, 0x8ad06a];
const landH = (x, z, L) => { const k = TAU / L, a = Math.abs(x), w = smooth(6.5, 17, a), n = Math.sin(z * k * 5 + x * .3) * .5 + Math.sin(z * k * 9 + 2 + x * .7) * .35 + Math.sin(z * k * 3 - x * .15) * .6; return -2.6 + w * (4.2 + n * 2.2 + (a - 17) * .16) + (1 - w) * (Math.sin(z * k * 13 + x) * .08 + Math.sin(x * .9 + z * k * 7) * .1); };
function reef(o = {}) {
  const L = o.L || 160, R0 = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(o.seed || 7), r = (a, b) => a + (b - a) * R0(), G = new T.Group(), sub = new T.Group(); const g = new T.PlaneGeometry(90, L, 70, 110); g.rotateX(-Math.PI / 2); const p = g.attributes.position, C = new Float32Array(p.count * 3), sand = lin(0xf2dfb4), rk = lin(0x8a6a72), rk2 = lin(0x5a7a6a), c = new T.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, landH(x, z, L)); const w = smooth(6, 12, Math.abs(x) + Math.sin(z * TAU / L * 11) * 1.5); c.copy(sand).lerp(c.clone().copy(rk).lerp(rk2, .5 + .5 * Math.sin(x + z * TAU / L * 8)), w); c.multiplyScalar(.9 + .2 * R0()); C.set([c.r, c.g, c.b], i * 3); } g.setAttribute('color', new T.BufferAttribute(C, 3)); g.computeVertexNormals();
  const gm = new T.Mesh(g, mat('ground', { shine: 4, spec: 0x111111 })); gm.frustumCulled = false; const M = new T.Matrix4(), Q = new T.Quaternion(), P1_ = new T.Vector3(), S1 = new T.Vector3(); const ims = [];
  const put_ = (name, m, n, place) => { const im = new T.InstancedMesh(GEO[name], m, n * 2); im.frustumCulled = false; let k = 0; for (let i = 0; i < n; i++) { const q = place(i); Q.setFromEuler(new T.Euler(r(-.15, .15), r(0, TAU), r(-.15, .15))); for (const d of [0, -L]) { P1_.set(q.x, q.y, q.z + d); S1.setScalar(q.s); if (q.sy) S1.y = q.sy; M.compose(P1_, Q, S1); im.setMatrixAt(k, M); im.setColorAt(k, q.c); k++; } } ims.push(im); sub.add(im); return im; };
  const col = z => { const h = lin(HUES[Math.floor(R0() * HUES.length)]).multiplyScalar(r(.85, 1.15)), w = o.white ? o.white(z) : 0; if (R0() < w) h.setRGB(.95, .97, .94); return h; };
  const dens = o.dens || 1; for (const i of [0, 1]) put_('rock' + i, mat('rock', { shine: 6, spec: 0x111111 }), Math.round(26 * dens), () => { const s = R0() < .5 ? -1 : 1, x = s * r(8, 30), z = r(-L / 2, L / 2); return { x, z, y: landH(x, z, L) - .2, s: r(.8, 3.2), c: lin(0xffffff).multiplyScalar(r(.75, 1.05)) }; });
  CORAL.forEach(([n, sw]) => put_(n, sw ? mat('cor' + sw, { sway: sw }) : mat('cor', {}), Math.round((n === 'stag' || n === 'finger' ? 56 : n === 'anem' ? 14 : 34) * dens), () => { const s = R0() < .5 ? -1 : 1, near = R0(), x = s * (near < .62 ? r(5.6, 13) : r(12, 26)), z = r(-L / 2, L / 2); return { x, z, y: landH(x, z, L) - .06, s: (n === 'fan' ? 1.5 : n === 'table' ? 1.25 : 1) * r(.7, 1.9), c: n === 'anem' ? lin(0xffffff) : col(z) }; }));
  const g2 = gm.clone(); g2.position.z = -L; sub.add(gm, g2); G.add(sub); G.L = L; G.scroll = s => { sub.position.z = (s % L); SU.uScr.value = s; }; G.scroll(0); return G;
}
/* 一群魚：跟着看不見的圓圈轉，受驚時散開 */
function school(name, n, o = {}) {
  const m = sea({ swim: [.09, 2.2, o.wag || 9, 1], shine: 70, spec: 0x8899aa }), im = new T.InstancedMesh(GEO[name], m, n); im.frustumCulled = false; const F = [...Array(n)].map((_, i) => ({ a: rnd(TAU), r: rnd(.6, 1.25), y: rnd(-1, 1), v: rnd(.8, 1.2), s: rnd(.75, 1.2) })), M = new T.Matrix4(), A = new T.Vector3(), B_ = new T.Vector3(), UP = new T.Vector3(0, 1, 0), S = new T.Vector3(), q = new T.Quaternion(), c = new T.Color(); F.forEach((f, i) => { c.set(o.cols ? pick(o.cols) : 0xffffff).multiplyScalar(rnd(.85, 1.1)); im.setColorAt(i, c); });
  im.c = new T.Vector3(...(o.at || [0, 2, -20])); im.R = o.R || [7, 2.2, 7]; im.sp = o.sp || .5; im.sz = o.size || .3; im.fear = 0; let t = 0;
  const pos = (f, a, v) => { const k = f.r * (1 + im.fear * 1.6) * (1 + .12 * Math.sin(a * 3 + f.y * 4)); return v.set(im.c.x + Math.cos(a) * im.R[0] * k, im.c.y + (f.y + .25 * Math.sin(a * 2 + f.r * 9)) * im.R[1] * (1 + im.fear), im.c.z + Math.sin(a) * im.R[2] * k); };
  im.tick = dt => { t += dt; im.fear = damp(im.fear, 0, .8, dt); for (let i = 0; i < n; i++) { const f = F[i]; f.a += dt * im.sp * f.v * (1 + im.fear * 2); pos(f, f.a, A); pos(f, f.a + .05 * Math.sign(im.sp), B_); M.lookAt(B_, A, UP); q.setFromRotationMatrix(M); S.setScalar(im.sz * f.s); M.compose(A, q, S); im.setMatrixAt(i, M); } im.instanceMatrix.needsUpdate = true; }; im.tick(0); return im;
}

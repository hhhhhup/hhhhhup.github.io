/* game.js：飛行手感、鏡頭、劇情流程、聲音。 */
const $ = i => document.getElementById(i);
const R3 = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' });
R3.shadowMap.enabled = true; R3.shadowMap.type = THREE.PCFSoftShadowMap; R3.toneMapping = THREE.ACESFilmicToneMapping; R3.toneMappingExposure = 1.02;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1, .12, 6000);
let W = null, view3 = scene; // view3：目前畫的場景
function mount(sc) { view3 = sc; sc.add(H.g, Cock.g, streak.m, spray.m); }
function ensureW() { if (!W) W = new World(scene); }
let dpr = Math.min(devicePixelRatio || 1, 1.75);
function size() { R3.setPixelRatio(dpr); R3.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
addEventListener('resize', size); size();

/* 帆布：布紋、縫線、補丁 */
function sailTex() { const t = cvTex(512, (x, s) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, s, s); for (let i = 0; i < 9000; i++) { const v = 215 + Math.random() * 40; x.fillStyle = `rgba(${v},${v - 6},${v - 16},.35)`; const a = Math.random() * s, b = Math.random() * s; Math.random() < .5 ? x.fillRect(a, b, 14, 1.3) : x.fillRect(a, b, 1.3, 14); } x.setLineDash([11, 8]); x.lineWidth = 3; x.strokeStyle = 'rgba(96,58,38,.75)'; for (let i = 1; i < 6; i++) { x.beginPath(); x.moveTo(i * s / 5 - 8, 0); x.lineTo(i * s / 5 - 8, s); x.stroke(); } x.beginPath(); x.moveTo(0, s * .12); x.lineTo(s, s * .12); x.stroke(); for (const [a, b, w, h, c, r] of [[130, 190, 92, 76, '#ffd27a', .15], [330, 300, 104, 84, '#9fd6cf', -.2], [215, 385, 62, 58, '#ffb59c', .3]]) { x.save(); x.translate(a, b); x.rotate(r); x.fillStyle = c; x.fillRect(-w / 2, -h / 2, w, h); x.setLineDash([8, 6]); x.strokeRect(-w / 2 + 6, -h / 2 + 6, w - 12, h - 12); x.restore(); } }); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
/* ---------- 小滿 ---------- */
const H = (() => {
  const g = new THREE.Group(), L = c => new THREE.MeshLambertMaterial({ color: c }), add = (geo, mat, x, y, z, p = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; p.add(m); return m; };
  const suit = L('#f0a63c'), cream = L('#fff0d2'), skin = L('#f3c39c'), hair = L('#1f6f78'), boot = L('#6d3f2c'), cop = L('#c9753a'), glass = new THREE.MeshLambertMaterial({ color: '#8fe0ea', emissive: '#2b6d78' });
  // 身體向前（-Z）俯臥
  add(new THREE.CapsuleGeometry(.19, .42, 6, 14).rotateX(Math.PI / 2), suit, 0, 0, .1); add(new THREE.CylinderGeometry(.2, .2, .07, 14).rotateX(Math.PI / 2), cream, 0, 0, .3);
  const bag = add(new THREE.BoxGeometry(.34, .17, .36), L('#8e4a34'), 0, .23, .1); add(new THREE.BoxGeometry(.36, .05, .2), L('#a85c40'), 0, .32, .03); add(new THREE.BoxGeometry(.13, .02, .09), cream, .03, .345, .06);
  const head = new THREE.Group(); head.position.set(0, .1, -.42); g.add(head);
  add(new THREE.SphereGeometry(.185, 20, 16), skin, 0, .03, -.03, head); add(new THREE.SphereGeometry(.215, 20, 14, 0, 6.2832, 0, 1.75), hair, 0, .055, .015, head).rotation.x = .55;
  const tufts = []; for (let i = 0; i < 7; i++) { const t = add(new THREE.ConeGeometry(.055, .24, 6).translate(0, .12, 0), hair, (i - 3) * .055, .07 + .05 * Math.cos((i - 3) * .5), .17, head); t.rotation.x = 1.35; t.rotation.z = -(i - 3) * .14; tufts.push(t); }
  add(new THREE.TorusGeometry(.2, .022, 8, 24), boot, 0, .09, -.02, head).rotation.x = 1.25; for (const s of [-1, 1]) { const q = add(new THREE.CylinderGeometry(.066, .066, .05, 14), cop, s * .08, .19, -.13, head); q.rotation.x = -.7; const w = add(new THREE.CylinderGeometry(.05, .05, .055, 14), glass, s * .08, .194, -.134, head); w.rotation.x = -.7; }
  const legs = [-1, 1].map(s => { const l = new THREE.Group(); l.position.set(s * .105, -.02, .34); g.add(l); add(new THREE.CapsuleGeometry(.082, .52, 4, 10).rotateX(Math.PI / 2), suit, 0, 0, .3, l); add(new THREE.CapsuleGeometry(.085, .1, 4, 10).rotateX(Math.PI / 2), boot, 0, 0, .62, l); add(new THREE.CapsuleGeometry(.068, .13, 4, 10).rotateX(.35), boot, 0, -.09, .73, l); return l; });
  const arms = [-1, 1].map(s => { const a = new THREE.Group(); a.position.set(s * .17, .03, -.2); g.add(a); add(new THREE.CapsuleGeometry(.06, .6, 4, 10).rotateZ(Math.PI / 2), suit, s * .36, 0, 0, a); add(new THREE.SphereGeometry(.075, 10, 8), skin, s * .76, 0, 0, a); return a; });
  // 帆翼：手腕到腳踝的布
  const nu = 21, nv = 13, wm = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: '#ff8a5a', emissiveIntensity: .1, map: sailTex() });
  const wings = [-1, 1].map(s => { const ge = new THREE.PlaneGeometry(1, 1, nu - 1, nv - 1), c = [], q = new THREE.Color(); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { q.set(i >= nu - 1 ? '#2f8b8a' : Math.floor(i / 4) % 2 ? '#e8623f' : '#fff0d2'); if (j === nv - 1) q.set('#2f8b8a'); c.push(q.r, q.g, q.b); } ge.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); const m = new THREE.Mesh(ge, wm); m.castShadow = true; m.frustumCulled = false; g.add(m); return m; });
  // 圍巾
  const sc = new THREE.Mesh(new THREE.PlaneGeometry(.16, 1.3, 1, 12), new THREE.MeshLambertMaterial({ color: '#e4573b', side: THREE.DoubleSide })); sc.frustumCulled = false; g.add(sc);
  add(new THREE.TorusGeometry(.13, .05, 8, 16), L('#f7d75e'), 0, .05, -.27);
  scene.add(g);
  const tip = new V3(), e = new THREE.Euler(), old = []; g.traverse(o => { if (o.isMesh && !wings.includes(o) && o !== sc) old.push(o); });
  return {
    g, head, bag,
    look(a) { head.rotation.z = a; },
    skin() { // 換成 Blender 造的模型
      if (!old.length) return; old.forEach(o => o.visible = false); tufts.length = 0; head.rotation.order = 'ZXY'; const put = (k, p, x = 0, y = 0, z = 0) => { const m = mdl(k, x, y, z, Math.PI); p.add(m); return m; };
      put('x_head', head, 0, .03, -.03); put('x_body', g); legs.forEach(l => { put('x_leg', l); }); arms.forEach((a, k) => { const m = put('x_arm', a); if (k) m.rotation.y = 0; }); old.length = 0;
    },
    pose(t, l, r, spread, spd, stand) {
      const fl = .012 + spd * .0007;
      [l, r].forEach((h, k) => {
        const s = k ? 1 : -1, el = clamp(h, -1, 1) * 1.15, back = (1 - spread) * 1.15 * (1 - stand); // 收翼時手向後貼身
        e.set(0, -s * back - s * .06, s * el * (1 - back * .5), 'YZX'); arms[k].quaternion.setFromEuler(e); arms[k].position.y = .03;
        const A = arms[k].position; tip.set(s * .8, 0, 0).applyQuaternion(arms[k].quaternion).add(A);
        const p = wings[k].geometry.attributes.position, hip = [s * .12, 0, .38], ank = [s * .16, -.02, 1.02];
        for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
          const u = i / (nu - 1), v = j / (nv - 1), ax = lerp(s * .15, tip.x, u), ay = lerp(.03, tip.y, u), az = lerp(-.18, tip.z, u);
          const bu = u * .9, bx = lerp(s * .12, lerp(ank[0], tip.x, .5), bu), by = lerp(0, lerp(ank[1], tip.y, .42), bu), bz = lerp(.62, lerp(ank[2], tip.z, .28), u) - Math.sin(u * 3.14) * .1;
          const belly = Math.sin(v * 3.14) * Math.sin(u * 3.14) * .11 * spread, w = Math.sin(t * (17 + spd * .16) - v * 5 + u * 7 + k * 2) * fl * v * (1 + u * 1.4);
          p.setXYZ(j * nu + i, lerp(ax, bx, v), lerp(ay, by, v) + belly + w * 1.7, lerp(az, bz, v));
        }
        p.needsUpdate = true; wings[k].geometry.computeVertexNormals();
        legs[k].rotation.x = Math.sin(t * 2 + k) * .03 * (1 - stand); legs[k].rotation.y = s * .2 * (1 - stand); legs[k].rotation.x -= .06 * (1 - stand);
      });
      const q = sc.geometry.attributes.position; for (let j = 0; j < 13; j++) for (let i = 0; i < 2; i++) { const v = j / 12, a = t * (9 + spd * .12) - v * 7; q.setXYZ(j * 2 + i, (i - .5) * .16 * (1 - v * .3) + Math.sin(a) * .1 * v - .05, .14 + v * (.34 - stand * .1) + Math.cos(a * .8) * .1 * v, -.24 + v * 1.15 * lerp(1, .5, stand)); } q.needsUpdate = true; sc.geometry.computeVertexNormals();
      tufts.forEach((f, i) => f.rotation.x = 1.35 + Math.sin(t * 21 + i) * .012 * Math.min(spd, 40) * .3);
    }
  };
})();
/* 唔準：銅製風向雞 */
const Cock = (() => {
  const g = new THREE.Group(), s = new THREE.Shape(); s.moveTo(-.2, .02); /* 尾 */ s.quadraticCurveTo(-.62, .1, -.66, .5); s.quadraticCurveTo(-.56, .4, -.5, .44); s.quadraticCurveTo(-.5, .62, -.4, .7); s.quadraticCurveTo(-.36, .56, -.3, .54); s.quadraticCurveTo(-.24, .62, -.16, .62); s.quadraticCurveTo(-.2, .36, -.02, .3); /* 頸、冠、喙 */ s.quadraticCurveTo(.1, .34, .13, .52); s.lineTo(.1, .66); s.lineTo(.18, .61); s.lineTo(.21, .72); s.lineTo(.27, .61); s.lineTo(.34, .67); s.lineTo(.35, .55); s.lineTo(.5, .47); s.lineTo(.36, .43); s.lineTo(.37, .32); s.lineTo(.31, .38); s.quadraticCurveTo(.36, .02, .1, -.1); s.quadraticCurveTo(-.08, -.16, -.2, .02); /* s.bezierCurveTo(-.5, .4, -.3, .52, -.2, .42); s.bezierCurveTo(-.24, .3, -.1, .16, .06, .2); s.bezierCurveTo(.14, .26, .12, .42, .2, .46); s.lineTo(.22, .55); s.lineTo(.27, .48); s.lineTo(.31, .54); s.lineTo(.34, .45); s.lineTo(.44, .37); s.lineTo(.33, .34); s.bezierCurveTo(.36, .05, .16, -.1, 0, -.1); */
  const m = new THREE.MeshStandardMaterial({ color: '#d98a45', metalness: 0, roughness: .45, emissive: '#7a3c14', emissiveIntensity: .55 }), b = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .06, bevelSize: .015, bevelThickness: .015, bevelSegments: 1 }).translate(0, 0, -.03), m); g.add(b);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .3), m); pole.position.y = -.22; g.add(pole); const ar = new THREE.Group(); ar.position.y = -.3; const bar = new THREE.Mesh(new THREE.BoxGeometry(.8, .035, .035), m), tp = new THREE.Mesh(new THREE.ConeGeometry(.08, .18, 4).rotateZ(-Math.PI / 2), m); tp.position.x = .46; ar.add(bar, tp); g.add(ar);
  for (const z of [-.05, .05]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.035, 8, 8), new THREE.MeshBasicMaterial({ color: '#1b2430' })); e.position.set(.27, .51, z); g.add(e); }
  g.traverse(o => o.castShadow = true); g.scale.setScalar(.72); scene.add(g); const C = { g, b, ar, skin() { if (C.ok) return; C.ok = 1; g.traverse(o => { if (o.isMesh) o.visible = false; }); const m = mdl('cock', 0, .1, 0, Math.PI / 2, 1.25); g.add(m); C.ar = mdl('cock_ar', 0, -.5, 0, 0, 1.1); g.add(C.ar); } }; return C;
})();

/* ---------- 風信 ---------- */
const Letters = [];
{
  const geo = new THREE.BoxGeometry(2, 1.3, .12), tex = cvTex(128, (x, s) => { x.fillStyle = '#fff8e6'; x.fillRect(0, 0, s, s); x.strokeStyle = '#d9b98a'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, 0); x.lineTo(64, 74); x.lineTo(128, 0); x.stroke(); x.fillStyle = '#e4573b'; x.beginPath(); x.arc(64, 72, 17, 0, 7); x.fill(); });
  tex.colorSpace = THREE.SRGBColorSpace; const mat = new THREE.MeshBasicMaterial({ map: tex }), halo = new THREE.SpriteMaterial({ map: blob(), color: '#ffd98a', opacity: .5, transparent: true, depthWrite: false });
  const put = (x, y, z) => { const m = new THREE.Mesh(geo, mat), h = new THREE.Sprite(halo); h.scale.setScalar(5); m.add(h); m.position.set(x, y, z); scene.add(m); Letters.push({ m, base: m.position.clone(), got: 0 }); return m; };
  for (let z = -270; z > -1040; z -= 62) put(cx(z) + 9 * Math.sin(z / 60), Math.max(4, gy(z) + 1), z);
  for (let z = CAN0 - 60; z > CAN1 + 20; z -= 58) put(cx(z) + 6 * Math.sin(z / 40), gy(z) + 5 * Math.sin(z / 70), z);
  for (let i = 0; i < 9; i++) { const a = Math.PI + .7 + i * 1.5; put(cx(THZ) + 38 + Math.cos(a) * 38, 78 + i * 34, THZ + Math.sin(a) * 38); }
  for (let z = -2260; z > -2860; z -= 85) put(cx(z) + 8 * Math.sin(z / 50), gy(z) + 5 * Math.sin(z / 60), z);
  for (let z = -3420; z > -4080; z -= 66) put(cx(z) + 7 * Math.sin(z / 45), gy(z) + 3, z);
}
const Big = new THREE.Group(); { const m = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.7, .15), Letters[0].m.material), h = new THREE.Sprite(new THREE.SpriteMaterial({ map: blob(), color: '#ffb04a', opacity: .9, transparent: true, depthWrite: false })); h.scale.setScalar(12); Big.add(m, h); Big.visible = false; scene.add(Big); }

/* ---------- 風的線條、浪花 ---------- */
const NS = 150, streak = { p: Array.from({ length: NS }, () => new V3(rr(-14, 14), rr(-9, 9), rr(-40, 6))), g: new THREE.BufferGeometry() };
streak.g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NS * 6), 3)); streak.m = new THREE.LineSegments(streak.g, new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })); streak.m.frustumCulled = false; scene.add(streak.m);
const NP = 260, spray = { i: 0, q: Array.from({ length: NP }, () => ({ p: new V3(0, -99, 0), v: new V3(), l: 0 })), g: new THREE.BufferGeometry() };
spray.g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NP * 3).fill(-99), 3)); spray.m = new THREE.Points(spray.g, new THREE.PointsMaterial({ map: blob(), size: 1.1, color: '#ffffff', transparent: true, opacity: .75, depthWrite: false })); spray.m.frustumCulled = false; scene.add(spray.m);
function emit(p, v) { const q = spray.q[spray.i = (spray.i + 1) % NP]; q.p.copy(p); q.v.copy(v); q.l = 1; }

/* ---------- 聲音 ---------- */
const Snd = {
  c: null,
  init() {
    if (this.c) { this.c.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.c = new C(), out = this.out = c.createGain(); out.gain.value = .8; out.connect(c.destination);
    const b = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const mk = (type, f, q) => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = c.createGain(); g.gain.value = 0; const pan = c.createStereoPanner(); s.connect(fl).connect(g).connect(pan).connect(out); s.start(); return { fl, g, pan }; };
    this.w = mk('bandpass', 400, .7); this.r = mk('lowpass', 110, .5); this.h = mk('bandpass', 2600, 3); this.nb = b;
    const dl = c.createDelay(1); dl.delayTime.value = .42; const fb = c.createGain(); fb.gain.value = .42; dl.connect(fb).connect(dl); this.mus = c.createGain(); this.mus.gain.value = .5; this.mus.connect(out); this.mus.connect(dl); dl.connect(out); this.next = c.currentTime + .3; this.n = 0;
  },
  wind(s, bank, buf, t) { if (!this.c) return; const n = this.c.currentTime, k = clamp(s / 85, 0, 1.1), set = (p, v) => p.setTargetAtTime(v, n, .12); set(this.w.fl.frequency, 220 + k * 1500); set(this.w.g.gain, .04 + k ** 1.7 * .75); set(this.w.pan.pan, clamp(-bank * .6, -1, 1)); set(this.r.g.gain, (k ** 2.5) * 1.5 + buf); set(this.h.g.gain, k ** 3 * .16); },
  tone(f, dur, v, type = 'triangle', at = 0) { if (!this.c) return; const n = this.c.currentTime + at, o = this.c.createOscillator(), g = this.c.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(v, n + Math.min(.02, dur * .2)); g.gain.exponentialRampToValueAtTime(.0005, n + dur); o.connect(g).connect(this.mus); o.start(n); o.stop(n + dur + .05); },
  pad(f, dur, v) { if (!this.c) return; const n = this.c.currentTime; for (const d of [-4, 4]) { const o = this.c.createOscillator(), g = this.c.createGain(); o.type = 'sine'; o.frequency.value = f; o.detune.value = d; g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(v, n + dur * .4); g.gain.linearRampToValueAtTime(0, n + dur); o.connect(g).connect(this.mus); o.start(n); o.stop(n + dur); } },
  whoosh(v = .5, f0 = 300, f1 = 2200, d = .7) { if (!this.c) return; const c = this.c, n = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nb; f.type = 'bandpass'; f.Q.value = 1; f.frequency.setValueAtTime(f0, n); f.frequency.exponentialRampToValueAtTime(f1, n + d * .5); f.frequency.exponentialRampToValueAtTime(f0, n + d); g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(v, n + d * .3); g.gain.linearRampToValueAtTime(0, n + d); s.connect(f).connect(g).connect(this.out); s.start(n, Math.random() * 2, d); },
  // 隨機五聲音階，跟着高度變化，每次都不同
  music(mode) { if (!this.c || this.c.currentTime < this.next) return; if (mode === 'fado') { this.fado(); return; } const PT = [0, 2, 4, 7, 9, 12, 14, 16], root = [0, -3, 5, -5][Math.floor(this.n / 8) % 4], b = 220 * 2 ** (root / 12), st = mode === 'calm' ? .62 : mode === 'fast' ? .19 : .33; if (this.n % 8 === 0) { this.pad(b / 2, st * 9, .16); this.pad(b * .75, st * 9, .08); this.pad(b, st * 9, .06); } if (mode === 'fast' ? this.n % 2 === 0 : Math.random() < .62) this.tone(b * 2 ** (PT[Math.floor(Math.random() * 8)] / 12) * (mode === 'calm' ? 2 : 1), mode === 'calm' ? 2.2 : .9, mode === 'fast' ? .1 : .13); this.n++; this.next = this.c.currentTime + st; },
  crunch() { for (let i = 0; i < 3; i++) setTimeout(() => this.whoosh(.22, 1800, 3600, .06), i * 90); this.chime(4); },
  flutter() { for (let i = 0; i < 14; i++) setTimeout(() => this.whoosh(.16, 500 + Math.random() * 500, 1700, .09), i * 55 + Math.random() * 40); },
  bell(d) { for (const [f, v, t] of [[1, .2, 5], [2.01, .1, 3.4], [2.42, .08, 2.6], [3.01, .05, 2], [4.2, .03, 1.2]]) { this.tone(174 * f, t, v, 'sine', d); this.tone(174 * f * 1.003, t, v * .6, 'sine', d + .9); } },
  ding() { for (const d of [0, .24]) { this.tone(1568, .9, .1, 'sine', d); this.tone(3140, .5, .04, 'sine', d); } },
  /* 法朵風格的小調撥弦：自己寫的和弦與隨機旋律，不是現成歌曲 */
  fado() { const n = this.n % 48, ch = [[0, 3, 7], [0, 3, 7], [5, 8, 12], [0, 3, 7], [7, 11, 14], [7, 10, 14], [0, 3, 7], [7, 11, 14]][Math.floor(n / 6)], b = 220, h = k => b * 2 ** (k / 12), st = .25; if (n % 6 === 0) { this.tone(h(ch[0] - 12), 1.3, .17); this.pad(h(ch[0] - 12), 1.7, .05); } else this.tone(h(ch[[0, 1, 2, 1, 2, 1][n % 6]]), .6, .07); if (n % 3 === 0 && Math.random() < .8) { const q = [0, 2, 3, 5, 7, 8, 11, 12], a = ch[Math.floor(Math.random() * 3)] + 12, k = Math.random() < .5 ? a : q[Math.floor(Math.random() * 8)] + 12; for (let i = 0; i < (Math.random() < .35 ? 4 : 1); i++) { this.tone(h(k), .7, .09, 'triangle', i * .07); this.tone(h(k + 12), .4, .035, 'sine', i * .07); } } this.n++; this.next = this.c.currentTime + st; },
  chime(n) { const s = [0, 2, 4, 7, 9][n % 5] + 12 * Math.min(1, Math.floor(n % 10 / 5)); this.tone(660 * 2 ** (s / 12), .8, .22, 'sine'); this.tone(1320 * 2 ** (s / 12), .5, .08, 'sine', .06); }
};
/* ---------- 流程 ---------- */
const S = { ph: 'cover', t: 0, pt: 0, pos: new V3(0, 132.55, -15), yaw: 0, pitch: 0, roll: 0, spd: 0, vy: 0, q: new THREE.Quaternion(), camQ: new THREE.Quaternion(), camP: new V3(), n: 0, max: 0, alt: 0, skim: 0, cl: 0, tod: 0, stand: 1, fp: false, shake: 0, white: 0, wind: 0, hold: 0, dist: 4.6, th: 0, said: {}, pull: 0, dv: 0, stage: 'lis', mail: 0 };
let paused = false, sayT = 0;
function say(id, txt, voice, cock, sec = 5) { if (S.said[id]) return; S.said[id] = 1; $('say').textContent = txt; $('say').style.opacity = 1; sayT = Math.max(sec, Voice.say(cock ? 'cock' : 'man', voice || txt)); }
let cueK = ''; function cue(k, txt) { cueK = k; $('cue').style.opacity = k ? 1 : 0; if (k) $('cueT').textContent = txt; }
function go(ph) { S.ph = ph; S.pt = 0; }
function reset() {
  Object.assign(S, { t: 0, yaw: 0, pitch: 0, roll: 0, spd: 0, vy: 0, n: 0, max: 0, alt: 0, skim: 0, cl: 0, tod: 0, stand: 1, shake: 0, white: 0, wind: 0, hold: 0, dist: 4.6, th: 0, said: {}, pull: 0, dv: 0 }); S.pos.set(0, 132.55, -15); S.camQ.identity(); S.camP.set(0, 133.4, -10);
  $('cover').hidden = true; $('end').hidden = $('rep').hidden = $('quiz').hidden = $('card').hidden = true; $('place').style.opacity = $('clue').style.opacity = 0; $('say').textContent = ''; $('keys').hidden = P.cam; $('mini').hidden = !P.cam; P.jump = false; P.flap = 0; cue('');
  if (S.stage === 'lis') { LS = AC.sc; LW = AC.w; mount(LS); $('hud').hidden = $('tool').hidden = true; AC.reset(); return; } ensureW(); mount(scene);
  for (const l of Letters) { l.got = 0; l.m.visible = true; l.m.position.copy(l.base); l.m.scale.setScalar(1); } Big.visible = false; for (const l of W.lines) l.done = false; $('end').hidden = true; $('cover').hidden = true; $('hud').hidden = $('tool').hidden = false; $('keys').hidden = P.cam; $('mini').hidden = !P.cam; P.jump = false; P.flap = 0; go('ready');
}

const tmp = new V3(), tq = new THREE.Quaternion(), te = new THREE.Euler(), X = new V3();
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
function fly(dt, o = {}) { // 真正的滑翔：俯衝換速度、爬升耗速度、傾側才會轉彎
  const p = S.pos, cr = o.cruise || 32, tgt = o.target || tmp.set(cx(p.z - 60), 0, p.z - 60);
  const want = Math.atan2(-(tgt.x - p.x), -(tgt.z - p.z)), ey = wrap(want - S.yaw), off = o.target ? 0 : Math.abs(p.x - cx(p.z)), far = sst(o.lim ? o.lim * .5 : 25, o.lim || 80, off);
  const b = P.bank, as = lerp(o.as ?? .75, .22, sst(.1, .5, Math.abs(b))) + far * 1.1; // 沒有動作時有順風帶路
  const rt = clamp(b * .95 * (1 - far * .55) + clamp(-ey * 2.6, -.95, .95) * Math.min(1, as), -1.15, 1.15);
  S.roll += (rt - S.roll) * (1 - Math.exp(-dt * 3.4)); S.yaw = wrap(S.yaw - 9.8 * Math.tan(S.roll * .95) / Math.max(S.spd, 16) * 1.55 * dt);
  if (!o.target) S.yaw = clamp(S.yaw, -1.15, 1.15);
  const g = o.gy ?? gy(p.z - 45), va = clamp(Math.atan2(g - p.y, 75), -.55, .5); let pt = va * (P.lift > .15 || P.tuck ? .35 : .85) + P.lift * .5 - (P.tuck ? .55 : 0) + (o.up || 0);
  if (p.y < 5 && pt < 0) pt *= clamp((p.y - 1.6) / 3.4, 0, 1); if (p.y > g + 45 && o.gy === undefined) pt = Math.min(pt, -.15);
  S.pitch += (pt - S.pitch) * (1 - Math.exp(-dt * 2.6));
  S.spd += (-13 * Math.sin(S.pitch) - (S.spd - cr) * .22) * dt; S.spd = clamp(S.spd, 17, 95);
  if (P.flap) { S.vy += 5.5 * P.flap; S.spd += 4 * P.flap; Snd.whoosh(.35, 180, 700, .45); S.flapK = 1; P.flap = 0; }
  S.vy *= Math.exp(-dt * 1.7); move(dt);
}
function move(dt) {
  const p = S.pos, c = Math.cos(S.pitch); p.x += -Math.sin(S.yaw) * c * S.spd * dt; p.z += -Math.cos(S.yaw) * c * S.spd * dt; p.y += (Math.sin(S.pitch) * S.spd + S.vy) * dt;
  if (p.y < 1.7) { p.y += (1.7 - p.y) * Math.min(1, dt * 9); if (S.pitch < 0) S.pitch *= Math.exp(-dt * 6); }
  if (S.stage === 'lis') return;
  if (p.z < CAN0 + 30 && p.z > CAN1 - 30) { // 峽谷：碰到牆會彈開，不會失敗
    const hw = canHW(p.z) + (p.y > 62 ? 21 : p.y > 38 ? 11 : p.y > 17 ? 1 : 0) - 2.6, d = p.x - cx(p.z); if (Math.abs(d) > hw) { p.x = cx(p.z) + Math.sign(d) * hw; if (!(S.bump > 0)) { S.bump = .6; S.shake = .5; Snd.whoosh(.5, 90, 240, .3); } S.yaw += Math.sign(d) * .9 * dt; S.roll -= Math.sign(d) * 1.6 * dt; }
  } else if (S.ph !== 'fall') for (const i of W.islands) { if (p.y > i.H + 4) continue; const dx = p.x - i.x, dz = p.z - i.z, d = Math.hypot(dx, dz), r = i.R * 1.2 + 3; if (d < r && d > 1) { p.x += dx / d * (r - d) * Math.min(1, dt * 6); } }
  S.bump = Math.max(0, (S.bump || 0) - dt);
}
const ARM_OK = () => P.spread > .62 && Math.abs(P.l) < .5 && Math.abs(P.r) < .5;

function step(dt) {
  if (S.stage === 'lis') { if (AC.ready) AC.step(dt); return; }
  S.t += dt; S.pt += dt; const p = S.pos; S.shake *= Math.exp(-dt * 2.5); S.flapK = Math.max(0, (S.flapK || 0) - dt * 2.5); S.white *= Math.exp(-dt * 1.6);
  let mode = 'fly', tod = S.tod;
  switch (S.ph) {
    case 'ready':
      say('a', '小滿：「外公留下的信，今天由我來送。」', '外公留低嘅信，今日由我嚟送。', 0, 4.5); if (S.pt > 4.4) say('b', '唔準：「放心跟着我！我指的方向，從來沒有對過。」', '放心跟住我！我指嘅方向，從來都冇啱過。', 1, 6);
      if (S.pt > 2) { cue('spread', '張開雙臂'); if (ARM_OK() && P.seen) S.hold += dt; if (S.hold > 1.6 && S.pt > 6.5) { P.jump = false; P.flap = 0; go('edge'); } } mode = 'calm'; break;
    case 'edge': cue('jump', '跳！'); mode = 'calm'; if ((P.jump || P.flap || S.pt > 9) && S.pt > .4) { P.jump = false; P.flap = 0; cue(''); go('fall'); S.spd = 7; Snd.whoosh(.8, 120, 900, 1.6); } break;
    case 'fall': { // 先失重，再俯衝，張開雙臂才接到風
      S.stand = Math.max(0, S.stand - dt * 1.7); S.pitch += ((S.pt < .35 ? .15 : -1.28) - S.pitch) * (1 - Math.exp(-dt * 3.2)); S.spd += 25 * dt; move(dt); S.shake = Math.max(S.shake, S.spd / 260);
      if (S.pt > 1.15) cue('spread', '張開雙臂！'); if ((S.pt > 1.5 && ARM_OK() && p.y < 84) || p.y < 58) { cue(''); go('sea'); S.pull = 1; Snd.whoosh(1, 200, 1400, 1.3); } break;
    }
    case 'sea':
      S.stand = 0; fly(dt, { up: S.pull * .75 }); S.pull = Math.max(0, S.pull - dt * .8);
      if (S.pt > 2.2) say('c', '唔準：「接到風了！向左向右傾，就會轉彎。」', '接到風喇！向左向右傾，就會轉彎。', 1); if (S.pt > 2.4) cue(S.pt < 9 ? 'bank' : '', '傾側轉彎');
      if (p.z < -520) say('d', '小滿：「貼着水面飛，海風會托着你。」', '貼住水面飛，海風會托住你。'); if (p.z < -940) say('e', '唔準：「前面是晾衣峽！小心別人的內褲！」', '前面係晾衫峽！小心人哋條底褲呀！', 1); if (p.z < CAN0) go('canyon'); break;
    case 'canyon': fly(dt, { lim: 30, cruise: 34 }); cue(S.pt < 5 ? 'bank' : S.pt > 9 && S.pt < 14 ? 'flap' : '', S.pt < 6 ? '跟着彎，傾側！' : '拍翼加速');
      for (const l of W.lines) if (!l.done && p.z < l.z) { l.done = true; const near = Math.abs(p.y - l.y); l.u.kick.value = clamp(1.25 - near / 14, .25, 1); Snd.whoosh(.55, 500, 1800, .35); if (near < 3.2) { S.cl++; S.shake = .25; if (S.cl === 1) say('f', '唔準：「那件是村長的！」', '嗰件係村長㗎！', 1, 3); } }
      if (p.z < CAN1) { cue(''); go('toTh'); } break;
    case 'toTh': fly(dt, { cruise: 32 }); say('g', '小滿：「看，蒲公英向上飄。那裏有熱氣流！」', '你睇，蒲公英向上飄。嗰度有熱氣流！'); if (p.z < THZ + 30) { go('thermal'); S.th = 0; } break;
    case 'thermal': { // 盤旋上升
      const c = X.set(cx(THZ) + 38, 0, THZ), a = Math.atan2(p.z - c.z, p.x - c.x) + .62, good = clamp(P.bank * 1.3 + P.lift * .5, 0, 1); S.th += dt;
      tmp.set(c.x + Math.cos(a) * 38, 0, c.z + Math.sin(a) * 38); const bk = P.bank; P.bank = clamp(bk, -.25, .35); fly(dt, { target: tmp, as: 1, gy: Math.min(p.y + 14 + good * 12, 486), cruise: 27 }); P.bank = bk;
      S.vy += (7 + good * 8 + Math.min(6, S.th * .5)) * dt * 1.25 * sst(505, 455, p.y); cue(p.y < 330 ? 'right' : '', '向右傾，盤旋上去'); tod = Math.min(1, .15 + sst(60, 430, p.y) * .85);
      if (p.y > 335 && p.y < 440) { S.white = Math.max(S.white, sst(335, 372, p.y) * .93 * sst(442, 415, p.y)); S.shake = Math.max(S.shake, .12); } if (p.y > 466 && Math.abs(S.yaw) < 1) { go('sky'); Snd.pad(220, 7, .2); Snd.pad(330, 7, .14); Snd.pad(440, 7, .1); } break;
    }
    case 'sky': fly(dt, { cruise: 30 }); mode = 'calm'; cue(''); tod = 1; if (S.pt > 5) say('h', '小滿：「⋯⋯原來上面這麼安靜。」', '原來上面，咁靜㗎。', 0, 6);
      if (p.z < DIVEZ) { go('drop'); Big.visible = true; Big.position.copy(p).add(tmp.set(0, 2, -14)); say('i', '唔準：「最重要那封信掉下去了！」', '最緊要嗰封信跌咗落去呀！', 1, 4); } break;
    case 'drop': fly(dt, { cruise: 24, gy: p.y }); S.dv += dt * 6; Big.position.y -= S.dv * dt; Big.position.z = Math.min(Big.position.z, p.z - 12); Big.rotation.x += dt * 4; mode = 'fast'; cue('tuck', '收起雙臂，俯衝！'); if ((P.tuck && S.pt > .5) || S.pt > 7) { cue(''); go('dive'); Snd.whoosh(1, 150, 2400, 1.4); } break;
    case 'dive': { mode = 'fast'; S.roll += (P.bank * .6 - S.roll) * dt * 3; S.yaw += -S.yaw * dt; S.pitch += (-1.3 - S.pitch) * (1 - Math.exp(-dt * 2.6)); S.spd = Math.min(94, S.spd + 24 * dt * (P.tuck ? 1.2 : 1)); move(dt); p.x += (cx(p.z) - p.x) * dt; S.shake = Math.max(S.shake, S.spd / 210);
      if (p.y < 432 && p.y > 360) S.white = Math.max(S.white, .9 * sst(432, 405, p.y) * sst(358, 380, p.y)); tod = 1 + sst(420, 60, p.y) * .75;
      const k = sst(330, 95, p.y); tmp.set(-Math.sin(S.yaw) * Math.cos(S.pitch), Math.sin(S.pitch), -Math.cos(S.yaw) * Math.cos(S.pitch)).multiplyScalar(lerp(34, 2, k)).add(p); Big.position.lerp(tmp, Math.min(1, dt * 7)); Big.rotation.x += dt * 5;
      if (p.y < 125 && Big.visible) { Big.visible = false; S.n++; for (let i = 0; i < 5; i++) setTimeout(() => Snd.chime(i), i * 70); say('j', '小滿：「接到了！」', '接到喇！', 0, 2.5); }
      if (p.y < 150) cue('spread', '張開雙臂！'); if ((p.y < 105 && ARM_OK()) || p.y < 72) { cue(''); go('port'); S.pull = 1.25; Snd.whoosh(1, 150, 1600, 1.6); } break;
    }
    case 'port': fly(dt, { up: S.pull * .75, lim: 60 }); S.pull = Math.max(0, S.pull - dt * .7); tod = 1.75 + .25 * sst(0, 12, S.pt); if (p.z < -3520) say('k', '唔準：「燈都亮了，大家在等信。我今次居然指對了？」', '啲燈着晒喇，大家等緊封信。我今次居然指啱咗？', 1, 6); if (p.z < LAND + 150) { go('land'); cue('up', '舉高雙手，減速'); } break;
    case 'land': { tod = 2; const k = clamp((p.z - (LAND + 14)) / 135, 0, 1); S.spd += (Math.max(3, k * 24 + (P.lift > .3 ? -3 : 2)) - S.spd) * dt * 2; const gy0 = W.hill(cx(LAND), LAND + 10, 62) + .85; p.y += (lerp(gy0, 76, sst(0, .55, k)) - p.y) * dt * 2.2; p.x += (cx(LAND) - p.x) * dt * 1.4; S.yaw += -S.yaw * dt * 2; S.roll += (P.bank * .3 - S.roll) * dt * 3; S.pitch += (.35 * (1 - k) - S.pitch) * dt * 3; p.z -= S.spd * dt; S.stand = sst(.35, 0, k); if (k <= .005) { cue(''); go('done'); S.spd = 0; S.pitch = S.roll = 0; Snd.whoosh(.9, 200, 1200, 2.5); for (let i = 0; i < 8; i++) setTimeout(() => Snd.chime(i), 300 + i * 160); } break; }
    case 'done': mode = 'calm'; tod = 2; S.stand = 1; S.wind = Math.min(2.6, S.wind + dt * .9); if (S.pt > 3.2 && $('end').hidden) endCard(); break;
  }
  S.tod += (tod - S.tod) * (1 - Math.exp(-dt * 1.4));
  if (!/cover|ready|edge|done/.test(S.ph)) {
    S.max = Math.max(S.max, S.spd); S.alt = Math.max(S.alt, p.y);
    if (p.y < 7 && p.z < -150 && p.z > -3950) { S.skim += S.spd * dt; for (let i = 0; i < 3; i++) for (const s of [-1, 1]) emit(tmp.set(p.x + s * rr(.2, 1.3), .2, p.z + rr(-1, 2)), X.set(s * rr(1, 5), rr(2, 6.5), -S.spd * rr(.35, .6))); }
    for (const l of Letters) { if (!l.got) { l.m.rotation.y = Math.sin(S.t * 1.5 + l.base.z) * .6; l.m.position.y = l.base.y + Math.sin(S.t * 2 + l.base.z) * .4; if (l.m.position.distanceToSquared(p) < 49) { l.got = .001; S.n++; Snd.chime(S.n); } } else if (l.m.visible) { l.got += dt * 3; l.m.position.lerp(p, Math.min(1, dt * 14)); l.m.scale.setScalar(Math.max(.01, 1 - l.got)); if (l.got >= 1) l.m.visible = false; } }
  }
  if (P.cam && !P.seen && !/cover|done/.test(S.ph)) cue('spread', '請站回鏡頭前');
  if (sayT > 0 && (sayT -= dt) <= 0) $('say').style.opacity = 0;
  Snd.wind(/ready|edge|done|cover/.test(S.ph) ? 9 : S.spd * (S.ph === 'sky' ? .55 : 1), S.roll, S.white * .3, S.t); if (S.ph !== 'cover') Snd.music(mode);
  P.jump = S.ph === 'edge' && P.jump; if (S.ph === 'ready') P.flap = 0;
}
function endCard() { $('eS').textContent = Math.round(S.max * 3.6) + ' 公里／小時'; $('eA').textContent = Math.round(S.alt) + ' 米'; $('eK').textContent = Math.round(S.skim) + ' 米'; $('eL').textContent = `${S.n}／${Letters.length + 1}`; $('eC').textContent = S.cl + ' 件'; $('end').hidden = false; $('hud').hidden = $('tool').hidden = true; }

/* ---------- 畫面 ---------- */
function view(dt) {
  const p = S.pos, t = S.t, st = S.stand;
  te.set(S.pitch, S.yaw, -S.roll, 'YXZ'); S.q.setFromEuler(te);
  // 站立時把俯臥的身體扶直
  H.g.position.copy(p); if (S.flapK) H.g.position.y += Math.sin(S.flapK * 6) * .06; tq.setFromAxisAngle(X.set(1, 0, 0), st * 1.45); H.g.quaternion.copy(S.q).multiply(tq);
  H.head.rotation.x = -st * 1.35 + (1 - st) * .35; H.head.rotation.y = S.roll * -.25; H.head.rotation.z = 0; H.pose(t, P.l, P.r, P.spread, S.spd, st);
  const wob = Math.sin(t * 1.7), co = tmp.set(st > .5 ? 1.5 : 2 + wob * .15, (st > .5 ? .3 : .55) + Math.sin(t * 2.3) * .12, st > .5 ? -.2 : -1.6).applyQuaternion(tq.setFromEuler(te.set(S.pitch * (1 - st), S.yaw, -S.roll * .5, 'YXZ'))); (Cock.o ||= co.clone()).lerp(co, 1 - Math.exp(-dt * 4)); Cock.g.position.copy(p).add(Cock.o);
  Cock.g.rotation.y = S.yaw + Math.PI / 2 + Math.sin(t * .9) * .5; Cock.g.rotation.z = Math.sin(t * 3) * .1; Cock.ar.rotation.y = Math.sin(t * .7) * 3 + t * .4; { const on = S.stage === 'lis' && S.ph === 'free' && AC.opp != null; Cock.big = (Cock.big || 0) + ((on ? 1 : 0) - (Cock.big || 0)) * Math.min(1, dt * 4); if (on) { Cock.g.rotation.y = AC.opp; Cock.g.rotation.z = 0; Cock.ar.rotation.y = 0; } Cock.g.scale.setScalar(.72 + Cock.big * .22); Cock.ar.scale.setScalar(1.1 + Cock.big * 1.1); } Cock.g.visible = !(S.fp && !/ready|edge|cover|done/.test(S.ph));

  const v = clamp((S.spd - 24) / 65, 0, 1), sh = S.shake * .22 + v * v * .035, jx = Math.sin(t * 41) * sh + Math.sin(t * 67) * sh * .6, jy = Math.cos(t * 47) * sh + Math.sin(t * 73) * sh * .5; let fov = 60 + v * 38;
  const lc = S.stage === 'lis' ? AC.cam(dt) : 0; if (lc) { fov = lc; S.camP.copy(cam.position); }
  else if (S.ph === 'cover') { const a = 2.55 + Math.sin(t * .12) * .16; cam.position.set(p.x + Math.sin(a) * 4.2 - 1.1, p.y + .55, p.z - Math.cos(a) * 4.6); cam.up.set(0, 1, 0); cam.lookAt(p.x - 1.9, p.y + .35, p.z - 4); S.camP.copy(cam.position); fov = 58; }
  else if (S.ph === 'done') { const a = S.pt * .1 + .5; tmp.set(p.x + Math.sin(a) * 4 + 1, p.y + 1.1, p.z + Math.cos(a) * 6.5); cam.position.lerp(tmp, 1 - Math.exp(-dt * 1.6)); cam.up.set(0, 1, 0); tq.copy(cam.quaternion); cam.lookAt(p.x - 3.4, p.y + 4.2, p.z - 9); const q2 = cam.quaternion.clone(); cam.quaternion.copy(tq).slerp(q2, 1 - Math.exp(-dt * 2)); fov = 62; }
  else {
    const fp = S.fp && st < .4; te.set(S.pitch * (fp ? 1 : .92) - (S.ph === 'lift' ? .32 : 0), S.yaw - (S.ph === 'lift' ? .95 : 0), -S.roll * (fp ? .95 : .62), 'YXZ'); tq.setFromEuler(te); S.camQ.slerp(tq, 1 - Math.exp(-dt * (fp ? 13 : 4.6)));
    S.dist += ((fp ? 0 : 4.1 + v * 1.1 - st * .4) - S.dist) * (1 - Math.exp(-dt * 2.2));
    fp ? tmp.set(0, .24, -.62) : tmp.set(-st * .9, 1.45 - st * .15, S.dist); tmp.x += jx; tmp.y += jy; tmp.applyQuaternion(S.camQ).add(p); cam.position.copy(tmp); if (cam.position.y < .7) cam.position.y = .7; cam.quaternion.copy(S.camQ); cam.rotateX(fp ? -.08 : -.13 + st * .05); H.head.visible = !fp;
    cam.rotateZ(jx * .12);
  }
  if (/cover|done|intro|quiz|report/.test(S.ph)) H.head.visible = true;
  cam.fov += (fov - cam.fov) * (1 - Math.exp(-dt * 3)); cam.updateProjectionMatrix();
  // 靜止在空中的風絲，速度越快拉得越長
  const A = streak.g.attributes.position, vx = -Math.sin(S.yaw) * Math.cos(S.pitch) * S.spd, vy = Math.sin(S.pitch) * S.spd + S.vy, vz = -Math.cos(S.yaw) * Math.cos(S.pitch) * S.spd, iq = cam.quaternion.clone().invert(), lv = X.set(vx, vy, vz).applyQuaternion(iq), len = .012 + v * .035;
  streak.p.forEach((s, i) => { s.addScaledVector(lv, -dt); if (s.z > 4 || Math.abs(s.x) > 22 || Math.abs(s.y) > 15) { s.set(rr(-15, 15), rr(-10, 10), rr(-60, -28)); if (Math.hypot(s.x, s.y) < 2.4) s.x += 4; } A.setXYZ(i * 2, s.x, s.y, s.z); A.setXYZ(i * 2 + 1, s.x - lv.x * len, s.y - lv.y * len, s.z - lv.z * len); });
  A.needsUpdate = true; streak.m.position.copy(cam.position); streak.m.quaternion.copy(cam.quaternion); streak.m.material.opacity = /cover|ready|edge|done|intro|quiz|report/.test(S.ph) ? 0 : .08 + v * .5;
  const B = spray.g.attributes.position; spray.q.forEach((q, i) => { if (q.l > 0) { q.l -= dt * 1.3; q.v.y -= 12 * dt; q.p.addScaledVector(q.v, dt); if (q.p.y < -.2) q.l = 0; } B.setXYZ(i, q.p.x, q.l > 0 ? q.p.y : -99, q.p.z); }); B.needsUpdate = true;
  (S.stage === 'lis' ? LW : W).update(t, dt, p, cam.position, clamp(S.tod, 0, 2), S.wind); $('white').style.opacity = clamp(S.white, 0, .95); $('vig').style.opacity = v * .8;
  if (!$('hud').hidden) { $('spd').textContent = Math.round(S.spd * 3.6); $('alt').textContent = Math.max(0, Math.round(p.y)); $('let').textContent = S.stage === 'lis' ? `信 ${S.mail}／3　打招呼 ${S.hi || 0}` : '風信 ' + S.n; fig(t); if (P.cam) mini(); MM.draw(S.t, dt); } if (S.stage === 'lis') padsView();
}
/* 示範小人：做給玩家看 */
function fig(t) {
  if (!cueK) return; const c = $('fig').getContext('2d'); c.clearRect(0, 0, 220, 220); let l = 0, r = 0, len = 62, y = 0, tilt = 0; const w = Math.sin(t * 4), o = (1 - Math.cos(t * 3)) / 2;
  if (cueK === 'spread') l = r = lerp(-1.1, 0, Math.min(1, o * 1.6)); if (cueK === 'jump') { y = -Math.max(0, w) * 34; l = r = w * .4; } if (cueK === 'bank') { l = -w * .5; r = w * .5; tilt = w * .14; } if (cueK === 'left') { l = -.5 * o; r = .5 * o; tilt = -.15 * o; } if (cueK === 'right') { l = .5 * o; r = -.5 * o; tilt = .15 * o; } if (cueK === 'flap') l = r = Math.sin(t * 9) * .8; if (cueK === 'tuck') l = r = lerp(0, -1.4, Math.min(1, o * 1.6)); if (cueK === 'up') l = r = o * 1.1;
  c.save(); c.translate(110, 200); c.rotate(tilt); c.translate(-110, -200); c.lineCap = c.lineJoin = 'round';
  for (const [col, lw] of [['rgba(16,40,72,.75)', 27], ['#fff', 15]]) { c.strokeStyle = c.fillStyle = col; c.lineWidth = lw; c.beginPath(); c.arc(110, 46 + y, lw === 27 ? 25 : 19, 0, 7); c.fill(); c.beginPath(); c.moveTo(110, 82 + y); c.lineTo(110, 134 + y); c.moveTo(92, 194 + y); c.lineTo(110, 134 + y); c.lineTo(128, 194 + y); c.moveTo(110 - Math.cos(l) * len * 1.25, 88 + y - Math.sin(l) * len * 1.2); c.lineTo(110, 88 + y); c.lineTo(110 + Math.cos(r) * len * 1.25, 88 + y - Math.sin(r) * len * 1.2); c.stroke(); } c.restore();
}
function mini() { const v = $('vid'), c = $('mini').getContext('2d'); if (v.readyState < 2) return; c.save(); c.scale(-1, 1); c.drawImage(v, -260, 0, 260, 195); c.restore(); if (P.pts && P.seen) { const q = i => [(1 - P.pts[i].x) * 260, P.pts[i].y * 195]; c.strokeStyle = '#ffd15c'; c.lineWidth = 6; c.lineCap = c.lineJoin = 'round'; c.beginPath(); [15, 13, 11, 12, 14, 16].forEach((i, k) => k ? c.lineTo(...q(i)) : c.moveTo(...q(i))); c.stroke(); } }

let last = 0, slow = 0, fast = 0;
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - last) / 1000; last = now; const dt = clamp(raw, .001, .05); if (paused) return;
  if (P.cam) Cam.tick(dt, now); else poseKeys(dt); if (S.stage === 'lis' && !AC.ready) return; step(dt); view(dt); R3.render(view3, cam); if (S.stage === 'lis') AC.shot();
  if (raw < .2) { if (raw > .024) slow++; else slow = Math.max(0, slow - 1); if (slow > 70 && dpr > .7) { dpr *= .85; slow = 0; size(); if (dpr < 1) R3.shadowMap.autoUpdate = true; } } // 太慢就自動降低解像度
}
function tick(dt, n = 1) { for (let i = 0; i < n; i++) { if (!window.HOLD) poseKeys(dt); step(dt); view(dt); if (AC.capQ) { R3.render(view3, cam); AC.shot(); } } R3.render(view3, cam); } // 測試用

$('bKey').onclick = () => { Snd.init(); P.cam = false; reset(); };
$('bCam').onclick = async () => { Snd.init(); const m = $('msg'); m.textContent = '正在開鏡頭，第一次要等幾秒⋯⋯'; try { await Cam.start($('vid')); reset(); } catch (e) { m.textContent = /NotAllowed|NotFound|undefined/.test(e.name + e) ? '這裏用不到鏡頭。請在瀏覽器打開這一頁並允許使用鏡頭，或先用鍵盤試飛。' : '動作偵測載入失敗，請先用鍵盤試飛。'; console.warn(e); } };
$('bVoice').onclick = e => { Voice.mute = !Voice.mute; if (Voice.mute) Voice.stop(); e.target.textContent = '廣東話旁白：' + (Voice.mute ? '關' : '開'); };
$('bTry').onclick = () => { Voice.dead = false; const l = Voice.all(); if (!l.length) { $('msg').textContent = '這部裝置沒有廣東話聲，只會顯示字幕。Mac 可在「系統設定 → 輔助使用 → 語音內容」加入粵語聲音。'; return; } const v = Voice.tried ? Voice.next() : Voice.find(); Voice.tried = 1; $('msg').textContent = `試聽第 ${l.indexOf(v) + 1} 把聲，共 ${l.length} 把。再按一次換下一把。`; Voice.say('nar', '你好呀！跟住我，飛去里斯本啦！', { post: ['en', 'Lisbon'] }); };
const CT = { lis: [() => Lis, '第一站：葡萄牙里斯本。張開雙臂，把聲音送回一座安靜的城市。', '里斯本飛行紀錄'], cur: [() => Cur, '第二站：加勒比海庫拉索。張開雙臂，把顏色送回一個變白的小島。', '庫拉索飛行紀錄'] };
const pickS = async s => {
  const A = CT[s]?.[0](); if (A && !A.ready) { if (s === 'lis' || A.busy) return; A.busy = 1; $('load').hidden = false; $('load').firstElementChild.textContent = '正在砌好小島、岩洞和彩色屋'; $('bCam').disabled = $('bKey').disabled = true; try { await A.load(p => { $('bar').style.width = p * 100 + '%'; }); } catch (e) { console.error(e); $('msg').textContent = '庫拉索的模型載入失敗，請重新整理。你仍可以玩里斯本。'; } A.busy = 0; $('load').hidden = true; $('bCam').disabled = $('bKey').disabled = false; if (!A.ready) return; }
  for (const [b, k] of [['sL', 'lis'], ['sC', 'cur'], ['sP', 'pro']]) $(b).className = s === k ? 'on' : ''; $('bRt').hidden = s !== 'cur';
  if (A) { S.stage = 'lis'; AC = A; LS = A.sc; LW = A.w; $('cover').querySelector('p').textContent = CT[s][1]; $('rep').querySelector('h2').textContent = CT[s][2]; for (const q of document.querySelectorAll('[data-c]')) q.hidden = q.dataset.c !== s; mount(LS); A.reset(true); } else { S.stage = s; $('msg').textContent = ''; ensureW(); mount(scene); S.pos.set(0, 132.55, -15); S.yaw = S.pitch = S.roll = 0; S.tod = 0; S.stand = 1; S.ph = 'cover'; }
};
$('bEn').onclick = e => { Voice.enOwn = !Voice.enOwn; e.target.textContent = '英文地名：' + (Voice.enOwn ? '同一把聲' : '英文女聲'); Voice.say('nar', '商業廣場。', { post: ['en', 'Commerce Square'] }); };
$('bMus').onclick = e => { Band.level = Band.level === 1 ? 0 : Band.level ? 1 : 2; e.target.textContent = '音樂：' + (Band.level === 0 ? '關' : Band.level === 1 ? '細聲' : '大聲'); };
$('bRt').onclick = e => { Cur.full = !Cur.full; e.target.textContent = '路線：' + (Cur.full ? '全島' : '只飛市區'); }; $('skip1').onclick = () => AC.skip(); $('skipA').onclick = () => AC.skip(true); $('sL').onclick = () => pickS('lis'); $('sP').onclick = () => pickS('pro'); $('sC').onclick = () => pickS('cur'); $('qA').onclick = () => S.ph === 'quiz' && AC.pick(0); $('qB').onclick = () => S.ph === 'quiz' && AC.pick(1); $('bAg2').onclick = () => reset();
const tv = () => { S.fp = !S.fp; }; $('bView').onclick = e => { tv(); e.target.blur(); }; addEventListener('keydown', e => { if (e.code === 'KeyV') tv(); if (e.code === 'KeyM' && !$('tool').hidden) MM.toggle(); if (e.code === 'Escape' && !$('tool').hidden) setP(!paused); });
function setP(v) { paused = v; $('pause').hidden = !v; if (Snd.c) v ? Snd.c.suspend() : Snd.c.resume(); if (v) Voice.stop(); }
$('bMap').onclick = e => { MM.toggle(); e.target.blur(); }; $('bPause').onclick = () => setP(true); $('bRes').onclick = () => setP(false); $('bQuit').onclick = () => { setP(false); reset(); }; $('bAgain').onclick = () => reset();
document.addEventListener('visibilitychange', () => { if (document.hidden && !$('tool').hidden) setP(true); });
$('bCam').disabled = $('bKey').disabled = true;
Lis.load(p => { $('bar').style.width = p * 100 + '%'; }).then(() => { $('load').hidden = true; $('bCam').disabled = $('bKey').disabled = false; if (S.stage === 'lis') pickS('lis'); }).catch(e => { console.error(e); $('load').hidden = true; $('msg').textContent = '里斯本的模型載入失敗，請重新整理。你仍可以玩序章。'; $('bCam').disabled = $('bKey').disabled = false; pickS('pro'); });
if (!window.NOLOOP) requestAnimationFrame(frame);

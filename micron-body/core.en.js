/* 微米號體感版：共用部分（介面、主角、場景、流程）。關卡在 levels1.js 至 levels3.js */
/* ===== 1. 存檔、朗讀、搞笑音效 ===== */
let store = {}; try { store = JSON.parse(localStorage.getItem('micron-body') || '{}'); } catch { }
store.stars ||= {}; store.voice ??= 1; save.mute = !!store.mute;
const keep = () => { store.mute = save.mute; try { localStorage.setItem('micron-body', JSON.stringify(store)); } catch { } };
const VOICES = ["Voice: off", "Voice: UK", "Voice: US"], VLANG = LANG === 'en' ? ['', 'en-GB', 'en-US'] : ['', 'zh-HK', 'zh-TW'], VALT = LANG === 'en' ? ['en-GB', 'en-US', 'en'] : ['zh-HK', 'zh-TW', 'zh'];
/* 文字的視覺長度：中文字算 1，英文字母算半個 */
const em = t => [...String(t)].reduce((n, c) => n + (c > '\u2e7f' ? 1 : .52), 0);
function hush() { try { speechSynthesis.cancel(); } catch { } }
function speak(t, funny) {
  if (!store.voice || save.mute || !window.speechSynthesis) return;
  try {
    hush(); const u = new SpeechSynthesisUtterance(t.replace(/[~]/g, '')), L = VLANG[store.voice], vs = speechSynthesis.getVoices(), is = l => v => v.lang.replace('_', '-').startsWith(l);
    const v = [L, ...VALT].reduce((a, l) => a || vs.find(is(l)), null) || null; if (vs.length && !v) return; if (v) u.voice = v; u.lang = v ? v.lang : L; u.pitch = funny ? 1.7 : 1.05; u.rate = funny ? 1.12 : .95; speechSynthesis.speak(u);
  } catch { }
}
/* 用振盪器做的搞笑音效 */
const osc = (type, f, d, v, mod) => { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = type; o.frequency.setValueAtTime(f, t); mod(o.frequency, t); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .015); g.gain.setValueAtTime(v, t + d * .8); g.gain.linearRampToValueAtTime(0, t + d); o.connect(g).connect(master); o.start(t); o.stop(t + d + .05); };
Object.assign(snd, {
  fart(d = .7) { osc('sawtooth', 95, d, .3, (f, t) => { for (let i = 0; i < d * 34; i++) f.linearRampToValueAtTime(70 + Math.random() * 55 - i * .6, t + i / 34); }); noise(d * .7, 300, .12, .7); },
  burp() { osc('sawtooth', 120, 1.1, .3, (f, t) => { for (let i = 0; i < 40; i++) f.linearRampToValueAtTime(i % 2 ? 95 + i : 150 - i * 1.4, t + i * .027); }); noise(.9, 420, .1, .8); },
  boing() { osc('sine', 180, .45, .3, (f, t) => { f.exponentialRampToValueAtTime(520, t + .12); f.exponentialRampToValueAtTime(240, t + .25); f.exponentialRampToValueAtTime(420, t + .4); }); },
  whistle(up = 1) { osc('sine', up ? 400 : 1300, .5, .2, (f, t) => f.exponentialRampToValueAtTime(up ? 1500 : 260, t + .48)); },
  sneeze() { noise(.12, 2400, .3, .6); setTimeout(() => noise(.5, 1400, .45, .5, .4), 120); osc('sawtooth', 320, .35, .2, (f, t) => f.exponentialRampToValueAtTime(110, t + .34)); },
  flush() { noise(2, 900, .3, .5, .35); osc('sine', 300, 1.7, .08, (f, t) => f.exponentialRampToValueAtTime(70, t + 1.6)); },
  clap() { noise(.07, 1900, .4, .7); }, whoosh() { noise(.22, 900, .2, .6, 2.2); }, squish() { noise(.16, 500, .28, 1.5, .5); osc('sine', 260, .16, .2, (f, t) => f.exponentialRampToValueAtTime(90, t + .15)); },
  bang() { noise(.6, 220, .6, .5, .5); osc('square', 80, .5, .25, (f, t) => f.exponentialRampToValueAtTime(35, t + .45)); }, sing() { osc('triangle', 520, .7, .25, (f, t) => { for (let i = 0; i < 20; i++) f.linearRampToValueAtTime(430 + 190 * Math.sin(i * 1.7) + Math.random() * 60, t + i * .035); }); }
});

/* ===== 2. 介面 ===== */
let dlgT = 0, ready = false;
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
function say(t, m = 'smile', sec) {
  const d = $('#dlg'); $('#who').innerHTML = bloodSvg(m); d.querySelector('p').textContent = t; d.hidden = false; d.classList.remove('in'); void d.offsetWidth; d.classList.add('in');
  dlgT = sec || 2.6 + em(t) * .16; if (store.voice && window.speechSynthesis) speak(t, true); else for (let i = 0; i < 4; i++) setTimeout(() => snd.blip(), i * 70);
}
const hint = (t, hot) => { const h = $('#hint'); h.hidden = !t; if (t && h.textContent !== t) h.textContent = t; h.classList.toggle('hot', !!hot); };
/* 畫面正中的大字 */
function big(t, cls = '') { const e = document.createElement('div'); e.className = 'bigtxt ' + cls; e.textContent = t; e.style.fontSize = `min(calc(var(--t)*19),${(88 / em(t)).toFixed(1)}vw)`; $('#pops').querySelectorAll('.bigtxt,.pop').forEach(x => x.remove()); $('#pops').append(e); setTimeout(() => e.remove(), 1500); }
function pop(txt, x, y, z, cls = '') {
  const [a, b, ok] = project(x, y, z); if (!ok) return; const L = $('#pops').querySelectorAll('.pop'); if (L.length > 3) L[0].remove();
  const el = document.createElement('b'); el.className = 'pop ' + cls; el.textContent = txt; const px = clamp(a, W * .1, W * .9), py = clamp(b, H * .2, H * .86); el.style.left = px + 'px'; el.style.top = py + 'px'; el.q = [px, py]; L.forEach(o => { if (Math.abs(o.q[0] - px) < W * .16 && Math.abs(o.q[1] - py) < H * .085) o.remove(); }); $('#pops').append(el); setTimeout(() => el.remove(), 1200);
}

/* 血仔示範圖 */
const FACE = (x, y, s, mouth) => `<g fill="#3a0d1c"><ellipse cx="${x - 7 * s}" cy="${y - 2 * s}" rx="${2.6 * s}" ry="${3.6 * s}"/><ellipse cx="${x + 7 * s}" cy="${y - 2 * s}" rx="${2.6 * s}" ry="${3.6 * s}"/></g><g fill="#fff"><circle cx="${x - 6 * s}" cy="${y - 3.500 * s}" r="${s}"/><circle cx="${x + 8 * s}" cy="${y - 3.500 * s}" r="${s}"/></g><g fill="#ff8fa0"><ellipse cx="${x - 12 * s}" cy="${y + 4 * s}" rx="${3 * s}" ry="${1.8 * s}"/><ellipse cx="${x + 12 * s}" cy="${y + 4 * s}" rx="${3 * s}" ry="${1.8 * s}"/></g>${mouth === 'open' ? `<ellipse cx="${x}" cy="${y + 7 * s}" rx="${5 * s}" ry="${6.500 * s}" fill="#3a0d1c"/><ellipse cx="${x}" cy="${y + 10 * s}" rx="${3 * s}" ry="${2.500 * s}" fill="#ff8fa0"/>` : mouth === 'blow' ? `<circle cx="${x}" cy="${y + 6 * s}" r="${2.300 * s}" fill="#3a0d1c"/>` : `<path d="M${x - 4 * s} ${y + 4 * s}q${4 * s} ${4.500 * s} ${8 * s} 0" fill="none" stroke="#3a0d1c" stroke-width="${1.800 * s}" stroke-linecap="round"/>`}`;
function man(x, y, L, Rr, sq, extra = '', mouth = 'smile', foot = 104) {
  const arm = (s, h) => { const ex = h[2] ?? s * 30 + h[0] * .2, ey = h[3] ?? 6 + h[1] * .3; return `<path d="M${x + s * 18} ${y + 2}Q${x + ex} ${y + ey} ${x + h[0]} ${y + h[1]}" stroke="#c21b33" stroke-width="8" fill="none" stroke-linecap="round"/><circle cx="${x + h[0]}" cy="${y + h[1]}" r="7.500" fill="#fff" stroke="#e5a88c" stroke-width="1.500"/>`; };
  const leg = s => `<path d="M${x + s * 8} ${y + 16}Q${x + s * (sq ? 26 : 10)} ${y + (sq ? 20 : 28)} ${x + s * 11} ${foot}" stroke="#c21b33" stroke-width="8" fill="none" stroke-linecap="round"/><ellipse cx="${x + s * 13}" cy="${foot + 3}" rx="9" ry="5.500" fill="#18b7a6"/>`;
  return leg(-1) + leg(1) + `<circle cx="${x}" cy="${y}" r="22" fill="#ee3247"/><path d="M${x - 16} ${y - 7}q4-10 15-11" stroke="#ff8d8d" stroke-width="3" fill="none" stroke-linecap="round"/>` + arm(-1, L) + arm(1, Rr) + FACE(x, y, .95, mouth) + extra;
}
const DN = [-29, 20], DR = [29, 20], O2S = (x, y) => `<g fill="#8fe9f5" stroke="#4cc3d6"><circle cx="${x - 4}" cy="${y}" r="6"/><circle cx="${x + 5}" cy="${y}" r="6"/></g>`, AR = (d, c = '#12a594') => `<path d="${d}" stroke="${c}" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const bigFace = (m, extra = '', tilt = 0) => `<g transform="rotate(${tilt} 60 60)"><circle cx="60" cy="60" r="44" fill="#ee3247"/><path d="M27 45q8-20 30-22" stroke="#ff8d8d" stroke-width="5" fill="none" stroke-linecap="round"/>${FACE(60, 58, 2, m)}</g>${extra}`;
const lidded = bigFace('smile') + '<g fill="#ee3247"><rect x="37" y="44" width="18" height="18"/><rect x="66" y="44" width="18" height="18"/></g><path d="M39 56q7 6 14 0M67 56q7 6 14 0" stroke="#3a0d1c" stroke-width="4" fill="none" stroke-linecap="round"/>';
const FIG = {
  up: [man(60, 62, DN, DR), man(60, 62, [-24, -40], [24, -40], 0, '', 'open')], handL: [man(60, 62, DN, DR), man(60, 62, [-24, -40], DR)], handR: [man(60, 62, DN, DR), man(60, 62, DN, [24, -40])],
  step: [man(36, 62, DN, DR, 0, AR('M96 60H76m8-8l-8 8 8 8')), man(84, 62, DN, DR, 0, AR('M24 60h20m-8-8l8 8-8 8'))], duck: [man(60, 62, DN, DR), man(60, 82, DN, DR, 1, AR('M104 44v22m-8-8l8 8 8-8'))],
  reach: [man(60, 62, DN, DR, 0, O2S(12, 34)), man(60, 62, [-46, -26], DR, 0, O2S(12, 34))], open: [bigFace('smile'), bigFace('open', O2S(14, 78) + O2S(106, 78))], blow: [bigFace('smile'), bigFace('blow', '<g stroke="#4cc3d6" stroke-width="5" stroke-linecap="round"><path d="M74 72h30M72 82l26 14M74 62l26-12"/></g>')],
  clap: [man(60, 62, [-34, 6, -34, 26], [34, 6, 34, 26]), man(60, 62, [-7, 14, -36, 22], [7, 14, 36, 22], 0, AR('M60 34v-10M44 38l-6-8M76 38l6-8', '#f5a800'), 'open')], tear: [man(60, 62, [-7, 12, -36, 20], [7, 12, 36, 20]), man(60, 62, [-50, -4], [50, -4], 0, '', 'open')],
  jump: [man(60, 70, [-26, 24], [26, 24], 1), man(60, 46, [-34, -22], [34, -22], 0, AR('M60 116V104'), 'open', 88)], run: [man(60, 62, [-24, -14], [28, 18], 0, '', 'open'), man(60, 58, [-28, 18], [24, -14], 0, '', 'open', 98)],
  spin: [man(60, 62, [-8, -44], [40, 16]), man(60, 62, [-42, 10], [12, -44], 0, AR('M100 30a22 22 0 01-4 26m0 0l-9-3m9 3l3-9'))], press: [man(60, 62, [-30, 16], [30, 16]), man(60, 62, [-7, 22, -36, 20], [7, 22, 36, 20])],
  O: [man(60, 62, [-7, -40, -46, -18], [7, -40, 46, -18]), man(60, 62, [-7, -40, -46, -18], [7, -40, 46, -18], 0, '', 'open')], W: [man(60, 62, [-34, -30, -44, 8], [34, -30, 44, 8]), man(60, 62, [-34, -30, -44, 8], [34, -30, 44, 8], 0, '', 'open')], A: [man(60, 62, [-44, 32, -30, 16], [44, 32, 30, 16]), man(60, 62, [-44, 32, -30, 16], [44, 32, 30, 16], 0, '', 'open')], T: [man(60, 62, [-52, 2, -34, 2], [52, 2, 34, 2]), man(60, 62, [-52, 2, -34, 2], [52, 2, 34, 2], 0, '', 'open')], Y: [man(60, 62, [-38, -38, -28, -14], [38, -38, 28, -14]), man(60, 62, [-38, -38, -28, -14], [38, -38, 28, -14], 0, '', 'open')],
  ears: [man(60, 62, DN, DR), man(60, 62, [-23, -4, -46, 12], [23, -4, 46, 12], 0, AR('M8 40l10 6M6 58h12M112 40l-10 6M114 58h-12', '#f5a800'), 'open')], elbow: [man(60, 62, DN, DR), man(60, 62, DN, [-20, 2, 46, 14])], punch: [man(60, 62, [-24, 6], [24, 6]), man(60, 62, [-54, -8], [24, 6], 0, AR('M4 34l8 8M2 54h9', '#f5a800'), 'open')],
  swipe: [man(60, 62, [-10, 6, -34, 20], DR), man(60, 62, [-52, 0], DR, 0, AR('M34 30H8m8-8l-8 8 8 8'))], wash: [man(60, 62, [-9, 14, -36, 22], [5, 18, 36, 22]), man(60, 62, [-4, 18, -36, 22], [9, 14, 36, 22], 0, '<g fill="#d9f6ff" stroke="#8fd8ea"><circle cx="48" cy="70" r="6"/><circle cx="72" cy="66" r="8"/><circle cx="60" cy="58" r="5"/></g>')],
  blink: [bigFace('smile'), lidded], nod: [bigFace('smile', AR('M108 48v24m-7-7l7 7 7-7')), `<g transform="translate(0 9)">${bigFace('open')}</g>`], shake: [bigFace('smile', AR('M28 112h-18m7-7l-7 7 7 7'), -8), bigFace('smile', AR('M92 112h18m-7-7l7 7-7 7'), 8)], smile: [bigFace('smile'), bigFace('open')], carry: [man(60, 62, [-16, 10, -36, 20], [16, 10, 36, 20], 0, '<rect x="49" y="60" width="22" height="22" rx="4" fill="#ffd23e"/>'), man(76, 62, [-16, -14, -36, 6], [16, -14, 36, 6], 0, '<rect x="65" y="36" width="22" height="22" rx="4" fill="#ffd23e"/>')]
};
const fig = n => `<div class="f"><svg viewBox="0 0 120 120"><g class="a">${FIG[n][0]}</g><g class="b">${FIG[n][1]}</g></svg></div>`;
/* 舉手選擇：血仔陪你一起舉手，手舉到頂就選中 */
const armUp = (i, p) => { const t = i > 1 ? [1, 1] : i ? [0, 1] : [1, 0], h = (s, k) => k ? [s * lerp(29, 23, p), lerp(20, -40, p), s * lerp(35, 40, p), lerp(12, -14, p)] : [s * 29, 20]; return `<svg viewBox="4 14 112 102">${man(60, 62 - Math.sin(p * Math.PI) * 3, h(-1, t[0]), h(1, t[1]), 0, '', p > .55 ? 'open' : 'smile')}</svg>`; };
const HP = { on: false, t: [0, 0, 0], arm: [0, 0, 0], lock: 0, cb: null, has: [0, 0, 0], q: [-1, -1, -1], T: 0 }, HB = ['#hL', '#hR', '#hB'];
function askHands(o, cb, lock = 0) { /* o：{ L, R, B }，B＝舉高雙手 */
  Object.assign(HP, { on: true, t: [0, 0, 0], arm: [0, 0, 0], lock, cb, has: [!!o.L, !!o.R, !!o.B], q: [-1, -1, -1] }); $('#hands').hidden = false; $('#hands').className = o.cls || '';
  [o.L, o.R, o.B].forEach((l, i) => { const b = $(HB[i]); b.innerHTML = '<i></i><span></span><em></em>'; b.children[1].textContent = l || ''; b.className = l ? '' : 'off'; b.onclick = () => fireHand(i); });
}
function hideHands() { HP.on = false; $('#hands').hidden = true; }
function fireHand(i) { if (!HP.on || !HP.has[i] || HP.lock > 0 || paused) return; HP.on = false; snd.tag(); hush(); HP.cb(i); }
function stepHands(dt) {
  if ($('#hands').hidden) return; HP.T += dt; HP.lock -= HP.on ? dt : 0;
  for (const i of [0, 1, 2]) {
    if (!HP.has[i]) continue; const b = $(HB[i]), want = i > 1 ? P.both : P.up[i] && !P.up[1 - i]; b.classList.toggle('wait', HP.on && HP.lock > 0);
    if (HP.on) { if (!want) HP.arm[i] = 1; HP.t[i] = clamp(HP.t[i] + (HP.arm[i] && want && HP.lock <= 0 ? dt / .95 : -dt * 2)); }
    const demo = HP.on && HP.lock <= 0 && !HP.t[i] ? .22 + .22 * Math.sin(HP.T * 4 + i * 2) : 0, q = Math.round(Math.max(HP.t[i], demo) * 24); if (q !== HP.q[i]) { HP.q[i] = q; b.firstChild.innerHTML = armUp(i, q / 24); } b.lastChild.style.width = HP.t[i] * 100 + '%';
    if (HP.on && HP.t[i] >= 1) { fireHand(i); return; }
  }
}

/* ===== 3. 主角：手腳跟着玩家的骨架動 ===== */
const RED = 0xd5243b, UPV = new T.Vector3(0, 1, 0), v3 = new T.Vector3(), GW = {}, gw = n => GW[n] ??= (() => { const g = geo(n); g.computeBoundingBox(); const b = g.boundingBox; return Math.max(b.max.x - b.min.x, b.max.y - b.min.y); })();
const hero = (() => {
  const g = new T.Group(), tint = gum({ rim: 0xff9a80, shine: 34, spec: 0x3a3a3a }), limb = gum({ rim: 0xff9a80 }); g.visible = false; sceneRun.add(g);
  const body = new T.Mesh(geo('rbc'), tint); g.add(body); const rod = merge([{ g: cyl(.21, .21, 1, 14), c: 0xffffff, p: [0, .5, 0] }]), knob = merge([{ g: BS, c: 0xffffff, s: .22 }]);
  const glove = merge([{ g: B, c: 0xfff6ea, s: [.4, .42, .3] }, { g: B, c: 0xfff6ea, p: [.3, -.08, .1], s: [.16, .2, .15] }, { g: new T.TorusGeometry(.24, .08, 8, 18), c: 0xffd23e, p: [0, -.34, 0], r: [Math.PI / 2, 0, 0] }]);
  const boot = merge([{ g: B, c: 0x18b7a6, s: [.34, .3, .5], p: [0, -.05, .16] }, { g: new T.TorusGeometry(.24, .08, 8, 18), c: 0xffd23e, p: [0, .18, 0], r: [Math.PI / 2, 0, 0] }]);
  const mk = (q, m = limb) => { const o = new T.Mesh(q, m); g.add(o); return o; }, chain = end => ({ a: mk(rod), b: mk(rod), k0: mk(knob), k: mk(knob), e: mk(end, SOLID), d1: new T.Vector3(0, -1, 0), d2: new T.Vector3(0, -1, 0) });
  const arms = [chain(glove), chain(glove)], legs = [chain(boot), chain(boot)]; arms[1].e.scale.x = -1; const orbit = n => [...Array(10)].map(() => { const m = mesh(n); m.scale.setScalar(.3); g.add(m); return m; });
  const face = new T.Mesh(new T.CircleGeometry(1, 40), faceMat); face.position.z = 1.15; face.renderOrder = 5; face.visible = false; g.add(face);
  return { g, tint, limb, body, arms, legs, face, o2: orbit('o2'), co2: orbit('co2'), n: 0, c: 0, x: 0, y: 0, rz: 0, fill: 1, bs: 1.45, size: 1, hand: [{ x: 0, y: 0 }, { x: 0, y: 0 }] };
})();
/* 每過一關，血仔多一頂帽子；骨架關卡會隨機戴出來。[模型, 名稱, 闊度, 底部高度, 前後, 倒轉] */
const HATS = { oxygen: ['o2', "Oxygen Antenna", 1.5, 1.35, 0], immune: ['platelet', "Platelet Clip", 1.2, .95, .9], digest: ['corn', "Sweetcorn Hat", 1.5, 1.2, 0], dna: ['glucose', "Sugar Hat", 1.4, 1.25, 0], nerve: ['bowl', "Soup Bowl Helmet", 2.9, .75, 0, 1], kidney: ['toilet', "Toilet Helmet", 1.6, 1.2, 0], brain: ['brainhat', "Brain Hat", 2.3, .8, 0], virus: ['foam', "Bubble Wig", 2.5, .75, 0], eye: ['eyeball', "Eyeball Hat", 1.8, 1.15, 0], ear: ['muffs', "Earmuffs", 3.5, -.6, 0], power: ['star5', "Champion Star", 1.5, 1.2, .2], bone: ['bone', "Bone Clip", 2.1, 1.05, .8], marrow: ['chef', "Chef's Hat", 1.9, 1.15, 0], liver: ['enz', "Star Clip", 1.3, 1.2, .2], flora: ['poo', "Poo Hat", 1.8, 1.2, 0], finale: ['cake', "Cake Hat", 2.2, 1.2, 0] };
GEO.brainhat = () => organs.brain[0].geometry.clone().center();
const hatOn = new T.Mesh(geo('o2'), SOLID); hero.g.add(hatOn); let wearing = '';
function fitHat(m, k, s = 1) { const [n, , w, y, z, flip] = HATS[k]; m.geometry = geo(n); if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox, q = w / (b.max.x - b.min.x) * s; m.material = n === 'brainhat' ? hatMat : SOLID; m.scale.setScalar(q); m.rotation.z = flip ? Math.PI : 0; m.position.set(0, y * s + (flip ? b.max.y : -b.min.y) * q, z * s); }
const hatMat = gum({ rim: 0xffd0dc });
function pickHat() { const own = LEVELS.filter(l => store.stars[l.id] && HATS[l.id]).map(l => l.id); wearing = own.length ? pick(own) : ''; hatOn.visible = !!wearing; if (wearing) fitHat(hatOn, wearing); }
/* 換主角外形；real＝貼上玩家真臉 */
function skin(n = 'rbc', col = RED, real = false, size = 1) { hero.name = n; hero.body.geometry = geo(n); hero.bs = 2.9 / gw(n); hero.limb.color.setHex(col); hero.face.visible = real; hero.face.scale.setScalar(real ? 1.02 : 1); hero.size = size; hero.n = hero.c = 0; hero.fill = 1; }
function place(c, S, l1, l2) { c.a.position.copy(S); c.a.quaternion.setFromUnitVectors(UPV, c.d1); c.a.scale.set(1, l1, 1); c.k0.position.copy(S); v3.copy(S).addScaledVector(c.d1, l1); c.b.position.copy(v3); c.k.position.copy(v3); c.b.quaternion.setFromUnitVectors(UPV, c.d2); c.b.scale.set(1, l2, 1); c.e.position.copy(v3).addScaledVector(c.d2, l2); }
const aimTo = (d, x, y, z, k, dt) => { d.set(damp(d.x, x, k, dt), damp(d.y, y, k, dt), damp(d.z, z, k, dt)); if (d.lengthSq() < 1e-4) d.set(0, -1, 0); d.normalize(); };
function heroStep(dt) {
  const h = hero, a = P.asp, tx = R.ctl ? R.ctl[0] : P.move * (R.range ?? 4.6), ty = R.ctl ? R.ctl[1] : .1 - P.duck * 3.3 + (R.air || 0); if (P.jump && !R.ctl) R.vj = 9; if (R.vj !== undefined) { R.air = Math.max(0, (R.air || 0) + R.vj * dt); R.vj -= 24 * dt; if (R.air <= 0) { R.air = 0; R.vj = undefined; } }
  h.vx = tx - h.x; h.x = damp(h.x, tx, 9, dt); h.y = damp(h.y, ty, 11, dt); const tilt = P.seen ? clamp(-Math.atan2(P.y[12] - P.y[11], (P.x[12] - P.x[11]) * a), -.6, .6) : 0; h.rz = damp(h.rz, tilt - clamp(h.vx * .05, -.2, .2), 8, dt); h.sz = damp(h.sz ?? 1, h.size, 5, dt);
  h.g.position.set(h.x, h.y + Math.sin(R.t * 3) * .08, R.heroZ || 0); h.g.scale.setScalar(h.sz); h.g.rotation.z = h.rz; h.body.rotation.y = clamp(h.vx * .1, -.4, .4); h.body.scale.set(h.bs * (1 + (R.fat || 0) * .35), h.bs * (1 - P.duck * .12), h.bs); if (h.face.visible) faceStep();
  for (const i of [0, 1]) {
    const s = i ? 1 : -1, A = h.arms[i], ok = P.seen && P.v[15 + i] > .15, dir = (p, q) => { const x = (P.x[q] - P.x[p]) * a, y = P.y[p] - P.y[q], l = Math.hypot(x, y) || 1; return [x / l, y / l]; }, d1 = ok ? dir(11 + i, 13 + i) : [s * .5, -.85], d2 = ok ? dir(13 + i, 15 + i) : [s * .3, -.95], cr = Math.cos(-h.rz), sr = Math.sin(-h.rz);
    aimTo(A.d1, d1[0] * cr - d1[1] * sr, d1[0] * sr + d1[1] * cr, .12, 18, dt); aimTo(A.d2, d2[0] * cr - d2[1] * sr, d2[0] * sr + d2[1] * cr, .2, 18, dt); place(A, new T.Vector3(s * 1.28, .12, .15), .95, .95); A.e.quaternion.setFromUnitVectors(UPV, A.d2);
    const L = h.legs[i], see = P.seen && P.v[25 + i] > .55 && P.v[27 + i] > .55, rn = Math.max(P.run, .25), k = Math.sin(R.t * (5 + rn * 14) + i * Math.PI) * rn, sq = P.duck, l1 = see ? dir(23 + i, 25 + i) : [s * (.15 + sq * .9), -1 + sq * .5], l2 = see ? dir(25 + i, 27 + i) : [s * (.05 - sq * .4), -1];
    aimTo(L.d1, l1[0], l1[1], see ? .1 : k, 14, dt); aimTo(L.d2, l2[0], l2[1], see ? -.1 : -.3 + k * .5, 14, dt); place(L, new T.Vector3(s * .55, -1.12, 0), .55, .55); L.e.quaternion.identity(); A.e.getWorldPosition(v3); h.hand[i].x = v3.x; h.hand[i].y = v3.y;
  }
  h.tint.color.setHex(0xffffff).lerp(dc.set(0x86506e), 1 - h.fill); if (h.name === 'rbc') h.limb.color.setHex(RED).lerp(dc.set(0x6a2238), 1 - h.fill);
  const ring = (L, n, r, sp, z) => L.forEach((m, i) => { m.visible = i < n; const t = R.t * sp + i / Math.max(1, n) * TAU; m.position.set(Math.cos(t) * r, Math.sin(t) * r * .42 + .2, Math.sin(t) * -1.6 + z); m.rotation.y = R.t * 2 + i; }); ring(h.o2, h.n, 2.15, 1.1, 0); ring(h.co2, h.c, 2.5, -.9, 0);
}

/* ===== 4. 額外模型 ===== */
const box = (w, h, d, r = .16) => new T.BoxGeometry(w, h, d);
Object.assign(GEO, {
  bowl: () => merge([{ g: new T.SphereGeometry(1.5, 32, 16, 0, TAU, Math.PI / 2, Math.PI / 2), c: 0x3f7fd6 }, { g: new T.TorusGeometry(1.5, .13, 10, 40), c: 0xf4f7ff, r: [Math.PI / 2, 0, 0] }, { g: cyl(1.42, 1.42, .06, 36), c: 0xffa63e, p: [0, -.03, 0] }, { g: B, c: 0xff6b4a, s: .28, p: [-.4, .1, .5] }, { g: B, c: 0x5cc46a, s: .22, p: [.5, .08, .3] }, face(1.45, 1.1, 'smile', -.62)]),
  toilet: () => merge([{ g: B, c: 0xffffff, s: [1.15, .8, 1.2], p: [0, -.35, .3] }, { g: new T.TorusGeometry(.85, .22, 12, 36), c: 0xf0f6ff, p: [0, .2, .35], r: [Math.PI / 2, 0, 0] }, { g: cyl(.55, .75, 1.1, 24), c: 0xf2f4ff, p: [0, -1.15, .2] }, { g: box(1.9, 1.6, .7), c: 0xffffff, p: [0, 1.05, -.75] }, { g: box(2.05, .22, .85), c: 0xe3ecff, p: [0, 1.92, -.75] }, { g: B, c: 0xffd23e, s: .16, p: [.6, 1.5, -.35] }, face(1.35, 1, 'smile', -.35)]),
  tap: () => merge([{ g: cyl(.22, .22, 1.6, 18), c: 0xc9d6e6, p: [0, .2, 0] }, { g: new T.TorusGeometry(.5, .2, 12, 24, Math.PI), c: 0xc9d6e6, p: [.5, 1, 0] }, { g: cyl(.24, .2, .4, 18), c: 0xaebfd4, p: [1, .8, 0] }, { g: B, c: 0xff6b5e, s: [.45, .16, .16], p: [0, 1.75, 0] }]),
  paste: () => merge([{ g: cyl(.42, .5, 1.6, 20), c: 0xffffff }, { g: cyl(.2, .2, .35, 14), c: 0x5fb8ff, p: [0, 1, 0] }, { g: cyl(.52, .52, .5, 20), c: 0xff6b7a, p: [0, -.2, 0] }, face(.55, .5, 'smile', -.2)]), ice: () => merge([{ g: box(1.4, 1.4, 1.4), c: 0xbdefff }, face(.75, .7, 'smile', 0)]), butter: () => merge([{ g: box(1.9, .9, 1.1), c: 0xffe07a }, face(.6, .55, 'smile', 0)]),
  boxing: () => merge([{ g: B, c: 0xff3b4e, s: [.9, .85, .85] }, { g: B, c: 0xff3b4e, s: [.34, .5, .4], p: [.72, -.05, .3] }, { g: cyl(.52, .58, .5, 20), c: 0xffffff, p: [0, -.85, 0] }]), foam: () => merge([{ g: B, c: 0xffffff, s: .8 }, { g: B, c: 0xe8fbff, s: .55, p: [.6, .3, .1] }, { g: B, c: 0xffffff, s: .5, p: [-.55, .35, .1] }, { g: B, c: 0xf2fdff, s: .45, p: [.1, -.55, .3] }]),
  sun: () => merge([{ g: B, c: 0xffd23e, s: 1.1 }, ...[...Array(10)].map((_, i) => { const a = i / 10 * TAU; return { g: new T.ConeGeometry(.24, .7, 10), c: 0xffb020, p: [Math.cos(a) * 1.6, Math.sin(a) * 1.6, 0], r: [0, 0, a - Math.PI / 2] }; }), face(1.05, 1.2, 'smile', 0)]), moon: () => merge([{ g: B, c: 0x9fb4e8, s: 1.2 }, { g: B, c: 0x7f96d0, s: .25, p: [-.5, .5, .9] }, face(1.15, 1.1, 'smile', -.1)]),
  star5: () => merge([...[...Array(5)].map((_, i) => { const a = i / 5 * TAU + Math.PI / 2; return { g: new T.ConeGeometry(.42, 1, 12), c: 0xffd23e, p: [Math.cos(a) * .72, Math.sin(a) * .72, 0], r: [0, 0, a - Math.PI / 2] }; }), { g: B, c: 0xffd23e, s: [.72, .72, .45] }, face(.45, .7, 'smile', 0)]),
  chef: () => merge([{ g: cyl(1, .95, .9, 28), c: 0xffffff }, { g: B, c: 0xffffff, s: [.85, .7, .85], p: [-.55, .8, 0] }, { g: B, c: 0xffffff, s: [.85, .75, .85], p: [.55, .8, 0] }, { g: B, c: 0xffffff, s: [.9, .8, .9], p: [0, 1, .1] }]), pot: () => merge([{ g: cyl(1.7, 1.5, 1.7, 36), c: 0x5b6b86 }, { g: new T.TorusGeometry(1.7, .16, 10, 40), c: 0xdfe7f5, p: [0, .85, 0], r: [Math.PI / 2, 0, 0] }, { g: cyl(1.6, 1.6, .08, 36), c: 0xe0364a, p: [0, .82, 0] }, { g: B, c: 0xdfe7f5, s: [.35, .18, .18], p: [-1.95, .3, 0] }, { g: B, c: 0xdfe7f5, s: [.35, .18, .18], p: [1.95, .3, 0] }, face(1.62, 1.1, 'smile', -.25)]),
  hole: () => merge([{ g: B, c: 0x7a0c22, s: [.92, .8, .2] }, { g: new T.TorusGeometry(.95, .2, 12, 40), c: 0xff8f86, s: [1, .87, .9] }, ...[0, 1, 2, 3, 4, 5, 6].map(i => ({ g: B, c: 0xff8f86, s: [.3, .22, .2], p: [Math.cos(i * .9) * 1.05, Math.sin(i * .9) * .9, 0] })), { g: B, c: 0xd0203c, s: [.6, .5, .28], p: [0, -.05, .05] }]),
  triB: () => merge([{ g: new T.CylinderGeometry(1.25, 1.25, .7, 3), c: 0xffd9a0, r: [Math.PI / 2, 0, 0], p: [0, -.2, 0] }, face(.45, .8, 'smile', -.15)]), sqB: () => merge([{ g: box(1.8, 1.8, .7), c: 0xe8b8ff }, face(.42, .8, 'smile', 0)]), cushion: () => merge([{ g: B, c: 0xffffff, s: [1, 1, .42] }]), pupil: () => merge([{ g: cyl(1, 1, .1, 48), c: 0x120a18, r: [Math.PI / 2, 0, 0] }]), irisR: () => merge([{ g: new T.TorusGeometry(1.7, .75, 18, 60), c: 0x3f9fd8, s: [1, 1, .5] }, { g: new T.TorusGeometry(2.55, .2, 10, 60), c: 0x24507a, s: [1, 1, .6] }, ...[...Array(24)].map((_, i) => { const a = i / 24 * TAU; return { g: B, c: 0x8fd4f5, s: [.5, .05, .1], p: [Math.cos(a) * 1.7, Math.sin(a) * 1.7, .36], r: [0, 0, a] }; })]),
  poo: () => merge([{ g: new T.TorusGeometry(.75, .42, 14, 32), c: 0x9a6236, p: [0, -.6, 0], r: [Math.PI / 2, 0, 0] }, { g: new T.TorusGeometry(.48, .36, 14, 32), c: 0xa76c3d, p: [0, -.05, 0], r: [Math.PI / 2, 0, 0] }, { g: B, c: 0xb47645, s: [.42, .45, .42], p: [0, .5, 0] }, { g: B, c: 0xb47645, s: [.2, .26, .2], p: [.08, .92, 0] }, face(1, .9, 'smile', -.3)]), banana: () => merge([{ g: tube([[-1.6, .5, 0], [-.7, -.25, 0], [.6, -.3, 0], [1.6, .45, 0]], .42, 28), c: 0x9a6236 }, { g: B, c: 0x9a6236, s: .4, p: [-1.6, .5, 0] }, { g: B, c: 0x9a6236, s: .4, p: [1.6, .45, 0] }, face(.4, .8, 'smile', -.2)]), pebble: () => merge([[-.9, 0], [0, .15], [.9, -.05], [-.45, .75], [.5, .75]].map(([x, y]) => ({ g: B, c: 0x7a4a26, s: .42, p: [x, y, 0] })))
});

/* ===== 5. 場景工具 ===== */
const lungMesh = (() => { /* 心臟約三分之二在身體左邊；照鏡子時，自己的左邊就是畫面左邊 */
  const g = new T.Group(), lobes = new T.Mesh(blob((x, y, z) => { const X = Math.abs(x); let d = sdE(X, y, z, .5, -.8, 0, .4, .74, .32); d = smin(d, sdE(X, y, z, .42, -.45, 0, .27, .42, .24), .2); const notch = sdE(x, y, z, -.24, -1.02, .1, .33, .36, .5); d = Math.max(d, -notch); return d + .012 * Math.sin(y * 14) * Math.sin(X * 12); }, [-1.05, -1.7, -.5], [1.05, .1, .5], 54, 0xff8f9a), gum({ opacity: .6, rim: 0xffe2dc, rimP: 1.8, depthWrite: false }));
  const pipe = new T.Mesh(merge([{ g: tube([[0, .42, 0], [0, .1, 0], [0, -.24, 0]], .085, 20), c: 0xd8f0ee }, { g: tube([[0, -.2, 0], [-.2, -.42, 0], [-.42, -.62, 0]], .06, 16), c: 0xd8f0ee }, { g: tube([[0, -.2, 0], [.2, -.42, 0], [.42, -.62, 0]], .06, 16), c: 0xd8f0ee }, ...[0, 1, 2, 3].map(i => ({ g: new T.TorusGeometry(.09, .025, 8, 18), c: 0x8fd6d0, p: [0, .34 - i * .15, 0], r: [Math.PI / 2, 0, 0] }))]), SOLID);
  const heart = new T.Mesh(heartGeo(), gum({ rim: 0xffc0b0 })); heart.position.set(-.29, -1.02, .3); heart.rotation.z = -.55; heart.scale.setScalar(.2); lobes.renderOrder = 3; g.add(lobes, pipe, heart); g.visible = false; g.userData = { lobes, heart }; sceneRun.add(g); return g;
})();
const rings = [0, 1].map(() => { const m = new T.Mesh(geo('ring'), flat({ color: 0xffd23e, transparent: true, opacity: .9 })); m.visible = false; m.renderOrder = 4; sceneRun.add(m); return m; });
lights(sceneRun, 0x000000, 0x000000, 0x442a24);
const newR = () => ({ s: 0, t: 0, x: 0, y: 0, speed: 0, base: 0, beat: 0, phase: 0, bpm: 70, heart: false, boost: 0, inv: 0, shake: 0, hold: null, ents: [], q: [], secs: [], junk: [], pads: [], fogK: 'artery', bend: 0, view: 'ar', intro: 0, end: 1, okT: 0, fin: 0 });
const put = m => { sceneRun.add(m); R.junk.push(m); return m; };
const unit = (z = 1) => Cam.len(P.sw, z);
/* 以肩膀中心為原點，用肩膀闊度做單位；會隨玩家遠近自動調整，保證伸手摸得到 */
const near = (dx, dy, z = 1) => { const [kx, ky] = Cam.fit(); return Cam.world(clamp(P.ax + dx * P.sw / P.asp, .5 - .43 / kx, .5 + .43 / kx), clamp(P.ay - dy * P.sw, .5 - .34 / ky, .5 + .43 / ky), z); };
const handAt = (i, z = 1.8) => Cam.world(P.hand[i].x, P.hand[i].y, z);
const touch = (x, y, z, r) => { if (!P.seen) return -1; const [a, b] = project(x, y, z), k = P.sw * Cam.fit()[1] * H; let best = -1, bd = r; P.hand.forEach((h, i) => { if (h.v < .25) return; const [u, v] = Cam.px(h.x, h.y), d = Math.hypot(u - a, v - b) / k; if (d < bd) { bd = d; best = i; } }); return best; };
const hd = (i, dx, dy) => Math.hypot((P.hand[i].x - P.ax) * P.asp / P.sw - dx, (P.ay - P.hand[i].y) / P.sw - dy); /* 手與某點的距離（肩膀單位） */
const chest = () => P.gap < .62 && (P.hand[0].y + P.hand[1].y) / 2 > P.sy - P.sw * .35; /* 雙手在胸前合上 */
let signs = [];
const sign = (t, f, cls = '') => { const el = document.createElement('div'); el.className = 'sign ' + cls; el.innerHTML = '<span></span><i><b></b></i>'; el.firstChild.textContent = t; $('#pops').append(el); const o = { el, f, bar: el.querySelector('b'), set: s => { if (el.firstChild.textContent !== s) el.firstChild.textContent = s; } }; signs.push(o); return o; };
const figSign = (n, f, cls = 'figs') => { const o = sign('', f, cls); o.fixed = true; o.el.innerHTML = fig(n) + '<i><b></b></i>'; o.bar = o.el.querySelector('i b'); return o; };
const dropSign = o => { if (!o) return; o.el.remove(); signs = signs.filter(q => q !== o); };
/* 伸手可及的物件；w＝闊度（以肩膀為單位） */
function item(n, dx, dy, o = {}) {
  const e = add(n, Object.assign({ free: 1, dx, dy, w: .6, z: 1, r: (o.w || .6) * .5 + .2, hold: 0, hand: -1, p0: rnd(TAU), up(e, dt) {
    const k = e.k0 ? 1 : smooth(0, .3, e.t); if (!e.loose) { const [x, y] = near(e.dx, e.dy, e.z); e.x = x; e.y = y + Math.sin(R.t * 2.2 + e.p0) * .05 * unit(e.z); } e.m.scale.setScalar(Math.max(.001, e.w * unit(e.z) / gw(n) * k * (1 + .12 * (e.hand >= 0)) * (e.sq || 1)));
    e.hand = R.intro > 0 || R.fin || e.off ? -1 : touch(e.x, e.y, e.z, e.r); e.hold = e.hand >= 0 ? e.hold + dt : 0; if (e.on) e.on(e, dt); } }, o)); if (e.x === undefined || !o.x) { const [x, y] = near(dx, dy, e.z); e.x = o.x ?? x; e.y = o.y ?? y; } e.m.scale.setScalar(.001); return e;
}
/* 圓形掣：貼着身體周圍，用手按 */
function pad(dx, dy, txt, col, r = .42) { const m = put(new T.Mesh(geo('cushion'), gum({ rim: 0xffffff }))); m.material.color.setHex(col); const p = { dx, dy, m, r, col, hold: 0, hand: -1, tap: false, glow: 0, x: 0, y: 0 }; if (txt) p.s = sign(txt, () => [p.x, p.y, 1.4], 'pad'); R.pads.push(p); return p; }
function stepPads(dt) { for (const p of R.pads) { [p.x, p.y] = near(p.dx, p.dy, 1); p.m.position.set(p.x, p.y, 1); p.hand = R.intro > 0 || R.fin ? -1 : touch(p.x, p.y, 1, p.r + .16); const h = p.hold; p.hold = p.hand >= 0 ? p.hold + dt : 0; const nd = !R.wantP || p === R.wantP ? .09 : .34; /* 手只是經過錯的按鈕不算 */ if (p.hand < 0) p.used = 0; p.tap = !p.used && p.hold >= nd; if (p.tap) p.used = 1; /* 按過要先離開才可以再按 */ if (p.tap) p.glow = 1; p.glow = Math.max(p.lit ? .8 : 0, p.glow - dt * 2.5); p.m.scale.setScalar(p.r * unit(1) * (p.k || 1) * (1 + p.glow * .22)); p.m.material.emissive.setHex(p.col); p.m.material.emissiveIntensity = .05 + p.glow * .7; } }
/* 連擊：連續做對會累積，做錯清零；每十次有掌聲，紀錄會保存 */
const good = (n = 1) => { G.good += n; R.okT = R.t; if (n < .4) return; G.combo = (G.combo || 0) + 1; G.best = Math.max(G.best || 0, G.combo); if (G.combo % 10 === 0) { snd.star(2); const e = document.createElement('b'); e.className = 'pop good combo'; e.textContent = `Combo ${G.combo}!`; e.style.left = '50%'; e.style.top = '15%'; e.q = [-999, 0]; $('#pops').append(e); setTimeout(() => e.remove(), 1200); } }, bad = (n = 1) => { G.bad += n; G.combo = 0; };
const shakeIt = (v = 1) => { R.shake = v; };
function wrong(t, x = 0, y = 1, z = 0, p = "Think again!") { bad(); R.okT = R.t; shakeIt(.6); snd.nope(); if (t) say(t, 'worry'); pop(p, x, y, z, 'bad'); }
function done(t = "Done!") { if (R.fin) return; R.fin = 1; R.finT = 1.9; hint(); big(t, 'good'); snd.win(); }
function brief(title, line, f, sec = 4) { $('#fig').innerHTML = fig(f); $('#brief b').textContent = title; $('#brief span').textContent = line; $('#brief').hidden = false; R.intro = sec; snd.tag(); speak(title + ". " + line); }
/* 搞笑照片：只留在記憶體，離開頁面就消失 */
let snapQ = null; const snap = cap => { if (!snapQ && !(G.photos.length > 5)) snapQ = cap; };
function takeSnap() {
  const cap = snapQ; snapQ = null; if (!Cam.live || !R) return; const c = document.createElement('canvas'); c.width = 640; c.height = 360; const g = c.getContext('2d'), fly = R.view === 'fly', D = (x, w, src, sw, sh, mir, fx, fy, z) => { const k = Math.max(w / sw, 360 / sh) * z, dw = sw * k, dh = sh * k; let ox = clamp(w / 2 - fx * dw, w - dw, 0), oy = clamp(180 - fy * dh, 360 - dh, 0); g.save(); g.beginPath(); g.rect(x, 0, w, 360); g.clip(); if (mir) { g.translate(x * 2 + w, 0); g.scale(-1, 1); ox = clamp(w / 2 - (1 - fx) * dw, w - dw, 0); } g.drawImage(src, x + ox, oy, dw, dh); g.restore(); };
  try { const cv = renderer.domElement; if (fly) { D(0, 318, cv, cv.width, cv.height, 0, .5 + hero.x / 22, .5, 1.25); D(322, 318, Cam.src, Cam.vw, Cam.vh, 1, P.cx, P.sy, 1); } else D(0, 640, cv, cv.width, cv.height, 0, .5, .45, 1.06); G.photos.push({ c, cap }); snd.pop(); const f = $('#flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); } catch (e) { console.warn(e); }
}

/* 每格更新遊戲世界 */
function world(dt) {
  R.t += dt; U.uTime.value += dt; const pb = R.beat; R.beat += dt * R.bpm / 60; R.phase = R.beat % 1; if (R.heart && Math.floor(R.beat) !== Math.floor(pb)) snd.thump();
  const pulse = R.heart ? Math.exp(-R.phase * 4) : 0; wallU.uPulse.value = calm ? 0 : pulse; R.boost = Math.max(0, R.boost - dt); R.inv = Math.max(0, R.inv - dt); R.shake = Math.max(0, R.shake - dt * 2.4);
  R.speed = damp(R.speed, R.hold || R.intro > 0 ? 0 : R.base * (R.boost > 0 ? 2.1 : 1), R.hold ? 6 : 4, dt); R.s += R.speed * dt;
  while (R.secs.length && R.s > R.secs[0].s - 122) { const c = R.secs.shift(); if (c.s > 0) setWall(c.k, c.s); at(c.s - 4, () => { R.fogK = c.k; c.fn && c.fn(); }); }
  sceneRun.fog.color.lerp(dc.set(R.tint ?? WALL[R.fogK].fog), 1 - Math.exp(-1.6 * dt)); sceneRun.background.copy(sceneRun.fog.color);
  for (let i = R.q.length - 1; i >= 0; i--) { const [s, fn] = R.q[i]; if (R.s > s - (fn.lead ?? 0)) { R.q.splice(i, 1); fn(); } }
  const sh = calm ? 0 : R.shake * R.shake * .4, fly = R.view === 'fly';
  if (!fly || R.still) { cam.fov = R.fov || (R.view === 'ar' ? 50 : 62); cam.position.set(rnd(-sh, sh), rnd(-sh, sh), R.camZ || (R.view === 'ar' ? 12 : 9.5)); cam.rotation.set(0, 0, 0); }
  else { const kick = calm ? 0 : clamp((R.speed - 22) * .3, 0, 16); cam.fov = damp(cam.fov, (cam.aspect < .95 ? 84 : 62) + kick, 5, dt); cam.position.set(damp(cam.position.x, hero.x * .35, 6, dt) + rnd(-sh, sh), damp(cam.position.y, .7 + hero.y * .25, 6, dt) + rnd(-sh, sh), 9.5); cam.rotation.set(-.03, 0, 0); }
  cam.updateProjectionMatrix(); cam.updateMatrixWorld(); const bs = R.bend; U.uBx.value.set(12 * bs, .017, (R.s * .017) % TAU); U.uBy.value.set(7 * bs, .023, (R.s * .023) % TAU);
  if (fly) { heroStep(dt); hero.g.visible = !(R.inv > 0 && Math.floor(R.inv * 12) % 2); R.x = hero.x; R.y = hero.y; if (!R.still && Math.random() < dt * (R.boost > 0 ? 80 : 14)) puff(hero.x + rnd(-1, 1), hero.y + rnd(-1, 1), 1, R.boost > 0 ? 0x9ffff0 : 0xffd8cc, 1, 1.5, .5, .5); } else hero.g.visible = false;
  stepPads(dt);
  if (ST.face && P.face.seen && R.intro <= 0 && !R.sm) { R.smT = P.face.smile > .5 ? (R.smT || 0) + dt : 0; if (R.smT > .5) { R.sm = 1; G.smile = (G.smile || 0) + 1; G.good += .5; snd.star(2); const [x, y] = Cam.world(P.face.x, P.face.y, 1); puff(x, y, 1, 0xffe35e, 22, 8, .8); pop("Smile cell +1", x, y + 2, 1, 'good'); } } /* 笑一笑有獎 */
  if (R.intro <= 0 && !R.fin) { ST.step(dt); if (!R) return; const w = R.t - R.okT; if (w > 9 && !R.nag1 && ST.fig) { R.nag1 = 1; $('#coach').innerHTML = fig(ST.fig); $('#coach').hidden = false; } else if (w < 1 && R.nag1) { R.nag1 = 0; $('#coach').hidden = true; } if (w > (ST.patience || 40) && !R.fin) { say("I'll give you a hand here. Let's carry on!", 'smile'); done("OK, moving on!"); } if (R.t > (ST.max || 100) && R.view !== 'fly' && !R.fin) { say("You tried so hard! That's enough for this bit.", 'smile'); done("Full marks for effort!"); } }
  if (R.fin && (R.finT -= dt) <= 0 && R.fin < 2) { R.fin = 2; next(); }
  for (let i = R.ents.length - 1; i >= 0; i--) { const e = R.ents[i]; if (!e.live) { R.ents.splice(i, 1); continue; } e.t += dt; const z = e.free ? e.z : -(e.s - R.s); if (e.up) e.up(e, dt, z); e.m.position.set(e.x, e.y, e.free ? e.z : z); if (e.spin) e.m.rotation.y += e.spin * dt; if (!e.free && z > 13) kill(e); }
  if (ST.each) ST.each(dt); showVid(R.view === 'ar' ? 1 : R.view === 'cut' ? 2 : 0, R.vz ?? -1);
  P.hand.forEach((h, i) => { const r = rings[i], on = !fly && P.seen && h.v > .25 && ST.hands !== false; r.visible = on; if (!on) return; const [x, y] = Cam.world(h.x, h.y, 1.8); r.position.set(x, vidU.uFlip.value > .5 ? -y : y, 1.8); r.scale.setScalar(Cam.len(P.sw * .22, 1.8) * (1 + .06 * Math.sin(R.t * 6))); });
  stepDrift(dt); stepParticles(dt, R.speed); wallU.uS.value = R.s; wallU.fogColor.value.copy(sceneRun.fog.color).convertLinearToSRGB(); wallU.fogNear.value = sceneRun.fog.near; wallU.fogFar.value = sceneRun.fog.far; pts.material.uniforms.uH.value = H * dpr * .9;
  for (const o of signs) { const [x, y, z] = o.f(), [a, b, ok] = project(x, y, z), fixed = o.el.classList.contains('pad') || o.fixed, w2 = o.el.classList.contains('card') || o.el.classList.contains('bin') ? o.el.offsetWidth / 2 + 8 : 0; o.el.style.transform = `translate(${w2 ? clamp(a, w2, Math.max(w2, W - w2)) : a}px,${b}px) translate(-50%,-50%) scale(${fixed ? 1 : clamp(26 / (cam.position.z - z), .35, 1.1)})`; o.el.style.opacity = ok && z > -75 ? 1 : 0; }
}
/* 隧道或背景 */
function tunnel(k, o = {}) { Object.assign(R, { fogK: k, view: 'cut', base: 4 }, o); setWall(k, 0, true); R.useWall = true; }
/* 路口：用知識選路 */
function fork(s, q, okName, noName, why, then) {
  const okL = Math.random() < .5, names = okL ? [okName, noName] : [noName, okName], g = new T.Group(), gates = [-1, 1].map(k => { const m = new T.Mesh(geo('sparkRing'), gum({ rim: 0xffffff })); m.position.x = k * 5; m.scale.setScalar(.56); g.add(m); return m; });
  g.add(new T.Mesh(blob((x, y, z) => sdE(x, y, z, 0, 0, 0, 1.15, 11, 2.4) + .14 * Math.sin(y * 1.7) * Math.sin(z * 2), [-1.5, -11, -2.8], [1.5, 11, 2.8], 60, 0xe0506a), gum({ rim: 0xffa090 })));
  const fn = () => add('fork', { obj: g, s, t2: 0, cool: 0, S: null, ok: okL ? 0 : 1, up(e, dt, z) {
    if (!e.S && z > -80 && !e.done) e.S = names.map((n, i) => sign(n, () => [e.x + (i ? 5 : -5), 4.6, -(e.s - R.s)])); if (z > 2 && e.S) { e.S.forEach(dropSign); e.S = null; }
    if (e.done || z < -15) return; if (R.hold !== e) { R.hold = e; say(q, 'wow', 9); } e.cool -= dt; hint("Step left or right and stay there"); const k = hero.x > 2.3 ? 1 : hero.x < -2.3 ? 0 : -1; if (k !== e.k) { e.k = k; e.t2 = 0; } e.t2 = k < 0 || e.cool > 0 ? 0 : e.t2 + dt / 1.1; if (e.S) e.S.forEach((o, i) => o.bar.style.width = (i === k ? clamp(e.t2) * 100 : 0) + '%'); gates.forEach((m, i) => m.scale.setScalar(damp(m.scale.x, i === k ? .66 : .56, 8, dt)));
    if (e.t2 >= 1) { if ((k === 0) === okL) { e.done = 1; R.hold = null; R.boost = 1; R.speed = 40; hint(); snd.open(); good(2); pop("Correct!", hero.x, 2.6, 0, 'good'); then && then(); } else { e.cool = 2; e.t2 = 0; wrong(why, hero.x, 2.6, 0); } } } }); fn.lead = 122; at(s, fn);
}
/* AR 帽子：戴在頭上 */
function hatAt(m, w = .95, up = .55) { const F = P.face, S = P.sw, x = P.x[0], y = P.y[0] - S * up, [a, b] = Cam.world(x, y, .8); m.visible = P.seen; m.position.set(a, b, .8); m.scale.setScalar(w * unit(.8) / (m.userData.w ||= (() => { m.geometry.computeBoundingBox(); const q = m.geometry.boundingBox; return q.max.x - q.min.x; })())); m.rotation.z = clamp(-Math.atan2(P.y[8] - P.y[7], (P.x[8] - P.x[7]) * P.asp), -.6, .6); m.rotation.y = F.yaw * .8; }

/* ===== 6. 封面、地圖、讀書、問答、結果 ===== */
const floaters = [...Array(16)].map((_, i) => { const m = mesh(['rbc', 'o2', 'platelet', 'co2', 'rbc', 'o2'][i % 6]); m.userData = { x: rnd(-26, 26), y: rnd(-13, 13), z: rnd(-16, -7), p: rnd(TAU), mol: [1, 3, 5].includes(i % 6) }; m.scale.setScalar([1.2, .8, .8, .7, 1, .7][i % 6] * rnd(.7, 1.2)); sceneHub.add(m); return m; });
const show = new T.Group(); sceneHub.add(show); let showT = 0, hubT = 0;
function show3d(list) { show.clear(); showT = 0; list.forEach(([n, x, y, w, r = 0]) => { const m = mesh(n); m.position.set(x, y, 0); m.scale.setScalar(w / gw(n)); m.userData = { r, y }; show.add(m); }); }
function stepHub(dt) {
  hubT += dt; U.uBx.value.set(0, 0, 0); U.uBy.value.set(0, 0, 0); U.uTime.value += dt; cam.fov = 36; cam.rotation.set(0, 0, 0); const tall = cam.aspect < .95, title = mode === 'title', body = !title && ST && ST.body && ST.body(), D = body || title ? 19.8 / 2 / Math.tan(18 * Math.PI / 180) / .93 : 26; cam.position.set(0, 0, D); cam.updateProjectionMatrix();
  const hh = D * Math.tan(18 * Math.PI / 180), hw = hh * cam.aspect, ask = ST && ST.id === 'quiz', left = ST && ST.id === 'read'; hubG.visible = !!body; show.visible = !body && !title; if (title) COVER.step(dt, hw, hh, tall, COVER.mid); const bx = left ? -.64 : .56;
  hubG.position.set(tall ? 0 : hw * bx, tall ? hh * .3 : -.2, 0); hubG.scale.setScalar(tall ? .55 : left ? .92 : 1); hubG.rotation.y = Math.sin(hubT * .6) * .2; const on = LV ? LV.at : '';
  for (const k in organs) for (const m of organs[k]) { const s = m.userData.s ?? 1, hot = k === on || (on === 'all' && ((hubT * 2) | 0) % Object.keys(organs).length === Object.keys(organs).indexOf(k)); m.scale.setScalar(s * (hot ? 1.06 + .06 * Math.sin(hubT * 5) : 1)); if (m.material.emissive) { m.material.emissive.setHex(0xff3a20); m.material.emissiveIntensity = hot ? .25 + .2 * Math.sin(hubT * 5) : 0; } }
  floaters.forEach(m => { const u = m.userData; u.x += dt * .35; if (u.x > 28) u.x = -28; m.position.set(u.x, u.y + Math.sin(hubT * .5 + u.p) * .8, u.z); m.visible = title ? tall || u.x > -2 : body ? tall || u.x > (left ? -40 : -5) : !u.mol; m.rotation.set(Math.sin(hubT * .4 + u.p) * .4, Math.sin(hubT * .3 + u.p) * .6, hubT * .1 + u.p); });
  showT = Math.min(1, showT + dt * 2.5); show.position.set(ask || tall ? 0 : -hw * .64, ask ? -hh * .02 : tall ? hh * .66 : hh * .04, 0); show.scale.setScalar((tall ? .55 : ask ? .82 : Math.min(1, hw / 13)) * smooth(0, .7, showT) * (1 + .25 * Math.sin(showT * Math.PI)));
  const res = ST && ST.id === 'result'; if (res) { show.position.set(tall ? 0 : hw * .66, tall ? -hh * .28 : hh * .2, 0); show.scale.multiplyScalar(tall ? 1 : .92); }
  show.children.forEach((m, i) => { if (res) { m.rotation.y = Math.sin(hubT * 1.1) * .45; m.position.y = m.userData.y + Math.sin(hubT * 3) * .12; return; } m.rotation.y = m.userData.r + Math.sin(hubT * .9 + i) * .4; m.position.y = m.userData.y + Math.sin(hubT * 1.6 + i * 1.4) * .18; });
}
const CHAP = ['', "Bike Day", "Sick Day", "Concert and Sports Day", "Body Repair Crew", "Birthday Party"], LEVELS = [];
const page = (cls, h) => { const p = $('#page'); p.className = cls; p.hidden = false; p.innerHTML = h; return p; };
const CAL = { id: 'cal', init() { R.view = 'ar'; this.ok = this.hold = 0; guide.hidden = false; say(cam.aspect < .95 ? "Turn your device sideways for more fun! Step into the dotted line, like a mirror." : "Step into the dotted line, like looking in a mirror.", 'smile', 12); }, hands: false, patience: 999,
  step(dt) {
    const s = guide.firstChild; let m = ''; if (!P.seen) m = "Stand in front of the camera"; else if (P.sw > .46 || P.y[0] < .05) m = "Too close! Step back a bit"; else if (P.cx < .3) m = "Step to the right"; else if (P.cx > .7) m = "Step to the left"; else if (P.v[23] < .5 && R.t < 12) m = "Step back so I can see your waist";
    if (m) this.ok = Math.max(0, this.ok - dt * 2); else this.ok += dt; const okk = this.ok > .8; s.style.stroke = okk ? '#5ff0d8' : '#fff6ea'; if (!okk) { hint(m || "Perfect. Hold still"); this.hold = 0; return; }
    if (!P.both) P.setBase(); hint("Both hands up to start!", true); this.hold = P.both ? this.hold + dt : 0; if (this.hold > .5) { snd.win(); ready = true; go(MAP); } } };
let cur = 0, played = 0, rested = 0;
const MAP = { id: 'map', hub: true, song: 'hub', body: () => true, init() { LV = LEVELS[cur]; this.draw(); }, step() { },
  draw() {
    LV = LEVELS[cur]; const st = store.stars[LV.id] || 0, rest = played && played % 3 === 0 && rested !== played; if (rest) rested = played; const hook = rest ? `You've played ${played} levels! Drink some water and look far away for twenty seconds before you go on.` : LV.hook; page('map', `<div class="no">Part ${LV.ch}: ${CHAP[LV.ch]}</div><h2><small>Level ${cur + 1}</small>${esc(LV.name)}</h2><p>${esc(hook)}</p><div class="big">${[1, 2, 3].map(i => starSvg(i <= st)).join('')}</div><div class="dots">${LEVELS.map((l, i) => `<i class="${i === cur ? 'on' : store.stars[l.id] ? 'ok' : ''}"></i>`).join('')}</div>`);
    speak(`Level ${cur + 1}. ${LV.name}. ${hook}`); askHands({ L: "Back", R: "Next", B: "Go!", cls: 'three' }, i => { if (i === 2) startLevel(cur); else { cur = (cur + (i ? 1 : LEVELS.length - 1)) % LEVELS.length; snd.whoosh(); this.draw(); } }, .5);
  } };
const READ = { id: 'read', hub: true, song: 'hub', body: () => READ.i === 0, init() { this.i = 0; this.draw(); }, step() { },
  draw() {
    const i = this.i, N = LV.pages.length, d = i ? LV.pages[i - 1] : { h: LV.name, p: LV.story }; const p = page('', `<div class="no">${i ? `Fact ${i} of ${N}` : "Story"}</div><h2></h2><p></p>${d.k ? "<div class=\"key\"><small>Remember! You will need this</small><span></span></div>" : ''}`);
    p.children[1].textContent = d.h; p.children[2].textContent = d.p; if (d.k) p.querySelector('.key span').textContent = d.k; if (i) show3d(d.m); speak(d.h + ". " + d.p + (d.k ? ". Remember: " + d.k : ''));
    askHands({ L: i ? "Back" : store.stars[LV.id] ? "Skip to play" : '', R: i < N ? "Next" : "Let's play!" }, k => { if (!k && !i) return next(); if (!k) this.i--; else if (i < N) this.i++; else return next(); snd.whoosh(); this.draw(); }, i ? 2.5 : 1.5);
  } };
const YES = ["Correct!", "Brilliant!", "Spot on!", "Clever!"], NOPE = ["So close!", "Oops!", "One to remember!"];
const QUIZ = { id: 'quiz', hub: true, song: 'hub', body: () => false, init() { this.i = 0; G.quiz = 0; this.wait = 0; this.draw(); }, step() { },
  draw() {
    const d = LV.quiz[this.i], p = page('ask', `<div class="no">Quiz ${this.i + 1}/${LV.quiz.length}</div><h2></h2><p class="why" hidden></p>`); p.children[1].textContent = d.q; show3d(d.m); speak(d.q + " Left hand: " + d.a[0] + ". Right hand: " + d.a[1]);
    askHands({ L: d.a[0], R: d.a[1], cls: 'quiz' }, k => { const ok = k === d.ok; if (ok) { G.quiz++; good(2); snd.win(); } else { bad(); snd.nope(); } $(HB[d.ok]).classList.add('ok'); if (!ok) $(HB[k]).classList.add('no'); const w = p.querySelector('.why'); w.hidden = false; w.innerHTML = '<b></b><span></span>'; w.firstChild.textContent = pick(ok ? YES : NOPE); w.lastChild.textContent = d.why; show.children.forEach(m => m.visible = false); speak(d.why, true); this.wait = 4.2 + em(d.why) * .11; }, 1.4);
  }, tick(dt) { if (this.wait > 0 && (this.wait -= dt) <= 0) { if (++this.i < LV.quiz.length) this.draw(); else go(RESULT); } } };
const RESULT = { id: 'result', hub: true, song: 'hub', body: () => false, init() {
    show.clear(); const acc = G.good / Math.max(1, G.good + G.bad), st = acc >= .8 ? 3 : acc >= .55 ? 2 : 1; this.st = st; played++; this.fresh = !store.stars[LV.id]; const old = (store.best ||= {})[LV.id] || 0; this.cb = G.best || 0; this.rec = old && this.cb > old ? " New record!" : old ? ` (record ${Math.max(old, this.cb)})` : ''; store.best[LV.id] = Math.max(old, this.cb); store.stars[LV.id] = Math.max(store.stars[LV.id] || 0, st); keep(); this.p = 0; snd.win(); this.draw(); }, step() { },
  draw() {
    const n = G.photos.length, all = LEVELS.every(l => store.stars[l.id]), lastLv = LV.id === LEVELS[LEVELS.length - 1].id;
    if (this.p === 0) { page('end', `<div class="tt"><h2>You did it!</h2><div class="big">${[1, 2, 3].map(i => starSvg(i <= this.st)).join('')}</div><div class="no">Today you are</div><h3>${esc(LV.badge[this.st - 1])}</h3><div class="no cb">Best combo ${this.cb}${this.rec}</div></div><div class="ph"></div>`); const b = $('.ph'); G.photos.slice(-2).forEach((f, i) => { const e = document.createElement('figure'); e.style.setProperty('--r', (i ? 4 : -4) + 'deg'); e.append(f.c); const c = document.createElement('figcaption'); c.textContent = f.cap; e.append(c); b.append(e); }); document.querySelectorAll('.big svg.y').forEach((e, i) => { e.style.animationDelay = i * .25 + 's'; setTimeout(() => snd.star(i), i * 250 + 100); }); speak("You did it! Today you are: " + LV.badge[this.st - 1], true); }
    else { page('end learn', `<div><h2>What you learned</h2><ul>${LV.learn.map(l => `<li>${esc(l)}</li>`).join('')}</ul></div><div class="hat"><small>${this.fresh ? "Reddy's new hat" : "Reddy's hat"}</small><b>${HATS[LV.id][1]}</b></div>`); show3d([['rbc', 0, 0, 5.6]]); const h = new T.Mesh(geo('o2'), SOLID); fitHat(h, LV.id, 5.6 / 2.9); h.userData = { r: 0, y: h.position.y, lock: 1 }; show.add(h); }
    if (this.p === 0) show.clear(); if (this.p === 1) speak("Today you learned: " + LV.learn.join(". ") + `. And Reddy gets a new hat: ${HATS[LV.id][1]}!`);
    askHands(this.p === 0 ? { L: "Play again", R: "What I learned" } : { L: "See photos", R: lastLv && all ? "Get certificate!" : "Next" }, k => { if (this.p === 0) { if (k) { this.p = 1; this.draw(); } else startLevel(cur); } else if (!k) { this.p = 0; this.draw(); } else if (lastLv && all) go(CERT); else { cur = (cur + 1) % LEVELS.length; go(MAP); } }, 1.6);
  } };
const CERT = { id: 'cert', hub: true, song: 'hub', body: () => false, init() { const s = LEVELS.reduce((a, l) => a + (store.stars[l.id] || 0), 0), f = G.photos && G.photos[G.photos.length - 1]; const p = page('end cert', `<div class="tt"><div class="no">Micron Voyage</div><h2>${s >= 40 ? "Honorary Doctor" : s >= 28 ? "Body Explorer" : "Junior Doctor"}</h2><div class="no">${s}/${LEVELS.length * 3} stars</div><h3>Certificate</h3></div><div class="ph"></div>`); if (f) { const e = document.createElement('figure'); e.append(f.c); const c = document.createElement('figcaption'); c.textContent = "The real me, honest!"; e.append(c); p.querySelector('.ph').append(e); } show3d([['king', 0, 0, 0.01]]); snd.win(); speak("Congratulations! You have travelled through the whole body. You are now a junior doctor!", true); askHands({ R: "Back to map" }, () => { cur = 0; go(MAP); }, 3); }, step() { } };

/* ===== 7. 流程 ===== */
let mode = 'title', paused = false, ST = null, LV = null, SEQ = [], si = -1, G = { photos: [] }, irisOn = null;
const startLevel = i => { cur = i; LV = LEVELS[i]; G = { good: 0, bad: 0, quiz: 0, photos: [], t0: performance.now() }; SEQ = [READ, ...LV.stages, QUIZ]; go(0); };
function cleanup() {
  if (R) { R.ents.forEach(e => { e.live = false; sceneRun.remove(e.m); }); R.junk.forEach(o => sceneRun.remove(o)); } R = null; signs = []; $('#pops').innerHTML = ''; pt.l.fill(0); setDrift(null); hint(); hideHands(); hush(); $('#dlg').hidden = $('#page').hidden = $('#brief').hidden = $('#lost').hidden = $('#coach').hidden = true;
  COVER.hide(); lungMesh.visible = hero.g.visible = false; rings.forEach(r => r.visible = false); guide.hidden = true; show.clear(); Cam.want = { pose: true, mask: false, face: false }; vidU.uFlip.value = vidU.uBlur.value = 0; vidU.uDim.value = 1; vidU.uFat.value.set(1, 1); lostT = 0;
}
function enter(to) {
  cleanup(); if (typeof to === 'number') { si = to; ST = SEQ[to]; } else { ST = to; si = -1; } mode = 'run'; R = newR(); if (ST.view) R.view = ST.view; $('#hub').hidden = true; $('#hud').hidden = false; $('#meters').innerHTML = ''; $('#panel').hidden = true; paused = false; vid.visible = false; if (ST.face) Cam.want.face = true;
  const inLv = si >= 0; $('#steps').hidden = !inLv; if (inLv) $('#steps').innerHTML = SEQ.map((_, i) => `<i class="${i === si ? 'on' : i < si ? 'ok' : ''}"></i>`).join('');
  sceneRun.fog.near = 26; sceneRun.fog.far = 118; if (ST.skin) skin(...ST.skin); else skin(); pickHat(); R.useWall = false; hero.x = hero.y = 0; ST.init(); wall.visible = R.useWall; Cam.want.mask = R.view === 'cut' || ST.id === 'breathe'; if (!ST.hub) { if (ST.title) brief(ST.title, ST.line, ST.fig, ST.sec || 4.2); sceneRun.fog.color.set(R.tint ?? WALL[R.fogK].fog); }
  document.body.dataset.s = ST.hub ? ST.id : R.view === 'fly' ? 'fly' : 'front'; $('#mini').hidden = ST.hub || R.view !== 'fly'; playSong(ST.song || 'flow'); if (ST.hub) $('#meters').innerHTML = '';
}
const next = (x, y) => go(si + 1, x, y);
function go(to, x = W / 2, y = H / 2) { if (irisOn) return; snd.boost(); irisOn = { t: 0, to, x, y, far: Math.hypot(W, H) }; }
function stepIris(dt) {
  const o = irisOn, e = $('#iris'); if (!o) return; o.t += dt; if (o.t > .55 && !o.sw) { o.sw = 1; enter(o.to); o.x = W / 2; o.y = H / 2; } const k = o.t < .55 ? 1 - smooth(0, .5, o.t) : smooth(.6, 1.15, o.t); if (o.t > 1.2) { irisOn = null; e.style.boxShadow = 'none'; e.style.width = e.style.height = 0; return; }
  e.style.left = o.x + 'px'; e.style.top = o.y + 'px'; e.style.width = e.style.height = k * o.far * 2 + 'px'; e.style.boxShadow = '0 0 0 300vmax #ff6b5e';
}
const guide = document.createElement('div'); guide.hidden = true; guide.style.cssText = 'position:fixed;inset:0;z-index:1;display:grid;place-items:end center;pointer-events:none';
guide.innerHTML = '<svg viewBox="0 0 400 400" style="height:90vh;fill:none;stroke-width:7;stroke-dasharray:4 17;stroke-linecap:round"><path d="M200 24c38 0 58 28 58 62s-22 66-58 66-58-32-58-66 20-62 58-62zM168 166c-52 8-88 22-94 74l-14 88c-3 22 26 28 32 6l22-74v140M232 166c52 8 88 22 94 74l14 88c3 22-26 28-32 6l-22-74v140"/></svg>'; document.body.append(guide);
const sheet = h => { $('#sheet').innerHTML = h; $('#panel').hidden = false; $('#panel').scrollTop = 0; };
function toTitle() { cleanup(); ST = LV = null; mode = 'title'; irisOn = null; $('#iris').style.boxShadow = 'none'; paused = false; vid.visible = false; $('#hud').hidden = $('#panel').hidden = true; $('#hub').hidden = false; Cam.want = { pose: false, mask: false, face: false }; playSong('hub'); }
function camSelect() { const sel = $('#cams'); if (!sel) return; (Cam.list.length ? Cam.list : [{ deviceId: '', label: "Default camera" }]).forEach((d, i) => { const o = new Option(d.label || "Camera " + (i + 1), d.deviceId); o.selected = d.deviceId === Cam.id; sel.add(o); }); sel.onchange = async () => { try { await Cam.start(sel.value); } catch { } }; }
function pauseGame() {
  if (mode !== 'run' || irisOn || paused) return; paused = true; hush(); try { speechSynthesis.pause(); speechSynthesis.resume(); } catch { }
  sheet(`<h2>Paused</h2><div class="btns"><button id="b1">Continue</button><button id="b4" class="soft">Skip this part</button><button id="b2" class="soft">Find my spot again</button><button id="b5" class="soft">Back to map</button><button id="b3" class="soft">Title screen</button></div><h3>Choose a level</h3><div class="btns skip">${LEVELS.map((l, i) => `<button class="soft" data-i="${i}">${i + 1} ${l.name}</button>`).join('')}</div><h3>Settings</h3><div class="btns"><button id="vo" class="soft">${VOICES[store.voice]}</button><select id="cams" aria-label="Choose camera"></select></div>`);
  camSelect(); const off = () => { paused = false; $('#panel').hidden = true; }; $('#b1').onclick = off; $('#b2').onclick = () => { off(); go(CAL); }; $('#b3').onclick = toTitle; $('#b5').onclick = () => { off(); go(MAP); }; $('#b4').onclick = () => { off(); if (si >= 0 && si < SEQ.length - 1) next(); else go(si >= 0 ? RESULT : MAP); }; $('#vo').onclick = voiceBtn; $('.skip').onclick = e => { const b = e.target.closest('button'); if (b) { off(); startLevel(+b.dataset.i); } };
}
function voiceBtn(e) { store.voice = (store.voice + 1) % 3; keep(); e.currentTarget.textContent = VOICES[store.voice]; if (store.voice) speak("Hi, I'm Reddy!", true); else hush(); }
const muteIcon = () => { $('#mute').innerHTML = save.mute ? ICON.off : ICON.on; }; $('#mute').onclick = () => { setMute(!save.mute); if (save.mute) hush(); keep(); muteIcon(); }; $('#pause').innerHTML = ICON.pause; $('#pause').onclick = pauseGame; muteIcon();
addEventListener('keydown', e => { if (e.key === 'Escape') { if (paused) $('#b1').click(); else pauseGame(); } else if (e.key === 'ArrowLeft') fireHand(0); else if (e.key === 'ArrowRight') { if (HP.on) fireHand(1); else if (si > 0 && !irisOn && !paused && si < SEQ.length - 1) next(); } else if (e.key === 'ArrowUp') fireHand(2); });
addEventListener('resize', resize); document.addEventListener('visibilitychange', () => { if (document.hidden) pauseGame(); });
$('#voice').textContent = VOICES[store.voice]; $('#voice').onclick = voiceBtn; $('#lang').onclick = () => { store.lang = LANG === 'en' ? 'zh' : 'en'; keep(); location.hash = store.lang; location.reload(); }; $('#src').onclick = () => { sheet(SOURCES); $('#b1').onclick = () => { $('#panel').hidden = true; }; };
$('#start').onclick = async () => {
  audioOn(); const b = $('#start'), er = $('#err'); er.hidden = true; b.disabled = true; b.firstChild.textContent = "Starting camera";
  try { await Cam.start(); cur = Math.max(0, LEVELS.findIndex(l => !store.stars[l.id])); go(CAL); }
  catch (e) { er.hidden = false; er.textContent = e.name === 'NotAllowedError' ? "The camera is blocked. Allow camera use, then press Start again. If you are inside the Claude app, open this page in Chrome or Safari instead." : e.name === 'NotFoundError' ? "No camera found. On a Mac you can plug in an iPhone with a USB cable and use it as the camera, then press Start again." : "The camera could not start (" + e.name + "). Close any other program that is using it, then press Start again."; }
  b.disabled = false; b.firstChild.textContent = "Start";
};

/* ===== 8. 主循環 ===== */
let last = 0, slow = 0, frames = 0, lostT = 0, hudT = 0;
function step(ts) {
  const raw = (ts - last) / 1000 || 0, dt = Math.min(.05, raw); last = ts; if (mode !== 'title') { Cam.tick(ts); P.update(dt); } stepIris(dt);
  if (mode === 'title' || !ST) { stepHub(dt); renderer.render(sceneHub, cam); return raw; }
  if (!paused) {
    if (dlgT > 0 && (dlgT -= dt) <= 0) $('#dlg').hidden = true;
    if (ST.hub) { stepHub(dt); if (!irisOn || irisOn.sw) { stepHands(dt); if (ST && ST.tick) ST.tick(dt); } }
    else {
      const gone = !irisOn && R.intro <= 0 && ST !== CAL && (!P.seen || (Cam.want.face && !ST.loose && !P.face.seen)); lostT = gone ? lostT + dt : 0; $('#lost').hidden = lostT < 1.4; if (lostT >= 1.4) $('#lost span').textContent = P.seen ? "Face the camera so I can see your whole face" : "Step back so I can see your head and both hands";
      if (R.intro > 0 && !irisOn && (R.intro -= dt) <= 0) { $('#brief').hidden = true; R.okT = R.t; if (ST.begin) ST.begin(); } if (lostT < 1.4) world(dt);
    }
    if (!$('#mini').hidden) drawMini($('#mini'));
    if ((hudT += dt) > .1 && R && ST.hud) { hudT = 0; const m = ST.hud(), b = $('#meters'); if (G.combo >= 5) m.push(["Combo", G.combo + "", G.combo % 10 / 10, '#ffe35e']); if (b.children.length !== m.length) b.innerHTML = m.map(() => '<div><span></span><span></span><i><b></b></i></div>').join(''); m.forEach(([n, v, p, c = '#8ff4ff'], i) => { const e = b.children[i]; e.children[0].textContent = n; e.children[1].textContent = v; e.children[2].hidden = p === undefined; const q = e.querySelector('b'); q.style.width = clamp(p || 0) * 100 + '%'; q.style.background = c; }); }
  }
  if (ST && ST.hub) renderer.render(sceneHub, cam); else if (R) { renderer.render(sceneRun, cam); if (snapQ) takeSnap(); } return raw;
}
function frame(ts) { requestAnimationFrame(frame); const raw = step(ts); if (raw < .2) { frames++; if (raw > .028) slow++; if (frames > 90) { if (slow > 45 && dpr > .75) { dpr = Math.max(.75, dpr * .8); renderer.setPixelRatio(dpr); resize(); } frames = slow = 0; } } }
function boot() {
  resize(); buildBody(); if (!window.CAM_SIM || !window.CAM_SIM.manual) requestAnimationFrame(frame);
  const todo = ['rbc', 'o2', 'co2', 'rbcPlain', 'leaflet', 'plaque', 'muscle', 'muscleSad', 'heart', 'sparkRing', 'ring', 'macro', 'coccus', 'rod', 'spiral', 'soma', 'broccoli']; (function prep() { if (todo.length) { geo(todo.shift()); setTimeout(prep, 30); } })();
  Cam.load(p => { $('#start i').style.width = p * 100 + '%'; $('#start span').textContent = `Loading camera brain ${Math.round(p * 100)}%`; }).then(() => { const b = $('#start'); b.disabled = false; b.innerHTML = "<span>Start</span>"; }).catch(e => { console.error(e); $('#start span').textContent = "Cannot start"; $('#err').hidden = false; $('#err').textContent = "The camera models did not load. Check your internet connection, then refresh the page."; });
}

// 聲音：叫聲用真貓錄音（voices.js，CC0），其餘用物理模型即場合成。每隻貓固定一把聲，每一聲都唔會一模一樣
(() => {
const N = window.Neko, { clamp, lerp } = N, TAU = Math.PI * 2, R = Math.random, rr = (a, b) => a + R() * (b - a), pick = a => a[R() * a.length | 0];
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const pts = (P, u) => { if (u <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (u <= P[i][0]) { const a = P[i - 1], b = P[i], t = (u - a[0]) / (b[0] - a[0] || 1); return a[1] + (b[1] - a[1]) * t * t * (3 - 2 * t); } return P[P.length - 1][1]; };

// ============================================================ 發聲模型
// 聲帶（諧波）→ 口腔（共振峰跟住口形郁）→ 氣聲。f 音高倍數、o 開口、b 舌位（1 = i，0 = u）、e 音量
const Y = N.syn = {};
Y.prof = { f0: 560, tract: 1, rasp: .15, breath: .12, vib: .012, len: 1, lift: 0 };
Y.voice = (sr, s, P = Y.prof) => {
  const d = s.d * P.len, n = Math.ceil((d + .06) * sr), out = new Float32Array(n), f0 = P.f0 * (s.k || 1) * rr(.955, 1.045), FR = 64, KM = 40; let ph = R(), w1 = 0, w2 = 0, jit = 0, shim = 1, lastC = 0;
  const A = new Float32Array(KM + 1), A2 = new Float32Array(KM + 1), vr = rr(5.2, 7.4), vp = R() * 6, rasp = clamp(P.rasp + (s.rasp || 0), 0, 1), br = P.breath + (s.breath || 0), T = P.tract; const z = [[0, 0], [0, 0], [0, 0]], co = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; let first = true, en = 0, en2 = 0, bn = 0, bn2 = 0, f = f0;
  for (let i = 0; i < n; i += FR) {
    const t = i / sr, u = clamp(t / d, 0, 1); w1 += (R() * 2 - 1 - w1) * .05; w2 += (R() * 2 - 1 - w2) * .005; const o = clamp(pts(s.o, u), 0, 1), b = clamp(pts(s.b, u), 0, 1), e = t > d ? 0 : pts(s.e, u);
    f = f0 * pts(s.f, u) * (1 + w1 * .02 + w2 * .10 + P.vib * Math.sin(t * vr * TAU + vp) * ss(.15, .5, u)); if (s.drop && u > .3) f *= 1 - s.drop * ss(.7, 1, u);
    const F = [T * (380 + 900 * o), T * (1050 + 1650 * b + 260 * o), T * (3450 + 300 * b), T * 5100, T * 7300], W = [110 + 120 * o, 190, 300, 480, 800], G = [1, .30 + .5 * o, .10 + .32 * o, .04 + .16 * o, .02 + .08 * o], eff = s.eff ?? .5;
    const nh = Math.min(KM, Math.floor(Math.min(15000, sr * .45) / f)); let nrm = 0;
    for (let k = 1; k <= KM; k++) { if (k > nh) { A2[k] = 0; continue; } const fk = f * k; let h = .012; for (let q = 0; q < 5; q++) { const x = (fk - F[q]) / W[q]; h += G[q] / (1 + x * x); } h *= Math.pow(k, -(1.25 - eff * .75)); if (o < .25) h *= lerp(1, 1 / (1 + Math.pow(fk / 1100, 2)), 1 - o * 4); A2[k] = h; nrm += h * h; }
    nrm = 1 / Math.sqrt(nrm + 1e-6); for (let k = 1; k <= KM; k++) A2[k] *= nrm; en2 = e * lerp(.55, 1, o); bn2 = br * (e * .5 + (s.air ? pts(s.air, u) : 0)); if (first) { A.set(A2); en = en2; bn = bn2; first = false; }
    for (let q = 0; q < 3; q++) { const r = Math.exp(-Math.PI * (W[q] * 1.6 + 60) / sr); co[q][0] = 2 * r * Math.cos(TAU * F[q] / sr); co[q][1] = -r * r; co[q][2] = (1 - r) * [1.1, 1.3, 1.1][q]; }
    const tr = s.tr ? pts(s.tr, u) : 0, trR = s.trR || 25, inc = f / sr;
    for (let j = 0; j < FR && i + j < n; j++) {
      const m = j / FR; ph += inc; const c0 = Math.floor(ph); if (c0 !== lastC) { lastC = c0; jit = (R() * 2 - 1) * rasp * .035; shim = 1 - R() * rasp * .55; ph += jit * .5; }
      const x = (ph % 1) * TAU, c2 = 2 * Math.cos(x); let s0 = 0, s1 = Math.sin(x), y = 0; for (let k = 1; k <= nh; k++) { y += s1 * (A[k] + (A2[k] - A[k]) * m); const q = c2 * s1 - s0; s0 = s1; s1 = q; }
      y *= shim * (1 + rasp * .5 * Math.sin(ph * Math.PI)); const wn = R() * 2 - 1; let ny = 0; for (let q = 0; q < 3; q++) { const v = wn * co[q][2] + co[q][0] * z[q][0] + co[q][1] * z[q][1]; z[q][1] = z[q][0]; z[q][0] = v; ny += v; }
      let a = en + (en2 - en) * m; if (tr) { const tp = ((t + j / sr) * trR) % 1; a *= 1 - tr * (tp < .45 ? .92 * Math.sin(tp / .45 * Math.PI) : 0); }
      out[i + j] = y * a * .55 + ny * (bn + (bn2 - bn) * m) * 2.0;
    }
    A.set(A2); en = en2; bn = bn2;
  }
  const fi = sr * .006 | 0; for (let i = 0; i < fi; i++) { out[i] *= i / fi; out[n - 1 - i] *= i / fi; } return Y.norm(out, s.g ?? .8);
};
Y.norm = (a, g) => { let m = 1e-6; for (const v of a) if (Math.abs(v) > m) m = Math.abs(v); const k = g / m; for (let i = 0; i < a.length; i++) a[i] *= k; return a; };
Y.mix = (sr, d, L) => { const o = new Float32Array(Math.ceil(d * sr)); for (const [t, a, g = 1] of L) { const i0 = t * sr | 0; for (let i = 0; i < a.length && i0 + i < o.length; i++) if (i0 + i >= 0) o[i0 + i] += a[i] * g; } return o; };

// 每種叫聲有幾個講法，再加隨機變化
const E1 = [[0, 0], [.06, .55], [.18, 1], [.55, .9], [.85, .45], [1, 0]];
const VO = {
  meow: [
    () => ({ n: '喵嗚', d: rr(.62, .95), f: [[0, .82], [.2, 1.12], [.45, 1.16], [1, .72]], o: [[0, 0], [.10, .08], [.32, 1], [.6, .85], [1, .1]], b: [[0, 1], [.28, .75], [.65, .25], [1, 0]], e: E1 }),
    () => ({ n: '喵？', d: rr(.45, .7), f: [[0, .85], [.35, .98], [.7, 1.12], [1, 1.42]], o: [[0, 0], [.12, .1], [.45, .9], [1, .45]], b: [[0, 1], [.5, .6], [1, .7]], e: [[0, 0], [.08, .6], [.4, 1], [.85, .7], [1, 0]] }),
    () => ({ n: '咩', d: rr(.28, .42), f: [[0, 1.0], [.2, 1.1], [1, .78]], o: [[0, .05], [.22, .95], [1, .35]], b: [[0, .8], [1, .45]], e: [[0, 0], [.08, 1], [.5, .8], [1, 0]], eff: .6 }),
    () => ({ n: '嘛嗚嗚', d: rr(1.0, 1.35), f: [[0, .8], [.16, 1.1], [.34, .96], [.55, 1.14], [1, .66]], o: [[0, 0], [.16, .95], [.36, .5], [.56, .95], [1, .05]], b: [[0, .9], [.3, .4], [.55, .35], [1, 0]], e: [[0, 0], [.08, .8], [.2, 1], [.36, .7], [.56, 1], [.85, .4], [1, 0]] }),
    () => ({ n: '嗯～', d: rr(.32, .55), f: [[0, .72], [.5, .82], [1, .66]], o: [[0, 0], [.5, .10], [1, 0]], b: [[0, .4], [1, .2]], e: [[0, 0], [.15, .8], [.7, .8], [1, 0]], g: .5 }),
    () => ({ n: '嚕喵', d: rr(.62, .85), f: [[0, .52], [.28, .78], [.5, 1.15], [1, .82]], o: [[0, 0], [.28, .12], [.55, 1], [1, .2]], b: [[0, .4], [.4, .8], [1, .1]], e: [[0, 0], [.08, .7], [.5, 1], [.85, .5], [1, 0]], tr: [[0, 1], [.26, 1], [.36, 0]], trR: rr(22, 28) }),
    () => ({ n: '哇', d: rr(.4, .65), f: [[0, 1.0], [.12, 1.3], [.5, 1.05], [1, .7]], o: [[0, .3], [.15, 1], [.7, .9], [1, .3]], b: [[0, .3], [.3, .5], [1, .2]], e: [[0, 0], [.05, 1], [.6, .85], [1, 0]], eff: .75, rasp: .18 }),
  ],
  mew: [
    () => ({ n: '咪', d: rr(.18, .30), k: 1.28, f: [[0, .92], [.4, 1.1], [1, .92]], o: [[0, .05], [.4, .55], [1, .15]], b: [[0, 1], [1, .85]], e: E1, g: .55 }),
    () => ({ n: '咪？', d: rr(.22, .34), k: 1.18, f: [[0, .86], [1, 1.32]], o: [[0, .05], [.6, .6], [1, .35]], b: [[0, 1], [1, 1]], e: E1, g: .55 }),
    () => ({ n: '咿', d: rr(.14, .2), k: 1.45, f: [[0, 1], [.3, 1.12], [1, .8]], o: [[0, .1], [.4, .3], [1, .1]], b: [[0, 1], [1, .9]], e: E1, g: .42 }),
    () => ({ n: '呀', d: rr(.2, .3), k: 1.1, f: [[0, 1.1], [1, .8]], o: [[0, .2], [.3, .8], [1, .3]], b: [[0, .7], [1, .5]], e: E1, g: .5 }),
  ],
  demand: [
    () => ({ n: '喵——嗚！', d: rr(1.05, 1.5), f: [[0, .86], [.12, 1.16], [.6, 1.28], [.8, 1.05], [1, .7]], o: [[0, 0], [.14, .95], [.7, 1], [1, .1]], b: [[0, .9], [.25, .55], [.75, .3], [1, 0]], e: [[0, 0], [.07, .8], [.3, 1], [.75, .95], [1, 0]], eff: .8, rasp: .12, g: .9 }),
    () => ({ n: '嘛！嘛！', d: rr(.8, 1.05), f: [[0, .95], [.14, 1.22], [.36, .92], [.44, 1.0], [.6, 1.3], [1, .78]], o: [[0, .1], [.16, 1], [.38, .1], [.46, .15], [.62, 1], [1, .2]], b: [[0, .7], [.4, .3], [1, .2]], e: [[0, 0], [.08, 1], [.3, .6], [.4, .12], [.5, .9], [.65, 1], [1, 0]], eff: .85, rasp: .1, g: .85 }),
    () => ({ n: '哇嗚', d: rr(.9, 1.3), f: [[0, .75], [.4, 1.02], [.6, 1.34], [1, .86]], o: [[0, .1], [.35, .8], [.65, 1], [1, .25]], b: [[0, .2], [.6, .5], [1, .1]], e: [[0, 0], [.1, .7], [.6, 1], [.9, .5], [1, 0]], eff: .7, rasp: .2, g: .9 }),
  ],
  trill: [
    () => ({ n: '咕嚕？', d: rr(.32, .5), k: .78, f: [[0, .72], [.6, .95], [1, 1.35]], o: [[0, .05], [1, .4]], b: [[0, .5], [1, .9]], e: [[0, 0], [.1, .8], [.7, 1], [1, 0]], tr: [[0, 1], [1, .9]], trR: rr(23, 30), g: .5 }),
    () => ({ n: '嚕嚕', d: rr(.5, .75), k: .66, f: [[0, .9], [.35, 1.1], [.6, .9], [1, 1.12]], o: [[0, .02], [.5, .15], [1, .1]], b: [[0, .4], [1, .5]], e: [[0, 0], [.1, .9], [.45, .8], [.55, .5], [.7, .9], [1, 0]], tr: [[0, 1], [1, 1]], trR: rr(20, 26), g: .45 }),
    () => ({ n: '嗯嚕', d: rr(.24, .36), k: .85, f: [[0, .8], [1, 1.22]], o: [[0, 0], [1, .3]], b: [[0, .6], [1, 1]], e: E1, tr: [[0, .9], [.6, .8], [.8, 0]], trR: rr(26, 32), g: .5 }),
  ],
  yowl: [
    () => ({ n: '嗷——嗚', d: rr(1.7, 2.5), k: .86, f: [[0, .75], [.2, 1.05], [.45, 1.22], [.7, 1.1], [1, .62]], o: [[0, .1], [.25, .8], [.6, 1], [1, .05]], b: [[0, .1], [.4, .35], [1, 0]], e: [[0, 0], [.12, .7], [.5, 1], [.8, .7], [1, 0]], eff: .75, rasp: .16, g: .7 }),
    () => ({ n: '嗚哇嗚', d: rr(1.5, 2.1), k: .8, f: [[0, .8], [.25, 1.2], [.45, .9], [.7, 1.25], [1, .65]], o: [[0, .05], [.28, .9], [.48, .3], [.72, 1], [1, .05]], b: [[0, .1], [.5, .2], [1, 0]], e: [[0, 0], [.15, .8], [.45, .6], [.7, 1], [1, 0]], eff: .7, rasp: .22, g: .7 }),
  ],
  grunt: [
    () => ({ n: '唔', d: rr(.12, .2), k: .42, f: [[0, 1.1], [1, .75]], o: [[0, .05], [1, .02]], b: [[0, .2], [1, .1]], e: [[0, 0], [.15, 1], [1, 0]], breath: .25, g: .34 }),
    () => ({ n: '哼', d: rr(.2, .3), k: .5, f: [[0, .9], [.4, 1.05], [1, .7]], o: [[0, 0], [.4, .08], [1, 0]], b: [[0, .3], [1, .1]], e: [[0, 0], [.2, 1], [1, 0]], breath: .3, air: [[0, 0], [.5, .4], [1, 0]], g: .30 }),
  ],
  // 唔開心嘅聲
  protest: [
    () => ({ n: '嗯啊！', d: rr(.42, .7), k: .82, f: [[0, .8], [.25, 1.15], [.6, 1.0], [1, .62]], o: [[0, .05], [.3, .7], [.7, .6], [1, .1]], b: [[0, .3], [.4, .15], [1, 0]], e: [[0, 0], [.08, .9], [.5, 1], [1, 0]], eff: .75, rasp: .32, g: .62 }),
    () => ({ n: '咩呀', d: rr(.5, .8), k: .9, f: [[0, 1.1], [.3, .9], [.55, 1.12], [1, .66]], o: [[0, .1], [.2, .8], [.5, .3], [.7, .7], [1, .1]], b: [[0, .7], [.5, .2], [1, .1]], e: [[0, 0], [.1, 1], [.45, .6], [.7, .9], [1, 0]], eff: .7, rasp: .28, g: .6 }),
  ],
  moan: [   // 俾人抱實唔放：由喉嚨底拉長
    () => ({ n: '嗚——嗯', d: rr(1.4, 2.2), k: .56, f: [[0, .8], [.3, 1.0], [.6, 1.25], [.8, 1.05], [1, .75]], o: [[0, .02], [.4, .3], [.65, .5], [1, .05]], b: [[0, .05], [.6, .2], [1, 0]], e: [[0, 0], [.15, .6], [.6, 1], [.85, .6], [1, 0]], eff: .6, rasp: .4, g: .5 }),
    () => ({ n: '嗷嗚嗚', d: rr(1.2, 1.8), k: .62, f: [[0, 1.0], [.2, .85], [.45, 1.2], [.65, .95], [1, .7]], o: [[0, .1], [.25, .4], [.5, .6], [1, .05]], b: [[0, .1], [1, 0]], e: [[0, 0], [.1, .8], [.5, 1], [1, 0]], eff: .7, rasp: .45, g: .5 }),
  ],
  grumble: [
    () => ({ n: '嗯嗯嗯', d: rr(.35, .6), k: .40, f: [[0, 1.0], [.4, 1.12], [1, .8]], o: [[0, 0], [.5, .06], [1, 0]], b: [[0, .2], [1, .1]], e: [[0, 0], [.12, 1], [.7, .7], [1, 0]], rasp: .5, breath: .12, tr: [[0, .4], [1, .3]], trR: rr(28, 36), g: .36 }),
    () => ({ n: '哼', d: rr(.25, .4), k: .46, f: [[0, 1.15], [1, .72]], o: [[0, .02], [1, 0]], b: [[0, .2], [1, 0]], e: [[0, 0], [.1, 1], [1, 0]], rasp: .45, breath: .2, g: .36 }),
  ],
  yawn: [
    () => ({ n: '呵～欠', d: rr(1.0, 1.35), k: 1.05, f: [[0, .7], [.45, .95], [.7, 1.35], [1, .9]], o: [[0, .3], [.5, 1], [1, .4]], b: [[0, .4], [1, .7]], e: [[0, 0], [.4, .12], [.62, .5], [.78, .32], [1, 0]], breath: .2, air: [[0, .1], [.3, .8], [.7, .6], [1, 0]], g: .32 }),
  ],
  squeak: [   // 呼嚕中間夾住嘅一聲
    () => ({ n: '嗯咪', d: rr(.25, .4), k: .95, f: [[0, .8], [.5, 1.05], [1, .9]], o: [[0, 0], [.5, .15], [1, .05]], b: [[0, .7], [1, .8]], e: E1, tr: [[0, .7], [1, .5]], trR: 25, g: .32 }),
  ],
};
Y.kinds = VO; Y.make = (sr, kind, P, last) => { const L = VO[kind]; let i = R() * L.length | 0; if (L.length > 1 && i === last) i = (i + 1) % L.length; const s = L[i](); const b = Y.voice(sr, s, P); return { b, d: b.length / sr, open: u => pts(s.o, u) * (kind === 'demand' || kind === 'yowl' ? 1 : .85), n: s.n, i }; };

// ============================================================ 雜聲工具：每樣都係細粒聲音砌出嚟
const bp = (sr, a, f, q, f2) => { let x1 = 0, x2 = 0, y1 = 0, y2 = 0, b0, a1, a2; const o = new Float32Array(a.length); for (let i = 0; i < a.length; i++) { if (i % 64 === 0) { const F = f2 ? lerp(f, f2, i / a.length) : f, w = TAU * Math.min(F, sr * .45) / sr, al = Math.sin(w) / (2 * q), c = 1 / (1 + al); b0 = al * c; a1 = -2 * Math.cos(w) * c; a2 = (1 - al) * c; } const y = b0 * (a[i] - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = a[i]; y2 = y1; y1 = y; o[i] = y; } return o; };
const lp = (sr, a, f) => { const k = 1 - Math.exp(-TAU * f / sr); let y = 0; for (let i = 0; i < a.length; i++) a[i] = y += (a[i] - y) * k; return a; };
const nz = (sr, d, at = .1, pw = 3) => { const n = Math.ceil(d * sr), o = new Float32Array(n); for (let i = 0; i < n; i++) { const u = i / n; o[i] = (R() * 2 - 1) * (u < at ? u / at : Math.pow(1 - (u - at) / (1 - at), pw)); } return o; };
const tone = (sr, d, f, f2, dec) => { const n = Math.ceil(d * sr), o = new Float32Array(n); let p = 0; for (let i = 0; i < n; i++) { const u = i / n; p += lerp(f, f2, u) / sr; o[i] = Math.sin(p * TAU) * Math.exp(-u * dec) * Math.min(1, i / (sr * .0015)); } return o; };
// F.xxx(sr) → { b, g }
const F = Y.foley = {
  hiss: sr => { const d = rr(.55, 1.05), a = nz(sr, d, .06, 1.1), k = R() < .4; const b = Y.mix(sr, d + .1, [[k ? .05 : 0, bp(sr, a, rr(3800, 5200), .7, rr(3000, 4200)), 1], [k ? .05 : 0, bp(sr, a, rr(7600, 9200), 1.2), .7], [k ? .05 : 0, bp(sr, a, 1700, 1.5), .35], ...(k ? [[0, bp(sr, nz(sr, .035, .05, 2), 2600, .8), 1.6]] : [])]); return Y.norm(b, .5); },
  growl: sr => { const d = rr(1.3, 2.3), n = d * sr | 0, o = new Float32Array(n); let p = 0, w = 0, am = 0; const f = rr(78, 104) * (Y.prof.f0 / 560); for (let i = 0; i < n; i++) { const u = i / n; if (i % 90 === 0) w += (R() * 2 - 1 - w) * .12; p += f * (1 + .16 * Math.sin(u * Math.PI) + w * .10) / sr; const c = p % 1; if (c < .02) am = .65 + R() * .35; o[i] = (Math.exp(-c * 7) - .14 + (R() * 2 - 1) * .10 * Math.exp(-c * 4)) * am * ss(0, .12, u) * ss(1, .72, u); } return Y.norm(Y.mix(sr, d, [[0, bp(sr, o, 330, 1.2), 1], [0, bp(sr, o, 900, 2), .5], [0, bp(sr, o, 2100, 2.4), .16]]), .42); },
  sniff: sr => { const L = [], k = 2 + (R() * 4 | 0); let t = 0; for (let i = 0; i < k; i++) { const d = rr(.045, .075); L.push([t, bp(sr, nz(sr, d, .35, 1.4), rr(2600, 3800), .8, rr(3800, 5200)), rr(.6, 1)]); t += d + rr(.07, .13); } return Y.norm(Y.mix(sr, t + .05, L), .12); },
  sigh: sr => { const d = rr(.8, 1.25), a = nz(sr, d, .22, 1.8); return Y.norm(Y.mix(sr, d, [[0, bp(sr, a, rr(900, 1300), .7, 600), 1], [0, bp(sr, a, 2600, 1), .35]]), .17); },
  snore: sr => { const d = 1.3, n = d * sr | 0, a = new Float32Array(n); let p = 0; for (let i = 0; i < n; i++) { const u = i / n; p += (34 + 6 * Math.sin(u * 5)) / sr; const c = p % 1; a[i] = (R() * 2 - 1) * Math.exp(-c * 4) * Math.sin(Math.PI * u) ** 1.5; } return Y.norm(Y.mix(sr, d, [[0, bp(sr, a, 420, 1.2), 1], [0, bp(sr, a, 1300, 2), .3]]), .09); },
  sneeze: sr => { const v = Y.voice(sr, { d: .09, k: 1.5, f: [[0, 1], [1, 1.5]], o: [[0, .2], [1, .1]], b: [[0, 1], [1, 1]], e: [[0, 0], [.3, 1], [1, 0]], breath: .6, g: .35 }), b = bp(sr, nz(sr, .16, .04, 2.4), 3600, .6, 2400); return Y.norm(Y.mix(sr, .34, [[0, v, .5], [.075, b, 1.4], [.085, bp(sr, nz(sr, .12, .05, 3), 7000, 1), .8]]), .42); },
  chatter: sr => { const L = [], k = 5 + (R() * 8 | 0); let t = 0; const s0 = Y.prof.f0; for (let i = 0; i < k; i++) { const v = Y.voice(sr, { d: rr(.045, .075), k: rr(1.25, 1.6), f: [[0, .9], [.4, 1.15], [1, .85]], o: [[0, .25], [.5, .5], [1, .2]], b: [[0, .9], [1, .7]], e: [[0, 0], [.2, 1], [1, 0]], eff: .7, g: 1 }); L.push([t, v, rr(.4, 1) * (R() < .15 ? .2 : 1)], [t, bp(sr, nz(sr, .012, .02, 3), rr(2600, 3600), 3), 1.1]); t += rr(.085, .15) * (R() < .12 ? 2.2 : 1); } const b = Y.norm(Y.mix(sr, t + .12, L), .42); b.beats = L.filter((_, i) => i % 2 === 0).map(x => x[0]); return b; },
  // 腳步：肉掌落地好輕，偶然有指甲聲；地氈更加悶
  step: (sr, wood) => { const d = .09, f = wood ? rr(120, 190) : rr(70, 110), L = [[0, tone(sr, .06, f, f * .6, 5), wood ? .7 : .8], [0, lp(sr, nz(sr, .05, .08, 3), wood ? 900 : 380), wood ? 1.1 : 1.5]]; if (wood && R() < .55) { const k = 1 + (R() * 2 | 0); for (let i = 0; i < k; i++) L.push([.006 + i * rr(.004, .014), bp(sr, nz(sr, .008, .02, 4), rr(3200, 5600), 3), rr(.25, .8)]); } return Y.norm(Y.mix(sr, d, L), .5); },
  land: (sr, k) => Y.norm(Y.mix(sr, .4, [[0, tone(sr, .13, k ? 210 : 105, k ? 150 : 58, 5), 1], [0, lp(sr, nz(sr, .06, .04, 3), 1100), .9], [rr(.07, .11), tone(sr, .13, k ? 185 : 92, k ? 130 : 50, 5), .85], [.09, lp(sr, nz(sr, .07, .05, 3), 800), .7], ...(k ? [[.002, tone(sr, .22, 330, 326, 6), .25]] : [])]), .7),
  rip: sr => { const d = rr(.16, .30), L = [], n = rr(20, 38) | 0, f = rr(1700, 2700); for (let i = 0; i < n; i++) { const u = i / n; L.push([u * d + R() * .004, bp(sr, nz(sr, rr(.004, .011), .05, 2.5), f * lerp(.8, 1.5, u) * rr(.8, 1.25), 1.6), rr(.3, 1) * Math.sin(Math.PI * (u * .9 + .08))]); } L.push([0, bp(sr, nz(sr, d, .3, 1.4), 900, .9), .35]); return Y.norm(Y.mix(sr, d + .05, L), .34); },
  lick: sr => { const d = rr(.10, .17), a = nz(sr, d, .4, 1.3), n = a.length, r = rr(150, 260); for (let i = 0; i < n; i++) a[i] *= .55 + .45 * Math.sin(i / sr * TAU * r) * (R() * .5 + .5); return Y.norm(Y.mix(sr, d + .03, [[0, bp(sr, a, rr(2600, 3400), .9, rr(3800, 4800)), 1], [0, bp(sr, a, 1100, 1), .35], [d * .8, bp(sr, nz(sr, .012, .1, 2), 1500, 2), .4]]), .13); },
  lap: sr => { const f = rr(420, 640), L = [[0, tone(sr, .05, f, f * rr(1.7, 2.4), 2.5), .8], [0, bp(sr, nz(sr, .045, .1, 3), 1900, 1.2), .6]]; if (R() < .4) L.push([rr(.03, .05), tone(sr, .035, f * 1.7, f * 2.6, 3), .5]); return Y.norm(Y.mix(sr, .1, L), .24); },
  crunch: sr => { const L = [], k = 2 + (R() * 4 | 0); let t = 0; for (let i = 0; i < k; i++) { const f = rr(1300, 3600); L.push([t, bp(sr, nz(sr, rr(.006, .02), .03, 3), f, rr(1.5, 4)), rr(.5, 1)], [t, bp(sr, nz(sr, .03, .04, 3), rr(480, 800), 1.6), .5]); t += rr(.008, .045); } if (R() < .35) L.push([t + .02, bp(sr, nz(sr, .07, .3, 1.5), 1200, 1), .25]); return Y.norm(Y.mix(sr, t + .1, L), .34); },
  smack: sr => Y.norm(Y.mix(sr, .1, [[0, bp(sr, nz(sr, .018, .1, 2), 1500, 1.6), 1], [.035, tone(sr, .03, 700, 1300, 3), .4], [.04, bp(sr, nz(sr, .03, .1, 2), 2400, 1.4), .6]]), .13),
  knead: sr => { const L = [[0, lp(sr, nz(sr, .22, .4, 1.6), 600), 1]], k = R() * 4 | 0; for (let i = 0; i < k; i++) L.push([rr(.1, .25), bp(sr, nz(sr, .005, .02, 4), rr(1800, 3200), 3), rr(.4, 1)]); return Y.norm(Y.mix(sr, .3, L), .14); },
  thump: sr => { const f = rr(95, 135); return Y.norm(Y.mix(sr, .1, [[0, tone(sr, .06, f, f * .6, 5), 1], [0, lp(sr, nz(sr, .035, .05, 3), 1300), .7]]), .32); },
  flap: sr => { const L = []; let t = 0; for (let i = 0; i < 9; i++) { L.push([t, bp(sr, nz(sr, .034, .15, 2), rr(500, 1300), .8), rr(.5, 1) * (i > 6 ? .5 : 1)], [t, lp(sr, nz(sr, .03, .1, 2), 260), .8]); t += .066 + i * .0016; } return Y.norm(Y.mix(sr, t + .06, L), .26); },
  carton: sr => { const f = rr(150, 260); return Y.norm(Y.mix(sr, .32, [[0, tone(sr, .15, f, f * .92, 5), 1], [0, tone(sr, .1, f * 2.3, f * 2.2, 6), .4], [0, bp(sr, nz(sr, .06, .04, 3), 1100, .8), 1], [.05, bp(sr, nz(sr, rr(.12, .22), .4, 1.4), 2300, .7), .35]]), .4); },
  rub: sr => { const d = rr(.35, .7); return Y.norm(bp(sr, nz(sr, d, .45, 1.4), rr(1300, 1900), .6, rr(900, 1300)), .07); },
  bounce: (sr, v) => Y.norm(Y.mix(sr, .16, [[0, tone(sr, .08, 260, 170, 4), 1], [0, lp(sr, nz(sr, .02, .04, 3), 2400), .8]]), .34 * v),
  bell: sr => { const f = rr(3050, 3500), L = [], k = 1 + (R() * 3 | 0); for (let i = 0; i < k; i++) for (const [m, g] of [[1, 1], [1.52, .6], [2.27, .4], [2.9, .2]]) L.push([i * rr(.035, .08), tone(sr, .26, f * m, f * m * .998, 6), g * rr(.5, 1)]); return Y.norm(Y.mix(sr, .45, L), .10); },
  clink: (sr, hard) => { const f = rr(1450, 1750), L = []; for (const [m, g, dc] of [[1, 1, 5], [2.76, .6, 7], [4.1, .35, 9], [5.4, .3, 10]]) L.push([0, tone(sr, .5, f * m, f * m, dc), g]); L.push([0, bp(sr, nz(sr, .015, .02, 3), 3500, .8), 1.4], [0, tone(sr, .09, 190, 120, 5), hard ? 1.3 : .2]); return Y.norm(Y.mix(sr, .55, L), hard ? .55 : .16); },
  scrape: sr => { const d = rr(.14, .26), a = nz(sr, d, .2, 1.2); return Y.norm(Y.mix(sr, d, [[0, bp(sr, a, rr(1500, 2100), 3), 1], [0, bp(sr, a, 4200, 2), .4]]), .13); },
  pour: sr => { const L = []; for (let i = 0; i < 90; i++) { const u = i / 90; L.push([u * 1.25 + R() * .03, bp(sr, nz(sr, rr(.006, .02), .03, 3), rr(1900, 5200), rr(3, 7)), rr(.3, 1) * Math.sin(Math.PI * Math.min(1, u * .9 + .12))]); } return Y.norm(Y.mix(sr, 1.45, L), .5); },
  water: sr => { const L = [[0, bp(sr, nz(sr, 1.5, .1, .8), 1500, .5, 2300), .5]]; for (let i = 0; i < 46; i++) { const f = rr(420, 1500); L.push([rr(0, 1.4), tone(sr, rr(.03, .09), f, f * rr(1.2, 1.9), 3), rr(.2, .9)]); } return Y.norm(Y.mix(sr, 1.6, L), .32); },
  clap: sr => Y.norm(Y.mix(sr, .22, [[0, bp(sr, nz(sr, .012, .02, 2), 1500, .8), 1], [.009, bp(sr, nz(sr, .015, .02, 2), 1200, .9), .9], [.019, bp(sr, nz(sr, .14, .01, 5), 1400, .7), 1.2]]), .95),
  rustle: sr => { const L = []; for (let i = 0; i < 16; i++) L.push([rr(0, .35), bp(sr, nz(sr, rr(.01, .05), .2, 2), rr(1500, 4800), 1), rr(.2, 1)]); return Y.norm(Y.mix(sr, .45, L), .14); },
  sand: sr => { const d = rr(.24, .36), L = [[0, bp(sr, nz(sr, d, .22, 1.3), rr(2300, 3100), .8, rr(1500, 2000)), 1], [0, bp(sr, nz(sr, d, .25, 1.5), 5600, .9), .45]]; for (let i = 0; i < 26; i++) L.push([R() * d * 1.1, bp(sr, nz(sr, rr(.003, .010), .02, 3), rr(2600, 7200), 4), rr(.2, .8)]); return Y.norm(Y.mix(sr, d + .12, L), .30); },
  pee: sr => { const d = 1.15, a = nz(sr, d, .25, 1); return Y.norm(Y.mix(sr, d, [[0, bp(sr, a, rr(2500, 3000), .9), 1], [0, bp(sr, nz(sr, d, .25, 1), 900, .8), .35]]), .07); },
  // 舔肉泥：濕、黐、有吸力
  slurp: sr => { const d = rr(.13, .20), L = [[0, bp(sr, nz(sr, d, .35, 1.6), rr(900, 1300), .9, rr(2200, 3200)), 1], [0, bp(sr, nz(sr, d, .3, 1.4), 4800, 1), .30]]; for (let i = 0, k = 2 + (R() * 3 | 0); i < k; i++) { const f = rr(380, 900); L.push([rr(.01, d), tone(sr, rr(.012, .03), f, f * rr(1.6, 2.6), 3), rr(.25, .6)]); } L.push([d * .85, bp(sr, nz(sr, .02, .08, 2.5), 1700, 1.8), .8]); return Y.norm(Y.mix(sr, d + .06, L), .30); },
  gulp: sr => { const f = rr(170, 230); return Y.norm(Y.mix(sr, .16, [[0, tone(sr, .07, f, f * 1.9, 3), 1], [.055, tone(sr, .05, f * 2.1, f * 1.2, 4), .6], [0, lp(sr, nz(sr, .06, .3, 2), 700), .5]]), .16); },
  nom: sr => { const v = Y.voice(sr, { d: rr(.16, .28), k: rr(.42, .55), f: [[0, .9], [.5, 1.08], [1, .85]], o: [[0, 0], [.5, .10], [1, 0]], b: [[0, .3], [1, .2]], e: [[0, 0], [.2, 1], [1, 0]], breath: .18, g: .3 }); return Y.norm(v, .2); },
  // 撲中羽毛棒：掌風、掌落、羽毛散
  thwap: (sr, k) => { const L = [[0, bp(sr, nz(sr, .05, .5, 1.6), 1500, .6, 700), .7], [.03, tone(sr, .09, k ? 190 : 150, 70, 4), 1], [.03, lp(sr, nz(sr, .05, .03, 3), 1600), 1.1]]; for (let i = 0; i < 9; i++) L.push([rr(.04, .20), bp(sr, nz(sr, rr(.006, .025), .2, 2), rr(2400, 6200), 1.4), rr(.15, .5)]); return Y.norm(Y.mix(sr, .3, L), .5); },
  heart: sr => Y.norm(Y.mix(sr, .5, [[0, tone(sr, .13, 96, 52, 4), 1], [0, tone(sr, .07, 190, 120, 5), .35], [.21, tone(sr, .12, 112, 62, 5), .7], [.21, tone(sr, .06, 220, 140, 6), .25]]), .42),
  scuff: sr => Y.norm(Y.mix(sr, .2, [[0, bp(sr, nz(sr, .13, .15, 2), 700, .6, 1500), 1], [0, lp(sr, nz(sr, .05, .05, 3), 300), 1]]), .28),
  spit: sr => Y.norm(Y.mix(sr, .3, [[0, bp(sr, nz(sr, .03, .04, 2), 2200, .7), 1.6], [.02, bp(sr, nz(sr, .2, .04, 2.4), 4800, .6, 3000), 1], [.01, bp(sr, nz(sr, .10, .05, 2), 900, 1), .6]]), .5),
  huff: sr => { const d = rr(.22, .34), a = nz(sr, d, .12, 1.8); return Y.norm(Y.mix(sr, d, [[0, bp(sr, a, 1700, .7, 900), 1], [0, bp(sr, a, 4200, 1), .3]]), .2); },
  rumble: sr => { const n = 3.4 * sr | 0, a = new Float32Array(n); let y = 0, z = 0, w = .5; for (let i = 0; i < n; i++) { if (i % 1500 === 0) w += (R() - w) * .5; const u = i / n; y += (R() * 2 - 1 - y) * .012; z += (y - z) * .05; a[i] = z * (.35 + w) * Math.min(1, u * 14) * Math.pow(1 - u, 1.4); } return Y.norm(a, .75); },
  slam: sr => Y.norm(Y.mix(sr, .6, [[0, tone(sr, .3, 88, 46, 5), 1], [0, lp(sr, nz(sr, .12, .02, 3), 700), 1.4], [.03, tone(sr, .2, 210, 190, 7), .5], [.16, lp(sr, nz(sr, .08, .05, 3), 1400), .25]]), .8),
  clang: sr => { const f = rr(820, 980), L = []; for (const [m, g, dc] of [[1, 1, 6], [2.31, .7, 8], [3.9, .4, 10], [5.7, .25, 12]]) L.push([0, tone(sr, .4, f * m, f * m * .997, dc), g]); L.push([0, bp(sr, nz(sr, .16, .1, 1.6), 1900, 1.2), .8], [.13, tone(sr, .2, f * 1.02, f, 8), .4]); return Y.norm(Y.mix(sr, .5, L), .3); },
  hork: sr => { const v = Y.voice(sr, { d: rr(.24, .34), k: .34, f: [[0, 1.2], [1, .7]], o: [[0, .15], [.5, .45], [1, .1]], b: [[0, 0], [1, 0]], e: [[0, 0], [.2, 1], [1, 0]], rasp: .7, breath: .5, g: .6 }); return Y.norm(Y.mix(sr, .42, [[0, v, 1], [.02, bp(sr, nz(sr, .24, .3, 1.6), 700, .8, 1300), 1.1], [.2, bp(sr, nz(sr, .05, .1, 2), 1700, 1.4), .5]]), .36); },
  squeaky: sr => { const f = rr(1700, 2300); return Y.norm(Y.mix(sr, .22, [[0, tone(sr, .08, f, f * 1.4, 1.2), 1], [.09, tone(sr, .09, f * 1.25, f * .85, 2), .7], [0, bp(sr, nz(sr, .16, .2, 1.4), 3200, 1), .35]]), .13); },
  chirpBird: sr => { const L = [], k = 2 + (R() * 5 | 0), f = rr(3200, 4600), ty = R(); let t = 0; for (let i = 0; i < k; i++) { const d = rr(.045, .10); L.push([t, tone(sr, d, f * rr(.95, 1.1), f * (ty < .5 ? rr(1.15, 1.4) : rr(.7, .86)), 1.4), rr(.5, 1)]); t += d + rr(.03, .16); } return Y.norm(Y.mix(sr, t + .1, L), .3); },
};
// 呼嚕：吸氣呼氣交替，每下喉部震動都有少少唔同；底層係胸腔，面層係喉嚨
Y.purr = (sr, L) => { const n = L * sr | 0, lo = new Float32Array(n), hi = new Float32Array(n), cy = []; let t = 0; while (t < L - .2) { const inh = rr(.95, 1.35), ex = rr(1.15, 1.75); cy.push([t, inh, 0]); t += inh + rr(.03, .09); cy.push([t, ex, 1]); t += ex + rr(.05, .16); } const k = (L) / t; for (const [t0, d0, ex] of cy) { const a = t0 * k, d = d0 * k, f = (ex ? rr(23.5, 25.5) : rr(26, 28.5)); let q = 0; while (q < d) { const u = q / d, env = Math.sin(Math.PI * Math.pow(u, ex ? .7 : 1.15)) ** .7 * (ex ? 1 : .72), am = env * rr(.72, 1), i0 = (a + q) * sr | 0, f1 = (ex ? 118 : 150) * rr(.95, 1.05), f2 = ex ? rr(260, 330) : rr(330, 430), m = sr * .042 | 0; let ns = 0; for (let j = 0; j < m; j++) { const i = (i0 + j) % n, x = j / sr, e = Math.exp(-x * 62), at = Math.min(1, j / (sr * .0022)); lo[i] += (Math.sin(TAU * f1 * x) * e + Math.sin(TAU * f2 * x) * .45 * Math.exp(-x * 95)) * am * at; ns += (R() * 2 - 1 - ns) * (ex ? .22 : .34); hi[i] += ns * Math.exp(-x * (ex ? 90 : 70)) * am * at; } q += 1 / (f * (1 + rr(-.03, .03))); } } return [Y.norm(lo, .8), Y.norm(hi, .5)]; };

// ============================================================ 播放
let A, out, dry, wet, amb, purrL, purrH, purrOn = 0; const pool = {}, lastI = {};
const S = N.sound = { on: true, amb: true, pan: 0, dist: 1, last: null };
S.setCat = p => { Object.assign(Y.prof, p); for (const k in VO) delete pool['v' + k]; delete pool.fgrowl; delete pool.fchatter; if (purrL) { const r = clamp(.55 + Y.prof.f0 / 1250, .86, 1.16); purrL.src.playbackRate.value = purrH.src.playbackRate.value = r; } if (A) warm(); };
const buf = b => { const B = A.createBuffer(1, b.length, A.sampleRate); B.copyToChannel(b, 0); return B; };
// 預先整定幾款擺喺度，播完一款再補一款，播嗰下唔會窒
const fill = (key, make, n) => { const L = pool[key] = pool[key] || []; if (L.length < n) L.push(make()); return L; };
let q = [], busy = false; const later = f => { q.push(f); if (busy) return; busy = true; const go = () => { const f = q.shift(); if (!f) { busy = false; return; } try { f(); } catch (e) { } setTimeout(go, 24); }; setTimeout(go, 30); };
const mkV = k => { const v = Y.make(A.sampleRate, k, Y.prof, lastI[k]); lastI[k] = v.i; v.b = buf(v.b); return v; };
const warm = () => { for (const k of ['meow', 'mew', 'trill', 'grunt', 'demand']) for (let i = 0; i < 2; i++) later(() => fill('v' + k, () => mkV(k), 2)); for (const k of ['yawn', 'squeak', 'yowl']) later(() => fill('v' + k, () => mkV(k), 1)); };
const NF = { step0: 5, step1: 6, lick: 6, lap: 6, crunch: 7, rip: 5, knead: 4, thump: 4 };
const mkF = (k, a) => { const b = F[k](A.sampleRate, a), o = { b: buf(b), beats: b.beats, d: b.length / A.sampleRate }; return o; };
const play = (b, g = 1, o = {}) => { const s = A.createBufferSource(); s.buffer = b; if (o.curve) s.playbackRate.setValueCurveAtTime(o.curve, A.currentTime, o.cd); else s.playbackRate.value = o.r || 1; const e = A.createGain(), G = g * (o.flat ? 1 : S.dist); e.gain.value = G; if (o.dur) { const t = A.currentTime; e.gain.setValueAtTime(G, t); e.gain.setValueAtTime(G, t + Math.max(.01, o.dur - .09)); e.gain.linearRampToValueAtTime(0, t + o.dur); } let n = s.connect(e); if (o.lp) { const f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; n = n.connect(f); } if (A.createStereoPanner) { const p = A.createStereoPanner(); p.pan.value = clamp(o.pan ?? S.pan, -.85, .85); n = n.connect(p); } n.connect(o.to || out); o.off || o.dur ? s.start(A.currentTime + (o.at || 0), o.off || 0) : s.start(A.currentTime + (o.at || 0)); if (o.dur) s.stop(A.currentTime + o.dur + .05); return s; };
const ok = () => A && S.on && A.state !== 'closed';
S.voice = (kind, g = 1, o = {}) => { if (kind === 'chirp') kind = 'mew'; { const d = realV(kind, g, o); if (d) return d; } if (!ok()) { S.last = { open: u => Math.sin(Math.PI * Math.min(1, u * 1.2)) * (kind === 'mew' ? .4 : .75) }; return 0; } const key = 'v' + kind, L = pool[key] || (pool[key] = []); const v = L.length ? L.splice(R() * L.length | 0, 1)[0] : mkV(kind); later(() => fill(key, () => mkV(kind), 2)); S.last = v; const r = rr(.97, 1.03) * (o.r || 1); play(v.b, g * .62, { r, lp: o.muffle ? 900 : 0 }); return v.d / r; };
const fx = (k, g = 1, o = {}) => { if (!ok()) return null; const key = 'f' + k + (o.a ?? ''), n = NF[k + (o.a ?? '')] || NF[k] || 2, L = pool[key] || (pool[key] = []); const mk = () => mkF(k, o.a); if (L.length < n) { if (!L.length) L.push(mk()); later(() => fill(key, mk, n)); } const i = R() * L.length | 0, v = L[i]; if (n <= 2 && L.length === n) { L.splice(i, 1); later(() => fill(key, mk, n)); } play(v.b, g, { r: rr(.94, 1.06), ...o }); return v; };
S.fx = fx;
S.hiss = () => fx('hiss'); S.sand = (g = 1) => fx('sand', g * rr(.8, 1.1)); S.pee = (g = 1) => fx('pee', g); S.growl = () => { if (RV.X && ok() && R() < .6) { const c = RV.X.find(x => x.k === 'growl'); play(c.b, .62, { r: clamp(Math.pow(Y.prof.f0 / 560, .5), .85, 1.3) * rr(.92, 1.06), dur: rr(1.1, 1.8), off: rr(0, .15) }); return; } fx('growl'); }; S.crunch = () => fx('crunch', rr(.7, 1)); S.lap = () => fx('lap', rr(.7, 1)); S.lick = () => fx('lick', rr(.7, 1.1)); S.scratch = () => fx('rip', rr(.75, 1.1)); S.pour = () => fx('pour'); S.water = () => fx('water'); S.bell = (g = 1) => fx('bell', g); S.clap = () => fx('clap', 1, { pan: 0, flat: 1 }); S.rustle = () => fx('rustle'); S.sniff = () => fx('sniff'); S.sigh = () => fx('sigh'); S.snore = () => fx('snore'); S.sneeze = () => fx('sneeze'); S.flap = () => fx('flap'); S.thump = () => fx('thump', rr(.7, 1)); S.kneadS = () => fx('knead', rr(.7, 1)); S.carton = (g = 1) => fx('carton', g); S.rub = () => fx('rub'); S.squeaky = () => fx('squeaky'); S.spit = () => fx('spit'); S.huff = () => fx('huff'); S.rumble = () => fx('rumble', .8, { pan: -.4, flat: 1 }); S.slam = () => fx('slam', .7, { pan: .5, flat: 1, lp: 1500 }); S.clang = () => fx('clang'); S.hork = () => fx('hork');
// 掃地機：摩打聲＋吸風聲
let vacG = null; S.vac = v => { if (!A) return; if (!vacG) { if (!v) return; vacG = A.createGain(); vacG.gain.value = 0; vacG.connect(out); const n = A.sampleRate * 2, b = new Float32Array(n); for (let i = 0; i < n; i++) b[i] = R() * 2 - 1; const s = A.createBufferSource(); s.buffer = buf(b); s.loop = true; const f = A.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 850; f.Q.value = .5; const g = A.createGain(); g.gain.value = .34; s.connect(f).connect(g).connect(vacG); s.start(); for (const [q, a, ty] of [[121, .10, 'sawtooth'], [243, .05, 'triangle'], [1930, .012, 'sine']]) { const o = A.createOscillator(), h = A.createGain(); o.type = ty; o.frequency.value = q; h.gain.value = a; o.connect(h).connect(vacG); o.start(); } } vacG.gain.setTargetAtTime(S.on ? v * .30 : 0, A.currentTime, .25); }; S.smack = () => fx('smack'); S.scuff = (g = 1) => fx('scuff', g); S.scrape = () => fx('scrape'); S.clink = h => fx('clink', 1, { a: h ? 1 : 0 });
S.thud = (g = 1, wood) => fx('land', g * .8, { a: wood ? 1 : 0 }); S.bounce = v => fx('bounce', clamp(v, .1, 1), { a: 1 }); S.step = (wood, g) => fx('step', g, { a: wood ? 1 : 0 });
S.chatter = () => { const v = fx('chatter'); return v ? { d: v.d, beats: v.beats } : { d: 1, beats: [0, .12, .24, .38, .5, .64, .8] }; };
S.purr = v => { if (!A || v === purrOn) return; purrOn = v; const t = A.currentTime; purrL.g.gain.setTargetAtTime(Math.pow(v, .8) * .42, t, .6); purrH.g.gain.setTargetAtTime(Math.max(0, v - .25) * .55, t, .8); S.body && S.body.gain.setTargetAtTime(S.hand ? v * 1.5 : 0, t, .4); };
S.at = (pan, dist) => { S.pan += (pan - S.pan) * .2; S.dist = dist; if (purrL) { purrL.p && (purrL.p.pan.value = S.pan * .7); purrL.d.gain.value = dist; } };
// 環境聲：日頭有雀仔同遠處街聲，夜晚有蟲鳴，全部好細聲
S.scene = (day, desk) => { S.day = day; S.desk = desk; if (!A) return; const v = S.amb && !desk ? 1 : 0; amb.gain.setTargetAtTime(v, A.currentTime, .8); hum.gain.setTargetAtTime(lerp(.010, .017, day), A.currentTime, 3); cr.gain.setTargetAtTime(day < .15 ? .010 : 0, A.currentTime, 3); };
let hum, cr, birdT = 0; const ambTick = () => { if (ok() && S.amb && !S.desk && (S.day ?? 1) > .3 && --birdT <= 0) { birdT = rr(3, 14) | 0; const P = rr(-.9, .2); fx('chirpBird', rr(.02, .06), { flat: 1, pan: P, lp: rr(3800, 6500), to: amb, r: rr(.85, 1.15) }); S.onBird && S.onBird(); } };
S.start = () => { if (A) { if (A.state === 'suspended') A.resume().catch(() => { }); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { A = new C(); } catch (e) { return; } const sr = A.sampleRate; out = A.createGain(); out.gain.value = S.on ? .85 : 0; const cp = A.createDynamicsCompressor(); cp.threshold.value = -16; cp.ratio.value = 3; cp.attack.value = .004; cp.release.value = .18; out.connect(cp).connect(A.destination);
  // 屋入面嘅細細回音
  { const n = sr * .42 | 0, I = A.createBuffer(2, n, sr); for (let c = 0; c < 2; c++) { const d = I.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const u = i / sr; y += ((R() * 2 - 1) - y) * lerp(.55, .12, i / n); d[i] = y * Math.exp(-u * 13) * (u < .006 ? 0 : 1); } for (const [t, g] of [[.007, .5], [.013, .36], [.021, .28], [.031, .18]]) d[(t + c * .0013) * sr | 0] += g; } const v = A.createConvolver(); v.buffer = I; wet = A.createGain(); wet.gain.value = .20; out.connect(v).connect(wet).connect(cp); }
  amb = A.createGain(); amb.gain.value = 0; amb.connect(out);
  { const n = sr * 5, b = new Float32Array(n); let y = 0, y2 = 0; for (let i = 0; i < n; i++) { y += (R() * 2 - 1 - y) * .02; y2 += (y - y2) * .06; b[i] = y2 * 10; } const m = sr * .5 | 0; for (let i = 0; i < m; i++) { const k = i / m; b[i] = b[i] * k + b[n - m + i] * (1 - k); } const s = A.createBufferSource(); s.buffer = buf(b.slice(0, n - m)); s.loop = true; hum = A.createGain(); hum.gain.value = .012; s.connect(hum).connect(amb); s.start(); }
  { const n = sr * 4, b = new Float32Array(n); for (const [f, r, o, g] of [[4300, 2.75, 0, 1], [4650, 2.25, .3, .6], [3900, 1.75, .6, .5]]) for (let i = 0; i < n; i++) { const t = i / sr, c = (t * r + o) % 1; if (c < .32) b[i] += Math.sin(TAU * f * t) * Math.sin(Math.PI * c / .32) * (.5 + .5 * Math.sin(TAU * 62 * t)) * g * .4; } const s = A.createBufferSource(); s.buffer = buf(b); s.loop = true; cr = A.createGain(); cr.gain.value = 0; s.connect(cr).connect(amb); s.start(); }
  purrL = { g: A.createGain(), src: A.createBufferSource(), d: A.createGain() }; purrH = { g: A.createGain(), src: A.createBufferSource() }; purrL.g.gain.value = purrH.g.gain.value = 0; purrL.p = A.createStereoPanner ? A.createStereoPanner() : null; purrL.g.connect(purrL.d); purrH.g.connect(purrL.d); purrL.p ? purrL.d.connect(purrL.p).connect(out) : purrL.d.connect(out);
  setTimeout(() => { const [a, b] = Y.purr(sr, 17); purrL.src.buffer = buf(a); purrH.src.buffer = buf(b); for (const x of [purrL, purrH]) { x.src.loop = true; x.src.connect(x.g); x.src.start(A.currentTime + .05); } }, 60); mkLoops(); { const F = A.createBiquadFilter(), g = A.createGain(); F.type = 'bandpass'; F.frequency.value = 215; F.Q.value = 1.4; g.gain.value = 0; purrL.src.connect(F).connect(g).connect(purrL.d); S.body = g; } loadReal(); warm(); setInterval(ambTick, 1000); S.scene(S.day ?? 1, S.desk); };
// ============================================================ 真貓錄音
const RV = {}; let fam = 'A', lastR = -1; S.real = RV;
const loadReal = async () => { const J = N.voices; if (!J || RV.ready) return; RV.ready = 1; for (const f of [fam, 'X', 'A', 'B', 'C', 'D', 'E']) { if (RV[f] || !J[f]) continue; const L = []; for (const c of J[f]) { try { const s = atob(c.b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); const b = await new Promise((y, n) => { const p = A.decodeAudioData(u.buffer, y, n); p && p.catch && p.catch(n); }); L.push({ k: c.k, f: c.f, d: Math.min(c.d, b.duration), e: c.e, b }); } catch (e) { } } if (L.length === J[f].length) { RV[f] = L; if (f !== 'X') RV[f].trill = mkTrill(L); } } };
// 顫音（咕嚕～？）：由同一隻貓嘅短叫聲做材料，加上舌喉每秒廿幾下嘅開合
const mkTrill = L => { const c = L.find(x => x.k === 'mew') || L.find(x => x.k === 'meow'), src = c.b.getChannelData(0), sr = c.b.sampleRate, out = []; for (const [d, r0, r1, w] of [[.36, .66, 1.02, 27], [.50, .60, .86, 23], [.28, .74, 1.12, 29]]) { const n = d * sr | 0, B = A.createBuffer(1, n, sr), o = B.getChannelData(0); let q = c.d * .22 * sr, y = 0, ph = 0; for (let i = 0; i < n; i++) { const u = i / n; q += lerp(r0, r1, u * u); if (q > c.d * .72 * sr) q -= c.d * .3 * sr; const j = q | 0, v = src[j] + (src[j + 1] - src[j]) * (q - j); ph += (w + 3 * Math.sin(u * 5)) / sr; const p = ph % 1, am = p < .42 ? 1 - .88 * Math.sin(p / .42 * Math.PI) : 1; y += (v * am - y) * .32; o[i] = y * Math.min(1, u * 12) * Math.pow(Math.min(1, (1 - u) * 5), 1.2) * 1.5; } out.push({ b: B, d }); } return out; };
const bend = (r, k) => { const c = new Float32Array(9), a = rr(-.035, .035), b = rr(-.03, .03); for (let i = 0; i < 9; i++) { const u = i / 8; c[i] = r * (1 + a * Math.sin(u * 3.1) + b * Math.sin(u * 6.3) + (k || 0) * u * u); } return c; };
const realV = (kind, g, o) => { if (!ok()) return 0; const L = RV[fam], X = RV.X; if (!L) return 0; const P = Y.prof, up = (f, p = .8) => clamp(Math.pow(P.f0 / f, p), .74, 1.5) * (o.r || 1) * rr(.97, 1.03), pickK = ks => { const Q = L.filter(c => ks.includes(c.k)); if (!Q.length) return null; let c = pick(Q); if (Q.length > 1 && c === lastR) c = Q[(Q.indexOf(c) + 1) % Q.length]; lastR = c; return c; };
  const go = (c, r, v, x = {}) => { const d = (x.dur || c.d) / r, e = c.e, w = x.dur ? x.dur / c.d : 1, z = (x.off || 0) / c.d; S.last = { open: u => { const q = clamp((z + u * w) * 15, 0, 14.99), i = q | 0; return Math.pow(lerp(e[i], e[i + 1], q - i), .75) * (kind === 'demand' || kind === 'moan' ? 1 : kind === 'mew' ? .55 : .85); } }; play(c.b, g * v, { curve: bend(r, x.k), cd: d + .3, lp: o.muffle ? 900 : 0, off: x.off, dur: x.dur ? d : 0 }); return d; };
  if (kind === 'meow') { const c = pickK(R() < .82 ? ['meow'] : ['meow', 'demand', 'mew']); return go(c, up(c.f), .66); }
  if (kind === 'demand') { const c = pickK(['demand']) || pickK(['meow']); return go(c, up(c.f) * .98, .86); }
  if (kind === 'mew') { let c = pickK(['mew']); if (c && R() < .65) return go(c, up(c.f) * 1.04, .46); c = pickK(['meow']); return go(c, up(c.f) * 1.10, .42, { off: c.d * .16, dur: Math.min(.34, c.d * .5), k: rr(-.05, .12) }); }
  if (kind === 'protest') { const c = pickK(['demand', 'meow']); return go(c, up(c.f) * .86, .60, { off: c.d * .06, dur: Math.min(.62, c.d * .75), k: -.16 }); }
  if ((kind === 'yowl' || kind === 'moan') && X) { const c = pick(X.filter(c => c.k === 'moan')); return go(c, up(c.f, .6) * (kind === 'moan' ? .92 : 1), kind === 'moan' ? .55 : .7, kind === 'moan' ? { dur: rr(1.3, 2) } : {}); }
  if (kind === 'trill' && L.trill && R() < .8) { const t = pick(L.trill), r = up(600, .7) * rr(.95, 1.05); S.last = { open: u => .18 + .2 * u }; play(t.b, g * .5, { r, lp: o.muffle ? 900 : 0 }); return t.d / r; }
  return 0; };
// ============================================================ 連續質感聲：逗貓棒掃過、手掃過毛、埋近聽到呼吸
let LP = null; const mkLoops = () => { const n = A.sampleRate * 3, b = new Float32Array(n); for (let i = 0; i < n; i++) b[i] = R() * 2 - 1; const m = A.sampleRate * .1 | 0; for (let i = 0; i < m; i++) { const k = i / m; b[i] = b[i] * k + b[n - m + i] * (1 - k); } const B = buf(b); const one = (type, f, q) => { const s = A.createBufferSource(); s.buffer = B; s.loop = true; s.loopEnd = 2.9; const F = A.createBiquadFilter(); F.type = type; F.frequency.value = f; F.Q.value = q; const g = A.createGain(); g.gain.value = 0; s.connect(F).connect(g).connect(out); s.start(0, R() * 2.5); return { F, g }; }; LP = { swish: one('bandpass', 900, .8), fur: one('bandpass', 1500, .6), air: one('bandpass', 1100, .9) }; };
const setL = (l, g, f, tc = .05) => { const t = A.currentTime; l.g.gain.setTargetAtTime(g, t, tc); if (f) l.F.frequency.setTargetAtTime(f, t, tc); };
S.tick = o => { if (!ok() || !LP) return; const sw = clamp((o.swish || 0) / 34, 0, 1); setL(LP.swish, sw * sw * .16, 500 + sw * 1900, .03); const fu = clamp((o.fur || 0) / 5, 0, 1); setL(LP.fur, fu * (o.long ? .036 : .026), (o.long ? 900 : 1500) + fu * 900, .045); const br = o.breath || 0; setL(LP.air, Math.abs(br) * (o.near || 0) * .030, br > 0 ? 1500 : 950, .09); };
S.slurp = () => { fx('slurp', rr(.7, 1.1)); if (R() < .10) fx('nom', rr(.5, .9)); else if (R() < .12) fx('gulp', .8); }; S.gulp = () => fx('gulp', .8); S.thwap = (g = 1, k = 0) => fx('thwap', g, { a: k ? 1 : 0 }); S.heart = g => fx('heart', g, { flat: 1 });
S.setFam = f => { fam = f; };
S.set = v => { S.on = v; if (out) out.gain.setTargetAtTime(v ? .85 : 0, A.currentTime, .05); };
S.setAmb = v => { S.amb = v; S.scene(S.day ?? 1, S.desk); };
})();

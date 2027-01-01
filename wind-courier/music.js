/* music.js：葡萄牙風格配樂。旋律是原創，樂器用弦振動模型即時合成：
   葡萄牙結他（每組兩條弦，十二弦）、古典結他、低音、手風琴、三角鐵、大鼓。 */
const Band = {
  bufs: {}, n: 0, next: 0, level: 1,
  A: { ch: 'Am Am E7 E7 E7 E7 Am Am A7 Dm Dm Am E7 E7 Am Am'.split(' '), m: [12, 15, 19, , 20, 19, 15, 12, 14, , 17, 20, 19, 17, 14, 11, 11, 14, 17, 14, 20, 19, 17, 14, 15, , 19, 15, 12, , , , 16, 19, 22, , 20, , 17, 20, 24, 20, 17, , 19, 15, 12, 15, 14, 17, 20, 17, 23, 20, 17, 14, 15, 14, 12, 11, 12, , , ,] },
  B: { ch: 'A A E7 E7 E7 E7 A A D D A A E7 E7 A A'.split(' '), m: [19, 19, 16, 19, 21, , 19, , 17, 17, 14, 17, 19, , 14, , 14, 16, 17, 14, 23, 21, 19, 17, 16, , 19, , 21, , , , 17, 21, 24, 21, 26, 24, 21, 17, 19, , 16, 19, 21, 19, 16, 12, 14, 16, 17, 19, 23, , 21, 19, 24, 21, 16, 14, 12, , , ,] },
  C: { Am: [0, 3, 7], E7: [-5, -1, 2], A7: [0, 4, 7], Dm: [5, 8, 12], A: [0, 4, 7], D: [5, 9, 12] },
  string(kind, f) { // 撥弦：一小段雜訊在弦上來回，越來越柔和
    const c = Snd.c, base = Math.round(12 * Math.log2(f / 110) / 3) * 3, k = kind + base; if (!this.bufs[k]) { const F = 110 * 2 ** (base / 12), sr = c.sampleRate, N = Math.round(sr / F - .5), L = Math.floor(sr * (kind === 'g' ? 1.7 : 1.9)), b = c.createBuffer(1, L, sr), d = b.getChannelData(0); let lp = 0, mean = 0; const e = new Float32Array(N); for (let i = 0; i < N; i++) { const r = Math.random() * 2 - 1; lp += (r - lp) * (kind === 'g' ? .92 : kind === 'v' ? .3 : .14); e[i] = lp; mean += lp / N; } const q = Math.floor(N * (kind === 'g' ? .09 : .28)); for (let i = 0; i < N; i++) d[i] = (e[i] - mean) - (e[(i - q + N) % N] - mean) * .8; const s = kind === 'g' ? .5 : .5, dec = (kind === 'g' ? .9965 : .994) ** (110 / F + .35); for (let i = N; i < L; i++) d[i] = dec * (s * d[i - N] + (1 - s) * (i - N - 1 >= 0 ? d[i - N - 1] : 0)); let pk = .001; for (let i = 0; i < L; i++) pk = Math.max(pk, Math.abs(d[i])); for (let i = 0; i < L; i++) d[i] *= Math.min(1, (L - i) / (sr * .2)) / pk; this.bufs[k] = { b, f: sr / (N + .5) }; }
    return this.bufs[k];
  },
  pluck(kind, semi, t, v, pan = 0) {
    const c = Snd.c, f = 220 * 2 ** (semi / 12), go = (F, V, dt) => { const q = this.string(kind, F), s = c.createBufferSource(), g = c.createGain(); s.buffer = q.b; s.playbackRate.value = F / q.f; g.gain.value = V; s.connect(g).connect(kind === 'g' ? this.body : this.warm); s.start(t + dt); };
    if (kind === 'g') { go(f * 1.0016, v, 0); go(semi < 14 ? f * 2 * .999 : f * .9984, v * (semi < 14 ? .45 : .8), .007); } else go(f, v, 0);
  },
  reed(semi, t, d, v) { const c = Snd.c, f = 220 * 2 ** (semi / 12), g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2300; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .035); g.gain.setValueAtTime(v * .85, t + d * .75); g.gain.linearRampToValueAtTime(0, t + d); for (const [m, w] of [[1, 1], [1.006, .9], [2.003, .3]]) { const o = c.createOscillator(), q = c.createGain(); o.type = 'sawtooth'; o.frequency.value = f * m; q.gain.value = w * .33; o.connect(q).connect(lp); o.start(t); o.stop(t + d + .02); } lp.connect(g).connect(this.warm); },
  hit(kind, t, v) { const c = Snd.c, g = c.createGain(); if (kind === 'b') { const o = c.createOscillator(); o.frequency.setValueAtTime(105, t); o.frequency.exponentialRampToValueAtTime(44, t + .14); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .3); o.connect(g).connect(this.warm); o.start(t); o.stop(t + .32); } else { for (const f of [4186, 6270]) { const o = c.createOscillator(); o.frequency.value = f; o.connect(g); o.start(t); o.stop(t + .5); } g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + (kind === 'o' ? .45 : .07)); g.connect(this.warm); } },
  setup() { const c = Snd.c, p = (f, q, g) => { const b = c.createBiquadFilter(); b.type = 'peaking'; b.frequency.value = f; b.Q.value = q; b.gain.value = g; return b; }; this.body = p(480, 1.1, 5); const h = c.createBiquadFilter(); h.type = 'lowpass'; h.frequency.value = 2400; h.Q.value = .4; const lo = c.createBiquadFilter(); lo.type = 'highpass'; lo.frequency.value = 140; this.body.connect(h).connect(lo); this.vol = c.createGain(); this.vol.gain.value = 0; this.vol.connect(Snd.mus); lo.connect(this.vol); this.warm = c.createGain(); this.warm.gain.value = .9; const wl = c.createBiquadFilter(); wl.type = 'lowpass'; wl.frequency.value = 1500; this.warm.connect(wl).connect(this.vol); this.ok = 1; },
  /* L：現有樂器；慢速獨奏 → 每送一封信多一種樂器 → 全隊 */
  play(L) {
    if (!Snd.c) return; if (!this.ok) this.setup(); const c = Snd.c, now = c.currentTime; this.vol.gain.setTargetAtTime(this.level * (Voice.on ? .35 : 1) * (L.party ? .5 : .42), now, .5); if (this.next < now - .5) this.next = now + .1; while (this.next < now + .25) {
      const st = L.slow ? .4 : L.party ? .25 : .32; if (!L.party && Math.floor(this.n / 64) % 2) { this.n++; this.next += st * .55; continue; } // 奏完一段就靜一會，只聽風聲
      const bar = (L.party ? Math.floor(this.n / 4) : Math.floor(this.n / 128) * 16 + Math.floor(this.n / 4) % 16) % 32, part = L.party ? this.B : bar < 16 ? this.A : (L.reed ? this.B : this.A), b = bar % 16, q = this.n % 4, t = this.next, ch = part.ch[b], C = this.C[ch], i = b * 4 + q, m = part.m[i];
      if (m !== undefined) { const long = part.m[i + 1] === undefined, v = L.slow ? .34 : .4; this.pluck('g', m, t, v); if (long && !L.slow || (long && q === 0 && L.slow)) for (let k = 1; k < 3; k++) this.pluck('g', m, t + k * st * .5, v * (.3 - k * .08)); if (L.party && L.reed) this.reed(m, t, st * (long ? 1.9 : .92), .08); }
      if (L.slow) { if (q === 0) this.pluck('v', C[0] - 12, t, .34); else this.pluck('v', C[q % 3] , t, .13); }
      else if (L.viola) { if (q === 0) this.pluck('b', C[0] - 24, t, .6); else if (q === 2) this.pluck('b', C[2] - 24, t, .42); if (q % 2) C.forEach((k, j) => this.pluck('v', k, t + j * .012, .2)); } else if (q === 0) this.pluck('v', C[0] - 12, t, .3);
      if (L.reed && !L.party && q % 2) C.forEach(k => this.reed(k + 12, t, st * .5, .045)); if (L.party) { if (q === 0) this.hit('b', t, .26); if (q === 2) this.hit('c', t, .01); }
      this.n++; this.next += st;
    }
  }
};

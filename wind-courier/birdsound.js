/* 叫聲和拍翼聲：全部即時合成 */
Object.assign(Snd, {
  cry(f, d, v, pan = 0, at = 0, drop = .62, q = 5) { if (!this.c) return; const c = this.c, n = c.currentTime + at, o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), b = c.createBiquadFilter(), g = c.createGain(), pn = c.createStereoPanner(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * .8, n); o.frequency.linearRampToValueAtTime(f, n + d * .18); o.frequency.exponentialRampToValueAtTime(f * drop, n + d); l.frequency.value = 38; lg.gain.value = f * .035; l.connect(lg).connect(o.frequency); b.type = 'bandpass'; b.frequency.value = f * 1.9; b.Q.value = q; g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(v, n + d * .12); g.gain.exponentialRampToValueAtTime(.0008, n + d); pn.pan.value = pan; o.connect(b).connect(g).connect(pn).connect(this.out); o.start(n); l.start(n); o.stop(n + d); l.stop(n + d); },
  gull(k = 1, pan = rr(-.7, .7)) { const f = rr(880, 1080); for (let i = 0; i < (k > 1 ? 4 : 2); i++) this.cry(f * (1 - i * .03), .3 - i * .02, .13 * Math.min(k, 1.5), pan, i * .27); },
  raven(pan = 0) { for (let i = 0; i < 2; i++) this.cry(rr(300, 330), .26, .2, pan, i * .36, .8, 2); },
  wings(n, v = .3) { for (let i = 0; i < n; i++) setTimeout(() => this.whoosh(v * (1 - i / n * .5), 130, 620, .2), i * 105); }
});

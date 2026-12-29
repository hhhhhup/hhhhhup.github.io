/* A cartoon player for people without a camera. Keys and mouse move it, and the game reads it like a real body. */
const Puppet = (() => {
  const c = document.createElement('canvas'), W2 = 640, H2 = 360; c.width = W2; c.height = H2; const g = c.getContext('2d', { willReadFrequently: false }), m = document.createElement('canvas'); m.width = 160; m.height = 90; const mg = m.getContext('2d', { willReadFrequently: true }), F = new Float32Array(160 * 90);
  const A = 16 / 9, SW = .185, K = { move: 0, duck: 0, jy: 0, vy: 0, run: 0, h: [{ x: -.75, y: -1.35 }, { x: .75, y: -1.35 }], open: 0, blow: 0, yaw: 0, away: false }, cur = { move: 0, duck: 0, h: [{ x: -.75, y: -1.35 }, { x: .75, y: -1.35 }], open: 0 };
  let last = 0, T0 = 0;
  const rest = i => ({ x: i ? .75 : -.75, y: -1.35 });
  const api = { canvas: c, K, cur, rest, auto: null,
    step(now) {
      const dt = clamp((now - last) / 1000, .001, .05); last = now; T0 += dt; if (this.auto) this.auto(dt, K); else keysTo(K, dt);
      const k = 1 - Math.exp(-dt * 16); cur.move += (K.move - cur.move) * (1 - Math.exp(-dt * 9)); cur.duck += (K.duck - cur.duck) * k; cur.open += (K.open - cur.open) * k; for (const i of [0, 1]) { cur.h[i].x += (K.h[i].x - cur.h[i].x) * k; cur.h[i].y += (K.h[i].y - cur.h[i].y) * k; }
      if (K.vy || K.jy > 0) { K.jy += K.vy * dt; K.vy -= 13 * dt; if (K.jy <= 0) { K.jy = 0; K.vy = 0; } }
      const bob = K.run ? Math.sin(T0 * 15) * .13 * K.run : 0, cx = .5 + cur.move * SW * 1.15 / A, sy = .37 + cur.duck * SW * .72 - (K.jy + bob) * SW, X = d => cx + d * SW / A, Y = d => sy - d * SW, S = (i, x, y, v = 1) => { P.x[i] = X(x); P.y[i] = Y(y); P.v[i] = v; };
      if (K.away) { P.hit = false; draw(); return; }
      P.hit = true; P.asp = A; S(0, 0, .82); S(7, -.33, .86); S(8, .33, .86); S(9, -.13, .6); S(10, .13, .6); S(11, -.5, 0); S(12, .5, 0); const hip = -1.45 + cur.duck * .1; S(23, -.32, hip); S(24, .32, hip);
      const sw = K.run ? Math.sin(T0 * 7.5) * .55 * K.run : 0;
      for (const i of [0, 1]) { const s = i ? 1 : -1, h = { x: cur.h[i].x, y: cur.h[i].y + (K.run && !K.hold ? .75 + s * sw * 1.1 : 0) }, sx = s * .5, dx = h.x - sx, dy = h.y, L = Math.hypot(dx, dy) || .01, l = .78, q = Math.min(L, l * 1.98), hh = Math.sqrt(Math.max(0, l * l - q * q / 4)), ux = dx / L, uy = dy / L, f0 = s * -uy * .7 - ux > s * uy * .7 + ux ? 1 : -1, ex = sx + ux * q / 2 - uy * hh * f0, ey = uy * q / 2 + ux * hh * f0; S(13 + i, ex, ey); S(15 + i, sx + ux * q, uy * q); for (const j of [17, 19, 21]) S(j + i, sx + ux * (q + .18), uy * (q + .18)); const kn = Math.max(0, s * sw) * .5; S(25 + i, s * (.36 + cur.duck * .4), hip - .75 + cur.duck * .5 + kn); S(27 + i, s * .36, hip - 1.55 + cur.duck * .72 + kn * 1.4); }
      const f = P.face; f.x = P.x[9] + .13 * SW / A; f.y = P.y[9]; if (Cam.want.face) { Cam.setFace && Cam.setFace(cx + 0, Y(.6), SW * .66, cur.open * .3, K.blow ? .9 : .05, 0, K.blow ? .25 : .4, K.yaw); }
      draw(); if (Cam.want.mask) { mg.fillStyle = '#000'; mg.fillRect(0, 0, 160, 90); body(mg, 160, 90, 1); const D = mg.getImageData(0, 0, 160, 90).data; for (let i = 0; i < F.length; i++) F[i] = D[i * 4] / 255; Cam.onMask(F, 160, 90); }
    } };
  function body(q, w, h, solid) {
    const x = i => (1 - P.x[i]) * w, y = i => P.y[i] * h, s = SW * h, col = v => solid ? '#fff' : v, ln = (a, b, t, cc) => { q.strokeStyle = col(cc); q.lineWidth = t * s; q.lineCap = 'round'; q.beginPath(); q.moveTo(x(a), y(a)); q.lineTo(x(b), y(b)); q.stroke(); }, ci = (X2, Y2, r, cc) => { q.fillStyle = col(cc); q.beginPath(); q.arc(X2, Y2, r, 0, TAU); q.fill(); };
    if (K.away) return; for (const i of [0, 1]) { ln(23 + i, 25 + i, .46, '#3f74d8'); ln(25 + i, 27 + i, .34, '#ffb691'); ci(x(27 + i), y(27 + i), .24 * s, '#ff5c50'); }
    q.strokeStyle = q.fillStyle = col('#ffcf33'); q.lineJoin = 'round'; q.lineWidth = .36 * s; q.beginPath(); for (const i of [11, 12, 24, 23]) q.lineTo(x(i), y(i)); q.closePath(); q.fill(); q.stroke();
    for (const i of [0, 1]) { ln(11 + i, 13 + i, .32, '#ffcf33'); ln(13 + i, 15 + i, .25, '#ffb691'); ci(x(19 + i), y(19 + i), .17 * s, '#ffb691'); }
    const hx = x(0), hy = y(0); ci(hx, hy - .06 * s, .5 * s, '#ffb691'); q.fillStyle = col('#5a2030'); q.beginPath(); q.ellipse(hx, hy - .3 * s, .53 * s, .34 * s, 0, 0, TAU); q.fill(); if (solid) return;
    ci(hx - .17 * s, hy + .02 * s, .055 * s, '#1f2440'); ci(hx + .17 * s, hy + .02 * s, .055 * s, '#1f2440'); q.fillStyle = '#8a2030'; q.beginPath(); q.ellipse(hx, hy + .24 * s, (K.blow ? .06 : .12) * s, (.03 + cur.open * .14 + (K.blow ? .05 : 0)) * s, 0, 0, TAU); q.fill();
  }
  function draw() { const w = W2, h = H2; g.fillStyle = '#7cc3bd'; g.fillRect(0, 0, w, h); g.fillStyle = '#5aa39d'; g.fillRect(0, h * .84, w, h * .16); g.fillStyle = '#e9fbf6'; g.fillRect(w * .08, h * .12, w * .19, h * .36); g.fillStyle = '#c98f5a'; g.fillRect(w * .74, h * .38, w * .2, h * .46); g.fillStyle = '#a86f40'; g.fillRect(w * .74, h * .58, w * .2, h * .03); body(g, w, h, 0); }
  /* keys: arrows step and squat, space jumps, Q and E raise one hand, W both, the mouse is the nearest hand */
  const D = {}, mouse = { x: 0, y: 0, on: 0 }; addEventListener('keydown', e => { if (window.CAM_SIM !== api) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; D[k] = 1; if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', ' '].includes(e.key)) e.preventDefault(); }); addEventListener('keyup', e => { D[e.key.length === 1 ? e.key.toLowerCase() : e.key] = 0; }); addEventListener('blur', () => { for (const k in D) D[k] = 0; });
  addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth; mouse.y = e.clientY / innerHeight; mouse.on = 3; });
  const POSE = { 1: [[-.14, 1.45], [.14, 1.45]], 2: [[-1.2, .95], [1.2, .95]], 3: [[-1.35, -1.05], [1.35, -1.05]], 4: [[-1.95, 0], [1.95, 0]], 5: [[-1.45, 1.15], [1.45, 1.15]] };
  function keysTo(K, dt) {
    K.move = (D.ArrowRight ? 1 : 0) - (D.ArrowLeft ? 1 : 0); K.duck = D.ArrowDown ? 1 : 0; if (D[' '] && !K.jy && !K.vy) K.vy = 3.4; K.run = D.r ? 1 : 0; const h = [rest(0), rest(1)]; mouse.on -= dt;
    if (mouse.on > 0) { const [kx, ky] = Cam.fit(), px = (mouse.x - .5) / kx + .5, py = (mouse.y - .5) / ky + .5, i = px < P.cx ? 0 : 1; h[i] = { x: (px - P.cx) * A / SW, y: (P.sy - py) / SW }; }
    if (D.q || D.w || D.ArrowUp) h[0] = { x: -.6, y: 1.4 }; if (D.e || D.w || D.ArrowUp) h[1] = { x: .6, y: 1.4 }; if (D.c) h[0] = { x: -.05, y: -.55 }, h[1] = { x: .05, y: -.55 }; if (D.x) h[0] = { x: -1.95, y: 0 }, h[1] = { x: 1.95, y: 0 }; if (D.v) h[1] = { x: .08, y: .55 }; if (D.f) { const a = T0 * 9; h[1] = { x: .5 + Math.cos(a) * 1.3, y: Math.sin(a) * 1.3 }; }
    for (const k in POSE) if (D[k]) { h[0] = { x: POSE[k][0][0], y: POSE[k][0][1] }; h[1] = { x: POSE[k][1][0], y: POSE[k][1][1] }; } K.h[0] = h[0]; K.h[1] = h[1]; K.open = D.m ? 1 : 0; K.blow = D.b ? 1 : 0;
  }
  return api;
})();
/* which keys to show for each movement when playing without a camera */
const KEYNAME = { step: '← →', duck: '↓', jump: 'Space', run: 'hold R', clap: 'C', hug: 'X, then C', tear: 'C, then X', up: '↑', handL: 'Q', handR: 'E', reach: 'mouse', spin: 'hold F', nose: 'V', O: '1', W: '2', A: '3', T: '4', Y: '5', blow: 'hold B', wipe: 'mouse', punch: 'mouse', hold: 'C … X', pull: '↑, then ↓ off', push: '↑', tail: 'mouse' };

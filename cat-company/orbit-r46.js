// 鏡頭：圍住隻貓轉一整圈。留喺屋入面，撞到牆或者傢俬就拉近，同時放闊視角，隻貓睇落大細差唔多
(() => {
const N = window.Neko, { clamp, lerp, sstep } = N, PI = Math.PI, wr = a => Math.atan2(Math.sin(a), Math.cos(a)), BASE = 30, MAXF = 58;
// 傢俬：[x0,y0,z0, x1,y1,z1]，貓喺入面嗰件唔計
const FIX = [[-21, 0, -10.6, -16, 4.4, 9.5], [-20.6, 4, 6.2, -17.4, 7, 9.8], [-8.7, 0, -11.7, -6.3, 11, -9.3], [-9.9, 10.3, -12.9, -5.1, 11.6, -8.1], [9.8, 0, -15, 22.2, 8.5, -11.2], [17.8, 5.6, -15, 22.6, 12.4, -11], [-16.6, 12.8, -14.1, -11.4, 16.3, -8.9], [-14.35, 0, -11.85, -13.65, 13, -11.15], [-20.4, 9.5, -14.9, -16.2, 18, -11]];
N.orbit = room => { const o = { az: 0, len: null, fov: BASE, front: 0, sofa: 0 }, BX = [];
  const gather = () => { BX.length = 0; for (const b of FIX) { if (!room.post.col.visible && b[3] === -6.3) continue; BX.push(b); } const w = room.warm; if (w && w.kind && w.sc > .5) { const h = w.kind === 'fan' ? 7.2 : 5.5; BX.push([w.p.x - 2.6, 0, w.p.z - 2.5, w.p.x + 2.6, h, w.p.z + 2.5]); } };
  const low = () => { const l = room.lit, b = room.bed; if (l && l.g.visible) BX.push([l.x - l.hx, 0, l.z - l.hz, l.x + l.hx, 1.2, l.z + l.hz]); BX.push([b.x - 2.6 * b.k, 0, b.z - 2.6 * b.k, b.x + 2.6 * b.k, 1.1, b.z + 2.6 * b.k]); };
  const ray = (t, az, e, d) => { const dx = Math.sin(az) * Math.cos(e), dy = Math.sin(e), dz = Math.cos(az) * Math.cos(e), M = .6; let L = d; if (dx > 1e-4) L = Math.min(L, (23.1 - t.x) / dx); else if (dx < -1e-4) L = Math.min(L, (t.x + 19) / -dx); if (dz < -1e-4) L = Math.min(L, (t.z + 14) / -dz); else if (o.sofa && dz > 1e-4) L = Math.min(L, (20.6 - t.z) / dz);
    for (const b of BX) { let a = 0, c = L; const P = [t.x, t.y, t.z], D = [dx, dy, dz]; if (P[0] > b[0] - M && P[0] < b[3] + M && P[1] > b[1] - M && P[1] < b[4] + M && P[2] > b[2] - M && P[2] < b[5] + M) continue; for (let i = 0; i < 3 && a <= c; i++) { const lo = b[i] - M, hi = b[i + 3] + M; if (Math.abs(D[i]) < 1e-6) { if (P[i] < lo || P[i] > hi) a = 1e9; } else { let u = (lo - P[i]) / D[i], v = (hi - P[i]) / D[i]; if (u > v) [u, v] = [v, u]; a = Math.max(a, u); c = Math.min(c, v); } } if (a <= c && a < L) L = Math.max(.5, a); } return L; };
  // 兩邊各望少少：行到支柱前面會慢慢拉近，唔會突然彈
  const len = o.avail = (t, az, e, d) => { let L = d; for (const k of [0, -.08, .08, -.17, .17]) L = Math.min(L, ray(t, az + k, e, d) + Math.abs(k) * 30); return L; };
  // 回傳：實際方向、距離、視角
  o.step = (t, az, e, d, dt, sofa) => { o.sofa = sofa; gather(); low(); const need = Math.min(d, 8.2); if (len(t, az, e, d) < need) { let g = null; for (let i = 1; i < 64 && g === null; i++) for (const s of (wr(az) > 0) === !sofa ? [-1, 1] : [1, -1]) if (len(t, az + s * i * .05, e, d) >= need) { g = s * i * .05; break; } if (g !== null) az += g * (1 - Math.exp(-dt * 4.5)); }
    const L = len(t, az, e, d); o.len = o.len === null ? L : lerp(o.len, L, 1 - Math.exp(-dt * (L < o.len ? 9 : 2.6))); o.len = Math.min(o.len, Math.max(L, ray(t, az, e, d))); const k = Math.max(1, d / Math.max(.5, o.len)), f = Math.min(MAXF, 2 * Math.atan(Math.tan(BASE * PI / 360) * k) * 180 / PI); o.fov = lerp(o.fov, f, 1 - Math.exp(-dt * 9)); return az; };
  // 第四面牆、沙發：鏡頭喺佢哋後面就收起，好似娃娃屋咁
  o.show = (z, dt, now) => { const on = o.sofa || z < 12.3 ? 1 : 0; o.front = now ? on : clamp(o.front + (on ? 1 : -1) * dt * 4.5, 0, 1); const h = room.house; if (h && h.front) { h.front.visible = o.front > .01; N.houseU.uFrK.value = o.front; } };
  o.wr = wr; return o; };
})();

/* minimap.js：左下角小地圖。北永遠向上，只有小滿的箭嘴會轉；收信人只圈出大概一帶。 */
const MM = {
  on: true, x: 420, z: -270, last: 0, R: 880,
  at(k) { return typeof k === 'string' ? AC.M.pl[k] : k; },
  icon(x, k, s) { // 白底深色小圖案
    x.save(); x.lineJoin = x.lineCap = 'round'; for (const [c, w] of [['#fff8e6', s * .5], [INK, s * .13]]) { x.strokeStyle = x.fillStyle = c; x.lineWidth = w; x.beginPath(); const L = a => a.forEach(([u, v], i) => i ? x.lineTo(u * s, v * s) : x.moveTo(u * s, v * s));
      if (k === 'castle') L([[-1, .8], [-1, -.7], [-.55, -.7], [-.55, -.3], [-.22, -.3], [-.22, -.7], [.22, -.7], [.22, -.3], [.55, -.3], [.55, -.7], [1, -.7], [1, .8], [-1, .8]]); else if (k === 'lift') L([[-.45, .9], [-.45, -.5], [-.7, -.5], [-.7, -.95], [.7, -.95], [.7, -.5], [.45, -.5], [.45, .9], [-.45, .9]]); else if (k === 'church') L([[-.9, .8], [-.9, -.8], [-.35, -.8], [-.35, -.1], [0, -.4], [.35, -.1], [.35, -.8], [.9, -.8], [.9, .8], [-.9, .8]]); else if (k === 'dome') { x.arc(0, 0, s * .8, Math.PI, 0); x.lineTo(s * .8, s * .8); x.lineTo(-s * .8, s * .8); x.closePath(); } else if (k === 'arch') { L([[-.95, .8], [-.95, -.8], [.95, -.8], [.95, .8], [.4, .8]]); x.lineTo(s * .4, s * .1); x.arc(0, s * .1, s * .4, 0, Math.PI, true); x.lineTo(-s * .4, s * .8); x.closePath(); } else if (k === 'tower') L([[-.6, .9], [-.6, -.3], [-.85, -.3], [-.85, -.9], [.85, -.9], [.85, -.3], [.6, -.3], [.6, .9], [-.6, .9]]); else if (k === 'star') x.arc(0, 0, s * .42, 0, 7);
      if (c === INK && k !== 'star') { x.fillStyle = '#f0a63c'; x.fill(); } else x.fill(); x.stroke(); } x.restore();
  },
  toggle() { this.on = !this.on; $('mmap').hidden = !this.on; $('bMap').textContent = this.on ? '收起地圖' : '打開地圖'; },
  reset() { this.x = AC.M.fol ? S.pos.x : AC.M.c[0]; this.z = AC.M.fol ? S.pos.z : AC.M.c[1]; this.trail = []; this.near = ''; $('mapN').textContent = ''; },
  draw(t, dt) {
    const show = this.on && S.stage === 'lis' && AC.ch !== 'cave' && !/cover|intro|done|quiz|report/.test(S.ph); $('mmap').hidden = !show; if (!show || !LW) return;
    const M = AC.M, CMAP = M.box, p = S.pos, far = !M.still && /run3|land/.test(S.ph), gx = M.fol ? p.x : far ? clamp(p.x - 160, ...M.cx) : clamp(M.c[0], p.x - M.c[2] * .77, p.x + M.c[2] * .77), gz = M.fol ? p.z : far ? clamp(p.z, ...M.cz) : clamp(M.c[1], p.z - M.c[2] * .77, p.z + M.c[2] * .77), e = 1 - Math.exp(-dt * 1.6); this.x += (gx - this.x) * e; this.z += (gz - this.z) * e;
    if (!this.trail.length || Math.hypot(p.x - this.trail.at(-1)[0], p.z - this.trail.at(-1)[1]) > 14) { this.trail.push([p.x, p.z]); if (this.trail.length > 420) this.trail.shift(); }
    if (t - this.last < .05 && t >= this.last) return; this.last = t; const c = $('mapC'), x = c.getContext('2d'), N = c.width, h = N / 2, k = (h - 8) / M.c[2], q = (a, b) => [h + (a - this.x) * k, h + (b - this.z) * k];
    x.save(); x.clearRect(0, 0, N, N); x.beginPath(); x.arc(h, h, h - 5, 0, 7); x.clip(); x.fillStyle = SEA; x.fillRect(0, 0, N, N); const b = M.live ? M.live() : cityMap(), a0 = q(CMAP[0], CMAP[1]), a1 = q(CMAP[2], CMAP[3]); x.imageSmoothingEnabled = true; x.drawImage(b, a0[0], a0[1], a1[0] - a0[0], a1[1] - a0[1]);
    // 大橋
    for (const [U, V] of M.lines()) { const u = q(...U), v = q(...V); for (const [s, w] of [['#fff8e6', 9], [CORAL, 5]]) { x.strokeStyle = s; x.lineWidth = w; x.beginPath(); x.moveTo(...u); x.lineTo(...v); x.stroke(); } }
    // 航線：只在固定路線時顯示
    const L = S.ph === 'run3' || S.ph === 'land' ? LW.c3 : /ready|edge|fall|run1|isle/.test(S.ph) ? LW.c1 : /lift|run2/.test(S.ph) ? LW.c2 : null; if (L) { x.setLineDash([9, 9]); x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 4.5; x.beginPath(); for (let i = Math.max(0, Math.floor(L.i)); i < L.p.length; i += 3) { const a = q(L.p[i].x, L.p[i].z); i === Math.max(0, Math.floor(L.i)) ? x.moveTo(...a) : x.lineTo(...a); } x.stroke(); x.setLineDash([]); }
    x.strokeStyle = 'rgba(255,211,77,.95)'; x.lineWidth = 5; x.lineJoin = x.lineCap = 'round'; x.beginPath(); this.trail.forEach(([u, v], i) => { const a = q(u, v); i ? x.lineTo(...a) : x.moveTo(...a); }); x.stroke();
    // 信在哪一帶：圓心故意偏開
    if (S.ph === 'free' && AC.want && AC.ft > -1) { const n = LW.npc.find(o => o.k === AC.want), o = M.off[AC.want], a = q(n.x + o[0], n.z + o[1]), r = 175 * k; x.fillStyle = `rgba(228,87,59,${.3 + Math.sin(t * 2.4) * .08})`; x.strokeStyle = '#fff'; x.lineWidth = 3; x.setLineDash([7, 7]); x.beginPath(); x.arc(a[0], a[1], r, 0, 7); x.fill(); x.stroke(); x.setLineDash([]); }
    let nr = null, nd = 190; for (const [key, zh, en, ic] of M.spots) { const A = this.at(key), a = q(...A), d = Math.hypot(A[0] - p.x, A[1] - p.z); if (d < nd) { nd = d; nr = [zh, en]; } if (ic && ic !== 'bridge') { x.save(); x.translate(...a); this.icon(x, ic, d < 190 ? 21 : 16); x.restore(); } }
    if (S.ph === 'free') for (const d of LW.pads || []) { const v = d.at(), a = q(v.x, v.z); x.strokeStyle = '#fff8e6'; x.lineWidth = 8; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(a[0], a[1] - 20); x.stroke(); x.strokeStyle = INK; x.lineWidth = 3; x.stroke(); x.fillStyle = '#2f8b8a'; x.strokeStyle = '#fff8e6'; x.beginPath(); x.moveTo(a[0], a[1] - 22); x.lineTo(a[0] + 15, a[1] - 15); x.lineTo(a[0], a[1] - 9); x.closePath(); x.stroke(); x.fill(); }
    M.over?.(x, q, k);
    for (const n of LW.npc) if (n.done) { const a = q(n.x, n.z); x.fillStyle = '#fff8e6'; x.strokeStyle = CORAL; x.lineWidth = 3; x.beginPath(); x.rect(a[0] - 13, a[1] - 9, 26, 18); x.fill(); x.moveTo(a[0] - 13, a[1] - 9); x.lineTo(a[0], a[1] + 2); x.lineTo(a[0] + 13, a[1] - 9); x.stroke(); }
    { const a = q(p.x, p.z); x.translate(...a); x.rotate(-S.yaw); x.fillStyle = CORAL; x.strokeStyle = '#fff'; x.lineWidth = 4.5; x.lineJoin = 'round'; x.beginPath(); x.moveTo(0, -19); x.lineTo(13, 14); x.lineTo(0, 7); x.lineTo(-13, 14); x.closePath(); x.stroke(); x.fill(); } x.restore();
    x.strokeStyle = '#fff5e0'; x.lineWidth = 8; x.beginPath(); x.arc(h, h, h - 5, 0, 7); x.stroke(); x.fillStyle = INK; x.beginPath(); x.arc(h, 20, 18, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = '900 23px "Chiron GoRound TC","PingFang HK","Noto Sans TC",sans-serif'; x.textAlign = 'center'; x.fillText('北', h, 28);
    const nm = nr ? nr.join('|') : ''; if (nm !== this.near) { this.near = nm; const o = $('mapN'); o.textContent = ''; if (nr) { const u = document.createElement('b'), v = document.createElement('span'); u.textContent = nr[0]; v.textContent = nr[1]; o.append(u, v); } }
  }
};

// 氣溫：跟你揀嘅城市，屋入面再打個折；貓貓瞓覺、搵位、玩、飲水都跟住慢慢變
// 貓最慳力嘅溫度係 30–38 度，比人高好多：人覺得啱啱好，佢已經想搵暖位；人覺得熱，佢先開始覺得暖
(() => {
const N = window.Neko, T = THREE, { clamp, lerp, sstep } = N, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), R = Math.random, rr = (a, b) => a + R() * (b - a), pick = a => a[R() * a.length | 0], B = N.Brain.prototype, RY = N.rhythm;
// 城市：id、名、地區、緯度、經度、時區、每月平均氣溫（查唔到即時天氣就用呢個估）
const CT = [
  ['hk', '香港', '港澳台', 22.30, 114.17, 'Asia/Hong_Kong', [16.5, 17.1, 19.5, 23, 26.3, 28.3, 28.9, 28.7, 27.9, 25.7, 22.2, 18.2]],
  ['mo', '澳門', '港澳台', 22.20, 113.55, 'Asia/Macau', [15.3, 16, 18.5, 22.2, 25.7, 27.7, 28.4, 28.2, 27.3, 25, 21.5, 17.1]],
  ['tpe', '台北', '港澳台', 25.04, 121.51, 'Asia/Taipei', [16.6, 17.2, 19, 22.5, 25.8, 28.3, 30.1, 29.7, 27.8, 24.7, 22, 18.2]],
  ['txg', '台中', '港澳台', 24.15, 120.68, 'Asia/Taipei', [16.9, 17.8, 20.2, 23.6, 26.4, 28.1, 28.8, 28.5, 27.7, 25.4, 22.2, 18.5]],
  ['khh', '高雄', '港澳台', 22.63, 120.30, 'Asia/Taipei', [19.7, 20.7, 23, 25.8, 28, 29.1, 29.4, 28.9, 28.5, 27, 24.6, 21.2]],
  ['tyo', '東京', '日本', 35.69, 139.75, 'Asia/Tokyo', [5.4, 6.1, 9.4, 14.3, 18.8, 21.9, 25.7, 26.9, 23.3, 18, 12.5, 7.7]],
  ['osa', '大阪', '日本', 34.68, 135.52, 'Asia/Tokyo', [6.2, 6.6, 9.9, 15.2, 20.1, 23.6, 27.7, 29, 25.2, 19.5, 13.8, 8.7]],
  ['kyo', '京都', '日本', 35.01, 135.73, 'Asia/Tokyo', [4.8, 5.4, 8.8, 14.4, 19.5, 23.3, 27.3, 28.5, 24.4, 18.4, 12.5, 7.2]],
  ['ngo', '名古屋', '日本', 35.17, 136.97, 'Asia/Tokyo', [4.8, 5.5, 9.2, 14.6, 19.4, 23, 26.9, 28.2, 24.5, 18.6, 12.6, 7.2]],
  ['fuk', '福岡', '日本', 33.58, 130.38, 'Asia/Tokyo', [6.9, 7.8, 10.8, 15.4, 19.9, 23.3, 27.4, 28.4, 24.7, 19.6, 14.2, 9.1]],
  ['spk', '札幌', '日本', 43.06, 141.33, 'Asia/Tokyo', [-3.2, -2.7, 1.1, 7.3, 13, 17, 21.1, 22.3, 18.6, 12.1, 5.2, -.9]],
  ['oka', '那霸', '日本', 26.21, 127.69, 'Asia/Tokyo', [17.3, 17.5, 19.1, 21.5, 24.2, 27.2, 29.1, 29, 27.9, 25.5, 22.5, 19]],
  ['sel', '首爾', '亞洲其他', 37.57, 126.97, 'Asia/Seoul', [-1.9, .7, 6.1, 12.6, 18.2, 22.7, 25.3, 26.1, 21.6, 15, 7.5, .2]],
  ['gz', '廣州', '亞洲其他', 23.13, 113.26, 'Asia/Shanghai', [13.8, 15.5, 18.4, 22.6, 26.2, 28.2, 29, 28.7, 27.5, 24.7, 20.4, 15.5]],
  ['sz', '深圳', '亞洲其他', 22.54, 114.06, 'Asia/Shanghai', [15.7, 16.9, 19.5, 23.2, 26.4, 28.3, 28.9, 28.6, 27.7, 25.3, 21.4, 17.2]],
  ['sh', '上海', '亞洲其他', 31.23, 121.47, 'Asia/Shanghai', [5, 6.7, 10.8, 16.3, 21.6, 24.9, 29.4, 29, 25, 19.8, 13.7, 7.4]],
  ['bj', '北京', '亞洲其他', 39.90, 116.41, 'Asia/Shanghai', [-2.7, .6, 7.6, 15.7, 21.9, 25.7, 27.2, 26.1, 21.2, 13.8, 5.2, -1]],
  ['sin', '新加坡', '亞洲其他', 1.35, 103.82, 'Asia/Singapore', [26.8, 27.3, 27.9, 28.2, 28.6, 28.5, 28.2, 28.1, 28, 27.9, 27.2, 26.8]],
  ['kul', '吉隆坡', '亞洲其他', 3.14, 101.69, 'Asia/Kuala_Lumpur', [27.2, 27.7, 28.1, 28.2, 28.6, 28.5, 28.1, 28.1, 27.8, 27.6, 27.2, 27]],
  ['bkk', '曼谷', '亞洲其他', 13.75, 100.50, 'Asia/Bangkok', [27.6, 28.7, 29.8, 30.8, 30.5, 29.7, 29.3, 29.1, 28.7, 28.5, 28.4, 27.4]],
  ['lon', '倫敦', '歐美澳紐', 51.51, -.13, 'Europe/London', [5.7, 6, 8, 10.6, 13.7, 16.8, 19, 18.7, 15.9, 12.3, 8.4, 5.9]],
  ['man', '曼徹斯特', '歐美澳紐', 53.48, -2.24, 'Europe/London', [4.5, 4.8, 6.4, 8.9, 12, 14.6, 16.5, 16.2, 13.8, 10.5, 7.2, 4.8]],
  ['yvr', '溫哥華', '歐美澳紐', 49.28, -123.12, 'America/Vancouver', [4.2, 4.8, 6.7, 9.5, 13, 15.6, 18.2, 18.3, 15.1, 10.6, 6.5, 3.9]],
  ['yyz', '多倫多', '歐美澳紐', 43.65, -79.38, 'America/Toronto', [-3.5, -2.9, 1.6, 7.6, 14.2, 19.6, 22.5, 21.6, 17.6, 10.8, 4.9, -.3]],
  ['nyc', '紐約', '歐美澳紐', 40.71, -74.01, 'America/New_York', [.9, 2.3, 6, 11.9, 17.3, 22.4, 25.3, 24.5, 20.8, 14.8, 9, 3.9]],
  ['sfo', '三藩市', '歐美澳紐', 37.77, -122.42, 'America/Los_Angeles', [10.7, 11.8, 12.7, 13.4, 14.3, 15.4, 16, 16.8, 17.3, 16.4, 13.4, 10.8]],
  ['lax', '洛杉磯', '歐美澳紐', 34.05, -118.24, 'America/Los_Angeles', [14.6, 14.9, 15.9, 17.3, 18.8, 20.7, 23, 23.6, 22.9, 20.4, 17, 14.3]],
  ['syd', '悉尼', '歐美澳紐', -33.87, 151.21, 'Australia/Sydney', [23.5, 23.4, 22.1, 19.5, 16.6, 14.2, 13.4, 14.5, 17, 18.9, 20.4, 22.1]],
  ['mel', '墨爾本', '歐美澳紐', -37.81, 144.96, 'Australia/Melbourne', [20.8, 20.8, 18.8, 15.6, 12.8, 10.6, 10.1, 11, 13, 15.1, 17.3, 19.1]],
  ['akl', '奧克蘭', '歐美澳紐', -36.85, 174.76, 'Pacific/Auckland', [19.8, 20.3, 18.9, 16.5, 14, 11.8, 10.9, 11.4, 12.9, 14.4, 16.2, 18.5]],
].map(([id, n, g, la, lo, tz, m]) => ({ id, n, g, la, lo, tz, m }));
const MAN = { cold: 7, mild: 23, hot: 35 }, H = 36e5, KEY = 'neko-wx';
const IN = o => o < 21 ? 21 + (o - 21) * .33 : 21 + (o - 21) * .75;   // 出面幾多度，屋入面大約幾多度
const CL = N.climate = { cities: CT, mode: 'auto', city: null, live: null, out: 23, day: 23, room: 22.5, warmK: 0, base: 22.5, src: 'avg', active: false, on0: null, IN };
CL.find = id => CT.find(c => c.id === id) || null;
CL.guess = () => { let z = ''; try { z = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { } return CT.find(c => c.tz === z) && (z === 'Asia/Shanghai' ? CL.find('sh') : CT.find(c => c.tz === z)) || CL.find('hk'); };
// 當地鐘數同月份
const local = (c, t) => { try { const p = new Intl.DateTimeFormat('en-GB', { timeZone: c.tz, hour: '2-digit', minute: '2-digit', month: 'numeric', day: 'numeric', hourCycle: 'h23' }).formatToParts(t), g = k => +p.find(x => x.type === k).value; return { h: g('hour') + g('minute') / 60, m: g('month') - 1, d: g('day') }; } catch (e) { const d = new Date(t); return { h: d.getHours() + d.getMinutes() / 60, m: d.getMonth(), d: d.getDate() }; } };
const avgDay = (c, t) => { const l = local(c, t), a = (l.d - 15) / 30, j = (l.m + (a < 0 ? 11 : 1)) % 12; return lerp(c.m[l.m], c.m[j], Math.abs(a)); };
const liveAt = t => { const L = CL.live; if (!L || L.id !== CL.city.id) return null; const x = (t / 1000 - L.t0) / 3600, i = Math.floor(x); if (i < 0 || i + 1 >= L.T.length || L.T[i] == null || L.T[i + 1] == null) return null; return lerp(L.T[i], L.T[i + 1], x - i); };
CL.calc = () => { if (CL.fix != null) { CL.out = CL.day = CL.fix; CL.src = 'man'; return; } if (CL.mode !== 'auto') { CL.out = CL.day = MAN[CL.mode]; CL.src = 'man'; return; } const c = CL.city, t = Date.now(), a = liveAt(t); if (a != null) { CL.out = a; let s = 0, n = 0; for (let i = 0; i < 24; i++) { const v = liveAt(t - i * H); if (v != null) { s += v; n++; } } CL.day = n > 8 ? s / n : a; CL.src = 'live'; } else { CL.day = avgDay(c, t); CL.out = CL.day + 3.2 * Math.cos((local(c, t).h - 14.5) / 12 * Math.PI); CL.src = 'avg'; } };
// 向 Open-Meteo 攞氣溫：淨係送出城市嘅經緯度
let busy = 0, tryT = 0;
CL.pull = async force => { const c = CL.city; if (!c || CL.mode !== 'auto' || CL.fix != null || busy) return; const L = CL.live; if (!force && L && L.id === c.id && Date.now() - L.at < H) return; if (!force && Date.now() < tryT) return; busy = 1; tryT = Date.now() + 3e5; const ab = window.AbortController ? new AbortController() : null, to = setTimeout(() => ab && ab.abort(), 9000);
  try { const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${c.la}&longitude=${c.lo}&hourly=temperature_2m&past_days=1&forecast_days=3&timeformat=unixtime&timezone=GMT`, { signal: ab && ab.signal, credentials: 'omit', referrerPolicy: 'no-referrer' }); if (!r.ok) throw 0; const j = await r.json(), q = j.hourly; if (!q || !Array.isArray(q.time) || !Array.isArray(q.temperature_2m) || q.time.length < 24 || !isFinite(q.temperature_2m[0])) throw 0; CL.live = { id: c.id, at: Date.now(), t0: +q.time[0], T: q.temperature_2m.map(v => typeof v === 'number' && v > -70 && v < 65 ? v : null) }; try { localStorage.setItem(KEY, JSON.stringify(CL.live)); } catch (e) { } const o0 = CL.out; CL.calc(); CL.kind(); if (!L || L.id !== c.id || Math.abs(CL.out - o0) > 4) CL.snap(); CL.onSee && CL.onSee(); } catch (e) { } clearTimeout(to); busy = 0; };
// 開暖爐：屋內慢慢暖上去，大約一分鐘升第一度，十分鐘左右去到頂；熄咗就慢慢涼返
const UP = 230, DN = 480, rise = () => clamp(24 - CL.base, 2, 6.5);
CL.rising = () => !!(CL.w && CL.w.kind === 'heat' && CL.w.on && (1 - CL.warmK) * rise() > .5);
// 一日平均 17 度或以下擺暖爐，27 度或以上擺風扇；中間就收起。界線留返少少距離，唔會日日搬嚟搬去
CL.kind = now => { const w = CL.w; if (!w) return; const d = CL.day, k0 = w.next ? w.next.kind : w.kind; let k = null; if (d <= (k0 === 'heat' ? 18.5 : 17)) k = 'heat'; else if (d >= (k0 === 'fan' ? 25.5 : 27)) k = 'fan'; if (k !== k0) { w.set(k, now); CL.onKind && CL.onKind(k); } };
// 開頁第一件事就去查，間屋執好之前多數已經有答案
CL.begin = (s, fix) => { CL.city = CL.find(s && s.c) || CL.guess(); CL.mode = s && (MAN[s.m] || s.m === 'auto') ? s.m : 'auto'; if (fix != null && isFinite(fix)) CL.fix = +fix; try { const L = JSON.parse(localStorage.getItem(KEY)); if (L && L.id === CL.city.id && Array.isArray(L.T)) CL.live = L; } catch (e) { } CL.calc(); CL.pull(); };
CL.start = (room, s, o = {}) => { CL.w = room.warm; CL.brs = o.brs || (() => []); CL.onKind = o.onKind; CL.onSee = o.onSee; CL.active = true; CL.calc(); CL.kind(true); CL.snap(0); const w = CL.w; if (s && s.on && w && w.kind === s.k && Date.now() - s.on < (w.kind === 'heat' ? 3 : 8) * H) { w.on = true; w.k = 1; CL.on0 = s.on; if (w.kind === 'heat') { const t = s.wt || s.on; CL.snap(1 - (1 - (s.wk || 0)) * Math.exp(-(Date.now() - t) / 1e3 / UP)); } } else if (s && s.wk > 0 && w && w.kind === 'heat' && s.wt) CL.snap(s.wk * Math.exp(-(Date.now() - s.wt) / 1e3 / DN)); let q = 0; const s0 = room.step; room.step = (dt, cam) => { s0.call(room, dt, cam); if ((q -= dt) < 0) { q = 5; CL.tick(5); } }; };
CL.tick = dt => { if (!CL.active) return; CL.calc(); CL.kind(); CL.pull(); const w = CL.w, h = w && w.kind === 'heat' && w.on ? 1 : 0; CL.warmK += (h - CL.warmK) * (1 - Math.exp(-dt / (h ? UP : DN))); if (w && w.kind !== 'heat') CL.warmK = 0; CL.base += (IN(CL.out * .5 + CL.day * .5) - CL.base) * (1 - Math.exp(-dt / 90)); CL.room = CL.base + CL.warmK * rise(); if (w && w.on && CL.on0 && Date.now() - CL.on0 > (w.kind === 'heat' ? 3 : 8) * H) { CL.turn(false); CL.onSee && CL.onSee('timer'); } };
CL.snap = k => { CL.warmK = k ?? (CL.w && (CL.w.next ? CL.w.next.kind : CL.w.kind) === 'heat' ? CL.warmK : 0); CL.base = IN(CL.out * .5 + CL.day * .5); CL.room = CL.base + CL.warmK * rise(); };   // 換城市：屋內溫度即刻跟，隻貓就慢慢先有反應
CL.setCity = id => { const c = CL.find(id); if (!c) return; CL.city = c; CL.mode = 'auto'; if (CL.live && CL.live.id !== id) CL.live = null; tryT = 0; CL.calc(); CL.kind(); CL.snap(); CL.pull(true); };
CL.setMode = m => { CL.mode = MAN[m] ? m : 'auto'; CL.calc(); CL.kind(); CL.snap(); if (CL.mode === 'auto') CL.pull(); };
CL.level = () => { const t = CL.room; return t < 19 ? 'cold' : t < 26.5 ? 'mild' : t < 30 ? 'warm' : 'hot'; };
CL.turn = v => { const w = CL.w; if (!w || !w.kind || w.next) return; w.on = v ?? !w.on; CL.on0 = w.on ? Date.now() : null; N.sound.knob && N.sound.knob(); for (const b of CL.brs()) b.thSee(w.on); };
CL.pack = () => ({ c: CL.city && CL.city.id, m: CL.mode, on: CL.w && CL.w.on ? CL.on0 : 0, k: CL.w && CL.w.kind, wk: +CL.warmK.toFixed(3), wt: Date.now() });

// ============================================================ 貓貓
const g = (h, m, s) => { let d = Math.abs(h - m); d = Math.min(d, 24 - d); return Math.exp(-d * d / (2 * s * s)); };
const ZERO = { c0: 0, b0: 0, h0: 0, cold: 0, hot: 0, f: 23 };
const PN = { heat: '暖爐邊', fan: '風扇旁邊', floor: '木地板上面', sun: '太陽底', bed: '貓窩' };
const IDS = { '縮埋手手做麵包': 1, '趴低抖下': 1, '攤低抖下': 1, '青蛙趴': 1, '側住身坐低': 1, '捲埋一嚿': 1 };
const ALT = { side: ['攤低散熱', '天熱：身體攤開，散熱快啲'], sploot: ['青蛙趴', '個肚貼地散熱'], longS: ['攤到長長一條', '天熱：身體拉長，散熱快啲'], loaf: ['縮埋手手做麵包', '天凍：手腳收埋，留住體溫'], curl: ['捲埋一嚿', '天凍：捲實啲，留住體溫'] };
const M = {
  // c0／h0：企喺屋入面任何一度有幾凍、幾熱；cold／hot：而家呢個位（暖爐、太陽、風扇都計）
  th() { return this.thm || ZERO; },
  thAdj() { const b = this.B; return clamp((b.fur - .17) * 12, -1.5, 3) + (b.fur < .03 ? -4 : 0) + (b.kit ? -2 : 0); },
  thStep(dt) { if (!CL.active || this.desk || this.ar) { this.thm = null; return; } const q = this.thm || (this.thm = { c0: 0, h0: 0, cold: 0, hot: 0, f: null }), w = this.room.warm, p = this.rig.pos, t = CL.room + this.thAdj(); let f = t; if (!this.level) { f += w ? w.heatAt(p) : 0; const s = this.room.sunSpot(); if (s && this.dist(s) < 3) f += 5; } const wd = w ? w.wind(p) : 0, nf = w && w.kind === 'fan' && w.k > .3 && Math.hypot(p.x - w.p.x, p.z - w.p.z) < 9 ? 1.6 : 0; f -= Math.max(0, f - 24) * .25 * wd + nf; q.f = q.f == null ? f : q.f + (f - q.f) * (1 - Math.exp(-dt / 45)); q.c0 = sstep(21, 15.5, t); q.b0 = sstep(21, 15.5, CL.base + this.thAdj()); q.h0 = sstep(25.5, 31.5, t); q.cold = sstep(21, 15.5, q.f); q.hot = sstep(25.5, 31.5, q.f); },
  thNear(k) { const w = this.room.warm; return !!(w && w.kind === k && !this.level && Math.hypot(this.rig.pos.x - w.p.x, this.rig.pos.z - w.p.z) < (k === 'heat' ? 8 : 10.2)); },
  thOn(k) { const w = this.room.warm; return !!(w && w.kind === k && w.on && !w.next); },
  thFree(p, r = 3.5) { const m = this.mate; return !m || m.level || Math.hypot(m.rig.pos.x - p.x, m.rig.pos.z - p.z) > r * (this.B.size + m.B.size) / 2; },
  thSpot(k) { const w = this.room.warm, at = (d, s) => { const L = this.bounds(), p = w.p.clone().addScaledVector(w.f, d).addScaledVector(w.side, s); p.x = clamp(p.x, L[0], L[1]); p.z = clamp(p.z, L[2], L[3]); return p; }; const z = this.B.size; if (k === 'heat') { const a = lerp(4, 5.1, clamp((z - .55) / .6, 0, 1)) + rr(-.15, .3), A = [at(a, rr(-.5, .1)), at(a + 1.4, -3.7), at(a + 3.6, 1.2)]; return A.find(p => this.thFree(p)) || null; } const A = [at(5.3, -2), at(5.3, 2.9), at(9.6, -.6)]; return A.find(p => this.thFree(p)) || null; },
  // 涼位：離開地氈嘅木地板，避開太陽同另一隻貓
  thSun(p, m = 2.2) { const R0 = this.room, L = N.light.uSunDir.value, w = R0.win; if (R0.day < .3 || L.x > -.02 || !w) return false; const t = (R0.LX - p.x) / L.x, y = p.y + L.y * t, z = p.z + L.z * t; return t > 0 && y > w.y0 - m && y < w.y1 + m && z > w.z0 - m && z < w.z1 + m; },
  thCool() { const A = [V(13.3, 0, 3.4), V(11.8, 0, 1.8), V(10.6, 0, 6.9), V(13.8, 0, 7.4), V(-11.4, 0, 6.6), V(-9.6, 0, 8.4)].map(p => p.add(V(rr(-.5, .5), 0, rr(-.4, .4)))).filter(p => !this.thSun(p) && this.thFree(p, 3.8)); A.sort((a, b) => this.dist(a) * rr(.7, 1.3) - this.dist(b) * rr(.7, 1.3)); return A[0] || V(13.3, 0, 3.4); },
  // 打橫攤喺暖爐前面：多數背脊烘火、面向你，有時就肚向火
  thYaw(k, ps) { const w = this.room.warm, y = Math.atan2(w.p.x - this.rig.pos.x, w.p.z - this.rig.pos.z), b = y + 1.35; if (/loaf|sphinx|sit/.test(ps || '')) return this.yawTo(this.inp.cam) + rr(.15, .6); return R() < .7 ? this.viewYaw('belly') : b; },
  // 瞓覺揀邊度；null＝照舊
  thWhere(lay) { const q = this.th(), sp = this.room.sunSpot(); if (this.desk || this.ar || q === ZERO) return null; if (this.thOn('heat') && q.b0 > .08 && R() < .6 + q.b0 * .4 && this.thSpot('heat')) return 'heat'; if (this.thOn('fan') && q.h0 > .08 && R() < .42 + q.h0 * .4 && this.thSpot('fan')) return 'fan'; if (q.h0 > .15 && R() < q.h0 * 1.05) return 'floor'; if (!lay && q.c0 > .25 && sp && R() < q.c0 * .75 && this.thFree(sp)) return 'sun'; if (!lay && q.c0 > .3 && R() < q.c0 * 1.1) { const b = this.room.bed, m = this.mate; if (!m || m.level || m.dist(b) > 3.6 * b.k && !(m.act && m.act.name === 'aSleep')) return 'bed'; } return null; },
  thP(where, P) { const q = this.th(); if (q === ZERO || where === '窗台' || where === '桌面角落' || where === '太陽底') return P; if (where === PN.heat) return q.hot > .25 ? ['side', 'longS', 'belly', 'longB', 'side'] : ['loaf', 'side', 'sphinx', 'longS', 'side']; if (where === '貓窩') return q.h0 > .3 ? ['side', 'side', 'belly'] : q.c0 > .3 ? ['curl', 'curl', 'curl', 'curl', 'loaf'] : P; if (q.h0 > .5) return ['longS', 'side', 'longB', 'belly', 'sploot']; if (q.h0 > .15 || where === PN.floor || where === PN.fan) return ['side', 'longS', 'belly', 'sploot', 'side']; if (q.c0 > .3) return ['curl', 'curl', 'curl', 'loaf']; return P; },
  *thSleep(k) { const r = this.rig, w = this.room.warm, where = PN[k], near = (k === 'heat' || k === 'fan') && this.thNear(k) && this.lying, p = near ? null : k === 'sun' ? this.room.sunSpot() : k === 'floor' ? this.thCool() : k === 'bed' ? V(this.room.bed.x, 0, this.room.bed.z) : this.thSpot(k); if (!near && !p) return yield* this.x_sleep0(); this.face('sleepy'); if (p && this.dist(p) > 1) { this.look('path'); this.say(k === 'heat' ? '行去暖爐邊瞓' : k === 'fan' ? '行去風扇旁邊瞓' : k === 'floor' ? '搵塊涼啲嘅地板瞓' : k === 'bed' ? '行去貓窩' : '行去有太陽嘅地方瞓', k === 'floor' ? '天熱唔想瞓貓窩：木地板比較涼' : k === 'fan' ? '天熱：揀個有風但唔會直吹嘅位' : '天凍：瞓覺會揀最暖嗰個位'); yield* this.goto(p, { speed: rr(4, 5), stop: .5 }); } this.look(null);
    const P = this.thP(where, ['side', 'longS', 'belly', 'longB', 'sploot']); let ps = k === 'heat' || k === 'sun' ? pick(P.slice(0, 2)) : pick(P); if (!near) { if (k === 'heat' || k === 'fan') yield* this.turnTo(this.thYaw(k, ps) + rr(-.25, .25), .2); if (k !== 'floor' && k !== 'fan' && R() < .4) { this.say('兜圈搵個舒服位', '瞓前轉圈：野外習性，踩平啲草、睇清楚有冇危險'); yield* this.circle(); } else if (R() < .4) yield* this.sniff(); if ((k === 'heat' || k === 'bed') && R() < .5) yield* this.knead(rr(3, 7)); this.face('sleepy'); if (R() < .5) yield* this.yawn(); if (k === 'floor' || k === 'sun') yield* this.show(ps === 'loaf' || ps === 'sploot' ? 'face' : 'belly', .7); yield* this.settle(ps); }
    this.face('asleep'); this.say(`喺${where}瞓緊覺`, this.sleepHint(near ? r.poseName : ps)); this.note(`喺${where}瞓著咗`); yield* this.sleepOn(where, P, near ? r.poseName : ps); yield* this.wake(); if (R() < .85) yield* this.aStretch(); },
  *x_sleep0() { yield* this.aIdle(rr(40, 90)); },
  // 凍天開咗暖爐：慢慢行過去，坐低，眼瞇埋，最後成隻攤開
  *aHeat() { const w = this.room.warm, r = this.rig, t = this.ry(), at = V(w.p.x, 2.7, w.p.z), s = this.thSpot('heat'), first = !t.hs; if (!s || !this.thOn('heat')) return yield* this.aIdle(rr(20, 60)); t.hs = 1; this.face('curious'); this.look(at); this.say('感覺到有暖氣', '貓好貪暖：啱啱好嘅溫度係 30 度以上，比人高好多'); yield rr(.8, 2); yield* this.up();
    if (first || R() < .2) { yield* this.goto(V(lerp(r.pos.x, s.x, .62), 0, lerp(r.pos.z, s.z, .62)), { speed: 4, stop: .8 }); this.look(at); this.pose('sit', 4.2); this.say('停低望下嗰點火', '未見過嘅嘢：先望清楚，再行近'); this.earFlick = 1; yield rr(1.6, 3.6); if (R() < .6) yield* this.sniff(); }
    this.look('path'); yield* this.goto(s, { speed: rr(3.6, 4.8), stop: .5 }); yield* this.turnTo(Math.atan2(w.p.x - r.pos.x, w.p.z - r.pos.z) + rr(.35, .7), .12); this.look(at); this.pose('sit', 4.2); this.face('content'); this.say('坐喺暖爐前面', '面同心口先暖，所以會坐直向住佢'); this.note('喺暖爐前面坐低'); yield rr(5, 11); this.look(null); this.face('bliss'); this.lidMax = .42; yield rr(4, 9); this.lidMax = null; if (R() < .4) yield* this.yawn(); if (R() < .35) yield* this.knead(rr(3, 6));
    let ps = pick(['loaf', 'sphinx', 'side']); yield* this.turnTo(this.thYaw('heat', ps) + rr(-.2, .2), .15); yield* this.settle(ps); this.face('bliss'); this.look(null); this.purrT = .28; this.say('烘緊暖爐', '烘暖咗，身體會一路攤開'); const end = this.t + rr(110, 380); let chg = rr(25, 60), off = 0;
    while (this.t < end) { const d = rr(4, 12); yield d; if (!this.thOn('heat')) { if (!off) { off = 1; this.purrT = 0; this.face('curious'); this.look(at); this.earFlick = 1; yield rr(1, 2.2); this.look('cam'); this.say('望下暖爐，再望下你', '暖爐熄咗：地下仲有餘溫，未急住走'); yield rr(2, 4); this.look('idle'); this.face('relaxed'); } if (R() < .25) break; continue; }
      if ((chg -= d) < 0) { chg = rr(40, 110); const q = pick((ps === 'loaf' || ps === 'sphinx' ? ['side', 'side', 'longS'] : ['longS', 'belly', 'longB', 'side']).filter(x => x !== ps)); ps = q; this.pose(q, 2); if (q[0] === 'l') { r.splay.FL = r.splay.FR = 1; this.say('烘到拉長成條', '夠暖就會攤開：凍嗰陣先會捲埋'); yield 2.8; r.splay.FL = r.splay.FR = 0; } else { this.say(q === 'belly' ? '反個肚出嚟烘' : '轉個面再烘', '同曬太陽一樣：烘完一邊到另一邊'); yield 2; } if (this.th().f > 31 && R() < .4) { yield* this.up(); yield* this.goto(w.p.clone().addScaledVector(w.f, 7).add(V(rr(-.6, .6), 0, rr(-.4, .4))), { speed: 3.6, stop: .5 }); yield* this.turnTo(this.thYaw('heat', 'side'), .2); this.say('太暖喇，退後少少', '貓會自己調距離，唔舒服就行開'); yield* this.settle(ps = 'side'); this.face('bliss'); this.look(null); } }
      else if (R() < .2) yield* this.breathe(); else if (R() < .12) this.earFlick = 1; else if (R() < .1) { this.look('cam'); yield* this.slowBlink(1); this.look(null); } }
    yield* this.thEnd(); this.purrT = 0; this.look('idle'); this.face('relaxed'); },
  // 熱天開咗風扇：揀風扇側邊攤低，吹到就瞇一瞇眼
  *aFan() { const w = this.room.warm, r = this.rig, t = this.ry(), at = V(w.p.x, 4.5, w.p.z), s = this.thSpot('fan'), first = !t.fs; if (!s || !this.thOn('fan')) return yield* this.aCool(); t.fs = 1; this.face(first ? 'alert' : 'curious'); this.look(at); this.say(first ? '望實嗰把風扇' : '感覺到有風', first ? '識得轉、有聲：第一次見會企遠啲觀察' : '天熱：有風嘅地方涼啲'); yield rr(1, 2.4); yield* this.up();
    if (first) { yield* this.goto(V(lerp(r.pos.x, s.x, .5), 0, lerp(r.pos.z, s.z, .5)), { speed: 3.8, stop: .8 }); this.pose(this.persona.bold < .4 ? 'crouch' : 'sit', 4); this.look(at); yield rr(2, 5); this.earFlick = 1; }
    this.look('path'); this.face('relaxed'); yield* this.goto(s, { speed: rr(3.4, 4.6), stop: .5 }); let ps = pick(['side', 'sphinx', 'longS']); yield* this.turnTo(this.thYaw('fan', ps) + rr(-.3, .3), .15); yield* this.settle(ps); this.face('content'); this.look(null); this.say('喺風扇旁邊攤低', '揀個有風但唔會直吹嘅位'); this.note('喺風扇旁邊攤低');
    const end = this.t + rr(100, 340); let chg = rr(30, 80), gust = 0; while (this.t < end && this.thOn('fan')) { const d = rr(1.5, 5); yield d; const v = w.wind(r.pos); if (v > .45 && !gust) { gust = 1; this.lidMax = rr(.25, .5); this.earFlick = 1; if (R() < .15) this.say('風吹到啲毛郁晒', '鬚同毛都係感應器：有風即刻知'); } else if (v < .2 && gust) { gust = 0; this.lidMax = null; } if ((chg -= d) < 0) { chg = rr(50, 130); ps = pick(['side', 'longS', 'belly', 'sploot'].filter(x => x !== ps)); this.lidMax = null; this.pose(ps, 2); yield 2.4; } else if (R() < .1) yield* this.breathe(); }
    this.lidMax = null; yield* this.thEnd(); this.look('idle'); this.face('relaxed'); },
  // 搵塊涼地板攤低；瞓暖咗就移一移
  *aCool() { const r = this.rig, s = this.thCool(); this.face('relaxed'); this.look('path'); if (this.dist(s) > 1.5) { this.say('搵塊涼啲嘅地板', '木地板比地氈涼，肚皮貼住最快散熱'); yield* this.goto(s, { speed: rr(3.4, 4.4), stop: .6 }); } yield* this.show(R() < .5 ? 'belly' : 'face', .7); let ps = pick(['sploot', 'longS', 'side', 'longB']); yield* this.settle(ps); this.look('idle'); const tx = () => this.say(...(ALT[ps] || ALT.longS)); tx(); const end = this.t + rr(80, 300); let chg = rr(40, 110);
    while (this.t < end) { const d = rr(4, 13); yield d; if ((chg -= d) < 0) { chg = rr(50, 140); if (R() < .35) { this.say('嗰度瞓暖咗，移開少少', '地板畀身體焗暖咗，就換塊涼嘅'); yield* this.up(); const a = r.yaw + rr(-1, 1), L = this.bounds(); yield* this.goto(V(clamp(r.pos.x + Math.sin(a) * 2.4, L[0], L[1]), 0, clamp(r.pos.z + Math.cos(a) * 2.4, L[2], L[3])), { speed: 3.4, stop: .5 }); ps = pick(['sploot', 'longS', 'side']); yield* this.settle(ps); this.look('idle'); tx(); } else { ps = pick(['side', 'longS', 'belly', 'sploot'].filter(x => x !== ps)); this.pose(ps, 2); yield 2.4; tx(); } } else if (R() < .12) yield* this.breathe(); else if (R() < .1) this.earFlick = 1; else if (R() < .06) { this.lidMax = rr(.2, .5); yield rr(3, 9); this.lidMax = null; } }
    yield* this.thEnd(); this.look('idle'); },
  // 攤完之後收返做普通側身，唔會無端端企起身
  *thEnd() { if (/^(longS|longB|sploot|belly)$/.test(this.rig.poseName) && R() < .8) { this.pose('side', 2); yield 2.2; } },
  // 你開關暖爐／風扇：佢聽到個掣聲，過一陣先決定去唔去
  thSee(on) { const w = this.room.warm, a = this.act, q = this.th(); if (this.desk || this.ar || this.potty() || this.held) return; this.earFlick = 1; this.thGo = null; if (!this.asleep && !this.lying && a && a.prio < 2 && !a.lock && /^(aIdle|aSit|aWander|aStare|aSlouch)$/.test(a.name)) { this.lookP = V(w.p.x, 3, w.p.z); this.lookT = 2.6; this.idleCam = false; } if (on && !(this.asleep && R() < .6)) { const k = w.kind === 'heat' ? q.b0 : q.h0; if (R() < .45 + k * .6) this.thGo = this.t + rr(5, 16) + (1 - this.persona.bold) * rr(0, 14); } },
};
Object.defineProperties(B, Object.fromEntries(Object.entries(Object.getOwnPropertyDescriptors(M)).map(([k, d]) => [k, { ...d, enumerable: false }])));
const W = (k, f) => { const o = B[k]; Object.defineProperty(B, k, { value: f(o), writable: true, configurable: true, enumerable: false }); };
// 幾時精神、瞓幾耐：天熱嘅下晝最攰，朝早同夜晚補返
W('aNow', o => function () { const a = o.call(this), q = this.th(), h = this.room.hour ?? 12; return q.h0 < .01 ? a : clamp(a * (1 - .6 * q.h0 * g(h, 14.5, 3.4)) + q.h0 * (.20 * g(h, 5.3, 1.5) + .26 * g(h, 21.6, 2)), 0, 1); });
W('upLen', o => function () { const q = this.th(); return o.call(this) * (1 - .30 * q.h0 - .10 * q.c0); });
W('restLen', o => function () { const q = this.th(); return o.call(this) * (1 + .20 * q.h0 + .16 * q.c0); });
// 夏天食少啲、飲多啲（冬夏相差大約一成半）
W('rates', o => function () { const r = o.call(this), q = this.th(); r.hunger *= 1 + .07 * q.c0 - .08 * q.h0; r.thirst *= 1 + .9 * q.h0 - .12 * q.c0; r.groom *= 1 - .2 * q.h0; return r; });
W('keen', o => function (k) { return clamp(o.call(this, k) - .26 * this.th().h0, .05, .95); });
W('want', o => function (k) { const w = N.willOff ? null : this.wl(k), n0 = w && w.n, r = o.call(this, k); if (w && n0 == null && w.n > 1) w.n = Math.max(2, Math.round(w.n * (1 - .45 * this.th().h0))); return r; });
W('fed', o => function (k) { o.call(this, k); this.wl(k).off *= 1 + .8 * this.th().h0; });
W('sleepOn', o => function* (where, P, ps) { yield* o.call(this, where, this.thP(where, P), ps); });
W('aSleep', o => function* () { const k = this.thWhere(), m = this.mate; if (k) { if (RY.on && this.awakeNow()) this.turn(0); return yield* this.thSleep(k); } const q = this.th(), b = this.room.bed; if (m && q.c0 > .35 && N.pair.stage() >= 2 && m.asleep && m.lying && !m.level && m.dist(b) < 3.4 * b.k && R() < q.c0 * .8) { if (RY.on && this.awakeNow()) this.turn(0); return yield* this.x_nap(); } yield* o.call(this); });
for (const k of ['x_nap', 'x_sleep']) W(k, o => function* () { if (this.th().h0 > .4 && R() < .8) return yield* this.thSleep(this.thOn('fan') && this.thSpot('fan') && R() < .5 ? 'fan' : 'floor'); yield* o.call(this); });
// 抖緊嗰陣嘅坐姿睡姿：凍就收埋，熱就攤開
W('settle', o => function* (ps) { const q = this.th(); let p = ps; this.thSaid = null; if (q !== ZERO && this.act && /^(aIdle|aLoaf|aSphinx|aSit|rNah|rnah)$/.test(this.act.name)) { if (q.hot > .25 && /^(loaf|curl|sidesit)$/.test(ps) && R() < q.hot) p = pick(['side', 'sploot', 'longS']); else if (q.cold > .3 && /^(sploot|side|belly|longS|longB)$/.test(ps) && R() < q.cold * 1.1) p = R() < .8 ? 'loaf' : 'curl'; if (p !== ps) this.thSaid = p; } yield* o.call(this, p); });
W('say', o => function (a, b) { if (this.thSaid && IDS[a]) { const q = ALT[this.thSaid]; if (q) [a, b] = q; } if (IDS[a] || a) this.thSaid = null; o.call(this, a, b); });
// 揀做咩
const REST = /^(aIdle|aSit|aLoaf|aSphinx|aBask|aSploot|aWindow|aWander|x_beside)$/, PLAYS = /^(aZoom|aPlay|aTail|aPounceShadow|aCrab|aSpook)$/;
W('choose', o => function () { const k = o.call(this), q = this.th(); if (q === ZERO || this.level || !RY.on || N.oopsRapid || this.fear > .4 || (this.mad || 0) > .42) return k; const set = x => (this.lastK = x), ago = x => this.t - (this.recent[x] ?? -1e5);
  if (q.h0 > .3 && this.need.thirst > .22 && this.room.waterL > .03 && ago('aDrink') > 400 && REST.test(k) && R() < .5) return set('aDrink');
  if (REST.test(k)) { if (this.thOn('heat') && q.b0 > .05 && !(this.thNear('heat') && this.lying) && ago('aHeat') > 240 && R() < .32 + q.b0 * .45 && this.thSpot('heat')) return set('aHeat'); if (this.thOn('fan') && q.h0 > .05 && !(this.thNear('fan') && this.lying) && ago('aFan') > 240 && R() < .2 + q.h0 * .45 && this.thSpot('fan')) return set('aFan');
    if (q.h0 > .2 && !this.lying && (k === 'aBask' || R() < q.h0 * .55)) return set('aCool'); if (k === 'aBask' && q.h0 > .2) return set('aIdle');
    if (q.c0 > .25 && !this.lying && this.room.sunSpot() && k !== 'aBask' && ago('aBask') > 500 && R() < q.c0 * .45) return set('aBask'); if (q.c0 > .3 && k === 'aIdle' && ago('aCome') > 420 && R() < q.c0 * .16 * (.5 + this.persona.soc)) return set('aCome'); if (k === 'aSploot' && q.c0 > .3) return set('aIdle'); }
  else if (q.h0 > .3 && PLAYS.test(k) && R() < q.h0 * .6) return set('aCool'); return k; });
// 開頁嗰陣已經瞓緊：直接喺啱嘅位
W('laySleep', o => function () { this.thStep(1); const k = this.thWhere(1); if (!k) return o.call(this); const r = this.rig, w = this.room.warm, p = k === 'floor' ? this.thCool() : this.thSpot(k), where = PN[k]; this.stopAct(); this.cleanAdd(); this.level = 0; r.pos.set(p.x, 0, p.z); r.floor = this.floorAt(p.x, p.z); r.yaw = k === 'floor' ? rr(-.9, .9) : this.thYaw(k); r.feetInit = false; if (this.thm) this.thm.f = null; this.thStep(1); const P = this.thP(where, ['side', 'longS', 'belly']), ps = pick(P), me = this; if (k !== 'floor') r.yaw = this.thYaw(k, ps); this.pose(ps, 30); this.face('asleep'); this.run('aSleep', (function* () { me.look(null); me.face('asleep'); me.say(`喺${where}瞓緊覺`, me.sleepHint(ps)); yield* me.sleepOn(where, P, ps); yield* me.wake(); if (R() < .85) yield* me.aStretch(); })(), 1); this.face('asleep'); });
W('update', o => function (dt) { if ((this.thT = (this.thT || 0) - dt) < 0) { this.thStep(1); this.thT = 1; }
  if (this.thGo && this.t > this.thGo) { const a = this.act, w = this.room.warm, k = w && w.kind; if (!w || !w.on) this.thGo = null; else if (this.asleep || this.potty() || this.held || this.level && a && a.prio > 1 || !a || a.prio > 1 || a.lock || /^(aEat|aDrink|aToilet|aLitLeave|x_)/.test(a.name)) this.thGo = this.t + 6; else { this.thGo = null; if (!this.thNear(k)) this.run(k === 'heat' ? 'aHeat' : 'aFan', k === 'heat' ? this.aHeat() : this.aFan(), 1); } }
  const w = this.room.warm, u = this.cat.u.uWind; if (u) { const v = w && !this.desk ? w.wind(this.rig.pos) : 0, c = u.value; c.w += (v * .95 - c.w) * (1 - Math.exp(-dt * 5)); if (v > 0) c.set(w.air.x, .18, w.air.z, c.w); if (v > .5 && this.blinkT > 1.6 && !this.asleep) this.blinkT = rr(.3, 1.6); } o.call(this, dt); });
})();

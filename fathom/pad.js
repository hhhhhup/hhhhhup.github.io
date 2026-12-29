/* 海底手掣：ESP32-S3 AMOLED 板經藍牙連過來。沒有手掣時，用鏡頭裏舉起的手或者滑鼠代替 */
const Pad = (() => {
  const SVC = '7e5f0001-6f63-4561-9e1d-4a6f63656131', TX = '7e5f0002-6f63-4561-9e1d-4a6f63656131', RX = '7e5f0003-6f63-4561-9e1d-4a6f63656131';
  let dev = null, rx = null, busy = false, q = [], pa = null, up = null, last = 0; const X = new T.Vector3(1, 0, 0), a = new T.Vector3(), r = new T.Vector3(), d = new T.Vector3();
  const api = { on: false, x: 0, y: 0, yank: 0, shake: 0, touch: false, taps: 0, bat: 255, motor: false, LX: 30, LY: 20, log: [], onoff: null, ok: () => !!(navigator.bluetooth && navigator.bluetooth.requestDevice),
    async connect() {
      dev = await navigator.bluetooth.requestDevice({ filters: [{ services: [SVC] }, { name: 'NotifyPainter' }], optionalServices: [SVC] });
      dev.addEventListener('gattserverdisconnected', off); let e = null;
      for (let i = 0; i < 3; i++) try { const s = await (await dev.gatt.connect()).getPrimaryService(SVC), t = await s.getCharacteristic(TX); rx = await s.getCharacteristic(RX); t.addEventListener('characteristicvaluechanged', v => api.packet(new Uint8Array(v.target.value.buffer, v.target.value.byteOffset, v.target.value.byteLength))); await t.startNotifications(); e = null; break; } catch (q) { e = q; rx = null; }
      if (e) throw e; begin();
    },
    /* 測試用：假手掣行同一條路 */
    fake() { rx = { writeValueWithoutResponse: async b => { api.log.push([...b]); } }; begin(); },
    close() { try { dev && dev.gatt.disconnect(); } catch { } off(); },
    /* 封包：[序號, 旗, 加速度×3, 累積角度×3, 手指 x y, 電量, 按下次數, 版本] */
    packet(b) {
      if (b.length < 18) return; const v = new DataView(b.buffer, b.byteOffset, b.byteLength), g = i => v.getInt16(i, true), A = [g(8), g(10), g(12)]; a.set(g(2), g(4), g(6)).divideScalar(4096); api.touch = !!(b[1] & 1); api.motor = !!(b[1] & 2); api.bat = b[16]; if (last && b[17] !== api.t0) api.taps++; api.t0 = b[17]; last = performance.now();
      if (!up) up = a.clone(); else up.lerp(a, Math.abs(a.length() - 1) < .25 ? .06 : .004); const u = d.copy(up).normalize(), n = a.length(); api.shake = Math.max(api.shake * .9, Math.abs(n - 1)); if (a.dot(u) > 1.75) api.yank = 1;
      if (pa) { const w = A.map((c, i) => { let k = c - pa[i]; if (k > 32767) k -= 65536; if (k < -32768) k += 65536; return k / 50; }); r.copy(X).addScaledVector(u, -X.dot(u)); if (r.lengthSq() > .05) r.normalize(); else r.copy(X); /* 繞着垂直線轉＝左右；繞着右手邊的橫線轉＝上下。怎樣拿都一樣 */ api.x = clamp(api.x - (w[0] * u.x + w[1] * u.y + w[2] * u.z), -api.LX, api.LX); api.y = clamp(api.y + (w[0] * r.x + w[1] * r.y + w[2] * r.z), -api.LY, api.LY); } pa = A;
    },
    center() { api.x = api.y = 0; api.yank = 0; },
    buzz(s = 200, on = 60, gap = 60, n = 1) { send([1, s, Math.max(1, on / 10 | 0), Math.max(1, gap / 10 | 0), n]); },
    beat(s = 0, ms = 0) { s = s | 0; const p = clamp(ms / 10 | 0, 0, 255), k = s + '|' + p; if (k === api.bk) return; api.bk = k; send([3, s, p], 'b'); },
    screen(m, a = 255, b = 255, c = 255, e = 255) { const k = [m, a, b, c, e].join(); if (k === api.sk) return; api.sk = k; send([2, m, a, b, c, e], 's'); }
  };
  function begin() { api.on = true; pa = up = null; api.bk = api.sk = ''; api.center(); api.screen(0); if (api.onoff) api.onoff(); }
  function off() { if (!api.on) return; api.on = false; rx = null; q = []; if (api.onoff) api.onoff(); }
  /* 藍牙要一個寫完才寫下一個；同類的只留最新那個 */
  function send(b, k) { if (!api.on || !rx) return; if (k) q = q.filter(x => x.k !== k); q.push({ b: new Uint8Array(b), k }); if (q.length > 8) q.shift(); pump(); }
  async function pump() { if (busy) return; busy = true; while (q.length && rx) { const x = q.shift(); try { await rx.writeValueWithoutResponse(x.b); } catch { } } busy = false; }
  return api;
})();
/* 指向：手掣 → 舉起的手 → 滑鼠。x、y 都是 -1 至 1 */
let NOCAM = false; const Ptr = { x: 0, y: 0 }; addEventListener('pointermove', e => { Ptr.x = clamp(e.clientX / innerWidth * 2.3 - 1.15, -1, 1); Ptr.y = clamp(1.15 - e.clientY / innerHeight * 2.3, -1, 1); });
const aim = () => { if (Pad.on) return [Pad.x / Pad.LX, Pad.y / Pad.LY]; if (NOCAM || !P.seen) return [Ptr.x, Ptr.y]; const i = P.hand[0].ry > P.hand[1].ry ? 0 : 1, h = P.hand[i]; return [clamp(h.rx / 1.7, -1, 1), clamp((h.ry - .35) / 1.25, -1, 1)]; };

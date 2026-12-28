// 手機震動。Android：navigator.vibrate 有齊節奏。iPhone：Apple 冇開放，只有手指真正撳中一個系統開關先會輕震一下，
// 所以喺工具掣同隻貓身上借用一個隱形開關；舊版 iOS（17.4–26.4）程式都觸發到，新版會靜靜失效，唔影響其他嘢。
(() => {
const N = window.Neko, vib = typeof navigator.vibrate === 'function' && matchMedia('(pointer:coarse)').matches; let on = true, last = 0, prio = 0, until = 0, lab = null, purrT = 0;
const sw = !vib && matchMedia('(pointer:coarse)').matches && 'switch' in HTMLInputElement.prototype;
// 一個數字＝震幾多毫秒；陣列＝震、停、震……
const P = { tap: [0, 6], lick: [1, 9], nibble: [1, 5], stroke: [0, 5], hit: [3, 26], catch: [4, [22, 28, 34, 40, 14]], tug: [2, 14], swat: [5, 42], kick: [3, [16, 34]], land: [1, 12], clap: [4, 24], heart: [2, [16, 90, 11]], scoop: [1, 7], hiss: [4, [30, 20, 30, 20, 60]], blink: [1, 8] };
const H = N.haptic = { kind: vib ? 'full' : sw ? 'tap' : 'none', set: v => { on = v; if (!v && vib) navigator.vibrate(0); }, get on() { return on; },
  // 呼嚕：真貓每秒廿五下左右，用短震排出同一個頻率
  purr(v, t) { if (!vib || !on || v < .25 || t < purrT || performance.now() < until) return; purrT = t + .92; const a = Math.round(3 + v * 6); const L = []; for (let i = 0; i < 23; i++) L.push(a, 40 - a); prio = 0; navigator.vibrate(L); },
  still() { if (purrT && vib) { purrT = 0; navigator.vibrate(0); } } };
N.hap = k => { if (!on || N.hapOff) return; const q = P[k]; if (!q) return; const n = performance.now(); if (n < until && q[0] < prio) return; if (vib) { const d = Array.isArray(q[1]) ? q[1].reduce((a, b) => a + b, 0) : q[1]; prio = q[0]; until = n + d; try { navigator.vibrate(q[1]); } catch (e) { } purrT = 0; } else if (lab && k !== 'tap' && n - last > 70) { last = n; lab.click(); } };
if (sw) { const i = document.createElement('input'); i.type = 'checkbox'; i.id = 'hsw'; i.setAttribute('switch', ''); i.tabIndex = -1; i.setAttribute('aria-hidden', 'true'); i.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:.01;pointer-events:none'; document.body.append(i); lab = document.createElement('label'); lab.htmlFor = 'hsw'; lab.style.display = 'none'; document.body.append(lab);
  // 工具掣：掣面鋪一層 label，手指撳落去就係撳緊個系統開關
  const lay = b => { if (b.querySelector('.hl')) return; const l = document.createElement('label'); l.className = 'hl'; l.htmlFor = 'hsw'; l.setAttribute('aria-hidden', 'true'); l.style.cssText = 'position:absolute;inset:0'; if (getComputedStyle(b).position === 'static') b.style.position = 'relative'; b.append(l); };
  H.dress = () => { if (on) document.querySelectorAll('.tb,.ib').forEach(lay); }; { const v = document.getElementById('v'), l = document.createElement('label'); l.htmlFor = 'hsw'; l.style.display = 'contents'; v.replaceWith(l); l.append(v); v.addEventListener('click', e => { if (!N.hitCat || !on) e.preventDefault(); }); }
  new MutationObserver(H.dress).observe(document.body, { childList: true, subtree: true }); H.dress(); }
})();

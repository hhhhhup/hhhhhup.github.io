/* 廣東話語音：固定用裝置內置的 Fung（用戶試聽後選定，最準）；裝置沒有 Fung 才用其他香港男聲。
   最重要的規則：一次只交一句給瀏覽器，而且未開口的句子絕對不取消。
   高音質聲線要一兩秒才開口，這時取消會令語音引擎卡死，要重開瀏覽器才恢復。 */
const SPEAK = [['噉', '敢'], ['㗎', '架'], ['俾', '比'], ['……', '，']], SAFARI = /^((?!chrome|android|edg).)*safari/i.test(navigator.userAgent);
const Voice = (() => {
  const syn = window.speechSynthesis, WANT = /^(zh|yue)[-_](Hant[-_])?HK|^yue/i, MALE = /^fung|aasing|a-?sing|阿成|wan-?lung|雲龍|云龙|danny/i, ODD = /^(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)/i;
  let list = [], cur = null, queue = [], fails = 0, way = 0, rest = 0, tm = 0; const now = () => performance.now();
  const load = () => { try { list = syn ? syn.getVoices() : []; } catch { } }; load(); try { syn.addEventListener('voiceschanged', load); } catch { }
  for (const e of ['pagehide', 'beforeunload']) addEventListener(e, () => { try { syn && syn.cancel(); } catch { } });
  const all = () => (list.length || load(), list).filter(v => WANT.test(v.lang) && !ODD.test(v.name));
  const find = () => { const l = all(); return l.find(v => /^fung/i.test(v.name)) || l.find(v => MALE.test(v.name)) || (l.length > 2 ? l[1] : l[0]) || null; };
  const long = t => t.replace(/[，。！？、]/g, '').length * .23 + (t.match(/[，。！？、]/g) || []).length * .22, later = ms => { clearTimeout(tm); tm = setTimeout(pump, ms); };
  const release = (c, ms) => { if (cur !== c) return; clearInterval(c.iv); cur = null; later(ms); };
  function pump() {
    if (cur || !queue.length) return; if (now() < rest) { later(rest - now() + 20); return; } const q = queue.shift(); if (now() - q.at > q.life) { pump(); return; } const v = find(); if (!syn || !v) return;
    const u = new SpeechSynthesisUtterance(q.t), c = cur = { u, q, at: now(), begun: 0, mute: 0 }; /* 卡住時才換方法：不調音高，再不行用系統預設聲 */
    if (way < 2 || /^fung/i.test(v.name)) { u.voice = v; u.lang = v.lang; } else u.lang = 'zh-HK'; if (way < 1) { const p = U(); u.rate = p.age === 's' ? .88 : .96; u.pitch = p.coach ? .96 : 1.05; }
    u.onstart = () => { if (cur !== c) return; c.begun = now(); fails = 0; api.dead = 0; if (AC) G.talk = AC.currentTime + long(q.t); if (api.onOk) api.onOk(v); if (c.mute) cut(c); };
    u.onend = u.onerror = () => { if (c.begun || cur !== c) release(c, 40); else lost(c); };
    try { if (syn.paused) syn.resume(); syn.speak(u); } catch { lost(c); return; }
    c.iv = setInterval(() => { if (cur !== c) { clearInterval(c.iv); return; } if (!c.begun && now() - c.at > 6000) lost(c); else if (c.begun && now() - c.begun > long(q.t) * 1900 + 3500) cut(c); }, 300);
  }
  const cut = c => { try { syn.cancel(); } catch { } setTimeout(() => release(c, 120), 160); };
  /* 六秒都沒有開口：停一停再試，三次都不行才通知；之後每二十秒自動再試，恢復了就繼續 */
  function lost(c) { if (cur !== c) return; fails++; way = fails % 3; try { syn.cancel(); } catch { } if (!c.mute && fails < 3) queue.unshift({ ...c.q, at: now(), life: 9000 }); if (fails >= 3) { api.dead = 1; rest = now() + 20000; if (api.onDead) api.onDead(); } release(c, 700); }
  const api = { dead: 0, all, find, onDead: null, onOk: null, busy: () => !!cur && !api.dead || queue.length > 0 && !api.dead,
    info: () => { const v = find(); return `聲線 ${all().length} 把，用 ${v ? v.name : '沒有'}；speaking ${syn && syn.speaking}，pending ${syn && syn.pending}，失敗 ${fails} 次`; },
    retry() { rest = 0; fails = 0; way = 0; api.dead = 0; },
    stop() { queue = []; if (cur) { if (cur.begun) cut(cur); else cur.mute = 1; } },
    /* p：2 重要，排最前；1 排隊；0 有人說話就不說 */
    say(t, p = 1) {
      if (U().voice === 'off') return; const s = SPEAK.reduce((x, [a, b]) => x.split(a).join(b), Array.isArray(t) ? t[1] : t), q = { t: s, at: now(), life: p === 2 ? 5000 : 6500 };
      if (p === 0 && (cur || queue.length)) return; if (p === 2) { queue = [q]; if (cur && cur.begun && long(cur.q.t) - (now() - cur.begun) / 1000 > 1.3) cut(cur); } else { queue.push(q); if (queue.length > 2) queue.shift(); } pump();
    } };
  return api;
})();

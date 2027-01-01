/* 語音。每句是 [書面語, 粵語口語]。
   廣東話：裝置內置聲線，預設較準的男聲（Fung／雲龍等；認不出名字就用第 2 把），音高只輕微調整，因為廣東話靠音調分字。
   國語：預先錄好的兩位教練（vox 資料夾），按短句拼接；廣東話聲線沒有反應時也用它頂上。 */
const SPEAK = [['噉', '敢'], ['㗎', '架'], ['俾', '比'], ['……', '，']], SAFARI = /^((?!chrome|android|edg).)*safari/i.test(navigator.userAgent);
const Voice = (() => {
  const syn = window.speechSynthesis, WANT = /^(zh|yue)[-_](Hant[-_])?HK|^yue/i, MALE = /^fung|aasing|a-?sing|阿成|wan-?lung|雲龍|云龙|danny/i, NICE = /善怡|sin-?ji/i, ODD = /^(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)/i; let list = [], my = 0, way = 0, srcs = [], endAt = 0; const keep = new Set(), packs = {};
  const load = () => { try { list = syn ? syn.getVoices() : []; } catch { } }; load(); try { syn.addEventListener('voiceschanged', load); } catch { }
  /* 離開頁面時停止朗讀，否則瀏覽器的語音引擎會卡住 */
  for (const e of ['pagehide', 'beforeunload']) addEventListener(e, () => { try { syn && syn.cancel(); } catch { } });
  const score = v => (/premium|enhanced|siri|優質|增強|高音質|natural/i.test(v.name) ? 3 : 0) + (NICE.test(v.name) || /google/i.test(v.name) ? 2 : 0) + (v.localService ? 1 : 0);
  const all = () => (list.length || load(), list).filter(v => WANT.test(v.lang) && !ODD.test(v.name)).sort((a, b) => score(b) - score(a));
  const find = () => { const l = all(); return (DB.vn && l.find(v => v.name === DB.vn)) || l.find(v => MALE.test(v.name)) || (l.length > 2 ? l[1] : l[0]) || null; };
  const stop = () => { my++; keep.clear(); try { if (syn && (syn.speaking || syn.pending)) { syn.cancel(); api.cut = performance.now(); } } catch { } srcs.forEach(s => { try { s.stop(); } catch { } }); srcs = []; endAt = 0; };
  const clauses = t => t.replace(/ /g, '').split(/[，。！？、：；\s]+/).filter(Boolean);
  async function pack(c) { if (packs[c] || !AC) return packs[c]; packs[c] = {}; try { const k = c ? 'b' : 'a', [j, b] = await Promise.all([fetch(`vox/${k}.json`).then(r => r.ok ? r.json() : Promise.reject(r.status)), fetch(`vox/${k}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status))]); packs[c] = { map: j, buf: await AC.decodeAudioData(b) }; } catch (e) { console.warn('語音包', e); delete packs[c]; } return packs[c]; }
  function clip(t, p) { /* 國語錄音：逐個短句接上 */
    const P = packs[U().coach]; if (!AC || !P || !P.map) { pack(U().coach); return false; } const busy = endAt > AC.currentTime; if (busy && p === 0) return true; if (p === 2) stop(); let at = Math.max(AC.currentTime + .03, endAt), hit = 0;
    for (const c of clauses(t)) { const q = P.map[c]; if (!q) { (api.miss = api.miss || new Set()).add(c); continue; } const s = AC.createBufferSource(), g = AC.createGain(); g.gain.value = 1.6; s.buffer = P.buf; s.connect(g).connect(AC.destination); s.start(at, q[0], q[1]); srcs.push(s); at += q[1] + .1; hit++; } endAt = at; G.talk = at; return hit > 0;
  }
  function device(t, p) {
    const v = find(); if (!syn || !v) return false; if (api.t0 && performance.now() - api.t0 > 5000) { api.t0 = 0; api.dead = 1; stop(); if (api.onDead) api.onDead(); return false; } /* 五秒以來沒有一句開到口 */ const busy = syn.speaking || syn.pending; if (busy && p === 0) return true; if (p === 2) stop(); const id = my, u0 = U(), txt = SPEAK.reduce((s, [a, b]) => s.split(a).join(b), t); if (AC) G.talk = AC.currentTime + .4 + txt.length * .22;
    /* 沒有開口就換方法再試：不調音高 → 系統預設聲；都不行就改用國語錄音 */
    const WAY = [[v, 1], [v, 0], [null, 0]], go = n => { if (id !== my) return; const [vo, tune] = WAY[n], u = new SpeechSynthesisUtterance(txt); let begun = 0, over = 0; keep.add(u); if (!api.t0) api.t0 = performance.now(); if (vo) u.voice = vo; u.lang = vo ? vo.lang : 'zh-HK'; if (tune) { u.rate = u0.age === 's' ? .88 : .96; u.pitch = u0.coach ? .96 : 1.05; }
      const fail = () => { if (over || begun) return; over = 1; keep.delete(u); if (id !== my) return; try { syn.cancel(); } catch { } if (n + 1 < WAY.length) { setTimeout(() => go(n + 1), 300); return; } api.dead = 1; api.t0 = 0; if (api.onDead) api.onDead(); clip(u0.line || '', 2); };
      u.onstart = () => { begun = 1; api.t0 = 0; api.dead = 0; way = n; if (api.onOk) api.onOk(vo); }; u.onend = () => { if (begun) keep.delete(u); else fail(); }; u.onerror = e => { if (begun || e.error === 'interrupted' || e.error === 'canceled') { over = 1; keep.delete(u); } else fail(); };
      try { if (syn.paused) syn.resume(); syn.speak(u); } catch { fail(); return; } const wait = () => { if (begun || over || id !== my) return; if (keep.size > 1 && [...keep][0] !== u) { setTimeout(wait, 1500); return; } fail(); }; setTimeout(wait, 2000); };
    const d = performance.now() - (api.cut || -9999); if (d < 120) setTimeout(() => go(way), 130 - d); else go(way); return true;
  }
  const api = { dead: 0, all, find, stop, pack, onDead: null, onOk: null,
    unlock() { if (!SAFARI || U().voice !== 'yue') return; try { const v = find(), u = new SpeechSynthesisUtterance('好'); if (v) { u.voice = v; u.lang = v.lang; } u.volume = 0; syn.speak(u); } catch { } },
    say(t, p = 1) { const u = U(); if (u.voice === 'off') return; const [m, y] = Array.isArray(t) ? t : [t, t]; if (u.voice === 'yue' && !api.dead) { u.line = undefined; Object.defineProperty(u, 'line', { value: m, configurable: true, enumerable: false, writable: true }); if (device(y, p)) return; } clip(m, p); } };
  return api;
})();

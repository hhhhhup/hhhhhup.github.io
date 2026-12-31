/* 配音。每句台詞是 [書面語, 口語]：畫面永遠顯示書面語。
   國語：預先錄好的多角色配音（vox 資料夾）；廣東話：裝置內置的粵語聲線，按角色調整高低快慢 */
/* 廣東話靠音調分字，所以裝置聲線的音高只可輕微調整，也不能太快 */
const ROLE = { fox: [1.08, .98], wat: [.95, .95], sqr: [1.16, 1.0], owl: [.98, .92], cat: [1.12, .95], goo: [1.05, .98], rav: [.88, .9], bat: [1.18, .98], nar: [1, .96] };
/* 只改讀音，不改畫面：換成同音的常用字，或者裝置較易讀對的說法 */
const SPEAK = [['噉', '敢'], ['㗎', '架'], ['俾', '比'], ['噗', '卜'], ['……', '，']];
const speakable = t => SPEAK.reduce((s, [a, b]) => s.split(a).join(b), t).replace(/[「」]/g, '');
const roleOf = w => ROLE[w] || [1, 1];
const vid1 = (w, t) => { let h = 5381; for (const c of w + '|' + t) h = (h * 33 + c.codePointAt(0)) >>> 0; return h.toString(36); };
const SAFARI = /^((?!chrome|android|edg).)*safari/i.test(navigator.userAgent);
const Voice = (() => {
  const syn = window.speechSynthesis; let list = [], id = 0, src = null; const keep = new Set(), load = () => { list = syn ? syn.getVoices() : []; }; load(); syn?.addEventListener?.('voiceschanged', load); const packs = {}; for (const ev of ['pagehide', 'beforeunload']) addEventListener(ev, () => { try { syn?.cancel(); } catch { } });
  const WANT = { yue: /^(zh|yue)[-_](Hant[-_])?HK|^yue/i, cmn: /^(zh|cmn)[-_](Hant[-_])?TW/i }, NICE = /善怡|sin-?ji|美佳|mei-?jia/i, MALE = /^fung|aasing|a-?sing|阿成|wan-?lung|雲龍|云龙|danny/i, ODD = /^(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)/i;
  const score = v => (/premium|enhanced|siri|優質|增強|高音質|natural/i.test(v.name) ? 3 : 0) + (NICE.test(v.name) || /google/i.test(v.name) ? 2 : 0) + (v.localService ? 1 : 0) - (ODD.test(v.name) ? 9 : 0);
  /* 用戶試聽後選定：廣東話男聲較準，有就預設用它 */
  const male = l => l.find(v => MALE.test(v.name)) || (l.length > 2 ? l[1] : null); /* 認不出名字時，三把聲就用第 2 把 */
  const all = lang => (list.length || load(), list).filter(v => WANT[lang].test(v.lang) && !ODD.test(v.name)).sort((a, b) => score(b) - score(a));
  const find = lang => { if (!list.length) load(); if (lang === 'yue') { const q = save.vn && list.find(v => v.name === save.vn && WANT.yue.test(v.lang)); if (q) return q; const m = male(all('yue')); if (m) return m; } const f = r => list.filter(v => r.test(v.lang)).sort((a, b) => score(b) - score(a))[0]; return f(WANT[lang]) || (lang === 'cmn' ? f(/^(zh|cmn)/i) : null); };
  const stop = () => { id++; keep.clear(); try { if (syn && (syn.speaking || syn.pending)) syn.cancel(); } catch { } if (src) { try { src.onended = null; src.stop(); } catch { } src = null; } api.on = false; if (ac) duckMusic(false); };
  const api = { on: false, dead: 0, test: 0, way: 0, log: [], onDead: null, onTry: null, onOk: null, find, all, stop, has: l => !!find(l) || l === 'cmn', unlock() { if (!SAFARI || save.lang !== 'yue') return; try { const v = find('yue'), u = new SpeechSynthesisUtterance('好'); if (v) { u.voice = v; u.lang = v.lang; } u.volume = 0; keep.add(u); u.onend = u.onerror = () => keep.delete(u); syn.speak(u); } catch { } },
    /* 國語配音按回目下載，只留住最近兩包 */
    async pack(n) { const k = String(n).padStart(2, '0'); if ((save.lang !== 'cmn' && !api.dead) || !ac || packs[k]) return; packs[k] = {}; try { const [j, b] = await Promise.all([fetch(`vox/${k}.json`).then(r => r.ok ? r.json() : Promise.reject(r.status)), fetch(`vox/${k}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status))]); packs[k] = { map: j, buf: await ac.decodeAudioData(b) }; const old = Object.keys(packs).filter(q => q !== '00' && q !== k); while (old.length > 1) delete packs[old.shift()]; } catch (e) { console.warn('配音包', k, e); delete packs[k]; } },
    /* 回傳這句話大約要讀幾秒 */
    say(who, line) {
      const t = save.lang === 'yue' ? line[1] : line[0]; let sec = .9 + t.replace(/[，。！？、「」：…～]/g, '').length * (save.lang === 'yue' ? .225 : .205); stop(); if (save.mute) return sec; const my = id;
      if ((save.lang === 'cmn' || api.dead && !api.test) && !save.own && ac) { const k = vid1('', line[0]); for (const p of Object.values(packs)) { const q = p.map && p.map[k]; if (!q) continue; api.on = true; duckMusic(true); src = ac.createBufferSource(); src.buffer = p.buf; const g = ac.createGain(); g.gain.value = 1.5; src.connect(g).connect(master); src.onended = () => { if (my === id) { api.on = false; src = null; duckMusic(false); } }; src.start(ac.currentTime + .03, q[0], q[1]); return q[1] + .15; } }
      const v = find(save.lang); if (!syn || !v) return sec; api.on = true; if (ac) duckMusic(true); const [p, r] = roleOf(who), txt = save.lang === 'yue' ? speakable(t) : t.replace(/[「」]/g, '');
      /* 語音引擎沒有開口時，逐種方法試：重讀 → 不調音高 → 只指定語言，由系統揀聲 → 換另一把聲。每次的結果記在 api.log */
      const other = all(save.lang).filter(q => q !== v), WAY = [['原本的聲音', v, 1], ['不調音高', v, 0], ['系統預設聲', null, 0], ...other.slice(0, 2).map(o => ['換聲', o, 0])], N = api.dead && !api.test ? 1 : api.test ? WAY.length : 2; api.log = [];
      const go = n => { if (my !== id) return; const [nm, vo, tune] = WAY[n], u = new SpeechSynthesisUtterance(txt), t0 = performance.now(); let begun = 0, over = 0; keep.add(u); if (vo) u.voice = vo; u.lang = vo ? vo.lang : save.lang === 'yue' ? 'zh-HK' : 'zh-TW'; if (tune) { u.rate = r; u.pitch = p; }
        const fin = () => { if (over) return; over = 1; keep.delete(u); if (my === id) { api.on = false; if (ac) duckMusic(false); } };
        const fail = why => { if (over || begun) return; over = 1; keep.delete(u); if (my !== id) return; api.log.push(`${nm}${vo ? '（' + vo.name + (vo.localService ? '' : '，網上') + '）' : ''}：${why}，${Math.round(performance.now() - t0)} 毫秒`); try { syn.cancel(); } catch { } if (n + 1 < N) { api.onTry && api.onTry(n + 2, N); setTimeout(() => go(n + 1), 350); return; } api.dead = 1; api.on = false; if (ac) duckMusic(false); api.onDead && api.onDead(); };
        u.onstart = () => { if (over) return; begun = 1; api.dead = 0; api.way = n; api.onOk && api.onOk(nm, vo); }; u.onend = () => begun ? fin() : fail('沒有開始就結束'); u.onerror = e => { if (begun) fin(); else fail('錯誤 ' + e.error); };
        try { if (syn.paused) syn.resume(); syn.speak(u); } catch (e) { fail(String(e)); return; } setTimeout(() => fail(`沒有回應（speaking ${syn.speaking}，pending ${syn.pending}，paused ${syn.paused}）`), n ? 3500 : 4500); };
      setTimeout(() => go(Math.min(api.way || 0, N - 1)), 120); return sec;
    } }; return api;
})();

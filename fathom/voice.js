/* 配音。每句台詞是 [書面語, 口語]：畫面永遠顯示書面語。
   國語：預先錄好的多角色配音（vox 資料夾）；廣東話：裝置內置的粵語聲線，按角色調整高低快慢 */
/* 廣東話靠音調分字，所以裝置聲線的音高只可輕微調整，也不能太快 */
const ROLE = { mo: [1.08, .98], fugu: [1.16, 1.02], gran: [.94, .9], tooth: [.88, .92], sand: [1.06, .96], cup: [1.18, .96], nar: [1, .96] };
/* 只改讀音，不改畫面：換成同音的常用字，或者裝置較易讀對的說法 */
const SPEAK = [['噚', '尋'], ['噉', '敢'], ['㗎', '架'], ['俾', '比'], ['鰭', '旗'], ['乞嗤', '乞癡'], ['唔使匿喇', '唔使收埋喇'], ['擰轉身', '轉返身'], ['數下先', '計下先'], ['更正返', '改正返'], ['嚟呢度種', '嚟呢度養'], ['拔', '剝'], ['……', '，']];
const speakable = t => SPEAK.reduce((s, [a, b]) => s.split(a).join(b), t).replace(/[「」]/g, '');
const roleOf = w => ROLE[w] || [1, 1];
const vid1 = (w, t) => { let h = 5381; for (const c of w + '|' + t) h = (h * 33 + c.codePointAt(0)) >>> 0; return h.toString(36); };
const Voice = (() => {
  const syn = window.speechSynthesis; let list = [], id = 0, src = null; const keep = new Set(), load = () => { list = syn ? syn.getVoices() : []; }; load(); syn?.addEventListener?.('voiceschanged', load); const packs = {};
  const WANT = { yue: /^(zh|yue)[-_](Hant[-_])?HK|^yue/i, cmn: /^(zh|cmn)[-_](Hant[-_])?TW/i }, NICE = /善怡|sin-?ji|美佳|mei-?jia/i, MALE = /aasing|a-?sing|阿成|wan-?lung|雲龍|云龙|danny/i, ODD = /^(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)/i;
  const score = v => (/premium|enhanced|siri|優質|增強|高音質|natural/i.test(v.name) ? 3 : 0) + (NICE.test(v.name) || /google/i.test(v.name) ? 2 : 0) + (v.localService ? 1 : 0) - (ODD.test(v.name) ? 9 : 0);
  /* 用戶試聽後選定：廣東話男聲較準，有就預設用它 */
  const male = l => l.find(v => MALE.test(v.name));
  const all = lang => list.filter(v => WANT[lang].test(v.lang) && !ODD.test(v.name)).sort((a, b) => score(b) - score(a));
  const find = lang => { if (lang === 'yue') { const q = save.vn && list.find(v => v.name === save.vn && WANT.yue.test(v.lang)); if (q) return q; const m = male(all('yue')); if (m) return m; } const f = r => list.filter(v => r.test(v.lang)).sort((a, b) => score(b) - score(a))[0]; return f(WANT[lang]) || (lang === 'cmn' ? f(/^(zh|cmn)/i) : null); };
  const stop = () => { id++; keep.clear(); try { syn?.cancel(); } catch { } if (src) { try { src.onended = null; src.stop(); } catch { } src = null; } api.on = false; if (ac) duckMusic(false); };
  const api = { on: false, find, all, stop, has: l => !!find(l) || l === 'cmn', unlock() { try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; syn.speak(u); } catch { } },
    /* 國語配音按回目下載，只留住最近兩包 */
    async pack(n) { const k = String(n).padStart(2, '0'); if (save.lang !== 'cmn' || !ac || packs[k]) return; packs[k] = {}; try { const [j, b] = await Promise.all([fetch(`vox/${k}.json`).then(r => r.ok ? r.json() : Promise.reject(r.status)), fetch(`vox/${k}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status))]); packs[k] = { map: j, buf: await ac.decodeAudioData(b) }; const old = Object.keys(packs).filter(q => q !== '00' && q !== k); while (old.length > 1) delete packs[old.shift()]; } catch (e) { console.warn('配音包', k, e); delete packs[k]; } },
    /* 回傳這句話大約要讀幾秒 */
    say(who, line) {
      const t = save.lang === 'yue' ? line[1] : line[0]; let sec = .9 + t.replace(/[，。！？、「」：…～]/g, '').length * (save.lang === 'yue' ? .225 : .205); stop(); if (save.mute) return sec; const my = id;
      if (save.lang === 'cmn' && !save.own && ac) { const k = vid1('', line[0]); for (const p of Object.values(packs)) { const q = p.map && p.map[k]; if (!q) continue; api.on = true; duckMusic(true); src = ac.createBufferSource(); src.buffer = p.buf; const g = ac.createGain(); g.gain.value = 1.5; src.connect(g).connect(master); src.onended = () => { if (my === id) { api.on = false; src = null; duckMusic(false); } }; src.start(ac.currentTime + .03, q[0], q[1]); return q[1] + .15; } }
      const v = find(save.lang); if (!syn || !v) return sec; api.on = true; if (ac) duckMusic(true); const [p, r] = roleOf(who); setTimeout(() => { if (my !== id) return; const u = new SpeechSynthesisUtterance(save.lang === 'yue' ? speakable(t) : t.replace(/[「」]/g, '')); keep.add(u); u.voice = v; u.lang = v.lang; u.rate = r; u.pitch = p; u.onend = u.onerror = () => { keep.delete(u); if (my === id) { api.on = false; if (ac) duckMusic(false); } }; syn.speak(u); }, 40); return sec;
    } }; return api;
})();

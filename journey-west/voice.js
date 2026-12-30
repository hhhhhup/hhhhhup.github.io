/* 配音。每句台詞是 [書面語, 口語]：畫面永遠顯示書面語。
   國語：預先錄好的多角色配音（vox 資料夾）；廣東話：裝置內置的粵語聲線，按角色調整高低快慢 */
const ROLE = { bb: [1.65, 1.12], sx1: [1.35, 1.05], sx2: [1.5, 1.05], xb: [1.5, 1.1], xj: [.7, 1], wk: [1.3, 1.1], wk0: [1.4, 1.1], wkK: [1.3, 1.1], wkB: [1.55, 1.05], wk6: [1.2, 1.12], ts: [1.02, .95], bj: [.62, .98], sh: [.5, .95], tt: [.72, .98], mk: [1.8, 1.15], kid: [1.8, 1.05], girl: [1.85, 1.05], y1: [1.6, 1.15], y2: [1.45, 1.12], y3: [1.5, 1.1], td: [.85, 1], gm: [.95, .92], gp: [.7, .92], hh: [1.7, 1.08], nz: [1.6, 1.1], qf: [1.7, 1.05], my: [1.75, 1.05], yt: [1.6, 1.1], fo: [.62, .86], gy: [1.2, .92] }, FEM = 'gy xn wm bg gl mom bh nw nwB xz tx sp ms ce'.split(' '), LOWV = 'bear rat hp jj yj nm qn hm ss li xi dp ro xn2 yu ju lw xl hu'.split(' ');
const roleOf = w => ROLE[w] || ROLE[(typeof CAST !== 'undefined' && CAST[w] || {}).as] || (FEM.includes(w) ? [1.3, 1] : LOWV.includes(w) ? [.55, 1] : [.88, 1]);
/* 廣東話靠音調分字：聲線高低只可輕微調整，也不能太快 */
const roleYue = w => { const [p, r] = roleOf(w); return [p > 1 ? Math.min(1.18, 1 + (p - 1) * .21) : Math.max(.88, 1 - (1 - p) * .24), Math.max(.88, Math.min(1.02, r * .96))]; };
/* 只改讀音，不改畫面：換成同音的常用字，裝置較易讀對 */
const SPEAK = [[/(^|[，。！？…「])咁/g, '$1敢'], [/咁樣/g, '敢樣'], [/(係|會|為|該|正大|豆)咁(?=[諗寫講對贏食。？]|$)/g, '$1敢'], [/因為咁/g, '因為敢'], [/黿/g, '元'], [/哎吔/g, '哎呀'], [/吔/g, '呀'], [/㗎/g, '架'], [/俾/g, '比'], [/吓/g, '下'], [/嚿/g, '舊'], [/孭/g, '咩'], [/啩/g, '掛'], [/拮/g, '吉'], [/腍/g, '淋'], [/啖/g, '淡'], [/瞓著/g, '訓着'], [/瞓/g, '訓'], [/黐/g, '癡'], [/鼾/g, '寒'], [/屙/g, '柯'], [/乞嗤/g, '乞癡'], [/猢猻/g, '胡孫'], [/鎚/g, '錘'], [/…+/g, '，'], [/[「」]/g, '']];
const speakable = t => SPEAK.reduce((s, [a, b]) => s.replace(a, b), t).replace(/^，/, '').replace(/，(?=[，。！？])/g, '').replace(/([。！？])，/g, '$1');
const vid1 = (w, t) => { let h = 5381; for (const c of w + '|' + t) h = (h * 33 + c.codePointAt(0)) >>> 0; return h.toString(36); };
/* 同一個網站的千噚號揀過聲線，就沿用同一把 */
try { if (!save.vn) save.vn = JSON.parse(localStorage.getItem('fathom-1000') || '{}').vn; } catch { }
const Voice = (() => {
  const syn = window.speechSynthesis; let list = [], id = 0, src = null; const keep = new Set(), load = () => { list = syn ? syn.getVoices() : []; }; load(); syn?.addEventListener?.('voiceschanged', load); const packs = {};
  const WANT = { yue: /^(zh|yue)[-_](Hant[-_])?HK|^yue/i, cmn: /^(zh|cmn)[-_](Hant[-_])?TW/i }, NICE = /善怡|sin-?ji|美佳|mei-?jia/i, MALE = /aasing|a-?sing|阿成|wan-?lung|雲龍|云龙|danny/i, ODD = /^(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)/i;
  const score = v => (/premium|enhanced|siri|優質|增強|高音質|natural/i.test(v.name) ? 3 : 0) + (NICE.test(v.name) || /google/i.test(v.name) ? 2 : 0) + (v.localService ? 1 : 0) - (ODD.test(v.name) ? 9 : 0);
  /* 廣東話男聲較準（用戶在千噚號試聽後選定），有就預設用它；手動換過的優先 */
  const all = lang => list.filter(v => WANT[lang].test(v.lang) && !ODD.test(v.name)).sort((a, b) => score(b) - score(a));
  const find = lang => { if (lang === 'yue') { const L = all('yue'), q = L.find(v => v.name === save.vn) || L.find(v => MALE.test(v.name)); if (q) return q; } const f = r => list.filter(v => r.test(v.lang)).sort((a, b) => score(b) - score(a))[0]; return f(WANT[lang]) || (lang === 'cmn' ? f(/^(zh|cmn)/i) : null); };
  const stop = () => { id++; keep.clear(); try { syn?.cancel(); } catch { } if (src) { try { src.onended = null; src.stop(); } catch { } src = null; } api.on = false; if (ac) duckMusic(false); };
  const api = { on: false, find, all, stop, has: l => !!find(l) || l === 'cmn', unlock() { try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; syn.speak(u); } catch { } },
    /* 國語配音按回目下載，只留住最近兩包 */
    async pack(n) { const k = String(n).padStart(2, '0'); if (save.lang !== 'cmn' || !ac || packs[k]) return; packs[k] = {}; try { const [j, b] = await Promise.all([fetch(`vox/${k}.json`).then(r => r.ok ? r.json() : Promise.reject(r.status)), fetch(`vox/${k}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status))]); packs[k] = { map: j, buf: await ac.decodeAudioData(b) }; const old = Object.keys(packs).filter(q => q !== '00' && q !== k); while (old.length > 1) delete packs[old.shift()]; } catch (e) { console.warn('配音包', k, e); delete packs[k]; } },
    /* 回傳這句話大約要讀幾秒 */
    say(who, line) {
      const t = save.lang === 'yue' ? line[1] : line[0]; let sec = .9 + t.replace(/[，。！？、「」：…～]/g, '').length * (save.lang === 'yue' ? .225 : .205); stop(); if (save.mute) return sec; const my = id;
      if (save.lang === 'cmn' && !save.own && ac) { const k = vid1(who, line[0]); for (const p of Object.values(packs)) { const q = p.map && p.map[k]; if (!q) continue; api.on = true; duckMusic(true); src = ac.createBufferSource(); src.buffer = p.buf; const g = ac.createGain(); g.gain.value = 1.5; src.connect(g).connect(master); src.onended = () => { if (my === id) { api.on = false; src = null; duckMusic(false); } }; src.start(ac.currentTime + .03, q[0], q[1]); return q[1] + .15; } }
      const v = find(save.lang); if (!syn || !v) return sec; api.on = true; if (ac) duckMusic(true); const Y = save.lang === 'yue', [p, r] = Y ? roleYue(who) : roleOf(who); setTimeout(() => { if (my !== id) return; const u = new SpeechSynthesisUtterance(Y ? speakable(t) : t.replace(/[「」]/g, '')); keep.add(u); u.voice = v; u.lang = v.lang; u.rate = Y ? r : r * 1.06; u.pitch = p; u.onend = u.onerror = () => { keep.delete(u); if (my === id) { api.on = false; if (ac) duckMusic(false); } }; syn.speak(u); }, 40); return sec;
    } }; return api;
})();

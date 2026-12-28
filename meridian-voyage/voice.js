/* 旁白。每句台詞有兩個版本：[書面語, 口語]。畫面永遠顯示書面語；選廣東話時讀口語，選國語時讀書面語 */
const Voice = (() => {
  const syn = window.speechSynthesis; let list = [], id = 0; const keep = new Set(), load = () => { list = syn ? syn.getVoices() : []; }; load(); syn?.addEventListener?.('voiceschanged', load);
  const WANT = { yue: /^(zh|yue)[-_](Hant[-_])?HK|^yue/i, cmn: /^(zh|cmn)[-_](Hant[-_])?TW/i }, NICE = /善怡|sin-?ji|美佳|mei-?jia/i, ODD = /^(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)/i;
  const score = v => (/premium|enhanced|siri|優質|增強|高音質/i.test(v.name) ? 3 : 0) + (NICE.test(v.name) || /google/i.test(v.name) ? 2 : 0) + (v.localService ? 1 : 0) - (ODD.test(v.name) ? 9 : 0);
  const find = lang => { const f = r => list.filter(v => r.test(v.lang)).sort((a, b) => score(b) - score(a))[0]; return f(WANT[lang]) || (lang === 'cmn' ? f(/^(zh|cmn)/i) : null); };
  const hush = () => { id++; keep.clear(); try { syn?.cancel(); } catch { } api.on = false; };
  const api = {
    on: false, find, hush, has: l => !!find(l),
    unlock() { try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; syn.speak(u); } catch { } },
    /* 回傳這句話大約要讀幾秒 */
    say(line) {
      const t = save.lang === 'yue' ? line[1] || line[0] : line[0], v = find(save.lang), sec = .8 + t.length * .2; hush(); if (!syn || !v || save.mute) return sec; const my = id; api.on = true;
      setTimeout(() => { if (my !== id) return; const u = new SpeechSynthesisUtterance(t); keep.add(u); u.voice = v; u.lang = v.lang; u.rate = 1.04; u.pitch = 1.12; u.onend = u.onerror = () => { keep.delete(u); if (my === id) api.on = false; }; syn.speak(u); }, 50); return sec;
    }
  }; return api;
})();

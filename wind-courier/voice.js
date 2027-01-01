/* voice.js：廣東話旁白用裝置內置的粵語聲，預設第 2 把（男聲較準）。
   一句旁白可以分幾段：例如先廣東話，再用英文聲讀地名，或者用葡文聲講多謝。 */
const ROLE = { nar: [1, .95], man: [1.1, .99], cock: [.9, .97], npc: [1.04, .96] };
/* 只改讀音，不改畫面。不要用「哼、咦、噓」這類輕聲字：裝置會把它們當普通字讀出來 */
const SPEAK = [['噉', '敢'], ['㗎', '架'], ['俾', '比'], ['⋯⋯', '，'], ['……', '，'], ['「', ''], ['」', '']];
const Voice = (() => {
  const syn = window.speechSynthesis, keep = new Set(); let list = [], id = 0; const load = () => { list = syn ? syn.getVoices() : []; }; load(); syn?.addEventListener?.('voiceschanged', load);
  for (const ev of ['pagehide', 'beforeunload']) addEventListener(ev, () => { try { syn?.cancel(); } catch { } });
  const MALE = /^fung|aasing|a-?sing|阿成|wan-?lung|雲龍|云龙|danny/i, ODD = /^(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|ralph|kathy)/i; let want = ''; try { want = localStorage.getItem('windpost-voice') || ''; } catch { }
  const all = () => (list.length || load(), list).filter(v => /^(zh|yue)[-_](Hant[-_])?HK|^yue/i.test(v.lang) && !ODD.test(v.name));
  const find = () => { const l = all(); return l.find(v => v.name === want) || l.find(v => MALE.test(v.name)) || (l.length > 2 ? l[1] : l[0]) || null; };
  const other = lang => { const re = lang === 'en' ? /^en[-_](GB|US|AU)/i : /^pt[-_]PT/i, l = list.filter(v => re.test(v.lang) && !ODD.test(v.name)), sc = v => (/premium|enhanced|natural|siri/i.test(v.name) ? 4 : 0) + (/samantha|kate|serena|karen|moira|google us|google uk english female|joana|catarina/i.test(v.name) ? 3 : /daniel|alex|aaron|arthur|gordon|male/i.test(v.name) ? -3 : 0) + (/GB|PT/i.test(v.lang) ? 1 : 0); return l.sort((a, b) => sc(b) - sc(a))[0] || null; };
  const api = { on: false, mute: false, enOwn: true, dead: false, way: 0, all, find, other,
    stop() { id++; keep.clear(); api.on = false; try { if (syn && (syn.speaking || syn.pending)) syn.cancel(); } catch { } },
    next() { const l = all(); if (!l.length) return null; const i = l.indexOf(find()); const v = l[(i + 1) % l.length]; want = v.name; try { localStorage.setItem('windpost-voice', want); } catch { } return v; },
    /* o.pre／o.post＝[語言, 文字]，用該語言的聲音讀；沒有那種聲音就略過 */
    say(who, t, o = {}) {
      const len = s => s.replace(/[，。！？、「」：⋯…]/g, '').length * .215 + (s.match(/[，。！？、：]/g) || []).length * .2, ex = s => s && (s[0] === 'en' && api.enOwn || other(s[0])) ? s[1].length * .075 + .7 : 0; const sec = 1 + len(t) + ex(o.pre) + ex(o.post); api.stop(); const v = find(); if (api.mute || api.dead || !syn || !v) return sec; const my = id; api.on = true;
      const txt = SPEAK.reduce((s, [a, b]) => s.split(a).join(b), t), [p, r] = ROLE[who] || ROLE.nar, WAY = [[v, 1], [v, 0], [null, 0]], seg = [o.pre, null, o.post].map((q, i) => i === 1 ? { t: txt } : q && q[0] === 'en' && api.enOwn ? { t: q[1], own: 1 } : q && other(q[0]) ? { t: q[1], v: other(q[0]) } : null).filter(Boolean);
      const done = () => { if (my === id) api.on = false; };
      const run = (k, n) => { if (my !== id) return; const q = seg[k]; if (!q) { done(); return; } const main = !q.v && !q.own, [vo, tune] = q.own ? WAY[api.way] : main ? WAY[n] : [q.v, 0], u = new SpeechSynthesisUtterance(q.t); let begun = 0, over = 0; keep.add(u); if (vo) u.voice = vo; u.lang = vo ? vo.lang : 'zh-HK'; if (tune) { u.pitch = p; u.rate = r; } else if (!main) { u.rate = .92; u.pitch = 1.08; } if (q.own) u.rate = .86;
        const fin = () => { if (over) return; over = 1; keep.delete(u); run(k + 1, api.way); };
        const fail = () => { if (over || begun) return; over = 1; keep.delete(u); if (my !== id) return; try { syn.cancel(); } catch { } if (!main) { run(k + 1, api.way); return; } if (n + 1 < WAY.length) { setTimeout(() => run(k, n + 1), 300); return; } api.dead = true; api.on = false; const m = document.getElementById('msg'); if (m) m.textContent = '廣東話聲沒有反應。關閉整個瀏覽器或 Claude 再打開，通常就會恢復。字幕仍會照常顯示。'; };
        u.onstart = () => { begun = 1; if (main) api.way = n; }; u.onend = () => begun ? fin() : fail(); u.onerror = () => begun ? fin() : fail();
        try { if (syn.paused) syn.resume(); syn.speak(u); } catch { fail(); return; } setTimeout(fail, 3800); setTimeout(() => { if (begun) fin(); }, (main ? len(t) + 1 : q.t.length * .09 + 2) * 1900 + 3000); };
      setTimeout(() => run(0, api.way), 90); return sec;
    } }; return api;
})();
